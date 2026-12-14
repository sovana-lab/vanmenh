import { describe, expect, it } from 'vitest';
import { buildPlainReadingModel } from '../src/components/plain-reading/plainVietnameseTranslator';
import { createBlankBirthProfile } from '../src/lib/urlState';
import type { WebStarViewModel } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

const branches: Readonly<Record<number, string>> = { 1: 'Sửu', 5: 'Tỵ', 7: 'Mùi', 11: 'Hợi' };
const thienTuong: WebStarViewModel = {
  name: 'Thiên Tướng', isMajor: true, elementVi: 'Thủy', brightness: 'Đắc', sihuaTransform: null,
};

function fixture(palaceName: 'Quan Lộc' | 'Phu Thê', branch: number) {
  const bundle = createMockBundle();
  const placements = bundle.activeSheet.palacesByBranch;
  const palace = placements.find((candidate) => candidate.palaceName === palaceName)!;
  const destination = placements[branch]!;
  // Keep the chart internally consistent when moving the test placement.
  [palace.palaceName, destination.palaceName] = [destination.palaceName, palace.palaceName];
  Object.assign(destination, {
    branchVi: branches[branch], majorStars: [{ ...thienTuong }], borrowedMajorStars: [],
    voChinhDieu: false, tuanTrung: false, trietLo: false, minorStars: [],
  });
  return { bundle, palace: destination };
}

function readCard({ bundle, palace }: ReturnType<typeof fixture>) {
  const selected = palace.palaceName === 'Quan Lộc' ? 'su-nghiep' : 'tinh-cam';
  const model = buildPlainReadingModel(bundle, createBlankBirthProfile());
  return model.lifeCards.find((card) => card.id === selected)!;
}

describe('Thiên Tướng đắc địa in sourced plain readings', () => {
  it('distinguishes Sửu/Mùi from Tỵ/Hợi in one domain instead of using brightness alone', () => {
    const foundation = [1, 7].map((branch) => readCard(fixture('Quan Lộc', branch)));
    const specialization = [5, 11].map((branch) => readCard(fixture('Quan Lộc', branch)));
    expect(foundation[0]!.oneLineSummaryVi).toBe(foundation[1]!.oneLineSummaryVi);
    expect(specialization[0]!.oneLineSummaryVi).toBe(specialization[1]!.oneLineSummaryVi);
    expect(foundation[0]!.oneLineSummaryVi).not.toBe(specialization[0]!.oneLineSummaryVi);
    expect(specialization[0]!.deepParagraphsVi.join(' ')).toMatch(/kỹ thuật.*mỹ thuật/);
    for (const card of [...foundation, ...specialization]) {
      expect(card.scholarlyBasis.majorStarsLabel).toContain('Thiên Tướng (Đắc)');
      expect(card.scholarlyBasis.sourceNoteVi).toContain('phần II, mục 8.11');
      expect(card.scholarlyBasis.sourceNoteVi).toContain('phần II, mục 3.11');
      expect(card.doListVi).toEqual([]);
      expect(card.dontListVi).toEqual([]);
    }
  });

  it('does not carry the career conclusion over to partnership with the same star and dignity', () => {
    const career = readCard(fixture('Quan Lộc', 5));
    const relationship = readCard(fixture('Phu Thê', 5));
    expect(relationship.oneLineSummaryVi).not.toBe(career.oneLineSummaryVi);
    expect(relationship.deepParagraphsVi.join(' ')).toContain('cam kết');
    expect(relationship.deepParagraphsVi.join(' ')).not.toMatch(/kỹ thuật|mỹ thuật/);
    expect(relationship.scholarlyBasis.sourceNoteVi).toContain('phần II, mục 14.11');
  });

  it.each([
    ['other school', (input: ReturnType<typeof fixture>) => { input.bundle.activeSheet.silo = 'toan-thu'; }],
    ['borrowed star', ({ palace }: ReturnType<typeof fixture>) => {
      palace.borrowedMajorStars = palace.majorStars;
      palace.majorStars = [];
      palace.voChinhDieu = true;
    }],
    ['Kỵ on the reading placement', ({ palace }: ReturnType<typeof fixture>) => { palace.majorStars[0]!.sihuaTransform = 'Hóa Kỵ'; }],
    ['named Hóa Kỵ phụ tinh', ({ palace }: ReturnType<typeof fixture>) => {
      palace.minorStars = [{ ...thienTuong, name: 'Hóa Kỵ', isMajor: false }];
    }],
    ['Kình Dương đồng cung', ({ palace }: ReturnType<typeof fixture>) => {
      palace.minorStars = [{ ...thienTuong, name: 'Kình Dương', isMajor: false }];
    }],
    ['missing brightness', ({ palace }: ReturnType<typeof fixture>) => { palace.majorStars[0]!.brightness = null; }],
    ['second direct major', ({ palace }: ReturnType<typeof fixture>) => {
      palace.majorStars.push({ ...thienTuong, name: 'Thiên Cơ' });
    }],
    ['Tuần present', ({ palace }: ReturnType<typeof fixture>) => { palace.tuanTrung = true; }],
  ] as const)('does not apply the isolated-star interpretation with %s', (_name, change) => {
    const input = fixture('Quan Lộc', 5);
    change(input);
    const reading = readCard(input);
    expect(reading.scholarlyBasis.sourceNoteVi).toBeUndefined();
    expect(reading.deepParagraphsVi.join(' ')).not.toMatch(/kỹ thuật.*mỹ thuật/);
    expect(reading.oneLineSummaryVi).toContain('Chưa đủ căn cứ');
    expect(reading.doListVi).toEqual([]);
    expect(reading.dontListVi).toEqual([]);
  });

  it('does not claim a Thiên Tướng reading when the chart lacks verified hour context', () => {
    const { bundle } = fixture('Quan Lộc', 5);
    bundle.effectiveShichenBranch = null;
    expect(buildPlainReadingModel(bundle, createBlankBirthProfile()).lifeCards).toEqual([]);
  });
});

describe('Thất Sát đắc với Liêm Trinh xét theo cung', () => {
  function pair(palaceName: 'Quan Lộc' | 'Phu Thê', branch: 1 | 7, names = ['Liêm Trinh', 'Thất Sát']) {
    const input = fixture(palaceName, branch);
    input.palace.majorStars = names.map((name) => ({ ...thienTuong, name }));
    return input;
  }

  it('uses the catalogued exact pair and its separate source sections', () => {
    const work = readCard(pair('Quan Lộc', 1));
    const love = readCard(pair('Phu Thê', 7, ['Thất Sát', 'Liêm Trinh']));
    expect(work.scholarlyBasis.sourceNoteVi).toContain('phần II, mục 8.2');
    expect(love.scholarlyBasis.sourceNoteVi).toContain('phần II, mục 14.2');
    expect(work.deepParagraphsVi.join(' ')).toContain('thay đổi vị trí');
    expect(love.deepParagraphsVi.join(' ')).toContain('cam kết');
    expect(work.doListVi).toEqual([]);
    expect(love.doListVi).toEqual([]);
  });

  it('does not misread solo, borrowed or modified Thất Sát as that pair', () => {
    const solo = pair('Quan Lộc', 1, ['Thất Sát']);
    const borrowed = pair('Quan Lộc', 1, ['Liêm Trinh']);
    borrowed.palace.borrowedMajorStars = [{ ...thienTuong, name: 'Thất Sát' }];
    const conflicting = pair('Quan Lộc', 7);
    conflicting.palace.majorStars[1]!.sihuaTransform = 'Hóa Kỵ';
    const kinh = pair('Quan Lộc', 1);
    kinh.palace.minorStars = [{ ...thienTuong, name: 'Kình Dương', isMajor: false }];
    const namedKy = pair('Quan Lộc', 7);
    namedKy.palace.minorStars = [{ ...thienTuong, name: 'Hóa Kỵ', isMajor: false }];
    const loveWithoutPair = pair('Phu Thê', 1, ['Thất Sát']);
    const loveConflict = pair('Phu Thê', 7);
    loveConflict.palace.majorStars[0]!.sihuaTransform = 'Hóa Kỵ';
    for (const input of [solo, borrowed, conflicting, kinh, namedKy, loveWithoutPair, loveConflict]) {
      const card = readCard(input);
      expect(card.oneLineSummaryVi).toContain('Chưa đủ căn cứ');
      expect(card.scholarlyBasis.sourceNoteVi).toBeUndefined();
      expect(card.doListVi).toEqual([]);
    }
  });
});
