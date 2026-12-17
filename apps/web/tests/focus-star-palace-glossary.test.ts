import { describe, expect, it } from 'vitest';
import { focusPalaceNotes } from '../src/lib/hanVietGlossary';
import type { WebStarViewModel } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

const star = (name: string, brightness: string | null = null, isMajor = true): WebStarViewModel =>
  ({ name, brightness, isMajor, elementVi: 'Thủy', sihuaTransform: null });
function fixture(name: string, branch: number, palaceName: string, brightness: string | null) {
  const bundle = createMockBundle();
  for (const p of bundle.activeSheet.palacesByBranch) { p.majorStars = []; p.minorStars = []; p.borrowedMajorStars = []; p.palaceName = 'Khác'; }
  const palace = bundle.activeSheet.palacesByBranch[branch]!;
  Object.assign(palace, { palaceName, majorStars: name === 'Đẩu Quân' ? [] : [star(name, brightness)],
    minorStars: name === 'Đẩu Quân' ? [star(name, null, false)] : [], tuanTrung: false, trietLo: false, voChinhDieu: false });
  return { bundle, palace };
}
describe('bounded context by focus star and actual palace', () => {
  it('uses the wealth passage for resident Đẩu Quân only', () => {
    const { bundle } = fixture('Đẩu Quân', 4, 'Tài Bạch', null);
    expect(focusPalaceNotes(bundle, 'Đẩu Quân')[0]?.source).toContain('12.29');
    expect(focusPalaceNotes(bundle, 'Đẩu Quân')[0]?.meaning).toContain('gìn giữ');
  });
  it.each(['wrong palace', 'missing', 'borrowed', 'unknown', 'masked', 'other school'] as const)('omits Đẩu Quân with %s', scenario => {
    const { bundle, palace } = fixture('Đẩu Quân', 4, 'Tài Bạch', null);
    if (scenario === 'wrong palace') palace.palaceName = 'Phu Thê';
    if (scenario === 'missing') palace.minorStars = [];
    if (scenario === 'borrowed') { palace.minorStars = []; palace.borrowedMajorStars = [star('Đẩu Quân')]; }
    if (scenario === 'unknown') bundle.effectiveShichenBranch = null;
    if (scenario === 'masked') bundle.activeSheet.isInvariantMasked = true;
    if (scenario === 'other school') bundle.activeSheet.silo = 'toan-thu';
    expect(focusPalaceNotes(bundle, 'Đẩu Quân')).toEqual([]);
  });
  it('separates Thiên Tướng Sửu from Hợi in the career passage', () => {
    const a = focusPalaceNotes(fixture('Thiên Tướng', 1, 'Quan Lộc', 'Đắc').bundle, 'Thiên Tướng')[0];
    const b = focusPalaceNotes(fixture('Thiên Tướng', 11, 'Quan Lộc', 'Đắc').bundle, 'Thiên Tướng')[0];
    expect(a?.meaning).toContain('nhiều mặt');
    expect(b?.meaning).toContain('kỹ thuật');
    expect(a?.source).toContain('8.11');
  });
  it.each(['wrong palace', 'wrong brightness', 'borrowed', 'second star', 'unknown'] as const)('omits Thiên Tướng with %s', scenario => {
    const { bundle, palace } = fixture('Thiên Tướng', 1, 'Quan Lộc', 'Đắc');
    if (scenario === 'wrong palace') palace.palaceName = 'Tài Bạch';
    if (scenario === 'wrong brightness') palace.majorStars[0]!.brightness = 'Hãm';
    if (scenario === 'borrowed') { palace.borrowedMajorStars = palace.majorStars; palace.majorStars = []; }
    if (scenario === 'second star') palace.majorStars.push(star('Tử Vi'));
    if (scenario === 'unknown') bundle.effectiveShichenBranch = null;
    expect(focusPalaceNotes(bundle, 'Thiên Tướng')).toEqual([]);
  });
  it('separates Thất Sát Dần from Tý for the same topic', () => {
    const a = focusPalaceNotes(fixture('Thất Sát', 2, 'Quan Lộc', 'Miếu').bundle, 'Thất Sát')[0];
    const b = focusPalaceNotes(fixture('Thất Sát', 0, 'Quan Lộc', 'Miếu').bundle, 'Thất Sát')[0];
    expect(a?.meaning).toContain('công việc khó');
    expect(b?.meaning).toContain('trở ngại đi kèm');
    expect(a?.source).toContain('8.13');
  });
  it.each(['wrong palace', 'wrong brightness', 'borrowed', 'second star', 'kinh', 'unknown'] as const)('omits Thất Sát with %s', scenario => {
    const { bundle, palace } = fixture('Thất Sát', 2, 'Quan Lộc', 'Miếu');
    if (scenario === 'wrong palace') palace.palaceName = 'Tài Bạch';
    if (scenario === 'wrong brightness') palace.majorStars[0]!.brightness = 'Hãm';
    if (scenario === 'borrowed') { palace.borrowedMajorStars = palace.majorStars; palace.majorStars = []; }
    if (scenario === 'second star') palace.majorStars.push(star('Tử Vi'));
    if (scenario === 'kinh') palace.minorStars = [star('Kình Dương', null, false)];
    if (scenario === 'unknown') bundle.effectiveShichenBranch = null;
    expect(focusPalaceNotes(bundle, 'Thất Sát')).toEqual([]);
  });
});
