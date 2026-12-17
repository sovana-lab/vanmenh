import { gzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { compileChartIR } from 'sovana-kernel';
import chartBundleRoute from '../../api/chart/bundle.js';
import { evaluateChartRules } from '../../api/_lib/chartRules.js';
import { ensureServerDataReady, getKbRuleMap } from '../../api/_lib/data.js';
import {
  buildCombinatorialSynthesisBrief,
  collectClassicalCitations,
  collectTechnicalSynthesisNotes,
  resolveEffectiveBaziAssessment,
} from '../../api/_lib/expertSynthesis.js';
import {
  buildCrossTraditionConvergence,
  computeNumerology,
  computePersonalYearMaster,
  recomputeVietnamesePythagoreanFromTokens,
} from '../../api/_lib/numerology.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import {
  BRANCH_ELEMENT,
  HIDDEN_STEMS_BY_BRANCH,
  STEM_ELEMENT,
  computeTenGod,
  detectCompletedTamHinh,
  isPairPartialTamHinh,
  type ZbzqBaziInput,
  type ZbzqPillarInput,
} from '../../shared/engine/helpers/baziHelpers.js';
import {
  analyzeDaiVanNatalInteractions,
  classifyThanSatAnchorNotes,
  detectPhucNgamPhanNgam,
  resolveEffectiveBaziDungThan,
} from '../../shared/engine/helpers/baziPolicyGuard.js';
import {
  evaluateBaziAnnual,
  evaluateBaziSelf,
} from '../../shared/engine/rules/baziZbzqEvaluators.js';
import { buildReadingDocumentV2 } from '../../shared/engine/composer/readingDocumentBuilder.js';

const FIXED_INQUIRY_MS = 1_770_000_000_000;

function makeSyntheticInput(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Trần Minh Quân',
    gender: 'male',
    year: 1985,
    month: 4,
    day: 5,
    hour: 10,
    minute: 0,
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
    ...overrides,
  };
}

async function fetchBundle(
  overrides: Record<string, unknown> = {},
  extra: Record<string, unknown> = {},
): Promise<{ rawText: string; json: Record<string, any> }> {
  resetRateLimitStore();
  const res = await chartBundleRoute.fetch(
    new Request('http://localhost/api/chart/bundle', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        birthInput: makeSyntheticInput(overrides),
        inquiryNowMs: FIXED_INQUIRY_MS,
        rectAnswers: [],
        ...extra,
      }),
    }),
  );
  expect(res.status).toBe(200);
  const rawText = await res.text();
  return { rawText, json: JSON.parse(rawText) as Record<string, any> };
}

function makeZbzqBazi(
  specs: readonly [readonly [string, string], readonly [string, string], readonly [string, string], readonly [string, string]],
  strengthClass: 'THAN_VUONG' | 'THAN_NHUOC' | 'CAN_BANG',
  options?: {
    targetYear?: number;
    luuNienStem?: string;
    luuNienBranch?: string;
    phuUcDungThan?: {
      method?: 'THONG_QUAN' | 'PHU_UC' | 'CAN_BANG_DIEU_TIET';
      dungThanElementVi: string;
      hyThanElementVi?: string;
      kyThanElementsVi: readonly string[];
      summaryVi?: string;
    };
  },
): ZbzqBaziInput {
  const dmStem = specs[2][0];
  const roles = ['Năm', 'Tháng', 'Ngày', 'Giờ'] as const;
  const pillars: ZbzqPillarInput[] = specs.map(([stemVi, branchVi], idx) => ({
    roleVi: roles[idx]!,
    stemVi,
    branchVi,
    stemElement: STEM_ELEMENT[stemVi],
    branchElement: BRANCH_ELEMENT[branchVi],
    tenGodStemVi: idx === 2 ? 'Nhật Chủ' : computeTenGod(dmStem, stemVi),
    hiddenStems: (HIDDEN_STEMS_BY_BRANCH[branchVi] ?? []).map((h) => ({
      stemVi: h.stemVi,
      elementVi: STEM_ELEMENT[h.stemVi],
      tenGodVi: computeTenGod(dmStem, h.stemVi),
      weightPct: h.weightPct,
    })),
  }));
  return {
    dayMasterStemVi: dmStem,
    dayMasterElement: STEM_ELEMENT[dmStem],
    strengthClass,
    strengthLabelVi:
      strengthClass === 'THAN_VUONG' ? 'Thân Vượng' : strengthClass === 'THAN_NHUOC' ? 'Thân Nhược' : 'Cân Bằng',
    pillars,
    ...(options?.phuUcDungThan ? { phuUcDungThan: options.phuUcDungThan } : {}),
    ...(options?.targetYear && options?.luuNienStem && options?.luuNienBranch
      ? {
          luuNien: {
            targetYear: options.targetYear,
            stemVi: options.luuNienStem,
            branchVi: options.luuNienBranch,
            stemTenGod: computeTenGod(dmStem, options.luuNienStem),
          },
        }
      : {}),
  };
}

describe('Gen-15B Bát Tự Policy Guard, Tiết Khí Boundary, Numerology & Wire Parity', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  }, 60_000);

  it('Case 1: 1985-04-05 10:00 downgrades false TONG_TAI to PHU_UC_PRIMARY with 5-surface parity (+ 1990-06-15 & 2000-08-07)', async () => {
    const { json: b85 } = await fetchBundle(
      { year: 1985, month: 4, day: 5, hour: 10, minute: 0 },
      { includeXray: true },
    );

    const caveat =
      'Phát hiện Tỷ/Kiếp/Ấn lộ can hoặc còn căn khí nên chưa thành Chân Tòng, lấy Phù Ức làm chuẩn';

    // Surface 1: bazi.dungThanSynthesis & strengthBreakdown
    expect(b85.bazi.dungThanSynthesis.priorityMode).toBe('PHU_UC_PRIMARY');
    expect(b85.bazi.dungThanSynthesis.specialPattern).toBe('NONE');
    expect(b85.bazi.dungThanSynthesis.dungThanElementVi).toBe('Thủy');
    expect(b85.bazi.dungThanSynthesis.hyThanElementVi).toBe('Mộc');
    expect(b85.bazi.dungThanSynthesis.kyThanElementsVi).toEqual(['Thổ', 'Kim']);
    expect(b85.bazi.dungThanSynthesis.benhDuocSummaryVi).toContain(caveat);
    expect(b85.bazi.strengthBreakdown.specialPattern).toBe('NONE');
    expect(b85.bazi.strengthBreakdown.specialPatternLabelVi).toBe('Bình thường (Chính Cách)');

    // Surface 2: bazi.phuUcDungThan
    expect(b85.bazi.phuUcDungThan.dungThanElementVi).toBe('Thủy');
    expect(b85.bazi.phuUcDungThan.hyThanElementVi).toBe('Mộc');
    expect(b85.bazi.phuUcDungThan.kyThanElementsVi).toEqual(['Thổ', 'Kim']);
    expect(b85.bazi.phuUcDungThan.summaryVi).toContain(caveat);

    // Dai Van list 1-based index & isCurrent parity
    expect(b85.bazi.daiVanList.length).toBeGreaterThan(0);
    expect(b85.bazi.daiVanList[0].index).toBe(1);
    const activeDv = b85.bazi.daiVanList.find((dv: { isCurrent: boolean }) => dv.isCurrent);
    expect(activeDv?.index).toBe(b85.bazi.luuNien.activeDaiVanIndex);

    // Surface 3: convergence.pillars.batTuVi
    expect(b85.convergence.pillars.batTuVi).toContain('Dụng Thần Thủy');
    expect(b85.convergence.pillars.batTuVi).toContain('Hỷ Thần Mộc');
    expect(b85.convergence.pillars.batTuVi).not.toContain('Dụng Thần Thổ');

    // Surface 4: expertReport + resolveEffectiveBaziAssessment
    const temporal85 = normalizeBirthTemporal({
      year: 1985, month: 4, day: 5, hour: 10, minute: 0, location: 'Hà Nội', calendarMode: 'VN_HISTORICAL',
    });
    const chart85 = compileChartIR({ temporal: temporal85, gender: 'male', targetYear: 2026 });
    const effEval85 = resolveEffectiveBaziAssessment(chart85.bazi);
    expect(effEval85.priorityMode).toBe('PHU_UC_PRIMARY');
    expect(effEval85.specialPattern).toBe('NONE');
    expect(effEval85.dungThanElementVi).toBe('Thủy');
    expect(effEval85.hyThanElementVi).toBe('Mộc');
    expect(effEval85.kyThanElementsVi).toEqual(['Thổ', 'Kim']);
    expect(effEval85.benhDuocSummaryVi).toContain(caveat);

    const ch5ExpertText = b85.expertReport.chapters[4].layer1Practical.paragraphsVi.join(' ');
    expect(ch5ExpertText).toContain('Dụng Thần Thủy');
    expect(ch5ExpertText).toContain('Hỷ Thần Mộc');
    expect(ch5ExpertText).toContain('Thổ, Kim');
    expect(ch5ExpertText).toContain('lấy Phù Ức làm chuẩn');

    // Surface 5: readingDocument
    const ch1ReadingText = b85.readingDocument.chapters[0].baziBlock.summaryVi as string;
    expect(ch1ReadingText).toContain('Thủy');
    expect(ch1ReadingText).toContain('Hỷ Thần Mộc');
    expect(ch1ReadingText).toContain('Kỵ Thần: Thổ, Kim');
    expect(ch1ReadingText).not.toContain('Tòng Tài');

    // Additional false TONG_* downgrades: 1990-06-15 10:00 (TONG_SAT) & 2000-08-07 18:00 (TONG_TAI)
    const { json: b90 } = await fetchBundle(
      { year: 1990, month: 6, day: 15, hour: 10, minute: 0 },
      { includeXray: true },
    );
    expect(b90.bazi.dungThanSynthesis.priorityMode).toBe('PHU_UC_PRIMARY');
    expect(b90.bazi.dungThanSynthesis.specialPattern).toBe('NONE');
    expect(b90.bazi.dungThanSynthesis.dungThanElementVi).toBe('Thổ');
    expect(b90.bazi.dungThanSynthesis.hyThanElementVi).toBe('Kim');
    expect(b90.bazi.dungThanSynthesis.kyThanElementsVi).toEqual(['Hỏa', 'Thủy']);
    expect(b90.bazi.phuUcDungThan.dungThanElementVi).toBe('Thổ');
    expect(b90.bazi.strengthBreakdown.specialPattern).toBe('NONE');

    const { json: b00 } = await fetchBundle(
      { year: 2000, month: 8, day: 7, hour: 18, minute: 0 },
      { includeXray: true },
    );
    expect(b00.bazi.dungThanSynthesis.priorityMode).toBe('PHU_UC_PRIMARY');
    expect(b00.bazi.dungThanSynthesis.specialPattern).toBe('NONE');
    expect(b00.bazi.dungThanSynthesis.dungThanElementVi).toBe('Hỏa');
    expect(b00.bazi.dungThanSynthesis.hyThanElementVi).toBe('Mộc');
    expect(b00.bazi.dungThanSynthesis.kyThanElementsVi).toEqual(['Kim', 'Thổ']);
    expect(b00.bazi.phuUcDungThan.dungThanElementVi).toBe('Hỏa');
    expect(b00.bazi.strengthBreakdown.specialPattern).toBe('NONE');
  });

  it('Case 2: 1993-11-22 10:00 downgrades false TONG_SAT and classifies Yin Dương Nhận & Year/Day Thần Sát anchors', async () => {
    const { json: b93 } = await fetchBundle(
      { year: 1993, month: 11, day: 22, hour: 10, minute: 0 },
      { includeXray: true },
    );
    expect(b93.bazi.dungThanSynthesis.priorityMode).toBe('PHU_UC_PRIMARY');
    expect(b93.bazi.dungThanSynthesis.specialPattern).toBe('NONE');
    expect(b93.bazi.dungThanSynthesis.dungThanElementVi).toBe('Mộc');
    expect(b93.bazi.dungThanSynthesis.hyThanElementVi).toBe('Hỏa');
    expect(b93.bazi.dungThanSynthesis.kyThanElementsVi).toEqual(['Thủy', 'Kim']);
    expect(b93.bazi.phuUcDungThan.dungThanElementVi).toBe('Mộc');
    expect(b93.bazi.phuUcDungThan.hyThanElementVi).toBe('Hỏa');
    expect(b93.bazi.phuUcDungThan.kyThanElementsVi).toEqual(['Thủy', 'Kim']);

    const notes = classifyThanSatAnchorNotes(b93.bazi);
    const duongNhan = notes.find((n) => n.nameVi === 'Dương Nhận');
    expect(duongNhan).toBeDefined();
    expect(duongNhan?.isYinYangBlade).toBe(true);
    expect(duongNhan?.branchesVi).toContain('Tỵ');
    expect(duongNhan?.classicalNoteVi).toContain('Âm can vô Nhận');
    expect(duongNhan?.classicalNoteVi).toContain('Âm Nhận phụ');
    expect(duongNhan?.classicalNoteVi).toContain('Tử Bình Chân Thuyên');

    const hoaCai = notes.find((n) => n.nameVi === 'Hoa Cái');
    const tuongTinh = notes.find((n) => n.nameVi === 'Tướng Tinh');
    const dichMa = notes.find((n) => n.nameVi === 'Dịch Mã');
    expect(hoaCai?.anchorVi).toContain('Trụ Ngày');
    expect(tuongTinh?.anchorVi).toContain('Trụ Năm');
    expect(dichMa?.anchorVi).toContain('Trụ Năm');
    expect(dichMa?.anchorVi).toContain('Trụ Ngày');
  });

  it('Case 3: 1998-02-04 03:30 (Lập Xuân divergence + winter Điều Hầu + 2026 friction) vs 12:00 (True Tòng Tài) vs UNKNOWN (boundary guard)', async () => {
    // 3a: 1998-02-04 03:30
    const { json: bEarly } = await fetchBundle(
      { year: 1998, month: 2, day: 4, hour: 3, minute: 30 },
      { includeXray: true },
    );
    expect(bEarly.temporal.uncertainty.isSolarTermDayAmbiguity).toBe(true);
    expect(bEarly.bazi.boundaryGuard.isSolarTermDayAmbiguity).toBe(true);
    expect(bEarly.bazi.boundaryGuard.isLapXuanDivergent).toBe(true);
    expect(bEarly.bazi.boundaryGuard.lunarYearPillarVi).toBe('Mậu Dần');
    expect(bEarly.bazi.boundaryGuard.baziYearPillarVi).toBe('Đinh Sửu');

    const earlySummary = bEarly.bazi.dungThanSynthesis.benhDuocSummaryVi as string;
    expect(earlySummary).not.toContain('Mùa khí ôn hòa');
    expect(earlySummary).not.toContain('tham chiếu Điều Hầu Hỏa hỗ trợ');
    expect(earlySummary).toContain('Mùa đông hàn khí nặng');
    expect(JSON.stringify(bEarly.expertReport)).not.toContain('Mùa khí ôn hòa');
    expect(JSON.stringify(bEarly.readingDocument)).not.toContain('Mùa khí ôn hòa');

    const annualEarly = evaluateBaziAnnual(bEarly.bazi, 2026);
    expect(annualEarly.direction).toBe('friction');
    const ch6Early = bEarly.readingDocument.chapters.find((c: { id: string }) => c.id === 'theo-nam');
    expect(ch6Early?.baziBlock?.summaryVi).toBeTruthy();
    expect(ch6Early?.baziBlock?.summaryVi).not.toContain('nhịp năm bình ổn');

    // 3b: 1998-02-04 12:00 (True TONG_TAI: Hỏa / Mộc / [Kim, Thủy])
    const { json: bNoon } = await fetchBundle(
      { year: 1998, month: 2, day: 4, hour: 12, minute: 0 },
      { includeXray: true },
    );
    expect(bNoon.bazi.dungThanSynthesis.priorityMode).toBe('TONG_CACH');
    expect(bNoon.bazi.dungThanSynthesis.specialPattern).toBe('TONG_TAI');
    expect(bNoon.bazi.dungThanSynthesis.dungThanElementVi).toBe('Hỏa');
    expect(bNoon.bazi.dungThanSynthesis.hyThanElementVi).toBe('Mộc');
    expect(bNoon.bazi.dungThanSynthesis.kyThanElementsVi).toEqual(['Kim', 'Thủy']);
    expect(bNoon.bazi.phuUcDungThan.dungThanElementVi).toBe('Hỏa');
    expect(bNoon.bazi.phuUcDungThan.hyThanElementVi).toBe('Mộc');
    expect(bNoon.bazi.phuUcDungThan.kyThanElementsVi).toEqual(['Kim', 'Thủy']);

    const selfNoon = evaluateBaziSelf(bNoon.bazi);
    expect(selfNoon.ruleId).toBe('ZBZQ-BAN-THAN-CHAN-TONG-THANH');
    expect(selfNoon.direction).toBe('steady');
    const annualNoon = evaluateBaziAnnual(bNoon.bazi, 2026);
    expect(annualNoon.direction).not.toBe('friction');

    const temporalNoon = normalizeBirthTemporal({
      year: 1998, month: 2, day: 4, hour: 12, minute: 0, location: 'Hà Nội', calendarMode: 'VN_HISTORICAL',
    });
    const chartNoon = compileChartIR({ temporal: temporalNoon, gender: 'male', targetYear: 2026 });
    const solverNoon = evaluateChartRules(chartNoon, { careerCategory: 'general' });
    const kbRuleMap = getKbRuleMap();
    const notesNoon = collectTechnicalSynthesisNotes({
      domains: ['menh', 'quan', 'tai', 'phu_the', 'tat_ach'],
      solverReport: solverNoon,
      kbRuleMap,
      bazi: chartNoon.bazi,
      maxCount: 12,
    });
    const citesNoon = collectClassicalCitations({
      domains: ['menh', 'quan', 'tai', 'phu_the', 'tat_ach'],
      solverReport: solverNoon,
      kbRuleMap,
      patterns: [],
      palaceNames: ['Mệnh', 'Tài Bạch'],
      fallbackAxioms: [],
      activeSilo: 'nam-phai',
      bazi: chartNoon.bazi,
      maxCount: 12,
    });
    const briefNoon = buildCombinatorialSynthesisBrief({
      chart: chartNoon,
      activeSheet: chartNoon.ziweiNamPhai,
      solverReport: solverNoon,
      kbRuleMap,
      domains: ['menh', 'quan', 'tai', 'phu_the', 'tat_ach'],
      activeSilo: 'nam-phai',
      maxCitations: 12,
    });
    expect(briefNoon.baziAssessment.isTrueTongCach).toBe(true);
    for (const item of [...notesNoon, ...briefNoon.technicalSynthesisNotes]) {
      const rule = kbRuleMap.get(item.ruleId);
      if (rule?.silo === 'bazi' && !/Tòng/i.test(rule.claimVi)) {
        expect(JSON.stringify(rule.when ?? '')).not.toContain('THAN_NHUOC');
        expect(rule.claimVi).not.toMatch(/Thân\s+Nhược|phò\s+Nhật\s+Chủ|Ấn.*Tỷ\s+trợ\s+thân/i);
      }
    }
    for (const cite of citesNoon) {
      if (cite.kind === 'kb_rule' && !/Tòng/i.test(cite.quoteVi)) {
        expect(cite.quoteVi).not.toMatch(/Thân\s+Nhược|phò\s+Nhật\s+Chủ|Ấn.*Tỷ\s+trợ\s+thân/i);
      }
    }
    for (const cite of briefNoon.verifiedRuleCitations) {
      const rule = kbRuleMap.get(cite.ruleId);
      if (rule?.silo === 'bazi' && !/Tòng/i.test(rule.claimVi)) {
        expect(JSON.stringify(rule.when ?? '')).not.toContain('THAN_NHUOC');
        expect(rule.claimVi).not.toMatch(/Thân\s+Nhược|phò\s+Nhật\s+Chủ|Ấn.*Tỷ\s+trợ\s+thân/i);
      }
    }

    // 3c: 1998-02-04 UNKNOWN
    const { rawText: rawUnknown, json: bUnknown } = await fetchBundle(
      { year: 1998, month: 2, day: 4, hour: 12, minute: 0, birthTimeMode: 'UNKNOWN', hospitalVerifiedHour: false },
      { includeXray: true },
    );
    expect(bUnknown.temporal.uncertainty.isSolarTermDayAmbiguity).toBe(true);
    expect(bUnknown.bazi.boundaryGuard.isSolarTermDayAmbiguity).toBe(true);
    expect(rawUnknown).not.toContain('hoàn toàn bất biến, không phụ thuộc giờ sinh');

    const expertText = JSON.stringify(bUnknown.expertReport);
    const docText = JSON.stringify(bUnknown.readingDocument);
    expect(expertText).not.toContain('hoàn toàn bất biến, không phụ thuộc giờ sinh');
    expect(docText).not.toContain('hoàn toàn bất biến, không phụ thuộc giờ sinh');
    expect(expertText).toMatch(/Tiết Khí|Lập Xuân/);
    expect(expertText).toContain('23:00');
    expect(docText).toMatch(/Tiết Khí|Lập Xuân/);
    expect(docText).toContain('23:00');

    // Non-boundary UNKNOWN date (1990-06-15): still avoids false blanket claim & warns about 23:00
    const { rawText: rawOrdinaryUnknown, json: bOrdinaryUnknown } = await fetchBundle(
      { year: 1990, month: 6, day: 15, hour: 12, minute: 0, birthTimeMode: 'UNKNOWN', hospitalVerifiedHour: false },
      { includeXray: true },
    );
    expect(bOrdinaryUnknown.temporal.uncertainty.isSolarTermDayAmbiguity).toBe(false);
    expect(rawOrdinaryUnknown).not.toContain('hoàn toàn bất biến, không phụ thuộc giờ sinh');
    expect(JSON.stringify(bOrdinaryUnknown.expertReport.invariantFallback.baziHighlightsVi)).toContain('23:00');
  });

  it('Case 4: 2000-08-07 11:50 triggers near-Lập-Thu ±24h boundary guard', async () => {
    const { json: bAug } = await fetchBundle(
      { year: 2000, month: 8, day: 7, hour: 11, minute: 50 },
      { includeXray: true },
    );
    expect(bAug.temporal.solarTerm.minSecondsToTermBoundary).toBeLessThanOrEqual(86_400);
    expect(bAug.temporal.uncertainty.isSolarTermDayAmbiguity).toBe(true);
    expect(bAug.bazi.boundaryGuard.isSolarTermDayAmbiguity).toBe(true);
    expect(bAug.bazi.boundaryGuard.termGapMin).toBeLessThanOrEqual(1440);
  });

  it('Case 5: Completed & partial Tam Hình (incl. 2028 Mậu Thân overriding Tỵ–Thân), Kỵ Phục Ngâm, Phản Ngâm, and computeLuuNienBranchRelations', () => {
    // 5a: Completed Tam Hình Dần–Tỵ–Thân in 2028 Mậu Thân overriding Tỵ–Thân Lục Hợp
    const danTyBazi = makeZbzqBazi(
      [['Giáp', 'Dần'], ['Kỷ', 'Tỵ'], ['Bính', 'Tý'], ['Canh', 'Dần']],
      'THAN_VUONG',
      { targetYear: 2028, luuNienStem: 'Mậu', luuNienBranch: 'Thân' },
    );
    const res2028 = evaluateBaziAnnual(danTyBazi, 2028);
    expect(res2028.ruleId).toBe('ZBZQ-THEO-NAM-TAM-HINH-DU-BO');
    expect(res2028.direction).toBe('friction');
    expect(res2028.summaryVi).toContain('Tỵ–Thân');

    // Completed Tam Hình Sửu–Tuất–Mùi
    const suuTuatBazi = makeZbzqBazi(
      [['Ất', 'Sửu'], ['Bính', 'Tuất'], ['Giáp', 'Thìn'], ['Canh', 'Ngọ']],
      'THAN_VUONG',
      { targetYear: 2027, luuNienStem: 'Đinh', luuNienBranch: 'Mùi' },
    );
    const res2027 = evaluateBaziAnnual(suuTuatBazi, 2027);
    expect(res2027.ruleId).toBe('ZBZQ-THEO-NAM-TAM-HINH-DU-BO');
    expect(res2027.direction).toBe('friction');

    // Partial Tam Hình pairs (all 6 pairs)
    for (const [a, b] of [
      ['Dần', 'Tỵ'], ['Tỵ', 'Thân'], ['Dần', 'Thân'],
      ['Sửu', 'Tuất'], ['Tuất', 'Mùi'], ['Sửu', 'Mùi'],
    ] as const) {
      expect(isPairPartialTamHinh(a, b)).toBe(true);
      expect(isPairPartialTamHinh(b, a)).toBe(true);
    }
    expect(detectCompletedTamHinh(['Dần', 'Tỵ', 'Tý', 'Mão'], 'Thân').some((h) => h.id === 'VO_AN_CHI_HINH')).toBe(true);

    // 5b: Kỵ-Thần Phục Ngâm [Bính Ngọ, Mậu Thìn, Giáp Dần, Quý Dậu] in 2026 Bính Ngọ -> friction (NEVER steady)
    const phucNgamChart = makeZbzqBazi(
      [['Bính', 'Ngọ'], ['Mậu', 'Thìn'], ['Giáp', 'Dần'], ['Quý', 'Dậu']],
      'THAN_VUONG',
      {
        targetYear: 2026,
        luuNienStem: 'Bính',
        luuNienBranch: 'Ngọ',
        phuUcDungThan: {
          method: 'PHU_UC',
          dungThanElementVi: 'Thổ',
          hyThanElementVi: 'Kim',
          kyThanElementsVi: ['Hỏa', 'Mộc', 'Thủy'],
        },
      },
    );
    const resPhucNgam = evaluateBaziAnnual(phucNgamChart, 2026);
    expect(resPhucNgam.direction).toBe('friction');
    expect(resPhucNgam.direction).not.toBe('steady');
    expect(resPhucNgam.summaryVi).toContain('Phục Ngâm');

    // 5c: Phản Ngâm detection & evaluation
    const pnCheck = detectPhucNgamPhanNgam(
      phucNgamChart.pillars,
      'Nhâm',
      'Tý',
    );
    expect(pnCheck.hasPhanNgam).toBe(true);
    const unknownPhanNgam = makeZbzqBazi(
      [['Giáp', 'Tý'], ['Bính', 'Hợi'], ['Đinh', 'Mão'], ['Mậu', 'Sửu']], // Hợi main Nhâm unexposed, secondary Giáp exposed -> UNKNOWN pattern
      'CAN_BANG',
      { targetYear: 1990, luuNienStem: 'Canh', luuNienBranch: 'Ngọ' },
    );
    const resPhanNgam = evaluateBaziAnnual(unknownPhanNgam, 1990);
    expect(resPhanNgam.direction).toBe('friction');
    expect(resPhanNgam.summaryVi).toContain('Phản Ngâm');

    // 5d: Đại Vận natal interactions + computeLuuNienBranchRelations via buildReadingDocumentV2 Ch6
    const dvCheck = analyzeDaiVanNatalInteractions({
      pillars: danTyBazi.pillars,
      daiVan: [{ index: 1, stemVi: 'Mậu', branchVi: 'Thân' }],
      activeDaiVanIndex: 1,
    });
    expect(dvCheck.completedTamHinh.length).toBeGreaterThan(0);

    const docBaziUnknownTyMao = makeZbzqBazi(
      [['Ất', 'Mão'], ['Bính', 'Hợi'], ['Đinh', 'Thìn'], ['Giáp', 'Sửu']],
      'CAN_BANG',
      { targetYear: 2020, luuNienStem: 'Canh', luuNienBranch: 'Tý' },
    );
    const dummyPalaces = Array.from({ length: 12 }, (_, idx) => ({
      branchIndex: idx,
      branchVi: ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'][idx]!,
      palaceName: ['Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc', 'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ'][idx]!,
      isMenh: idx === 0,
      isThan: idx === 0,
      tuanTrung: false,
      trietLo: false,
      voChinhDieu: idx !== 0,
      majorStars: idx === 0 ? [{ name: 'Tử Vi', brightness: 'Miếu' }] : [],
      minorStars: [],
      borrowedMajorStars: [],
    }));
    const doc = buildReadingDocumentV2({
      silo: 'nam-phai',
      hourKnown: true,
      hourCertaintyMode: 'EXACT_TIME',
      targetYear: 2020,
      palacesByBranch: dummyPalaces,
      menhBranch: 0,
      thanBranch: 0,
      annual: { targetYear: 2020, yearCanChiVi: 'Canh Tý', luuNienPalaceBranch: 0, tieuHanPalaceBranch: 0, activeDaiHanPalaceBranch: 0 },
      bazi: docBaziUnknownTyMao,
    });
    const docCh6 = doc.chapters.find((c) => c.id === 'theo-nam');
    expect(docCh6?.baziBlock?.summaryVi).toContain('tương hình Tý–Mão');
  });

  it('Case 6: 1976-12-21 12:00 enforces CONVERGENT hyThan parity (dungThan=Mộc, hyThan=Thủy, kyThan=[Hỏa]) across all 5 surfaces', async () => {
    const { json: b76 } = await fetchBundle(
      { year: 1976, month: 12, day: 21, hour: 12, minute: 0 },
      { includeXray: true },
    );
    expect(b76.bazi.dungThanSynthesis.priorityMode).toBe('CONVERGENT');
    expect(b76.bazi.dungThanSynthesis.dungThanElementVi).toBe('Mộc');
    expect(b76.bazi.dungThanSynthesis.hyThanElementVi).toBe('Thủy');
    expect(b76.bazi.dungThanSynthesis.kyThanElementsVi).toEqual(['Hỏa']);

    expect(b76.bazi.phuUcDungThan.dungThanElementVi).toBe('Mộc');
    expect(b76.bazi.phuUcDungThan.hyThanElementVi).toBe('Thủy');
    expect(b76.bazi.phuUcDungThan.kyThanElementsVi).toEqual(['Hỏa']);

    expect(b76.convergence.pillars.batTuVi).toContain('Dụng Thần Mộc');
    expect(b76.convergence.pillars.batTuVi).toContain('Hỷ Thần Thủy');
    expect(b76.convergence.pillars.batTuVi).not.toContain('Hỷ Thần Kim');

    const ch5Text = b76.expertReport.chapters[4].layer1Practical.paragraphsVi.join(' ');
    expect(ch5Text).toContain('Dụng Thần Mộc');
    expect(ch5Text).toContain('Hỷ Thần Thủy');

    const ch1Reading = b76.readingDocument.chapters[0].baziBlock.summaryVi as string;
    expect(ch1Reading).toContain('Mộc');
    expect(ch1Reading).toContain('Hỷ Thần Thủy');
    expect(ch1Reading).not.toContain('Hỷ Thần Kim');

    const temporal76 = normalizeBirthTemporal({
      year: 1976, month: 12, day: 21, hour: 12, minute: 0, location: 'Hà Nội', calendarMode: 'VN_HISTORICAL',
    });
    const chart76 = compileChartIR({ temporal: temporal76, gender: 'male', targetYear: 2026 });
    const eff76 = resolveEffectiveBaziAssessment(chart76.bazi);
    expect(eff76.dungThanElementVi).toBe('Mộc');
    expect(eff76.hyThanElementVi).toBe('Thủy');
    expect(eff76.kyThanElementsVi).toEqual(['Hỏa']);
  });

  it('Case 7: Numerology (Nguyễn Thị Huyền Yên, 1990-09-02 @ 2027), clash convergence drop, provisional cap, and <= 245,000 B default wire budget across 3 schools', async () => {
    const pythag = recomputeVietnamesePythagoreanFromTokens('Nguyễn Thị Huyền Yên');
    expect(pythag).not.toBeNull();
    expect(pythag?.soulUrge).toBe(6);
    expect(pythag?.personality).toBe(9);
    expect(pythag?.expression).toBe(6);

    const py2027 = computePersonalYearMaster(9, 2, 2027);
    expect(py2027).toEqual({ personalYear: 4, personalYearMaster: 22 });

    const num90 = computeNumerology({
      fullName: 'Nguyễn Thị Huyền Yên',
      year: 1990,
      month: 9,
      day: 2,
      targetYear: 2027,
    });
    expect(num90.soulUrge).toBe(6);
    expect(num90.personality).toBe(9);
    expect(num90.expression).toBe(6);
    expect(num90.personalYear).toBe(4);
    expect(num90.personalYearMaster).toBe(22);

    // Conflicting convergence: LP=3 (Mộc) vs Dụng Thần Thổ (Mộc khắc Thổ)
    const clashConv = buildCrossTraditionConvergence({
      numerology: num90,
      targetYear: 2027,
      isInvariantOnly: false,
      ziwei: { napAmVi: 'Lộ Bàng Thổ', cucNameVi: 'Thổ Ngũ Cục', cucElementVi: 'Thổ' },
      bazi: {
        dayMasterStemVi: 'Canh',
        dayMasterElement: 'Kim',
        strengthLabelVi: 'Thân Vượng',
        dungThanElementVi: 'Thổ',
        hyThanElementVi: 'Kim',
      },
    });
    expect(clashConv.alignmentScore).toBeLessThan(60);
    for (const theme of clashConv.sharedThemesVi) {
      if (theme.startsWith('Trục bản chất:')) {
        expect(theme).not.toContain('phối hợp');
        expect(theme).not.toContain('đồng điệu');
      }
    }

    // isInvariantOnly provisional cap <= 62
    const provConv = buildCrossTraditionConvergence({
      numerology: num90,
      targetYear: 2027,
      isInvariantOnly: true,
      ziwei: { napAmVi: 'Lộ Bàng Thổ' },
      bazi: {
        dayMasterStemVi: 'Canh',
        dayMasterElement: 'Kim',
        strengthLabelVi: 'Chưa xác định (thiếu giờ sinh)',
        dungThanElementVi: null,
        hyThanElementVi: null,
      },
    });
    expect(provConv.alignmentScore).toBeLessThanOrEqual(62);
    expect(provConv.isProvisional).toBe(true);
    expect(provConv.provisionalNoteVi).toContain('Tạm tính từ ngày sinh — chưa khóa giờ');
    expect(provConv.headlineVi).toContain('Tạm tính từ ngày sinh — chưa khóa giờ');

    // Default /api/chart/bundle wire JSON <= 245,000 B across all 3 schools + expertReport <= 14 KB gzip
    for (const silo of ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const) {
      const { rawText } = await fetchBundle({
        name: 'Nguyễn Thị Huyền Yên',
        gender: 'female',
        year: 1990,
        month: 9,
        day: 2,
        hour: 10,
        minute: 0,
        targetYear: 2027,
        activeSilo: silo,
      });
      const wireBytes = Buffer.byteLength(rawText, 'utf8');
      expect(wireBytes, `${silo} default wireBytes`).toBeLessThanOrEqual(245_000);

      const { json: xrayJson } = await fetchBundle(
        {
          name: 'Nguyễn Thị Huyền Yên',
          gender: 'female',
          year: 1990,
          month: 9,
          day: 2,
          hour: 10,
          minute: 0,
          targetYear: 2027,
          activeSilo: silo,
        },
        { includeXray: true },
      );
      const expGz = gzipSync(Buffer.from(JSON.stringify(xrayJson.expertReport), 'utf8')).byteLength;
      expect(expGz, `${silo} expertReport gzip`).toBeLessThanOrEqual(14 * 1024);
      expect(xrayJson.numerology.soulUrge).toBe(6);
      expect(xrayJson.numerology.personality).toBe(9);
      expect(xrayJson.numerology.expression).toBe(6);
      expect(xrayJson.numerology.personalYear).toBe(4);
      expect(xrayJson.numerology.personalYearMaster).toBe(22);
    }

    // Ensure policy guard helper directly matches expected shape
    const directGuard = resolveEffectiveBaziDungThan({
      dayMasterStemVi: 'Giáp',
      dayMasterElement: 'Mộc',
      strengthClass: 'THAN_NHUOC',
      pillars: makeZbzqBazi([['Ất', 'Sửu'], ['Canh', 'Thìn'], ['Giáp', 'Tuất'], ['Kỷ', 'Tỵ']], 'THAN_NHUOC').pillars,
      phuUcDungThan: {
        method: 'THONG_QUAN',
        dungThanElementVi: 'Thủy',
        hyThanElementVi: 'Mộc',
        kyThanElementsVi: ['Thổ', 'Kim'],
      },
      dungThanSynthesis: {
        priorityMode: 'TONG_CACH',
        specialPattern: 'TONG_TAI',
        dungThanElementVi: 'Thổ',
        hyThanElementVi: 'Hỏa',
        kyThanElementsVi: ['Thủy', 'Mộc'],
      },
    });
    expect(directGuard.wasDowngradedFromFalseTong).toBe(true);
    expect(directGuard.dungThanElementVi).toBe('Thủy');
  });
});
