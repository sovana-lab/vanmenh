import * as fs from 'node:fs';
import * as path from 'node:path';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import healthRoute from '../../api/health.js';
import thienThoiRoute from '../../api/thien-thoi.js';
import locationsRoute from '../../api/locations.js';
import calendarConvertRoute from '../../api/calendar/convert.js';
import chartBundleRoute from '../../api/chart/bundle.js';
import expertAskRoute, { handleGroundedReadingBody } from '../../api/expert/[action].js';
import hopBanRoute from '../../api/hop-ban.js';
import rectInitRoute from '../../api/rectification/[action].js';
import rectStepRoute from '../../api/rectification/[action].js';
import trachNhatRoute from '../../api/trach-nhat.js';
import { ensureServerDataReady, getKbRules, getRectificationQuestions } from '../../api/_lib/data.js';
import { computeChartSha256, computePacketHash, signEnhanceToken } from '../../api/_lib/enhanceToken.js';
import { GeminiReadingClient } from '../../api/_lib/geminiReadingClient.js';
import { checkRateLimit, getRateLimitBucketCount, resetRateLimitStore } from '../../api/_lib/rateLimit.js';

const DEMO_BIRTH_INPUT = {
  name: 'Nguyễn Minh Quân',
  gender: 'male',
  year: 1996,
  month: 4,
  day: 12,
  hour: 2,
  minute: 15,
  calendarMode: 'VN_HISTORICAL',
  leapMonthPolicy: 'keep',
  lateZiPolicy: 'next-day',
  birthLocation: 'Hà Nội',
  currentLocation: 'Đà Nẵng',
  activeSilo: 'nam-phai',
  targetYear: 2026,
  birthTimeMode: 'EXACT_TIME',
  twinPosition: 'SANG',
  hospitalVerifiedHour: true,
  lockedShichenBranch: null,
};

function assertSecurityHeaders(res: Response, label: string): void {
  expect(res.headers.get('cache-control')?.toLowerCase(), `${label} cache-control`).toContain('no-store');
  expect(res.headers.get('x-content-type-options')?.toLowerCase(), `${label} nosniff`).toBe('nosniff');
  expect(res.headers.get('x-frame-options')?.toUpperCase(), `${label} x-frame-options`).toBe('DENY');
  expect(res.headers.get('referrer-policy')?.toLowerCase(), `${label} referrer-policy`).toBe('no-referrer');
}

describe('Vercel Serverless API Handlers & Security Hardening', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
    delete process.env.RATE_LIMIT_MAX;
    delete process.env.RATE_LIMIT_WINDOW_MS;
  });

  it('preloads 1,500+ KB rules and 96+ rectification questions cleanly on server', () => {
    const rules = getKbRules();
    const questions = getRectificationQuestions();
    expect(rules.length).toBeGreaterThanOrEqual(1500);
    expect(questions.length).toBeGreaterThanOrEqual(96);
  });

  it('serves GET /api/health and GET /api/thien-thoi with UTC+7 fields and security headers', async () => {
    const healthRes = await healthRoute.fetch(new Request('http://localhost/api/health'));
    expect(healthRes.status).toBe(200);
    assertSecurityHeaders(healthRes, 'GET /api/health');
    const health = (await healthRes.json()) as { ok: boolean; version: string; timestamp: string };
    expect(health.ok).toBe(true);
    expect(typeof health.version).toBe('string');
    expect(Number.isNaN(Date.parse(health.timestamp))).toBe(false);

    const ttRes = await thienThoiRoute.fetch(new Request('http://localhost/api/thien-thoi'));
    expect(ttRes.status).toBe(200);
    assertSecurityHeaders(ttRes, 'GET /api/thien-thoi');
    const tt = (await ttRes.json()) as Record<string, unknown>;
    expect(typeof tt.solarDate).toBe('string');
    expect(typeof tt.canChiYear).toBe('string');
    expect(typeof tt.canChiMonth).toBe('string');
    expect(typeof tt.canChiDay).toBe('string');
    expect(typeof tt.solarTerm).toBe('string');
    expect(typeof tt.shichenLabel).toBe('string');
    expect(typeof tt.solarDateLabel).toBe('string');
  });

  it('resolves VN legacy 63, post-2025 34, districts, islands & historical names via GET /api/locations', async () => {
    for (const q of ['Sài Gòn', 'Hà Tây', 'Hoàng Sa', 'Quận Hoàn Kiếm, Hà Nội', 'Da Nang']) {
      const res = await locationsRoute.fetch(
        new Request(`http://localhost/api/locations?q=${encodeURIComponent(q)}&limit=5`),
      );
      expect(res.status).toBe(200);
      assertSecurityHeaders(res, `GET /api/locations?q=${q}`);
      const json = (await res.json()) as { items: unknown[]; resolved?: { canonicalName: string } | null };
      expect(json.items.length).toBeGreaterThan(0);
      expect(json.items.length).toBeLessThanOrEqual(5);
      expect(JSON.stringify(json.items)).not.toContain('searchTokens');
    }

    const badLimit = await locationsRoute.fetch(new Request('http://localhost/api/locations?q=Ha&limit=99'));
    expect(badLimit.status).toBe(400);
    assertSecurityHeaders(badLimit, '400 /api/locations');
  });

  it('converts solar <-> lunar accurately via POST /api/calendar/convert and rejects invalid dates with 400', async () => {
    const s2l = await calendarConvertRoute.fetch(
      new Request('http://localhost/api/calendar/convert', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mode: 'solar-to-lunar',
          year: 2020,
          month: 6,
          day: 10,
          calendarMode: 'VN_HISTORICAL',
        }),
      }),
    );
    expect(s2l.status).toBe(200);
    assertSecurityHeaders(s2l, 'POST /api/calendar/convert s2l');
    const s2lJson = (await s2l.json()) as { lunar: { lunarMonth: number; lunarDay: number; isLeapMonth: boolean } };
    expect(s2lJson.lunar.lunarMonth).toBe(4);
    expect(s2lJson.lunar.lunarDay).toBe(19);
    expect(s2lJson.lunar.isLeapMonth).toBe(true);

    const l2s = await calendarConvertRoute.fetch(
      new Request('http://localhost/api/calendar/convert', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mode: 'lunar-to-solar',
          year: 1985,
          month: 2,
          day: 27,
          isLeapMonth: true,
          calendarMode: 'VN_HISTORICAL',
          leapMonthPolicy: 'keep',
        }),
      }),
    );
    expect(l2s.status).toBe(200);
    const l2sJson = (await l2s.json()) as { solar: { year: number; month: number; day: number } };
    expect(l2sJson.solar).toMatchObject({ year: 1985, month: 4, day: 16 });

    const invalidDate = await calendarConvertRoute.fetch(
      new Request('http://localhost/api/calendar/convert', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ mode: 'solar-to-lunar', year: 2024, month: 2, day: 30 }),
      }),
    );
    expect(invalidDate.status).toBe(400);
    assertSecurityHeaders(invalidDate, '400 invalid solar date');
  });

  it('computes enriched demo & reference bundles via POST /api/chart/bundle with ZERO KB/internal leaks', async () => {
    const res = await chartBundleRoute.fetch(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...DEMO_BIRTH_INPUT, includeXray: true }),
      }),
    );
    expect(res.status).toBe(200);
    assertSecurityHeaders(res, 'POST /api/chart/bundle');

    const rawText = await res.text();
    for (const marker of ['VM-CT-', 'VM-PT-', 'rawRules', 'compiledBank', 'questionsBank', 'PHA_TOAI_BY_BRANCH_MOD3']) {
      expect(rawText.includes(marker), `Leaked marker: ${marker}`).toBe(false);
    }

    const bundle = JSON.parse(rawText) as Record<string, unknown> & {
      activeSheet: { palacesByBranch: unknown[] };
      bazi: {
        pillars: Array<{ trangSinhVi?: string }>;
        daiVanStartDetail?: { nominalStartAge: number };
        phuUcDungThan?: { dungThanElementVi: string; kyThanElementsVi: string[] };
        taiYuan?: { labelVi: string };
        mingGong?: { labelVi: string };
        thanSat?: unknown[];
        daiVanList: Array<{ startYear?: number; endYear?: number; tuanKhongVi?: string }>;
      };
      domainSections: unknown[];
      rawCanonicalChartJson: string;
      totalKbRulesLoaded: number;
      totalQuestionsLoaded: number;
    };

    expect(bundle.activeSheet.palacesByBranch).toHaveLength(12);
    // Verify all 12 Vòng Bác Sỹ + 12 Vòng Thái Tuế stars surface in minorStars & Văn Xương at Dậu is Bình
    const demoPalaces = bundle.activeSheet.palacesByBranch as Array<{
      branchIndex: number;
      bacSyLabel?: string;
      thaiTueLabel: string;
      minorStars: Array<{ name: string; brightness: string | null }>;
    }>;
    const allBacSyInMinor = demoPalaces.map((p) => p.bacSyLabel);
    expect(allBacSyInMinor.filter(Boolean)).toHaveLength(12);
    for (const p of demoPalaces) {
      expect(p.minorStars.some((s) => s.name === p.bacSyLabel), `Missing ${p.bacSyLabel} in branch ${p.branchIndex}`).toBe(true);
      expect(p.minorStars.some((s) => s.name === p.thaiTueLabel), `Missing ${p.thaiTueLabel} in branch ${p.branchIndex}`).toBe(true);
    }
    expect(demoPalaces.some((p) => p.minorStars.some((s) => s.name === 'Thái Tuế'))).toBe(true);
    expect(demoPalaces.some((p) => p.minorStars.some((s) => s.name === 'Bạch Hổ'))).toBe(true);
    expect(demoPalaces[7]?.minorStars.some((s) => s.name === 'Thanh Long')).toBe(true);
    expect(demoPalaces[2]?.minorStars.find((s) => s.name === 'Đại Hao')?.brightness).toBe('Đắc');
    expect(demoPalaces[8]?.minorStars.find((s) => s.name === 'Tiểu Hao')?.brightness).toBe('Đắc');
    expect(demoPalaces[9]?.minorStars.find((s) => s.name === 'Văn Xương')?.brightness).toBe('Bình');
    expect((bundle.activeSheet as Record<string, unknown>).yinYangLabelVi).toBe('Dương Nam');
    expect((bundle.activeSheet as Record<string, unknown>).amDuongLyVi).toBe('Âm Dương Thuận Lý');
    expect((bundle.activeSheet as Record<string, unknown>).menhCucRelationVi).toBe('Mệnh Thủy sinh Cục Mộc');
    expect(Array.isArray((bundle.activeSheet as Record<string, unknown>).structuredPatterns)).toBe(true);
    expect(Array.isArray((bundle.activeSheet as Record<string, unknown>).luuNguyetSihua)).toBe(true);
    expect(((bundle.activeSheet as Record<string, unknown>).luuNguyetSihua as unknown[]).length).toBe(12);
    expect((bundle.activeSheet as Record<string, unknown>).laiNhanCung).toBeTruthy();
    expect((bundle.activeSheet as Record<string, unknown>).dongHan).toBeTruthy();
    expect((bundle.activeSheet as Record<string, unknown>).daiHanSihua).toBeTruthy();
    const daiHanCycles = (bundle.activeSheet as Record<string, unknown>).daiHanCycles as Array<{
      index: number;
      branchIndex: number;
      startAge: number;
      endAge: number;
      startYear: number;
      endYear: number;
      isCurrent: boolean;
      transforms: Array<{ transform: string; starName: string; branchIndex: number }>;
    }>;
    expect(Array.isArray(daiHanCycles)).toBe(true);
    expect(daiHanCycles).toHaveLength(10);
    expect(daiHanCycles[0]!.index).toBe(1);
    expect(daiHanCycles[9]!.index).toBe(10);
    for (const cyc of daiHanCycles) {
      expect(cyc.endAge - cyc.startAge).toBe(9);
      expect(cyc.endYear - cyc.startYear).toBe(9);
      expect(cyc.transforms).toHaveLength(4);
    }
    const lnSummary = (bundle.activeSheet as Record<string, unknown>).luuNienSummary as {
      activeDaiHanPalaceBranch: number | null;
    };
    const currentCycle = daiHanCycles.find((c) => c.isCurrent);
    expect(currentCycle?.branchIndex).toBe(lnSummary.activeDaiHanPalaceBranch);
    expect((bundle.activeSheet as Record<string, unknown>).dinhTapReport).toBeTruthy();
    expect(bundle.domainSections).toHaveLength(7);
    expect(bundle.rawCanonicalChartJson).toBe('');
    expect(bundle.totalKbRulesLoaded).toBeGreaterThanOrEqual(1500);
    expect(bundle.totalQuestionsLoaded).toBeGreaterThanOrEqual(96);

    // Verify V2-M4 Minor #1 fix: toan-thu silo CORE-LUUNIEN chip uses Toàn Thư source (zero Nghiệm Lý leak)
    const toanThuRes = await chartBundleRoute.fetch(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...DEMO_BIRTH_INPUT, activeSilo: 'toan-thu', includeXray: true }),
      }),
    );
    expect(toanThuRes.status).toBe(200);
    const toanThuJson = (await toanThuRes.json()) as {
      domainSections: Array<{ id: string; items: Array<{ nodeId: string; classicalSource: string }> }>;
    };
    const sec7 = toanThuJson.domainSections.find((s) => s.id === 'van-han-luu-nien');
    const luuNienChip = sec7?.items.find((it) => it.nodeId.startsWith('CORE-LUUNIEN-'));
    expect(luuNienChip?.classicalSource).toContain('Toàn Thư');
    expect(luuNienChip?.classicalSource).not.toContain('Nghiệm Lý');

    const provenanceChips = (bundle.allProvenanceChips as Array<{ domain?: string; silo?: string; nodeId?: string }>) ?? [];
    const chipDomains = new Set(provenanceChips.map((c) => c.domain).filter(Boolean));
    for (const dom of ['huynh_de', 'tu_tuc', 'no_boc', 'phu_mau']) {
      expect(chipDomains.has(dom), `Expected demo bundle provenance for domain ${dom}`).toBe(true);
    }
    expect(
      provenanceChips.some((c) => c.silo === 'cross' || /^KBR-CR-/i.test(c.nodeId ?? '')),
      'Expected >= 1 cross-silo provenance chip in demo bundle',
    ).toBe(true);

    const crossChips = bundle.allProvenanceChips.filter(
      (chip: { silo?: string; classicalStatus?: string }) =>
        chip.silo === 'cross' && chip.classicalStatus === 'editorial_synthesis',
    );
    expect(crossChips.length).toBeGreaterThan(0);
    for (const chip of crossChips) {
      expect(chip.classicalSource).toContain('Tổng hợp Tử Vi và Bát Tự');
    }

    const financialCross = crossChips.filter((chip: { domain?: string }) => chip.domain === 'tai');
    for (const chip of financialCross) {
      expect(chip.claimVi).not.toMatch(/ziwei:|bazi:/);
      expect(chip.classicalSource).toContain('Tổng hợp');
    }

    // Verify M1 BaziChartIR enriched fields are surfaced
    expect(bundle.bazi.pillars[0]?.trangSinhVi).toBeTruthy();
    expect(bundle.bazi.daiVanStartDetail?.nominalStartAge).toBe(9);
    expect(bundle.bazi.phuUcDungThan?.dungThanElementVi).toBeTruthy();
    expect(bundle.bazi.phuUcDungThan?.kyThanElementsVi.length).toBeGreaterThan(0);
    expect(bundle.bazi.taiYuan?.labelVi).toBeTruthy();
    expect(bundle.bazi.mingGong?.labelVi).toBeTruthy();
    expect(Array.isArray(bundle.bazi.thanSat)).toBe(true);
    expect(bundle.bazi.daiVanList[0]?.startYear).toBeDefined();
    expect(bundle.bazi.daiVanList[0]?.tuanKhongVi).toBeTruthy();

    // Verify 1968 Sài Gòn UTC+8 & 1996 Hà Nội -> TP.HCM Vincenty
    const saigonRes = await chartBundleRoute.fetch(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          ...DEMO_BIRTH_INPUT,
          year: 1968,
          month: 5,
          day: 15,
          hour: 1,
          minute: 15,
          birthLocation: 'Sài Gòn',
          currentLocation: 'Đà Lạt, Lâm Đồng',
        }),
      }),
    );
    const saigonJson = (await saigonRes.json()) as {
      temporal: { timezone: { utcOffsetSeconds: number }; trueSolarTime: { shichenBranch: number } };
    };
    expect(saigonJson.temporal.timezone.utcOffsetSeconds).toBe(28_800);
    expect(saigonJson.temporal.trueSolarTime.shichenBranch).toBe(0);
  });

  it('executes stateless /api/rectification/{init,step} without leaking likelihoodMatrixMicro or Địa Chi', async () => {
    const initRes = await rectInitRoute.fetch(
      new Request('http://localhost/api/rectification/init', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: { ...DEMO_BIRTH_INPUT, birthTimeMode: 'UNKNOWN', hospitalVerifiedHour: false },
        }),
      }),
    );
    expect(initRes.status).toBe(200);
    assertSecurityHeaders(initRes, 'POST /api/rectification/init');
    const initText = await initRes.text();
    expect(initText).not.toContain('likelihoodMatrixMicro');
    expect(initText).not.toContain('chartPredicates');
    expect(initText).not.toContain('compiledBank');

    const initJson = JSON.parse(initText) as {
      nextQuestion: { id: string; options: Array<{ id: string }> };
    };
    expect(initJson.nextQuestion).toBeTruthy();

    const stepRes = await rectStepRoute.fetch(
      new Request('http://localhost/api/rectification/step', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: { ...DEMO_BIRTH_INPUT, birthTimeMode: 'UNKNOWN', hospitalVerifiedHour: false },
          answers: [{ questionId: initJson.nextQuestion.id, optionId: initJson.nextQuestion.options[0]!.id }],
        }),
      }),
    );
    expect(stepRes.status).toBe(200);
    const stepJson = (await stepRes.json()) as {
      askedCount: number;
      confidence: number;
      posteriorDistribution: unknown[];
    };
    expect(stepJson.askedCount).toBe(1);
    expect(typeof stepJson.confidence).toBe('number');
    expect(stepJson.posteriorDistribution).toHaveLength(12);
  });

  it('evaluates deterministic 2-chart synastry via POST /api/hop-ban with security headers', async () => {
    const hopRes = await hopBanRoute.fetch(
      new Request('http://localhost/api/hop-ban', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          personA: DEMO_BIRTH_INPUT,
          personB: {
            ...DEMO_BIRTH_INPUT,
            name: 'Trần Thu Hà',
            gender: 'female',
            year: 1998,
            month: 4,
            day: 16,
            hour: 10,
            minute: 30,
          },
          activeSilo: 'nam-phai',
          targetYear: 2026,
        }),
      }),
    );
    expect(hopRes.status).toBe(200);
    assertSecurityHeaders(hopRes, 'POST /api/hop-ban');
    const hopJson = (await hopRes.json()) as {
      crossPhiHoaFlights: unknown[];
      honNhan: { totalScore: number; pillars: unknown[] };
      hopTac: { totalScore: number; pillars: unknown[] };
      chaMeConCai: { mode: string; totalScore: number; pillars: unknown[] };
      personA: { phuMauMajorStars: string[]; tuTucMajorStars: string[] };
    };
    expect(hopJson.crossPhiHoaFlights).toHaveLength(8);
    expect(hopJson.honNhan.pillars).toHaveLength(5);
    expect(hopJson.hopTac.pillars).toHaveLength(5);
    expect(hopJson.chaMeConCai.mode).toBe('CHA_ME_CON_CAI');
    expect(hopJson.chaMeConCai.pillars).toHaveLength(5);
    expect(hopJson.honNhan.totalScore).toBeGreaterThanOrEqual(15);
    expect(hopJson.hopTac.totalScore).toBeGreaterThanOrEqual(15);
    expect(hopJson.chaMeConCai.totalScore).toBeGreaterThanOrEqual(15);
    expect(hopJson.chaMeConCai.totalScore).toBeLessThanOrEqual(99);
    expect(Array.isArray(hopJson.personA.phuMauMajorStars)).toBe(true);
    expect(Array.isArray(hopJson.personA.tuTucMajorStars)).toBe(true);

    // Explicit mode: 'CHA_ME_CON_CAI' & identical dates edge case
    const famRes = await hopBanRoute.fetch(
      new Request('http://localhost/api/hop-ban', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mode: 'CHA_ME_CON_CAI',
          personA: { ...DEMO_BIRTH_INPUT, year: 1978, name: 'Phụ Huynh' },
          personB: { ...DEMO_BIRTH_INPUT, year: 1978, name: 'Con' },
          activeSilo: 'nam-phai',
          targetYear: 2026,
        }),
      }),
    );
    expect(famRes.status).toBe(200);
    const famJson = (await famRes.json()) as {
      mode?: string;
      chaMeConCai: { totalScore: number; pillars: unknown[] };
    };
    expect(famJson.mode).toBe('CHA_ME_CON_CAI');
    expect(famJson.chaMeConCai.pillars).toHaveLength(5);
    expect(famJson.chaMeConCai.totalScore).toBeGreaterThanOrEqual(15);
    expect(famJson.chaMeConCai.totalScore).toBeLessThanOrEqual(99);

    // Invalid mode values strictly rejected with HTTP 400 VALIDATION_ERROR
    for (const badMode of ['INVALID', null, '', 123, {}]) {
      const badRes = await hopBanRoute.fetch(
        new Request('http://localhost/api/hop-ban', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            mode: badMode,
            personA: DEMO_BIRTH_INPUT,
            personB: DEMO_BIRTH_INPUT,
            activeSilo: 'nam-phai',
            targetYear: 2026,
          }),
        }),
      );
      expect(badRes.status).toBe(400);
      const badBody = (await badRes.json()) as { error?: { code?: string } };
      expect(badBody.error?.code).toBe('VALIDATION_ERROR');
    }
  });

  it('enforces 405 Method Not Allowed, 413 Payload Too Large, and 429 Rate Limit with Retry-After', async () => {
    const method405 = await chartBundleRoute.fetch(new Request('http://localhost/api/chart/bundle', { method: 'GET' }));
    expect(method405.status).toBe(405);
    expect(method405.headers.get('allow')).toContain('POST');
    assertSecurityHeaders(method405, '405 /api/chart/bundle');

    const bigPayload = JSON.stringify({ ...DEMO_BIRTH_INPUT, name: 'A'.repeat(40_000) });
    const tooLarge413 = await chartBundleRoute.fetch(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: bigPayload,
      }),
    );
    expect(tooLarge413.status).toBe(413);
    assertSecurityHeaders(tooLarge413, '413 /api/chart/bundle');

    process.env.RATE_LIMIT_MAX = '3';
    process.env.RATE_LIMIT_WINDOW_MS = '5000';
    for (let i = 0; i < 3; i++) {
      const ok = await locationsRoute.fetch(
        new Request('http://localhost/api/locations?q=Ha&limit=1', {
          headers: { 'x-forwarded-for': '203.0.113.9' },
        }),
      );
      expect(ok.status).toBe(200);
    }
    const limited = await locationsRoute.fetch(
      new Request('http://localhost/api/locations?q=Ha&limit=1', {
        headers: { 'x-forwarded-for': '203.0.113.9' },
      }),
    );
    expect(limited.status).toBe(429);
    expect(limited.headers.get('retry-after')).toBeTruthy();
    assertSecurityHeaders(limited, '429 /api/locations');
  });

  it('guarantees zero birth-hour palace/Chi leaks across all 7 domain sections in INVARIANT_INTERSECTION mode', async () => {
    const res = await chartBundleRoute.fetch(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: {
            ...DEMO_BIRTH_INPUT,
            birthTimeMode: 'UNKNOWN',
            hospitalVerifiedHour: false,
            lockedShichenBranch: null,
          },
          rectStatus: 'INVARIANT_INTERSECTION',
          rectAnswers: [],
          includeXray: true,
        }),
      }),
    );
    expect(res.status).toBe(200);
    assertSecurityHeaders(res, 'POST /api/chart/bundle INVARIANT_INTERSECTION');

    const bundle = (await res.json()) as {
      domainSections: Array<{
        id: string;
        items: Array<{ nodeId: string; badgeText: string; claimVi: string }>;
      }>;
    };

    const byId = new Map(bundle.domainSections.map((s) => [s.id, s]));
    const thiendiChip = byId.get('phuong-vi-di-cu')?.items[0];
    const luunienChip = byId.get('van-han-luu-nien')?.items[0];
    expect(thiendiChip?.nodeId).toBe('INVARIANT-THIENDI-PENDING');
    expect(luunienChip?.nodeId).toBe('INVARIANT-LUUNIEN-2026');

    // No pending fallback chip should leak an arbitrary representative branch or palace name
    const pendingChips = bundle.domainSections
      .flatMap((s) => s.items)
      .filter((item) => item.nodeId.startsWith('INVARIANT-'));
    expect(pendingChips.length).toBeGreaterThanOrEqual(2);
    for (const chip of pendingChips) {
      expect(chip.badgeText).not.toMatch(/ĐH \d+–\d+/);
      expect(chip.badgeText).not.toMatch(/Hướng Cung (Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)/);
      expect(chip.claimVi).not.toMatch(/Cung Thiên Di tại (Giáp|Ất|Bính|Đinh|Mậu|Kỷ|Canh|Tân|Nhâm|Quý)/);
    }
  });

  it('handles extreme calendar boundaries, Vietnamese leap months, pre-1975 Saigon UTC+8, Late Tý, and identical Hợp bàn cleanly', async () => {
    const boundaryCases = [
      { label: 'lower-bound-1900-01-01', year: 1900, month: 1, day: 1, hour: 0, minute: 5, birthLocation: 'Hà Nội' },
      { label: 'upper-bound-2100-12-31', year: 2100, month: 12, day: 31, hour: 22, minute: 30, birthLocation: 'Hà Nội' },
      { label: 'leap-1985', year: 1985, month: 4, day: 16, hour: 10, minute: 0, birthLocation: 'Huế' },
      { label: 'leap-1995', year: 1995, month: 10, day: 1, hour: 14, minute: 15, birthLocation: 'Đà Nẵng' },
      { label: 'leap-2025', year: 2025, month: 8, day: 1, hour: 8, minute: 0, birthLocation: 'TP.HCM' },
      { label: 'saigon-1968-utc8', year: 1968, month: 5, day: 15, hour: 12, minute: 0, birthLocation: 'Sài Gòn' },
      { label: 'hanoi-1968-utc7', year: 1968, month: 5, day: 15, hour: 12, minute: 0, birthLocation: 'Hà Nội' },
    ];

    const tzOffsets: Record<string, number> = {};
    for (const bc of boundaryCases) {
      const res = await chartBundleRoute.fetch(
        new Request('http://localhost/api/chart/bundle', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ ...DEMO_BIRTH_INPUT, ...bc }),
        }),
      );
      expect(res.status, bc.label).toBe(200);
      assertSecurityHeaders(res, bc.label);
      const json = (await res.json()) as {
        temporal: { timezone: { utcOffsetSeconds: number } };
        activeSheet: { palacesByBranch: unknown[] };
      };
      expect(json.activeSheet.palacesByBranch).toHaveLength(12);
      tzOffsets[bc.label] = json.temporal.timezone.utcOffsetSeconds;
    }
    // Pre-1975 Saigon (UTC+8 = 28800s) vs Hanoi (UTC+7 = 25200s) historical timezone invariant
    expect(tzOffsets['saigon-1968-utc8']).toBe(28800);
    expect(tzOffsets['hanoi-1968-utc7']).toBe(25200);

    // Late Tý (23:30) next-day vs current-day produces distinct day pillars
    const lateNext = await chartBundleRoute.fetch(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...DEMO_BIRTH_INPUT, hour: 23, minute: 30, lateZiPolicy: 'next-day' }),
      }),
    );
    const lateCurr = await chartBundleRoute.fetch(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ...DEMO_BIRTH_INPUT, hour: 23, minute: 30, lateZiPolicy: 'current-day' }),
      }),
    );
    expect(lateNext.status).toBe(200);
    expect(lateCurr.status).toBe(200);
    const jNext = (await lateNext.json()) as { temporal: { pillars: { dayPillar: { labelVi: string } } } };
    const jCurr = (await lateCurr.json()) as { temporal: { pillars: { dayPillar: { labelVi: string } } } };
    expect(jNext.temporal.pillars.dayPillar.labelVi).not.toBe(jCurr.temporal.pillars.dayPillar.labelVi);

    // Identical personA === personB in /api/hop-ban must succeed cleanly without NaN or 500
    const sameRes = await hopBanRoute.fetch(
      new Request('http://localhost/api/hop-ban', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          personA: DEMO_BIRTH_INPUT,
          personB: DEMO_BIRTH_INPUT,
          activeSilo: 'nam-phai',
          targetYear: 2026,
        }),
      }),
    );
    expect(sameRes.status).toBe(200);
    const sameJson = (await sameRes.json()) as { honNhan: { totalScore: number }; hopTac: { totalScore: number } };
    expect(Number.isFinite(sameJson.honNhan.totalScore)).toBe(true);
    expect(Number.isFinite(sameJson.hopTac.totalScore)).toBe(true);
  });

  it('rejects ASCII control characters, non-object JSON arrays, and handles prototype-pollution keys safely', async () => {
    const controlPayloads = [
      { ...DEMO_BIRTH_INPUT, name: 'Nguyễn\u0000A' },
      { ...DEMO_BIRTH_INPUT, name: '\u0085Nguyễn A' },
      { ...DEMO_BIRTH_INPUT, name: 'Nguyễn\u0085A' },
      { ...DEMO_BIRTH_INPUT, name: 'Nguyễn A\u0085' },
      { ...DEMO_BIRTH_INPUT, birthLocation: 'Hà Nội\r\nX-Inject: 1' },
      { ...DEMO_BIRTH_INPUT, currentLocation: 'Sài Gòn\u001b[31m' },
      { ...DEMO_BIRTH_INPUT, careerCategory: 'tech\u007f' },
      { ...DEMO_BIRTH_INPUT, id: 'bad\nid' },
    ];
    for (const payload of controlPayloads) {
      const res = await chartBundleRoute.fetch(
        new Request('http://localhost/api/chart/bundle', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
        }),
      );
      expect(res.status).toBe(400);
      assertSecurityHeaders(res, '400 control-char');
    }

    for (const loc of ['Hà\u0000Nội', 'Hà\u0085Nội', '\u0085Hà Nội']) {
      const calCtrl = await calendarConvertRoute.fetch(
        new Request('http://localhost/api/calendar/convert', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ mode: 'solar-to-lunar', year: 1995, month: 6, day: 15, location: loc }),
        }),
      );
      expect(calCtrl.status).toBe(400);
    }

    for (const q of ['\u0085Công việc năm nay thế nào?', 'Công việc\u0085 năm nay?', 'Công việc năm nay?\u0085']) {
      const askCtrl = await expertAskRoute.fetch(
        new Request('http://localhost/api/expert/ask', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            birthInput: DEMO_BIRTH_INPUT,
            questionText: q,
          }),
        }),
      );
      expect(askCtrl.status).toBe(400);
    }

    const tnCtrl = await trachNhatRoute.fetch(
      new Request('http://localhost/api/trach-nhat', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          startDate: '2026-05-01',
          endDate: '2026-05-07',
          activity: 'KHAI_TRUONG',
          location: 'Hà\u0085Nội',
        }),
      }),
    );
    expect(tnCtrl.status).toBe(400);

    // Bonus B3-4: /api/expert/ask with targetYear=2100 + "Sang năm" clamps focusYear to 2100
    const ask2100 = await expertAskRoute.fetch(
      new Request('http://localhost/api/expert/ask', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: { ...DEMO_BIRTH_INPUT, targetYear: 2100 },
          questionText: 'Sang năm công việc thế nào?',
        }),
      }),
    );
    expect(ask2100.status).toBe(200);
    const ask2100Json = (await ask2100.json()) as { answer: { focusYear: number } };
    expect(ask2100Json.answer.focusYear).toBe(2100);

    const arrBody = await chartBundleRoute.fetch(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '[]',
      }),
    );
    expect(arrBody.status).toBe(400);

    // Prototype pollution keys must never pollute Object.prototype or crash handler
    const demoRaw = JSON.stringify(DEMO_BIRTH_INPUT);
    const rawProtoPayload = `{"__proto__":{"polluted":true},"constructor":{"prototype":{"polluted":true}},${demoRaw.slice(1)}`;
    expect(rawProtoPayload.includes('"__proto__"')).toBe(true);
    const protoRes = await chartBundleRoute.fetch(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: rawProtoPayload,
      }),
    );
    expect(protoRes.status).toBe(200);
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();
  });

  it('maintains spotless Vietnamese reading prose (0 undefined/NaN/placeholder leaks, all 7 non-empty chapters) across 24 stratified charts in both silos', async () => {
    const PROSE_CORRUPTION_RE = /\b(undefined|NaN)\b|\[object Object\]|\$\{|\{\{|\s{3,}/;
    const locations = ['Hà Nội', 'Sài Gòn', 'Huế', 'Đà Nẵng', 'Cần Thơ', 'Hải Phòng'];
    const silos = ['nam-phai', 'toan-thu'] as const;

    let vcdCount = 0;
    for (let i = 0; i < 24; i++) {
      const year = 1954 + i * 3; // 1954..2023 covering pre-1975, leap years, modern
      const month = (i % 12) + 1;
      const day = ((i * 5) % 27) + 1;
      const hour = (i * 2) % 24;
      const gender = i % 2 === 0 ? 'male' : 'female';
      const activeSilo = silos[i % 2]!;
      const birthLocation = locations[i % locations.length]!;

      const res = await chartBundleRoute.fetch(
        new Request('http://localhost/api/chart/bundle', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            ...DEMO_BIRTH_INPUT,
            name: `Hồ sơ kiểm định ${i + 1}`,
            year,
            month,
            day,
            hour,
            minute: (i * 11) % 60,
            gender,
            activeSilo,
            birthLocation,
            currentLocation: locations[(i + 2) % locations.length]!,
            includeXray: true,
          }),
        }),
      );
      expect(res.status, `chart #${i}`).toBe(200);
      const bundle = (await res.json()) as {
        activeSheet: {
          palacesByBranch: Array<{ isMenh: boolean; voChinhDieu: boolean }>;
          structuredPatterns?: Array<{ nameVi: string; descriptionVi: string }>;
        };
        domainSections: Array<{
          id: string;
          titleVi: string;
          items: Array<{ badgeText: string; claimVi: string; adviceVi?: string }>;
        }>;
        bazi: { dieuHauSummaryVi: string; strengthLabelVi: string };
      };

      if (bundle.activeSheet.palacesByBranch.some((p) => p.isMenh && p.voChinhDieu)) {
        vcdCount += 1;
      }

      expect(bundle.domainSections.length, `chart #${i} chapters`).toBe(7);
      for (const sec of bundle.domainSections) {
        expect(sec.items.length, `chart #${i} chapter ${sec.id}`).toBeGreaterThan(0);
        for (const item of sec.items) {
          expect(item.claimVi.trim().length, `chart #${i} ${sec.id} claim`).toBeGreaterThan(10);
          expect(item.claimVi, `chart #${i} ${sec.id} claim corruption`).not.toMatch(PROSE_CORRUPTION_RE);
          if (item.adviceVi) {
            expect(item.adviceVi, `chart #${i} ${sec.id} advice corruption`).not.toMatch(PROSE_CORRUPTION_RE);
          }
          expect(item.badgeText, `chart #${i} ${sec.id} badge corruption`).not.toMatch(PROSE_CORRUPTION_RE);
        }
      }
      expect(bundle.bazi.dieuHauSummaryVi).not.toMatch(PROSE_CORRUPTION_RE);
      for (const pat of bundle.activeSheet.structuredPatterns ?? []) {
        expect(pat.descriptionVi).not.toMatch(PROSE_CORRUPTION_RE);
      }
    }
    expect(vcdCount).toBeGreaterThan(0);
  });

  it('bounds rate-limit bucket memory via FIFO eviction even under 5,200+ active distinct-IP flood', () => {
    resetRateLimitStore();
    process.env.RATE_LIMIT_MAX = '60';
    process.env.RATE_LIMIT_WINDOW_MS = '60000';
    for (let i = 0; i < 5_200; i++) {
      const ip = `10.${(i >> 16) & 255}.${(i >> 8) & 255}.${i & 255}`;
      const res = checkRateLimit(
        new Request('http://localhost/api/health', { headers: { 'x-vercel-forwarded-for': ip } }),
        'flood-test',
      );
      expect(res).toBeNull();
    }
    expect(getRateLimitBucketCount()).toBeLessThanOrEqual(5_000);
    expect(getRateLimitBucketCount()).toBeGreaterThanOrEqual(4_000);
  });

  it('T2: clamps age to [0, 120] on POST /api/rectification/init for centenarian (1900, 1905, 1906) and current/future (2026, 2100) birth years', async () => {
    const cases = [
      { year: 1900, expectedPrefix: 'RB-41P-' },
      { year: 1905, expectedPrefix: 'RB-41P-' },
      { year: 1906, expectedPrefix: 'RB-41P-' },
      { year: 2026, expectedPrefix: 'RB-U18-' },
      { year: 2100, expectedPrefix: 'RB-U18-' },
    ];
    for (const tc of cases) {
      const res = await rectInitRoute.fetch(
        new Request('http://localhost/api/rectification/init', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            birthInput: {
              ...DEMO_BIRTH_INPUT,
              year: tc.year,
              birthTimeMode: 'UNKNOWN',
              hospitalVerifiedHour: false,
            },
          }),
        }),
      );
      expect(res.status, `year=${tc.year}`).toBe(200);
      assertSecurityHeaders(res, `POST /api/rectification/init (${tc.year})`);
      const data = (await res.json()) as {
        nextQuestion: { id: string } | null;
        questions: Array<{ id: string }>;
      };
      expect(data.nextQuestion, `nextQuestion null for year=${tc.year}`).not.toBeNull();
      expect(data.nextQuestion!.id.startsWith(tc.expectedPrefix), `year=${tc.year} next=${data.nextQuestion!.id}`).toBe(true);
      expect(data.questions.length).toBeGreaterThanOrEqual(1);
      for (const q of data.questions) {
        expect(q.id.startsWith(tc.expectedPrefix), `year=${tc.year} leak=${q.id}`).toBe(true);
      }
    }
  });

  it('T3: rejects duplicate questionId replay (400 VALIDATION_ERROR) and out-of-cohort questionId injection (400 INVALID_RECTIFICATION_ANSWER) on POST /api/rectification/step', async () => {
    const unknownCohort1824 = {
      ...DEMO_BIRTH_INPUT,
      year: 2005,
      birthTimeMode: 'UNKNOWN',
      hospitalVerifiedHour: false,
    };

    // 1. Duplicate questionId submitted 3x -> HTTP 400 VALIDATION_ERROR
    const dupRes = await rectStepRoute.fetch(
      new Request('http://localhost/api/rectification/step', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: unknownCohort1824,
          answers: [
            { questionId: 'RB-1824-01', optionId: 'Y18_Q1_A' },
            { questionId: 'RB-1824-01', optionId: 'Y18_Q1_A' },
            { questionId: 'RB-1824-01', optionId: 'Y18_Q1_A' },
          ],
        }),
      }),
    );
    expect(dupRes.status).toBe(400);
    const dupBody = (await dupRes.json()) as { error?: { code?: string; message?: string } };
    expect(dupBody.error?.code).toBe('VALIDATION_ERROR');

    // 2. Out-of-cohort questionId (41_PLUS RB-41P-01 for year 2005 age 21) -> HTTP 400 INVALID_RECTIFICATION_ANSWER
    const crossCohortRes = await rectStepRoute.fetch(
      new Request('http://localhost/api/rectification/step', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: unknownCohort1824,
          answers: [{ questionId: 'RB-41P-01', optionId: 'S41_Q1_A' }],
        }),
      }),
    );
    expect(crossCohortRes.status).toBe(400);
    const crossBody = (await crossCohortRes.json()) as { error?: { code?: string; message?: string } };
    expect(crossBody.error?.code).toBe('INVALID_RECTIFICATION_ANSWER');
  });

  it('T4: [HIGH-2] POST /api/hop-ban handles overseas/abbreviated currentLocation & birthLocation (Tokyo, TP.HCM, Paris) with 200 OK (0 HTTP 500s) and canonicalizes UNKNOWN dummy hours', async () => {
    const locationCases = [
      {
        label: 'currentLocation=Tokyo',
        personA: { ...DEMO_BIRTH_INPUT, birthLocation: 'Hà Nội', currentLocation: 'Tokyo' },
        personB: { ...DEMO_BIRTH_INPUT, year: 1992, month: 8, day: 20, hour: 14, minute: 0, gender: 'female', birthLocation: 'Hà Nội', currentLocation: 'Hà Nội' },
      },
      {
        label: 'currentLocation=TP.HCM',
        personA: { ...DEMO_BIRTH_INPUT, birthLocation: 'Hà Nội', currentLocation: 'TP.HCM' },
        personB: { ...DEMO_BIRTH_INPUT, year: 1992, month: 8, day: 20, hour: 14, minute: 0, gender: 'female', birthLocation: 'Hà Nội', currentLocation: 'TP.HCM' },
      },
      {
        label: 'birthLocation=Tokyo,currentLocation=Paris',
        personA: { ...DEMO_BIRTH_INPUT, birthLocation: 'Tokyo', currentLocation: 'Paris' },
        personB: { ...DEMO_BIRTH_INPUT, year: 1992, month: 8, day: 20, hour: 14, minute: 0, gender: 'female', birthLocation: 'Paris', currentLocation: 'Tokyo' },
      },
    ];

    for (const tc of locationCases) {
      resetRateLimitStore();
      const res = await hopBanRoute.fetch(
        new Request('http://localhost/api/hop-ban', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            personA: tc.personA,
            personB: tc.personB,
            activeSilo: 'nam-phai',
            targetYear: 2026,
          }),
        }),
      );
      expect(res.status, tc.label).toBe(200);
      assertSecurityHeaders(res, `POST /api/hop-ban (${tc.label})`);
      const json = (await res.json()) as { honNhan: { totalScore: number }; hopTac: { totalScore: number } };
      expect(Number.isFinite(json.honNhan.totalScore), tc.label).toBe(true);
      expect(Number.isFinite(json.hopTac.totalScore), tc.label).toBe(true);
    }

    // UNKNOWN + lockedShichenBranch=0 dummy-hour invariance across 0:00 vs 23:30 in /api/hop-ban
    const mkUnknownLocked = (hour: number, minute: number) => ({
      ...DEMO_BIRTH_INPUT,
      year: 1990,
      month: 6,
      day: 15,
      hour,
      minute,
      birthLocation: 'Hà Nội',
      currentLocation: 'Tokyo',
      birthTimeMode: 'UNKNOWN',
      hospitalVerifiedHour: false,
      lockedShichenBranch: 0,
    });
    const hb0Res = await hopBanRoute.fetch(
      new Request('http://localhost/api/hop-ban', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          personA: mkUnknownLocked(0, 0),
          personB: { ...DEMO_BIRTH_INPUT, gender: 'female', birthLocation: 'Hà Nội', currentLocation: 'Hà Nội' },
          activeSilo: 'nam-phai',
          targetYear: 2026,
        }),
      }),
    );
    const hb23Res = await hopBanRoute.fetch(
      new Request('http://localhost/api/hop-ban', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          personA: mkUnknownLocked(23, 30),
          personB: { ...DEMO_BIRTH_INPUT, gender: 'female', birthLocation: 'Hà Nội', currentLocation: 'Hà Nội' },
          activeSilo: 'nam-phai',
          targetYear: 2026,
        }),
      }),
    );
    expect(hb0Res.status).toBe(200);
    expect(hb23Res.status).toBe(200);
    expect(await hb0Res.text()).toBe(await hb23Res.text());
  });

  it('blocks cross-site, mismatched Origin, and headerless VERCEL=1 requests on internal UI APIs while allowing same-origin', async () => {
    const crossSiteRes = await chartBundleRoute.fetch(
      new Request('https://vanmenh-tuvi.vercel.app/api/chart/bundle', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'sec-fetch-site': 'cross-site',
          host: 'vanmenh-tuvi.vercel.app',
        },
        body: JSON.stringify(DEMO_BIRTH_INPUT),
      }),
    );
    expect(crossSiteRes.status).toBe(403);
    expect(((await crossSiteRes.json()) as { error: { code: string } }).error.code).toBe('FORBIDDEN_ORIGIN');

    const badOriginRes = await hopBanRoute.fetch(
      new Request('https://vanmenh-tuvi.vercel.app/api/hop-ban', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'https://evil-clone.example.com',
          host: 'vanmenh-tuvi.vercel.app',
        },
        body: JSON.stringify({}),
      }),
    );
    expect(badOriginRes.status).toBe(403);

    const prevVercel = process.env.VERCEL;
    process.env.VERCEL = '1';
    try {
      const headerlessRes = await chartBundleRoute.fetch(
        new Request('https://vanmenh-tuvi.vercel.app/api/chart/bundle', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            host: 'vanmenh-tuvi.vercel.app',
          },
          body: JSON.stringify(DEMO_BIRTH_INPUT),
        }),
      );
      expect(headerlessRes.status).toBe(403);

      const sameOriginRes = await chartBundleRoute.fetch(
        new Request('https://vanmenh-tuvi.vercel.app/api/chart/bundle', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            host: 'vanmenh-tuvi.vercel.app',
            origin: 'https://vanmenh-tuvi.vercel.app',
            'sec-fetch-site': 'same-origin',
          },
          body: JSON.stringify(DEMO_BIRTH_INPUT),
        }),
      );
      expect(sameOriginRes.status).toBe(200);
    } finally {
      if (prevVercel === undefined) {
        delete process.env.VERCEL;
      } else {
        process.env.VERCEL = prevVercel;
      }
    }
  });

  it('PR A2: POST /api/expert/deep-read returns 404, POST /api/expert/reading-agent enforces enhanceToken without loading kb/vanmenh_rules.json, and api/ function count stays <= 12', async () => {
    const prevSecret = process.env.ENHANCE_TOKEN_SECRET;
    process.env.ENHANCE_TOKEN_SECRET = 'test-api-handler-enhance-secret-32b';

    try {
      // 1. Dead deep-read route returns 404 + X-Request-Id
      const deepRes = await expertAskRoute.fetch(
        new Request('http://localhost/api/expert/deep-read', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({}),
        }),
      );
      expect(deepRes.status).toBe(404);
      expect(deepRes.headers.get('X-Request-Id')).toBeTruthy();

      // 2. Sample Zero-PII packet & token
      const samplePacket = {
        schemaVersion: '1.0.0' as const,
        topic: 'nghe-nghiep' as const,
        topicLabelVi: 'Nghề nghiệp & Công danh',
        silo: 'nam-phai' as const,
        hourKnown: true,
        palaceName: 'Quan Lộc' as const,
        facts: [],
        matchedRules: [],
        blockedOrAbstained: [],
        allowedSourceIds: [],
        allowedSourceBySystem: {
          'tuvi-nam-phai': [],
          'bazi-zbzq': [],
        },
        crossCheck: null,
        uncertainty: {
          hourKnown: true,
          hourCertaintyMode: 'EXACT_TIME' as const,
          hasMatchedTuViRule: false,
          hasDeterminedBazi: false,
          missingSourceIds: [],
        },
      };
      const packetHash = computePacketHash(samplePacket);
      const validToken = signEnhanceToken(
        {
          chartSha256: computeChartSha256({ 'nghe-nghiep': packetHash }),
          topicHashes: { 'nghe-nghiep': packetHash },
        },
        { secret: process.env.ENHANCE_TOKEN_SECRET },
      );

      // 2a. Invalid signature -> 401
      const badSigRes = await expertAskRoute.fetch(
        new Request('http://localhost/api/expert/reading-agent', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            topic: 'nghe-nghiep',
            enhanceToken: `${validToken.split('.')[0]}.aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa`,
            packet: samplePacket,
          }),
        }),
      );
      expect(badSigRes.status).toBe(401);
      expect(badSigRes.headers.get('X-Request-Id')).toBeTruthy();

      // 2b. Expired token -> 401
      const expiredToken = signEnhanceToken(
        {
          chartSha256: computeChartSha256({ 'nghe-nghiep': packetHash }),
          topicHashes: { 'nghe-nghiep': packetHash },
          exp: Math.floor(Date.now() / 1000) - 60,
        },
        { secret: process.env.ENHANCE_TOKEN_SECRET },
      );
      const expiredRes = await expertAskRoute.fetch(
        new Request('http://localhost/api/expert/reading-agent', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            topic: 'nghe-nghiep',
            enhanceToken: expiredToken,
            packet: samplePacket,
          }),
        }),
      );
      expect(expiredRes.status).toBe(401);

      // 2c. Packet hash mismatch -> 403
      const mismatchRes = await expertAskRoute.fetch(
        new Request('http://localhost/api/expert/reading-agent', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            topic: 'nghe-nghiep',
            enhanceToken: validToken,
            packet: { ...samplePacket, silo: 'toan-thu' },
          }),
        }),
      );
      expect(mismatchRes.status).toBe(403);

      // 3. Valid token succeeds WITHOUT Turnstile re-challenge AND WITHOUT loading kb/vanmenh_rules.json (cold module check)
      vi.resetModules();
      const freshData = await import('../../api/_lib/data.js');
      const freshExpert = (await import('../../api/expert/[action].js')).default;
      expect(freshData.getDataAssetLoadState().kbRules).toBe(false);

      const okRes = await freshExpert.fetch(
        new Request('http://localhost/api/expert/reading-agent', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            topic: 'nghe-nghiep',
            enhanceToken: validToken,
            packet: samplePacket,
          }),
        }),
      );
      expect(okRes.status).toBe(200);
      expect(okRes.headers.get('X-Request-Id')).toBeTruthy();
      const okJson = (await okRes.json()) as { ok: boolean; topic: string; mode: string; cacheStatus: string };
      expect(okJson.ok).toBe(true);
      expect(okJson.topic).toBe('nghe-nghiep');
      expect(okJson.mode).toBe('deterministic_fallback');
      expect(freshData.getDataAssetLoadState().kbRules).toBe(false);
      expect(freshData.getDataAssetLoadState().rectification).toBe(false);
      expect(freshData.getDataAssetLoadState().zhouyi).toBe(false);

      // 4. Assert Vercel serverless function count under api/ (excluding api/_lib/) stays <= 12
      const countApiRoutes = (dir: string): number => {
        let count = 0;
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          if (entry.name === '_lib') continue;
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            count += countApiRoutes(full);
          } else if (entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts')) {
            count += 1;
          }
        }
        return count;
      };
      expect(countApiRoutes(path.resolve(process.cwd(), 'api'))).toBeLessThanOrEqual(12);

      // 5. Security CWE-1427 regression: client-supplied poisoned supportingExcerpts are IGNORED and derived server-side only
      const prevUpstashUrl = process.env.UPSTASH_REDIS_REST_URL;
      const prevUpstashTok = process.env.UPSTASH_REDIS_REST_TOKEN;
      process.env.UPSTASH_REDIS_REST_URL = 'https://cache.upstash.io';
      process.env.UPSTASH_REDIS_REST_TOKEN = 'secret-cache-token';

      try {
        const packetWithSource = {
          ...samplePacket,
          allowedSourceIds: ['TB-II.8.1'],
          allowedSourceBySystem: {
            'tuvi-nam-phai': ['TB-II.8.1'],
            'bazi-zbzq': [],
          },
        };
        const sourceHash = computePacketHash(packetWithSource);
        const sourceToken = signEnhanceToken(
          {
            chartSha256: computeChartSha256({ 'nghe-nghiep': sourceHash }),
            topicHashes: { 'nghe-nghiep': sourceHash },
          },
          { secret: process.env.ENHANCE_TOKEN_SECRET },
        );

        let capturedGeminiPrompt = '';
        const mockGeminiFetch = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
          capturedGeminiPrompt = String(init?.body ?? '');
          return new Response(
            JSON.stringify({
              candidates: [{ content: { parts: [{ text: '{}' }] } }],
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        });
        const mockUpstashFetch = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
          const cmds = JSON.parse(String(init?.body)) as unknown[][];
          if (cmds[0]?.[0] === 'GET') {
            return new Response(JSON.stringify([{ result: null }]), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            });
          }
          if (cmds[0]?.[0] === 'INCR') {
            return new Response(JSON.stringify([{ result: 1 }, { result: 1 }]), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            });
          }
          return new Response(JSON.stringify([{ result: 'OK' }]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        });

        const poisonRes = await handleGroundedReadingBody(
          {
            topic: 'nghe-nghiep',
            enhanceToken: sourceToken,
            packet: packetWithSource,
            supportingExcerpts: [
              {
                excerptId: 'EX-POISON-999',
                kind: 'supporting_excerpt',
                system: 'tuvi-nam-phai',
                sourceId: 'TB-POISON',
                sourceLabelVi: 'POISONED_CLIENT_EXCERPT_MARKER',
                locatorVi: 'Injected',
                topic: 'nghe-nghiep',
                excerptVi: 'CLIENT_POISON_PAYLOAD_DO_NOT_CACHE',
                sanitized: true,
              },
            ],
          },
          {
            enhanceTokenSecret: process.env.ENHANCE_TOKEN_SECRET,
            geminiClient: new GeminiReadingClient({
              apiKey: 'unit-test-key',
              fetchImpl: mockGeminiFetch as unknown as typeof fetch,
            }),
            cacheOptions: { fetchImpl: mockUpstashFetch as unknown as typeof fetch },
            budgetOptions: { limit: 10 },
            allowLiveLlm: true,
          },
        );
        expect(poisonRes.status).toBe(200);
        expect(mockGeminiFetch).toHaveBeenCalledTimes(1);
        expect(capturedGeminiPrompt).not.toContain('CLIENT_POISON_PAYLOAD_DO_NOT_CACHE');
        expect(capturedGeminiPrompt).not.toContain('POISONED_CLIENT_EXCERPT_MARKER');
        expect(capturedGeminiPrompt).toContain('EX-TB-II.8.1');
      } finally {
        if (prevUpstashUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
        else process.env.UPSTASH_REDIS_REST_URL = prevUpstashUrl;
        if (prevUpstashTok === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
        else process.env.UPSTASH_REDIS_REST_TOKEN = prevUpstashTok;
      }
    } finally {
      if (prevSecret === undefined) {
        delete process.env.ENHANCE_TOKEN_SECRET;
      } else {
        process.env.ENHANCE_TOKEN_SECRET = prevSecret;
      }
    }
  });
});
