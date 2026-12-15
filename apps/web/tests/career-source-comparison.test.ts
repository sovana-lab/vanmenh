import { describe, expect, it } from 'vitest';
import { careerSourceComparison } from '../src/components/plain-reading/careerSourceComparison';
import { createMockBundle } from './fixtures/mockBundle';

function evidence() {
  const bazi = createMockBundle().bazi;
  bazi.pillars[1].hiddenStems[0]!.tenGodVi = 'Chính Quan';
  bazi.pillars[0].tenGodStemVi = 'Chính Ấn';
  return bazi;
}

describe('career evidence boundary', () => {
  it('names the actual factors and method without claiming a pattern or agreement', () => {
    const result = careerSourceComparison(evidence(), true, true);
    expect(result).toContain('Chính Quan (Bính)');
    expect(result).toContain('Chính Ấn (Mậu)');
    expect(result).toContain('Tử Bình Chân Thuyên');
    expect(result).toContain('chưa đủ để kết luận');
  });
  it.each(['tuvi', 'hour', 'month', 'an', 'hidden', 'missing'] as const)('omits unsupported evidence: %s', change => {
    const bazi = evidence();
    if (change === 'month') bazi.pillars[1].hiddenStems[0]!.tenGodVi = 'Thiên Tài';
    if (change === 'an') bazi.pillars[0].tenGodStemVi = 'Thiên Tài';
    if (change === 'hidden') bazi.pillars[1].hiddenStems = [];
    expect(careerSourceComparison(change === 'missing' ? undefined : bazi, change !== 'tuvi', change !== 'hour')).toMatch(/^Chưa đủ căn cứ/);
  });
  it('does not inspect placeholder hour when the hour is unknown', () => {
    const bazi = evidence();
    const first = careerSourceComparison(bazi, true, false);
    bazi.pillars[3].tenGodStemVi = 'Thiên Ấn';
    expect(careerSourceComparison(bazi, true, false)).toBe(first);
  });
});
