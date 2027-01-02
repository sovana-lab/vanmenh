import {
  extractNarrativeEvents,
  type EventPolarity,
  type ExtractedLifeEvent,
  type LifeEventDomain,
} from './narrativeEventExtractor.js';

export type ExtractorMode = 'gemini' | 'magpie' | 'offline';

export interface ReviewedLifeEvent extends ExtractedLifeEvent {
  quote: string;
  implicit: boolean;
  needsYearConfirm?: boolean;
  causeIndex?: number;
}

export interface ExtractWithAiResult {
  extractor: ExtractorMode;
  events: ReviewedLifeEvent[];
}

export interface ExtractWithAiOptions {
  birthYear: number;
  allowAi?: boolean;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

const VALID_DOMAINS = new Set<LifeEventDomain>([
  'Career',
  'Wealth',
  'Marriage',
  'Health',
  'Family',
  'Travel',
]);
const VALID_POLARITIES = new Set<EventPolarity>([
  'Positive',
  'Negative',
  'TurningPoint',
]);

const DEFAULT_TIMEOUT_MS = 8_000;
const MAX_EVENTS = 20;

export function maskPiiForLlm(text: string): string {
  return text
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[email]')
    .replace(/(?:\+84|0)[\s.-]?\d{2,3}[\s.-]?\d{3}[\s.-]?\d{3,4}\b/g, '[phone]')
    .replace(/\b\d{9,12}\b/g, '[number]');
}

function normalizeWhitespace(s: string): string {
  return s.replace(/\s+/g, ' ').trim().toLowerCase();
}

export function isQuoteGroundedInText(quote: string, sourceText: string): boolean {
  const q = normalizeWhitespace(quote);
  if (q.length < 4) return false;
  return normalizeWhitespace(sourceText).includes(q);
}

function computeServerWeight(domain: LifeEventDomain, polarity: EventPolarity, implicit: boolean): number {
  let base = 1.3;
  if (domain === 'Marriage' || domain === 'Health') base += 0.3;
  if (polarity === 'Negative' || polarity === 'Positive') base += 0.2;
  if (implicit) base -= 0.15;
  return Number(Math.max(0.8, Math.min(2.5, base)).toFixed(2));
}

interface RawLlmEventItem {
  year?: unknown;
  ageAtEvent?: unknown;
  domain?: unknown;
  polarity?: unknown;
  quote?: unknown;
  implicit?: unknown;
  causeIndex?: unknown;
}

function validateAndGroundLlmEvents(
  rawItems: unknown,
  maskedText: string,
  birthYear: number,
): ReviewedLifeEvent[] {
  if (!Array.isArray(rawItems)) return [];
  const maxAllowedYear = new Date().getUTCFullYear() + 1;
  const dedup = new Map<string, ReviewedLifeEvent>();

  for (const item of rawItems) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const rec = item as RawLlmEventItem;

    const domain = typeof rec.domain === 'string' ? rec.domain.trim() : '';
    if (!VALID_DOMAINS.has(domain as LifeEventDomain)) continue;

    const polarity = typeof rec.polarity === 'string' ? rec.polarity.trim() : '';
    if (!VALID_POLARITIES.has(polarity as EventPolarity)) continue;

    const quote = typeof rec.quote === 'string' ? rec.quote.trim().slice(0, 200) : '';
    if (!isQuoteGroundedInText(quote, maskedText)) continue;

    let resolvedYear: number | null = null;
    let needsYearConfirm = false;

    if (typeof rec.year === 'number' && Number.isInteger(rec.year)) {
      resolvedYear = rec.year;
    } else if (typeof rec.ageAtEvent === 'number' && Number.isInteger(rec.ageAtEvent) && rec.ageAtEvent >= 1 && rec.ageAtEvent <= 110) {
      resolvedYear = birthYear + rec.ageAtEvent;
      needsYearConfirm = true;
    }

    if (resolvedYear === null || resolvedYear < birthYear || resolvedYear > maxAllowedYear) {
      continue;
    }

    const implicit = Boolean(rec.implicit) || needsYearConfirm;
    const causeIndex =
      typeof rec.causeIndex === 'number' && Number.isInteger(rec.causeIndex) && rec.causeIndex >= 0
        ? rec.causeIndex
        : undefined;

    const key = `${resolvedYear}:${domain}:${polarity}`;
    if (!dedup.has(key)) {
      dedup.set(key, {
        year: resolvedYear,
        domain: domain as LifeEventDomain,
        polarity: polarity as EventPolarity,
        weight: computeServerWeight(domain as LifeEventDomain, polarity as EventPolarity, implicit),
        summary_vi: quote,
        quote,
        implicit,
        ...(needsYearConfirm ? { needsYearConfirm: true } : {}),
        ...(causeIndex !== undefined ? { causeIndex } : {}),
      });
    }
    if (dedup.size >= MAX_EVENTS) break;
  }

  return Array.from(dedup.values()).sort((a, b) => a.year - b.year || b.weight - a.weight);
}

const EXTRACT_SYSTEM_PROMPT = `Bạn là bộ trích xuất sự kiện cuộc đời cho hệ thống Tử Vi.
Chỉ trích xuất các sự kiện thực sự có trong đoạn văn người dùng kể. Tuyệt đối KHÔNG tự bịa thêm sự kiện.
Trả về đúng JSON object dạng {"events": [...]} với mỗi phần tử gồm:
- year (số nguyên, nếu có năm cụ thể trong câu) HOẶC ageAtEvent (số nguyên tuổi lúc xảy ra, nếu câu chỉ nói tuổi mà không nói năm)
- domain: một trong ["Career", "Wealth", "Marriage", "Health", "Family", "Travel"]
- polarity: một trong ["Positive", "Negative", "TurningPoint"]
- quote: trích dẫn NGUYÊN VĂN đoạn ngắn từ lời kể gốc chứa sự kiện đó (bắt buộc là chuỗi con chính xác của văn bản gốc)
- implicit: boolean (true nếu sự kiện được suy ra từ ngữ cảnh ngầm ý hoặc tuổi)
- causeIndex: số nguyên chỉ mục (0-based) của sự kiện nguyên nhân trước đó nếu có liên kết nhân-quả.`;

async function callGeminiExtractor(
  maskedText: string,
  apiKey: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: EXTRACT_SYSTEM_PROMPT }] },
          contents: [{ role: 'user', parts: [{ text: maskedText }] }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
      },
    );
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    const parsed = JSON.parse(raw) as { events?: unknown };
    return parsed.events;
  } finally {
    clearTimeout(timer);
  }
}

async function callMagpieExtractor(
  maskedText: string,
  baseUrl: string,
  model: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const cleanBase = baseUrl.replace(/\/+$/, '');
    const res = await fetchImpl(`${cleanBase}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0.1,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: EXTRACT_SYSTEM_PROMPT },
          { role: 'user', content: maskedText },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Magpie HTTP ${res.status}`);
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = data.choices?.[0]?.message?.content ?? '';
    const parsed = JSON.parse(raw) as { events?: unknown };
    return parsed.events;
  } finally {
    clearTimeout(timer);
  }
}

export async function extractLifeEventsWithAiFallback(
  narrativeText: string,
  options: ExtractWithAiOptions,
): Promise<ExtractWithAiResult> {
  const maskedText = maskPiiForLlm(narrativeText);
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const allowAi = options.allowAi !== false;

  if (allowAi) {
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (geminiKey) {
      try {
        const rawEvents = await callGeminiExtractor(maskedText, geminiKey, fetchImpl, timeoutMs);
        const grounded = validateAndGroundLlmEvents(rawEvents, maskedText, options.birthYear);
        if (grounded.length > 0) {
          return { extractor: 'gemini', events: grounded };
        }
      } catch {
        // Fall through to Magpie local or offline extractor
      }
    }

    const isVercelProd = process.env.VERCEL === '1';
    const magpieBaseUrl = process.env.MAGPIE_BASE_URL?.trim();
    const magpieModel = process.env.MAGPIE_EXTRACT_MODEL?.trim() || 'auto/deepseek-v4.1-flash-free';
    if (!isVercelProd && magpieBaseUrl) {
      try {
        const rawEvents = await callMagpieExtractor(
          maskedText,
          magpieBaseUrl,
          magpieModel,
          fetchImpl,
          timeoutMs,
        );
        const grounded = validateAndGroundLlmEvents(rawEvents, maskedText, options.birthYear);
        if (grounded.length > 0) {
          return { extractor: 'magpie', events: grounded };
        }
      } catch {
        // Fall through to deterministic offline extractor
      }
    }
  }

  const offlineEvents = extractNarrativeEvents(maskedText, {
    birthYear: options.birthYear,
    maxEvents: MAX_EVENTS,
  }).map((ev) => ({
    ...ev,
    quote: ev.summary_vi,
    implicit: false,
  }));

  return {
    extractor: 'offline',
    events: offlineEvents,
  };
}
