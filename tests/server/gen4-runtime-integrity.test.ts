import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { GROUNDED_READING_TOPICS } from '../../shared/contracts/groundedReadingTypes.js';
import { READING_DOCUMENT_SCHEMA_VERSION } from '../../shared/contracts/readingDocument.js';
import agentRoute from '../../api/agent.js';
import calendarConvertRoute from '../../api/calendar/convert.js';
import { handleChartBundleRequest } from '../../api/chart/bundle.js';
import expertAskRoute from '../../api/expert/[action].js';
import trachNhatRoute from '../../api/trach-nhat.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { computePacketHash, verifyEnhanceToken } from '../../api/_lib/enhanceToken.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';

const FIVE_ELEMENTS_RE = /^(Kim|Mộc|Thủy|Hỏa|Thổ)$/;

function postJson(path: string, body: unknown): Request {
  return new Request(`http://localhost/api/${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      origin: 'http://localhost',
    },
    body: JSON.stringify(body),
  });
}

function makeBirthInput(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Nguyễn Kiểm Thử Gen4',
    gender: 'male',
    year: 1990,
    month: 2,
    day: 15,
    hour: 23,
    minute: 5,
    calendarMode: 'VN_HISTORICAL',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'civil',
    birthLocation: 'Hà Nội',
    currentLocation: 'Hà Nội',
    activeSilo: 'nam-phai',
    targetYear: 2026,
    birthTimeMode: 'EXACT_TIME',
    hourCertaintyMode: 'EXACT_TIME',
    birthTimeWindow: 'SANG',
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'general',
    ...overrides,
  };
}

async function fetchBundle(body: Record<string, unknown>, options?: Parameters<typeof handleChartBundleRequest>[1]) {
  resetRateLimitStore();
  const res = await handleChartBundleRequest(postJson('chart/bundle', body), options);
  expect(res.status).toBe(200);
  const raw = await res.text();
  return {
    res,
    raw,
    bytes: Buffer.byteLength(raw, 'utf8'),
    json: JSON.parse(raw) as Record<string, any>,
  };
}

describe('Gen4 Runtime Integrity — 5 P0 Regression Guarantees', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  describe('Bug #1 [P0] — Late-Tý (23:00–23:59) civil & true-solar Bazi/Ziwei day consistency', () => {
    const cases = [
      {
        label: '1990-02-15 23:05 Hà Nội (solar 22:54, isLateZi=false)',
        birth: { year: 1990, month: 2, day: 15, hour: 23, minute: 5, birthLocation: 'Hà Nội' },
        current: { dayPillar: 'Tân Hợi', lunarYear: 1990, lunarMonth: 1, lunarDay: 20 },
        next: { dayPillar: 'Nhâm Tý', lunarYear: 1990, lunarMonth: 1, lunarDay: 21 },
        solarNextDay: { branch: 11, dayPillar: 'Tân Hợi', lunarYear: 1990, lunarMonth: 1, lunarDay: 20 },
        solarCurrentDay: { branch: 11, dayPillar: 'Tân Hợi', lunarYear: 1990, lunarMonth: 1, lunarDay: 20 },
      },
      {
        label: '1990-05-05 23:30 Hà Nội (solar 23:36, isLateZi=true)',
        birth: { year: 1990, month: 5, day: 5, hour: 23, minute: 30, birthLocation: 'Hà Nội' },
        current: { dayPillar: 'Canh Ngọ', lunarYear: 1990, lunarMonth: 4, lunarDay: 11 },
        next: { dayPillar: 'Tân Mùi', lunarYear: 1990, lunarMonth: 4, lunarDay: 12 },
        solarNextDay: { branch: 0, dayPillar: 'Tân Mùi', lunarYear: 1990, lunarMonth: 4, lunarDay: 12 },
        solarCurrentDay: { branch: 0, dayPillar: 'Canh Ngọ', lunarYear: 1990, lunarMonth: 4, lunarDay: 11 },
      },
      {
        label: '1990-11-05 23:50 TP.HCM (solar 00:13, dayOffset=1)',
        birth: { year: 1990, month: 11, day: 5, hour: 23, minute: 50, birthLocation: 'TP. Hồ Chí Minh' },
        current: { dayPillar: 'Giáp Tuất', lunarYear: 1990, lunarMonth: 9, lunarDay: 19 },
        next: { dayPillar: 'Ất Hợi', lunarYear: 1990, lunarMonth: 9, lunarDay: 20 },
        solarNextDay: { branch: 0, dayPillar: 'Ất Hợi', lunarYear: 1990, lunarMonth: 9, lunarDay: 20 },
        solarCurrentDay: { branch: 0, dayPillar: 'Ất Hợi', lunarYear: 1990, lunarMonth: 9, lunarDay: 20 },
      },
    ] as const;

    function extractBaziDayPillar(bundle: Record<string, any>): string {
      const day = (bundle.bazi.pillars as Array<{ roleVi: string; stemVi: string; branchVi: string }>).find(
        (p) => p.roleVi === 'Ngày',
      );
      return `${day?.stemVi ?? ''} ${day?.branchVi ?? ''}`.trim();
    }

    function findZiweiStarBranch(bundle: Record<string, any>): number {
      const palaces = bundle.activeSheet.palacesByBranch as Array<{
        branchIndex: number;
        majorStars: Array<{ name: string }>;
      }>;
      const found = palaces.find((p) => p.majorStars.some((s) => s.name === 'Tử Vi'));
      return found?.branchIndex ?? -1;
    }

    it.each(cases)(
      'keeps Bazi dayPillar and Ziwei lunarDate + Tử Vi placement 100% synchronized in civil+next-day & civil+current-day: $label',
      async ({ birth, current, next, solarNextDay, solarCurrentDay }) => {
        const refCurr = await fetchBundle({
          birthInput: makeBirthInput({
            ...birth,
            hour: 0,
            minute: 30,
            timeMode: 'civil',
            lateZiPolicy: 'current-day',
          }),
        });
        const refNextDate = new Date(Date.UTC(birth.year, birth.month - 1, birth.day + 1));
        const refNext = await fetchBundle({
          birthInput: makeBirthInput({
            ...birth,
            year: refNextDate.getUTCFullYear(),
            month: refNextDate.getUTCMonth() + 1,
            day: refNextDate.getUTCDate(),
            hour: 0,
            minute: 30,
            timeMode: 'civil',
            lateZiPolicy: 'next-day',
          }),
        });

        const civilNext = await fetchBundle({
          birthInput: makeBirthInput({ ...birth, timeMode: 'civil', lateZiPolicy: 'next-day' }),
        });
        expect(civilNext.json.effectiveShichenBranch).toBe(0);
        expect(civilNext.json.temporal.pillars.dayPillar.labelVi).toBe(next.dayPillar);
        expect(extractBaziDayPillar(civilNext.json)).toBe(next.dayPillar);
        expect(civilNext.json.temporal.lunarActive).toMatchObject({
          lunarYear: next.lunarYear,
          lunarMonth: next.lunarMonth,
          lunarDay: next.lunarDay,
        });
        expect(civilNext.json.activeSheet.menhBranch).toBe(refNext.json.activeSheet.menhBranch);
        expect(findZiweiStarBranch(civilNext.json)).toBe(findZiweiStarBranch(refNext.json));

        const civilCurr = await fetchBundle({
          birthInput: makeBirthInput({ ...birth, timeMode: 'civil', lateZiPolicy: 'current-day' }),
        });
        expect(civilCurr.json.effectiveShichenBranch).toBe(0);
        expect(civilCurr.json.temporal.pillars.dayPillar.labelVi).toBe(current.dayPillar);
        expect(extractBaziDayPillar(civilCurr.json)).toBe(current.dayPillar);
        expect(civilCurr.json.temporal.lunarActive).toMatchObject({
          lunarYear: current.lunarYear,
          lunarMonth: current.lunarMonth,
          lunarDay: current.lunarDay,
        });
        expect(civilCurr.json.activeSheet.menhBranch).toBe(refCurr.json.activeSheet.menhBranch);
        expect(findZiweiStarBranch(civilCurr.json)).toBe(findZiweiStarBranch(refCurr.json));

        const trueSolarNext = await fetchBundle({
          birthInput: makeBirthInput({ ...birth, timeMode: 'true-solar', lateZiPolicy: 'next-day' }),
        });
        expect(trueSolarNext.json.effectiveShichenBranch).toBe(solarNextDay.branch);
        expect(trueSolarNext.json.temporal.pillars.dayPillar.labelVi).toBe(solarNextDay.dayPillar);
        expect(extractBaziDayPillar(trueSolarNext.json)).toBe(solarNextDay.dayPillar);
        expect(trueSolarNext.json.temporal.lunarActive).toMatchObject({
          lunarYear: solarNextDay.lunarYear,
          lunarMonth: solarNextDay.lunarMonth,
          lunarDay: solarNextDay.lunarDay,
        });

        const trueSolarCurr = await fetchBundle({
          birthInput: makeBirthInput({ ...birth, timeMode: 'true-solar', lateZiPolicy: 'current-day' }),
        });
        expect(trueSolarCurr.json.effectiveShichenBranch).toBe(solarCurrentDay.branch);
        expect(trueSolarCurr.json.temporal.pillars.dayPillar.labelVi).toBe(solarCurrentDay.dayPillar);
        expect(extractBaziDayPillar(trueSolarCurr.json)).toBe(solarCurrentDay.dayPillar);
        expect(trueSolarCurr.json.temporal.lunarActive).toMatchObject({
          lunarYear: solarCurrentDay.lunarYear,
          lunarMonth: solarCurrentDay.lunarMonth,
          lunarDay: solarCurrentDay.lunarDay,
        });

        // Locked-branch (lockedShichenBranch=0) civil Late-Tý must also stay synchronized (no split-brain)
        const lockedNext = await fetchBundle({
          birthInput: makeBirthInput({ ...birth, timeMode: 'civil', lateZiPolicy: 'next-day', lockedShichenBranch: 0 }),
        });
        expect(lockedNext.json.temporal.pillars.dayPillar.labelVi).toBe(next.dayPillar);
        expect(lockedNext.json.temporal.lunarActive).toMatchObject({
          lunarYear: next.lunarYear,
          lunarMonth: next.lunarMonth,
          lunarDay: next.lunarDay,
        });

        const lockedCurr = await fetchBundle({
          birthInput: makeBirthInput({ ...birth, timeMode: 'civil', lateZiPolicy: 'current-day', lockedShichenBranch: 0 }),
        });
        expect(lockedCurr.json.temporal.pillars.dayPillar.labelVi).toBe(current.dayPillar);
        expect(lockedCurr.json.temporal.lunarActive).toMatchObject({
          lunarYear: current.lunarYear,
          lunarMonth: current.lunarMonth,
          lunarDay: current.lunarDay,
        });
      },
    );

    it('keeps Bazi dayPillar and Ziwei lunarDate synchronized when solar dayOffset=-1 (1990-02-15 00:05 Điện Biên civil)', async () => {
      for (const lateZiPolicy of ['next-day', 'current-day'] as const) {
        const res = await fetchBundle({
          birthInput: makeBirthInput({
            year: 1990,
            month: 2,
            day: 15,
            hour: 0,
            minute: 5,
            birthLocation: 'Điện Biên',
            timeMode: 'civil',
            lateZiPolicy,
          }),
        });
        expect(res.json.effectiveShichenBranch, lateZiPolicy).toBe(0);
        expect(res.json.temporal.pillars.dayPillar.labelVi, lateZiPolicy).toBe('Tân Hợi');
        expect(extractBaziDayPillar(res.json), lateZiPolicy).toBe('Tân Hợi');
        expect(res.json.temporal.lunarActive, lateZiPolicy).toMatchObject({
          lunarYear: 1990,
          lunarMonth: 1,
          lunarDay: 20,
        });
      }
    });
  });

  describe('Bug #2 [P0] — /api/trach-nhat resolveChartTime parity & leapMonthPolicy', () => {
    it('matches /api/chart/bundle menhBranch and dayPillar byte-for-byte on 1990-02-15 23:05 Hà Nội civil next-day & current-day & true-solar', async () => {
      const variants = [
        { timeMode: 'civil', lateZiPolicy: 'next-day', expectedDay: 'Nhâm Tý', expectedMenhBranch: 2 },
        { timeMode: 'civil', lateZiPolicy: 'current-day', expectedDay: 'Tân Hợi' },
        { timeMode: 'true-solar', lateZiPolicy: 'next-day', expectedDay: 'Tân Hợi' },
      ] as const;

      for (const v of variants) {
        const birthInput = makeBirthInput({
          year: 1990,
          month: 2,
          day: 15,
          hour: 23,
          minute: 5,
          birthLocation: 'Hà Nội',
          timeMode: v.timeMode,
          lateZiPolicy: v.lateZiPolicy,
        });
        const bundle = await fetchBundle({ birthInput });
        const expectedMenhVi = bundle.json.activeSheet.palacesByBranch[bundle.json.activeSheet.menhBranch]?.branchVi;
        const expectedDayVi = bundle.json.temporal.pillars.dayPillar.labelVi;

        expect(expectedDayVi).toBe(v.expectedDay);
        if ('expectedMenhBranch' in v) {
          expect(bundle.json.activeSheet.menhBranch).toBe(v.expectedMenhBranch);
        }

        resetRateLimitStore();
        const tnRes = await trachNhatRoute.fetch(
          postJson('trach-nhat', {
            birthInput,
            startDate: '2026-06-01',
            endDate: '2026-06-03',
            activity: 'khai-truong',
          }),
        );
        expect(tnRes.status).toBe(200);
        const tn = (await tnRes.json()) as {
          personalProfile?: { natalDayCanChi: string; menhBranchVi: string };
        };
        expect(tn.personalProfile?.natalDayCanChi, `${v.timeMode}/${v.lateZiPolicy} dayPillar`).toBe(expectedDayVi);
        expect(tn.personalProfile?.menhBranchVi, `${v.timeMode}/${v.lateZiPolicy} menhBranch`).toBe(expectedMenhVi);
      }
    });

    it('honors leapMonthPolicy identically to /api/chart/bundle on a leap-month birth date (2020-06-10)', async () => {
      const menhByPolicy: Record<string, string> = {};
      for (const policy of ['keep', 'prev-month', 'split-15', 'next-month'] as const) {
        const birthInput = makeBirthInput({
          year: 2020,
          month: 6,
          day: 10,
          hour: 10,
          minute: 0,
          birthLocation: 'Hà Nội',
          leapMonthPolicy: policy,
        });
        const bundle = await fetchBundle({ birthInput });
        const bundleMenhVi = bundle.json.activeSheet.palacesByBranch[bundle.json.activeSheet.menhBranch]?.branchVi;

        resetRateLimitStore();
        const tnRes = await trachNhatRoute.fetch(
          postJson('trach-nhat', {
            birthInput,
            startDate: '2026-06-01',
            endDate: '2026-06-01',
            activity: 'tong-quat',
          }),
        );
        expect(tnRes.status).toBe(200);
        const tn = (await tnRes.json()) as { personalProfile?: { menhBranchVi: string } };
        expect(tn.personalProfile?.menhBranchVi, `policy=${policy}`).toBe(bundleMenhVi);
        menhByPolicy[policy] = tn.personalProfile!.menhBranchVi;
      }
      // 2020-06-10 is lunar 4/19 leap (>15), so split-15 and next-month map to month 5 while keep/prev-month stay month 4
      expect(menhByPolicy['split-15']).toBe(menhByPolicy['next-month']);
      expect(menhByPolicy['keep']).toBe(menhByPolicy['prev-month']);
      expect(menhByPolicy['next-month']).not.toBe(menhByPolicy['keep']);
    });
  });

  describe('Bug #3 [P0] — Unknown-hour (date_only / UNKNOWN) withholds 3-pillar Thân Vượng/Nhược & Dụng Thần across all 4 endpoints', () => {
    const unknownBirth = makeBirthInput({
      year: 1994,
      month: 4,
      day: 18,
      hour: 12,
      minute: 0,
      birthLocation: 'Hải Phòng',
      birthTimeMode: 'UNKNOWN',
      hourCertaintyMode: 'UNKNOWN',
      hospitalVerifiedHour: false,
      lockedShichenBranch: null,
    });

    it('3.1 /api/expert/ask withholds 3-pillar strength & Dụng Thần, removes wrong Cùng Thông Bảo Giám strength citation & fixes Khảo Giờ Sinh nav', async () => {
      for (const rectStatus of ['INVARIANT_INTERSECTION', null] as const) {
        resetRateLimitStore();
        const res = await expertAskRoute.fetch(
          postJson('expert/ask', {
            birthInput: unknownBirth,
            rectAnswers: [],
            rectStatus,
            topicId: 'cong-danh',
            questionText: 'Sự nghiệp năm 2026 nên định hướng thế nào?',
          }),
        );
        expect(res.status).toBe(200);
        const data = (await res.json()) as {
          ok: boolean;
          answer: {
            mode: string;
            verdictVi: string;
            starAnalysisVi: string;
            timingAnalysisVi: string;
            cautionAndAdviceVi: string;
            stepsTraceVi: string[];
            evidence: { classicalCitations: Array<{ sourceVi: string; quoteVi: string }> };
          };
        };
        expect(data.ok).toBe(true);
        expect(data.answer.mode).toBe('INVARIANT_ONLY');

        const fullSerialized = JSON.stringify(data.answer);
        expect(fullSerialized).not.toMatch(/Thân\s*(Vượng|Nhược)/i);
        expect(fullSerialized).not.toMatch(/Dụng\s*Thần\s+hành\s+(Kim|Mộc|Thủy|Hỏa|Thổ)/i);
        expect(fullSerialized).not.toMatch(/Cùng Thông Bảo Giám/i);
        expect(fullSerialized).not.toContain('Mở Rộng → Khảo Giờ Sinh');
        expect(fullSerialized).toContain('Khảo Giờ Sinh');
      }
    });

    it('3.2 /api/trach-nhat marks hourUnknown: true and withholds 3-pillar Dụng Thần/Hỷ Thần/Kỵ Thần', async () => {
      const res = await trachNhatRoute.fetch(
        postJson('trach-nhat', {
          birthInput: unknownBirth,
          startDate: '2026-06-01',
          endDate: '2026-06-07',
          activity: 'khai-truong',
        }),
      );
      expect(res.status).toBe(200);
      const data = (await res.json()) as {
        personalized: boolean;
        personalProfile?: {
          hourUnknown?: boolean;
          natalYearCanChi: string;
          natalDayCanChi: string;
          dungThanElementVi?: string | null;
          hyThanElementVi?: string | null;
          kyThanElementsVi?: string[] | null;
          menhBranchVi?: string | null;
        };
        days: Array<{ auspiciousReasons: string[]; clashReasons: string[] }>;
      };

      expect(data.personalized).toBe(true);
      expect(data.personalProfile?.hourUnknown).toBe(true);
      expect(data.personalProfile?.natalYearCanChi).toContain('Giáp Tuất');
      expect(data.personalProfile?.natalDayCanChi.length).toBeGreaterThan(0);
      expect(FIVE_ELEMENTS_RE.test(data.personalProfile?.dungThanElementVi ?? '')).toBe(false);
      expect(FIVE_ELEMENTS_RE.test(data.personalProfile?.hyThanElementVi ?? '')).toBe(false);
      expect(data.personalProfile?.kyThanElementsVi ?? []).toEqual([]);
      expect(data.personalProfile?.menhBranchVi ?? '').toBe('');

      const allReasons = data.days.flatMap((d) => [...d.auspiciousReasons, ...d.clashReasons]).join(' ');
      expect(allReasons).not.toMatch(/Dụng\s*Thần|Hỷ\s*Thần|Kỵ\s*Thần/i);
    });

    it('3.3 /api/chart/bundle withholds 3-pillar Thân Vượng/Nhược and Dụng Thần when hour is UNKNOWN', async () => {
      const { json } = await fetchBundle({
        birthInput: unknownBirth,
        rectAnswers: [],
        rectStatus: 'INVARIANT_INTERSECTION',
      });
      const bazi = json.bazi as Record<string, any>;
      expect(bazi).toBeDefined();
      expect(String(bazi.strengthLabelVi ?? '')).not.toMatch(/Thân\s*(Vượng|Nhược)|Trung\s*Hòa/i);
      expect(['THAN_VUONG', 'THAN_NHUOC', 'CAN_BANG']).not.toContain(bazi.strengthClass);
      expect(FIVE_ELEMENTS_RE.test(bazi.phuUcDungThan?.dungThanElementVi ?? '')).toBe(false);
      expect(FIVE_ELEMENTS_RE.test(bazi.dungThanSynthesis?.dungThanElementVi ?? '')).toBe(false);
    });

    it('3.4 /api/agent action=chart with date_only input sets bazi.strength=null and withholds favorableElements/dungThan', async () => {
      for (const reqBody of [
        {
          action: 'chart',
          name: 'DateOnly-Agent-Str',
          date: '1994-04-18',
          location: 'Hải Phòng',
          targetYear: 2026,
        },
        {
          action: 'chart',
          name: 'DateOnly-Agent-Num',
          year: 1994,
          month: 4,
          day: 18,
          location: 'Hải Phòng',
          targetYear: 2026,
        },
      ]) {
        resetRateLimitStore();
        const res = await agentRoute.fetch(postJson('agent', reqBody));
        expect(res.status).toBe(200);
        const data = (await res.json()) as {
          ok: boolean;
          subject: { inputMode: string; hourSource: string };
          bazi: {
            strength: string | null;
            dungThan?: string | null;
            favorableElements: string[];
          };
        };
        expect(data.ok).toBe(true);
        expect(data.subject.hourSource).toBe('unknown');
        expect(data.bazi.strength).toBeNull();
        expect(data.bazi.favorableElements).toEqual([]);
        if ('dungThan' in data.bazi) {
          expect(data.bazi.dungThan).toBeNull();
        }
      }

      // Control: known hour still produces valid strength and favorableElements
      resetRateLimitStore();
      const knownRes = await agentRoute.fetch(
        postJson('agent', {
          action: 'chart',
          name: 'KnownHour-Agent',
          date: '1994-04-18',
          time: '09:30',
          location: 'Hải Phòng',
          targetYear: 2026,
        }),
      );
      expect(knownRes.status).toBe(200);
      const knownData = (await knownRes.json()) as {
        subject: { hourSource: string };
        bazi: { strength: string | null; favorableElements: string[] };
      };
      expect(knownData.subject.hourSource).toBe('provided');
      expect(typeof knownData.bazi.strength).toBe('string');
      expect(knownData.bazi.favorableElements.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('Bug #4 [P0] — /api/chart/bundle canEnhance=true budget (<= 250 KB) & compact wireLiuyao.zhouyiClassic', () => {
    it('4A omits heavy groundedReadings when canEnhance=true without includeDebugFacts, keeping payload <= 250,000 bytes while preserving enhanceToken & readingDocument', async () => {
      const secret = 'test-gen4-enhance-secret-256bit';
      const heavyCharts = [
        makeBirthInput({ year: 1990, month: 7, day: 7, hour: 19, minute: 20, birthLocation: 'TP. Hồ Chí Minh', activeSilo: 'nam-phai' }),
        makeBirthInput({ year: 1996, month: 5, day: 14, hour: 8, minute: 30, birthLocation: 'Hà Nội', activeSilo: 'nam-phai' }),
        makeBirthInput({ year: 1994, month: 4, day: 18, hour: 9, minute: 30, birthLocation: 'Hải Phòng', activeSilo: 'nam-phai' }),
      ];

      for (const birthInput of heavyCharts) {
        const result = await fetchBundle(
          { birthInput },
          { enableEnhanceToken: true, enhanceTokenSecret: secret },
        );
        expect(result.json.aiEnhancementAvailable).toBe(true);
        expect(typeof result.json.enhanceToken).toBe('string');
        expect((result.json.enhanceToken as string).length).toBeGreaterThan(20);
        expect(result.json.readingDocument?.schemaVersion).toBe(READING_DOCUMENT_SCHEMA_VERSION);
        expect(result.json.groundedReadings).toBeUndefined();
        expect(result.bytes, `canEnhance payload bytes=${result.bytes}`).toBeLessThanOrEqual(250_000);
      }

      // Opt-in includeDebugFacts: true still attaches groundedReadings whose packet hashes verify against enhanceToken
      const debugResult = await fetchBundle(
        { birthInput: heavyCharts[0], includeDebugFacts: true },
        { enableEnhanceToken: true, enhanceTokenSecret: secret },
      );
      expect(debugResult.json.aiEnhancementAvailable).toBe(true);
      expect(debugResult.json.groundedReadings).toBeDefined();
      for (const topic of GROUNDED_READING_TOPICS) {
        const reading = debugResult.json.groundedReadings[topic];
        expect(reading?.packet).toBeDefined();
        const verified = verifyEnhanceToken(debugResult.json.enhanceToken, {
          secret,
          expectedTopic: topic,
          expectedPacketHash: computePacketHash(reading.packet),
        });
        expect(verified.ok, `verifyEnhanceToken(${topic})`).toBe(true);
      }
    });

    it('4B populates compact wireLiuyao.zhouyiClassic by default (includeXray=false) with primary, transformed, moving lines & stays <= 250,000 bytes', async () => {
      const sixMoving = await fetchBundle({
        birthInput: makeBirthInput({ year: 1991, month: 11, day: 10, hour: 8, minute: 50, birthLocation: 'Hà Nội' }),
        customCoinLines: [9, 9, 9, 9, 9, 9],
        inquiryNowMs: Date.UTC(2026, 11, 8, 12, 0, 0),
      });
      expect(sixMoving.bytes).toBeLessThanOrEqual(250_000);
      const classic6 = sixMoving.json.liuyao?.zhouyiClassic;
      expect(classic6).toBeTruthy();
      expect(classic6.primary.kingWenNumber).toBe(1);
      expect(classic6.primary.nameVi).toBe('Thuần Càn');
      expect(classic6.primary.quaiTuVi.length).toBeGreaterThan(0);
      expect(classic6.primary.daiTuongVi.length).toBeGreaterThan(0);
      expect(classic6.transformed?.kingWenNumber).toBe(2);
      expect(classic6.transformed?.nameVi).toBe('Thuần Khôn');
      expect(classic6.movingLineTexts).toHaveLength(6);
      expect(classic6.extraLine?.lineTitleVi).toContain('Dụng Cửu');
      expect(Array.isArray(classic6.allLines)).toBe(true);

      const twoMoving = await fetchBundle({
        birthInput: makeBirthInput({ year: 1994, month: 4, day: 18, hour: 9, minute: 30, birthLocation: 'Hải Phòng' }),
        customCoinLines: [9, 7, 8, 7, 8, 6],
        inquiryNowMs: Date.UTC(2026, 5, 1, 12, 0, 0),
      });
      expect(twoMoving.bytes).toBeLessThanOrEqual(250_000);
      const classic2 = twoMoving.json.liuyao?.zhouyiClassic;
      expect(classic2).toBeTruthy();
      expect(classic2.primary.quaiTuVi.length).toBeGreaterThan(0);
      expect(classic2.primary.daiTuongVi.length).toBeGreaterThan(0);
      expect(classic2.transformed).toBeTruthy();
      expect(classic2.movingLineTexts).toHaveLength(2);
      expect(Array.isArray(classic2.allLines)).toBe(true);
    });
  });

  describe('Bug #5 [P0] — api/calendar/convert.ts 1945 +09:00 offset, safe lunarDay probe & leapMonthPolicy', () => {
    it('5.1 handles 1945 Vietnam +09:00 wartime statutory offset cleanly on solar-to-lunar and lunar-to-solar', async () => {
      for (const location of ['Hà Nội', 'Sài Gòn']) {
        resetRateLimitStore();
        const res = await calendarConvertRoute.fetch(
          postJson('calendar/convert', {
            mode: 'solar-to-lunar',
            year: 1945,
            month: 6,
            day: 15,
            calendarMode: 'VN_HISTORICAL',
            location,
          }),
        );
        expect(res.status, location).toBe(200);
        const data = (await res.json()) as {
          lunar: {
            lunarYear: number;
            lunarMonth: number;
            lunarDay: number;
            isLeapMonth: boolean;
            offsetSeconds: number;
            calendarMode: string;
          };
          leapInfo: { lunarYear: number; months: Array<{ lunarMonth: number; lengthDays: number }> };
          monthDays: number;
        };
        expect(data.lunar.lunarYear).toBe(1945);
        expect(data.lunar.offsetSeconds, `${location} solar-to-lunar 1945 offset`).toBe(32_400);
        expect(data.lunar.calendarMode, `${location} solar-to-lunar 1945 mode`).toBe('VN_HISTORICAL');
        expect(data.leapInfo.lunarYear).toBe(1945);
        expect(data.monthDays).toBe(30);

        // Round-trip lunar-to-solar must preserve +09:00 (32_400s) wartime classification and solar date
        resetRateLimitStore();
        const l2s = await calendarConvertRoute.fetch(
          postJson('calendar/convert', {
            mode: 'lunar-to-solar',
            year: data.lunar.lunarYear,
            month: data.lunar.lunarMonth,
            day: data.lunar.lunarDay,
            isLeapMonth: data.lunar.isLeapMonth,
            calendarMode: 'VN_HISTORICAL',
            location,
          }),
        );
        expect(l2s.status, `${location} l2s 1945`).toBe(200);
        const l2sData = (await l2s.json()) as {
          solar: { year: number; month: number; day: number };
          lunar: { offsetSeconds: number; effectiveLunarCalendar: string };
        };
        expect(l2sData.solar).toMatchObject({ year: 1945, month: 6, day: 15 });
        expect(l2sData.lunar.offsetSeconds, `${location} l2s 1945 offset`).toBe(32_400);
        expect(l2sData.lunar.effectiveLunarCalendar, `${location} l2s 1945 calendar`).toBe('VN_HISTORICAL');
      }
    });

    it('5.2 probes requested lunarDay safely on 29-vs-30-day VN/CN boundaries and mid-month regime transitions', async () => {
      // 1975 M2: VN_UTC7 (Hà Nội) = 29 days, CN_UTC8 (Sài Gòn RVN) = 30 days
      const sg1975 = await calendarConvertRoute.fetch(
        postJson('calendar/convert', {
          mode: 'lunar-to-solar',
          year: 1975,
          month: 2,
          day: 30,
          isLeapMonth: false,
          calendarMode: 'VN_HISTORICAL',
          location: 'Sài Gòn',
        }),
      );
      expect(sg1975.status).toBe(200);

      resetRateLimitStore();
      const hn1975 = await calendarConvertRoute.fetch(
        postJson('calendar/convert', {
          mode: 'lunar-to-solar',
          year: 1975,
          month: 2,
          day: 30,
          isLeapMonth: false,
          calendarMode: 'VN_HISTORICAL',
          location: 'Hà Nội',
        }),
      );
      expect(hn1975.status).toBe(400);
      expect(((await hn1975.json()) as { error?: { code?: string } }).error?.code).toBe('INVALID_LUNAR_DAY');

      // 1968 M1: VN_UTC7 (Hà Nội) = 30 days, CN_UTC8 (Sài Gòn RVN) = 29 days
      resetRateLimitStore();
      const hn1968 = await calendarConvertRoute.fetch(
        postJson('calendar/convert', {
          mode: 'lunar-to-solar',
          year: 1968,
          month: 1,
          day: 30,
          isLeapMonth: false,
          calendarMode: 'VN_HISTORICAL',
          location: 'Hà Nội',
        }),
      );
      expect(hn1968.status).toBe(200);

      resetRateLimitStore();
      const sg1968 = await calendarConvertRoute.fetch(
        postJson('calendar/convert', {
          mode: 'lunar-to-solar',
          year: 1968,
          month: 1,
          day: 30,
          isLeapMonth: false,
          calendarMode: 'VN_HISTORICAL',
          location: 'Sài Gòn',
        }),
      );
      expect(sg1968.status).toBe(400);
      expect(((await sg1968.json()) as { error?: { code?: string } }).error?.code).toBe('INVALID_LUNAR_DAY');

      // 1975 M5 Sài Gòn: day 1 is before 1975-06-13 (+08:00), day 20 is after 1975-06-13 (+07:00)
      resetRateLimitStore();
      const sg1975M5 = await calendarConvertRoute.fetch(
        postJson('calendar/convert', {
          mode: 'lunar-to-solar',
          year: 1975,
          month: 5,
          day: 20,
          isLeapMonth: false,
          calendarMode: 'VN_HISTORICAL',
          location: 'Sài Gòn',
        }),
      );
      expect(sg1975M5.status).toBe(200);
      const sg1975M5Data = (await sg1975M5.json()) as {
        lunar: { effectiveLunarCalendar: string; offsetSeconds: number };
      };
      expect(sg1975M5Data.lunar.effectiveLunarCalendar).toBe('VN_UTC7');
      expect(sg1975M5Data.lunar.offsetSeconds).toBe(25_200);
    });

    it('5.3 applies leapMonthPolicy (keep, prev-month, next-month, split-15) to effectiveLunarMonth on lunar-to-solar', async () => {
      const expectations: Array<{
        day: number;
        policy: 'keep' | 'prev-month' | 'next-month' | 'split-15';
        expectedEffectiveMonth: number;
      }> = [
        { day: 10, policy: 'keep', expectedEffectiveMonth: 2 },
        { day: 27, policy: 'keep', expectedEffectiveMonth: 2 },
        { day: 10, policy: 'prev-month', expectedEffectiveMonth: 2 },
        { day: 27, policy: 'prev-month', expectedEffectiveMonth: 2 },
        { day: 10, policy: 'next-month', expectedEffectiveMonth: 3 },
        { day: 27, policy: 'next-month', expectedEffectiveMonth: 3 },
        { day: 10, policy: 'split-15', expectedEffectiveMonth: 2 },
        { day: 27, policy: 'split-15', expectedEffectiveMonth: 3 },
      ];

      for (const { day, policy, expectedEffectiveMonth } of expectations) {
        resetRateLimitStore();
        const res = await calendarConvertRoute.fetch(
          postJson('calendar/convert', {
            mode: 'lunar-to-solar',
            year: 1985,
            month: 2,
            day,
            isLeapMonth: true,
            calendarMode: 'VN_HISTORICAL',
            leapMonthPolicy: policy,
            location: 'Hà Nội',
          }),
        );
        expect(res.status, `day=${day} policy=${policy}`).toBe(200);
        const data = (await res.json()) as {
          lunar: {
            lunarMonth: number;
            lunarDay: number;
            isLeapMonth: boolean;
            effectiveLunarMonth: number;
            leapMonthPolicy: string;
          };
        };
        expect(data.lunar.lunarMonth).toBe(2);
        expect(data.lunar.lunarDay).toBe(day);
        expect(data.lunar.isLeapMonth).toBe(true);
        expect(data.lunar.leapMonthPolicy).toBe(policy);
        expect(data.lunar.effectiveLunarMonth, `day=${day} policy=${policy}`).toBe(expectedEffectiveMonth);
      }
    });
  });
});
