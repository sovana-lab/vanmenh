import { expect, it } from 'vitest';
import { readDestination } from '../src/east/studioDestination';
// Web v1 prunes legacy hidden surfaces (gieo-que, sau-chuong, hoi-chuyen-gia, chon-ngay)
// and redirects those legacy deep links safely to Luận giải ('plain').
it.each([
  ['?tab=la-so', '#view=plain', 'la-so'],
  ['', '#realm=tu-vi', 'plain'],
  ['', '#realm=gieo-que', 'plain'],
  ['', '#step=2', 'khao-gio'],
  ['?tab=chuyen-gia', '', 'plain'],
  ['?tab=bat-mach', '', 'plain'],
  ['?tab=cong-cu&sub=hop-ban', '', 'hop-ban'],
  ['', '#view=hoi-chuyen-gia', 'plain'],
  ['', '#view=unknown&realm=chon-ngay', 'plain'],
  ['', '#view=chung', 'chung'],
])('resolves %s%s', (search, hash, view) => expect(readDestination(search, hash)).toBe(view));
