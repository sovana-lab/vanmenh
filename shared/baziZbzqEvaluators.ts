/**
 * Independent Classical Bát Tự Evaluators strictly grounded in Tử Bình Chân Thuyên
 * (子平真詮, Thanh · Thẩm Hiếu Chiêm) — single source of truth shared 1-to-1 by:
 * - Server grounded reading pipeline & MCP Oracle (`shared/topicEvidenceCore.ts`)
 * - Web continuous-reading cross-checks & 3-pillar DateReading (`baziCrossCheck.ts`, `PlainReadingView.tsx`)
 *
 * Hard invariants:
 * - ZERO Tử Vi / Tân Biên sources, terms, or bleed.
 * - ZERO PII, ZERO Node/DOM deps, ZERO fatalistic/medical prose.
 * - Unknown-hour day-only mode strictly reads ONLY pillars[0..2], never outputs Thân Vượng/Nhược,
 *   always enforces `baziDirection: 'undetermined'` and `crossCheck: null`.
 */
import type { IndependentDirection } from './groundedReadingTypes.js';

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

export interface CungThongDieuHauResult {
  readonly sourceId: 'CTBG-DIEU-HAU';
  readonly sourceVi: string;
  readonly summaryVi: string;
  readonly primaryStemsVi: readonly string[];
  readonly exposedStemsVi: readonly string[];
  readonly hiddenStemsVi: readonly string[];
  readonly annualMatchedStemsVi: readonly string[];
  readonly presenceStatus:
    | 'exposed_in_chart'
    | 'hidden_in_chart'
    | 'missing_in_chart'
    | 'summary_only';
}

export interface ResolvedBaziAnnualCanChi {
  readonly targetYear: number;
  readonly stemVi: string;
  readonly branchVi: string;
  readonly stemTenGod: string;
  readonly hiddenMainTenGod: string;
  readonly fromLuuNien: boolean;
}

export interface ZbzqTopicEval {
  readonly direction: IndependentDirection;
  readonly summaryVi: string;
  readonly anchorVi: string;
  readonly sourceId: string;
  readonly sourceVi: string;
  readonly flipVi: string;
  readonly ruleId?: string;
  readonly conditionVi?: string;
  readonly term?: string;
  readonly factIds: readonly string[];
  readonly pendingSourceAudit?: boolean;
}

export interface DayOnlyBaziObservation {
  readonly observationId: string;
  readonly titleVi: string;
  readonly textVi: string;
  readonly sourceId: string;
  readonly citationVi: string;
}

export interface DayOnlyBaziCaveat {
  readonly caveatId: 'LATE_ZI_23_24_ROLLOVER' | 'SOLAR_TERM_BOUNDARY_SHIFT' | 'HOUR_PILLAR_SWING_NOTE';
  readonly titleVi: string;
  readonly textVi: string;
}

export interface DayOnlyBaziReport {
  readonly baziDirection: 'undetermined';
  readonly crossCheck: null;
  readonly strengthVerdictSuppressed: true;
  readonly monthPatternGroup: 'thuan_dung' | 'nghich_dung' | 'unknown';
  readonly seasonalAlignment: 'dac_lenh' | 'that_lenh' | 'unknown';
  readonly threePillarRootStatus:
    | 'confirmed_heavy_root_in_3_pillars'
    | 'confirmed_light_root_in_3_pillars'
    | 'unconfirmed_no_root_in_3_pillars_hour_may_supply';
  readonly revealedMonthHiddenOnYearMonth: readonly string[];
  readonly threePillarMonthHarmCount: number;
  readonly observations: readonly DayOnlyBaziObservation[];
  readonly caveats: readonly DayOnlyBaziCaveat[];
  readonly sourceSummaryVi: string;
}

const STEMS = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'] as const;
const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;
const ELEMENTS = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'] as const;
type ElementVi = (typeof ELEMENTS)[number];

const STEM_ELEMENT: Readonly<Record<string, ElementVi>> = {
  Giáp: 'Mộc', Ất: 'Mộc',
  Bính: 'Hỏa', Đinh: 'Hỏa',
  Mậu: 'Thổ', Kỷ: 'Thổ',
  Canh: 'Kim', Tân: 'Kim',
  Nhâm: 'Thủy', Quý: 'Thủy',
};

const BRANCH_ELEMENT: Readonly<Record<string, ElementVi>> = {
  Tý: 'Thủy', Sửu: 'Thổ', Dần: 'Mộc', Mão: 'Mộc',
  Thìn: 'Thổ', Tỵ: 'Hỏa', Ngọ: 'Hỏa', Mùi: 'Thổ',
  Thân: 'Kim', Dậu: 'Kim', Tuất: 'Thổ', Hợi: 'Thủy',
};

const FOUR_TOMBS = new Set(['Thìn', 'Tuất', 'Sửu', 'Mùi']);
const LUC_HOP = new Set(['0-1', '2-11', '3-10', '4-9', '5-8', '6-7']);
const SELF_HINH = new Set([4, 6, 9, 11]);
const STEM_HOP = new Set([
  'Giáp-Kỷ', 'Kỷ-Giáp', 'Ất-Canh', 'Canh-Ất', 'Bính-Tân',
  'Tân-Bính', 'Đinh-Nhâm', 'Nhâm-Đinh', 'Mậu-Quý', 'Quý-Mậu',
]);

const YANG_BLADE: Readonly<Record<string, string>> = {
  Giáp: 'Mão',
  Bính: 'Ngọ',
  Mậu: 'Ngọ',
  Canh: 'Dậu',
  Nhâm: 'Tý',
};

const HEAVY_ROOTS: Readonly<Record<string, readonly string[]>> = {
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

const YIN_CS_LIGHT_ROOT: Readonly<Record<string, string>> = {
  Ất: 'Ngọ',
  Đinh: 'Dậu',
  Tân: 'Tý',
  Quý: 'Mão',
};

const HIDDEN_STEMS_BY_BRANCH: Readonly<Record<string, readonly { stemVi: string; weightPct: number }[]>> = {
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

const SOURCE_LABELS: Readonly<Record<string, string>> = {
  'ZBZQ-DUNG-THAN':
    'Tử Bình Chân Thuyên, mục Luận dụng thần, Luận dụng thần thành bại cứu ứng và Luận dụng thần thuần tạp.',
  'ZBZQ-HINH-XUNG':
    'Tử Bình Chân Thuyên, mục Luận hình xung hội hợp giải pháp.',
  'ZBZQ-CAN-CHI-THONG-CAN':
    'Tử Bình Chân Thuyên, mục Luận âm dương sinh tử (L44) và Luận thập can đắc thời bất vượng thất thời bất nhược (L74–L80).',
  'ZBZQ-KIEN-LOC-DUONG-NHAN':
    'Tử Bình Chân Thuyên, mục Luận dương nhận (L604–L617) và Luận kiến lộc nguyệt kiếp (L626–L643).',
  'ZBZQ-THUONG-QUAN':
    'Tử Bình Chân Thuyên, mục Luận thương quan (L562–L589) và Luận dụng thần phối khí hậu đắc thất (L176).',
  'ZBZQ-LUAN-TAI':
    'Tử Bình Chân Thuyên, mục Luận tài (L418–L457), Luận thực thần (L494) và Luận thập can phối hợp tính tình (L50–L64).',
  'ZBZQ-TAP-KHI-MO-KHO':
    'Tử Bình Chân Thuyên, mục Luận tạp khí như hà thủ dụng (L202–L217) và Luận mộ khố hình xung chi thuyết (L218–L227).',
  'ZBZQ-HANH-VAN':
    'Tử Bình Chân Thuyên, mục Luận hành vận (L306–L333), Luận hành vận thành cách biến cách (L334–L345) và Luận chi trung hỷ kỵ phùng vận thấu thanh (L352–L361).',
};

function stemIdx(stemVi: string): number {
  return STEMS.indexOf(stemVi as (typeof STEMS)[number]);
}

function branchIdx(branchVi: string): number {
  return BRANCHES.indexOf(branchVi as (typeof BRANCHES)[number]);
}

function pairKey(a: number, b: number): string {
  return `${Math.min(a, b)}-${Math.max(a, b)}`;
}

function isBranchClash(b1: string, b2: string): boolean {
  const i1 = branchIdx(b1);
  const i2 = branchIdx(b2);
  return i1 >= 0 && i2 >= 0 && Math.abs(i1 - i2) === 6;
}

function isBranchHinh(b1: string, b2: string): boolean {
  const i1 = branchIdx(b1);
  const i2 = branchIdx(b2);
  if (i1 < 0 || i2 < 0) return false;
  if ((b1 === 'Tý' && b2 === 'Mão') || (b1 === 'Mão' && b2 === 'Tý')) return true;
  return i1 === i2 && SELF_HINH.has(i1);
}

function isBranchHop(b1: string, b2: string): boolean {
  const i1 = branchIdx(b1);
  const i2 = branchIdx(b2);
  if (i1 < 0 || i2 < 0) return false;
  if (LUC_HOP.has(pairKey(i1, i2))) return true;
  return i1 !== i2 && i1 % 4 === i2 % 4;
}

function isStemOvercome(attackerStem: string, defenderStem: string): boolean {
  const aEl = STEM_ELEMENT[attackerStem];
  const dEl = STEM_ELEMENT[defenderStem];
  if (!aEl || !dEl) return false;
  const ai = ELEMENTS.indexOf(aEl);
  const di = ELEMENTS.indexOf(dEl);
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

function computeAnnualCanChi(year: number): { stemVi: string; branchVi: string } {
  const sIdx = (((year - 4) % 10) + 10) % 10;
  const bIdx = (((year - 4) % 12) + 12) % 12;
  return { stemVi: STEMS[sIdx]!, branchVi: BRANCHES[bIdx]! };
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

  const dmStem = dmStemOverride || bazi?.dayMasterStemVi || bazi?.pillars?.[2]?.stemVi || '';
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
    (hasMatchingRaw && bazi?.luuNien?.stemTenGod) || (dmStem ? computeTenGod(dmStem, stemVi) : '');
  const hiddenMainTenGod =
    (hasMatchingRaw && bazi?.luuNien?.hiddenStems?.[0]?.tenGodVi) ||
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

function hasValidFourPillars(bazi: ZbzqBaziInput | undefined): bazi is ZbzqBaziInput {
  if (!bazi?.pillars || bazi.pillars.length !== 4) return false;
  return bazi.pillars.every(
    (p) => Boolean(p && p.stemVi && p.branchVi && p.stemVi !== '—' && p.branchVi !== '—' && branchIdx(p.branchVi) >= 0),
  );
}

interface MonthBranchAnalysis {
  readonly definiteHarm: boolean;
  readonly partialTamHinh: boolean;
  readonly hasHop: boolean;
  readonly pureEarthTombClashOnly: boolean;
  readonly harmLabels: readonly string[];
  readonly hopLabels: readonly string[];
}

function analyzeMonthBranchHits(pillars: readonly ZbzqPillarInput[]): MonthBranchAnalysis {
  const all = pillars.map((p) => p.branchVi);
  const roles = ['năm', 'tháng', 'ngày', 'giờ'];
  const target = all[1] ?? '';
  const tIdx = branchIdx(target);
  if (tIdx < 0) {
    return { definiteHarm: false, partialTamHinh: false, hasHop: false, pureEarthTombClashOnly: false, harmLabels: [], hopLabels: [] };
  }
  const set = new Set(all);
  const harmLabels: string[] = [];
  const hopLabels: string[] = [];
  let nonEarthTombHarm = false;

  for (let i = 0; i < pillars.length; i++) {
    if (i === 1) continue;
    const other = all[i] ?? '';
    const oIdx = branchIdx(other);
    if (oIdx < 0) continue;
    const pk = pairKey(tIdx, oIdx);
    if (Math.abs(tIdx - oIdx) === 6) {
      harmLabels.push(`lục xung giữa chi tháng ${target} và chi ${roles[i]} ${other}`);
      if (!(FOUR_TOMBS.has(target) && FOUR_TOMBS.has(other))) {
        nonEarthTombHarm = true;
      }
    }
    if ((target === 'Tý' && other === 'Mão') || (target === 'Mão' && other === 'Tý')) {
      harmLabels.push(`tương hình Tý–Mão giữa chi tháng ${target} và chi ${roles[i]} ${other}`);
      nonEarthTombHarm = true;
    }
    if (tIdx === oIdx && SELF_HINH.has(tIdx)) {
      harmLabels.push(`tự hình ${target}–${other} giữa chi tháng và chi ${roles[i]}`);
      nonEarthTombHarm = true;
    }
    if (LUC_HOP.has(pk)) hopLabels.push(`lục hợp ${target}–${other}`);
    else if (tIdx !== oIdx && tIdx % 4 === oIdx % 4) hopLabels.push(`bán tam hợp ${target}–${other}`);
  }

  const fullDanTyThan = ['Dần', 'Tỵ', 'Thân'].includes(target) && ['Dần', 'Tỵ', 'Thân'].every((b) => set.has(b));
  const fullSuuTuatMui = ['Sửu', 'Tuất', 'Mùi'].includes(target) && ['Sửu', 'Tuất', 'Mùi'].every((b) => set.has(b));
  if (fullDanTyThan) {
    harmLabels.push('tam hình đủ bộ Dần–Tỵ–Thân');
    nonEarthTombHarm = true;
  }
  if (fullSuuTuatMui) {
    harmLabels.push('tam hình đủ bộ Sửu–Tuất–Mùi');
    nonEarthTombHarm = true;
  }

  const partialTamHinh =
    !fullDanTyThan &&
    !fullSuuTuatMui &&
    ((target === 'Dần' && set.has('Tỵ')) ||
      (target === 'Tỵ' && (set.has('Dần') || set.has('Thân'))) ||
      (target === 'Thân' && set.has('Tỵ')) ||
      (target === 'Sửu' && set.has('Tuất')) ||
      (target === 'Tuất' && (set.has('Sửu') || set.has('Mùi'))) ||
      (target === 'Mùi' && set.has('Tuất')));

  return {
    definiteHarm: harmLabels.length > 0,
    partialTamHinh,
    hasHop: hopLabels.length > 0,
    pureEarthTombClashOnly: harmLabels.length > 0 && !nonEarthTombHarm && !partialTamHinh,
    harmLabels,
    hopLabels,
  };
}

type RootLevel = 'trong_can' | 'khinh_can' | 'vo_can';

function classifyDayMasterRoots(
  dmStem: string,
  dmEl: ElementVi | undefined,
  branches: readonly string[],
): { level: RootLevel; heavyBranches: string[]; lightBranches: string[] } {
  const heavySet = new Set(HEAVY_ROOTS[dmStem] ?? []);
  const heavyBranches: string[] = [];
  const lightBranches: string[] = [];

  for (const b of branches) {
    if (heavySet.has(b)) {
      heavyBranches.push(b);
      continue;
    }
    // ZBZQ L78 explicit exclusions: Ất at Tuất & Đinh at Sửu are NOT roots
    if ((dmStem === 'Ất' && b === 'Tuất') || (dmStem === 'Đinh' && b === 'Sửu')) continue;
    if (YIN_CS_LIGHT_ROOT[dmStem] === b) {
      lightBranches.push(b);
      continue;
    }
    if (dmEl) {
      const hidden = HIDDEN_STEMS_BY_BRANCH[b] ?? [];
      if (hidden.some((h) => STEM_ELEMENT[h.stemVi] === dmEl)) {
        lightBranches.push(b);
      }
    }
  }

  if (heavyBranches.length > 0) return { level: 'trong_can', heavyBranches, lightBranches };
  if (lightBranches.length > 0) return { level: 'khinh_can', heavyBranches, lightBranches };
  return { level: 'vo_can', heavyBranches, lightBranches };
}

function getHiddenStems(pillar: ZbzqPillarInput, dmStem: string): readonly ZbzqHiddenStemInput[] {
  if (pillar.hiddenStems && pillar.hiddenStems.length > 0) return pillar.hiddenStems;
  const fallback = HIDDEN_STEMS_BY_BRANCH[pillar.branchVi] ?? [];
  return fallback.map((h) => ({
    stemVi: h.stemVi,
    elementVi: STEM_ELEMENT[h.stemVi],
    tenGodVi: computeTenGod(dmStem, h.stemVi),
    weightPct: h.weightPct,
  }));
}

function hasHiddenGodInPillars(
  pillars: readonly ZbzqPillarInput[],
  dmStem: string,
  gods: readonly string[],
): boolean {
  return pillars.some((p) => getHiddenStems(p, dmStem).some((h) => gods.includes(h.tenGodVi)));
}

type KnownStrengthClass = 'THAN_VUONG' | 'THAN_NHUOC' | 'CAN_BANG';

function parseKnownStrengthClass(raw: unknown): KnownStrengthClass | null {
  return raw === 'THAN_VUONG' || raw === 'THAN_NHUOC' || raw === 'CAN_BANG' ? raw : null;
}

function resolveStrengthLabel(bazi: ZbzqBaziInput, knownStrength: KnownStrengthClass | null): string {
  if (!knownStrength) return 'chưa rõ độ vượng nhược';
  if (bazi.strengthLabelVi) return bazi.strengthLabelVi;
  if (knownStrength === 'THAN_VUONG') return 'Thân Vượng';
  if (knownStrength === 'THAN_NHUOC') return 'Thân Nhược';
  return 'Cân Bằng';
}

// ===========================================================================
// 1. BẢN THÂN (`ban-than`) — 23 Priority-Ordered ZBZQ Rules
// ===========================================================================

export function evaluateBaziSelf(
  bazi: ZbzqBaziInput,
  pillarFactIds: readonly string[] = [],
  interactionFactIds: readonly string[] = [],
): ZbzqTopicEval {
  const defaultSourceId = 'ZBZQ-DUNG-THAN';
  const make = (
    ruleId: string,
    direction: IndependentDirection,
    sourceId: string,
    term: string,
    summaryVi: string,
    flipVi: string,
    anchorVi: string,
    extraFactIds: readonly string[] = [],
  ): ZbzqTopicEval => ({
    ruleId,
    direction,
    sourceId,
    sourceVi: SOURCE_LABELS[sourceId] ?? SOURCE_LABELS[defaultSourceId]!,
    term,
    summaryVi,
    flipVi,
    anchorVi,
    conditionVi: term,
    factIds: [...pillarFactIds, ...extraFactIds],
  });

  // Prio 1: Missing 4 pillars or month hidden stem
  if (!hasValidFourPillars(bazi)) {
    return make(
      'ZBZQ-BAN-THAN-THIEU-DU-KIEN',
      'undetermined',
      'ZBZQ-DUNG-THAN',
      'Thiếu dữ kiện bốn trụ',
      'Bát Tự chưa đủ dữ kiện bốn trụ và tàng can nguyệt lệnh để xác lập nền cách cục bản thân.',
      'Cần đủ bốn trụ hợp lệ (có giờ sinh) và bảng tàng can chi tháng để đối chiếu độc lập.',
      'chưa đủ bốn trụ hợp lệ',
    );
  }

  const [yr, mo, dy, hr] = bazi.pillars as readonly [
    ZbzqPillarInput,
    ZbzqPillarInput,
    ZbzqPillarInput,
    ZbzqPillarInput,
  ];
  const dmStem = bazi.dayMasterStemVi || dy.stemVi;
  const dmEl = (bazi.dayMasterElement as ElementVi | undefined) ?? STEM_ELEMENT[dmStem];
  const strengthClass = parseKnownStrengthClass(bazi.strengthClass);
  const knownStrength = strengthClass !== null;
  const strengthLabelVi = resolveStrengthLabel(bazi, strengthClass);
  const moHidden = getHiddenStems(mo, dmStem);
  const main = moHidden[0];

  if (!main?.stemVi || !main.tenGodVi) {
    return make(
      'ZBZQ-BAN-THAN-THIEU-DU-KIEN',
      'undetermined',
      'ZBZQ-DUNG-THAN',
      'Thiếu tàng can nguyệt lệnh',
      `Bát Tự chưa đủ dữ kiện bốn trụ và tàng can nguyệt lệnh tại trụ tháng ${mo.stemVi} ${mo.branchVi} để xác lập nền cách cục bản thân.`,
      'Cần đủ bốn trụ hợp lệ (có giờ sinh) và bảng tàng can chi tháng để đối chiếu độc lập.',
      `trụ tháng ${mo.stemVi} ${mo.branchVi} thiếu tàng can chính`,
    );
  }

  const exposed = [yr, mo, hr];
  const exposedGods = exposed.map((p) => p.tenGodStemVi);
  const hasGod = (...gods: string[]) => exposedGods.some((g) => gods.includes(g));
  const isExposedGodBound = (targetGod: string) =>
    exposed
      .filter((p) => p.tenGodStemVi === targetGod)
      .some((p) => exposed.some((o) => o !== p && STEM_HOP.has(`${p.stemVi}-${o.stemVi}`)));

  const god = main.tenGodVi;
  const mh = analyzeMonthBranchHits(bazi.pillars);
  const allBranches = bazi.pillars.map((p) => p.branchVi);
  const rootInfo = classifyDayMasterRoots(dmStem, dmEl, allBranches);
  const dmRoot = rootInfo.level;
  const rootLabelVi =
    dmRoot === 'trong_can'
      ? `trọng căn tại ${rootInfo.heavyBranches.join(', ')}`
      : dmRoot === 'khinh_can'
        ? `khinh căn tại ${rootInfo.lightBranches.join(', ')}`
        : 'vô căn';
  const baseAnchor = `nhật chủ ${dmStem} (${strengthLabelVi}), trụ tháng ${mo.stemVi} ${mo.branchVi} (${main.stemVi} · ${god})`;
  const hasTaiRoot = hasHiddenGodInPillars(bazi.pillars, dmStem, ['Chính Tài', 'Thiên Tài']);
  const hasAnRoot = hasHiddenGodInPillars(bazi.pillars, dmStem, ['Chính Ấn', 'Thiên Ấn']);

  // Prio 2: Complex clash + hop or partial tam hình on month branch
  if ((mh.definiteHarm && mh.hasHop) || mh.partialTamHinh) {
    const interactionDetail =
      mh.definiteHarm && mh.hasHop && mh.hopLabels[0]
        ? `${mh.harmLabels[0]} xen ${mh.hopLabels[0]}`
        : mh.definiteHarm && mh.partialTamHinh
          ? `${mh.harmLabels[0]} kèm bán hình chạm chi tháng ${mo.branchVi}`
          : `bán hình chạm chi tháng ${mo.branchVi}`;
    return make(
      'ZBZQ-BAN-THAN-TUONG-TAC-PHUC-HOP',
      'undetermined',
      'ZBZQ-HINH-XUNG',
      'Tương tác hình xung xen hội hợp tại nguyệt lệnh',
      `Bát Tự (nhật chủ ${dmStem} · ${strengthLabelVi}, trụ tháng ${mo.stemVi} ${mo.branchVi} bản khí ${main.stemVi} · ${god}) có tương tác phức hợp (${interactionDetail}) cùng chạm chi tháng. Theo phép giải hình xung trong Tử Bình Chân Thuyên, cần cân nhắc vị trí và lực giải sâu hơn nên chưa chốt một chiều đơn tuyến.`,
      'Nếu trụ giờ không còn tạo hội hợp/bán hình xen kẽ với xung/hình chi tháng, nhận định sẽ tách rõ sang ổn định hoặc trắc trở.',
      `${baseAnchor}, ${interactionDetail}`,
      interactionFactIds,
    );
  }

  // Prio 3: Dụng Thần Tạp — two conflicting month hidden stems both exposed without rescue
  const exposedStemSet = new Set(exposed.map((p) => p.stemVi));
  const revealedMonthGods = new Set(
    moHidden.filter((h) => exposedStemSet.has(h.stemVi)).map((h) => h.tenGodVi),
  );
  const hasRev = (...gs: string[]) => gs.some((g) => revealedMonthGods.has(g));
  let tapPair: string | null = null;
  if (hasRev('Chính Quan') && hasRev('Thương Quan') && !hasGod('Chính Ấn', 'Thiên Ấn')) {
    tapPair = 'Chính Quan – Thương Quan';
  } else if (hasRev('Chính Ấn', 'Thiên Ấn') && hasRev('Chính Tài', 'Thiên Tài') && !hasGod('Tỷ Kiên', 'Kiếp Tài')) {
    tapPair = 'Tài – Ấn';
  } else if (hasRev('Chính Tài', 'Thiên Tài') && hasRev('Thất Sát') && !hasGod('Thực Thần')) {
    tapPair = 'Tài – Thất Sát';
  }
  if (tapPair) {
    return make(
      'ZBZQ-BAN-THAN-DUNG-THAN-TAP',
      'friction',
      'ZBZQ-DUNG-THAN',
      `Dụng thần tạp (${tapPair} đồng thấu vô cứu)`,
      `Bát Tự (nhật chủ ${dmStem}, chi tháng ${mo.branchVi}) có hai tàng can tương khắc trong nguyệt lệnh cùng thấu lộ trên thiên can (${tapPair}) mà thiếu thần cứu ứng; theo mục Luận dụng thần thuần tạp và Luận tạp khí, nền khí chất dễ giằng co mục tiêu và cần rèn kỷ luật ưu tiên rõ ràng.`,
      'Nếu một trong hai tàng can tương khắc không thấu can, hoặc xuất hiện thập thần hóa giải/cứu ứng ở trụ giờ, trạng thái hỗn tạp này sẽ đổi.',
      `${baseAnchor}, đồng thấu ${tapPair} vô cứu`,
    );
  }

  // Prio 4: Dụng Thần Biến Hóa (main not exposed, secondary hidden exposed)
  const mainExposed = exposedStemSet.has(main.stemVi);
  const secondaryExposed = moHidden.slice(1).some((h) => exposedStemSet.has(h.stemVi));
  if (!mainExposed && secondaryExposed && !(FOUR_TOMBS.has(mo.branchVi) && mh.definiteHarm && !mh.hasHop)) {
    return make(
      'ZBZQ-BAN-THAN-DUNG-THAN-BIEN-HOA',
      'undetermined',
      'ZBZQ-DUNG-THAN',
      'Dụng thần biến hóa tại nguyệt lệnh',
      `Bát Tự có nhật chủ ${dmStem} (${strengthLabelVi}), chi tháng ${mo.branchVi} không thấu bản khí ${main.stemVi} (${god}) mà thấu tàng can phụ — thuộc diện dụng thần biến hóa trong Tử Bình Chân Thuyên, chưa chốt một chiều bản thân đơn tuyến.`,
      'Nếu bản khí chi tháng thấu lộ hoặc toàn cục quy về một cách thuần nhất theo giờ sinh, trạng thái biến hóa này sẽ đổi.',
      `${baseAnchor}, tàng can phụ thấu can`,
    );
  }

  // Prio 5: Unresolved month-branch hình/xung (except pure Four-Tomb Earth self-clash with exposed Earth main, L226)
  const mainEl = main.elementVi ?? STEM_ELEMENT[main.stemVi];
  if (mh.definiteHarm && !mh.hasHop && !(mh.pureEarthTombClashOnly && mainEl === 'Thổ' && mainExposed)) {
    return make(
      'ZBZQ-BAN-THAN-NGUYET-LENH-HINH-XUNG',
      'friction',
      'ZBZQ-HINH-XUNG',
      'Hình/xung trực tiếp vào nguyệt lệnh vô giải',
      `Bát Tự (nhật chủ ${dmStem}, trụ tháng ${mo.stemVi} ${mo.branchVi} · ${god}) gặp ${mh.harmLabels[0]} đánh trực tiếp vào nguyệt lệnh mà không có lục hợp/tam hợp giải trừ; theo Tử Bình Chân Thuyên, xung/hình vào đề cương là yếu tố phá cách khiến nhịp tự chủ và định hướng dễ biến động.`,
      'Nếu có lục hợp/tam hợp giải xung ở trụ giờ, hoặc trường hợp tứ mộ Thổ thấu thanh chỉ xung động Thổ (L226), nhận định phá cách này sẽ đổi.',
      `${baseAnchor}, gặp ${mh.harmLabels[0]}`,
      interactionFactIds,
    );
  }

  // Prio 6 & 7: Chính Quan
  if (god === 'Chính Quan') {
    if (
      (hasGod('Thương Quan') && !hasGod('Chính Ấn', 'Thiên Ấn')) ||
      (hasGod('Thất Sát') && !hasGod('Tỷ Kiên', 'Kiếp Tài', 'Thực Thần', 'Thương Quan'))
    ) {
      const detailVi = hasGod('Thương Quan')
        ? 'gặp Thương Quan lộ can thiếu Ấn cứu ứng'
        : 'hỗn Thất Sát thiếu hợp/chế thủ thanh';
      return make(
        'ZBZQ-BAN-THAN-CHINH-QUAN-BAI',
        'friction',
        'ZBZQ-DUNG-THAN',
        `Cách Chính Quan phá cách (${detailVi})`,
        `Bát Tự (nhật chủ ${dmStem}, nguyệt lệnh Chính Quan tại ${mo.branchVi}) gặp yếu tố phá cách (${detailVi}) thiếu thần cứu ứng; theo Luận chính quan và Thành bại cứu ứng, bên trong dễ có lực giằng co giữa nguyên tắc và xung lực phản biện.`,
        'Nếu trụ giờ lộ Chính/Thiên Ấn để hóa Thương hộ Quan, hoặc hợp/chế bớt Thất Sát để thủ thanh, hướng nhận định sẽ đổi.',
        `${baseAnchor}, ${detailVi}`,
      );
    }
    if (
      !isExposedGodBound('Chính Quan') &&
      hasGod('Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn') &&
      !hasGod('Thương Quan', 'Thất Sát') &&
      dmRoot !== 'vo_can'
    ) {
      const supportVi = [
        hasGod('Chính Tài', 'Thiên Tài') ? 'Tài tinh' : '',
        hasGod('Chính Ấn', 'Thiên Ấn') ? 'Ấn tinh' : '',
      ]
        .filter(Boolean)
        .join(' và ');
      return make(
        'ZBZQ-BAN-THAN-CHINH-QUAN-THANH',
        'steady',
        'ZBZQ-DUNG-THAN',
        `Cách Chính Quan thành cách (${supportVi} trợ hộ)`,
        `Bát Tự (nhật chủ ${dmStem} có căn ${rootLabelVi}, nguyệt lệnh Chính Quan tại ${mo.branchVi}) có ${supportVi} trợ hộ, không hỗn Thất Sát hay gặp Thương Quan phá và không bị hình/xung chi tháng — đủ thế thành cách thiên về kỷ luật nội tại và nền tảng vững.`,
        'Nếu xuất hiện Thương Quan lộ can, hỗn Thất Sát, Chính Quan bị can khác hợp khứ, nhật chủ vô căn hoặc chi tháng bị hình/xung, thế thành cách sẽ đổi.',
        `${baseAnchor}, ${supportVi} trợ hộ`,
      );
    }
  }

  // Prio 8 & 9: Chính Ấn / Thiên Ấn
  if (god === 'Chính Ấn' || god === 'Thiên Ấn') {
    if (
      (strengthClass === 'THAN_NHUOC' && hasGod('Chính Tài', 'Thiên Tài') && !hasGod('Tỷ Kiên', 'Kiếp Tài')) ||
      (strengthClass === 'THAN_VUONG' && hasGod('Thất Sát') && !hasGod('Thực Thần', 'Thương Quan'))
    ) {
      const detailVi =
        strengthClass === 'THAN_NHUOC'
          ? 'Thân Nhược Ấn khinh gặp Tài phá Ấn thiếu Tỷ/Kiếp'
          : 'Thân Vượng Ấn trọng thấu Thất Sát thiếu Thực/Thương tiết tú';
      return make(
        'ZBZQ-BAN-THAN-AN-BAI',
        'friction',
        'ZBZQ-DUNG-THAN',
        `Cách Ấn lệch cân bằng (${detailVi})`,
        `Bát Tự (nhật chủ ${dmStem} · ${strengthLabelVi}, nguyệt lệnh ${god} tại ${mo.branchVi}) rơi vào nhánh lệch cân bằng của cách Ấn (${detailVi}); theo Luận ấn thụ và Cách cục cao đê, nội lực dễ bị phân tán hoặc căng cứng quá mức nếu thiếu điểm tiết điều.`,
        'Nếu có Tỷ/Kiếp giải Tài (khi Thân Nhược) hoặc Thực/Thương tiết tú (khi Thân Vượng lộ Sát), hướng nhận định sẽ đổi.',
        `${baseAnchor}, ${detailVi}`,
      );
    }
    if (
      (hasGod('Chính Quan') && !hasGod('Chính Tài', 'Thiên Tài', 'Thất Sát')) ||
      (strengthClass === 'THAN_VUONG' && hasGod('Thực Thần', 'Thương Quan') && !hasGod('Chính Tài', 'Thiên Tài', 'Thất Sát'))
    ) {
      const modeVi = hasGod('Chính Quan') ? 'Quan Ấn song toàn' : 'Thân Ấn lưỡng vượng dụng Thực/Thương tiết tú';
      return make(
        'ZBZQ-BAN-THAN-AN-THANH',
        'steady',
        'ZBZQ-DUNG-THAN',
        `Cách Ấn thành cách (${modeVi})`,
        `Bát Tự (nhật chủ ${dmStem} · ${strengthLabelVi}, nguyệt lệnh ${god} tại ${mo.branchVi}) đủ thế ${modeVi}, không bị Tài phá Ấn hay Thất Sát làm loạn và chi tháng yên ổn — nghiêng về nền tảng trầm tĩnh, có sức tích lũy và tiết độ rõ.`,
        'Nếu lộ Tài tinh phá Ấn (khi Thân Nhược), hỗn Thất Sát hoặc chi tháng gặp hình/xung vô giải, thế thành cách này sẽ đổi.',
        `${baseAnchor}, ${modeVi}`,
      );
    }
  }

  // Prio 10 & 11: Chính Tài / Thiên Tài
  if (god === 'Chính Tài' || god === 'Thiên Tài') {
    if (
      (hasGod('Thất Sát') && !hasGod('Thực Thần')) ||
      (strengthClass === 'THAN_NHUOC' && !hasGod('Chính Ấn', 'Thiên Ấn', 'Tỷ Kiên', 'Kiếp Tài'))
    ) {
      const detailVi = hasGod('Thất Sát')
        ? 'Tài thấu Thất Sát thiếu Thực Thần chế phục'
        : 'Thân Nhược gánh Tài nặng thiếu Ấn/Tỷ Kiếp trợ thân';
      return make(
        'ZBZQ-BAN-THAN-TAI-BAI',
        'friction',
        'ZBZQ-LUAN-TAI',
        `Cách Tài phá cách (${detailVi})`,
        `Bát Tự (nhật chủ ${dmStem} · ${strengthLabelVi}, nguyệt lệnh ${god} tại ${mo.branchVi}) gặp thế ${detailVi}; theo Luận tài và Thành bại cứu ứng, áp lực bên ngoài dễ vượt sức gồng gánh nếu thiếu chỗ tựa và nhịp phân bổ hợp lý.`,
        'Nếu trụ giờ bổ sung Thực Thần chế Sát hoặc Ấn/Tỷ Kiếp trợ thân đủ lực, hướng trắc trở này sẽ đổi.',
        `${baseAnchor}, ${detailVi}`,
      );
    }
    if (
      knownStrength &&
      strengthClass !== 'THAN_NHUOC' &&
      !hasGod('Thất Sát') &&
      ((hasGod('Chính Quan') && !hasGod('Thương Quan')) ||
        (hasGod('Thực Thần') && !hasGod('Kiếp Tài') && !hasGod('Chính Quan')))
    ) {
      const modeVi = hasGod('Chính Quan') ? 'Tài vượng sinh Quan' : 'Tài phùng Thực sinh thân đủ sức';
      return make(
        'ZBZQ-BAN-THAN-TAI-THANH',
        'steady',
        'ZBZQ-LUAN-TAI',
        `Cách Tài thành cách (${modeVi})`,
        `Bát Tự (nhật chủ ${dmStem} · ${strengthLabelVi}, nguyệt lệnh ${god} tại ${mo.branchVi}) đủ thế ${modeVi}, sạch Thất Sát và không hình/xung chi tháng — nghiêng về cốt cách thực tế, tự chủ và giữ nhịp ổn định.`,
        'Nếu sức thân giảm xuống Thân Nhược, lộ Thất Sát vô chế hoặc chi tháng bị hình/xung, thế thành cách này sẽ đổi.',
        `${baseAnchor}, ${modeVi}`,
      );
    }
  }

  // Prio 12 & 13: Thực Thần
  if (god === 'Thực Thần') {
    if (
      (hasGod('Thiên Ấn') && !hasGod('Chính Tài', 'Thiên Tài')) ||
      (hasGod('Thất Sát') && hasGod('Chính Tài', 'Thiên Tài'))
    ) {
      const detailVi = hasGod('Thiên Ấn')
        ? 'Thực Thần gặp Thiên Ấn đoạt Thực thiếu Tài chế'
        : 'Thực Thần sinh Tài lại lộ Thất Sát đảng Sát';
      return make(
        'ZBZQ-BAN-THAN-THUC-THAN-BAI',
        'friction',
        'ZBZQ-DUNG-THAN',
        `Cách Thực Thần phá cách (${detailVi})`,
        `Bát Tự (nhật chủ ${dmStem}, nguyệt lệnh Thực Thần tại ${mo.branchVi}) gặp thế ${detailVi}; theo Luận thực thần và Thành bại cứu ứng, mạch biểu đạt và tự chủ dễ bị cản nhịp hoặc phân tán áp lực.`,
        'Nếu có Tài tinh thanh thuần chế Thiên Ấn (và không kèm Thất Sát), hoặc bỏ Thất Sát khỏi bộ Tài–Thực, nhận định sẽ đổi.',
        `${baseAnchor}, ${detailVi}`,
      );
    }
    if (
      knownStrength &&
      strengthClass !== 'THAN_NHUOC' &&
      hasGod('Chính Tài', 'Thiên Tài') &&
      hasTaiRoot &&
      !hasGod('Thiên Ấn', 'Thất Sát')
    ) {
      return make(
        'ZBZQ-BAN-THAN-THUC-THAN-THANH',
        'steady',
        'ZBZQ-DUNG-THAN',
        'Thực Thần sinh Tài có căn',
        `Bát Tự (nhật chủ ${dmStem} · ${strengthLabelVi}, nguyệt lệnh Thực Thần tại ${mo.branchVi}) phối Tài lộ có căn, không gặp Thiên Ấn hay Thất Sát và chi tháng yên — nghiêng về khí chất điềm đạm, bền sức và biết chuyển hóa năng lực thành giá trị thực.`,
        'Nếu lộ Thiên Ấn đoạt Thực, lộ Thất Sát hoặc sức thân chuyển sang Thân Nhược thiếu căn, hướng thuận này sẽ đổi.',
        `${baseAnchor}, Thực Thần sinh Tài có căn`,
      );
    }
  }

  // Prio 14 & 15: Thất Sát
  if (god === 'Thất Sát') {
    if (
      (hasGod('Chính Tài', 'Thiên Tài') && !hasGod('Thực Thần', 'Chính Ấn', 'Thiên Ấn')) ||
      (strengthClass === 'THAN_NHUOC' && dmRoot === 'vo_can' && !hasGod('Chính Ấn', 'Thiên Ấn', 'Thực Thần'))
    ) {
      const detailVi = hasGod('Chính Tài', 'Thiên Tài')
        ? 'Thất Sát gặp Tài sinh Sát thiếu Thực/Ấn chế hóa'
        : 'Thân Nhược vô căn gặp Thất Sát thiếu Thực/Ấn';
      return make(
        'ZBZQ-BAN-THAN-THAT-SAT-BAI',
        'friction',
        'ZBZQ-DUNG-THAN',
        `Cách Thất Sát vô chế (${detailVi})`,
        `Bát Tự (nhật chủ ${dmStem} · ${strengthLabelVi}, nguyệt lệnh Thất Sát tại ${mo.branchVi}) rơi vào thế Sát thiếu chế hóa (${detailVi}); theo Luận thiên quan, nội tâm và sức chịu tải dễ căng thẳng nếu không đặt ranh giới giảm áp lực.`,
        'Nếu có Thực Thần chế Sát (khi thân đủ sức) hoặc Ấn tinh hóa Sát trợ thân mà sạch Tài, hướng trắc trở này sẽ đổi.',
        `${baseAnchor}, ${detailVi}`,
      );
    }
    const isThucCheSat =
      knownStrength &&
      strengthClass !== 'THAN_NHUOC' &&
      hasGod('Thực Thần') &&
      !hasGod('Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn');
    const isSatAnTuongSinh =
      knownStrength &&
      strengthClass !== 'THAN_VUONG' &&
      hasGod('Chính Ấn', 'Thiên Ấn') &&
      !hasGod('Chính Tài', 'Thiên Tài');
    if (isThucCheSat || isSatAnTuongSinh) {
      const modeVi = isThucCheSat ? 'Thực Thần chế Sát' : 'Sát Ấn tương sinh';
      return make(
        'ZBZQ-BAN-THAN-THAT-SAT-THANH',
        'steady',
        'ZBZQ-DUNG-THAN',
        `Cách Thất Sát thành cách (${modeVi})`,
        `Bát Tự (nhật chủ ${dmStem} · ${strengthLabelVi}, nguyệt lệnh Thất Sát tại ${mo.branchVi}) có thế ${modeVi} rõ ràng và chi tháng không hình/xung — nghiêng về bản lĩnh chịu áp lực, biết chuyển thử thách thành kỷ luật hành động.`,
        'Nếu lộ Tài tinh đảng Sát phá Thực/Ấn, hoặc chi tháng bị hình/xung, thế thành cách này sẽ đổi.',
        `${baseAnchor}, ${modeVi}`,
      );
    }
  }

  // Prio 16 & 17: Thương Quan (preserves L176 Kim-Thủy Thương Quan exception!)
  if (god === 'Thương Quan') {
    if (
      (dmEl !== 'Kim' && hasGod('Chính Quan') && !hasGod('Chính Ấn', 'Thiên Ấn')) ||
      (strengthClass === 'THAN_NHUOC' &&
        hasGod('Chính Tài', 'Thiên Tài') &&
        hasGod('Thất Sát') &&
        !hasGod('Chính Ấn', 'Thiên Ấn'))
    ) {
      const detailVi =
        dmEl !== 'Kim' && hasGod('Chính Quan')
          ? 'Thương Quan phi Kim Thủy kiến Chính Quan vô Ấn'
          : 'Thương Quan sinh Tài đới Sát trên nền Thân Nhược thiếu Ấn';
      return make(
        'ZBZQ-BAN-THAN-THUONG-QUAN-BAI',
        'friction',
        'ZBZQ-THUONG-QUAN',
        `Cách Thương Quan phá cách (${detailVi})`,
        `Bát Tự (nhật chủ ${dmStem} · ${dmEl ?? ''}, nguyệt lệnh Thương Quan tại ${mo.branchVi}) gặp thế ${detailVi}; theo Luận thương quan và Thành bại cứu ứng, cá tính bộc trực dễ cọ xát với khuôn khổ hoặc quá tải khi ôm nhiều áp lực cùng lúc.`,
        'Nếu có Ấn tinh thông căn cứu ứng (hóa Thương bảo Quan/trợ thân), hoặc thuộc nhóm Kim Thủy Thương Quan điều hậu (L176), nhận định này sẽ đổi.',
        `${baseAnchor}, ${detailVi}`,
      );
    }
    const isThuongSinhTai =
      knownStrength &&
      strengthClass !== 'THAN_NHUOC' &&
      hasGod('Chính Tài', 'Thiên Tài') &&
      hasTaiRoot &&
      !hasGod('Chính Quan', 'Thất Sát');
    const isThuongBoiAn =
      knownStrength &&
      strengthClass !== 'THAN_VUONG' &&
      hasGod('Chính Ấn', 'Thiên Ấn') &&
      hasAnRoot &&
      !hasGod('Chính Tài', 'Thiên Tài');
    if (isThuongSinhTai || isThuongBoiAn) {
      const modeVi = isThuongSinhTai ? 'Thương Quan sinh Tài' : 'Thương Quan bội Ấn';
      return make(
        'ZBZQ-BAN-THAN-THUONG-QUAN-THANH',
        'steady',
        'ZBZQ-THUONG-QUAN',
        `Cách Thương Quan thành cách (${modeVi})`,
        `Bát Tự (nhật chủ ${dmStem} · ${strengthLabelVi}, nguyệt lệnh Thương Quan tại ${mo.branchVi}) đủ thế ${modeVi} với căn khí rõ và chi tháng yên — nghiêng về sắc bén có định hướng, biết dẫn khí sáng tạo vào chuẩn mực hoặc thành quả cụ thể.`,
        'Nếu xuất hiện Chính Quan/Thất Sát làm loạn cục (nhánh sinh Tài) hoặc lộ Tài phá Ấn (nhánh bội Ấn), hướng thành cách này sẽ đổi.',
        `${baseAnchor}, ${modeVi}`,
      );
    }
  }

  // Prio 18 & 19: Dương Nhận (Yang DM only)
  if ((god === 'Tỷ Kiên' || god === 'Kiếp Tài') && YANG_BLADE[dmStem] === mo.branchVi) {
    const hasAnyQuanSat =
      hasGod('Chính Quan', 'Thất Sát') ||
      hasHiddenGodInPillars(bazi.pillars, dmStem, ['Chính Quan', 'Thất Sát']);
    if (!hasAnyQuanSat) {
      return make(
        'ZBZQ-BAN-THAN-DUONG-NHAN-BAI',
        'friction',
        'ZBZQ-KIEN-LOC-DUONG-NHAN',
        'Dương Nhận vô Quan Sát chế phục',
        `Bát Tự (nhật chủ dương ${dmStem}, nguyệt lệnh Dương Nhận tại ${mo.branchVi}) hoàn toàn thiếu Chính Quan và Thất Sát chế phục; theo Luận dương nhận, khí cường trực dễ thiếu điểm hãm phanh và dễ tạo va chạm khi quyết định vội.`,
        'Nếu trụ giờ mang Chính Quan hoặc Thất Sát lộ can kèm Tài/Ấn bảo hộ, nhận định Dương Nhận vô chế sẽ đổi.',
        `${baseAnchor}, Dương Nhận vô Quan Sát`,
      );
    }
    if (
      hasGod('Chính Quan', 'Thất Sát') &&
      !(hasGod('Thất Sát') && isExposedGodBound('Thất Sát')) &&
      hasGod('Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn') &&
      !hasGod('Thương Quan')
    ) {
      return make(
        'ZBZQ-BAN-THAN-DUONG-NHAN-THANH',
        'steady',
        'ZBZQ-KIEN-LOC-DUONG-NHAN',
        'Dương Nhận giá Sát/Quan phối Tài Ấn',
        `Bát Tự (nhật chủ dương ${dmStem}, nguyệt lệnh Dương Nhận tại ${mo.branchVi}) có Quan/Sát lộ can (không bị hợp trói) kèm Tài/Ấn trợ hộ và không Thương Quan phá — theo Luận dương nhận, khí mạnh được đặt trong khuôn kỷ luật rõ ràng, dễ biến quyết đoán thành điểm tựa vững.`,
        'Nếu lộ Thương Quan phá Quan/Sát, lộ Kiếp hợp khứ Thất Sát (L608) hoặc chi tháng gặp hình/xung, thế thành cách này sẽ đổi.',
        `${baseAnchor}, Dương Nhận phối Quan/Sát`,
      );
    }
  }

  // Prio 20 & 21: Kiến Lộc / Nguyệt Kiếp
  if ((god === 'Tỷ Kiên' || god === 'Kiếp Tài') && YANG_BLADE[dmStem] !== mo.branchVi) {
    if (
      (hasGod('Chính Quan') && hasGod('Thương Quan') && !hasGod('Chính Ấn', 'Thiên Ấn')) ||
      (!hasGod('Chính Tài', 'Thiên Tài', 'Chính Quan', 'Thực Thần', 'Thương Quan') &&
        hasGod('Thất Sát') &&
        hasGod('Chính Ấn', 'Thiên Ấn'))
    ) {
      const detailVi = hasGod('Chính Quan')
        ? 'dụng Quan nhưng gặp Thương Quan khắc Quan vô Ấn'
        : 'vô Tài Quan chỉ thấu Sát Ấn dễ mất cân bằng';
      return make(
        'ZBZQ-BAN-THAN-LOC-KIEP-BAI',
        'friction',
        'ZBZQ-KIEN-LOC-DUONG-NHAN',
        `Kiến Lộc / Nguyệt Kiếp phá cách (${detailVi})`,
        `Bát Tự (nhật chủ ${dmStem}, nguyệt lệnh Kiến Lộc / Nguyệt Kiếp tại ${mo.branchVi}) gặp thế phá cách (${detailVi}); theo Luận kiến lộc nguyệt kiếp, nguồn lực tự thân dễ thiếu kênh dẫn nhất quán và cần kiểm soát điểm xung đột.`,
        'Nếu trụ giờ xuất hiện Tài/Ấn hộ Quan, Thực/Thương chế Sát hoặc bỏ Thương Quan khắc Quan, nhận định sẽ đổi.',
        `${baseAnchor}, ${detailVi}`,
      );
    }
    if (
      (hasGod('Chính Quan') && hasGod('Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn') && !hasGod('Thương Quan', 'Thất Sát')) ||
      (hasGod('Chính Tài', 'Thiên Tài') && hasTaiRoot && hasGod('Thực Thần', 'Thương Quan') && !hasGod('Chính Quan', 'Thất Sát')) ||
      (hasGod('Thất Sát') && hasGod('Thực Thần', 'Thương Quan') && !hasGod('Chính Tài', 'Thiên Tài'))
    ) {
      const modeVi = hasGod('Chính Quan')
        ? 'thấu Quan phối Tài/Ấn'
        : hasGod('Chính Tài', 'Thiên Tài')
          ? 'thấu Tài phối Thực/Thương hóa Kiếp'
          : 'thấu Sát gặp Thực/Thương chế phục';
      return make(
        'ZBZQ-BAN-THAN-LOC-KIEP-THANH',
        'steady',
        'ZBZQ-KIEN-LOC-DUONG-NHAN',
        `Kiến Lộc / Nguyệt Kiếp thành cách (${modeVi})`,
        `Bát Tự (nhật chủ ${dmStem}, nguyệt lệnh Kiến Lộc / Nguyệt Kiếp tại ${mo.branchVi}) biệt thủ dụng thần thành cách (${modeVi}) trên nền chi tháng yên ổn — nghiêng về nội lực tự chủ rõ và có kênh chuyển hóa sức mạnh ổn định.`,
        'Nếu thiếu thần phối đi kèm (như Tài thiếu Thực/Thương hóa Kiếp hoặc Quan gặp Thương) hay chi tháng bị hình/xung, thế thành cách này sẽ đổi.',
        `${baseAnchor}, ${modeVi}`,
      );
    }
  }

  // Prio 22: Day Master rootless & weak under pressure without Ấn
  if (
    strengthClass === 'THAN_NHUOC' &&
    dmRoot === 'vo_can' &&
    !hasGod('Chính Ấn', 'Thiên Ấn') &&
    hasGod('Thất Sát', 'Thương Quan', 'Chính Tài', 'Thiên Tài')
  ) {
    const pressureVi = ['Thất Sát', 'Thương Quan', 'Chính Tài', 'Thiên Tài']
      .filter((g) => hasGod(g))
      .join(', ');
    return make(
      'ZBZQ-BAN-THAN-NHAT-CHU-VO-CAN-SUY',
      'friction',
      'ZBZQ-CAN-CHI-THONG-CAN',
      'Nhật chủ Thân Nhược vô căn thiếu Ấn',
      `Bát Tự (nhật chủ ${dmStem} · Thân Nhược) không thấy căn khí tại bốn địa chi (vô căn theo L44/L78), thiếu Ấn lộ trợ thân lại gặp ${pressureVi} tiết/khắc — nghiêng về thế nền sức mỏng dễ hụt nhịp khi gánh áp lực kéo dài, cần chú ý giữ sức và tìm chỗ tựa bền.`,
      'Nếu trụ giờ bổ sung căn khí (Trường Sinh/Lộc/Nhận/dư khí) hoặc Ấn tinh lộ can trợ nhật chủ, trạng thái vô căn này sẽ đổi.',
      `${baseAnchor}, vô căn thiếu Ấn gặp ${pressureVi}`,
    );
  }

  // Prio 23: Honest fallback
  return make(
    'ZBZQ-BAN-THAN-CHUA-CHOT',
    'undetermined',
    'ZBZQ-DUNG-THAN',
    'Bát Tự chưa chốt đơn chiều bản thân',
    `Bát Tự (nhật chủ ${dmStem} · ${strengthLabelVi}, trụ tháng ${mo.stemVi} ${mo.branchVi} bản khí ${main.stemVi} · ${god}) hiện không rơi vào nhánh thành cách hay bại cách dứt khoát theo Tử Bình Chân Thuyên; giữ ở mức dữ kiện tham khảo độc lập.`,
    'Nếu giờ sinh hoặc tương tác chi tháng đổi làm khớp một điều kiện thành cách hoặc phá cách rõ ràng hơn, nhận định Bát Tự sẽ cập nhật theo.',
    baseAnchor,
  );
}

// ===========================================================================
// 2. TÀI–ĐIỀN (`tai-dien`) — 14 Priority-Ordered ZBZQ Rules
// ===========================================================================

export function evaluateBaziWealth(
  bazi: ZbzqBaziInput,
  pillarFactIds: readonly string[] = [],
  interactionFactIds: readonly string[] = [],
): ZbzqTopicEval {
  const defaultSourceId = 'ZBZQ-LUAN-TAI';
  const make = (
    ruleId: string,
    direction: IndependentDirection,
    sourceId: string,
    term: string,
    summaryVi: string,
    flipVi: string,
    anchorVi: string,
    extraFactIds: readonly string[] = [],
  ): ZbzqTopicEval => ({
    ruleId,
    direction,
    sourceId,
    sourceVi: SOURCE_LABELS[sourceId] ?? SOURCE_LABELS[defaultSourceId]!,
    term,
    summaryVi,
    flipVi,
    anchorVi,
    conditionVi: term,
    factIds: [...pillarFactIds, ...extraFactIds],
  });

  if (!hasValidFourPillars(bazi)) {
    return make(
      'ZBZQ-TAI-DIEN-THIEU-DU-KIEN',
      'undetermined',
      'ZBZQ-LUAN-TAI',
      'Thiếu dữ kiện bốn trụ',
      'Bát Tự chưa đủ dữ kiện bốn trụ và tàng can để xét nguồn sinh Tài, sức gánh Tài và độ bền giữ của.',
      'Cần đủ bốn trụ hợp lệ (có giờ sinh) và bảng tàng can đầy đủ.',
      'chưa đủ bốn trụ hợp lệ',
    );
  }

  const [yr, mo, dy, hr] = bazi.pillars as readonly [
    ZbzqPillarInput,
    ZbzqPillarInput,
    ZbzqPillarInput,
    ZbzqPillarInput,
  ];
  const dmStem = bazi.dayMasterStemVi || dy.stemVi;
  const dmEl = (bazi.dayMasterElement as ElementVi | undefined) ?? STEM_ELEMENT[dmStem];
  const strengthClass = parseKnownStrengthClass(bazi.strengthClass);
  const knownStrength = strengthClass !== null;
  const strengthLabelVi = resolveStrengthLabel(bazi, strengthClass);
  const moHidden = getHiddenStems(mo, dmStem);
  const main = moHidden[0];

  if (!main?.stemVi || !main.tenGodVi) {
    return make(
      'ZBZQ-TAI-DIEN-THIEU-DU-KIEN',
      'undetermined',
      'ZBZQ-LUAN-TAI',
      'Thiếu tàng can nguyệt lệnh',
      'Bát Tự chưa đủ dữ kiện bốn trụ và tàng can để xét nguồn sinh Tài, sức gánh Tài và độ bền giữ của.',
      'Cần đủ bốn trụ hợp lệ (có giờ sinh) và bảng tàng can đầy đủ.',
      `trụ tháng ${mo.stemVi} ${mo.branchVi} thiếu tàng can chính`,
    );
  }

  const exposed = [yr, mo, hr];
  const exposedGods = exposed.map((p) => p.tenGodStemVi);
  const hasGod = (...gods: string[]) => exposedGods.some((g) => gods.includes(g));
  const hasBranch = (b: string) => bazi.pillars.some((p) => p.branchVi === b);
  const god = main.tenGodVi;
  const moIsTai = god === 'Chính Tài' || god === 'Thiên Tài';
  const moTomb = FOUR_TOMBS.has(mo.branchVi);
  const moTaiHiddenStems = moHidden.filter((h) => h.tenGodVi === 'Chính Tài' || h.tenGodVi === 'Thiên Tài');
  const moHasTaiHidden = moTaiHiddenStems.length > 0;
  const exposedStemSet = new Set(exposed.map((p) => p.stemVi));
  const moTaiHiddenStemRevealed = moTaiHiddenStems.some((h) => exposedStemSet.has(h.stemVi));
  const mh = analyzeMonthBranchHits(bazi.pillars);

  const exposedTaiPillars = exposed.filter((p) => p.tenGodStemVi === 'Chính Tài' || p.tenGodStemVi === 'Thiên Tài');
  const exposedTaiCount = exposedTaiPillars.length;
  const hasTaiExposed = exposedTaiCount >= 1;
  const exposedTaiVi = exposedTaiPillars.map((p) => `${p.stemVi} (${p.tenGodStemVi})`).join(', ');
  const exposedTyKiepCount = exposed.filter((p) => p.tenGodStemVi === 'Tỷ Kiên' || p.tenGodStemVi === 'Kiếp Tài').length;
  const hasTaiRoot = hasHiddenGodInPillars(bazi.pillars, dmStem, ['Chính Tài', 'Thiên Tài']);
  const totalTaiCount =
    exposedTaiCount +
    bazi.pillars.filter((p) =>
      getHiddenStems(p, dmStem).some((h) => h.tenGodVi === 'Chính Tài' || h.tenGodVi === 'Thiên Tài'),
    ).length;

  const baseAnchor = `nhật chủ ${dmStem} (${strengthLabelVi}), trụ tháng ${mo.stemVi} ${mo.branchVi} (${main.stemVi} · ${god})`;

  // Prio 2: Complex clash + hop or partial tam hình touching Tài month/tomb
  if ((moIsTai || (moTomb && moHasTaiHidden)) && ((mh.definiteHarm && mh.hasHop) || mh.partialTamHinh)) {
    const interactionDetail =
      mh.definiteHarm && mh.hasHop && mh.hopLabels[0]
        ? `${mh.harmLabels[0]} xen ${mh.hopLabels[0]}`
        : mh.definiteHarm && mh.partialTamHinh
          ? `${mh.harmLabels[0]} kèm bán hình chạm chi tháng ${mo.branchVi}`
          : `bán hình chạm chi tháng ${mo.branchVi}`;
    return make(
      'ZBZQ-TAI-DIEN-TUONG-TAC-PHUC-HOP',
      'undetermined',
      'ZBZQ-HINH-XUNG',
      'Tài tinh / Tài khố gặp tương tác phức hợp',
      `Bát Tự (trụ tháng ${mo.stemVi} ${mo.branchVi}) có yếu tố Tài tinh/Tài khố đồng thời dính tương tác phức hợp (${interactionDetail}); theo Luận hình xung hội hợp giải pháp, chưa đủ cơ sở đơn tuyến để chốt chiều thuận hay nghịch về tài chính.`,
      'Nếu không còn tương tác xung xen hợp hoặc bán tam hình chạm chi tháng, hướng nhận định sẽ tách rõ hơn.',
      `${baseAnchor}, ${interactionDetail}`,
      interactionFactIds,
    );
  }

  // Prio 3: ZBZQ L224 classic — Earth DM, Month Thìn with exposed Water Tài + Tuất clash stirs Kiếp Tài!
  if (dmEl === 'Thổ' && mo.branchVi === 'Thìn' && hasTaiExposed && mh.definiteHarm && !mh.hasHop && hasBranch('Tuất')) {
    return make(
      'ZBZQ-TAI-DIEN-MO-KHO-THUY-XUNG-KIEP',
      'friction',
      'ZBZQ-TAP-KHI-MO-KHO',
      'Tài khố Thủy tháng Thìn bị Tuất xung động Kiếp Tài (L224)',
      `Bát Tự (nhật chủ Thổ ${dmStem}, tháng Thìn lộ Tài Thủy) gặp lục xung Thìn–Tuất không có hợp giải; theo Luận mộ khố hình xung chi thuyết (L224), xung tứ mộ ở thế này làm động Thổ Kiếp Tài chứ không 'mở kho phát tài', dễ gây hao tán hoặc khó giữ phần tích lũy.`,
      'Nếu không có chi Tuất xung Thìn, hoặc có Dậu/Tý–Thân/Mão hội hợp giải xung, nhận định động Kiếp hao Tài này sẽ đổi.',
      `${baseAnchor}, Thìn–Tuất xung động Kiếp Tài`,
      interactionFactIds,
    );
  }

  // Prio 4: Non-tomb Tài month branch under unresolved clash/hình
  if (moIsTai && !moTomb && mh.definiteHarm && !mh.hasHop) {
    return make(
      'ZBZQ-TAI-DIEN-NGUYET-TAI-HINH-XUNG',
      'friction',
      'ZBZQ-HINH-XUNG',
      'Nguyệt lệnh Tài tinh bị hình/xung trực tiếp',
      `Bát Tự lấy nguyệt lệnh ${god} tại chi tháng ${mo.branchVi} làm gốc nguồn tài, nhưng gặp ${mh.harmLabels[0]} không có lục hợp/tam hợp giải trừ; theo Tử Bình Chân Thuyên, xung khắc trực tiếp vào nguyệt lệnh Tài dễ khiến dòng thu–chi và nền tích lũy dao động mạnh.`,
      'Nếu có hội hợp giải xung ở chi giờ hoặc chi tháng không còn bị hình/xung trực tiếp, hướng trắc trở này sẽ đổi.',
      `${baseAnchor}, gặp ${mh.harmLabels[0]}`,
      interactionFactIds,
    );
  }

  // Prio 5: Tài thấu Thất Sát thiếu Thực Thần chế phục
  if (
    (moIsTai || hasTaiExposed) &&
    hasGod('Thất Sát') &&
    !hasGod('Thực Thần') &&
    (hasTaiExposed || !hasGod('Chính Ấn', 'Thiên Ấn'))
  ) {
    return make(
      'ZBZQ-TAI-DIEN-TAI-THAU-THAT-SAT',
      'friction',
      'ZBZQ-LUAN-TAI',
      'Tài tinh gặp Thất Sát lộ can thiếu Thực chế',
      'Bát Tự ghi nhận Tài tinh đi cùng Thất Sát lộ can mà thiếu Thực Thần chế phục; theo Luận tài (L434) và Thành bại cứu ứng (L110), thế Tài sinh Sát dễ biến áp lực tài chính thành gánh nặng rủi ro nếu không kiểm soát chặt nghĩa vụ và đòn bẩy.',
      'Nếu trụ giờ có Thực Thần lộ chế Sát sinh Tài, hoặc có hợp Sát tồn Tài (L432), hướng bất lợi này sẽ đổi.',
      `${baseAnchor}, Tài hội Thất Sát thiếu Thực chế`,
    );
  }

  // Prio 6: Adjacent Year–Month Chính Tài bound away by Tỷ Kiên (ZBZQ L50, L58, L64)
  const yrMoChinhTaiHop =
    !hasGod('Chính Quan') &&
    STEM_HOP.has(`${yr.stemVi}-${mo.stemVi}`) &&
    ((yr.tenGodStemVi === 'Chính Tài' && mo.tenGodStemVi === 'Tỷ Kiên') ||
      (mo.tenGodStemVi === 'Chính Tài' && yr.tenGodStemVi === 'Tỷ Kiên'));
  if (yrMoChinhTaiHop) {
    const taiRole = yr.tenGodStemVi === 'Chính Tài' ? 'năm' : 'tháng';
    const tyRole = yr.tenGodStemVi === 'Tỷ Kiên' ? 'năm' : 'tháng';
    const stemPairVi = `${yr.stemVi}–${mo.stemVi}`;
    return make(
      'ZBZQ-TAI-DIEN-CHINH-TAI-BI-HOP-KHU',
      'friction',
      'ZBZQ-LUAN-TAI',
      `Chính Tài kề bên bị Tỷ Kiên hợp khứ (${stemPairVi})`,
      `Bát Tự ghi nhận Chính Tài lộ ở trụ ${taiRole} bị Tỷ Kiên ở trụ ${tyRole} đứng kề bên hợp khứ (${stemPairVi}) mà thiếu Chính Quan hộ Tài; theo Luận thập can phối hợp tính tình (L50, L64), nguồn lợi dễ phải chia sẻ hoặc gặp cạnh tranh khi hợp tác.`,
      'Nếu giữa Tài và Tỷ Kiên có can ngăn cách (cách vị bất hợp, L58), hoặc có Chính Quan chế Tỷ hộ Tài, nhận định này sẽ đổi.',
      `${baseAnchor}, ${stemPairVi} hợp khứ Chính Tài`,
    );
  }

  // Prio 7: Tỷ Kiếp đoạt Tài without Thực/Thương/Quan protection
  if (
    exposedTaiCount >= 1 &&
    (exposedTyKiepCount >= 2 || god === 'Tỷ Kiên' || god === 'Kiếp Tài') &&
    !hasGod('Thực Thần', 'Thương Quan', 'Chính Quan')
  ) {
    return make(
      'ZBZQ-TAI-DIEN-TY-KIEP-DOAT-TAI',
      'friction',
      'ZBZQ-LUAN-TAI',
      'Tỷ Kiếp đoạt Tài thiếu Thực/Thương/Quan hộ Tài',
      `Bát Tự có Tài tinh lộ trên thiên can (${exposedTaiVi}) nhưng gặp thế Tỷ/Kiếp vượng mà thiếu Thực/Thương hóa giải hay Chính Quan bảo hộ; theo Luận tài và Thành bại cứu ứng (L110, L114, L422), nguồn tiền dễ bị phân tán, khó tụ nếu thiếu cơ chế giữ quỹ tách bạch.`,
      'Nếu xuất hiện Thực Thần/Thương Quan hóa Kiếp sinh Tài hoặc Chính Quan chế Kiếp hộ Tài ở trụ giờ, thế Tỷ Kiếp đoạt Tài sẽ đổi.',
      `${baseAnchor}, Tỷ/Kiếp đoạt Tài (${exposedTaiVi})`,
    );
  }

  // Prio 8: Thân Nhược Tài đa
  const yearMonthTaiAnAdjacent =
    ((yr.tenGodStemVi === 'Chính Tài' || yr.tenGodStemVi === 'Thiên Tài') &&
      (mo.tenGodStemVi === 'Chính Ấn' || mo.tenGodStemVi === 'Thiên Ấn')) ||
    ((mo.tenGodStemVi === 'Chính Tài' || mo.tenGodStemVi === 'Thiên Tài') &&
      (yr.tenGodStemVi === 'Chính Ấn' || yr.tenGodStemVi === 'Thiên Ấn'));
  if (
    strengthClass === 'THAN_NHUOC' &&
    (moIsTai || totalTaiCount >= 3) &&
    (!hasGod('Chính Ấn', 'Thiên Ấn') || yearMonthTaiAnAdjacent) &&
    !hasGod('Tỷ Kiên', 'Kiếp Tài')
  ) {
    return make(
      'ZBZQ-TAI-DIEN-THAN-NHUOC-TAI-DA',
      'friction',
      'ZBZQ-LUAN-TAI',
      'Thân Nhược Tài đa thiếu lực gánh',
      'Bát Tự ở thế Thân Nhược nhưng Tài tinh chiếm trọng lượng lớn mà thiếu Ấn hoặc Tỷ/Kiếp trợ thân hợp vị; theo Luận tài (L424, L426, L446), việc theo đuổi nhiều đầu mối tài chính cùng lúc dễ gây quá tải sức gánh và hụt nhịp tích lũy.',
      'Nếu giờ sinh nâng sức nhật chủ lên Cân Bằng/Thân Vượng, hoặc bổ sung Ấn/Tỷ Kiếp trợ thân không bị Tài khắc sát kề, nhận định này sẽ đổi.',
      `${baseAnchor}, Thân Nhược Tài đa`,
    );
  }

  // Prio 9: Tài vượng sinh Quan
  if (
    moIsTai &&
    knownStrength &&
    strengthClass !== 'THAN_NHUOC' &&
    hasTaiRoot &&
    hasGod('Chính Quan') &&
    !hasGod('Thương Quan', 'Thất Sát')
  ) {
    return make(
      'ZBZQ-TAI-DIEN-TAI-VUONG-SINH-QUAN',
      'steady',
      'ZBZQ-LUAN-TAI',
      'Tài vượng sinh Quan có căn',
      `Bát Tự (nhật chủ ${dmStem} · ${strengthLabelVi}, nguyệt lệnh ${god} tại ${mo.branchVi}) có Tài thông căn và Chính Quan lộ can bảo hộ (Tài vượng sinh Quan), sạch Thương Quan và Thất Sát — nghiêng về thế tài chính có trật tự, dễ giữ nền tích lũy theo kỷ luật.`,
      'Nếu sức thân yếu xuống Thân Nhược, lộ Thương Quan/Thất Sát hoặc chi tháng bị xung khắc (phi Tứ Mộ Thổ), hướng thuận này sẽ đổi.',
      `${baseAnchor}, Tài vượng sinh Quan`,
    );
  }

  // Prio 10: Thực / Thương sinh Tài
  const isThucSinhTai = god === 'Thực Thần' && hasTaiExposed && hasTaiRoot && !hasGod('Thiên Ấn', 'Thất Sát');
  const isThuongSinhTai = god === 'Thương Quan' && hasTaiExposed && hasTaiRoot && !hasGod('Chính Quan', 'Thất Sát');
  const isTaiPhungThuc = moIsTai && hasGod('Thực Thần') && !hasGod('Kiếp Tài', 'Chính Quan', 'Thất Sát');
  if (
    knownStrength &&
    strengthClass !== 'THAN_NHUOC' &&
    !(mh.definiteHarm && !mh.hasHop) &&
    (isThucSinhTai || isThuongSinhTai || isTaiPhungThuc)
  ) {
    const modeVi = isThucSinhTai
      ? 'Thực Thần sinh Tài'
      : isThuongSinhTai
        ? 'Thương Quan sinh Tài'
        : 'Tài phùng Thực Thần sinh trợ';
    return make(
      'ZBZQ-TAI-DIEN-THUC-THUONG-SINH-TAI',
      'steady',
      'ZBZQ-LUAN-TAI',
      `${modeVi} có căn`,
      `Bát Tự (nhật chủ ${dmStem} · ${strengthLabelVi}, trụ tháng ${mo.stemVi} ${mo.branchVi}) hình thành mạch ${modeVi} với Tài thông căn trong chi, không gặp Kiêu/Sát phá cách và không hình/xung chi tháng — nghiêng về khả năng tự tạo nguồn thu bền từ tay nghề, chuyên môn hoặc sản phẩm thực tế.`,
      'Nếu lộ Thiên Ấn đoạt Thực (nhánh Thực Thần), lộ Thất Sát, Tài vô căn hoặc thân chuyển sang Thân Nhược, hướng thuận này sẽ đổi.',
      `${baseAnchor}, ${modeVi}`,
    );
  }

  // Prio 11: Lộc Kiếp hóa sinh Tài
  if (
    (god === 'Tỷ Kiên' || god === 'Kiếp Tài') &&
    hasTaiExposed &&
    hasTaiRoot &&
    hasGod('Thực Thần', 'Thương Quan') &&
    !hasGod('Chính Quan', 'Thất Sát') &&
    !(mh.definiteHarm && !mh.hasHop)
  ) {
    return make(
      'ZBZQ-TAI-DIEN-LOC-KIEP-HOA-SINH-TAI',
      'steady',
      'ZBZQ-KIEN-LOC-DUONG-NHAN',
      'Lộc Kiếp dụng Thực/Thương hóa Kiếp sinh Tài',
      `Bát Tự (nguyệt lệnh ${god} tại ${mo.branchVi}) có Thực/Thương lộ can làm cầu hóa Kiếp sinh Tài (${exposedTaiVi}) và Tài đã thông căn — theo Luận kiến lộc nguyệt kiếp (L632), sức cạnh tranh và chủ động được chuyển hóa thành động lực tự gây dựng tài sản.`,
      'Nếu thiếu Thực/Thương hóa giải hoặc Tài mất căn trong địa chi, thế này đảo ngay sang Tỷ Kiếp đoạt Tài.',
      `${baseAnchor}, Thực/Thương hóa Kiếp sinh Tài`,
    );
  }

  // Prio 12: Tài khố thấu thanh (L206, L220–L226 — includes Mộc-DM pure Earth tomb clash exemption!)
  if (
    moTomb &&
    moTaiHiddenStemRevealed &&
    knownStrength &&
    strengthClass !== 'THAN_NHUOC' &&
    !hasGod('Thất Sát') &&
    (dmEl === 'Mộc' ? !mh.definiteHarm || mh.pureEarthTombClashOnly : !mh.definiteHarm) &&
    !(exposedTyKiepCount >= 2 && !hasGod('Thực Thần', 'Thương Quan', 'Chính Quan'))
  ) {
    return make(
      'ZBZQ-TAI-DIEN-TAI-KHO-THAU-THANH',
      'steady',
      'ZBZQ-TAP-KHI-MO-KHO',
      'Tài khố tứ mộ thấu can thanh thuần',
      `Bát Tự (nhật chủ ${dmStem} · ${strengthLabelVi}, chi tháng tứ mộ ${mo.branchVi}) có Tài tàng trong mộ khố thấu lộ thanh thuần lên thiên can, sạch Thất Sát và Tỷ Kiếp đoạt Tài; theo Luận tạp khí và Luận mộ khố hình xung (L220–L226), nguồn tích lũy đã khai mở rõ ràng mà không lệ thuộc thuyết phải hình xung mới phát.`,
      'Nếu Tài không thấu can, thân chuyển sang Thân Nhược, lộ Thất Sát hoặc Tài thuộc phi-Thổ bị xung phá mộ khố, hướng thuận này sẽ đổi.',
      `${baseAnchor}, Tài khố ${mo.branchVi} thấu thanh`,
    );
  }

  // Prio 13: Non-Earth Tài tomb clashed without clean revelation — debunks folk "xung mộ tất phát"
  if (moTomb && moHasTaiHidden && dmEl !== 'Mộc' && mh.definiteHarm) {
    return make(
      'ZBZQ-TAI-DIEN-MO-KHO-PHI-THO-XUNG',
      'undetermined',
      'ZBZQ-TAP-KHI-MO-KHO',
      'Tứ mộ tàng Tài phi-Thổ gặp xung (phản biện xung mộ tất phát)',
      `Bát Tự có chi tháng tứ mộ ${mo.branchVi} tàng Tài phi-Thổ kèm tương tác xung tứ mộ; Tử Bình Chân Thuyên (Luận mộ khố hình xung, L220–L226) bác bỏ quan niệm dân gian 'xung mộ tất phát' vì xung tứ mộ chỉ làm động Thổ, nên dữ kiện này chưa đủ căn cứ chốt chiều thuận hay nghịch về tài sản.`,
      'Nếu Tài trong tứ mộ thấu can thanh thuần và chi tháng không bị xung phá, nhận định có thể chuyển sang hướng thuận.',
      `${baseAnchor}, xung tứ mộ tàng Tài phi-Thổ`,
      interactionFactIds,
    );
  }

  // Prio 14: Honest fallback
  return make(
    'ZBZQ-TAI-DIEN-CHUA-CHOT',
    'undetermined',
    'ZBZQ-LUAN-TAI',
    'Bát Tự chưa chốt đơn chiều Tài–Điền',
    `Bát Tự (nhật chủ ${dmStem} · ${strengthLabelVi}, trụ tháng ${mo.stemVi} ${mo.branchVi}) hiện chưa hội đủ một cấu trúc sinh Tài hay hao Tài dứt khoát theo mục Luận tài của Tử Bình Chân Thuyên; giữ làm dữ kiện tham khảo độc lập.`,
    'Nếu giờ sinh bổ sung Tài thông căn, Thực/Thương sinh Tài, Chính Quan hộ Tài hoặc yếu tố Tỷ Kiếp/Thất Sát phá cục, nhận định Bát Tự sẽ cập nhật theo.',
    baseAnchor,
  );
}

// ===========================================================================
// 3. THEO NĂM (`theo-nam`) — 12 Priority-Ordered ZBZQ Rules
// ===========================================================================

type MonthPatternKey =
  | 'CHINH_QUAN'
  | 'AN'
  | 'TAI'
  | 'THUC_THAN'
  | 'THAT_SAT'
  | 'THUONG_QUAN'
  | 'DUONG_NHAN'
  | 'LOC_KIEP'
  | 'UNKNOWN';

function detectAnnualPatternKey(
  bazi: ZbzqBaziInput,
  dmStem: string,
  mo: ZbzqPillarInput,
  mh: MonthBranchAnalysis,
): MonthPatternKey {
  if ((mh.definiteHarm && mh.hasHop) || mh.partialTamHinh) return 'UNKNOWN';
  const moHidden = getHiddenStems(mo, dmStem);
  const main = moHidden[0];
  if (!main?.stemVi || !main.tenGodVi) return 'UNKNOWN';

  const exposed = [bazi.pillars[0]!, bazi.pillars[1]!, bazi.pillars[3]!];
  const exposedStems = new Set(exposed.map((p) => p.stemVi));
  const mainExposed = exposedStems.has(main.stemVi);
  const secondaryExposed = moHidden.slice(1).some((h) => exposedStems.has(h.stemVi));
  if (!mainExposed && secondaryExposed) return 'UNKNOWN';

  const god = main.tenGodVi;
  if (god === 'Chính Quan') return 'CHINH_QUAN';
  if (god === 'Chính Ấn' || god === 'Thiên Ấn') return 'AN';
  if (god === 'Chính Tài' || god === 'Thiên Tài') return 'TAI';
  if (god === 'Thực Thần') return 'THUC_THAN';
  if (god === 'Thất Sát') return 'THAT_SAT';
  if (god === 'Thương Quan') return 'THUONG_QUAN';
  if (god === 'Tỷ Kiên' || god === 'Kiếp Tài') {
    return YANG_BLADE[dmStem] === mo.branchVi ? 'DUONG_NHAN' : 'LOC_KIEP';
  }
  return 'UNKNOWN';
}

function classifyTenGodRoleForAnnual(
  pattern: MonthPatternKey,
  tenGod: string,
  strengthClass: KnownStrengthClass | null,
  hasGod: (...gods: string[]) => boolean,
): 'hy' | 'ky' | 'neutral' {
  if (!tenGod || pattern === 'UNKNOWN') return 'neutral';
  const weak = strengthClass === 'THAN_NHUOC';
  const strong = strengthClass === 'THAN_VUONG';
  const notWeak = strengthClass !== null && !weak;

  switch (pattern) {
    case 'CHINH_QUAN': {
      // L316 natal rescue: Thương Quan is Kỵ ONLY when natal lacks Ấn
      if (tenGod === 'Thương Quan') return hasGod('Chính Ấn', 'Thiên Ấn') ? 'neutral' : 'ky';
      if (tenGod === 'Thất Sát') return 'ky';
      if (tenGod === 'Chính Ấn' || tenGod === 'Thiên Ấn') return 'hy';
      if ((tenGod === 'Chính Tài' || tenGod === 'Thiên Tài') && notWeak && !(hasGod('Thương Quan') && hasGod('Chính Ấn', 'Thiên Ấn'))) {
        return 'hy';
      }
      if ((tenGod === 'Tỷ Kiên' || tenGod === 'Kiếp Tài') && weak) return 'hy';
      return 'neutral';
    }
    case 'AN': {
      if ((tenGod === 'Chính Tài' || tenGod === 'Thiên Tài') && weak && !hasGod('Tỷ Kiên', 'Kiếp Tài')) return 'ky';
      if (tenGod === 'Thất Sát' && strong && !hasGod('Thực Thần', 'Thương Quan')) return 'ky';
      if (tenGod === 'Chính Quan' && !hasGod('Thất Sát')) return 'hy';
      if ((tenGod === 'Thực Thần' || tenGod === 'Thương Quan') && strong) return 'hy';
      if ((tenGod === 'Tỷ Kiên' || tenGod === 'Kiếp Tài') && hasGod('Chính Tài', 'Thiên Tài')) return 'hy';
      return 'neutral';
    }
    case 'TAI': {
      if (tenGod === 'Thất Sát') return hasGod('Thực Thần') ? 'neutral' : 'ky';
      if ((tenGod === 'Tỷ Kiên' || tenGod === 'Kiếp Tài') && notWeak && !hasGod('Thực Thần', 'Thương Quan', 'Chính Quan')) {
        return 'ky';
      }
      if ((tenGod === 'Chính Ấn' || tenGod === 'Thiên Ấn' || tenGod === 'Tỷ Kiên') && weak) return 'hy';
      if ((tenGod === 'Chính Tài' || tenGod === 'Thiên Tài' || tenGod === 'Thực Thần') && notWeak && !hasGod('Chính Quan')) {
        return 'hy';
      }
      if (tenGod === 'Chính Quan' && notWeak && !hasGod('Thực Thần', 'Thương Quan')) return 'hy';
      return 'neutral';
    }
    case 'THUC_THAN': {
      if (tenGod === 'Thiên Ấn' && !hasGod('Chính Tài', 'Thiên Tài')) return 'ky';
      if ((tenGod === 'Chính Tài' || tenGod === 'Thiên Tài') && hasGod('Thất Sát')) return 'ky';
      if ((tenGod === 'Chính Tài' || tenGod === 'Thiên Tài' || tenGod === 'Thực Thần') && notWeak && !hasGod('Thất Sát')) {
        return 'hy';
      }
      if ((tenGod === 'Tỷ Kiên' || tenGod === 'Kiếp Tài') && weak) return 'hy';
      return 'neutral';
    }
    case 'THAT_SAT': {
      if (tenGod === 'Thiên Ấn' && hasGod('Thực Thần') && !hasGod('Chính Tài', 'Thiên Tài')) return 'ky';
      if ((tenGod === 'Chính Tài' || tenGod === 'Thiên Tài') && (hasGod('Chính Ấn', 'Thiên Ấn') || !hasGod('Thực Thần', 'Chính Ấn', 'Thiên Ấn'))) {
        return 'ky';
      }
      if (tenGod === 'Thực Thần' && notWeak) return 'hy';
      if ((tenGod === 'Chính Ấn' || tenGod === 'Thiên Ấn') && !hasGod('Thực Thần')) return 'hy';
      return 'neutral';
    }
    case 'THUONG_QUAN': {
      const usesAn = hasGod('Chính Ấn', 'Thiên Ấn') && !hasGod('Chính Tài', 'Thiên Tài');
      if ((tenGod === 'Chính Tài' || tenGod === 'Thiên Tài') && usesAn) return 'ky';
      if (tenGod === 'Chính Quan' && !hasGod('Chính Ấn', 'Thiên Ấn')) return 'ky';
      if ((tenGod === 'Chính Ấn' || tenGod === 'Thiên Ấn') && usesAn) return 'hy';
      if ((tenGod === 'Chính Tài' || tenGod === 'Thiên Tài') && notWeak && !hasGod('Chính Ấn', 'Thiên Ấn', 'Thất Sát')) {
        return 'hy';
      }
      return 'neutral';
    }
    case 'DUONG_NHAN': {
      const usesQuan = hasGod('Chính Quan') && !hasGod('Thất Sát');
      if (tenGod === 'Thương Quan' && usesQuan && !hasGod('Chính Ấn', 'Thiên Ấn')) return 'ky';
      if ((tenGod === 'Chính Quan' && !hasGod('Thất Sát')) || (tenGod === 'Thất Sát' && !hasGod('Chính Quan'))) {
        return 'hy';
      }
      if ((tenGod === 'Chính Tài' || tenGod === 'Thiên Tài') && usesQuan) return 'hy';
      return 'neutral';
    }
    case 'LOC_KIEP': {
      const usesQuan = hasGod('Chính Quan');
      const usesTai = hasGod('Chính Tài', 'Thiên Tài') && !usesQuan;
      if (tenGod === 'Thương Quan' && usesQuan && !hasGod('Chính Ấn', 'Thiên Ấn')) return 'ky';
      if ((tenGod === 'Thực Thần' || tenGod === 'Thương Quan') && usesTai) return 'hy';
      if ((tenGod === 'Chính Tài' || tenGod === 'Thiên Tài' || tenGod === 'Chính Ấn') && usesQuan && !hasGod('Thương Quan')) {
        return 'hy';
      }
      return 'neutral';
    }
  }
}

function findNatalProtectionForClash(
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

function findBoundSoleDungThan(
  pattern: MonthPatternKey,
  exposed: readonly ZbzqPillarInput[],
  annualStem: string,
): string | null {
  const targetGodsByPattern: Readonly<Record<MonthPatternKey, readonly string[]>> = {
    CHINH_QUAN: ['Chính Quan'],
    AN: ['Chính Quan', 'Chính Ấn', 'Thiên Ấn'],
    TAI: ['Chính Tài', 'Thiên Tài'],
    THUC_THAN: ['Thực Thần'],
    THAT_SAT: ['Thất Sát'],
    THUONG_QUAN: ['Thương Quan'],
    DUONG_NHAN: ['Chính Quan', 'Thất Sát'],
    LOC_KIEP: ['Chính Quan', 'Chính Tài', 'Thiên Tài', 'Thất Sát'],
    UNKNOWN: [],
  };
  const targetGods = targetGodsByPattern[pattern];
  for (const tg of targetGods) {
    const matches = exposed.filter((p) => p.tenGodStemVi === tg);
    // ZBZQ L62: only sole exposed stem is bound away ("hợp nhất lưu nhất" does not apply)
    if (matches.length === 1 && STEM_HOP.has(`${annualStem}-${matches[0]!.stemVi}`)) {
      return `${matches[0]!.stemVi} (${tg})`;
    }
  }
  return null;
}

export function evaluateBaziAnnual(
  bazi: ZbzqBaziInput,
  targetYearFallback?: number,
  pillarFactIds: readonly string[] = [],
  interactionFactIds: readonly string[] = [],
): ZbzqTopicEval {
  const defaultSourceId = 'ZBZQ-HANH-VAN';
  const make = (
    ruleId: string,
    direction: IndependentDirection,
    term: string,
    summaryVi: string,
    flipVi: string,
    anchorVi: string,
    extraFactIds: readonly string[] = [],
  ): ZbzqTopicEval => ({
    ruleId,
    direction,
    sourceId: defaultSourceId,
    sourceVi: SOURCE_LABELS[defaultSourceId]!,
    term,
    summaryVi,
    flipVi,
    anchorVi,
    conditionVi: term,
    factIds: [...new Set([...pillarFactIds, ...extraFactIds])],
  });

  const resolvedAnnual = resolveBaziAnnualCanChi(bazi, targetYearFallback);
  const targetYear = resolvedAnnual?.targetYear;
  const annualStem = resolvedAnnual?.stemVi ?? '';
  const annualBranch = resolvedAnnual?.branchVi ?? '';

  // Prio 1: Missing 4 pillars or annual Can–Chi
  if (!hasValidFourPillars(bazi) || !resolvedAnnual || !annualStem || !annualBranch || !targetYear) {
    return make(
      'ZBZQ-THEO-NAM-THIEU-DU-KIEN',
      'undetermined',
      'Thiếu dữ kiện bốn trụ hoặc can–chi lưu niên',
      `Bát Tự chưa đủ dữ kiện bốn trụ gốc và can–chi năm ${targetYear ?? 'đang xét'} để đối chiếu tương tác lưu niên.`,
      'Cần đủ bốn trụ hợp lệ (có giờ sinh) và can–chi năm mục tiêu (sau mốc Lập Xuân).',
      'chưa đủ dữ kiện lưu niên Bát Tự',
    );
  }

  const [yr, mo, dy, hr] = bazi.pillars as readonly [
    ZbzqPillarInput,
    ZbzqPillarInput,
    ZbzqPillarInput,
    ZbzqPillarInput,
  ];
  const dmStem = bazi.dayMasterStemVi || dy.stemVi;
  const strengthClass = parseKnownStrengthClass(bazi.strengthClass);
  const knownStrength = strengthClass !== null;
  const strengthLabelVi = resolveStrengthLabel(bazi, strengthClass);
  const moHidden = getHiddenStems(mo, dmStem);
  const moMainGod = moHidden[0]?.tenGodVi ?? mo.tenGodStemVi;
  const exposed = [yr, mo, hr];
  const exposedGods = exposed.map((p) => p.tenGodStemVi);
  const hasGod = (...gods: string[]) => exposedGods.some((g) => gods.includes(g));
  const mh = analyzeMonthBranchHits(bazi.pillars);

  const annualCanChi = `${annualStem} ${annualBranch}`;
  const annualStemGod = resolvedAnnual.stemTenGod || computeTenGod(dmStem, annualStem);
  const annualHiddenMain =
    resolvedAnnual.hiddenMainTenGod ||
    computeTenGod(dmStem, HIDDEN_STEMS_BY_BRANCH[annualBranch]?.[0]?.stemVi ?? '');

  const patternKey = detectAnnualPatternKey(bazi, dmStem, mo, mh);
  const annualStemRole = classifyTenGodRoleForAnnual(patternKey, annualStemGod, strengthClass, hasGod);
  const annualBranchMainRole = classifyTenGodRoleForAnnual(patternKey, annualHiddenMain, strengthClass, hasGod);
  const stemCouldBeHyIfStrengthKnown =
    !knownStrength &&
    (classifyTenGodRoleForAnnual(patternKey, annualStemGod, 'THAN_VUONG', hasGod) === 'hy' ||
      classifyTenGodRoleForAnnual(patternKey, annualStemGod, 'THAN_NHUOC', hasGod) === 'hy');
  const branchCouldBeKyIfStrengthKnown =
    !knownStrength &&
    (classifyTenGodRoleForAnnual(patternKey, annualHiddenMain, 'THAN_VUONG', hasGod) === 'ky' ||
      classifyTenGodRoleForAnnual(patternKey, annualHiddenMain, 'THAN_NHUOC', hasGod) === 'ky');

  const clashMonth = isBranchClash(annualBranch, mo.branchVi);
  const clashDay = isBranchClash(annualBranch, dy.branchVi);
  const hinhMonth = isBranchHinh(annualBranch, mo.branchVi);
  const hinhDay = isBranchHinh(annualBranch, dy.branchVi);
  const monthProtect = clashMonth ? findNatalProtectionForClash(bazi.pillars, 1, annualBranch) : null;
  const dayProtect = clashDay ? findNatalProtectionForClash(bazi.pillars, 2, annualBranch) : null;
  const natalProtectsMonth = Boolean(monthProtect);
  const natalProtectsDay = Boolean(dayProtect);

  const tkdxMonth = isStemOvercome(annualStem, mo.stemVi) && clashMonth;
  const tkdxDay = isStemOvercome(annualStem, dy.stemVi) && clashDay;
  const pureEarthTombSelfClash =
    clashMonth &&
    FOUR_TOMBS.has(annualBranch) &&
    FOUR_TOMBS.has(mo.branchVi) &&
    (moHidden[0]?.elementVi ?? STEM_ELEMENT[moHidden[0]?.stemVi ?? '']) === 'Thổ';

  const baseAnchor = `lưu niên ${targetYear} (${annualCanChi} · can ${annualStemGod}) phối trụ tháng ${mo.stemVi} ${mo.branchVi}`;

  // Prio 2: Hội hợp giải xung (ZBZQ L330 "phùng xung nhi bất xung")
  if ((clashMonth && natalProtectsMonth) || (clashDay && natalProtectsDay)) {
    const isMonthTarget = clashMonth && natalProtectsMonth;
    const targetRole = isMonthTarget ? 'tháng' : 'ngày';
    const targetBranch = isMonthTarget ? mo.branchVi : dy.branchVi;
    const protectionDetailVi = isMonthTarget ? monthProtect! : dayProtect!;
    return make(
      'ZBZQ-THEO-NAM-HOI-HOP-GIAI-XUNG',
      'undetermined',
      'Hội hợp giải xung lưu niên (L330)',
      `Bát Tự năm ${targetYear} (${annualCanChi}) có chi ${annualBranch} xung chi ${targetRole} ${targetBranch}, nhưng tứ trụ gốc có yếu tố hội hợp giải xung (${protectionDetailVi}); theo Luận hành vận (L330), thế xung bị giảm lực hoặc chuyển hóa nên chưa chốt một chiều thuận/nghịch đơn tuyến.`,
      'Nếu chi giờ đổi làm mất yếu tố hội hợp bảo hộ hoặc làm phát sinh xung không giải, chiều nhận định năm sẽ đổi sang lưu ý biến động.',
      `${baseAnchor}, ${protectionDetailVi}`,
      interactionFactIds,
    );
  }

  // Prio 3: Thiên Khắc Địa Xung vào Đề Cương (trụ tháng) vô giải
  if (tkdxMonth && !natalProtectsMonth) {
    return make(
      'ZBZQ-THEO-NAM-TKDX-DE-CUONG',
      'friction',
      'Thiên Khắc Địa Xung trụ tháng (Đề Cương)',
      `Bát Tự năm ${targetYear} (${annualCanChi}) tạo thế Thiên Khắc Địa Xung trực tiếp với trụ tháng ${mo.stemVi} ${mo.branchVi} (đề cương) mà tứ trụ không có hội hợp giải xung; theo Luận hành vận (L326: xung tháng gấp hơn xung ngày/giờ; đối chiếu thêm Tuế vận trong Trích Thiên Tủy L11286), đây là tín hiệu năm dễ có xáo trộn cấu trúc và thay đổi nhịp sống đáng kể.`,
      'Nếu nguyên cục có chi lục hợp/tam hợp giải xung với chi tháng hoặc chi lưu niên (L330), hoặc mốc thời gian đang xem nằm trước tiết Lập Xuân, nhận định này sẽ đổi.',
      `${baseAnchor}, Thiên Khắc Địa Xung trụ tháng`,
      interactionFactIds,
    );
  }

  // Prio 4: Thiên Khắc Địa Xung vào Trụ Ngày trên nền Thân Nhược hoặc can năm Kỵ
  if (tkdxDay && !natalProtectsDay && (strengthClass === 'THAN_NHUOC' || annualStemRole === 'ky')) {
    return make(
      'ZBZQ-THEO-NAM-TKDX-NHAT-TRU-NHUOC',
      'friction',
      'Thiên Khắc Địa Xung trụ ngày (Thân Nhược / Kỵ Thần)',
      `Bát Tự năm ${targetYear} (${annualCanChi}) tạo Thiên Khắc Địa Xung vào trụ ngày ${dy.stemVi} ${dy.branchVi} trên nền ${strengthLabelVi} (hoặc can năm thuộc Kỵ Thần) mà không có hợp giải; theo Luận hành vận (L328) và đối chiếu Tuế vận trong Trích Thiên Tủy (L11286), năm này cần chú ý áp lực trực tiếp lên nhịp sinh hoạt và quyết định cá nhân.`,
      'Nếu nhật chủ ở thế Thân Vượng đi cùng can năm là Hỷ Thần (L328 + DTS L11286) hoặc có chi hợp giải xung Nhật Chi, nhận định chuyển sang trung tính/chưa chốt.',
      `${baseAnchor}, Thiên Khắc Địa Xung trụ ngày ${dy.stemVi} ${dy.branchVi}`,
      interactionFactIds,
    );
  }

  // Prio 5: Lục xung Đề Cương không phải Hỷ Thần
  if (
    clashMonth &&
    !natalProtectsMonth &&
    !pureEarthTombSelfClash &&
    annualStemRole !== 'hy' &&
    !stemCouldBeHyIfStrengthKnown
  ) {
    return make(
      'ZBZQ-THEO-NAM-XUNG-DE-CUONG-KY',
      'friction',
      'Lưu niên xung trực tiếp chi tháng (Đề Cương)',
      `Bát Tự năm ${targetYear} (${annualCanChi}) có chi ${annualBranch} lục xung trực tiếp vào chi tháng ${mo.branchVi} (đề cương) trong khi can năm (${annualStem} · ${annualStemGod}) không thuộc nhánh Hỷ Thần nâng đỡ; theo Luận hành vận (L326–L328), nhịp công việc và nền tảng năm dễ xáo trộn hơn thường lệ.`,
      'Nếu can lưu niên là Hỷ Thần (L328: vận bản mỹ phùng xung tắc khinh) hoặc tứ trụ có chi hội hợp giải xung (L330), nhận định sẽ đổi sang chưa chốt đơn chiều.',
      `${baseAnchor}, chi ${annualBranch} xung chi tháng ${mo.branchVi}`,
      interactionFactIds,
    );
  }

  // Prio 6: Lưu niên hợp khứ Dụng Thần đơn độc (L50, L312, L322)
  const boundStemVi = findBoundSoleDungThan(patternKey, exposed, annualStem);
  if (boundStemVi) {
    return make(
      'ZBZQ-THEO-NAM-HOP-KHU-DUNG-THAN',
      'friction',
      `Lưu niên hợp khứ dụng thần đơn độc (${boundStemVi})`,
      `Bát Tự năm ${targetYear} (${annualCanChi}) có can ${annualStem} (${annualStemGod}) hợp khứ can dụng thần đơn độc (${boundStemVi}) trên tứ trụ; theo Luận hành vận (L312, L322) và Luận thập can phối hợp (L50), mục tiêu trọng tâm trong năm dễ bị ràng buộc hoặc phân tâm sang ngã rẽ phụ.`,
      'Nếu tứ trụ gốc có hai can dụng thần cùng lộ (hợp nhất lưu nhất, L62) hoặc đổi giờ sinh làm thay đổi can lộ, nhận định ràng buộc này sẽ đổi.',
      `${baseAnchor}, can ${annualStem} hợp khứ ${boundStemVi}`,
      interactionFactIds,
    );
  }

  // Prio 7: Kỵ Thần phá cách (không bị can gốc hợp khứ)
  const annualStemBoundByNatal = exposed.some((p) => STEM_HOP.has(`${annualStem}-${p.stemVi}`));
  if (annualStemRole === 'ky' && !annualStemBoundByNatal) {
    return make(
      'ZBZQ-THEO-NAM-KY-THAN-PHA-CACH',
      'friction',
      `Can lưu niên mang Kỵ Thần (${annualStemGod}) phá cách`,
      `Bát Tự năm ${targetYear} (${annualCanChi}) đưa can ${annualStem} (${annualStemGod}) vào vai Kỵ Thần trực tiếp nghịch với cách cục nguyệt lệnh ${mo.branchVi} (${moMainGod}) trong khi nguyên cục thiếu sẵn thần cứu ứng; theo Luận hành vận (L312), năm dễ phát sinh lực cản và đòi hỏi kỷ luật kiểm soát rủi ro.`,
      'Nếu tứ trụ gốc có sẵn thần cứu ứng (ví dụ Chính Quan có Ấn sẵn khi gặp năm Thương Quan, L316) hoặc can năm bị can gốc hợp khứ, nhận định sẽ đổi.',
      `${baseAnchor}, can Kỵ Thần ${annualStem} (${annualStemGod})`,
    );
  }

  // Prio 8: Xung Nhật Chi + can Kỵ Thần (L328)
  if (clashDay && !natalProtectsDay && annualStemRole === 'ky') {
    return make(
      'ZBZQ-THEO-NAM-XUNG-NHAT-CHI-KY',
      'friction',
      'Lưu niên xung Nhật Chi kèm can Kỵ Thần',
      `Bát Tự năm ${targetYear} (${annualCanChi}) vừa có chi ${annualBranch} xung chi ngày ${dy.branchVi} vừa mang can Kỵ Thần ${annualStem} (${annualStemGod}); theo Luận hành vận (L328: vận đã kỵ lại gặp xung thì nặng hơn), nhịp cá nhân và gia đạo trong năm dễ gặp xáo trộn cần chậm nhịp xử lý.`,
      'Nếu can năm không phải Kỵ Thần hoặc tứ trụ có chi hợp giải xung Nhật Chi, nhận định sẽ giảm nhẹ sang trung tính/chưa chốt.',
      `${baseAnchor}, xung chi ngày ${dy.branchVi} kèm Kỵ Thần`,
      interactionFactIds,
    );
  }

  // Prio 9: Hỷ Thần thành cách sạch xung/hình
  if (
    annualStemRole === 'hy' &&
    !clashMonth &&
    !clashDay &&
    !hinhMonth &&
    !hinhDay &&
    annualBranchMainRole !== 'ky' &&
    !branchCouldBeKyIfStrengthKnown
  ) {
    return make(
      'ZBZQ-THEO-NAM-HY-THAN-THANH-CACH',
      'steady',
      `Lưu niên mang Hỷ Thần (${annualStemGod}) trợ cách cục`,
      `Bát Tự năm ${targetYear} (${annualCanChi}) mang can ${annualStem} (${annualStemGod}) thuộc nhóm Hỷ Thần trợ cách cục nguyệt lệnh ${mo.branchVi} (${moMainGod}), chi ${annualBranch} không xung/hình chi tháng hay chi ngày và không phạm Kỵ Thần; theo Luận hành vận (L310, L318, L354), nền vận năm nghiêng về nhịp thuận và dễ triển khai kế hoạch có trật tự.`,
      `Nếu giờ sinh đổi làm thay đổi sức thân/cách cục gốc, hoặc thời điểm xem nằm trước tiết Lập Xuân của năm ${targetYear}, nhận định thuận nhịp này sẽ đổi.`,
      `${baseAnchor}, Hỷ Thần ${annualStem} (${annualStemGod}) sạch xung`,
    );
  }

  // Prio 10: Can–Chi trái chiều (L318, L328) or TKDX Day on non-weak DM + non-Kỵ stem
  if (
    (annualStemRole === 'hy' && (clashMonth || clashDay || hinhMonth || hinhDay || annualBranchMainRole === 'ky')) ||
    (tkdxDay && !natalProtectsDay)
  ) {
    const isHyStem = annualStemRole === 'hy';
    const termVi = isHyStem
      ? 'Tín hiệu can–chi lưu niên đan xen (L318, L328)'
      : 'Thiên Khắc Địa Xung trụ ngày nhưng can năm trung tính (L328)';
    const tkdxStrengthNoteVi =
      strengthClass === 'THAN_VUONG' || strengthClass === 'CAN_BANG'
        ? 'và nhật chủ không ở thế Thân Nhược'
        : 'và độ vượng suy của nhật chủ chưa xác lập rõ';
    const summaryVi = isHyStem
      ? `Bát Tự năm ${targetYear} (${annualCanChi}) có tín hiệu can–chi đan xen (can ${annualStem} · ${annualStemGod} nghiêng về trợ lực nhưng chi ${annualBranch} lại chạm xung/kỵ); theo Luận hành vận (L318, L328: vận bản mỹ phùng xung tắc khinh), không chốt đơn chiều thuận hay nghịch cho cả năm.`
      : `Bát Tự năm ${targetYear} (${annualCanChi}) tạo Thiên Khắc Địa Xung với trụ ngày ${dy.stemVi} ${dy.branchVi}, nhưng can năm (${annualStem} · ${annualStemGod}) ở trạng thái trung tính ${tkdxStrengthNoteVi}; theo Luận hành vận (L328) và Trích Thiên Tủy (L11286), tín hiệu đan xen nên không chốt đơn chiều thuận hay nghịch cho cả năm.`;
    const anchorSuffix = isHyStem
      ? 'can–chi trái chiều'
      : `Thiên Khắc Địa Xung trụ ngày ${dy.stemVi} ${dy.branchVi} (can năm trung tính)`;
    return make(
      'ZBZQ-THEO-NAM-CAN-CHI-TRAI-CHIEU',
      'undetermined',
      termVi,
      summaryVi,
      'Nếu chi năm không còn chạm xung/kỵ (khi chuyển sang năm khác hoặc đổi giờ sinh làm đổi cục), nhận định sẽ tách rõ hơn.',
      `${baseAnchor}, ${anchorSuffix}`,
      interactionFactIds,
    );
  }

  // Prio 11: Month pattern unknown/variable
  if (patternKey === 'UNKNOWN') {
    return make(
      'ZBZQ-THEO-NAM-NGUYET-LENH-BIEN-HOA',
      'undetermined',
      'Nguyệt lệnh biến hóa chưa chốt trục hỷ/kỵ lưu niên',
      `Bát Tự gốc có nguyệt lệnh ${mo.branchVi} thuộc diện biến hóa hoặc tương tác phức hợp, còn năm ${targetYear} (${annualCanChi}) không tạo Thiên Khắc Địa Xung trực tiếp; do chưa chốt một trục hỷ/kỵ đơn giản, hệ thống giữ lưu niên ở mức chưa đủ căn cứ chốt hướng.`,
      'Nếu tứ trụ gốc xác lập một cách cục nguyệt lệnh rõ ràng không bị xung xen hợp, trục hỷ/kỵ của lưu niên mới có thể đối chiếu đầy đủ.',
      `${baseAnchor}, nguyệt lệnh biến hóa`,
    );
  }

  // Prio 12: Neutral fallback
  return make(
    'ZBZQ-THEO-NAM-CHUA-CHOT',
    'undetermined',
    'Lưu niên Bát Tự trung hòa',
    `Bát Tự năm ${targetYear} (${annualCanChi}, can ${annualStem} · ${annualStemGod}) không rơi vào nhóm Hỷ Thần trợ cách hay Kỵ Thần phá cách dứt khoát và không xung phá trụ tháng; giữ ở mức tham khảo trung hòa theo Tử Bình Chân Thuyên.`,
    'Khi chuyển sang năm khác (từ tiết Lập Xuân) mang Hỷ/Kỵ Thần rõ hoặc có xung trực tiếp trụ tháng/ngày, nhận định Bát Tự theo năm sẽ đổi.',
    baseAnchor,
  );
}

// ===========================================================================
// 3B. CÙNG THÔNG BẢO GIÁM — ĐIỀU HẬU KHÍ HẬU (`CTBG-DIEU-HAU`)
// ===========================================================================

const CTBG_SOURCE_VI =
  'Cùng Thông Bảo Giám (khí hậu theo Nhật chủ và Chi tháng — tách riêng khỏi trục thành/bại Tử Bình Chân Thuyên).';

const DIEU_HAU_FORBIDDEN_BLEED_RE = /Thân\s+Vượng|Thân\s+Nhược|Tân\s+Biên|Tử\s+Vi/i;

export function evaluateCungThongDieuHau(
  bazi: ZbzqBaziInput | undefined,
  opts?: { readonly hourKnown: boolean; readonly targetYear?: number | undefined },
): CungThongDieuHauResult | null {
  if (!bazi?.pillars || bazi.pillars.length < 3) return null;
  const hourKnown = opts?.hourKnown ?? true;
  if (hourKnown && !hasValidFourPillars(bazi)) return null;

  const yr = bazi.pillars[0];
  const mo = bazi.pillars[1];
  const dy = bazi.pillars[2];
  if (
    !yr || !mo || !dy ||
    !yr.stemVi || !yr.branchVi || yr.stemVi === '—' || yr.branchVi === '—' ||
    !mo.stemVi || !mo.branchVi || mo.stemVi === '—' || mo.branchVi === '—' ||
    !dy.stemVi || !dy.branchVi || dy.stemVi === '—' || dy.branchVi === '—'
  ) {
    return null;
  }

  const rawGods = Array.isArray(bazi.dieuHauGodsVi) ? bazi.dieuHauGodsVi : [];
  const primaryStemsVi = [...new Set(rawGods.filter((s): s is string => typeof s === 'string' && stemIdx(s) >= 0))];
  const rawSummary = typeof bazi.dieuHauSummaryVi === 'string' ? bazi.dieuHauSummaryVi.trim() : '';
  const safeRawSummary =
    rawSummary && !DIEU_HAU_FORBIDDEN_BLEED_RE.test(rawSummary) ? rawSummary.replace(/\.+$/, '') : '';

  if (primaryStemsVi.length === 0 && !safeRawSummary) return null;

  const dmStem = bazi.dayMasterStemVi || dy.stemVi;
  // Strictly ignore pillars[3] when hourKnown === false!
  const exposedPillars = hourKnown ? [yr, mo, bazi.pillars[3]!] : [yr, mo];
  const branchPillars = hourKnown ? [yr, mo, dy, bazi.pillars[3]!] : [yr, mo, dy];

  const exposedStemSet = new Set(exposedPillars.map((p) => p.stemVi));
  const hiddenStemSet = new Set<string>();
  for (const p of branchPillars) {
    for (const h of getHiddenStems(p, dmStem)) {
      if (h.stemVi) hiddenStemSet.add(h.stemVi);
    }
  }

  const exposedStemsVi = primaryStemsVi.filter((s) => exposedStemSet.has(s));
  const hiddenStemsVi = primaryStemsVi.filter((s) => !exposedStemSet.has(s) && hiddenStemSet.has(s));

  let presenceStatus: CungThongDieuHauResult['presenceStatus'] = 'summary_only';
  const parts: string[] = [];

  if (primaryStemsVi.length > 0) {
    const stemsLabel = primaryStemsVi.join(', ');
    parts.push(
      `Nhật chủ ${dmStem} sinh tháng ${mo.branchVi} theo Cùng Thông Bảo Giám ưu tiên khí điều hậu ${stemsLabel}${safeRawSummary ? ` (${safeRawSummary})` : ''}.`,
    );

    if (hourKnown) {
      if (exposedStemsVi.length > 0) {
        presenceStatus = 'exposed_in_chart';
        parts.push(
          hiddenStemsVi.length > 0
            ? `Trong tứ trụ gốc, ${exposedStemsVi.join(', ')} đã lộ thiên can và ${hiddenStemsVi.join(', ')} tàng ẩn trong địa chi.`
            : `Trong tứ trụ gốc, ${exposedStemsVi.join(', ')} đã lộ thiên can.`,
        );
      } else if (hiddenStemsVi.length > 0) {
        presenceStatus = 'hidden_in_chart';
        parts.push(
          `Trong tứ trụ gốc, ${hiddenStemsVi.join(', ')} đang tàng ẩn trong địa chi (chưa lộ trên thiên can).`,
        );
      } else {
        presenceStatus = 'missing_in_chart';
        parts.push(
          `Các can điều hậu ưu tiên (${stemsLabel}) chưa thấy trong tứ trụ gốc, cần đại vận hoặc lưu niên bổ trợ.`,
        );
      }
    } else {
      if (exposedStemsVi.length > 0 || hiddenStemsVi.length > 0) {
        presenceStatus = exposedStemsVi.length > 0 ? 'exposed_in_chart' : 'hidden_in_chart';
        const foundChunks: string[] = [];
        if (exposedStemsVi.length > 0) foundChunks.push(`${exposedStemsVi.join(', ')} lộ thiên can`);
        if (hiddenStemsVi.length > 0) foundChunks.push(`${hiddenStemsVi.join(', ')} tàng ẩn trong địa chi`);
        parts.push(
          `Khí điều hậu đã xuất hiện ở 3 trụ Năm–Tháng–Ngày (${foundChunks.join('; ')}); trụ Giờ chưa rõ vẫn có thể bổ sung hoặc điều chỉnh độ cân bằng khí hậu.`,
        );
      } else {
        presenceStatus = 'missing_in_chart';
        parts.push(
          `Các can điều hậu ưu tiên (${stemsLabel}) chưa thấy trong 3 trụ đã biết; trụ Giờ vẫn có thể bổ sung.`,
        );
      }
    }
  } else {
    parts.push(
      hourKnown
        ? `Nhật chủ ${dmStem} sinh tháng ${mo.branchVi}: ${safeRawSummary}.`
        : `Nhật chủ ${dmStem} sinh tháng ${mo.branchVi}: ${safeRawSummary}. Trụ Giờ chưa rõ vẫn có thể bổ sung khí điều hậu cho toàn cục.`,
    );
  }

  const annualMatchedStemsVi: string[] = [];
  if (hourKnown && typeof opts?.targetYear === 'number' && Number.isInteger(opts.targetYear) && primaryStemsVi.length > 0) {
    const annual = resolveBaziAnnualCanChi(bazi, opts.targetYear, dmStem);
    if (annual) {
      const annualMainHidden = HIDDEN_STEMS_BY_BRANCH[annual.branchVi]?.[0]?.stemVi ?? '';
      for (const s of primaryStemsVi) {
        if (s === annual.stemVi || s === annualMainHidden) {
          annualMatchedStemsVi.push(s);
        }
      }
      if (annualMatchedStemsVi.length > 0) {
        parts.push(
          `Lưu niên ${annual.targetYear} (${annual.stemVi} ${annual.branchVi}) mang khí ${annualMatchedStemsVi.join(', ')} thuộc nhóm điều hậu của lá số, đóng vai trò bổ trợ khí hậu theo mùa (tham khảo độc lập).`,
        );
      } else {
        parts.push(
          `Lưu niên ${annual.targetYear} (${annual.stemVi} ${annual.branchVi}) chưa trực tiếp đưa can điều hậu ưu tiên (${primaryStemsVi.join(', ')}) vào trục can–chi chính.`,
        );
      }
    }
  }

  return {
    sourceId: 'CTBG-DIEU-HAU',
    sourceVi: CTBG_SOURCE_VI,
    summaryVi: parts.join(' '),
    primaryStemsVi,
    exposedStemsVi,
    hiddenStemsVi,
    annualMatchedStemsVi,
    presenceStatus,
  };
}

// ===========================================================================
// 4. UNKNOWN-HOUR DAY-ONLY 3-PILLAR BÁT TỰ OBSERVATIONS (`day-only-3-pillars`)
// ===========================================================================

const MANDATORY_DAY_ONLY_CAVEATS: readonly DayOnlyBaziCaveat[] = [
  {
    caveatId: 'LATE_ZI_23_24_ROLLOVER',
    titleVi: 'Ranh giới khung 23:00–24:00 (giờ Tý muộn / Dạ Tý)',
    textVi:
      'Nếu sinh trong khung 23:00–24:00 (Dạ Tý), trụ Ngày và Nhật chủ có thể chuyển sang ngày hôm sau tùy quy ước tính giờ Tý muộn (đối chiếu Trích Thiên Tủy, mục Sinh thời L2433–L2435).',
  },
  {
    caveatId: 'SOLAR_TERM_BOUNDARY_SHIFT',
    titleVi: 'Ranh giới 12 Tiết Khí (đặc biệt Lập Xuân)',
    textVi:
      'Nếu ngày sinh rơi sát thời điểm giao tiết khí (thường quanh mùng 4–8 dương lịch mỗi tháng; riêng Lập Xuân khoảng 3–5/2), trụ Tháng — và quanh Lập Xuân là cả trụ Năm — đổi đúng vào phút giao tiết nên chưa rõ giờ sinh thì mốc năm/tháng vẫn có thể thay đổi.',
  },
  {
    caveatId: 'HOUR_PILLAR_SWING_NOTE',
    titleVi: 'Biên độ thay đổi do thiếu trụ Giờ',
    textVi:
      'Trụ Giờ chiếm 2 trong 8 chữ của Tứ Trụ và có thể bổ sung căn khí nhật chủ (L76–L78), đưa vào thần cứu ứng hoặc phá cách (L248–L260), hoặc giải/kích hoạt hình–xung địa chi (L86–L94). Không suy đoán giờ sinh khi chưa xác thực (Luận thời thuyết dĩ ngoa truyền ngoa, L386).',
  },
];

export function buildDayOnlyBaziObservations(
  bazi: ZbzqBaziInput | undefined,
  targetYear?: number,
): DayOnlyBaziReport | null {
  if (!bazi?.pillars || bazi.pillars.length < 3) return null;
  const three = bazi.pillars.slice(0, 3);
  const [yr, mo, dy] = three;
  if (
    !yr || !mo || !dy ||
    !yr.stemVi || !yr.branchVi || yr.stemVi === '—' || yr.branchVi === '—' ||
    !mo.stemVi || !mo.branchVi || mo.stemVi === '—' || mo.branchVi === '—' ||
    !dy.stemVi || !dy.branchVi || dy.stemVi === '—' || dy.branchVi === '—'
  ) {
    return null;
  }

  const dmStem = bazi.dayMasterStemVi || dy.stemVi;
  const dmIdx = stemIdx(dmStem);
  const dmEl = (bazi.dayMasterElement as ElementVi | undefined) ?? STEM_ELEMENT[dmStem];
  if (dmIdx < 0 || !dmEl) return null;

  const yinYangVi = dmIdx % 2 === 0 ? 'Dương' : 'Âm';
  const observations: DayOnlyBaziObservation[] = [];

  // Obs 1: Nhật chủ khí chất (L12–L21)
  observations.push({
    observationId: 'ZBZQ-DAY3-NHAT-CHU-KHI-CHAT',
    titleVi: 'Trục Nhật chủ (Can ngày)',
    textVi: `Nhật chủ (can ngày) là ${dmStem} thuộc ${yinYangVi} ${dmEl} — đây là trục gốc để định thập thần của cả lá số trong Bát Tự (thuần mô tả cấu trúc can–chi theo mục Luận thập can thập nhị chi, không dự báo tính cách hay cát hung cố định).`,
    sourceId: 'ZBZQ-CAN-CHI-THONG-CAN',
    citationVi: 'Tử Bình Chân Thuyên, Luận thập can thập nhị chi (L12–L21)',
  });

  // Obs 2: Nguyệt lệnh bản khí (L98–L104)
  const moHidden = getHiddenStems(mo, dmStem);
  const moMain = moHidden[0];
  let monthPatternGroup: 'thuan_dung' | 'nghich_dung' | 'unknown' = 'unknown';
  if (moMain?.stemVi && moMain.tenGodVi) {
    const thuanSet = new Set(['Chính Tài', 'Thiên Tài', 'Chính Quan', 'Chính Ấn', 'Thiên Ấn', 'Thực Thần']);
    const nghichSet = new Set(['Thất Sát', 'Thương Quan', 'Tỷ Kiên', 'Kiếp Tài']);
    if (thuanSet.has(moMain.tenGodVi)) monthPatternGroup = 'thuan_dung';
    else if (nghichSet.has(moMain.tenGodVi)) monthPatternGroup = 'nghich_dung';
    const patternGroupVi =
      monthPatternGroup === 'thuan_dung'
        ? 'nhóm thuận dụng (Tài, Quan, Ấn, Thực)'
        : monthPatternGroup === 'nghich_dung'
          ? 'nhóm nghịch dụng (Sát, Thương, Kiếp/Nhận)'
          : 'nguyệt lệnh cần đối chiếu thêm';
    observations.push({
      observationId: 'ZBZQ-DAY3-NGUYET-LENH-BAN-KHI',
      titleVi: 'Bản khí nguyệt lệnh (Chi tháng)',
      textVi: `Chi tháng ${mo.branchVi} mang bản khí ${moMain.stemVi} (${moMain.tenGodVi}), trong Tử Bình Chân Thuyên (L98–L104) thuộc ${patternGroupVi}. Đây mới là gốc nguyệt lệnh ở tầng 3 trụ; trụ Giờ vẫn có thể làm thấu tàng can phụ (dụng thần biến hóa) hoặc quyết định thành/bại toàn cục.`,
      sourceId: 'ZBZQ-DUNG-THAN',
      citationVi: 'Tử Bình Chân Thuyên, Luận dụng thần (L98–L104)',
    });
  }

  // Obs 3: Đắc lệnh vs Thất lệnh theo mùa sinh (L74–L76) — NEVER outputs final Thân Vượng/Nhược!
  const moEl = (mo.branchElement as ElementVi | undefined) ?? BRANCH_ELEMENT[mo.branchVi];
  let seasonalAlignment: 'dac_lenh' | 'that_lenh' | 'unknown' = 'unknown';
  if (moEl) {
    const dmElIdx = ELEMENTS.indexOf(dmEl);
    const moElIdx = ELEMENTS.indexOf(moEl);
    // Đắc lệnh when month element is same as DM or generates DM (Ấn)
    const isDacLenh = moElIdx === dmElIdx || (moElIdx + 1) % 5 === dmElIdx;
    seasonalAlignment = isDacLenh ? 'dac_lenh' : 'that_lenh';
    const seasonalLabelVi = isDacLenh
      ? 'đắc lệnh theo tiết khí (chi tháng cùng hành hoặc sinh cho Nhật chủ)'
      : 'thất lệnh theo tiết khí (chi tháng không cùng hành hay sinh trực tiếp cho Nhật chủ)';
    observations.push({
      observationId: 'ZBZQ-DAY3-DAC-LENH-THOI-TIET',
      titleVi: 'Mùa sinh (Đắc lệnh / Thất lệnh)',
      textVi: `Xét riêng mùa sinh theo chi tháng ${mo.branchVi}, nhật chủ ${dmStem} đang ở trạng thái ${seasonalLabelVi}. Tuy nhiên Tử Bình Chân Thuyên (L74–L76) nhấn mạnh 'đắc thời bất tất vượng, thất thời bất tất nhược', nên không suy từ mùa sinh sang kết luận độ mạnh yếu cuối cùng khi thiếu trụ Giờ.`,
      sourceId: 'ZBZQ-CAN-CHI-THONG-CAN',
      citationVi: 'Tử Bình Chân Thuyên, Luận thập can đắc thời bất vượng thất thời bất nhược (L74–L76)',
    });
  }

  // Obs 4: Asymmetric 3-pillar rooting (L44, L76–L78)
  const threeBranches = [yr.branchVi, mo.branchVi, dy.branchVi];
  const rootInfo = classifyDayMasterRoots(dmStem, dmEl, threeBranches);
  const threePillarRootStatus: DayOnlyBaziReport['threePillarRootStatus'] =
    rootInfo.level === 'trong_can'
      ? 'confirmed_heavy_root_in_3_pillars'
      : rootInfo.level === 'khinh_can'
        ? 'confirmed_light_root_in_3_pillars'
        : 'unconfirmed_no_root_in_3_pillars_hour_may_supply';
  const branchChain = `${yr.branchVi}–${mo.branchVi}–${dy.branchVi}`;
  observations.push({
    observationId: 'ZBZQ-DAY3-THONG-CAN-BA-TRU',
    titleVi: 'Thông căn Nhật chủ trong 3 địa chi đã biết',
    textVi:
      rootInfo.level === 'trong_can'
        ? `Trong 3 địa chi đã biết (${branchChain}), nhật chủ ${dmStem} đã ghi nhận trọng căn (${rootInfo.heavyBranches.join(', ')}); trụ Giờ vẫn có thể củng cố thêm hoặc gây hình/xung vào các chi này.`
        : rootInfo.level === 'khinh_can'
          ? `Trong 3 địa chi đã biết (${branchChain}), nhật chủ ${dmStem} đã ghi nhận khinh căn (${rootInfo.lightBranches.join(', ')}); trụ Giờ vẫn có thể bổ sung trọng căn hoặc gây hình/xung vào các chi này.`
          : `Trong 3 địa chi đã biết (${branchChain}), chưa thấy căn khí trực tiếp của nhật chủ ${dmStem}; tuy nhiên tuyệt đối chưa kết luận vô căn vì trụ Giờ chưa rõ vẫn có thể mang Trường Sinh, Lộc hoặc Nhận (L76).`,
    sourceId: 'ZBZQ-CAN-CHI-THONG-CAN',
    citationVi: 'Tử Bình Chân Thuyên, Luận âm dương sinh tử (L44) & L76–L78',
  });

  // Obs 5: Revealed month hidden stems on Year/Month stems (presence only, L120, L206)
  const revealedStems = moHidden
    .filter((h) => h.stemVi === yr.stemVi || h.stemVi === mo.stemVi)
    .map((h) => h.stemVi);
  const uniqueRevealed = [...new Set(revealedStems)];
  if (uniqueRevealed.length > 0) {
    const revealedDesc = uniqueRevealed
      .map((s) => `${s} (${computeTenGod(dmStem, s)})`)
      .join(', ');
    observations.push({
      observationId: 'ZBZQ-DAY3-THAU-CAN-NAM-THANG',
      titleVi: 'Tàng can chi tháng đã thấu ở Năm/Tháng',
      textVi: `Tàng can của chi tháng ${mo.branchVi} đã thấu lộ ở trụ Năm/Tháng: ${revealedDesc}. Trụ Giờ vẫn có thể thấu thêm tàng can khác (làm thuần hoặc tạp cách cục theo L132–L141) nên chưa chốt cách cục cuối cùng.`,
      sourceId: 'ZBZQ-DUNG-THAN',
      citationVi: 'Tử Bình Chân Thuyên, Luận dụng thần biến hóa & Luận tạp khí (L120, L206)',
    });
  }

  // Obs 6: Factual interactions among the 3 known branches (strictly pending_hour_resolution, L86–L94)
  const interactions: string[] = [];
  let threePillarMonthHarmCount = 0;
  const pairs: readonly [number, number, string, string][] = [
    [0, 1, 'Năm', 'Tháng'],
    [1, 2, 'Tháng', 'Ngày'],
    [0, 2, 'Năm', 'Ngày'],
  ];
  for (const [a, b, rA, rB] of pairs) {
    const bA = threeBranches[a]!;
    const bB = threeBranches[b]!;
    if (isBranchClash(bA, bB)) {
      interactions.push(`lục xung ${bA}–${bB} (${rA}–${rB})`);
      if (a === 1 || b === 1) threePillarMonthHarmCount++;
    } else if (isBranchHinh(bA, bB)) {
      interactions.push(`tương/tự hình ${bA}–${bB} (${rA}–${rB})`);
      if (a === 1 || b === 1) threePillarMonthHarmCount++;
    } else if (isBranchHop(bA, bB)) {
      interactions.push(`hội/hợp ${bA}–${bB} (${rA}–${rB})`);
    }
  }
  if (interactions.length > 0) {
    observations.push({
      observationId: 'ZBZQ-DAY3-TUONG-TAC-BA-CHI',
      titleVi: 'Tương tác giữa 3 địa chi (chờ trụ Giờ xác định)',
      textVi: `Riêng giữa 3 địa chi Năm–Tháng–Ngày (${branchChain}) đang có tương tác: ${interactions.join('; ')}. Đây chỉ là quan sát cấu trúc 3 trụ chưa chốt thành/bại, vì chi Giờ có thể tạo lục hợp/tam hợp giải xung hoặc làm phát sinh tương tác mới (L86–L94).`,
      sourceId: 'ZBZQ-HINH-XUNG',
      citationVi: 'Tử Bình Chân Thuyên, Luận hình xung hội hợp giải pháp (L86–L94)',
    });
  }

  // Obs 7: Annual Can-Chi factual contact note (non-verdict only, L308, L326, L386)
  const resolvedAnnualDay3 = resolveBaziAnnualCanChi(bazi, targetYear, dmStem);
  if (resolvedAnnualDay3) {
    const effYear = resolvedAnnualDay3.targetYear;
    const annualCC = { stemVi: resolvedAnnualDay3.stemVi, branchVi: resolvedAnnualDay3.branchVi };
    const touched: string[] = [];
    const roleLabels = ['trụ Năm', 'trụ Tháng', 'trụ Ngày'] as const;
    three.forEach((p, idx) => {
      if (isBranchClash(annualCC.branchVi, p.branchVi)) {
        touched.push(`${roleLabels[idx]} (${p.branchVi} xung ${annualCC.branchVi})`);
      } else if (STEM_HOP.has(`${annualCC.stemVi}-${p.stemVi}`)) {
        touched.push(`${roleLabels[idx]} (can ${p.stemVi} hợp ${annualCC.stemVi})`);
      }
    });
    if (touched.length > 0) {
      observations.push({
        observationId: 'ZBZQ-DAY3-LUU-NIEN-THAM-KHAO',
        titleVi: `Tiếp xúc năm ${effYear} với 3 trụ đã biết (tham khảo)`,
        textVi: `Năm ${effYear} (${annualCC.stemVi} ${annualCC.branchVi}) có tiếp xúc trực tiếp với ${touched.join(', ')} trong 3 trụ đã biết; tuy nhiên do thiếu trụ Giờ nên chưa định được dụng thần và hỷ/kỵ toàn cục, không chốt chiều thuận hay nghịch cho năm.`,
        sourceId: 'ZBZQ-THOI-THUYET-VO-THOI',
        citationVi: 'Tử Bình Chân Thuyên, Luận hành vận & Luận thời thuyết dĩ ngoa truyền ngoa (L308, L326, L386)',
      });
    }
  }

  // Obs 8: Cùng Thông Bảo Giám Điều Hậu theo mùa sinh (3 pillars ONLY — never touches pillars[3]!)
  const dieuHauDay3 = evaluateCungThongDieuHau(bazi, { hourKnown: false });
  if (dieuHauDay3) {
    observations.push({
      observationId: 'CTBG-DAY3-DIEU-HAU',
      titleVi: 'Điều Hậu theo mùa sinh (Cùng Thông Bảo Giám)',
      textVi: dieuHauDay3.summaryVi,
      sourceId: dieuHauDay3.sourceId,
      citationVi: dieuHauDay3.sourceVi,
    });
  }

  return {
    baziDirection: 'undetermined',
    crossCheck: null,
    strengthVerdictSuppressed: true,
    monthPatternGroup,
    seasonalAlignment,
    threePillarRootStatus,
    revealedMonthHiddenOnYearMonth: uniqueRevealed,
    threePillarMonthHarmCount,
    observations,
    caveats: MANDATORY_DAY_ONLY_CAVEATS,
    sourceSummaryVi: dieuHauDay3
      ? 'Tử Bình Chân Thuyên (Luận thập can thập nhị chi L12–L21, Luận đắc thời bất vượng L74–L80, Luận hình xung L86–L94, Luận dụng thần L98–L104, Luận thời thuyết dĩ ngoa truyền ngoa L386) và Cùng Thông Bảo Giám (khí hậu theo Nhật chủ và Chi tháng). Chỉ dùng nguồn Bát Tự cổ điển.'
      : 'Tử Bình Chân Thuyên (Luận thập can thập nhị chi L12–L21, Luận đắc thời bất vượng L74–L80, Luận hình xung L86–L94, Luận dụng thần L98–L104, Luận thời thuyết dĩ ngoa truyền ngoa L386). Chỉ dùng nguồn Bát Tự cổ điển.',
  };
}
