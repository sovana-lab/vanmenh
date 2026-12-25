import type { ReadingModeId } from './readingPrefs';
import { sanitizeLegacyTuViScoreText } from './classicalPulseLabels';
import { getTurnstileToken } from './turnstile';
import type {
  WebExpertQaAnswer,
  WebExpertReportViewModel,
  WebFullBundle,
} from '../types/viewModels';
import {
  READING_CHAPTER_FOCUS_TOPICS,
  type ReadingChapterId,
} from '../../../../shared/contracts/index.js';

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
  targetYearOverride?: number,
): string {
  const sheet = bundle.activeSheet;
  const lunar = bundle.temporal.lunarActive;
  const yearCanChi = bundle.temporal.pillars?.lunarYearPillar?.labelVi?.trim() ?? '';
  const isInvariantMode = report.mode === 'INVARIANT_ONLY' || Boolean(sheet.isInvariantMasked);
  const overrideYear =
    typeof targetYearOverride === 'number' && Number.isFinite(targetYearOverride)
      ? Math.trunc(targetYearOverride)
      : undefined;
  const isCrossYear = overrideYear !== undefined && overrideYear !== report.targetYear;

  const lines: string[] = [];
  if (isInvariantMode) {
    lines.push(
      '[CHẾ ĐỘ BẢO TOÀN · CHƯA RÕ GIỜ SINH: CHỈ LUẬN THEO BÁT TỰ 3 TRỤ, TUYỆT ĐỐI KHÔNG SUY DIỄN 12 CUNG TỬ VI]',
    );
  }
  if (isCrossYear) {
    lines.push(
      `[NĂM ĐANG HỎI: ${overrideYear} — chỉ bám dữ kiện năm ${overrideYear} từ CĂN CỨ ĐỐI CHIẾU TẤT ĐỊNH, không trộn với năm ${report.targetYear}]`,
    );
  }

  lines.push(
    buildReadingModeDirective(readingMode),
    `Phái: ${sheet.siloLabelVi} | ${sheet.yinYangLabelVi ?? ''} | ${sheet.napAmVi} | ${sheet.cucNameVi}`,
    yearCanChi ? `Năm Âm lịch: ${lunar.lunarYear} (${yearCanChi})` : `Năm Âm lịch: ${lunar.lunarYear}`,
  );

  if (!isInvariantMode) {
    if (!isCrossYear) {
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
  }
  if (report.headline?.oneMinuteVerdictVi) {
    lines.push(`Nhận định tất định: ${sanitizeLegacyTuViScoreText(report.headline.oneMinuteVerdictVi)}`);
  }
  const chapterDigest = (report.chapters ?? [])
    .map((ch) => {
      const hl = (ch.layer1Practical?.highlightsVi ?? []).slice(0, 2).join(' · ');
      const bl = ch.layer1Practical?.bottomLineVi?.trim() ?? '';
      const line = `${ch.number}. ${ch.shortTitleVi}: ${bl}${hl ? ` [${hl}]` : ''}`;
      return line.length > 320 ? `${line.slice(0, 317)}…` : line;
    })
    .filter((l) => l.trim().length > 0);
  if (chapterDigest.length > 0) {
    lines.push('Tóm tắt 6 chương (để trả lời sâu hơn, bám đúng các ý này):');
    lines.push(...chapterDigest);
  }
  return lines.join('\n').slice(0, 7000);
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

export type WorkerAiChatStreamStatus =
  | '403'
  | '429'
  | '503'
  | 'aborted'
  | 'network_error';

export type WorkerAiChatStreamResult =
  | (WorkerAiChatResponse & { readonly status?: undefined })
  | {
      readonly ok: false;
      readonly status: WorkerAiChatStreamStatus;
      readonly replyMarkdown?: undefined;
    };

export interface ChapterDeepReadingParams {
  readonly chartHash?: string;
  readonly bundle?: WebFullBundle;
  readonly report?: WebExpertReportViewModel;
  readonly chapterId: ReadingChapterId;
  readonly chapterContext?: string;
  readonly readingMode: ReadingModeId;
}

const MIN_TARGET_YEAR = 1900;
const MAX_TARGET_YEAR = 2100;

function clampTargetYear(year: number): number {
  if (!Number.isFinite(year)) {
    return Math.min(MAX_TARGET_YEAR, Math.max(MIN_TARGET_YEAR, new Date().getFullYear()));
  }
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

  // 1. Prefer explicit years associated with year/transit keywords (ignoring birth-year phrases)
  const contextualRe =
    /(?:(?:sinh(?:\s+vào)?|sn|tuổi)\s+)?(?:năm|vận(?:\s+hạn)?|lưu\s+niên)\s*(19\d{2}|20\d{2}|2100)(?!\d)/giu;
  let match: RegExpExecArray | null;
  while ((match = contextualRe.exec(text)) !== null) {
    if (/^(?:sinh|sn|tuổi)\b/iu.test(match[0])) continue;
    const parsed = Number(match[1]);
    if (Number.isFinite(parsed)) {
      return clampTargetYear(parsed);
    }
  }

  // 2. Relative Vietnamese year phrases before bare standalone 4-digit numbers
  if (/(?:^|[^\p{L}\p{N}])(?:năm\s+sau|năm\s+tới|sang\s+năm)(?=$|[^\p{L}\p{N}])/iu.test(text)) {
    return clampTargetYear(safeFallback + 1);
  }
  if (/(?:^|[^\p{L}\p{N}])(?:năm\s+ngoái|năm\s+trước|năm\s+vừa\s+rồi)(?=$|[^\p{L}\p{N}])/iu.test(text)) {
    return clampTargetYear(safeFallback - 1);
  }

  // 3. Fallback to any standalone 4-digit year in [1900, 2100] (skipping dates, decimals like .2028, phones, currency, birth years; allowing sentence-ending punctuation)
  const standaloneRe = /(?<![\d/.-])(19\d{2}|20\d{2}|2100)(?![\d/-])(?!\.\d)/gu;
  while ((match = standaloneRe.exec(text)) !== null) {
    const startIdx = match.index;
    const endIdx = startIdx + match[1]!.length;
    const prefix = text.slice(Math.max(0, startIdx - 24), startIdx);
    if (/(?:sinh(?:\s+vào)?(?:\s+năm)?|sn|tuổi)\s*[:.,-]?\s*$/iu.test(prefix)) continue;
    const suffix = text.slice(endIdx, endIdx + 16);
    if (/^\s*(?:đô(?:\s*la)?|usd|\$|triệu|tỷ|tỉ|k(?![\p{L}\p{N}])|vnđ|vnd|đồng)(?=$|[^\p{L}\p{N}])/iu.test(suffix)) {
      continue;
    }
    const parsed = Number(match[1]);
    if (Number.isFinite(parsed)) {
      return clampTargetYear(parsed);
    }
  }

  return safeFallback;
}

export function stripResidualThinkBlocks(text: string): string {
  if (!/<\/?think\b/i.test(text)) return text;
  let cleaned = text;
  let prev = '';
  for (let i = 0; i < 6 && cleaned !== prev; i += 1) {
    prev = cleaned;
    cleaned = cleaned.replace(/<think\b[^>]*>(?:(?!<think\b)[\s\S])*?<\/think>/gi, '');
  }
  cleaned = cleaned.replace(/<think\b[^>]*>[\s\S]*$/i, '');
  cleaned = cleaned.replace(/<\/think\s*>/gi, '');
  return cleaned;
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
  const turnstileToken = await getTurnstileToken('ai_chat').catch(() => undefined);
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
    const safeReply = sanitizeStreamingText(data.replyMarkdown).trim();
    if (!safeReply) return null;
    return {
      ok: true,
      replyMarkdown: safeReply,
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

const CHAPTER_DEEP_READING_CACHE = new Map<string, string>();
const CHAPTER_DEEP_READING_CACHE_MAX = 40;

function readChartHash(params: ChapterDeepReadingParams): string | null {
  if (params.chartHash?.trim()) return params.chartHash.trim();
  if (params.bundle?.chartSha256?.trim()) return params.bundle.chartSha256.trim();
  return null;
}

export async function streamChapterDeepReading(
  params: ChapterDeepReadingParams,
  callbacks: WorkerAiChatStreamCallbacks = {},
  signal?: AbortSignal,
): Promise<WorkerAiChatStreamResult> {
  const chartHash = readChartHash(params);
  const cacheKey = chartHash ? `${chartHash}|${params.chapterId}|${params.readingMode}` : null;
  const cached = cacheKey ? CHAPTER_DEEP_READING_CACHE.get(cacheKey) : undefined;
  if (cached) {
    callbacks.onDelta?.(cached);
    return { ok: true, replyMarkdown: cached };
  }

  const chapterTopic = READING_CHAPTER_FOCUS_TOPICS[params.chapterId];
  const chartEvidence =
    params.bundle && params.report
      ? buildCompactChartSummary(params.bundle, params.report, params.readingMode)
      : `Mã lá số: ${readChartHash(params)} | Chương: ${params.chapterId}`;
  const deterministicContext = params.chapterContext?.trim()
    ? params.chapterContext.trim().slice(0, 500)
    : `Chương đọc sâu: ${chapterTopic}. Giữ nội dung ngắn gọn, đúng căn cứ lá số.`;
  const prompt =
    `${params.readingMode === 'expert' ? 'Phân tích chuyên sâu' : 'Giải thích dễ hiểu'} ` +
    `cho chương "${chapterTopic}". Chỉ dựa trên ngữ cảnh chương và căn cứ lá số đã cho; ` +
    'không khẳng định quá mức, không đưa chẩn đoán y tế hay lời tiên đoán chết chóc.';

  const result = await streamWorkerAiChat(
    {
      chartEvidence,
      deterministicContext,
      messages: [{ role: 'user', content: prompt }],
      readingMode: params.readingMode,
      tone: params.readingMode === 'expert' ? 'chuyen-gia' : 'thay-so',
    },
    callbacks,
    signal,
  );

  if (cacheKey && result.ok && result.replyMarkdown.trim()) {
    if (CHAPTER_DEEP_READING_CACHE.size >= CHAPTER_DEEP_READING_CACHE_MAX) {
      const oldestKey = CHAPTER_DEEP_READING_CACHE.keys().next().value as string | undefined;
      if (oldestKey) CHAPTER_DEEP_READING_CACHE.delete(oldestKey);
    }
    CHAPTER_DEEP_READING_CACHE.set(cacheKey, result.replyMarkdown);
  }
  return result;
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
): Promise<WorkerAiChatStreamResult> {
  const baseUrl = getAiWorkerBaseUrl().replace(/\/+$/, '');
  if (signal?.aborted) return { ok: false, status: 'aborted' };

  let turnstileToken: string | undefined;
  try {
    turnstileToken = (await getTurnstileToken('ai_chat')) ?? undefined;
  } catch {
    turnstileToken = undefined;
  }
  if (signal?.aborted) return { ok: false, status: 'aborted' };

  const timeoutController = new AbortController();
  const timeoutId = globalThis.setTimeout(() => timeoutController.abort(), 22_000);
  const onExternalAbort = () => timeoutController.abort();
  if (signal) signal.addEventListener('abort', onExternalAbort, { once: true });
  let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  try {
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
    if (resp.status === 403) return { ok: false, status: '403' };
    if (resp.status === 429) return { ok: false, status: '429' };
    if (resp.status === 503) return { ok: false, status: '503' };
    if (!resp.ok) return { ok: false, status: 'network_error' };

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
        return { ok: false, status: 'network_error' };
      }
      const safe = sanitizeStreamingText(data.replyMarkdown).trim();
      if (!safe) return { ok: false, status: 'network_error' };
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
    let receivedDone = false;
    let receivedError = false;

    const processEventBlock = (block: string) => {
      if (receivedError) return;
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

      if (eventName === 'error') {
        receivedError = true;
        rawAccumulated = '';
        return;
      }

      if (dataParts.length === 0) return;
      const dataStr = dataParts.join('\n').trim();
      if (!dataStr) return;
      if (dataStr === '[DONE]') {
        receivedDone = true;
        return;
      }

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
        if (parsed.aborted === true) {
          receivedError = true;
          rawAccumulated = '';
          return;
        }
        receivedDone = true;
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
      if (timeoutController.signal.aborted) return { ok: false, status: 'aborted' };
      if (receivedError) return { ok: false, status: 'network_error' };
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        buffer += decoder.decode(value, { stream: true });
        // Hold trailing '\r' so a CRLF split across two chunks never creates a false '\n\n' boundary
        const trailingCr = buffer.endsWith('\r');
        const processable = trailingCr ? buffer.slice(0, -1) : buffer;
        let rest = processable.replace(/\r\n?/g, '\n');
        let boundaryIdx: number;
        while ((boundaryIdx = rest.indexOf('\n\n')) !== -1) {
          const block = rest.slice(0, boundaryIdx);
          rest = rest.slice(boundaryIdx + 2);
          if (block.trim()) {
            processEventBlock(block);
            if (receivedError) return { ok: false, status: 'network_error' };
          }
        }
        buffer = trailingCr ? `${rest}\r` : rest;
      }
    }

    buffer += decoder.decode();
    const tailNormalized = buffer.replace(/\r\n?/g, '\n');
    if (tailNormalized.trim()) {
      for (const block of tailNormalized.split('\n\n')) {
        if (block.trim()) {
          processEventBlock(block);
          if (receivedError) return { ok: false, status: 'network_error' };
        }
      }
    }

    if (timeoutController.signal.aborted) return { ok: false, status: 'aborted' };
    if (receivedError || !receivedDone) return { ok: false, status: 'network_error' };
    const finalReply = sanitizeStreamingText(rawAccumulated).trim();
    if (!finalReply) return { ok: false, status: 'network_error' };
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
  } catch (error) {
    if (signal?.aborted || timeoutController.signal.aborted) {
      return { ok: false, status: 'aborted' };
    }
    if (error instanceof TypeError) return { ok: false, status: 'network_error' };
    return { ok: false, status: 'network_error' };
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
