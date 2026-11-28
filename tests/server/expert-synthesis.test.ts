import { gzipSync } from 'node:zlib';
import { beforeAll, describe, expect, it } from 'vitest';
import { normalizeBirthTemporal } from '@sovana/geo-time';
import { castZiweiChart, compileChartIR } from '@sovana/kernel';
import chartBundleRoute from '../../api/chart/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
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
});
