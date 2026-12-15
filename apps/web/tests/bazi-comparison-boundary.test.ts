import { describe, expect, it } from 'vitest';
import { careerSourceComparison } from '../src/components/plain-reading/careerSourceComparison';
import { buildPlainReadingModel } from '../src/components/plain-reading/plainVietnameseTranslator';
import { createBlankBirthProfile } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

describe('independent Bát Tự comparison limits', () => {
  it('does not turn career observations into an agreed or disputed conclusion', () => {
    const bazi = createMockBundle().bazi;
    bazi.pillars[1].hiddenStems[0]!.tenGodVi = 'Chính Quan';
    bazi.pillars[0].tenGodStemVi = 'Chính Ấn';
    const result = careerSourceComparison(bazi, true, true);
    expect(result).toContain('chưa đủ để kết luận');
    bazi.pillars[1].hiddenStems[0]!.tenGodVi = 'Thiên Tài';
    expect(careerSourceComparison(bazi, true, true)).toBeUndefined();
    expect(careerSourceComparison(bazi, true, false)).toBeUndefined();
  });
  it('keeps the conclusion blocked for the synthetic month-hour hình/hại counterexample', () => {
    const bazi = createMockBundle().bazi;
    bazi.pillars[1].branchVi = 'Tỵ';
    bazi.pillars[1].stemVi = 'Kỷ';
    bazi.pillars[1].tenGodStemVi = 'Thiên Ấn';
    bazi.pillars[1].hiddenStems[0]!.stemVi = 'Bính';
    bazi.pillars[1].hiddenStems[0]!.tenGodVi = 'Chính Quan';
    bazi.interactions = { stemInteractions: [], summaryTags: ['TAM_HINH', 'LUC_HAI'], branchInteractions: [
      { kind: 'TAM_HINH', positions: ['month', 'hour'], branchesVi: ['Tỵ', 'Dần'], resultElementVi: null, hoaStatus: null, subtype: 'VO_AN', overriddenByLucHop: false },
      { kind: 'LUC_HAI', positions: ['month', 'hour'], branchesVi: ['Tỵ', 'Dần'], resultElementVi: null, hoaStatus: null, subtype: null, overriddenByLucHop: false },
    ] };
    const result = careerSourceComparison(bazi, true, true);
    expect(result).toContain('chưa đủ để kết luận');
    expect(result).toContain('điều kiện phá cách');
    expect(careerSourceComparison(bazi, false, true)).toBeUndefined();
    expect(careerSourceComparison(bazi, true, false)).toBeUndefined();
  });
  it('does not change a sourced relationship card when unrelated ten-god labels change', () => {
    const bundle = createMockBundle();
    const palaces = bundle.activeSheet.palacesByBranch;
    const existing = palaces.find(p => p.palaceName === 'Phu Thê')!;
    const palace = palaces[1]!;
    [existing.palaceName, palace.palaceName] = [palace.palaceName, existing.palaceName];
    const base = { isMajor: true, elementVi: 'Kim' as const, brightness: 'Đắc', sihuaTransform: null };
    Object.assign(palace, { majorStars: [{ ...base, name: 'Liêm Trinh' }, { ...base, name: 'Thất Sát' }],
      borrowedMajorStars: [], minorStars: [], voChinhDieu: false, tuanTrung: false, trietLo: false });
    const read = () => buildPlainReadingModel(bundle, createBlankBirthProfile()).lifeCards.find(c => c.id === 'tinh-cam')!;
    const before = read();
    expect(before.scholarlyBasis.sourceNoteVi).toBeTruthy();
    bundle.bazi.strengthClass = 'CAN_BANG';
    bundle.bazi.pillars[0].tenGodStemVi = 'Chính Ấn';
    bundle.bazi.pillars[1].hiddenStems[0]!.tenGodVi = 'Chính Quan';
    expect(read()).toEqual(before);
  });
});
