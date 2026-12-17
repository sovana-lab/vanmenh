import { expect, it } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { castLiuyaoChart, compileChartIR } from 'sovana-kernel';
import { evaluateRulesDAG } from 'sovana-solver';
import { ensureServerDataReady, getKbRules } from '../../api/_lib/data.js';

const fixtures = [
  { name: 'bản Lục Hợp tĩnh, không có hào biến', values: [8, 8, 8, 7, 7, 7], hits: ['083'] },
  { name: 'hào biến Hỏa sinh Thổ, quẻ biến không Hợp/Xung', values: [7, 7, 7, 7, 8, 6], hits: ['044', '084'] },
  { name: 'hào biến Kim khắc Mộc, quẻ biến không Hợp/Xung', values: [8, 8, 6, 7, 7, 7], hits: ['045', '083'] },
  { name: 'bản Hợp và biến Hợp, không phải Xung hóa Hợp', values: [9, 8, 8, 6, 6, 6], hits: ['044', '045', '083', '085'] },
  { name: 'Xung hóa Hợp', values: [8, 8, 8, 6, 6, 6], hits: ['044', '084', '085', '087'] },
  { name: 'Hợp hóa Xung có Phục Ngâm', values: [7, 6, 6, 6, 6, 6], hits: ['044', '083', '086', '088', '090'] },
] as const;

it('separates moving-line Hồi Đầu from base, transformed and transition flags', async () => {
  await ensureServerDataReady();
  const rules = getKbRules().filter(rule => /^VM-LY-(044|045|08[3-9]|090)$/.test(rule.id));
  expect(rules).toHaveLength(10);
  expect(rules.filter(rule => rule.when.op === 'liuyao_state_flag').map(rule => rule.id)).toEqual(['VM-LY-044', 'VM-LY-045']);
  expect(rules.filter(rule => rule.when.op === 'liuyao_hexagram_flag')).toHaveLength(8);
  const temporal = normalizeBirthTemporal({
    year: 1990, month: 3, day: 11, hour: 9, minute: 0,
    location: 'Hà Nội', ianaTimeZone: 'Asia/Ho_Chi_Minh',
  });
  const chart = compileChartIR({ temporal, gender: 'female' });
  for (const fixture of fixtures) {
    const liuyao = castLiuyaoChart(temporal, [...fixture.values], 'manual-lines', 'Tử Tôn');
    const actual = evaluateRulesDAG({ ...chart, liuyao }, rules).nodes.map(node => node.nodeId).sort();
    expect(actual, fixture.name).toEqual(fixture.hits.map(hit => 'VM-LY-' + hit).sort());
  }
});
