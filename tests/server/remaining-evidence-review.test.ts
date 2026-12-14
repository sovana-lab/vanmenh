import { expect, it } from 'vitest';
import { ensureServerDataReady, getKbRules } from '../../api/_lib/data.js';

const historical = {
  CC: [10],
  CR: [4, 9, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
       34, 35, 36, 37, 38, 39, 40, 41, 42, 44, 45, 46, 47, 48],
  LY: [1, 2, 7, 8, 9, 13, 14, 15, 18, 19, 20, 21, 25, 29, 31, 32],
};
const id = (family: string, number: number) => `VM-${family}-${String(number).padStart(3, '0')}`;

it('keeps the 46 historically unchanged readings as neutral observations, not quotations', async () => {
  await ensureServerDataReady();
  const rows = new Map(getKbRules().map(rule => [rule.id, rule]));
  for (const [family, numbers] of Object.entries(historical)) {
    for (const number of numbers) {
      const key = id(family, number);
      const row = rows.get(key)!;
      expect(row.polarity, key).toBe('TRUNG');
      expect(row.classicalStatus, key).toBe('editorial_synthesis');
      expect(row.classicalSource, key).toContain('Đối chiếu một phần');
      expect(row.hanziOriginal, key).toBeUndefined();
      expect(row.classicalQuoteVi, key).toBeUndefined();
    }
  }
  expect(rows.get(id('CC', 10))!.when).toMatchObject({
    args: expect.arrayContaining([{ op: 'palace_branch_in', palace: 'Mệnh', branches: [2, 8] }]),
  });
  expect(rows.get(id('CR', 21))!.claimVi).toContain('không kiểm tra Chính Quan');
  expect(rows.get(id('CR', 23))!.claimVi).toContain('không kiểm tra Ấn');
  expect(rows.get(id('LY', 32))!.when).toEqual({
    op: 'and',
    args: [{ op: 'liuyao_state_flag', flag: 'hoaThoaiThan' }, { op: 'liuyao_state_flag', flag: 'theHuuTu' }],
  });
  for (const [base, duplicate] of [[18, 44], [19, 45], [21, 62]]) {
    const same = rows.get(id('LY', duplicate))!;
    const predicate = rows.get(id('LY', base))!.when;
    if (predicate.op === 'and' && same.when.op === 'and') {
      // Conjunction children have no ordering semantics.
      expect(same.when.args).toHaveLength(predicate.args.length);
      expect(same.when.args).toEqual(expect.arrayContaining(predicate.args));
    } else {
      expect(same.when).toEqual(predicate);
    }
    expect(same.polarity).toBe('TRUNG');
    expect(same.hanziOriginal).toBeUndefined();
  }
});

it('does not infer health or age milestones from the adjacent Tật Ách cross rules', async () => {
  await ensureServerDataReady();
  const rows = new Map(getKbRules().map(rule => [rule.id, rule]));
  for (let number = 109; number <= 120; number++) {
    const row = rows.get(id('CR', number))!;
    expect(row.domain).toBe('tat_ach');
    expect(row.polarity).toBe('TRUNG');
    expect(row.claimVi).toContain('không xác định sức khỏe');
    expect(row.actionableAdviceVi).toBe('Không dùng lá số để đánh giá tình trạng sức khỏe.');
  }
});
