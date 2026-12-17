import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import fc from 'fast-check';
import { getCivilMonthDays, getLunarYearLeapInfo } from 'sovana-geo-time';
import agentRoute from '../../api/agent.js';
import calendarConvertRoute from '../../api/calendar/convert.js';
import chartBundleRoute from '../../api/chart/bundle.js';
import feedbackRoute from '../../api/_lib/feedback.js';
import { renderAgentMarkdown } from '../../api/_lib/agentOracle.js';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { enforceSameOriginForWebUi } from '../../api/_lib/http.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import { validateBirthInput } from '../../api/_lib/validation.js';
import locationsRoute from '../../api/locations.js';

const FUZZ_SEED = 20261209;
const FIXED_INQUIRY_MS = Date.UTC(2026, 5, 15, 4, 30, 0);
const SHA256_RE = /^[0-9a-f]{64}$/;
const CORRUPTION_RE = /\b(NaN|undefined)\b|\[object Object\]/;
const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F-\u009F]/u;
const REPO_ROOT = path.resolve(__dirname, '../..');

interface BundleJson {
  effectiveShichenBranch: number | null;
  chartSha256: string;
  solverSha256: string;
  temporal: {
    timeMode: string;
    inputEcho: { isoWallClock: string; timeMode?: string };
    timezone: { utcOffsetSeconds: number; utcOffsetLabel: string; isContestedTimezone?: boolean };
    location: { canonicalName: string; lat: number; lon: number };
    trueSolarTime: {
      shichenBranch: number;
      shichenBranchVi: string;
      formattedTime: string;
      isLateZi?: boolean;
      dayOffset?: number;
    };
    civilTime?: { shichenBranch: number; shichenBranchVi: string; isDivergentFromSolar: boolean };
    lunarActive: {
      lunarYear: number;
      lunarMonth: number;
      lunarDay: number;
      isLeapMonth: boolean;
      effectiveLunarMonth: number;
    };
    pillars: {
      baziYearPillar: { stemIndex: number; branchIndex: number; labelVi: string };
      baziMonthPillar: { stemIndex: number; branchIndex: number; labelVi: string };
      dayPillar: { stemIndex: number; branchIndex: number; labelVi: string };
      hourPillar: { stemIndex: number; branchIndex: number; labelVi: string };
      lunarYearPillar: { stemIndex: number; branchIndex: number; labelVi: string };
    };
  };
  activeSheet: {
    silo: string;
    menhBranch: number;
    thanBranch: number;
    cucNumber: number;
    cucNameVi: string;
    napAmVi: string;
    palacesByBranch: Array<{
      branchIndex: number;
      branchVi: string;
      palaceName: string;
      isMenh: boolean;
      isThan: boolean;
      tuanTrung: boolean;
      trietLo: boolean;
      voChinhDieu: boolean;
      majorStars: Array<{ name: string }>;
      minorStars: Array<{ name: string }>;
      tamKhongTypes: string[];
    }>;
  };
  bazi: {
    dayMasterStemVi: string;
    dayMasterScoreBps: number;
    strengthClass: string;
    pillars: Array<{
      roleVi: string;
      stemVi: string;
      branchVi: string;
      tuanKhongVi: string;
    }>;
  };
  domainSections: Array<{ id: string; items: unknown[] }>;
}

let ipCounter = 1;
function nextIpHeaders(): Record<string, string> {
  const n = ipCounter++;
  const a = 10 + ((n >> 16) & 0x7f);
  const b = (n >> 8) & 0xff;
  const c = n & 0xff;
  return {
    'content-type': 'application/json',
    'x-forwarded-for': `${a}.${b}.${c}.1`,
  };
}

async function postBundle(payload: Record<string, unknown>): Promise<{ status: number; body: unknown; raw: string }> {
  const res = await chartBundleRoute.fetch(
    new Request('http://localhost/api/chart/bundle', {
      method: 'POST',
      headers: nextIpHeaders(),
      body: JSON.stringify({ includeXray: true, ...payload }),
    }),
  );
  const raw = await res.text();
  return { status: res.status, body: JSON.parse(raw), raw };
}

async function postCalendar(payload: Record<string, unknown>): Promise<{ status: number; body: unknown; raw: string }> {
  const res = await calendarConvertRoute.fetch(
    new Request('http://localhost/api/calendar/convert', {
      method: 'POST',
      headers: nextIpHeaders(),
      body: JSON.stringify(payload),
    }),
  );
  const raw = await res.text();
  return { status: res.status, body: JSON.parse(raw), raw };
}

async function getLocations(q: string, limit?: string | number): Promise<{ status: number; body: unknown; raw: string }> {
  const params = new URLSearchParams({ q });
  if (limit !== undefined) params.set('limit', String(limit));
  const res = await locationsRoute.fetch(
    new Request(`http://localhost/api/locations?${params.toString()}`, {
      method: 'GET',
      headers: { 'x-forwarded-for': nextIpHeaders()['x-forwarded-for']! },
    }),
  );
  const raw = await res.text();
  return { status: res.status, body: JSON.parse(raw), raw };
}

function findStarBranch(bundle: BundleJson, starName: string): number {
  const palace = bundle.activeSheet.palacesByBranch.find((p) =>
    p.majorStars.some((s) => s.name === starName),
  );
  return palace ? palace.branchIndex : -1;
}

function assertValidBundleInvariants(bundle: BundleJson, raw: string, label: string): void {
  expect(SHA256_RE.test(bundle.chartSha256), `${label}: chartSha256`).toBe(true);
  expect(SHA256_RE.test(bundle.solverSha256), `${label}: solverSha256`).toBe(true);
  expect(bundle.activeSheet.palacesByBranch, `${label}: 12 palaces`).toHaveLength(12);

  const branches = new Set(bundle.activeSheet.palacesByBranch.map((p) => p.branchIndex));
  expect(branches.size, `${label}: 12 unique branches`).toBe(12);
  expect(bundle.activeSheet.palacesByBranch.filter((p) => p.isMenh), `${label}: 1 Menh`).toHaveLength(1);
  expect(bundle.activeSheet.palacesByBranch.filter((p) => p.isThan), `${label}: 1 Than`).toHaveLength(1);

  const totalMajorStars = bundle.activeSheet.palacesByBranch.reduce((acc, p) => acc + p.majorStars.length, 0);
  expect(totalMajorStars, `${label}: 14 major stars`).toBe(14);
  expect(Number.isFinite(bundle.activeSheet.cucNumber), `${label}: cucNumber finite`).toBe(true);
  expect(bundle.activeSheet.cucNumber, `${label}: cucNumber in 2..6`).toBeGreaterThanOrEqual(2);
  expect(bundle.activeSheet.cucNumber, `${label}: cucNumber in 2..6`).toBeLessThanOrEqual(6);

  expect(bundle.bazi.pillars, `${label}: 4 bazi pillars`).toHaveLength(4);
  expect(Number.isFinite(bundle.bazi.dayMasterScoreBps), `${label}: dayMasterScoreBps finite`).toBe(true);
  expect(Number.isFinite(bundle.temporal.location.lat), `${label}: lat finite`).toBe(true);
  expect(Number.isFinite(bundle.temporal.location.lon), `${label}: lon finite`).toBe(true);
  expect(bundle.domainSections, `${label}: 7 domainSections`).toHaveLength(7);
  expect(raw, `${label}: no NaN/undefined/[object Object] in JSON`).not.toMatch(CORRUPTION_RE);
}

const arbYearBiased = fc.oneof(
  { weight: 3, arbitrary: fc.constantFrom(1900, 1901, 1902, 1974, 1975, 1976, 2000, 2020, 2023, 2025, 2098, 2099, 2100) },
  { weight: 7, arbitrary: fc.integer({ min: 1900, max: 2100 }) },
);

const arbValidCivilDate = fc
  .record({
    year: arbYearBiased,
    month: fc.integer({ min: 1, max: 12 }),
    dayFrac: fc.integer({ min: 1, max: 31 }),
  })
  .map(({ year, month, dayFrac }) => {
    const maxDay = getCivilMonthDays(year, month);
    const day = ((dayFrac - 1) % maxDay) + 1;
    return { year, month, day };
  });

const arbKnownLocation = fc.constantFrom(
  'Hà Nội',
  'Sài Gòn',
  'Gia Định',
  'TP. Hồ Chí Minh',
  'Cần Thơ',
  'Đà Nẵng',
  'Huế',
  'Thái Bình',
  'Hưng Yên',
  'Hà Tây',
  'Điện Biên',
  'Cà Mau',
  'Lâm Đồng',
  'Hoàng Sa',
);

describe('Domain & Boundary Fuzz Suite (fast-check) + Security Hardening Regressions', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  beforeEach(() => {
    resetRateLimitStore();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    resetRateLimitStore();
    delete process.env.MCP_RATE_LIMIT_MAX;
    delete process.env.GITHUB_FEEDBACK_TOKEN;
    delete process.env.GITHUB_FEEDBACK_REPO;
  });

  it('Prop 1: Extreme years (1900, 1901, 2099, 2100) & random dates 1900–2100 produce valid, deterministic charts', async () => {
    const corners = [
      { label: '1900-01-01 00:00', year: 1900, month: 1, day: 1, hour: 0, minute: 0 },
      { label: '1900-01-31 23:30 (Tet 1900 edge)', year: 1900, month: 1, day: 31, hour: 23, minute: 30 },
      { label: '1900-02-28 12:00', year: 1900, month: 2, day: 28, hour: 12, minute: 0 },
      { label: '1901-01-01 00:00', year: 1901, month: 1, day: 1, hour: 0, minute: 0 },
      { label: '1901-12-31 23:59', year: 1901, month: 12, day: 31, hour: 23, minute: 59 },
      { label: '2000-02-29 12:00 (century leap)', year: 2000, month: 2, day: 29, hour: 12, minute: 0 },
      { label: '2099-12-31 23:30', year: 2099, month: 12, day: 31, hour: 23, minute: 30 },
      { label: '2100-01-01 00:00', year: 2100, month: 1, day: 1, hour: 0, minute: 0 },
      { label: '2100-02-28 12:00', year: 2100, month: 2, day: 28, hour: 12, minute: 0 },
      { label: '2100-12-31 22:30', year: 2100, month: 12, day: 31, hour: 22, minute: 30 },
      { label: '2100-12-31 23:30', year: 2100, month: 12, day: 31, hour: 23, minute: 30 },
      { label: '2100-12-31 23:59', year: 2100, month: 12, day: 31, hour: 23, minute: 59 },
    ];

    for (const c of corners) {
      const payload = {
        name: `Corner ${c.label}`,
        gender: 'male',
        year: c.year,
        month: c.month,
        day: c.day,
        hour: c.hour,
        minute: c.minute,
        birthLocation: 'Hà Nội',
        activeSilo: 'nam-phai',
        targetYear: Math.min(2100, Math.max(1900, c.year)),
        inquiryNowMs: FIXED_INQUIRY_MS,
      };
      const res1 = await postBundle(payload);
      expect(res1.status, c.label).toBe(200);
      assertValidBundleInvariants(res1.body as BundleJson, res1.raw, c.label);

      const res2 = await postBundle(payload);
      expect(res2.status, `${c.label} repeat`).toBe(200);
      expect((res2.body as BundleJson).chartSha256, `${c.label} deterministic chartSha256`).toBe(
        (res1.body as BundleJson).chartSha256,
      );
      expect((res2.body as BundleJson).solverSha256, `${c.label} deterministic solverSha256`).toBe(
        (res1.body as BundleJson).solverSha256,
      );
    }

    for (const nonLeapYear of [1900, 2100]) {
      const res = await postBundle({
        gender: 'female',
        year: nonLeapYear,
        month: 2,
        day: 29,
        hour: 12,
        minute: 0,
        birthLocation: 'Hà Nội',
      });
      expect(res.status, `${nonLeapYear}-02-29 must be 400`).toBe(400);
    }

    await fc.assert(
      fc.asyncProperty(
        arbValidCivilDate,
        fc.integer({ min: 0, max: 23 }),
        fc.integer({ min: 0, max: 59 }),
        fc.constantFrom('male' as const, 'female' as const),
        fc.constantFrom('nam-phai' as const, 'toan-thu' as const, 'bac-phai-phi-tinh' as const),
        fc.constantFrom('VN_HISTORICAL' as const, 'VN_UTC7' as const, 'CN_UTC8' as const),
        fc.constantFrom('civil' as const, 'true-solar' as const),
        fc.constantFrom('next-day' as const, 'current-day' as const),
        arbKnownLocation,
        fc.integer({ min: 1900, max: 2100 }),
        async (date, hour, minute, gender, activeSilo, calendarMode, timeMode, lateZiPolicy, birthLocation, targetYear) => {
          const payload = {
            gender,
            year: date.year,
            month: date.month,
            day: date.day,
            hour,
            minute,
            calendarMode,
            timeMode,
            lateZiPolicy,
            birthLocation,
            activeSilo,
            targetYear,
            inquiryNowMs: FIXED_INQUIRY_MS,
          };
          const res = await postBundle(payload);
          expect(res.status, JSON.stringify(payload)).toBe(200);
          assertValidBundleInvariants(res.body as BundleJson, res.raw, JSON.stringify(payload));
        },
      ),
      { numRuns: 40, seed: FUZZ_SEED },
    );
  });

  it('Prop 2: Vietnamese leap lunar months, non-existent leap rejection, and solar<->lunar bijection round-trip', async () => {
    const knownLeaps = [
      { year: 2020, month: 4, day: 15, desc: '2020 tháng 4 nhuận' },
      { year: 2023, month: 2, day: 15, desc: '2023 tháng 2 nhuận' },
      { year: 2025, month: 6, day: 15, desc: '2025 tháng 6 nhuận' },
      { year: 2006, month: 7, day: 8, desc: '2006 tháng 7 nhuận' },
      { year: 1985, month: 2, day: 27, desc: '1985 tháng 2 nhuận' },
    ];
    for (const lp of knownLeaps) {
      const l2s = await postCalendar({
        mode: 'lunar-to-solar',
        year: lp.year,
        month: lp.month,
        day: lp.day,
        isLeapMonth: true,
        calendarMode: 'VN_UTC7',
        location: 'Hà Nội',
      });
      expect(l2s.status, `${lp.desc} l2s status`).toBe(200);
      const solar = (l2s.body as { solar: { year: number; month: number; day: number } }).solar;

      const s2l = await postCalendar({
        mode: 'solar-to-lunar',
        year: solar.year,
        month: solar.month,
        day: solar.day,
        calendarMode: 'VN_UTC7',
        location: 'Hà Nội',
      });
      expect(s2l.status, `${lp.desc} s2l round-trip`).toBe(200);
      const lunar = (s2l.body as { lunar: { lunarYear: number; lunarMonth: number; lunarDay: number; isLeapMonth: boolean } }).lunar;
      expect(lunar.lunarYear).toBe(lp.year);
      expect(lunar.lunarMonth).toBe(lp.month);
      expect(lunar.lunarDay).toBe(lp.day);
      expect(lunar.isLeapMonth).toBe(true);
    }

    const s2l1900 = await postCalendar({
      mode: 'solar-to-lunar',
      year: 1900,
      month: 1,
      day: 1,
      calendarMode: 'VN_UTC7',
      location: 'Hà Nội',
    });
    expect(s2l1900.status).toBe(200);

    const s2l2100 = await postCalendar({
      mode: 'solar-to-lunar',
      year: 2100,
      month: 12,
      day: 31,
      calendarMode: 'VN_UTC7',
      location: 'Hà Nội',
    });
    expect(s2l2100.status).toBe(200);

    const l2s2100 = await postCalendar({
      mode: 'lunar-to-solar',
      year: 2100,
      month: 12,
      day: 25,
      isLeapMonth: false,
      calendarMode: 'VN_UTC7',
      location: 'Hà Nội',
    });
    expect([200, 400]).toContain(l2s2100.status);

    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1900, max: 2100 }),
        fc.integer({ min: 1, max: 12 }),
        fc.constantFrom('VN_UTC7' as const, 'CN_UTC8' as const),
        async (year, month, calendarMode) => {
          const leapInfo = getLunarYearLeapInfo(year, calendarMode);
          if (leapInfo.leapMonth === month) return;
          const res = await postCalendar({
            mode: 'lunar-to-solar',
            year,
            month,
            day: 15,
            isLeapMonth: true,
            calendarMode,
            location: 'Hà Nội',
          });
          expect(res.status, `Fake leap ${year}-${month}n (${calendarMode})`).toBe(400);
          expect((res.body as { error?: { code?: string } }).error?.code).toBe('INVALID_LEAP_MONTH');
        },
      ),
      { numRuns: 50, seed: FUZZ_SEED + 1 },
    );

    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1901, max: 2099 }),
        fc.integer({ min: 1, max: 12 }),
        fc.constantFrom('VN_UTC7' as const, 'CN_UTC8' as const),
        async (year, month, calendarMode) => {
          const leapInfo = getLunarYearLeapInfo(year, calendarMode);
          const meta = leapInfo.months.find((m) => m.lunarMonth === month && !m.isLeapMonth);
          if (!meta || meta.lengthDays !== 29) return;
          const res = await postCalendar({
            mode: 'lunar-to-solar',
            year,
            month,
            day: 30,
            isLeapMonth: false,
            calendarMode,
            location: 'Hà Nội',
          });
          expect(res.status, `Day 30 on 29-day month ${year}-${month}`).toBe(400);
          expect((res.body as { error?: { code?: string } }).error?.code).toBe('INVALID_LUNAR_DAY');
        },
      ),
      { numRuns: 30, seed: FUZZ_SEED + 2 },
    );

    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1901, max: 2099 }),
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 1, max: 31 }),
        fc.constantFrom('VN_UTC7' as const, 'CN_UTC8' as const, 'VN_HISTORICAL' as const),
        fc.constantFrom('Hà Nội', 'Sài Gòn'),
        async (year, month, dayRaw, calendarMode, location) => {
          const day = ((dayRaw - 1) % getCivilMonthDays(year, month)) + 1;
          const s2l = await postCalendar({
            mode: 'solar-to-lunar',
            year,
            month,
            day,
            calendarMode,
            location,
          });
          expect(s2l.status).toBe(200);
          const lunar = (s2l.body as {
            lunar: { lunarYear: number; lunarMonth: number; lunarDay: number; isLeapMonth: boolean };
          }).lunar;

          const l2s = await postCalendar({
            mode: 'lunar-to-solar',
            year: lunar.lunarYear,
            month: lunar.lunarMonth,
            day: lunar.lunarDay,
            isLeapMonth: lunar.isLeapMonth,
            calendarMode,
            location,
          });
          expect(l2s.status).toBe(200);
          const back = (l2s.body as { solar: { year: number; month: number; day: number } }).solar;
          expect({ year: back.year, month: back.month, day: back.day }).toEqual({ year, month, day });
        },
      ),
      { numRuns: 50, seed: FUZZ_SEED + 3 },
    );
  });

  it('Prop 3: Pre-1975 South Vietnam UTC+8 historical timezone vs North Vietnam UTC+7 & 1975 transition boundary', async () => {
    const probeDates = [
      { y: 1975, m: 4, d: 29, expected: 28_800 },
      { y: 1975, m: 6, d: 12, expected: 28_800 },
      { y: 1975, m: 6, d: 13, expected: 25_200 },
      { y: 1975, m: 6, d: 14, expected: 25_200 },
    ];
    for (const dt of probeDates) {
      const res = await postBundle({
        gender: 'male',
        year: dt.y,
        month: dt.m,
        day: dt.d,
        hour: 12,
        minute: 0,
        calendarMode: 'VN_HISTORICAL',
        birthLocation: 'Sài Gòn',
        inquiryNowMs: FIXED_INQUIRY_MS,
      });
      expect(res.status).toBe(200);
      expect((res.body as BundleJson).temporal.timezone.utcOffsetSeconds).toBe(dt.expected);
    }

    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1960, max: 1975 }),
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 1, max: 28 }),
        fc.constantFrom('Sài Gòn', 'Gia Định', 'Cần Thơ', 'Đà Nẵng', 'Huế'),
        fc.constantFrom('Hà Nội', 'Hải Phòng', 'Nam Định', 'Thái Bình'),
        async (year, month, day, southLoc, northLoc) => {
          if (year === 1975 && month > 4) return;
          if (year === 1975 && month === 4 && day > 29) return;

          const [southRes, northRes] = await Promise.all([
            postBundle({
              gender: 'male',
              year,
              month,
              day,
              hour: 12,
              minute: 0,
              calendarMode: 'VN_HISTORICAL',
              birthLocation: southLoc,
              inquiryNowMs: FIXED_INQUIRY_MS,
            }),
            postBundle({
              gender: 'male',
              year,
              month,
              day,
              hour: 12,
              minute: 0,
              calendarMode: 'VN_HISTORICAL',
              birthLocation: northLoc,
              inquiryNowMs: FIXED_INQUIRY_MS,
            }),
          ]);
          expect(southRes.status).toBe(200);
          expect(northRes.status).toBe(200);
          expect((southRes.body as BundleJson).temporal.timezone.utcOffsetSeconds).toBe(28_800);
          expect((northRes.body as BundleJson).temporal.timezone.utcOffsetSeconds).toBe(25_200);
        },
      ),
      { numRuns: 35, seed: FUZZ_SEED + 4 },
    );
  });

  it('Prop 4: Late-Tý (23:00–23:59) civil+next-day rollover and Early-Tý pre-1975 South VN UTC+8 consistency (incl. P1-3 & P2 regressions)', async () => {
    // Regression 1: 2025-02-15 23:05 Hà Nội (civil, next-day; TST ~22:54 Hợi) must match 23:30 and 2025-02-16 00:30
    const [hn2305Res, hn2330Res, hnNext0030Res, hn2305CurrRes] = await Promise.all([
      postBundle({
        gender: 'male',
        year: 2025,
        month: 2,
        day: 15,
        hour: 23,
        minute: 5,
        timeMode: 'civil',
        lateZiPolicy: 'next-day',
        calendarMode: 'VN_HISTORICAL',
        birthLocation: 'Hà Nội',
        inquiryNowMs: FIXED_INQUIRY_MS,
      }),
      postBundle({
        gender: 'male',
        year: 2025,
        month: 2,
        day: 15,
        hour: 23,
        minute: 30,
        timeMode: 'civil',
        lateZiPolicy: 'next-day',
        calendarMode: 'VN_HISTORICAL',
        birthLocation: 'Hà Nội',
        inquiryNowMs: FIXED_INQUIRY_MS,
      }),
      postBundle({
        gender: 'male',
        year: 2025,
        month: 2,
        day: 16,
        hour: 0,
        minute: 30,
        timeMode: 'civil',
        lateZiPolicy: 'next-day',
        calendarMode: 'VN_HISTORICAL',
        birthLocation: 'Hà Nội',
        inquiryNowMs: FIXED_INQUIRY_MS,
      }),
      postBundle({
        gender: 'male',
        year: 2025,
        month: 2,
        day: 15,
        hour: 23,
        minute: 5,
        timeMode: 'civil',
        lateZiPolicy: 'current-day',
        calendarMode: 'VN_HISTORICAL',
        birthLocation: 'Hà Nội',
        inquiryNowMs: FIXED_INQUIRY_MS,
      }),
    ]);
    expect(hn2305Res.status).toBe(200);
    expect(hn2330Res.status).toBe(200);
    expect(hnNext0030Res.status).toBe(200);
    expect(hn2305CurrRes.status).toBe(200);

    const hn2305 = hn2305Res.body as BundleJson;
    const hn2330 = hn2330Res.body as BundleJson;
    const hnNext0030 = hnNext0030Res.body as BundleJson;
    const hn2305Curr = hn2305CurrRes.body as BundleJson;

    expect(hn2305.effectiveShichenBranch).toBe(0);
    expect(hn2305.temporal.inputEcho.isoWallClock).toBe('2025-02-15T23:05:00');
    expect(hn2305.temporal.trueSolarTime.shichenBranch).toBe(11);
    expect(hn2305.temporal.lunarActive).toMatchObject({ lunarYear: 2025, lunarMonth: 1, lunarDay: 19 });
    expect(hn2305.temporal.pillars.dayPillar.labelVi).toBe('Bính Thìn');
    expect(hn2305.temporal.pillars.hourPillar.labelVi).toBe('Mậu Tý');
    expect(findStarBranch(hn2305, 'Tử Vi')).toBe(4);
    expect(hn2305.temporal.lunarActive).toEqual(hnNext0030.temporal.lunarActive);
    expect(hn2305.temporal.pillars.dayPillar.labelVi).toBe(hn2330.temporal.pillars.dayPillar.labelVi);
    expect(hn2305.activeSheet.menhBranch).toBe(hnNext0030.activeSheet.menhBranch);
    // current-day policy stays on 2025-01-18 / Ất Mão / Bính Tý
    expect(hn2305Curr.temporal.lunarActive).toMatchObject({ lunarYear: 2025, lunarMonth: 1, lunarDay: 18 });
    expect(hn2305Curr.temporal.pillars.dayPillar.labelVi).toBe('Ất Mão');
    expect(hn2305Curr.temporal.pillars.hourPillar.labelVi).toBe('Bính Tý');

    // Regression 2 & 3: 1968-05-15 23:30 Sài Gòn (UTC+8 Late-Tý) & 1968-05-16 00:30 Sài Gòn (UTC+8 Early-Tý)
    const [sgLateNextRes, sgLateCurrRes, sgEarlyNextRes, sgEarlyCurrRes, sg0130Res] = await Promise.all([
      postBundle({
        gender: 'male',
        year: 1968,
        month: 5,
        day: 15,
        hour: 23,
        minute: 30,
        timeMode: 'civil',
        lateZiPolicy: 'next-day',
        calendarMode: 'VN_HISTORICAL',
        birthLocation: 'Sài Gòn',
        inquiryNowMs: FIXED_INQUIRY_MS,
      }),
      postBundle({
        gender: 'male',
        year: 1968,
        month: 5,
        day: 15,
        hour: 23,
        minute: 30,
        timeMode: 'civil',
        lateZiPolicy: 'current-day',
        calendarMode: 'VN_HISTORICAL',
        birthLocation: 'Sài Gòn',
        inquiryNowMs: FIXED_INQUIRY_MS,
      }),
      postBundle({
        gender: 'male',
        year: 1968,
        month: 5,
        day: 16,
        hour: 0,
        minute: 30,
        timeMode: 'civil',
        lateZiPolicy: 'next-day',
        calendarMode: 'VN_HISTORICAL',
        birthLocation: 'Sài Gòn',
        inquiryNowMs: FIXED_INQUIRY_MS,
      }),
      postBundle({
        gender: 'male',
        year: 1968,
        month: 5,
        day: 16,
        hour: 0,
        minute: 30,
        timeMode: 'civil',
        lateZiPolicy: 'current-day',
        calendarMode: 'VN_HISTORICAL',
        birthLocation: 'Sài Gòn',
        inquiryNowMs: FIXED_INQUIRY_MS,
      }),
      postBundle({
        gender: 'male',
        year: 1968,
        month: 5,
        day: 16,
        hour: 1,
        minute: 30,
        timeMode: 'civil',
        lateZiPolicy: 'next-day',
        calendarMode: 'VN_HISTORICAL',
        birthLocation: 'Sài Gòn',
        inquiryNowMs: FIXED_INQUIRY_MS,
      }),
    ]);

    const sgLateNext = sgLateNextRes.body as BundleJson;
    const sgLateCurr = sgLateCurrRes.body as BundleJson;
    const sgEarlyNext = sgEarlyNextRes.body as BundleJson;
    const sgEarlyCurr = sgEarlyCurrRes.body as BundleJson;
    const sg0130 = sg0130Res.body as BundleJson;

    // Late-Tý 1968-05-15 23:30 Sài Gòn (civil, next-day)
    expect(sgLateNext.effectiveShichenBranch).toBe(0);
    expect(sgLateNext.temporal.inputEcho.isoWallClock).toBe('1968-05-15T23:30:00');
    expect(sgLateNext.temporal.trueSolarTime.shichenBranch).toBe(11);
    expect(sgLateNext.temporal.lunarActive).toMatchObject({ lunarYear: 1968, lunarMonth: 4, lunarDay: 20 });
    expect(sgLateNext.temporal.pillars.dayPillar.labelVi).toBe('Bính Tuất');
    expect(sgLateNext.temporal.pillars.hourPillar.labelVi).toBe('Mậu Tý');
    expect(findStarBranch(sgLateNext, 'Tử Vi')).toBe(5);

    // Must differ from current-day (1968-04-19 / Ất Dậu / Bính Tý)
    expect(sgLateCurr.temporal.lunarActive).toMatchObject({ lunarYear: 1968, lunarMonth: 4, lunarDay: 19 });
    expect(sgLateCurr.temporal.pillars.dayPillar.labelVi).toBe('Ất Dậu');
    expect(sgLateCurr.temporal.pillars.hourPillar.labelVi).toBe('Bính Tý');

    // Early-Tý 1968-05-16 00:30 Sài Gòn (civil) — both next-day and current-day must stay unified on 1968-04-20 / Bính Tuất / Mậu Tý / Tử Vi at Tỵ(5)
    for (const early of [sgEarlyNext, sgEarlyCurr]) {
      expect(early.effectiveShichenBranch).toBe(0);
      expect(early.temporal.inputEcho.isoWallClock).toBe('1968-05-16T00:30:00');
      expect(early.temporal.trueSolarTime.dayOffset).toBe(-1);
      expect(early.temporal.trueSolarTime.isLateZi).toBe(true);
      expect(early.temporal.lunarActive).toEqual(sg0130.temporal.lunarActive);
      expect(early.temporal.lunarActive).toMatchObject({ lunarYear: 1968, lunarMonth: 4, lunarDay: 20 });
      expect(early.temporal.pillars.dayPillar.labelVi).toBe('Bính Tuất');
      expect(early.temporal.pillars.hourPillar.labelVi).toBe('Mậu Tý');
      expect(findStarBranch(early, 'Tử Vi')).toBe(5);
      expect(early.activeSheet.menhBranch).toBe(sgLateNext.activeSheet.menhBranch);
    }

    // Property fuzz across 1950–2050, 5 VN cities, civil & true-solar
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 1950, max: 2050 }),
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 1, max: 27 }),
        fc.integer({ min: 0, max: 59 }),
        fc.constantFrom('Hà Nội', 'TP. Hồ Chí Minh', 'Điện Biên', 'Cà Mau', 'Sài Gòn'),
        fc.constantFrom('civil' as const, 'true-solar' as const),
        async (year, month, day, minute, birthLocation, timeMode) => {
          const nextDate = new Date(Date.UTC(year, month - 1, day + 1));
          const ny = nextDate.getUTCFullYear();
          const nm = nextDate.getUTCMonth() + 1;
          const nd = nextDate.getUTCDate();

          const [lateNextRes, lateCurrRes, nextEarlyZiRes] = await Promise.all([
            postBundle({
              gender: 'male',
              year,
              month,
              day,
              hour: 23,
              minute,
              timeMode,
              lateZiPolicy: 'next-day',
              calendarMode: 'VN_HISTORICAL',
              birthLocation,
              inquiryNowMs: FIXED_INQUIRY_MS,
            }),
            postBundle({
              gender: 'male',
              year,
              month,
              day,
              hour: 23,
              minute,
              timeMode,
              lateZiPolicy: 'current-day',
              calendarMode: 'VN_HISTORICAL',
              birthLocation,
              inquiryNowMs: FIXED_INQUIRY_MS,
            }),
            postBundle({
              gender: 'male',
              year: ny,
              month: nm,
              day: nd,
              hour: 0,
              minute: 30,
              timeMode: 'civil',
              lateZiPolicy: 'next-day',
              calendarMode: 'VN_HISTORICAL',
              birthLocation,
              inquiryNowMs: FIXED_INQUIRY_MS,
            }),
          ]);

          expect(lateNextRes.status).toBe(200);
          expect(lateCurrRes.status).toBe(200);
          expect(nextEarlyZiRes.status).toBe(200);

          const lateNext = lateNextRes.body as BundleJson;
          const lateCurr = lateCurrRes.body as BundleJson;
          const nextEarlyZi = nextEarlyZiRes.body as BundleJson;

          if (timeMode === 'civil') {
            expect(lateNext.effectiveShichenBranch).toBe(0);
            expect(lateNext.temporal.lunarActive.lunarYear).toBe(nextEarlyZi.temporal.lunarActive.lunarYear);
            expect(lateNext.temporal.lunarActive.lunarMonth).toBe(nextEarlyZi.temporal.lunarActive.lunarMonth);
            expect(lateNext.temporal.lunarActive.lunarDay).toBe(nextEarlyZi.temporal.lunarActive.lunarDay);
            expect(lateNext.temporal.lunarActive.isLeapMonth).toBe(nextEarlyZi.temporal.lunarActive.isLeapMonth);
            expect(lateNext.temporal.pillars.dayPillar.labelVi).toBe(nextEarlyZi.temporal.pillars.dayPillar.labelVi);
            expect(`${lateNext.bazi.pillars[2]?.stemVi} ${lateNext.bazi.pillars[2]?.branchVi}`).toBe(
              `${nextEarlyZi.bazi.pillars[2]?.stemVi} ${nextEarlyZi.bazi.pillars[2]?.branchVi}`,
            );
            expect(`${lateNext.bazi.pillars[3]?.stemVi} ${lateNext.bazi.pillars[3]?.branchVi}`).toBe(
              `${nextEarlyZi.bazi.pillars[3]?.stemVi} ${nextEarlyZi.bazi.pillars[3]?.branchVi}`,
            );
            expect(lateNext.activeSheet.menhBranch).toBe(nextEarlyZi.activeSheet.menhBranch);
            expect(lateNext.temporal.pillars.dayPillar.labelVi).not.toBe(lateCurr.temporal.pillars.dayPillar.labelVi);
          }

          if (timeMode === 'true-solar' && lateNext.temporal.trueSolarTime.isLateZi) {
            expect(lateNext.temporal.pillars.dayPillar.labelVi).not.toBe(lateCurr.temporal.pillars.dayPillar.labelVi);
            expect(lateNext.temporal.lunarActive.lunarDay).not.toBe(lateCurr.temporal.lunarActive.lunarDay);
          }
        },
      ),
      { numRuns: 60, seed: FUZZ_SEED + 5 },
    );
  });

  it('Prop 5: Unusual locations (63 vs 34 provinces, unknown, overseas, XSS, unicode, long strings) never crash or 500', async () => {
    const adversarialLocations = [
      '',
      '   ',
      'Hà Nội',
      'Hà Tây',
      'Thái Bình',
      'Hưng Yên',
      'Sài Gòn',
      'Gia Định',
      'TP. Hồ Chí Minh',
      'Bình Dương',
      'Bà Rịa - Vũng Tàu',
      'Đắk Nông',
      'Lâm Đồng',
      'Ninh Thuận',
      'Khánh Hòa',
      'Quảng Nam',
      'Thừa Thiên Huế',
      'Hoàng Sa',
      'Trường Sa',
      'Atlantis Unknown City',
      'Tokyo, Japan',
      'New York, USA',
      'Paris, France',
      '<script>alert(1)</script>',
      '"><img src=x onerror=alert(1)>',
      "'; DROP TABLE locations; --",
      'Hà Nội 🇻🇳✨🏮',
      '\u202eSài Gòn',
      'A'.repeat(120),
    ];

    for (const loc of adversarialLocations) {
      const [locRes, bundleRes, calRes] = await Promise.all([
        getLocations(loc, 5),
        postBundle({
          name: loc.slice(0, 120),
          gender: 'female',
          year: 1995,
          month: 6,
          day: 15,
          hour: 10,
          minute: 30,
          birthLocation: loc,
          currentLocation: loc,
          inquiryNowMs: FIXED_INQUIRY_MS,
        }),
        postCalendar({
          mode: 'solar-to-lunar',
          year: 1995,
          month: 6,
          day: 15,
          location: loc,
        }),
      ]);

      expect(locRes.status).toBe(200);
      expect(bundleRes.status).toBe(200);
      assertValidBundleInvariants(bundleRes.body as BundleJson, bundleRes.raw, `loc=${JSON.stringify(loc)}`);
      expect(calRes.status).toBe(200);
    }

    const invalidLocs = ['A'.repeat(121), 'X'.repeat(500), 'Hà\u0000Nội', 'Sài\tGòn', 'Huế\nTest', 'Đà\rNẵng'];
    for (const bad of invalidLocs) {
      const [locRes, bundleRes, calRes] = await Promise.all([
        getLocations(bad),
        postBundle({
          gender: 'male',
          year: 1995,
          month: 6,
          day: 15,
          hour: 10,
          minute: 0,
          birthLocation: bad,
        }),
        postCalendar({
          mode: 'solar-to-lunar',
          year: 1995,
          month: 6,
          day: 15,
          location: bad,
        }),
      ]);
      expect(locRes.status).toBe(400);
      expect(bundleRes.status).toBe(400);
      expect(calRes.status).toBe(400);
    }

    await fc.assert(
      fc.asyncProperty(fc.string({ minLength: 0, maxLength: 160 }), async (s) => {
        const expectBadLocQuery = s.length > 120 || CONTROL_CHAR_RE.test(s);
        const locRes = await getLocations(s, 5);
        expect(locRes.status).toBe(expectBadLocQuery ? 400 : 200);

        const expectBadBirthLoc = CONTROL_CHAR_RE.test(s) || s.trim().length > 120;
        const bundleRes = await postBundle({
          gender: 'male',
          year: 1996,
          month: 5,
          day: 12,
          hour: 14,
          minute: 0,
          birthLocation: s,
          inquiryNowMs: FIXED_INQUIRY_MS,
        });
        expect(bundleRes.status).toBe(expectBadBirthLoc ? 400 : 200);
        if (bundleRes.status === 200) {
          assertValidBundleInvariants(bundleRes.body as BundleJson, bundleRes.raw, 'fuzz-loc');
        }
      }),
      { numRuns: 50, seed: FUZZ_SEED + 6 },
    );
  });

  it('Prop 6: Invalid/out-of-range inputs always return 4xx (never 500 or uncaught crash)', async () => {
    const invalidBundlePayloads: Array<{ label: string; body: Record<string, unknown> }> = [
      { label: 'year 1899', body: { year: 1899, month: 6, day: 15, hour: 12, minute: 0 } },
      { label: 'year 2101', body: { year: 2101, month: 6, day: 15, hour: 12, minute: 0 } },
      { label: 'year float', body: { year: 1995.5, month: 6, day: 15, hour: 12, minute: 0 } },
      { label: 'month 0', body: { year: 1995, month: 0, day: 15, hour: 12, minute: 0 } },
      { label: 'month 13', body: { year: 1995, month: 13, day: 15, hour: 12, minute: 0 } },
      { label: 'day 0', body: { year: 1995, month: 6, day: 0, hour: 12, minute: 0 } },
      { label: 'Apr 31', body: { year: 1995, month: 4, day: 31, hour: 12, minute: 0 } },
      { label: 'Feb 29 2023', body: { year: 2023, month: 2, day: 29, hour: 12, minute: 0 } },
      { label: 'hour 24', body: { year: 1995, month: 6, day: 15, hour: 24, minute: 0 } },
      { label: 'hour -1', body: { year: 1995, month: 6, day: 15, hour: -1, minute: 0 } },
      { label: 'minute 60', body: { year: 1995, month: 6, day: 15, hour: 12, minute: 60 } },
      { label: 'bad gender', body: { year: 1995, month: 6, day: 15, gender: 'other' } },
      { label: 'bad silo', body: { year: 1995, month: 6, day: 15, activeSilo: 'unknown-silo' } },
      { label: 'bad calendarMode', body: { year: 1995, month: 6, day: 15, calendarMode: 'GREGORIAN' } },
      { label: 'bad timeMode', body: { year: 1995, month: 6, day: 15, timeMode: 'lunar' } },
      { label: 'targetYear 2101', body: { year: 1995, month: 6, day: 15, targetYear: 2101 } },
      { label: 'bad customCoinLines', body: { year: 1995, month: 6, day: 15, customCoinLines: [6, 7, 8, 9, 10, 6] } },
    ];

    for (const tc of invalidBundlePayloads) {
      const res = await postBundle(tc.body);
      expect(res.status, tc.label).toBe(400);
      expect((res.body as { error?: { code?: string } }).error?.code).toBe('VALIDATION_ERROR');
    }

    await fc.assert(
      fc.asyncProperty(
        fc.oneof(
          fc.record({ year: fc.oneof(fc.integer({ min: -500, max: 1899 }), fc.integer({ min: 2101, max: 3000 })), month: fc.constant(6), day: fc.constant(15), hour: fc.constant(12), minute: fc.constant(0) }),
          fc.record({ year: fc.constant(2000), month: fc.oneof(fc.integer({ min: -10, max: 0 }), fc.integer({ min: 13, max: 50 })), day: fc.constant(15), hour: fc.constant(12), minute: fc.constant(0) }),
          fc.record({ year: fc.constant(2000), month: fc.constant(6), day: fc.oneof(fc.integer({ min: -10, max: 0 }), fc.integer({ min: 31, max: 99 })), hour: fc.constant(12), minute: fc.constant(0) }),
          fc.record({ year: fc.constant(2000), month: fc.constant(6), day: fc.constant(15), hour: fc.oneof(fc.integer({ min: -10, max: -1 }), fc.integer({ min: 24, max: 99 })), minute: fc.constant(0) }),
          fc.record({ year: fc.constant(2000), month: fc.constant(6), day: fc.constant(15), hour: fc.constant(12), minute: fc.oneof(fc.integer({ min: -10, max: -1 }), fc.integer({ min: 60, max: 199 })) }),
        ),
        async (bad) => {
          const res = await postBundle(bad);
          expect(res.status).toBe(400);
        },
      ),
      { numRuns: 40, seed: FUZZ_SEED + 7 },
    );

    const v = validateBirthInput({ year: 1990, month: 5, day: 10, hour: 14, minute: 30, birthLocation: 'Hà Nội' });
    expect(v.ok).toBe(true);
    if (v.ok) {
      const r1 = computeServerChartBundle({
        birthInput: v.data,
        customCoinLines: null,
        inquiryNowMs: FIXED_INQUIRY_MS,
        rectAnswers: [],
        rectStatus: null,
      });
      const r2 = computeServerChartBundle({
        birthInput: v.data,
        customCoinLines: null,
        inquiryNowMs: FIXED_INQUIRY_MS,
        rectAnswers: [],
        rectStatus: null,
      });
      expect(r1.ok && r2.ok).toBe(true);
      if (r1.ok && r2.ok) {
        expect(r1.bundle.chartSha256).toBe(r2.bundle.chartSha256);
      }
    }
  });

  it('Security P1-4: hardens feedback PII/Markdown, MCP JSON-RPC/headers/413/rate-limit, agent Markdown escaping, x-forwarded-host, and Vercel/serve-e2e parity', async () => {
    // 1. Feedback stdout PII redaction & GitHub Markdown/code-fence sanitization + public-repo contact gating
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
    const fbNoTokenRes = await feedbackRoute.fetch(
      new Request('https://vanmenh-tuvi.vercel.app/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://vanmenh-tuvi.vercel.app',
          'X-Forwarded-For': '198.51.100.10',
        },
        body: JSON.stringify({
          rating: 4,
          category: 'bug',
          message: 'Test ```\n# Injected\n[click](https://evil.example) @octocat <img src=x>',
          contact: 'secret-user@example.com',
        }),
      }),
    );
    expect(fbNoTokenRes.status).toBe(202);
    expect(infoSpy).toHaveBeenCalledTimes(1);
    const loggedStr = String(infoSpy.mock.calls[0]?.[1] ?? '');
    expect(loggedStr).not.toContain('secret-user@example.com');
    expect(loggedStr).toContain('[REDACTED]');

    // Public default repo omits raw contact & escapes triple backticks / @mentions / links / HTML
    process.env.GITHUB_FEEDBACK_TOKEN = 'ghp_test_token';
    process.env.GITHUB_FEEDBACK_REPO = 'sovana-lab/sovana';
    let capturedGhBody = '';
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      capturedGhBody = String(init?.body ?? '');
      return new Response(JSON.stringify({ number: 42 }), { status: 201 });
    });

    const fbPublicRes = await feedbackRoute.fetch(
      new Request('https://vanmenh-tuvi.vercel.app/api/feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://vanmenh-tuvi.vercel.app',
          'X-Forwarded-For': '198.51.100.11',
        },
        body: JSON.stringify({
          rating: 5,
          category: 'ux',
          message: 'Break fence ```json\n![px](https://evil.example/p.png) @admin <script>x</script>',
          contact: 'private-pii@example.com',
        }),
      }),
    );
    expect(fbPublicRes.status).toBe(200);
    const ghIssuePublic = JSON.parse(capturedGhBody) as { title: string; body: string };
    expect(ghIssuePublic.body).not.toContain('private-pii@example.com');
    const [mdPart = '', jsonPart = ''] = ghIssuePublic.body.split('```json\n');
    expect(mdPart).not.toContain('@admin');
    expect(mdPart).not.toContain('<script>');
    expect(mdPart).not.toContain('![px](https://evil.example/p.png)');
    // Exactly one opening ```json and one closing ``` fence (no breakout!)
    expect(ghIssuePublic.body.match(/```/g)?.length).toBe(2);
    const jsonBlock = jsonPart.replace(/\n```$/, '');
    const parsedIssueJson = JSON.parse(jsonBlock) as { contactProvided?: boolean; contact?: string };
    expect(parsedIssueJson.contactProvided).toBe(true);
    expect(parsedIssueJson.contact).toBeUndefined();

    // 2. MCP headers, jsonrpc === '2.0', 413 preservation, sanitized echoes, GET/HEAD/DELETE rate limiting
    const mcpGet = await agentRoute.fetch(
      new Request('https://vanmenh-tuvi.vercel.app/api/mcp', {
        method: 'GET',
        headers: { 'x-forwarded-for': '198.51.100.20' },
      }),
    );
    expect(mcpGet.status).toBe(200);
    expect(mcpGet.headers.get('x-frame-options')).toBe('DENY');
    expect(mcpGet.headers.get('referrer-policy')).toBe('no-referrer');
    expect(mcpGet.headers.get('x-robots-tag')).toBe('noindex, nofollow');
    expect(mcpGet.headers.get('pragma')).toBe('no-cache');

    const mcpBadVer = await agentRoute.fetch(
      new Request('https://vanmenh-tuvi.vercel.app/api/mcp', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.21' },
        body: JSON.stringify({ jsonrpc: '1.0', id: 1, method: 'ping' }),
      }),
    );
    expect(mcpBadVer.status).toBe(400);

    const mcpTooBig = await agentRoute.fetch(
      new Request('https://vanmenh-tuvi.vercel.app/api/mcp', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.22' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'ping', pad: 'A'.repeat(30_000) }),
      }),
    );
    expect(mcpTooBig.status).toBe(413);

    const mcpBadMethod = await agentRoute.fetch(
      new Request('https://vanmenh-tuvi.vercel.app/api/mcp', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '198.51.100.23' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: `<script>${'x'.repeat(120)}</script>` }),
      }),
    );
    const mcpBadMethodJson = (await mcpBadMethod.json()) as { error: { message: string } };
    expect(mcpBadMethodJson.error.message).not.toContain('<script>');
    expect(mcpBadMethodJson.error.message.length).toBeLessThan(100);

    process.env.MCP_RATE_LIMIT_MAX = '2';
    resetRateLimitStore();
    const g1 = await agentRoute.fetch(new Request('https://vanmenh-tuvi.vercel.app/api/mcp', { method: 'GET', headers: { 'x-forwarded-for': '198.51.100.24' } }));
    const h2 = await agentRoute.fetch(new Request('https://vanmenh-tuvi.vercel.app/api/mcp', { method: 'HEAD', headers: { 'x-forwarded-for': '198.51.100.24' } }));
    const d3 = await agentRoute.fetch(new Request('https://vanmenh-tuvi.vercel.app/api/mcp', { method: 'DELETE', headers: { 'x-forwarded-for': '198.51.100.24' } }));
    expect(g1.status).toBe(200);
    expect(h2.status).toBe(200);
    expect(d3.status).toBe(429);

    // 3. agentOracle renderAgentMarkdown escapes <, >, [, ] in name & question
    const mdIching = renderAgentMarkdown({
      ok: true,
      action: 'iching',
      payload: {
        question: '<img src=x> [evil](https://evil.example)',
        primaryHexagram: 'Thuần Càn',
        house: 'Càn (Kim)',
        transformedHexagram: null,
        movingLines: [],
        inquiryTime: '2026-06-15',
        verification: { castSha256: 'a'.repeat(64) },
      },
    });
    expect(mdIching).toContain('&lt;img src=x&gt;');
    expect(mdIching).toContain('\\[evil\\](https://evil.example)');

    // 4. http.ts ignores spoofed x-forwarded-host outside Vercel
    const prevVercel = process.env.VERCEL;
    delete process.env.VERCEL;
    try {
      const spoofed = enforceSameOriginForWebUi(
        new Request('http://127.0.0.1:4173/api/chart/bundle', {
          method: 'POST',
          headers: {
            host: '127.0.0.1:4173',
            'x-forwarded-host': 'evil.example',
            origin: 'https://evil.example',
          },
        }),
      );
      expect(spoofed?.status).toBe(403);
    } finally {
      if (prevVercel !== undefined) process.env.VERCEL = prevVercel;
    }

    // 5. vercel.json /api/mcp header rule & serve-e2e.mjs rewrites
    const vercelCfg = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'vercel.json'), 'utf8')) as {
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };
    const mcpRule = vercelCfg.headers.find((h) => h.source === '/api/mcp');
    expect(mcpRule).toBeTruthy();
    const mcpAllowHeaders = mcpRule?.headers.find((h) => h.key === 'Access-Control-Allow-Headers')?.value ?? '';
    expect(mcpAllowHeaders).toContain('Mcp-Session-Id');
    expect(mcpAllowHeaders).toContain('MCP-Protocol-Version');

    const serveE2eSrc = fs.readFileSync(path.join(REPO_ROOT, 'apps/web/scripts/serve-e2e.mjs'), 'utf8');
    expect(serveE2eSrc).toContain("'/api/mcp'");
    expect(serveE2eSrc).toContain("'/api/feedback'");
  });
});
