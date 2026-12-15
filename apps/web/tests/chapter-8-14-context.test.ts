import { describe, expect, it } from 'vitest';
import { focusPalaceNotes } from '../src/lib/hanVietGlossary';
import type { WebStarViewModel } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

const star = (name: string): WebStarViewModel => ({ name, isMajor: false, elementVi: 'Kim', brightness: null, sihuaTransform: null });
function fixture(palaceName: string, terms: string[]) {
  const bundle = createMockBundle();
  for (const p of bundle.activeSheet.palacesByBranch) { p.palaceName = 'Khác'; p.majorStars = []; p.minorStars = []; p.borrowedMajorStars = []; }
  const palace = bundle.activeSheet.palacesByBranch[1]!;
  Object.assign(palace, { palaceName, minorStars: terms.map(star), tuanTrung: false, trietLo: false });
  return { bundle, palace };
}
describe('II.8 and II.14 explicit minor star contexts', () => {
  it.each([
    ['Quan Lộc', ['Văn Xương','Văn Khúc'], 'Văn Xương', '8.15', 'văn chương'],
    ['Phu Thê', ['Văn Xương','Văn Khúc'], 'Văn Khúc', '14.16', 'hòa hợp'],
    ['Quan Lộc', ['Thiên Mã'], 'Thiên Mã', '8.22', 'di chuyển'],
    ['Phu Thê', ['Thiên Mã'], 'Thiên Mã', '14.24', 'nơi xa'],
  ])('matches %s %s without carrying interpretation between palaces', (name, stars, term, source, meaning) => {
    const note = focusPalaceNotes(fixture(name as string, stars as string[]).bundle, term as string)[0]!;
    expect(note.source).toContain(source);
    expect(note.meaning).toContain(meaning);
  });
  it.each(['missing companion', 'borrowed companion', 'borrowed target', 'wrong palace', 'ky', 'tuan', 'unknown', 'other school'])(
    'omits unsupported or blocked evidence: %s', scenario => {
      const { bundle, palace } = fixture('Quan Lộc', ['Văn Xương','Văn Khúc']);
      if (scenario === 'missing companion') palace.minorStars.pop();
      if (scenario === 'borrowed companion') { palace.minorStars.pop(); palace.borrowedMajorStars = [{ ...star('Văn Khúc'), isMajor: true }]; }
      if (scenario === 'borrowed target') { palace.minorStars = []; palace.borrowedMajorStars = [{ ...star('Văn Xương'), isMajor: true }, { ...star('Văn Khúc'), isMajor: true }]; }
      if (scenario === 'wrong palace') palace.palaceName = 'Tài Bạch';
      if (scenario === 'ky') palace.minorStars.push({ ...star('Văn Khúc'), sihuaTransform: 'Hóa Kỵ' });
      if (scenario === 'tuan') palace.tuanTrung = true;
      if (scenario === 'unknown') bundle.effectiveShichenBranch = null;
      if (scenario === 'other school') bundle.activeSheet.silo = 'toan-thu';
      expect(focusPalaceNotes(bundle, 'Văn Xương')).toEqual([]);
    });
  it.each(['Quan Lộc','Phu Thê'])('omits Thiên Mã if only borrowed in %s', name => {
    const { bundle, palace } = fixture(name, []);
    palace.borrowedMajorStars = [{ ...star('Thiên Mã'), isMajor: true }];
    expect(focusPalaceNotes(bundle, 'Thiên Mã')).toEqual([]);
  });
});
