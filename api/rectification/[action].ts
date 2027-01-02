import { getSovanaWasmEngine } from 'sovana-geo-time';
import { ensureServerDataReady } from '../_lib/data.js';
import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from '../_lib/http.js';
import { ensureSolverReady } from '../_lib/mcp/lazyLoaders.js';
import {
  extractLifeEventsWithAiFallback,
} from '../_lib/lifeEventLlm.js';
import {
  lookupPublicFigureEvents,
} from '../_lib/publicFigureEvents.js';
import {
  extractNarrativeEvents,
  type EventPolarity,
  type ExtractedLifeEvent,
  type LifeEventDomain,
} from '../_lib/narrativeEventExtractor.js';
import { checkRateLimitAsync } from '../_lib/rateLimit.js';
import { evaluateRectificationStep } from '../_lib/readingHour.js';
import {
  buildServerRectificationPayload,
  initServerRectificationSession,
  resolveRequestedShichenBranch,
} from '../_lib/rectification.js';
import {
  validateRectificationInitBody,
  validateRectificationStepBody,
} from '../_lib/validation.js';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MAX_EVENTS = 20;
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

function resolveAction(request: Request): string {
  try {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    const match = /\/api\/rectification\/([a-z0-9-]+)\/?$/i.exec(pathname);
    return (match?.[1] ?? '').toLowerCase();
  } catch {
    return '';
  }
}

function isValidCivilDate(year: number, month: number, day: number): boolean {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function normalizeStructuredEvents(
  rawEvents: unknown,
  birthYear: number,
): { ok: true; events: ExtractedLifeEvent[] } | { ok: false; message: string } {
  if (!Array.isArray(rawEvents)) {
    return { ok: false, message: "Trường 'events' phải là một mảng sự kiện." };
  }
  if (rawEvents.length > MAX_EVENTS) {
    return {
      ok: false,
      message: `Tối đa ${MAX_EVENTS} sự kiện mỗi lượt đối chiếu.`,
    };
  }
  const maxAllowedYear = new Date().getUTCFullYear() + 1;
  const out: ExtractedLifeEvent[] = [];
  for (let i = 0; i < rawEvents.length; i += 1) {
    const item = rawEvents[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { ok: false, message: `Sự kiện events[${i}] không hợp lệ.` };
    }
    const rec = item as Record<string, unknown>;
    const year = Number(rec.year);
    if (!Number.isInteger(year) || year < birthYear || year > maxAllowedYear) {
      return {
        ok: false,
        message: `Năm sự kiện events[${i}].year phải nằm trong ${birthYear}–${maxAllowedYear}.`,
      };
    }
    const domain = typeof rec.domain === 'string' ? rec.domain.trim() : '';
    if (!VALID_DOMAINS.has(domain as LifeEventDomain)) {
      return { ok: false, message: `Lĩnh vực events[${i}].domain không hợp lệ.` };
    }
    const polarity = typeof rec.polarity === 'string' ? rec.polarity.trim() : '';
    if (!VALID_POLARITIES.has(polarity as EventPolarity)) {
      return { ok: false, message: `Tính chất events[${i}].polarity không hợp lệ.` };
    }
    const weight = rec.weight === undefined ? 1.0 : Number(rec.weight);
    if (!Number.isFinite(weight) || weight <= 0 || weight > 10) {
      return { ok: false, message: `Trọng số events[${i}].weight phải nằm trong (0, 10].` };
    }
    const summaryRaw =
      typeof rec.summary_vi === 'string'
        ? rec.summary_vi
        : typeof rec.summaryVi === 'string'
          ? rec.summaryVi
          : '';
    out.push({
      year,
      domain: domain as LifeEventDomain,
      polarity: polarity as EventPolarity,
      weight,
      summary_vi: summaryRaw.trim().slice(0, 200),
    });
  }
  return { ok: true, events: out };
}

async function handleInit(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return methodNotAllowed(['POST']);
  }
  const originErr = enforceSameOriginForWebUi(request);
  if (originErr) return originErr;
  const limited = await checkRateLimitAsync(request, 'rectification-init');
  if (limited) return limited;

  const bodyCheck = await readJsonBody(request, 32 * 1024);
  if ('response' in bodyCheck) return bodyCheck.response;

  const reqCheck = validateRectificationInitBody(bodyCheck.data);
  if ('response' in reqCheck) return reqCheck.response;

  try {
    await ensureServerDataReady();
    const input = reqCheck.data.birthInput;
    const { session, temporal, charts, lifeEventTraces } = initServerRectificationSession(
      input,
      undefined,
      undefined,
      { lifeEvents: reqCheck.data.lifeEvents },
    );
    const payload = buildServerRectificationPayload(
      session.state,
      session.state.entropyMillibits,
      false,
      input.lockedShichenBranch,
      resolveRequestedShichenBranch(input, temporal),
      session.compiledBank,
      input.hourCertaintyMode,
      true,
      {
        candidateCharts: charts,
        birthYear: input.year,
        extraTraces: lifeEventTraces,
        skippedQuestionIds: [],
      },
    );
    return jsonResponse(payload);
  } catch {
    return errorResponse(500, 'INTERNAL_ERROR', 'Không thể khởi tạo phiên khảo giờ sinh.');
  }
}

async function handleStep(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return methodNotAllowed(['POST']);
  }
  const originErr = enforceSameOriginForWebUi(request);
  if (originErr) return originErr;
  const limited = await checkRateLimitAsync(request, 'rectification-step');
  if (limited) return limited;

  const bodyCheck = await readJsonBody(request, 32 * 1024);
  if ('response' in bodyCheck) return bodyCheck.response;

  const reqCheck = validateRectificationStepBody(bodyCheck.data);
  if ('response' in reqCheck) return reqCheck.response;

  try {
    await ensureServerDataReady();
    const result = evaluateRectificationStep(reqCheck.data, { rejectSingleRequestStacking: true });
    if (!result.ok) return errorResponse(400, 'INVALID_RECTIFICATION_ANSWER', result.message);
    return jsonResponse(result.payload);
  } catch {
    return errorResponse(500, 'INTERNAL_ERROR', 'Không thể cập nhật phân tích khảo giờ sinh.');
  }
}

async function handleNarrative(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return methodNotAllowed(['POST']);
  }
  const originErr = enforceSameOriginForWebUi(request);
  if (originErr) return originErr;
  const limited = await checkRateLimitAsync(request, 'rectification-narrative');
  if (limited) return limited;

  const bodyCheck = await readJsonBody(request, 32 * 1024);
  if ('response' in bodyCheck) return bodyCheck.response;

  const body = bodyCheck.data;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return errorResponse(400, 'INVALID_BODY', 'Dữ liệu gửi lên phải là JSON object.');
  }
  const payload = body as Record<string, unknown>;

  let year: number;
  let month: number;
  let day: number;
  if (typeof payload.birthDate === 'string') {
    const m = ISO_DATE_RE.exec(payload.birthDate.trim());
    if (!m) {
      return errorResponse(400, 'INVALID_BIRTH_DATE', 'birthDate phải có định dạng YYYY-MM-DD.');
    }
    year = Number(m[1]);
    month = Number(m[2]);
    day = Number(m[3]);
  } else if (
    Number.isInteger(payload.year) &&
    Number.isInteger(payload.month) &&
    Number.isInteger(payload.day)
  ) {
    year = Number(payload.year);
    month = Number(payload.month);
    day = Number(payload.day);
  } else {
    return errorResponse(400, 'MISSING_BIRTH_DATE', 'Thiếu birthDate (YYYY-MM-DD).');
  }

  if (!isValidCivilDate(year, month, day)) {
    return errorResponse(400, 'INVALID_BIRTH_DATE', 'Ngày sinh không hợp lệ (1900–2100).');
  }

  const gender = payload.gender;
  if (gender !== 'male' && gender !== 'female') {
    return errorResponse(400, 'INVALID_GENDER', "gender phải là 'male' hoặc 'female'.");
  }

  const location =
    typeof payload.location === 'string' && payload.location.trim().length > 0
      ? payload.location.trim()
      : 'Hà Nội';

  const calendarMode =
    typeof payload.calendarMode === 'string' && payload.calendarMode.trim().length > 0
      ? payload.calendarMode.trim()
      : undefined;
  const timeMode =
    typeof payload.timeMode === 'string' && payload.timeMode.trim().length > 0
      ? payload.timeMode.trim()
      : undefined;

  let events: ExtractedLifeEvent[] = [];
  if (payload.events !== undefined) {
    const parsedEvents = normalizeStructuredEvents(payload.events, year);
    if (!parsedEvents.ok) {
      return errorResponse(400, 'INVALID_LIFE_EVENTS', parsedEvents.message);
    }
    events = parsedEvents.events;
  }

  if (typeof payload.narrativeText === 'string' && payload.narrativeText.trim().length > 0) {
    const extracted = extractNarrativeEvents(payload.narrativeText, {
      birthYear: year,
      maxEvents: MAX_EVENTS,
    });
    if (events.length === 0) {
      events = extracted;
    } else {
      const seen = new Set(events.map((e) => `${e.year}:${e.domain}:${e.polarity}`));
      for (const ev of extracted) {
        if (events.length >= MAX_EVENTS) break;
        const key = `${ev.year}:${ev.domain}:${ev.polarity}`;
        if (!seen.has(key)) {
          seen.add(key);
          events.push(ev);
        }
      }
    }
  }

  let answeredQuestions: Array<{ questionId: string; answer: string }> | undefined;
  if (payload.answeredQuestions !== undefined) {
    if (!Array.isArray(payload.answeredQuestions)) {
      return errorResponse(400, 'INVALID_ANSWERED_QUESTIONS', 'answeredQuestions phải là một mảng.');
    }
    answeredQuestions = [];
    for (let i = 0; i < payload.answeredQuestions.length; i += 1) {
      const item = payload.answeredQuestions[i];
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        return errorResponse(400, 'INVALID_ANSWERED_QUESTIONS', `answeredQuestions[${i}] không hợp lệ.`);
      }
      const rec = item as Record<string, unknown>;
      const qid = typeof rec.questionId === 'string' ? rec.questionId.trim() : '';
      const ans =
        typeof rec.answer === 'string'
          ? rec.answer.trim()
          : typeof rec.optionId === 'string'
            ? rec.optionId.trim()
            : '';
      if (!qid || !ans) {
        return errorResponse(
          400,
          'INVALID_ANSWERED_QUESTIONS',
          `answeredQuestions[${i}] thiếu questionId hoặc answer.`,
        );
      }
      answeredQuestions.push({ questionId: qid, answer: ans });
    }
  }

  if (events.length === 0) {
    return errorResponse(
      400,
      'MISSING_LIFE_EVENTS',
      'Không tìm thấy sự kiện phù hợp có năm cụ thể (sau năm sinh). Vui lòng ghi rõ năm và nội dung sự kiện (ví dụ: 2018 thăng chức, 2020 kết hôn).',
    );
  }

  const age =
    typeof payload.age === 'number' && Number.isInteger(payload.age) && payload.age >= 0 && payload.age <= 120
      ? payload.age
      : undefined;

  try {
    await ensureSolverReady();
    const wasmArgs: Record<string, unknown> = {
      year,
      month,
      day,
      gender,
      location,
      ...(calendarMode ? { calendarMode } : {}),
      ...(timeMode ? { timeMode } : {}),
      events: events.slice(0, MAX_EVENTS).map((ev) => ({
        year: ev.year,
        domain: ev.domain,
        polarity: ev.polarity,
        weight: ev.weight,
        summaryVi: ev.summary_vi,
      })),
      ...(answeredQuestions && answeredQuestions.length > 0 ? { answeredQuestions } : {}),
      ...(age !== undefined ? { age } : {}),
    };

    const rawJson = getSovanaWasmEngine().callMcpTool(
      'rectify_from_life_events',
      JSON.stringify(wasmArgs),
    );
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    return jsonResponse({
      ok: true,
      extractedEvents: events,
      ...parsed,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message.trim() : '';
    if (msg && /^(?:Invalid|Missing|Field|events|answeredQuestions|location)/i.test(msg)) {
      return errorResponse(400, 'INVALID_NARRATIVE_INPUT', msg);
    }
    return errorResponse(500, 'INTERNAL_ERROR', 'Không thể đối chiếu giờ sinh từ dòng sự kiện.');
  }
}

async function handleExtract(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return methodNotAllowed(['POST']);
  }
  const originErr = enforceSameOriginForWebUi(request);
  if (originErr) return originErr;
  const limited = await checkRateLimitAsync(request, 'rectification-extract');
  if (limited) return limited;

  const bodyCheck = await readJsonBody(request, 32 * 1024);
  if ('response' in bodyCheck) return bodyCheck.response;

  const body = bodyCheck.data;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return errorResponse(400, 'INVALID_BODY', 'Dữ liệu gửi lên phải là JSON object.');
  }
  const payload = body as Record<string, unknown>;

  let year: number;
  let month: number;
  let day: number;
  if (typeof payload.birthDate === 'string') {
    const m = ISO_DATE_RE.exec(payload.birthDate.trim());
    if (!m) {
      return errorResponse(400, 'INVALID_BIRTH_DATE', 'birthDate phải có định dạng YYYY-MM-DD.');
    }
    year = Number(m[1]);
    month = Number(m[2]);
    day = Number(m[3]);
  } else {
    return errorResponse(400, 'MISSING_BIRTH_DATE', 'Thiếu birthDate (YYYY-MM-DD).');
  }

  if (!isValidCivilDate(year, month, day)) {
    return errorResponse(400, 'INVALID_BIRTH_DATE', 'Ngày sinh không hợp lệ (1900–2100).');
  }

  const narrativeText = typeof payload.narrativeText === 'string' ? payload.narrativeText.trim() : '';
  if (!narrativeText) {
    return errorResponse(400, 'MISSING_NARRATIVE_TEXT', 'Vui lòng nhập nội dung sự kiện cuộc đời.');
  }

  const allowAi = payload.allowAi !== false;
  const result = await extractLifeEventsWithAiFallback(narrativeText, {
    birthYear: year,
    allowAi,
  });

  return jsonResponse({
    ok: true,
    extractor: result.extractor,
    events: result.events,
  });
}

async function handleFigure(request: Request): Promise<Response> {
  if (request.method !== 'POST') {
    return methodNotAllowed(['POST']);
  }
  const originErr = enforceSameOriginForWebUi(request);
  if (originErr) return originErr;
  const limited = await checkRateLimitAsync(request, 'rectification-figure');
  if (limited) return limited;

  const bodyCheck = await readJsonBody(request, 16 * 1024);
  if ('response' in bodyCheck) return bodyCheck.response;

  const body = bodyCheck.data;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return errorResponse(400, 'INVALID_BODY', 'Dữ liệu gửi lên phải là JSON object.');
  }
  const payload = body as Record<string, unknown>;
  const figureName = typeof payload.figureName === 'string' ? payload.figureName.trim() : '';
  const birthDate = typeof payload.birthDate === 'string' ? payload.birthDate.trim() : '';

  const m = ISO_DATE_RE.exec(birthDate);
  if (!figureName || !m || !isValidCivilDate(Number(m[1]), Number(m[2]), Number(m[3]))) {
    return errorResponse(400, 'INVALID_FIGURE_INPUT', 'Cần nhập tên nhân vật và ngày sinh YYYY-MM-DD hợp lệ.');
  }

  const result = await lookupPublicFigureEvents({
    figureName,
    birthDate,
    allowAi: payload.allowAi !== false,
  });

  if (!result.ok) {
    const status = result.code === 'UPSTREAM_ERROR' ? 502 : 404;
    return errorResponse(status, result.code, result.message);
  }

  return jsonResponse({
    ok: true,
    figure: result.figure,
    extractor: result.extractor,
    events: result.events,
  });
}

export default {
  async fetch(request: Request): Promise<Response> {
    const action = resolveAction(request);
    switch (action) {
      case 'init':
        return handleInit(request);
      case 'step':
        return handleStep(request);
      case 'narrative':
        return handleNarrative(request);
      case 'extract':
        return handleExtract(request);
      case 'figure':
        return handleFigure(request);
      default:
        return errorResponse(404, 'UNKNOWN_ACTION', 'Unknown rectification action.');
    }
  },
};
