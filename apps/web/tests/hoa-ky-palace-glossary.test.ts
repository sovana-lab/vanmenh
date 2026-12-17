import { describe, expect, it } from 'vitest';
import { hoaKyPalaceNotes } from '../src/lib/hanVietGlossary';
import type { WebStarViewModel } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

const star = (name: string, major = true): WebStarViewModel => ({
  name, isMajor: major, elementVi: 'Thủy', brightness: null, sihuaTransform: null,
});
function fixture(palaceName: 'Quan Lộc' | 'Phu Thê', branch: number) {
  const bundle = createMockBundle();
  const palace = bundle.activeSheet.palacesByBranch[branch]!;
  bundle.activeSheet.palacesByBranch.forEach(p => { p.palaceName = 'Khác'; p.majorStars = []; p.minorStars = []; p.borrowedMajorStars = []; });
  Object.assign(palace, { palaceName, branchVi: branch === 1 ? 'Sửu' : branch === 7 ? 'Mùi' : 'Tý',
    majorStars: [star('Thái Dương'), star('Thái Âm')], minorStars: [star('Hóa Kỵ', false)], voChinhDieu: false });
  return { bundle, palace };
}

describe('Hóa Kỵ contextual dictionary notes', () => {
  it.each([1, 7])('cites the specific career exception in branch %s with both resident luminaries', branch => {
    const { bundle } = fixture('Quan Lộc', branch);
    const [note] = hoaKyPalaceNotes(bundle);
    expect(note?.source).toContain('8.19');
    expect(note?.condition).toContain('Thái Dương và Thái Âm');
    expect(note?.meaning).toContain('không bảo đảm');
  });
  it('distinguishes the relationship passage from the career exception', () => {
    const { bundle } = fixture('Phu Thê', 7);
    const [note] = hoaKyPalaceNotes(bundle);
    expect(note?.source).toContain('14.22');
    expect(note?.meaning).toContain('bất đồng');
    expect(note?.meaning).not.toContain('đường nghề');
  });
  it('recognizes a resident transformed star without needing a separate named star', () => {
    const { bundle, palace } = fixture('Phu Thê', 1);
    palace.minorStars = [];
    palace.majorStars[0]!.sihuaTransform = 'Hóa Kỵ';
    expect(hoaKyPalaceNotes(bundle)).toHaveLength(1);
  });
  it.each(['missing ky', 'borrowed ky', 'unknown hour'] as const)('does not apply relationship note with %s', variant => {
    const { bundle, palace } = fixture('Phu Thê', 1);
    palace.minorStars = [];
    if (variant === 'borrowed ky') palace.borrowedMajorStars = [{ ...star('Thiên Cơ'), sihuaTransform: 'Hóa Kỵ' }];
    if (variant === 'unknown hour') { palace.minorStars = [star('Hóa Kỵ', false)]; bundle.effectiveShichenBranch = null; }
    expect(hoaKyPalaceNotes(bundle)).toEqual([]);
  });
  it.each(['other branch', 'missing moon', 'borrowed moon', 'missing ky', 'borrowed ky', 'unknown hour', 'masked', 'other school'] as const)(
    'omits the unsupported career case: %s', variant => {
      const { bundle, palace } = fixture('Quan Lộc', 1);
      if (variant === 'other branch') palace.branchIndex = 0;
      if (variant === 'missing moon') palace.majorStars.pop();
      if (variant === 'borrowed moon') palace.borrowedMajorStars = [palace.majorStars.pop()!];
      if (variant === 'missing ky') palace.minorStars = [];
      if (variant === 'borrowed ky') { palace.minorStars = []; palace.borrowedMajorStars = [{ ...star('Tham Lang'), sihuaTransform: 'Hóa Kỵ' }]; }
      if (variant === 'unknown hour') bundle.effectiveShichenBranch = null;
      if (variant === 'masked') bundle.activeSheet.isInvariantMasked = true;
      if (variant === 'other school') bundle.activeSheet.silo = 'toan-thu';
      expect(hoaKyPalaceNotes(bundle)).toEqual([]);
    });
});
