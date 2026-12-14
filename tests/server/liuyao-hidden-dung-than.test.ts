import { expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { castLiuyaoChart, compileChartIR } from 'sovana-kernel';
import { evaluateRulesDAG } from 'sovana-solver';
import { ensureServerDataReady, getKbRules } from '../../api/_lib/data.js';

it('does not apply a visible Phi-line diagnostic to a hidden Dụng Thần in the same slot', async () => {
  await ensureServerDataReady();
  const rules = new Map(getKbRules().map(rule => [rule.id, rule]));
  for (const suffix of ['066', '068', '069', '070', '073', '074', '076', '077']) {
    expect(rules.get('VM-LY-' + suffix)?.when, suffix).toEqual({
      op: 'and',
      args: [
        { op: 'liuyao_dung_than_status', source: 'HEXAGRAM_LINE' },
        expect.objectContaining({ op: 'liuyao_line_diagnostic', target: 'DUNG_THAN' }),
      ],
    });
  }

  const rule = rules.get('VM-LY-069')!;
  if (rule.when.op !== 'and') throw new Error('Expected guarded diagnostic predicate');
  const temporal = normalizeBirthTemporal({
    year: 1990, month: 1, day: 20, hour: 9, minute: 0,
    location: 'Hà Nội', ianaTimeZone: 'Asia/Ho_Chi_Minh',
  });
  const chart = compileChartIR({ temporal, gender: 'female' });
  const hidden = castLiuyaoChart(temporal, [8, 8, 8, 7, 7, 7], 'manual-lines', 'Tử Tôn');
  expect(hidden.dungThanAnalysis).toMatchObject({
    dungThanSource: 'PHUC_THAN', primaryDungThanLine: 1, dungThanRelativeVi: 'Tử Tôn',
  });
  const unguarded = { ...rule, when: rule.when.args[1]! };
  expect(evaluateRulesDAG({ ...chart, liuyao: hidden }, [unguarded]).nodes)
    .toContainEqual(expect.objectContaining({ nodeId: rule.id }));
  expect(evaluateRulesDAG({ ...chart, liuyao: hidden }, [rule]).nodes).toHaveLength(0);

  const visible = castLiuyaoChart(temporal, [8, 8, 8, 7, 8, 8], 'manual-lines', 'Thê Tài');
  expect(visible.dungThanAnalysis?.dungThanSource).toBe('HEXAGRAM_LINE');
  expect(evaluateRulesDAG({ ...chart, liuyao: visible }, [rule]).nodes)
    .toContainEqual(expect.objectContaining({ nodeId: rule.id }));
});
