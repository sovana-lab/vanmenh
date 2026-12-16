import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from './http.js';
import { checkRateLimitAsync } from './rateLimit.js';

export type FeedbackCategory =
  | 'chart_mismatch'
  | 'bug'
  | 'ux'
  | 'feature'
  | 'praise'
  | 'rectification_calibration'
  | 'reading_calibration'
  | 'other';

const VALID_CATEGORIES = new Set<FeedbackCategory>([
  'chart_mismatch',
  'bug',
  'ux',
  'feature',
  'praise',
  'rectification_calibration',
  'reading_calibration',
  'other',
]);

const CATEGORY_TITLES: Record<FeedbackCategory, string> = {
  chart_mismatch: 'Sai lá số / giờ sinh',
  bug: 'Lỗi kỹ thuật',
  ux: 'Giao diện / Trải nghiệm',
  feature: 'Đề xuất tính năng',
  praise: 'Đánh giá tích cực',
  rectification_calibration: 'Hiệu chuẩn Khảo Giờ Sinh (Ẩn danh)',
  reading_calibration: 'Hiệu chuẩn Độ khớp Luận giải (Ẩn danh)',
  other: 'Góp ý khác',
};

const VALID_LIFE_EVENT_CATS = new Set([
  'RELOCATION',
  'CAREER_EXAM',
  'FINANCE_LOSS',
  'RELATIONSHIP',
  'HEALTH_ACCIDENT',
]);
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{1,48}$/;
const SAFE_HEX_RE = /^[a-f0-9]{16,64}$/i;

export interface SanitizedCalibrationPayload {
  predictedBranch: number;
  trueBranch: number;
  top1ProbPct: number;
  askedCount: number;
  answers: Array<{ questionId: string; answerId: string }>;
  lifeEventCategories: string[];
  headToHeadChoice: 'A' | 'B' | 'UNSURE' | null;
  isMatch: boolean;
  chartSha256: string | null;
}

/**
 * Strict Zero-PII sanitizer for anonymous rectification calibration feedback.
 * Rejects free-form text, names, usernames, emails, and phones.
 */
export function sanitizeCalibrationPayload(raw: unknown): SanitizedCalibrationPayload | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const src = raw as Record<string, unknown>;

  const predictedBranch = src['predictedBranch'];
  const trueBranch = src['trueBranch'];
  const top1ProbPct = src['top1ProbPct'];
  const askedCount = src['askedCount'];

  if (
    typeof predictedBranch !== 'number' ||
    !Number.isInteger(predictedBranch) ||
    predictedBranch < 0 ||
    predictedBranch > 11
  ) {
    return null;
  }
  if (
    typeof trueBranch !== 'number' ||
    !Number.isInteger(trueBranch) ||
    trueBranch < 0 ||
    trueBranch > 11
  ) {
    return null;
  }
  if (
    typeof top1ProbPct !== 'number' ||
    !Number.isFinite(top1ProbPct) ||
    top1ProbPct < 0 ||
    top1ProbPct > 100
  ) {
    return null;
  }
  if (
    typeof askedCount !== 'number' ||
    !Number.isInteger(askedCount) ||
    askedCount < 0 ||
    askedCount > 50
  ) {
    return null;
  }

  const answers: Array<{ questionId: string; answerId: string }> = [];
  if (Array.isArray(src['answers'])) {
    for (const item of src['answers'].slice(0, 30)) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const rec = item as Record<string, unknown>;
      const qid = typeof rec['questionId'] === 'string' ? rec['questionId'].trim() : '';
      const aid =
        typeof rec['answerId'] === 'string'
          ? rec['answerId'].trim()
          : typeof rec['optionId'] === 'string'
            ? rec['optionId'].trim()
            : '';
      if (SAFE_ID_RE.test(qid) && SAFE_ID_RE.test(aid)) {
        answers.push({ questionId: qid, answerId: aid });
      }
    }
  }

  const lifeEventCategories: string[] = [];
  if (Array.isArray(src['lifeEventCategories'])) {
    for (const cat of src['lifeEventCategories'].slice(0, 10)) {
      if (typeof cat === 'string' && VALID_LIFE_EVENT_CATS.has(cat)) {
        lifeEventCategories.push(cat);
      }
    }
  }

  const h2hRaw = src['headToHeadChoice'];
  const headToHeadChoice: 'A' | 'B' | 'UNSURE' | null =
    h2hRaw === 'A' || h2hRaw === 'B' || h2hRaw === 'UNSURE'
      ? h2hRaw
      : h2hRaw === 'NEITHER'
        ? 'UNSURE'
        : null;

  const shaRaw = typeof src['chartSha256'] === 'string' ? src['chartSha256'].trim() : '';
  const chartSha256 = SAFE_HEX_RE.test(shaRaw) ? shaRaw.toLowerCase() : null;

  return {
    predictedBranch,
    trueBranch,
    top1ProbPct: Number(top1ProbPct.toFixed(2)),
    askedCount,
    answers,
    lifeEventCategories,
    headToHeadChoice,
    isMatch: predictedBranch === trueBranch,
    chartSha256,
  };
}

export type ReadingCalibrationMode = 'plain' | 'expert';
export type ReadingCalibrationTopic =
  | 'overview'
  | 'career'
  | 'love'
  | 'annual_monthly'
  | 'caution';
export type ReadingCalibrationTag =
  | 'CAT_TRUNG_TANG_SAT'
  | 'LOVE_GAP'
  | 'CAREER_SHIFT'
  | 'FINANCE_PRESSURE'
  | 'HEALTH_ALERT'
  | 'ANNUAL_ACCURATE';

const VALID_READING_MODES = new Set<ReadingCalibrationMode>(['plain', 'expert']);
const VALID_READING_TOPICS = new Set<ReadingCalibrationTopic>([
  'overview',
  'career',
  'love',
  'annual_monthly',
  'caution',
]);
const VALID_READING_TAGS = new Set<ReadingCalibrationTag>([
  'CAT_TRUNG_TANG_SAT',
  'LOVE_GAP',
  'CAREER_SHIFT',
  'FINANCE_PRESSURE',
  'HEALTH_ALERT',
  'ANNUAL_ACCURATE',
]);

export interface SanitizedReadingCalibrationPayload {
  chartSha256: string;
  readingMode: ReadingCalibrationMode;
  topic: ReadingCalibrationTopic;
  isMatch: boolean;
  lifeEventTags: ReadingCalibrationTag[];
}

/**
 * Strict Zero-PII sanitizer for anonymous reading calibration feedback.
 * Strips/ignores all unapproved keys (names, birth dates, emails, phones, free text).
 */
export function sanitizeReadingCalibrationPayload(
  raw: unknown,
): SanitizedReadingCalibrationPayload | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const src = raw as Record<string, unknown>;

  const shaRaw = typeof src['chartSha256'] === 'string' ? src['chartSha256'].trim() : '';
  if (!SAFE_HEX_RE.test(shaRaw)) return null;

  const modeRaw = src['readingMode'];
  if (typeof modeRaw !== 'string' || !VALID_READING_MODES.has(modeRaw as ReadingCalibrationMode)) {
    return null;
  }

  const topicRaw = src['topic'];
  if (typeof topicRaw !== 'string' || !VALID_READING_TOPICS.has(topicRaw as ReadingCalibrationTopic)) {
    return null;
  }

  const isMatchRaw = src['isMatch'];
  if (typeof isMatchRaw !== 'boolean') return null;

  const lifeEventTags: ReadingCalibrationTag[] = [];
  if (Array.isArray(src['lifeEventTags'])) {
    const seen = new Set<ReadingCalibrationTag>();
    for (const item of src['lifeEventTags']) {
      if (lifeEventTags.length >= 6) break;
      if (typeof item === 'string' && VALID_READING_TAGS.has(item as ReadingCalibrationTag)) {
        const tag = item as ReadingCalibrationTag;
        if (!seen.has(tag)) {
          seen.add(tag);
          lifeEventTags.push(tag);
        }
      }
    }
  }

  return {
    chartSha256: shaRaw.toLowerCase(),
    readingMode: modeRaw as ReadingCalibrationMode,
    topic: topicRaw as ReadingCalibrationTopic,
    isMatch: isMatchRaw,
    lifeEventTags,
  };
}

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

export const BIRTH_PII_CHART_CONTEXT_KEYS = new Set([
  'birthDate',
  'birthTime',
  'birthLocation',
  'trueSolarTime',
  'civilShichenVi',
  'trueSolarShichenVi',
  'effectiveShichenBranch',
]);

const BIRTH_PII_CHART_CONTEXT_KEYS_NORMALIZED = new Set(
  [...BIRTH_PII_CHART_CONTEXT_KEYS].map((k) => k.toLowerCase().replace(/[^a-z0-9]/g, '')),
);

export function stripBirthPiiFromChartContext(
  ctx: Record<string, string | number | boolean | null> | null,
): Record<string, string | number | boolean | null> | null {
  if (!ctx) return null;
  const out: Record<string, string | number | boolean | null> = {};
  for (const [k, v] of Object.entries(ctx)) {
    const normalizedKey = k.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (
      !BIRTH_PII_CHART_CONTEXT_KEYS.has(k) &&
      !BIRTH_PII_CHART_CONTEXT_KEYS_NORMALIZED.has(normalizedKey)
    ) {
      out[k] = v;
    }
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

    const limited = await checkRateLimitAsync(request, 'feedback', {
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

    const isRectificationCalibration = category === 'rectification_calibration';
    const isReadingCalibration = category === 'reading_calibration';
    const isCalibration = isRectificationCalibration || isReadingCalibration;

    const rectificationCalibrationData = isRectificationCalibration
      ? sanitizeCalibrationPayload(body['calibrationData'])
      : null;
    const readingCalibrationData = isReadingCalibration
      ? sanitizeReadingCalibrationPayload(body['calibrationData'])
      : null;
    const calibrationData = rectificationCalibrationData ?? readingCalibrationData;

    if (isRectificationCalibration && !rectificationCalibrationData) {
      return errorResponse(
        400,
        'VALIDATION_ERROR',
        'Dữ liệu hiệu chuẩn giờ sinh không hợp lệ (cần predictedBranch, trueBranch 0..11, top1ProbPct, askedCount).',
      );
    }
    if (isReadingCalibration && !readingCalibrationData) {
      return errorResponse(
        400,
        'VALIDATION_ERROR',
        'Dữ liệu hiệu chuẩn luận giải không hợp lệ (cần chartSha256, readingMode, topic, isMatch).',
      );
    }

    // Strict Zero-PII: calibration issues never accept free-text message, contact, chartContext, or arbitrary pagePath/viewport
    const effectiveRating = isCalibration ? null : rating;
    const message = isCalibration ? '' : cleanText(body['message'], 2000);
    const contact = isCalibration ? '' : cleanText(body['contact'], 120);
    const rawPagePath = cleanText(body['pagePath'], 160);
    const pagePath = isCalibration
      ? /^\/[a-zA-Z0-9/_-]{0,60}$/.test(rawPagePath)
        ? rawPagePath
        : ''
      : rawPagePath;
    const rawViewport = cleanText(body['viewport'], 40);
    const viewport = isCalibration
      ? /^\d{2,5}x\d{2,5}$/.test(rawViewport)
        ? rawViewport
        : ''
      : rawViewport;
    const includeChartContext = !isCalibration && body['includeChartContext'] !== false;
    const chartContext = includeChartContext ? sanitizeChartContext(body['chartContext']) : null;

    if (!isCalibration && effectiveRating === null && message.length < 3) {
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
    const referenceId = isReadingCalibration
      ? `rcal-${Date.now().toString(36)}`
      : isRectificationCalibration
        ? `cal-${Date.now().toString(36)}`
        : `fb-${Date.now().toString(36)}`;
    const safeChartContext = stripBirthPiiFromChartContext(chartContext);
    const baseStructuredPayload = {
      schemaVersion: '1.0.0',
      referenceId,
      submittedAt,
      rating: effectiveRating,
      category,
      categoryVi: CATEGORY_TITLES[category],
      message,
      ...(pagePath ? { pagePath } : {}),
      ...(viewport ? { viewport } : {}),
      ...(safeChartContext ? { chartContext: safeChartContext } : {}),
      ...(calibrationData ? { calibrationData } : {}),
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

    const summarySnippet =
      isReadingCalibration && readingCalibrationData
        ? `topic=${readingCalibrationData.topic} mode=${readingCalibrationData.readingMode} match=${readingCalibrationData.isMatch} tags=${readingCalibrationData.lifeEventTags.length}`
        : isRectificationCalibration && rectificationCalibrationData
          ? `pred=${rectificationCalibrationData.predictedBranch} true=${rectificationCalibrationData.trueBranch} match=${rectificationCalibrationData.isMatch} asked=${rectificationCalibrationData.askedCount}`
          : sanitizeGitHubMarkdown(
              (message || `${CATEGORY_TITLES[category]} (${effectiveRating ?? '-'} sao)`).replace(/\s+/g, ' '),
            ).slice(0, 72);
    const ratingTag = isCalibration
      ? '[Calibration]'
      : effectiveRating !== null
        ? `[${effectiveRating}★]`
        : '[Góp ý]';
    const issueTitle = isReadingCalibration
      ? `[ReadingCalibration] ${summarySnippet}`
      : isRectificationCalibration
        ? `[RectificationCalibration] ${summarySnippet}`
        : `[UserFeedback]${ratingTag}[${category}] ${summarySnippet}`;

    const safeMessage = isReadingCalibration
      ? '_(Dữ liệu hiệu chuẩn Độ khớp Luận giải 100% ẩn danh — không chứa thông tin định danh cá nhân)_'
      : isRectificationCalibration
        ? '_(Dữ liệu hiệu chuẩn Khảo Giờ Sinh 100% ẩn danh — không chứa thông tin định danh cá nhân)_'
        : message
          ? sanitizeGitHubMarkdown(message)
          : '_(Người dùng chỉ gửi đánh giá sao)_';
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
      `- **Đánh giá:** ${effectiveRating !== null ? `${'★'.repeat(effectiveRating)}${'☆'.repeat(5 - effectiveRating)} (${effectiveRating}/5)` : 'Không chọn sao'}`,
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

    const issueLabels = isReadingCalibration
      ? ['calibration-data', 'reading-calibration']
      : isRectificationCalibration
        ? ['calibration-data', 'cat:rectification_calibration']
        : ['user-feedback', `cat:${category}`, ...(effectiveRating !== null ? [`rating:${effectiveRating}`] : [])];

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
          labels: issueLabels,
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
