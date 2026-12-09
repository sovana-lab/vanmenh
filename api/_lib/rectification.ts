import {
  BRANCHES_VI,
  floorMod,
  normalizeBirthTemporal,
  type NormalizeBirthInput,
  type NormalizedBirthTemporal,
} from 'sovana-geo-time';
import { compileChartIR, type ChartIR } from 'sovana-kernel';
import {
  answerQuestion,
  createInitialRectificationState,
  createRectificationSessionFromCharts,
  normalizeMicroProbs,
  selectNextQuestion,
  type BirthTimeCertaintyMode,
  type QuestionSelectionResult,
  type RectificationQuestion,
  type RectificationSession,
  type RectificationState,
} from 'sovana-solver';
import { getRectificationQuestions } from './data.js';
import { canonicalizeBirthInputForInvariant } from './invariantSanitizer.js';
import { SHICHEN_TIME_RANGES } from './starMetadata.js';
import type {
  HeadToHeadChoice,
  RectificationLifeEventCategory,
  ValidatedBirthInput,
  ValidatedRectificationAnswer,
  ValidatedRectificationLifeEvent,
} from './validation.js';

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
}

export interface DisambiguatedQuestionSelection extends QuestionSelectionResult {
  isTop2Disambiguation: boolean;
  top2SplitScore: number;
}

const AXIS_LABEL_MAP: Record<RectificationAxis, string> = {
  PERSONALITY_SHADOW: 'Tính cách & Điểm yếu cốt lõi',
  KINSHIP_ORIGIN: 'Gia cảnh & Lục thân',
  SOMATIC_APPEARANCE: 'Hình tướng & Thể chất',
  RETRODICTIVE_EVENTS: 'Tiền nghiệm biến cố',
};

const CATEGORY_LABEL_MAP: Record<string, string> = {
  RETRODICTIVE_TIMELINE: 'Tiền nghiệm biến cố',
  SOMATIC_MEDICAL: 'Hình tướng & Thể chất',
  KINSHIP_TOPOLOGY: 'Gia cảnh & Lục thân',
};

const MICRO_SCALE = 1_000_000;

let cachedAxisByQuestionId: Map<string, RectificationAxis> | null = null;

function getAxisMap(): Map<string, RectificationAxis> {
  if (cachedAxisByQuestionId) return cachedAxisByQuestionId;
  const map = new Map<string, RectificationAxis>();
  try {
    const raw = getRectificationQuestions() as ReadonlyArray<
      RectificationQuestion & { axis?: RectificationAxis }
    >;
    for (const q of raw) {
      if (q.axis && q.axis in AXIS_LABEL_MAP) {
        map.set(q.id, q.axis);
      }
    }
  } catch {
    // Fallback gracefully if data not yet preloaded
  }
  if (map.size > 0) {
    cachedAxisByQuestionId = map;
  }
  return map;
}

function resolveQuestionAxis(
  q: RectificationQuestion & { axis?: RectificationAxis | undefined },
): RectificationAxis | undefined {
  if (q.axis && q.axis in AXIS_LABEL_MAP) return q.axis;
  return getAxisMap().get(q.id);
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

export function makeBaseNormalizeInput(input: ValidatedBirthInput): NormalizeBirthInput {
  const loc = input.birthLocation.trim() || 'Hà Nội';
  const dest = input.currentLocation.trim();
  return {
    year: input.year,
    month: input.month,
    day: input.day,
    hour: input.hour,
    minute: input.minute,
    second: 0,
    location: loc,
    calendarMode: input.calendarMode,
    leapMonthPolicy: input.leapMonthPolicy,
    lateZiPolicy: input.lateZiPolicy,
    ...(dest ? { migrationDestination: dest } : {}),
  };
}

function shiftUtcCivilDate(
  year: number,
  month: number,
  day: number,
  deltaDays: number,
): { year: number; month: number; day: number } {
  const d = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  };
}

function applyLateZiLunarDayAdvance(
  temporal: NormalizedBirthTemporal,
  input: ValidatedBirthInput,
  baseInput: NormalizeBirthInput,
): NormalizedBirthTemporal {
  let targetSolarDate: { year: number; month: number; day: number } | null = null;

  if (input.timeMode === 'true-solar') {
    if (input.lateZiPolicy === 'next-day' && temporal.trueSolarTime.isLateZi) {
      targetSolarDate = shiftUtcCivilDate(
        temporal.trueSolarTime.year,
        temporal.trueSolarTime.month,
        temporal.trueSolarTime.day,
        1,
      );
    }
  } else {
    if (input.lateZiPolicy === 'next-day' && input.hour === 23) {
      targetSolarDate = shiftUtcCivilDate(input.year, input.month, input.day, 1);
    } else if (temporal.trueSolarTime.dayOffset !== 0) {
      targetSolarDate = { year: input.year, month: input.month, day: input.day };
    }
  }

  if (!targetSolarDate) return temporal;

  try {
    const targetDayTemporal = normalizeBirthTemporal({
      ...baseInput,
      location: temporal.location.canonicalName || baseInput.location,
      year: targetSolarDate.year,
      month: targetSolarDate.month,
      day: targetSolarDate.day,
      hour: 12,
      minute: 0,
      second: 0,
    });
    return {
      ...temporal,
      lunarVn: targetDayTemporal.lunarVn,
      lunarCn: targetDayTemporal.lunarCn,
      lunarActive: targetDayTemporal.lunarActive,
      pillars:
        targetDayTemporal.lunarActive.lunarYear !== temporal.lunarActive.lunarYear
          ? {
              ...temporal.pillars,
              lunarYearPillar: targetDayTemporal.pillars.lunarYearPillar,
            }
          : temporal.pillars,
    };
  } catch {
    return temporal;
  }
}

export function normalizeTemporalSafeServer(input: ValidatedBirthInput): NormalizedBirthTemporal {
  const baseInput = makeBaseNormalizeInput(input);
  let raw: NormalizedBirthTemporal;
  try {
    raw = normalizeBirthTemporal(baseInput);
  } catch {
    const { migrationDestination: _ignored, ...withoutMigration } = baseInput;
    try {
      raw = normalizeBirthTemporal(withoutMigration);
    } catch {
      raw = normalizeBirthTemporal({
        ...withoutMigration,
        location: 'Hà Nội',
      });
    }
  }
  return applyLateZiLunarDayAdvance(raw, input, baseInput);
}

export interface AdjustTemporalOptions {
  civilDateOffsetDays?: number;
  forceRecompute?: boolean;
}

export function adjustTemporalToTargetShichen(
  baseInput: NormalizeBirthInput,
  baseTemporal: NormalizedBirthTemporal,
  targetBranch: number,
  options?: AdjustTemporalOptions,
): NormalizedBirthTemporal {
  const civilDateOffsetDays = options?.civilDateOffsetDays ?? 0;
  const forceRecompute = options?.forceRecompute ?? false;
  if (!forceRecompute && baseTemporal.trueSolarTime.shichenBranch === targetBranch) {
    return baseTemporal;
  }
  const targetSolarMinutes = targetBranch === 0 ? 40 : targetBranch * 120;
  const corrMinutes = Math.round(baseTemporal.trueSolarTime.totalCorrectionMs / 60_000);
  const rawWallMin = targetSolarMinutes - corrMinutes;
  const wallDayDelta = Math.floor(rawWallMin / 1440);
  const wallTotalMin = floorMod(rawWallMin, 1440);
  const nextHour = Math.floor(wallTotalMin / 60);
  const nextMinute = wallTotalMin % 60;
  const targetDate = shiftUtcCivilDate(
    baseInput.year,
    baseInput.month,
    baseInput.day,
    civilDateOffsetDays + wallDayDelta,
  );

  const safeBase: NormalizeBirthInput = {
    ...baseInput,
    year: targetDate.year,
    month: targetDate.month,
    day: targetDate.day,
    location: baseTemporal.location.canonicalName || baseInput.location,
  };
  if (!baseTemporal.migration) {
    delete safeBase.migrationDestination;
  }

  try {
    return normalizeBirthTemporal({
      ...safeBase,
      hour: nextHour,
      minute: nextMinute,
    });
  } catch {
    if (civilDateOffsetDays !== 0) {
      const sameDayDate = shiftUtcCivilDate(baseInput.year, baseInput.month, baseInput.day, wallDayDelta);
      try {
        return normalizeBirthTemporal({
          ...safeBase,
          year: sameDayDate.year,
          month: sameDayDate.month,
          day: sameDayDate.day,
          hour: nextHour,
          minute: nextMinute,
        });
      } catch {
        // Fall through to Hà Nội fallback
      }
    }
    const { migrationDestination: _ignored, ...withoutMigration } = safeBase;
    try {
      return normalizeBirthTemporal({
        ...withoutMigration,
        location: 'Hà Nội',
        hour: nextHour,
        minute: nextMinute,
      });
    } catch {
      return baseTemporal;
    }
  }
}

export function compile12CandidateChartsServer(input: ValidatedBirthInput): ChartIR[] {
  const effectiveInput = canonicalizeBirthInputForInvariant(input);
  const baseInput = makeBaseNormalizeInput(effectiveInput);
  const baseTemporal = normalizeTemporalSafeServer(effectiveInput);
  const charts: ChartIR[] = [];
  for (let branch = 0; branch < 12; branch++) {
    const candTemporal = adjustTemporalToTargetShichen(baseInput, baseTemporal, branch);
    charts.push(
      compileChartIR({
        temporal: candTemporal,
        gender: effectiveInput.gender,
        targetYear: effectiveInput.targetYear,
      }),
    );
  }
  return charts;
}

export function clampRectificationAge(age: number): number {
  if (!Number.isFinite(age)) return 0;
  return Math.max(0, Math.min(120, Math.floor(age)));
}

export function computeUserAgeUtc7(birthYear: number): number {
  const currentYear = new Date(Date.now() + 7 * 3600_000).getUTCFullYear();
  return clampRectificationAge(currentYear - birthYear);
}

function isQuestionEligibleForAgeClamped(
  q: RectificationQuestion,
  userAge: number | null | undefined,
): boolean {
  if (userAge === null || userAge === undefined || !Number.isFinite(userAge)) {
    return true;
  }
  const age = clampRectificationAge(userAge);
  if (q.minAge !== undefined && q.minAge !== null && age < q.minAge) return false;
  if (q.maxAge !== undefined && q.maxAge !== null && age > q.maxAge) return false;
  return true;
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
  const effectiveInput = canonicalizeBirthInputForInvariant(input);
  const effectiveTemporal = temporal ?? normalizeTemporalSafeServer(effectiveInput);
  const charts = candidateCharts ? [...candidateCharts] : compile12CandidateChartsServer(effectiveInput);
  const mode: BirthTimeCertaintyMode = effectiveInput.hourCertaintyMode ?? 'EXACT_TIME';
  const centerBranch = effectiveTemporal.trueSolarTime.shichenBranch;
  const ambiguousBranches = effectiveTemporal.uncertainty.isShichenBoundaryAmbiguous
    ? effectiveTemporal.uncertainty.candidateShichenBranches
    : [];
  const questionBank = getRectificationQuestions();
  const userAge = computeUserAgeUtc7(input.year);
  const maxQuestions = options?.maxQuestions ?? (mode === 'UNKNOWN' ? 6 : 5);

  const session = createRectificationSessionFromCharts(charts, {
    mode,
    birthTimeWindow: input.birthTimeWindow,
    ambiguousBranches,
    centerBranch,
    maxQuestions,
    userAge,
    questionBank,
  });

  // Optional user-supplied remembered window prior narrowing (default remains uniform in UNKNOWN)
  const rawWindow = options?.candidateWindowBranches;
  if (Array.isArray(rawWindow) && rawWindow.length > 0) {
    const validBranches = Array.from(
      new Set(
        rawWindow
          .filter((b) => Number.isInteger(b) && b >= 0 && b <= 11)
          .map((b) => floorMod(b, 12)),
      ),
    );
    if (validBranches.length > 0 && validBranches.length < 12) {
      const priorWeights = new Array<number>(12).fill(25);
      for (const b of validBranches) {
        priorWeights[b] = 800;
      }
      session.state = createInitialRectificationState({
        candidateBranches: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
        priorWeights,
        maxQuestions,
        userAge,
      });
    }
  }

  let lifeEventTraces: ServerRectificationEvidenceTrace[] = [];
  if (options?.lifeEvents && options.lifeEvents.length > 0) {
    const appliedEvents = applyLifeEventAnchorsToState(
      session.state,
      charts,
      options.lifeEvents,
      effectiveInput.year,
    );
    session.state = appliedEvents.state;
    lifeEventTraces = appliedEvents.traces;
  }

  return { session, temporal: effectiveTemporal, charts, lifeEventTraces };
}

export function applyServerRectificationAnswers(
  session: RectificationSession,
  answers: readonly ValidatedRectificationAnswer[],
): { ok: true; state: RectificationState } | { ok: false; message: string } {
  const qMap = new Map(session.compiledBank.map((q) => [q.id, q]));
  const seenQuestionIds = new Set<string>();
  let state = session.state;

  for (const ans of answers) {
    if (seenQuestionIds.has(ans.questionId)) {
      return {
        ok: false,
        message: `Câu hỏi '${ans.questionId}' bị lặp lại trong danh sách câu trả lời.`,
      };
    }
    seenQuestionIds.add(ans.questionId);

    const q = qMap.get(ans.questionId);
    if (!q) {
      return {
        ok: false,
        message: `questionId không hợp lệ cho phiên khảo giờ này: '${ans.questionId}'.`,
      };
    }
    if (!isQuestionEligibleForAgeClamped(q, state.userAge)) {
      return {
        ok: false,
        message: `Câu hỏi '${ans.questionId}' không thuộc nhóm tuổi của hồ sơ này.`,
      };
    }
    const validOpt = q.options.some((o) => o.id === ans.optionId);
    if (!validOpt) {
      return {
        ok: false,
        message: `optionId '${ans.optionId}' không thuộc câu hỏi '${ans.questionId}'.`,
      };
    }
  }

  for (const ans of answers) {
    if (state.status !== 'ACTIVE') {
      break;
    }
    state = answerQuestion(state, ans.questionId, ans.optionId, session.compiledBank);
  }

  return { ok: true, state };
}

function getOptionLikelihoodRow(q: RectificationQuestion, optionId: string, optionIdx: number): number[] {
  const mat = q.likelihoodMatrixMicro;
  if (Array.isArray(mat)) {
    const row = mat[optionIdx];
    return Array.isArray(row) ? row.map(Number) : new Array(12).fill(Math.floor(MICRO_SCALE / q.options.length));
  }
  const entry = (mat as Record<string, readonly number[] | Record<string, number>>)[optionId];
  if (Array.isArray(entry)) {
    return entry.map(Number);
  }
  if (entry && typeof entry === 'object') {
    const out: number[] = [];
    for (let b = 0; b < 12; b++) {
      out.push(Number((entry as Record<string, number>)[String(b)] ?? 0));
    }
    return out;
  }
  return new Array(12).fill(Math.floor(MICRO_SCALE / q.options.length));
}

function entropyBitsFromMicro(probsMicro: readonly number[]): number {
  let h = 0;
  for (const p of probsMicro) {
    if (p > 0) {
      const r = p / MICRO_SCALE;
      h -= r * Math.log2(r);
    }
  }
  return h < 0 ? 0 : h;
}

/**
 * Dynamic Shannon information-gain question selector with Top-2 Disambiguation.
 * When top1ToTop2Ratio < 2.0 after initial questions, boosts questions whose
 * real ChartIR predicates directly separate the top-1 and top-2 candidate branches.
 */
export function selectNextQuestionWithDisambiguation(
  state: RectificationState,
  compiledBank: readonly RectificationQuestion[],
): DisambiguatedQuestionSelection | null {
  if (state.status !== 'ACTIVE' || state.answers.length >= state.maxQuestions) {
    return null;
  }
  const sorted = [...state.candidates].sort((a, b) =>
    b.probMicro !== a.probMicro ? b.probMicro - a.probMicro : a.shichenBranch - b.shichenBranch,
  );
  const top1 = sorted[0];
  const top2 = sorted[1];
  const ratio = top1 && top2 && top2.probMicro > 0 ? top1.probMicro / top2.probMicro : 99.9;
  const needTop2Disambiguation = state.answers.length >= 1 && Boolean(top1 && top2) && ratio < 2.0;

  if (!needTop2Disambiguation) {
    const base = selectNextQuestion(state, compiledBank);
    if (!base) return null;
    return {
      ...base,
      isTop2Disambiguation: false,
      top2SplitScore: 0,
    };
  }

  const askedSet = new Set(state.askedQuestionIds);
  const eligible = compiledBank.filter(
    (q) => !askedSet.has(q.id) && isQuestionEligibleForAgeClamped(q, state.userAge),
  );
  if (eligible.length === 0) return null;

  const priorProbs = state.candidates.map((c) => c.probMicro);
  const currentH = entropyBitsFromMicro(priorProbs);
  const currentEntropyMillibits = Math.floor(currentH * 1000 + 0.5);
  const b1 = top1!.shichenBranch;
  const b2 = top2!.shichenBranch;

  let bestQ: RectificationQuestion | null = null;
  let bestScore = -1;
  let bestTop2Split = 0;
  let bestExpectedPostMillibits = currentEntropyMillibits;
  let bestGainMillibits = 0;

  for (const q of eligible) {
    // Normalize per-branch columns
    const optCount = q.options.length;
    const rawRows = q.options.map((o, idx) => getOptionLikelihoodRow(q, o.id, idx));
    const normRows: number[][] = Array.from({ length: optCount }, () => new Array(12).fill(0));
    for (let b = 0; b < 12; b++) {
      const col = rawRows.map((r) => r[b] ?? 1);
      const normCol = normalizeMicroProbs(col);
      for (let o = 0; o < optCount; o++) {
        normRows[o]![b] = normCol[o]!;
      }
    }

    let expectedPostH = 0;
    let tvDistance = 0;
    for (let o = 0; o < optCount; o++) {
      const row = normRows[o]!;
      tvDistance += Math.abs(row[b1]! - row[b2]!) / MICRO_SCALE;
      let marginalPico = 0n;
      const unnorm: bigint[] = [];
      for (const cand of state.candidates) {
        const w = BigInt(cand.probMicro) * BigInt(row[cand.shichenBranch]!);
        unnorm.push(w);
        marginalPico += w;
      }
      if (marginalPico > 0n) {
        const postMicro = normalizeMicroProbs(unnorm);
        expectedPostH += (Number(marginalPico) / 1_000_000_000_000) * entropyBitsFromMicro(postMicro);
      }
    }

    const infoGainBits = Math.max(0, currentH - expectedPostH);
    const top2SplitScore = Math.min(1, 0.5 * tvDistance);
    // Strongly reward questions that directly split top1 vs top2 on real ChartIR predicates
    const score = infoGainBits + (top2SplitScore >= 0.3 ? 0.9 * top2SplitScore : 0);

    const isBetter =
      bestQ === null ||
      score > bestScore + 1e-9 ||
      (Math.abs(score - bestScore) <= 1e-9 && top2SplitScore > bestTop2Split + 1e-9) ||
      (Math.abs(score - bestScore) <= 1e-9 &&
        Math.abs(top2SplitScore - bestTop2Split) <= 1e-9 &&
        q.id < bestQ.id);

    if (isBetter) {
      bestQ = q;
      bestScore = score;
      bestTop2Split = top2SplitScore;
      bestExpectedPostMillibits = Math.floor(expectedPostH * 1000 + 0.5);
      bestGainMillibits = Math.max(0, currentEntropyMillibits - bestExpectedPostMillibits);
    }
  }

  if (!bestQ) return null;
  return {
    question: bestQ,
    questionId: bestQ.id,
    currentEntropyMillibits,
    expectedPosteriorEntropyMillibits: bestExpectedPostMillibits,
    expectedInfoGainMillibits: bestGainMillibits,
    isTop2Disambiguation: bestTop2Split >= 0.3,
    top2SplitScore: Number(bestTop2Split.toFixed(4)),
  };
}

export function buildRectificationEvidenceTrace(
  state: RectificationState,
  compiledBank: readonly RectificationQuestion[],
): ServerRectificationEvidenceTrace[] {
  const qMap = new Map(compiledBank.map((q) => [q.id, q]));
  const trace: ServerRectificationEvidenceTrace[] = [];

  for (const ans of state.answers) {
    const q = qMap.get(ans.questionId);
    const optIdx = q ? q.options.findIndex((o) => o.id === ans.optionId) : -1;
    const opt = optIdx >= 0 && q ? q.options[optIdx] : undefined;
    const answerLabelVi = opt?.labelVi ?? ans.optionId;

    if (!q || optIdx < 0 || ans.optionId.endsWith('_NA')) {
      trace.push({
        questionId: ans.questionId,
        answerLabelVi,
        favoredBranches: [],
        disfavoredBranches: [],
        reasonVi: 'Lựa chọn trung tính / chưa rõ — giữ nguyên phân phối xác suất giữa 12 khung giờ.',
      });
      continue;
    }

    const row = getOptionLikelihoodRow(q, ans.optionId, optIdx);
    const maxLk = Math.max(...row);
    const minLk = Math.min(...row);

    if (maxLk - minLk < 10_000) {
      trace.push({
        questionId: ans.questionId,
        answerLabelVi,
        favoredBranches: [],
        disfavoredBranches: [],
        reasonVi: 'Lựa chọn này khớp tương đương giữa các lá số ứng viên nên không làm nghiêng khung giờ.',
      });
      continue;
    }

    const favoredThreshold = maxLk - (maxLk - minLk) * 0.2;
    const disfavoredThreshold = minLk + (maxLk - minLk) * 0.25;

    const favoredBranches: string[] = [];
    const disfavoredBranches: string[] = [];
    for (let b = 0; b < 12; b++) {
      const label = `Giờ ${BRANCHES_VI[b] ?? String(b)}`;
      if ((row[b] ?? 0) >= favoredThreshold) {
        favoredBranches.push(label);
      } else if ((row[b] ?? 0) <= disfavoredThreshold) {
        disfavoredBranches.push(label);
      }
    }

    const axis = resolveQuestionAxis(q as RectificationQuestion & { axis?: RectificationAxis });
    const axisLabel = axis ? AXIS_LABEL_MAP[axis] : (CATEGORY_LABEL_MAP[q.category] ?? q.category);
    const favSummary =
      favoredBranches.length <= 4
        ? favoredBranches.join(', ')
        : `${favoredBranches.slice(0, 4).join(', ')} (+${favoredBranches.length - 4} giờ khác)`;
    const reasonVi = `Trục ${axisLabel}: dữ kiện khớp cấu trúc lá số của ${favSummary}, đồng thời hạ trọng số ${disfavoredBranches.length} khung giờ không tương thích.`;

    trace.push({
      questionId: ans.questionId,
      answerLabelVi,
      favoredBranches,
      disfavoredBranches,
      reasonVi,
    });
  }

  return trace;
}

function sanitizeQuestionForClient(
  q: RectificationQuestion & { axis?: RectificationAxis | undefined },
): ServerRectificationQuestionView {
  const axis = resolveQuestionAxis(q);
  return {
    id: q.id,
    category: q.category,
    ...(axis ? { axis } : {}),
    categoryLabelVi: axis ? AXIS_LABEL_MAP[axis] : (CATEGORY_LABEL_MAP[q.category] ?? q.category),
    promptVi: q.promptVi,
    options: q.options.map((o) => ({ id: o.id, labelVi: o.labelVi })),
  };
}

const SAT_TINH_SET = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
]);

const LIFE_EVENT_PALACES: Record<RectificationLifeEventCategory, readonly string[]> = {
  RELOCATION: ['Thiên Di', 'Điền Trạch'],
  CAREER_EXAM: ['Quan Lộc', 'Mệnh'],
  FINANCE_LOSS: ['Tài Bạch', 'Điền Trạch'],
  RELATIONSHIP: ['Phu Thê', 'Mệnh'],
  HEALTH_ACCIDENT: ['Tật Ách', 'Mệnh'],
};

const LIFE_EVENT_LABEL_VI: Record<RectificationLifeEventCategory, string> = {
  RELOCATION: 'Chuyển nhà / Di cư / Đi xa',
  CAREER_EXAM: 'Biến động sự nghiệp / Thi cử',
  FINANCE_LOSS: 'Hao tài / Biến cố tài chính',
  RELATIONSHIP: 'Hôn nhân / Tình cảm lớn',
  HEALTH_ACCIDENT: 'Sức khỏe / Phẫu thuật / Tai nạn',
};

const STEM_ELEMENTS_VI = ['Mộc', 'Mộc', 'Hỏa', 'Hỏa', 'Thổ', 'Thổ', 'Kim', 'Kim', 'Thủy', 'Thủy'];
const BRANCH_ELEMENTS_VI = ['Thủy', 'Thổ', 'Mộc', 'Mộc', 'Thổ', 'Hỏa', 'Hỏa', 'Thổ', 'Kim', 'Kim', 'Thổ', 'Thủy'];

const LUC_HOP_PAIRS = new Set(['0-1', '2-11', '3-10', '4-9', '5-8', '6-7']);
const LUC_HAI_PAIRS = new Set(['0-7', '1-6', '2-5', '3-4', '8-11', '9-10']);
const TUONG_HINH_PAIRS = new Set([
  '0-3', '2-5', '5-8', '2-8', '1-10', '7-10', '1-7', '4-4', '6-6', '9-9', '11-11',
]);

function pairKey(a: number, b: number): string {
  return a <= b ? `${a}-${b}` : `${b}-${a}`;
}

export function scoreZiweiForLifeEvent(
  chart: ChartIR,
  yearBranchIndex: number,
  nominalAge: number,
  category: RectificationLifeEventCategory,
): number {
  const zw = chart.ziweiNamPhai;
  const targetNames = LIFE_EVENT_PALACES[category];
  const isNegative = category === 'FINANCE_LOSS' || category === 'HEALTH_ACCIDENT';
  let score = 0;

  const activeDaiHan = zw.palaces.find(
    (p) => nominalAge >= p.daiHanStartAge && nominalAge <= p.daiHanEndAge,
  );
  const luuNienPalace = zw.palaces[yearBranchIndex];

  const scorePalaceStars = (p: (typeof zw.palaces)[number], weight: number): number => {
    let s = 0;
    const allStars = [...p.majorStars, ...p.minorStars];
    for (const st of allStars) {
      if (st.sihuaTransform === 'Hóa Kỵ') {
        s += isNegative ? 2.4 : 1.4;
      } else if (st.sihuaTransform && !isNegative) {
        s += 1.2;
      }
      if (SAT_TINH_SET.has(st.name)) {
        s += isNegative ? 1.35 : 0.7;
      }
      if (st.name === 'Thiên Mã') {
        s += category === 'RELOCATION' ? 2.6 : category === 'CAREER_EXAM' ? 1.3 : 0.6;
      }
    }
    if (p.tuanTrung || p.trietLo) {
      s += isNegative ? 1.4 : 0.8;
    }
    return s * weight;
  };

  for (const p of zw.palaces) {
    if (targetNames.includes(p.palaceName)) {
      score += scorePalaceStars(p, 0.75);
      // Check structural resonance between target domain palace and Lưu Niên / Đại Hạn
      const diffLN = floorMod(p.branchIndex - yearBranchIndex, 12);
      if (diffLN === 0) score += 2.6;
      else if (diffLN === 6) score += 2.0;
      else if (diffLN === 4 || diffLN === 8) score += 1.2;

      if (activeDaiHan) {
        const diffDH = floorMod(p.branchIndex - activeDaiHan.branchIndex, 12);
        if (diffDH === 0) score += 2.0;
        else if (diffDH === 6) score += 1.4;
        else if (diffDH === 4 || diffDH === 8) score += 0.9;
      }
    }
  }

  if (luuNienPalace) {
    score += scorePalaceStars(luuNienPalace, 0.9);
  }
  if (activeDaiHan) {
    score += scorePalaceStars(activeDaiHan, 0.65);
  }

  return score;
}

export function scoreBaziHourPillarForLifeEvent(
  chart: ChartIR,
  yearStemIndex: number,
  yearBranchIndex: number,
  category: RectificationLifeEventCategory,
): number {
  const bazi = chart.bazi;
  const hourBranch = bazi.hourPillar.pillar.branchIndex;
  const key = pairKey(yearBranchIndex, hourBranch);
  const diff = floorMod(yearBranchIndex - hourBranch, 12);
  let score = 0;

  // Lục Xung
  if (diff === 6) {
    score += category === 'CAREER_EXAM' ? 1.8 : 3.2;
  }
  // Tương Hình
  if (TUONG_HINH_PAIRS.has(key)) {
    score +=
      category === 'HEALTH_ACCIDENT' || category === 'FINANCE_LOSS' || category === 'RELATIONSHIP'
        ? 2.4
        : 1.2;
  }
  // Tương Hại (Lục Hại)
  if (LUC_HAI_PAIRS.has(key)) {
    score +=
      category === 'RELATIONSHIP' || category === 'FINANCE_LOSS' || category === 'HEALTH_ACCIDENT'
        ? 1.8
        : 0.7;
  }
  // Tam Hợp
  if (diff === 4 || diff === 8) {
    score +=
      category === 'CAREER_EXAM' || category === 'RELATIONSHIP' || category === 'RELOCATION'
        ? 2.2
        : 0.8;
  }
  // Lục Hợp
  if (LUC_HOP_PAIRS.has(key)) {
    score += category === 'RELATIONSHIP' || category === 'CAREER_EXAM' ? 1.9 : 0.7;
  }

  // Day Master strength & Dụng Thần / Kỵ Thần shift
  const yearStemEl = STEM_ELEMENTS_VI[yearStemIndex] ?? '';
  const yearBranchEl = BRANCH_ELEMENTS_VI[yearBranchIndex] ?? '';
  const kySet = new Set(bazi.dungThanSynthesis.kyThanElementsVi);
  const isKyYear = kySet.has(yearStemEl) || kySet.has(yearBranchEl);
  const isDungYear =
    yearStemEl === bazi.dungThanSynthesis.dungThanElementVi ||
    yearBranchEl === bazi.dungThanSynthesis.dungThanElementVi ||
    yearStemEl === bazi.dungThanSynthesis.hyThanElementVi;

  if (category === 'FINANCE_LOSS' || category === 'HEALTH_ACCIDENT') {
    if (isKyYear) score += 1.4;
    if (bazi.strengthClass === 'THAN_NHUOC' && diff === 6) score += 0.8;
  } else if (category === 'CAREER_EXAM' || category === 'RELATIONSHIP' || category === 'RELOCATION') {
    if (isDungYear) score += 1.3;
    if (bazi.strengthClass === 'THAN_VUONG' && (diff === 4 || diff === 8)) score += 0.6;
  }

  return score;
}

export function applyLifeEventAnchorsToState(
  state: RectificationState,
  charts: readonly ChartIR[],
  lifeEvents: readonly ValidatedRectificationLifeEvent[],
  birthYear: number,
): { state: RectificationState; traces: ServerRectificationEvidenceTrace[] } {
  if (lifeEvents.length === 0 || charts.length !== 12) {
    return { state, traces: [] };
  }

  let curProbs = state.candidates.map((c) => c.probMicro);
  const traces: ServerRectificationEvidenceTrace[] = [];

  for (const ev of lifeEvents.slice(0, 5)) {
    const yearStemIndex = floorMod(ev.year - 4, 10);
    const yearBranchIndex = floorMod(ev.year - 4, 12);
    const nominalAge = Math.max(1, ev.year - birthYear + 1);

    const scores: number[] = [];
    for (let b = 0; b < 12; b++) {
      const chart = charts[b]!;
      const zwScore = scoreZiweiForLifeEvent(chart, yearBranchIndex, nominalAge, ev.category);
      const bzScore = scoreBaziHourPillarForLifeEvent(chart, yearStemIndex, yearBranchIndex, ev.category);
      scores.push(zwScore + bzScore);
    }

    const maxScore = Math.max(...scores);
    const minScore = Math.min(...scores);
    const spread = maxScore - minScore;

    if (spread < 0.25) {
      traces.push({
        questionId: `LIFE_EVENT_${ev.year}_${ev.category}`,
        answerLabelVi: `Năm ${ev.year}: ${LIFE_EVENT_LABEL_VI[ev.category]}`,
        favoredBranches: [],
        disfavoredBranches: [],
        reasonVi: `Mốc biến cố năm ${ev.year} có tín hiệu tương đương giữa 12 khung giờ nên giữ nguyên phân phối.`,
      });
      continue;
    }

    const rawLk = scores.map((s) => {
      const rel = Math.exp((s - maxScore) * 0.45);
      return Math.max(0.12, rel);
    });
    const lkMicro = normalizeMicroProbs(rawLk.map((v) => Math.round(v * MICRO_SCALE)));

    const unnorm: bigint[] = [];
    for (let b = 0; b < 12; b++) {
      unnorm.push(BigInt(curProbs[b] ?? 1) * BigInt(lkMicro[b] ?? 1));
    }
    curProbs = normalizeMicroProbs(unnorm);

    const favThresh = maxScore - spread * 0.22;
    const disfavThresh = minScore + spread * 0.28;
    const favoredBranches: string[] = [];
    const disfavoredBranches: string[] = [];
    for (let b = 0; b < 12; b++) {
      const label = `Giờ ${BRANCHES_VI[b] ?? String(b)}`;
      if ((scores[b] ?? 0) >= favThresh) favoredBranches.push(label);
      else if ((scores[b] ?? 0) <= disfavThresh) disfavoredBranches.push(label);
    }

    const favSummary =
      favoredBranches.length <= 4
        ? favoredBranches.join(', ')
        : `${favoredBranches.slice(0, 4).join(', ')} (+${favoredBranches.length - 4} giờ khác)`;

    traces.push({
      questionId: `LIFE_EVENT_${ev.year}_${ev.category}`,
      answerLabelVi: `Năm ${ev.year}: ${LIFE_EVENT_LABEL_VI[ev.category]}`,
      favoredBranches,
      disfavoredBranches,
      reasonVi: `Mốc biến cố năm ${ev.year} (${LIFE_EVENT_LABEL_VI[ev.category]}): Tử Vi (Lưu Niên/Đại Vận + cung chức năng) kết hợp Trụ Giờ Bát Tự (Xung/Hình/Hại/Hợp) khớp mạnh nhất với ${favSummary}.`,
    });
  }

  const nextEntropyMillibits = Math.floor(entropyBitsFromMicro(curProbs) * 1000 + 0.5);
  const nextCandidates = state.candidates.map((c, idx) => ({
    ...c,
    probMicro: curProbs[idx] ?? c.probMicro,
  }));

  return {
    state: {
      ...state,
      candidates: nextCandidates,
      entropyMillibits: nextEntropyMillibits,
    },
    traces,
  };
}

export function resolveHeadToHeadBranchOrder(
  top1Branch: number,
  top2Branch: number,
  birthYear: number,
): { branchA: number; branchB: number } {
  const hashBit = Math.abs(birthYear * 31 + top1Branch * 7 + top2Branch * 13) & 1;
  return hashBit === 0
    ? { branchA: top1Branch, branchB: top2Branch }
    : { branchA: top2Branch, branchB: top1Branch };
}

function buildBlindPortraitOption(
  label: 'A' | 'B',
  chart: ChartIR,
  otherChart: ChartIR,
): HeadToHeadOptionView {
  const zw = chart.ziweiNamPhai;
  const menh = zw.palaces[zw.menhBranch]!;
  const than = zw.palaces[zw.thanBranch]!;
  const menhStars = (menh.voChinhDieu ? menh.borrowedMajorStars : menh.majorStars).map((s) => s.name);
  const otherMenh = otherChart.ziweiNamPhai.palaces[otherChart.ziweiNamPhai.menhBranch]!;
  const otherMenhStars = (
    otherMenh.voChinhDieu ? otherMenh.borrowedMajorStars : otherMenh.majorStars
  ).map((s) => s.name);

  const uniqueMenhStars = menhStars.filter((s) => !otherMenhStars.includes(s));
  const displayStars = uniqueMenhStars.length > 0 ? uniqueMenhStars : menhStars;

  const strengthsVi: string[] = [];
  const shadowWeaknessesVi: string[] = [];

  if (menh.voChinhDieu) {
    strengthsVi.push(
      `Khả năng thích nghi linh hoạt cao, dễ hòa nhập và mượn lực môi trường (${displayStars.slice(0, 2).join(', ') || 'linh hoạt'}).`,
    );
    shadowWeaknessesVi.push(
      'Đôi khi dễ dao động theo hoàn cảnh hoặc thiếu cảm giác neo giữ ổn định khi đứng một mình.',
    );
  } else if (displayStars.length > 0) {
    strengthsVi.push(
      `Khí chất cốt lõi nổi bật theo tổ hợp ${displayStars.slice(0, 2).join(' – ')}, có dấu ấn cá nhân rõ rệt.`,
    );
  }

  const hoaLocPalace = zw.palaces.find((p) =>
    [...p.majorStars, ...p.minorStars].some((s) => s.sihuaTransform === 'Hóa Lộc'),
  );
  const hoaKyPalace = zw.palaces.find((p) =>
    [...p.majorStars, ...p.minorStars].some((s) => s.sihuaTransform === 'Hóa Kỵ'),
  );

  if (hoaLocPalace) {
    strengthsVi.push(
      `Điểm thuận lợi tự nhiên và lộc khí thường mở ra rõ nhất ở phương diện ${hoaLocPalace.palaceName}.`,
    );
  }
  if (hoaKyPalace) {
    shadowWeaknessesVi.push(
      `Thường hay vướng bận, lo âu hoặc dễ gặp nút thắt lặp lại ở phương diện ${hoaKyPalace.palaceName}.`,
    );
  }

  const satInMenh = menh.minorStars.filter((s) => SAT_TINH_SET.has(s.name)).map((s) => s.name);
  if (satInMenh.length > 0) {
    shadowWeaknessesVi.push(
      `Nội tâm có nét sắc bén, quyết liệt nhưng dễ nóng vội hoặc tự tạo áp lực cao khi gặp trở ngại.`,
    );
  } else if (shadowWeaknessesVi.length < 2) {
    shadowWeaknessesVi.push(
      `Xu hướng suy nghĩ nhiều, đôi khi chần chừ trước quyết định rủi ro cao để giữ an toàn.`,
    );
  }

  const hourTenGod = chart.bazi.hourPillar.stemTenGod;
  const strengthLabel =
    chart.bazi.strengthClass === 'THAN_VUONG'
      ? 'nội lực mạnh, tự chủ cao'
      : chart.bazi.strengthClass === 'THAN_NHUOC'
        ? 'nhạy cảm với môi trường, cần đồng đội và điểm tựa'
        : 'nội lực cân bằng, điều tiết nhịp nhàng';

  if (strengthsVi.length < 2) {
    strengthsVi.push(`Hậu vận và tư duy hành động mang sắc thái ${hourTenGod} (${strengthLabel}).`);
  }

  const lifeContextVi = `Hậu vận (cung Thân) hướng mạnh về ${than.palaceName}; khí chất trụ hậu vận thuộc ${hourTenGod}, hợp hành ${chart.bazi.dungThanSynthesis.dungThanElementVi}.`;

  return {
    label,
    strengthsVi: strengthsVi.slice(0, 3),
    shadowWeaknessesVi: shadowWeaknessesVi.slice(0, 3),
    lifeContextVi,
  };
}

export function buildHeadToHeadChallenge(
  state: RectificationState,
  charts: readonly ChartIR[],
  birthYear: number,
): ServerHeadToHeadChallenge | null {
  if (charts.length !== 12) return null;
  const sorted = [...state.candidates].sort((a, b) =>
    b.probMicro !== a.probMicro ? b.probMicro - a.probMicro : a.shichenBranch - b.shichenBranch,
  );
  const top1 = sorted[0];
  const top2 = sorted[1];
  if (!top1 || !top2) return null;

  const { branchA, branchB } = resolveHeadToHeadBranchOrder(
    top1.shichenBranch,
    top2.shichenBranch,
    birthYear,
  );
  const chartA = charts[branchA]!;
  const chartB = charts[branchB]!;

  return {
    id: `h2h_${birthYear}_${branchA}_${branchB}`,
    optionA: buildBlindPortraitOption('A', chartA, chartB),
    optionB: buildBlindPortraitOption('B', chartB, chartA),
    promptVi:
      'Hai chân dung ẩn danh A và B đại diện cho 2 lá số sát nhất với dữ kiện của bạn. Chân dung nào phản ánh đúng con người thật và nút thắt cuộc đời bạn hơn?',
  };
}

export function applyHeadToHeadChoice(
  state: RectificationState,
  charts: readonly ChartIR[],
  birthYear: number,
  choice: HeadToHeadChoice,
): { state: RectificationState; trace: ServerRectificationEvidenceTrace } {
  if (choice === 'UNSURE' || charts.length !== 12) {
    return {
      state,
      trace: {
        questionId: 'HEAD_TO_HEAD_AB',
        answerLabelVi: 'So sánh mù A/B: Chưa chắc chắn',
        favoredBranches: [],
        disfavoredBranches: [],
        reasonVi: 'Người dùng chưa chọn rõ giữa chân dung A và B — giữ nguyên xác suất hiện tại.',
      },
    };
  }

  const sorted = [...state.candidates].sort((a, b) =>
    b.probMicro !== a.probMicro ? b.probMicro - a.probMicro : a.shichenBranch - b.shichenBranch,
  );
  const top1 = sorted[0]!;
  const top2 = sorted[1]!;
  const { branchA, branchB } = resolveHeadToHeadBranchOrder(
    top1.shichenBranch,
    top2.shichenBranch,
    birthYear,
  );

  const chosenBranch = choice === 'A' ? branchA : branchB;
  const rejectedBranch = choice === 'A' ? branchB : branchA;

  const unnorm: bigint[] = [];
  for (let b = 0; b < 12; b++) {
    const mult = b === chosenBranch ? 8500n : b === rejectedBranch ? 150n : 250n;
    unnorm.push(BigInt(state.candidates[b]?.probMicro ?? 1) * mult);
  }
  const nextProbs = normalizeMicroProbs(unnorm);
  const nextEntropyMillibits = Math.floor(entropyBitsFromMicro(nextProbs) * 1000 + 0.5);
  const nextCandidates = state.candidates.map((c, idx) => ({
    ...c,
    probMicro: nextProbs[idx] ?? c.probMicro,
  }));

  const nextSorted = [...nextCandidates].sort((a, b) =>
    b.probMicro !== a.probMicro ? b.probMicro - a.probMicro : a.shichenBranch - b.shichenBranch,
  );
  const newTop1 = nextSorted[0]!;
  const newTop2 = nextSorted[1] ?? { probMicro: 1 };
  const newRatio = newTop2.probMicro > 0 ? newTop1.probMicro / newTop2.probMicro : 99.9;
  const shouldLock = newTop1.probMicro >= 700_000 && newRatio >= 2.0;

  return {
    state: {
      ...state,
      candidates: nextCandidates,
      entropyMillibits: nextEntropyMillibits,
      status: shouldLock ? 'LOCKED' : state.status,
    },
    trace: {
      questionId: 'HEAD_TO_HEAD_AB',
      answerLabelVi: `So sánh mù A/B: Chọn chân dung ${choice}`,
      favoredBranches: [`Giờ ${BRANCHES_VI[chosenBranch] ?? String(chosenBranch)}`],
      disfavoredBranches: [`Giờ ${BRANCHES_VI[rejectedBranch] ?? String(rejectedBranch)}`],
      reasonVi: `Đối chiếu chân dung ẩn danh A/B xác nhận khớp mạnh với Giờ ${BRANCHES_VI[chosenBranch] ?? String(chosenBranch)} và loại trừ Giờ ${BRANCHES_VI[rejectedBranch] ?? String(rejectedBranch)}.`,
    },
  };
}

function formatPalaceMajorsVi(
  palace: ChartIR['ziweiNamPhai']['palaces'][number] | undefined,
): string {
  if (!palace) return 'Vô Chính Diệu';
  if (palace.voChinhDieu) {
    const borrowed = palace.borrowedMajorStars.map((s) => s.name);
    return borrowed.length > 0 ? `VCD (mượn ${borrowed.join(', ')})` : 'Vô Chính Diệu';
  }
  const majors = palace.majorStars.map((s) => s.name);
  return majors.length > 0 ? majors.join(', ') : 'Vô Chính Diệu';
}

function buildCandidateChartSummaries(
  charts: readonly ChartIR[],
  posteriors: readonly ServerCandidatePosterior[],
): ServerCandidateChartSummary[] {
  const posteriorByBranch = new Map(posteriors.map((p) => [p.branchIndex, p]));
  const summaries: ServerCandidateChartSummary[] = [];

  for (let branchIndex = 0; branchIndex < 12; branchIndex++) {
    const chart = charts[branchIndex];
    if (!chart) continue;
    const zw = chart.ziweiNamPhai;
    const menh = zw.palaces[zw.menhBranch];
    const than = zw.palaces[zw.thanBranch];
    const quanLoc = zw.palaces.find((p) => p.palaceName === 'Quan Lộc');
    const taiBach = zw.palaces.find((p) => p.palaceName === 'Tài Bạch');
    const phuThe = zw.palaces.find((p) => p.palaceName === 'Phu Thê');
    const post = posteriorByBranch.get(branchIndex);
    const branchName = BRANCHES_VI[branchIndex] ?? String(branchIndex);
    const hp = chart.bazi.hourPillar;

    summaries.push({
      branchIndex,
      branchVi: post?.branchVi ?? `Giờ ${branchName}`,
      timeRangeLabel: post?.timeRangeLabel ?? SHICHEN_TIME_RANGES[branchIndex] ?? '',
      probPct: post?.probPct ?? 0,
      cucNameVi: zw.cucNameVi,
      menhMajorsVi: formatPalaceMajorsVi(menh),
      thanPalaceNameVi: than?.palaceName ?? 'Mệnh',
      quanLocMajorsVi: formatPalaceMajorsVi(quanLoc),
      taiBachMajorsVi: formatPalaceMajorsVi(taiBach),
      phuTheMajorsVi: formatPalaceMajorsVi(phuThe),
      hourPillarVi: `${hp.pillar.stemVi} ${hp.pillar.branchVi}`,
      hourTenGodVi: hp.stemTenGod,
    });
  }

  return summaries;
}

export function buildServerRectificationPayload(
  state: RectificationState,
  initialEntropyMillibits: number,
  hospitalVerified: boolean,
  manualLockedBranch: number | null,
  birthInputBranch: number,
  compiledBank: readonly RectificationQuestion[],
  hourCertaintyMode: BirthTimeCertaintyMode = 'EXACT_TIME',
  includeInitMetadata = false,
  options?: BuildRectificationPayloadOptions,
): ServerRectificationApiPayload {
  const qMap = new Map(compiledBank.map((q) => [q.id, q]));
  const effectiveHospitalVerified = hourCertaintyMode === 'EXACT_TIME' && hospitalVerified;

  const sortedByProb = [...state.candidates].sort((a, b) =>
    b.probMicro !== a.probMicro ? b.probMicro - a.probMicro : a.shichenBranch - b.shichenBranch,
  );
  const top1 = sortedByProb[0]!;
  const top2 = sortedByProb[1] ?? { probMicro: 1 };

  const effectiveTopBranch =
    manualLockedBranch !== null
      ? manualLockedBranch
      : effectiveHospitalVerified
        ? birthInputBranch
        : top1.shichenBranch;

  const rawTopProbabilityPct =
    manualLockedBranch !== null || effectiveHospitalVerified ? 100 : top1.probMicro / 10_000;
  const rawTop1ToTop2Ratio =
    manualLockedBranch !== null || effectiveHospitalVerified
      ? 99.9
      : top2.probMicro > 0
        ? top1.probMicro / top2.probMicro
        : 99.9;
  const entropyBits =
    manualLockedBranch !== null || effectiveHospitalVerified ? 0 : state.entropyMillibits / 1000;

  const evidenceTrace = [
    ...(options?.extraTraces ?? []),
    ...buildRectificationEvidenceTrace(state, compiledBank),
  ];

  // Contradiction / consistency guard: if the top candidate is contradicted by multiple
  // substantive answers (consistency < 65% or >= 2 misses), refuse to falsely lock.
  const top1LabelVi = `Giờ ${top1.shichenBranchVi}`;
  const substantiveTraces = evidenceTrace.filter((t) => t.favoredBranches.length > 0);
  const top1Hits = substantiveTraces.filter((t) => t.favoredBranches.includes(top1LabelVi)).length;
  const top1Misses = substantiveTraces.filter((t) =>
    t.disfavoredBranches.includes(top1LabelVi),
  ).length;
  const hasAnswerContradiction =
    substantiveTraces.length >= 2 &&
    (top1Misses >= 2 || top1Hits / substantiveTraces.length < 0.65);

  // Honest lock guard: never report LOCKED without manual lock, hospital verification, or consistent statistical evidence
  const hasStrongStatisticalLock =
    state.status === 'LOCKED' &&
    rawTopProbabilityPct >= 70 &&
    rawTop1ToTop2Ratio >= 1.5 &&
    !hasAnswerContradiction;

  const status: ServerRectificationViewModel['status'] =
    manualLockedBranch !== null
      ? 'LOCKED'
      : effectiveHospitalVerified
        ? 'HOSPITAL_VERIFIED'
        : hasStrongStatisticalLock
          ? 'LOCKED'
          : state.status === 'INVARIANT_INTERSECTION' ||
              (hasAnswerContradiction && state.answers.length >= state.maxQuestions)
            ? 'INVARIANT_INTERSECTION'
            : 'IN_PROGRESS';

  const isInconclusive =
    manualLockedBranch !== null || effectiveHospitalVerified || status === 'LOCKED'
      ? false
      : hasAnswerContradiction ||
        status === 'INVARIANT_INTERSECTION' ||
        rawTop1ToTop2Ratio < 1.5 ||
        entropyBits > 1.5 ||
        rawTopProbabilityPct < 60;

  const selection =
    status === 'IN_PROGRESS' ? selectNextQuestionWithDisambiguation(state, compiledBank) : null;

  const posteriors: ServerCandidatePosterior[] = state.candidates.map((c) => {
    const probMicro =
      manualLockedBranch !== null
        ? c.shichenBranch === manualLockedBranch
          ? 1_000_000
          : 0
        : effectiveHospitalVerified
          ? c.shichenBranch === birthInputBranch
            ? 1_000_000
            : 0
          : c.probMicro;
    return {
      branchIndex: c.shichenBranch,
      branchVi: `Giờ ${c.shichenBranchVi}`,
      timeRangeLabel: SHICHEN_TIME_RANGES[c.shichenBranch] ?? '',
      probPct: probMicro / 10_000,
      probMicro,
      isTop: c.shichenBranch === effectiveTopBranch,
      isBirthInput: hourCertaintyMode === 'EXACT_TIME' && c.shichenBranch === birthInputBranch,
    };
  });

  const answeredHistory = state.answers.map((ans) => {
    const q = qMap.get(ans.questionId);
    const opt = q?.options.find((o) => o.id === ans.optionId);
    return {
      questionId: ans.questionId,
      promptVi: q?.promptVi ?? ans.questionId,
      answerId: ans.optionId,
      answerLabelVi: opt?.labelVi ?? ans.optionId,
    };
  });

  const headToHeadChallenge =
    status !== 'LOCKED' &&
    status !== 'HOSPITAL_VERIFIED' &&
    !options?.headToHeadApplied &&
    options?.candidateCharts &&
    options.candidateCharts.length === 12 &&
    (rawTop1ToTop2Ratio < 3.0 || state.answers.length >= 2)
      ? buildHeadToHeadChallenge(state, options.candidateCharts, options.birthYear ?? 2000)
      : undefined;

  const candidateSummaries =
    options?.candidateCharts && options.candidateCharts.length === 12
      ? buildCandidateChartSummaries(options.candidateCharts, posteriors)
      : undefined;

  return {
    status,
    hourCertaintyMode,
    entropyBits,
    initialEntropyBits: Math.max(0.1, initialEntropyMillibits / 1000),
    askedCount: state.answers.length,
    maxQuestions: state.maxQuestions,
    topBranchIndex: effectiveTopBranch,
    topBranch: effectiveTopBranch,
    topProbabilityPct: rawTopProbabilityPct,
    confidence: Number((rawTopProbabilityPct / 100).toFixed(4)),
    top1ToTop2Ratio: rawTop1ToTop2Ratio,
    posteriors,
    posteriorDistribution: posteriors,
    nextQuestion: selection ? sanitizeQuestionForClient(selection.question) : null,
    answeredHistory,
    evidenceTrace,
    isInconclusive,
    ...(selection ? { disambiguationActive: selection.isTop2Disambiguation } : {}),
    ...(headToHeadChallenge ? { headToHeadChallenge } : {}),
    ...(candidateSummaries ? { candidateSummaries } : {}),
    invariantSummaryVi:
      status === 'INVARIANT_INTERSECTION'
        ? `Hệ thống tổng hợp những nhận định đúng chung trên các khung giờ sinh khả dĩ (${sortedByProb
            .filter((c) => c.probMicro >= 50_000)
            .map((c) => `Giờ ${c.shichenBranchVi}`)
            .join(', ')}) cùng ngày sinh cố định.`
        : null,
    ...(includeInitMetadata
      ? {
          priors: posteriors,
          questions: (() => {
            const eligible = compiledBank.filter((q) =>
              isQuestionEligibleForAgeClamped(q, state.userAge),
            );
            return (eligible.length > 0 ? eligible : compiledBank)
              .slice(0, 12)
              .map(sanitizeQuestionForClient);
          })(),
        }
      : {}),
  };
}
