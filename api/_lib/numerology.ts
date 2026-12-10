import type { FiveElementVi } from './starMetadata.js';
import { vanmenhWasm } from './wasmDispatch.js';

export type SolarElementVi = 'Lửa' | 'Đất' | 'Khí' | 'Nước';

export interface NumerologyPinnacle {
  index: 1 | 2 | 3 | 4;
  number: number;
  startAge: number;
  endAge: number | null;
  isActive: boolean;
  themeVi: string;
}

export interface NumerologyChallenge {
  index: 1 | 2 | 3 | 4;
  number: number;
  themeVi: string;
}

export interface NumerologyResult {
  normalizedName: string;
  lifePath: number;
  lifePathBase: number;
  expression: number | null;
  soulUrge: number | null;
  personality: number | null;
  birthday: number;
  personalYear: number;
  chaldeanExpression: number | null;
  chaldeanCompound: number | null;
  solarSignVi: string;
  solarElementVi: SolarElementVi;
  pinnacles: NumerologyPinnacle[];
  challenges: NumerologyChallenge[];
  karmicDebts: string[];
  lifePathThemeVi: string;
  personalYearThemeVi: string;
}

export interface CrossTraditionConvergenceResult {
  alignmentScore: number;
  headlineVi: string;
  pillars: {
    tuViVi: string;
    batTuVi: string;
    thanSoHocVi: string;
  };
  sharedThemesVi: string[];
  timingPulseVi: string;
  actionableFocusVi: string;
  disclaimerVi: string;
}

export interface NumerologyInput {
  fullName?: string | null | undefined;
  year: number;
  month: number;
  day: number;
  targetYear: number;
}

export interface ConvergenceInput {
  numerology: NumerologyResult;
  targetYear: number;
  isInvariantOnly: boolean;
  ziwei: {
    napAmVi: string;
    menhStars?: string[] | undefined;
    isVoChinhDieu?: boolean | undefined;
    cucNameVi?: string | undefined;
    cucElementVi?: FiveElementVi | null | undefined;
    activeDaiHan?: {
      palaceName: string;
      startAge: number;
      endAge: number;
    } | null | undefined;
  };
  bazi: {
    dayMasterStemVi: string;
    dayMasterElement: FiveElementVi;
    strengthLabelVi: string;
    dungThanElementVi?: FiveElementVi | null | undefined;
    hyThanElementVi?: FiveElementVi | null | undefined;
  };
}

export function reducePythagorean(value: number, keepMasters = true): number {
  return vanmenhWasm<number>('numerology.reducePythagorean', {
    n: Math.trunc(value),
    keepMaster: keepMasters,
  });
}

export function normalizeVietnameseLetters(rawName?: string | null): string {
  return vanmenhWasm<string>('numerology.normalizeLetters', { input: rawName ?? null });
}

export function getWesternSolarSign(month: number, day: number): {
  signVi: string;
  elementVi: SolarElementVi;
} {
  return vanmenhWasm('numerology.westernSolarSign', { month, day });
}

export function computeNumerology(input: NumerologyInput): NumerologyResult {
  return vanmenhWasm('numerology.compute', input);
}

export function buildCrossTraditionConvergence(
  input: ConvergenceInput,
): CrossTraditionConvergenceResult {
  return vanmenhWasm('numerology.convergence', input);
}

export function computeNumerologyAndConvergence(params: {
  fullName?: string | null | undefined;
  year: number;
  month: number;
  day: number;
  targetYear: number;
  isInvariantOnly: boolean;
  ziwei: ConvergenceInput['ziwei'];
  bazi: ConvergenceInput['bazi'];
}): {
  numerology: NumerologyResult;
  convergence: CrossTraditionConvergenceResult;
} {
  return vanmenhWasm('numerology.computeAndConvergence', params);
}
