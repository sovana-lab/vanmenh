import type { ChartIR } from 'sovana-kernel';
import type { RectificationState } from 'sovana-solver';
import { canonicalizeBirthInputForInvariant, shouldEnforceInvariantOnly } from './invariantSanitizer.js';
import {
  adjustTemporalToTargetShichen,
  applyHeadToHeadChoice,
  applyServerRectificationAnswers,
  buildServerRectificationPayload,
  initServerRectificationSession,
  makeBaseNormalizeInput,
  normalizeTemporalSafeServer,
  resolveRequestedShichenBranch,
} from './rectification.js';
import type {
  ValidatedBirthInput,
  ValidatedChartBundleRequest,
  ValidatedRectificationStepRequest,
} from './validation.js';

export interface EvaluateRectificationStepOptions {
  rejectSingleRequestStacking?: boolean;
}

// A raw solver lock can still lack corroboration. Only the calibrated step
// payload decides whether a statistical result is usable by a reading.
export function evaluateRectificationStep(
  req: ValidatedRectificationStepRequest,
  options?: EvaluateRectificationStepOptions,
) {
  const input = req.birthInput;
  const { session, temporal, charts, lifeEventTraces } = initServerRectificationSession(
    input, undefined, undefined, { lifeEvents: req.lifeEvents },
  );
  const applied = applyServerRectificationAnswers(session, req.answers);
  if (!applied.ok) return applied;

  if (req.headToHeadChoice) {
    if (options?.rejectSingleRequestStacking && (req.lifeEvents?.length ?? 0) > 0) {
      return {
        ok: false as const,
        message:
          'Không thể gộp câu trả lời, mốc biến cố và lựa chọn đối chiếu A/B trong cùng một yêu cầu; hãy cập nhật dữ kiện trước rồi chọn A/B ở bước kế tiếp.',
      };
    }
    const prePayload = buildServerRectificationPayload(
      applied.state,
      session.state.entropyMillibits,
      false,
      input.lockedShichenBranch,
      resolveRequestedShichenBranch(input, temporal),
      session.compiledBank,
      input.hourCertaintyMode,
      false,
      {
        candidateCharts: charts,
        birthYear: input.year,
        extraTraces: lifeEventTraces,
        headToHeadApplied: false,
        skippedQuestionIds: req.skippedQuestionIds ?? [],
      },
    );
    if (!prePayload.headToHeadChallenge) {
      return {
        ok: false as const,
        message:
          'Chưa có câu đối chiếu chân dung A/B hợp lệ cho trạng thái hiện tại. Hãy trả lời thêm câu hỏi trước khi chọn A/B.',
      };
    }
  }

  const comparison = req.headToHeadChoice
    ? applyHeadToHeadChoice(applied.state, charts, input.year, req.headToHeadChoice)
    : null;
  const state = comparison?.state ?? applied.state;
  const payload = buildServerRectificationPayload(
    state,
    session.state.entropyMillibits,
    false,
    input.lockedShichenBranch,
    resolveRequestedShichenBranch(input, temporal),
    session.compiledBank,
    input.hourCertaintyMode,
    false,
    {
      candidateCharts: charts,
      birthYear: input.year,
      extraTraces: comparison ? [...lifeEventTraces, comparison.trace] : lifeEventTraces,
      headToHeadApplied: Boolean(comparison),
      skippedQuestionIds: req.skippedQuestionIds ?? [],
    },
  );
  const effectiveState: RectificationState =
    input.lockedShichenBranch === null &&
    payload.status === 'INVARIANT_INTERSECTION' &&
    (state.status === 'LOCKED' || state.lockedShichenBranch !== null)
      ? { ...state, status: 'INVARIANT_INTERSECTION', lockedShichenBranch: null }
      : state;
  return { ok: true as const, payload, state: effectiveState, temporal, charts };
}

type ReadingRequest = Pick<ValidatedChartBundleRequest, 'birthInput' | 'rectAnswers' | 'rectStatus'>;

export function resolveReadingHour({ birthInput: input, rectAnswers, rectStatus }: ReadingRequest) {
  const canonicalInput = canonicalizeBirthInputForInvariant(input, rectStatus === 'INVARIANT_INTERSECTION');
  let lockedBranch = input.lockedShichenBranch;
  let rectState: RectificationState | null = null;
  let cachedCandidateCharts: ChartIR[] | null = null;
  let resolvedRectStatus: string | null = null;
  let replayTemporal;
  if (
    lockedBranch === null &&
    rectAnswers.length > 0
  ) {
    const replay = evaluateRectificationStep({ birthInput: canonicalInput, answers: rectAnswers });
    if (!replay.ok) return replay;
    rectState = replay.state;
    cachedCandidateCharts = replay.charts;
    replayTemporal = replay.temporal;
    resolvedRectStatus = replay.payload.status;
    // A pending client may have additional private evidence which is not
    // sent to chart / Q&A. A client status can restrict, never grant, access.
    if (rectStatus !== 'IN_PROGRESS' && resolvedRectStatus === 'LOCKED' && !replay.payload.isInconclusive) {
      lockedBranch = replay.payload.topBranchIndex;
    }
  }
  const isInvariant = shouldEnforceInvariantOnly({
    input, reqRectStatus: rectStatus, resolvedRectStatus, lockedBranch,
  });
  return {
    ok: true as const, rectState, cachedCandidateCharts, isInvariant,
    ...resolveChartTime(canonicalInput, lockedBranch, isInvariant, replayTemporal),
  };
}

export function resolveChartTime(
  canonicalInput: ValidatedBirthInput,
  lockedBranch = canonicalInput.lockedShichenBranch,
  isInvariant = false,
  baseTemporal = normalizeTemporalSafeServer(canonicalInput),
) {
  const baseInput = makeBaseNormalizeInput(canonicalInput);
  const effectiveBranch = lockedBranch ?? resolveRequestedShichenBranch(canonicalInput, baseTemporal);
  const isCivil = canonicalInput.timeMode !== 'true-solar';
  const civilLateZiNextDay =
    isCivil &&
    canonicalInput.lateZiPolicy === 'next-day' &&
    canonicalInput.hour === 23 &&
    effectiveBranch === 0;
  const solar = baseTemporal.trueSolarTime;
  const solarAdvancesDay =
    solar.dayOffset === 1 ||
    (solar.dayOffset === 0 && solar.isLateZi && canonicalInput.lateZiPolicy === 'next-day');
  const solarRewindsDay =
    solar.dayOffset === -1 && !(solar.isLateZi && canonicalInput.lateZiPolicy === 'next-day');
  const needsCivilDayAlignment =
    isCivil && (civilLateZiNextDay ? !solarAdvancesDay : solarAdvancesDay || solarRewindsDay);
  const effectiveTemporal = isInvariant
    ? normalizeTemporalSafeServer(canonicalizeBirthInputForInvariant(canonicalInput, true))
    : adjustTemporalToTargetShichen(baseInput, baseTemporal, effectiveBranch, {
        civilDateOffsetDays: civilLateZiNextDay ? 1 : 0,
        forceRecompute: needsCivilDayAlignment,
      });
  return { canonicalInput, baseInput, baseTemporal, effectiveBranch, effectiveTemporal };
}
