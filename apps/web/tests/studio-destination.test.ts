import { describe, expect, it } from 'vitest';
import {
  readDestination,
  studioState,
  type Destination,
  type StudioDestinationState,
} from '../src/east/studioDestination';

describe('readDestination', () => {
  it.each<[string, string, Destination]>([
    ['', '', 'plain'],
    ['?tab=la-so', '#view=plain', 'la-so'],
    ['', '#realm=tu-vi', 'plain'],
    ['', '#realm=gieo-que', 'gieo-que'],
    ['', '#realm=bat-tu', 'bat-tu'],
    ['', '#realm=chon-ngay', 'chon-ngay'],
    ['', '#realm=khao-gio', 'khao-gio'],
    ['', '#step=2', 'khao-gio'],
    ['?step=2', '', 'khao-gio'],
    ['?tab=chuyen-gia', '', 'plain'],
    ['?tab=sau-chuong', '', 'plain'],
    ['?tab=cung', '', 'plain'],
    ['?tab=bat-mach', '', 'tong-quan'],
    ['?tab=tong-quan', '', 'tong-quan'],
    ['?tab=hoi-chuyen-gia', '', 'hoi-chuyen-gia'],
    ['?tab=chon-ngay', '', 'chon-ngay'],
    ['?tab=gieo-que', '', 'gieo-que'],
    ['?tab=bat-tu', '', 'bat-tu'],
    ['?tab=bazi-liuyao', '', 'bat-tu'],
    ['?tab=bazi-liuyao&sub=gieo-que', '', 'gieo-que'],
    ['?tab=bazi-liuyao&realm=gieo-que', '', 'gieo-que'],
    ['', '#realm=bazi-liuyao&sub=gieo-que', 'gieo-que'],
    ['?tab=hop-ban', '', 'hop-ban'],
    ['?tab=khao-gio', '', 'khao-gio'],
    ['?tab=cong-cu&sub=hoi-chuyen-gia', '', 'hoi-chuyen-gia'],
    ['?tab=cong-cu&sub=chon-ngay', '', 'chon-ngay'],
    ['?tab=cong-cu&sub=gieo-que', '', 'gieo-que'],
    ['?tab=cong-cu&sub=bat-tu', '', 'bat-tu'],
    ['?tab=cong-cu&sub=bazi-liuyao', '', 'bat-tu'],
    ['?tab=cong-cu&sub=hop-ban', '', 'hop-ban'],
    ['?tab=cong-cu&sub=khao-gio', '', 'khao-gio'],
    ['?tab=cong-cu', '', 'hoi-chuyen-gia'],
    ['', '#view=hoi-chuyen-gia', 'hoi-chuyen-gia'],
    ['', '#view=chon-ngay', 'chon-ngay'],
    ['', '#view=gieo-que', 'gieo-que'],
    ['', '#view=bat-tu', 'bat-tu'],
    ['', '#view=hop-ban', 'hop-ban'],
    ['', '#view=khao-gio', 'khao-gio'],
    ['', '#view=tong-quan', 'tong-quan'],
    ['', '#view=la-so', 'la-so'],
    ['', '#view=plain', 'plain'],
    ['', '#view=chung', 'chung'],
    ['', '#view=unknown&realm=chon-ngay', 'chon-ngay'],
    ['', '#view=unknown&realm=gieo-que', 'gieo-que'],
    ['', '#view=unknown&tab=tong-quan', 'tong-quan'],
    ['', '#view=unknown&tab=la-so', 'la-so'],
  ])('resolves %s%s -> %s', (search, hash, view) => {
    expect(readDestination(search, hash)).toBe(view);
  });
});

describe('studioState', () => {
  it.each<[Destination, StudioDestinationState]>([
    [
      'hoi-chuyen-gia',
      {
        primaryTab: 'cong-cu',
        toolSubTab: 'hoi-chuyen-gia',
        section: 'bat-tu',
        inspectorTab: 'tong-quan',
        isInspectorFocused: false,
        studioTier: 'plain',
      },
    ],
    [
      'chon-ngay',
      {
        primaryTab: 'cong-cu',
        toolSubTab: 'chon-ngay',
        section: 'bat-tu',
        inspectorTab: 'tong-quan',
        isInspectorFocused: false,
        studioTier: 'plain',
      },
    ],
    [
      'gieo-que',
      {
        primaryTab: 'cong-cu',
        toolSubTab: 'bazi-liuyao',
        section: 'gieo-que',
        inspectorTab: 'tong-quan',
        isInspectorFocused: false,
        studioTier: 'plain',
      },
    ],
    [
      'bat-tu',
      {
        primaryTab: 'cong-cu',
        toolSubTab: 'bazi-liuyao',
        section: 'bat-tu',
        inspectorTab: 'tong-quan',
        isInspectorFocused: false,
        studioTier: 'plain',
      },
    ],
    [
      'hop-ban',
      {
        primaryTab: 'cong-cu',
        toolSubTab: 'hop-ban',
        section: 'bat-tu',
        inspectorTab: 'tong-quan',
        isInspectorFocused: false,
        studioTier: 'plain',
      },
    ],
    [
      'khao-gio',
      {
        primaryTab: 'cong-cu',
        toolSubTab: 'khao-gio',
        section: 'bat-tu',
        inspectorTab: 'tong-quan',
        isInspectorFocused: false,
        studioTier: 'plain',
      },
    ],
    [
      'tong-quan',
      {
        primaryTab: 'tong-quan',
        toolSubTab: 'bazi-liuyao',
        section: 'bat-tu',
        inspectorTab: 'tong-quan',
        isInspectorFocused: false,
        studioTier: 'plain',
      },
    ],
    [
      'la-so',
      {
        primaryTab: 'la-so',
        toolSubTab: 'bazi-liuyao',
        section: 'bat-tu',
        inspectorTab: 'tong-quan',
        isInspectorFocused: false,
        studioTier: 'board',
      },
    ],
    [
      'plain',
      {
        primaryTab: 'la-so',
        toolSubTab: 'bazi-liuyao',
        section: 'bat-tu',
        inspectorTab: 'tong-quan',
        isInspectorFocused: false,
        studioTier: 'plain',
      },
    ],
    [
      'chung',
      {
        primaryTab: 'la-so',
        toolSubTab: 'bazi-liuyao',
        section: 'bat-tu',
        inspectorTab: 'tong-quan',
        isInspectorFocused: false,
        studioTier: 'plain',
      },
    ],
    [
      'sau-chuong',
      {
        primaryTab: 'la-so',
        toolSubTab: 'bazi-liuyao',
        section: 'bat-tu',
        inspectorTab: 'tong-quan',
        isInspectorFocused: false,
        studioTier: 'plain',
      },
    ],
    [
      'cung',
      {
        primaryTab: 'la-so',
        toolSubTab: 'bazi-liuyao',
        section: 'bat-tu',
        inspectorTab: 'tong-quan',
        isInspectorFocused: false,
        studioTier: 'plain',
      },
    ],
  ])('maps destination %s to shared studio contract', (view, expected) => {
    expect(studioState(view)).toEqual(expected);
  });
});
