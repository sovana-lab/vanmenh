import { canonicalJson, normalizeBirthTemporal, sha256Canonical } from '@sovana/geo-time';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  castBaziChart,
  castDivinationAtInstant,
  castLiuyaoChart,
  castZiweiChart,
  compileChartIR,
  deriveMaiHoaLines,
  type Gender,
  type LiuyaoLineValue,
  type ZiweiChartIR,
} from '../src/index.js';

const EXPECTED_MAJOR_STARS = [
  'Cự Môn',
  'Liêm Trinh',
  'Phá Quân',
  'Tham Lang',
  'Thái Dương',
  'Thái Âm',
  'Thiên Cơ',
  'Thiên Lương',
  'Thiên Phủ',
  'Thiên Tướng',
  'Thiên Đồng',
  'Thất Sát',
  'Tử Vi',
  'Vũ Khúc',
].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

const EXPECTED_PALACE_NAMES = [
  'Huynh Đệ',
  'Mệnh',
  'Nô Bộc',
  'Phu Thê',
  'Phúc Đức',
  'Phụ Mẫu',
  'Quan Lộc',
  'Thiên Di',
  'Tài Bạch',
  'Tử Tức',
  'Tật Ách',
  'Điền Trạch',
] as const;

function findStarSihua(chart: ZiweiChartIR, starName: string): string | null {
  for (const p of chart.palaces) {
    for (const s of p.majorStars) {
      if (s.name === starName) return s.sihuaTransform;
    }
    for (const s of p.minorStars) {
      if (s.name === starName) return s.sihuaTransform;
    }
  }
  return null;
}

describe('@sovana/kernel — Deterministic Symbolic Kernel', () => {
  it('isolates Smoking Gun #2: Can Canh (1980) Sihua fork between nam-phai and toan-thu', () => {
    const temporal = normalizeBirthTemporal({
      year: 1980,
      month: 8,
      day: 15,
      hour: 10,
      minute: 0,
      location: 'Đà Nẵng',
      migrationDestination: 'TP. Hồ Chí Minh',
    });

    const ir = compileChartIR({ temporal, gender: 'male', targetYear: 2026 });

    expect(temporal.pillars.lunarYearPillar.stemIndex).toBe(6); // Canh
    expect(findStarSihua(ir.ziweiNamPhai, 'Thái Dương')).toBe('Hóa Lộc');
    expect(findStarSihua(ir.ziweiNamPhai, 'Vũ Khúc')).toBe('Hóa Quyền');
    expect(findStarSihua(ir.ziweiNamPhai, 'Thiên Đồng')).toBe('Hóa Khoa');
    expect(findStarSihua(ir.ziweiNamPhai, 'Thái Âm')).toBe('Hóa Kỵ');

    expect(findStarSihua(ir.ziweiToanThu, 'Thái Dương')).toBe('Hóa Lộc');
    expect(findStarSihua(ir.ziweiToanThu, 'Vũ Khúc')).toBe('Hóa Quyền');
    expect(findStarSihua(ir.ziweiToanThu, 'Thái Âm')).toBe('Hóa Khoa');
    expect(findStarSihua(ir.ziweiToanThu, 'Thiên Đồng')).toBe('Hóa Kỵ');

    expect(ir.empiricalForks.hasSihuaFork).toBe(true);
    expect(ir.empiricalForks.consensusMode).toBe(false);
    expect(ir.empiricalForks.forkedStars.map((f) => f.starName)).toEqual(['Thiên Đồng', 'Thái Âm']);

    expect(ir.ziweiNamPhai.luuNien).not.toBeNull();
    expect(ir.ziweiNamPhai.luuNien?.targetYear).toBe(2026);
    expect(ir.ziweiNamPhai.luuNien?.luuNienPalaceBranch).toBe(6); // Bính Ngọ
  });

  it('isolates Can Nhâm (1992) Thiên Phủ vs Tả Phụ Hóa Khoa fork', () => {
    const temporal = normalizeBirthTemporal({
      year: 1992,
      month: 6,
      day: 15,
      hour: 10,
      minute: 0,
      location: 'Hà Nội',
    });

    const ir = compileChartIR({ temporal, gender: 'female' });
    expect(temporal.pillars.lunarYearPillar.stemIndex).toBe(8); // Nhâm
    expect(findStarSihua(ir.ziweiNamPhai, 'Thiên Phủ')).toBe('Hóa Khoa');
    expect(findStarSihua(ir.ziweiToanThu, 'Tả Phụ')).toBe('Hóa Khoa');
    expect(ir.empiricalForks.hasSihuaFork).toBe(true);
    expect(ir.empiricalForks.forkedStars.map((f) => f.starName)).toEqual(['Thiên Phủ', 'Tả Phụ']);
  });

  it('captures Smoking Gun #1: 1968 Tết Mậu Thân VN_UTC7 vs CN_UTC8 divergence & 1985 leap month split', () => {
    const tetVn = normalizeBirthTemporal({
      year: 1968,
      month: 1,
      day: 29,
      hour: 10,
      minute: 30,
      location: 'Hà Nội',
      calendarMode: 'VN_UTC7',
    });
    const tetCn = normalizeBirthTemporal({
      year: 1968,
      month: 1,
      day: 29,
      hour: 10,
      minute: 30,
      location: 'Hà Nội',
      calendarMode: 'CN_UTC8',
    });

    const chartVn = compileChartIR({ temporal: tetVn, gender: 'male' });
    const chartCn = compileChartIR({ temporal: tetCn, gender: 'male' });

    expect(chartVn.empiricalForks.isLunarDivergentVnCn).toBe(true);
    expect(sha256Canonical(chartVn.ziweiNamPhai)).not.toBe(sha256Canonical(chartCn.ziweiNamPhai));

    // 1985 VN_UTC7 has Leap 2nd lunar month (e.g. 1985-04-10 = 21/2 nhuận Ất Sửu, lunarDay > 15)
    const leapKeep = normalizeBirthTemporal({
      year: 1985,
      month: 4,
      day: 10,
      hour: 10,
      minute: 0,
      location: 'Hà Nội',
      leapMonthPolicy: 'keep',
    });
    const leapSplit = normalizeBirthTemporal({
      year: 1985,
      month: 4,
      day: 10,
      hour: 10,
      minute: 0,
      location: 'Hà Nội',
      leapMonthPolicy: 'split-15',
    });
    expect(leapKeep.lunarActive.isLeapMonth).toBe(true);
    expect(leapKeep.lunarActive.effectiveLunarMonth).not.toBe(
      leapSplit.lunarActive.effectiveLunarMonth,
    );
    const zKeep = castZiweiChart(leapKeep, 'male', 'nam-phai');
    const zSplit = castZiweiChart(leapSplit, 'male', 'nam-phai');
    expect(zKeep.menhBranch).not.toBe(zSplit.menhBranch);
  });

  it('computes quantitative Bazi chart with exact Lập Xuân minute transition and Köppen climate note', () => {
    const beforeLapXuan = normalizeBirthTemporal({
      year: 2004,
      month: 2,
      day: 4,
      hour: 2,
      minute: 30,
      location: 'Hà Nội',
    });
    const afterLapXuan = normalizeBirthTemporal({
      year: 2004,
      month: 2,
      day: 4,
      hour: 22,
      minute: 30,
      location: 'Hà Nội',
    });

    const baziBefore = castBaziChart(beforeLapXuan, 'male');
    const baziAfter = castBaziChart(afterLapXuan, 'male');

    expect(baziBefore.yearPillar.pillar.labelVi).toBe('Quý Mùi');
    expect(baziAfter.yearPillar.pillar.labelVi).toBe('Giáp Thân');
    expect(baziBefore.direction).toBe(-1); // Quý (Yin) + Male
    expect(baziAfter.direction).toBe(1); // Giáp (Yang) + Male

    expect(baziBefore.dayMasterScoreBps).toBeGreaterThanOrEqual(0);
    expect(baziBefore.dayMasterScoreBps).toBeLessThanOrEqual(10_000);
    expect(baziBefore.daiVan).toHaveLength(8);
    expect(baziBefore.dayPillar.stemTenGod).toBe('Nhật Chủ');
    expect(baziBefore.dieuHau.summaryVi.length).toBeGreaterThan(0);
    expect(baziBefore.climateAuditNote).toContain('Cwa');
  });

  it('validates all 64 Liuyao hexagrams, Thế/Ứng distance, moving lines, and complete 5-relative Phục Thần', () => {
    const temporal = normalizeBirthTemporal({
      year: 1996,
      month: 5,
      day: 12,
      hour: 9,
      minute: 30,
      location: 'Sài Gòn',
    });

    for (let bits = 0; bits < 64; bits++) {
      const staticLines: LiuyaoLineValue[] = [];
      for (let i = 0; i < 6; i++) {
        staticLines.push(((bits >> i) & 1) === 1 ? 7 : 8);
      }
      const chart = castLiuyaoChart(temporal, staticLines);
      expect(chart.primaryHexagram.bitsIndex).toBe(bits);
      expect(chart.transformedHexagram.bitsIndex).toBe(bits);
      expect(chart.hasMovingLines).toBe(false);
      expect(Math.abs(chart.primaryHexagram.theLine - chart.primaryHexagram.ungLine)).toBe(3);

      const allFive = new Set([
        ...chart.lines.map((l) => l.relativeVi),
        ...chart.phucThan.map((pt) => pt.missingRelativeVi),
      ]);
      expect(allFive.size).toBe(5);
    }

    // Moving lines test: all 6 moving Yang (9 -> 0 Khôn)
    const moving = castLiuyaoChart(temporal, [9, 9, 9, 9, 9, 9]);
    expect(moving.primaryHexagram.bitsIndex).toBe(63);
    expect(moving.transformedHexagram.bitsIndex).toBe(0);
    expect(moving.hasMovingLines).toBe(true);
    expect(moving.movingLines).toEqual([1, 2, 3, 4, 5, 6]);
    for (const line of moving.lines) {
      expect(line.transformedBranchVi).not.toBeNull();
      expect(line.transformedRelativeVi).not.toBeNull();
    }

    // Mai Hoa deterministic derivation
    const maiHoa = deriveMaiHoaLines(temporal);
    expect(maiHoa).toHaveLength(6);
    expect(maiHoa.filter((v) => v === 6 || v === 9)).toHaveLength(1);
  });

  it('satisfies algebraic Z12 invariants across 300 fast-check random charts & < 0.5 ms/op kernel speed', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1902, max: 2098 }),
        fc.integer({ min: 1, max: 12 }),
        fc.integer({ min: 1, max: 28 }),
        fc.integer({ min: 0, max: 23 }),
        fc.integer({ min: 0, max: 59 }),
        fc.constantFrom<Gender>('male', 'female'),
        (year, month, day, hour, minute, gender) => {
          const temporal = normalizeBirthTemporal({
            year,
            month,
            day,
            hour,
            minute,
            location: 'Hà Nội',
          });

          const ir = compileChartIR({ temporal, gender, castMaiHoa: true });

          for (const chart of [ir.ziweiNamPhai, ir.ziweiToanThu]) {
            // 1. 12 palaces cover 0..11 bijectively
            expect(chart.palaces.map((p) => p.branchIndex)).toEqual([
              0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
            ]);
            const namesSorted = [...chart.palaces.map((p) => p.palaceName)].sort();
            expect(namesSorted).toEqual([...EXPECTED_PALACE_NAMES].sort());

            // 2. Reflection symmetry: (tuVi + thienPhu) % 12 === 4
            expect((chart.tuViBranch + chart.thienPhuBranch) % 12).toBe(4);

            // 3. 14 major stars conserved
            const allMajors = chart.palaces.flatMap((p) => p.majorStars);
            expect(allMajors).toHaveLength(14);
            const majorNames = [...allMajors.map((s) => s.name)].sort((a, b) =>
              a < b ? -1 : a > b ? 1 : 0,
            );
            expect(majorNames).toEqual(EXPECTED_MAJOR_STARS);

            // 4. Exact 4 Sihua transforms conserved
            const sihuas = chart.palaces
              .flatMap((p) => [...p.majorStars, ...p.minorStars])
              .map((s) => s.sihuaTransform)
              .filter((t): t is NonNullable<typeof t> => t !== null)
              .sort();
            expect(sihuas).toEqual(['Hóa Khoa', 'Hóa Kỵ', 'Hóa Lộc', 'Hóa Quyền']);

            // 5. Exactly 2 Tuần and 2 Triệt palaces, 1 Mệnh and 1 Thân
            expect(chart.palaces.filter((p) => p.tuanTrung)).toHaveLength(2);
            expect(chart.palaces.filter((p) => p.trietLo)).toHaveLength(2);
            expect(chart.palaces.filter((p) => p.isMenh)).toHaveLength(1);
            expect(chart.palaces.filter((p) => p.isThan)).toHaveLength(1);

            // 6. Code-point star sorting inside every palace
            for (const p of chart.palaces) {
              for (let i = 1; i < p.majorStars.length; i++) {
                expect(p.majorStars[i - 1]!.name < p.majorStars[i]!.name).toBe(true);
              }
              for (let i = 1; i < p.minorStars.length; i++) {
                expect(p.minorStars[i - 1]!.name < p.minorStars[i]!.name).toBe(true);
              }
            }
          }

          // 7. Canonical JSON & SHA-256 determinism
          const json1 = canonicalJson(ir);
          const json2 = canonicalJson(compileChartIR({ temporal, gender, castMaiHoa: true }));
          expect(json1).toBe(json2);
        },
      ),
      { numRuns: 300 },
    );

    // Throughput gate (< 0.5 ms/op for castZiweiChart + castBaziChart)
    const sampleTemporal = normalizeBirthTemporal({
      year: 1990,
      month: 5,
      day: 15,
      hour: 14,
      minute: 20,
      location: 'Hà Nội',
    });
    // Warm up V8 JIT across both genders before measuring steady-state throughput
    for (let i = 0; i < 20; i++) {
      compileChartIR({ temporal: sampleTemporal, gender: i % 2 === 0 ? 'male' : 'female' });
    }
    // ponytail: take median of 3 steady-state batches so a single post-fast-check V8 GC pause doesn't flake CI
    const batchIterations = 200;
    const samplesMs: number[] = [];
    for (let b = 0; b < 3; b++) {
      const t0 = performance.now();
      for (let i = 0; i < batchIterations; i++) {
        compileChartIR({ temporal: sampleTemporal, gender: i % 2 === 0 ? 'male' : 'female' });
      }
      samplesMs.push((performance.now() - t0) / batchIterations);
    }
    samplesMs.sort((a, b) => a - b);
    const avgMs = samplesMs[1]!;
    expect(avgMs).toBeLessThan(0.5);
  });

  it('places 105 Nam Phái stars, Linh Tinh / Thiên Giải / Nguyệt Đức fixes, minor brightness, VCD, Tứ Linh, and 12-month Lưu Niên', () => {
    // 1980-08-15 00:30 Đà Nẵng (male): Canh Thân (yStem=6, yBranch=8), Mệnh Vô Chính Diệu
    const tVcd = normalizeBirthTemporal({
      year: 1980,
      month: 8,
      day: 15,
      hour: 0,
      minute: 30,
      location: 'Đà Nẵng',
    });
    const ir = compileChartIR({ temporal: tVcd, gender: 'male', targetYear: 2026 });
    const np = ir.ziweiNamPhai;
    const tt = ir.ziweiToanThu;

    // 1. Exact star count: 14 major + 91 minor/ring/sha = 105 in both nam-phai and toan-thu
    const npMinorCount = np.palaces.reduce((acc, p) => acc + p.minorStars.length, 0);
    const ttMinorCount = tt.palaces.reduce((acc, p) => acc + p.minorStars.length, 0);
    expect(npMinorCount).toBe(91);
    expect(ttMinorCount).toBe(91);

    const findBranch = (chart: ZiweiChartIR, name: string): number =>
      chart.palaces.find(
        (p) => p.majorStars.some((s) => s.name === name) || p.minorStars.some((s) => s.name === name),
      )!.branchIndex;

    // Thiên Không placed in both nam-phai and toan-thu; Nguyệt Đức silo divergence
    expect(
      np.palaces.some((p) => p.minorStars.some((s) => s.name === 'Thiên Không')),
    ).toBe(true);
    expect(
      tt.palaces.some((p) => p.minorStars.some((s) => s.name === 'Thiên Không')),
    ).toBe(true);
    const yb = tVcd.pillars.lunarYearPillar.branchIndex;
    expect(findBranch(np, 'Thiên Không')).toBe((yb + 1) % 12);
    expect(findBranch(tt, 'Thiên Không')).toBe((yb + 1) % 12);
    expect(findBranch(np, 'Nguyệt Đức')).toBe((5 + yb) % 12);
    expect(findBranch(tt, 'Nguyệt Đức')).toBe(yb);

    // Thiên Giải = floorMod(8 + (m - 1), 12) (no skip-palace bug)
    const effMonth = tVcd.lunarActive.effectiveLunarMonth;
    expect(findBranch(np, 'Thiên Giải')).toBe((8 + effMonth - 1) % 12);

    // Linh Tinh moves opposite to Hỏa Tinh relative to start
    const hBranch = tVcd.trueSolarTime.shichenBranch;
    const linhStarts = { 8: 10 }; // Thân -> 10 Tuất
    const expectedLinh = (((linhStarts[yb as 8] - np.direction * hBranch) % 12) + 12) % 12;
    expect(findBranch(np, 'Linh Tinh')).toBe(expectedLinh);

    // Minor star brightness populated on Nam Phái 17 minor/ring stars
    const namPhai17 = [
      'Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Văn Xương', 'Văn Khúc',
      'Địa Không', 'Địa Kiếp', 'Đại Hao', 'Tiểu Hao', 'Thiên Khốc', 'Thiên Hư',
      'Thiên Mã', 'Thiên Hình', 'Thiên Riêu', 'Tang Môn', 'Bạch Hổ',
    ];
    for (const sName of namPhai17) {
      const starObj = np.palaces
        .flatMap((p) => p.minorStars)
        .find((s) => s.name === sName);
      expect(starObj).toBeDefined();
      expect(['Đắc', 'Hãm']).toContain(starObj!.brightness);
    }

    // Vô Chính Diệu + borrowedMajorStars + Tam Không + Tứ Linh
    const menhPal = np.palaces[np.menhBranch]!;
    const oppPal = np.palaces[(np.menhBranch + 6) % 12]!;
    expect(menhPal.voChinhDieu).toBe(true);
    expect(menhPal.borrowedMajorStars).toEqual(oppPal.majorStars);
    for (const p of np.palaces) {
      if (!p.voChinhDieu) {
        expect(p.borrowedMajorStars).toEqual([]);
      }
      expect(p.tamKhongTypes).toEqual(
        [...p.tamKhongTypes].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)),
      );
      expect(p.tuLinhPresent).toEqual(
        [...p.tuLinhPresent].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)),
      );
    }

    // Yin year (1985 Ất Sửu, yBranch=1) places all 4 Tứ Linh inside Thái Tuế Tam Hợp
    const tYin = normalizeBirthTemporal({
      year: 1985,
      month: 6,
      day: 15,
      hour: 10,
      minute: 0,
      location: 'Hà Nội',
    });
    const cYin = castZiweiChart(tYin, 'female', 'nam-phai');
    const ybYin = tYin.pillars.lunarYearPillar.branchIndex;
    expect(ybYin % 2).toBe(1);
    const ttBranches = new Set([ybYin, (ybYin + 4) % 12, (ybYin + 8) % 12]);
    for (const tlStar of ['Long Trì', 'Phượng Các', 'Bạch Hổ', 'Hoa Cái']) {
      expect(ttBranches.has(findBranch(cYin, tlStar))).toBe(true);
    }

    // Lưu Niên 9 Lưu Động Tinh + 4 Tứ Hóa + 12-month Nguyệt Hạn
    const ln = np.luuNien!;
    expect(ln.luuDongTinhByBranch).toHaveLength(12);
    expect(ln.luuDongTinhByBranch.flat()).toHaveLength(9);
    expect(ln.luuNienSihua).toHaveLength(4);
    expect(ln.luuNienSihua.map((x) => x.transform)).toEqual([
      'Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ',
    ]);
    expect(ln.nguyetHan).toHaveLength(12);
    expect(ln.nguyetHan.map((x) => x.lunarMonth)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
    expect(new Set(ln.nguyetHan.map((x) => x.branchIndex)).size).toBe(12);
  });

  it('casts real-time divination deterministically in UTC+7 independent of OS timezone', () => {
    // 2026-05-15T16:30:00Z === 2026-05-15T23:30:00 UTC+7 (late-Tý boundary)
    const nowMs = Date.UTC(2026, 4, 15, 16, 30, 0);
    const inq = castDivinationAtInstant({ nowMs, location: 'Hà Nội' });
    expect(inq.nowMs).toBe(nowMs);
    expect(inq.utc7IsoWallClock).toBe('2026-05-15T23:30:00');
    expect(inq.inquiryTimeLabelVi).toContain('Thời khắc hiện tại: 23:30 · 15/05/2026');
    expect(inq.liuyao.method).toBe('mai-hoa');
    expect(inq.liuyao.lines).toHaveLength(6);

    const manual = castDivinationAtInstant({
      nowMs,
      location: 'Sài Gòn',
      lines: [6, 7, 8, 9, 7, 8],
    });
    expect(manual.liuyao.method).toBe('manual-lines');
    expect(manual.liuyao.lineValues).toEqual([6, 7, 8, 9, 7, 8]);
  });

  it('silo-splits Phá Toái ([9,1,5] Nam Phái vs [5,1,9] Toàn Thư), Hỏa/Linh Tỵ-Dậu-Sửu, and Văn Xương/Văn Khúc Nam Phái brightness (Thìn=Đắc, Dậu=Bình)', () => {
    const findStar = (chart: ZiweiChartIR, name: string) => {
      for (const p of chart.palaces) {
        const s = p.minorStars.find((x) => x.name === name);
        if (s) return { branchIndex: p.branchIndex, brightness: s.brightness };
      }
      throw new Error(`Star not found: ${name}`);
    };

    // Sweep 12 consecutive years (2000 Thìn .. 2011 Mão)
    const npExpectedMod3 = [9, 1, 5] as const;
    const ttExpectedMod3 = [5, 1, 9] as const;
    for (let y = 2000; y <= 2011; y++) {
      const t = normalizeBirthTemporal({
        year: y,
        month: 6,
        day: 15,
        hour: 0,
        minute: 30,
        location: 'Hà Nội',
      });
      const yb = t.pillars.lunarYearPillar.branchIndex;
      const np = castZiweiChart(t, 'male', 'nam-phai');
      const tt = castZiweiChart(t, 'male', 'toan-thu');
      expect(findStar(np, 'Phá Toái').branchIndex).toBe(npExpectedMod3[yb % 3]);
      expect(findStar(tt, 'Phá Toái').branchIndex).toBe(ttExpectedMod3[yb % 3]);
    }

    // Tỵ (2001, yBranch=5, Âm) + male -> direction=-1; hBranch=0 (Tý):
    // Nam Phái starts [10 (Tuất), 3 (Mão)], Toàn Thư starts [3 (Mão), 10 (Tuất)]
    const tTy = normalizeBirthTemporal({
      year: 2001,
      month: 6,
      day: 15,
      hour: 0,
      minute: 30,
      location: 'Hà Nội',
    });
    const npTy = castZiweiChart(tTy, 'male', 'nam-phai');
    const ttTy = castZiweiChart(tTy, 'male', 'toan-thu');
    expect(findStar(npTy, 'Hỏa Tinh').branchIndex).toBe(10);
    expect(findStar(npTy, 'Linh Tinh').branchIndex).toBe(3);
    expect(findStar(ttTy, 'Hỏa Tinh').branchIndex).toBe(3);
    expect(findStar(ttTy, 'Linh Tinh').branchIndex).toBe(10);

    // Văn Xương & Văn Khúc Nam Phái (Tử Vi Đẩu Số Tân Biên): Tứ Mộ + Tỵ/Hợi = Đắc, Mão/Dậu = Bình, Tý/Dần/Ngọ/Thân = Hãm
    const tKhucThin = normalizeBirthTemporal({
      year: 2006,
      month: 6,
      day: 15,
      hour: 0,
      minute: 30,
      location: 'Hà Nội',
    });
    const tXuongThin = normalizeBirthTemporal({
      year: 2006,
      month: 6,
      day: 15,
      hour: 12,
      minute: 0,
      location: 'Hà Nội',
    });
    const tXuongDau = normalizeBirthTemporal({
      year: 2006,
      month: 8,
      day: 31,
      hour: 1,
      minute: 45,
      location: 'Thái Bình',
    });
    const cKhucThin = castZiweiChart(tKhucThin, 'male', 'nam-phai');
    const cXuongThin = castZiweiChart(tXuongThin, 'male', 'nam-phai');
    const cXuongDau = castZiweiChart(tXuongDau, 'male', 'nam-phai');
    expect(findStar(cKhucThin, 'Văn Khúc')).toEqual({ branchIndex: 4, brightness: 'Đắc' });
    expect(findStar(cXuongThin, 'Văn Xương')).toEqual({ branchIndex: 4, brightness: 'Đắc' });
    expect(findStar(cXuongDau, 'Văn Xương')).toEqual({ branchIndex: 9, brightness: 'Bình' });
    expect(findStar(cXuongDau, 'Văn Khúc')).toEqual({ branchIndex: 5, brightness: 'Đắc' });
  });

  it('computes accurate Bát Tự Đại Vận nominal start age, Phù Ức/Thông Quan Dụng Thần, 12 Trường Sinh, Thai Nguyên, Mệnh Cung, and Thần Sát', () => {
    // Demo profile: 2006-08-31 01:45 Thái Bình (male)
    const tDemo = normalizeBirthTemporal({
      year: 2006,
      month: 8,
      day: 31,
      hour: 1,
      minute: 45,
      location: 'Thái Bình',
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
    });
    const bDemo = castBaziChart(tDemo, 'male');
    expect(bDemo.daiVanStartAgeYears).toBe(4);
    expect(bDemo.daiVanStartDetail.startSolarYear).toBe(2009);
    expect(bDemo.daiVanStartDetail.nominalStartAge).toBe(4);
    expect(bDemo.daiVan[0]!.startAge).toBe(4);
    expect(bDemo.daiVan[0]!.endAge).toBe(13);
    expect(bDemo.daiVan[0]!.startYear).toBe(2009);
    expect(bDemo.daiVan[0]!.endYear).toBe(2018);
    expect(bDemo.daiVan[0]!.pillar.labelVi).toBe('Đinh Dậu');
    expect(bDemo.daiVan[0]!.tuanKhongVi).toEqual(['Thìn', 'Tỵ']);

    expect(bDemo.phuUcDungThan.method).toBe('THONG_QUAN');
    expect(bDemo.phuUcDungThan.dungThanElementVi).toBe('Mộc');
    expect(bDemo.phuUcDungThan.hyThanElementVi).toBe('Hỏa');
    expect(bDemo.phuUcDungThan.kyThanElementsVi).toEqual(['Kim', 'Thủy']);
    expect(bDemo.taiYuan.labelVi).toBe('Đinh Hợi');
    expect(bDemo.mingGong.labelVi).toBe('Bính Thân');
    expect([
      bDemo.yearPillar.trangSinhVi,
      bDemo.monthPillar.trangSinhVi,
      bDemo.dayPillar.trangSinhVi,
      bDemo.hourPillar.trangSinhVi,
    ]).toEqual(['Quan Đới', 'Tràng Sinh', 'Mộ', 'Suy']);
    const thanSatNames = bDemo.thanSat.map((x) => x.nameVi);
    expect(thanSatNames).toContain('Khôi Cương');
    expect(thanSatNames).toContain('Học Đường');

    // 1989-11-05 12:00 (male): 11-20
    const t1989 = normalizeBirthTemporal({
      year: 1989,
      month: 11,
      day: 5,
      hour: 12,
      minute: 0,
      location: 'Hà Nội',
    });
    const b1989 = castBaziChart(t1989, 'male');
    expect(b1989.daiVanStartAgeYears).toBe(11);
    expect(b1989.daiVan[0]!.startAge).toBe(11);
    expect(b1989.daiVan[0]!.endAge).toBe(20);

    // 1990-12-25 12:00 (male): 5-14
    const t1990 = normalizeBirthTemporal({
      year: 1990,
      month: 12,
      day: 25,
      hour: 12,
      minute: 0,
      location: 'Hà Nội',
    });
    const b1990 = castBaziChart(t1990, 'male');
    expect(b1990.daiVanStartAgeYears).toBe(5);
    expect(b1990.daiVan[0]!.startAge).toBe(5);
    expect(b1990.daiVan[0]!.endAge).toBe(14);
  });

  it('steps toan-thu Hỏa Tinh and Linh Tinh clockwise (+hBranch) across all 12 birth hours and both genders', () => {
    const findBranch = (chart: ZiweiChartIR, name: string): number =>
      chart.palaces.find((p) => p.minorStars.some((s) => s.name === name))!.branchIndex;

    // Demo profile 2006-08-31 01:45 Thái Bình (Bính Tuất, hBranch=1): Toàn Thư places Linh Tinh at Thìn (4)
    const tDemo = normalizeBirthTemporal({
      year: 2006,
      month: 8,
      day: 31,
      hour: 1,
      minute: 45,
      location: 'Thái Bình',
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
    });
    const ttDemo = castZiweiChart(tDemo, 'male', 'toan-thu');
    expect(findBranch(ttDemo, 'Hỏa Tinh')).toBe(2); // Dần (1 + 1)
    expect(findBranch(ttDemo, 'Linh Tinh')).toBe(4); // Thìn (3 + 1)

    // 1960-01-15 17:00 Hà Nội (Kỷ Hợi, direction=-1, Thân hBranch=8)
    const t1960 = normalizeBirthTemporal({
      year: 1960,
      month: 1,
      day: 15,
      hour: 17,
      minute: 0,
      location: 'Hà Nội',
    });
    const tt1960 = castZiweiChart(t1960, 'male', 'toan-thu');
    expect(tt1960.direction).toBe(-1);
    const hb1960 = t1960.trueSolarTime.shichenBranch;
    expect(findBranch(tt1960, 'Hỏa Tinh')).toBe((9 + hb1960) % 12);
    expect(findBranch(tt1960, 'Linh Tinh')).toBe((10 + hb1960) % 12);

    // Sweep all 4 year-branch triads × 12 birth hours × both genders
    const triadStarts: Array<{ y: number; m: number; d: number; hoaStart: number; linhStart: number }> = [
      { y: 2010, m: 6, d: 15, hoaStart: 1, linhStart: 3 },  // Dần Ngọ Tuất -> Sửu, Mão
      { y: 2004, m: 6, d: 15, hoaStart: 2, linhStart: 10 }, // Thân Tý Thìn -> Dần, Tuất
      { y: 2001, m: 6, d: 15, hoaStart: 3, linhStart: 10 }, // Tỵ Dậu Sửu -> Mão, Tuất
      { y: 2007, m: 6, d: 15, hoaStart: 9, linhStart: 10 }, // Hợi Mão Mùi -> Dậu, Tuất
    ];
    for (const triad of triadStarts) {
      for (let hb = 0; hb < 12; hb++) {
        const hour = hb === 0 ? 0 : hb * 2 - 1;
        const t = normalizeBirthTemporal({
          year: triad.y,
          month: triad.m,
          day: triad.d,
          hour,
          minute: 30,
          location: 'Hà Nội',
          calendarMode: 'VN_UTC7',
        });
        expect(t.trueSolarTime.shichenBranch).toBe(hb);
        for (const gender of ['male', 'female'] as const) {
          const tt = castZiweiChart(t, gender, 'toan-thu');
          expect(findBranch(tt, 'Hỏa Tinh')).toBe((triad.hoaStart + hb) % 12);
          expect(findBranch(tt, 'Linh Tinh')).toBe((triad.linhStart + hb) % 12);
        }
      }
    }
  });

  it('guarantees phuUcDungThan {dungThan, hyThan} disjoint from kyThanElementsVi and distinct across 450+ charts and edge dates', () => {
    const edgeDates = [
      { year: 1951, month: 9, day: 23, hour: 16, minute: 30, gender: 'male' as const },
      { year: 1953, month: 1, day: 13, hour: 10, minute: 30, gender: 'female' as const },
      { year: 1955, month: 7, day: 18, hour: 18, minute: 30, gender: 'male' as const },
      { year: 1961, month: 5, day: 27, hour: 22, minute: 30, gender: 'male' as const },
      { year: 1962, month: 7, day: 13, hour: 1, minute: 30, gender: 'male' as const },
    ];
    for (const c of edgeDates) {
      const t = normalizeBirthTemporal({
        year: c.year,
        month: c.month,
        day: c.day,
        hour: c.hour,
        minute: c.minute,
        location: 'Hà Nội',
      });
      const b = castBaziChart(t, c.gender);
      const { dungThanElementVi, hyThanElementVi, kyThanElementsVi } = b.phuUcDungThan;
      expect(dungThanElementVi).not.toBe(hyThanElementVi);
      expect(kyThanElementsVi).not.toContain(dungThanElementVi);
      expect(kyThanElementsVi).not.toContain(hyThanElementVi);
    }

    for (let y = 1950; y <= 2024; y++) {
      for (let i = 0; i < 6; i++) {
        const m = ((i * 2 + y) % 12) + 1;
        const d = ((i * 5 + y * 3) % 28) + 1;
        const h = (i * 4 + y) % 24;
        const gender = (y + i) % 2 === 0 ? ('male' as const) : ('female' as const);
        const t = normalizeBirthTemporal({
          year: y,
          month: m,
          day: d,
          hour: h,
          minute: 30,
          location: 'Hà Nội',
        });
        const b = castBaziChart(t, gender);
        const { dungThanElementVi, hyThanElementVi, kyThanElementsVi } = b.phuUcDungThan;
        expect(dungThanElementVi).not.toBe(hyThanElementVi);
        expect(kyThanElementsVi).not.toContain(dungThanElementVi);
        expect(kyThanElementsVi).not.toContain(hyThanElementVi);
      }
    }
  });
});
