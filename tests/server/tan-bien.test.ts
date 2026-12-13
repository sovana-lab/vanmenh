import { ensureServerDataReady, getKbRules } from '../../api/_lib/data.js';
import { it, expect } from 'vitest';
import { VANMENH_RULES } from '@vanmenh/kb';
import { reviewTanBien, tanBienIndex } from '../../api/_lib/tanBien.js';

const rules = VANMENH_RULES.filter(r => r.classicalSource.includes('Tân Biên'));
it('separates commentary from quotations for every matched source', () => {
  expect(Object.keys(tanBienIndex)).toHaveLength(14);
  expect(rules.length).toBeGreaterThan(0);
  for (const r of rules) {
    const result = reviewTanBien(r);
    expect(result.classicalStatus).toBe('editorial_synthesis');
    expect(result.hanziOriginal).toBeUndefined();
    expect(result.domain).toBe(r.domain);
  }
});
it('requires placement, brightness and companions for named combinations', () => {
  const get = (id: string) => reviewTanBien(rules.find(r => r.id === 'VM-CC-' + id)!);
  expect(JSON.stringify(get('031').when)).toContain('[3,9]');
  expect(JSON.stringify(get('072').when)).toContain('Thiên Mã');
  expect(JSON.stringify(get('078').when)).toContain('Phượng Các');
  expect(JSON.stringify(get('079').when)).toContain('star_brightness_in');
  expect(get('093').claimVi).not.toContain('mượn trọn');
});

it('retains every rule ID, domain and school in the deployed catalog', async () => {
  await ensureServerDataReady();
  const actual = getKbRules();
  expect(actual.length).toBeGreaterThanOrEqual(1863);
  expect(new Set(actual.map(r => r.id)).size).toBe(VANMENH_RULES.length);
  expect(actual.map(({id,silo,domain}) => [id,silo,domain])).toEqual(
    VANMENH_RULES.map(({id,silo,domain}) => [id,silo,domain]));
  for (const r of actual) {
    expect(r.when.op).toBeTruthy();
    expect(r.claimVi.trim()).toBeTruthy();
  }
});

it('keeps reviewed interpretations and disputed variants outside direct quotations', () => {
  const rows = VANMENH_RULES;
  expect(new Set(rows.map(r => r.id)).size).toBe(1863);
  expect(rows.every(r => r.classicalStatus && r.when.op && r.classicalSource.trim())).toBe(true);
  expect(rows.filter(r => r.classicalStatus === 'editorial_synthesis')).toHaveLength(746);
  expect(rows.filter(r => r.classicalStatus === 'disputed').map(r => r.id).sort()).toEqual([
    'VM-CC-091', 'VM-CC-092', 'VM-TT-014', 'VM-TT-028', 'VM-TT-031', 'VM-TT-032', 'VM-TT-035',
  ]);
});

it('links 24 star and palace topics without certifying the modern interpretation', () => {
  const links = rules.map(reviewTanBien).filter(r => r.classicalSource.startsWith('Đối chiếu chủ đề'));
  expect(links).toHaveLength(24);
  expect(links.find(r => r.id === 'VM-CT-049')?.classicalSource).toContain('4.2.3');
  expect(links.find(r => r.id === 'VM-CT-144')?.classicalSource).toContain('11.2.10');
});
