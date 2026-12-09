import { beforeAll, describe, expect, it } from 'vitest';
import {
  answerQuestion,
  createRectificationSessionFromCharts,
  evalChartPredicate,
  selectNextQuestion,
} from 'sovana-solver';
import { ensureServerDataReady, getRectificationQuestions } from '../../api/_lib/data.js';
import {
  buildServerRectificationPayload,
  compile12CandidateChartsServer,
  initServerRectificationSession,
} from '../../api/_lib/rectification.js';
import type { ValidatedBirthInput } from '../../api/_lib/validation.js';

const CHI_LEAK_REGEX =
  /(?<![\p{L}\p{N}_])(Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi|Dương chi|Âm chi)(?![\p{L}\p{N}_])/u;

describe('Server 12-Chart Bayesian Rectification Convergence & Blindness Suite', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  it('compiles 12 real ChartIR candidates, converges to LOCKED across all 3 certainty modes, and leaks 0 Địa Chi', () => {
    const baseProfile: ValidatedBirthInput = {
      id: 'rect-test',
      fullName: 'Hồ Sơ Khảo Giờ',
      gender: 'male',
      year: 1994,
      month: 7,
      day: 19,
      hour: 15,
      minute: 20,
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
      birthLocation: 'Quận Hoàn Kiếm, Hà Nội',
      currentLocation: 'Quận 1, Hồ Chí Minh',
      activeSilo: 'nam-phai',
      targetYear: 2026,
      hourCertaintyMode: 'EXACT_TIME',
      birthTimeWindow: 'CHIEU',
      hospitalVerifiedHour: false,
      lockedShichenBranch: null,
      careerCategory: 'finance_business',
    };

    const candidateCharts = compile12CandidateChartsServer(baseProfile);
    expect(candidateCharts).toHaveLength(12);
    expect(candidateCharts.map((c) => c.temporal.trueSolarTime.shichenBranch)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]);

    const modes: Array<{
      mode: 'EXACT_TIME' | 'TIME_WINDOW' | 'UNKNOWN';
      maxSteps: number;
      targetBranch: number;
    }> = [
      { mode: 'EXACT_TIME', maxSteps: 5, targetBranch: 8 },
      { mode: 'TIME_WINDOW', maxSteps: 5, targetBranch: 8 },
      { mode: 'UNKNOWN', maxSteps: 6, targetBranch: 5 },
    ];

    for (const tc of modes) {
      const prof: ValidatedBirthInput = {
        ...baseProfile,
        hourCertaintyMode: tc.mode,
        birthTimeWindow: 'CHIEU',
      };
      const targetChart = candidateCharts[tc.targetBranch]!;
      const { session } = initServerRectificationSession(prof, candidateCharts);
      let state = session.state;

      let guard = 0;
      while (state.status === 'ACTIVE' && guard < tc.maxSteps) {
        const vm = buildServerRectificationPayload(
          state,
          session.state.entropyMillibits,
          false,
          null,
          targetChart.temporal.trueSolarTime.shichenBranch,
          session.compiledBank,
          tc.mode,
        );
        const nextQ = vm.nextQuestion;
        expect(nextQ).not.toBeNull();

        expect(CHI_LEAK_REGEX.test(nextQ!.promptVi)).toBe(false);
        for (const opt of nextQ!.options) {
          expect(CHI_LEAK_REGEX.test(opt.labelVi)).toBe(false);
        }

        const compiledQ = session.compiledBank.find((q) => q.id === nextQ!.id)!;
        const preds = compiledQ.chartPredicates ?? {};
        let chosenOptId = nextQ!.options.find((o) => !o.id.endsWith('_NA'))?.id ?? nextQ!.options[0]!.id;
        let matchedNonOther = false;
        for (const opt of nextQ!.options) {
          const pred = preds[opt.id];
          if (pred && pred.op !== 'otherwise' && evalChartPredicate(pred, targetChart)) {
            chosenOptId = opt.id;
            matchedNonOther = true;
            break;
          }
        }
        if (!matchedNonOther) {
          const otherwiseOpt = nextQ!.options.find((o) => preds[o.id]?.op === 'otherwise');
          if (otherwiseOpt) chosenOptId = otherwiseOpt.id;
        }

        state = answerQuestion(state, nextQ!.id, chosenOptId, session.compiledBank);
        guard++;
      }

      expect(state.status).toBe('LOCKED');
      expect(state.lockedShichenBranch).toBe(tc.targetBranch);
      expect(state.answers.length).toBeLessThanOrEqual(tc.maxSteps);
    }

    // Verify INVARIANT_INTERSECTION when answering "Không rõ / Không chắc" repeatedly
    const unknownProf: ValidatedBirthInput = { ...baseProfile, hourCertaintyMode: 'UNKNOWN' };
    const { session: invSession } = initServerRectificationSession(unknownProf, candidateCharts);
    let invState = invSession.state;
    for (let i = 0; i < 6 && invState.status === 'ACTIVE'; i++) {
      const sel = selectNextQuestion(invState, invSession.compiledBank);
      if (!sel) break;
      const lastOpt = sel.question.options[sel.question.options.length - 1]!;
      invState = answerQuestion(invState, sel.question.id, lastOpt.id, invSession.compiledBank);
    }
    expect(invState.status).toBe('INVARIANT_INTERSECTION');
  });

  it('stratifies rectification questions cleanly across <25, 25-40, >40 cohorts with distinct first questions and 0 Địa Chi leaks', () => {
    const cohortCases = [
      { year: 2014, expectedPrefix: 'RB-U18-' },
      { year: 2006, expectedPrefix: 'RB-1824-' },
      { year: 1995, expectedPrefix: 'RB-2540-' },
      { year: 1975, expectedPrefix: 'RB-41P-' },
    ];
    const firstQuestionIds = new Set<string>();

    for (const tc of cohortCases) {
      const prof: ValidatedBirthInput = {
        id: `cohort-${tc.year}`,
        fullName: `Hồ Sơ ${tc.year}`,
        gender: 'male',
        year: tc.year,
        month: 8,
        day: 31,
        hour: 1,
        minute: 45,
        calendarMode: 'VN_HISTORICAL',
        leapMonthPolicy: 'keep',
        lateZiPolicy: 'next-day',
        birthLocation: 'Thái Bình',
        currentLocation: 'Hà Nội',
        activeSilo: 'nam-phai',
        targetYear: 2026,
        hourCertaintyMode: 'UNKNOWN',
        birthTimeWindow: 'SANG',
        hospitalVerifiedHour: false,
        lockedShichenBranch: null,
        careerCategory: null,
      };
      const candidateCharts = compile12CandidateChartsServer(prof);
      const { session } = initServerRectificationSession(prof, candidateCharts);
      const payload = buildServerRectificationPayload(
        session.state,
        session.state.entropyMillibits,
        false,
        null,
        0,
        session.compiledBank,
        'UNKNOWN',
        true,
      );

      expect(payload.nextQuestion).not.toBeNull();
      expect(payload.nextQuestion!.id.startsWith(tc.expectedPrefix)).toBe(true);
      firstQuestionIds.add(payload.nextQuestion!.id);

      const initQuestions = payload.questions ?? [];
      expect(initQuestions.length).toBeGreaterThanOrEqual(1);
      for (const q of [payload.nextQuestion!, ...initQuestions]) {
        expect(q.id.startsWith(tc.expectedPrefix), `Cross-cohort leak ${q.id} for year ${tc.year}`).toBe(true);
        expect(CHI_LEAK_REGEX.test(q.promptVi)).toBe(false);
        for (const opt of q.options) {
          expect(CHI_LEAK_REGEX.test(opt.labelVi)).toBe(false);
        }
      }
    }

    expect(firstQuestionIds.size).toBe(4);
  });

  it('T1a: enforces ZERO shichen_in predicates across all 96 questions, 4 balanced Classical Axes, and strictly branch-uniform placeholder matrices', () => {
    const questions = getRectificationQuestions() as ReadonlyArray<
      (ReturnType<typeof getRectificationQuestions>[number]) & { axis?: string }
    >;
    expect(questions).toHaveLength(96);

    const containsShichen = (node: unknown): boolean => {
      if (!node || typeof node !== 'object') return false;
      const n = node as { op?: string; args?: unknown[] };
      if (n.op === 'shichen_in') return true;
      if (Array.isArray(n.args)) return n.args.some(containsShichen);
      return false;
    };

    const axisCounts: Record<string, number> = {};
    let shichenQuestionCount = 0;
    for (const q of questions) {
      const preds = q.chartPredicates ?? {};
      const hasShichen = Object.values(preds).some((p) => containsShichen(p));
      if (hasShichen) shichenQuestionCount += 1;

      expect(q.axis).toBeDefined();
      axisCounts[q.axis!] = (axisCounts[q.axis!] ?? 0) + 1;

      // Placeholder matrix must be branch-uniform (zero static fake bias)
      for (const opt of q.options) {
        const row = (q.likelihoodMatrixMicro as Record<string, readonly number[]>)[opt.id]!;
        expect(row).toHaveLength(12);
        for (let b = 1; b < 12; b++) {
          expect(row[b]).toBe(row[0]);
        }
      }
    }

    expect(shichenQuestionCount).toBe(0);
    expect(axisCounts).toEqual({
      PERSONALITY_SHADOW: 24,
      KINSHIP_ORIGIN: 24,
      SOMATIC_APPEARANCE: 24,
      RETRODICTIVE_EVENTS: 24,
    });
  });

  it('T1b: truthful-user 100% ChartIR rectification boosts true branch on Steps 1-3 and locks cleanly across all 4 cohorts', () => {
    const cohorts = [
      { name: 'U18', year: 2014 },
      { name: '18_24', year: 2006 },
      { name: '25_40', year: 1995 },
      { name: '41_PLUS', year: 1975 },
    ];
    const testBranches = [0, 2, 4, 6, 7, 10, 11];

    const step1Ids = new Set<string>();
    for (const cohort of cohorts) {
      const prof: ValidatedBirthInput = {
        id: `truthful-${cohort.name}`,
        fullName: `Hồ Sơ ${cohort.name}`,
        gender: 'male',
        year: cohort.year,
        month: 6,
        day: 15,
        hour: 8,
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
      };
      const candidateCharts = compile12CandidateChartsServer(prof);
      const { session } = initServerRectificationSession(prof, candidateCharts);
      const step1 = selectNextQuestion(session.state, session.compiledBank);
      expect(step1).not.toBeNull();
      step1Ids.add(step1!.questionId);

      for (const trueBranch of testBranches) {
        const targetChart = candidateCharts[trueBranch]!;
        let state = session.state;

        for (let step = 1; step <= 6 && state.status === 'ACTIVE'; step++) {
          const sel = selectNextQuestion(state, session.compiledBank);
          expect(sel).not.toBeNull();
          const q = sel!.question;
          const preds = q.chartPredicates ?? {};

          let chosenOptId: string | null = null;
          for (const opt of q.options) {
            if (opt.id.endsWith('_NA')) continue;
            const pred = preds[opt.id];
            if (pred && pred.op !== 'otherwise' && evalChartPredicate(pred, targetChart)) {
              chosenOptId = opt.id;
              break;
            }
          }
          if (!chosenOptId) {
            chosenOptId =
              q.options.find((o) => preds[o.id]?.op === 'otherwise')?.id ??
              q.options[q.options.length - 1]!.id;
          }

          const beforeProb = state.candidates.find((c) => c.shichenBranch === trueBranch)!.probMicro;
          state = answerQuestion(state, q.id, chosenOptId!, session.compiledBank);
          const afterProb = state.candidates.find((c) => c.shichenBranch === trueBranch)!.probMicro;

          expect(
            afterProb,
            `${cohort.name} branch=${trueBranch} step=${step} ${q.id}:${chosenOptId} penalized true branch`,
          ).toBeGreaterThanOrEqual(beforeProb);
        }

        expect(state.status, `${cohort.name} branch=${trueBranch}`).toBe('LOCKED');
        expect(state.lockedShichenBranch).toBe(trueBranch);
        expect(state.answers.length).toBeLessThanOrEqual(6);
      }
    }
    expect(step1Ids.size).toBe(4);
  });

  it('T2: clamps out-of-range ages [0, 120] in solver and server init (year 1900/1905 -> RB-41P, zero RB-U18 leaks)', () => {
    const questionBank = getRectificationQuestions();
    const baseProf: ValidatedBirthInput = {
      id: 'age-clamp-test',
      fullName: 'Hồ Sơ Bách Niên',
      gender: 'female',
      year: 1900,
      month: 5,
      day: 10,
      hour: 9,
      minute: 0,
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
      birthLocation: 'Hà Nội',
      currentLocation: 'Hà Nội',
      activeSilo: 'nam-phai',
      targetYear: 2026,
      hourCertaintyMode: 'UNKNOWN',
      birthTimeWindow: 'SANG',
      hospitalVerifiedHour: false,
      lockedShichenBranch: null,
      careerCategory: null,
    };
    const charts = compile12CandidateChartsServer(baseProf);

    const ages = [-5, -1, 0, 17, 18, 24, 25, 40, 41, 120, 121, 126, 200];
    for (const userAge of ages) {
      const sess = createRectificationSessionFromCharts(charts, {
        mode: 'UNKNOWN',
        userAge,
        questionBank,
      });
      const sel = selectNextQuestion(sess.state, sess.compiledBank);
      expect(sel, `selectNextQuestion null for userAge=${userAge}`).not.toBeNull();
      if (userAge <= 17) {
        expect(sel!.questionId.startsWith('RB-U18-')).toBe(true);
      } else if (userAge >= 41) {
        expect(sel!.questionId.startsWith('RB-41P-')).toBe(true);
      }
    }

    for (const year of [1900, 1905]) {
      const prof = { ...baseProf, year };
      const { session } = initServerRectificationSession(prof);
      const payload = buildServerRectificationPayload(
        session.state,
        session.state.entropyMillibits,
        false,
        null,
        0,
        session.compiledBank,
        'UNKNOWN',
        true,
      );
      expect(payload.nextQuestion).not.toBeNull();
      expect(payload.nextQuestion!.id.startsWith('RB-41P-')).toBe(true);
      expect(payload.questions && payload.questions.length).toBeGreaterThanOrEqual(1);
      for (const q of payload.questions ?? []) {
        expect(q.id.startsWith('RB-41P-'), `Unexpected non-41P leak ${q.id} for year ${year}`).toBe(true);
      }
    }
  });
});
