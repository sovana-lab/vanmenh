import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { castZiweiChart, type ZiweiStarIR } from 'sovana-kernel';
import { handleChartBundleRequest } from '../../api/chart/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import {
  computeExpertPalaceScores,
  computePastThreeYears,
} from '../../api/_lib/expertScoring.js';
import { executeMcpTool } from '../../api/_lib/mcp/handlers.js';
import {
  computeNumerology,
  recomputeVietnamesePythagoreanFromTokens,
} from '../../api/_lib/numerology.js';
import {
  KHAC_UNG_TABLE,
  buildQimenClassicalAnalysis,
  type QimenWasmChart,
  type QimenWasmPalace,
} from '../../api/_lib/qimenAnalysis.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import {
  disambiguatePhucThanReasonsVi,
  type LiuyaoPhucThanDiagnosticInput,
} from '../../shared/engine/rules/liuyaoDiagnostics.js';

const INQUIRY_2026_06_15_1030_MS = Date.parse('2026-06-15T03:30:00Z');

function makeStar(
  name: string,
  category: ZiweiStarIR['category'] = 'auxiliary',
  brightness: string | null = null,
  sihuaTransform: ZiweiStarIR['sihuaTransform'] = null,
): ZiweiStarIR {
  return { name, category, brightness, sihuaTransform };
}

function makeQimenPalace(palace: number, overrides: Partial<QimenWasmPalace> = {}): QimenWasmPalace {
  return {
    palace,
    directionVi: 'Bắc',
    trigramVi: 'Khảm',
    elementVi: 'Thủy',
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
    isTrucPhu: false,
    isTrucSu: false,
    isMaTinh: false,
    isTuanKhong: false,
    ...overrides,
  };
}

describe('Gen-18A Scoring Calibration & Feature Mastery P2 Closures', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  it('Task 1: never inflates dim or sát-heavy Phu Thê under Tuần/Triệt and triggers Cát trung tàng Sát on bright heavy-sát Phu Thê', () => {
    const temporal = normalizeBirthTemporal({
      year: 1995,
      month: 6,
      day: 15,
      hour: 0,
      minute: 30,
      location: 'Hà Nội',
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
    });
    const sheet = structuredClone(castZiweiChart(temporal, 'male', 'nam-phai', 2026));
    const phuThe = sheet.palaces.find((p) => p.palaceName === 'Phu Thê')!;
    phuThe.voChinhDieu = false;
    phuThe.majorStars = [makeStar('Phá Quân', 'major', 'Hãm')];
    phuThe.minorStars = [];
    phuThe.tuanTrung = false;
    phuThe.trietLo = false;

    const base = computeExpertPalaceScores(sheet, { nominalAge: 32 })[phuThe.branchIndex]!;

    phuThe.trietLo = true;
    const withTrietAdult = computeExpertPalaceScores(sheet, { nominalAge: 32 })[phuThe.branchIndex]!;
    const withTrietYoung = computeExpertPalaceScores(sheet, { nominalAge: 24 })[phuThe.branchIndex]!;
    expect(withTrietAdult.score).toBeLessThanOrEqual(base.score);
    expect(withTrietYoung.score).toBeLessThanOrEqual(base.score);
    expect(withTrietAdult.breakdown!.tuanTrietAdj).toBeLessThanOrEqual(0);
    expect(withTrietYoung.breakdown!.tuanTrietAdj).toBeLessThanOrEqual(0);

    phuThe.trietLo = false;
    phuThe.tuanTrung = true;
    const withTuan = computeExpertPalaceScores(sheet, { nominalAge: 32 })[phuThe.branchIndex]!;
    expect(withTuan.score).toBeLessThanOrEqual(base.score);
    expect(withTuan.breakdown!.tuanTrietAdj).toBeLessThanOrEqual(0);

    // Bright double-Miếu Phu Thê hiding 2 Lục Sát + Tuần (CASE-01 archetype)
    phuThe.majorStars = [
      makeStar('Tử Vi', 'major', 'Miếu'),
      makeStar('Thiên Phủ', 'major', 'Miếu'),
    ];
    phuThe.minorStars = [
      makeStar('Đà La', 'sha', 'Hãm'),
      makeStar('Địa Không', 'sha', 'Đắc'),
      makeStar('Thiên Hình', 'sha', 'Đắc'),
      makeStar('Cô Thần', 'auxiliary'),
    ];
    phuThe.tuanTrung = true;
    phuThe.trietLo = false;
    const heavySatPhuThe = computeExpertPalaceScores(sheet, { nominalAge: 25 })[phuThe.branchIndex]!;
    expect(heavySatPhuThe.breakdown!.tuanTrietAdj).toBeLessThan(0);
    expect(heavySatPhuThe.score).toBeLessThanOrEqual(64);
    expect(heavySatPhuThe.catTrungTangSatVi).toContain('Đà La');
    expect(heavySatPhuThe.catTrungTangSatVi).toContain('Địa Không');

    // Bright Phu Thê + Song Lộc hiding direct Địa Kiếp (CASE-04 archetype) stays <= 76 with Cát trung tàng Sát
    phuThe.majorStars = [
      makeStar('Thiên Cơ', 'major', 'Miếu', 'Hóa Lộc'),
      makeStar('Cự Môn', 'major', 'Miếu'),
    ];
    phuThe.minorStars = [
      makeStar('Lộc Tồn', 'auxiliary'),
      makeStar('Hữu Bật', 'auxiliary'),
      makeStar('Địa Kiếp', 'sha', 'Hãm'),
    ];
    phuThe.tuanTrung = false;
    phuThe.trietLo = false;
    const diaKiepPhuThe = computeExpertPalaceScores(sheet, { nominalAge: 32 })[phuThe.branchIndex]!;
    expect(diaKiepPhuThe.score).toBeLessThanOrEqual(76);
    expect(diaKiepPhuThe.score).toBeGreaterThanOrEqual(70);
    expect(diaKiepPhuThe.catTrungTangSatVi).toContain('Địa Kiếp');

    // Non-Phu Thê dim heavy-sát palace retains age-invariant protective Triệt relief
    // while expressing the pre-30 vs post-30 lifecycle distinction in classicalProfile.stageNoteVi
    const otherPalace = sheet.palaces.find((p) => p.palaceName === 'Huynh Đệ')!;
    otherPalace.voChinhDieu = false;
    otherPalace.majorStars = [makeStar('Phá Quân', 'major', 'Hãm')];
    otherPalace.minorStars = [
      makeStar('Kình Dương', 'sha', 'Hãm'),
      makeStar('Đà La', 'sha', 'Hãm'),
    ];
    otherPalace.trietLo = true;
    otherPalace.tuanTrung = false;
    const youngOther = computeExpertPalaceScores(sheet, { nominalAge: 24 })[otherPalace.branchIndex]!;
    const matureOther = computeExpertPalaceScores(sheet, { nominalAge: 36 })[otherPalace.branchIndex]!;
    expect(youngOther.breakdown!.tuanTrietAdj).toBe(6);
    expect(matureOther.breakdown!.tuanTrietAdj).toBe(6);
    expect(youngOther.score).toBe(matureOther.score);
    expect(youngOther.classicalProfile!.stageNoteVi).toContain('trước tuổi 30');
    expect(matureOther.classicalProfile!.stageNoteVi).toContain('sau tuổi 30');
  });

  it('Task 2: keeps computePastThreeYears in 100% numeric parity with calibrated palaceScores across silos and age-30 Triệt boundary', async () => {
    // 1996-08-12 (Bính Tý: Triệt at Thìn/Tỵ, which are 2024/2025 Lưu Niên branches; age crosses 30 by 2026)
    for (const birthYear of [1995, 1996, 1988]) {
      const temporal = normalizeBirthTemporal({
        year: birthYear,
        month: 8,
        day: 12,
        hour: 9,
        minute: 15,
        location: 'Hà Nội',
        calendarMode: 'VN_HISTORICAL',
        leapMonthPolicy: 'keep',
        lateZiPolicy: 'next-day',
      });
      for (const silo of ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const) {
        const targetSheet = castZiweiChart(temporal, 'male', silo, 2026);
        const targetScores = computeExpertPalaceScores(targetSheet, {
          targetYear: 2026,
          nominalAge: 2026 - birthYear + 1,
        });
        const past = computePastThreeYears(temporal, 'male', birthYear, 2026, silo);
        expect(past.map((p) => p.year)).toEqual([2023, 2024, 2025]);
        for (const check of past) {
          const targetRow = targetScores.find((s) => s.palaceName === check.luuNienPalaceName)!;
          expect(check.natalScore).toBe(targetRow.score);
          const yearSheet = castZiweiChart(temporal, 'male', silo, check.year);
          const yearScores = computeExpertPalaceScores(yearSheet, {
            targetYear: check.year,
            nominalAge: 2026 - birthYear + 1,
          });
          const yearRow = yearScores.find((s) => s.palaceName === check.luuNienPalaceName)!;
          expect(check.annualDelta).toBe(yearRow.annualDelta);
          expect(check.annualScore).toBe(yearRow.annualScore);
        }
      }
    }

    // Also verify end-to-end /api/chart/bundle parity
    const res = await handleChartBundleRequest(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: {
            name: 'Trần Quang Huy',
            gender: 'male',
            year: 1995,
            month: 6,
            day: 15,
            hour: 0,
            minute: 30,
            calendarMode: 'VN_HISTORICAL',
            leapMonthPolicy: 'keep',
            lateZiPolicy: 'next-day',
            birthLocation: 'Hà Nội',
            currentLocation: 'Hà Nội',
            activeSilo: 'nam-phai',
            targetYear: 2026,
            birthTimeMode: 'EXACT_TIME',
            hospitalVerifiedHour: true,
            lockedShichenBranch: null,
          },
          inquiryNowMs: INQUIRY_2026_06_15_1030_MS,
        }),
      }),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      expertReport: {
        palaceScores: Array<{ palaceName: string; score: number }>;
        pastYears: Array<{ luuNienPalaceName: string; natalScore: number; annualScore: number; annualDelta: number }>;
      };
    };
    expect(data.expertReport.pastYears).toHaveLength(3);
    for (const past of data.expertReport.pastYears) {
      const current = data.expertReport.palaceScores.find((p) => p.palaceName === past.luuNienPalaceName)!;
      expect(past.natalScore).toBe(current.score);
    }
  });

  it('Task 3a: fixes Kỳ Môn Đinh+Nhâm orthography to Ngũ Thần Hỗ Hợp (五神互合)', () => {
    expect(KHAC_UNG_TABLE['Đinh+Nhâm']?.nameVi).toBe('Ngũ Thần Hỗ Hợp');
    expect(KHAC_UNG_TABLE['Đinh+Nhâm']?.nameVi).not.toBe('Ngũ Thần Hổ Hợp');

    const chart: QimenWasmChart = {
      dunType: 'duong-don',
      juNumber: 1,
      solarTermVi: 'Mang Chủng',
      yuanVi: 'Thượng Nguyên',
      trucPhuStarVi: 'Thiên Tâm',
      trucPhuPalace: 1,
      trucSuGateVi: 'Khai Môn',
      trucSuPalace: 1,
      xunShouLabelVi: 'Giáp Tý (Mậu)',
      xunVoidBranchesVi: ['Tuất', 'Hợi'],
      xunVoidPalaces: [6],
      maTinhBranchVi: 'Dần',
      maTinhPalace: 8,
      pillars: {
        year: { stemIndex: 2, branchIndex: 6, labelVi: 'Bính Ngọ' },
        month: { stemIndex: 0, branchIndex: 6, labelVi: 'Giáp Ngọ' },
        day: { stemIndex: 3, branchIndex: 8, labelVi: 'Đinh Thân' },
        hour: { stemIndex: 8, branchIndex: 4, labelVi: 'Nhâm Thìn' },
      },
      palaces: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((p) =>
        p === 1
          ? makeQimenPalace(1, {
              heavenStemIndex: 3,
              heavenStemVi: 'Đinh',
              earthStemIndex: 8,
              earthStemVi: 'Nhâm',
            })
          : makeQimenPalace(p),
      ),
    };
    const analysis = buildQimenClassicalAnalysis(chart, 'tong-quan');
    const p1 = analysis.palaces.find((p) => p.palace === 1)!;
    expect(p1.khacUng?.pair).toBe('Đinh+Nhâm');
    expect(p1.khacUng?.nameVi).toBe('Ngũ Thần Hỗ Hợp');
  });

  it('Task 3b: treats QU as labialized /kw/ consonant onset and Y as vowel in QU+Y Vietnamese syllables while keeping Nguyễn Thị Huyền Yên unchanged', () => {
    // QUỲNH: Q(8) U(3) N(5) H(8) = 24 -> 6 (cons), Y(7) = 7 (vowel), total 31 -> 4
    expect(recomputeVietnamesePythagoreanFromTokens('Quỳnh')).toMatchObject({
      normalizedName: 'QUYNH',
      vowelSum: 7,
      consonantSum: 24,
      expressionSum: 31,
      soulUrge: 7,
      personality: 6,
      expression: 4,
    });
    expect(recomputeVietnamesePythagoreanFromTokens('QUYNH')).toMatchObject({
      soulUrge: 7,
      personality: 6,
      expression: 4,
    });

    // QUÝ: Q(8) U(3) = 11 -> 11 (Master cons), Y(7) = 7 (vowel), total 18 -> 9
    expect(recomputeVietnamesePythagoreanFromTokens('Quý')).toMatchObject({
      vowelSum: 7,
      consonantSum: 11,
      soulUrge: 7,
      personality: 11,
      expression: 9,
    });

    // QUYÊN: Q(8) U(3) N(5) = 16 -> 7 (cons), Y(7) E(5) = 12 -> 3 (vowel), total 28 -> 1
    expect(recomputeVietnamesePythagoreanFromTokens('Quyên')).toMatchObject({
      vowelSum: 12,
      consonantSum: 16,
      soulUrge: 3,
      personality: 7,
      expression: 1,
    });

    // QUYẾT: Q(8) U(3) T(2) = 13 -> 4 (cons), Y(7) E(5) = 12 -> 3 (vowel), total 25 -> 7
    expect(recomputeVietnamesePythagoreanFromTokens('Quyết')).toMatchObject({
      vowelSum: 12,
      consonantSum: 13,
      soulUrge: 3,
      personality: 4,
      expression: 7,
    });

    // Full name via computeNumerology: Lê Thị Quỳnh
    // LÊ: L(3) cons, E(5) vowel; THỊ: T(2)+H(8)=10 cons, I(9) vowel; QUỲNH: 24 cons, 7 vowel
    // vowelSum = 5+9+7 = 21 -> 3; consonantSum = 3+10+24 = 37 -> 1; expression = 58 -> 13 -> 4
    const fullQuynh = computeNumerology({
      fullName: 'Lê Thị Quỳnh',
      year: 1994,
      month: 5,
      day: 10,
      targetYear: 2026,
    });
    expect(fullQuynh.soulUrge).toBe(3);
    expect(fullQuynh.personality).toBe(1);
    expect(fullQuynh.expression).toBe(4);

    // Regression guard: Nguyễn Thị Huyền Yên MUST remain soulUrge: 6, personality: 9, expression: 6
    const huyenYen = computeNumerology({
      fullName: 'Nguyễn Thị Huyền Yên',
      year: 1990,
      month: 9,
      day: 2,
      targetYear: 2027,
    });
    expect(huyenYen.soulUrge).toBe(6);
    expect(huyenYen.personality).toBe(9);
    expect(huyenYen.expression).toBe(6);
  });

  it('Task 3c: cleanly distinguishes Nhật thần vs Nguyệt kiến inside Lục Hào phucThanDetails.reasonsVi (bundle, MCP, and pure unit)', async () => {
    // 1. Live /api/chart/bundle on 2026-06-15 10:30 (Nguyệt kiến Ngọ, Nhật thần Thân) for Thiên Địa Bĩ (Tử Tôn Phục Tý)
    const res = await handleChartBundleRequest(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          birthInput: {
            name: 'Phạm Hoàng Nam',
            gender: 'male',
            year: 1995,
            month: 6,
            day: 15,
            hour: 10,
            minute: 30,
            calendarMode: 'VN_HISTORICAL',
            leapMonthPolicy: 'keep',
            lateZiPolicy: 'next-day',
            birthLocation: 'Hà Nội',
            currentLocation: 'Hà Nội',
            activeSilo: 'nam-phai',
            targetYear: 2026,
            birthTimeMode: 'EXACT_TIME',
            hospitalVerifiedHour: true,
            lockedShichenBranch: null,
          },
          inquiryNowMs: INQUIRY_2026_06_15_1030_MS,
          customCoinLines: [8, 8, 8, 7, 7, 7],
          focusRelative: 'Tử Tôn',
        }),
      }),
    );
    expect(res.status).toBe(200);
    const bundleJson = (await res.json()) as {
      liuyao: { linesBottomToTop: Array<{ lineNumber: number; phucThanDetails?: { reasonsVi: string[] } }> };
    };
    const line1Reasons = bundleJson.liuyao.linesBottomToTop.find((l) => l.lineNumber === 1)!.phucThanDetails!.reasonsVi;
    expect(line1Reasons.some((r) => r.includes('Nhật thần (Thân)'))).toBe(true);
    expect(line1Reasons.some((r) => r.includes('Nguyệt kiến (Ngọ)'))).toBe(true);
    expect(line1Reasons.some((r) => r.includes('Nhật/Nguyệt'))).toBe(false);

    // 2. Live MCP cast_liuyao_iching parity
    const mcpRes = await executeMcpTool('cast_liuyao_iching', {
      question: 'Kiểm tra phân biệt Nhật thần và Nguyệt kiến ở Phục Thần',
      timestamp: '2026-06-15T03:30:00Z',
      coins: [8, 8, 8, 7, 7, 7],
      focusRelative: 'Tử Tôn',
    });
    expect(mcpRes.ok).toBe(true);
    if (mcpRes.ok) {
      const mcpLine1 = (mcpRes.structuredContent.lines as Array<{ line: number; phucThan?: { reasonsVi: string[] } }>).find(
        (l) => l.line === 1,
      )!;
      const mcpReasons = mcpLine1.phucThan!.reasonsVi;
      expect(mcpReasons.some((r) => r.includes('Nhật thần (Thân)'))).toBe(true);
      expect(mcpReasons.some((r) => r.includes('Nguyệt kiến (Ngọ)'))).toBe(true);
      expect(mcpReasons.some((r) => r.includes('Nhật/Nguyệt'))).toBe(false);
    }

    // 3. Pure unit checks: Nhật-only pressure, both pressure, Phi Thần attribution, and idempotence
    const mockPhuc: LiuyaoPhucThanDiagnosticInput = {
      lineNumber: 1,
      missingRelativeVi: 'Tử Tôn',
      branchIndex: 0,
      branchVi: 'Tý',
      elementVi: 'Thủy',
      phiThanBranchVi: 'Mùi',
      phiThanElementVi: 'Thổ',
      phiThanRelativeVi: 'Phụ Mẫu',
      phiSinhPhuc: false,
      phiKhacPhuc: true,
      phucKhacPhi: false,
      phiBlocksPhuc: true,
      status: 'VO_DUNG',
      reasonsVi: [
        'Phục đắc Nguyệt kiến sinh phù / vượng tướng',
        'Phục bị Nhật/Nguyệt xung khắc suy tổn',
        'Phi Thần bị Nhật/Nguyệt xung khắc mở đường',
      ],
    };
    // Month = Thân (8, Kim sinh Thủy), Day = Ngọ (6, Hỏa xung Tý) -> only Nhật thần clashes Tý; neither clashes Mùi (Sửu clashes Mùi)
    const dayClashOnly = disambiguatePhucThanReasonsVi(mockPhuc, 8, 6);
    expect(dayClashOnly[0]).toContain('Nguyệt kiến (Thân)');
    expect(dayClashOnly[1]).toContain('Nhật thần (Ngọ)');
    expect(dayClashOnly[1]).not.toContain('Nhật/Nguyệt');
    // Idempotence
    expect(disambiguatePhucThanReasonsVi({ ...mockPhuc, reasonsVi: dayClashOnly }, 8, 6)).toEqual(dayClashOnly);

    // Month = Sửu (1, Thổ khắc Thủy + xung Mùi), Day = Ngọ (6, xung Tý) -> both harm Tý, Nguyệt kiến clashes Mùi
    const bothHarm = disambiguatePhucThanReasonsVi(mockPhuc, 1, 6);
    expect(bothHarm[1]).toContain('Nhật thần (Ngọ) và Nguyệt kiến (Sửu)');
    expect(bothHarm[2]).toContain('Nguyệt kiến (Sửu)');
  });
});
