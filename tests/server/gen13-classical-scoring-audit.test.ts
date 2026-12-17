import { gzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import {
  analyzeZiweiMultiLayerSihua,
  compileChartIR,
  type ZiweiChartIR,
  type ZiweiPalaceIR,
  type ZiweiSilo,
  type ZiweiStarIR,
} from 'sovana-kernel';
import chartBundleRoute from '../../api/chart/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { computeExpertPalaceScores } from '../../api/_lib/expertScoring.js';
import type { ExpertReportViewModel } from '../../api/_lib/expertTypes.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';

const SYNTHETIC_PROFILES = [
  {
    label: 'minh-1995',
    name: 'Lê Quang Minh',
    gender: 'male' as const,
    year: 1995,
    month: 6,
    day: 15,
    hour: 10,
    minute: 0,
    birthLocation: 'Hà Nội',
    currentLocation: 'Hà Nội',
  },
  {
    label: 'anh-2004',
    name: 'Trần Minh Anh',
    gender: 'female' as const,
    year: 2004,
    month: 10,
    day: 7,
    hour: 20,
    minute: 40,
    birthLocation: 'Huế',
    currentLocation: 'Huế',
  },
  {
    label: 'nam-1990',
    name: 'Phạm Hoàng Nam',
    gender: 'male' as const,
    year: 1990,
    month: 11,
    day: 22,
    hour: 21,
    minute: 30,
    birthLocation: 'TP. Hồ Chí Minh',
    currentLocation: 'TP. Hồ Chí Minh',
  },
] as const;

const ALL_SILOS: readonly ZiweiSilo[] = ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'];

const FORBIDDEN_MEDICAL_RE =
  /(?<![\p{L}\p{N}])(?:tim mạch|thị lực|sức khỏe mắt|huyết áp|phẫu thuật|tiểu phẫu|khám mắt|khám sức khỏe định kỳ|sức khỏe di truyền|di truyền|đường huyết|dạ dày|gan thận|gan mật|phòng bệnh sớm|thận thủy|ung thư|đột quỵ|tai biến|tiểu đường|viêm loét|xương khớp|hô hấp|tiêu hóa|thần kinh|trầm cảm|mất ngủ mãn tính|suy nhược cơ thể|chẩn đoán|điều trị)(?![\p{L}\p{N}])/iu;

const FORBIDDEN_II11_RE = /(?:II\.11(?![0-9])|\b11\.[12](?:\.\d+)?\b)/i;

function makeStar(
  name: string,
  category: ZiweiStarIR['category'] = 'auxiliary',
  brightness: string | null = null,
  sihuaTransform: ZiweiStarIR['sihuaTransform'] = null,
): ZiweiStarIR {
  return { name, category, brightness, sihuaTransform };
}

function makeCleanSheet(silo: ZiweiSilo = 'nam-phai'): ZiweiChartIR {
  const temporal = normalizeBirthTemporal({
    year: 1995,
    month: 6,
    day: 15,
    hour: 10,
    minute: 0,
    location: 'Hà Nội',
    calendarMode: 'VN_HISTORICAL',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
  });
  const chart = compileChartIR({
    temporal,
    gender: 'male',
    targetYear: 2026,
    includeBacPhaiPhiTinh: true,
  });
  const base =
    silo === 'toan-thu'
      ? chart.ziweiToanThu
      : silo === 'bac-phai-phi-tinh'
        ? chart.ziweiBacPhaiPhiTinh!
        : chart.ziweiNamPhai;
  const clone = structuredClone(base);
  // Strip stars and obstructions so unit tests isolate each scoring rule cleanly.
  for (const p of clone.palaces) {
    p.majorStars = [];
    p.minorStars = [];
    p.borrowedMajorStars = [];
    p.voChinhDieu = true;
    p.tuanTrung = false;
    p.trietLo = false;
    p.tamKhongTypes = [];
    p.tuLinhPresent = [];
    p.thaiTueStar = '';
    p.bacSyStar = '';
  }
  clone.luuNien = null;
  return clone;
}

function setMajor(
  sheet: ZiweiChartIR,
  branch: number,
  stars: ZiweiStarIR[],
  oppStars: ZiweiStarIR[] = [],
): ZiweiPalaceIR {
  const p = sheet.palaces[branch]!;
  p.voChinhDieu = stars.length === 0;
  p.majorStars = stars;
  p.borrowedMajorStars = oppStars;
  return p;
}

describe('Gen-13 Classical Scoring Audit (7 Fixes + Multi-Layer 2026 + Wire Budget)', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  it('Fix 1: weights all brightness tiers (incl. Vượng/Lợi/Bất/Bất đắc), caps VCD below direct Đắc, and boosts VCD with Tuần/Triệt/Không', () => {
    const sheet = makeCleanSheet('toan-thu');
    setMajor(sheet, 0, [makeStar('Tử Vi', 'major', 'Miếu')]);
    setMajor(sheet, 1, [makeStar('Tử Vi', 'major', 'Vượng')]);
    setMajor(sheet, 2, [makeStar('Tử Vi', 'major', 'Đắc')]);
    setMajor(sheet, 3, [makeStar('Tử Vi', 'major', 'Lợi')]);
    setMajor(sheet, 4, [makeStar('Tử Vi', 'major', 'Bất')]);
    setMajor(sheet, 5, [makeStar('Tử Vi', 'major', 'Bất đắc')]);
    setMajor(sheet, 6, [makeStar('Tử Vi', 'major', 'Hãm')]);
    // Dual bright Miếu+Vượng on branch 7 -> avg(14,10)+2 = 14
    setMajor(sheet, 7, [
      makeStar('Thiên Phủ', 'major', 'Miếu'),
      makeStar('Vũ Khúc', 'major', 'Vượng'),
    ]);
    // VCD on branch 8 borrowing Miếu from opp without Không
    setMajor(sheet, 8, [], [makeStar('Thái Dương', 'major', 'Miếu')]);
    // VCD on branch 9 borrowing Miếu from opp WITH Địa Không
    const vcdKhong = setMajor(sheet, 9, [], [makeStar('Thái Dương', 'major', 'Miếu')]);
    vcdKhong.minorStars = [makeStar('Địa Không', 'sha', 'Hãm')];
    // VCD on branch 10 borrowing Miếu from opp WITH Tuần Trung
    const vcdTuan = setMajor(sheet, 10, [], [makeStar('Thái Dương', 'major', 'Miếu')]);
    vcdTuan.tuanTrung = true;

    const scores = computeExpertPalaceScores(sheet);
    expect(scores[0]!.breakdown!.majorBase).toBe(14);
    expect(scores[1]!.breakdown!.majorBase).toBe(10);
    expect(scores[2]!.breakdown!.majorBase).toBe(6);
    expect(scores[3]!.breakdown!.majorBase).toBe(3);
    expect(scores[4]!.breakdown!.majorBase).toBe(-5);
    expect(scores[5]!.breakdown!.majorBase).toBe(-5);
    expect(scores[6]!.breakdown!.majorBase).toBe(-10);
    expect(scores[7]!.breakdown!.majorBase).toBe(14);

    // VCD without Không capped <= 4, strictly < direct Đắc (+6)
    expect(scores[8]!.breakdown!.majorBase).toBe(4);
    expect(scores[8]!.breakdown!.majorBase).toBeLessThan(scores[2]!.breakdown!.majorBase);
    // VCD with Tuần/Triệt/Không capped <= 5, strictly > VCD without Không, still < direct Đắc (+6)
    expect(scores[9]!.breakdown!.majorBase).toBe(5);
    expect(scores[10]!.breakdown!.majorBase).toBe(5);
    expect(scores[10]!.breakdown!.majorBase).toBeGreaterThan(scores[8]!.breakdown!.majorBase);
    expect(scores[10]!.breakdown!.majorBase).toBeLessThan(scores[2]!.breakdown!.majorBase);
  });

  it('Fix 2: scores Natal Tứ Hóa, Top vs Secondary Cát tinh, canonicalizes Tả Phù, and awards Tam Phương combos (capped 32)', () => {
    const sheet = makeCleanSheet();
    // Self branch 0: Hóa Lộc (+9), Lộc Tồn (+4), Tả Phù -> Tả Phụ (+4), Hồng Loan (+2)
    // Opposite branch 6: Hữu Bật (+4) -> triggers Tả Hữu (+3)
    // Tam hợp branch 4: Thiên Mã (+4) -> triggers Lộc Mã (+3)
    // Also place Văn Xương in 0 (+4) and Văn Khúc in 8 (+4) -> Xương Khúc (+3)
    sheet.palaces[0]!.majorStars = [makeStar('Thiên Cơ', 'major', 'Đắc', 'Hóa Lộc')];
    sheet.palaces[0]!.voChinhDieu = false;
    sheet.palaces[0]!.minorStars = [
      makeStar('Lộc Tồn', 'auxiliary'),
      makeStar('Tả Phù', 'auxiliary'),
      makeStar('Tả Phụ', 'auxiliary'), // duplicate canonical name must not double count
      makeStar('Hồng Loan', 'auxiliary'),
      makeStar('Văn Xương', 'auxiliary'),
    ];
    sheet.palaces[6]!.minorStars = [makeStar('Hữu Bật', 'auxiliary')];
    sheet.palaces[4]!.minorStars = [makeStar('Thiên Mã', 'auxiliary')];
    sheet.palaces[8]!.minorStars = [makeStar('Văn Khúc', 'auxiliary')];

    const scores = computeExpertPalaceScores(sheet);
    // localCatOnly = 9 (Lộc) + 4 (Lộc Tồn) + 4 (Tả Phụ) + 2 (Hồng Loan) + 4 (Văn Xương) = 23
    // combos = 3 (Lộc Mã) + 3 (Xương Khúc) + 3 (Tả Hữu) = 9 -> 23 + 9 = 32
    expect(scores[0]!.breakdown!.catBonus).toBe(32);
    expect(scores[0]!.catStars).toContain('Tả Phụ');
    expect(scores[0]!.catStars).not.toContain('Tả Phù');
    expect(scores[0]!.catStars.filter((x) => x === 'Tả Phụ')).toHaveLength(1);
  });

  it('Fix 3: mitigates Lục Sát in Vượng/Đắc (-3 vs -6 Hãm), applies Hóa Khoa relief on Hóa Kỵ, and enforces self+Tam Phương Không Kiếp/Hình Kỵ combos', () => {
    const sheet = makeCleanSheet();
    // Branch 0: Kình Dương (Vượng -> -3), Địa Không (Hãm -> -6), Thiên Hình (-2), Hóa Kỵ (-10)
    // Opp branch 6: Địa Kiếp (Hãm) -> Không Kiếp combo (-4); self has Thiên Hình + Hóa Kỵ -> Hình Kỵ combo (-4)
    sheet.palaces[0]!.majorStars = [makeStar('Cự Môn', 'major', 'Đắc', 'Hóa Kỵ')];
    sheet.palaces[0]!.voChinhDieu = false;
    sheet.palaces[0]!.minorStars = [
      makeStar('Kình Dương', 'sha', 'Vượng'),
      makeStar('Địa Không', 'sha', 'Hãm'),
      makeStar('Thiên Hình', 'sha', 'Đắc'),
    ];
    sheet.palaces[6]!.minorStars = [makeStar('Địa Kiếp', 'sha', 'Hãm')];

    const withoutKhoa = computeExpertPalaceScores(sheet);
    // localSat = -10 (Kỵ) - 3 (Kình Vượng) - 6 (Không Hãm) - 2 (Hình) = -21
    // combos = -4 (Không Kiếp) - 4 (Hình Kỵ) = -8 -> -29
    expect(withoutKhoa[0]!.breakdown!.satPenalty).toBe(-29);

    // Branch 2 has neither Không nor Kiếp seated locally -> Không Kiếp must NOT apply to branch 2
    // Wait: check branch 4 (Tam hợp of 0 and 8, opp of 10): only Địa Không at 0 (no self half at 4) -> 0 satPenalty
    expect(withoutKhoa[4]!.breakdown!.satPenalty).toBe(0);

    // Add Hóa Khoa in Tam hợp branch 4 -> Hóa Kỵ mitigated from -10 to -5 -> satPenalty = -24
    sheet.palaces[4]!.majorStars = [makeStar('Thiên Cơ', 'major', 'Đắc', 'Hóa Khoa')];
    sheet.palaces[4]!.voChinhDieu = false;
    const withKhoa = computeExpertPalaceScores(sheet);
    expect(withKhoa[0]!.breakdown!.satPenalty).toBe(-24);

    // Compare Kình Dương Vượng (-3) vs Hãm (-6) directly
    const sVuong = makeCleanSheet();
    sVuong.palaces[1]!.minorStars = [makeStar('Hỏa Tinh', 'sha', 'Vượng')];
    const sHam = makeCleanSheet();
    sHam.palaces[1]!.minorStars = [makeStar('Hỏa Tinh', 'sha', 'Hãm')];
    expect(computeExpertPalaceScores(sVuong)[1]!.breakdown!.satPenalty).toBe(-3);
    expect(computeExpertPalaceScores(sHam)[1]!.breakdown!.satPenalty).toBe(-6);
  });

  it('Fix 4: keeps natal Triệt Lộ & Tuần Trung scores strictly age-invariant while distinguishing pre-30 vs post-30 Triệt lifecycle in stageNoteVi', () => {
    const base = makeCleanSheet();
    // Branch 0: Protective (Hãm major + 2 Lục Sát) with Triệt Lộ
    const protTriet = setMajor(base, 0, [makeStar('Phá Quân', 'major', 'Hãm')]);
    protTriet.minorStars = [
      makeStar('Kình Dương', 'sha', 'Hãm'),
      makeStar('Đà La', 'sha', 'Hãm'),
    ];
    protTriet.trietLo = true;

    // Branch 2: Moderating (Miếu major) with Triệt Lộ
    const modTriet = setMajor(base, 2, [makeStar('Tử Vi', 'major', 'Miếu')]);
    modTriet.trietLo = true;

    // Branch 4: Moderating (Miếu major) with Tuần Trung
    const modTuan = setMajor(base, 4, [makeStar('Thiên Phủ', 'major', 'Miếu')]);
    modTuan.tuanTrung = true;

    // Branch 6: Protective (Hãm major) with Tuần Trung
    const protTuan = setMajor(base, 6, [makeStar('Thái Âm', 'major', 'Hãm')]);
    protTuan.tuanTrung = true;

    // Branch 8: VCD with Triệt Lộ -> tuanTrietAdj === 0
    const vcdTriet = setMajor(base, 8, [], [makeStar('Thái Dương', 'major', 'Miếu')]);
    vcdTriet.trietLo = true;

    const young = computeExpertPalaceScores(base, { nominalAge: 24 });
    const mature = computeExpertPalaceScores(base, { nominalAge: 36 });

    // Natal tuanTrietAdj, score, and 2-axis strength/pressure stay 100% invariant across age
    expect(young[0]!.breakdown!.tuanTrietAdj).toBe(6);
    expect(mature[0]!.breakdown!.tuanTrietAdj).toBe(6);
    expect(young[0]!.score).toBe(mature[0]!.score);
    expect(young[0]!.classicalProfile!.stageNoteVi).toContain('trước tuổi 30');
    expect(mature[0]!.classicalProfile!.stageNoteVi).toContain('sau tuổi 30');

    expect(young[2]!.breakdown!.tuanTrietAdj).toBe(-6);
    expect(mature[2]!.breakdown!.tuanTrietAdj).toBe(-6);
    expect(young[2]!.score).toBe(mature[2]!.score);
    expect(young[2]!.classicalProfile!.strengthLevel).toBe(mature[2]!.classicalProfile!.strengthLevel);
    expect(young[2]!.classicalProfile!.pressureLevel).toBe(mature[2]!.classicalProfile!.pressureLevel);
    expect(young[2]!.classicalProfile!.stageNoteVi).toContain('trước tuổi 30');
    expect(mature[2]!.classicalProfile!.stageNoteVi).toContain('sau tuổi 30');

    // Tuần Trung stays steady across age and does not emit Triệt stageNoteVi
    expect(young[4]!.breakdown!.tuanTrietAdj).toBe(-4);
    expect(mature[4]!.breakdown!.tuanTrietAdj).toBe(-4);
    expect(young[4]!.classicalProfile!.stageNoteVi).toBeUndefined();
    expect(young[6]!.breakdown!.tuanTrietAdj).toBe(4);
    expect(mature[6]!.breakdown!.tuanTrietAdj).toBe(4);

    // VCD already gets +3 in majorBase so tuanTrietAdj is 0; Triệt stageNoteVi still differentiates age
    expect(young[8]!.breakdown!.tuanTrietAdj).toBe(0);
    expect(mature[8]!.breakdown!.tuanTrietAdj).toBe(0);
    expect(young[8]!.classicalProfile!.stageNoteVi).toContain('trước tuổi 30');
    expect(mature[8]!.classicalProfile!.stageNoteVi).toContain('sau tuổi 30');
  });

  it('Fix 5: computes Tam Phương & Giáp Cung adjustments without mutating input sheet', () => {
    const sheet = makeCleanSheet();
    setMajor(sheet, 0, [makeStar('Thiên Tướng', 'major', 'Đắc')]);
    // Flanking branch 0 (prev=11, next=1) with Tả Phụ and Hữu Bật -> +3 giapPart
    sheet.palaces[11]!.minorStars = [makeStar('Tả Phụ', 'auxiliary')];
    sheet.palaces[1]!.minorStars = [makeStar('Hữu Bật', 'auxiliary')];
    // Opposite branch 6 strong Miếu + Hóa Lộc -> positive Tam Phương pull
    setMajor(sheet, 6, [makeStar('Thái Dương', 'major', 'Miếu', 'Hóa Lộc')]);

    const snapshot = structuredClone(sheet);
    const scores = computeExpertPalaceScores(sheet);
    expect(sheet).toEqual(snapshot);
    expect(scores[0]!.breakdown!.tamPhuongGiapAdj).toBeGreaterThan(0);

    // Now place Kình Dương & Đà La flanking branch 3 (prev=2, next=4)
    const satSheet = makeCleanSheet();
    setMajor(satSheet, 3, [makeStar('Thiên Đồng', 'major', 'Đắc')]);
    satSheet.palaces[2]!.minorStars = [makeStar('Kình Dương', 'sha', 'Hãm')];
    satSheet.palaces[4]!.minorStars = [makeStar('Đà La', 'sha', 'Hãm')];
    const satScores = computeExpertPalaceScores(satSheet);
    expect(satScores[3]!.breakdown!.tamPhuongGiapAdj).toBeLessThan(0);
  });

  it('Fix 6: computes multi-layer 2026 annualDelta & annualBreakdown with >= 8/12 non-zero palaces across 3 synthetic charts & 3 silos', () => {
    for (const prof of SYNTHETIC_PROFILES) {
      const temporal = normalizeBirthTemporal({
        year: prof.year,
        month: prof.month,
        day: prof.day,
        hour: prof.hour,
        minute: prof.minute,
        location: prof.birthLocation,
        calendarMode: 'VN_HISTORICAL',
        leapMonthPolicy: 'keep',
        lateZiPolicy: 'next-day',
      });
      const chart = compileChartIR({
        temporal,
        gender: prof.gender,
        targetYear: 2026,
        includeBacPhaiPhiTinh: true,
      });

      for (const silo of ALL_SILOS) {
        const sheet =
          silo === 'nam-phai'
            ? chart.ziweiNamPhai
            : silo === 'toan-thu'
              ? chart.ziweiToanThu
              : chart.ziweiBacPhaiPhiTinh!;
        const multiSihua = analyzeZiweiMultiLayerSihua(sheet, temporal, { targetYear: 2026 });
        const scores = computeExpertPalaceScores(sheet, {
          multiSihua,
          targetYear: 2026,
        });

        expect(scores, `${prof.label}/${silo}`).toHaveLength(12);
        const nonZeroCount = scores.filter((s) => (s.annualDelta ?? 0) !== 0).length;
        expect(
          nonZeroCount,
          `${prof.label}/${silo} must have >= 8/12 non-zero annualDelta palaces (got ${nonZeroCount})`,
        ).toBeGreaterThanOrEqual(8);

        for (const s of scores) {
          expect(s.breakdown).toBeDefined();
          expect(s.breakdown!.factorsVi.length).toBeGreaterThanOrEqual(1);
          expect(s.breakdown!.factorsVi[0]).toMatch(/^(Chính tinh|VCD)\s+[+-]?\d+$/);
          expect(s.annualBreakdown).toBeDefined();
          expect(s.annualBreakdown!.triggersVi.length).toBeLessThanOrEqual(3);
          expect(s.annualBreakdown!.labelVi).toContain('2026');
          expect(s.externalSupports.length).toBeLessThanOrEqual(2);
          expect(s.externalPressures.length).toBeLessThanOrEqual(2);
          expect(s.summaryVi.length).toBeGreaterThan(15);

          if (s.palaceName === 'Tật Ách') {
            expect(s.summaryVi).toMatch(/^Cung Tật Ách \([^)]+\): .+ — giữ nếp sinh hoạt điều độ\.$/);
            expect(s.catTrungTangSatVi).toBeUndefined();
          }
          if (s.catTrungTangSatVi !== undefined) {
            expect(s.score).toBeGreaterThanOrEqual(70);
            expect(s.palaceName).not.toBe('Tật Ách');
          }
        }
      }
    }
  });

  it('Fix 7 & Gates: keeps /api/chart/bundle <= 245,000 B, expertReport <= 60 KB raw / <= 14 KB gzip, and 0 medical/II.11 leaks across all 3 synthetic charts & 3 silos', async () => {
    for (const prof of SYNTHETIC_PROFILES) {
      for (const silo of ALL_SILOS) {
        resetRateLimitStore();
        const res = await chartBundleRoute.fetch(
          new Request('http://localhost/api/chart/bundle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              birthInput: {
                name: prof.name,
                gender: prof.gender,
                year: prof.year,
                month: prof.month,
                day: prof.day,
                hour: prof.hour,
                minute: prof.minute,
                calendarMode: 'VN_HISTORICAL',
                leapMonthPolicy: 'keep',
                lateZiPolicy: 'next-day',
                birthLocation: prof.birthLocation,
                currentLocation: prof.currentLocation,
                activeSilo: silo,
                targetYear: 2026,
                birthTimeMode: 'EXACT_TIME',
                twinPosition: 'SANG',
                hospitalVerifiedHour: true,
                lockedShichenBranch: null,
              },
              includeXray: false,
            }),
          }),
        );
        expect(res.status, `${prof.label}/${silo}`).toBe(200);
        const rawText = await res.text();
        const wireBytes = Buffer.byteLength(rawText, 'utf8');
        expect(wireBytes, `${prof.label}/${silo} wire bytes=${wireBytes}`).toBeLessThanOrEqual(245_000);

        // Also check full expertReport (with includeXray: true) stays <= 60 KB raw and <= 14 KB gzip
        resetRateLimitStore();
        const fullRes = await chartBundleRoute.fetch(
          new Request('http://localhost/api/chart/bundle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              birthInput: {
                name: prof.name,
                gender: prof.gender,
                year: prof.year,
                month: prof.month,
                day: prof.day,
                hour: prof.hour,
                minute: prof.minute,
                calendarMode: 'VN_HISTORICAL',
                leapMonthPolicy: 'keep',
                lateZiPolicy: 'next-day',
                birthLocation: prof.birthLocation,
                currentLocation: prof.currentLocation,
                activeSilo: silo,
                targetYear: 2026,
                birthTimeMode: 'EXACT_TIME',
                twinPosition: 'SANG',
                hospitalVerifiedHour: true,
                lockedShichenBranch: null,
              },
              includeXray: true,
            }),
          }),
        );
        expect(fullRes.status, `${prof.label}/${silo} full`).toBe(200);
        const bundle = (await fullRes.json()) as { expertReport: ExpertReportViewModel };
        const reportJson = JSON.stringify(bundle.expertReport);
        const reportRaw = Buffer.byteLength(reportJson, 'utf8');
        const reportGzip = gzipSync(Buffer.from(reportJson, 'utf8')).byteLength;
        expect(reportRaw, `${prof.label}/${silo} expertReport raw`).toBeLessThanOrEqual(60 * 1024);
        expect(reportGzip, `${prof.label}/${silo} expertReport gzip`).toBeLessThanOrEqual(14 * 1024);

        const scoresSerialized = JSON.stringify(bundle.expertReport.palaceScores);
        expect(scoresSerialized, `${prof.label}/${silo} medical leak`).not.toMatch(FORBIDDEN_MEDICAL_RE);
        expect(scoresSerialized, `${prof.label}/${silo} II.11 leak`).not.toMatch(FORBIDDEN_II11_RE);
      }
    }
  });
});
