import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import hopBanRoute from '../../api/hop-ban.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import {
  computeServerHopBan,
  type ExtendedHopBanReport,
} from '../../api/_lib/hopban.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import type { ValidatedBirthInput } from '../../api/_lib/validation.js';

const FORBIDDEN_DEFAULT_JARGON = [
  'sha-256',
  'stratum',
  'axiom silo',
  'church-rosser',
  'millibits',
  'xuất ảnh retina',
  'retina 2x',
  'sảnh 3d',
  'vector gốc',
  'de440s',
  'wgs-84',
  'vincenty',
  'định bàn mù',
  'mỏ neo khách quan',
  'qđ 121-cp',
  'giao thoa bất biến',
  '#hash',
] as const;

const PROSE_CORRUPTION_RE = /\b(undefined|NaN)\b|\[object Object\]|\$\{|\{\{|\(\(|\)\s*\(/;

function makeBirthInput(overrides: Partial<ValidatedBirthInput> = {}): ValidatedBirthInput {
  return {
    id: 'syn-test-id',
    fullName: 'Lê Minh Tuấn',
    gender: 'male',
    year: 1995,
    month: 6,
    day: 15,
    hour: 0,
    minute: 30,
    calendarMode: 'VN_HISTORICAL',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'civil',
    birthLocation: 'Hà Nội',
    currentLocation: 'Hà Nội',
    activeSilo: 'nam-phai',
    targetYear: 2026,
    hourCertaintyMode: 'EXACT_TIME',
    birthTimeWindow: 'SANG',
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'general',
    ...overrides,
  };
}

function toHttpBirthPayload(input: ValidatedBirthInput): Record<string, unknown> {
  return {
    id: input.id,
    name: input.fullName,
    gender: input.gender,
    year: input.year,
    month: input.month,
    day: input.day,
    hour: input.hour,
    minute: input.minute,
    calendarMode: input.calendarMode,
    leapMonthPolicy: input.leapMonthPolicy,
    lateZiPolicy: input.lateZiPolicy,
    timeMode: input.timeMode,
    birthLocation: input.birthLocation,
    currentLocation: input.currentLocation,
    activeSilo: input.activeSilo,
    ...(input.gengSihuaVariant ? { gengSihuaVariant: input.gengSihuaVariant } : {}),
    targetYear: input.targetYear,
    birthTimeMode: input.hourCertaintyMode,
    twinPosition: input.birthTimeWindow,
    hospitalVerifiedHour: input.hospitalVerifiedHour,
    lockedShichenBranch: input.lockedShichenBranch,
    careerCategory: input.careerCategory,
  };
}

function postHopBan(body: Record<string, unknown>): Request {
  return new Request('http://localhost/api/hop-ban', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

// Synthetic fixtures (ZERO PII)
const C1_CANH_1990 = makeBirthInput({
  fullName: 'Đặng Hoàng Long',
  gender: 'male',
  year: 1990,
  month: 5,
  day: 12,
  hour: 10,
  minute: 0,
});

const C2_VCD_MENH_1992 = makeBirthInput({
  fullName: 'Phạm Thu Trang',
  gender: 'female',
  year: 1992,
  month: 8,
  day: 20,
  hour: 14,
  minute: 0,
});

const C3_DINH_SUU_1995 = makeBirthInput({
  fullName: 'Trần Quang Huy',
  gender: 'male',
  year: 1995,
  month: 6,
  day: 15,
  hour: 0,
  minute: 30,
});

const C4_QUY_TY_1998 = makeBirthInput({
  fullName: 'Nguyễn Ngọc Mai',
  gender: 'female',
  year: 1998,
  month: 4,
  day: 16,
  hour: 10,
  minute: 30,
});

const C5_TONG_TAI_1988 = makeBirthInput({
  fullName: 'Vũ Đức Anh',
  gender: 'male',
  year: 1988,
  month: 7,
  day: 18,
  hour: 10,
  minute: 0,
});

const C6_DIEU_HAU_1985 = makeBirthInput({
  fullName: 'Hoàng Lan Phương',
  gender: 'female',
  year: 1985,
  month: 8,
  day: 2,
  hour: 18,
  minute: 0,
});

const C7_PARENT_MOC_1975 = makeBirthInput({
  fullName: 'Bùi Quốc Bảo',
  gender: 'male',
  year: 1975,
  month: 3,
  day: 22,
  hour: 6,
  minute: 30,
});

const C8_GIAP_TUAT_1994 = makeBirthInput({
  fullName: 'Lê Thảo Vy',
  gender: 'female',
  year: 1994,
  month: 3,
  day: 18,
  hour: 10,
  minute: 0,
});

const C9_BINH_DAN_1986 = makeBirthInput({
  fullName: 'Ngô Minh Khôi',
  gender: 'male',
  year: 1986,
  month: 11,
  day: 9,
  hour: 16,
  minute: 0,
});

function assertReportProseClean(report: ExtendedHopBanReport): void {
  const raw = JSON.stringify(report);
  const lower = raw.toLowerCase();
  for (const term of FORBIDDEN_DEFAULT_JARGON) {
    expect(lower, `Forbidden jargon '${term}' leaked`).not.toContain(term);
  }
  expect(raw).not.toMatch(PROSE_CORRUPTION_RE);
}

describe('Gen-14B Hợp Bàn Deep Synastry Mastery', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  it('uses bazi.dungThanSynthesis (preventing Tòng Cách & Điều Hầu Kỵ Thần inversion) and strict elementScoresBps >= 2000', () => {
    // C5 is TONG_TAI: dungThan=Thổ, hyThan=Hỏa, kyThan=[Thủy, Mộc] (raw phuUcDungThan was Thủy!)
    // C4 has strong Thổ (2848 bps >= 2000) & Hỏa without Kỵ collision; C3 has dominant Thủy (2962 bps, kyThan of C5)
    const repGood = computeServerHopBan({
      personA: C5_TONG_TAI_1988,
      personB: C4_QUY_TY_1998,
      activeSilo: 'nam-phai',
      targetYear: 2026,
      mode: 'HOP_TAC',
    });
    const repKy = computeServerHopBan({
      personA: C5_TONG_TAI_1988,
      personB: C3_DINH_SUU_1995,
      activeSilo: 'nam-phai',
      targetYear: 2026,
      mode: 'HOP_TAC',
    });

    expect(repGood.personA.dungThanElementVi).toBe('Thổ');
    expect(repGood.personA.hyThanElementVi).toBe('Hỏa');
    expect(repGood.personA.kyThanElementsVi).toEqual(expect.arrayContaining(['Thủy', 'Mộc']));
    expect(repGood.personA.dungThanPriorityMode).toBe('TONG_CACH');
    expect(repGood.personA.specialPattern).toBe('TONG_TAI');

    const p4Good = repGood.hopTac.pillars.find((p) => p.id === 'bo_khuyet_bat_tu_ngu_hanh')!;
    const p4Ky = repKy.hopTac.pillars.find((p) => p.id === 'bo_khuyet_bat_tu_ngu_hanh')!;
    expect(p4Good.score).toBeGreaterThan(p4Ky.score);
    expect(p4Good.highlightsVi.some((h) => h.includes('Dụng Thần Thổ'))).toBe(true);
    expect(p4Ky.cautionsVi.some((c) => c.includes('Kỵ Thần'))).toBe(true);

    // Điều Hầu primary: C6 (1985-08-02) dungThanSynthesis=Kim (raw phuUcDungThan was Mộc)
    const repDieuHau = computeServerHopBan({
      personA: C6_DIEU_HAU_1985,
      personB: C1_CANH_1990,
      activeSilo: 'nam-phai',
      targetYear: 2026,
    });
    expect(repDieuHau.personA.dungThanPriorityMode).toBe('DIEU_HAU_PRIMARY');
    expect(repDieuHau.personA.dungThanElementVi).toBe('Kim');
    expect(repDieuHau.personA.kyThanElementsVi).toContain('Thủy');

    // Weak DM elementScoresBps < 2000 must NOT count as abundant supply:
    // C3 wants Mộc; C5 has DM=Mộc (1414 bps < 2000) + strong Thổ (6566), whereas C7 has strong Mộc (7568)
    const repWeakDm = computeServerHopBan({
      personA: C3_DINH_SUU_1995,
      personB: C5_TONG_TAI_1988,
      activeSilo: 'nam-phai',
      targetYear: 2026,
    });
    const repStrongDm = computeServerHopBan({
      personA: C3_DINH_SUU_1995,
      personB: C7_PARENT_MOC_1975,
      activeSilo: 'nam-phai',
      targetYear: 2026,
    });
    const p4Weak = repWeakDm.honNhan.pillars.find((p) => p.id === 'bo_khuyet_bat_tu_ngu_hanh')!;
    const p4Strong = repStrongDm.honNhan.pillars.find((p) => p.id === 'bo_khuyet_bat_tu_ngu_hanh')!;
    expect(p4Weak.highlightsVi.some((h) => h.includes('Dụng Thần Mộc'))).toBe(false);
    expect(p4Strong.highlightsVi.some((h) => h.includes('Dụng Thần Mộc'))).toBe(true);
  });

  it('scores Thiên Can Tương Xung, Lục Hại, Tương Hình, Thiên Khắc Địa Xung, Nạp Âm, and Mode-Specific Thập Thần', () => {
    // Thiên Can Tương Xung: C3 (Đinh=3) vs C4 (Quý=9), |3-9|=6
    const repStemXung = computeServerHopBan({
      personA: C3_DINH_SUU_1995,
      personB: C4_QUY_TY_1998,
      activeSilo: 'nam-phai',
      targetYear: 2026,
    });
    const p4StemXung = repStemXung.honNhan.pillars.find((p) => p.id === 'bo_khuyet_bat_tu_ngu_hanh')!;
    expect(p4StemXung.cautionsVi.some((c) => c.includes('Thiên Can Tương Xung'))).toBe(true);
    expect([...p4StemXung.highlightsVi, ...p4StemXung.cautionsVi].some((t) => t.includes('Nạp Âm Bản Mệnh'))).toBe(true);

    // Lục Hại: C1 Year (Canh Ngọ) vs C6 Year (Ất Sửu) => Ngọ–Sửu Lục Hại
    const repLucHai = computeServerHopBan({
      personA: C1_CANH_1990,
      personB: C6_DIEU_HAU_1985,
      activeSilo: 'nam-phai',
      targetYear: 2026,
    });
    const p4LucHai = repLucHai.honNhan.pillars.find((p) => p.id === 'bo_khuyet_bat_tu_ngu_hanh')!;
    expect(p4LucHai.cautionsVi.some((c) => c.includes('Lục Hại'))).toBe(true);

    // Tương Hình: C3 Day (Đinh Sửu) vs C5 Day (Giáp Tuất) => Sửu–Tuất Thị Thế chi hình
    const repTuongHinh = computeServerHopBan({
      personA: C3_DINH_SUU_1995,
      personB: C5_TONG_TAI_1988,
      activeSilo: 'nam-phai',
      targetYear: 2026,
    });
    const p4TuongHinh = repTuongHinh.honNhan.pillars.find((p) => p.id === 'bo_khuyet_bat_tu_ngu_hanh')!;
    expect(p4TuongHinh.cautionsVi.some((c) => c.includes('Tương Hình'))).toBe(true);

    // Thiên Khắc Địa Xung: C8 Year (Giáp Tuất) vs C5 Year (Mậu Thìn)
    const repTkdx = computeServerHopBan({
      personA: C8_GIAP_TUAT_1994,
      personB: C5_TONG_TAI_1988,
      activeSilo: 'nam-phai',
      targetYear: 2026,
    });
    const p4Tkdx = repTkdx.honNhan.pillars.find((p) => p.id === 'bo_khuyet_bat_tu_ngu_hanh')!;
    expect(p4Tkdx.cautionsVi.some((c) => c.includes('Thiên Khắc Địa Xung'))).toBe(true);

    // Mode-specific Thập Thần: C3 (Đinh) + C9 (Đinh) => Tỷ Kiên
    // In HOP_TAC: Tỷ Kiếp tranh tài caution; in BAN_BE_DONG_NGHIEP: Tỷ Kiên camaraderie boost
    const repSameDm = computeServerHopBan({
      personA: C3_DINH_SUU_1995,
      personB: C9_BINH_DAN_1986,
      activeSilo: 'nam-phai',
      targetYear: 2026,
    });
    const p4Coop = repSameDm.hopTac.pillars.find((p) => p.id === 'bo_khuyet_bat_tu_ngu_hanh')!;
    const p4Peer = repSameDm.banBeDongNghiep.pillars.find((p) => p.id === 'bo_khuyet_bat_tu_ngu_hanh')!;
    expect(p4Coop.cautionsVi.some((c) => c.includes('Tỷ Kiếp'))).toBe(true);
    expect(p4Peer.highlightsVi.some((h) => h.includes('Tỷ Kiên'))).toBe(true);
    expect(p4Peer.score).toBeGreaterThan(p4Coop.score);

    // HON_NHAN Chính Tài – Chính Quan boost: C2 (Mậu=4) + C4 (Quý=9)
    const repChinhTaiQuan = computeServerHopBan({
      personA: C2_VCD_MENH_1992,
      personB: C4_QUY_TY_1998,
      activeSilo: 'nam-phai',
      targetYear: 2026,
    });
    const p4HonNhan = repChinhTaiQuan.honNhan.pillars.find((p) => p.id === 'bo_khuyet_bat_tu_ngu_hanh')!;
    expect(p4HonNhan.highlightsVi.some((h) => h.includes('Chính Tài – Chính Quan'))).toBe(true);
  });

  it('allows unconfirmed UNKNOWN / TIME_WINDOW hours via HTTP 200 INVARIANT_3_PILLAR with 00:00==23:30 invariance and 0 fabricated stars', async () => {
    const mkUnknown = (hour: number, minute: number, mode: 'UNKNOWN' | 'TIME_WINDOW' = 'UNKNOWN') =>
      toHttpBirthPayload(
        makeBirthInput({
          fullName: 'Trần Bảo Ngọc',
          gender: 'female',
          year: 1995,
          month: 6,
          day: 15,
          hour,
          minute,
          hourCertaintyMode: mode,
          hospitalVerifiedHour: false,
          lockedShichenBranch: null,
        }),
      );

    const res0 = await hopBanRoute.fetch(
      postHopBan({
        personA: mkUnknown(0, 0, 'UNKNOWN'),
        personB: mkUnknown(12, 0, 'TIME_WINDOW'),
        activeSilo: 'nam-phai',
        targetYear: 2026,
        mode: 'BAN_BE_DONG_NGHIEP',
      }),
    );
    const res23 = await hopBanRoute.fetch(
      postHopBan({
        personA: mkUnknown(23, 30, 'UNKNOWN'),
        personB: mkUnknown(12, 0, 'TIME_WINDOW'),
        activeSilo: 'nam-phai',
        targetYear: 2026,
        mode: 'BAN_BE_DONG_NGHIEP',
      }),
    );

    expect(res0.status).toBe(200);
    expect(res23.status).toBe(200);

    const raw0 = await res0.text();
    const raw23 = await res23.text();
    expect(raw0).toBe(raw23);

    const report = JSON.parse(raw0) as ExtendedHopBanReport;
    expect(report.precision).toBe('INVARIANT_3_PILLAR');
    expect(report.precisionNoticeVi).toBe(
      'Đang đối chiếu Bát Tự 3 trụ do thiếu giờ sinh — bổ sung giờ sinh để mở thêm 12 cung Tử Vi & Phi Tứ Hóa.',
    );
    expect(report.crossPhiHoaFlights).toEqual([]);
    expect(report.layeredPhiHoaFlights).toEqual({
      HON_NHAN: [],
      HOP_TAC: [],
      CHA_ME_CON_CAI: [],
      BAN_BE_DONG_NGHIEP: [],
    });
    expect(report.palaceSuperposition).toBeNull();
    expect(report.bacPhaiAnalysis).toBeNull();

    for (const ps of [report.personA, report.personB]) {
      expect(ps.hasConfirmedHour).toBe(false);
      expect(ps.lockedShichenBranch).toBeNull();
      expect(ps.cucNameVi).toBe('Chưa áp dụng (thiếu giờ sinh)');
      expect(ps.archetypeLabelVi).toBe('Chưa áp dụng (thiếu giờ sinh)');
      expect(ps.menhBranchVi).toBe('Chưa rõ giờ');
      expect(ps.menhMajorStars).toEqual([]);
      expect(ps.phuTheMajorStars).toEqual([]);
      expect(ps.phucDucMajorStars).toEqual([]);
      expect(ps.quanLocMajorStars).toEqual([]);
      expect(ps.taiBachMajorStars).toEqual([]);
      expect(ps.phuMauMajorStars).toEqual([]);
      expect(ps.tuTucMajorStars).toEqual([]);
      expect(ps.noBocMajorStars).toEqual([]);
      expect(ps.huynhDeMajorStars).toEqual([]);
      expect(ps.activeDaiHanRange).toBe('Chưa áp dụng (thiếu giờ sinh)');
      expect(ps.activeDaiHanPalaceName).toBe('Chưa áp dụng');
      expect(ps.baziThreePillarsVi.split('·')).toHaveLength(3);
    }

    for (const ev of [report.honNhan, report.hopTac, report.chaMeConCai, report.banBeDongNghiep]) {
      expect(ev.totalScore).toBeGreaterThanOrEqual(15);
      expect(ev.totalScore).toBeLessThanOrEqual(95);
      expect(ev.pillars).toHaveLength(5);
      for (let i = 0; i < 3; i++) {
        expect(ev.pillars[i]!.applicable).toBe(false);
        expect(ev.pillars[i]!.score).toBe(0);
        expect(ev.pillars[i]!.maxScore).toBe(0);
        expect(ev.pillars[i]!.verdictVi).toBe('Chưa áp dụng (thiếu giờ sinh)');
        expect(ev.pillars[i]!.highlightsVi).toEqual([]);
        expect(ev.pillars[i]!.cautionsVi.length).toBeGreaterThan(0);
      }
      expect(ev.pillars[3]!.maxScore).toBe(70);
      expect(ev.pillars[3]!.score).toBeGreaterThanOrEqual(12);
      expect(ev.pillars[3]!.score).toBeLessThanOrEqual(70);
      expect(ev.pillars[4]!.maxScore).toBe(30);
    }
    assertReportProseClean(report);

    // Mixed pair: UNKNOWN A + EXACT B also runs INVARIANT_3_PILLAR cleanly with 0 fabricated stars for A
    const mixedRes = await hopBanRoute.fetch(
      postHopBan({
        personA: mkUnknown(23, 30, 'TIME_WINDOW'),
        personB: toHttpBirthPayload(C4_QUY_TY_1998),
        activeSilo: 'nam-phai',
        targetYear: 2026,
      }),
    );
    expect(mixedRes.status).toBe(200);
    const mixed = (await mixedRes.json()) as ExtendedHopBanReport;
    expect(mixed.precision).toBe('INVARIANT_3_PILLAR');
    expect(mixed.personA.hasConfirmedHour).toBe(false);
    expect(mixed.personA.menhMajorStars).toEqual([]);
    expect(mixed.personB.hasConfirmedHour).toBe(true);
    expect(mixed.crossPhiHoaFlights).toEqual([]);
    expect(mixed.palaceSuperposition).toBeNull();
  });

  it('runs FULL_2_CHART when UNKNOWN/TIME_WINDOW profile has Step-2 lockedShichenBranch', async () => {
    const res = await hopBanRoute.fetch(
      postHopBan({
        personA: toHttpBirthPayload(
          makeBirthInput({
            ...C1_CANH_1990,
            hourCertaintyMode: 'TIME_WINDOW',
            hospitalVerifiedHour: false,
            lockedShichenBranch: 4,
          }),
        ),
        personB: toHttpBirthPayload(C4_QUY_TY_1998),
        activeSilo: 'nam-phai',
        targetYear: 2026,
      }),
    );
    expect(res.status).toBe(200);
    const report = (await res.json()) as ExtendedHopBanReport;
    expect(report.precision).toBe('FULL_2_CHART');
    expect(report.personA.hasConfirmedHour).toBe(true);
    expect(report.personA.lockedShichenBranch).toBe(4);
    expect(report.crossPhiHoaFlights).toHaveLength(8);
    expect(report.palaceSuperposition).not.toBeNull();
  });

  it('differentiates gengSihuaVariant cleanly on Canh birth year charts without passing unsupported CompileChartInput keys', () => {
    const repDefault = computeServerHopBan({
      personA: { ...C1_CANH_1990, gengSihuaVariant: 'default' },
      personB: C2_VCD_MENH_1992,
      activeSilo: 'bac-phai-phi-tinh',
      targetYear: 2026,
    });
    const repPhuDong = computeServerHopBan({
      personA: { ...C1_CANH_1990, gengSihuaVariant: 'duong-vu-phu-dong' },
      personB: C2_VCD_MENH_1992,
      activeSilo: 'bac-phai-phi-tinh',
      targetYear: 2026,
    });

    const aToBDefault = repDefault.crossPhiHoaFlights.filter((f) => f.direction === 'A_TO_B');
    const aToBPhuDong = repPhuDong.crossPhiHoaFlights.filter((f) => f.direction === 'A_TO_B');
    expect(aToBDefault.find((f) => f.transform === 'Hóa Khoa')?.starName).toBe('Thái Âm');
    expect(aToBPhuDong.find((f) => f.transform === 'Hóa Khoa')?.starName).toBe('Thiên Phủ');
  });

  it('produces multi-layer SINH_NIEN + CUNG_MENH + CUNG_CHUYEN_TRACH and Bắc Phái LAI_NHAN_CUNG / Tự Hóa / Song Kỵ', () => {
    const repNam = computeServerHopBan({
      personA: C4_QUY_TY_1998,
      personB: C6_DIEU_HAU_1985,
      activeSilo: 'nam-phai',
      targetYear: 2026,
    });
    expect(repNam.crossPhiHoaFlights).toHaveLength(8);
    expect(repNam.layeredPhiHoaFlights.HON_NHAN).toHaveLength(24);
    expect(repNam.bacPhaiAnalysis).toBeNull();

    const repBac = computeServerHopBan({
      personA: C4_QUY_TY_1998,
      personB: C6_DIEU_HAU_1985,
      activeSilo: 'bac-phai-phi-tinh',
      targetYear: 2026,
    });
    expect(repBac.crossPhiHoaFlights).toHaveLength(8);
    expect(repBac.layeredPhiHoaFlights.HON_NHAN).toHaveLength(32);
    const layers = new Set(repBac.layeredPhiHoaFlights.HON_NHAN.map((f) => f.sourceLayer));
    expect(layers).toEqual(new Set(['SINH_NIEN', 'CUNG_MENH', 'CUNG_CHUYEN_TRACH', 'LAI_NHAN_CUNG']));
    expect(repBac.bacPhaiAnalysis).not.toBeNull();
    expect(repBac.bacPhaiAnalysis!.personALaiNhanPalace.length).toBeGreaterThan(3);
    expect(repBac.bacPhaiAnalysis!.personBLaiNhanPalace.length).toBeGreaterThan(3);
    expect(repBac.bacPhaiAnalysis!.tuHoaCollisionsVi.length).toBeGreaterThan(0);
    expect(repBac.bacPhaiAnalysis!.songKyAlertsVi.length).toBeGreaterThan(0);
    expect(repBac.layeredPhiHoaFlights.HON_NHAN.some((f) => f.isTuHoaCollision)).toBe(true);
    expect(repBac.layeredPhiHoaFlights.HON_NHAN.some((f) => f.isSongKyCollision)).toBe(true);
  });

  it('classifies mode-specific Phi Hóa impacts accurately (Hóa Kỵ @ Phu Thê TRUNG in HOP_TAC vs CANH_BAO in HON_NHAN)', () => {
    // C4 -> C6 SINH_NIEN Hóa Kỵ (Thiên Cơ) lands on Phu Thê
    const repPhuTheKy = computeServerHopBan({
      personA: C4_QUY_TY_1998,
      personB: C6_DIEU_HAU_1985,
      activeSilo: 'nam-phai',
      targetYear: 2026,
      mode: 'HOP_TAC',
    });
    const kyPhuThe = repPhuTheKy.crossPhiHoaFlights.find(
      (f) => f.direction === 'A_TO_B' && f.transform === 'Hóa Kỵ' && f.targetPalaceName === 'Phu Thê',
    )!;
    expect(kyPhuThe).toBeDefined();
    expect(kyPhuThe.impact).toBe('TRUNG');
    expect(kyPhuThe.impactByMode?.HOP_TAC).toBe('TRUNG');
    expect(kyPhuThe.impactByMode?.BAN_BE_DONG_NGHIEP).toBe('TRUNG');
    expect(kyPhuThe.impactByMode?.CHA_ME_CON_CAI).toBe('TRUNG');
    expect(kyPhuThe.impactByMode?.HON_NHAN).toBe('CANH_BAO');

    // C1 -> C2 SINH_NIEN Hóa Kỵ (Thiên Đồng) lands on Nô Bộc
    const repNoBocKy = computeServerHopBan({
      personA: C1_CANH_1990,
      personB: C2_VCD_MENH_1992,
      activeSilo: 'nam-phai',
      targetYear: 2026,
      mode: 'HOP_TAC',
    });
    const kyNoBoc = repNoBocKy.crossPhiHoaFlights.find(
      (f) => f.direction === 'A_TO_B' && f.transform === 'Hóa Kỵ' && f.targetPalaceName === 'Nô Bộc',
    )!;
    expect(kyNoBoc).toBeDefined();
    expect(kyNoBoc.impactByMode?.HOP_TAC).toBe('CANH_BAO');
    expect(kyNoBoc.impactByMode?.BAN_BE_DONG_NGHIEP).toBe('CANH_BAO');
    expect(kyNoBoc.impactByMode?.CHA_ME_CON_CAI).toBe('TRUNG');

    // C9 -> C8 SINH_NIEN Hóa Kỵ (Liêm Trinh) lands on Quan Lộc (xung Phu Thê in HON_NHAN)
    const repQuanLocKy = computeServerHopBan({
      personA: C9_BINH_DAN_1986,
      personB: C8_GIAP_TUAT_1994,
      activeSilo: 'nam-phai',
      targetYear: 2026,
      mode: 'HON_NHAN',
    });
    const kyQuanLoc = repQuanLocKy.crossPhiHoaFlights.find(
      (f) => f.direction === 'A_TO_B' && f.transform === 'Hóa Kỵ' && f.targetPalaceName === 'Quan Lộc',
    )!;
    expect(kyQuanLoc).toBeDefined();
    expect(kyQuanLoc.impactByMode?.HON_NHAN).toBe('CANH_BAO');
    expect(kyQuanLoc.noteByMode?.HON_NHAN).toContain('xung chiếu Phu Thê');
    expect(kyQuanLoc.impactByMode?.HOP_TAC).toBe('CANH_BAO');

    // Verify Hóa Lộc / Khoa / Quyền @ Nô Bộc / Huynh Đệ / Quan Lộc / Tài Bạch / Mệnh is CAT in HOP_TAC
    const coopCore = new Set(['Nô Bộc', 'Huynh Đệ', 'Quan Lộc', 'Tài Bạch', 'Mệnh']);
    const coopCats = repNoBocKy.layeredPhiHoaFlights.HOP_TAC.filter(
      (f) => f.transform !== 'Hóa Kỵ' && coopCore.has(f.targetPalaceName),
    );
    expect(coopCats.length).toBeGreaterThan(0);
    for (const fl of coopCats) {
      expect(fl.impact).toBe('CAT');
    }
  });

  it('supports 4th mode BAN_BE_DONG_NGHIEP on POST /api/hop-ban while rejecting invalid mode values with HTTP 400', async () => {
    const okRes = await hopBanRoute.fetch(
      postHopBan({
        personA: toHttpBirthPayload(C1_CANH_1990),
        personB: toHttpBirthPayload(C2_VCD_MENH_1992),
        activeSilo: 'bac-phai-phi-tinh',
        targetYear: 2026,
        mode: 'BAN_BE_DONG_NGHIEP',
      }),
    );
    expect(okRes.status).toBe(200);
    const report = (await okRes.json()) as ExtendedHopBanReport;
    expect(report.mode).toBe('BAN_BE_DONG_NGHIEP');
    expect(report.banBeDongNghiep.mode).toBe('BAN_BE_DONG_NGHIEP');
    expect(report.banBeDongNghiep.pillars).toHaveLength(5);
    expect(report.banBeDongNghiep.totalScore).toBeGreaterThanOrEqual(15);
    expect(report.banBeDongNghiep.totalScore).toBeLessThanOrEqual(99);
    expect(Array.isArray(report.personA.noBocMajorStars)).toBe(true);
    expect(Array.isArray(report.personA.huynhDeMajorStars)).toBe(true);

    // Invalid personA with BAN_BE_DONG_NGHIEP must still 400
    const badPersonRes = await hopBanRoute.fetch(
      postHopBan({
        personA: { ...toHttpBirthPayload(C1_CANH_1990), year: 1800 },
        personB: toHttpBirthPayload(C2_VCD_MENH_1992),
        activeSilo: 'nam-phai',
        targetYear: 2026,
        mode: 'BAN_BE_DONG_NGHIEP',
      }),
    );
    expect(badPersonRes.status).toBe(400);

    for (const badMode of ['INVALID', null, '', 123, {}]) {
      const badRes = await hopBanRoute.fetch(
        postHopBan({
          mode: badMode,
          personA: toHttpBirthPayload(C1_CANH_1990),
          personB: toHttpBirthPayload(C2_VCD_MENH_1992),
          activeSilo: 'nam-phai',
          targetYear: 2026,
        }),
      );
      expect(badRes.status).toBe(400);
      const errBody = (await badRes.json()) as { error?: { code?: string } };
      expect(errBody.error?.code).toBe('VALIDATION_ERROR');
    }
  });

  it('orders Parent Tử Tức vs Child Phụ Mẫu by birth year in CHA_ME_CON_CAI', () => {
    const repParentA = computeServerHopBan({
      personA: C7_PARENT_MOC_1975,
      personB: C4_QUY_TY_1998,
      activeSilo: 'nam-phai',
      targetYear: 2026,
      mode: 'CHA_ME_CON_CAI',
    });
    const repChildA = computeServerHopBan({
      personA: C4_QUY_TY_1998,
      personB: C7_PARENT_MOC_1975,
      activeSilo: 'nam-phai',
      targetYear: 2026,
      mode: 'CHA_ME_CON_CAI',
    });

    const aToBParentA = repParentA.layeredPhiHoaFlights.CHA_ME_CON_CAI.find(
      (f) => f.sourceLayer === 'CUNG_CHUYEN_TRACH' && f.direction === 'A_TO_B',
    );
    const aToBChildA = repChildA.layeredPhiHoaFlights.CHA_ME_CON_CAI.find(
      (f) => f.sourceLayer === 'CUNG_CHUYEN_TRACH' && f.direction === 'A_TO_B',
    );
    expect(aToBParentA?.sourcePalaceName).toBe('Tử Tức');
    expect(aToBChildA?.sourcePalaceName).toBe('Phụ Mẫu');
  });

  it('computes Palace Superposition, Vô Chính Diệu handling, dynamic 4-year bestTimingHintVi, and targetYear=2100 cleanly with zero jargon', () => {
    const rep2026 = computeServerHopBan({
      personA: C1_CANH_1990,
      personB: C2_VCD_MENH_1992,
      activeSilo: 'nam-phai',
      targetYear: 2026,
    });
    const rep2031 = computeServerHopBan({
      personA: C1_CANH_1990,
      personB: C2_VCD_MENH_1992,
      activeSilo: 'nam-phai',
      targetYear: 2031,
    });
    const repOtherCouple = computeServerHopBan({
      personA: C5_TONG_TAI_1988,
      personB: C6_DIEU_HAU_1985,
      activeSilo: 'nam-phai',
      targetYear: 2026,
    });
    const rep2100 = computeServerHopBan({
      personA: C1_CANH_1990,
      personB: C2_VCD_MENH_1992,
      activeSilo: 'nam-phai',
      targetYear: 2100,
    });

    expect(rep2026.palaceSuperposition).not.toBeNull();
    expect(rep2026.palaceSuperposition!.notesVi.length).toBeGreaterThanOrEqual(3);
    // C2 has Vô Chính Diệu Mệnh: borrowedMajorStars populated in personB.menhMajorStars
    expect(rep2026.personB.menhMajorStars.length).toBeGreaterThan(0);

    // Dynamic bestTimingHintVi (never static canned template)
    expect(rep2026.honNhan.bestTimingHintVi).not.toMatch(/^Giai đoạn \d{4}–\d{4},/);
    expect(rep2026.honNhan.bestTimingHintVi).toMatch(/\d{4} \([^)]+\)/);
    expect(rep2026.honNhan.bestTimingHintVi).not.toBe(rep2031.honNhan.bestTimingHintVi);
    expect(rep2026.honNhan.bestTimingHintVi).not.toBe(repOtherCouple.honNhan.bestTimingHintVi);

    expect(rep2100.honNhan.totalScore).toBeGreaterThanOrEqual(15);
    expect(rep2100.honNhan.totalScore).toBeLessThanOrEqual(99);

    assertReportProseClean(rep2026);
    assertReportProseClean(rep2031);
    assertReportProseClean(repOtherCouple);
    assertReportProseClean(rep2100);
  });
});
