import { expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { compileChartIR } from 'sovana-kernel';
import { evaluateRulesDAG } from 'sovana-solver';
import { evaluateChartRules } from '../../api/_lib/chartRules.js';
import { getKbRules, getInvariantNonZiweiKbRules } from '../../api/_lib/data.js';

it('preserves every node, source, filter and conflict across both catalogs', () => {
  for (const year of [1980, 1993, 1994]) {
    const temporal = normalizeBirthTemporal({ year, month: 4, day: 18, hour: year % 24,
      minute: 30, location: 'Hải Phòng', calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep', lateZiPolicy: 'next-day' });
    const chart = compileChartIR({ temporal, gender: year % 2 ? 'female' : 'male', targetYear: 2026 });
    const filter = { careerCategory: year === 1993 ? 'finance_business' : 'general' };
    for (const invariant of [true, false]) {
      const full = evaluateRulesDAG(chart, invariant ? getInvariantNonZiweiKbRules() : getKbRules(), filter);
      expect(evaluateChartRules(chart, filter, invariant)).toStrictEqual(full);
    }
  }
});

it('uses Miếu at Sửu and Miếu at Mùi for Thiên Phủ in real Nam Phái charts', () => {
  const found = new Set<number>();
  for (let day = 1; day <= 28 && found.size < 2; day++) {
    const temporal = normalizeBirthTemporal({ year: 1990, month: 8, day, hour: 10,
      minute: 0, location: 'Hải Phòng', calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep', lateZiPolicy: 'next-day' });
    const sheet = compileChartIR({ temporal, gender: 'female', targetYear: 2026 }).ziweiNamPhai;
    for (const p of sheet.palaces) {
      if (![1, 7].includes(p.branchIndex)) continue;
      const star = p.majorStars.find(st => st.name === 'Thiên Phủ');
      if (!star) continue;
      // Canonical sovana@0.9.0 specs/axioms/nam-phai.json: Thiên Phủ is Miếu at Sửu (1) and Mùi (7).
      expect(star.brightness).toBe('Miếu');
      found.add(p.branchIndex);
    }
  }
  expect(found.size).toBe(2);
});
