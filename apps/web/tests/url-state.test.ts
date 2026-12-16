import { describe, expect, it } from 'vitest';
import {
  DEMO_PRESETS,
  parseExpertTabParam,
  parsePrimaryTabAndSubView,
  parseProfileFromUrl,
  parseTabOverrideFromUrl,
  serializeProfileToUrl,
  type PrimaryTabResolution,
} from '../src/lib/urlState';

describe('urlState live route parsing', () => {
  it.each<[string | null, ReturnType<typeof parseExpertTabParam>]>([
    ['hoi-chuyen-gia', 'hoi-chuyen-gia'],
    ['chon-ngay', 'chon-ngay'],
    ['gieo-que', 'mo-rong'],
    ['bat-tu', 'mo-rong'],
    ['bazi-liuyao', 'mo-rong'],
    ['hop-ban', 'mo-rong'],
    ['khao-gio', 'mo-rong'],
    ['cong-cu', 'mo-rong'],
    ['tong-quan', 'bat-mach'],
    ['bat-mach', 'bat-mach'],
    ['la-so', 'la-so'],
    ['chuyen-gia', 'chuyen-gia'],
    ['unknown', null],
    [null, null],
  ])('parseExpertTabParam(%s) -> %s', (raw, expected) => {
    expect(parseExpertTabParam(raw)).toBe(expected);
  });

  it.each<[string, string, PrimaryTabResolution]>([
    ['?tab=hoi-chuyen-gia', '', { primaryTab: 'cong-cu', toolSubTab: 'hoi-chuyen-gia' }],
    ['?tab=chon-ngay', '', { primaryTab: 'cong-cu', toolSubTab: 'chon-ngay' }],
    ['?tab=gieo-que', '', { primaryTab: 'cong-cu', toolSubTab: 'bazi-liuyao' }],
    ['?tab=bat-tu', '', { primaryTab: 'cong-cu', toolSubTab: 'bazi-liuyao' }],
    ['?tab=bazi-liuyao', '', { primaryTab: 'cong-cu', toolSubTab: 'bazi-liuyao' }],
    ['?tab=hop-ban', '', { primaryTab: 'cong-cu', toolSubTab: 'hop-ban' }],
    ['?tab=khao-gio', '', { primaryTab: 'cong-cu', toolSubTab: 'khao-gio' }],
    ['?tab=tong-quan', '', { primaryTab: 'tong-quan', overviewSubView: 'bat-mach' }],
    ['?tab=tong-quan&sub=chuyen-gia', '', { primaryTab: 'tong-quan', overviewSubView: 'chuyen-gia' }],
    ['?tab=la-so', '', { primaryTab: 'la-so' }],
    ['?tab=cong-cu&sub=hoi-chuyen-gia', '', { primaryTab: 'cong-cu', toolSubTab: 'hoi-chuyen-gia' }],
    ['?tab=cong-cu&sub=chon-ngay', '', { primaryTab: 'cong-cu', toolSubTab: 'chon-ngay' }],
    ['?tab=cong-cu&sub=gieo-que', '', { primaryTab: 'cong-cu', toolSubTab: 'bazi-liuyao' }],
    ['?tab=cong-cu&sub=bat-tu', '', { primaryTab: 'cong-cu', toolSubTab: 'bazi-liuyao' }],
    ['?tab=cong-cu&sub=bazi-liuyao', '', { primaryTab: 'cong-cu', toolSubTab: 'bazi-liuyao' }],
    ['?tab=cong-cu&sub=hop-ban', '', { primaryTab: 'cong-cu', toolSubTab: 'hop-ban' }],
    ['?tab=cong-cu&sub=khao-gio', '', { primaryTab: 'cong-cu', toolSubTab: 'khao-gio' }],
    ['?tab=cong-cu', '', { primaryTab: 'cong-cu', toolSubTab: 'hoi-chuyen-gia' }],
    ['', '#realm=gieo-que', { primaryTab: 'cong-cu', toolSubTab: 'bazi-liuyao' }],
    ['', '#realm=chon-ngay', { primaryTab: 'cong-cu', toolSubTab: 'chon-ngay' }],
    ['', '#tab=hoi-chuyen-gia', { primaryTab: 'cong-cu', toolSubTab: 'hoi-chuyen-gia' }],
    ['', '#tab=tong-quan', { primaryTab: 'tong-quan', overviewSubView: 'bat-mach' }],
    ['', '#step=2', { primaryTab: 'cong-cu', toolSubTab: 'khao-gio' }],
    ['', '', { primaryTab: 'tong-quan', overviewSubView: 'bat-mach' }],
  ])('parsePrimaryTabAndSubView(%s, %s)', (search, hash, expected) => {
    expect(parsePrimaryTabAndSubView(search, hash)).toEqual(expected);
  });

  it('parseTabOverrideFromUrl resolves search and hash tabs without redirecting live tools to bat-mach', () => {
    expect(parseTabOverrideFromUrl('?tab=hoi-chuyen-gia', '')).toBe('hoi-chuyen-gia');
    expect(parseTabOverrideFromUrl('?tab=chon-ngay', '')).toBe('chon-ngay');
    expect(parseTabOverrideFromUrl('?tab=gieo-que', '')).toBe('mo-rong');
    expect(parseTabOverrideFromUrl('?tab=bat-tu', '')).toBe('mo-rong');
    expect(parseTabOverrideFromUrl('?tab=hop-ban', '')).toBe('mo-rong');
    expect(parseTabOverrideFromUrl('?tab=khao-gio', '')).toBe('mo-rong');
    expect(parseTabOverrideFromUrl('?tab=tong-quan', '')).toBe('bat-mach');
    expect(parseTabOverrideFromUrl('?tab=la-so', '')).toBe('la-so');
    expect(parseTabOverrideFromUrl('', '#tab=chon-ngay')).toBe('chon-ngay');
    expect(parseTabOverrideFromUrl('', '#tab=hoi-chuyen-gia')).toBe('hoi-chuyen-gia');
    expect(parseTabOverrideFromUrl('', '')).toBeNull();
  });

  it('serializeProfileToUrl and parseProfileFromUrl preserve live realms cleanly', () => {
    const profile = DEMO_PRESETS[0]!.profile;
    for (const realm of ['chon-ngay', 'gieo-que', 'bat-tu', 'khao-gio', 'tu-vi'] as const) {
      const url = serializeProfileToUrl(profile, 3, { realm });
      const parsed = parseProfileFromUrl(url);
      expect(parsed).not.toBeNull();
      expect(parsed?.realm).toBe(realm);
      expect(parsed?.profile.year).toBe(profile.year);
    }
  });
});
