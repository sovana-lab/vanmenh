import { beforeAll, describe, expect, it } from 'vitest';
import { evalChartPredicate } from 'sovana-solver';
import rectificationInitRoute from '../../api/rectification/[action].js';
import rectificationStepRoute from '../../api/rectification/[action].js';
import { ensureServerDataReady, getRectificationQuestions } from '../../api/_lib/data.js';
import { buildServerRectificationPayload, initServerRectificationSession } from '../../api/_lib/rectification.js';
import { validateBirthInput } from '../../api/_lib/validation.js';
import { sanitizeCalibrationPayload } from '../../api/_lib/feedback.js';

const BASE_UNKNOWN_BIRTH_INPUT = {
  name: 'Khách Khảo Giờ',
  gender: 'male' as const,
  year: 1995,
  month: 11,
  day: 3,
  hour: 12,
  minute: 0,
  calendarMode: 'VN_HISTORICAL' as const,
  leapMonthPolicy: 'keep' as const,
  lateZiPolicy: 'next-day' as const,
  birthLocation: 'Hà Nội',
  currentLocation: 'Hà Nội',
  activeSilo: 'nam-phai' as const,
  targetYear: 2026,
  birthTimeMode: 'UNKNOWN' as const,
  twinPosition: 'SANG' as const,
  hospitalVerifiedHour: false,
  lockedShichenBranch: null,
};

const HOUR_BRANCH_LEAK_RE =
  /Giờ\s+(Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)/i;

function makePost(path: string, body: Record<string, unknown>, ip: string): Request {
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

describe('Rectification Contract Unification & 12-Hour candidateSummaries (Workstream B)', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  it('skips questions without changing the twelve posteriors or consuming an answer', async () => {
    const body = { birthInput: BASE_UNKNOWN_BIRTH_INPUT, answers: [] };
    const post = async (payload: Record<string, unknown>) => {
      const response = await rectificationStepRoute.fetch(
        makePost('/api/rectification/step', payload, '198.51.100.90'),
      );
      expect(response.status).toBe(200);
      return response.json();
    };
    const baseline = await post(body);
    expect(baseline.nextQuestion).toBeTruthy();
    const skippedQuestionIds = [baseline.nextQuestion.id];
    const afterOne = await post({ ...body, skippedQuestionIds });
    expect(afterOne.nextQuestion).toBeTruthy();
    expect(afterOne.nextQuestion.id).not.toBe(skippedQuestionIds[0]);
    skippedQuestionIds.push(afterOne.nextQuestion.id);
    const afterTwo = await post({ ...body, skippedQuestionIds });
    expect(afterTwo.nextQuestion).toBeTruthy();
    expect(skippedQuestionIds).not.toContain(afterTwo.nextQuestion.id);
    for (const result of [afterOne, afterTwo]) {
      expect(result.posteriors).toHaveLength(12);
      for (const key of ['posteriors', 'confidence', 'askedCount', 'maxQuestions', 'answeredHistory', 'evidenceTrace']) {
        expect(result[key]).toEqual(baseline[key]);
      }
    }
  });

  it('declines a flat question and returns a reading state without falsely locking', () => {
    const parsed = validateBirthInput(BASE_UNKNOWN_BIRTH_INPUT);
    if (!parsed.ok) throw new Error('invalid test profile');
    const { session } = initServerRectificationSession(parsed.data);
    const question = session.compiledBank.find(q => q.id === 'RB-2540-01')!;
    const flat = { ...question, likelihoodMatrixMicro: question.options.map(() => Array(12).fill(1)) };
    const build = (flags?: { skippedQuestionIds: readonly string[] }) => buildServerRectificationPayload(
      session.state, session.state.entropyMillibits, false, null, 0, [flat], 'UNKNOWN', false, flags,
    );
    expect(build().nextQuestion?.id).toBe(question.id);
    const stopped = build({ skippedQuestionIds: [] });
    expect(stopped.nextQuestion).toBeNull();
    expect(stopped.status).toBe('INVARIANT_INTERSECTION');
    expect(stopped.isInconclusive).toBe(true);
    expect(stopped.posteriors).toEqual(build().posteriors);
  });

  it('applies a remembered relocation with zero answers, even when no questions remain', async () => {
    const body = { birthInput: BASE_UNKNOWN_BIRTH_INPUT, answers: [],
      skippedQuestionIds: getRectificationQuestions().map(q => q.id) };
    const post = (data: Record<string, unknown>) => rectificationStepRoute.fetch(
      makePost('/api/rectification/step', data, '198.51.100.91'),
    );
    const noEvent = await post(body);
    const added = await post({ ...body, lifeEvents: [{ year: 2021, category: 'RELOCATION' }] });
    expect(noEvent.status).toBe(200);
    expect(added.status).toBe(200);
    const baseline = await noEvent.json();
    const result = await added.json();
    expect(result.askedCount).toBe(0);
    expect(result.nextQuestion).toBeNull();
    expect(result.status).toBe('INVARIANT_INTERSECTION');
    expect(result.posteriors).not.toEqual(baseline.posteriors);
    expect(result.evidenceTrace).toHaveLength(1);
  });

  it('returns 12 ordered candidateSummaries (0..11) and strict optionA/optionB headToHeadChallenge with Anti-Barnum blind text on /api/rectification/init & /step', async () => {
    const initRes = await rectificationInitRoute.fetch(
      makePost('/api/rectification/init', { birthInput: BASE_UNKNOWN_BIRTH_INPUT }, '198.51.100.81'),
    );
    expect(initRes.status).toBe(200);
    const initPayload = (await initRes.json()) as {
      candidateSummaries?: Array<{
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
      }>;
      headToHeadChallenge?: {
        id: string;
        promptVi: string;
        optionA: {
          label: 'A' | 'B';
          strengthsVi: string[];
          shadowWeaknessesVi: string[];
          lifeContextVi: string;
        };
        optionB: {
          label: 'A' | 'B';
          strengthsVi: string[];
          shadowWeaknessesVi: string[];
          lifeContextVi: string;
        };
        profileA?: unknown;
        profileB?: unknown;
      };
      nextQuestion?: { id: string; options: Array<{ id: string }> } | null;
    };

    // 1. Verify 12-hour candidateSummaries (0..11, Tý -> Hợi)
    expect(initPayload.candidateSummaries).toBeDefined();
    expect(initPayload.candidateSummaries).toHaveLength(12);
    initPayload.candidateSummaries!.forEach((summary, idx) => {
      expect(summary.branchIndex).toBe(idx);
      expect(summary.branchVi.length).toBeGreaterThan(2);
      expect(summary.timeRangeLabel.length).toBeGreaterThan(4);
      expect(typeof summary.probPct).toBe('number');
      expect(summary.cucNameVi.length).toBeGreaterThan(2);
      expect(summary.menhMajorsVi.length).toBeGreaterThan(2);
      expect(summary.thanPalaceNameVi.length).toBeGreaterThan(1);
      expect(summary.quanLocMajorsVi.length).toBeGreaterThan(2);
      expect(summary.taiBachMajorsVi.length).toBeGreaterThan(2);
      expect(summary.phuTheMajorsVi.length).toBeGreaterThan(2);
      expect(summary.hourPillarVi.length).toBeGreaterThan(2);
      expect(summary.hourTenGodVi.length).toBeGreaterThan(1);
    });

    // 2. Verify headToHeadChallenge is omitted on flat 8.33% /init (0 substantive answers, top1+top2 < 0.45)
    expect(initPayload.headToHeadChallenge).toBeUndefined();

    // Advance with truthful answers until top1 + top2 >= 0.45 yields a sanitized headToHeadChallenge
    const parsed = validateBirthInput(BASE_UNKNOWN_BIRTH_INPUT);
    if (!parsed.ok) throw new Error('invalid test profile');
    const { session, charts } = initServerRectificationSession(parsed.data);
    const targetChart = charts[4]!;
    const answers: Array<{ questionId: string; optionId: string }> = [];
    let currentNext = initPayload.nextQuestion;
    let activeH2h: NonNullable<typeof initPayload.headToHeadChallenge> | undefined;

    for (let step = 0; step < 5 && currentNext; step++) {
      const compiledQ = session.compiledBank.find((q) => q.id === currentNext!.id)!;
      const preds = compiledQ.chartPredicates ?? {};
      let optId =
        compiledQ.options.find(
          (o) => !o.id.endsWith('_NA') && preds[o.id] && preds[o.id]!.op !== 'otherwise' && evalChartPredicate(preds[o.id]!, targetChart),
        )?.id ??
        compiledQ.options.find((o) => preds[o.id]?.op === 'otherwise')?.id ??
        compiledQ.options[0]!.id;
      answers.push({ questionId: currentNext.id, optionId: optId });

      const stepRes = await rectificationStepRoute.fetch(
        makePost('/api/rectification/step', { birthInput: BASE_UNKNOWN_BIRTH_INPUT, answers }, `198.51.100.${70 + step}`),
      );
      expect(stepRes.status).toBe(200);
      const stepData = (await stepRes.json()) as typeof initPayload & { status: string };
      if (stepData.headToHeadChallenge) {
        activeH2h = stepData.headToHeadChallenge;
        break;
      }
      if (stepData.status !== 'IN_PROGRESS') break;
      currentNext = stepData.nextQuestion ?? null;
    }

    expect(activeH2h).toBeDefined();
    const h2h = activeH2h!;
    expect(typeof h2h.id).toBe('string');
    expect(typeof h2h.promptVi).toBe('string');
    expect('profileA' in h2h).toBe(false);
    expect('profileB' in h2h).toBe(false);

    for (const [key, expectedLabel] of [
      ['optionA', 'A'],
      ['optionB', 'B'],
    ] as const) {
      const opt = h2h[key];
      expect(opt.label).toBe(expectedLabel);
      expect(Array.isArray(opt.strengthsVi)).toBe(true);
      expect(opt.strengthsVi.length).toBeGreaterThan(0);
      expect(Array.isArray(opt.shadowWeaknessesVi)).toBe(true);
      expect(opt.shadowWeaknessesVi.length).toBeGreaterThan(0);
      expect(typeof opt.lifeContextVi).toBe('string');
      expect(opt.lifeContextVi.length).toBeGreaterThan(10);

      // Anti-Barnum: blind portrait must never leak any hour branch name (Giờ Tý..Giờ Hợi)
      const combined = [...opt.strengthsVi, ...opt.shadowWeaknessesVi, opt.lifeContextVi].join(' ');
      expect(combined).not.toMatch(HOUR_BRANCH_LEAK_RE);
    }

    // 3. Submit headToHeadChoice: 'A', 'B', and 'UNSURE' on /api/rectification/step once H2H is active
    for (const [idx, choice] of (['A', 'B', 'UNSURE'] as const).entries()) {
      const stepRes = await rectificationStepRoute.fetch(
        makePost(
          '/api/rectification/step',
          {
            birthInput: BASE_UNKNOWN_BIRTH_INPUT,
            answers,
            headToHeadChoice: choice,
          },
          `198.51.100.${82 + idx}`,
        ),
      );
      expect(stepRes.status).toBe(200);
      const stepPayload = (await stepRes.json()) as {
        candidateSummaries?: unknown[];
        headToHeadChallenge?: unknown;
      };
      expect(stepPayload.candidateSummaries).toHaveLength(12);
      // Once headToHeadChoice is applied, blind challenge is cleared
      expect(stepPayload.headToHeadChallenge).toBeUndefined();
    }
  });

  it('aligns sanitizeCalibrationPayload headToHeadChoice to A | B | UNSURE with legacy NEITHER -> UNSURE mapping', () => {
    const base = {
      predictedBranch: 4,
      trueBranch: 4,
      top1ProbPct: 78.5,
      askedCount: 4,
      answers: [],
      lifeEventCategories: [],
    };

    expect(sanitizeCalibrationPayload({ ...base, headToHeadChoice: 'A' })?.headToHeadChoice).toBe('A');
    expect(sanitizeCalibrationPayload({ ...base, headToHeadChoice: 'B' })?.headToHeadChoice).toBe('B');
    expect(sanitizeCalibrationPayload({ ...base, headToHeadChoice: 'UNSURE' })?.headToHeadChoice).toBe(
      'UNSURE',
    );
    expect(sanitizeCalibrationPayload({ ...base, headToHeadChoice: 'NEITHER' })?.headToHeadChoice).toBe(
      'UNSURE',
    );
    expect(sanitizeCalibrationPayload({ ...base, headToHeadChoice: 'INVALID' })?.headToHeadChoice).toBe(
      null,
    );
  });
});
