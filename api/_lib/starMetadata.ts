import { vanmenhWasm } from './wasmDispatch.js';

export type FiveElementVi = 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';

export const STEM_ELEMENTS: readonly FiveElementVi[] = [
  'Mộc', 'Mộc', 'Hỏa', 'Hỏa', 'Thổ', 'Thổ', 'Kim', 'Kim', 'Thủy', 'Thủy',
] as const;

export const BRANCH_ELEMENTS: readonly FiveElementVi[] = [
  'Thủy', 'Thổ', 'Mộc', 'Mộc', 'Thổ', 'Hỏa', 'Hỏa', 'Thổ', 'Kim', 'Kim', 'Thổ', 'Thủy',
] as const;

export const SHICHEN_TIME_RANGES: readonly string[] = [
  '23:00 – 01:00', '01:00 – 03:00', '03:00 – 05:00', '05:00 – 07:00',
  '07:00 – 09:00', '09:00 – 11:00', '11:00 – 13:00', '13:00 – 15:00',
  '15:00 – 17:00', '17:00 – 19:00', '19:00 – 21:00', '21:00 – 23:00',
] as const;

export function getStarElement(starName: string, branchFallback = 0): FiveElementVi {
  return vanmenhWasm<FiveElementVi>('helpers.starElement', {
    starName,
    branchFallback,
  });
}
