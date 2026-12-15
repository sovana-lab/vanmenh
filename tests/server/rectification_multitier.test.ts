import { beforeAll, describe, expect, it } from 'vitest';
import {
  answerQuestion,
  createInitialRectificationState,
  evalChartPredicate,
  type RectificationQuestion,
} from 'sovana-solver';
import type { ChartIR } from 'sovana-kernel';
import { ensureServerDataReady, getRectificationQuestions } from '../../api/_lib/data.js';
import {
  buildServerRectificationPayload,
  compile12CandidateChartsServer,
  initServerRectificationSession,
  selectNextQuestionWithDisambiguation,
} from '../../api/_lib/rectification.js';
import type { ValidatedBirthInput } from '../../api/_lib/validation.js';

const CIRCADIAN_BAN_REGEX =
  /(sinh buổi nào|khung giờ nào|giờ chào đời|giờ bạn chào đời|nửa đầu ngày|nửa sau ngày|ánh sáng ngoài trời|1h–3h|3h–5h|5h–7h|7h–9h|9h–11h|19h–21h|21h–23h)/iu;

const FOUR_AXIS_LABELS = new Set([
  'Tính cách & Điểm yếu cốt lõi',
  'Gia cảnh & Lục thân',
  'Hình tướng & Thể chất',
  'Tiền nghiệm biến cố',
]);

function makeBirthInput(overrides: Partial<ValidatedBirthInput> = {}): ValidatedBirthInput {
  return {
    id: 'multitier-rect-test',
    fullName: 'Hồ Sơ Kiểm Chứng Đa Tầng',
    gender: 'male',
    year: 1994,
    month: 7,
    day: 19,
    hour: 12,
    minute: 0,
    calendarMode: 'VN_HISTORICAL',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'civil',
    birthLocation: 'Hà Nội',
    currentLocation: 'Hà Nội',
    activeSilo: 'nam-phai',
    targetYear: 2026,
    hourCertaintyMode: 'UNKNOWN',
    birthTimeWindow: 'SANG',
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
    careerCategory: 'engineering_tech',
    ...overrides,
  };
}

function chooseTruthfulOptionForChart(q: RectificationQuestion, targetChart: ChartIR): string {
  const preds = q.chartPredicates ?? {};
  let otherwiseOptId: string | null = null;
  let naOptId: string | null = null;
  for (const opt of q.options) {
    if (opt.id.endsWith('_NA')) {
      naOptId = opt.id;
      continue;
    }
    const pred = preds[opt.id];
    if (!pred) continue;
    if (pred.op === 'otherwise') {
      otherwiseOptId = opt.id;
    } else if (evalChartPredicate(pred, targetChart)) {
      return opt.id;
    }
  }
  return otherwiseOptId ?? naOptId ?? q.options[0]!.id;
}

function runTruthfulSession(
  profile: ValidatedBirthInput,
  trueBranch: number,
  options?: { candidateWindowBranches?: readonly number[]; maxSteps?: number },
) {
  const charts = compile12CandidateChartsServer(profile);
  const targetChart = charts[trueBranch]!;
  const maxSteps = options?.maxSteps ?? 6;
  const { session } = initServerRectificationSession(profile, charts, undefined, {
    candidateWindowBranches: options?.candidateWindowBranches,
    maxQuestions: maxSteps,
  });

  let state = session.state;
  const initialEntropy = state.entropyMillibits;
  const askedQuestions: Array<{ id: string; promptVi: string; categoryLabelVi: string }> = [];
  let disambiguationTriggered = false;

  for (let step = 0; step < maxSteps && state.status === 'ACTIVE'; step++) {
    const payload = buildServerRectificationPayload(
      state,
      initialEntropy,
      false,
      null,
      trueBranch,
      session.compiledBank,
      profile.hourCertaintyMode,
    );
    if (payload.disambiguationActive) {
      disambiguationTriggered = true;
    }
    const nextQ = payload.nextQuestion;
    if (!nextQ) break;

    askedQuestions.push({
      id: nextQ.id,
      promptVi: nextQ.promptVi,
      categoryLabelVi: nextQ.categoryLabelVi,
    });

    const compiledQ = session.compiledBank.find((q) => q.id === nextQ.id)!;
    const chosenOptId = chooseTruthfulOptionForChart(compiledQ, targetChart);
    state = answerQuestion(state, nextQ.id, chosenOptId, session.compiledBank);
  }

  const finalPayload = buildServerRectificationPayload(
    state,
    initialEntropy,
    false,
    null,
    trueBranch,
    session.compiledBank,
    profile.hourCertaintyMode,
  );

  return { state, finalPayload, askedQuestions, disambiguationTriggered, charts, session };
}

describe('Multi-Tier Birth Hour Rectification Testbench (100% ChartIR-Driven, 0% Circadian)', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  it('Bank CI Invariant: 96 questions, 0 shichen_in predicates, 0 circadian prose, 4 balanced Classical Axes', () => {
    const bank = getRectificationQuestions() as ReadonlyArray<
      RectificationQuestion & { axis?: string }
    >;
    expect(bank).toHaveLength(96);

    const axisCounts: Record<string, number> = {};
    const containsShichen = (node: unknown): boolean => {
      if (!node || typeof node !== 'object') return false;
      const n = node as { op?: string; args?: unknown[] };
      if (n.op === 'shichen_in') return true;
      if (Array.isArray(n.args)) return n.args.some(containsShichen);
      return false;
    };

    for (const q of bank) {
      expect(CIRCADIAN_BAN_REGEX.test(q.promptVi), `Circadian prompt in ${q.id}`).toBe(false);
      for (const opt of q.options) {
        expect(CIRCADIAN_BAN_REGEX.test(opt.labelVi), `Circadian option in ${q.id}:${opt.id}`).toBe(
          false,
        );
      }
      const preds = q.chartPredicates ?? {};
      for (const pred of Object.values(preds)) {
        expect(containsShichen(pred), `shichen_in leaked in ${q.id}`).toBe(false);
      }
      expect(q.axis).toBeDefined();
      axisCounts[q.axis!] = (axisCounts[q.axis!] ?? 0) + 1;
    }

    expect(axisCounts).toEqual({
      PERSONALITY_SHADOW: 24,
      KINSHIP_ORIGIN: 24,
      SOMATIC_APPEARANCE: 24,
      RETRODICTIVE_EVENTS: 24,
    });
  });

  it('Tier 1 (Easy): Distinct chart archetypes across all 4 age cohorts converge to true hour in <= 6 questions with 4-axis labels & evidenceTrace', () => {
    const cases = [
      { label: 'U18 (2014-06-15, branch 3 Mão)', year: 2014, month: 6, day: 15, branch: 3 },
      { label: '18_24 (2005-09-10, branch 8 Thân)', year: 2005, month: 9, day: 10, branch: 8 },
      { label: '25_40 (1994-07-19, branch 5 Tỵ)', year: 1994, month: 7, day: 19, branch: 5 },
      { label: '41_PLUS (1975-03-22, branch 10 Tuất)', year: 1975, month: 3, day: 22, branch: 10 },
    ];

    for (const tc of cases) {
      const profile = makeBirthInput({
        year: tc.year,
        month: tc.month,
        day: tc.day,
        hourCertaintyMode: 'UNKNOWN',
      });
      const { finalPayload, askedQuestions } = runTruthfulSession(profile, tc.branch);

      expect(finalPayload.status, tc.label).toBe('LOCKED');
      expect(finalPayload.topBranchIndex, tc.label).toBe(tc.branch);
      expect(finalPayload.isInconclusive, tc.label).toBe(false);
      expect(finalPayload.askedCount, tc.label).toBeLessThanOrEqual(6);
      expect(finalPayload.evidenceTrace).toHaveLength(finalPayload.askedCount);

      for (const q of askedQuestions) {
        expect(FOUR_AXIS_LABELS.has(q.categoryLabelVi), `Unexpected label ${q.categoryLabelVi}`).toBe(
          true,
        );
        expect(CIRCADIAN_BAN_REGEX.test(q.promptVi)).toBe(false);
      }

      for (const tr of finalPayload.evidenceTrace) {
        expect(tr.reasonVi.length).toBeGreaterThan(10);
        expect(tr.favoredBranches.length).toBeGreaterThan(0);
      }
    }
  });

  it('Tier 2 (Medium — Synthetic Case 18/3/2005, giờ Tý branch 0): 0 circadian questions asked, truthful answers converge to giờ Tý (branch 0), NOT giờ Hợi (branch 11)', () => {
    const syntheticNightProfile = makeBirthInput({
      id: 'synthetic-2005-03-18-ty',
      fullName: 'Hồ Sơ Mẫu Tổng Hợp 18/3/2005',
      gender: 'male',
      year: 2005,
      month: 3,
      day: 18,
      hour: 0,
      minute: 30,
      birthLocation: 'Hà Nội',
      hourCertaintyMode: 'UNKNOWN',
    });

    const { finalPayload, askedQuestions } = runTruthfulSession(syntheticNightProfile, 0);

    // Zero circadian / shichen questions asked
    expect(askedQuestions.length).toBeGreaterThanOrEqual(2);
    expect(askedQuestions.length).toBeLessThanOrEqual(6);
    for (const q of askedQuestions) {
      expect(CIRCADIAN_BAN_REGEX.test(q.promptVi)).toBe(false);
      expect(FOUR_AXIS_LABELS.has(q.categoryLabelVi)).toBe(true);
    }

    // Must converge to Giờ Tý (branch 0), NOT Giờ Hợi (branch 11)!
    expect(finalPayload.status).toBe('LOCKED');
    expect(finalPayload.topBranchIndex).toBe(0);
    expect(finalPayload.topBranch).toBe(0);
    expect(finalPayload.topBranchIndex).not.toBe(11);
    expect(finalPayload.isInconclusive).toBe(false);
    expect(finalPayload.topProbabilityPct).toBeGreaterThanOrEqual(80);
    expect(finalPayload.evidenceTrace.length).toBe(finalPayload.askedCount);
    expect(finalPayload.evidenceTrace.some((e) => e.favoredBranches.includes('Giờ Tý'))).toBe(true);

    // Also verify optional candidateWindowBranches prior narrowing (e.g. user remembers night [11, 0, 1])
    const narrowed = runTruthfulSession(syntheticNightProfile, 0, {
      candidateWindowBranches: [11, 0, 1],
    });
    expect(narrowed.finalPayload.status).toBe('LOCKED');
    expect(narrowed.finalPayload.topBranchIndex).toBe(0);
    expect(narrowed.finalPayload.askedCount).toBeLessThanOrEqual(finalPayload.askedCount);
  });

  it('Tier 3 (Hard): Adjacent hours & Vô Chính Diệu charts trigger Top-2 Disambiguation and separate cleanly', () => {
    const syntheticHardProfile = makeBirthInput({
      year: 2005,
      month: 3,
      day: 18,
      hourCertaintyMode: 'UNKNOWN',
    });
    const charts = compile12CandidateChartsServer(syntheticHardProfile);

    // Verify 2005-03-18 has real Vô Chính Diệu branches
    const vcdBranches = charts
      .filter((c) => {
        const menh = c.ziweiNamPhai.palaces[c.ziweiNamPhai.menhBranch];
        return Boolean(menh?.voChinhDieu);
      })
      .map((c) => c.temporal.trueSolarTime.shichenBranch);
    expect(vcdBranches.length).toBeGreaterThanOrEqual(2);

    // Every adjacent pair (0 vs 1) and VCD branches must converge cleanly to their exact true branch
    for (const branch of [0, 1, ...vcdBranches]) {
      const { finalPayload } = runTruthfulSession(syntheticHardProfile, branch);
      expect(finalPayload.status, `2005-03-18 branch ${branch}`).toBe('LOCKED');
      expect(finalPayload.topBranchIndex, `2005-03-18 branch ${branch}`).toBe(branch);
      expect(finalPayload.isInconclusive, `2005-03-18 branch ${branch}`).toBe(false);
    }

    // Directly test Top-2 Disambiguation when top1 (branch 0 Tý) and top2 (branch 1 Sửu) are neck-and-neck (ratio < 2.0)
    const { session } = initServerRectificationSession(syntheticHardProfile, charts);
    const closeWeights = new Array(12).fill(5);
    closeWeights[0] = 480; // Tý
    closeWeights[1] = 420; // Sửu (ratio = 1.14 < 2.0)
    const neckAndNeckState = {
      ...createInitialRectificationState({
        candidateBranches: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
        priorWeights: closeWeights,
        maxQuestions: 6,
        userAge: 22,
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

    const sel = selectNextQuestionWithDisambiguation(neckAndNeckState, session.compiledBank);
    expect(sel).not.toBeNull();
    expect(sel!.isTop2Disambiguation).toBe(true);
    expect(sel!.top2SplitScore).toBeGreaterThanOrEqual(0.3);

    // Answering that surgical tie-breaker for branch 0 must cleanly separate branch 0 over branch 1
    const optForB0 = chooseTruthfulOptionForChart(sel!.question, charts[0]!);
    const afterState = answerQuestion(neckAndNeckState, sel!.questionId, optForB0, session.compiledBank);
    const p0 = afterState.candidates.find((c) => c.shichenBranch === 0)!.probMicro;
    const p1 = afterState.candidates.find((c) => c.shichenBranch === 1)!.probMicro;
    expect(p0).toBeGreaterThan(p1 * 2);
  });

  it('Tier 4 (Adversarial / Inconclusive): All-NA and contradictory answers keep status !== LOCKED and isInconclusive === true (zero fake confidence)', () => {
    const profile = makeBirthInput({
      year: 2005,
      month: 3,
      day: 18,
      hourCertaintyMode: 'UNKNOWN',
    });
    const charts = compile12CandidateChartsServer(profile);

    // Case 4A: All-NA answers
    {
      const { session } = initServerRectificationSession(profile, charts);
      let state = session.state;
      const initH = state.entropyMillibits;

      for (let step = 0; step < 6 && state.status === 'ACTIVE'; step++) {
        const payload = buildServerRectificationPayload(
          state,
          initH,
          false,
          null,
          0,
          session.compiledBank,
          'UNKNOWN',
        );
        const nextQ = payload.nextQuestion!;
        const naOpt = nextQ.options.find((o) => o.id.endsWith('_NA')) ?? nextQ.options[nextQ.options.length - 1]!;
        state = answerQuestion(state, nextQ.id, naOpt.id, session.compiledBank);
      }

      const finalPayload = buildServerRectificationPayload(
        state,
        initH,
        false,
        null,
        0,
        session.compiledBank,
        'UNKNOWN',
      );
      expect(finalPayload.status).not.toBe('LOCKED');
      expect(finalPayload.status).toBe('INVARIANT_INTERSECTION');
      expect(finalPayload.isInconclusive).toBe(true);
      expect(finalPayload.topProbabilityPct).toBeLessThan(20);
      expect(finalPayload.evidenceTrace).toHaveLength(6);
      for (const tr of finalPayload.evidenceTrace) {
        expect(tr.favoredBranches).toEqual([]);
      }
    }

    // Case 4B: Adversarial contradictory answers (each step contradicts the current top candidate)
    {
      const { session } = initServerRectificationSession(profile, charts);
      let state = session.state;
      const initH = state.entropyMillibits;

      for (let step = 0; step < 6 && state.status === 'ACTIVE'; step++) {
        const payload = buildServerRectificationPayload(
          state,
          initH,
          false,
          null,
          0,
          session.compiledBank,
          'UNKNOWN',
        );
        const nextQ = payload.nextQuestion!;
        const compiledQ = session.compiledBank.find((q) => q.id === nextQ.id)!;
        const currentTopBranch = payload.topBranchIndex;
        // Pick a non-NA option that explicitly contradicts the current leading branch
        const nonNaOpts = compiledQ.options.filter((o) => !o.id.endsWith('_NA'));
        let contradictoryOptId = nonNaOpts[0]!.id;
        let lowestLk = Infinity;
        for (const opt of nonNaOpts) {
          const row = (compiledQ.likelihoodMatrixMicro as Record<string, readonly number[]>)[opt.id]!;
          const lk = row[currentTopBranch] ?? 0;
          if (lk < lowestLk) {
            lowestLk = lk;
            contradictoryOptId = opt.id;
          }
        }
        state = answerQuestion(state, nextQ.id, contradictoryOptId, session.compiledBank);
      }

      const finalPayload = buildServerRectificationPayload(
        state,
        initH,
        false,
        null,
        0,
        session.compiledBank,
        'UNKNOWN',
      );
      expect(finalPayload.status).not.toBe('LOCKED');
      expect(finalPayload.isInconclusive).toBe(true);
    }
  });
});
