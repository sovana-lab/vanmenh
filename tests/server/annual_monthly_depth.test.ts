import { beforeAll, describe, expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { compileChartIR } from 'sovana-kernel';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import {
  computeAnnualTransitSummary,
  computeExpertPalaceScores,
  computeMonthlyFortuneWave,
} from '../../api/_lib/expertScoring.js';
import { validateBirthInput } from '../../api/_lib/validation.js';

describe('Annual & Monthly Transit Depth (Workstream 3a)', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  it('produces deterministic 12-month wave with 2-tier plainSummaryVi and expertDetailVi', () => {
    const temporal = normalizeBirthTemporal({
      year: 1995,
      month: 11,
      day: 3,
      hour: 8,
      minute: 50,
      location: 'TP. Hồ Chí Minh',
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
    });
    const chart = compileChartIR({ temporal, gender: 'female', targetYear: 2026 });
    const scores = computeExpertPalaceScores(chart.ziweiNamPhai);

    const wave1 = computeMonthlyFortuneWave(chart.ziweiNamPhai, temporal, scores, 2026);
    const wave2 = computeMonthlyFortuneWave(chart.ziweiNamPhai, temporal, scores, 2026);

    expect(wave1).toEqual(wave2);
    expect(wave1).toHaveLength(12);
    expect(wave1.some((m) => m.tag === 'DINH_LOC')).toBe(true);
    expect(wave1.some((m) => m.tag === 'DAY_HAN')).toBe(true);

    for (const m of wave1) {
      expect(m.score).toBeGreaterThanOrEqual(30);
      expect(m.score).toBeLessThanOrEqual(96);
      expect(m.plainSummaryVi.length).toBeGreaterThan(20);
      expect(m.expertDetailVi.length).toBeGreaterThan(25);
      // Plain summary must stay everyday Vietnamese without raw Sino-Vietnamese abbreviations
      expect(m.plainSummaryVi).not.toMatch(/L\.Nguyệt|L\.Niên|Miếu|Hãm|ĐH\s/);
      // Expert detail must include palace and major star / Vô Chính Diệu grounding
      expect(m.expertDetailVi).toContain(`Cung ${m.palaceName}`);
      expect(m.expertDetailVi).toMatch(/Chính tinh:|Vô Chính Diệu/);
    }
  });

  it('computes annualTransitSummary with Lưu Niên, Tiểu Hạn, 4 Lưu Niên Tứ Hóa, 2 brightest and 2 defensive months', () => {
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
    const wave = computeMonthlyFortuneWave(chart.ziweiNamPhai, temporal, scores, 2026);
    const annual = computeAnnualTransitSummary(chart.ziweiNamPhai, temporal, scores, wave, 2026);

    expect(annual.targetYear).toBe(2026);
    expect(annual.yearCanChiVi.length).toBeGreaterThan(3);
    expect(annual.luuNienPalaceName.length).toBeGreaterThan(0);
    expect(annual.tieuHanPalaceName.length).toBeGreaterThan(0);
    expect(annual.luuNienSihua).toHaveLength(4);
    expect(annual.luuNienSihua.map((x) => x.transform)).toEqual(
      expect.arrayContaining(['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ']),
    );
    expect(annual.brightestMonths).toHaveLength(2);
    expect(annual.defensiveMonths).toHaveLength(2);

    const brightSet = new Set(annual.brightestMonths.map((m) => m.lunarMonth));
    for (const def of annual.defensiveMonths) {
      expect(brightSet.has(def.lunarMonth)).toBe(false);
    }

    expect(annual.plainSummaryVi).toContain('2026');
    expect(annual.expertSummaryVi).toContain('Lưu Niên 2026');
    expect(annual.expertSummaryVi).toContain('Tiểu Hạn');
    expect(annual.expertSummaryVi).toContain('Tứ Hóa Lưu Niên');
  });

  it('exposes annualTransitSummary and enriched monthlyWave in computeServerChartBundle', () => {
    const check = validateBirthInput({
      gender: 'male',
      year: 1990,
      month: 5,
      day: 12,
      hour: 14,
      minute: 30,
      birthLocation: 'Hà Nội',
      activeSilo: 'nam-phai',
      targetYear: 2026,
    });
    expect(check.ok).toBe(true);
    if (!check.ok) return;

    const res = computeServerChartBundle({
      birthInput: check.data,
      customCoinLines: null,
      inquiryNowMs: Date.UTC(2026, 4, 15, 5, 0, 0),
      rectAnswers: [],
      rectStatus: null,
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    const bundle = res.bundle as {
      expertReport?: {
        monthlyWave: Array<{ plainSummaryVi?: string; expertDetailVi?: string }>;
        annualTransitSummary?: {
          targetYear: number;
          luuNienSihua: unknown[];
          brightestMonths: unknown[];
          defensiveMonths: unknown[];
          plainSummaryVi: string;
          expertSummaryVi: string;
        };
      };
    };

    expect(bundle.expertReport).toBeDefined();
    expect(bundle.expertReport!.monthlyWave).toHaveLength(12);
    for (const m of bundle.expertReport!.monthlyWave) {
      expect(typeof m.plainSummaryVi).toBe('string');
      expect(m.plainSummaryVi!.length).toBeGreaterThan(15);
      expect(typeof m.expertDetailVi).toBe('string');
      expect(m.expertDetailVi!.length).toBeGreaterThan(20);
    }

    const ats = bundle.expertReport!.annualTransitSummary;
    expect(ats).toBeDefined();
    expect(ats!.targetYear).toBe(2026);
    expect(ats!.luuNienSihua).toHaveLength(4);
    expect(ats!.brightestMonths).toHaveLength(2);
    expect(ats!.defensiveMonths).toHaveLength(2);
    expect(ats!.plainSummaryVi.length).toBeGreaterThan(20);
    expect(ats!.expertSummaryVi.length).toBeGreaterThan(30);
  });
});
