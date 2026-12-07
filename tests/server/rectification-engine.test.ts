import { beforeAll, describe, expect, it } from 'vitest';
import {
  answerQuestion,
  createRectificationSessionFromCharts,
  evalChartPredicate,
  selectNextQuestion,
} from '@sovana/solver';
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

  it('T1a: validates every shichen_in question across all 96 questions has circularly contiguous arcs (or exact opposite-meridian pair) matching explicit clock hours', () => {
    const questions = getRectificationQuestions();
    expect(questions).toHaveLength(96);

    const isCircularlyContiguous = (branches: readonly number[]): boolean => {
      const uniq = Array.from(new Set(branches));
      if (uniq.length !== branches.length || uniq.length === 0) return false;
      if (uniq.length === 12) return true;
      const set = new Set(uniq);
      let starts = 0;
      for (const b of uniq) {
        if (!set.has((b + 11) % 12)) starts += 1;
      }
      return starts === 1;
    };
    const hourToBranch = (h: number): number => Math.floor(((((h % 24) + 24) % 24 + 1) % 24) / 2);
    const rangeRe =
      /(\d{1,2})h(?::?(\d{2}))?(?:\s*(?:sáng|trưa|chiều|tối|đêm|khuya))?\s*(?:[–-]|đến|tới)\s*(?:trước\s+|sau\s+|khoảng\s+|tầm\s+)?(\d{1,2})h(?::?(\d{2}))?/gi;

    let shichenQuestionCount = 0;
    for (const q of questions) {
      const preds = q.chartPredicates ?? {};
      const values = Object.values(preds);
      const isShichenQ = values.some((p) => p.op === 'shichen_in');
      if (!isShichenQ) continue;
      shichenQuestionCount += 1;

      const shichenBranchesList: number[][] = [];
      let otherwiseCount = 0;
      for (const opt of q.options) {
        if (opt.id.endsWith('_NA')) continue;
        const pred = preds[opt.id];
        expect(pred, `Missing pred for ${q.id}:${opt.id}`).toBeDefined();
        if (pred!.op === 'otherwise') {
          otherwiseCount += 1;
          continue;
        }
        expect(pred!.op, `${q.id}:${opt.id} op`).toBe('shichen_in');
        const branches = (pred as { op: 'shichen_in'; branches: readonly number[] }).branches;
        expect(
          isCircularlyContiguous(branches),
          `Non-contiguous shichen_in in ${q.id}:${opt.id}: [${branches.join(',')}]`,
        ).toBe(true);
        shichenBranchesList.push([...branches]);

        const bSet = new Set(branches);
        for (const m of opt.labelVi.matchAll(rangeRe)) {
          const start = Number(m[1]) + (m[2] ? Number(m[2]) / 60 : 0);
          let end = Number(m[3]) + (m[4] ? Number(m[4]) / 60 : 0);
          if (end <= start) end += 24;
          const mid = (start + end) / 2;
          expect(
            bSet.has(hourToBranch(mid)),
            `${q.id}:${opt.id} midpoint ${mid % 24}h (branch ${hourToBranch(mid)}) outside [${branches.join(',')}]`,
          ).toBe(true);
        }
      }

      if (otherwiseCount === 0) {
        const covered = new Set(shichenBranchesList.flat());
        expect(covered.size, `${q.id} exhaustive coverage`).toBe(12);
      } else {
        expect(otherwiseCount).toBe(1);
        expect(shichenBranchesList).toHaveLength(2);
        expect(shichenBranchesList[0]).toHaveLength(1);
        expect(shichenBranchesList[1]).toHaveLength(1);
        expect((shichenBranchesList[0]![0]! + 6) % 12).toBe(shichenBranchesList[1]![0]!);
      }
    }
    expect(shichenQuestionCount).toBe(40);
  });

  it('T1b: truthful-user Vietnamese clock-time rectification boosts true branch on Steps 1-3 and locks cleanly across all 4 cohorts', () => {
    const cohorts = [
      { name: 'U18', year: 2014 },
      { name: '18_24', year: 2006 },
      { name: '25_40', year: 1995 },
      { name: '41_PLUS', year: 1975 },
    ];
    // Includes Auditor Iter 1 counterexamples: 1995 08:00 (branch 4), U18 12:00 (branch 6), 41P 20:00 (branch 10)
    const clockCases = [
      { branch: 0, hour: 0 },
      { branch: 2, hour: 4 },
      { branch: 4, hour: 8 },
      { branch: 6, hour: 12 },
      { branch: 7, hour: 14 },
      { branch: 10, hour: 20 },
      { branch: 11, hour: 22 },
    ];

    const rangeRe =
      /(\d{1,2})h(?::?(\d{2}))?(?:\s*(?:sáng|trưa|chiều|tối|đêm|khuya))?\s*(?:[–-]|đến|tới)\s*(?:trước\s+|sau\s+|khoảng\s+|tầm\s+)?(\d{1,2})h(?::?(\d{2}))?/gi;

    const hourInRange = (hour: number, start: number, endRaw: number): boolean => {
      const end = endRaw <= start ? endRaw + 24 : endRaw;
      const h1 = hour;
      const h2 = hour + 24;
      return (h1 >= start && h1 < end) || (h2 >= start && h2 < end);
    };

    // Independent semantic matcher reading ONLY Vietnamese option labelVi (never likelihoodMatrixMicro or chartPredicates)
    const chooseOptionFromVietnameseClockText = (
      options: ReadonlyArray<{ id: string; labelVi: string }>,
      hour: number,
    ): string | null => {
      const nonNa = options.filter((o) => !o.id.endsWith('_NA'));
      const nonOther = nonNa.filter((o) => !o.id.endsWith('_OTH'));
      const otherOpt = nonNa.find((o) => o.id.endsWith('_OTH'));

      // 1. Explicit numeric clock-hour ranges in Vietnamese prose
      let sawNumericRange = false;
      for (const opt of nonOther) {
        for (const m of opt.labelVi.matchAll(rangeRe)) {
          sawNumericRange = true;
          const start = Number(m[1]) + (m[2] ? Number(m[2]) / 60 : 0);
          const end = Number(m[3]) + (m[4] ? Number(m[4]) / 60 : 0);
          if (hourInRange(hour, start, end)) return opt.id;
        }
      }
      if (sawNumericRange && otherOpt) return otherOpt.id;

      // 2. Coarse Vietnamese circadian quadrant keywords (e.g. Q01)
      const qBands: Array<{ re: RegExp; start: number; end: number }> = [
        { re: /nửa đêm|giữa đêm|đêm khuya/i, start: 23, end: 5 },
        { re: /buổi sáng|trước 6h/i, start: 5, end: 11 },
        { re: /từ trưa|nghỉ trưa|buổi chiều/i, start: 11, end: 17 },
        { re: /chiều tối|chập tối|cuối ngày/i, start: 17, end: 23 },
      ];
      for (const opt of nonOther) {
        for (const band of qBands) {
          if (band.re.test(opt.labelVi) && hourInRange(hour, band.start, band.end)) {
            return opt.id;
          }
        }
      }
      if (otherOpt) return otherOpt.id;
      return null;
    };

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
      const candidateCharts = compile12CandidateChartsServer(prof);
      const { session } = initServerRectificationSession(prof, candidateCharts);
      const step1 = selectNextQuestion(session.state, session.compiledBank);
      expect(step1).not.toBeNull();
      step1Ids.add(step1!.questionId);

      for (const tc of clockCases) {
        const targetChart = candidateCharts[tc.branch]!;
        let state = session.state;

        for (let step = 1; step <= 6 && state.status === 'ACTIVE'; step++) {
          const sel = selectNextQuestion(state, session.compiledBank);
          expect(sel).not.toBeNull();
          const q = sel!.question;
          const preds = q.chartPredicates ?? {};
          const isShichenQ = Object.values(preds).some((p) => p.op === 'shichen_in');

          let chosenOptId: string | null = null;
          if (isShichenQ) {
            chosenOptId = chooseOptionFromVietnameseClockText(q.options, tc.hour);
            expect(
              chosenOptId,
              `Vietnamese clock matcher failed on ${q.id} for hour ${tc.hour}h`,
            ).not.toBeNull();
          } else {
            for (const opt of q.options) {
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
          }

          const beforeProb = state.candidates.find((c) => c.shichenBranch === tc.branch)!.probMicro;
          state = answerQuestion(state, q.id, chosenOptId!, session.compiledBank);
          const afterProb = state.candidates.find((c) => c.shichenBranch === tc.branch)!.probMicro;

          if (step <= 3) {
            expect(
              afterProb,
              `${cohort.name} branch=${tc.branch} (${tc.hour}h) step=${step} ${q.id}:${chosenOptId} penalized true branch`,
            ).toBeGreaterThan(beforeProb);
          } else {
            expect(afterProb).toBeGreaterThanOrEqual(beforeProb);
          }
        }

        expect(state.status, `${cohort.name} branch=${tc.branch}`).toBe('LOCKED');
        expect(state.lockedShichenBranch).toBe(tc.branch);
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
