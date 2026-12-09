import {
  floorMod,
  normalizeBirthTemporal,
  type NormalizeBirthInput,
  type NormalizedBirthTemporal,
} from 'sovana-geo-time';
import { compileChartIR, type ChartIR } from 'sovana-kernel';
import {
  answerQuestion,
  createRectificationSessionFromCharts,
  selectNextQuestion,
  type BirthTimeCertaintyMode,
  type RectificationQuestion,
  type RectificationSession,
  type RectificationState,
} from 'sovana-solver';
import { getRectificationQuestions } from './data.js';
import { canonicalizeBirthInputForInvariant } from './invariantSanitizer.js';
import { SHICHEN_TIME_RANGES } from './starMetadata.js';
import type { ValidatedBirthInput, ValidatedRectificationAnswer } from './validation.js';

export interface ServerRectificationQuestionOption {
  id: string;
  labelVi: string;
}

export interface ServerRectificationQuestionView {
  id: string;
  category: 'RETRODICTIVE_TIMELINE' | 'SOMATIC_MEDICAL' | 'KINSHIP_TOPOLOGY';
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
}

export interface ServerRectificationApiPayload extends ServerRectificationViewModel {
  topBranch: number;
  confidence: number;
  posteriorDistribution: ServerCandidatePosterior[];
  priors?: ServerCandidatePosterior[] | undefined;
  questions?: ServerRectificationQuestionView[] | undefined;
}

const CATEGORY_LABEL_MAP: Record<string, string> = {
  RETRODICTIVE_TIMELINE: 'Cột mốc cuộc đời',
  SOMATIC_MEDICAL: 'Sức khỏe & thói quen',
  KINSHIP_TOPOLOGY: 'Gia đình & người thân',
};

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
    // Civil clock mode (default):
    // 1. Late-Tý (23:00–23:59) with next-day policy advances lunar day to civil day + 1.
    // 2. Midnight drift (e.g. pre-1975 South VN UTC+8 00:30 -> TST 23:40 previous day, dayOffset === -1)
    //    must keep lunarActive anchored to the civil date instead of the shifted solar day.
    if (input.lateZiPolicy === 'next-day' && input.hour === 23) {
      targetSolarDate = shiftUtcCivilDate(input.year, input.month, input.day, 1);
    } else if (temporal.trueSolarTime.dayOffset !== 0) {
      targetSolarDate = { year: input.year, month: input.month, day: input.day };
    }
  }

  if (!targetSolarDate) return temporal;

  // Probe at 12:00 noon so True Solar Time never crosses midnight even under UTC+8 (-50m) or eastern (+55m) offsets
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
): { session: RectificationSession; temporal: NormalizedBirthTemporal } {
  const effectiveInput = canonicalizeBirthInputForInvariant(input);
  const effectiveTemporal = temporal ?? normalizeTemporalSafeServer(effectiveInput);
  const charts = candidateCharts ?? compile12CandidateChartsServer(effectiveInput);
  const mode: BirthTimeCertaintyMode = effectiveInput.hourCertaintyMode ?? 'EXACT_TIME';
  const centerBranch = effectiveTemporal.trueSolarTime.shichenBranch;
  const ambiguousBranches = effectiveTemporal.uncertainty.isShichenBoundaryAmbiguous
    ? effectiveTemporal.uncertainty.candidateShichenBranches
    : [];
  const questionBank = getRectificationQuestions();
  const userAge = computeUserAgeUtc7(input.year);

  const session = createRectificationSessionFromCharts(charts, {
    mode,
    birthTimeWindow: input.birthTimeWindow,
    ambiguousBranches,
    centerBranch,
    maxQuestions: mode === 'UNKNOWN' ? 6 : 5,
    userAge,
    questionBank,
  });

  return { session, temporal: effectiveTemporal };
}

export function applyServerRectificationAnswers(
  session: RectificationSession,
  answers: readonly ValidatedRectificationAnswer[],
): { ok: true; state: RectificationState } | { ok: false; message: string } {
  const qMap = new Map(session.compiledBank.map((q) => [q.id, q]));
  const seenQuestionIds = new Set<string>();
  let state = session.state;

  // Pass 1: validate every answer upfront (duplicate replay, unknown id, age-cohort, option)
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

  // Pass 2: replay validated unique in-cohort answers
  for (const ans of answers) {
    if (state.status !== 'ACTIVE') {
      break;
    }
    state = answerQuestion(state, ans.questionId, ans.optionId, session.compiledBank);
  }

  return { ok: true, state };
}

function sanitizeQuestionForClient(
  q: RectificationQuestion,
): ServerRectificationQuestionView {
  return {
    id: q.id,
    category: q.category,
    categoryLabelVi: CATEGORY_LABEL_MAP[q.category] ?? q.category,
    promptVi: q.promptVi,
    options: q.options.map((o) => ({ id: o.id, labelVi: o.labelVi })),
  };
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
): ServerRectificationApiPayload {
  const qMap = new Map(compiledBank.map((q) => [q.id, q]));
  const effectiveHospitalVerified = hourCertaintyMode === 'EXACT_TIME' && hospitalVerified;

  const sortedByProb = [...state.candidates].sort((a, b) => b.probMicro - a.probMicro);
  const top1 = sortedByProb[0]!;
  const top2 = sortedByProb[1] ?? { probMicro: 1 };

  const effectiveTopBranch =
    manualLockedBranch !== null
      ? manualLockedBranch
      : effectiveHospitalVerified
        ? birthInputBranch
        : top1.shichenBranch;

  const status: ServerRectificationViewModel['status'] =
    manualLockedBranch !== null
      ? 'LOCKED'
      : effectiveHospitalVerified
        ? 'HOSPITAL_VERIFIED'
        : state.status === 'LOCKED'
          ? 'LOCKED'
          : state.status === 'INVARIANT_INTERSECTION'
            ? 'INVARIANT_INTERSECTION'
            : 'IN_PROGRESS';

  const selection = status === 'IN_PROGRESS' ? selectNextQuestion(state, compiledBank) : null;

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

  const topProbabilityPct =
    manualLockedBranch !== null || effectiveHospitalVerified ? 100 : top1.probMicro / 10_000;

  return {
    status,
    hourCertaintyMode,
    entropyBits:
      manualLockedBranch !== null || effectiveHospitalVerified ? 0 : state.entropyMillibits / 1000,
    initialEntropyBits: Math.max(0.1, initialEntropyMillibits / 1000),
    askedCount: state.answers.length,
    maxQuestions: state.maxQuestions,
    topBranchIndex: effectiveTopBranch,
    topBranch: effectiveTopBranch,
    topProbabilityPct,
    confidence: Number((topProbabilityPct / 100).toFixed(4)),
    top1ToTop2Ratio:
      manualLockedBranch !== null || effectiveHospitalVerified
        ? 99.9
        : top2.probMicro > 0
          ? top1.probMicro / top2.probMicro
          : 99.9,
    posteriors,
    posteriorDistribution: posteriors,
    nextQuestion: selection ? sanitizeQuestionForClient(selection.question) : null,
    answeredHistory,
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
