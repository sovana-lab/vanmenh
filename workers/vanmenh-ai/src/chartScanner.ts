// RAM-only Hybrid Vision Chart Scanner for POST /ai/scan-chart.
// Zero-PII: NEVER log image base64, raw LLM output, or personal birth fields.

export type ChartScanMode = 'full_birth_data' | 'partial_palaces' | 'unrecognized';
export type ChartScanConfidence = 'high' | 'medium' | 'low';

export interface ChartScanBirthData {
  fullName?: string;
  gender?: 'male' | 'female';
  calendarMode?: 'solar' | 'lunar';
  year?: number;
  month?: number;
  day?: number;
  isLeapMonth?: boolean;
  hour?: number;
  minute?: number;
  shichenBranch?: number;
  hourCertaintyMode?: 'EXACT' | 'SHICHEN' | 'UNKNOWN';
  birthLocation?: string;
}

export interface ChartScanDetectedChart {
  menhBranch?: string;
  thanBranch?: string;
  menhStars?: string[];
  cucName?: string;
  banMenh?: string;
  amDuong?: string;
}

export interface ChartScanResult {
  ok: true;
  mode: ChartScanMode;
  confidence: ChartScanConfidence;
  provider?: string;
  birthData?: ChartScanBirthData;
  detectedChart?: ChartScanDetectedChart;
  detectedSourceSchool?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' | null;
  visualCues?: string[];
  warnings: string[];
}

export interface ScanChartRequestBody {
  imageBase64?: unknown;
  mimeType?: unknown;
  turnstileToken?: unknown;
}

export interface ScanChartAiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

export interface ScanChartRateLimitBinding {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

export interface ScanChartEnv {
  AI: ScanChartAiBinding;
  GEMINI_API_KEY?: string;
  SYNTH_RATE_LIMITER?: ScanChartRateLimitBinding;
  TURNSTILE_SECRET?: string;
  TURNSTILE_HOSTNAMES?: string;
}

export interface ScanChartDeps {
  getClientIp(request: Request): string;
  enforceRateLimit(
    binding: ScanChartRateLimitBinding | undefined,
    bindingKey: string,
    fallbackKey: string,
    fallbackLimit: number,
    fallbackWindowMs: number,
  ): Promise<{ allowed: boolean; retryAfterSec: number }>;
  readJsonBodyWithCap<T>(
    request: Request,
    maxBytes: number,
  ): Promise<{ ok: true; data: T } | { ok: false; reason: 'too_large' | 'invalid_json' }>;
  verifyWorkerTurnstile(
    request: Request,
    env: ScanChartEnv,
    tokenFromBody: unknown,
    expectedAction: string,
  ): Promise<{ ok: true } | { ok: false; error: string }>;
  jsonResponse(
    body: unknown,
    status: number,
    baseHeaders: Record<string, string>,
    extraHeaders?: Record<string, string>,
  ): Response;
  redactForLog(input: string, secrets?: readonly (string | undefined)[]): string;
}

export const MAX_SCAN_BODY_BYTES = 1_572_864; // 1.5 MiB
const MAX_DECODED_IMAGE_BYTES = 1_200_000;
const ALLOWED_SCAN_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const GEMINI_VISION_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.6-flash',
] as const;
const CF_VISION_MODELS = [
  '@cf/google/gemma-4-26b-a4b-it',
  '@cf/mistralai/mistral-small-3.1-24b-instruct',
  '@cf/meta/llama-4-scout-17b-16e-instruct',
] as const;
const PROVIDER_TIMEOUT_MS = 18_000;

export const BRANCH_NAMES = [
  'Tý',
  'Sửu',
  'Dần',
  'Mão',
  'Thìn',
  'Tỵ',
  'Ngọ',
  'Mùi',
  'Thân',
  'Dậu',
  'Tuất',
  'Hợi',
] as const;

export const SHICHEN_REPRESENTATIVE_HOUR = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22] as const;

const DIACRITIC_BRANCH_ENTRIES: ReadonlyArray<readonly [string, number]> = [
  ['tý', 0],
  ['tí', 0],
  ['sửu', 1],
  ['dần', 2],
  ['mão', 3],
  ['mẹo', 3],
  ['thìn', 4],
  ['tỵ', 5],
  ['tị', 5],
  ['ngọ', 6],
  ['mùi', 7],
  ['thân', 8],
  ['dậu', 9],
  ['tuất', 10],
  ['hợi', 11],
];

const ASCII_UNAMBIGUOUS_BRANCH_ENTRIES: ReadonlyArray<readonly [string, number]> = [
  ['suu', 1],
  ['dan', 2],
  ['mao', 3],
  ['meo', 3],
  ['thin', 4],
  ['ngo', 6],
  ['mui', 7],
  ['than', 8],
  ['dau', 9],
  ['tuat', 10],
  ['hoi', 11],
];

const DATA_URL_RE = /^data:([^;,]+);base64,([\s\S]+)$/i;
const BASE64_CLEAN_RE = /^[A-Za-z0-9+/]+={0,2}$/;

const VISION_EXTRACTION_PROMPT = `Bạn là bộ trích xuất dữ liệu ảnh lá số Tử Vi Việt Nam.
Chỉ trả về DUY NHẤT một JSON object hợp lệ (không markdown, không giải thích).
Nếu trường nào bị che (***, mờ, không có), để null. TUYỆT ĐỐI KHÔNG tự suy đoán hay bịa thông tin.

Schema JSON bắt buộc:
{
  "confidence": "high" | "medium" | "low",
  "birthData": {
    "fullName": string | null,
    "gender": "male" | "female" | null,
    "calendarMode": "solar" | "lunar" | null,
    "year": number | null,
    "month": number | null,
    "day": number | null,
    "isLeapMonth": boolean | null,
    "hour": number | null,
    "minute": number | null,
    "shichenName": string | null,
    "hourCertaintyMode": "EXACT" | "SHICHEN" | "UNKNOWN" | null,
    "birthLocation": string | null
  },
  "detectedChart": {
    "menhBranch": string | null,
    "thanBranch": string | null,
    "menhStars": string[] | null,
    "cucName": string | null,
    "banMenh": string | null,
    "amDuong": string | null
  },
  "detectedSourceSchool": "nam-phai" | "toan-thu" | "bac-phai-phi-tinh" | null,
  "visualCues": string[],
  "warnings": string[]
}

Quy tắc:
- Ưu tiên ngày Dương lịch (calendarMode: "solar") nếu lá số ghi cả Dương lịch lẫn Âm lịch. Chỉ chọn "lunar" nếu ảnh CHỈ có ngày Âm lịch.
- Nếu giờ sinh chỉ ghi Can Chi (ví dụ "Giờ Ngọ", "Bính Tý"), điền "shichenName" (ví dụ "Ngọ", "Tý"), "hour": null, "minute": null, "hourCertaintyMode": "SHICHEN".
- Nếu giờ sinh ghi cụ thể (ví dụ "14:30" hoặc "1 giờ 45"), điền "hour", "minute", "hourCertaintyMode": "EXACT".
- "menhBranch" và "thanBranch" là tên Địa Chi của cung Mệnh và cung Thân (Tý/Sửu/Dần/Mão/Thìn/Tỵ/Ngọ/Mùi/Thân/Dậu/Tuất/Hợi).
- "menhStars" chỉ liệt kê chính tinh tọa thủ tại cung Mệnh (tối đa 4 sao).
- "detectedSourceSchool": nhận diện phái hiển thị trên ảnh ("nam-phai" nếu có Tuần/Triệt, Vòng Thái Tuế, độ sáng M/V/Đ/H kiểu Việt Nam; "bac-phai-phi-tinh" nếu có mũi tên Phi Hóa, A/B/C/D, Tự Hóa; "toan-thu" nếu theo bố cục cổ điển Toàn Thư; nếu không rõ để null).
- "visualCues": tối đa 5 nhận xét ngắn gọn quan sát trực tiếp trên ảnh lá số (ví dụ: "Có ký hiệu Tuần/Triệt tại trục Mệnh–Thân", "Hiển thị mũi tên Phi Hóa", "Mệnh tọa Chính tinh X"). TUYỆT ĐỐI KHÔNG đưa họ tên hay ngày sinh vào visualCues.
- Nếu ảnh KHÔNG phải lá số Tử Vi, đặt tất cả các trường thành null, confidence: "low", warnings: ["Ảnh không phải lá số Tử Vi."].`;

function stripDiacritics(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase();
}

export function normalizeBranchIndex(raw: unknown): number | undefined {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw <= 11) {
    return raw;
  }
  if (typeof raw !== 'string') return undefined;
  const nfc = raw.normalize('NFC').trim().toLowerCase();
  if (!nfc) return undefined;

  const cleaned = nfc
    .replace(/^\s*(?:giờ|gio|cung|mệnh|menh|thân|than)\s+/i, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[.,;:!?/\\|-]+/g, ' ')
    .trim();

  const tokens = cleaned.split(/\s+/).filter(Boolean);
  // Check exact diacritic matches from the end (handles "Bính Tý", "Giáp Ngọ", "Tỵ")
  for (let i = tokens.length - 1; i >= 0; i -= 1) {
    const tok = tokens[i]!;
    for (const [label, idx] of DIACRITIC_BRANCH_ENTRIES) {
      if (tok === label) return idx;
    }
  }
  // Check substring matches for diacritic entries only when exact token didn't hit
  for (const [label, idx] of DIACRITIC_BRANCH_ENTRIES) {
    const re = new RegExp(`(?:^|[^\\p{L}])${label}(?=$|[^\\p{L}])`, 'u');
    if (re.test(cleaned)) return idx;
  }
  // Unambiguous ASCII fallback (intentionally skips bare "ty" to avoid Tý vs Tỵ collision)
  const asciiTokens = tokens.map((t) => stripDiacritics(t));
  for (let i = asciiTokens.length - 1; i >= 0; i -= 1) {
    const tok = asciiTokens[i]!;
    if (tok === 'ti') return 0;
    for (const [label, idx] of ASCII_UNAMBIGUOUS_BRANCH_ENTRIES) {
      if (tok === label) return idx;
    }
  }
  return undefined;
}

function isMaskedOrEmpty(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return true;
  if (/^[*xX?.…_\-\s]+$/.test(trimmed)) return true;
  const ascii = stripDiacritics(trimmed);
  return (
    ascii === 'null' ||
    ascii === 'none' ||
    ascii === 'unknown' ||
    ascii === 'da che' ||
    ascii === 'bi che' ||
    ascii === 'an' ||
    ascii === 'khong ro' ||
    ascii === 'n/a'
  );
}

function sanitizeShortString(raw: unknown, maxLen: number): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const cleaned = raw.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!cleaned || isMaskedOrEmpty(cleaned)) return undefined;
  return cleaned.slice(0, maxLen);
}

function toFiniteInt(raw: unknown): number | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.trunc(raw);
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (/^\d{1,4}$/.test(trimmed)) {
      return Number.parseInt(trimmed, 10);
    }
  }
  return undefined;
}

function normalizeGender(raw: unknown): 'male' | 'female' | undefined {
  if (typeof raw !== 'string') return undefined;
  const ascii = stripDiacritics(raw).trim();
  if (!ascii || isMaskedOrEmpty(raw)) return undefined;
  if (ascii === 'male' || ascii === 'm' || /\bnam\b/.test(ascii)) return 'male';
  if (ascii === 'female' || ascii === 'f' || /\bnu\b/.test(ascii)) return 'female';
  return undefined;
}

function normalizeCalendarMode(raw: unknown): 'solar' | 'lunar' | undefined {
  if (typeof raw !== 'string') return undefined;
  const ascii = stripDiacritics(raw).trim();
  if (!ascii) return undefined;
  if (ascii === 'solar' || ascii === 'dl' || ascii.includes('duong')) return 'solar';
  if (ascii === 'lunar' || ascii === 'al' || ascii.includes('am')) return 'lunar';
  return undefined;
}

function normalizeConfidence(raw: unknown): ChartScanConfidence {
  if (raw === 'high' || raw === 'medium' || raw === 'low') return raw;
  return 'medium';
}

function normalizeDetectedSourceSchool(
  raw: unknown,
): 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  if (typeof raw !== 'string') return undefined;
  const ascii = stripDiacritics(raw).trim();
  if (!ascii || isMaskedOrEmpty(raw)) return null;
  if (ascii === 'nam-phai' || ascii.includes('nam phai') || ascii.includes('tan bien')) {
    return 'nam-phai';
  }
  if (ascii === 'toan-thu' || ascii.includes('toan thu') || ascii.includes('co dien')) {
    return 'toan-thu';
  }
  if (
    ascii === 'bac-phai-phi-tinh' ||
    ascii.includes('bac phai') ||
    ascii.includes('phi tinh') ||
    ascii.includes('kham thien')
  ) {
    return 'bac-phai-phi-tinh';
  }
  return null;
}

function extractJsonObject(rawText: string): Record<string, unknown> | null {
  if (!rawText || typeof rawText !== 'string') return null;
  let cleaned = rawText.trim();
  // Remove optional think blocks from reasoning models
  cleaned = cleaned.replace(/<think\b[^>]*>[\s\S]*?<\/think>/gi, '').trim();
  // Strip markdown code fences
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

  const tryParse = (candidate: string): Record<string, unknown> | null => {
    try {
      const parsed: unknown = JSON.parse(candidate);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
      return null;
    } catch {
      return null;
    }
  };

  const direct = tryParse(cleaned);
  if (direct) return direct;

  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return tryParse(cleaned.slice(firstBrace, lastBrace + 1));
  }
  return null;
}

export function normalizeScanOutput(
  rawJson: Record<string, unknown>,
  provider: string,
): ChartScanResult {
  const warnings: string[] = [];
  if (Array.isArray(rawJson.warnings)) {
    for (const item of rawJson.warnings) {
      const msg = sanitizeShortString(item, 180);
      if (msg && !warnings.includes(msg) && warnings.length < 6) {
        warnings.push(msg);
      }
    }
  }

  const rawBirth =
    rawJson.birthData && typeof rawJson.birthData === 'object' && !Array.isArray(rawJson.birthData)
      ? (rawJson.birthData as Record<string, unknown>)
      : {};
  const rawChart =
    rawJson.detectedChart &&
    typeof rawJson.detectedChart === 'object' &&
    !Array.isArray(rawJson.detectedChart)
      ? (rawJson.detectedChart as Record<string, unknown>)
      : {};

  const birthData: ChartScanBirthData = {};
  const fullName = sanitizeShortString(rawBirth.fullName, 80);
  if (fullName) birthData.fullName = fullName;

  const gender = normalizeGender(rawBirth.gender);
  if (gender) birthData.gender = gender;

  const calendarMode = normalizeCalendarMode(rawBirth.calendarMode);
  if (calendarMode) birthData.calendarMode = calendarMode;

  const rawYear = toFiniteInt(rawBirth.year);
  if (rawYear !== undefined) {
    if (rawYear >= 1900 && rawYear <= 2035) {
      birthData.year = rawYear;
    } else {
      warnings.push('Năm sinh đọc được nằm ngoài phạm vi hỗ trợ (1900–2035).');
    }
  }

  const rawMonth = toFiniteInt(rawBirth.month);
  if (rawMonth !== undefined) {
    if (rawMonth >= 1 && rawMonth <= 12) {
      birthData.month = rawMonth;
    } else {
      warnings.push('Tháng sinh đọc được không hợp lệ (1–12).');
    }
  }

  const rawDay = toFiniteInt(rawBirth.day);
  if (rawDay !== undefined) {
    if (rawDay >= 1 && rawDay <= 31) {
      birthData.day = rawDay;
    } else {
      warnings.push('Ngày sinh đọc được không hợp lệ (1–31).');
    }
  }

  if (typeof rawBirth.isLeapMonth === 'boolean' && rawBirth.isLeapMonth) {
    birthData.isLeapMonth = true;
  }

  const rawLocation = sanitizeShortString(rawBirth.birthLocation, 100);
  if (rawLocation) birthData.birthLocation = rawLocation;

  const explicitMode =
    rawBirth.hourCertaintyMode === 'EXACT' ||
    rawBirth.hourCertaintyMode === 'SHICHEN' ||
    rawBirth.hourCertaintyMode === 'UNKNOWN'
      ? rawBirth.hourCertaintyMode
      : undefined;

  const shichenIdx =
    normalizeBranchIndex(rawBirth.shichenBranch) ?? normalizeBranchIndex(rawBirth.shichenName);
  const rawHour = toFiniteInt(rawBirth.hour);
  const rawMinute = toFiniteInt(rawBirth.minute);
  const validHour = rawHour !== undefined && rawHour >= 0 && rawHour <= 23 ? rawHour : undefined;
  const validMinute =
    rawMinute !== undefined && rawMinute >= 0 && rawMinute <= 59 ? rawMinute : 0;

  if (explicitMode === 'UNKNOWN') {
    birthData.hourCertaintyMode = 'UNKNOWN';
  } else if (shichenIdx !== undefined && (explicitMode === 'SHICHEN' || validHour === undefined)) {
    birthData.shichenBranch = shichenIdx;
    birthData.hour = SHICHEN_REPRESENTATIVE_HOUR[shichenIdx]!;
    birthData.minute = 0;
    birthData.hourCertaintyMode = 'SHICHEN';
  } else if (validHour !== undefined) {
    birthData.hour = validHour;
    birthData.minute = validMinute;
    birthData.shichenBranch = shichenIdx ?? Math.floor(((validHour + 1) % 24) / 2);
    birthData.hourCertaintyMode = explicitMode ?? 'EXACT';
  } else if (shichenIdx !== undefined) {
    birthData.shichenBranch = shichenIdx;
    birthData.hour = SHICHEN_REPRESENTATIVE_HOUR[shichenIdx]!;
    birthData.minute = 0;
    birthData.hourCertaintyMode = 'SHICHEN';
  } else {
    birthData.hourCertaintyMode = 'UNKNOWN';
  }

  const detectedChart: ChartScanDetectedChart = {};
  const menhBranchIdx = normalizeBranchIndex(rawChart.menhBranch);
  if (menhBranchIdx !== undefined) {
    detectedChart.menhBranch = BRANCH_NAMES[menhBranchIdx]!;
  }
  const thanBranchIdx = normalizeBranchIndex(rawChart.thanBranch);
  if (thanBranchIdx !== undefined) {
    detectedChart.thanBranch = BRANCH_NAMES[thanBranchIdx]!;
  }
  if (Array.isArray(rawChart.menhStars)) {
    const stars: string[] = [];
    for (const s of rawChart.menhStars) {
      const clean = sanitizeShortString(s, 40);
      if (clean && !stars.includes(clean) && stars.length < 8) {
        stars.push(clean);
      }
    }
    if (stars.length > 0) {
      detectedChart.menhStars = stars;
    }
  }
  const cucName = sanitizeShortString(rawChart.cucName, 60);
  if (cucName) detectedChart.cucName = cucName;
  const banMenh = sanitizeShortString(rawChart.banMenh, 60);
  if (banMenh) detectedChart.banMenh = banMenh;
  const amDuong = sanitizeShortString(rawChart.amDuong, 40);
  if (amDuong) detectedChart.amDuong = amDuong;

  const hasFullDate =
    birthData.year !== undefined &&
    birthData.month !== undefined &&
    birthData.day !== undefined;
  const hasPartialPalaces =
    Boolean(detectedChart.menhBranch) || Boolean(detectedChart.menhStars?.length);

  let mode: ChartScanMode;
  if (hasFullDate) {
    mode = 'full_birth_data';
  } else if (hasPartialPalaces) {
    mode = 'partial_palaces';
  } else {
    mode = 'unrecognized';
  }

  let confidence = normalizeConfidence(rawJson.confidence);
  if (mode === 'unrecognized') {
    confidence = 'low';
    if (warnings.length === 0) {
      warnings.push('Không nhận diện được ngày giờ sinh hoặc cung Mệnh trong ảnh.');
    }
  } else if (mode === 'full_birth_data' && birthData.hourCertaintyMode === 'UNKNOWN' && confidence === 'high') {
    confidence = 'medium';
  }

  const hasBirthFields =
    birthData.year !== undefined ||
    birthData.month !== undefined ||
    birthData.day !== undefined ||
    birthData.gender !== undefined ||
    birthData.fullName !== undefined ||
    birthData.shichenBranch !== undefined ||
    birthData.hour !== undefined;

  const detectedSourceSchool = normalizeDetectedSourceSchool(rawJson.detectedSourceSchool);
  const visualCues: string[] = [];
  if (Array.isArray(rawJson.visualCues)) {
    for (const item of rawJson.visualCues) {
      const cue = sanitizeShortString(item, 120);
      if (cue && !visualCues.includes(cue) && visualCues.length < 5) {
        visualCues.push(cue);
      }
    }
  }

  const hasChartFields = Object.keys(detectedChart).length > 0;

  return {
    ok: true,
    mode,
    confidence,
    provider,
    ...(hasBirthFields ? { birthData } : {}),
    ...(hasChartFields ? { detectedChart } : {}),
    ...(detectedSourceSchool !== undefined ? { detectedSourceSchool } : {}),
    ...(visualCues.length > 0 ? { visualCues } : {}),
    warnings,
  };
}

function decodeBase64ToBytes(base64: string): Uint8Array | null {
  try {
    const binary = atob(base64);
    if (binary.length === 0) return null;
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function extractWorkerAiText(raw: unknown): string {
  if (!raw || typeof raw !== 'object') return '';
  const obj = raw as Record<string, unknown>;
  if (typeof obj.response === 'string') return obj.response;
  if (obj.response && typeof obj.response === 'object' && !Array.isArray(obj.response)) {
    return JSON.stringify(obj.response);
  }
  const choices = obj.choices as Array<{ message?: { content?: unknown } }> | undefined;
  const content = choices?.[0]?.message?.content;
  if (typeof content === 'string') return content;
  return '';
}

async function runWithTimeout<T>(
  work: (signal: AbortSignal) => Promise<T>,
  timeoutMs = PROVIDER_TIMEOUT_MS,
): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await work(ctrl.signal);
  } finally {
    clearTimeout(timer);
  }
}

async function tryGeminiVision(
  base64: string,
  mimeType: string,
  apiKey: string,
  redactForLog: ScanChartDeps['redactForLog'],
): Promise<ChartScanResult | null> {
  for (const model of GEMINI_VISION_MODELS) {
    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
      const resp = await runWithTimeout((signal) =>
        fetch(endpoint, {
          method: 'POST',
          signal,
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  { text: VISION_EXTRACTION_PROMPT },
                  {
                    inlineData: {
                      mimeType,
                      data: base64,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.1,
              maxOutputTokens: 1200,
            },
          }),
        }),
      );

      if (!resp.ok) {
        const errSnippet = redactForLog(await resp.text().catch(() => ''), [apiKey])
          .replace(/\s+/g, ' ')
          .slice(0, 120);
        console.error(`[scan-chart] ${model} HTTP ${resp.status}${errSnippet ? `: ${errSnippet}` : ''}`);
        continue;
      }

      const payload = (await resp.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{ text?: unknown }>;
          };
        }>;
      };
      const text = payload.candidates?.[0]?.content?.parts
        ?.map((p) => (typeof p.text === 'string' ? p.text : ''))
        .join('')
        .trim();
      if (!text) continue;

      const parsed = extractJsonObject(text);
      if (!parsed) {
        console.error(`[scan-chart] ${model} returned non-JSON payload`);
        continue;
      }
      return normalizeScanOutput(parsed, model);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[scan-chart] ${model} error:`, redactForLog(msg, [apiKey]).slice(0, 120));
    }
  }
  return null;
}

async function tryWorkersAiVision(
  env: ScanChartEnv,
  base64: string,
  mimeType: string,
  redactForLog: ScanChartDeps['redactForLog'],
): Promise<ChartScanResult | null> {
  const dataUri = `data:${mimeType};base64,${base64}`;
  for (const model of CF_VISION_MODELS) {
    try {
      const raw = await runWithTimeout(() =>
        env.AI.run(model, {
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: VISION_EXTRACTION_PROMPT },
                { type: 'image_url', image_url: { url: dataUri } },
              ],
            },
          ],
          max_tokens: 1200,
          temperature: 0.1,
        }),
      );
      const parsed = extractJsonObject(extractWorkerAiText(raw));
      if (parsed) {
        return normalizeScanOutput(parsed, model);
      }
      console.error(`[scan-chart] ${model} returned non-JSON payload`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[scan-chart] ${model} error:`, redactForLog(msg).slice(0, 120));
    }
  }

  return null;
}

export async function handleScanChart(
  request: Request,
  env: ScanChartEnv,
  baseHeaders: Record<string, string>,
  deps: ScanChartDeps,
): Promise<Response> {
  const ip = deps.getClientIp(request);
  const rate = await deps.enforceRateLimit(
    env.SYNTH_RATE_LIMITER,
    `scan:${ip}`,
    `scan:${ip}`,
    15,
    10 * 60_000,
  );
  if (!rate.allowed) {
    return deps.jsonResponse(
      { ok: false, error: 'Bạn đã quét ảnh quá nhanh, vui lòng chờ ít phút rồi thử lại.' },
      429,
      baseHeaders,
      { 'Retry-After': String(rate.retryAfterSec) },
    );
  }

  const parsed = await deps.readJsonBodyWithCap<ScanChartRequestBody>(
    request,
    MAX_SCAN_BODY_BYTES,
  );
  if (!parsed.ok) {
    if (parsed.reason === 'too_large') {
      return deps.jsonResponse(
        { ok: false, error: 'Ảnh quá lớn (tối đa 1.5 MB). Vui lòng nén nhỏ hoặc chọn ảnh khác.' },
        413,
        baseHeaders,
      );
    }
    return deps.jsonResponse({ ok: false, error: 'Yêu cầu quét ảnh không hợp lệ.' }, 400, baseHeaders);
  }

  const body = parsed.data;
  // Reuse existing Turnstile action 'ai_synthesize' so client turnstile.ts stays unchanged.
  const turnstile = await deps.verifyWorkerTurnstile(
    request,
    env,
    body.turnstileToken,
    'ai_synthesize',
  );
  if (!turnstile.ok) {
    return deps.jsonResponse({ ok: false, error: turnstile.error }, 403, baseHeaders);
  }

  const rawImage = typeof body.imageBase64 === 'string' ? body.imageBase64.trim() : '';
  const requestedMime =
    typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';

  let mimeType = requestedMime;
  let cleanBase64 = rawImage;

  const dataUrlMatch = DATA_URL_RE.exec(rawImage);
  if (dataUrlMatch) {
    const urlMime = dataUrlMatch[1]!.trim().toLowerCase();
    cleanBase64 = dataUrlMatch[2]!;
    if (!mimeType) {
      mimeType = urlMime;
    } else if (mimeType !== urlMime) {
      return deps.jsonResponse(
        { ok: false, error: 'Định dạng ảnh không khớp với dữ liệu gửi lên.' },
        400,
        baseHeaders,
      );
    }
  }

  if (!ALLOWED_SCAN_MIME_TYPES.has(mimeType)) {
    return deps.jsonResponse(
      { ok: false, error: 'Chỉ hỗ trợ ảnh JPEG, PNG hoặc WebP.' },
      400,
      baseHeaders,
    );
  }

  cleanBase64 = cleanBase64.replace(/\s+/g, '');
  if (!cleanBase64 || !BASE64_CLEAN_RE.test(cleanBase64)) {
    return deps.jsonResponse(
      { ok: false, error: 'Dữ liệu ảnh base64 không hợp lệ.' },
      400,
      baseHeaders,
    );
  }

  const imageBytes = decodeBase64ToBytes(cleanBase64);
  if (!imageBytes || imageBytes.byteLength === 0) {
    return deps.jsonResponse(
      { ok: false, error: 'Không thể đọc dữ liệu ảnh gửi lên.' },
      400,
      baseHeaders,
    );
  }
  if (imageBytes.byteLength > MAX_DECODED_IMAGE_BYTES) {
    return deps.jsonResponse(
      { ok: false, error: 'Ảnh quá lớn sau giải mã. Vui lòng nén nhỏ hơn 1 MB.' },
      413,
      baseHeaders,
    );
  }

  // RAM-only provider chain: Gemini 3.5 Flash REST -> CF Gemma 4 -> CF Mistral Small 3.1 -> CF Llama 4 Scout
  const geminiKey = env.GEMINI_API_KEY?.trim();
  let result: ChartScanResult | null = null;
  if (geminiKey) {
    result = await tryGeminiVision(cleanBase64, mimeType, geminiKey, deps.redactForLog);
  }
  if (!result) {
    result = await tryWorkersAiVision(env, cleanBase64, mimeType, deps.redactForLog);
  }

  if (!result) {
    return deps.jsonResponse(
      {
        ok: true,
        mode: 'unrecognized',
        confidence: 'low',
        warnings: [
          'Chưa thể đọc rõ nội dung ảnh lá số lúc này. Vui lòng chụp rõ nét hơn hoặc nhập ngày giờ sinh thủ công.',
        ],
      } satisfies ChartScanResult,
      200,
      baseHeaders,
    );
  }

  return deps.jsonResponse(result, 200, baseHeaders);
}
