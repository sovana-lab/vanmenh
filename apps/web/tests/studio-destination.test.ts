import { expect, it } from 'vitest';
import { readDestination } from '../src/east/studioDestination';
it.each([
  ['?tab=la-so','#view=plain','la-so'], ['','#realm=tu-vi','plain'],
  ['','#realm=gieo-que','gieo-que'], ['','#step=2','khao-gio'],
  ['?tab=chuyen-gia','','sau-chuong'], ['?tab=bat-mach','','tong-quan'],
  ['?tab=cong-cu&sub=hop-ban','','hop-ban'], ['','#view=hoi-chuyen-gia','hoi-chuyen-gia'],
  ['','#view=unknown&realm=chon-ngay','chon-ngay'], ['','#view=chung','chung'],
])('resolves %s%s', (search, hash, view) => expect(readDestination(search, hash)).toBe(view));
