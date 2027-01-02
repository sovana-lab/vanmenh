import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  createInitialRectificationState,
  evalChartPredicate,
  type RectificationQuestion,
} from 'sovana-solver';
import type { ChartIR } from 'sovana-kernel';
import rectificationInitRoute from '../../api/rectification/[action].js';
import rectificationStepRoute from '../../api/rectification/[action].js';
import { ensureServerDataReady, getRectificationQuestions } from '../../api/_lib/data.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import {
  applyHeadToHeadChoice,
  applyServerRectificationAnswers,
  buildServerRectificationPayload,
  compile12CandidateChartsServer,
  initServerRectificationSession,
  selectNextQuestionWithDisambiguation,
  type ServerRectificationApiPayload,
} from '../../api/_lib/rectification.js';
import { validateBirthInput, type ValidatedBirthInput } from '../../api/_lib/validation.js';

const BASE_SYNTHETIC_INPUT = {
  name: 'Hồ Sơ Kiểm Định Lọc Câu',
  gender: 'male' as const,
  year: 1995,
  month: 11,
  day: 3,
  hour: 12,
  minute: 0,
  calendarMode: 'VN_HISTORICAL' as const,
  leapMonthPolicy: 'keep' as const,
  lateZiPolicy: 'next-day' as const,
  timeMode: 'civil' as const,
  birthLocation: 'Hà Nội',
  currentLocation: '',
  activeSilo: 'nam-phai' as const,
  targetYear: 2026,
  birthTimeMode: 'UNKNOWN' as const,
  birthTimeWindow: 'SANG' as const,
  hospitalVerifiedHour: false,
  lockedShichenBranch: null,
  careerCategory: 'engineering_tech' as const,
};

let ipCounter = 1;
function makePost(path: string, body: Record<string, unknown>): Request {
  const ip = `198.51.100.${(ipCounter++ % 200) + 20}`;
  return new Request(`https://vanmenh.sovana.ai${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://vanmenh.sovana.ai',
      'X-Forwarded-For': ip,
    },
    body: JSON.stringify(body),
  });
}

async function callInit(body: Record<string, unknown>): Promise<ServerRectificationApiPayload> {
  const res = await rectificationInitRoute.fetch(makePost('/api/rectification/init', body));
  expect(res.status).toBe(200);
  return (await res.json()) as ServerRectificationApiPayload;
}

async function callStep(body: Record<string, unknown>): Promise<ServerRectificationApiPayload> {
  const res = await rectificationStepRoute.fetch(makePost('/api/rectification/step', body));
  expect(res.status).toBe(200);
  return (await res.json()) as ServerRectificationApiPayload;
}

function toValidated(overrides: Record<string, unknown> = {}): ValidatedBirthInput {
  const parsed = validateBirthInput({ ...BASE_SYNTHETIC_INPUT, ...overrides });
  if (!parsed.ok) throw new Error('Invalid synthetic birth input');
  return parsed.data;
}

function axisLookup(): Record<string, string> {
  const map: Record<string, string> = {};
  for (const q of getRectificationQuestions() as ReadonlyArray<
    RectificationQuestion & { axis?: string }
  >) {
    if (q.axis) map[q.id] = q.axis;
  }
  return map;
}

function scoringAndStatusSnapshot(p: ServerRectificationApiPayload) {
  return {
    status: p.status,
    posteriors: p.posteriors,
    candidateSummaries: p.candidateSummaries,
    confidence: p.confidence,
    entropyBits: p.entropyBits,
    topBranchIndex: p.topBranchIndex,
    topProbabilityPct: p.topProbabilityPct,
    top1ToTop2Ratio: p.top1ToTop2Ratio,
    askedCount: p.askedCount,
    answeredHistory: p.answeredHistory,
    evidenceTrace: p.evidenceTrace,
  };
}

function assertZeroScoreDrift(
  actual: ServerRectificationApiPayload,
  expected: ServerRectificationApiPayload,
): void {
  expect(scoringAndStatusSnapshot(actual)).toStrictEqual(scoringAndStatusSnapshot(expected));
  expect(Object.is(actual.confidence, expected.confidence)).toBe(true);
  expect(Object.is(actual.entropyBits, expected.entropyBits)).toBe(true);
  expect(Object.is(actual.topProbabilityPct, expected.topProbabilityPct)).toBe(true);
  expect(Object.is(actual.top1ToTop2Ratio, expected.top1ToTop2Ratio)).toBe(true);
  for (let i = 0; i < 12; i++) {
    expect(Object.is(actual.posteriors[i]!.probPct, expected.posteriors[i]!.probPct)).toBe(true);
    expect(Object.is(actual.posteriors[i]!.probMicro, expected.posteriors[i]!.probMicro)).toBe(true);
    expect(
      Object.is(
        actual.candidateSummaries?.[i]?.probPct,
        expected.candidateSummaries?.[i]?.probPct,
      ),
    ).toBe(true);
  }
}

function chooseTruthfulOption(q: RectificationQuestion, chart: ChartIR): string {
  const preds = q.chartPredicates ?? {};
  for (const opt of q.options) {
    if (opt.id.endsWith('_NA')) continue;
    const pred = preds[opt.id];
    if (pred && pred.op !== 'otherwise' && evalChartPredicate(pred, chart)) {
      return opt.id;
    }
  }
  return (
    q.options.find((o) => preds[o.id]?.op === 'otherwise')?.id ??
    q.options[q.options.length - 1]!.id
  );
}

describe('Server rectification selection, prioritization, skip invariance & no-lock logic', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  describe('(a) Easy-to-remember + high-discrimination prioritization & SOMATIC exclusion', () => {
    it('excludes SOMATIC_APPEARANCE on /init, /step (with or without skippedQuestionIds), and direct buildServerRectificationPayload calls', async () => {
      const axisById = axisLookup();

      // CHIEU & TOI previously triggered RB-2540-14 (SOMATIC_APPEARANCE) when unfiltered
      for (const birthTimeWindow of ['SANG', 'TRUA', 'CHIEU', 'TOI', 'DEM'] as const) {
        const rawInput = {
          ...BASE_SYNTHETIC_INPUT,
          birthTimeMode: 'TIME_WINDOW' as const,
          birthTimeWindow,
        };

        const initPayload = await callInit({ birthInput: rawInput });
        expect(initPayload.nextQuestion).not.toBeNull();
        expect(axisById[initPayload.nextQuestion!.id]).not.toBe('SOMATIC_APPEARANCE');
        for (const q of initPayload.questions ?? []) {
          expect(axisById[q.id]).not.toBe('SOMATIC_APPEARANCE');
        }

        // /step with skippedQuestionIds omitted AND with skippedQuestionIds: []
        for (const body of [
          { birthInput: rawInput, answers: [] },
          { birthInput: rawInput, answers: [], skippedQuestionIds: [] },
        ]) {
          const stepPayload = await callStep(body);
          expect(stepPayload.nextQuestion).not.toBeNull();
          expect(axisById[stepPayload.nextQuestion!.id]).not.toBe('SOMATIC_APPEARANCE');
        }

        // Direct buildServerRectificationPayload with options omitting skippedQuestionIds
        const validated = toValidated({
          birthTimeMode: 'TIME_WINDOW',
          birthTimeWindow,
        });
        const { session, charts } = initServerRectificationSession(validated);
        const directWithOptsNoSkip = buildServerRectificationPayload(
          session.state,
          session.state.entropyMillibits,
          false,
          null,
          0,
          session.compiledBank,
          'TIME_WINDOW',
          true,
          { candidateCharts: charts, birthYear: validated.year },
        );
        expect(directWithOptsNoSkip.nextQuestion).not.toBeNull();
        expect(axisById[directWithOptsNoSkip.nextQuestion!.id]).not.toBe('SOMATIC_APPEARANCE');
        for (const q of directWithOptsNoSkip.questions ?? []) {
          expect(axisById[q.id]).not.toBe('SOMATIC_APPEARANCE');
        }

        // Direct buildServerRectificationPayload with options omitted (undefined)
        const directUndefinedOpts = buildServerRectificationPayload(
          session.state,
          session.state.entropyMillibits,
          false,
          null,
          0,
          session.compiledBank,
          'TIME_WINDOW',
          false,
        );
        expect(directUndefinedOpts.nextQuestion).not.toBeNull();
        expect(axisById[directUndefinedOpts.nextQuestion!.id]).not.toBe('SOMATIC_APPEARANCE');
      }
    });

    it('prioritizes easy-to-remember high-gain questions (RETRODICTIVE_EVENTS / KINSHIP_ORIGIN) over abstract PERSONALITY_SHADOW on init across all 4 cohorts', async () => {
      const axisById = axisLookup();
      const cohortYears = [2014, 2005, 1995, 1975];

      for (const year of cohortYears) {
        const initPayload = await callInit({
          birthInput: { ...BASE_SYNTHETIC_INPUT, year, month: 6, day: 15 },
        });
        expect(initPayload.status).toBe('IN_PROGRESS');
        expect(initPayload.nextQuestion).not.toBeNull();
        const firstAxis = axisById[initPayload.nextQuestion!.id];
        expect(['RETRODICTIVE_EVENTS', 'KINSHIP_ORIGIN']).toContain(firstAxis);

        // Init metadata questions list must include concrete RETRODICTIVE_EVENTS & KINSHIP_ORIGIN, never SOMATIC
        const initAxes = new Set((initPayload.questions ?? []).map((q) => axisById[q.id]));
        expect(initAxes.has('SOMATIC_APPEARANCE')).toBe(false);
        expect(initAxes.has('RETRODICTIVE_EVENTS')).toBe(true);
        expect(initAxes.has('KINSHIP_ORIGIN')).toBe(true);

        // Selected question genuinely separates candidate hours (expectedInfoGainMillibits > 0)
        const validated = toValidated({ year, month: 6, day: 15 });
        const { session } = initServerRectificationSession(validated);
        const selected = selectNextQuestionWithDisambiguation(session.state, session.compiledBank);
        expect(selected).not.toBeNull();
        expect(selected!.questionId).toBe(initPayload.nextQuestion!.id);
        expect(selected!.expectedInfoGainMillibits).toBeGreaterThan(0);
      }
    });

    it('selectNextQuestionWithDisambiguation never returns a 0-gain question or a SOMATIC_APPEARANCE question, and preserves high-gain & Top-2 disambiguation', () => {
      const axisById = axisLookup();
      const validated = toValidated({
        year: 1995,
        month: 11,
        day: 3,
        birthTimeMode: 'TIME_WINDOW',
        birthTimeWindow: 'CHIEU',
      });
      const { session } = initServerRectificationSession(validated);

      // 1. Full bank on CHIEU window must NEVER pick SOMATIC_APPEARANCE (previously picked RB-2540-14)
      const selChieu = selectNextQuestionWithDisambiguation(session.state, session.compiledBank);
      expect(selChieu).not.toBeNull();
      expect(axisById[selChieu!.questionId]).not.toBe('SOMATIC_APPEARANCE');
      expect(selChieu!.expectedInfoGainMillibits).toBeGreaterThan(0);

      // 2. Somatic-only bank returns null
      const somaticOnly = session.compiledBank.filter(
        (q) => axisById[q.id] === 'SOMATIC_APPEARANCE',
      );
      expect(somaticOnly.length).toBeGreaterThan(0);
      expect(selectNextQuestionWithDisambiguation(session.state, somaticOnly)).toBeNull();

      // 3. Flat / 0-gain bank returns null (never returns a 0-gain question)
      const q0 = session.compiledBank.find((q) => q.id === 'RB-2540-20')!;
      const flatQ = {
        ...q0,
        likelihoodMatrixMicro: Object.fromEntries(
          q0.options.map((o) => [o.id, Array(12).fill(100_000)]),
        ),
      };
      expect(selectNextQuestionWithDisambiguation(session.state, [flatQ])).toBeNull();

      // 4. Never sacrifices discrimination: if easy question is flat (0 gain) and personality question has real gain, selects the high-gain personality question
      const highGainPersonality = session.compiledBank.find((q) => q.id === 'RB-2540-01')!;
      const selMixed = selectNextQuestionWithDisambiguation(session.state, [
        flatQ,
        highGainPersonality,
      ]);
      expect(selMixed).not.toBeNull();
      expect(selMixed!.questionId).toBe(highGainPersonality.id);
      expect(selMixed!.expectedInfoGainMillibits).toBeGreaterThan(0);

      // 5. Preserves surgical Top-2 disambiguation when top-1 and top-2 are neck-and-neck
      const hardProfile = toValidated({ year: 2005, month: 3, day: 18, birthTimeMode: 'UNKNOWN' });
      const charts = compile12CandidateChartsServer(hardProfile);
      const { session: hardSession } = initServerRectificationSession(hardProfile, charts);
      const closeWeights = new Array(12).fill(5);
      closeWeights[0] = 480;
      closeWeights[1] = 420;
      const neckAndNeckState = {
        ...createInitialRectificationState({
          candidateBranches: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
          priorWeights: closeWeights,
          maxQuestions: 6,
          userAge: 21,
        }),
        askedQuestionIds: ['RB-1824-01'],
        answers: [
          {
            questionId: 'RB-1824-01',
            optionId: 'Y18_Q1_A',
            entropyBeforeMillibits: 3585,
            entropyAfterMillibits: 1400,
          },
        ],
      };
      const disambig = selectNextQuestionWithDisambiguation(
        neckAndNeckState,
        hardSession.compiledBank,
      );
      expect(disambig).not.toBeNull();
      expect(disambig!.isTop2Disambiguation).toBe(true);
      expect(disambig!.top2SplitScore).toBeGreaterThanOrEqual(0.3);
      expect(disambig!.expectedInfoGainMillibits).toBeGreaterThan(0);
      expect(axisById[disambig!.questionId]).not.toBe('SOMATIC_APPEARANCE');
    });

    it('preserves strict max-IG non-somatic corroboration on uncorroborated raw locks while keeping skip invariance and non-somatic exclusion', async () => {
      const axisById = axisLookup();
      const windowInput = {
        ...BASE_SYNTHETIC_INPUT,
        year: 1968,
        month: 5,
        day: 15,
        hour: 8,
        minute: 0,
        birthLocation: 'Sài Gòn',
        currentLocation: 'Đà Lạt, Lâm Đồng',
        birthTimeMode: 'TIME_WINDOW' as const,
        birthTimeWindow: 'SANG' as const,
      };
      const answers = [
        { questionId: 'RB-41P-01', optionId: 'S41_Q1_D' },
        { questionId: 'RB-41P-08', optionId: 'S41_Q8_B' },
      ];

      // Uncorroborated raw lock keeps strictly highest-IG non-somatic corroboration (RB-41P-04)
      const baseline = await callStep({ birthInput: windowInput, answers });
      expect(baseline.status).toBe('IN_PROGRESS');
      expect(baseline.isInconclusive).toBe(true);
      expect(baseline.nextQuestion?.id).toBe('RB-41P-04');
      expect(axisById[baseline.nextQuestion!.id]).not.toBe('SOMATIC_APPEARANCE');

      // Skipping RB-41P-04 moves cleanly to RB-41P-11 (next highest-IG non-somatic) with zero score drift
      const afterSkip = await callStep({
        birthInput: windowInput,
        answers,
        skippedQuestionIds: ['RB-41P-04'],
      });
      assertZeroScoreDrift(afterSkip, baseline);
      expect(afterSkip.status).toBe('IN_PROGRESS');
      expect(afterSkip.isInconclusive).toBe(true);
      expect(afterSkip.nextQuestion?.id).toBe('RB-41P-11');
      expect(axisById[afterSkip.nextQuestion!.id]).not.toBe('SOMATIC_APPEARANCE');

      // Skipping all remaining non-somatic 41P questions declines cleanly without ever falling back to SOMATIC_APPEARANCE
      const answeredIds = new Set(answers.map((a) => a.questionId));
      const allRemainingNonSomatic = getRectificationQuestions()
        .filter((q) => q.id.startsWith('RB-41P-') && !answeredIds.has(q.id) && axisById[q.id] !== 'SOMATIC_APPEARANCE')
        .map((q) => q.id);
      const exhausted = await callStep({
        birthInput: windowInput,
        answers,
        skippedQuestionIds: allRemainingNonSomatic,
      });
      expect(exhausted.nextQuestion).toBeNull();
      expect(exhausted.status).toBe('INVARIANT_INTERSECTION');
      expect(exhausted.isInconclusive).toBe(true);
      expect(exhausted.lockedShichenBranch ?? null).toBeNull();
    });
  });

  describe('(b) Never re-ask skipped questions (không hỏi lại) & zero score drift across multi-step sequences', () => {
    it('init -> skip Q1 -> answer Q2 -> skip Q3 -> add lifeEvents -> step never re-asks Q1/Q3 and keeps every scoring/status field bit-for-bit identical on skip', async () => {
      const axisById = axisLookup();

      // Step 0: /init (and baseline /step with answers: [])
      const initPayload = await callInit({ birthInput: BASE_SYNTHETIC_INPUT });
      const step0Baseline = await callStep({ birthInput: BASE_SYNTHETIC_INPUT, answers: [] });
      expect(initPayload.nextQuestion).not.toBeNull();
      expect(step0Baseline.nextQuestion).not.toBeNull();
      const q1Id = initPayload.nextQuestion!.id;
      expect(step0Baseline.nextQuestion!.id).toBe(q1Id);
      assertZeroScoreDrift(initPayload, step0Baseline);

      // Step 1: skip Q1 -> must ask a different non-somatic Q2 with ZERO drift from step0Baseline
      const afterSkipQ1 = await callStep({
        birthInput: BASE_SYNTHETIC_INPUT,
        answers: [],
        skippedQuestionIds: [q1Id],
      });
      assertZeroScoreDrift(afterSkipQ1, step0Baseline);
      expect(afterSkipQ1.nextQuestion).not.toBeNull();
      const q2 = afterSkipQ1.nextQuestion!;
      expect(q2.id).not.toBe(q1Id);
      expect(axisById[q2.id]).not.toBe('SOMATIC_APPEARANCE');

      // Step 2: answer Q2 truthfully for branch 4 (Thìn), keeping Q1 skipped
      const validated = toValidated();
      const { session, charts } = initServerRectificationSession(validated);
      const compiledQ2 = session.compiledBank.find((q) => q.id === q2.id)!;
      const opt2 = chooseTruthfulOption(compiledQ2, charts[4]!);
      const answers = [{ questionId: q2.id, optionId: opt2 }];

      const afterAnsQ2NoSkip = await callStep({
        birthInput: BASE_SYNTHETIC_INPUT,
        answers,
      });
      const afterAnsQ2WithSkipQ1 = await callStep({
        birthInput: BASE_SYNTHETIC_INPUT,
        answers,
        skippedQuestionIds: [q1Id],
      });
      // Skipping Q1 must NOT drift ANY score/status vs answering Q2 without skippedQuestionIds!
      assertZeroScoreDrift(afterAnsQ2WithSkipQ1, afterAnsQ2NoSkip);
      expect(afterAnsQ2WithSkipQ1.askedCount).toBe(1);
      expect(afterAnsQ2WithSkipQ1.nextQuestion).not.toBeNull();
      const q3Id = afterAnsQ2WithSkipQ1.nextQuestion!.id;
      expect(q3Id).not.toBe(q1Id);
      expect(q3Id).not.toBe(q2.id);
      expect(axisById[q3Id]).not.toBe('SOMATIC_APPEARANCE');

      // Step 3: skip Q3 as well (skipped = [Q1, Q3]) -> Q1 and Q3 NEVER re-appear, zero drift!
      const afterSkipQ3 = await callStep({
        birthInput: BASE_SYNTHETIC_INPUT,
        answers,
        skippedQuestionIds: [q1Id, q3Id],
      });
      assertZeroScoreDrift(afterSkipQ3, afterAnsQ2WithSkipQ1);
      expect(afterSkipQ3.nextQuestion).not.toBeNull();
      const q4Id = afterSkipQ3.nextQuestion!.id;
      expect([q1Id, q2.id, q3Id]).not.toContain(q4Id);
      expect(axisById[q4Id]).not.toBe('SOMATIC_APPEARANCE');

      // Step 4: add lifeEvents while keeping [Q1, Q3] skipped -> compare with same lifeEvents without skips!
      const lifeEvents = [
        { year: 2021, category: 'RELOCATION' },
        { year: 2019, category: 'CAREER_EXAM' },
      ];
      const withEventsNoSkip = await callStep({
        birthInput: BASE_SYNTHETIC_INPUT,
        answers,
        lifeEvents,
      });
      const withEventsSkipQ1Q3 = await callStep({
        birthInput: BASE_SYNTHETIC_INPUT,
        answers,
        lifeEvents,
        skippedQuestionIds: [q1Id, q3Id],
      });
      assertZeroScoreDrift(withEventsSkipQ1Q3, withEventsNoSkip);
      expect(withEventsSkipQ1Q3.nextQuestion).not.toBeNull();
      const q5Id = withEventsSkipQ1Q3.nextQuestion!.id;
      expect([q1Id, q2.id, q3Id]).not.toContain(q5Id);
      expect(axisById[q5Id]).not.toBe('SOMATIC_APPEARANCE');

      // Step 5: skip Q5 too -> still zero drift and none of [Q1, Q3, Q5] re-appear!
      const withEventsSkipQ1Q3Q5 = await callStep({
        birthInput: BASE_SYNTHETIC_INPUT,
        answers,
        lifeEvents,
        skippedQuestionIds: [q1Id, q3Id, q5Id],
      });
      assertZeroScoreDrift(withEventsSkipQ1Q3Q5, withEventsNoSkip);
      if (withEventsSkipQ1Q3Q5.nextQuestion) {
        expect([q1Id, q2.id, q3Id, q5Id]).not.toContain(withEventsSkipQ1Q3Q5.nextQuestion.id);
        expect(axisById[withEventsSkipQ1Q3Q5.nextQuestion.id]).not.toBe('SOMATIC_APPEARANCE');
      }
    });
  });

  describe('(c) Weak evidence never auto-locks (flat, low-gain, contradictory, all-skipped, 0-substantive)', () => {
    it('declines a flat/0-gain bank even when options omits skippedQuestionIds', () => {
      const validated = toValidated();
      const { session, charts } = initServerRectificationSession(validated);
      const q0 = session.compiledBank.find((q) => q.id === 'RB-2540-20')!;
      const flatQ = {
        ...q0,
        likelihoodMatrixMicro: Object.fromEntries(
          q0.options.map((o) => [o.id, Array(12).fill(100_000)]),
        ),
      };

      const payload = buildServerRectificationPayload(
        session.state,
        session.state.entropyMillibits,
        false,
        null,
        0,
        [flatQ],
        'UNKNOWN',
        false,
        { candidateCharts: charts, birthYear: validated.year },
      );
      expect(payload.nextQuestion).toBeNull();
      expect(payload.status).toBe('INVARIANT_INTERSECTION');
      expect(payload.isInconclusive).toBe(true);
      expect(payload.lockedShichenBranch ?? null).toBeNull();
    });

    it('never auto-locks when a flat non-NA answer is combined with lifeEvents and headToHeadChoice', () => {
      const validated = toValidated();
      const lifeEvents = [{ year: 2021, category: 'RELOCATION' as const }];
      const { session, charts, lifeEventTraces } = initServerRectificationSession(
        validated,
        undefined,
        undefined,
        { lifeEvents },
      );
      const q0 = session.compiledBank.find((q) => q.id === 'RB-2540-01')!;
      const flatQ = {
        ...q0,
        likelihoodMatrixMicro: Object.fromEntries(
          q0.options.map((o) => [o.id, Array(12).fill(100_000)]),
        ),
      };
      const flatBank = session.compiledBank.map((q) => (q.id === flatQ.id ? flatQ : q));
      const applied = applyServerRectificationAnswers(
        { ...session, compiledBank: flatBank },
        [{ questionId: flatQ.id, optionId: flatQ.options[0]!.id }],
      );
      expect(applied.ok).toBe(true);
      if (!applied.ok) return;

      for (const choice of ['A', 'B'] as const) {
        const h2h = applyHeadToHeadChoice(applied.state, charts, validated.year, choice);
        const payload = buildServerRectificationPayload(
          h2h.state,
          session.state.entropyMillibits,
          false,
          null,
          0,
          flatBank,
          'UNKNOWN',
          false,
          {
            candidateCharts: charts,
            birthYear: validated.year,
            extraTraces: [...lifeEventTraces, h2h.trace],
            headToHeadApplied: true,
          },
        );
        expect(payload.status).not.toBe('LOCKED');
        expect(payload.isInconclusive).toBe(true);
        expect(payload.lockedShichenBranch ?? null).toBeNull();
      }
    });

    it('never auto-locks on contradictory answers even when stacked with multiple lifeEvents and headToHeadChoice', async () => {
      const validated = toValidated();
      const lifeEvents = [
        { year: 2021, category: 'RELOCATION' },
        { year: 2019, category: 'CAREER_EXAM' },
        { year: 2023, category: 'RELATIONSHIP' },
      ];
      const { session } = initServerRectificationSession(validated, undefined, undefined, {
        lifeEvents: lifeEvents as ValidatedBirthInput extends never ? never : Array<{
          year: number;
          category: 'RELOCATION' | 'CAREER_EXAM' | 'RELATIONSHIP';
        }>,
      });

      const answers: Array<{ questionId: string; optionId: string }> = [];
      let current = await callStep({ birthInput: BASE_SYNTHETIC_INPUT, answers, lifeEvents });

      for (let i = 0; i < 4 && current.status === 'IN_PROGRESS' && current.nextQuestion; i++) {
        const q = session.compiledBank.find((item) => item.id === current.nextQuestion!.id)!;
        const topBranch = current.topBranchIndex;
        const nonNa = q.options.filter((o) => !o.id.endsWith('_NA'));
        let contradictoryOpt = nonNa[0]!.id;
        let lowestLk = Infinity;
        for (const opt of nonNa) {
          const row = (q.likelihoodMatrixMicro as Record<string, readonly number[]>)[opt.id]!;
          const lk = row[topBranch] ?? 0;
          if (lk < lowestLk) {
            lowestLk = lk;
            contradictoryOpt = opt.id;
          }
        }
        answers.push({ questionId: q.id, optionId: contradictoryOpt });
        current = await callStep({ birthInput: BASE_SYNTHETIC_INPUT, answers, lifeEvents });
        expect(current.status).not.toBe('LOCKED');

        for (const choice of ['A', 'B'] as const) {
          const stackedRes = await rectificationStepRoute.fetch(
            makePost('/api/rectification/step', {
              birthInput: BASE_SYNTHETIC_INPUT,
              answers,
              lifeEvents,
              headToHeadChoice: choice,
            }),
          );
          expect(stackedRes.status).toBe(400);
          const stackedErr = (await stackedRes.json()) as { error?: { code?: string } };
          expect(stackedErr.error?.code).toBe('INVALID_RECTIFICATION_ANSWER');
        }
      }
    });

    it('never auto-locks when all questions are skipped (0 answers or 1 contradictory answer + lifeEvents)', async () => {
      const allIds = getRectificationQuestions().map((q) => q.id);
      const lifeEvents = [
        { year: 2021, category: 'RELOCATION' },
        { year: 2019, category: 'CAREER_EXAM' },
      ];

      const allSkippedZero = await callStep({
        birthInput: BASE_SYNTHETIC_INPUT,
        answers: [],
        lifeEvents,
        skippedQuestionIds: allIds,
      });
      expect(allSkippedZero.status).toBe('INVARIANT_INTERSECTION');
      expect(allSkippedZero.nextQuestion).toBeNull();
      expect(allSkippedZero.isInconclusive).toBe(true);
      expect(allSkippedZero.lockedShichenBranch ?? null).toBeNull();

      const first = await callStep({
        birthInput: BASE_SYNTHETIC_INPUT,
        answers: [],
        lifeEvents,
      });
      const q0 = first.nextQuestion!;
      const naOpt = q0.options.find((o) => o.id.endsWith('_NA')) ?? q0.options[q0.options.length - 1]!;
      const stackedNaRes = await rectificationStepRoute.fetch(
        makePost('/api/rectification/step', {
          birthInput: BASE_SYNTHETIC_INPUT,
          answers: [{ questionId: q0.id, optionId: naOpt.id }],
          lifeEvents,
          headToHeadChoice: 'B',
          skippedQuestionIds: allIds.filter((id) => id !== q0.id),
        }),
      );
      expect(stackedNaRes.status).toBe(400);

      const allSkippedNa = await callStep({
        birthInput: BASE_SYNTHETIC_INPUT,
        answers: [{ questionId: q0.id, optionId: naOpt.id }],
        lifeEvents,
        skippedQuestionIds: allIds.filter((id) => id !== q0.id),
      });
      expect(allSkippedNa.status).toBe('INVARIANT_INTERSECTION');
      expect(allSkippedNa.nextQuestion).toBeNull();
      expect(allSkippedNa.isInconclusive).toBe(true);
      expect(allSkippedNa.lockedShichenBranch ?? null).toBeNull();
    });
  });
});
