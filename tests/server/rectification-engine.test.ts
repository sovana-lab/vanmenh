import { beforeAll, describe, expect, it } from 'vitest';
import { answerQuestion, evalChartPredicate, selectNextQuestion } from '@sovana/solver';
import { ensureServerDataReady } from '../../api/_lib/data.js';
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
});
