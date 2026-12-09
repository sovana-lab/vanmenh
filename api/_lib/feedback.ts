import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from './http.js';
import { checkRateLimit } from './rateLimit.js';

export type FeedbackCategory = 'chart_mismatch' | 'bug' | 'ux' | 'feature' | 'praise' | 'other';

const VALID_CATEGORIES = new Set<FeedbackCategory>([
  'chart_mismatch',
  'bug',
  'ux',
  'feature',
  'praise',
  'other',
]);

const CATEGORY_TITLES: Record<FeedbackCategory, string> = {
  chart_mismatch: 'Sai lá số / giờ sinh',
  bug: 'Lỗi kỹ thuật',
  ux: 'Giao diện / Trải nghiệm',
  feature: 'Đề xuất tính năng',
  praise: 'Đánh giá tích cực',
  other: 'Góp ý khác',
};

const CONTROL_CHAR_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/gu;
const DEFAULT_PUBLIC_FEEDBACK_REPO = 'sovana-lab/sovana';

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(CONTROL_CHAR_RE, '').trim().slice(0, maxLen);
}

function sanitizeGitHubMarkdown(text: string): string {
  return text
    .replace(/`{3,}/g, (m) => m.replace(/`/g, '\\`'))
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
    .replace(/(^|[^\w/])@(?=[a-zA-Z0-9_-])/g, '$1@\u200B');
}

function sanitizeInlineCode(text: string): string {
  return text.replace(/[`\r\n]/g, '');
}

function serializeJsonFenceSafe(payload: unknown): string {
  // Use JSON unicode escape \u0060 so triple-backticks remain valid JSON yet cannot break out of ```json fences
  return JSON.stringify(payload, null, 2).replace(/`{3,}/g, (m) => m.replace(/`/g, '\\u0060'));
}

function sanitizeChartContext(raw: unknown): Record<string, string | number | boolean | null> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const src = raw as Record<string, unknown>;
  const allowedKeys = [
    'birthDate',
    'birthTime',
    'timeMode',
    'civilShichenVi',
    'trueSolarTime',
    'trueSolarShichenVi',
    'birthLocation',
    'activeSilo',
    'calendarMode',
    'leapMonthPolicy',
    'chartSha256',
    'effectiveShichenBranch',
  ] as const;

  const out: Record<string, string | number | boolean | null> = {};
  for (const k of allowedKeys) {
    const v = src[k];
    if (typeof v === 'string') out[k] = cleanText(v, 120);
    else if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    else if (typeof v === 'boolean' || v === null) out[k] = v;
  }
  return Object.keys(out).length > 0 ? out : null;
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return methodNotAllowed(['POST']);
    }
    const originErr = enforceSameOriginForWebUi(request);
    if (originErr) return originErr;

    const limited = checkRateLimit(request, 'feedback', {
      maxRequests: 10,
      windowMs: 300_000,
    });
    if (limited) return limited;

    const bodyCheck = await readJsonBody(request, 24 * 1024);
    if ('response' in bodyCheck) return bodyCheck.response;
    const body = bodyCheck.data;

    // Honeypot anti-spam trap: silently accept without creating an issue
    if (typeof body['website'] === 'string' && body['website'].trim().length > 0) {
      return jsonResponse({ ok: true, delivered: true, referenceId: `fb-hp-${Date.now()}` });
    }

    const ratingRaw = body['rating'];
    let rating: number | null = null;
    if (ratingRaw !== undefined && ratingRaw !== null) {
      if (typeof ratingRaw !== 'number' || !Number.isInteger(ratingRaw) || ratingRaw < 1 || ratingRaw > 5) {
        return errorResponse(400, 'VALIDATION_ERROR', 'Đánh giá sao phải là số nguyên từ 1 đến 5.');
      }
      rating = ratingRaw;
    }

    const catRaw = typeof body['category'] === 'string' ? body['category'] : 'other';
    const category: FeedbackCategory = VALID_CATEGORIES.has(catRaw as FeedbackCategory)
      ? (catRaw as FeedbackCategory)
      : 'other';

    const message = cleanText(body['message'], 2000);
    const contact = cleanText(body['contact'], 120);
    const pagePath = cleanText(body['pagePath'], 160);
    const viewport = cleanText(body['viewport'], 40);
    const includeChartContext = body['includeChartContext'] !== false;
    const chartContext = includeChartContext ? sanitizeChartContext(body['chartContext']) : null;

    if (rating === null && message.length < 3) {
      return errorResponse(
        400,
        'VALIDATION_ERROR',
        'Vui lòng chọn số sao đánh giá hoặc nhập nội dung góp ý (tối thiểu 3 ký tự).',
      );
    }

    const token = process.env['GITHUB_FEEDBACK_TOKEN']?.trim();
    const configuredRepo = process.env['GITHUB_FEEDBACK_REPO']?.trim();
    const repo = configuredRepo || DEFAULT_PUBLIC_FEEDBACK_REPO;
    const isPrivateTriageRepo = Boolean(
      configuredRepo && configuredRepo !== DEFAULT_PUBLIC_FEEDBACK_REPO,
    );

    const submittedAt = new Date().toISOString();
    const referenceId = `fb-${Date.now().toString(36)}`;
    const baseStructuredPayload = {
      schemaVersion: '1.0.0',
      referenceId,
      submittedAt,
      rating,
      category,
      categoryVi: CATEGORY_TITLES[category],
      message,
      ...(pagePath ? { pagePath } : {}),
      ...(viewport ? { viewport } : {}),
      ...(chartContext ? { chartContext } : {}),
    };
    const logPayload = {
      ...baseStructuredPayload,
      ...(contact ? { contact: '[REDACTED]' } : {}),
    };
    const issueJsonPayload = {
      ...baseStructuredPayload,
      ...(contact
        ? isPrivateTriageRepo
          ? { contact }
          : { contactProvided: true }
        : {}),
    };

    const summarySnippet = sanitizeGitHubMarkdown(
      (message || `${CATEGORY_TITLES[category]} (${rating ?? '-'} sao)`).replace(/\s+/g, ' '),
    ).slice(0, 72);
    const ratingTag = rating !== null ? `[${rating}★]` : '[Góp ý]';
    const issueTitle = `[UserFeedback]${ratingTag}[${category}] ${summarySnippet}`;

    const safeMessage = message ? sanitizeGitHubMarkdown(message) : '_(Người dùng chỉ gửi đánh giá sao)_';
    const safePagePath = sanitizeInlineCode(pagePath);
    const safeViewport = sanitizeInlineCode(viewport);
    const contactLine = contact
      ? isPrivateTriageRepo
        ? `- **Liên hệ:** ${sanitizeGitHubMarkdown(contact)}`
        : '- **Liên hệ:** _(đã ẩn trên kho công khai)_'
      : null;

    const issueBody = [
      `## Phản hồi từ người dùng Vận Mệnh (${referenceId})`,
      '',
      `- **Đánh giá:** ${rating !== null ? `${'★'.repeat(rating)}${'☆'.repeat(5 - rating)} (${rating}/5)` : 'Không chọn sao'}`,
      `- **Phân loại:** ${CATEGORY_TITLES[category]} (\`${category}\`)`,
      `- **Thời gian:** ${submittedAt}`,
      ...(safePagePath ? [`- **Trang:** \`${safePagePath}\``] : []),
      ...(safeViewport ? [`- **Màn hình:** \`${safeViewport}\``] : []),
      ...(contactLine ? [contactLine] : []),
      '',
      '### Nội dung góp ý',
      safeMessage,
      '',
      '### Dữ liệu chuẩn hóa cho AI Agents (tự động đọc & tái hiện)',
      '```json',
      serializeJsonFenceSafe(issueJsonPayload),
      '```',
    ].join('\n');

    if (!token) {
      // Structured stdout log captured by Vercel Runtime Logs even before token is provisioned
      console.info('[VANMENH_USER_FEEDBACK]', JSON.stringify(logPayload));
      return jsonResponse(
        {
          ok: true,
          delivered: false,
          mode: 'logged',
          referenceId,
        },
        202,
      );
    }

    try {
      const ghRes = await fetch(`https://api.github.com/repos/${repo}/issues`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'User-Agent': 'vanmenh-feedback-proxy/1.0',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        body: JSON.stringify({
          title: issueTitle,
          body: issueBody,
          labels: ['user-feedback', `cat:${category}`, ...(rating !== null ? [`rating:${rating}`] : [])],
        }),
      });

      if (!ghRes.ok) {
        console.error('[VANMENH_USER_FEEDBACK_GH_ERR]', ghRes.status, JSON.stringify(logPayload));
        return jsonResponse(
          {
            ok: true,
            delivered: false,
            mode: 'fallback-logged',
            referenceId,
          },
          202,
        );
      }

      const created = (await ghRes.json()) as { number?: number; html_url?: string };
      return jsonResponse({
        ok: true,
        delivered: true,
        referenceId,
        issueNumber: created.number ?? null,
      });
    } catch {
      console.error('[VANMENH_USER_FEEDBACK_FETCH_ERR]', JSON.stringify(logPayload));
      return jsonResponse(
        {
          ok: true,
          delivered: false,
          mode: 'fallback-logged',
          referenceId,
        },
        202,
      );
    }
  },
};
