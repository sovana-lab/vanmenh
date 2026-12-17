/**
 * Tier 1 Shared Engine Helpers — Bát Tự Can-Chi, Ten-God, Branch Interaction,
 * Annual Resolution, and Fact Collection Primitives.
 *
 * Strict DAG Invariant: imports ONLY Tier 0 (`shared/contracts/`).
 * Zero Tử Vi bleed, zero Node/DOM deps, zero PII.
 */
import type { EvidenceFact } from '../../contracts/groundedReadingTypes.js';

export interface ZbzqHiddenStemInput {
  readonly stemVi: string;
  readonly elementVi?: string | undefined;
  readonly tenGodVi: string;
  readonly weightPct?: number | undefined;
}

export interface ZbzqPillarInput {
  readonly roleVi: string;
  readonly stemVi: string;
  readonly branchVi: string;
  readonly stemElement?: string | undefined;
  readonly branchElement?: string | undefined;
  readonly tenGodStemVi: string;
  readonly hiddenStems: readonly ZbzqHiddenStemInput[];
}

export interface ZbzqLuuNienInput {
  readonly targetYear: number;
  readonly stemVi?: string | undefined;
  readonly branchVi?: string | undefined;
  readonly pillar?: { readonly stemVi?: string | undefined; readonly branchVi?: string | undefined } | undefined;
  readonly stemTenGod?: string | undefined;
  readonly hiddenStems?: readonly ZbzqHiddenStemInput[] | undefined;
}

export interface ZbzqBaziInput {
  readonly dayMasterStemVi?: string | undefined;
  readonly dayMasterElement?: string | undefined;
  readonly strengthClass?: 'THAN_VUONG' | 'THAN_NHUOC' | 'CAN_BANG' | string | undefined;
  readonly strengthLabelVi?: string | undefined;
  readonly pillars: readonly ZbzqPillarInput[];
  readonly luuNien?: ZbzqLuuNienInput | null | undefined;
  readonly dieuHauGodsVi?: readonly string[] | undefined;
  readonly dieuHauSummaryVi?: string | undefined;
}

export type TopicBaziHiddenStemInput = ZbzqHiddenStemInput;
export type TopicBaziPillarInput = ZbzqPillarInput;
export type TopicBaziInput = ZbzqBaziInput;

export interface ResolvedBaziAnnualCanChi {
  readonly targetYear: number;
  readonly stemVi: string;
  readonly branchVi: string;
  readonly stemTenGod: string;
  readonly hiddenMainTenGod: string;
  readonly fromLuuNien: boolean;
}

export interface BranchHitAnalysis {
  readonly definiteHarm: boolean;
  readonly partialTamHinh: boolean;
  readonly hasHop: boolean;
  readonly hasHaiOrPha: boolean;
  readonly harmLabels: readonly string[];
  readonly hopLabels: readonly string[];
}

export interface TamHoiGroupDef {
  readonly branches: readonly [string, string, string];
  readonly elementVi: BaziElementVi;
  readonly seasonVi: 'Đông' | 'Xuân' | 'Hạ' | 'Thu';
  readonly labelVi: string;
}

export interface TamHoiAnalysis {
  readonly hasTamHoi: boolean;
  readonly group: TamHoiGroupDef | null;
  readonly elementVi: BaziElementVi | null;
  readonly seasonVi: TamHoiGroupDef['seasonVi'] | null;
  readonly hoaThanExposed: boolean;
  readonly exposedHoaThanStems: readonly string[];
  readonly fullyTransformed: boolean;
  readonly completedByExtra: boolean;
  readonly explanationVi: string | null;
}

export interface TuanKhongPillarHit {
  readonly source: 'day_pillar' | 'year_pillar';
  readonly pillarIndex: 0 | 1 | 2 | 3;
  readonly roleVi: string;
  readonly stemVi: string;
  readonly branchVi: string;
  readonly stemTenGodVi: string;
  readonly mainHiddenStemVi: string;
  readonly mainTenGodVi: string;
  readonly branchElementVi: BaziElementVi | undefined;
  readonly releasedByClashOrHop: boolean;
  readonly releaseLabels: readonly string[];
}

export interface TuanKhongAnalysis {
  readonly dayTuanKhongBranches: readonly [string, string] | null;
  readonly yearTuanKhongBranches: readonly [string, string] | null;
  readonly dayHits: readonly TuanKhongPillarHit[];
  readonly yearHits: readonly TuanKhongPillarHit[];
  readonly allHits: readonly TuanKhongPillarHit[];
  readonly hasUnresolvedDayHit: boolean;
  readonly hasAnyHit: boolean;
}

export const TAM_HOI_GROUPS: readonly TamHoiGroupDef[] = [
  { branches: ['Hợi', 'Tý', 'Sửu'], elementVi: 'Thủy', seasonVi: 'Đông', labelVi: 'Hợi–Tý–Sửu (Thủy · Đông)' },
  { branches: ['Dần', 'Mão', 'Thìn'], elementVi: 'Mộc', seasonVi: 'Xuân', labelVi: 'Dần–Mão–Thìn (Mộc · Xuân)' },
  { branches: ['Tỵ', 'Ngọ', 'Mùi'], elementVi: 'Hỏa', seasonVi: 'Hạ', labelVi: 'Tỵ–Ngọ–Mùi (Hỏa · Hạ)' },
  { branches: ['Thân', 'Dậu', 'Tuất'], elementVi: 'Kim', seasonVi: 'Thu', labelVi: 'Thân–Dậu–Tuất (Kim · Thu)' },
];

export const BAZI_STEMS = [
  'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý',
] as const;

export const BAZI_BRANCHES = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
] as const;

export const BAZI_ELEMENTS = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'] as const;
export type BaziElementVi = (typeof BAZI_ELEMENTS)[number];

export const STEM_ELEMENT: Readonly<Record<string, BaziElementVi>> = {
  Giáp: 'Mộc', Ất: 'Mộc',
  Bính: 'Hỏa', Đinh: 'Hỏa',
  Mậu: 'Thổ', Kỷ: 'Thổ',
  Canh: 'Kim', Tân: 'Kim',
  Nhâm: 'Thủy', Quý: 'Thủy',
};

export const BRANCH_ELEMENT: Readonly<Record<string, BaziElementVi>> = {
  Tý: 'Thủy', Sửu: 'Thổ', Dần: 'Mộc', Mão: 'Mộc',
  Thìn: 'Thổ', Tỵ: 'Hỏa', Ngọ: 'Hỏa', Mùi: 'Thổ',
  Thân: 'Kim', Dậu: 'Kim', Tuất: 'Thổ', Hợi: 'Thủy',
};

export const FOUR_TOMBS: ReadonlySet<string> = new Set(['Thìn', 'Tuất', 'Sửu', 'Mùi']);
export const LUC_HOP: ReadonlySet<string> = new Set(['0-1', '2-11', '3-10', '4-9', '5-8', '6-7']);
export const HAI_PAIRS: ReadonlySet<string> = new Set(['0-7', '1-6', '2-5', '3-4', '8-11', '9-10']);
export const PHA_PAIRS: ReadonlySet<string> = new Set(['0-9', '3-6', '2-11', '5-8', '1-4', '7-10']);
export const SELF_HINH: ReadonlySet<number> = new Set([4, 6, 9, 11]);
export const STEM_HOP: ReadonlySet<string> = new Set([
  'Giáp-Kỷ', 'Kỷ-Giáp', 'Ất-Canh', 'Canh-Ất', 'Bính-Tân',
  'Tân-Bính', 'Đinh-Nhâm', 'Nhâm-Đinh', 'Mậu-Quý', 'Quý-Mậu',
]);

export const YANG_BLADE: Readonly<Record<string, string>> = {
  Giáp: 'Mão',
  Bính: 'Ngọ',
  Mậu: 'Ngọ',
  Canh: 'Dậu',
  Nhâm: 'Tý',
};

export const HEAVY_ROOTS: Readonly<Record<string, readonly string[]>> = {
  Giáp: ['Dần', 'Hợi', 'Mão'],
  Ất: ['Dần', 'Mão'],
  Bính: ['Dần', 'Ngọ', 'Tỵ'],
  Đinh: ['Ngọ', 'Tỵ'],
  Mậu: ['Dần', 'Mùi', 'Ngọ', 'Sửu', 'Thìn', 'Tuất', 'Tỵ'],
  Kỷ: ['Mùi', 'Ngọ', 'Sửu', 'Thìn', 'Tuất', 'Tỵ'],
  Canh: ['Dậu', 'Thân', 'Tỵ'],
  Tân: ['Dậu', 'Thân'],
  Nhâm: ['Hợi', 'Thân', 'Tý'],
  Quý: ['Hợi', 'Tý'],
};

export const YIN_CS_LIGHT_ROOT: Readonly<Record<string, string>> = {
  Ất: 'Ngọ',
  Đinh: 'Dậu',
  Tân: 'Tý',
  Quý: 'Mão',
};

export const HIDDEN_STEMS_BY_BRANCH: Readonly<
  Record<string, readonly { stemVi: string; weightPct: number }[]>
> = {
  Tý: [{ stemVi: 'Quý', weightPct: 100 }],
  Sửu: [{ stemVi: 'Kỷ', weightPct: 60 }, { stemVi: 'Quý', weightPct: 30 }, { stemVi: 'Tân', weightPct: 10 }],
  Dần: [{ stemVi: 'Giáp', weightPct: 60 }, { stemVi: 'Bính', weightPct: 30 }, { stemVi: 'Mậu', weightPct: 10 }],
  Mão: [{ stemVi: 'Ất', weightPct: 100 }],
  Thìn: [{ stemVi: 'Mậu', weightPct: 60 }, { stemVi: 'Ất', weightPct: 30 }, { stemVi: 'Quý', weightPct: 10 }],
  Tỵ: [{ stemVi: 'Bính', weightPct: 60 }, { stemVi: 'Canh', weightPct: 30 }, { stemVi: 'Mậu', weightPct: 10 }],
  Ngọ: [{ stemVi: 'Đinh', weightPct: 70 }, { stemVi: 'Kỷ', weightPct: 30 }],
  Mùi: [{ stemVi: 'Kỷ', weightPct: 60 }, { stemVi: 'Đinh', weightPct: 30 }, { stemVi: 'Ất', weightPct: 10 }],
  Thân: [{ stemVi: 'Canh', weightPct: 60 }, { stemVi: 'Nhâm', weightPct: 30 }, { stemVi: 'Mậu', weightPct: 10 }],
  Dậu: [{ stemVi: 'Tân', weightPct: 100 }],
  Tuất: [{ stemVi: 'Mậu', weightPct: 60 }, { stemVi: 'Tân', weightPct: 30 }, { stemVi: 'Đinh', weightPct: 10 }],
  Hợi: [{ stemVi: 'Nhâm', weightPct: 70 }, { stemVi: 'Giáp', weightPct: 30 }],
};

export function stemIdx(stemVi: string): number {
  return BAZI_STEMS.indexOf(stemVi as (typeof BAZI_STEMS)[number]);
}

export function branchIdx(branchVi: string): number {
  return BAZI_BRANCHES.indexOf(branchVi as (typeof BAZI_BRANCHES)[number]);
}

export function pairKey(a: number, b: number): string {
  return `${Math.min(a, b)}-${Math.max(a, b)}`;
}

export interface TamHinhGroupDef {
  readonly id: 'VO_AN_CHI_HINH' | 'TRI_THE_CHI_HINH';
  readonly nameVi: string;
  readonly shortNameVi: string;
  readonly branches: readonly [string, string, string];
}

export interface CompletedTamHinhHit {
  readonly id: TamHinhGroupDef['id'];
  readonly nameVi: string;
  readonly shortNameVi: string;
  readonly branches: readonly [string, string, string];
  readonly involvesExtra: boolean;
  readonly completedByExtra: boolean;
}

export const TAM_HINH_GROUPS: readonly TamHinhGroupDef[] = [
  {
    id: 'VO_AN_CHI_HINH',
    nameVi: 'Tam Hình Dần–Tỵ–Thân (Vô Ân Chi Hình)',
    shortNameVi: 'Vô Ân Chi Hình',
    branches: ['Dần', 'Tỵ', 'Thân'],
  },
  {
    id: 'TRI_THE_CHI_HINH',
    nameVi: 'Tam Hình Sửu–Tuất–Mùi (Trì Thế Chi Hình)',
    shortNameVi: 'Trì Thế Chi Hình',
    branches: ['Sửu', 'Tuất', 'Mùi'],
  },
];

export const PARTIAL_TAM_HINH_PAIRS: ReadonlySet<string> = new Set([
  pairKey(branchIdx('Dần'), branchIdx('Tỵ')),
  pairKey(branchIdx('Tỵ'), branchIdx('Thân')),
  pairKey(branchIdx('Dần'), branchIdx('Thân')),
  pairKey(branchIdx('Sửu'), branchIdx('Tuất')),
  pairKey(branchIdx('Tuất'), branchIdx('Mùi')),
  pairKey(branchIdx('Sửu'), branchIdx('Mùi')),
]);

export function isPairPartialTamHinh(b1: string, b2: string): boolean {
  const i1 = branchIdx(b1);
  const i2 = branchIdx(b2);
  return i1 >= 0 && i2 >= 0 && i1 !== i2 && PARTIAL_TAM_HINH_PAIRS.has(pairKey(i1, i2));
}

export function detectCompletedTamHinh(
  branches: readonly string[],
  extraBranch?: string,
): readonly CompletedTamHinhHit[] {
  const baseSet = new Set(branches);
  const fullSet = new Set(extraBranch ? [...branches, extraBranch] : branches);
  const hits: CompletedTamHinhHit[] = [];
  for (const grp of TAM_HINH_GROUPS) {
    if (!grp.branches.every((b) => fullSet.has(b))) continue;
    const involvesExtra = Boolean(extraBranch && grp.branches.includes(extraBranch));
    const completedByExtra = Boolean(involvesExtra && extraBranch && !baseSet.has(extraBranch));
    hits.push({
      id: grp.id,
      nameVi: grp.nameVi,
      shortNameVi: grp.shortNameVi,
      branches: grp.branches,
      involvesExtra,
      completedByExtra,
    });
  }
  return hits;
}

export function isBranchClash(b1: string, b2: string): boolean {
  const i1 = branchIdx(b1);
  const i2 = branchIdx(b2);
  return i1 >= 0 && i2 >= 0 && Math.abs(i1 - i2) === 6;
}

export function isBranchHinh(b1: string, b2: string): boolean {
  const i1 = branchIdx(b1);
  const i2 = branchIdx(b2);
  if (i1 < 0 || i2 < 0) return false;
  if ((b1 === 'Tý' && b2 === 'Mão') || (b1 === 'Mão' && b2 === 'Tý')) return true;
  if (i1 === i2 && SELF_HINH.has(i1)) return true;
  return isPairPartialTamHinh(b1, b2);
}

export function isBranchHop(b1: string, b2: string): boolean {
  const i1 = branchIdx(b1);
  const i2 = branchIdx(b2);
  if (i1 < 0 || i2 < 0) return false;
  if (LUC_HOP.has(pairKey(i1, i2))) return true;
  return i1 !== i2 && i1 % 4 === i2 % 4;
}

export function isStemOvercome(attackerStem: string, defenderStem: string): boolean {
  const aEl = STEM_ELEMENT[attackerStem];
  const dEl = STEM_ELEMENT[defenderStem];
  if (!aEl || !dEl) return false;
  const ai = BAZI_ELEMENTS.indexOf(aEl);
  const di = BAZI_ELEMENTS.indexOf(dEl);
  return (ai + 2) % 5 === di;
}

export function computeTenGod(dmStem: string, targetStem: string): string {
  const dIdx = stemIdx(dmStem);
  const tIdx = stemIdx(targetStem);
  if (dIdx < 0 || tIdx < 0) return '';
  const dEl = Math.floor(dIdx / 2);
  const tEl = Math.floor(tIdx / 2);
  const samePol = dIdx % 2 === tIdx % 2;
  const diff = (tEl - dEl + 5) % 5;
  if (diff === 0) return samePol ? 'Tỷ Kiên' : 'Kiếp Tài';
  if (diff === 1) return samePol ? 'Thực Thần' : 'Thương Quan';
  if (diff === 2) return samePol ? 'Thiên Tài' : 'Chính Tài';
  if (diff === 3) return samePol ? 'Thất Sát' : 'Chính Quan';
  return samePol ? 'Thiên Ấn' : 'Chính Ấn';
}

export function computeAnnualCanChi(year: number): { stemVi: string; branchVi: string } {
  const sIdx = (((year - 4) % 10) + 10) % 10;
  const bIdx = (((year - 4) % 12) + 12) % 12;
  return { stemVi: BAZI_STEMS[sIdx]!, branchVi: BAZI_BRANCHES[bIdx]! };
}

export function hasValidFourPillars(bazi: ZbzqBaziInput | undefined): bazi is ZbzqBaziInput {
  if (!bazi?.pillars || bazi.pillars.length !== 4) return false;
  return bazi.pillars.every(
    (p) => Boolean(p && p.stemVi && p.branchVi && p.stemVi !== '—' && p.branchVi !== '—' && branchIdx(p.branchVi) >= 0),
  );
}

export function findNatalProtectionForClash(
  pillars: readonly ZbzqPillarInput[],
  targetIdx: 1 | 2,
  annualBranch: string,
): string | null {
  const roles = ['năm', 'tháng', 'ngày', 'giờ'];
  const targetBranch = pillars[targetIdx]!.branchVi;
  for (let i = 0; i < pillars.length; i++) {
    if (i === targetIdx) continue;
    const other = pillars[i]!.branchVi;
    if (isBranchHop(other, targetBranch)) {
      return `chi ${roles[i]} ${other} hợp giữ chi ${roles[targetIdx]} ${targetBranch}`;
    }
    if (isBranchHop(other, annualBranch)) {
      return `chi ${roles[i]} ${other} hợp giữ chi lưu niên ${annualBranch}`;
    }
  }
  return null;
}

export function resolveBaziAnnualCanChi(
  bazi: ZbzqBaziInput | undefined,
  targetYearFallback?: number,
  dmStemOverride?: string,
): ResolvedBaziAnnualCanChi | null {
  const resolvedYear =
    typeof targetYearFallback === 'number' && Number.isInteger(targetYearFallback)
      ? targetYearFallback
      : typeof bazi?.luuNien?.targetYear === 'number' && Number.isInteger(bazi.luuNien.targetYear)
        ? bazi.luuNien.targetYear
        : undefined;
  if (resolvedYear === undefined) return null;

  const baseDmStem = bazi?.dayMasterStemVi || bazi?.pillars?.[2]?.stemVi || '';
  const dmStem = dmStemOverride || baseDmStem;
  const isDmOverridden = Boolean(dmStemOverride && dmStemOverride !== baseDmStem);
  const luuNienMatchesYear =
    bazi?.luuNien != null && bazi.luuNien.targetYear === resolvedYear;
  const rawStem = luuNienMatchesYear
    ? (bazi.luuNien?.stemVi ?? bazi.luuNien?.pillar?.stemVi)
    : undefined;
  const rawBranch = luuNienMatchesYear
    ? (bazi.luuNien?.branchVi ?? bazi.luuNien?.pillar?.branchVi)
    : undefined;

  const hasMatchingRaw = Boolean(rawStem && rawBranch && stemIdx(rawStem) >= 0 && branchIdx(rawBranch) >= 0);
  const derived = hasMatchingRaw ? undefined : computeAnnualCanChi(resolvedYear);
  const stemVi = hasMatchingRaw ? rawStem! : (derived?.stemVi ?? '');
  const branchVi = hasMatchingRaw ? rawBranch! : (derived?.branchVi ?? '');
  if (!stemVi || !branchVi) return null;

  const stemTenGod =
    (!isDmOverridden && hasMatchingRaw && bazi?.luuNien?.stemTenGod) ||
    (dmStem ? computeTenGod(dmStem, stemVi) : '');
  const hiddenMainTenGod =
    (!isDmOverridden && hasMatchingRaw && bazi?.luuNien?.hiddenStems?.[0]?.tenGodVi) ||
    (dmStem ? computeTenGod(dmStem, HIDDEN_STEMS_BY_BRANCH[branchVi]?.[0]?.stemVi ?? '') : '');

  return {
    targetYear: resolvedYear,
    stemVi,
    branchVi,
    stemTenGod,
    hiddenMainTenGod,
    fromLuuNien: hasMatchingRaw,
  };
}

export function collectBaziAnnualContactLabels(
  bazi: ZbzqBaziInput | undefined,
  targetYearFallback?: number,
): readonly string[] {
  if (!hasValidFourPillars(bazi)) return [];
  const [yr, mo, dy, hr] = bazi.pillars as readonly [
    ZbzqPillarInput,
    ZbzqPillarInput,
    ZbzqPillarInput,
    ZbzqPillarInput,
  ];
  const dmStem = bazi.dayMasterStemVi || dy.stemVi;
  const annual = resolveBaziAnnualCanChi(bazi, targetYearFallback, dmStem);
  if (!annual) return [];

  const labels: string[] = [];
  const clashMonth = isBranchClash(annual.branchVi, mo.branchVi);
  const clashDay = isBranchClash(annual.branchVi, dy.branchVi);
  const hinhMonth = isBranchHinh(annual.branchVi, mo.branchVi);
  const hinhDay = isBranchHinh(annual.branchVi, dy.branchVi);
  const tkdxMonth = isStemOvercome(annual.stemVi, mo.stemVi) && clashMonth;
  const tkdxDay = isStemOvercome(annual.stemVi, dy.stemVi) && clashDay;
  const monthProtect = clashMonth ? findNatalProtectionForClash(bazi.pillars, 1, annual.branchVi) : null;
  const dayProtect = clashDay ? findNatalProtectionForClash(bazi.pillars, 2, annual.branchVi) : null;

  if (tkdxMonth) {
    labels.push(
      `Thiên Khắc Địa Xung giữa lưu niên ${annual.stemVi} ${annual.branchVi} và trụ tháng ${mo.stemVi} ${mo.branchVi}${monthProtect ? ` (có giải xung: ${monthProtect})` : ''}`,
    );
  } else if (clashMonth) {
    labels.push(
      `lục xung giữa chi lưu niên ${annual.branchVi} và chi tháng ${mo.branchVi}${monthProtect ? ` (có giải xung: ${monthProtect})` : ''}`,
    );
  } else if (hinhMonth) {
    labels.push(`hình giữa chi lưu niên ${annual.branchVi} và chi tháng ${mo.branchVi}`);
  }

  if (tkdxDay) {
    labels.push(
      `Thiên Khắc Địa Xung giữa lưu niên ${annual.stemVi} ${annual.branchVi} và trụ ngày ${dy.stemVi} ${dy.branchVi}${dayProtect ? ` (có giải xung: ${dayProtect})` : ''}`,
    );
  } else if (clashDay) {
    labels.push(
      `lục xung giữa chi lưu niên ${annual.branchVi} và chi ngày ${dy.branchVi}${dayProtect ? ` (có giải xung: ${dayProtect})` : ''}`,
    );
  } else if (hinhDay) {
    labels.push(`hình giữa chi lưu niên ${annual.branchVi} và chi ngày ${dy.branchVi}`);
  }

  // Exact classical branch contacts across all 4 natal pillars (xung/hình on năm/giờ + lục phá/lục hại/bán tam hợp/lục hợp)
  const allPillarSpecs: readonly [string, ZbzqPillarInput, boolean][] = [
    ['năm', yr, false],
    ['tháng', mo, true],
    ['ngày', dy, true],
    ['giờ', hr, false],
  ];
  const aIdx = branchIdx(annual.branchVi);
  if (aIdx >= 0) {
    for (const [role, p, alreadyCoveredClashHinh] of allPillarSpecs) {
      const pIdx = branchIdx(p.branchVi);
      if (pIdx < 0) continue;
      const pk = pairKey(aIdx, pIdx);
      if (!alreadyCoveredClashHinh) {
        if (Math.abs(aIdx - pIdx) === 6) {
          labels.push(`lục xung ${annual.branchVi}–${p.branchVi} giữa chi lưu niên và trụ ${role} ${p.stemVi} ${p.branchVi}`);
        } else if (aIdx === pIdx && SELF_HINH.has(aIdx)) {
          labels.push(`tự hình ${annual.branchVi}–${p.branchVi} giữa chi lưu niên và trụ ${role} ${p.stemVi} ${p.branchVi}`);
        } else if (isBranchHinh(annual.branchVi, p.branchVi)) {
          labels.push(`tương hình ${annual.branchVi}–${p.branchVi} giữa chi lưu niên và trụ ${role} ${p.stemVi} ${p.branchVi}`);
        }
      }
      if (PHA_PAIRS.has(pk)) {
        labels.push(`lục phá ${annual.branchVi}–${p.branchVi} giữa chi lưu niên và trụ ${role} ${p.stemVi} ${p.branchVi}`);
      }
      if (HAI_PAIRS.has(pk)) {
        labels.push(`lục hại ${annual.branchVi}–${p.branchVi} giữa chi lưu niên và trụ ${role} ${p.stemVi} ${p.branchVi}`);
      }
      if (LUC_HOP.has(pk)) {
        labels.push(`lục hợp ${annual.branchVi}–${p.branchVi} giữa chi lưu niên và trụ ${role} ${p.stemVi} ${p.branchVi}`);
      } else if (aIdx !== pIdx && aIdx % 4 === pIdx % 4) {
        labels.push(`bán tam hợp ${annual.branchVi}–${p.branchVi} giữa chi lưu niên và trụ ${role} ${p.stemVi} ${p.branchVi}`);
      }
    }
  }

  const completedTamHinhHits = detectCompletedTamHinh(
    [yr.branchVi, mo.branchVi, dy.branchVi, hr.branchVi],
    annual.branchVi,
  );
  for (const hit of completedTamHinhHits) {
    if (hit.involvesExtra) {
      labels.push(`tam hình đủ bộ ${hit.branches.join('–')} (${hit.shortNameVi})`);
    }
  }

  const exposedSpecs: readonly [string, ZbzqPillarInput][] = [
    ['năm', yr],
    ['tháng', mo],
    ['giờ', hr],
  ];
  for (const [role, p] of exposedSpecs) {
    if (STEM_HOP.has(`${annual.stemVi}-${p.stemVi}`)) {
      labels.push(`can lưu niên ${annual.stemVi} hợp can trụ ${role} ${p.stemVi} (${p.tenGodStemVi})`);
    }
  }
  return labels;
}

export function analyzeBranchHits(
  pillars: readonly ZbzqPillarInput[],
  targetIdx: 1 | 2,
): BranchHitAnalysis {
  const all = pillars.map((p) => p.branchVi);
  const roles = ['năm', 'tháng', 'ngày', 'giờ'];
  const target = all[targetIdx] ?? '';
  const tIdx = branchIdx(target);
  if (tIdx < 0) {
    return {
      definiteHarm: false,
      partialTamHinh: false,
      hasHop: false,
      hasHaiOrPha: false,
      harmLabels: [],
      hopLabels: [],
    };
  }
  const set = new Set(all);
  const harmLabels: string[] = [];
  const hopLabels: string[] = [];
  let hasHaiOrPha = false;

  for (let i = 0; i < 4; i++) {
    if (i === targetIdx) continue;
    const other = all[i] ?? '';
    const oIdx = branchIdx(other);
    if (oIdx < 0) continue;
    const pk = pairKey(tIdx, oIdx);
    if (Math.abs(tIdx - oIdx) === 6) {
      harmLabels.push(`lục xung giữa chi ${roles[targetIdx]} ${target} và chi ${roles[i]} ${other}`);
    }
    if ((target === 'Tý' && other === 'Mão') || (target === 'Mão' && other === 'Tý')) {
      harmLabels.push(`tương hình Tý–Mão giữa chi ${roles[targetIdx]} ${target} và chi ${roles[i]} ${other}`);
    }
    if (tIdx === oIdx && SELF_HINH.has(tIdx)) {
      harmLabels.push(`tự hình ${target}–${other} giữa chi ${roles[targetIdx]} và chi ${roles[i]}`);
    }
    if (LUC_HOP.has(pk)) hopLabels.push(`lục hợp ${target}–${other}`);
    else if (tIdx !== oIdx && tIdx % 4 === oIdx % 4) hopLabels.push(`bán tam hợp ${target}–${other}`);
    if (HAI_PAIRS.has(pk) || PHA_PAIRS.has(pk)) hasHaiOrPha = true;
  }

  const fullDanTyThan = ['Dần', 'Tỵ', 'Thân'].includes(target) && ['Dần', 'Tỵ', 'Thân'].every((b) => set.has(b));
  const fullSuuTuatMui = ['Sửu', 'Tuất', 'Mùi'].includes(target) && ['Sửu', 'Tuất', 'Mùi'].every((b) => set.has(b));
  if (fullDanTyThan) harmLabels.push('tam hình đủ bộ Dần–Tỵ–Thân');
  if (fullSuuTuatMui) harmLabels.push('tam hình đủ bộ Sửu–Tuất–Mùi');

  const partialTamHinh = !fullDanTyThan && !fullSuuTuatMui && (
    (target === 'Dần' && set.has('Tỵ')) ||
    (target === 'Tỵ' && (set.has('Dần') || set.has('Thân'))) ||
    (target === 'Thân' && set.has('Tỵ')) ||
    (target === 'Sửu' && set.has('Tuất')) ||
    (target === 'Tuất' && (set.has('Sửu') || set.has('Mùi'))) ||
    (target === 'Mùi' && set.has('Tuất'))
  );

  return {
    definiteHarm: harmLabels.length > 0,
    partialTamHinh,
    hasHop: hopLabels.length > 0,
    hasHaiOrPha,
    harmLabels,
    hopLabels,
  };
}

export function analyzeTamHoi(
  pillars: readonly ZbzqPillarInput[],
  extra?: { branchVi?: string; stemVi?: string },
): TamHoiAnalysis {
  const natalBranches = pillars
    .map((p) => p?.branchVi)
    .filter((b): b is string => Boolean(b && branchIdx(b) >= 0));
  const extraBranch = extra?.branchVi && branchIdx(extra.branchVi) >= 0 ? extra.branchVi : undefined;
  const natalBranchSet = new Set(natalBranches);
  const allBranchSet = new Set(extraBranch ? [...natalBranches, extraBranch] : natalBranches);

  const matchedGroup = TAM_HOI_GROUPS.find((grp) => grp.branches.every((b) => allBranchSet.has(b))) ?? null;
  if (!matchedGroup) {
    return {
      hasTamHoi: false,
      group: null,
      elementVi: null,
      seasonVi: null,
      hoaThanExposed: false,
      exposedHoaThanStems: [],
      fullyTransformed: false,
      completedByExtra: false,
      explanationVi: null,
    };
  }

  const natalStems = pillars
    .map((p) => p?.stemVi)
    .filter((s): s is string => Boolean(s && stemIdx(s) >= 0));
  const extraStem = extra?.stemVi && stemIdx(extra.stemVi) >= 0 ? extra.stemVi : undefined;
  const allStems = extraStem ? [...natalStems, extraStem] : natalStems;
  const exposedHoaThanStems = [...new Set(allStems.filter((s) => STEM_ELEMENT[s] === matchedGroup.elementVi))];
  const hoaThanExposed = exposedHoaThanStems.length > 0;
  const fullyTransformed = hoaThanExposed;
  const completedByExtra = !matchedGroup.branches.every((b) => natalBranchSet.has(b));

  const explanationVi = fullyTransformed
    ? `Hội đủ Tam Hội ${matchedGroup.labelVi} và có can ${exposedHoaThanStems.join(', ')} (${matchedGroup.elementVi}) thấu lộ làm Hóa Thần nên hóa cục ${matchedGroup.elementVi} hoàn chỉnh.`
    : `Hội đủ ba chi ${matchedGroup.branches.join('–')} (${matchedGroup.seasonVi}) tụ phương khí ${matchedGroup.elementVi}, nhưng thiếu thiên can hành ${matchedGroup.elementVi} thấu lộ làm Hóa Thần nên chỉ tụ khí theo mùa mà chưa hóa cục hoàn toàn.`;

  return {
    hasTamHoi: true,
    group: matchedGroup,
    elementVi: matchedGroup.elementVi,
    seasonVi: matchedGroup.seasonVi,
    hoaThanExposed,
    exposedHoaThanStems,
    fullyTransformed,
    completedByExtra,
    explanationVi,
  };
}

export function computeTuanKhongBranches(
  stemVi: string,
  branchVi: string,
): readonly [string, string] | null {
  const s = stemIdx(stemVi);
  const b = branchIdx(branchVi);
  if (s < 0 || b < 0 || s % 2 !== b % 2) return null;
  const start = ((b - s) % 12 + 12) % 12;
  return [BAZI_BRANCHES[(start + 10) % 12]!, BAZI_BRANCHES[(start + 11) % 12]!];
}

export function analyzeTuanKhong(
  pillars: readonly ZbzqPillarInput[],
  dmStemOverride?: string,
): TuanKhongAnalysis {
  const defaultRoles = ['Năm', 'Tháng', 'Ngày', 'Giờ'] as const;
  const isValidPillar = (p: ZbzqPillarInput | undefined): p is ZbzqPillarInput =>
    Boolean(
      p &&
        p.stemVi &&
        p.branchVi &&
        p.stemVi !== '—' &&
        p.branchVi !== '—' &&
        stemIdx(p.stemVi) >= 0 &&
        branchIdx(p.branchVi) >= 0,
    );

  const yr = pillars[0];
  const dy = pillars[2];
  const dayTuanKhongBranches = isValidPillar(dy)
    ? computeTuanKhongBranches(dy.stemVi, dy.branchVi)
    : null;
  const yearTuanKhongBranches = isValidPillar(yr)
    ? computeTuanKhongBranches(yr.stemVi, yr.branchVi)
    : null;
  const dmStem =
    dmStemOverride && stemIdx(dmStemOverride) >= 0
      ? dmStemOverride
      : isValidPillar(dy)
        ? dy.stemVi
        : '';

  const collectHits = (
    source: 'day_pillar' | 'year_pillar',
    emptyBranches: readonly [string, string] | null,
    targetIndices: readonly (0 | 1 | 2 | 3)[],
  ): TuanKhongPillarHit[] => {
    if (!emptyBranches) return [];
    const hits: TuanKhongPillarHit[] = [];
    for (const idx of targetIndices) {
      const p = pillars[idx];
      if (!isValidPillar(p)) continue;
      if (!emptyBranches.includes(p.branchVi)) continue;

      const bIdx = branchIdx(p.branchVi);
      const mainHiddenStemVi = HIDDEN_STEMS_BY_BRANCH[p.branchVi]?.[0]?.stemVi ?? '';
      const mainTenGodVi = dmStem && mainHiddenStemVi ? computeTenGod(dmStem, mainHiddenStemVi) : '';
      const stemTenGodVi = dmStemOverride
        ? idx === 2
          ? 'Nhật Chủ'
          : computeTenGod(dmStem, p.stemVi)
        : p.tenGodStemVi || (idx === 2 ? 'Nhật Chủ' : dmStem ? computeTenGod(dmStem, p.stemVi) : '');
      const branchElementVi = BRANCH_ELEMENT[p.branchVi];

      const releaseLabels: string[] = [];
      for (let j = 0; j < Math.min(4, pillars.length); j++) {
        if (j === idx) continue;
        const other = pillars[j];
        if (!isValidPillar(other)) continue;
        const oIdx = branchIdx(other.branchVi);
        const otherRole = (other.roleVi || defaultRoles[j]!).toLowerCase();
        if (isBranchClash(p.branchVi, other.branchVi)) {
          releaseLabels.push(`chi ${otherRole} ${other.branchVi} lục xung ${p.branchVi} giải Không`);
        } else if (bIdx >= 0 && oIdx >= 0 && LUC_HOP.has(pairKey(bIdx, oIdx))) {
          releaseLabels.push(`chi ${otherRole} ${other.branchVi} lục hợp ${p.branchVi} giải Không`);
        }
      }

      hits.push({
        source,
        pillarIndex: idx,
        roleVi: p.roleVi || defaultRoles[idx]!,
        stemVi: p.stemVi,
        branchVi: p.branchVi,
        stemTenGodVi,
        mainHiddenStemVi,
        mainTenGodVi,
        branchElementVi,
        releasedByClashOrHop: releaseLabels.length > 0,
        releaseLabels,
      });
    }
    return hits;
  };

  const dayHits = collectHits('day_pillar', dayTuanKhongBranches, [0, 1, 3]);
  const yearHits = collectHits('year_pillar', yearTuanKhongBranches, [1, 2, 3]);
  const allHits = [...dayHits, ...yearHits];

  return {
    dayTuanKhongBranches,
    yearTuanKhongBranches,
    dayHits,
    yearHits,
    allHits,
    hasUnresolvedDayHit: dayHits.some((h) => !h.releasedByClashOrHop),
    hasAnyHit: allHits.length > 0,
  };
}

export function collectBaziFacts(
  bazi: ZbzqBaziInput | undefined,
  hourKnown: boolean,
  targetBranchIndex?: 1 | 2,
  annualTargetYear?: number,
): { facts: EvidenceFact[]; pillarFactIds: string[]; interactionFactIds: string[] } {
  const facts: EvidenceFact[] = [];
  const pillarFactIds: string[] = [];
  const interactionFactIds: string[] = [];
  if (!bazi?.pillars || bazi.pillars.length === 0) {
    return { facts, pillarFactIds, interactionFactIds };
  }

  const maxPillars = hourKnown ? Math.min(4, bazi.pillars.length) : Math.min(3, bazi.pillars.length);
  const roleKeys = ['year', 'month', 'day', 'hour'] as const;

  for (let i = 0; i < maxPillars; i++) {
    const p = bazi.pillars[i];
    if (!p || !p.stemVi || !p.branchVi || p.stemVi === '—' || p.branchVi === '—') continue;
    const roleKey = roleKeys[i]!;
    const pFactId = `bazi:pillar:${roleKey}`;
    pillarFactIds.push(pFactId);
    facts.push({
      factId: pFactId,
      system: 'bazi-zbzq',
      kind: 'bazi_pillar',
      pillarRoleVi: p.roleVi,
      stemVi: p.stemVi,
      branchVi: p.branchVi,
      tenGodVi: p.tenGodStemVi,
      summaryVi: `Trụ ${p.roleVi}: ${p.stemVi} ${p.branchVi}${p.tenGodStemVi ? ` (${p.tenGodStemVi})` : ''}.`,
    });

    const mainHidden = p.hiddenStems?.[0];
    if (mainHidden?.stemVi && mainHidden.tenGodVi) {
      const hFactId = `bazi:hidden:${roleKey}:main`;
      pillarFactIds.push(hFactId);
      facts.push({
        factId: hFactId,
        system: 'bazi-zbzq',
        kind: 'bazi_hidden_stem',
        pillarRoleVi: p.roleVi,
        branchVi: p.branchVi,
        stemVi: mainHidden.stemVi,
        tenGodVi: mainHidden.tenGodVi,
        summaryVi: `Tàng can chính chi ${p.roleVi.toLowerCase()} ${p.branchVi}: ${mainHidden.stemVi} (${mainHidden.tenGodVi}).`,
      });
    }
  }

  if (hourKnown && bazi.strengthClass) {
    facts.push({
      factId: 'bazi:strength',
      system: 'bazi-zbzq',
      kind: 'bazi_strength',
      summaryVi: `Thân vượng/nhược Bát Tự: ${bazi.strengthLabelVi ?? bazi.strengthClass}.`,
    });
  }

  if (hourKnown && targetBranchIndex !== undefined && hasValidFourPillars(bazi)) {
    const hits = analyzeBranchHits(bazi.pillars, targetBranchIndex);
    hits.harmLabels.forEach((label, idx) => {
      const id = `bazi:interaction:harm:${idx + 1}`;
      interactionFactIds.push(id);
      facts.push({
        factId: id,
        system: 'bazi-zbzq',
        kind: 'bazi_interaction',
        summaryVi: `Tương tác hình/xung Bát Tự: ${label}.`,
      });
    });
    hits.hopLabels.forEach((label, idx) => {
      const id = `bazi:interaction:hop:${idx + 1}`;
      interactionFactIds.push(id);
      facts.push({
        factId: id,
        system: 'bazi-zbzq',
        kind: 'bazi_interaction',
        summaryVi: `Tương tác hội hợp Bát Tự: ${label}.`,
      });
    });
  }

  if (hourKnown && annualTargetYear !== undefined && hasValidFourPillars(bazi)) {
    const resolvedAnnual = resolveBaziAnnualCanChi(bazi, annualTargetYear);
    if (resolvedAnnual) {
      const annualPillarId = 'bazi:annual:pillar';
      pillarFactIds.push(annualPillarId);
      facts.push({
        factId: annualPillarId,
        system: 'bazi-zbzq',
        kind: 'bazi_annual',
        pillarRoleVi: 'Lưu Niên',
        stemVi: resolvedAnnual.stemVi,
        branchVi: resolvedAnnual.branchVi,
        ...(resolvedAnnual.stemTenGod ? { tenGodVi: resolvedAnnual.stemTenGod } : {}),
        summaryVi: `Lưu niên Bát Tự năm ${resolvedAnnual.targetYear}: ${resolvedAnnual.stemVi} ${resolvedAnnual.branchVi}${resolvedAnnual.stemTenGod ? ` (${resolvedAnnual.stemTenGod})` : ''}.`,
      });

      const contactLabels = collectBaziAnnualContactLabels(bazi, resolvedAnnual.targetYear);
      contactLabels.forEach((label, idx) => {
        const contactId = `bazi:annual:contact:${idx + 1}`;
        interactionFactIds.push(contactId);
        facts.push({
          factId: contactId,
          system: 'bazi-zbzq',
          kind: 'bazi_annual',
          stemVi: resolvedAnnual.stemVi,
          branchVi: resolvedAnnual.branchVi,
          summaryVi: `Tiếp xúc lưu niên năm ${resolvedAnnual.targetYear}: ${label}.`,
        });
      });
    }
  }

  return { facts, pillarFactIds, interactionFactIds };
}
