import { expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { compileChartIR } from 'sovana-kernel';
import { evaluateRulesDAG } from 'sovana-solver';
import { evaluateChartRules } from '../../api/_lib/chartRules.js';
import { getKbRules, getInvariantNonZiweiKbRules } from '../../api/_lib/data.js';

it('preserves every node, source, filter and conflict across both catalogs', () => {
  for (const year of [1980, 1993, 2006]) {
    const temporal = normalizeBirthTemporal({ year, month: 8, day: 31, hour: year % 24,
      minute: 45, location: 'Thái Bình', calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep', lateZiPolicy: 'next-day' });
    const chart = compileChartIR({ temporal, gender: year % 2 ? 'female' : 'male', targetYear: 2026 });
    const filter = { careerCategory: year === 1993 ? 'finance_business' : 'general' };
    for (const invariant of [true, false]) {
      const full = evaluateRulesDAG(chart, invariant ? getInvariantNonZiweiKbRules() : getKbRules(), filter);
      expect(evaluateChartRules(chart, filter, invariant)).toStrictEqual(full);
    }
  }
});
