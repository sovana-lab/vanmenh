import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { ElectionalDayResult, FindAuspiciousDatesResult } from 'sovana-geo-time';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import {
  computeServerTrachNhat,
  enhanceTrachNhatReport,
  type ServerTrachNhatReport,
} from '../../api/_lib/trachNhat.js';
import { validateTrachNhatBody } from '../../api/_lib/validation.js';
import {
  computeCompletedProfectionAge,
  computeJcsSha256,
  computeWestNatal,
  computeWestVedic,
} from '../../api/_lib/westEngine.js';
import thienThoiRoute, {
  buildQimenClassicalAnalysis,
  computeGateRelation,
  type QimenGateRelationCode,
  type QimenIntent,
  type QimenWasmChart,
  type QimenWasmPalace,
} from '../../api/thien-thoi.js';
import trachNhatRoute from '../../api/trach-nhat.js';
import westHandler from '../../api/west/[action].js';

const REPO_ROOT = path.resolve(process.cwd());

const SYNTHETIC_HANOI_1992 = {
  name: 'Phạm Minh Tuấn',
  gender: 'male',
  year: 1992,
  month: 4,
  day: 12,
  hour: 9,
  minute: 30,
  calendarMode: 'VN_HISTORICAL',
  leapMonthPolicy: 'keep',
  lateZiPolicy: 'next-day',
  birthLocation: 'Hà Nội',
  currentLocation: 'Hà Nội',
  activeSilo: 'nam-phai',
  targetYear: 2026,
  birthTimeMode: 'EXACT_TIME',
  twinPosition: 'SANG',
  hospitalVerifiedHour: true,
  lockedShichenBranch: null,
};

const SYNTHETIC_DANANG_1988 = {
  name: 'Lê Bảo Ngọc',
  gender: 'female',
  year: 1988,
  month: 11,
  day: 20,
  hour: 15,
  minute: 10,
  calendarMode: 'VN_HISTORICAL',
  leapMonthPolicy: 'keep',
  lateZiPolicy: 'next-day',
  birthLocation: 'Đà Nẵng',
  currentLocation: 'Đà Nẵng',
  activeSilo: 'nam-phai',
  targetYear: 2026,
  birthTimeMode: 'EXACT_TIME',
  twinPosition: 'CHIEU',
  hospitalVerifiedHour: true,
  lockedShichenBranch: null,
};

const SAT_CHU_DUONG_BY_LUNAR_MONTH = [0, 1, 1, 10, 4, 4, 1, 4, 1, 4, 7, 4] as const;
const THO_TU_BY_LUNAR_MONTH = [10, 4, 11, 5, 0, 6, 1, 7, 2, 8, 3, 9] as const;
const DUONG_CONG_KY_KEYS = new Set([
  '1-13',
  '2-11',
  '3-9',
  '4-7',
  '5-5',
  '6-3',
  '7-1',
  '7-29',
  '8-27',
  '9-25',
  '10-23',
  '11-21',
  '12-19',
]);
const TAM_NUONG_DAYS = new Set([3, 7, 13, 18, 22, 27]);
const NGUYET_KY_DAYS = new Set([5, 14, 23]);

function makeTrachNhatRequest(body: unknown, method = 'POST'): Request {
  return new Request('http://localhost/api/trach-nhat', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  });
}

function makeThienThoiRequest(
  pathAndQuery: string,
  options: { method?: string; body?: unknown; headers?: Record<string, string> } = {},
): Request {
  const method = options.method ?? 'GET';
  return new Request(`https://vanmenh-tuvi.vercel.app${pathAndQuery}`, {
    method,
    headers: {
      ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers ?? {}),
    },
    ...(options.body !== undefined && method !== 'GET' && method !== 'HEAD'
      ? { body: JSON.stringify(options.body) }
      : {}),
  });
}

function makeWestRequest(action: string, body: unknown, method = 'POST'): Request {
  return new Request(`http://127.0.0.1:4186/api/west/${action}`, {
    method,
    headers: { 'content-type': 'application/json' },
    ...(method === 'POST' ? { body: JSON.stringify(body) } : {}),
  });
}

function makeBaseElectionalDay(overrides: Partial<ElectionalDayResult> = {}): ElectionalDayResult {
  return {
    date: '2026-06-10',
    epochDay: 20614,
    jdn: 2461202,
    lunarDate: { year: 2026, month: 4, day: 25, isLeapMonth: false, labelVi: '25/04/2026 ÂL' },
    solarTermVi: 'Mang Chủng',
    canChiYear: 'Bính Ngọ',
    canChiMonth: 'Giáp Ngọ',
    canChiDay: 'Canh Mão',
    dayStemIndex: 6,
    dayBranchIndex: 3,
    baziMonthBranchIndex: 6,
    truc12: {
      index: 8,
      id: 'thanh',
      nameVi: 'Thành',
      hanZi: '成',
      rating: 'CAT',
      isNguyetPha: false,
      summaryVi: 'Cát nhật thành tựu.',
    },
    tu28: {
      index: 0,
      nameVi: 'Giác',
      hanZi: '角',
      fullNameVi: 'Giác Mộc Giao',
      elementVi: 'Mộc',
      quadrantVi: 'Đông Phương Thanh Long',
      rating: 'CAT',
      summaryVi: 'Cát tú.',
    },
    hoangDaoDay: true,
    hoangDaoGodIndex: 0,
    hoangDaoGodVi: 'Thanh Long',
    hoangDaoHours: [
      { branchIndex: 0, branchVi: 'Tý', canChiVi: 'Bính Tý', timeRange: '23:00–01:00', godVi: 'Kim Quỹ', isPersonalClash: false },
      { branchIndex: 1, branchVi: 'Sửu', canChiVi: 'Đinh Sửu', timeRange: '01:00–03:00', godVi: 'Bảo Quang', isPersonalClash: false },
      { branchIndex: 4, branchVi: 'Thìn', canChiVi: 'Canh Thìn', timeRange: '07:00–09:00', godVi: 'Ngọc Đường', isPersonalClash: false },
      { branchIndex: 5, branchVi: 'Tỵ', canChiVi: 'Tân Tỵ', timeRange: '09:00–11:00', godVi: 'Tư Mệnh', isPersonalClash: false },
      { branchIndex: 7, branchVi: 'Mùi', canChiVi: 'Quý Mùi', timeRange: '13:00–15:00', godVi: 'Thanh Long', isPersonalClash: false },
      { branchIndex: 10, branchVi: 'Tuất', canChiVi: 'Bính Tuất', timeRange: '19:00–21:00', godVi: 'Minh Đường', isPersonalClash: false },
    ],
    taboos: [],
    score: 88,
    tierVi: 'Đại Cát',
    clashReasons: [],
    auspiciousReasons: ['Ngày Hoàng Đạo (Thanh Long)'],
    ...overrides,
  };
}

function makeSyntheticOuterPalace(palace: number, overrides: Partial<QimenWasmPalace> = {}): QimenWasmPalace {
  const dirs: Record<number, { dir: string; trigram: string; elem: string }> = {
    1: { dir: 'Bắc', trigram: 'Khảm', elem: 'Thủy' },
    2: { dir: 'Tây Nam', trigram: 'Khôn', elem: 'Thổ' },
    3: { dir: 'Đông', trigram: 'Chấn', elem: 'Mộc' },
    4: { dir: 'Đông Nam', trigram: 'Tốn', elem: 'Mộc' },
    6: { dir: 'Tây Bắc', trigram: 'Càn', elem: 'Kim' },
    7: { dir: 'Tây', trigram: 'Đoài', elem: 'Kim' },
    8: { dir: 'Đông Bắc', trigram: 'Cấn', elem: 'Thổ' },
    9: { dir: 'Nam', trigram: 'Ly', elem: 'Hỏa' },
  };
  const info = dirs[palace]!;
  return {
    palace,
    directionVi: info.dir,
    trigramVi: info.trigram,
    elementVi: info.elem,
    heavenStemIndex: 1,
    heavenStemVi: 'Ất',
    earthStemIndex: 2,
    earthStemVi: 'Bính',
    carriedHeavenStemIndex: null,
    carriedHeavenStemVi: null,
    carriedStarId: null,
    carriedStarVi: null,
    starId: 'thien-tam',
    starVi: 'Thiên Tâm',
    starElementVi: 'Kim',
    gateId: 'khai-mon',
    gateVi: 'Khai Môn',
    gateElementVi: 'Kim',
    deityId: 'truc-phu',
    deityVi: 'Trực Phù',
    isTrucPhu: palace === 6,
    isTrucSu: palace === 6,
    isMaTinh: false,
    isTuanKhong: false,
    ...overrides,
  };
}

describe('Gen-14D Server Contracts: Guardrails, Trạch Nhật, Kỳ Môn, West & Vedic', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
    delete process.env.VERCEL;
    delete process.env.RATE_LIMIT_MAX;
    vi.useRealTimers();
  });

  // =========================================================================
  // 0. Guardrails: Serverless Function Count <= 12 & vendor/ Untouched
  // =========================================================================
  it('enforces Vercel Hobby <= 12 non-_lib .ts functions under api/ and keeps vendor/*.tgz intact & untouched', () => {
    const apiRoot = path.join(REPO_ROOT, 'api');
    const fnFiles: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory()) {
          if (entry.name.startsWith('_')) continue;
          walk(path.join(dir, entry.name));
        } else if (entry.isFile() && entry.name.endsWith('.ts')) {
          fnFiles.push(path.relative(apiRoot, path.join(dir, entry.name)).replace(/\\/g, '/'));
        }
      }
    };
    walk(apiRoot);

    expect(fnFiles.length).toBeLessThanOrEqual(12);
    expect(fnFiles).toContain('thien-thoi.ts');
    expect(fnFiles).toContain('trach-nhat.ts');
    expect(fnFiles).toContain('west/[action].ts');

    const expectedTarballs = [
      'sovana-geo-time-0.7.0.tgz',
      'sovana-kernel-0.7.0.tgz',
      'sovana-solver-0.7.0.tgz',
    ];
    const vendorDir = path.join(REPO_ROOT, 'vendor');
    const actualFiles = fs
      .readdirSync(vendorDir, { withFileTypes: true })
      .filter((d) => d.isFile())
      .map((d) => d.name)
      .sort();
    expect(actualFiles).toEqual([...expectedTarballs].sort());

    for (const file of expectedTarballs) {
      const buf = fs.readFileSync(path.join(vendorDir, file));
      expect(buf.byteLength).toBeGreaterThan(10_000);
      // Gzip magic bytes 0x1f 0x8b
      expect(buf[0]).toBe(0x1f);
      expect(buf[1]).toBe(0x8b);
    }

    const vendorGitStatus = execSync('git status --porcelain -- vendor', {
      cwd: REPO_ROOT,
      encoding: 'utf8',
    }).trim();
    expect(vendorGitStatus).toBe('');
  });

  // =========================================================================
  // 1. Part 1 Trạch Nhật: Classical Taboos, Caps, Breakdown, Notes, hourUnknown
  // =========================================================================
  it('distinguishes Sát Chủ Dương (Ngọc Hạp Chánh Tông, -28 Hard Veto) from Sát Chủ Âm (kỵ mai táng) and enforces exact scoreBreakdown sum', async () => {
    const res = await trachNhatRoute.fetch(
      makeTrachNhatRequest({
        birthInput: SYNTHETIC_HANOI_1992,
        startDate: '2026-05-01',
        endDate: '2026-07-15',
        activity: 'khai-truong',
        topN: 5,
      }),
    );
    expect(res.status).toBe(200);
    const report = (await res.json()) as ServerTrachNhatReport;
    expect(report.days).toHaveLength(76);

    // Every day must have non-empty scoreBreakdown whose deltas sum exactly to day.score
    for (const day of report.days) {
      expect(Array.isArray(day.scoreBreakdown)).toBe(true);
      expect(day.scoreBreakdown.length).toBeGreaterThan(0);
      const sum = day.scoreBreakdown.reduce((acc, item) => acc + item.delta, 0);
      expect(sum, `${day.date} breakdown sum`).toBe(day.score);
      expect(day.taboos.includes('Sát Chủ')).toBe(false);
    }

    const satChuDuongDays = report.days.filter((d) =>
      d.taboos.includes('Sát Chủ Dương (kỵ việc dương)'),
    );
    const satChuAmDays = report.days.filter((d) =>
      d.taboos.includes('Sát Chủ Âm (kỵ mai táng)'),
    );

    expect(satChuDuongDays.length).toBeGreaterThanOrEqual(2);
    expect(satChuAmDays.length).toBeGreaterThanOrEqual(2);

    for (const day of satChuDuongDays) {
      expect(SAT_CHU_DUONG_BY_LUNAR_MONTH[day.lunarDate.month - 1]).toBe(day.dayBranchIndex);
      const bd = day.scoreBreakdown.find((item) => item.key === 'sat_chu_duong');
      expect(bd?.delta).toBe(-28);
      expect(day.score).toBeLessThanOrEqual(47);
      expect(day.tierVi).not.toBe('Đại Cát');
      expect(day.tierVi).not.toBe('Thuận Lợi');
      expect(report.topDays.some((t) => t.date === day.date)).toBe(false);
    }

    // Controlled check proving Sát Chủ Âm alone is reclassified WITHOUT -28 or Hard Veto cap
    const mockSatChuAmResult: FindAuspiciousDatesResult = {
      sha256: '0'.repeat(64),
      basis: 'SOLAR_TERM_MONTH',
      calendarMode: 'VN_HISTORICAL',
      location: 'Hà Nội',
      startDate: '2026-06-10',
      endDate: '2026-06-10',
      activity: 'khai-truong',
      personalized: false,
      totalDaysEvaluated: 1,
      days: [
        makeBaseElectionalDay({
          lunarDate: { year: 2026, month: 4, day: 25, isLeapMonth: false, labelVi: '25/04/2026 ÂL' },
          dayBranchIndex: 3, // Month 4 Sát Chủ Dương is Tuất(10); Mão(3) avoids Sát Chủ Dương & Thiên Cương
          taboos: ['Sát Chủ'],
          clashReasons: ['Phạm ngày Sát Chủ (kỵ việc âm)'],
          score: 90,
          tierVi: 'Đại Cát',
        }),
      ],
      topDays: [],
    };
    const enhancedAm = enhanceTrachNhatReport(mockSatChuAmResult);
    expect(enhancedAm.days[0]!.taboos).toEqual(['Sát Chủ Âm (kỵ mai táng)']);
    expect(enhancedAm.days[0]!.score).toBe(90);
    expect(enhancedAm.days[0]!.tierVi).toBe('Đại Cát');
    expect(enhancedAm.topDaysWarningVi).toBeUndefined();
    expect(enhancedAm.days[0]!.scoreBreakdown.some((b) => b.key === 'sat_chu_duong')).toBe(false);
  });

  it('applies event-specific taboos (cuoi-hoi, dong-tho/nhap-trach, xuat-hanh/khai-truong) and leaves tong-quat clean of them', async () => {
    const fetchRange = async (activity: string) => {
      resetRateLimitStore();
      const res = await trachNhatRoute.fetch(
        makeTrachNhatRequest({
          startDate: '2026-05-18',
          endDate: '2026-06-18',
          activity,
          location: 'Hà Nội',
        }),
      );
      expect(res.status, activity).toBe(200);
      return (await res.json()) as ServerTrachNhatReport;
    };

    const cuoiHoi = await fetchRange('cuoi-hoi');
    expect(cuoiHoi.days.some((d) => d.taboos.includes('Hồng Sa'))).toBe(true);
    expect(cuoiHoi.days.some((d) => d.taboos.includes('Không Phòng'))).toBe(true);
    for (const d of cuoiHoi.days.filter((x) => x.taboos.includes('Hồng Sa'))) {
      expect(d.scoreBreakdown.find((b) => b.key === 'taboo_hong_sa')?.delta).toBe(-12);
      expect(d.score).toBeLessThanOrEqual(64);
    }
    for (const d of cuoiHoi.days.filter((x) => x.taboos.includes('Không Phòng'))) {
      expect(d.scoreBreakdown.find((b) => b.key === 'taboo_khong_phong')?.delta).toBe(-12);
      expect(d.score).toBeLessThanOrEqual(64);
    }

    for (const groundAct of ['dong-tho', 'nhap-trach'] as const) {
      const rep = await fetchRange(groundAct);
      expect(rep.days.some((d) => d.taboos.includes('Thổ Phủ')), groundAct).toBe(true);
      expect(rep.days.some((d) => d.taboos.includes('Địa Tặc')), groundAct).toBe(true);
      expect(rep.days.some((d) => d.taboos.includes('Vãng Vong')), groundAct).toBe(true);
      for (const d of rep.days.filter((x) => x.taboos.includes('Thổ Phủ'))) {
        expect(d.scoreBreakdown.find((b) => b.key === 'taboo_tho_phu')?.delta).toBe(-12);
      }
      for (const d of rep.days.filter((x) => x.taboos.includes('Địa Tặc'))) {
        expect(d.scoreBreakdown.find((b) => b.key === 'taboo_dia_tac')?.delta).toBe(-12);
      }
    }

    for (const launchAct of ['xuat-hanh', 'khai-truong'] as const) {
      const rep = await fetchRange(launchAct);
      expect(rep.days.some((d) => d.taboos.includes('Vãng Vong')), launchAct).toBe(true);
      expect(rep.days.some((d) => d.taboos.includes('Thiên Cương')), launchAct).toBe(true);
      for (const d of rep.days.filter((x) => x.taboos.includes('Thiên Cương'))) {
        expect(d.scoreBreakdown.find((b) => b.key === 'taboo_thien_cuong')?.delta).toBe(-12);
      }
    }

    const tongQuat = await fetchRange('tong-quat');
    const eventOnlyTags = new Set(['Hồng Sa', 'Không Phòng', 'Thổ Phủ', 'Địa Tặc', 'Vãng Vong', 'Thiên Cương']);
    for (const d of tongQuat.days) {
      expect(d.taboos.some((t) => eventOnlyTags.has(t))).toBe(false);
    }
  });

  it('scores personal Lục Hại and Tam Hình (Vô Ân, Trì Thế, Vô Lễ, Tự Hình) against natal year branch', () => {
    const runForBirth = (birth: Record<string, unknown>) => {
      const check = validateTrachNhatBody({
        birthInput: birth,
        startDate: '2026-06-01',
        endDate: '2026-06-15',
        activity: 'tong-quat',
      });
      if ('response' in check) throw new Error('Unexpected validation error');
      return computeServerTrachNhat(check.data);
    };

    // 1992 Nhâm Thân (branch 8): Hợi(11) Lục Hại, Dần(2)/Tỵ(5) Tam Hình Vô Ân
    const repThan = runForBirth(SYNTHETIC_HANOI_1992);
    const hoiDay = repThan.days.find((d) => d.dayBranchIndex === 11);
    const tyDay = repThan.days.find((d) => d.dayBranchIndex === 5);
    expect(hoiDay?.scoreBreakdown.find((b) => b.key === 'personal_luc_hai')?.delta).toBe(-6);
    expect(hoiDay?.clashReasons.some((r) => /Lục Hại/i.test(r))).toBe(true);
    expect(tyDay?.scoreBreakdown.find((b) => b.key === 'personal_tam_hinh')?.delta).toBe(-6);
    expect(tyDay?.clashReasons.some((r) => /Tam Hình Vô Ân/i.test(r))).toBe(true);

    // 1988 Mậu Thìn (branch 4): Mão(3) Lục Hại, Thìn(4) Tự Hình
    const repThin = runForBirth(SYNTHETIC_DANANG_1988);
    const maoDay = repThin.days.find((d) => d.dayBranchIndex === 3);
    const thinDay = repThin.days.find((d) => d.dayBranchIndex === 4);
    expect(maoDay?.scoreBreakdown.find((b) => b.key === 'personal_luc_hai')?.delta).toBe(-6);
    expect(thinDay?.scoreBreakdown.find((b) => b.key === 'personal_tam_hinh')?.delta).toBe(-6);
    expect(thinDay?.clashReasons.some((r) => /Tự Hình/i.test(r))).toBe(true);

    // 1985 Ất Sửu (branch 1): Mùi(7)/Tuất(10) Tam Hình Trì Thế
    const repSuu = runForBirth({ ...SYNTHETIC_HANOI_1992, year: 1985, month: 5, day: 10 });
    const muiDay = repSuu.days.find((d) => d.dayBranchIndex === 7);
    expect(muiDay?.clashReasons.some((r) => /Tam Hình Trì Thế/i.test(r))).toBe(true);

    // 1987 Đinh Mão (branch 3): Tý(0) Tam Hình Vô Lễ
    const repMao = runForBirth({ ...SYNTHETIC_HANOI_1992, year: 1987, month: 5, day: 10 });
    const tyBranchDay = repMao.days.find((d) => d.dayBranchIndex === 0);
    expect(tyBranchDay?.clashReasons.some((r) => /Tam Hình Vô Lễ/i.test(r))).toBe(true);
  });

  it('caps Hard Veto <= 47 & Soft Taboo <= 64, demotes Hard-Veto days from topDays, and emits topDaysWarningVi when all days are hard-vetoed', async () => {
    const res = await trachNhatRoute.fetch(
      makeTrachNhatRequest({
        birthInput: SYNTHETIC_HANOI_1992,
        startDate: '2026-05-01',
        endDate: '2026-07-15',
        activity: 'tong-quat',
        topN: 5,
      }),
    );
    expect(res.status).toBe(200);
    const report = (await res.json()) as ServerTrachNhatReport;

    const isHardVetoDay = (d: ServerTrachNhatReport['days'][number]) =>
      d.taboos.includes('Sát Chủ Dương (kỵ việc dương)') ||
      THO_TU_BY_LUNAR_MONTH[d.lunarDate.month - 1] === d.dayBranchIndex ||
      DUONG_CONG_KY_KEYS.has(`${d.lunarDate.month}-${d.lunarDate.day}`) ||
      d.truc12.isNguyetPha ||
      d.taboos.some((t) => /Thọ Tử|Dương Công|Nguyệt Phá|Xung Thái Tuế|Tuế Phá/i.test(t));

    const hardDays = report.days.filter(isHardVetoDay);
    expect(hardDays.length).toBeGreaterThanOrEqual(5);
    expect(report.topDaysWarningVi).toBeUndefined();

    for (const hd of hardDays) {
      expect(hd.score, `${hd.date} hard veto score`).toBeLessThanOrEqual(47);
      expect(hd.tierVi).not.toBe('Đại Cát');
      expect(hd.tierVi).not.toBe('Thuận Lợi');
      expect(report.topDays.some((t) => t.date === hd.date)).toBe(false);
    }

    // Soft taboos: Tam Nương (3,7,13,18,22,27) & Nguyệt Kỵ (5,14,23)
    const tamNuongDays = report.days.filter((d) => TAM_NUONG_DAYS.has(d.lunarDate.day));
    const nguyetKyDays = report.days.filter((d) => NGUYET_KY_DAYS.has(d.lunarDate.day));
    expect(tamNuongDays.length).toBeGreaterThanOrEqual(5);
    expect(nguyetKyDays.length).toBeGreaterThanOrEqual(3);

    for (const sd of [...tamNuongDays, ...nguyetKyDays]) {
      expect(sd.score, `${sd.date} soft taboo score`).toBeLessThanOrEqual(64);
      expect(sd.tierVi).not.toBe('Đại Cát');
      expect(sd.tierVi).not.toBe('Thuận Lợi');
    }

    // High-score synthetic soft-taboo check proves <= 64 cap fires even when WASM base score is 95
    const softCapReport = enhanceTrachNhatReport({
      sha256: '1'.repeat(64),
      basis: 'SOLAR_TERM_MONTH',
      calendarMode: 'VN_HISTORICAL',
      location: 'Hà Nội',
      startDate: '2026-06-17',
      endDate: '2026-06-18',
      activity: 'tong-quat',
      personalized: false,
      totalDaysEvaluated: 2,
      days: [
        makeBaseElectionalDay({
          date: '2026-06-17',
          lunarDate: { year: 2026, month: 5, day: 3, isLeapMonth: false, labelVi: '03/05/2026 ÂL' },
          dayBranchIndex: 3, // Mão(3) avoids Ngọ Tuế Phá, Month 5 Sát Chủ Dương(4), Thọ Tử(0)
          taboos: ['Tam Nương'],
          score: 95,
          tierVi: 'Đại Cát',
        }),
        makeBaseElectionalDay({
          date: '2026-06-28',
          lunarDate: { year: 2026, month: 5, day: 14, isLeapMonth: false, labelVi: '14/05/2026 ÂL' },
          dayBranchIndex: 2, // 14/05 avoids Dương Công Kỵ [5,5] -> pure Nguyệt Kỵ soft cap 64
          taboos: ['Nguyệt Kỵ'],
          score: 95,
          tierVi: 'Đại Cát',
        }),
      ],
      topDays: [],
    });
    for (const d of softCapReport.days) {
      expect(d.score).toBe(64);
      expect(d.tierVi).toBe('Trung Hòa');
      expect(d.tierVi).not.toBe('Đại Cát');
      expect(d.scoreBreakdown.some((b) => b.key === 'veto_soft_cap')).toBe(true);
    }

    // Single hard-vetoed date via POST /api/trach-nhat triggers topDaysWarningVi fallback
    const oneHardDate = hardDays[0]!.date;
    resetRateLimitStore();
    const allHardRes = await trachNhatRoute.fetch(
      makeTrachNhatRequest({
        birthInput: SYNTHETIC_HANOI_1992,
        startDate: oneHardDate,
        endDate: oneHardDate,
        activity: 'tong-quat',
        topN: 5,
      }),
    );
    expect(allHardRes.status).toBe(200);
    const allHardJson = (await allHardRes.json()) as ServerTrachNhatReport;
    expect(allHardJson.topDaysWarningVi).toBeTruthy();
    expect(allHardJson.topDaysWarningVi).toContain('sạch đại kỵ');
    expect(allHardJson.topDays).toHaveLength(1);
    expect(allHardJson.topDays[0]!.date).toBe(oneHardDate);
  });

  it('annotates Thiên Đức (Kim Đường) without mutating hoangDaoGodVi, annotates Tý sớm/Tý muộn, and honors hourUnknown invariance', async () => {
    const res = await trachNhatRoute.fetch(
      makeTrachNhatRequest({
        startDate: '2026-06-01',
        endDate: '2026-06-30',
        activity: 'tong-quat',
      }),
    );
    expect(res.status).toBe(200);
    const report = (await res.json()) as ServerTrachNhatReport;

    const thienDucDays = report.days.filter((d) => d.hoangDaoGodVi === 'Thiên Đức');
    expect(thienDucDays.length).toBeGreaterThanOrEqual(2);
    for (const d of thienDucDays) {
      expect(d.hoangDaoGodVi).toBe('Thiên Đức');
      expect(d.hoangDaoGodNoteVi).toBe('Thiên Đức (Kim Đường)');
    }

    const ziHourDays = report.days.filter((d) => d.hoangDaoHours.some((h) => h.branchIndex === 0));
    expect(ziHourDays.length).toBeGreaterThanOrEqual(2);
    for (const d of ziHourDays) {
      const ziSlot = d.hoangDaoHours.find((h) => h.branchIndex === 0)!;
      expect(ziSlot.timeRange).toContain('00:00–01:00');
      expect(ziSlot.timeRange).toContain('23:00–24:00');
      expect(d.earlyLateZiNoteVi).toContain('Tý sớm (00:00–01:00');
      expect(d.earlyLateZiNoteVi).toContain('Tý muộn (23:00–24:00');
    }

    // hourUnknown invariance across dummy hours (3:15 vs 22:45)
    resetRateLimitStore();
    const resUnknownA = await trachNhatRoute.fetch(
      makeTrachNhatRequest({
        birthInput: {
          ...SYNTHETIC_HANOI_1992,
          hour: 3,
          minute: 15,
          birthTimeMode: 'UNKNOWN',
          hospitalVerifiedHour: false,
          lockedShichenBranch: null,
        },
        startDate: '2026-06-01',
        endDate: '2026-06-07',
        activity: 'khai-truong',
      }),
    );
    resetRateLimitStore();
    const resUnknownB = await trachNhatRoute.fetch(
      makeTrachNhatRequest({
        birthInput: {
          ...SYNTHETIC_HANOI_1992,
          hour: 22,
          minute: 45,
          birthTimeMode: 'UNKNOWN',
          hospitalVerifiedHour: false,
          lockedShichenBranch: null,
        },
        startDate: '2026-06-01',
        endDate: '2026-06-07',
        activity: 'khai-truong',
      }),
    );
    expect(resUnknownA.status).toBe(200);
    expect(resUnknownB.status).toBe(200);
    const jsonUnknownA = (await resUnknownA.json()) as ServerTrachNhatReport;
    const jsonUnknownB = (await resUnknownB.json()) as ServerTrachNhatReport;

    expect(jsonUnknownA.personalProfile?.hourUnknown).toBe(true);
    expect(jsonUnknownA.personalProfile?.dungThanElementVi).toBeNull();
    expect(jsonUnknownA.personalProfile?.hyThanElementVi).toBeNull();
    expect(jsonUnknownA.personalProfile?.kyThanElementsVi).toEqual([]);
    expect(jsonUnknownA.personalProfile?.menhBranchVi).toBe('');
    expect(jsonUnknownA.personalProfile?.caveatVi).toBeTruthy();
    expect(jsonUnknownA.sha256).toBe(jsonUnknownB.sha256);
    expect(jsonUnknownA.days).toEqual(jsonUnknownB.days);
  });

  // =========================================================================
  // 2. Part 3 Kỳ Môn: GET Legacy, GET/POST Qimen, Classical Analysis, Security
  // =========================================================================
  it('preserves GET /api/thien-thoi legacy contract, adds Qimen on GET ?includeQimen=1 & POST across all 5 intents', async () => {
    // 1. Legacy GET /api/thien-thoi without includeQimen
    const legacyRes = await thienThoiRoute.fetch(makeThienThoiRequest('/api/thien-thoi'));
    expect(legacyRes.status).toBe(200);
    const legacy = (await legacyRes.json()) as Record<string, unknown>;
    expect(typeof legacy.solarDate).toBe('string');
    expect(typeof legacy.canChiYear).toBe('string');
    expect(typeof legacy.canChiMonth).toBe('string');
    expect(typeof legacy.canChiDay).toBe('string');
    expect(typeof legacy.canChiHour).toBe('string');
    expect(typeof legacy.shichenLabel).toBe('string');
    expect('qimen' in legacy).toBe(false);
    expect('qimenAnalysis' in legacy).toBe(false);
    expect('intent' in legacy).toBe(false);

    // 2. GET /api/thien-thoi?includeQimen=1&intent=xuat-hanh
    resetRateLimitStore();
    const getQimenRes = await thienThoiRoute.fetch(
      makeThienThoiRequest('/api/thien-thoi?includeQimen=1&intent=xuat-hanh'),
    );
    expect(getQimenRes.status).toBe(200);
    const getQimen = (await getQimenRes.json()) as {
      solarDate: string;
      intent: QimenIntent;
      qimen: QimenWasmChart;
      qimenAnalysis: ReturnType<typeof buildQimenClassicalAnalysis>;
    };
    expect(typeof getQimen.solarDate).toBe('string');
    expect(getQimen.intent).toBe('xuat-hanh');
    expect(getQimen.qimen.palaces).toHaveLength(9);
    expect(getQimen.qimenAnalysis.intent).toBe('xuat-hanh');
    expect(getQimen.qimenAnalysis.palaces).toHaveLength(8);

    // 3. POST /api/thien-thoi across all 5 intents with explicit date/time/location/calendarMode
    const intents: readonly QimenIntent[] = [
      'tong-quat',
      'xuat-hanh',
      'cau-tai',
      'cong-danh',
      'dam-phan',
    ];
    const validGateCodes = new Set<QimenGateRelationCode>(['hoa', 'nghia', 'tiet', 'mon-buc', 'che']);

    for (const intent of intents) {
      resetRateLimitStore();
      const postRes = await thienThoiRoute.fetch(
        makeThienThoiRequest('/api/thien-thoi', {
          method: 'POST',
          body: {
            date: '2026-06-15',
            time: '09:30',
            location: 'Đà Nẵng',
            calendarMode: 'VN_HISTORICAL',
            intent,
          },
        }),
      );
      expect(postRes.status, intent).toBe(200);
      const data = (await postRes.json()) as {
        intent: QimenIntent;
        qimen: QimenWasmChart;
        qimenAnalysis: ReturnType<typeof buildQimenClassicalAnalysis>;
      };
      expect(data.intent).toBe(intent);
      expect(data.qimen.palaces).toHaveLength(9);
      const analysis = data.qimenAnalysis;
      expect(analysis.intent).toBe(intent);
      expect(analysis.palaces).toHaveLength(8);
      for (const p of analysis.palaces) {
        expect(p.palace).not.toBe(5);
        expect(p.gateRelation).not.toBeNull();
        expect(validGateCodes.has(p.gateRelation!.code)).toBe(true);
      }
      expect(Array.isArray(analysis.khacUngHighlights)).toBe(true);
      expect(Array.isArray(analysis.lucNghiKichHinh)).toBe(true);
      expect(typeof analysis.structuralPatterns.isPhucNgam).toBe('boolean');
      expect(typeof analysis.structuralPatterns.isPhanNgam).toBe('boolean');
      expect(analysis.bestDirections.length).toBeGreaterThanOrEqual(2);
      expect(analysis.bestDirections.length).toBeLessThanOrEqual(3);
      expect(analysis.avoidDirections.length).toBeGreaterThanOrEqual(1);
      expect(analysis.directionalAdviceVi.length).toBeGreaterThan(20);
    }

    // 4. Classical helpers cover all 5 gate relations, Khắc Ứng, Kích Hình, and Phục Ngâm / Phản Ngâm
    expect(computeGateRelation('Kim', 'Kim')?.code).toBe('hoa');
    expect(computeGateRelation('Hỏa', 'Mộc')?.code).toBe('nghia');
    expect(computeGateRelation('Mộc', 'Hỏa')?.code).toBe('tiet');
    expect(computeGateRelation('Mộc', 'Thổ')?.code).toBe('mon-buc');
    expect(computeGateRelation('Mộc', 'Kim')?.code).toBe('che');

    const homeGates: Record<number, { gateId: string; gateVi: string; gateElementVi: string }> = {
      1: { gateId: 'huu-mon', gateVi: 'Hưu Môn', gateElementVi: 'Thủy' },
      2: { gateId: 'tu-mon', gateVi: 'Tử Môn', gateElementVi: 'Thổ' },
      3: { gateId: 'thuong-mon', gateVi: 'Thương Môn', gateElementVi: 'Mộc' },
      4: { gateId: 'do-mon', gateVi: 'Đỗ Môn', gateElementVi: 'Mộc' },
      6: { gateId: 'khai-mon', gateVi: 'Khai Môn', gateElementVi: 'Kim' },
      7: { gateId: 'kinh-mon', gateVi: 'Kinh Môn', gateElementVi: 'Kim' },
      8: { gateId: 'sinh-mon', gateVi: 'Sinh Môn', gateElementVi: 'Thổ' },
      9: { gateId: 'canh-mon', gateVi: 'Cảnh Môn', gateElementVi: 'Hỏa' },
    };

    // Phục Ngâm + Kích Hình (Mậu in 3, Kỷ in 2, Canh in 8, Tân in 9, Nhâm in 4, Quý carried in 4) + Khắc Ứng
    const phucNgamPalaces = [1, 2, 3, 4, 6, 7, 8, 9].map((pal) => {
      const hg = homeGates[pal]!;
      const stemMap: Record<number, string> = {
        1: 'Bính',
        2: 'Kỷ',
        3: 'Mậu',
        4: 'Nhâm',
        6: 'Ất',
        7: 'Đinh',
        8: 'Canh',
        9: 'Tân',
      };
      const stem = stemMap[pal]!;
      return makeSyntheticOuterPalace(pal, {
        heavenStemVi: pal === 6 ? 'Mậu' : stem,
        earthStemVi: pal === 6 ? 'Bính' : stem,
        carriedHeavenStemVi: pal === 4 ? 'Quý' : null,
        gateId: hg.gateId,
        gateVi: hg.gateVi,
        gateElementVi: hg.gateElementVi,
      });
    });
    const phucAnalysis = buildQimenClassicalAnalysis(
      {
        juLabelVi: 'Dương Độn Nhất Cục',
        trucPhu: { originPalace: 1, starId: 'thien-bong', starVi: 'Thiên Bồng', targetPalace: 1 },
        trucSu: { originPalace: 1, gateId: 'huu-mon', gateVi: 'Hưu Môn', targetPalace: 1 },
        palaces: phucNgamPalaces,
      } as Partial<QimenWasmChart> as QimenWasmChart,
      'xuat-hanh',
    );
    expect(phucAnalysis.structuralPatterns.isPhucNgam).toBe(true);
    expect(phucAnalysis.structuralPatterns.phucNgamKind).toBe('toan-ban');
    expect(phucAnalysis.lucNghiKichHinh.map((k) => k.stemVi)).toEqual(
      expect.arrayContaining(['Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý']),
    );
    expect(phucAnalysis.khacUngHighlights.some((h) => h.nameVi === 'Thanh Long Phản Thủ')).toBe(true);

    // Phản Ngâm (trucPhu & trucSu opposite palaces 1 <-> 9)
    const phanAnalysis = buildQimenClassicalAnalysis(
      {
        juLabelVi: 'Âm Độn Cửu Cục',
        trucPhu: { originPalace: 1, starId: 'thien-bong', starVi: 'Thiên Bồng', targetPalace: 9 },
        trucSu: { originPalace: 1, gateId: 'huu-mon', gateVi: 'Hưu Môn', targetPalace: 9 },
        palaces: [1, 2, 3, 4, 6, 7, 8, 9].map((pal) => makeSyntheticOuterPalace(pal)),
      } as Partial<QimenWasmChart> as QimenWasmChart,
      'dam-phan',
    );
    expect(phanAnalysis.structuralPatterns.isPhanNgam).toBe(true);
    expect(phanAnalysis.structuralPatterns.phanNgamKind).toBe('toan-ban');
  });

  it('enforces /api/thien-thoi 400 VALIDATION_ERROR, 405 Allow: GET, POST, and VERCEL=1 403 same-origin guard', async () => {
    for (const method of ['PUT', 'DELETE'] as const) {
      const mRes = await thienThoiRoute.fetch(makeThienThoiRequest('/api/thien-thoi', { method }));
      expect(mRes.status, method).toBe(405);
      expect(mRes.headers.get('allow')).toBe('GET, POST');
    }

    const invalidBodies: Array<[string, Record<string, unknown>]> = [
      ['invalid intent', { intent: 'tai-loc-sai' }],
      ['invalid date', { date: '2026-02-30' }],
      ['out-of-range date', { date: '1899-12-31' }],
      ['invalid time', { time: '25:99' }],
      ['invalid calendarMode', { calendarMode: 'MARS_TIME' }],
      ['control char location', { location: 'Hà Nội\u0007' }],
      ['newline location', { location: 'Đà\nNẵng' }],
    ];
    for (const [label, body] of invalidBodies) {
      resetRateLimitStore();
      const res = await thienThoiRoute.fetch(
        makeThienThoiRequest('/api/thien-thoi', { method: 'POST', body }),
      );
      expect(res.status, label).toBe(400);
      const json = (await res.json()) as { error?: { code?: string } };
      expect(json.error?.code, label).toBe('VALIDATION_ERROR');
    }

    resetRateLimitStore();
    const badGet = await thienThoiRoute.fetch(
      makeThienThoiRequest('/api/thien-thoi?includeQimen=1&intent=invalid'),
    );
    expect(badGet.status).toBe(400);
    expect(((await badGet.json()) as { error?: { code?: string } }).error?.code).toBe(
      'VALIDATION_ERROR',
    );

    // Same-origin under VERCEL=1
    process.env.VERCEL = '1';
    resetRateLimitStore();
    const noOrigin = await thienThoiRoute.fetch(
      makeThienThoiRequest('/api/thien-thoi', {
        method: 'POST',
        headers: { host: 'vanmenh-tuvi.vercel.app' },
        body: { intent: 'tong-quat' },
      }),
    );
    expect(noOrigin.status).toBe(403);

    resetRateLimitStore();
    const crossSite = await thienThoiRoute.fetch(
      makeThienThoiRequest('/api/thien-thoi', {
        method: 'POST',
        headers: {
          host: 'vanmenh-tuvi.vercel.app',
          origin: 'https://evil.example',
          'sec-fetch-site': 'cross-site',
        },
        body: { intent: 'tong-quat' },
      }),
    );
    expect(crossSite.status).toBe(403);

    resetRateLimitStore();
    const sameOrigin = await thienThoiRoute.fetch(
      makeThienThoiRequest('/api/thien-thoi', {
        method: 'POST',
        headers: {
          host: 'vanmenh-tuvi.vercel.app',
          origin: 'https://vanmenh-tuvi.vercel.app',
          'sec-fetch-site': 'same-origin',
        },
        body: { intent: 'tong-quat', date: '2026-06-15', time: '09:30' },
      }),
    );
    expect(sameOrigin.status).toBe(200);
  });

  // =========================================================================
  // 3. Part 4 West & Vedic: Future-Birth Clamping, Invalid targetUtcIso, IANA DST, Pre-Birthday Profection
  // =========================================================================
  it('clamps future-birth Vedic targetUtcIso >= birth.utcIso with 200 OK and rejects invalid/blank targetUtcIso with 400', async () => {
    const tokyoFutureBirth = {
      name: 'Kenji Sato',
      date: '2030-05-01',
      time: '12:00',
      tzOffsetMinutes: 540, // 12:00 JST = 03:00 UTC
      latitudeDeg: 35.6762,
      longitudeDeg: 139.6503,
      ayanamsa: 'sidereal_lahiri' as const,
      targetUtcIso: '2026-01-01T00:00:00Z',
    };

    const res = await westHandler.fetch(makeWestRequest('vedic', tokyoFutureBirth));
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      vimshottariDasha: {
        activeAtTarget: { targetUtcIso: string };
      };
      sha256: string;
    };
    const birthUtcMs = Date.parse('2030-05-01T03:00:00.000Z');
    const clampedMs = Date.parse(data.vimshottariDasha.activeAtTarget.targetUtcIso);
    expect(clampedMs).toBeGreaterThanOrEqual(birthUtcMs);

    const directVedic = computeWestVedic(tokyoFutureBirth);
    expect(Date.parse(directVedic.vimshottariDasha.activeAtTarget.targetUtcIso)).toBeGreaterThanOrEqual(
      birthUtcMs,
    );

    // Invalid/blank targetUtcIso rejected with 400 VALIDATION_ERROR
    for (const badTarget of ['', '   ', 12345, 'not-a-timestamp'] as const) {
      resetRateLimitStore();
      const badRes = await westHandler.fetch(
        makeWestRequest('vedic', {
          ...tokyoFutureBirth,
          date: '1990-12-25',
          targetUtcIso: badTarget,
        }),
      );
      expect(badRes.status, String(badTarget)).toBe(400);
      const err = (await badRes.json()) as { error?: { code?: string } };
      expect(err.error?.code).toBe('VALIDATION_ERROR');
    }
  });

  it('resolves Europe/London summer BST (+60m) vs winter GMT (0m) accurately via IANA DST rules', async () => {
    const londonBase = {
      name: 'London Reference',
      time: '14:30',
      latitudeDeg: 51.5074,
      longitudeDeg: -0.1278,
    };

    const summerIana = await (
      await westHandler.fetch(
        makeWestRequest('natal', { ...londonBase, date: '2026-06-15', timezone: 'Europe/London' }),
      )
    ).json() as { julianDayUt: number; sha256: string };
    const summerBst = await (
      await westHandler.fetch(
        makeWestRequest('natal', { ...londonBase, date: '2026-06-15', tzOffsetMinutes: 60 }),
      )
    ).json() as { julianDayUt: number; sha256: string };
    const summerGmt = await (
      await westHandler.fetch(
        makeWestRequest('natal', { ...londonBase, date: '2026-06-15', tzOffsetMinutes: 0 }),
      )
    ).json() as { julianDayUt: number; sha256: string };

    expect(summerIana.julianDayUt).toBe(summerBst.julianDayUt);
    expect(summerIana.sha256).toBe(summerBst.sha256);
    expect(summerIana.julianDayUt).not.toBe(summerGmt.julianDayUt);

    resetRateLimitStore();
    const winterIana = await (
      await westHandler.fetch(
        makeWestRequest('natal', { ...londonBase, date: '2026-12-15', timezone: 'Europe/London' }),
      )
    ).json() as { julianDayUt: number; sha256: string };
    const winterGmt = await (
      await westHandler.fetch(
        makeWestRequest('natal', { ...londonBase, date: '2026-12-15', tzOffsetMinutes: 0 }),
      )
    ).json() as { julianDayUt: number; sha256: string };
    const winterBst = await (
      await westHandler.fetch(
        makeWestRequest('natal', { ...londonBase, date: '2026-12-15', tzOffsetMinutes: 60 }),
      )
    ).json() as { julianDayUt: number; sha256: string };

    expect(winterIana.julianDayUt).toBe(winterGmt.julianDayUt);
    expect(winterIana.sha256).toBe(winterGmt.sha256);
    expect(winterIana.julianDayUt).not.toBe(winterBst.julianDayUt);
  });

  it('computes pre-birthday Annual Profection age (1990-12-25 -> 35 before Dec 25, 36 on Dec 25) with valid RFC 8785 JCS sha256', async () => {
    const baseInput = {
      name: 'Arthur Pendelton',
      date: '1990-12-25',
      time: '14:30',
      timezone: 'Europe/London',
      latitudeDeg: 51.5074,
      longitudeDeg: -0.1278,
      houseSystem: 'placidus' as const,
      zodiac: 'tropical' as const,
    };

    const preBirthdayRes = await westHandler.fetch(
      makeWestRequest('natal', { ...baseInput, profectionDate: '2026-06-15' }),
    );
    expect(preBirthdayRes.status).toBe(200);
    const preData = (await preBirthdayRes.json()) as Record<string, unknown> & {
      hellenistic: { annualProfection: { age: number } };
      sha256: string;
    };
    expect(preData.hellenistic.annualProfection.age).toBe(35);
    const preWithoutHash = { ...preData };
    delete (preWithoutHash as Record<string, unknown>).sha256;
    expect(preData.sha256).toBe(computeJcsSha256(preWithoutHash));

    const onBirthdayRes = await westHandler.fetch(
      makeWestRequest('natal', { ...baseInput, profectionDate: '2026-12-25' }),
    );
    expect(onBirthdayRes.status).toBe(200);
    const onData = (await onBirthdayRes.json()) as Record<string, unknown> & {
      hellenistic: { annualProfection: { age: number } };
      sha256: string;
    };
    expect(onData.hellenistic.annualProfection.age).toBe(36);
    const onWithoutHash = { ...onData };
    delete (onWithoutHash as Record<string, unknown>).sha256;
    expect(onData.sha256).toBe(computeJcsSha256(onWithoutHash));

    // Also verify profectionYear: 2026 before Dec 25 yields age = 35
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-15T12:00:00Z'));
    const preViaYear = computeWestNatal({ ...baseInput, profectionYear: 2026 });
    expect(preViaYear.hellenistic.annualProfection.age).toBe(35);

    expect(
      computeCompletedProfectionAge('1990-12-25', {
        profectionYear: 2026,
        nowDate: new Date('2026-06-15T12:00:00Z'),
      }),
    ).toBe(35);
    expect(
      computeCompletedProfectionAge('1990-12-25', {
        profectionYear: 2026,
        nowDate: new Date('2026-12-25T12:00:00Z'),
      }),
    ).toBe(36);

    // Invalid profectionDate rejected with 400
    const badProfRes = await westHandler.fetch(
      makeWestRequest('natal', { ...baseInput, profectionDate: '2026-02-30' }),
    );
    expect(badProfRes.status).toBe(400);
  });

  it('defaults POST /api/west/transits without transitDate/transitUtcIso to current UTC date instead of hardcoded 2026-12-08', async () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2027-03-19T08:45:00Z'));
      const res = await westHandler.fetch(
        makeWestRequest('transits', {
          natal: {
            date: '1995-06-15',
            time: '09:30',
            latitudeDeg: 21.0285,
            longitudeDeg: 105.8542,
            tzOffsetMinutes: 420,
          },
        }),
      );
      expect(res.status).toBe(200);
      const json = (await res.json()) as { transitUtcIso: string };
      expect(json.transitUtcIso).toBe('2027-03-19T12:00:00.000Z');
    } finally {
      vi.useRealTimers();
    }
  });
});
