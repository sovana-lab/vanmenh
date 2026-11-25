import { describe, expect, it } from 'vitest';
import { STAR_ELEMENT_MAP, getStarElement } from '../src/lib/starMetadata';

describe('Client Star Element Metadata', () => {
  it('maps all 105 placed Nam Phái stars + 4 Tứ Hóa (109 entries) in STAR_ELEMENT_MAP', () => {
    expect(Object.keys(STAR_ELEMENT_MAP)).toHaveLength(109);
    expect(getStarElement('Tử Vi', 0)).toBe('Thổ');
    expect(getStarElement('Thái Dương', 0)).toBe('Hỏa');
    expect(getStarElement('Phá Toái', 0)).toBe('Hỏa');
    expect(getStarElement('Unknown Star', 0)).toBe('Thủy');
  });
});
