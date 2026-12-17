import type { ReadingModeId } from './readingPrefs';
import { sanitizeLegacyTuViScoreText } from './classicalPulseLabels';
import { getTurnstileToken } from './turnstile';
import type {
  WebExpertQaAnswer,
  WebExpertReportViewModel,
  WebFullBundle,
} from '../types/viewModels';

export const DEFAULT_AI_WORKER_URL = 'https://vanmenh-ai.toanhinh1977.workers.dev';

export function getAiWorkerBaseUrl(): string {
  const fromEnv = (import.meta as unknown as { env?: Record<string, string> }).env
    ?.VITE_AI_WORKER_URL;
  return (fromEnv && fromEnv.trim()) || DEFAULT_AI_WORKER_URL;
}

export function buildReadingModeDirective(readingMode: ReadingModeId): string {
  if (readingMode === 'expert') {
    return [
      '[CHẾ ĐỘ ĐỌC: CHUYÊN SÂU — CẤU TRÚC HỌC THUẬT 4 PHẦN]',
      'Trình bày đúng 4 mục rõ ràng:',
      '1. Cách cục & Miếu/Vượng/Đắc/Hãm của Chính tinh/Phụ tinh chủ chốt;',
      '2. Tam Phương Tứ Chính & Tứ Hóa 4 tầng (Bản Mệnh / Đại Hạn / Lưu Niên / Lưu Nguyệt) cùng Tuần-Triệt;',
      '3. Căn cứ cổ thư (Tử Vi Đẩu Số Toàn Thư / Tam Hợp Phái / Đẩu Số Tuyên Vi) — chỉ trích dẫn nguyên lý phù hợp sao đã an;',
      '4. Định hướng hành động & cách hóa giải thực tế.',
    ].join(' ');
  }
  return [
    '[CHẾ ĐỘ ĐỌC: DỄ HIỂU — CHỐNG LAN MAN]',
    'Trả lời tối đa 4 gạch đầu dòng súc tích bằng tiếng Việt đời thường, thẳng vào ý chính và việc nên làm ngay.',
    'TUYỆT ĐỐI KHÔNG liệt kê danh sách sao dài dòng hay dùng thuật ngữ Hán-Việt chưa giải thích (nếu bắt buộc nhắc, dịch ngay sang ý nghĩa thực tế).',
  ].join(' ');
}

/**
 * Builds a compact, zero-PII deterministic chart evidence summary for Cloudflare Workers AI.
 * Never includes owner name, birth date, birth time, or birthplace coordinates.
 */
export function buildCompactChartSummary(
  bundle: WebFullBundle,
  report: WebExpertReportViewModel,
  readingMode: ReadingModeId,
): string {
  const sheet = bundle.activeSheet;
  const lunar = bundle.temporal.lunarActive;
  const yearCanChi = bundle.temporal.pillars?.lunarYearPillar?.labelVi?.trim() ?? '';
  const lines: string[] = [
    buildReadingModeDirective(readingMode),
    `Phái: ${sheet.siloLabelVi} | ${sheet.yinYangLabelVi ?? ''} | ${sheet.napAmVi} | ${sheet.cucNameVi}`,
    yearCanChi ? `Năm Âm lịch: ${lunar.lunarYear} (${yearCanChi})` : `Năm Âm lịch: ${lunar.lunarYear}`,
  ];
  if (report.annualTransitSummary) {
    const ats = report.annualTransitSummary;
    const atsSummary = readingMode === 'plain' ? ats.plainSummaryVi : ats.expertSummaryVi;
    lines.push(
      `Tổng quan Lưu Niên ${ats.targetYear} (${ats.yearCanChiVi}, ${ats.nominalAge} tuổi): Lưu Niên cung ${ats.luuNienPalaceName} (${ats.luuNienBranchVi}), Tiểu Hạn cung ${ats.tieuHanPalaceName} (${ats.tieuHanBranchVi}). ${atsSummary}`,
    );
  } else if (sheet.luuNienSummary) {
    const lnPalace = sheet.palacesByBranch[sheet.luuNienSummary.luuNienPalaceBranch];
    const thPalace = sheet.palacesByBranch[sheet.luuNienSummary.tieuHanPalaceBranch];
    const lnSihua = sheet.luuNienSihua
      .map((sh) => `${sh.transform}: ${sh.starName} (${sh.palaceName})`)
      .join('; ');
    lines.push(
      `Lưu Niên ${sheet.luuNienSummary.targetYear} (${sheet.luuNienSummary.yearCanChiVi}, ${sheet.luuNienSummary.nominalAge} tuổi Âm): cung Lưu Niên ${lnPalace?.palaceName ?? ''} (${lnPalace?.branchVi ?? ''}), Tiểu Hạn ${thPalace?.palaceName ?? ''} (${thPalace?.branchVi ?? ''})${lnSihua ? ` | Lưu Niên Tứ Hóa: ${lnSihua}` : ''}.`,
    );
  }
  if (report.monthlyWave && report.monthlyWave.length > 0) {
    const peaks = report.monthlyWave
      .filter((m) => m.tag === 'DINH_LOC')
      .map((m) => `T${m.lunarMonth}(${m.palaceName})`);
    const lows = report.monthlyWave
      .filter((m) => m.tag === 'DAY_HAN')
      .map((m) => `T${m.lunarMonth}(${m.palaceName})`);
    const monthDigest = report.monthlyWave
      .map(
        (m) =>
          `T${m.lunarMonth}:${m.palaceName}(${m.tag}${m.sihuaTags.length ? `,${m.sihuaTags.slice(0, 2).join('/')}` : ''})`,
      )
      .join(' | ');
    lines.push(
      `12 Lưu Nguyệt năm ${report.targetYear}: Thuận=${peaks.join(', ') || '—'}; Cần thận trọng=${lows.join(', ') || '—'}. Nhịp 12 tháng: ${monthDigest}.`,
    );
  }
  const keyPalaces = [
    'Mệnh',
    'Quan Lộc',
    'Tài Bạch',
    'Phu Thê',
    'Phúc Đức',
    'Thiên Di',
    'Điền Trạch',
    'Tật Ách',
  ];
  for (const p of sheet.palacesByBranch) {
    if (!keyPalaces.includes(p.palaceName) && !p.isMenh && !p.isThan) continue;
    const majors =
      p.majorStars.length > 0
        ? p.majorStars
            .map(
              (s) =>
                `${s.name}${s.brightness ? `(${s.brightness})` : ''}${s.sihuaTransform ? `[${s.sihuaTransform}]` : ''}`,
            )
            .join(', ')
        : `Vô Chính Diệu (mượn ${p.borrowedMajorStars.map((s) => s.name).join(', ')})`;
    const minors = p.minorStars
      .map((s) => `${s.name}${s.sihuaTransform ? `[${s.sihuaTransform}]` : ''}`)
      .slice(0, 14)
      .join(', ');
    lines.push(
      `Cung ${p.palaceName}${p.isThan ? ' (Thân)' : ''} [${p.stemVi} ${p.branchVi}, ĐH ${p.daiHanStartAge}-${p.daiHanEndAge}]: Chính=${majors}; Phụ=${minors}; Vòng=${p.thaiTueLabel}/${p.trangSinhLabel}${p.tuanTrung ? '/Tuần' : ''}${p.trietLo ? '/Triệt' : ''}.`,
    );
  }
  if (report.headline?.oneMinuteVerdictVi) {
    lines.push(`Nhận định tất định: ${sanitizeLegacyTuViScoreText(report.headline.oneMinuteVerdictVi)}`);
  }
  return lines.join('\n').slice(0, 5800);
}

export function buildDeterministicEvidenceSummary(answer: WebExpertQaAnswer): string {
  const palaces = answer.evidence.focusPalaces
    .map((fp) => {
      const stars = [...fp.keyStars.slice(0, 6), ...fp.sihuaTags.slice(0, 3), ...fp.tuanTriet]
        .filter(Boolean)
        .join(', ');
      return `Cung ${fp.palaceName}${fp.branchVi ? ` (${fp.branchVi})` : ''} [${fp.relationVi}]: ${stars || '—'}`;
    })
    .join('\n');
  const citations = answer.evidence.classicalCitations
    .slice(0, 4)
    .map((c) => `- ${c.sourceVi}: ${c.quoteVi}`)
    .join('\n');

  return [
    `Chủ đề đối chiếu: ${answer.topicLabelVi}`,
    `Kết luận tất định: ${sanitizeLegacyTuViScoreText(answer.verdictVi)}`,
    `Sao trọng tâm: ${sanitizeLegacyTuViScoreText(answer.starAnalysisVi)}`,
    `Vận hạn: ${sanitizeLegacyTuViScoreText(answer.timingAnalysisVi)}`,
    `Lưu ý: ${sanitizeLegacyTuViScoreText(answer.cautionAndAdviceVi)}`,
    palaces ? `Các cung đã soi:\n${palaces}` : '',
    citations ? `Nguồn cổ thư đã khớp:\n${citations}` : '',
  ]
    .filter(Boolean)
    .join('\n')
    .slice(0, 2100);
}

export interface WorkerAiChatMessage {
  readonly role: 'user' | 'assistant';
  readonly content: string;
}

export interface WorkerAiChatResponse {
  readonly ok: true;
  readonly replyMarkdown: string;
  readonly model?: string;
  readonly guarded?: boolean;
  readonly guardCategory?: string;
}

export interface WorkerAiChatStreamCallbacks {
  readonly onStatus?: (stage: string) => void;
  readonly onDelta?: (accumulatedText: string) => void;
}

const MIN_TARGET_YEAR = 1900;
const MAX_TARGET_YEAR = 2100;

function clampTargetYear(year: number): number {
  if (!Number.isFinite(year)) return 2026;
  return Math.min(MAX_TARGET_YEAR, Math.max(MIN_TARGET_YEAR, Math.trunc(year)));
}

/**
 * Extracts a target consultation year from a Vietnamese question, falling back to `fallbackYear`.
 * Recognizes explicit 4-digit years (1900..2100) and relative Vietnamese phrases
 * ("năm sau"/"năm tới" -> +1, "năm ngoái"/"năm trước" -> -1), always clamped to [1900, 2100].
 */
export function extractTargetYearFromQuestion(question: string, fallbackYear: number): number {
  const safeFallback = clampTargetYear(fallbackYear);
  const text = question.trim();
  if (!text) return safeFallback;

  // Prefer explicit years associated with year/transit keywords (ignoring "sinh năm YYYY")
  const contextualRe = /(?:sinh\s+)?(?:năm|vận(?:\s+hạn)?|lưu\s+niên)\s*(19\d{2}|20\d{2}|2100)(?!\d)/giu;
  let match: RegExpExecArray | null;
  while ((match = contextualRe.exec(text)) !== null) {
    if (/^sinh\s+/iu.test(match[0])) continue;
    const parsed = Number(match[1]);
    if (Number.isFinite(parsed)) {
      return clampTargetYear(parsed);
    }
  }

  // Fallback to any standalone 4-digit year in [1900, 2100] (skipping birth year mentions)
  const standaloneRe = /(?:^|[^\d])(19\d{2}|20\d{2}|2100)(?!\d)/gu;
  while ((match = standaloneRe.exec(text)) !== null) {
    const prefix = text.slice(Math.max(0, match.index - 12), match.index);
    if (/sinh(?:\s+năm)?\s*$/iu.test(prefix)) continue;
    const parsed = Number(match[1]);
    if (Number.isFinite(parsed)) {
      return clampTargetYear(parsed);
    }
  }

  // Relative Vietnamese year phrases
  if (/(?:^|[^\p{L}\p{N}])(?:năm\s+sau|năm\s+tới|sang\s+năm)(?=$|[^\p{L}\p{N}])/iu.test(text)) {
    return clampTargetYear(safeFallback + 1);
  }
  if (/(?:^|[^\p{L}\p{N}])(?:năm\s+ngoái|năm\s+trước|năm\s+vừa\s+rồi)(?=$|[^\p{L}\p{N}])/iu.test(text)) {
    return clampTargetYear(safeFallback - 1);
  }

  return safeFallback;
}

function stripResidualThinkBlocks(text: string): string {
  if (!text.includes('<think')) return text;
  const withoutClosed = text.replace(/<think\b[^>]*>[\s\S]*?<\/think>/gi, '');
  const openIdx = withoutClosed.search(/<think\b/i);
  return openIdx >= 0 ? withoutClosed.slice(0, openIdx) : withoutClosed;
}

function sanitizeStreamingText(raw: string): string {
  return sanitizeLegacyTuViScoreText(stripResidualThinkBlocks(raw));
}

export async function requestWorkerAiChat(
  params: {
    chartEvidence: string;
    deterministicContext?: string;
    messages: readonly WorkerAiChatMessage[];
    readingMode: ReadingModeId;
  },
  signal?: AbortSignal,
): Promise<WorkerAiChatResponse | null> {
  const baseUrl = getAiWorkerBaseUrl().replace(/\/+$/, '');
  const timeoutController = new AbortController();
  const timeoutId = window.setTimeout(() => timeoutController.abort(), 16_000);

  const onExternalAbort = () => timeoutController.abort();
  if (signal) {
    if (signal.aborted) {
      window.clearTimeout(timeoutId);
      return null;
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const turnstileToken = await getTurnstileToken('ai_chat').catch(() => undefined);
    const resp = await fetch(`${baseUrl}/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chartEvidence: params.chartEvidence,
        deterministicContext: params.deterministicContext,
        messages: params.messages,
        readingMode: params.readingMode,
        tone: params.readingMode === 'expert' ? 'chuyen-gia' : 'thay-so',
        ...(turnstileToken ? { turnstileToken } : {}),
      }),
      signal: timeoutController.signal,
    });
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      ok?: unknown;
      replyMarkdown?: unknown;
      model?: unknown;
      guarded?: unknown;
      guardCategory?: unknown;
    };
    if (data.ok !== true || typeof data.replyMarkdown !== 'string' || !data.replyMarkdown.trim()) {
      return null;
    }
    return {
      ok: true,
      replyMarkdown: sanitizeLegacyTuViScoreText(data.replyMarkdown.trim()),
      model: typeof data.model === 'string' ? data.model : undefined,
      guarded: data.guarded === true,
      guardCategory: typeof data.guardCategory === 'string' ? data.guardCategory : undefined,
    };
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export async function streamWorkerAiChat(
  params: {
    chartEvidence: string;
    deterministicContext?: string;
    messages: readonly WorkerAiChatMessage[];
    readingMode: ReadingModeId;
    tone?: 'thay-so' | 'chuyen-gia';
  },
  callbacks: WorkerAiChatStreamCallbacks = {},
  signal?: AbortSignal,
): Promise<WorkerAiChatResponse | null> {
  const baseUrl = getAiWorkerBaseUrl().replace(/\/+$/, '');
  const timeoutController = new AbortController();
  const timeoutId = globalThis.setTimeout(() => timeoutController.abort(), 22_000);

  const onExternalAbort = () => timeoutController.abort();
  if (signal) {
    if (signal.aborted) {
      globalThis.clearTimeout(timeoutId);
      return null;
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  try {
    const turnstileToken = await getTurnstileToken('ai_chat', timeoutController.signal).catch(
      () => undefined,
    );
    if (timeoutController.signal.aborted) return null;

    const resp = await fetch(`${baseUrl}/ai/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({
        chartEvidence: params.chartEvidence,
        deterministicContext: params.deterministicContext,
        messages: params.messages,
        readingMode: params.readingMode,
        tone: params.tone ?? (params.readingMode === 'expert' ? 'chuyen-gia' : 'thay-so'),
        stream: true,
        ...(turnstileToken ? { turnstileToken } : {}),
      }),
      signal: timeoutController.signal,
    });
    if (!resp.ok) return null;

    const contentType = (resp.headers.get('Content-Type') ?? '').toLowerCase();
    if (contentType.includes('application/json') || !resp.body) {
      const data = (await resp.json()) as {
        ok?: unknown;
        replyMarkdown?: unknown;
        model?: unknown;
        guarded?: unknown;
        guardCategory?: unknown;
      };
      if (data?.ok !== true || typeof data.replyMarkdown !== 'string' || !data.replyMarkdown.trim()) {
        return null;
      }
      const safe = sanitizeStreamingText(data.replyMarkdown).trim();
      if (!safe) return null;
      callbacks.onDelta?.(safe);
      return {
        ok: true,
        replyMarkdown: safe,
        model: typeof data.model === 'string' ? data.model : undefined,
        guarded: data.guarded === true,
        guardCategory: typeof data.guardCategory === 'string' ? data.guardCategory : undefined,
      };
    }

    reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let rawAccumulated = '';
    let lastEmittedSafe = '';
    let model: string | undefined;
    let guarded = false;
    let guardCategory: string | undefined;

    const processEventBlock = (block: string) => {
      const lines = block.split('\n');
      let eventName = 'message';
      const dataParts: string[] = [];

      for (const rawLine of lines) {
        const line = rawLine.trimEnd();
        if (!line || line.startsWith(':')) continue;
        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim().toLowerCase() || 'message';
        } else if (line.startsWith('data:')) {
          dataParts.push(line.slice(5).trimStart());
        }
      }

      if (dataParts.length === 0) return;
      const dataStr = dataParts.join('\n').trim();
      if (!dataStr || dataStr === '[DONE]') return;

      let parsed: Record<string, unknown> | null = null;
      try {
        const json = JSON.parse(dataStr) as unknown;
        if (json && typeof json === 'object' && !Array.isArray(json)) {
          parsed = json as Record<string, unknown>;
        }
      } catch {
        return;
      }
      if (!parsed) return;

      if (eventName === 'status') {
        if (typeof parsed.stage === 'string' && parsed.stage.trim()) {
          callbacks.onStatus?.(parsed.stage.trim());
        }
        return;
      }

      if (eventName === 'done') {
        if (typeof parsed.model === 'string') model = parsed.model;
        if (parsed.guarded === true) guarded = true;
        if (typeof parsed.guardCategory === 'string') guardCategory = parsed.guardCategory;
        if (typeof parsed.replyMarkdown === 'string' && !rawAccumulated) {
          rawAccumulated = parsed.replyMarkdown;
          const safe = sanitizeStreamingText(rawAccumulated);
          if (safe && safe !== lastEmittedSafe) {
            lastEmittedSafe = safe;
            callbacks.onDelta?.(safe);
          }
        }
        return;
      }

      const deltaChunk =
        typeof parsed.delta === 'string'
          ? parsed.delta
          : typeof parsed.response === 'string'
            ? parsed.response
            : null;
      if (deltaChunk !== null) {
        rawAccumulated += deltaChunk;
        const safe = sanitizeStreamingText(rawAccumulated);
        if (safe !== lastEmittedSafe) {
          lastEmittedSafe = safe;
          callbacks.onDelta?.(safe);
        }
        return;
      }

      if (typeof parsed.stage === 'string' && parsed.stage.trim()) {
        callbacks.onStatus?.(parsed.stage.trim());
      }
    };

    while (true) {
      if (timeoutController.signal.aborted) return null;
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        buffer += decoder.decode(value, { stream: true }).replace(/\r\n?/g, '\n');
        let boundaryIdx: number;
        while ((boundaryIdx = buffer.indexOf('\n\n')) !== -1) {
          const block = buffer.slice(0, boundaryIdx);
          buffer = buffer.slice(boundaryIdx + 2);
          if (block.trim()) {
            processEventBlock(block);
          }
        }
      }
    }

    buffer += decoder.decode().replace(/\r\n?/g, '\n');
    if (buffer.trim()) {
      for (const block of buffer.split('\n\n')) {
        if (block.trim()) {
          processEventBlock(block);
        }
      }
    }

    if (timeoutController.signal.aborted) return null;
    const finalReply = sanitizeStreamingText(rawAccumulated).trim();
    if (!finalReply) return null;
    if (finalReply !== lastEmittedSafe) {
      callbacks.onDelta?.(finalReply);
    }

    return {
      ok: true,
      replyMarkdown: finalReply,
      model,
      guarded,
      guardCategory,
    };
  } catch {
    return null;
  } finally {
    if (reader) {
      void reader.cancel().catch(() => undefined);
    }
    globalThis.clearTimeout(timeoutId);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}
