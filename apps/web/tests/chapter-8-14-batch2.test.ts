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
const cases = [
  ['Quan Lộc', ['Tả Phụ', 'Hữu Bật'], 'Tả Phụ', '8.17', 'nâng đỡ'],
  ['Quan Lộc', ['Lộc Tồn'], 'Lộc Tồn', '8.18', 'tổ chức'],
  ['Quan Lộc', ['Bạch Hổ', 'Tấu Thư'], 'Bạch Hổ', '8.39', 'ngoại ngữ'],
  ['Phu Thê', ['Lộc Tồn'], 'Lộc Tồn', '14.23', 'thời điểm kết hôn'],
  ['Phu Thê', ['Phục Binh'], 'Phục Binh', '14.26', 'quen biết'],
] as const;
describe('II.8 and II.14 batch 2 conditions', () => {
  it.each(cases)('uses %s with %s and source %s', (name, stars, term, section, meaning) => {
    const note = focusPalaceNotes(fixture(name, [...stars]).bundle, term)[0]!;
    expect(note.source).toContain(section);
    expect(note.meaning).toContain(meaning);
  });
  it.each(cases)('omits %s for %s when birth hour is unknown', (name, stars, term) => {
    const { bundle } = fixture(name, [...stars]); bundle.effectiveShichenBranch = null;
    expect(focusPalaceNotes(bundle, term)).toEqual([]);
  });
  it.each(['missing companion','borrowed companion','other palace','tuan','ky','other school'] as const)('omits the pair with %s', scenario => {
    const { bundle, palace } = fixture('Quan Lộc', ['Tả Phụ','Hữu Bật']);
    if (scenario === 'missing companion') palace.minorStars.pop();
    if (scenario === 'borrowed companion') { palace.minorStars.pop(); palace.borrowedMajorStars = [{ ...star('Hữu Bật'), isMajor: true }]; }
    if (scenario === 'other palace') palace.palaceName = 'Tài Bạch';
    if (scenario === 'tuan') palace.tuanTrung = true;
    if (scenario === 'ky') palace.minorStars.push({ ...star('Thiên Cơ'), sihuaTransform: 'Hóa Kỵ' });
    if (scenario === 'other school') bundle.activeSheet.silo = 'toan-thu';
    expect(focusPalaceNotes(bundle, 'Tả Phụ')).toEqual([]);
  });
  it.each(['Quan Lộc','Phu Thê'])('omits borrowed Lộc Tồn in %s', palaceName => {
    const { bundle, palace } = fixture(palaceName, []);
    palace.borrowedMajorStars = [{ ...star('Lộc Tồn'), isMajor: true }];
    expect(focusPalaceNotes(bundle, 'Lộc Tồn')).toEqual([]);
  });
});
