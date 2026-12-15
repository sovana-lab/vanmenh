import type { NormalizeBirthInput, NormalizedBirthTemporal } from 'sovana-geo-time';
import type { ChartIR } from 'sovana-kernel';
import type {
  BirthTimeCertaintyMode,
  QuestionSelectionResult,
  RectificationQuestion,
  RectificationSession,
  RectificationState,
} from 'sovana-solver';
import { getRectificationQuestions } from './data.js';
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

function prepareSelectionBank(
  compiledBank: readonly RectificationQuestion[],
  answeredIds: ReadonlySet<string>,
  skippedIds: ReadonlySet<string>,
  axisByQid: Readonly<Record<string, string>>,
): RectificationQuestion[] {
  return compiledBank
    .filter(
      (question) =>
        answeredIds.has(question.id) ||
        (!skippedIds.has(question.id) && axisByQid[question.id] !== 'SOMATIC_APPEARANCE'),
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

export function normalizeTemporalSafeServer(input: ValidatedBirthInput): NormalizedBirthTemporal {
  return vanmenhWasm('rect.normalizeTemporalSafe', input);
}

export function adjustTemporalToTargetShichen(
  baseInput: NormalizeBirthInput,
  baseTemporal: NormalizedBirthTemporal,
  targetBranch: number,
  options?: AdjustTemporalOptions,
): NormalizedBirthTemporal {
  return vanmenhWasm('rect.adjustTemporal', {
    baseInput,
    baseTemporal,
    targetBranch,
    civilDateOffsetDays: options?.civilDateOffsetDays ?? 0,
    forceRecompute: options?.forceRecompute ?? false,
  });
}

export function compile12CandidateChartsServer(input: ValidatedBirthInput): ChartIR[] {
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
  return vanmenhWasm('rect.initSession', {
    input,
    ...(candidateCharts ? { candidateCharts } : {}),
    ...(temporal ? { temporal } : {}),
    questionBank: getRectificationQuestions(),
    userAge: computeUserAgeUtc7(input.year),
    ...(options?.maxQuestions !== undefined ? { maxQuestions: options.maxQuestions } : {}),
    ...(options?.candidateWindowBranches
      ? { candidateWindowBranches: options.candidateWindowBranches }
      : {}),
    ...(options?.lifeEvents ? { lifeEvents: options.lifeEvents } : {}),
  });
}

export function applyServerRectificationAnswers(
  session: RectificationSession,
  answers: readonly ValidatedRectificationAnswer[],
): { ok: true; state: RectificationState } | { ok: false; message: string } {
  return vanmenhWasm('rect.applyAnswers', { session, answers });
}

export function selectNextQuestionWithDisambiguation(
  state: RectificationState,
  compiledBank: readonly RectificationQuestion[],
): DisambiguatedQuestionSelection | null {
  const axisByQid = getAxisByQidRecord(compiledBank);
  const answered = new Set(state.answers.map((answer) => answer.questionId));
  const candidateBank = prepareSelectionBank(compiledBank, answered, new Set(), axisByQid);
  const best = vanmenhWasm<DisambiguatedQuestionSelection | null>('rect.selectNextDisambiguated', {
    state,
    compiledBank: candidateBank,
  });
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
  const easyBest = vanmenhWasm<DisambiguatedQuestionSelection | null>(
    'rect.selectNextDisambiguated',
    { state, compiledBank: easyBank },
  );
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

export function buildHeadToHeadChallenge(
  state: RectificationState,
  charts: readonly ChartIR[],
  birthYear: number,
): ServerHeadToHeadChallenge | null {
  return vanmenhWasm('rect.buildHeadToHead', { state, charts, birthYear });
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
  const axisByQid = getAxisByQidRecord(compiledBank);
  const buildPayload = (bank: readonly RectificationQuestion[]) =>
    vanmenhWasm<ServerRectificationApiPayload>('rect.buildPayload', {
    state,
    initialEntropyMillibits,
    hospitalVerified,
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
  const finalize = (payload: ServerRectificationApiPayload) =>
    guardZeroAnswerAutoLock(state, manualLockedBranch, hospitalVerified, payload);

  const answered = new Set(state.answers.map((answer) => answer.questionId));
  const skipped = new Set(options?.skippedQuestionIds ?? []);
  const bank = prepareSelectionBank(compiledBank, answered, skipped, axisByQid);

  // Keep all answered questions for history, calibration and contradiction checks.
  // The solver's uncalibrated lock can still need corroboration, so mirror its
  // active selection view only when the calibrated payload asks another question.
  const payload = finalize(buildPayload(bank));
  if (payload.status !== 'IN_PROGRESS' || !payload.nextQuestion) return payload;
  const activeState: RectificationState = {
    ...state,
    status: 'ACTIVE',
    askedQuestionIds: [...new Set([...state.askedQuestionIds, ...answered])],
  };
  const selected = selectNextQuestionWithDisambiguation(activeState, bank);
  if (selected && selected.expectedInfoGainMillibits > 0) {
    if (selected.questionId === payload.nextQuestion.id) return payload;
    return {
      ...payload,
      nextQuestion: toQuestionView(selected.question, axisByQid),
      ...(selected.isTop2Disambiguation ? { disambiguationActive: true } : {}),
    };
  }
  if (options === undefined) return payload;
  return finalize(buildPayload(bank.filter((question) => answered.has(question.id))));
}
