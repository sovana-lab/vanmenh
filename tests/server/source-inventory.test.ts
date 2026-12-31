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

it('leaves the seven KB-05 variants disputed and the three partial matches neutral', async () => {
  await ensureServerDataReady();
  const map = new Map(getKbRules().map(rule => [rule.id, rule]));
  for (const id of ['VM-CC-091','VM-CC-092','VM-TT-014','VM-TT-028','VM-TT-031','VM-TT-032','VM-TT-035']) {
    expect(map.get(id)?.classicalStatus).toBe('disputed');
  }
  for (const id of ['VM-CC-036','VM-CC-042','VM-CC-064']) {
    const rule = map.get(id)!;
    expect(rule.polarity).toBe('TRUNG');
    expect(rule.classicalStatus).toBe('editorial_synthesis');
    expect(rule.hanziOriginal).toBeUndefined();
  }
  expect(map.get('VM-CC-036')?.classicalSource).toContain('10.29');
  expect(map.get('VM-CC-042')?.classicalSource).toContain('2345');
  expect(map.get('VM-CC-064')?.claimVi).toContain('chưa đủ xác nhận');
});

it('does not carry the Vô Chính Diệu inference from Mệnh into the KB-03 and KB-04 palaces', async () => {
  await ensureServerDataReady();
  const effective = new Map(getKbRules().map(rule => [rule.id, rule]));
  const compiled = new Map(VANMENH_RULES.map(rule => [rule.id, rule]));
  for (const [base, palace] of [
    [341, 'Phu Thê'], [343, 'Tử Tức'], [345, 'Tài Bạch'], [347, 'Tật Ách'], [349, 'Thiên Di'],
    [351, 'Nô Bộc'], [353, 'Quan Lộc'], [355, 'Điền Trạch'], [357, 'Phúc Đức'], [359, 'Phụ Mẫu'],
  ] as const) {
    for (const offset of [0, 1]) {
      const rule = effective.get('VM-CT-' + (base + offset))!;
      expect(rule.classicalSource).toContain('Toàn Thư mục ' + palace);
      expect(rule.claimVi).toContain('Cung ' + palace + ' không có chính tinh tọa thủ');
      expect(rule.claimVi).toContain(offset ? 'có Tuần Trung hoặc Triệt Lộ tại cung' : 'không có Tuần Trung hoặc Triệt Lộ tại cung');
      expect(rule.polarity).toBe('TRUNG');
      expect(rule.when).toEqual(compiled.get(rule.id)!.when);
    }
  }
  expect(compiled.get('VM-CT-343')!.claimVi).toContain('bản cung không có sao');
  expect(compiled.get('VM-CT-348')!.claimVi).toContain('không xác định bệnh');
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
      expect(rule.claimVi).toContain('tại Tật Ách ở thế');
      expect(compiled.get(rule.id)!.claimVi).toContain('không thể dùng để xác định bệnh');
    }
    if (n >= 337) {
      expect(rule.claimVi).toContain(n % 2 ? 'không có chính tinh tọa thủ và không có Tuần Trung hoặc Triệt Lộ tại cung' : 'không có chính tinh tọa thủ và có Tuần Trung hoặc Triệt Lộ tại cung');
      expect(rule.classicalSource).toContain('Mệnh và tam phương');
    }
  }
  expect(compiled.get('VM-CT-153')!.claimVi).toContain('không luận chung cả nhóm độ sáng');
  expect(compiled.get('VM-CT-302')!.claimVi).toContain('không xác lập nhận định');
  expect(compiled.get('VM-CT-313')!.actionableAdviceVi).toContain('Không dùng riêng dấu hiệu');
});
