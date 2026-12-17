import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import {
  analyzeZiweiMultiLayerSihua,
  compileChartIR,
  type ZiweiPalaceIR,
  type ZiweiSilo,
} from 'sovana-kernel';
import { handleChartBundleRequest } from '../api/chart/bundle.js';
import expertAskRoute from '../api/expert/[action].js';
import { ensureServerDataReady } from '../api/_lib/data.js';
import {
  classifyAnnualPulseVi,
  classifyMonthlyPulseVi,
  computeExpertPalaceScores,
  computeMonthlyFortuneWave,
} from '../api/_lib/expertScoring.js';
import type {
  ClassicalAnnualPulseVi,
  ExpertQaAnswer,
  ExpertQaTopicId,
  ExpertReportViewModel,
} from '../api/_lib/expertTypes.js';
import { resetRateLimitStore } from '../api/_lib/rateLimit.js';

const ALL_SILOS: readonly ZiweiSilo[] = ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'];

const VALID_PULSES = new Set<ClassicalAnnualPulseVi>([
  'Vượng khí',
  'Thuận nhịp',
  'Bình hòa',
  'Chậm lại',
  'Áp lực cao',
]);

// Purely synthetic test chart born 1999-05-14 07:30 (crosses nominalAge 30 between 2026 [age 28] and 2036 [age 38])
const SYNTHETIC_BIRTH_1999 = {
  name: 'Phạm Hoàng Gia Bảo',
  gender: 'male' as const,
  year: 1999,
  month: 5,
  day: 14,
  hour: 7,
  minute: 30,
  calendarMode: 'VN_HISTORICAL' as const,
  leapMonthPolicy: 'keep' as const,
  lateZiPolicy: 'next-day' as const,
  timeMode: 'civil' as const,
  birthLocation: 'Hà Nội',
  currentLocation: 'Hà Nội',
  activeSilo: 'nam-phai' as const,
  targetYear: 2026,
  birthTimeMode: 'EXACT_TIME' as const,
  hourCertaintyMode: 'EXACT_TIME' as const,
  birthTimeWindow: 'SANG' as const,
  hospitalVerifiedHour: true,
  lockedShichenBranch: null,
  careerCategory: 'general' as const,
};

function stripBrightness(label: string): string {
  return label.replace(/\s*\([^)]*\)\s*$/, '').trim();
}

function collectAllowedPalaceStarNames(
  palace: ZiweiPalaceIR,
  oppositePalace: ZiweiPalaceIR,
): Set<string> {
  const allowed = new Set<string>();
  const addStar = (raw: string | null | undefined) => {
    if (!raw) return;
    const trimmed = raw.trim();
    if (!trimmed) return;
    allowed.add(trimmed);
    if (trimmed === 'Tả Phù') allowed.add('Tả Phụ');
  };

  for (const s of [...palace.majorStars, ...palace.minorStars]) {
    addStar(s.name);
    if (s.sihuaTransform) addStar(s.sihuaTransform);
  }
  const isVcd = palace.voChinhDieu || palace.majorStars.length === 0;
  if (isVcd) {
    const borrowed =
      palace.borrowedMajorStars.length > 0
        ? palace.borrowedMajorStars
        : oppositePalace.majorStars;
    for (const s of borrowed) {
      addStar(s.name);
    }
  }
  addStar(palace.thaiTueStar);
  addStar(palace.bacSyStar);
  if (palace.tuanTrung) allowed.add('Tuần');
  if (palace.trietLo) allowed.add('Triệt');
  return allowed;
}

describe('XQC SC-1: Classical 2-Axis Age-Invariant Palace Assessment Engine', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  it('1. guarantees 100% natal age/year invariance across targetYear = 2020, 2026, 2036, 2050 on Triệt & non-Triệt palaces across all 3 silos', () => {
    const temporal = normalizeBirthTemporal({
      year: SYNTHETIC_BIRTH_1999.year,
      month: SYNTHETIC_BIRTH_1999.month,
      day: SYNTHETIC_BIRTH_1999.day,
      hour: SYNTHETIC_BIRTH_1999.hour,
      minute: SYNTHETIC_BIRTH_1999.minute,
      location: SYNTHETIC_BIRTH_1999.birthLocation,
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
    });

    const years = [2020, 2026, 2036, 2050] as const;

    for (const silo of ALL_SILOS) {
      const scoresByYear = years.map((yr) => {
        const chart = compileChartIR({
          temporal,
          gender: SYNTHETIC_BIRTH_1999.gender,
          targetYear: yr,
          includeBacPhaiPhiTinh: true,
        });
        const sheet =
          silo === 'nam-phai'
            ? chart.ziweiNamPhai
            : silo === 'toan-thu'
              ? chart.ziweiToanThu
              : chart.ziweiBacPhaiPhiTinh!;
        const multiSihua = analyzeZiweiMultiLayerSihua(sheet, temporal, { targetYear: yr });
        const scores = computeExpertPalaceScores(sheet, { multiSihua, targetYear: yr });
        return { yr, sheet, scores };
      });

      const baseline = scoresByYear[0]!;
      const trietBranches = baseline.sheet.palaces
        .filter((p) => p.trietLo)
        .map((p) => p.branchIndex);
      expect(trietBranches.length, `${silo} has 2 Triệt palaces`).toBe(2);

      let observedAnnualPulseDiff = false;
      for (let idx = 1; idx < scoresByYear.length; idx += 1) {
        const current = scoresByYear[idx]!;
        for (let b = 0; b < 12; b += 1) {
          const basePal = baseline.scores[b]!;
          const curPal = current.scores[b]!;

          // Natal score, tierVi, breakdown, and 2-axis natal strength/pressure MUST be 100% invariant
          expect(curPal.score, `${silo} b=${b} yr=${current.yr} natal score`).toBe(basePal.score);
          expect(curPal.tierVi, `${silo} b=${b} yr=${current.yr} natal tierVi`).toBe(basePal.tierVi);
          expect(curPal.breakdown, `${silo} b=${b} yr=${current.yr} breakdown`).toEqual(basePal.breakdown);

          const baseCp = basePal.classicalProfile!;
          const curCp = curPal.classicalProfile!;
          expect(curCp.rubricVersion).toBe('classical-2axis-v1');
          expect(curCp.strengthLevel).toBe(baseCp.strengthLevel);
          expect(curCp.strengthVi).toBe(baseCp.strengthVi);
          expect(curCp.strengthStarsVi).toEqual(baseCp.strengthStarsVi);
          expect(curCp.pressureLevel).toBe(baseCp.pressureLevel);
          expect(curCp.pressureVi).toBe(baseCp.pressureVi);
          expect(curCp.pressureStarsVi).toEqual(baseCp.pressureStarsVi);

          expect(VALID_PULSES.has(curCp.annualPulseVi)).toBe(true);
          expect(curCp.annualPulseVi).toBe(classifyAnnualPulseVi(curPal.annualDelta ?? 0));
          if (curCp.annualPulseVi !== baseCp.annualPulseVi) {
            observedAnnualPulseDiff = true;
          }
        }
      }
      expect(observedAnnualPulseDiff, `${silo} annualPulseVi should evolve across targetYears`).toBe(true);

      // Triệt palaces express pre-30 vs post-30 lifecycle nuance strictly in stageNoteVi
      const y2026 = scoresByYear.find((x) => x.yr === 2026)!; // nominalAge 28 (<30)
      const y2036 = scoresByYear.find((x) => x.yr === 2036)!; // nominalAge 38 (>=30)
      for (const tb of trietBranches) {
        expect(y2026.scores[tb]!.classicalProfile!.stageNoteVi).toContain('trước tuổi 30');
        expect(y2036.scores[tb]!.classicalProfile!.stageNoteVi).toContain('sau tuổi 30');
        expect(y2026.scores[tb]!.score).toBe(y2036.scores[tb]!.score);
      }
      for (let b = 0; b < 12; b += 1) {
        if (!trietBranches.includes(b)) {
          expect(y2026.scores[b]!.classicalProfile!.stageNoteVi).toBeUndefined();
          expect(y2036.scores[b]!.classicalProfile!.stageNoteVi).toBeUndefined();
        }
      }
    }
  });

  it('2. enforces 100% star traceability and compact caps (<= 4 stars) in strengthStarsVi & pressureStarsVi', () => {
    const temporal = normalizeBirthTemporal({
      year: SYNTHETIC_BIRTH_1999.year,
      month: SYNTHETIC_BIRTH_1999.month,
      day: SYNTHETIC_BIRTH_1999.day,
      hour: SYNTHETIC_BIRTH_1999.hour,
      minute: SYNTHETIC_BIRTH_1999.minute,
      location: SYNTHETIC_BIRTH_1999.birthLocation,
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
    });
    const chart = compileChartIR({
      temporal,
      gender: SYNTHETIC_BIRTH_1999.gender,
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
      const scores = computeExpertPalaceScores(sheet, { targetYear: 2026 });
      expect(scores).toHaveLength(12);

      for (const sc of scores) {
        const cp = sc.classicalProfile;
        expect(cp, `${silo} ${sc.palaceName} classicalProfile`).toBeDefined();
        expect(cp!.strengthStarsVi.length).toBeLessThanOrEqual(4);
        expect(cp!.pressureStarsVi.length).toBeLessThanOrEqual(4);

        const palace = sheet.palaces[sc.branchIndex]!;
        const oppPalace = sheet.palaces[(sc.branchIndex + 6) % 12]!;
        const allowed = collectAllowedPalaceStarNames(palace, oppPalace);

        for (const label of cp!.strengthStarsVi) {
          const clean = stripBrightness(label);
          expect(
            allowed.has(clean),
            `${silo} ${sc.palaceName}: ungrounded strengthStar "${label}" (clean="${clean}")`,
          ).toBe(true);
        }
        for (const label of cp!.pressureStarsVi) {
          const clean = stripBrightness(label);
          expect(
            allowed.has(clean),
            `${silo} ${sc.palaceName}: ungrounded pressureStar "${label}" (clean="${clean}")`,
          ).toBe(true);
        }
      }
    }
  });

  it('3. attaches valid pulseLabelVi on all 12 monthlyWave entries and matches deterministic pulse thresholds', () => {
    expect(classifyAnnualPulseVi(6)).toBe('Vượng khí');
    expect(classifyAnnualPulseVi(2)).toBe('Thuận nhịp');
    expect(classifyAnnualPulseVi(0)).toBe('Bình hòa');
    expect(classifyAnnualPulseVi(-2)).toBe('Chậm lại');
    expect(classifyAnnualPulseVi(-6)).toBe('Áp lực cao');

    expect(classifyMonthlyPulseVi(82)).toBe('Vượng khí');
    expect(classifyMonthlyPulseVi(70)).toBe('Thuận nhịp');
    expect(classifyMonthlyPulseVi(55)).toBe('Bình hòa');
    expect(classifyMonthlyPulseVi(42)).toBe('Chậm lại');
    expect(classifyMonthlyPulseVi(41)).toBe('Áp lực cao');

    const temporal = normalizeBirthTemporal({
      year: SYNTHETIC_BIRTH_1999.year,
      month: SYNTHETIC_BIRTH_1999.month,
      day: SYNTHETIC_BIRTH_1999.day,
      hour: SYNTHETIC_BIRTH_1999.hour,
      minute: SYNTHETIC_BIRTH_1999.minute,
      location: SYNTHETIC_BIRTH_1999.birthLocation,
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
    });
    const chart = compileChartIR({
      temporal,
      gender: SYNTHETIC_BIRTH_1999.gender,
      targetYear: 2026,
    });
    const scores = computeExpertPalaceScores(chart.ziweiNamPhai, { targetYear: 2026 });
    const wave = computeMonthlyFortuneWave(chart.ziweiNamPhai, temporal, scores, 2026);
    expect(wave).toHaveLength(12);
    for (const m of wave) {
      expect(m.pulseLabelVi).toBe(classifyMonthlyPulseVi(m.score));
      expect(VALID_PULSES.has(m.pulseLabelVi!)).toBe(true);
    }
  });

  it('4. emits zero /100 raw score strings in expertQa verdicts/timing and expertSynthesis human prose', async () => {
    const qaCases: Array<{ topicId: ExpertQaTopicId; questionText: string }> = [
      { topicId: 'tinh-duyen', questionText: 'Người vợ tương lai của tôi tính cách thế nào?' },
      { topicId: 'tinh-duyen', questionText: 'Khi nào tôi nên lập gia đình?' },
      { topicId: 'cong-danh', questionText: 'Công danh sự nghiệp có nên mở rộng không?' },
      { topicId: 'tien-bac', questionText: 'Tài chính năm nay ra sao?' },
      { topicId: 'nha-dat', questionText: 'Khi nào thuận mua nhà đất?' },
      { topicId: 'con-cai', questionText: 'Đường con cái của lá số này thế nào?' },
      { topicId: 'suc-khoe', questionText: 'Cung Tật Ách có lưu ý gì về nhịp sinh hoạt?' },
      { topicId: 'nam-hien-tai', questionText: 'Vận hạn năm 2026 ra sao?' },
    ];

    for (const qc of qaCases) {
      resetRateLimitStore();
      const res = await expertAskRoute.fetch(
        new Request('http://localhost/api/expert/ask', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            birthInput: { ...SYNTHETIC_BIRTH_1999, targetYear: 2032 },
            topicId: qc.topicId,
            questionText: qc.questionText,
          }),
        }),
      );
      expect(res.status, qc.topicId).toBe(200);
      const data = (await res.json()) as { ok: boolean; answer: ExpertQaAnswer };
      const allQaText = [
        data.answer.verdictVi,
        data.answer.starAnalysisVi,
        data.answer.timingAnalysisVi,
        data.answer.cautionAndAdviceVi,
      ].join('\n');
      expect(allQaText, `QA ${qc.topicId} must not leak /100`).not.toMatch(/\/100/);
    }

    // Check full expertSynthesis human prose as well
    resetRateLimitStore();
    const fullBundleRes = await handleChartBundleRequest(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          birthInput: SYNTHETIC_BIRTH_1999,
          includeXray: true,
        }),
      }),
    );
    expect(fullBundleRes.status).toBe(200);
    const fullBundle = (await fullBundleRes.json()) as { expertReport: ExpertReportViewModel };
    const rep = fullBundle.expertReport;
    const synthHumanProse = [
      rep.headline.archetypeTitleVi,
      rep.headline.oneMinuteVerdictVi,
      rep.headline.cucMenhPlainVi,
      rep.headline.activeDaiHanSummaryVi,
      ...rep.sixAspects.flatMap((a) => [a.subtitleVi, a.plainProseVi, a.keyTakeawayVi]),
      ...rep.chapters.flatMap((ch) => [
        ch.layer1Practical.bottomLineVi,
        ...ch.layer1Practical.paragraphsVi,
        ...ch.layer1Practical.highlightsVi,
      ]),
    ].join('\n');
    expect(synthHumanProse).not.toMatch(/\/100/);
  }, 30_000);

  it('5. includes classicalProfile + monthlyWave.pulseLabelVi + numerology + convergence in default /api/chart/bundle (includeXray=false) within <= 245,000 B incl. worst-case [9,9,9,9,9,9]', async () => {
    const inquiryNowMs = Date.parse('2026-06-15T03:30:00Z');
    for (const silo of ALL_SILOS) {
      resetRateLimitStore();
      const res = await handleChartBundleRequest(
        new Request('http://localhost/api/chart/bundle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            birthInput: { ...SYNTHETIC_BIRTH_1999, activeSilo: silo },
            inquiryNowMs,
            includeXray: false,
          }),
        }),
      );
      expect(res.status, silo).toBe(200);
      const raw = await res.text();
      const bytes = Buffer.byteLength(raw, 'utf8');
      expect(bytes, `${silo} default wire bytes=${bytes}`).toBeLessThanOrEqual(245_000);
      const json = JSON.parse(raw) as {
        expertReport: ExpertReportViewModel;
        numerology?: unknown;
        convergence?: unknown;
      };
      expect(json.numerology).toBeDefined();
      expect(json.convergence).toBeDefined();
      expect(json.expertReport.palaceScores).toHaveLength(12);
      expect(json.expertReport.monthlyWave).toHaveLength(12);
      for (const ps of json.expertReport.palaceScores) {
        expect(ps.classicalProfile?.rubricVersion).toBe('classical-2axis-v1');
      }
      for (const mw of json.expertReport.monthlyWave) {
        expect(VALID_PULSES.has(mw.pulseLabelVi!)).toBe(true);
      }
    }

    // Worst-case 6 moving lines [9,9,9,9,9,9] with includeXray: false
    resetRateLimitStore();
    const worstRes = await handleChartBundleRequest(
      new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          birthInput: {
            ...SYNTHETIC_BIRTH_1999,
            name: 'Trần Minh Quân',
            year: 1995,
            month: 6,
            day: 15,
            hour: 10,
            minute: 30,
            activeSilo: 'nam-phai',
          },
          inquiryNowMs,
          includeXray: false,
          customCoinLines: [9, 9, 9, 9, 9, 9],
        }),
      }),
    );
    expect(worstRes.status).toBe(200);
    const worstRaw = await worstRes.text();
    const worstBytes = Buffer.byteLength(worstRaw, 'utf8');
    expect(worstBytes, `worst-case [9,9,9,9,9,9] wire bytes=${worstBytes}`).toBeLessThanOrEqual(245_000);
  }, 30_000);
});
