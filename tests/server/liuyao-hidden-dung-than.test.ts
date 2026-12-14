import { expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { castLiuyaoChart, compileChartIR } from 'sovana-kernel';
import { evaluateRulesDAG } from 'sovana-solver';
import { ensureServerDataReady, getKbRules } from '../../api/_lib/data.js';

it('resolves Dụng Thần by source before reading visible-line diagnostics', async () => {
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
  const diagnostic = rule.when.args[1]!;
  if (diagnostic.op !== 'liuyao_line_diagnostic') throw new Error('Expected line diagnostic');
  const temporal = normalizeBirthTemporal({
    year: 1990, month: 1, day: 20, hour: 9, minute: 0,
    location: 'Hà Nội', ianaTimeZone: 'Asia/Ho_Chi_Minh',
  });
  const chart = compileChartIR({ temporal, gender: 'female' });
  const hidden = castLiuyaoChart(temporal, [8, 8, 8, 7, 7, 7], 'manual-lines', 'Tử Tôn');
  expect(hidden.dungThanAnalysis).toMatchObject({
    dungThanSource: 'PHUC_THAN', primaryDungThanLine: 1, dungThanRelativeVi: 'Tử Tôn',
  });
  const phi = hidden.lines.find(line => line.lineNumber === 1)!;
  const phuc = hidden.phucThan.find(line => line.lineNumber === 1)!;
  expect(phi.nguyetPhaStatus).toBe('NGUYET_PHA_BROKEN');
  expect(phuc).toMatchObject({ missingRelativeVi: 'Tử Tôn', status: 'HUU_DUNG', phiThanBranchVi: phi.branchVi });
  expect(phuc.branchVi).not.toBe(phi.branchVi);
  const unguarded = { ...rule, when: diagnostic };
  const visiblePhiControl = { ...rule, when: { ...diagnostic, target: 'ANY' as const } };
  expect(evaluateRulesDAG({ ...chart, liuyao: hidden }, [visiblePhiControl]).nodes)
    .toContainEqual(expect.objectContaining({ nodeId: rule.id }));
  expect(evaluateRulesDAG({ ...chart, liuyao: hidden }, [unguarded]).nodes).toHaveLength(0);
  expect(evaluateRulesDAG({ ...chart, liuyao: hidden }, [rule]).nodes).toHaveLength(0);
  const hiddenStatusRule = {
    ...rule,
    when: { op: 'liuyao_dung_than_status' as const, source: 'PHUC_THAN' as const, phucStatus: 'HUU_DUNG' as const },
  };
  expect(evaluateRulesDAG({ ...chart, liuyao: hidden }, [hiddenStatusRule]).nodes)
    .toContainEqual(expect.objectContaining({ nodeId: rule.id }));

  const calendar = castLiuyaoChart(temporal, [8, 8, 8, 8, 8, 7], 'manual-lines', 'Huynh Đệ');
  expect(calendar.dungThanAnalysis).toMatchObject({ dungThanSource: 'NHAT_NGUYET', primaryDungThanLine: null });
  expect(evaluateRulesDAG({ ...chart, liuyao: calendar }, [visiblePhiControl]).nodes)
    .toContainEqual(expect.objectContaining({ nodeId: rule.id }));
  expect(evaluateRulesDAG({ ...chart, liuyao: calendar }, [unguarded]).nodes).toHaveLength(0);

  const visible = castLiuyaoChart(temporal, [8, 8, 8, 7, 8, 8], 'manual-lines', 'Thê Tài');
  expect(visible.dungThanAnalysis?.dungThanSource).toBe('HEXAGRAM_LINE');
  expect(evaluateRulesDAG({ ...chart, liuyao: visible }, [unguarded]).nodes)
    .toContainEqual(expect.objectContaining({ nodeId: rule.id }));
  expect(evaluateRulesDAG({ ...chart, liuyao: visible }, [rule]).nodes)
    .toContainEqual(expect.objectContaining({ nodeId: rule.id }));
});
