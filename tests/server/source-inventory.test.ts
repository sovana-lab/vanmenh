import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, it } from 'vitest';
import { VANMENH_RULES } from '@vanmenh/kb';
import { ensureServerDataReady, getKbRules } from '../../api/_lib/data.js';

it('accounts for historically unresolved records after API adjustments', async () => {
  const csv = readFileSync(resolve('kb/source-review.csv'), 'utf8');
  const unresolved = new Set(csv.split(/\r?\n/)
    .filter(line => line.includes('Chưa có đoạn gốc xác nhận lời diễn giải'))
    .map(line => line.split(',')[0]!));
  expect(unresolved.size).toBe(172);
  await ensureServerDataReady();
  const catalog = new Map(getKbRules().map(rule => [rule.id, rule]));
  const original = VANMENH_RULES.filter(rule => unresolved.has(rule.id));
  expect(original).toHaveLength(172);
  const unchanged = original.filter(rule => catalog.get(rule.id)?.claimVi === rule.claimVi);
  console.log('UNRESOLVED_UNCHANGED', unchanged.length,
    Object.entries(Object.groupBy(unchanged, rule => rule.id.split('-')[1]!))
      .map(([family, rules]) => family + '=' + rules!.length).join(' '));
  expect(original.every(rule => catalog.has(rule.id))).toBe(true);
});

it('keeps KB-02 attributions and Vô Chính Diệu scope bounded in effective rules', async () => {
  await ensureServerDataReady();
  const rules = new Map(getKbRules().map(rule => [rule.id, rule]));
  const compiled = new Map(VANMENH_RULES.map(rule => [rule.id, rule]));
  for (const n of [108, 153, 268, 302, 304, 313, 337, 338, 339, 340]) {
    const rule = rules.get('VM-CT-' + n)!;
    expect(rule.polarity).toBe('TRUNG');
    expect(rule.classicalStatus).toBe('editorial_synthesis');
    expect(rule.classicalSource).toBe(compiled.get(rule.id)!.classicalSource);
    if (n < 337) expect(rule.classicalSource).toContain('Tân Biên');
    if ([108, 268, 304].includes(n)) {
      expect(rule.claimVi).toContain('ở Tật Ách thuộc nhóm');
      expect(compiled.get(rule.id)!.claimVi).toContain('không thể dùng để xác định bệnh');
    }
    if (n >= 337) {
      expect(rule.claimVi).toContain(n % 2 ? 'không có chính tinh, không gặp Tuần hoặc Triệt' : 'không có chính tinh, gặp Tuần hoặc Triệt');
      expect(rule.classicalSource).toContain('Mệnh và tam phương');
    }
  }
  expect(compiled.get('VM-CT-153')!.claimVi).toContain('không luận chung cả nhóm độ sáng');
  expect(compiled.get('VM-CT-302')!.claimVi).toContain('không xác lập nhận định');
  expect(compiled.get('VM-CT-313')!.actionableAdviceVi).toContain('Không dùng riêng dấu hiệu');
});
