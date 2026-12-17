import { describe, expect, it } from 'vitest';
import { focusPalaceNotes } from '../src/lib/hanVietGlossary';
import { createMockBundle } from './fixtures/mockBundle';
import type { WebStarViewModel } from '../src/types/viewModels';

type StarOptions = Partial<Pick<WebStarViewModel, 'isMajor' | 'brightness' | 'sihuaTransform'>>;
const star = (name: string, options: StarOptions = {}): WebStarViewModel => ({
  name,
  isMajor: options.isMajor ?? false,
  elementVi: 'Kim',
  brightness: options.brightness ?? null,
  sihuaTransform: options.sihuaTransform ?? null,
});

function fixture(
  palaceName: string,
  branchVi: string,
  majorStars: WebStarViewModel[] = [],
  minorStars: WebStarViewModel[] = [],
) {
  const bundle = createMockBundle();
  for (const p of bundle.activeSheet.palacesByBranch) {
    p.palaceName = 'Khác';
    p.majorStars = [];
    p.minorStars = [];
    p.borrowedMajorStars = [];
    p.tuanTrung = false;
    p.trietLo = false;
  }
  const palace = bundle.activeSheet.palacesByBranch[1]!;
  Object.assign(palace, {
    palaceName,
    branchVi,
    majorStars,
    minorStars,
    borrowedMajorStars: [],
    voChinhDieu: false,
    tuanTrung: false,
    trietLo: false,
  });
  return { bundle, palace };
}

const selected = [
  ['8.12', 'Thiên Lương', 'Quan Lộc', 'Sửu', 'y dược'],
  ['8.29', 'Thất Sát', 'Quan Lộc', 'Dần', 'uy quyền'],
  ['14.3', 'Thiên Đồng', 'Phu Thê', 'Mão', 'chậm kết hôn'],
  ['14.8', 'Thái Âm', 'Phu Thê', 'Dậu', 'hòa thuận'],
  ['14.25', 'Thái Tuế', 'Phu Thê', 'Sửu', 'xích mích'],
  ['14.30', 'Cô Thần', 'Phu Thê', 'Mùi', 'bất hòa'],
] as const;

function validFixture(section: (typeof selected)[number][0]) {
  if (section === '8.12') return fixture('Quan Lộc', 'Sửu', [star('Thiên Lương', { isMajor: true })]);
  if (section === '8.29') {
    return fixture('Quan Lộc', 'Dần', [star('Thất Sát', { isMajor: true, sihuaTransform: 'Hóa Quyền' })]);
  }
  if (section === '14.3') return fixture('Phu Thê', 'Mão', [star('Thiên Đồng', { isMajor: true })]);
  if (section === '14.8') return fixture('Phu Thê', 'Dậu', [star('Thái Âm', { isMajor: true })]);
  if (section === '14.25') return fixture('Phu Thê', 'Sửu', [], [star('Thái Tuế')]);
  return fixture('Phu Thê', 'Mùi', [], [star('Cô Thần'), star('Quả Tú')]);
}

describe('II.8 and II.14 batch 4 source-bounded conditions', () => {
  it.each(selected)('%s maps %s at %s/%s to its own locator and meaning', (section, term, palace, branch, meaning) => {
    const note = focusPalaceNotes(validFixture(section).bundle, term === 'Cô Thần' ? 'Cô Thần' : term)[0]!;
    expect(note.palace).toBe(palace);
    expect(note.condition).toContain(branch);
    expect(note.source).toContain(section);
    expect(note.meaning).toContain(meaning);
  });

  it('uses both Cô Thần and Quả Tú as direct residents in Phu Thê only', () => {
    const { bundle } = validFixture('14.30');
    expect(focusPalaceNotes(bundle, 'Quả Tú')[0]?.source).toContain('14.30');
    bundle.activeSheet.palacesByBranch.forEach((p) => {
      if (p.minorStars.some((s) => s.name === 'Quả Tú')) p.minorStars = p.minorStars.filter((s) => s.name !== 'Quả Tú');
    });
    expect(focusPalaceNotes(bundle, 'Cô Thần')).toEqual([]);
    const borrowed = fixture('Phu Thê', 'Mùi', [], [star('Cô Thần')]);
    borrowed.palace.borrowedMajorStars = [star('Quả Tú', { isMajor: true })];
    expect(focusPalaceNotes(borrowed.bundle, 'Cô Thần')).toEqual([]);
  });

  it.each(['8.12', '8.29', '14.3', '14.8'] as const)('%s omits borrowed target stars and additional majors for single-star clauses', (section) => {
    const { bundle, palace } = validFixture(section);
    palace.borrowedMajorStars = palace.majorStars;
    palace.majorStars = [];
    const term = selected.find((row) => row[0] === section)![1];
    expect(focusPalaceNotes(bundle, term)).toEqual([]);
    const extra = validFixture(section);
    extra.palace.majorStars.push(star('Tử Vi', { isMajor: true }));
    expect(focusPalaceNotes(extra.bundle, term)).toEqual([]);
  });

  it('does not apply selected branch clauses outside the verified branches', () => {
    const wrong: Array<[string, string, string, string]> = [
      ['8.12', 'Thiên Lương', 'Quan Lộc', 'Dần'],
      ['8.29', 'Thất Sát', 'Quan Lộc', 'Tý'],
      ['14.3', 'Thiên Đồng', 'Phu Thê', 'Dậu'],
      ['14.8', 'Thái Âm', 'Phu Thê', 'Mão'],
    ];
    for (const [section, term, palaceName, branch] of wrong) {
      const template = validFixture(section as (typeof selected)[number][0]);
      template.palace.palaceName = palaceName;
      template.palace.branchVi = branch;
      expect(focusPalaceNotes(template.bundle, term)).toEqual([]);
    }
  });

  it('does not apply the Thất Sát Dần/Thân clause without direct Hóa Quyền in the same palace', () => {
    const { bundle, palace } = validFixture('8.29');
    palace.majorStars[0] = star('Thất Sát', { isMajor: true });
    expect(focusPalaceNotes(bundle, 'Thất Sát')).toEqual([]);
    palace.borrowedMajorStars = [star('Phá Quân', { isMajor: true, sihuaTransform: 'Hóa Quyền' })];
    expect(focusPalaceNotes(bundle, 'Thất Sát')).toEqual([]);
  });

  it.each(['8.12', '8.29', '14.3', '14.8', '14.25', '14.30'] as const)('%s does not invent a brightness gate', (section) => {
    for (const brightness of ['Miếu', 'Hãm']) {
      const { bundle, palace } = validFixture(section);
      palace.majorStars.forEach((s) => { s.brightness = brightness; });
      palace.minorStars.forEach((s) => { s.brightness = brightness; });
      const term = selected.find((row) => row[0] === section)![1];
      expect(focusPalaceNotes(bundle, term)[0]?.source).toContain(section);
    }
  });

  it.each(selected)('%s omits unknown hour, other school, masked chart and blocks Tuần/Triệt/Kình/Kỵ', (section, term) => {
    const unknown = validFixture(section);
    unknown.bundle.effectiveShichenBranch = null;
    expect(focusPalaceNotes(unknown.bundle, term)).toEqual([]);

    const otherSchool = validFixture(section);
    otherSchool.bundle.activeSheet.silo = 'toan-thu';
    expect(focusPalaceNotes(otherSchool.bundle, term)).toEqual([]);

    const masked = validFixture(section);
    masked.bundle.activeSheet.isInvariantMasked = true;
    expect(focusPalaceNotes(masked.bundle, term)).toEqual([]);

    for (const scenario of ['tuan', 'triet', 'kinh', 'ky'] as const) {
      const { bundle, palace } = validFixture(section);
      if (scenario === 'tuan') palace.tuanTrung = true;
      if (scenario === 'triet') palace.trietLo = true;
      if (scenario === 'kinh') palace.minorStars.push(star('Kình Dương'));
      if (scenario === 'ky') palace.minorStars.push(star('Thái Dương', { sihuaTransform: 'Hóa Kỵ' }));
      expect(focusPalaceNotes(bundle, term)).toEqual([]);
    }
  });

  it('keeps career and relationship clauses distinct for the same star', () => {
    const careerDong = focusPalaceNotes(fixture('Quan Lộc', 'Tỵ', [star('Thiên Đồng', { isMajor: true })]).bundle, 'Thiên Đồng')[0]!;
    const loveDong = focusPalaceNotes(fixture('Phu Thê', 'Mão', [star('Thiên Đồng', { isMajor: true })]).bundle, 'Thiên Đồng')[0]!;
    expect(careerDong.source).toContain('8.3');
    expect(loveDong.source).toContain('14.3');
    expect(careerDong.meaning).not.toBe(loveDong.meaning);

    const loveSat = focusPalaceNotes(fixture('Phu Thê', 'Dần', [star('Thất Sát', { isMajor: true })]).bundle, 'Thất Sát')[0]!;
    const careerSat = focusPalaceNotes(fixture('Quan Lộc', 'Dần', [star('Thất Sát', { isMajor: true, sihuaTransform: 'Hóa Quyền' })]).bundle, 'Thất Sát')[0]!;
    expect(loveSat.source).toContain('14.13');
    expect(careerSat.source).toContain('8.29');
    expect(loveSat.meaning).not.toBe(careerSat.meaning);
  });
});
