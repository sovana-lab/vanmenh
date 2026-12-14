import { expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { castLiuyaoChart, compileChartIR } from 'sovana-kernel';
import { evaluateRulesDAG, type RuleIR } from 'sovana-solver';
import { ensureServerDataReady, getKbRules } from '../../api/_lib/data.js';

const quiet = [7, 7, 8, 7, 8, 7];
const fixtures = [
  { name: 'tĩnh không sinh trợ', day: 11, dayBranch: 11, lines: quiet, moving: false, result: 'NGUYET_PHA_BROKEN' },
  { name: 'chính hào bị phá động', day: 11, dayBranch: 11, lines: [7, 7, 8, 9, 8, 7], moving: true, result: 'NGUYET_PHA_RESCUED' },
  { name: 'hào khác động sinh trợ', day: 11, dayBranch: 11, lines: [7, 7, 6, 7, 8, 7], moving: false, result: 'NGUYET_PHA_RESCUED' },
  { name: 'Nhật thần cùng hành', day: 8, dayBranch: 8, lines: quiet, moving: false, result: 'NGUYET_PHA_RESCUED' },
] as const;

it('keeps Nguyệt Phá separate from its broken/rescued grading on the same hào Thế', async () => {
  await ensureServerDataReady();
  const phase = getKbRules().find(rule => rule.id === 'VM-LY-012')!;
  expect(phase.when).toEqual({ op: 'liuyao_state_flag', flag: 'theNguyetPha' });
  const rules: RuleIR[] = [phase, ...(['NGUYET_PHA_BROKEN', 'NGUYET_PHA_RESCUED'] as const).map(diagnostic => ({
    ...phase,
    id: diagnostic,
    when: { op: 'liuyao_line_diagnostic', target: 'THE', diagnostic } as const,
  }))];

  for (const fixture of fixtures) {
    const temporal = normalizeBirthTemporal({
      year: 1990, month: 3, day: fixture.day, hour: 9, minute: 0,
      location: 'Hà Nội', ianaTimeZone: 'Asia/Ho_Chi_Minh',
    });
    const chart = compileChartIR({ temporal, gender: 'female' });
    const liuyao = castLiuyaoChart(temporal, [...fixture.lines], 'manual-lines', 'Tử Tôn');
    expect(liuyao.monthBranchIndex, fixture.name).toBe(3);
    expect(liuyao.nhatThanBranch, fixture.name).toBe(fixture.dayBranch);
    expect(liuyao.lines.find(line => line.isThe), fixture.name).toMatchObject({
      branchIndex: 9, lineNumber: 4, isMoving: fixture.moving,
      isNguyetPha: true, nguyetPhaStatus: fixture.result,
    });
    const nodes = evaluateRulesDAG({ ...chart, liuyao }, rules).nodes.map(node => node.nodeId);
    expect(nodes.sort(), fixture.name).toEqual([phase.id, fixture.result].sort());
  }
});
