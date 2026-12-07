import { normalizeBirthTemporal } from '@sovana/geo-time';
import { compileChartIR } from '@sovana/kernel';
import { evaluateHopBan } from '../src/index.js';
import { describe, expect, it } from 'vitest';

describe('evaluateHopBan — Deterministic 3-Mode Synastry (Hôn nhân, Hợp tác & Cha mẹ – Con cái)', () => {
  it('evaluates 5-pillar synastry across all 3 modes, cross-chart Phi Hóa (8 flights), Bát Tự complementarity & Đại Hạn sync deterministically', () => {
    const tempA = normalizeBirthTemporal({
      year: 1994,
      month: 6,
      day: 18,
      hour: 9,
      minute: 30,
      location: 'Hà Nội',
      calendarMode: 'VN_HISTORICAL',
    });
    const tempB = normalizeBirthTemporal({
      year: 1997,
      month: 10,
      day: 12,
      hour: 14,
      minute: 15,
      location: 'Đà Nẵng',
      calendarMode: 'VN_HISTORICAL',
    });

    const chartA = compileChartIR({ temporal: tempA, gender: 'male', targetYear: 2026 });
    const chartB = compileChartIR({ temporal: tempB, gender: 'female', targetYear: 2026 });

    const rep1 = evaluateHopBan(chartA, chartB, {
      silo: 'nam-phai',
      targetYear: 2026,
      labelA: 'Nguyễn Minh Quân',
      labelB: 'Trần Thu Hà',
    });
    const rep2 = evaluateHopBan(chartA, chartB, {
      silo: 'nam-phai',
      targetYear: 2026,
      labelA: 'Nguyễn Minh Quân',
      labelB: 'Trần Thu Hà',
    });

    expect(rep1).toEqual(rep2);
    expect(rep1.crossPhiHoaFlights).toHaveLength(8);
    expect(rep1.crossPhiHoaFlights.filter((f) => f.direction === 'A_TO_B')).toHaveLength(4);
    expect(rep1.crossPhiHoaFlights.filter((f) => f.direction === 'B_TO_A')).toHaveLength(4);
    expect(Array.isArray(rep1.personA.phuMauMajorStars)).toBe(true);
    expect(Array.isArray(rep1.personA.tuTucMajorStars)).toBe(true);
    expect(Array.isArray(rep1.personB.phuMauMajorStars)).toBe(true);
    expect(Array.isArray(rep1.personB.tuTucMajorStars)).toBe(true);

    for (const modeEval of [rep1.honNhan, rep1.hopTac, rep1.chaMeConCai]) {
      expect(modeEval.pillars).toHaveLength(5);
      expect(modeEval.totalScore).toBeGreaterThanOrEqual(15);
      expect(modeEval.totalScore).toBeLessThanOrEqual(99);
      expect(modeEval.starRating).toBeGreaterThanOrEqual(1);
      expect(modeEval.starRating).toBeLessThanOrEqual(5);
      expect(modeEval.actionableAdviceVi.length).toBeGreaterThanOrEqual(3);
      expect(modeEval.headlineVi.length).toBeGreaterThan(10);
      expect(modeEval.bestTimingHintVi.length).toBeGreaterThan(10);
    }

    expect(rep1.chaMeConCai.mode).toBe('CHA_ME_CON_CAI');
    expect(rep1.chaMeConCai.modeLabelVi).toContain('Cha Mẹ – Con Cái');
    expect(rep1.chaMeConCai.pillars[1]!.titleVi).toContain('Phụ Mẫu – Tử Tức');

    const rawStr = JSON.stringify(rep1);
    expect(rawStr).not.toContain('ni_quote');
    expect(rawStr).not.toMatch(/#\d+/);
    expect(/[\u4E00-\u9FFF\uAC00-\uD7AF]/u.test(rawStr)).toBe(false);
  });

  it('handles parent-child generational age gaps, identical charts, and strict option validation', () => {
    const parentTemp = normalizeBirthTemporal({
      year: 1978,
      month: 5,
      day: 20,
      hour: 8,
      minute: 15,
      location: 'Hà Nội',
      calendarMode: 'VN_HISTORICAL',
    });
    const childTemp = normalizeBirthTemporal({
      year: 2006,
      month: 8,
      day: 31,
      hour: 1,
      minute: 45,
      location: 'Thái Bình',
      calendarMode: 'VN_HISTORICAL',
    });

    const parentChart = compileChartIR({ temporal: parentTemp, gender: 'male', targetYear: 2026 });
    const childChart = compileChartIR({ temporal: childTemp, gender: 'female', targetYear: 2026 });

    const famRep = evaluateHopBan(parentChart, childChart, {
      silo: 'toan-thu',
      targetYear: 2026,
      labelA: 'Phụ Huynh',
      labelB: 'Con',
    });
    expect(famRep.chaMeConCai.totalScore).toBeGreaterThanOrEqual(15);
    expect(famRep.chaMeConCai.totalScore).toBeLessThanOrEqual(99);
    expect(famRep.chaMeConCai.pillars).toHaveLength(5);

    const sameRep = evaluateHopBan(parentChart, parentChart, { silo: 'nam-phai', targetYear: 2026 });
    expect(sameRep.chaMeConCai.totalScore).toBeGreaterThanOrEqual(15);
    expect(sameRep.chaMeConCai.totalScore).toBeLessThanOrEqual(99);

    expect(() =>
      evaluateHopBan(parentChart, childChart, { silo: 'invalid-silo' as unknown as 'nam-phai' }),
    ).toThrow(RangeError);
    expect(() =>
      evaluateHopBan(parentChart, childChart, { targetYear: 2026.5 }),
    ).toThrow(RangeError);
  });
});
