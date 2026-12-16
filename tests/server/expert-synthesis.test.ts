import { gzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { castZiweiChart, compileChartIR } from 'sovana-kernel';
import chartBundleRoute from '../../api/chart/bundle.js';
import { ensureServerDataReady, getKbRules } from '../../api/_lib/data.js';
import {
  computeExpertPalaceScores,
  computeMonthlyFortuneWave,
  computePastThreeYears,
  detectTuHuyetAlert,
} from '../../api/_lib/expertScoring.js';
import type { ExpertReportViewModel } from '../../api/_lib/expertTypes.js';

const USER_BIRTH_INPUT = {
  name: 'Nguyễn Thanh Thế',
  gender: 'male' as const,
  year: 2006,
  month: 8,
  day: 31,
  hour: 1,
  minute: 45,
  calendarMode: 'VN_HISTORICAL' as const,
  leapMonthPolicy: 'keep' as const,
  lateZiPolicy: 'next-day' as const,
  birthLocation: 'Thái Bình',
  currentLocation: 'Hà Nội',
  activeSilo: 'nam-phai' as const,
  targetYear: 2026,
  birthTimeMode: 'EXACT_TIME' as const,
  twinPosition: 'SANG' as const,
  hospitalVerifiedHour: true,
  lockedShichenBranch: null,
};

function makeBundleRequest(overrides: Record<string, unknown> = {}, extraBody: Record<string, unknown> = {}): Request {
  return new Request('http://localhost/api/chart/bundle', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      birthInput: { ...USER_BIRTH_INPUT, ...overrides },
      includeXray: true,
      ...extraBody,
    }),
  });
}

describe('Deterministic Expert Scoring & Synthesis Engine', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  it('computes 12 deterministic palace scores [25..98] with Tam Hợp/Xung Chiếu breakdown and detects Tử Huyệt', () => {
    const temporal = normalizeBirthTemporal({
      year: 2006,
      month: 8,
      day: 31,
      hour: 1,
      minute: 45,
      location: 'Thái Bình',
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
    });
    const chart = compileChartIR({ temporal, gender: 'male', targetYear: 2026 });
    const scores = computeExpertPalaceScores(chart.ziweiNamPhai);
    expect(scores).toHaveLength(12);
    for (const s of scores) {
      expect(s.score).toBeGreaterThanOrEqual(25);
      expect(s.score).toBeLessThanOrEqual(98);
      expect(['Đại Cát', 'Thuận Lợi', 'Trung Hòa', 'Cần Lưu Tâm', 'Báo Động']).toContain(s.tierVi);
      expect(s.summaryVi.length).toBeGreaterThan(15);
    }

    const alert = detectTuHuyetAlert(chart.ziweiNamPhai, scores);
    expect(alert.palaceName.length).toBeGreaterThan(0);
    expect(alert.riskPercent).toBeGreaterThanOrEqual(2);
    expect(alert.riskPercent).toBeLessThanOrEqual(75);
    expect(alert.plainReasonVi.length).toBeGreaterThan(20);
    expect(alert.remedyVi.length).toBeGreaterThan(20);
  });

  it('handles Vô Chính Diệu palaces cleanly without dropping borrowed major stars', () => {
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
    const sheet = castZiweiChart(temporal, 'male', 'nam-phai', 2026);
    const vcdPalace = sheet.palaces.find((p) => p.voChinhDieu);
    expect(vcdPalace).toBeDefined();
    const scores = computeExpertPalaceScores(sheet);
    const vcdScore = scores.find((s) => s.branchIndex === vcdPalace!.branchIndex)!;
    expect(vcdScore.isVoChinhDieu).toBe(true);
    expect(vcdScore.score).toBeGreaterThanOrEqual(25);
    expect(vcdScore.score).toBeLessThanOrEqual(98);
  });

  it('computes 3 past verification years for adults and safely skips pre-birth years for infants', () => {
    const adultTemporal = normalizeBirthTemporal({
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
    const past3 = computePastThreeYears(adultTemporal, 'male', 1995, 2026, 'nam-phai');
    expect(past3.map((p) => p.year)).toEqual([2023, 2024, 2025]);
    for (const item of past3) {
      expect(item.nominalAge).toBe(item.year - 1995 + 1);
      expect(item.headlineVi.length).toBeGreaterThan(8);
      expect(item.summaryVi.length).toBeGreaterThan(30);
      expect(item.checkPromptVi.length).toBeGreaterThan(15);
    }

    const babyTemporal = normalizeBirthTemporal({
      year: 2025,
      month: 4,
      day: 10,
      hour: 9,
      minute: 15,
      location: 'Hà Nội',
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
    });
    const babyPast = computePastThreeYears(babyTemporal, 'female', 2025, 2026, 'nam-phai');
    expect(babyPast.map((p) => p.year)).toEqual([2025]);
    expect(babyPast[0]!.nominalAge).toBe(1);
  });

  it('computes full 12-month fortune wave with peak, trough, and concrete Nên/Tránh for all 12 months', () => {
    const temporal = normalizeBirthTemporal({
      year: 2006,
      month: 8,
      day: 31,
      hour: 1,
      minute: 45,
      location: 'Thái Bình',
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
    });
    const sheet = castZiweiChart(temporal, 'male', 'nam-phai', 2026);
    const scores = computeExpertPalaceScores(sheet);
    const wave = computeMonthlyFortuneWave(sheet, temporal, scores, 2026);
    expect(wave).toHaveLength(12);
    expect(wave.some((m) => m.tag === 'DINH_LOC')).toBe(true);
    expect(wave.some((m) => m.tag === 'DAY_HAN')).toBe(true);
    for (const m of wave) {
      expect(m.score).toBeGreaterThanOrEqual(30);
      expect(m.score).toBeLessThanOrEqual(96);
      expect(m.nenLamVi.length).toBeGreaterThanOrEqual(2);
      expect(m.canTranhVi.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('attaches FULL expertReport to /api/chart/bundle within delta payload budget and zero star hallucinations', async () => {
    const t0 = performance.now();
    const res = await chartBundleRoute.fetch(makeBundleRequest());
    const elapsedMs = performance.now() - t0;
    expect(res.status).toBe(200);
    const bundle = (await res.json()) as {
      activeSheet: { palacesByBranch: Array<{ palaceName: string; majorStars: Array<{ name: string }>; minorStars: Array<{ name: string }>; borrowedMajorStars: Array<{ name: string }> }> };
      expertReport: ExpertReportViewModel;
    };

    const report = bundle.expertReport;
    expect(report).toBeDefined();
    expect(report.mode).toBe('FULL');
    expect(report.headline.archetypeTitleVi.length).toBeGreaterThan(10);
    expect(report.headline.oneMinuteVerdictVi.length).toBeGreaterThan(40);
    expect(report.sixAspects).toHaveLength(6);
    expect(report.pastYears).toHaveLength(3);
    expect(report.palaceScores).toHaveLength(12);
    expect(report.monthlyWave).toHaveLength(12);
    expect(report.chapters).toHaveLength(6);
    expect(report.daiHanRoadmap.length).toBeGreaterThanOrEqual(8);
    expect(report.qaPresets.topics).toHaveLength(7);
    expect(report.qaPresets.suggestedQuestions.length).toBeGreaterThanOrEqual(4);

    // Every chapter has 2-layer architecture with real classical citations
    const validPalaceNames = new Set(bundle.activeSheet.palacesByBranch.map((p) => p.palaceName));
    const validStars = new Set<string>();
    for (const p of bundle.activeSheet.palacesByBranch) {
      for (const s of [...p.majorStars, ...p.minorStars, ...p.borrowedMajorStars]) {
        validStars.add(s.name);
      }
    }

    for (const ch of report.chapters) {
      expect(ch.layer1Practical.bottomLineVi.length).toBeGreaterThan(20);
      expect(ch.layer1Practical.paragraphsVi.length).toBeGreaterThanOrEqual(2);
      expect(ch.layer1Practical.doListVi.length).toBeGreaterThanOrEqual(2);
      expect(ch.layer1Practical.dontListVi.length).toBeGreaterThanOrEqual(2);
      expect(ch.layer2Evidence.classicalCitations.length).toBeGreaterThanOrEqual(1);
      for (const fp of ch.layer2Evidence.focusPalaces) {
        expect(validPalaceNames.has(fp.palaceName)).toBe(true);
        for (const star of fp.keyStars) {
          expect(validStars.has(star)).toBe(true);
        }
      }
    }

    // Payload delta budget: <= 60 KB raw, <= 14 KB gzipped
    const rawBytes = Buffer.byteLength(JSON.stringify(report), 'utf8');
    const gzipBytes = gzipSync(Buffer.from(JSON.stringify(report), 'utf8')).byteLength;
    expect(rawBytes).toBeLessThanOrEqual(60 * 1024);
    expect(gzipBytes).toBeLessThanOrEqual(14 * 1024);
    expect(elapsedMs).toBeLessThan(1500);
  });

  it('keeps natal 12-palace /100 scores strictly invariant across 2026 vs 2027 while separating annualDelta', async () => {
    const [res2026, res2027] = await Promise.all([
      chartBundleRoute.fetch(makeBundleRequest({ targetYear: 2026 })),
      chartBundleRoute.fetch(makeBundleRequest({ targetYear: 2027 })),
    ]);
    expect(res2026.status).toBe(200);
    expect(res2027.status).toBe(200);
    const b2026 = (await res2026.json()) as { expertReport: ExpertReportViewModel };
    const b2027 = (await res2027.json()) as { expertReport: ExpertReportViewModel };
    expect(b2026.expertReport.palaceScores).toHaveLength(12);
    expect(b2027.expertReport.palaceScores).toHaveLength(12);

    let annualDiffers = false;
    for (let i = 0; i < 12; i += 1) {
      const p26 = b2026.expertReport.palaceScores[i]!;
      const p27 = b2027.expertReport.palaceScores[i]!;
      expect(p26.score).toBe(p27.score);
      expect(p26.tierVi).toBe(p27.tierVi);
      expect(p26.annualYear).toBe(2026);
      expect(p27.annualYear).toBe(2027);
      if (p26.annualDelta !== p27.annualDelta) annualDiffers = true;
    }
    expect(annualDiffers).toBe(true);
  });

  it('enforces zero-hour-leak INVARIANT_ONLY mode when rectStatus === INVARIANT_INTERSECTION', async () => {
    const res = await chartBundleRoute.fetch(
      makeBundleRequest(
        { birthTimeMode: 'UNKNOWN', hospitalVerifiedHour: false, lockedShichenBranch: null },
        { rectAnswers: [], rectStatus: 'INVARIANT_INTERSECTION' },
      ),
    );
    expect(res.status).toBe(200);
    const bundle = (await res.json()) as { expertReport: ExpertReportViewModel };
    const report = bundle.expertReport;
    expect(report.mode).toBe('INVARIANT_ONLY');
    expect(report.palaceScores).toHaveLength(0);
    expect(report.monthlyWave).toHaveLength(0);
    expect(report.pastYears).toHaveLength(0);
    expect(report.chapters).toHaveLength(0);
    expect(report.invariantFallback?.baziHighlightsVi.length).toBeGreaterThanOrEqual(2);
    const serialized = JSON.stringify(report);
    expect(serialized).not.toMatch(/Đại Hạn \d+–\d+/i);
    expect(serialized).not.toMatch(/cung (Phu Thê|Quan Lộc|Tài Bạch|Mệnh) \((Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)\)/i);
  });

  it('T4: enforces <= 14 KB gzip (<= 13,800 B target), zero .md: leaks, and strict nam-phai/toan-thu silo isolation across 24 charts', async () => {
    const kbRules = getKbRules();
    const kbByPrefix60 = new Map(kbRules.map((r) => [r.claimVi.slice(0, 60), r]));
    const MD_LEAK_RE = /\.md(?::\d+)?\b|zh_[a-z0-9_]+\.md/i;

    const matrix: Array<{ label: string; overrides: Record<string, unknown> }> = [
      // 8 named worst-case / Iter 1 repro charts
      {
        label: '1962-08-18_TT',
        overrides: {
          name: 'Nguyễn Văn A',
          year: 1962,
          month: 8,
          day: 18,
          hour: 5,
          minute: 23,
          gender: 'female',
          birthLocation: 'Đà Nẵng',
          currentLocation: 'Hà Nội',
          activeSilo: 'toan-thu',
        },
      },
      {
        label: '1947-09-25_NP',
        overrides: {
          name: 'Nguyễn Văn A',
          year: 1947,
          month: 9,
          day: 25,
          hour: 4,
          minute: 28,
          gender: 'male',
          birthLocation: 'Hà Nội',
          activeSilo: 'nam-phai',
        },
      },
      {
        label: '1945-05-09_NP',
        overrides: {
          name: 'Nguyễn Văn A',
          year: 1945,
          month: 5,
          day: 9,
          hour: 20,
          minute: 20,
          gender: 'male',
          birthLocation: 'Hà Nội',
          activeSilo: 'nam-phai',
        },
      },
      { label: 'DEMO_TT', overrides: { activeSilo: 'toan-thu' } },
      { label: 'DEMO_NP', overrides: { activeSilo: 'nam-phai' } },
      {
        label: '1950-01-17_NP',
        overrides: {
          name: 'Nguyễn Văn A',
          year: 1950,
          month: 1,
          day: 17,
          hour: 12,
          minute: 0,
          gender: 'male',
          birthLocation: 'Hà Nội',
          activeSilo: 'nam-phai',
        },
      },
      {
        label: '1942-08-14_NP',
        overrides: {
          name: 'Nguyễn Văn A',
          year: 1942,
          month: 8,
          day: 14,
          hour: 5,
          minute: 23,
          gender: 'female',
          birthLocation: 'Hà Nội',
          activeSilo: 'nam-phai',
        },
      },
      {
        label: '1995-02-08_TT',
        overrides: {
          name: 'Nguyễn Văn A',
          year: 1995,
          month: 2,
          day: 8,
          hour: 11,
          minute: 5,
          gender: 'female',
          birthLocation: 'Hà Nội',
          activeSilo: 'toan-thu',
        },
      },
      // 16 stratified charts spanning all 12 Shichen, both genders, both silos, historical Sài Gòn UTC+8 & leap-month 1985
      { label: 'S1_1968_SG_TT', overrides: { year: 1968, month: 3, day: 12, hour: 0, minute: 30, gender: 'male', birthLocation: 'Sài Gòn', activeSilo: 'toan-thu' } },
      { label: 'S2_1985_LEAP_NP', overrides: { year: 1985, month: 4, day: 15, hour: 2, minute: 15, gender: 'female', birthLocation: 'Huế', activeSilo: 'nam-phai' } },
      { label: 'S3_1972_HUE_TT', overrides: { year: 1972, month: 6, day: 20, hour: 4, minute: 0, gender: 'female', birthLocation: 'Huế', activeSilo: 'toan-thu' } },
      { label: 'S4_1979_CT_NP', overrides: { year: 1979, month: 11, day: 3, hour: 6, minute: 45, gender: 'male', birthLocation: 'Cần Thơ', activeSilo: 'nam-phai' } },
      { label: 'S5_1983_HP_TT', overrides: { year: 1983, month: 1, day: 25, hour: 8, minute: 20, gender: 'male', birthLocation: 'Hải Phòng', activeSilo: 'toan-thu' } },
      { label: 'S6_1988_HN_NP', overrides: { year: 1988, month: 7, day: 9, hour: 10, minute: 10, gender: 'female', birthLocation: 'Hà Nội', activeSilo: 'nam-phai' } },
      { label: 'S7_1991_SG_TT', overrides: { year: 1991, month: 9, day: 14, hour: 12, minute: 35, gender: 'female', birthLocation: 'Sài Gòn', activeSilo: 'toan-thu' } },
      { label: 'S8_1994_DN_NP', overrides: { year: 1994, month: 5, day: 22, hour: 14, minute: 5, gender: 'male', birthLocation: 'Đà Nẵng', activeSilo: 'nam-phai' } },
      { label: 'S9_1997_CT_TT', overrides: { year: 1997, month: 12, day: 2, hour: 16, minute: 50, gender: 'male', birthLocation: 'Cần Thơ', activeSilo: 'toan-thu' } },
      { label: 'S10_2001_HP_NP', overrides: { year: 2001, month: 2, day: 18, hour: 18, minute: 15, gender: 'female', birthLocation: 'Hải Phòng', activeSilo: 'nam-phai' } },
      { label: 'S11_2004_HUE_TT', overrides: { year: 2004, month: 10, day: 7, hour: 20, minute: 40, gender: 'female', birthLocation: 'Huế', activeSilo: 'toan-thu' } },
      { label: 'S12_2010_SG_NP', overrides: { year: 2010, month: 8, day: 29, hour: 22, minute: 10, gender: 'male', birthLocation: 'Sài Gòn', activeSilo: 'nam-phai' } },
      { label: 'S13_1965_HN_TT', overrides: { year: 1965, month: 4, day: 4, hour: 13, minute: 30, gender: 'male', birthLocation: 'Hà Nội', activeSilo: 'toan-thu' } },
      { label: 'S14_1958_DN_NP', overrides: { year: 1958, month: 10, day: 28, hour: 7, minute: 15, gender: 'female', birthLocation: 'Đà Nẵng', activeSilo: 'nam-phai' } },
      { label: 'S15_1985_LEAP_TT', overrides: { year: 1985, month: 4, day: 15, hour: 15, minute: 20, gender: 'male', birthLocation: 'Sài Gòn', activeSilo: 'toan-thu' } },
      { label: 'S16_2018_CT_NP', overrides: { year: 2018, month: 6, day: 11, hour: 23, minute: 15, gender: 'female', birthLocation: 'Cần Thơ', activeSilo: 'nam-phai' } },
      // 3 Challenger-1 worst-case toan-thu gzip offenders (must all remain strictly <= 13,600 B gz)
      { label: 'W1_2078_HP_TT', overrides: { year: 2078, month: 11, day: 28, hour: 17, minute: 56, gender: 'male', birthLocation: 'Hải Phòng', activeSilo: 'toan-thu', targetYear: 2093 } },
      { label: 'W2_2084_DN_TT', overrides: { year: 2084, month: 8, day: 22, hour: 2, minute: 29, gender: 'female', birthLocation: 'Đà Nẵng', activeSilo: 'toan-thu', targetYear: 2100 } },
      { label: 'W3_1994_HN_TT', overrides: { year: 1994, month: 1, day: 17, hour: 0, minute: 0, gender: 'female', birthLocation: 'Hà Nội', activeSilo: 'toan-thu', targetYear: 2026 } },
    ];

    let maxGzipBytes = 0;
    let totalNewQ2Citations = 0;

    for (const tc of matrix) {
      const res = await chartBundleRoute.fetch(makeBundleRequest(tc.overrides));
      expect(res.status, tc.label).toBe(200);
      const bundle = (await res.json()) as {
        activeSheet: { silo: 'nam-phai' | 'toan-thu' };
        domainSections: Array<{ items: Array<{ nodeId: string; silo: string; classicalSource: string; badgeText: string }> }>;
        allProvenanceChips: Array<{ classicalSource: string; badgeText: string }>;
        expertReport: ExpertReportViewModel;
      };
      const report = bundle.expertReport;
      const serialized = JSON.stringify(report);
      const rawBytes = Buffer.byteLength(serialized, 'utf8');
      const gzipBytes = gzipSync(Buffer.from(serialized, 'utf8')).byteLength;
      if (gzipBytes > maxGzipBytes) maxGzipBytes = gzipBytes;

      expect(rawBytes, `${tc.label} rawBytes`).toBeLessThanOrEqual(60 * 1024);
      expect(gzipBytes, `${tc.label} gzipBytes`).toBeLessThanOrEqual(13_800);

      for (const chip of bundle.allProvenanceChips) {
        expect(chip.classicalSource, `${tc.label} chip source`).not.toMatch(MD_LEAK_RE);
        expect(chip.badgeText, `${tc.label} chip badge`).not.toMatch(MD_LEAK_RE);
      }

      const allCitations = [
        ...report.chapters.flatMap((ch) => ch.layer2Evidence.classicalCitations),
        ...report.sixAspects.flatMap((a) => a.citations),
      ];
      let ttRuleHitsOnChart = 0;
      const silo = bundle.activeSheet.silo;

      for (const cite of allCitations) {
        expect(cite.sourceVi, `${tc.label} citation source`).not.toMatch(MD_LEAK_RE);
        if (silo === 'toan-thu') {
          expect(cite.sourceVi, `${tc.label} Tân Biên leak in toan-thu`).not.toMatch(/Tân Biên/i);
        }
        if (cite.kind === 'kb_rule') {
          expect(typeof cite.rarityPct, `${tc.label} rarityPct`).toBe('number');
          expect(cite.rarityPct!, `${tc.label} rarityPct > 0`).toBeGreaterThan(0);
          expect(cite.rarityPct!, `${tc.label} rarityPct <= 100`).toBeLessThanOrEqual(100);

          const matchedRule = kbByPrefix60.get(cite.quoteVi.slice(0, 60));
          expect(matchedRule, `${tc.label} KB prefix lookup failed: ${cite.quoteVi}`).toBeDefined();
          if (silo === 'toan-thu') {
            expect(matchedRule!.silo, `${tc.label} nam-phai leak ${matchedRule!.id}`).not.toBe('nam-phai');
            if (matchedRule!.id.startsWith('VM-TT-')) {
              ttRuleHitsOnChart += 1;
              const num = Number(matchedRule!.id.slice(6));
              if (num >= 51 && num <= 218) totalNewQ2Citations += 1;
            }
          } else {
            expect(matchedRule!.silo, `${tc.label} toan-thu leak ${matchedRule!.id}`).not.toBe('toan-thu');
          }
        }
      }

      const domainItems = bundle.domainSections.flatMap((s) => s.items);
      if (silo === 'toan-thu') {
        expect(domainItems.some((item) => item.silo === 'nam-phai'), `${tc.label} domainSections nam-phai leak`).toBe(false);
        expect(domainItems.some((item) => item.silo === 'toan-thu' && /^KBR-TT-/.test(item.nodeId)), `${tc.label} domainSections toan-thu presence`).toBe(true);
        expect(ttRuleHitsOnChart, `${tc.label} VM-TT-* citation count`).toBeGreaterThanOrEqual(1);
      } else {
        expect(domainItems.some((item) => item.silo === 'toan-thu'), `${tc.label} domainSections toan-thu leak`).toBe(false);
      }
    }

    expect(maxGzipBytes).toBeLessThanOrEqual(13_600);
    expect(totalNewQ2Citations).toBeGreaterThanOrEqual(1);
  });

  it('emits 10-decade (100-year) daiHanRoadmap and accurate Chapter 6 nextDh for elders (no backward-in-time nextDh) and infants (1st Đại Vận)', async () => {
    // Elder (age 112 > 10th Đại Vận): NO backward-in-time nextDh in Chapter 6
    const elderRes = await chartBundleRoute.fetch(
      makeBundleRequest({ year: 1915, month: 5, day: 10, targetYear: 2026 }),
    );
    expect(elderRes.status).toBe(200);
    const elderBundle = (await elderRes.json()) as { expertReport: ExpertReportViewModel };
    expect(elderBundle.expertReport.daiHanRoadmap).toHaveLength(10);
    expect(elderBundle.expertReport.headline.activeDaiHanSummaryVi).toContain('hậu vận');
    expect(elderBundle.expertReport.headline.activeDaiHanSummaryVi).not.toContain('đầu đời');
    const elderCh6 = elderBundle.expertReport.chapters[5]!;
    expect(elderCh6.layer1Practical.bottomLineVi).not.toContain('Đại hạn kế tiếp');
    expect(elderCh6.layer1Practical.paragraphsVi[1]).not.toContain('Chuẩn bị bước sang đại hạn');

    // Infant (age 2 < cucNumber): nextDh MUST point to 1st Đại Vận (daiHanRoadmap[0]), NOT 2nd
    const infantRes = await chartBundleRoute.fetch(
      makeBundleRequest({ year: 2025, month: 5, day: 10, targetYear: 2026 }),
    );
    expect(infantRes.status).toBe(200);
    const infantBundle = (await infantRes.json()) as { expertReport: ExpertReportViewModel };
    const firstDh = infantBundle.expertReport.daiHanRoadmap[0]!;
    const secondDh = infantBundle.expertReport.daiHanRoadmap[1]!;
    const infantCh6 = infantBundle.expertReport.chapters[5]!;
    expect(infantBundle.expertReport.headline.activeDaiHanSummaryVi).toContain('đồng hạn đầu đời');
    expect(infantCh6.layer1Practical.bottomLineVi).toContain(
      `Đại hạn kế tiếp (${firstDh.startAge}–${firstDh.endAge} tuổi, cung ${firstDh.palaceName})`,
    );
    expect(infantCh6.layer1Practical.bottomLineVi).not.toContain(
      `${secondDh.startAge}–${secondDh.endAge} tuổi`,
    );
    expect(infantCh6.layer1Practical.paragraphsVi[1]).toContain(
      `${firstDh.startAge}–${firstDh.endAge} tuổi (${firstDh.startYear}–${firstDh.endYear})`,
    );
  });

  it('synthesizes cross-palace causality, active Đại Vận + annual shift, and twin-chart framing across all 6 chapters', async () => {
    const res = await chartBundleRoute.fetch(
      makeBundleRequest({
        year: 1968,
        month: 3,
        day: 11,
        hour: 0,
        minute: 30,
        gender: 'male',
        birthLocation: 'Sài Gòn',
        currentLocation: 'Sài Gòn',
        activeSilo: 'nam-phai',
        careerCategory: 'finance_business',
        targetYear: 2026,
      }),
    );
    expect(res.status).toBe(200);
    const bundle = (await res.json()) as { expertReport: ExpertReportViewModel };
    const report = bundle.expertReport;
    const activeDh = report.daiHanRoadmap.find((d) => d.isCurrent)!;
    expect(activeDh).toBeDefined();

    // Ch1 has honest twin-chart framing & cross-palace causality
    const ch1Text = report.chapters[0]!.layer1Practical.paragraphsVi.join(' ');
    expect(ch1Text).toMatch(/sinh đôi cùng giờ/);
    expect(ch1Text).toMatch(/đối cung|tam hợp/i);

    // Every major chapter (Ch1..Ch6) anchors to active Đại Hạn years & 2026 score
    for (const ch of report.chapters) {
      const text = `${ch.layer1Practical.bottomLineVi} ${ch.layer1Practical.paragraphsVi.join(' ')}`;
      expect(text, `${ch.id} active Đại Hạn years`).toContain(`${activeDh.startAge}–${activeDh.endAge} tuổi`);
      expect(text, `${ch.id} targetYear`).toContain('2026');
    }

    // Ch1..Ch5 explicitly carry cross-palace causality & accurate VCD opposite reporting
    for (const ch of report.chapters.slice(0, 5)) {
      const p1 = ch.layer1Practical.paragraphsVi[0]!;
      expect(p1, `${ch.id} P1 cross-palace`).toMatch(/đối cung|tam hợp/i);
    }
    expect(report.chapters[2]!.layer1Practical.paragraphsVi[0]).toContain(
      'đối cung Phúc Đức (Tỵ) Vô Chính Diệu',
    );
  });

  it('differentiates career & cashflow guidance by careerCategory while keeping natal 12-palace /100 scores identical', async () => {
    const [resTech, resLaw] = await Promise.all([
      chartBundleRoute.fetch(makeBundleRequest({ careerCategory: 'engineering_tech' })),
      chartBundleRoute.fetch(makeBundleRequest({ careerCategory: 'law_governance' })),
    ]);
    expect(resTech.status).toBe(200);
    expect(resLaw.status).toBe(200);
    const bTech = (await resTech.json()) as { expertReport: ExpertReportViewModel };
    const bLaw = (await resLaw.json()) as { expertReport: ExpertReportViewModel };

    expect(bTech.expertReport.palaceScores.map((p) => p.score)).toEqual(
      bLaw.expertReport.palaceScores.map((p) => p.score),
    );
    const techCh2 = bTech.expertReport.chapters[1]!.layer1Practical.paragraphsVi.join(' ');
    const lawCh2 = bLaw.expertReport.chapters[1]!.layer1Practical.paragraphsVi.join(' ');
    const techCh3 = bTech.expertReport.chapters[2]!.layer1Practical.paragraphsVi.join(' ');
    const lawCh3 = bLaw.expertReport.chapters[2]!.layer1Practical.paragraphsVi.join(' ');
    expect(techCh2).toContain('Kỹ thuật · Công nghệ');
    expect(lawCh2).toContain('Quản trị · Pháp chế');
    expect(techCh2).not.toBe(lawCh2);
    expect(techCh3).not.toBe(lawCh3);
  });

  it('produces true Bắc Phái Phi Tinh Lộc–Kỵ, Lai Nhân Cung & Lưu Nguyệt triggers within <= 14 KB gzip and zero CS jargon leaks', async () => {
    const [resBp, resNp] = await Promise.all([
      chartBundleRoute.fetch(
        makeBundleRequest({
          year: 2004,
          month: 10,
          day: 7,
          hour: 20,
          minute: 40,
          gender: 'female',
          birthLocation: 'Huế',
          currentLocation: 'Huế',
          activeSilo: 'bac-phai-phi-tinh',
          careerCategory: 'law_governance',
          targetYear: 2026,
        }),
      ),
      chartBundleRoute.fetch(
        makeBundleRequest({
          year: 2004,
          month: 10,
          day: 7,
          hour: 20,
          minute: 40,
          gender: 'female',
          birthLocation: 'Huế',
          currentLocation: 'Huế',
          activeSilo: 'nam-phai',
          careerCategory: 'law_governance',
          targetYear: 2026,
        }),
      ),
    ]);
    expect(resBp.status).toBe(200);
    expect(resNp.status).toBe(200);
    const bBp = (await resBp.json()) as { expertReport: ExpertReportViewModel };
    const bNp = (await resNp.json()) as { expertReport: ExpertReportViewModel };

    const repBp = bBp.expertReport;
    const serializedBp = JSON.stringify(repBp);
    const rawBytes = Buffer.byteLength(serializedBp, 'utf8');
    const gzipBytes = gzipSync(Buffer.from(serializedBp, 'utf8')).byteLength;
    expect(rawBytes).toBeLessThanOrEqual(60 * 1024);
    expect(gzipBytes).toBeLessThanOrEqual(14 * 1024);

    // True Bắc Phái signals distinct from Nam Phái
    expect(repBp.headline.oneMinuteVerdictVi).toContain('Lai Nhân Cung');
    expect(repBp.chapters[0]!.layer1Practical.paragraphsVi[0]).toContain('Lai Nhân Cung');
    expect(repBp.chapters[2]!.layer1Practical.paragraphsVi[0]).toMatch(/phi .+ Hóa Lộc|Tự Hóa Lộc/i);
    expect(repBp.chapters[2]!.layer1Practical.paragraphsVi[0]).toMatch(/phi .+ Hóa Kỵ|Tự Hóa Kỵ/i);
    expect(repBp.chapters[5]!.layer1Practical.paragraphsVi[2]).toContain('Lưu Nguyệt');
    expect(repBp.chapters[2]!.layer1Practical.paragraphsVi[0]).not.toBe(
      bNp.expertReport.chapters[2]!.layer1Practical.paragraphsVi[0],
    );

    // Zero Tân Biên or .md: or CS jargon leaks across all 3 silos
    const repNp = bNp.expertReport;
    for (const [label, r] of [
      ['bac-phai', repBp],
      ['nam-phai', repNp],
    ] as const) {
      const proseOnly = [
        r.headline.archetypeTitleVi,
        r.headline.oneMinuteVerdictVi,
        r.headline.cucMenhPlainVi,
        r.headline.activeDaiHanSummaryVi,
        ...r.sixAspects.map((a) => `${a.plainProseVi} ${a.keyTakeawayVi}`),
        ...r.chapters.flatMap((c) => [
          c.layer1Practical.bottomLineVi,
          ...c.layer1Practical.paragraphsVi,
          ...c.layer1Practical.doListVi,
          ...c.layer1Practical.dontListVi,
        ]),
      ].join('\n');
      expect(proseOnly, `${label} jargon`).not.toMatch(
        /\b(annualDelta|annualScore|scoreBps|branchIndex|heuristic|pipeline|silo|API|JSON)\b|\.md(?::\d+)?\b|zh_[a-z0-9_]+|\bVM-/i,
      );
      if (label === 'bac-phai') {
        const cites = [
          ...r.chapters.flatMap((c) => c.layer2Evidence.classicalCitations.map((x) => x.sourceVi)),
          ...r.sixAspects.flatMap((a) => a.citations.map((x) => x.sourceVi)),
        ].join(' ');
        expect(cites).not.toMatch(/Tân Biên/i);
      }
    }
  });

  it('uses plain everyday Vietnamese without finance jargon and blends dual major stars naturally', async () => {
    const OPAQUE_FINANCE_RE =
      /khóa trước phần tích sản|quy tắc cắt lỗ|quỹ dự phòng cứng|bắt buộc khóa|khóa lợi nhuận/i;

    const samples = [
      { label: 'DEMO_NP', overrides: { activeSilo: 'nam-phai', careerCategory: 'finance_business' } },
      { label: 'DEMO_TT', overrides: { activeSilo: 'toan-thu', careerCategory: 'engineering_tech' } },
      {
        label: '1994_DUAL',
        overrides: {
          year: 1994,
          month: 5,
          day: 22,
          hour: 14,
          minute: 5,
          gender: 'male',
          birthLocation: 'Đà Nẵng',
          activeSilo: 'nam-phai',
        },
      },
      {
        label: '1988_DUAL',
        overrides: {
          year: 1988,
          month: 7,
          day: 9,
          hour: 10,
          minute: 10,
          gender: 'female',
          birthLocation: 'Hà Nội',
          activeSilo: 'nam-phai',
        },
      },
    ];

    let verifiedDualBlend = false;

    for (const s of samples) {
      const res = await chartBundleRoute.fetch(makeBundleRequest(s.overrides));
      expect(res.status, s.label).toBe(200);
      const bundle = (await res.json()) as {
        activeSheet: {
          palacesByBranch: Array<{
            palaceName: string;
            majorStars: Array<{ name: string }>;
            borrowedMajorStars: Array<{ name: string }>;
          }>;
        };
        expertReport: ExpertReportViewModel;
      };
      const report = bundle.expertReport;
      expect(JSON.stringify(report), s.label).not.toMatch(OPAQUE_FINANCE_RE);

      const mainProseText = [
        ...report.sixAspects.map((a) => a.plainProseVi),
        ...report.chapters.flatMap((c) => c.layer1Practical.paragraphsVi),
      ].join('\n');
      expect(mainProseText, `${s.label} opaque star dump`).not.toMatch(
        /xung chiếu;\s*tam hợp|điểm, lên\s*\d+\/100|Bản cung vướng/i,
      );

      const taiPalace = bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Tài Bạch');
      const taiMajors = taiPalace
        ? taiPalace.majorStars.length > 0
          ? taiPalace.majorStars
          : taiPalace.borrowedMajorStars
        : [];
      if (taiMajors.length >= 2) {
        const secondName = taiMajors[1]!.name;
        const moneyAspect = report.sixAspects.find((a) => a.id === 'money-habit')!;
        expect(moneyAspect.plainProseVi, `${s.label} money-habit dual blend`).toMatch(
          new RegExp(`(kết hợp thêm nét|bù lại có ${secondName}).*${secondName}|bù lại có ${secondName}`),
        );
        verifiedDualBlend = true;
      }

      const menhPalace = bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Mệnh');
      const menhMajors = menhPalace
        ? menhPalace.majorStars.length > 0
          ? menhPalace.majorStars
          : menhPalace.borrowedMajorStars
        : [];
      if (menhMajors.length >= 2) {
        const secondName = menhMajors[1]!.name;
        const outerAspect = report.sixAspects.find((a) => a.id === 'outer-self')!;
        expect(outerAspect.plainProseVi, `${s.label} outer-self dual blend`).toContain(
          `pha thêm nét`,
        );
        expect(outerAspect.plainProseVi, `${s.label} outer-self second star`).toContain(secondName);
        verifiedDualBlend = true;
      }
    }

    expect(verifiedDualBlend).toBe(true);
  });
});
