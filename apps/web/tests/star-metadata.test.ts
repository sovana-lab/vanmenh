import { describe, expect, it } from 'vitest';
import {
  SHA_STAR_NAMES,
  STAR_ELEMENT_MAP,
  collectDisplayMinorStars,
  getStarElement,
} from '../src/lib/starMetadata';

describe('Client Star Element Metadata', () => {
  it('maps all 105 placed Nam Phái stars + 4 Tứ Hóa (109 entries) in STAR_ELEMENT_MAP', () => {
    expect(Object.keys(STAR_ELEMENT_MAP)).toHaveLength(109);
    expect(getStarElement('Tử Vi', 0)).toBe('Thổ');
    expect(getStarElement('Thái Dương', 0)).toBe('Hỏa');
    expect(getStarElement('Phá Toái', 0)).toBe('Hỏa');
    expect(getStarElement('Unknown Star', 0)).toBe('Thủy');
  });

  it('surfaces Vòng Thái Tuế and standalone Tứ Hóa (Hóa Kỵ) in Nam Phái minor stars and hides them in Phi Tinh', () => {
    const samplePalace = {
      branchIndex: 8,
      thaiTueLabel: 'Thái Tuế',
      majorStars: [
        {
          name: 'Thái Dương',
          isMajor: true,
          elementVi: 'Hỏa' as const,
          brightness: 'Vượng',
          sihuaTransform: 'Hóa Kỵ' as const,
          altSiloSihua: null,
          isForked: false,
        },
      ],
      minorStars: [
        {
          name: 'Văn Xương',
          isMajor: false,
          elementVi: 'Kim' as const,
          brightness: 'Đắc',
          sihuaTransform: 'Hóa Khoa' as const,
          altSiloSihua: null,
          isForked: false,
        },
        {
          name: 'Bạch Hổ',
          isMajor: false,
          elementVi: 'Kim' as const,
          brightness: 'Đắc',
          sihuaTransform: null,
          altSiloSihua: null,
          isForked: false,
        },
      ],
    };

    const namPhaiMinors = collectDisplayMinorStars(samplePalace, false);
    const names = namPhaiMinors.map((s) => s.name);
    expect(names).toContain('Thái Tuế');
    expect(names).toContain('Bạch Hổ');
    expect(names).toContain('Hóa Kỵ');
    expect(names).toContain('Hóa Khoa');
    expect(SHA_STAR_NAMES.has('Thái Tuế')).toBe(true);
    expect(SHA_STAR_NAMES.has('Bạch Hổ')).toBe(true);
    expect(SHA_STAR_NAMES.has('Hóa Kỵ')).toBe(true);

    const phiTinhMinors = collectDisplayMinorStars(samplePalace, true);
    expect(phiTinhMinors.map((s) => s.name)).toEqual(['Văn Xương']);
  });
});
