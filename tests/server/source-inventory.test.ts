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
