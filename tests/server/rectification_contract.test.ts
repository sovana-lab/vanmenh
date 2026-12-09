import { beforeAll, describe, expect, it } from 'vitest';
import rectificationInitRoute from '../../api/rectification/init.js';
import rectificationStepRoute from '../../api/rectification/step.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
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

    // 2. Verify headToHeadChallenge contract (optionA/optionB, NO profileA/profileB, Anti-Barnum blind text)
    expect(initPayload.headToHeadChallenge).toBeDefined();
    const h2h = initPayload.headToHeadChallenge!;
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

    // 3. Submit headToHeadChoice: 'A', 'B', and 'UNSURE' on /api/rectification/step
    const answers = initPayload.nextQuestion
      ? [{ questionId: initPayload.nextQuestion.id, optionId: initPayload.nextQuestion.options[0]!.id }]
      : [];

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
