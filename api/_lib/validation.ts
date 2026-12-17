import type {
  CalendarMode,
  ElectionalActivity,
  LateZiPolicy,
  LeapMonthPolicy,
  LocationQuery,
} from 'sovana-geo-time';
import type { GengSihuaVariant, LiuyaoFocusRelative, LiuyaoLineValue, ZiweiSilo } from 'sovana-kernel';
import type { BirthTimeCertaintyMode, BirthTimeWindow } from 'sovana-solver';
import { errorResponse } from './http.js';
import { vanmenhWasm } from './wasmDispatch.js';

export type ActiveSiloMode = ZiweiSilo;
export type BirthTimeMode = 'civil' | 'true-solar';

export interface ValidatedBirthInput {
  id: string;
  fullName: string;
  gender: 'male' | 'female';
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  calendarMode: CalendarMode;
  leapMonthPolicy: LeapMonthPolicy;
  lateZiPolicy: LateZiPolicy;
  timeMode: BirthTimeMode;
  birthLocation: string;
  currentLocation: string;
  activeSilo: ActiveSiloMode;
  gengSihuaVariant?: GengSihuaVariant;
  targetYear: number;
  hourCertaintyMode: BirthTimeCertaintyMode;
  birthTimeWindow: BirthTimeWindow;
  hospitalVerifiedHour: boolean;
  lockedShichenBranch: number | null;
  careerCategory: string;
}

export interface ValidatedRectificationAnswer {
  questionId: string;
  optionId: string;
}

export interface ValidatedChartBundleRequest {
  birthInput: ValidatedBirthInput;
  customCoinLines: readonly LiuyaoLineValue[] | null;
  focusRelative?: LiuyaoFocusRelative;
  inquiryNowMs: number;
  rectAnswers: readonly ValidatedRectificationAnswer[];
  rectStatus: 'IN_PROGRESS' | 'LOCKED' | 'INVARIANT_INTERSECTION' | 'HOSPITAL_VERIFIED' | null;
  includeAltSilos?: boolean;
  includeXray?: boolean;
  includeDebugFacts?: boolean;
}

export interface ValidatedCalendarConvertRequest {
  mode: 'solar-to-lunar' | 'lunar-to-solar';
  year: number;
  month: number;
  day: number;
  isLeapMonth: boolean;
  calendarMode: CalendarMode;
  leapMonthPolicy: LeapMonthPolicy;
  location: string;
}

export interface ValidatedLocationQuery {
  q: string;
  limit: number;
}

export type RectificationLifeEventCategory =
  | 'RELOCATION'
  | 'CAREER_EXAM'
  | 'FINANCE_LOSS'
  | 'RELATIONSHIP'
  | 'HEALTH_ACCIDENT';

export interface ValidatedRectificationLifeEvent {
  year: number;
  category: RectificationLifeEventCategory;
}

export type HeadToHeadChoice = 'A' | 'B' | 'UNSURE';

export interface ValidatedRectificationInitRequest {
  birthInput: ValidatedBirthInput;
  lifeEvents?: readonly ValidatedRectificationLifeEvent[];
}

export interface ValidatedRectificationStepRequest {
  birthInput: ValidatedBirthInput;
  answers: readonly ValidatedRectificationAnswer[];
  lifeEvents?: readonly ValidatedRectificationLifeEvent[];
  headToHeadChoice?: HeadToHeadChoice;
  skippedQuestionIds?: readonly string[];
}

export type ValidatedHopBanMode = 'HON_NHAN' | 'HOP_TAC' | 'CHA_ME_CON_CAI';

export interface ValidatedHopBanRequest {
  personA: ValidatedBirthInput;
  personB: ValidatedBirthInput;
  activeSilo: ActiveSiloMode;
  targetYear: number;
  mode?: ValidatedHopBanMode;
}

export type ValidatedExpertQaTopicId =
  | 'cong-danh'
  | 'tien-bac'
  | 'tinh-duyen'
  | 'nha-dat'
  | 'suc-khoe'
  | 'con-cai'
  | 'nam-hien-tai';

export interface ValidatedExpertAskRequest {
  birthInput: ValidatedBirthInput;
  rectAnswers: readonly ValidatedRectificationAnswer[];
  rectStatus: 'IN_PROGRESS' | 'LOCKED' | 'INVARIANT_INTERSECTION' | 'HOSPITAL_VERIFIED' | null;
  topicId?: ValidatedExpertQaTopicId;
  questionText: string;
}

export interface ValidatedTrachNhatRequest {
  birthInput?: ValidatedBirthInput;
  startDate: string;
  endDate: string;
  activity: ElectionalActivity;
  location: LocationQuery;
  calendarMode: CalendarMode;
  topN: number;
}

class DepthLimitError extends Error {}

const MAX_VALIDATION_DEPTH = 24;

function preserveNonFinite(val: unknown, depth = 0): unknown {
  if (depth > MAX_VALIDATION_DEPTH) {
    throw new DepthLimitError('Dữ liệu đầu vào có cấu trúc lồng nhau quá sâu.');
  }
  if (typeof val === 'number' && !Number.isFinite(val)) return '__NON_FINITE__';
  if (Array.isArray(val)) return val.map((item) => preserveNonFinite(item, depth + 1));
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) out[k] = preserveNonFinite(v, depth + 1);
    }
    return out;
  }
  return val;
}

function runVal<T>(
  op: string,
  payload: unknown,
): { ok: true; data: T } | { ok: false; response: Response } {
  let sanitized: unknown;
  try {
    sanitized = preserveNonFinite(payload, 0);
  } catch (err) {
    if (err instanceof DepthLimitError) {
      return { ok: false, response: errorResponse(400, 'VALIDATION_ERROR', err.message) };
    }
    throw err;
  }
  const res = vanmenhWasm<{ ok: true; data: T } | { ok: false; message: string }>(
    op,
    sanitized,
  );
  if (!res.ok) {
    return { ok: false, response: errorResponse(400, 'VALIDATION_ERROR', res.message) };
  }
  return res;
}

export function validateLocationQuery(
  url: URL,
): { ok: true; data: ValidatedLocationQuery } | { ok: false; response: Response } {
  const q = url.searchParams.get('q') ?? '';
  if (q.length > 120) {
    return {
      ok: false,
      response: errorResponse(
        400,
        'VALIDATION_ERROR',
        'Từ khóa tìm kiếm địa danh không được vượt quá 120 ký tự.',
      ),
    };
  }
  return runVal('val.locationQuery', {
    q,
    limitRaw: url.searchParams.get('limit'),
  });
}

export function validateCalendarConvertBody(
  body: Record<string, unknown>,
): { ok: true; data: ValidatedCalendarConvertRequest } | { ok: false; response: Response } {
  return runVal('val.calendarConvert', {
    mode: body.mode,
    year: body.year,
    month: body.month,
    day: body.day,
    isLeapMonth: body.isLeapMonth,
    location: body.location,
    calendarMode: body.calendarMode,
    leapMonthPolicy: body.leapMonthPolicy,
  });
}

export function validateBirthInput(
  raw: Record<string, unknown>,
): { ok: true; data: ValidatedBirthInput } | { ok: false; response: Response } {
  return runVal('val.birthInput', { body: raw, nowMs: Date.now() });
}

export function validateChartBundleBody(
  body: Record<string, unknown>,
): { ok: true; data: ValidatedChartBundleRequest } | { ok: false; response: Response } {
  for (const flagKey of ['includeAltSilos', 'includeXray', 'includeDebugFacts'] as const) {
    const raw = body[flagKey];
    if (raw !== undefined && typeof raw !== 'boolean') {
      return {
        ok: false,
        response: errorResponse(
          400,
          'VALIDATION_ERROR',
          `Tham số '${flagKey}' phải là kiểu boolean (true/false).`,
        ),
      };
    }
  }
  const validated = runVal<ValidatedChartBundleRequest>('val.chartBundle', { body, nowMs: Date.now() });
  if (!validated.ok) return validated;
  return {
    ok: true,
    data: {
      ...validated.data,
      includeAltSilos: body.includeAltSilos === true,
      includeXray: body.includeXray === true,
      includeDebugFacts: body.includeDebugFacts === true,
    },
  };
}

export function validateRectificationInitBody(
  body: Record<string, unknown>,
): { ok: true; data: ValidatedRectificationInitRequest } | { ok: false; response: Response } {
  return runVal('val.rectInit', { body, nowMs: Date.now() });
}

export function validateRectificationStepBody(
  body: Record<string, unknown>,
): { ok: true; data: ValidatedRectificationStepRequest } | { ok: false; response: Response } {
  const raw = body.skippedQuestionIds;
  if (raw !== undefined && (!Array.isArray(raw) || raw.length > 96 ||
    raw.some(id => typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(id)))) {
    return { ok: false, response: errorResponse(400, 'INVALID_SKIPPED_QUESTIONS', 'Danh sách câu bỏ qua không hợp lệ.') };
  }
  const validated = runVal<ValidatedRectificationStepRequest>('val.rectStep', { body, nowMs: Date.now() });
  if (!validated.ok || !Array.isArray(raw) || raw.length === 0) return validated;
  return { ok: true, data: { ...validated.data, skippedQuestionIds: [...new Set<string>(raw)] } };
}

export function validateHopBanBody(
  body: Record<string, unknown>,
): { ok: true; data: ValidatedHopBanRequest } | { ok: false; response: Response } {
  return runVal('val.hopBan', { body, nowMs: Date.now() });
}

export function validateExpertAskBody(
  body: Record<string, unknown>,
): { ok: true; data: ValidatedExpertAskRequest } | { ok: false; response: Response } {
  return runVal('val.expertAsk', { body, nowMs: Date.now() });
}

export function validateTrachNhatBody(
  body: Record<string, unknown>,
): { ok: true; data: ValidatedTrachNhatRequest } | { ok: false; response: Response } {
  return runVal('val.trachNhat', { body, nowMs: Date.now() });
}
