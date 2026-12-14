import { expect, it } from 'vitest';
import { ensureServerDataReady, getKbRules } from '../../api/_lib/data.js';

it('keeps the forty remaining Lục Hào quote-screen candidates explicitly editorial and unquoted', async () => {
  await ensureServerDataReady();
  const rules = new Map(getKbRules().map(rule => [rule.id, rule]));
  const selected = [33, 36, 37, 41, 55,
    ...Array.from({ length: 36 }, (_, i) => 57 + i).filter(n => n !== 62)];
  expect(selected).toHaveLength(40);
  for (const n of selected) {
    const id = `VM-LY-${String(n).padStart(3, '0')}`;
    const rule = rules.get(id)!;
    expect(rule.polarity, id).toBe('TRUNG');
    expect(rule.classicalStatus, id).toBe('editorial_synthesis');
    expect(rule.classicalSource, id).toContain('Đối chiếu một phần');
    expect(rule.hanziOriginal, id).toBeUndefined();
    expect(rule.hanViet, id).toBeUndefined();
    expect(rule.literalMeaningVi, id).toBeUndefined();
    expect(rule.classicalQuoteVi, id).toBeUndefined();
  }
  expect(rules.get('VM-LY-055')!.claimVi).toContain('hơn một hào');
  expect(rules.get('VM-LY-087')!.claimVi).toContain('trước khó sau dễ');
  expect(rules.get('VM-LY-091')!.claimVi).toContain('theo bảng ứng dụng');
});

it('limits all twelve adjacent property readings to separate chart observations', async () => {
  await ensureServerDataReady();
  const rules = new Map(getKbRules().map(rule => [rule.id, rule]));
  for (let n = 157; n <= 168; n++) {
    const id = `VM-CR-${n}`;
    const rule = rules.get(id)!;
    expect(rule.domain, id).toBe('dien');
    expect(rule.polarity, id).toBe('TRUNG');
    expect(rule.classicalStatus, id).toBe('editorial_synthesis');
    expect(rule.actionableAdviceVi, id).toContain('Không dùng lá số để quyết định');
    expect(rule.claimVi, id).not.toMatch(/trước tuổi|sau tuổi|nên mua|nên bán|chắc chắn/iu);
  }
  expect(rules.get('VM-CR-161')!.claimVi).toContain('không xét sao ở đối cung');
  expect(rules.get('VM-CR-165')!.claimVi).toContain('Ít nhất một trong');
  expect(rules.get('VM-CR-168')!.claimVi).toContain('không bắt buộc đủ cả Lộc và Mã');
});
