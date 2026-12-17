import type {
  BirthTimeCertaintyMode,
  BirthTimeMode,
  BirthTimeWindow,
  CalendarMode,
  ChapterAiEnhancementApiResponse,
  ChapterAiEnhancementRequestPayload,
  LateZiPolicy,
  LeapMonthPolicy,
  LiuyaoFocusRelative,
  LiuyaoLineValue,
  LocationCandidate,
  LunarDateViewModel,
  LunarYearLeapInfo,
  RectificationHeadToHeadChoice,
  RectificationLifeEventAnchor,
  ResolvedLocationViewModel,
  WebExpertQaAnswer,
  WebExpertQaTopicId,
  WebFullBundle,
  WebHopBanMode,
  WebHopBanReport,
  WebRectificationViewModel,
  WebTrachNhatActivity,
  WebTrachNhatReport,
} from '../types/viewModels';
import type {
  WebQimenChartRequest,
  WebThienThoiWithQimenResponse,
} from '../types/qimen';
import type { LiveThienThoiSnapshot } from './qualityGovernor';
import { getTurnstileToken } from './turnstile';
import type { ActiveSiloMode, BirthProfileState } from './urlState';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly retryAfterSec?: number;

  constructor(status: number, code: string, message: string, retryAfterSec?: number) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.retryAfterSec = retryAfterSec;
  }
}

export interface BirthInputPayload {
  id?: string;
  name: string;
  gender: 'male' | 'female';
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  calendarMode: CalendarMode;
  leapMonthPolicy: LeapMonthPolicy;
  lateZiPolicy: LateZiPolicy;
  timeMode?: BirthTimeMode;
  birthLocation: string;
  currentLocation: string;
  activeSilo: ActiveSiloMode;
  targetYear: number;
  birthTimeMode: BirthTimeCertaintyMode;
  twinPosition: BirthTimeWindow;
  hospitalVerifiedHour: boolean;
  lockedShichenBranch: number | null;
  careerCategory: string;
}

export interface RectificationAnswerInput {
  questionId: string;
  optionId: string;
}

export interface LocationsApiResponse {
  items: LocationCandidate[];
  resolved?: ResolvedLocationViewModel | null;
}

export interface CalendarConvertRequest {
  mode: 'solar-to-lunar' | 'lunar-to-solar';
  year: number;
  month: number;
  day: number;
  isLeapMonth?: boolean;
  calendarMode?: CalendarMode;
  leapMonthPolicy?: LeapMonthPolicy;
  location?: string;
}

export interface CalendarConvertResponse {
  solar: {
    year: number;
    month: number;
    day: number;
    isoDate: string;
    epochDay?: number;
  };
  lunar: LunarDateViewModel;
  lunarVn?: LunarDateViewModel;
  lunarCn?: LunarDateViewModel;
  leapInfo: LunarYearLeapInfo;
  monthDays: number;
}

export interface ChartBundleRequest {
  birthInput: BirthInputPayload;
  customCoinLines?: readonly LiuyaoLineValue[] | null;
  focusRelative?: LiuyaoFocusRelative | null;
  inquiryNowMs?: number;
  rectAnswers?: readonly RectificationAnswerInput[];
  rectStatus?: WebRectificationViewModel['status'] | null;
  includeXray?: boolean;
  includeAltSilos?: boolean;
  includeDebugFacts?: boolean;
}

export function isXrayQueryEnabled(search?: string): boolean {
  const raw =
    typeof search === 'string'
      ? search
      : typeof window !== 'undefined'
        ? window.location.search
        : '';
  if (!raw) return false;
  return new URLSearchParams(raw.startsWith('?') ? raw.slice(1) : raw).get('xray') === '1';
}

export function toBirthInputPayload(profile: BirthProfileState): BirthInputPayload {
  return {
    id: profile.id,
    name: profile.fullName,
    gender: profile.gender,
    year: profile.year,
    month: profile.month,
    day: profile.day,
    hour: profile.hour,
    minute: profile.minute,
    calendarMode: profile.calendarMode,
    leapMonthPolicy: profile.leapMonthPolicy,
    lateZiPolicy: profile.lateZiPolicy,
    timeMode: profile.timeMode ?? 'civil',
    birthLocation: (typeof profile.birthLocation === 'string' ? profile.birthLocation.trim() : '') || 'Hà Nội',
    currentLocation: typeof profile.currentLocation === 'string' ? profile.currentLocation.trim() : '',
    activeSilo: profile.activeSilo,
    targetYear: profile.targetYear,
    birthTimeMode: profile.hourCertaintyMode,
    twinPosition: profile.birthTimeWindow,
    hospitalVerifiedHour: profile.hospitalVerifiedHour,
    lockedShichenBranch: profile.lockedShichenBranch,
    careerCategory: profile.careerCategory,
  };
}

const REQUEST_TIMEOUT_MS = 15_000;

async function requestJson<T>(url: string, init: RequestInit): Promise<T> {
  // ponytail: combine optional caller AbortSignal with 15s timeout without relying on AbortSignal.any
  const timeoutCtrl = new AbortController();
  const callerSignal = init.signal;
  let timedOut = false;

  const onCallerAbort = () => timeoutCtrl.abort();
  if (callerSignal) {
    if (callerSignal.aborted) {
      timeoutCtrl.abort();
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }

  const timeoutId = globalThis.setTimeout(() => {
    timedOut = true;
    timeoutCtrl.abort();
  }, REQUEST_TIMEOUT_MS);

  let response: Response;
  let text: string;
  try {
    response = await globalThis.fetch(url, {
      ...init,
      signal: timeoutCtrl.signal,
      credentials: 'same-origin',
      headers: {
        Accept: 'application/json',
        ...(init.headers ?? {}),
      },
    });
    text = await new Promise<string>((resolve, reject) => {
      if (timeoutCtrl.signal.aborted) {
        reject(new DOMException('Aborted', 'AbortError'));
        return;
      }
      const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
      timeoutCtrl.signal.addEventListener('abort', onAbort, { once: true });
      response.text().then(
        (value) => {
          timeoutCtrl.signal.removeEventListener('abort', onAbort);
          resolve(value);
        },
        (readErr) => {
          timeoutCtrl.signal.removeEventListener('abort', onAbort);
          reject(readErr);
        },
      );
    });
  } catch (err: unknown) {
    if (timedOut && !callerSignal?.aborted) {
      throw new ApiClientError(
        408,
        'REQUEST_TIMEOUT',
        'Kết nối máy chủ quá thời gian chờ (15 giây). Vui lòng kiểm tra mạng và thử lại.',
      );
    }
    throw err;
  } finally {
    globalThis.clearTimeout(timeoutId);
    callerSignal?.removeEventListener('abort', onCallerAbort);
  }

  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const errObj =
      parsed && typeof parsed === 'object' && 'error' in parsed
        ? (parsed as { error?: { code?: string; message?: string } }).error
        : undefined;
    const retryHeader = response.headers.get('retry-after');
    const retryAfterSec = retryHeader && /^\d+$/.test(retryHeader) ? Number(retryHeader) : undefined;
    const baseMsg = errObj?.message ?? `Yêu cầu máy chủ thất bại (HTTP ${response.status}).`;
    const message =
      response.status === 429 && retryAfterSec !== undefined && !baseMsg.includes('giây')
        ? `${baseMsg} (Vui lòng thử lại sau ${retryAfterSec} giây.)`
        : baseMsg;
    throw new ApiClientError(
      response.status,
      errObj?.code ?? `HTTP_${response.status}`,
      message,
      retryAfterSec,
    );
  }

  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new ApiClientError(
      502,
      'INVALID_JSON',
      'Phản hồi máy chủ không hợp lệ hoặc bị gián đoạn. Vui lòng thử lại.',
    );
  }

  return parsed as T;
}

export function fetchHealth(
  signal?: AbortSignal,
): Promise<{ ok: boolean; version: string; timestamp: string }> {
  return requestJson('/api/health', { method: 'GET', signal });
}

export function fetchLiveThienThoi(signal?: AbortSignal): Promise<LiveThienThoiSnapshot> {
  return requestJson('/api/thien-thoi', { method: 'GET', signal });
}

const VALID_QIMEN_ELEMENTS_CLIENT = new Set(['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ']);

export function fetchQimenChart(
  payload: WebQimenChartRequest,
  signal?: AbortSignal,
): Promise<WebThienThoiWithQimenResponse> {
  const normalizedBody: Record<string, unknown> = {
    ...(payload.date !== undefined ? { date: payload.date } : {}),
    ...(payload.time !== undefined ? { time: payload.time } : {}),
    ...(payload.location !== undefined ? { location: payload.location } : {}),
    ...(payload.calendarMode !== undefined ? { calendarMode: payload.calendarMode } : {}),
    ...(payload.intent !== undefined ? { intent: payload.intent } : {}),
    ...(payload.timestampMs !== undefined ? { timestampMs: payload.timestampMs } : {}),
    ...(typeof payload.natalYearStemIndex === 'number' &&
    Number.isInteger(payload.natalYearStemIndex) &&
    payload.natalYearStemIndex >= 0 &&
    payload.natalYearStemIndex <= 9
      ? { natalYearStemIndex: payload.natalYearStemIndex }
      : {}),
    ...(typeof payload.natalDayStemIndex === 'number' &&
    Number.isInteger(payload.natalDayStemIndex) &&
    payload.natalDayStemIndex >= 0 &&
    payload.natalDayStemIndex <= 9
      ? { natalDayStemIndex: payload.natalDayStemIndex }
      : {}),
    ...(typeof payload.baziDungThanElement === 'string' &&
    VALID_QIMEN_ELEMENTS_CLIENT.has(payload.baziDungThanElement.trim())
      ? { baziDungThanElement: payload.baziDungThanElement.trim() }
      : {}),
    ...(payload.includeDaySchedule !== undefined
      ? { includeDaySchedule: Boolean(payload.includeDaySchedule) }
      : {}),
  };
  return requestJson('/api/thien-thoi', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(normalizedBody),
    signal,
  });
}

export function fetchLocations(
  query: string,
  limit = 10,
  signal?: AbortSignal,
): Promise<LocationsApiResponse> {
  const params = new URLSearchParams({
    q: query,
    limit: String(Math.min(20, Math.max(1, Math.trunc(limit)))),
  });
  return requestJson(`/api/locations?${params.toString()}`, { method: 'GET', signal });
}

export function convertCalendar(
  req: CalendarConvertRequest,
  signal?: AbortSignal,
): Promise<CalendarConvertResponse> {
  return requestJson('/api/calendar/convert', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
    signal,
  });
}

export async function fetchChartBundle(
  req: ChartBundleRequest,
  signal?: AbortSignal,
): Promise<WebFullBundle> {
  const turnstileToken = await getTurnstileToken('chart_bundle', signal);
  const includeXray = req.includeXray ?? isXrayQueryEnabled();
  const { focusRelative, ...restReq } = req;
  const basePayload: ChartBundleRequest = {
    ...restReq,
    ...(focusRelative ? { focusRelative } : {}),
  };
  const payload: ChartBundleRequest = includeXray ? { ...basePayload, includeXray: true } : basePayload;
  return requestJson('/api/chart/bundle', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(turnstileToken ? { 'X-Turnstile-Token': turnstileToken } : {}),
    },
    body: JSON.stringify(payload),
    signal,
  });
}

export interface ExpertAskRequest {
  birthInput: BirthInputPayload;
  rectAnswers?: readonly RectificationAnswerInput[];
  rectStatus?: 'IN_PROGRESS' | 'LOCKED' | 'INVARIANT_INTERSECTION' | 'HOSPITAL_VERIFIED' | null;
  topicId?: WebExpertQaTopicId;
  questionText: string;
}

export function askExpertQuestion(
  req: ExpertAskRequest,
  signal?: AbortSignal,
): Promise<{ ok: true; answer: WebExpertQaAnswer }> {
  return requestJson('/api/expert/ask', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
    signal,
  });
}

export function requestChapterAiEnhancement(
  req: ChapterAiEnhancementRequestPayload,
  signal?: AbortSignal,
): Promise<ChapterAiEnhancementApiResponse> {
  // Zero-PII: only send allowlisted topic, HMAC enhanceToken, and deterministic packet.
  // Supporting excerpts are derived strictly server-side; no Turnstile re-challenge needed.
  return requestJson<ChapterAiEnhancementApiResponse>('/api/expert/reading-agent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      topic: req.topic,
      enhanceToken: req.enhanceToken,
      packet: req.packet,
    }),
    signal,
  });
}

export function initRectification(
  birthInput: BirthInputPayload,
  signal?: AbortSignal,
  lifeEvents?: readonly RectificationLifeEventAnchor[],
): Promise<WebRectificationViewModel> {
  return requestJson('/api/rectification/init', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      birthInput,
      ...(lifeEvents && lifeEvents.length > 0 ? { lifeEvents } : {}),
    }),
    signal,
  });
}

export interface StepRectificationOptions {
  skippedQuestionIds?: readonly string[];
  lifeEvents?: readonly RectificationLifeEventAnchor[];
  headToHeadChoice?: RectificationHeadToHeadChoice;
}

export function stepRectification(
  birthInput: BirthInputPayload,
  answers: readonly RectificationAnswerInput[],
  signal?: AbortSignal,
  options?: StepRectificationOptions,
): Promise<WebRectificationViewModel> {
  return requestJson('/api/rectification/step', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      birthInput,
      answers,
      ...(options?.skippedQuestionIds?.length ? { skippedQuestionIds: options.skippedQuestionIds } : {}),
      ...(options?.lifeEvents && options.lifeEvents.length > 0
        ? { lifeEvents: options.lifeEvents }
        : {}),
      ...(options?.headToHeadChoice ? { headToHeadChoice: options.headToHeadChoice } : {}),
    }),
    signal,
  });
}

export interface HopBanRequest {
  personA: BirthInputPayload;
  personB: BirthInputPayload;
  activeSilo?: ActiveSiloMode;
  targetYear?: number;
  mode?: WebHopBanMode;
}

export function fetchHopBan(
  req: HopBanRequest,
  signal?: AbortSignal,
): Promise<WebHopBanReport> {
  return requestJson('/api/hop-ban', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
    signal,
  });
}

export interface TrachNhatRequest {
  birthInput?: BirthInputPayload;
  startDate: string;
  endDate: string;
  activity: WebTrachNhatActivity;
  location?: string;
  calendarMode?: CalendarMode;
  topN?: number;
}

export function fetchTrachNhat(
  req: TrachNhatRequest,
  signal?: AbortSignal,
): Promise<WebTrachNhatReport> {
  return requestJson('/api/trach-nhat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
    signal,
  });
}

export interface RectificationCalibrationPayload {
  predictedBranch: number;
  trueBranch: number;
  top1ProbPct: number;
  askedCount: number;
  answers: Array<{ questionId: string; answerId: string }>;
  lifeEventCategories: string[];
  headToHeadChoice: 'A' | 'B' | 'UNSURE' | null;
  isMatch: boolean;
  chartSha256?: string | null;
}

export function submitRectificationCalibration(
  calibrationData: RectificationCalibrationPayload,
  signal?: AbortSignal,
): Promise<{ ok: true; referenceId?: string }> {
  return requestJson('/api/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      category: 'rectification_calibration',
      includeChartContext: false,
      calibrationData,
      pagePath: typeof window !== 'undefined' ? window.location.pathname : undefined,
    }),
    signal,
  });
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

export interface ReadingCalibrationPayload {
  chartSha256: string;
  readingMode: ReadingCalibrationMode;
  topic: ReadingCalibrationTopic;
  isMatch: boolean;
  lifeEventTags?: ReadingCalibrationTag[];
}

export function submitReadingCalibration(
  calibrationData: ReadingCalibrationPayload,
  signal?: AbortSignal,
): Promise<{ ok: true; referenceId?: string }> {
  return requestJson('/api/feedback', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      category: 'reading_calibration',
      includeChartContext: false,
      calibrationData: {
        chartSha256: calibrationData.chartSha256,
        readingMode: calibrationData.readingMode,
        topic: calibrationData.topic,
        isMatch: calibrationData.isMatch,
        lifeEventTags: calibrationData.lifeEventTags ?? [],
      },
      pagePath: typeof window !== 'undefined' ? window.location.pathname : undefined,
    }),
    signal,
  });
}
