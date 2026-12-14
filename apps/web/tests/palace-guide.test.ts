import { buildPalacePlainSummary } from '../src/components/plain-reading/plainVietnameseTranslator';
import { expect, it } from 'vitest';
import { palaceGuide, relatedReading } from '../src/components/plain-reading/palaceGuide';
import { createMockBundle } from './fixtures/mockBundle';

it('keeps separate advice for all twelve topics and separates sources from interpretation', () => {
  const palaces = createMockBundle().activeSheet.palacesByBranch;
  const guides = palaces.map(palaceGuide);
  expect(new Set(guides.map(g => g.action)).size).toBe(12);
  for (const g of guides) {
    expect(g.source).toContain('Tân Biên');
    expect(g.source).toContain('diễn giải hiện đại');
    expect(g.action).not.toContain('vùng năng lượng');
  }
});

it('distinguishes direct placement from borrowed evidence', () => {
  const palaces = createMockBundle().activeSheet.palacesByBranch;
  const base = palaces.find(p => p.majorStars.length)!;
  const star = { ...base.majorStars[0]!, sihuaTransform: 'Hóa Lộc' as const };
  const money = { ...base, palaceName: 'Tài Bạch', majorStars: [star] };
  expect(palaceGuide(money).source).toContain('mục 1.10');
  const borrowed = { ...money, majorStars: [], borrowedMajorStars: [star] };
  expect(palaceGuide(borrowed).source).not.toContain('mục 1.10');
  expect(palaceGuide({ ...borrowed, palaceName: 'Mệnh' }).source).toContain('31–32');
  expect(palaceGuide({ ...borrowed, borrowedMajorStars: [] }).source).toContain('Chưa có đủ');
});

it('compares actual branches regardless of ordering and never double-counts borrowed stars', () => {
  const chart = createMockBundle().activeSheet.palacesByBranch;
  const base = chart.find(p => p.majorStars.length)!;
  const self = { ...base, branchIndex: 11, palaceName: 'Mệnh', majorStars: [{ ...base.majorStars[0]!, name: 'Tử Vi' }] };
  const away = { ...self, branchIndex: 5, palaceName: 'Thiên Di', majorStars: [{ ...base.majorStars[0]!, name: 'Thiên Cơ' }] };
  expect(relatedReading(self, [away, self])?.basis).toContain('Đối cung · Thiên Di');
  expect(relatedReading({ ...self, majorStars: [], borrowedMajorStars: away.majorStars }, [away])).toBeUndefined();
  expect(relatedReading(self, [{ ...away, branchIndex: 3 }])?.basis).toContain('Tam hợp');
  expect(relatedReading(self, [{ ...away, branchIndex: 2 }])).toBeUndefined();
});

it('distinguishes the major Thất Sát from six minor malefics and never treats brightness as harmony', () => {
  const base = createMockBundle().activeSheet.palacesByBranch.find(p => p.majorStars.length)!;
  const star = { ...base.majorStars[0]!, name: 'Thất Sát', brightness: 'Miếu' as const };
  const palace = { ...base, palaceName: 'Phu Thê', branchIndex: 0, majorStars: [star], minorStars: [] };
  expect(palaceGuide(palace).overview).toContain('bất hòa');
  expect(palaceGuide({ ...palace, majorStars: [star, { ...star, name: 'Tử Vi' }] }).overview).toContain('Trở ngại');
  expect(palaceGuide({ ...palace, majorStars: [], borrowedMajorStars: [star] }).mixed).toBe(false);
  for (const name of ['Hỏa Tinh','Linh Tinh','Kình Dương','Đà La','Địa Không','Địa Kiếp']) {
    const p = { ...palace, majorStars: [], minorStars: [{ ...star, name, brightness: 'Đắc' as const }] };
    expect(palaceGuide(p).source).toContain(name + ' (Đắc)');
    expect(buildPalacePlainSummary(p).tone).toBe('mindful');
    const other = palaceGuide({ ...p, palaceName: 'Mệnh' });
    expect(other.mixed).toBe(true);
    expect(other.relationship).toBe(false);
    expect(other.caution).not.toContain('hai người');
  }
});
