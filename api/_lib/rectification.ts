import {
  normalizeBirthTemporal,
  type LocationQuery,
  type NormalizeBirthInput,
  type NormalizedBirthTemporal,
} from 'sovana-geo-time';
import { compileChartIR, type ChartIR } from 'sovana-kernel';
import {
  selectNextQuestion,
  type BirthTimeCertaintyMode,
  type QuestionSelectionResult,
  type RectificationQuestion,
  type RectificationSession,
  type RectificationState,
} from 'sovana-solver';
import { getRectificationQuestions } from './data.js';
import { lookupGlobalCityCoords, normalizeVietnamLocationAlias } from './mcp/birthInputNormalizer.js';
import type {
  HeadToHeadChoice,
  RectificationLifeEventCategory,
  ValidatedBirthInput,
  ValidatedRectificationAnswer,
  ValidatedRectificationLifeEvent,
} from './validation.js';
import { vanmenhWasm } from './wasmDispatch.js';

export type RectificationAxis =
  | 'PERSONALITY_SHADOW'
  | 'KINSHIP_ORIGIN'
  | 'SOMATIC_APPEARANCE'
  | 'RETRODICTIVE_EVENTS';

export interface ServerRectificationQuestionOption {
  id: string;
  labelVi: string;
}

export interface ServerRectificationQuestionView {
  id: string;
  category: 'RETRODICTIVE_TIMELINE' | 'SOMATIC_MEDICAL' | 'KINSHIP_TOPOLOGY';
  axis?: RectificationAxis | undefined;
  categoryLabelVi: string;
  promptVi: string;
  options: ServerRectificationQuestionOption[];
}

export interface ServerCandidatePosterior {
  branchIndex: number;
  branchVi: string;
  timeRangeLabel: string;
  probPct: number;
  probMicro: number;
  isTop: boolean;
  isBirthInput: boolean;
}

export interface ServerRectificationEvidenceTrace {
  questionId: string;
  answerLabelVi: string;
  favoredBranches: string[];
  disfavoredBranches: string[];
  reasonVi: string;
}

export interface HeadToHeadOptionView {
  label: 'A' | 'B';
  strengthsVi: string[];
  shadowWeaknessesVi: string[];
  lifeContextVi: string;
}

export interface ServerHeadToHeadChallenge {
  id: string;
  optionA: HeadToHeadOptionView;
  optionB: HeadToHeadOptionView;
  promptVi: string;
}

export interface ServerCandidateChartSummary {
  branchIndex: number;
  branchVi: string;
  timeRangeLabel: string;
  probPct: number;
  cucNameVi: string;
  menhMajorsVi: string;
  thanPalaceNameVi: string;
  quanLocMajorsVi: string;
  taiBachMajorsVi: string;
  phuTheMajorsVi: string;
  hourPillarVi: string;
  hourTenGodVi: string;
}

export interface ServerRectificationViewModel {
  status: 'IN_PROGRESS' | 'LOCKED' | 'INVARIANT_INTERSECTION' | 'HOSPITAL_VERIFIED';
  hourCertaintyMode?: BirthTimeCertaintyMode | undefined;
  lockedShichenBranch?: number | null | undefined;
  entropyBits: number;
  initialEntropyBits: number;
  askedCount: number;
  maxQuestions: number;
  topBranchIndex: number;
  topProbabilityPct: number;
  top1ToTop2Ratio: number;
  posteriors: ServerCandidatePosterior[];
  nextQuestion: ServerRectificationQuestionView | null;
  answeredHistory: {
    questionId: string;
    promptVi: string;
    answerId: string;
    answerLabelVi: string;
  }[];
  invariantSummaryVi: string | null;
  evidenceTrace: ServerRectificationEvidenceTrace[];
  isInconclusive: boolean;
  disambiguationActive?: boolean | undefined;
  headToHeadChallenge?: ServerHeadToHeadChallenge | undefined;
  candidateSummaries?: ServerCandidateChartSummary[] | undefined;
}

export interface ServerRectificationApiPayload extends ServerRectificationViewModel {
  topBranch: number;
  confidence: number;
  posteriorDistribution: ServerCandidatePosterior[];
  priors?: ServerCandidatePosterior[] | undefined;
  questions?: ServerRectificationQuestionView[] | undefined;
}

export interface InitServerRectificationOptions {
  candidateWindowBranches?: readonly number[] | undefined;
  maxQuestions?: number | undefined;
  lifeEvents?: readonly ValidatedRectificationLifeEvent[] | undefined;
}

export interface BuildRectificationPayloadOptions {
  candidateCharts?: readonly ChartIR[] | undefined;
  birthYear?: number | undefined;
  extraTraces?: readonly ServerRectificationEvidenceTrace[] | undefined;
  headToHeadApplied?: boolean | undefined;
  /** Opt into the short web questionnaire; never changes answer replay. */
  skippedQuestionIds?: readonly string[];
}

export interface DisambiguatedQuestionSelection extends QuestionSelectionResult {
  isTop2Disambiguation: boolean;
  top2SplitScore: number;
}

export interface AdjustTemporalOptions {
  civilDateOffsetDays?: number;
  forceRecompute?: boolean;
}

const AXIS_PRIORITY: Readonly<Record<string, number>> = {
  RETRODICTIVE_EVENTS: 0,
  KINSHIP_ORIGIN: 1,
  PERSONALITY_SHADOW: 2,
  SOMATIC_APPEARANCE: 3,
};

const EASY_RECALL_AXES = new Set<string>(['RETRODICTIVE_EVENTS', 'KINSHIP_ORIGIN']);
const EASY_RECALL_IG_RATIO = 0.9;

const AXIS_LABEL_VI: Readonly<Record<RectificationAxis, string>> = {
  PERSONALITY_SHADOW: 'Tính cách & Điểm yếu cốt lõi',
  KINSHIP_ORIGIN: 'Gia cảnh & Lục thân',
  SOMATIC_APPEARANCE: 'Hình tướng & Thể chất',
  RETRODICTIVE_EVENTS: 'Tiền nghiệm biến cố',
};

const CATEGORY_LABEL_VI: Readonly<Record<ServerRectificationQuestionView['category'], string>> = {
  RETRODICTIVE_TIMELINE: 'Tiền nghiệm biến cố',
  SOMATIC_MEDICAL: 'Hình tướng & Thể chất',
  KINSHIP_TOPOLOGY: 'Gia cảnh & Lục thân',
};

function isRectificationAxis(value: string | undefined): value is RectificationAxis {
  return (
    value === 'PERSONALITY_SHADOW' ||
    value === 'KINSHIP_ORIGIN' ||
    value === 'SOMATIC_APPEARANCE' ||
    value === 'RETRODICTIVE_EVENTS'
  );
}

const EARLY_CHILDHOOD_INELIGIBLE_RE =
  /(?:cấp\s*1|tiểu\s+học|thầy\s+cô|ở\s+trường|trường\s+học|bạn\s+cùng\s+lớp|12\s+năm\s+đầu\s+đời|đại\s+học|thực\s+tập|hôn\s+nhân|ly\s+hôn|kết\s+hôn|sinh\s+con|nghề\s+nghiệp|công\s+sở)/iu;
const AGE_THRESHOLD_MENTION_RE =
  /(?:sau\s+tuổi|từ\s+sau\s+tuổi|qua\s+ngưỡng\s+tuổi|từ\s+ngưỡng)\s*(\d{1,2})/giu;
const LONG_MARRIAGE_RE = /(?:15\s*năm.*hôn\s*nhân|hôn\s*nhân.*15\s*năm|ly\s+hôn)/iu;
const OVER_20_YEARS_RE = /hơn\s*20\s*năm/iu;

function isQuestionEligibleForAge(
  question: RectificationQuestion,
  userAge: number | null | undefined,
): boolean {
  if (typeof userAge !== 'number' || !Number.isFinite(userAge)) return true;
  if (typeof question.minAge === 'number' && userAge < question.minAge) return false;
  if (typeof question.maxAge === 'number' && userAge > question.maxAge) return false;
  const text = `${question.promptVi} ${question.options.map((o) => o.labelVi).join(' ')}`;
  if (userAge <= 6 && EARLY_CHILDHOOD_INELIGIBLE_RE.test(text)) return false;
  for (const match of text.matchAll(AGE_THRESHOLD_MENTION_RE)) {
    if (userAge < Number(match[1])) return false;
  }
  if (userAge < 35 && LONG_MARRIAGE_RE.test(text)) return false;
  if (userAge < 40 && OVER_20_YEARS_RE.test(text)) return false;
  return true;
}

function prepareSelectionBank(
  compiledBank: readonly RectificationQuestion[],
  answeredIds: ReadonlySet<string>,
  skippedIds: ReadonlySet<string>,
  axisByQid: Readonly<Record<string, string>>,
  userAge?: number | null,
): RectificationQuestion[] {
  return compiledBank
    .filter(
      (question) =>
        answeredIds.has(question.id) ||
        (!skippedIds.has(question.id) &&
          axisByQid[question.id] !== 'SOMATIC_APPEARANCE' &&
          question.category !== 'SOMATIC_MEDICAL' &&
          isQuestionEligibleForAge(question, userAge)),
    )
    .sort(
      (a, b) =>
        (AXIS_PRIORITY[axisByQid[a.id] ?? ''] ?? 9) -
        (AXIS_PRIORITY[axisByQid[b.id] ?? ''] ?? 9),
    );
}

function toQuestionView(
  question: RectificationQuestion,
  axisByQid: Readonly<Record<string, string>>,
): ServerRectificationQuestionView {
  const rawAxis = axisByQid[question.id];
  const axis = isRectificationAxis(rawAxis) ? rawAxis : undefined;
  const category = question.category as ServerRectificationQuestionView['category'];
  return {
    id: question.id,
    category,
    ...(axis ? { axis } : {}),
    categoryLabelVi: axis
      ? AXIS_LABEL_VI[axis]
      : (CATEGORY_LABEL_VI[category] ?? 'Tiền nghiệm biến cố'),
    promptVi: question.promptVi,
    options: question.options.map((opt) => ({ id: opt.id, labelVi: opt.labelVi })),
  };
}

let cachedAxisByQid: Record<string, string> | null = null;
function getAxisByQidRecord(compiledBank?: readonly RectificationQuestion[]): Record<string, string> {
  if (!cachedAxisByQid) {
    const out: Record<string, string> = {};
    try {
      for (const q of getRectificationQuestions() as ReadonlyArray<
        RectificationQuestion & { axis?: string }
      >) {
        if (q.axis) out[q.id] = q.axis;
      }
      if (Object.keys(out).length > 0) cachedAxisByQid = out;
    } catch {
      // Bank not yet preloaded
    }
  }
  const merged: Record<string, string> = { ...(cachedAxisByQid ?? {}) };
  if (compiledBank) {
    for (const q of compiledBank as ReadonlyArray<RectificationQuestion & { axis?: string }>) {
      if (q.axis) merged[q.id] = q.axis;
    }
  }
  return merged;
}

export function branchFromCivilClock(hour: number, minute: number): number {
  const ms = (hour * 3600 + minute * 60) * 1000;
  if (ms >= 82_800_000 || ms < 3_600_000) return 0;
  return Math.floor((ms - 3_600_000) / 7_200_000) + 1;
}

export function resolveRequestedShichenBranch(
  input: Pick<ValidatedBirthInput, 'hour' | 'minute' | 'timeMode'>,
  baseTemporal: NormalizedBirthTemporal,
): number {
  return input.timeMode === 'true-solar'
    ? baseTemporal.trueSolarTime.shichenBranch
    : branchFromCivilClock(input.hour, input.minute);
}

const COORD_PAIR_RE = /^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/;

export type BirthInputWithTimeZone = ValidatedBirthInput & {
  readonly ianaTimeZone?: string;
};

export function attachBirthTimeZone(
  input: ValidatedBirthInput,
  ianaTimeZone?: string,
): ValidatedBirthInput {
  if (!ianaTimeZone) return input;
  return { ...input, ianaTimeZone } as ValidatedBirthInput;
}

export function extractBirthTimeZone(input: ValidatedBirthInput): string | undefined {
  const raw = (input as BirthInputWithTimeZone).ianaTimeZone;
  return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : undefined;
}

function parseLocationQueryAndTz(
  rawLoc: string,
  explicitIanaTimeZone?: string,
): { location: LocationQuery; ianaTimeZone?: string; isGlobalOrCoord: boolean } {
  const trimmed = normalizeVietnamLocationAlias((rawLoc ?? '').trim());
  if (!trimmed) {
    return {
      location: 'Hà Nội',
      ...(explicitIanaTimeZone ? { ianaTimeZone: explicitIanaTimeZone } : {}),
      isGlobalOrCoord: Boolean(explicitIanaTimeZone),
    };
  }
  const coordMatch = COORD_PAIR_RE.exec(trimmed);
  if (coordMatch) {
    const lat = Number(coordMatch[1]);
    const lon = Number(coordMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lon) && lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180) {
      return {
        location: { lat, lon },
        ...(explicitIanaTimeZone ? { ianaTimeZone: explicitIanaTimeZone } : {}),
        isGlobalOrCoord: true,
      };
    }
  }
  const globalCity = lookupGlobalCityCoords(trimmed);
  if (globalCity) {
    return {
      location: { lat: globalCity.lat, lon: globalCity.lon },
      ianaTimeZone: explicitIanaTimeZone ?? globalCity.ianaTimeZone,
      isGlobalOrCoord: true,
    };
  }
  return {
    location: trimmed,
    ...(explicitIanaTimeZone ? { ianaTimeZone: explicitIanaTimeZone } : {}),
    isGlobalOrCoord: Boolean(explicitIanaTimeZone),
  };
}

function isGlobalOrCoordBaseInput(baseInput: NormalizeBirthInput): boolean {
  return typeof baseInput.location === 'object' || Boolean(baseInput.ianaTimeZone);
}

function adjustGlobalTemporalToTargetShichen(
  baseInput: NormalizeBirthInput,
  baseTemporal: NormalizedBirthTemporal,
  targetBranch: number,
  options?: AdjustTemporalOptions,
): NormalizedBirthTemporal {
  const civilDateOffsetDays = options?.civilDateOffsetDays ?? 0;
  const forceRecompute = options?.forceRecompute ?? false;
  const normalizedTarget = ((Math.trunc(targetBranch) % 12) + 12) % 12;

  if (
    !forceRecompute &&
    civilDateOffsetDays === 0 &&
    baseTemporal.trueSolarTime.shichenBranch === normalizedTarget
  ) {
    return baseTemporal;
  }

  const targetSolarMinutes = normalizedTarget === 0 ? 40 : normalizedTarget * 120;
  const corrMinutes = Math.round((baseTemporal.trueSolarTime.totalCorrectionMs ?? 0) / 60_000);
  const rawWallMinutes = targetSolarMinutes - corrMinutes;
  const extraDayShift = Math.floor(rawWallMinutes / 1440);
  const wrappedWallMinutes = ((rawWallMinutes % 1440) + 1440) % 1440;
  const targetHour = Math.floor(wrappedWallMinutes / 60);
  const targetMinute = wrappedWallMinutes % 60;

  const shifted = new Date(
    Date.UTC(baseInput.year, baseInput.month - 1, baseInput.day + civilDateOffsetDays + extraDayShift),
  );
  const makeCandidate = (dayDelta: number, h: number, m: number): NormalizedBirthTemporal => {
    const dt = new Date(
      Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate() + dayDelta),
    );
    const candidateInput: NormalizeBirthInput = {
      ...baseInput,
      year: dt.getUTCFullYear(),
      month: dt.getUTCMonth() + 1,
      day: dt.getUTCDate(),
      hour: h,
      minute: m,
      second: 0,
    };
    try {
      return normalizeBirthTemporal(candidateInput);
    } catch {
      const { migrationDestination: _ignored, ...withoutDest } = candidateInput;
      return normalizeBirthTemporal(withoutDest);
    }
  };

  let result = makeCandidate(0, targetHour, targetMinute);
  if (result.trueSolarTime.shichenBranch !== normalizedTarget) {
    const refinedCorrMin = Math.round((result.trueSolarTime.totalCorrectionMs ?? 0) / 60_000);
    const refinedWall = targetSolarMinutes - refinedCorrMin;
    const refinedDayShift = Math.floor(refinedWall / 1440);
    const refinedWrapped = ((refinedWall % 1440) + 1440) % 1440;
    const retry = makeCandidate(
      refinedDayShift - extraDayShift,
      Math.floor(refinedWrapped / 60),
      refinedWrapped % 60,
    );
    if (retry.trueSolarTime.shichenBranch === normalizedTarget) {
      result = retry;
    }
  }
  return result;
}

export function makeBaseNormalizeInput(input: ValidatedBirthInput): NormalizeBirthInput {
  const parsedLoc = parseLocationQueryAndTz(input.birthLocation, extractBirthTimeZone(input));
  const destTrimmed = (input.currentLocation ?? '').trim();
  const parsedDest = destTrimmed ? parseLocationQueryAndTz(destTrimmed) : null;
  return {
    year: input.year,
    month: input.month,
    day: input.day,
    hour: input.hour,
    minute: input.minute,
    second: 0,
    location: parsedLoc.location,
    ...(parsedLoc.ianaTimeZone ? { ianaTimeZone: parsedLoc.ianaTimeZone } : {}),
    calendarMode: input.calendarMode,
    leapMonthPolicy: input.leapMonthPolicy,
    lateZiPolicy: input.lateZiPolicy,
    ...(parsedLoc.isGlobalOrCoord ? { timeMode: input.timeMode } : {}),
    ...(parsedDest ? { migrationDestination: parsedDest.location } : {}),
  };
}

export function normalizeTemporalSafeServer(input: ValidatedBirthInput): NormalizedBirthTemporal {
  const parsedLoc = parseLocationQueryAndTz(input.birthLocation, extractBirthTimeZone(input));
  if (parsedLoc.isGlobalOrCoord) {
    const base = makeBaseNormalizeInput(input);
    try {
      return normalizeBirthTemporal(base);
    } catch {
      if (base.migrationDestination !== undefined) {
        const { migrationDestination: _ignored, ...withoutDest } = base;
        try {
          return normalizeBirthTemporal(withoutDest);
        } catch {
          // Fall back to safe WASM normalization
        }
      }
    }
  }
  return vanmenhWasm('rect.normalizeTemporalSafe', input);
}

export function adjustTemporalToTargetShichen(
  baseInput: NormalizeBirthInput,
  baseTemporal: NormalizedBirthTemporal,
  targetBranch: number,
  options?: AdjustTemporalOptions,
): NormalizedBirthTemporal {
  if (isGlobalOrCoordBaseInput(baseInput)) {
    return adjustGlobalTemporalToTargetShichen(baseInput, baseTemporal, targetBranch, options);
  }
  return vanmenhWasm('rect.adjustTemporal', {
    baseInput,
    baseTemporal,
    targetBranch,
    civilDateOffsetDays: options?.civilDateOffsetDays ?? 0,
    forceRecompute: options?.forceRecompute ?? false,
  });
}

export function compile12CandidateChartsServer(
  input: ValidatedBirthInput,
  baseTemporalOverride?: NormalizedBirthTemporal,
): ChartIR[] {
  const parsedLoc = parseLocationQueryAndTz(input.birthLocation, extractBirthTimeZone(input));
  if (parsedLoc.isGlobalOrCoord) {
    const baseInput = makeBaseNormalizeInput(input);
    const baseTemporal = baseTemporalOverride ?? normalizeTemporalSafeServer(input);
    const charts: ChartIR[] = [];
    for (let branch = 0; branch < 12; branch += 1) {
      const temporal = adjustGlobalTemporalToTargetShichen(baseInput, baseTemporal, branch);
      charts.push(
        compileChartIR({
          temporal,
          gender: input.gender,
          targetYear: input.targetYear,
          ...(input.activeSilo === 'bac-phai-phi-tinh' ? { includeBacPhaiPhiTinh: true } : {}),
        }),
      );
    }
    return charts;
  }
  return vanmenhWasm('rect.compile12Charts', input);
}

export function clampRectificationAge(age: number): number {
  if (!Number.isFinite(age)) return 0;
  return Math.max(0, Math.min(120, Math.floor(age)));
}

export function computeUserAgeUtc7(birthYear: number): number {
  const currentYear = new Date(Date.now() + 7 * 3600_000).getUTCFullYear();
  return clampRectificationAge(currentYear - birthYear);
}

export function initServerRectificationSession(
  input: ValidatedBirthInput,
  candidateCharts?: readonly ChartIR[],
  temporal?: NormalizedBirthTemporal,
  options?: InitServerRectificationOptions,
): {
  session: RectificationSession;
  temporal: NormalizedBirthTemporal;
  charts: ChartIR[];
  lifeEventTraces: ServerRectificationEvidenceTrace[];
} {
  const parsedLoc = parseLocationQueryAndTz(input.birthLocation, extractBirthTimeZone(input));
  const effectiveTemporal =
    temporal ?? (parsedLoc.isGlobalOrCoord ? normalizeTemporalSafeServer(input) : undefined);
  const effectiveCharts =
    candidateCharts ??
    (parsedLoc.isGlobalOrCoord ? compile12CandidateChartsServer(input, effectiveTemporal) : undefined);
  return vanmenhWasm('rect.initSession', {
    input,
    ...(effectiveCharts ? { candidateCharts: effectiveCharts } : {}),
    ...(effectiveTemporal ? { temporal: effectiveTemporal } : {}),
    questionBank: getRectificationQuestions(),
    userAge: computeUserAgeUtc7(input.year),
    ...(options?.maxQuestions !== undefined ? { maxQuestions: options.maxQuestions } : {}),
    ...(options?.candidateWindowBranches
      ? { candidateWindowBranches: options.candidateWindowBranches }
      : {}),
    ...(options?.lifeEvents ? { lifeEvents: options.lifeEvents } : {}),
  });
}

export function getTop2Probabilities(state: RectificationState): {
  top1: number;
  top2: number;
} {
  const sorted = [...state.candidates].sort((a, b) =>
    b.probMicro !== a.probMicro ? b.probMicro - a.probMicro : a.shichenBranch - b.shichenBranch,
  );
  const totalPositive = sorted.reduce((acc, c) => acc + (c.probMicro > 0 ? c.probMicro : 0), 0);
  const denom = totalPositive > 0 ? totalPositive : 1_000_000;
  return {
    top1: Math.max(0, sorted[0]?.probMicro ?? 0) / denom,
    top2: Math.max(0, sorted[1]?.probMicro ?? 0) / denom,
  };
}

export function isTop2DisambiguationAllowed(state: RectificationState): boolean {
  const { top1, top2 } = getTop2Probabilities(state);
  const topSum = Math.round((top1 + top2) * 1e9) / 1e9;
  return topSum >= 0.45 && top1 < 0.70;
}

function collectSomaticQuestionIds(compiledBank: readonly RectificationQuestion[]): Set<string> {
  const somatic = new Set<string>();
  const axisByQid = getAxisByQidRecord(compiledBank);
  for (const [qid, axis] of Object.entries(axisByQid)) {
    if (axis === 'SOMATIC_APPEARANCE') somatic.add(qid);
  }
  for (const q of compiledBank as ReadonlyArray<RectificationQuestion & { axis?: string }>) {
    if (q.category === 'SOMATIC_MEDICAL' || q.axis === 'SOMATIC_APPEARANCE') {
      somatic.add(q.id);
    }
  }
  try {
    for (const q of getRectificationQuestions() as ReadonlyArray<
      RectificationQuestion & { axis?: string }
    >) {
      if (q.category === 'SOMATIC_MEDICAL' || q.axis === 'SOMATIC_APPEARANCE') {
        somatic.add(q.id);
      }
    }
  } catch {
    // Bank not yet preloaded
  }
  return somatic;
}

export function applyServerRectificationAnswers(
  session: RectificationSession,
  answers: readonly ValidatedRectificationAnswer[],
): { ok: true; state: RectificationState } | { ok: false; message: string } {
  if (answers.length > 0) {
    const somaticIds = collectSomaticQuestionIds(session.compiledBank);
    if (answers.some((answer) => somaticIds.has(answer.questionId))) {
      return {
        ok: false,
        message: 'Câu hỏi hình tướng/thể chất không được áp dụng trong bài khảo giờ sinh.',
      };
    }
  }
  return vanmenhWasm('rect.applyAnswers', { session, answers });
}

export function selectNextQuestionWithDisambiguation(
  state: RectificationState,
  compiledBank: readonly RectificationQuestion[],
): DisambiguatedQuestionSelection | null {
  const axisByQid = getAxisByQidRecord(compiledBank);
  const answered = new Set(state.answers.map((answer) => answer.questionId));
  const candidateBank = prepareSelectionBank(
    compiledBank,
    answered,
    new Set(),
    axisByQid,
    state.userAge,
  );
  const allowDisambig = isTop2DisambiguationAllowed(state);
  const pickQuestion = (
    bank: readonly RectificationQuestion[],
  ): DisambiguatedQuestionSelection | null => {
    if (bank.length === 0) return null;
    if (allowDisambig) {
      return vanmenhWasm<DisambiguatedQuestionSelection | null>('rect.selectNextDisambiguated', {
        state,
        compiledBank: bank,
      });
    }
    const raw = selectNextQuestion(state, bank);
    return raw ? { ...raw, isTop2Disambiguation: false, top2SplitScore: 0 } : null;
  };

  const best = pickQuestion(candidateBank);
  if (!best || best.expectedInfoGainMillibits <= 0) return null;
  // Preserve strict maximum-IG selection during surgical Top-2 disambiguation
  // and uncorroborated raw-lock corroboration (lockedShichenBranch !== null);
  // somatic exclusion, skip filtering, positive-IG gating, and exact-tie axis
  // ordering are already enforced by candidateBank.
  if (
    best.isTop2Disambiguation ||
    state.lockedShichenBranch !== null ||
    EASY_RECALL_AXES.has(axisByQid[best.questionId] ?? '')
  ) {
    return best;
  }

  const easyBank = candidateBank.filter(
    (question) => answered.has(question.id) || EASY_RECALL_AXES.has(axisByQid[question.id] ?? ''),
  );
  if (easyBank.length === 0) return best;
  const easyBest = pickQuestion(easyBank);
  if (
    easyBest &&
    easyBest.expectedInfoGainMillibits > 0 &&
    easyBest.expectedInfoGainMillibits >=
      Math.floor(best.expectedInfoGainMillibits * EASY_RECALL_IG_RATIO)
  ) {
    return easyBest;
  }
  return best;
}

export function buildRectificationEvidenceTrace(
  state: RectificationState,
  compiledBank: readonly RectificationQuestion[],
): ServerRectificationEvidenceTrace[] {
  return vanmenhWasm('rect.evidenceTrace', {
    state,
    compiledBank,
    axisByQid: getAxisByQidRecord(compiledBank),
  });
}

export function scoreZiweiForLifeEvent(
  chart: ChartIR,
  yearBranchIndex: number,
  nominalAge: number,
  category: RectificationLifeEventCategory,
): number {
  return vanmenhWasm('rect.scoreZiweiLifeEvent', {
    chart,
    yearBranchIndex,
    nominalAge,
    category,
  });
}

export function scoreBaziHourPillarForLifeEvent(
  chart: ChartIR,
  yearStemIndex: number,
  yearBranchIndex: number,
  category: RectificationLifeEventCategory,
): number {
  return vanmenhWasm('rect.scoreBaziLifeEvent', {
    chart,
    yearStemIndex,
    yearBranchIndex,
    category,
  });
}

export function applyLifeEventAnchorsToState(
  state: RectificationState,
  charts: readonly ChartIR[],
  lifeEvents: readonly ValidatedRectificationLifeEvent[],
  birthYear: number,
): { state: RectificationState; traces: ServerRectificationEvidenceTrace[] } {
  return vanmenhWasm('rect.applyLifeEvents', { state, charts, lifeEvents, birthYear });
}

export function resolveHeadToHeadBranchOrder(
  top1Branch: number,
  top2Branch: number,
  birthYear: number,
): { branchA: number; branchB: number } {
  return vanmenhWasm('rect.headToHeadOrder', { top1Branch, top2Branch, birthYear });
}

const MAJOR_STAR_PLAIN_VI: Readonly<Record<string, string>> = {
  'Tử Vi': 'phong thái điềm tĩnh, thích bao quát và giữ vai trò dẫn dắt',
  'Thiên Cơ': 'đầu óc linh hoạt, nhạy bén phân tích và hay xoay chuyển phương án',
  'Thái Dương': 'tính cách cởi mở, quang minh, thích gánh vác và lan tỏa năng lượng',
  'Vũ Khúc': 'tác phong dứt khoát, thực tế, trọng hiệu quả và kỷ luật tiền bạc',
  'Thiên Đồng': 'tâm tính hiền hòa, trọng cảm xúc, dễ thích nghi và tìm sự êm ấm',
  'Liêm Trinh': 'cá tính nguyên tắc, giàu tự trọng, sắc sảo và thẳng thắn',
  'Thiên Phủ': 'nếp sống vững vàng, biết tích lũy, giữ chữ tín và lo xa',
  'Thái Âm': 'nội tâm tinh tế, sâu lắng, cẩn trọng và giàu sự chăm chút',
  'Tham Lang': 'tính khí phóng khoáng, nhạy bén cơ hội, đa tài nghệ và ham trải nghiệm',
  'Cự Môn': 'khả năng quan sát sắc bén, thẳng lời, hay đặt câu hỏi đến tận cùng',
  'Thiên Tướng': 'phong thái chỉn chu, trọng lễ nghĩa, giữ hòa khí và hay đứng ra điều phối',
  'Thiên Lương': 'tính tình chững chạc, bao dung, thích nâng đỡ người khác bằng kinh nghiệm',
  'Thất Sát': 'ý chí mạnh mẽ, quyết đoán, dám đối đầu trực diện thử thách lớn',
  'Phá Quân': 'tinh thần đột phá, không ngại đập cũ xây mới và ưa thay đổi mạnh',
};

const PALACE_PLAIN_VI: Readonly<Record<string, string>> = {
  'Mệnh': 'chính mình và định hướng sống',
  'Phụ Mẫu': 'cha mẹ, gia đình gốc và bậc bề trên',
  'Phúc Đức': 'đời sống tinh thần, gia phong và sự bình an nội tâm',
  'Điền Trạch': 'nhà cửa, chốn an cư và tài sản tích lũy',
  'Quan Lộc': 'sự nghiệp, công việc và vị thế chuyên môn',
  'Nô Bộc': 'đồng nghiệp, cộng sự và các mối quan hệ xã hội',
  'Thiên Di': 'môi trường bên ngoài, việc đi xa và giao thiệp rộng',
  'Tật Ách': 'sức khỏe, thể trạng và cách vượt qua áp lực',
  'Tài Bạch': 'tiền bạc, thu nhập và cách xoay xở kinh tế',
  'Tử Tức': 'con cái, thế hệ kế tiếp và thành quả về sau',
  'Phu Thê': 'chuyện tình cảm lứa đôi và đời sống hôn nhân',
  'Huynh Đệ': 'anh chị em, bạn bè gắn bó và người đồng hành',
};

const TEN_GOD_PLAIN_VI: Readonly<Record<string, { strength: string; shadow: string }>> = {
  'Chính Tài': {
    strength: 'thực tế, bền bỉ tích lũy từ công sức ổn định',
    shadow: 'Dễ quá thận trọng trước bước ngoặt rủi ro cao nên đôi lúc bỏ lỡ cơ hội nhanh.',
  },
  'Thiên Tài': {
    strength: 'linh hoạt nắm bắt cơ hội thu nhập bất ngờ và xoay vốn nhanh',
    shadow: 'Dễ chi tiêu hoặc mở rộng đầu tư quá tay khi thấy cơ hội trước mắt.',
  },
  'Chính Quan': {
    strength: 'chỉn chu, trọng quy củ, trách nhiệm và uy tín lâu dài',
    shadow: 'Hay tự ràng buộc mình vào khuôn phép và kỳ vọng của tập thể.',
  },
  'Thất Sát': {
    strength: 'bản lĩnh quyết liệt, chịu áp lực cao và dám mở lối riêng',
    shadow: 'Khi căng thẳng dễ phản ứng gắt hoặc ôm hết việc nặng về phía mình.',
  },
  'Thiên Quan': {
    strength: 'cứng cỏi, nhanh nhạy ứng phó biến động và thích tự chủ',
    shadow: 'Dễ cảnh giác quá mức hoặc khó buông lỏng khi môi trường thay đổi.',
  },
  'Chính Ấn': {
    strength: 'ham học hỏi, điềm đạm, giữ nền nếp và được nể trọng',
    shadow: 'Đôi lúc cân nhắc quá lâu hoặc nể tình nên chậm dứt khoát thay đổi.',
  },
  'Thiên Ấn': {
    strength: 'trực giác sắc bén, tư duy khác biệt và thích tự chiêm nghiệm',
    shadow: 'Dễ giữ khoảng cách với số đông và hay suy tư một mình khi gặp chuyện khó.',
  },
  'Thực Thần': {
    strength: 'ôn hòa, chú trọng chất lượng sống, khéo léo và tạo thiện cảm',
    shadow: 'Đôi khi ưu tiên sự thoải mái trước mắt mà chậm đẩy tiến độ cạnh tranh gắt.',
  },
  'Thương Quan': {
    strength: 'sắc sảo, sáng tạo mạnh, thẳng tính và ngại bị gò bó',
    shadow: 'Lời nói thẳng thắn dễ vô tình chạm tự ái của người ưa khuôn mẫu.',
  },
  'Tỷ Kiên': {
    strength: 'độc lập, kiên định lập trường và tự lực gánh vác',
    shadow: 'Khó nhượng bộ khi giữ chính kiến nên dễ tự gánh áp lực một mình.',
  },
  'Kiếp Tài': {
    strength: 'xông xáo, cạnh tranh mạnh, hào phóng và hành động nhanh',
    shadow: 'Dễ hao hụt công sức hoặc tiền bạc vì cả tin và quyết định theo cảm hứng.',
  },
  'Kiêu Thần': {
    strength: 'tự chủ sâu, nhìn xa trông rộng và giàu trực giác riêng',
    shadow: 'Hay đa nghi hoặc giữ kín suy nghĩ nên người ngoài khó nắm bắt.',
  },
};

const H2H_SORTED_STARS = Object.keys(MAJOR_STAR_PLAIN_VI).sort((a, b) => b.length - a.length);
const H2H_SORTED_PALACES = Object.keys(PALACE_PLAIN_VI).sort((a, b) => b.length - a.length);
const H2H_SORTED_TEN_GODS = Object.keys(TEN_GOD_PLAIN_VI).sort((a, b) => b.length - a.length);

function escapeRegexLiteral(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function replaceWholeTerm(text: string, term: string, replacement: string): string {
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegexLiteral(term)}(?![\\p{L}\\p{N}])`, 'giu');
  return text.replace(re, replacement);
}

function translateStarListPlainVi(rawList: string): string {
  const parts = rawList
    .split(/[,–\-|/]+|\bvà\b/iu)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) return rawList;
  return parts
    .map((part) => {
      const hit = H2H_SORTED_STARS.find(
        (star) => star.localeCompare(part, 'vi', { sensitivity: 'base' }) === 0,
      );
      return hit ? MAJOR_STAR_PLAIN_VI[hit]! : part;
    })
    .join('; ');
}

function lookupPalacePlainVi(rawPalace: string): string {
  const trimmed = rawPalace.trim();
  const hit = H2H_SORTED_PALACES.find(
    (palace) => palace.localeCompare(trimmed, 'vi', { sensitivity: 'base' }) === 0,
  );
  return hit ? PALACE_PLAIN_VI[hit]! : trimmed;
}

function lookupTenGodPlainVi(rawTenGod: string): string {
  const trimmed = rawTenGod.trim();
  const hit = H2H_SORTED_TEN_GODS.find(
    (tg) => tg.localeCompare(trimmed, 'vi', { sensitivity: 'base' }) === 0,
  );
  return hit ? TEN_GOD_PLAIN_VI[hit]!.strength : trimmed;
}

function sanitizePlainProseVi(raw: string): string {
  let text = raw.trim();
  if (!text) return '';

  // 1. Structured WASM Head-to-Head sentence patterns -> natural everyday Vietnamese
  const coreComboMatch =
    /^Khí chất cốt lõi nổi bật theo tổ hợp (.+?),\s*có dấu ấn cá nhân rõ rệt\.?$/iu.exec(text);
  if (coreComboMatch) {
    text = `Nét tính cách chủ đạo: ${translateStarListPlainVi(coreComboMatch[1]!)}, tạo dấu ấn cá nhân rõ rệt.`;
  }

  const borrowEnvMatch =
    /^Khả năng thích nghi linh hoạt cao,\s*dễ hòa nhập và mượn lực môi trường \((.+?)\)\.?$/iu.exec(
      text,
    );
  if (borrowEnvMatch) {
    text = `Khả năng thích nghi linh hoạt cao, dễ hòa nhập và hưởng lợi từ hoàn cảnh bên ngoài: ${translateStarListPlainVi(borrowEnvMatch[1]!)}.`;
  }

  const favoredPalaceMatch =
    /^Điểm thuận lợi tự nhiên và lộc khí thường mở ra rõ nhất ở phương diện (.+?)\.?$/iu.exec(text);
  if (favoredPalaceMatch) {
    text = `Điểm thuận lợi tự nhiên và cơ hội hanh thông thường mở ra rõ nhất ở mảng ${lookupPalacePlainVi(favoredPalaceMatch[1]!)}.`;
  }

  const knotPalaceMatch =
    /^Thường hay vướng bận,\s*lo âu hoặc dễ gặp nút thắt lặp lại ở phương diện (.+?)\.?$/iu.exec(
      text,
    );
  if (knotPalaceMatch) {
    text = `Thường hay vướng bận, lo âu hoặc dễ gặp nút thắt lặp lại ở mảng ${lookupPalacePlainVi(knotPalaceMatch[1]!)}.`;
  }

  const lifeCtxMatch =
    /^Hậu vận \(cung Thân\) hướng mạnh về (.+?);\s*khí chất trụ hậu vận thuộc (.+?),\s*hợp hành (.+?)\.?$/iu.exec(
      text,
    );
  if (lifeCtxMatch) {
    text = `Giai đoạn trung – hậu vận dồn trọng tâm về mảng ${lookupPalacePlainVi(lifeCtxMatch[1]!)}; nếp sống lâu dài thiên về kiểu ${lookupTenGodPlainVi(lifeCtxMatch[2]!)}, thuận với sắc khí hành ${lifeCtxMatch[3]!.trim()}.`;
  }

  // 2. General fallback sanitization for any remaining jargon or custom text
  text = text.replace(/\(cung\s+Thân\)\s*/giu, '');
  text = replaceWholeTerm(text, 'cung Thân', 'giai đoạn hậu vận');
  text = text.replace(/(?:theo\s+)?tổ\s*hợp\s*/giu, '');
  text = text.replace(/trụ\s+hậu\s+vận\s+thuộc\s+/giu, 'nếp sống giai đoạn sau thiên về ');
  text = text.replace(
    /(?<![\p{L}\p{N}])Giờ\s+(?:Tý|Sửu|Dần|Mão|Thìn|Tỵ|Tị|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)(?![\p{L}\p{N}])/giu,
    'khung giờ sinh này',
  );

  // Translate Thập Thần first when in TenGod context (avoids Thất Sát ambiguity), then stars, then remaining TenGods & palaces
  for (const tg of H2H_SORTED_TEN_GODS) {
    if (tg === 'Thất Sát') continue;
    text = replaceWholeTerm(text, tg, TEN_GOD_PLAIN_VI[tg]!.strength);
  }
  for (const star of H2H_SORTED_STARS) {
    text = replaceWholeTerm(text, star, MAJOR_STAR_PLAIN_VI[star]!);
  }
  text = replaceWholeTerm(text, 'Thất Sát', TEN_GOD_PLAIN_VI['Thất Sát']!.strength);
  for (const palace of H2H_SORTED_PALACES) {
    text = text.replace(
      new RegExp(`(?<![\\p{L}\\p{N}])(?:cung|phương diện)\\s+${escapeRegexLiteral(palace)}(?![\\p{L}\\p{N}])`, 'giu'),
      `mảng ${PALACE_PLAIN_VI[palace]!}`,
    );
    text = replaceWholeTerm(text, palace, PALACE_PLAIN_VI[palace]!);
  }

  return text
    .replace(/\s+/gu, ' ')
    .replace(/\s+([,.;:!?])/gu, '$1')
    .replace(/\.{2,}/gu, '.')
    .trim();
}

function normalizeSentenceKey(sentence: string): string {
  return sentence.trim().toLowerCase().replace(/\s+/gu, ' ');
}

function dedupeSanitizedSentences(items: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const clean = sanitizePlainProseVi(raw);
    if (!clean) continue;
    const key = normalizeSentenceKey(clean);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

function resolveH2HChartPair(
  challengeId: string,
  state?: RectificationState,
  charts?: readonly ChartIR[],
): { chartA?: ChartIR | undefined; chartB?: ChartIR | undefined } {
  if (!charts || charts.length === 0) return {};
  const idMatch = /^h2h_\d+_(\d{1,2})_(\d{1,2})$/.exec(challengeId);
  if (idMatch) {
    return {
      chartA: charts[Number(idMatch[1])],
      chartB: charts[Number(idMatch[2])],
    };
  }
  if (state && state.candidates.length >= 2) {
    const sorted = [...state.candidates].sort((a, b) =>
      b.probMicro !== a.probMicro ? b.probMicro - a.probMicro : a.shichenBranch - b.shichenBranch,
    );
    return {
      chartA: charts[sorted[0]!.shichenBranch],
      chartB: charts[sorted[1]!.shichenBranch],
    };
  }
  return {};
}

function deriveContrastiveTraits(
  chart: ChartIR | undefined,
  lifeContextVi: string,
): { strengths: string[]; weaknesses: string[] } {
  const strengths: string[] = [];
  const weaknesses: string[] = [];

  if (chart) {
    const palaces = chart.ziweiNamPhai.palaces;
    const quanLoc = palaces.find((p) => p.palaceName === 'Quan Lộc');
    const taiBach = palaces.find((p) => p.palaceName === 'Tài Bạch');
    const phuThe = palaces.find((p) => p.palaceName === 'Phu Thê');
    const menhPalace = palaces[chart.ziweiNamPhai.menhBranch];

    const addStarStrength = (prefix: string, stars: readonly { name: string }[] | undefined) => {
      const names = (stars ?? []).map((s) => MAJOR_STAR_PLAIN_VI[s.name]).filter(Boolean);
      if (names.length > 0) strengths.push(`${prefix} ${names.join('; ')}.`);
    };
    addStarStrength('Trong công việc và con đường phấn đấu, bạn hay bộc lộ', quanLoc?.majorStars);
    addStarStrength('Trong chuyện tiền bạc và tích lũy, bạn thường giữ', taiBach?.majorStars);
    addStarStrength('Trong gắn kết tình cảm lứa đôi, bạn mang nét', phuThe?.majorStars);

    const hoaKyPalace = palaces.find(
      (p) =>
        p.majorStars.some((s) => s.sihuaTransform === 'Hóa Kỵ') ||
        p.minorStars.some((s) => s.sihuaTransform === 'Hóa Kỵ'),
    );
    if (hoaKyPalace) {
      const plainDomain = PALACE_PLAIN_VI[hoaKyPalace.palaceName] ?? 'cuộc sống hằng ngày';
      weaknesses.push(
        `Hay tự trăn trở, cầu toàn hoặc phải tự mình tháo gỡ nhiều lần ở mảng ${plainDomain}.`,
      );
    }

    if (menhPalace?.voChinhDieu) {
      weaknesses.push(
        'Khi đứng trước nhiều lựa chọn cùng lúc, tâm lý dễ bị tác động bởi bầu không khí xung quanh.',
      );
    }
    if (menhPalace?.tuanTrung || menhPalace?.trietLo) {
      weaknesses.push(
        'Giai đoạn đầu đời dễ phải đổi hướng hoặc tự mở lối đi thay vì theo sẵn khuôn mẫu.',
      );
    }

    const hourTenGod = chart.bazi.hourPillar.stemTenGod;
    const tgInfo = TEN_GOD_PLAIN_VI[hourTenGod];
    if (tgInfo) {
      strengths.push(`Cách phản ứng thực tế hằng ngày mang nét ${tgInfo.strength}.`);
      weaknesses.push(tgInfo.shadow);
    }

    if (chart.bazi.strengthClass === 'THAN_VUONG') {
      strengths.push('Nội lực cá nhân vững, dễ tự đứng ra gánh vác việc lớn khi vào guồng.');
      weaknesses.push('Đôi khi quá tự tin vào phán đoán riêng mà ít lắng nghe góc nhìn trái chiều.');
    } else if (chart.bazi.strengthClass === 'THAN_NHUOC') {
      strengths.push('Nhạy cảm với bối cảnh xung quanh, biết mượn nhịp hợp tác để tiến vững.');
      weaknesses.push('Khi phải gồng gánh áp lực kéo dài một mình dễ thấm mệt hoặc tự nghi ngờ.');
    }
  }

  if (lifeContextVi) {
    const cleanFocus = lifeContextVi.replace(/\.$/u, '');
    strengths.push(`Điểm tựa dễ thấy rõ nhất về hậu vận: ${cleanFocus}.`);
    weaknesses.push(`Dễ dồn quá nhiều kỳ vọng và sức lực vào nhịp thay đổi: ${cleanFocus}.`);
  }

  return { strengths, weaknesses };
}

function pickDistinctFallback(
  candidates: readonly string[],
  forbiddenKeys: ReadonlySet<string>,
  sideFallback: string,
): string {
  for (const cand of candidates) {
    const clean = sanitizePlainProseVi(cand);
    if (clean && !forbiddenKeys.has(normalizeSentenceKey(clean))) {
      return clean;
    }
  }
  return sideFallback;
}

export function sanitizeAndContrastHeadToHead(
  challenge: ServerHeadToHeadChallenge,
  state?: RectificationState,
  charts?: readonly ChartIR[],
): ServerHeadToHeadChallenge {
  const promptVi = sanitizePlainProseVi(challenge.promptVi);
  const lifeContextA = sanitizePlainProseVi(challenge.optionA.lifeContextVi);
  const lifeContextB = sanitizePlainProseVi(challenge.optionB.lifeContextVi);

  const aStrRaw = dedupeSanitizedSentences(challenge.optionA.strengthsVi);
  const bStrRaw = dedupeSanitizedSentences(challenge.optionB.strengthsVi);
  const aWeakRaw = dedupeSanitizedSentences(challenge.optionA.shadowWeaknessesVi);
  const bWeakRaw = dedupeSanitizedSentences(challenge.optionB.shadowWeaknessesVi);

  const aStrRawKeys = new Set(aStrRaw.map(normalizeSentenceKey));
  const bStrRawKeys = new Set(bStrRaw.map(normalizeSentenceKey));
  const aWeakRawKeys = new Set(aWeakRaw.map(normalizeSentenceKey));
  const bWeakRawKeys = new Set(bWeakRaw.map(normalizeSentenceKey));

  const aStrengths = aStrRaw.filter((s) => !bStrRawKeys.has(normalizeSentenceKey(s)));
  const bStrengths = bStrRaw.filter((s) => !aStrRawKeys.has(normalizeSentenceKey(s)));
  const aWeaknesses = aWeakRaw.filter((s) => !bWeakRawKeys.has(normalizeSentenceKey(s)));
  const bWeaknesses = bWeakRaw.filter((s) => !aWeakRawKeys.has(normalizeSentenceKey(s)));

  if (
    aStrengths.length === 0 ||
    bStrengths.length === 0 ||
    aWeaknesses.length === 0 ||
    bWeaknesses.length === 0
  ) {
    const { chartA, chartB } = resolveH2HChartPair(challenge.id, state, charts);
    const derivedA = deriveContrastiveTraits(chartA, lifeContextA);
    const derivedB = deriveContrastiveTraits(chartB, lifeContextB);

    if (aStrengths.length === 0) {
      const forbidden = new Set([...bStrRawKeys, ...bStrengths.map(normalizeSentenceKey)]);
      const picked = pickDistinctFallback(
        derivedA.strengths,
        forbidden,
        'Thiên về chủ động giữ nhịp ổn định và nguyên tắc cá nhân rõ ràng.',
      );
      if (!forbidden.has(normalizeSentenceKey(picked))) aStrengths.push(picked);
    }
    if (bStrengths.length === 0) {
      const forbidden = new Set([...aStrRawKeys, ...aStrengths.map(normalizeSentenceKey)]);
      const picked = pickDistinctFallback(
        derivedB.strengths,
        forbidden,
        'Thiên về linh hoạt thích nghi theo hoàn cảnh và mở rộng kết nối.',
      );
      if (!forbidden.has(normalizeSentenceKey(picked))) bStrengths.push(picked);
    }
    if (aWeaknesses.length === 0) {
      const forbidden = new Set([...bWeakRawKeys, ...bWeaknesses.map(normalizeSentenceKey)]);
      const picked = pickDistinctFallback(
        derivedA.weaknesses,
        forbidden,
        'Dễ tự tạo áp lực cao khi muốn tự tay kiểm soát mọi chi tiết quan trọng.',
      );
      if (!forbidden.has(normalizeSentenceKey(picked))) aWeaknesses.push(picked);
    }
    if (bWeaknesses.length === 0) {
      const forbidden = new Set([...aWeakRawKeys, ...aWeaknesses.map(normalizeSentenceKey)]);
      const picked = pickDistinctFallback(
        derivedB.weaknesses,
        forbidden,
        'Dễ phân tán tâm sức khi cùng lúc theo đuổi nhiều mục tiêu khác nhau.',
      );
      if (!forbidden.has(normalizeSentenceKey(picked))) bWeaknesses.push(picked);
    }
  }

  return {
    id: challenge.id,
    promptVi,
    optionA: {
      label: 'A',
      strengthsVi: aStrengths,
      shadowWeaknessesVi: aWeaknesses,
      lifeContextVi: lifeContextA,
    },
    optionB: {
      label: 'B',
      strengthsVi: bStrengths,
      shadowWeaknessesVi: bWeaknesses,
      lifeContextVi: lifeContextB,
    },
  };
}

export function buildHeadToHeadChallenge(
  state: RectificationState,
  charts: readonly ChartIR[],
  birthYear: number,
): ServerHeadToHeadChallenge | null {
  const { top1, top2 } = getTop2Probabilities(state);
  if (Math.round((top1 + top2) * 1e9) / 1e9 < 0.45) return null;
  const raw = vanmenhWasm<ServerHeadToHeadChallenge | null>('rect.buildHeadToHead', {
    state,
    charts,
    birthYear,
  });
  return raw ? sanitizeAndContrastHeadToHead(raw, state, charts) : null;
}

export function applyHeadToHeadChoice(
  state: RectificationState,
  charts: readonly ChartIR[],
  birthYear: number,
  choice: HeadToHeadChoice,
): { state: RectificationState; trace: ServerRectificationEvidenceTrace } {
  return vanmenhWasm('rect.applyHeadToHead', { state, charts, birthYear, choice });
}

function hasSubstantiveQuestionnaireAnswer(
  state: RectificationState,
  payload: ServerRectificationApiPayload,
): boolean {
  if (state.answers.length === 0 || payload.askedCount === 0) return false;
  const substantiveAnswers = state.answers.filter((a) => !a.optionId.endsWith('_NA'));
  if (substantiveAnswers.length === 0) return false;
  const substantiveIds = new Set(substantiveAnswers.map((a) => a.questionId));
  const answerTraces = payload.evidenceTrace.filter((t) => substantiveIds.has(t.questionId));
  if (answerTraces.length > 0) {
    return answerTraces.some(
      (t) => t.favoredBranches.length > 0 || t.disfavoredBranches.length > 0,
    );
  }
  return true;
}

function guardZeroAnswerAutoLock(
  state: RectificationState,
  manualLockedBranch: number | null,
  hospitalVerified: boolean,
  payload: ServerRectificationApiPayload,
): ServerRectificationApiPayload {
  if (
    payload.status === 'LOCKED' &&
    manualLockedBranch === null &&
    !hospitalVerified &&
    !hasSubstantiveQuestionnaireAnswer(state, payload)
  ) {
    return {
      ...payload,
      status: 'INVARIANT_INTERSECTION',
      isInconclusive: true,
      lockedShichenBranch: null,
      nextQuestion: null,
      invariantSummaryVi:
        payload.invariantSummaryVi ??
        'Chưa có đủ câu trả lời khảo giờ thực chất để chốt một khung giờ duy nhất; giữ chế độ đọc theo ngày sinh.',
    };
  }
  return payload;
}

export function isHeadToHeadEligible(
  state: RectificationState,
  payload: ServerRectificationApiPayload,
): boolean {
  if (payload.status === 'LOCKED') return false;
  const { top1, top2 } = getTop2Probabilities(state);
  if (Math.round((top1 + top2) * 1e9) / 1e9 < 0.45) return false;
  return hasSubstantiveQuestionnaireAnswer(state, payload);
}

export function buildServerRectificationPayload(
  state: RectificationState,
  initialEntropyMillibits: number,
  _hospitalVerified: boolean,
  manualLockedBranch: number | null,
  birthInputBranch: number,
  compiledBank: readonly RectificationQuestion[],
  hourCertaintyMode: BirthTimeCertaintyMode = 'EXACT_TIME',
  includeInitMetadata = false,
  options?: BuildRectificationPayloadOptions,
): ServerRectificationApiPayload {
  const axisByQid = getAxisByQidRecord(compiledBank);
  const effectiveUserAge =
    state.userAge ?? (options?.birthYear !== undefined ? computeUserAgeUtc7(options.birthYear) : null);

  const buildPayload = (bank: readonly RectificationQuestion[]) =>
    vanmenhWasm<ServerRectificationApiPayload>('rect.buildPayload', {
      state,
      initialEntropyMillibits,
      hospitalVerified: false,
      manualLockedBranch,
      birthInputBranch,
      compiledBank: bank,
      axisByQid,
      hourCertaintyMode,
      includeInitMetadata,
      ...(options?.candidateCharts ? { candidateCharts: options.candidateCharts } : {}),
      ...(options?.birthYear !== undefined ? { birthYear: options.birthYear } : {}),
      ...(options?.extraTraces ? { extraTraces: options.extraTraces } : {}),
      headToHeadApplied: Boolean(options?.headToHeadApplied),
    });

  const finalize = (
    rawPayload: ServerRectificationApiPayload,
    disambiguationActive: boolean,
  ): ServerRectificationApiPayload => {
    const guarded = guardZeroAnswerAutoLock(state, manualLockedBranch, false, rawPayload);
    const { disambiguationActive: _staleDisambig, headToHeadChallenge: rawH2h, ...rest } = guarded;
    const resolvedLockedBranch =
      rest.status === 'LOCKED'
        ? (rest.lockedShichenBranch ?? state.lockedShichenBranch ?? rest.topBranchIndex)
        : rest.lockedShichenBranch;
    const basePayload: ServerRectificationApiPayload = {
      ...rest,
      ...(resolvedLockedBranch !== undefined ? { lockedShichenBranch: resolvedLockedBranch } : {}),
      disambiguationActive,
    };
    if (options?.headToHeadApplied || !isHeadToHeadEligible(state, basePayload) || !rawH2h) {
      return basePayload;
    }
    return {
      ...basePayload,
      headToHeadChallenge: sanitizeAndContrastHeadToHead(rawH2h, state, options?.candidateCharts),
    };
  };

  const answered = new Set(state.answers.map((answer) => answer.questionId));
  const skipped = new Set(options?.skippedQuestionIds ?? []);
  const bank = prepareSelectionBank(compiledBank, answered, skipped, axisByQid, effectiveUserAge);

  // Keep all answered questions for history, calibration and contradiction checks.
  // The solver's uncalibrated lock can still need corroboration, so mirror its
  // active selection view only when the calibrated payload asks another question.
  const payload = buildPayload(bank);
  if (payload.status !== 'IN_PROGRESS' || !payload.nextQuestion) {
    return finalize(payload, false);
  }
  const activeState: RectificationState = {
    ...state,
    status: 'ACTIVE',
    userAge: effectiveUserAge,
    askedQuestionIds: [...new Set([...state.askedQuestionIds, ...answered])],
  };
  const selected = selectNextQuestionWithDisambiguation(activeState, bank);
  if (selected && selected.expectedInfoGainMillibits > 0) {
    const withSelection =
      selected.questionId === payload.nextQuestion.id
        ? payload
        : {
            ...payload,
            nextQuestion: toQuestionView(selected.question, axisByQid),
          };
    return finalize(withSelection, selected.isTop2Disambiguation);
  }
  if (options === undefined) {
    return finalize(payload, false);
  }
  return finalize(buildPayload(bank.filter((question) => answered.has(question.id))), false);
}
