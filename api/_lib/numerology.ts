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
  personalYearMaster: number | null;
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
  isProvisional?: boolean;
  provisionalNoteVi?: string;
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

const PYTHAGOREAN_VALUES: Readonly<Record<string, number>> = {
  A: 1, J: 1, S: 1,
  B: 2, K: 2, T: 2,
  C: 3, L: 3, U: 3,
  D: 4, M: 4, V: 4,
  E: 5, N: 5, W: 5,
  F: 6, O: 6, X: 6,
  G: 7, P: 7, Y: 7,
  H: 8, Q: 8, Z: 8,
  I: 9, R: 9,
};

const FIVE_ELEMENT_CYCLE: readonly FiveElementVi[] = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'];

const LIFE_PATH_ELEMENT_MAP: Readonly<Record<number, FiveElementVi>> = {
  1: 'Hỏa',
  9: 'Hỏa',
  2: 'Thủy',
  11: 'Thủy',
  3: 'Mộc',
  5: 'Mộc',
  4: 'Thổ',
  6: 'Thổ',
  22: 'Thổ',
  33: 'Thổ',
  7: 'Kim',
  8: 'Kim',
};

const PROVISIONAL_NOTE_VI = 'Tạm tính từ ngày sinh — chưa khóa giờ';

function elementControls(controller: FiveElementVi, target: FiveElementVi): boolean {
  const controllerIdx = FIVE_ELEMENT_CYCLE.indexOf(controller);
  const targetIdx = FIVE_ELEMENT_CYCLE.indexOf(target);
  return controllerIdx >= 0 && targetIdx >= 0 && (controllerIdx + 2) % 5 === targetIdx;
}

function stripFalseHarmonyThemes(themes: readonly string[]): string[] {
  return themes.map((theme) =>
    theme
      .replace(/phối hợp cùng/gi, 'tạo thế tương khắc cần điều hòa với')
      .replace(/đồng điệu với/gi, 'tạo sức căng đối lập cần tiết chế với'),
  );
}

export interface VietnamesePythagoreanTokenResult {
  normalizedName: string;
  expression: number | null;
  soulUrge: number | null;
  personality: number | null;
  expressionSum: number;
  vowelSum: number;
  consonantSum: number;
}

/**
 * Recompute Pythagorean Expression, Soul Urge, and Personality per Vietnamese
 * syllable token before stripping diacritics so `yê` vowels (Nguyễn, Huyền, Yên)
 * and `qu+y` syllables (Quỳnh, Quý, Quyên, Quyết — where `qu` is the `/kw/`
 * labialized consonant onset and `y` is the vowel nucleus) route vowels and
 * consonants accurately.
 */
export function recomputeVietnamesePythagoreanFromTokens(
  fullName?: string | null,
): VietnamesePythagoreanTokenResult | null {
  if (!fullName) return null;
  const tokens = fullName
    .split(/[\s\-]+/)
    .map((token) =>
      token
        .replace(/[đĐ]/g, 'D')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toUpperCase()
        .replace(/[^A-Z]/g, ''),
    )
    .filter(Boolean);

  const normalizedName = tokens.join('');
  if (normalizedName === '') return null;

  let expressionSum = 0;
  let vowelSum = 0;
  let consonantSum = 0;

  for (const tok of tokens) {
    const isQuYOnset = tok.startsWith('QUY');
    for (let i = 0; i < tok.length; i += 1) {
      const ch = tok.charAt(i);
      const val = PYTHAGOREAN_VALUES[ch] ?? 0;
      if (val === 0) continue;
      expressionSum += val;
      const isVowel =
        ch === 'A' ||
        ch === 'E' ||
        ch === 'I' ||
        ch === 'O' ||
        (ch === 'U' && !(isQuYOnset && i === 1)) ||
        (ch === 'Y' &&
          ((isQuYOnset && i === 2) ||
            tok[i + 1] === 'E' ||
            !/[AEIOU]/.test(tok) ||
            (i === tok.length - 1 && i > 0 && !/[AEIOU]/.test(tok.charAt(i - 1)))));
      if (isVowel) {
        vowelSum += val;
      } else {
        consonantSum += val;
      }
    }
  }

  return {
    normalizedName,
    expression: expressionSum > 0 ? reducePythagorean(expressionSum, true) : null,
    soulUrge: vowelSum > 0 ? reducePythagorean(vowelSum, true) : null,
    personality: consonantSum > 0 ? reducePythagorean(consonantSum, true) : null,
    expressionSum,
    vowelSum,
    consonantSum,
  };
}

/**
 * Compute Personal Year (1..9) alongside optional Master Personal Year (11 or 22).
 */
export function computePersonalYearMaster(
  month: number,
  day: number,
  targetYear: number,
): { personalYear: number; personalYearMaster: number | null } {
  const m = reducePythagorean(month, true);
  const d = reducePythagorean(day, true);
  const y = reducePythagorean(targetYear, true);
  const rawMaster = reducePythagorean(m + d + y, true);
  const personalYearMaster = rawMaster === 11 || rawMaster === 22 ? rawMaster : null;
  const personalYear = reducePythagorean(rawMaster, false);
  return { personalYear, personalYearMaster };
}

export function computeNumerology(input: NumerologyInput): NumerologyResult {
  const base = vanmenhWasm<Omit<NumerologyResult, 'personalYearMaster'>>(
    'numerology.compute',
    input,
  );
  const tokenMetrics = recomputeVietnamesePythagoreanFromTokens(input.fullName);
  const { personalYear, personalYearMaster } = computePersonalYearMaster(
    input.month,
    input.day,
    input.targetYear,
  );
  return {
    ...base,
    personalYear,
    personalYearMaster,
    ...(tokenMetrics
      ? {
          expression: tokenMetrics.expression,
          soulUrge: tokenMetrics.soulUrge,
          personality: tokenMetrics.personality,
        }
      : {}),
  };
}

export function buildCrossTraditionConvergence(
  input: ConvergenceInput,
): CrossTraditionConvergenceResult {
  const base = vanmenhWasm<CrossTraditionConvergenceResult>('numerology.convergence', input);
  let score = base.alignmentScore;
  let sharedThemesVi = [...base.sharedThemesVi];

  const lpEl =
    LIFE_PATH_ELEMENT_MAP[input.numerology.lifePath] ??
    LIFE_PATH_ELEMENT_MAP[input.numerology.lifePathBase] ??
    null;
  const dungThanEl = input.bazi.dungThanElementVi ?? null;

  if (lpEl && dungThanEl) {
    if (elementControls(lpEl, dungThanEl)) {
      score = Math.min(56, Math.max(35, base.alignmentScore - 32));
      sharedThemesVi = stripFalseHarmonyThemes(sharedThemesVi);
    } else if (elementControls(dungThanEl, lpEl)) {
      score = Math.min(58, Math.max(38, base.alignmentScore - 22));
      sharedThemesVi = stripFalseHarmonyThemes(sharedThemesVi);
    }
  }

  let headlineVi = base.headlineVi;
  if (input.isInvariantOnly) {
    score = Math.min(score, 62);
    headlineVi = headlineVi.replace(/Độ hội tụ \d+\/100/, `Độ hội tụ ${score}/100`);
    if (!headlineVi.includes(PROVISIONAL_NOTE_VI)) {
      headlineVi = `${headlineVi} · ${PROVISIONAL_NOTE_VI}`;
    }
    return {
      ...base,
      alignmentScore: score,
      headlineVi,
      sharedThemesVi,
      isProvisional: true,
      provisionalNoteVi: PROVISIONAL_NOTE_VI,
    };
  }

  headlineVi = headlineVi.replace(/Độ hội tụ \d+\/100/, `Độ hội tụ ${score}/100`);
  return {
    ...base,
    alignmentScore: score,
    headlineVi,
    sharedThemesVi,
    isProvisional: false,
  };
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
  const numerology = computeNumerology({
    fullName: params.fullName,
    year: params.year,
    month: params.month,
    day: params.day,
    targetYear: params.targetYear,
  });
  const convergence = buildCrossTraditionConvergence({
    numerology,
    targetYear: params.targetYear,
    isInvariantOnly: params.isInvariantOnly,
    ziwei: params.ziwei,
    bazi: params.bazi,
  });
  return { numerology, convergence };
}
