/**
 * Independent Classical Bát Tự Evaluators strictly grounded in Tử Bình Chân Thuyên
 * (子平真詮, Thanh · Thẩm Hiếu Chiêm) and Cùng Thông Bảo Giám (窮通寶鑑) —
 * single Tier-2 source of truth shared 1-to-1 across all 5 topics (`ban-than`,
 * `nghe-nghiep`, `tai-dien`, `phu-the`, `theo-nam`) and 3-pillar DateReading.
 *
 * Hard invariants:
 * - Strict Tier-2 DAG: imports ONLY Tier 0 (`shared/contracts/`) & Tier 1 (`shared/engine/helpers/`).
 * - ZERO Tử Vi / Tân Biên sources, terms, or bleed.
 * - ZERO PII, ZERO Node/DOM deps, ZERO fatalistic/medical prose, ZERO corpus line-number leaks (`L\d+`, `mục ...`).
 * - Unknown-hour day-only mode strictly reads ONLY pillars[0..2], never outputs Thân Vượng/Nhược,
 *   always enforces `baziDirection: 'undetermined'` and `crossCheck: null`.
 */
import type { IndependentDirection } from '../../contracts/groundedReadingTypes.js';
import {
  BAZI_ELEMENTS as ELEMENTS,
  BRANCH_ELEMENT,
  FOUR_TOMBS,
  HAI_PAIRS,
  HEAVY_ROOTS,
  HIDDEN_STEMS_BY_BRANCH,
  LUC_HOP,
  PARTIAL_TAM_HINH_PAIRS,
  PHA_PAIRS,
  SELF_HINH,
  STEM_ELEMENT,
  STEM_HOP,
  TAM_HOI_GROUPS,
  YANG_BLADE,
  YIN_CS_LIGHT_ROOT,
  analyzeTamHoi,
  analyzeTuanKhong,
  branchIdx,
  collectBaziAnnualContactLabels,
  computeTenGod,
  computeTuanKhongBranches,
  detectCompletedTamHinh,
  findNatalProtectionForClash,
  hasValidFourPillars,
  isBranchClash,
  isBranchHinh,
  isBranchHop,
  isStemOvercome,
  pairKey,
  resolveBaziAnnualCanChi,
  stemIdx,
  type BaziElementVi as ElementVi,
  type ResolvedBaziAnnualCanChi,
  type TamHoiAnalysis,
  type TamHoiGroupDef,
  type TuanKhongAnalysis,
  type TuanKhongPillarHit,
  type ZbzqBaziInput as BaseZbzqBaziInput,
  type ZbzqHiddenStemInput,
  type ZbzqLuuNienInput,
  type ZbzqPillarInput,
} from '../helpers/baziHelpers.js';
import {
  detectPhucNgamPhanNgam,
  resolveEffectiveBaziDungThan,
  type BaziGuardDungThanSynthesisInput,
} from '../helpers/baziPolicyGuard.js';

export interface ZbzqActiveDaiVanInput {
  readonly labelVi: string;
  readonly stemVi?: string | undefined;
  readonly branchVi?: string | undefined;
  readonly startAge?: number | undefined;
  readonly endAge?: number | undefined;
  readonly tenGodVi?: string | undefined;
  readonly napAmVi?: string | undefined;
}

export interface ZbzqPhuUcInput {
  readonly method?: string | undefined;
  readonly dungThanElementVi?: string | undefined;
  readonly hyThanElementVi?: string | undefined;
  readonly kyThanElementsVi?: readonly string[] | undefined;
  readonly summaryVi?: string | undefined;
}

export type ZbzqBaziInput = BaseZbzqBaziInput & {
  readonly activeDaiVan?: ZbzqActiveDaiVanInput | null | undefined;
  readonly phuUcDungThanVi?: string | undefined;
  readonly phuUcDungThan?: ZbzqPhuUcInput | null | undefined;
  readonly dungThanSynthesis?: BaziGuardDungThanSynthesisInput | null | undefined;
  readonly strengthBreakdown?: Record<string, unknown> | null | undefined;
  readonly nominalAge?: number | undefined;
};

export {
  TAM_HOI_GROUPS,
  analyzeTamHoi,
  analyzeTuanKhong,
  collectBaziAnnualContactLabels,
  computeTenGod,
  computeTuanKhongBranches,
  resolveBaziAnnualCanChi,
  type ResolvedBaziAnnualCanChi,
  type TamHoiAnalysis,
  type TamHoiGroupDef,
  type TuanKhongAnalysis,
  type TuanKhongPillarHit,
  type ZbzqHiddenStemInput,
  type ZbzqLuuNienInput,
  type ZbzqPillarInput,
};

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

const SOURCE_LABELS: Readonly<Record<string, string>> = {
  'ZBZQ-DUNG-THAN':
    'Tử Bình Chân Thuyên (Luận dụng thần, Thành bại cứu ứng và Dụng thần thuần tạp).',
  'ZBZQ-HINH-XUNG':
    'Tử Bình Chân Thuyên (Luận hình xung hội hợp giải pháp).',
  'ZBZQ-CAN-CHI-THONG-CAN':
    'Tử Bình Chân Thuyên (Luận âm dương sinh tử và Thập can đắc thời bất vượng thất thời bất nhược).',
  'ZBZQ-KIEN-LOC-DUONG-NHAN':
    'Tử Bình Chân Thuyên (Luận dương nhận và Luận kiến lộc nguyệt kiếp).',
  'ZBZQ-THUONG-QUAN':
    'Tử Bình Chân Thuyên (Luận thương quan và Dụng thần phối khí hậu đắc thất).',
  'ZBZQ-LUAN-TAI':
    'Tử Bình Chân Thuyên (Luận tài, Luận thực thần và Thập can phối hợp tính tình).',
  'ZBZQ-TAP-KHI-MO-KHO':
    'Tử Bình Chân Thuyên (Luận tạp khí thủ dụng và Luận mộ khố hình xung).',
  'ZBZQ-HANH-VAN':
    'Tử Bình Chân Thuyên (Luận hành vận, Hành vận thành cách biến cách và Chi trung hỷ kỵ phùng vận thấu thanh).',
  'ZBZQ-LUAN-THE-TU':
    'Tử Bình Chân Thuyên (Luận thê tử và Luận hình xung hội hợp giải pháp).',
};

// ===========================================================================
// EXACT CLASSICAL BRANCH-INTERACTION TABLES & HELPERS (ZERO FALSE INTERACTIONS)
// ===========================================================================

const TAM_HOP_GROUPS: readonly {
  readonly branches: readonly [string, string, string];
  readonly elementVi: ElementVi;
  readonly labelVi: string;
}[] = [
  { branches: ['Thân', 'Tý', 'Thìn'], elementVi: 'Thủy', labelVi: 'Thân–Tý–Thìn (Thủy)' },
  { branches: ['Hợi', 'Mão', 'Mùi'], elementVi: 'Mộc', labelVi: 'Hợi–Mão–Mùi (Mộc)' },
  { branches: ['Dần', 'Ngọ', 'Tuất'], elementVi: 'Hỏa', labelVi: 'Dần–Ngọ–Tuất (Hỏa)' },
  { branches: ['Tỵ', 'Dậu', 'Sửu'], elementVi: 'Kim', labelVi: 'Tỵ–Dậu–Sửu (Kim)' },
];

export interface ExactBranchPairRelations {
  readonly lucXung: boolean;
  readonly lucHop: boolean;
  readonly banTamHopElement: ElementVi | null;
  readonly tuongHinhTyMao: boolean;
  readonly tuHinh: boolean;
  readonly banTamHinh: boolean;
  readonly lucHai: boolean;
  readonly lucPha: boolean;
  readonly labels: readonly string[];
  readonly hasAnyInteraction: boolean;
}

/**
 * Verifies ONLY exact classical Earthly Branch relationships between two branches.
 * Pairs with no classical relationship (e.g. `Tỵ` and `Mão`) ALWAYS return `hasAnyInteraction: false` and `labels: []`.
 */
export function describeExactBranchPairRelation(b1: string, b2: string): ExactBranchPairRelations {
  const i1 = branchIdx(b1);
  const i2 = branchIdx(b2);
  if (i1 < 0 || i2 < 0) {
    return {
      lucXung: false,
      lucHop: false,
      banTamHopElement: null,
      tuongHinhTyMao: false,
      tuHinh: false,
      banTamHinh: false,
      lucHai: false,
      lucPha: false,
      labels: [],
      hasAnyInteraction: false,
    };
  }
  const pk = pairKey(i1, i2);
  const lucXung = Math.abs(i1 - i2) === 6;
  const lucHop = LUC_HOP.has(pk);
  let banTamHopElement: ElementVi | null = null;
  if (i1 !== i2 && i1 % 4 === i2 % 4) {
    const grp = TAM_HOP_GROUPS.find((g) => g.branches.includes(b1) && g.branches.includes(b2));
    banTamHopElement = grp?.elementVi ?? null;
  }
  const tuongHinhTyMao = (b1 === 'Tý' && b2 === 'Mão') || (b1 === 'Mão' && b2 === 'Tý');
  const tuHinh = i1 === i2 && SELF_HINH.has(i1);
  const banTamHinh = i1 !== i2 && PARTIAL_TAM_HINH_PAIRS.has(pk);
  const lucHai = HAI_PAIRS.has(pk);
  const lucPha = PHA_PAIRS.has(pk);

  const labels: string[] = [];
  if (lucXung) labels.push(`lục xung ${b1}–${b2}`);
  if (tuongHinhTyMao) labels.push(`tương hình ${b1}–${b2}`);
  if (tuHinh) labels.push(`tự hình ${b1}–${b2}`);
  if (banTamHinh) labels.push(`bán hình ${b1}–${b2}`);
  if (lucHop) labels.push(`lục hợp ${b1}–${b2}`);
  if (banTamHopElement) labels.push(`bán tam hợp ${banTamHopElement} ${b1}–${b2}`);
  if (lucHai) labels.push(`lục hại ${b1}–${b2}`);
  if (lucPha) labels.push(`lục phá ${b1}–${b2}`);

  return {
    lucXung,
    lucHop,
    banTamHopElement,
    tuongHinhTyMao,
    tuHinh,
    banTamHinh,
    lucHai,
    lucPha,
    labels,
    hasAnyInteraction: labels.length > 0,
  };
}

interface PillarBranchInteractionSummary {
  readonly definiteHarm: boolean;
  readonly partialTamHinh: boolean;
  readonly hasHop: boolean;
  readonly hasFullTamHop: boolean;
  readonly fullTamHopLabels: readonly string[];
  readonly hasFullTamHoi: boolean;
  readonly fullTamHoiLabels: readonly string[];
  readonly hasHaiOrPha: boolean;
  readonly harmLabels: readonly string[];
  readonly hopLabels: readonly string[];
  readonly haiPhaLabels: readonly string[];
  readonly partialHinhLabels: readonly string[];
}

function analyzeExactPillarBranchHits(
  pillars: readonly ZbzqPillarInput[],
  targetIdx: 1 | 2,
): PillarBranchInteractionSummary {
  const all = pillars.map((p) => p.branchVi);
  const roles = ['năm', 'tháng', 'ngày', 'giờ'];
  const target = all[targetIdx] ?? '';
  const tIdx = branchIdx(target);
  if (tIdx < 0) {
    return {
      definiteHarm: false,
      partialTamHinh: false,
      hasHop: false,
      hasFullTamHop: false,
      fullTamHopLabels: [],
      hasFullTamHoi: false,
      fullTamHoiLabels: [],
      hasHaiOrPha: false,
      harmLabels: [],
      hopLabels: [],
      haiPhaLabels: [],
      partialHinhLabels: [],
    };
  }

  const set = new Set(all);
  const harmLabels: string[] = [];
  const hopLabels: string[] = [];
  const haiPhaLabels: string[] = [];
  const partialHinhLabels: string[] = [];
  const fullTamHopLabels: string[] = [];
  const fullTamHoiLabels: string[] = [];

  for (const grp of TAM_HOP_GROUPS) {
    if (grp.branches.includes(target) && grp.branches.every((b) => set.has(b))) {
      fullTamHopLabels.push(`tam hợp ${grp.labelVi}`);
      hopLabels.push(`tam hợp ${grp.labelVi}`);
    }
  }

  for (const grp of TAM_HOI_GROUPS) {
    if (grp.branches.includes(target) && grp.branches.every((b) => set.has(b))) {
      const label = `tam hội ${grp.labelVi}`;
      fullTamHoiLabels.push(label);
      hopLabels.push(label);
    }
  }

  const fullDanTyThan = ['Dần', 'Tỵ', 'Thân'].includes(target) && ['Dần', 'Tỵ', 'Thân'].every((b) => set.has(b));
  const fullSuuTuatMui = ['Sửu', 'Tuất', 'Mùi'].includes(target) && ['Sửu', 'Tuất', 'Mùi'].every((b) => set.has(b));
  if (fullDanTyThan) harmLabels.push('tam hình đủ bộ Dần–Tỵ–Thân');
  if (fullSuuTuatMui) harmLabels.push('tam hình đủ bộ Sửu–Tuất–Mùi');

  for (let i = 0; i < pillars.length; i++) {
    if (i === targetIdx) continue;
    const other = all[i] ?? '';
    const rel = describeExactBranchPairRelation(target, other);
    if (!rel.hasAnyInteraction) continue;
    if (rel.lucXung) {
      harmLabels.push(`lục xung giữa chi ${roles[targetIdx]} ${target} và chi ${roles[i]} ${other}`);
    }
    if (rel.tuongHinhTyMao) {
      harmLabels.push(`tương hình Tý–Mão giữa chi ${roles[targetIdx]} ${target} và chi ${roles[i]} ${other}`);
    }
    if (rel.tuHinh) {
      harmLabels.push(`tự hình ${target}–${other} giữa chi ${roles[targetIdx]} và chi ${roles[i]}`);
    }
    if (rel.banTamHinh && !fullDanTyThan && !fullSuuTuatMui) {
      partialHinhLabels.push(`bán hình ${target}–${other} (chi ${roles[targetIdx]}–chi ${roles[i]})`);
    }
    if (rel.lucHop) {
      hopLabels.push(`lục hợp ${target}–${other} (chi ${roles[targetIdx]}–chi ${roles[i]})`);
    } else if (rel.banTamHopElement && fullTamHopLabels.length === 0) {
      hopLabels.push(`bán tam hợp ${rel.banTamHopElement} ${target}–${other} (chi ${roles[targetIdx]}–chi ${roles[i]})`);
    }
    if (rel.lucHai) {
      haiPhaLabels.push(`lục hại ${target}–${other} (chi ${roles[targetIdx]}–chi ${roles[i]})`);
    }
    if (rel.lucPha) {
      haiPhaLabels.push(`lục phá ${target}–${other} (chi ${roles[targetIdx]}–chi ${roles[i]})`);
    }
  }

  return {
    definiteHarm: harmLabels.length > 0,
    partialTamHinh: partialHinhLabels.length > 0,
    hasHop: hopLabels.length > 0,
    hasFullTamHop: fullTamHopLabels.length > 0,
    fullTamHopLabels,
    hasFullTamHoi: fullTamHoiLabels.length > 0,
    fullTamHoiLabels,
    hasHaiOrPha: haiPhaLabels.length > 0,
    harmLabels,
    hopLabels,
    haiPhaLabels,
    partialHinhLabels,
  };
}

interface MonthBranchAnalysis {
  readonly definiteHarm: boolean;
  readonly partialTamHinh: boolean;
  readonly hasHop: boolean;
  readonly hasFullTamHoi: boolean;
  readonly fullTamHoiLabels: readonly string[];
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
    return {
      definiteHarm: false,
      partialTamHinh: false,
      hasHop: false,
      hasFullTamHoi: false,
      fullTamHoiLabels: [],
      pureEarthTombClashOnly: false,
      harmLabels: [],
      hopLabels: [],
    };
  }
  const set = new Set(all);
  const harmLabels: string[] = [];
  const hopLabels: string[] = [];
  const fullTamHoiLabels: string[] = [];
  let nonEarthTombHarm = false;

  for (const grp of TAM_HOI_GROUPS) {
    if (grp.branches.includes(target) && grp.branches.every((b) => set.has(b))) {
      const label = `tam hội ${grp.labelVi}`;
      fullTamHoiLabels.push(label);
      hopLabels.push(label);
    }
  }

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
    hasFullTamHoi: fullTamHoiLabels.length > 0,
    fullTamHoiLabels,
    pureEarthTombClashOnly: harmLabels.length > 0 && !nonEarthTombHarm && !partialTamHinh,
    harmLabels,
    hopLabels,
  };
}

// ===========================================================================
// ACTIVE ĐẠI VẬN & PHÙ ỨC DỤNG THẦN HELPERS
// ===========================================================================

interface ResolvedActiveDaiVan {
  readonly labelVi: string;
  readonly stemVi: string;
  readonly branchVi: string;
  readonly startAge?: number | undefined;
  readonly endAge?: number | undefined;
  readonly tenGodVi: string;
}

function parseCanChiPair(label: string): { stemVi: string; branchVi: string } | null {
  const parts = label.trim().split(/\s+/);
  if (parts.length < 2) return null;
  const s = parts[0]!;
  const b = parts[1]!;
  if (stemIdx(s) < 0 || branchIdx(b) < 0) return null;
  return { stemVi: s, branchVi: b };
}

function resolveActiveDaiVan(bazi: ZbzqBaziInput | undefined, dmStem: string): ResolvedActiveDaiVan | null {
  if (!bazi) return null;
  const raw = bazi.activeDaiVan;
  let stemVi = raw?.stemVi?.trim() ?? '';
  let branchVi = raw?.branchVi?.trim() ?? '';
  let labelVi = raw?.labelVi?.trim() ?? '';
  const startAge = raw?.startAge;
  const endAge = raw?.endAge;
  let tenGodVi = raw?.tenGodVi?.trim() ?? '';

  if ((!stemVi || !branchVi) && labelVi) {
    const parsed = parseCanChiPair(labelVi);
    if (parsed) {
      stemVi = parsed.stemVi;
      branchVi = parsed.branchVi;
    }
  }

  // Safe structural fallback when raw bundle.bazi is passed directly in tests
  if (!stemVi || !branchVi) {
    const lnRecord = bazi.luuNien as unknown as Record<string, unknown> | null | undefined;
    const activePillar = lnRecord?.activeDaiVanPillar as
      | { readonly stemVi?: string; readonly branchVi?: string; readonly labelVi?: string }
      | undefined;
    if (activePillar?.stemVi && activePillar?.branchVi) {
      stemVi = activePillar.stemVi;
      branchVi = activePillar.branchVi;
      labelVi = activePillar.labelVi ?? `${stemVi} ${branchVi}`;
    }
  }

  if (!stemVi || !branchVi || stemIdx(stemVi) < 0 || branchIdx(branchVi) < 0) return null;
  if (!labelVi) labelVi = `${stemVi} ${branchVi}`;
  if (!tenGodVi && dmStem) tenGodVi = computeTenGod(dmStem, stemVi);

  return { labelVi, stemVi, branchVi, startAge, endAge, tenGodVi };
}

interface ResolvedPhuUcProfile {
  readonly dungThanElementVi: ElementVi | null;
  readonly hyThanElementVi: ElementVi | null;
  readonly kyThanElementsVi: readonly ElementVi[];
  readonly method: string | null;
  readonly isTrueTongCach: boolean;
  readonly specialPattern: string;
  readonly downgradeCaveatVi: string | null;
}

function normalizeElementVi(raw: unknown): ElementVi | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return ELEMENTS.find((el) => el === trimmed) ?? null;
}

function isChildElement(dmEl: ElementVi | undefined, targetEl: ElementVi | undefined): boolean {
  if (!dmEl || !targetEl) return false;
  const dmIdx = ELEMENTS.indexOf(dmEl);
  const tIdx = ELEMENTS.indexOf(targetEl);
  return dmIdx >= 0 && tIdx >= 0 && (dmIdx + 1) % 5 === tIdx;
}

function isControllerElement(controllerEl: ElementVi | undefined, targetEl: ElementVi | undefined): boolean {
  if (!controllerEl || !targetEl) return false;
  const cIdx = ELEMENTS.indexOf(controllerEl);
  const tIdx = ELEMENTS.indexOf(targetEl);
  return cIdx >= 0 && tIdx >= 0 && (cIdx + 2) % 5 === tIdx;
}

function isParentElement(parentEl: ElementVi | undefined, targetEl: ElementVi | undefined): boolean {
  if (!parentEl || !targetEl) return false;
  const pIdx = ELEMENTS.indexOf(parentEl);
  const tIdx = ELEMENTS.indexOf(targetEl);
  return pIdx >= 0 && tIdx >= 0 && (pIdx + 1) % 5 === tIdx;
}

function firstNonEmptyTrimmed(...vals: readonly unknown[]): string {
  for (const v of vals) {
    if (typeof v === 'string' && v.trim().length > 0) return v.trim();
  }
  return '';
}

function extractPhuUcProfile(bazi: ZbzqBaziInput | undefined): ResolvedPhuUcProfile {
  if (!bazi) {
    return {
      dungThanElementVi: null,
      hyThanElementVi: null,
      kyThanElementsVi: [],
      method: null,
      isTrueTongCach: false,
      specialPattern: 'NONE',
      downgradeCaveatVi: null,
    };
  }
  const effective = resolveEffectiveBaziDungThan(bazi);
  return {
    dungThanElementVi: effective.dungThanElementVi,
    hyThanElementVi: effective.hyThanElementVi,
    kyThanElementsVi: effective.kyThanElementsVi,
    method: effective.method,
    isTrueTongCach: effective.isTrueTongCach,
    specialPattern: effective.specialPattern,
    downgradeCaveatVi: effective.downgradeCaveatVi,
  };
}

function resolveCleanPhuUcNote(bazi: ZbzqBaziInput | undefined, dmEl?: ElementVi): string {
  const raw = firstNonEmptyTrimmed(bazi?.phuUcDungThanVi, bazi?.phuUcDungThan?.summaryVi);
  if (raw && /Tử\s+Vi|Tân\s+Biên/i.test(raw)) return '';

  const resolvedDmEl =
    normalizeElementVi(dmEl) ??
    normalizeElementVi(bazi?.dayMasterElement) ??
    (bazi?.dayMasterStemVi ? STEM_ELEMENT[bazi.dayMasterStemVi] : undefined) ??
    undefined;
  const strengthClass = parseKnownStrengthClass(bazi?.strengthClass);
  const isStrong = strengthClass === 'THAN_VUONG';

  const profile = extractPhuUcProfile(bazi);
  if (profile.isTrueTongCach && profile.dungThanElementVi) {
    const hyTail = profile.hyThanElementVi ? `, Hỷ Thần ${profile.hyThanElementVi}` : '';
    const kyTail = profile.kyThanElementsVi.length > 0 ? `; Kỵ Thần: ${profile.kyThanElementsVi.join(', ')}` : '';
    return `cách cục Chân Tòng (${profile.specialPattern}) thuận thế theo ${profile.dungThanElementVi}${hyTail}${kyTail}`;
  }
  if (profile.dungThanElementVi) {
    const dung = profile.dungThanElementVi;
    const isChild = isChildElement(resolvedDmEl, dung);
    const isParent = isParentElement(dung, resolvedDmEl);
    const isController = isControllerElement(dung, resolvedDmEl);
    const isSame = Boolean(resolvedDmEl && resolvedDmEl === dung);
    const isControlled = isControllerElement(resolvedDmEl, dung);

    let roleVi: string;
    if (profile.method === 'THONG_QUAN') {
      const dIdx = ELEMENTS.indexOf(dung);
      const pair =
        dIdx >= 0
          ? ([ELEMENTS[(dIdx + 4) % 5]!, ELEMENTS[(dIdx + 1) % 5]!] as const)
          : null;
      const kySet = new Set(profile.kyThanElementsVi);
      let bridgeVi: string;
      if (pair && kySet.has(pair[1])) {
        // Reconcile why `dung` bridges `pair[0]–pair[1]` without contradicting `pair[1]` as Kỵ Thần
        bridgeVi = `làm Dụng Thần thông quan giữa ${pair[0]} và ${pair[1]} (do ${pair[0]} gặp ${pair[1]} dễ phát sinh phản khắc khi thiếu ${dung} dẫn truyền; lấy ${dung} làm cầu hóa giải xung lực, đồng thời giữ tiết chế trước ${pair[1]} khí quá vượng)`;
      } else if (pair && kySet.has(pair[0])) {
        bridgeVi = `làm Dụng Thần thông quan giữa ${pair[0]} và ${pair[1]} (do ${pair[0]} vượng dễ khắc ${pair[1]} khi thiếu ${dung} dẫn truyền; lấy ${dung} làm cầu hóa giải xung lực, đồng thời tiết chế ${pair[0]} khí dư)`;
      } else {
        bridgeVi = pair
          ? `làm Dụng Thần thông quan giữa ${pair[0]} và ${pair[1]}`
          : 'làm Dụng Thần thông quan';
      }
      if (isChild) {
        roleVi = isStrong
          ? `chọn ${dung} làm Dụng Thần tiết tú khí ${resolvedDmEl} vượng${pair ? `, đồng thời ${bridgeVi.replace(/^làm Dụng Thần /, '')}` : ' và thông quan'}`
          : `chọn ${dung} ${bridgeVi}`;
      } else if (isParent) {
        roleVi = `chọn ${dung} ${bridgeVi}, theo chiều ${dung} sinh ${resolvedDmEl} để sinh trợ Nhật Chủ`;
      } else {
        roleVi = `chọn ${dung} ${bridgeVi} để điều hòa ngũ hành`;
      }
    } else if (isParent) {
      roleVi = `chọn ${dung} theo chiều ${dung} sinh ${resolvedDmEl} làm Dụng Thần sinh trợ Nhật Chủ`;
    } else if (isSame) {
      roleVi = `chọn ${dung} đồng hành làm Dụng Thần trợ lực Nhật Chủ`;
    } else if (isChild) {
      roleVi = isStrong
        ? `chọn ${dung} theo chiều ${resolvedDmEl} sinh ${dung} làm Dụng Thần tiết tú khí ${resolvedDmEl} vượng`
        : `chọn ${dung} theo chiều ${resolvedDmEl} sinh ${dung} làm Dụng Thần dẫn tiết và điều hòa khí cục`;
    } else if (isController) {
      roleVi = `chọn ${dung} làm Dụng Thần điều hòa và chế ${resolvedDmEl} khí`;
    } else if (isControlled) {
      roleVi = `chọn ${dung} hành Tài làm Dụng Thần hao tiết khí ${resolvedDmEl}${isStrong ? ' vượng' : ''}`;
    } else {
      roleVi = `chọn ${dung} làm Dụng Thần điều hòa Nhật Chủ`;
    }

    const prefix = profile.method === 'THONG_QUAN' ? 'trục Phù Ức thông quan' : 'trục Phù Ức';
    const hyTail = profile.hyThanElementVi ? `, Hỷ Thần ${profile.hyThanElementVi}` : '';
    const kyTail = profile.kyThanElementsVi.length > 0 ? `; Kỵ Thần: ${profile.kyThanElementsVi.join(', ')}` : '';
    return `${prefix} ${roleVi}${hyTail}${kyTail}`;
  }

  if (!raw) return '';
  let cleaned = raw
    .replace(/^Thông Quan Phù Ức:\s*/i, 'trục Phù Ức thông quan ')
    .replace(/^Phù Ức\s*\([^)]+\):\s*/i, 'trục Phù Ức ')
    .replace(/\.+$/, '');
  if (resolvedDmEl) {
    cleaned = cleaned.replace(
      /(Mộc|Hỏa|Thổ|Kim|Thủy)\s+(?:để\s+|làm\s+)?tiết\s+tú(?:\/hòa\s+khí\s+Nhật\s+Chủ)?/gi,
      (match, elRaw: string) => {
        const el = normalizeElementVi(elRaw);
        if (!el) return match;
        if (isChildElement(resolvedDmEl, el)) {
          return isStrong ? match : `${el} để dẫn tiết và điều hòa dòng khí`;
        }
        if (isParentElement(el, resolvedDmEl)) {
          return `${el} theo chiều ${el} sinh ${resolvedDmEl} để sinh trợ Nhật Chủ`;
        }
        if (el === resolvedDmEl) return `${el} để trợ lực Nhật Chủ`;
        if (isControllerElement(el, resolvedDmEl)) return `${el} để điều hòa và chế ${resolvedDmEl} khí`;
        if (isControllerElement(resolvedDmEl, el)) return `${el} hành Tài để hao tiết khí ${resolvedDmEl}`;
        return `${el} để điều hòa Nhật Chủ`;
      },
    );
  }
  return cleaned;
}

/**
 * When Phù Ức (strength balance) and Điều Hậu (Cùng Thông Bảo Giám seasonal climate balance)
 * favor different elements, emits a concise, season-keyed 1-sentence classical reconciliation
 * explaining why both hold simultaneously without contradicting each other.
 */
function buildPhuUcDieuHauBridgeVi(
  bazi: ZbzqBaziInput | undefined,
  monthBranchVi: string,
): string {
  if (!bazi) return '';
  const profile = extractPhuUcProfile(bazi);
  const dung = profile.dungThanElementVi;
  const hy = profile.hyThanElementVi;
  if (!dung) return '';

  const dieuHauStems = Array.isArray(bazi.dieuHauGodsVi)
    ? [...new Set(bazi.dieuHauGodsVi.filter((s): s is string => typeof s === 'string' && stemIdx(s) >= 0))]
    : [];
  if (dieuHauStems.length === 0) return '';

  const phuUcElements = new Set<ElementVi>([dung, ...(hy ? [hy] : [])]);
  const hasDistinctClimateElement = dieuHauStems.some((s) => {
    const el = STEM_ELEMENT[s];
    return Boolean(el && !phuUcElements.has(el));
  });
  if (!hasDistinctClimateElement) return '';

  const phuUcLabel = hy && hy !== dung ? `${dung}/${hy}` : dung;
  const dieuHauLabel = dieuHauStems
    .slice(0, 2)
    .map((s) => `${s} ${STEM_ELEMENT[s]}`)
    .join(' / ');

  if (monthBranchVi === 'Thân' || monthBranchVi === 'Dậu' || monthBranchVi === 'Tuất') {
    return `Xét Phù Ức để cân lực nhật chủ dùng ${phuUcLabel}, còn xét Điều Hậu theo mùa sinh để điều tiết hàn–táo cần ${dieuHauLabel} — hai lớp bổ trợ nhau theo từng vận chứ không triệt tiêu nhau.`;
  }
  if (monthBranchVi === 'Tỵ' || monthBranchVi === 'Ngọ' || monthBranchVi === 'Mùi') {
    return `Về cân bằng lực thân, Phù Ức ưu tiên ${phuUcLabel}, trong khi Điều Hậu tháng ${monthBranchVi} cần ${dieuHauLabel} giải nhiệt táo — hai tiêu chí bổ trợ theo từng chặng vận chứ không đối nghịch.`;
  }
  if (monthBranchVi === 'Hợi' || monthBranchVi === 'Tý' || monthBranchVi === 'Sửu') {
    return `Xét lực thân, Phù Ức lấy ${phuUcLabel} giữ thế cân bằng, còn Điều Hậu tháng ${monthBranchVi} chuộng ${dieuHauLabel} hòa ấm hàn khí — hai tầng phối hợp theo từng vận chứ không mâu thuẫn.`;
  }
  return `Phù Ức dùng ${phuUcLabel} cân lực nhật chủ, còn Điều Hậu tháng ${monthBranchVi} chọn ${dieuHauLabel} điều tiết ấm–mát — hai lớp bổ sung theo từng vận chứ không triệt tiêu nhau.`;
}

/**
 * Builds a concise, classically verified transition sentence analyzing the active Đại Vận
 * against Natal Pillars, Điều Hậu stems, Phù Ức balance, and (optionally) the active Lưu Niên Can-Chi.
 */
function buildActiveDaiVanTransitionVi(
  bazi: ZbzqBaziInput,
  dmStem: string,
  pillars: readonly [ZbzqPillarInput, ZbzqPillarInput, ZbzqPillarInput, ZbzqPillarInput],
  annual?: ResolvedBaziAnnualCanChi | null,
): string {
  const dv = resolveActiveDaiVan(bazi, dmStem);
  if (!dv) return '';

  const [, mo, dy, hr] = pillars;
  const dmEl = normalizeElementVi(bazi.dayMasterElement) ?? STEM_ELEMENT[dmStem];
  const dvStemEl = STEM_ELEMENT[dv.stemVi];
  const phuUc = extractPhuUcProfile(bazi);
  const strengthClass = parseKnownStrengthClass(bazi.strengthClass);
  const natalBranches = pillars.map((p) => p.branchVi);
  const cues: string[] = [];

  // 1. Điều Hậu match brought by active Đại Vận
  const dieuHauStems = Array.isArray(bazi.dieuHauGodsVi)
    ? bazi.dieuHauGodsVi.filter((s): s is string => typeof s === 'string' && stemIdx(s) >= 0)
    : [];
  const dvMainHidden = HIDDEN_STEMS_BY_BRANCH[dv.branchVi]?.[0]?.stemVi ?? '';
  const dvDieuHauMatches = dieuHauStems.filter((s) => s === dv.stemVi || s === dvMainHidden);
  if (dvDieuHauMatches.length > 0) {
    cues.push(`đưa trực tiếp khí điều hậu ${dvDieuHauMatches.join(', ')} vào trục vận`);
  }

  // 2. Direct clash or tam-hợp completion with Natal Pillars
  if (isBranchClash(dv.branchVi, mo.branchVi)) {
    cues.push(`tạo lục xung ${mo.branchVi}–${dv.branchVi} trực tiếp vào trụ tháng ${mo.stemVi} ${mo.branchVi} (đề cương của lá số)`);
  } else if (isBranchClash(dv.branchVi, dy.branchVi)) {
    cues.push(`tạo lục xung ${dy.branchVi}–${dv.branchVi} chạm trụ ngày ${dy.stemVi} ${dy.branchVi}`);
  }

  // Check Tam Hợp completion or reinforcement across Natal + Đại Vận
  const withDvSet = new Set([...natalBranches, dv.branchVi]);
  let completedTamHopEl: ElementVi | null = null;
  for (const grp of TAM_HOP_GROUPS) {
    if (grp.branches.includes(dv.branchVi) && grp.branches.every((b) => withDvSet.has(b))) {
      const natalCount = grp.branches.filter((b) => natalBranches.includes(b)).length;
      if (natalCount >= 2) {
        completedTamHopEl = grp.elementVi;
        cues.push(
          natalCount === 3
            ? `gia cố thế tam hợp ${grp.labelVi} đã sẵn có trong tứ trụ`
            : `hội đủ tam hợp ${grp.labelVi} cùng địa chi nguyên cục`,
        );
      }
    }
  }

  // Check Đại Vận stem checking natal Thất Sát (Thực Thần chế Sát) or feeding Five-Element physics (e.g. Kỷ Thổ tiết tú Đinh Hỏa!)
  const moStemGod = mo.tenGodStemVi;
  const hasThucCheSat =
    dv.tenGodVi === 'Thực Thần' && moStemGod === 'Thất Sát' && isStemOvercome(dv.stemVi, mo.stemVi);
  if (hasThucCheSat) {
    cues.push(`có can ${dv.stemVi} (${dv.tenGodVi}) giúp tiết chế bớt sức ép của Thất Sát ${mo.stemVi}`);
  } else if (cues.length === 0 && dvStemEl && dmEl) {
    if (strengthClass === 'THAN_VUONG' && isChildElement(dmEl, dvStemEl)) {
      cues.push(`có can ${dv.stemVi} (${dvStemEl}) tiết tú bớt khí ${dmEl} vượng của nhật chủ`);
    } else if (phuUc.dungThanElementVi && dvStemEl === phuUc.dungThanElementVi) {
      cues.push(`có can ${dv.stemVi} (${dvStemEl}) ứng đúng Dụng Thần Phù Ức trợ trục vận`);
    } else if (phuUc.hyThanElementVi && dvStemEl === phuUc.hyThanElementVi) {
      cues.push(`có can ${dv.stemVi} (${dvStemEl}) ứng Hỷ Thần Phù Ức giúp đỡ nhịp vận`);
    }
  }

  // 3. Interaction between active Đại Vận and Lưu Niên (e.g. Ngọ–Tuất bán tam hợp, Ngọ–Mùi lục hợp, Mão–Ngọ lục phá)
  if (annual) {
    const dvAnnualRel = describeExactBranchPairRelation(dv.branchVi, annual.branchVi);
    if (dvAnnualRel.lucXung) {
      cues.push(`xung trực tiếp với lưu niên ${annual.stemVi} ${annual.branchVi} (${dv.branchVi}–${annual.branchVi})`);
    } else if (dvAnnualRel.lucHop) {
      cues.push(`tạo lục hợp ${dv.branchVi}–${annual.branchVi} với lưu niên ${annual.targetYear}`);
    } else if (dvAnnualRel.banTamHopElement) {
      cues.push(`phối lưu niên ${annual.stemVi} ${annual.branchVi} thành bán tam hợp ${dvAnnualRel.banTamHopElement} (${dv.branchVi}–${annual.branchVi})`);
    } else if (dvAnnualRel.lucPha) {
      cues.push(`gặp thế lục phá ${dv.branchVi}–${annual.branchVi} với lưu niên ${annual.targetYear}`);
    }
  }

  // Also check Hour clash only if no stronger natal cue was already emitted
  if (cues.length === 0 && isBranchClash(dv.branchVi, hr.branchVi)) {
    cues.push(`tạo lục xung ${hr.branchVi}–${dv.branchVi} với trụ giờ ${hr.stemVi} ${hr.branchVi}`);
  }

  // 4. Classical Thân Nhược drain nuance when Đại Vận brings heavy Tài / Thực Thương trine or double-drain pillar
  let drainNuanceVi = '';
  if (strengthClass === 'THAN_NHUOC' && dmEl) {
    const dmIdx = ELEMENTS.indexOf(dmEl);
    const anEl = ELEMENTS[(dmIdx + 4) % 5]!;
    const tyEl = dmEl;
    const tamHopIsTai = Boolean(completedTamHopEl && isControllerElement(dmEl, completedTamHopEl));
    const tamHopIsThuc = Boolean(completedTamHopEl && isChildElement(dmEl, completedTamHopEl));
    const dvStemIsDrain =
      dv.tenGodVi === 'Thực Thần' ||
      dv.tenGodVi === 'Thương Quan' ||
      dv.tenGodVi === 'Chính Tài' ||
      dv.tenGodVi === 'Thiên Tài';
    const dvBranchEl = BRANCH_ELEMENT[dv.branchVi];
    const dvBranchIsDrain = Boolean(
      dvBranchEl && (isControllerElement(dmEl, dvBranchEl) || isChildElement(dmEl, dvBranchEl)),
    );

    if (tamHopIsTai || tamHopIsThuc) {
      const trineRoleVi = tamHopIsTai ? `${completedTamHopEl} Tài` : `${completedTamHopEl} Thực Thương`;
      drainNuanceVi = hasThucCheSat
        ? ` Tuy vậy, trên nền Thân Nhược, dù ${dv.tenGodVi} chế Sát thì thế ${trineRoleVi} nặng kèm ${dv.tenGodVi} vẫn làm hao tiết sức thân — cần phân bổ sức vừa tầm và nương lực Ấn/Tỷ Kiếp (${anEl}–${tyEl}).`
        : ` Tuy vậy, trên nền Thân Nhược, cục ${trineRoleVi} vượng${dvStemIsDrain ? ` kèm ${dv.tenGodVi}` : ''} vẫn làm hao tiết sức thân — cần giữ nhịp việc điều độ và bồi lực Ấn/Tỷ Kiếp (${anEl}–${tyEl}).`;
    } else if (dvStemIsDrain && dvBranchIsDrain) {
      drainNuanceVi = ` Do nhật chủ Thân Nhược gặp vận khí hao tiết (${dv.tenGodVi}), cần giữ nhịp việc vừa sức và nương thêm lực Ấn/Tỷ Kiếp (${anEl}–${tyEl}).`;
    }
  }

  const metaParts: string[] = [];
  if (typeof dv.startAge === 'number' && typeof dv.endAge === 'number') {
    metaParts.push(`tuổi ${dv.startAge}–${dv.endAge}`);
  }
  if (dv.tenGodVi) metaParts.push(dv.tenGodVi);
  const metaTag = metaParts.length > 0 ? ` (${metaParts.join(' · ')})` : '';
  if (cues.length === 0) {
    return `Đặt trên nền đại vận ${dv.labelVi}${metaTag}, nhịp chuyển dịch của năm chịu chi phối trực tiếp bởi trục ngũ hành đang hành vận.${drainNuanceVi}`;
  }
  return `Trên nền đại vận ${dv.labelVi}${metaTag}, vận trình ${cues.slice(0, 2).join(', đồng thời ')}.${drainNuanceVi}`;
}

// ===========================================================================
// CLASSICAL HÁN-VIỆT GLOSSER FOR CÙNG THÔNG BẢO GIÁM
// ===========================================================================

function glossClassicalBaziFormula(rawSummary: string): string {
  if (!rawSummary) return '';
  let out = rawSummary.trim().replace(/\.+$/, '');
  const fullFormulas: ReadonlyArray<readonly [RegExp, string]> = [
    [
      /Trường Sinh thu lão thủy hồng,\s*chuyên dụng Mậu Thổ đê phòng,\s*Đinh chế Canh/gi,
      'gặp khí Trường Sinh đầu thu khi dòng nước lớn dễ tràn (lão thủy hồng), ưu tiên Mậu Thổ làm bờ đê dẫn dòng và Đinh Hỏa luyện bớt khí Kim lạnh của Canh',
    ],
    [
      /Kiến Lộc hỏa vượng,\s*dụng Nhâm Canh điều tiết kiêm Giáp tồn nguyên/gi,
      'gặp thế Kiến Lộc khi hỏa khí đang cực vượng, cần Nhâm Thủy và Canh Kim tiết giảm sức nóng đồng thời giữ Giáp Mộc nuôi nguồn',
    ],
    [
      /Thiên Tài vượng cực,\s*dụng Nhâm Thủy sinh hợp giải nguy,\s*Giáp phụ/gi,
      'có khí Mộc Thiên Tài vượng mạnh, cần Nhâm Thủy điều hòa dòng khí kết hợp Giáp Mộc trợ lực',
    ],
    [
      /Thương Quan thủy hàn,\s*tiên Nhâm thanh tẩy,\s*hậu Bính Hỏa ôn kim/gi,
      'gặp thế Thương Quan mùa đông nước lạnh, trước cần Nhâm Thủy gột rửa cho Kim thêm sáng, sau cần Bính Hỏa sưởi ấm',
    ],
  ];
  for (const [pattern, replacement] of fullFormulas) {
    if (pattern.test(out)) {
      return out.replace(pattern, replacement);
    }
  }
  const phraseGlosses: ReadonlyArray<readonly [RegExp, string]> = [
    [/thu lão thủy hồng/gi, 'đầu thu dòng nước lớn dễ tràn (lão thủy hồng)'],
    [/(?<!\()lão thủy hồng(?!\))/gi, 'dòng nước lớn dễ tràn (lão thủy hồng)'],
    [/đê phòng/gi, 'làm bờ đê điều dẫn dòng nước'],
    [/tồn nguyên/gi, 'nuôi giữ nguồn sinh'],
    [/thanh tẩy/gi, 'gột rửa làm trong sáng khí chất'],
    [/ôn kim/gi, 'sưởi ấm khí Kim'],
    [/thủy hàn/gi, 'nước mùa lạnh cần hơi ấm điều hòa'],
    [/hỏa viêm/gi, 'hỏa khí quá nóng cần Thủy điều tiết'],
    [/thổ táo/gi, 'thổ khí khô nóng cần Thủy nhuận ẩm'],
  ];
  for (const [pattern, replacement] of phraseGlosses) {
    out = out.replace(pattern, replacement);
  }
  return out;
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
    // Classical exclusions: Ất at Tuất & Đinh at Sửu are NOT roots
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

function collectHiddenGodLocations(
  pillars: readonly ZbzqPillarInput[],
  dmStem: string,
  gods: readonly string[],
): string[] {
  const labels: string[] = [];
  for (const p of pillars) {
    for (const h of getHiddenStems(p, dmStem)) {
      if (gods.includes(h.tenGodVi)) {
        labels.push(`${h.stemVi} tại chi ${p.branchVi}`);
      }
    }
  }
  return [...new Set(labels)];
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
// PART 4: TỬ BÌNH CHÂN THUYÊN DEPTH EVALUATORS
// (Tam Hội + Hóa Thần, Tuần Không Vong, Classical Edge Cases)
// ===========================================================================

export type BaziTamHoiImpactResult = TamHoiAnalysis & {
  readonly roleInChart: 'dung_than' | 'hy_than' | 'ky_than' | 'neutral' | null;
  readonly noteVi: string | null;
};

export function evaluateBaziTamHoiImpact(
  bazi: ZbzqBaziInput,
  extra?: { branchVi?: string; stemVi?: string },
): BaziTamHoiImpactResult {
  const pillars = bazi?.pillars ?? [];
  const analysis = analyzeTamHoi(pillars, extra);
  if (!analysis.hasTamHoi || !analysis.group || !analysis.elementVi) {
    return {
      ...analysis,
      roleInChart: null,
      noteVi: null,
    };
  }

  const el = analysis.elementVi;
  const grp = analysis.group;
  const phuUc = extractPhuUcProfile(bazi);
  const dyStem = bazi.dayMasterStemVi || pillars[2]?.stemVi || '';
  const dmEl = normalizeElementVi(bazi.dayMasterElement) ?? (dyStem ? STEM_ELEMENT[dyStem] : undefined);
  const strengthClass = parseKnownStrengthClass(bazi.strengthClass);

  let roleInChart: BaziTamHoiImpactResult['roleInChart'] = 'neutral';
  let contextVi = 'cần đối chiếu cùng Dụng/Kỵ Thần toàn cục để định chiều thuận nghịch';
  if (phuUc.kyThanElementsVi.includes(el)) {
    roleInChart = 'ky_than';
    contextVi = `đụng hành Kỵ Thần ${el} theo Phù Ức nên làm tăng áp lực mất cân bằng`;
  } else if (phuUc.dungThanElementVi === el) {
    roleInChart = 'dung_than';
    contextVi = `ứng đúng hành Dụng Thần ${el} nên gia tăng lực nâng cho toàn cục`;
  } else if (phuUc.hyThanElementVi === el) {
    roleInChart = 'hy_than';
    contextVi = `ứng hành Hỷ Thần ${el} giúp trợ khí cho cục diện`;
  } else if (dmEl && strengthClass) {
    const helpsDm = el === dmEl || isParentElement(el, dmEl);
    const drainsOrControlsDm =
      isChildElement(dmEl, el) || isControllerElement(dmEl, el) || isControllerElement(el, dmEl);
    if (strengthClass === 'THAN_NHUOC') {
      if (helpsDm) {
        roleInChart = 'hy_than';
        contextVi = `trợ lực ${el} cho nền Thân Nhược`;
      } else if (drainsOrControlsDm) {
        roleInChart = 'ky_than';
        contextVi = `dồn thêm khí ${el} gây hao khắc trên nền Thân Nhược`;
      }
    } else if (strengthClass === 'THAN_VUONG') {
      if (helpsDm) {
        roleInChart = 'ky_than';
        contextVi = `tăng thêm khí ${el} trên nền Thân Vượng vốn cần tiết chế`;
      } else if (drainsOrControlsDm) {
        roleInChart = 'hy_than';
        contextVi = `tiết chế và điều hòa bớt khí vượng của Nhật chủ ${dmEl}`;
      }
    }
  }

  const dieuHauMatches = Array.isArray(bazi.dieuHauGodsVi)
    ? bazi.dieuHauGodsVi.filter((s): s is string => typeof s === 'string' && STEM_ELEMENT[s] === el)
    : [];
  const dieuHauSuffix =
    dieuHauMatches.length > 0 ? `, đồng thời hỗ trợ khí Điều Hậu (${dieuHauMatches.join(', ')})` : '';
  const sourceScope = analysis.completedByExtra ? 'kết hợp lưu niên/vận tạo ' : '';
  const hoaThanDesc = analysis.fullyTransformed
    ? `có can ${analysis.exposedHoaThanStems.join(', ')} (${el}) thấu lộ làm Hóa Thần nên hóa cục ${el} hoàn chỉnh`
    : `chưa có can hành ${el} thấu lộ làm Hóa Thần nên chỉ tụ khí phương mùa ${grp.seasonVi} chứ chưa hóa cục`;

  const noteVi = `Tứ trụ ${sourceScope}hội đủ Tam Hội ${grp.labelVi}, ${hoaThanDesc}; xét Dụng/Kỵ Thần thì ${contextVi}${dieuHauSuffix}.`;

  return {
    ...analysis,
    roleInChart,
    noteVi,
  };
}

export type BaziTuanKhongImpactResult = TuanKhongAnalysis & {
  readonly taiQuanEmptyHits: readonly TuanKhongPillarHit[];
  readonly kyThanEmptyHits: readonly TuanKhongPillarHit[];
  readonly releasedHits: readonly TuanKhongPillarHit[];
  readonly noteVi: string | null;
};

const TAI_QUAN_GODS = new Set(['Chính Tài', 'Thiên Tài', 'Chính Quan']);

export function evaluateBaziTuanKhongImpact(bazi: ZbzqBaziInput): BaziTuanKhongImpactResult {
  const pillars = bazi?.pillars ?? [];
  const analysis = analyzeTuanKhong(pillars, bazi?.dayMasterStemVi);
  if (!analysis.hasAnyHit) {
    return {
      ...analysis,
      taiQuanEmptyHits: [],
      kyThanEmptyHits: [],
      releasedHits: [],
      noteVi: null,
    };
  }

  const dyStem = bazi.dayMasterStemVi || pillars[2]?.stemVi || '';
  const dmEl = normalizeElementVi(bazi.dayMasterElement) ?? (dyStem ? STEM_ELEMENT[dyStem] : undefined);
  const strengthClass = parseKnownStrengthClass(bazi.strengthClass);
  const phuUc = extractPhuUcProfile(bazi);
  const kySet = new Set<ElementVi>(phuUc.kyThanElementsVi);

  const hasValidFour = hasValidFourPillars(bazi);
  const yr = pillars[0];
  const mo = pillars[1];
  const hr = pillars[3];
  const exposedGods = [yr, mo, hr]
    .filter((p): p is ZbzqPillarInput => Boolean(p))
    .map((p) => p.tenGodStemVi);
  const hasGod = (...gods: string[]) => exposedGods.some((g) => gods.includes(g));
  const patternKey: MonthPatternKey =
    hasValidFour && mo ? detectAnnualPatternKey(bazi, dyStem, mo, analyzeMonthBranchHits(pillars)) : 'UNKNOWN';

  const isElementKyHit = (hit: TuanKhongPillarHit): boolean =>
    Boolean(hit.branchElementVi && kySet.has(hit.branchElementVi));

  const isPressureGodHit = (hit: TuanKhongPillarHit): boolean => {
    if (hit.mainTenGodVi && classifyTenGodRoleForAnnual(patternKey, hit.mainTenGodVi, strengthClass, hasGod) === 'ky') {
      return true;
    }
    if (strengthClass === 'THAN_VUONG' && ['Tỷ Kiên', 'Kiếp Tài', 'Chính Ấn', 'Thiên Ấn'].includes(hit.mainTenGodVi)) {
      return true;
    }
    if (strengthClass === 'THAN_NHUOC' && ['Thất Sát', 'Thương Quan'].includes(hit.mainTenGodVi)) {
      return true;
    }
    return false;
  };

  // Strict Kỵ Thần parity: when Phù Ức explicitly declares `kyThanElementsVi`,
  // NEVER label a branch whose Five-Element is NOT in `kySet` as `thuộc Kỵ Thần`!
  const isKyHit = (hit: TuanKhongPillarHit): boolean =>
    kySet.size > 0 ? isElementKyHit(hit) : isPressureGodHit(hit);

  const isTaiQuanHit = (hit: TuanKhongPillarHit): boolean =>
    TAI_QUAN_GODS.has(hit.mainTenGodVi) || TAI_QUAN_GODS.has(hit.stemTenGodVi);

  const taiQuanEmptyHits: TuanKhongPillarHit[] = [];
  const kyThanEmptyHits: TuanKhongPillarHit[] = [];
  const releasedHits: TuanKhongPillarHit[] = [];

  for (const hit of analysis.allHits) {
    if (hit.releasedByClashOrHop) releasedHits.push(hit);
    if (isKyHit(hit)) {
      kyThanEmptyHits.push(hit);
    } else if (isTaiQuanHit(hit)) {
      taiQuanEmptyHits.push(hit);
    }
  }

  const formatHitClause = (hit: TuanKhongPillarHit): string => {
    const originVi = hit.source === 'day_pillar' ? 'nhật trụ' : 'niên trụ';
    const isKy = isKyHit(hit);
    const isPressureGod = !isKy && isPressureGodHit(hit);
    const isTaiQuan = isTaiQuanHit(hit);
    const godVi = isKy || isPressureGod
      ? hit.mainTenGodVi || hit.stemTenGodVi || hit.branchElementVi || ''
      : isTaiQuan
        ? TAI_QUAN_GODS.has(hit.mainTenGodVi)
          ? hit.mainTenGodVi
          : `${hit.stemTenGodVi}${hit.mainTenGodVi ? ` tọa ${hit.mainTenGodVi}` : ''}`
        : hit.mainTenGodVi || hit.stemTenGodVi || hit.branchElementVi || '';
    const base = `trụ ${hit.roleVi.toLowerCase()} ${hit.stemVi} ${hit.branchVi}${godVi ? ` (${godVi})` : ''} rơi Tuần Không ${originVi}`;
    if (hit.releasedByClashOrHop) {
      return `${base} nhưng đã được xung/hợp giải Không (${hit.releaseLabels[0]})`;
    }
    if (isKy) {
      return `${base} — Kỵ Thần rơi Không Vong giúp giảm bớt hung lực`;
    }
    if (isPressureGod) {
      return `${base} — khí áp chế rơi Không Vong giúp giảm bớt sức ép`;
    }
    if (isTaiQuan) {
      return `${base} — Tài/Quan rơi Không Vong làm giảm độ thực tụ`;
    }
    return `${base} khiến khí bản cung giảm lực thực`;
  };

  const priorityHits =
    analysis.dayHits.length > 0 ? analysis.dayHits : analysis.yearHits;
  const clauses = priorityHits.slice(0, 2).map(formatHitClause);
  if (analysis.dayHits.length > 0 && analysis.yearHits.length > 0) {
    const extraYear = analysis.yearHits.find((yh) => !analysis.dayHits.some((dh) => dh.pillarIndex === yh.pillarIndex));
    if (extraYear && clauses.length < 2) {
      clauses.push(formatHitClause(extraYear));
    }
  }
  void dmEl;

  return {
    ...analysis,
    taiQuanEmptyHits,
    kyThanEmptyHits,
    releasedHits,
    noteVi: clauses.length > 0 ? `${clauses.join('; ')}.` : null,
  };
}

export type ZbzqNuanceCaseId =
  | 'THAT_SAT_THUC_CHE'
  | 'THAT_SAT_KIEU_DOAT_THUC'
  | 'THAT_SAT_TAI_DANG_SAT'
  | 'MOC_HOA_THUONG_QUAN'
  | 'TAI_DA_THAN_NHUOC_HUU_CUU'
  | 'TAI_DA_THAN_NHUOC_VO_CUU'
  | 'TONG_CACH';

export interface ZbzqNuanceMatch {
  readonly id: ZbzqNuanceCaseId;
  readonly labelVi: string;
  readonly noteVi: string;
  readonly shortTailVi: string;
  readonly favorable: boolean | null;
}

export interface ZbzqClassicalNuanceResult {
  readonly valid: boolean;
  readonly matches: readonly ZbzqNuanceMatch[];
  readonly thatSatThucCheStatus: 'thuc_che_thanh' | 'kieu_doat_thuc' | 'tai_dang_sat' | 'none';
  readonly isMocHoaThuongQuan: boolean;
  readonly mocHoaThuongQuanHasQuanOrAn: boolean;
  readonly taiDaThanNhuocStatus: 'huu_ty_an_cuu' | 'vo_cuu' | 'none';
  readonly isTongCach: boolean;
  readonly tongCachTypeVi: string | null;
  readonly primaryNoteVi: string | null;
  readonly shortTailVi: string | null;
}

export function evaluateZbzqClassicalNuance(bazi: ZbzqBaziInput): ZbzqClassicalNuanceResult {
  if (!hasValidFourPillars(bazi)) {
    return {
      valid: false,
      matches: [],
      thatSatThucCheStatus: 'none',
      isMocHoaThuongQuan: false,
      mocHoaThuongQuanHasQuanOrAn: false,
      taiDaThanNhuocStatus: 'none',
      isTongCach: false,
      tongCachTypeVi: null,
      primaryNoteVi: null,
      shortTailVi: null,
    };
  }

  const [yr, mo, dy, hr] = bazi.pillars as readonly [
    ZbzqPillarInput,
    ZbzqPillarInput,
    ZbzqPillarInput,
    ZbzqPillarInput,
  ];
  const dmStem = bazi.dayMasterStemVi || dy.stemVi;
  const dmEl = normalizeElementVi(bazi.dayMasterElement) ?? STEM_ELEMENT[dmStem];
  const strengthClass = parseKnownStrengthClass(bazi.strengthClass);
  const moHidden = getHiddenStems(mo, dmStem);
  const moMainGod = moHidden[0]?.tenGodVi ?? '';
  const exposed = [yr, mo, hr];
  const resolveExposedGod = (p: ZbzqPillarInput): string =>
    p.tenGodStemVi || computeTenGod(dmStem, p.stemVi);
  const exposedGods = exposed.map(resolveExposedGod);
  const hasGod = (...gods: string[]) => exposedGods.some((g) => gods.includes(g));
  const allBranches = bazi.pillars.map((p) => p.branchVi);
  const rootInfo = classifyDayMasterRoots(dmStem, dmEl, allBranches);

  const matches: ZbzqNuanceMatch[] = [];

  // 1. Thất Sát có Thực Thần chế (vs Kiêu đoạt Thực / Tài đảng Sát)
  let thatSatThucCheStatus: ZbzqClassicalNuanceResult['thatSatThucCheStatus'] = 'none';
  const hasThatSat = moMainGod === 'Thất Sát' || hasGod('Thất Sát');
  const hasThuc = moMainGod === 'Thực Thần' || hasGod('Thực Thần');
  if (hasThatSat) {
    if (hasThuc && hasGod('Thiên Ấn') && !hasGod('Chính Tài', 'Thiên Tài')) {
      thatSatThucCheStatus = 'kieu_doat_thuc';
      matches.push({
        id: 'THAT_SAT_KIEU_DOAT_THUC',
        labelVi: 'Kiêu đoạt Thực khi chế Sát',
        noteVi: 'Có Thực Thần chế Thất Sát nhưng gặp Thiên Ấn (Kiêu) đoạt Thực mà thiếu Tài cứu, làm giảm lực chế Sát.',
        shortTailVi: 'Thực Thần chế Thất Sát gặp Thiên Ấn đoạt Thực thiếu Tài cứu, dễ hụt nhịp tiết chế.',
        favorable: false,
      });
    } else if (hasGod('Chính Tài', 'Thiên Tài') && (hasThuc || !hasGod('Chính Ấn', 'Thiên Ấn'))) {
      thatSatThucCheStatus = 'tai_dang_sat';
      matches.push({
        id: 'THAT_SAT_TAI_DANG_SAT',
        labelVi: 'Tài đảng Sát',
        noteVi: hasThuc
          ? 'Thất Sát có Thực Thần nhưng lộ Tài tinh làm cầu Thực sinh Tài rồi Tài đảng Sát, tăng áp lực cạnh tranh.'
          : 'Thất Sát gặp Tài tinh lộ can sinh trợ (Tài đảng Sát) mà thiếu Thực hoặc Ấn chế hóa.',
        shortTailVi: 'Thất Sát gặp Tài lộ can sinh Sát (Tài đảng Sát), cần giữ biên độ an toàn.',
        favorable: false,
      });
    } else if (hasThuc && !hasGod('Chính Ấn', 'Thiên Ấn') && !hasGod('Chính Tài', 'Thiên Tài')) {
      thatSatThucCheStatus = 'thuc_che_thanh';
      const strongNote = strengthClass !== 'THAN_NHUOC';
      matches.push({
        id: 'THAT_SAT_THUC_CHE',
        labelVi: 'Thất Sát có Thực Thần chế',
        noteVi: strongNote
          ? 'Thất Sát có Thực Thần chế phục thanh thuần, sạch Kiêu lẫn Tài, chuyển hóa sức ép thành kỷ luật hành động.'
          : 'Thất Sát có Thực Thần chế phục nhưng trên nền Thân Nhược, vẫn cần thêm Ấn hoặc Tỷ Kiếp trợ lực.',
        shortTailVi: strongNote
          ? 'Thất Sát có Thực Thần chế phục thanh thuần, chuyển hóa áp lực thành kỷ luật.'
          : 'Có Thực Thần chế Thất Sát trên nền Thân Nhược, vẫn cần Ấn hoặc Tỷ trợ.',
        favorable: strongNote,
      });
    }
  }

  // 2. Mộc–Hỏa Thương Quan (dmEl === 'Mộc' + month Thương Quan, noting Quan/Ấn điều hậu)
  const isMocHoaThuongQuan = dmEl === 'Mộc' && moMainGod === 'Thương Quan';
  const hasQuanForMh = hasGod('Chính Quan', 'Thất Sát');
  const hasAnForMh = hasGod('Chính Ấn', 'Thiên Ấn');
  const mocHoaThuongQuanHasQuanOrAn = isMocHoaThuongQuan && (hasQuanForMh || hasAnForMh);
  if (isMocHoaThuongQuan) {
    const quanOrAnParts = [
      hasQuanForMh ? 'Quan' : '',
      hasAnForMh ? 'Ấn' : '',
    ].filter(Boolean);
    const quanOrAnLabel = quanOrAnParts.join('/');
    matches.push({
      id: 'MOC_HOA_THUONG_QUAN',
      labelVi: 'Mộc–Hỏa Thương Quan',
      noteVi: mocHoaThuongQuanHasQuanOrAn
        ? `Cách Mộc–Hỏa Thương Quan có ${quanOrAnLabel} lộ can điều hậu giữ ấm và nhuận gốc Mộc, hóa giải được lo ngại Thương gặp Quan thông thường.`
        : 'Cách Mộc–Hỏa Thương Quan khí Hỏa vượng táo, theo Tử Bình Chân Thuyên cần Quan và Thủy Ấn điều hậu để khỏi khô gốc Mộc.',
      shortTailVi: mocHoaThuongQuanHasQuanOrAn
        ? `Mộc–Hỏa Thương Quan có ${quanOrAnLabel} điều hậu giữ gốc Mộc, hóa giải lo ngại gặp Quan.`
        : 'Mộc–Hỏa Thương Quan khí Hỏa vượng táo, cần Quan và Thủy Ấn điều hậu giữ Mộc.',
      favorable: hasAnForMh ? true : null,
    });
  }

  // 3. Tài đa Thân nhược (hữu Tỷ/Ấn vs vô cứu)
  let taiDaThanNhuocStatus: ZbzqClassicalNuanceResult['taiDaThanNhuocStatus'] = 'none';
  const moIsTai = moMainGod === 'Chính Tài' || moMainGod === 'Thiên Tài';
  const exposedTaiCount = exposedGods.filter((g) => g === 'Chính Tài' || g === 'Thiên Tài').length;
  const totalTaiCount =
    exposedTaiCount +
    bazi.pillars.filter((p) =>
      getHiddenStems(p, dmStem).some((h) => h.tenGodVi === 'Chính Tài' || h.tenGodVi === 'Thiên Tài'),
    ).length;
  const yrGod = resolveExposedGod(yr);
  const moGod = resolveExposedGod(mo);
  const yearMonthTaiAnAdjacent =
    ((yrGod === 'Chính Tài' || yrGod === 'Thiên Tài') && (moGod === 'Chính Ấn' || moGod === 'Thiên Ấn')) ||
    ((moGod === 'Chính Tài' || moGod === 'Thiên Tài') && (yrGod === 'Chính Ấn' || yrGod === 'Thiên Ấn'));
  if (strengthClass === 'THAN_NHUOC' && (moIsTai || totalTaiCount >= 3)) {
    const hasTyKiep = hasGod('Tỷ Kiên', 'Kiếp Tài');
    const hasCleanAn = hasGod('Chính Ấn', 'Thiên Ấn') && !yearMonthTaiAnAdjacent;
    if (hasTyKiep || hasCleanAn) {
      taiDaThanNhuocStatus = 'huu_ty_an_cuu';
      const rescueLabel = [hasTyKiep ? 'Tỷ/Kiếp' : '', hasCleanAn ? 'Ấn' : ''].filter(Boolean).join(' và ');
      matches.push({
        id: 'TAI_DA_THAN_NHUOC_HUU_CUU',
        labelVi: 'Tài đa Thân nhược hữu Tỷ/Ấn cứu',
        noteVi: `Thế Tài đa Thân nhược nhưng có ${rescueLabel} lộ can trợ thân cứu ứng, biết nương lực cộng tác vẫn gánh được Tài.`,
        shortTailVi: `Tài đa Thân nhược nhưng có ${rescueLabel} trợ thân, giữ nhịp vừa sức vẫn gánh được Tài.`,
        favorable: null,
      });
    } else {
      taiDaThanNhuocStatus = 'vo_cuu';
      matches.push({
        id: 'TAI_DA_THAN_NHUOC_VO_CUU',
        labelVi: 'Tài đa Thân nhược vô cứu',
        noteVi: 'Thế Tài đa Thân nhược vô cứu do thiếu Tỷ/Kiếp và Ấn tinh hữu lực nâng thân, dễ quá sức gánh khi ôm nhiều việc.',
        shortTailVi: 'Tài đa Thân nhược vô cứu thiếu Tỷ/Ấn nâng thân, tránh dàn trải đầu tư quá sức.',
        favorable: false,
      });
    }
  }

  // 4. Strict Tòng cách threshold: dmRoot === 'vo_can' + zero exposed Tỷ/Kiếp/Ấn + dominant single element/god >= 3
  let isTongCach = false;
  let tongCachTypeVi: string | null = null;
  const zeroExposedTyKiepAn = !hasGod('Tỷ Kiên', 'Kiếp Tài', 'Chính Ấn', 'Thiên Ấn');
  if (rootInfo.level === 'vo_can' && zeroExposedTyKiepAn) {
    const elCounts = new Map<ElementVi, number>();
    for (const p of exposed) {
      const el = normalizeElementVi(p.stemElement) ?? STEM_ELEMENT[p.stemVi];
      if (el && el !== dmEl) elCounts.set(el, (elCounts.get(el) ?? 0) + 1);
    }
    for (const p of bazi.pillars) {
      const el = normalizeElementVi(p.branchElement) ?? BRANCH_ELEMENT[p.branchVi];
      if (el && el !== dmEl) elCounts.set(el, (elCounts.get(el) ?? 0) + 1);
    }
    let dominantEl: ElementVi | null = null;
    let maxElCount = 0;
    for (const [el, count] of elCounts.entries()) {
      if (count > maxElCount) {
        maxElCount = count;
        dominantEl = el;
      }
    }

    const godFamilyCounts = {
      thucThuong: 0,
      tai: 0,
      quanSat: 0,
    };
    const tallyFamily = (g: string) => {
      if (g === 'Thực Thần' || g === 'Thương Quan') godFamilyCounts.thucThuong += 1;
      else if (g === 'Chính Tài' || g === 'Thiên Tài') godFamilyCounts.tai += 1;
      else if (g === 'Chính Quan' || g === 'Thất Sát') godFamilyCounts.quanSat += 1;
    };
    for (const g of exposedGods) tallyFamily(g);
    for (const p of bazi.pillars) {
      const mainGod = getHiddenStems(p, dmStem)[0]?.tenGodVi ?? '';
      tallyFamily(mainGod);
    }
    const maxGodCount = Math.max(
      godFamilyCounts.thucThuong,
      godFamilyCounts.tai,
      godFamilyCounts.quanSat,
    );

    if (maxElCount >= 3 || maxGodCount >= 3) {
      isTongCach = true;
      if (godFamilyCounts.tai >= godFamilyCounts.thucThuong && godFamilyCounts.tai >= godFamilyCounts.quanSat && godFamilyCounts.tai >= 3) {
        tongCachTypeVi = 'Tòng Tài';
      } else if (godFamilyCounts.thucThuong >= godFamilyCounts.quanSat && godFamilyCounts.thucThuong >= 3) {
        tongCachTypeVi = 'Tòng Nhi';
      } else if (godFamilyCounts.quanSat >= 3) {
        tongCachTypeVi = 'Tòng Sát';
      } else {
        tongCachTypeVi = 'Tòng Thế';
      }
      const domLabel = dominantEl ?? 'khí cục';
      matches.push({
        id: 'TONG_CACH',
        labelVi: `Ngưỡng xét ${tongCachTypeVi}`,
        noteVi: `Nhật chủ ${dmStem} vô căn tại cả bốn chi, sạch Tỷ/Kiếp/Ấn lộ can và khí ${domLabel} áp đảo (>= 3 vị trí), đạt ngưỡng xét ${tongCachTypeVi}.`,
        shortTailVi: `Nhật chủ vô căn, sạch Tỷ/Kiếp/Ấn và khí ${domLabel} áp đảo, đạt ngưỡng xét ${tongCachTypeVi}.`,
        favorable: null,
      });
    }
  }

  return {
    valid: true,
    matches,
    thatSatThucCheStatus,
    isMocHoaThuongQuan,
    mocHoaThuongQuanHasQuanOrAn,
    taiDaThanNhuocStatus,
    isTongCach,
    tongCachTypeVi,
    primaryNoteVi: matches[0]?.noteVi ?? null,
    shortTailVi: matches[0]?.shortTailVi ?? null,
  };
}

function capDepthTailWords(sentence: string, maxWords = 28): string {
  const words = sentence.trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return sentence.trim();
  const sliced = words.slice(0, maxWords).join(' ').replace(/[.,;:]+$/u, '');
  return `${sliced}.`;
}

function buildTamHoiShortTail(tamHoi: BaziTamHoiImpactResult): string {
  if (!tamHoi.hasTamHoi || !tamHoi.group || !tamHoi.elementVi) return '';
  const { group, elementVi, fullyTransformed, exposedHoaThanStems, roleInChart } = tamHoi;
  const branchesLabel = group.branches.join('–');
  if (!fullyTransformed) {
    return capDepthTailWords(
      `Tam Hội ${branchesLabel} tụ khí ${elementVi} mùa ${group.seasonVi}, song thiếu can ${elementVi} thấu lộ nên chưa hóa cục.`,
    );
  }
  const stemsLabel = exposedHoaThanStems.slice(0, 2).join(', ');
  if (roleInChart === 'dung_than' || roleInChart === 'hy_than') {
    return capDepthTailWords(
      `Tam Hội ${branchesLabel} (${elementVi}) có ${stemsLabel} thấu Hóa Thần, hóa cục trợ Dụng/Hỷ Thần.`,
    );
  }
  if (roleInChart === 'ky_than') {
    return capDepthTailWords(
      `Tam Hội ${branchesLabel} (${elementVi}) có ${stemsLabel} thấu Hóa Thần, hóa cục ${elementVi} Kỵ Thần tăng áp lực.`,
    );
  }
  return capDepthTailWords(
    `Tam Hội ${branchesLabel} (${elementVi}) có ${stemsLabel} thấu Hóa Thần, thành phương cục mùa ${group.seasonVi}.`,
  );
}

function buildDayTuanKhongShortTail(tk: BaziTuanKhongImpactResult, preferTaiQuan: boolean): string {
  const unresolvedDayKy = tk.kyThanEmptyHits.find(
    (h) => h.source === 'day_pillar' && !h.releasedByClashOrHop,
  );
  const unresolvedDayTaiQuan = tk.taiQuanEmptyHits.find(
    (h) => h.source === 'day_pillar' && !h.releasedByClashOrHop,
  );
  const pickKyFirst = !preferTaiQuan && unresolvedDayKy;
  const hit = pickKyFirst ? unresolvedDayKy : unresolvedDayTaiQuan ?? unresolvedDayKy;
  if (!hit) return '';
  if (hit === unresolvedDayKy) {
    const kyLabel = hit.mainTenGodVi || hit.stemTenGodVi || hit.branchElementVi || '';
    return capDepthTailWords(
      `Chi ${hit.roleVi.toLowerCase()} ${hit.branchVi}${kyLabel ? ` (${kyLabel})` : ''} thuộc Kỵ Thần rơi Tuần Không nhật trụ nên giảm hung.`,
    );
  }
  const tqLabel = TAI_QUAN_GODS.has(hit.mainTenGodVi)
    ? hit.mainTenGodVi
    : TAI_QUAN_GODS.has(hit.stemTenGodVi)
      ? hit.stemTenGodVi
      : hit.mainTenGodVi || hit.stemTenGodVi || '';
  return capDepthTailWords(
    `Chi ${hit.roleVi.toLowerCase()} ${hit.branchVi}${tqLabel ? ` (${tqLabel})` : ''} rơi Tuần Không nhật trụ chưa giải Không nên giảm lực.`,
  );
}

function formatTopicSpecificDepthTail(
  baseTail: string,
  topic: 'ban-than' | 'nghe-nghiep' | 'tai-dien' | 'phu-the' | 'theo-nam',
): string {
  if (!baseTail) return '';
  const trimmed = baseTail.trim();
  const body = trimmed.replace(/^(Chi|Có)\s+/, (m) => m.toLowerCase());
  const prefixByTopic: Readonly<Record<typeof topic, string>> = {
    'ban-than': '',
    'nghe-nghiep': 'Trên trục sự nghiệp, ',
    'tai-dien': 'Về mạch tài chính, ',
    'phu-the': 'Trong nhịp chung sống, ',
    'theo-nam': 'Đặt vào vận năm, ',
  };
  const prefix = prefixByTopic[topic];
  return prefix ? capDepthTailWords(`${prefix}${body}`) : capDepthTailWords(trimmed);
}

function resolveZbzqDepthTail(
  bazi: ZbzqBaziInput,
  topic: 'ban-than' | 'nghe-nghiep' | 'tai-dien' | 'phu-the' | 'theo-nam',
  extra?: { branchVi?: string; stemVi?: string },
): string {
  if (!hasValidFourPillars(bazi)) return '';
  const tamHoi = evaluateBaziTamHoiImpact(bazi, extra);
  const tk = evaluateBaziTuanKhongImpact(bazi);
  const nuance = evaluateZbzqClassicalNuance(bazi);

  const tamHoiTail = tamHoi.hasTamHoi ? buildTamHoiShortTail(tamHoi) : '';
  const tkTail = buildDayTuanKhongShortTail(tk, topic === 'tai-dien' || topic === 'nghe-nghiep' || topic === 'phu-the');
  const taiMatch = nuance.matches.find(
    (m) => m.id === 'TAI_DA_THAN_NHUOC_HUU_CUU' || m.id === 'TAI_DA_THAN_NHUOC_VO_CUU',
  );
  const careerMatch = nuance.matches.find(
    (m) =>
      m.id === 'THAT_SAT_THUC_CHE' ||
      m.id === 'THAT_SAT_KIEU_DOAT_THUC' ||
      m.id === 'THAT_SAT_TAI_DANG_SAT' ||
      m.id === 'MOC_HOA_THUONG_QUAN' ||
      m.id === 'TONG_CACH',
  );
  const nuanceTail = nuance.shortTailVi ?? '';

  let raw = '';
  if (topic === 'theo-nam') {
    raw = tamHoiTail || tkTail || nuanceTail;
  } else if (topic === 'tai-dien') {
    raw = (taiMatch ? taiMatch.shortTailVi : '') || tkTail || tamHoiTail || nuanceTail;
  } else if (topic === 'phu-the') {
    raw = tkTail || tamHoiTail || nuanceTail;
  } else if (topic === 'nghe-nghiep') {
    raw = (careerMatch ? careerMatch.shortTailVi : '') || tkTail || tamHoiTail || nuanceTail;
  } else {
    raw = nuanceTail || tamHoiTail || tkTail;
  }
  return formatTopicSpecificDepthTail(raw, topic);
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
  let depthTail = '';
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
    summaryVi: depthTail ? `${summaryVi} ${depthTail}` : summaryVi,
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
      'Bát Tự chưa đủ bốn trụ hợp lệ để xác lập cách cục nguyệt lệnh và nền khí chất bản thân.',
      'Cần đủ bốn trụ hợp lệ (có giờ sinh) để đối chiếu độc lập.',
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
  const dmEl = normalizeElementVi(bazi.dayMasterElement) ?? STEM_ELEMENT[dmStem];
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
      `Trụ tháng ${mo.stemVi} ${mo.branchVi} thiếu dữ kiện tàng can chính nên chưa đủ căn cứ xác lập nền cách cục Bát Tự.`,
      'Cần đủ bốn trụ hợp lệ kèm tàng can chi tháng để đối chiếu.',
      `trụ tháng ${mo.stemVi} ${mo.branchVi} thiếu tàng can chính`,
    );
  }

  depthTail = resolveZbzqDepthTail(bazi, 'ban-than');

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
  const baseAnchor = `nhật chủ ${dmStem} · ${strengthLabelVi}, trụ tháng ${mo.stemVi} ${mo.branchVi} · ${god}`;
  const hasTaiRoot = hasHiddenGodInPillars(bazi.pillars, dmStem, ['Chính Tài', 'Thiên Tài']);
  const hasAnRoot = hasHiddenGodInPillars(bazi.pillars, dmStem, ['Chính Ấn', 'Thiên Ấn']);
  const phuUcNote = resolveCleanPhuUcNote(bazi, dmEl);
  const phuUcDieuHauBridge = buildPhuUcDieuHauBridgeVi(bazi, mo.branchVi);
  const phuUcParts = [
    phuUcNote ? `Xét cân bằng ngũ hành, ${phuUcNote}.` : '',
    phuUcDieuHauBridge,
  ].filter(Boolean);
  const phuUcTail = phuUcParts.length > 0 ? ` ${phuUcParts.join(' ')}` : '';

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
      `Nhật chủ ${dmStem} (${strengthLabelVi}) sinh tháng ${mo.stemVi} ${mo.branchVi} (${god}) gặp tương tác hai chiều (${interactionDetail}), khiến khí chất vừa linh hoạt vừa dễ dao động theo hoàn cảnh.${phuUcTail}`,
      'Nếu chi giờ không còn tạo hội hợp hoặc bán hình xen kẽ với xung/hình chi tháng, chiều ổn định hay biến động sẽ tách rõ hơn.',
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
      `Nhật chủ ${dmStem} với chi tháng ${mo.branchVi} đồng thời lộ hai tàng can tương khắc (${tapPair}) trên thiên can mà thiếu thần cứu ứng; theo phép luận dụng thần thuần tạp của Tử Bình Chân Thuyên, nội tâm dễ giằng co giữa hai hướng ưu tiên và cần rèn kỷ luật chọn trọng tâm rõ ràng.${phuUcTail}`,
      'Nếu một trong hai tàng can tương khắc không lộ can, hoặc xuất hiện thập thần hóa giải ở trụ giờ, thế giằng co này sẽ đổi.',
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
      `Nhật chủ ${dmStem} (${strengthLabelVi}) có chi tháng ${mo.branchVi} không thấu bản khí ${main.stemVi} (${god}) mà lộ tàng can phụ — thuộc thế dụng thần biến hóa theo Tử Bình Chân Thuyên, biểu hiện khí chất đa diện và linh hoạt chuyển vai theo giai đoạn vận trình.${phuUcTail}`,
      'Nếu bản khí chi tháng thấu lộ hoặc toàn cục quy về một cách thuần nhất theo giờ sinh, trạng thái biến hóa này sẽ đổi.',
      `${baseAnchor}, tàng can phụ thấu can`,
    );
  }

  // Prio 5: Unresolved month-branch hình/xung (except pure Four-Tomb Earth self-clash with exposed Earth main)
  const mainEl = main.elementVi ?? STEM_ELEMENT[main.stemVi];
  if (mh.definiteHarm && !mh.hasHop && !(mh.pureEarthTombClashOnly && mainEl === 'Thổ' && mainExposed)) {
    return make(
      'ZBZQ-BAN-THAN-NGUYET-LENH-HINH-XUNG',
      'friction',
      'ZBZQ-HINH-XUNG',
      'Hình/xung trực tiếp vào nguyệt lệnh vô giải',
      `Nhật chủ ${dmStem} (${strengthLabelVi}) lấy trụ tháng ${mo.stemVi} ${mo.branchVi} (${god}) làm trục gốc nhưng gặp ${mh.harmLabels[0]} không có hội hợp hóa giải, khiến nhịp tự chủ và định hướng dài hạn dễ xáo trộn.${phuUcTail}`,
      'Nếu có lục hợp hoặc tam hợp giải xung ở trụ giờ, hoặc thuộc trường hợp tứ mộ Thổ thấu thanh chỉ xung động Thổ, nhận định phá cách này sẽ đổi.',
      `${baseAnchor}, gặp ${mh.harmLabels[0]}`,
      interactionFactIds,
    );
  }

  // Prio 5b: Validated True Tòng Cách (never false-flagged as broken regular pattern)
  const selfPhuUc = extractPhuUcProfile(bazi);
  if (selfPhuUc.isTrueTongCach) {
    const tongElVi = selfPhuUc.dungThanElementVi ?? god;
    return make(
      'ZBZQ-BAN-THAN-CHAN-TONG-THANH',
      'steady',
      'ZBZQ-DUNG-THAN',
      `Cách Chân Tòng thuận thế (${selfPhuUc.specialPattern})`,
      `Nhật chủ ${dmStem} (${strengthLabelVi}) toàn cục vô căn, sạch Tỷ/Kiếp/Ấn cản trở nên lập thành thế Chân Tòng (${selfPhuUc.specialPattern}) thuận theo dòng khí ${tongElVi}.${phuUcTail}`,
      'Nếu xuất hiện Tỷ/Kiếp/Ấn lộ can hoặc căn khí tại địa chi làm nghịch thế Tòng, nhận định sẽ chuyển về Phù Ức thông thường.',
      `${baseAnchor}, Chân Tòng ${selfPhuUc.specialPattern}`,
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
        : 'hỗn Thất Sát thiếu hợp hoặc chế thủ thanh';
      return make(
        'ZBZQ-BAN-THAN-CHINH-QUAN-BAI',
        'friction',
        'ZBZQ-DUNG-THAN',
        `Cách Chính Quan phá cách (${detailVi})`,
        `Nhật chủ ${dmStem} với nguyệt lệnh Chính Quan tại ${mo.branchVi} gặp yếu tố phá cách (${detailVi}) mà thiếu thần cứu ứng; bên trong dễ nảy sinh lực giằng co giữa chuẩn mực kỷ luật và xung lực phản biện.${phuUcTail}`,
        'Nếu trụ giờ lộ Chính Ấn hoặc Thiên Ấn để hóa Thương hộ Quan, hoặc hợp/chế bớt Thất Sát, hướng nhận định sẽ đổi.',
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
        `Nhật chủ ${dmStem} có ${rootLabelVi}, nguyệt lệnh Chính Quan tại ${mo.branchVi} được ${supportVi} trợ hộ, sạch Thương Quan lẫn Thất Sát và chi tháng yên ổn — lập thành Chính Quan cách thiên về kỷ luật nội tại và nền tảng vững chãi.${phuUcTail}`,
        'Nếu xuất hiện Thương Quan lộ can, hỗn Thất Sát, Chính Quan bị hợp trói, nhật chủ vô căn hoặc chi tháng gặp hình/xung, thế thành cách sẽ đổi.',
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
        `Nhật chủ ${dmStem} (${strengthLabelVi}) với nguyệt lệnh ${god} tại ${mo.branchVi} rơi vào thế lệch cân bằng của cách Ấn (${detailVi}); nội lực dễ bị phân tán hoặc căng cứng quá mức nếu thiếu kênh tiết điều phù hợp.${phuUcTail}`,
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
        `Nhật chủ ${dmStem} (${strengthLabelVi}) với nguyệt lệnh ${god} tại ${mo.branchVi} đủ thế ${modeVi}, sạch Tài phá Ấn lẫn Thất Sát và chi tháng yên ổn — thiên về khí chất trầm tĩnh, có sức tích lũy và tiết độ rõ ràng.${phuUcTail}`,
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
        `Nhật chủ ${dmStem} (${strengthLabelVi}) với nguyệt lệnh ${god} tại ${mo.branchVi} rơi vào thế ${detailVi}; áp lực bên ngoài dễ vượt quá sức gồng gánh nếu thiếu chỗ tựa và nhịp phân bổ hợp lý.${phuUcTail}`,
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
        `Nhật chủ ${dmStem} (${strengthLabelVi}) với nguyệt lệnh ${god} tại ${mo.branchVi} lập thành thế ${modeVi}, sạch Thất Sát và chi tháng yên ổn — nghiêng về cốt cách thực tế, tự chủ và giữ nhịp vững vàng.${phuUcTail}`,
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
      const detailVi =
        hasGod('Thiên Ấn') && !hasGod('Chính Tài', 'Thiên Tài')
          ? 'Thực Thần gặp Thiên Ấn đoạt Thực thiếu Tài chế'
          : 'Thực Thần sinh Tài lại lộ Thất Sát đảng Sát';
      return make(
        'ZBZQ-BAN-THAN-THUC-THAN-BAI',
        'friction',
        'ZBZQ-DUNG-THAN',
        `Cách Thực Thần phá cách (${detailVi})`,
        `Nhật chủ ${dmStem} với nguyệt lệnh Thực Thần tại ${mo.branchVi} gặp thế ${detailVi}; mạch biểu đạt và tự chủ dễ bị cản nhịp hoặc phân tán bởi áp lực chéo.${phuUcTail}`,
        'Nếu có Tài tinh thanh thuần chế Thiên Ấn (không kèm Thất Sát), hoặc bỏ Thất Sát khỏi bộ Tài–Thực, nhận định sẽ đổi.',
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
        `Nhật chủ ${dmStem} (${strengthLabelVi}) với nguyệt lệnh Thực Thần tại ${mo.branchVi} phối Tài lộ có căn, sạch Thiên Ấn lẫn Thất Sát và chi tháng yên ổn — thiên về khí chất điềm đạm, bền sức và biết chuyển hóa năng lực thành giá trị thực.${phuUcTail}`,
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
        `Nhật chủ ${dmStem} (${strengthLabelVi}) với nguyệt lệnh Thất Sát tại ${mo.branchVi} rơi vào thế Sát thiếu chế hóa (${detailVi}); nội tâm và sức chịu tải dễ căng thẳng kéo dài nếu không đặt ranh giới giảm áp lực.${phuUcTail}`,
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
        `Nhật chủ ${dmStem} (${strengthLabelVi}) với nguyệt lệnh Thất Sát tại ${mo.branchVi} lập thành thế ${modeVi} rõ ràng trên nền chi tháng yên ổn — thiên về bản lĩnh chịu áp lực, biết chuyển thử thách thành kỷ luật hành động.${phuUcTail}`,
        'Nếu lộ Tài tinh đảng Sát phá Thực/Ấn, hoặc chi tháng bị hình/xung, thế thành cách này sẽ đổi.',
        `${baseAnchor}, ${modeVi}`,
      );
    }
  }

  // Prio 16 & 17: Thương Quan (preserves Kim-Thủy Thương Quan exception!)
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
        `Nhật chủ ${dmStem} (${dmEl ?? ''}, ${strengthLabelVi}) với nguyệt lệnh Thương Quan tại ${mo.branchVi} gặp thế ${detailVi}; cá tính sắc bén dễ va chạm với khuôn khổ hoặc quá tải sức gánh khi ôm nhiều áp lực cùng lúc.${phuUcTail}`,
        'Nếu có Ấn tinh thông căn cứu ứng (hóa Thương bảo Quan hoặc trợ thân), hoặc thuộc nhóm Kim Thủy Thương Quan điều hậu, nhận định này sẽ đổi.',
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
        `Nhật chủ ${dmStem} (${strengthLabelVi}) với nguyệt lệnh Thương Quan tại ${mo.branchVi} lập thành thế ${modeVi} có căn khí rõ và chi tháng yên ổn — thiên về tư duy sắc bén có định hướng, biết dẫn sáng tạo vào chuẩn mực cụ thể.${phuUcTail}`,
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
        `Nhật chủ dương ${dmStem} với nguyệt lệnh Dương Nhận tại ${mo.branchVi} hoàn toàn thiếu Chính Quan lẫn Thất Sát chế phục; khí lực cường trực dễ thiếu điểm hãm phanh và dễ phát sinh va chạm khi quyết định gấp.${phuUcTail}`,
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
        `Nhật chủ dương ${dmStem} với nguyệt lệnh Dương Nhận tại ${mo.branchVi} có Quan/Sát lộ can (không bị hợp trói) kèm Tài/Ấn trợ hộ và sạch Thương Quan — khí mạnh được đặt vào khuôn kỷ luật rõ ràng, biến quyết đoán thành điểm tựa bền.${phuUcTail}`,
        'Nếu lộ Thương Quan phá Quan/Sát, lộ Kiếp hợp trói Thất Sát hoặc chi tháng gặp hình/xung, thế thành cách này sẽ đổi.',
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
        `Nhật chủ ${dmStem} với nguyệt lệnh Kiến Lộc / Nguyệt Kiếp tại ${mo.branchVi} (chi tháng đồng khí với bản mệnh) rơi vào thế phá cách (${detailVi}); nguồn lực tự thân dễ thiếu kênh dẫn nhất quán và cần kiểm soát điểm xung đột.${phuUcTail}`,
        'Nếu trụ giờ bổ sung Tài/Ấn hộ Quan, Thực/Thương chế Sát hoặc bỏ Thương Quan khắc Quan, nhận định sẽ đổi.',
        `${baseAnchor}, ${detailVi}`,
      );
    }
    if (
      (hasGod('Chính Quan') && hasGod('Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn') && !hasGod('Thương Quan', 'Thất Sát')) ||
      (hasGod('Chính Tài', 'Thiên Tài') && hasTaiRoot && hasGod('Thực Thần', 'Thương Quan') && !hasGod('Chính Quan', 'Thất Sát')) ||
      (hasGod('Thất Sát') && hasGod('Thực Thần', 'Thương Quan') && !hasGod('Chính Tài', 'Thiên Tài'))
    ) {
      const modeVi = hasGod('Chính Quan')
        ? 'thấu Chính Quan phối Tài/Ấn'
        : hasGod('Chính Tài', 'Thiên Tài')
          ? 'thấu Tài phối Thực/Thương hóa Kiếp'
          : 'thấu Thất Sát gặp Thực/Thương chế phục';
      const locKiepLabelVi = god === 'Tỷ Kiên' ? 'Kiến Lộc' : 'Nguyệt Kiếp';
      return make(
        'ZBZQ-BAN-THAN-LOC-KIEP-THANH',
        'steady',
        'ZBZQ-KIEN-LOC-DUONG-NHAN',
        `Kiến Lộc / Nguyệt Kiếp thành cách (${modeVi})`,
        `Nhật chủ ${dmStem} (${strengthLabelVi}) sinh tháng ${locKiepLabelVi} tại ${mo.branchVi}, chọn dụng thần phối ngoài nguyệt lệnh thành cách (${modeVi}) trên nền chi tháng yên ổn — nội lực tự chủ rõ ràng và có kỷ luật dẫn hướng.${phuUcTail}`,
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
      `Nhật chủ ${dmStem} ở thế Thân Nhược lại không có căn khí nâng đỡ tại bốn địa chi, thiếu Ấn tinh trợ thân mà gặp ${pressureVi} tiết khắc — nền sức mỏng dễ hụt nhịp khi gánh áp lực kéo dài, cần chú trọng giữ sức và tìm chỗ tựa bền.${phuUcTail}`,
      'Nếu trụ giờ bổ sung căn khí (Trường Sinh, Lộc, Nhận hoặc dư khí) hoặc Ấn tinh lộ can trợ nhật chủ, trạng thái vô căn này sẽ đổi.',
      `${baseAnchor}, vô căn thiếu Ấn gặp ${pressureVi}`,
    );
  }

  // Prio 23: Honest neutral synthesis (crisp, non-boilerplate)
  return make(
    'ZBZQ-BAN-THAN-CHUA-CHOT',
    'undetermined',
    'ZBZQ-DUNG-THAN',
    'Tổ hợp Bát Tự cân bằng pha trộn',
    `Nhật chủ ${dmStem} (${strengthLabelVi}) sinh tháng ${mo.stemVi} ${mo.branchVi} (bản khí ${main.stemVi} · ${god}) tạo thế thập thần pha trộn, độ mở của lá số phụ thuộc rõ vào đại vận dẫn khí.${phuUcTail}`,
    'Nếu giờ sinh hoặc tương tác chi tháng đổi làm khớp một điều kiện thành cách hoặc phá cách rõ ràng hơn, nhận định Bát Tự sẽ cập nhật theo.',
    baseAnchor,
  );
}

// ===========================================================================
// 2. NGHỀ NGHIỆP (`nghe-nghiep`) — Unified Classical ZBZQ Career Evaluator
// (Includes full Kiến Lộc / Nguyệt Kiếp, Dương Nhận & Thương Quan rules!)
// ===========================================================================

export function evaluateBaziCareer(
  bazi: ZbzqBaziInput,
  pillarFactIds: readonly string[] = [],
  interactionFactIds: readonly string[] = [],
): ZbzqTopicEval {
  const defaultSourceId = 'ZBZQ-DUNG-THAN';
  const monthFacts = pillarFactIds.filter((id) => id.includes(':month') || id.includes(':year') || id.includes(':hour'));
  let depthTail = '';
  const make = (
    ruleId: string | undefined,
    direction: IndependentDirection,
    sourceId: string,
    term: string,
    summaryVi: string,
    flipVi: string,
    anchorVi: string,
    extraFactIds: readonly string[] = [],
  ): ZbzqTopicEval => ({
    ...(ruleId ? { ruleId } : {}),
    direction,
    sourceId,
    sourceVi: SOURCE_LABELS[sourceId] ?? SOURCE_LABELS[defaultSourceId]!,
    term,
    summaryVi: depthTail ? `${summaryVi} ${depthTail}` : summaryVi,
    flipVi,
    anchorVi,
    conditionVi: term,
    factIds: [...new Set([...monthFacts, ...extraFactIds])],
  });

  if (!hasValidFourPillars(bazi)) {
    return make(
      undefined,
      'undetermined',
      'ZBZQ-DUNG-THAN',
      'Thiếu dữ kiện bốn trụ',
      'Bát Tự chưa đủ bốn trụ hợp lệ để xác lập cách cục nghề nghiệp theo nguyệt lệnh.',
      'Cần đủ bốn trụ hợp lệ (có giờ sinh) để đối chiếu độc lập.',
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
  const dmEl = normalizeElementVi(bazi.dayMasterElement) ?? STEM_ELEMENT[dmStem];
  const strengthClass = parseKnownStrengthClass(bazi.strengthClass);
  const knownStrength = strengthClass !== null;
  const strengthLabelVi = resolveStrengthLabel(bazi, strengthClass);
  const moHidden = getHiddenStems(mo, dmStem);
  const main = moHidden[0];

  if (!main?.stemVi || !main.tenGodVi) {
    return make(
      undefined,
      'undetermined',
      'ZBZQ-DUNG-THAN',
      'Thiếu tàng can nguyệt lệnh',
      `Trụ tháng ${mo.stemVi} ${mo.branchVi} thiếu tàng can chính nên chưa đủ căn cứ lập cách cục nghề nghiệp.`,
      'Cần đủ tàng can nguyệt lệnh để đối chiếu.',
      `trụ tháng ${mo.stemVi} ${mo.branchVi} thiếu tàng can chính`,
    );
  }

  depthTail = resolveZbzqDepthTail(bazi, 'nghe-nghiep');

  const exposed = [yr, mo, hr];
  const exposedGods = exposed.map((p) => p.tenGodStemVi);
  const hasGod = (...gods: string[]) => exposedGods.some((g) => gods.includes(g));
  const isExposedGodBound = (targetGod: string) =>
    exposed
      .filter((p) => p.tenGodStemVi === targetGod)
      .some((p) => exposed.some((o) => o !== p && STEM_HOP.has(`${p.stemVi}-${o.stemVi}`)));

  const mh = analyzeMonthBranchHits(bazi.pillars);
  const god = main.tenGodVi;
  const baseAnchor = `trụ tháng ${mo.stemVi} ${mo.branchVi} · ${god}`;
  const baseFlip =
    'Nếu chi tháng gặp hình/xung vô giải, hoặc can lộ xuất hiện thập thần khắc phá hay cứu ứng theo giờ sinh, chiều nhận định nghề nghiệp sẽ đổi.';
  const hasTaiRoot = hasHiddenGodInPillars(bazi.pillars, dmStem, ['Chính Tài', 'Thiên Tài']);
  const hasAnRoot = hasHiddenGodInPillars(bazi.pillars, dmStem, ['Chính Ấn', 'Thiên Ấn']);

  // Check if active Đại Vận directly clashes Month Pillar (Đề Cương — career pillar!)
  const dv = resolveActiveDaiVan(bazi, dmStem);
  const dvMonthClashTail =
    dv && isBranchClash(dv.branchVi, mo.branchVi)
      ? ` Hiện đại vận ${dv.labelVi} đang tạo lục xung ${mo.branchVi}–${dv.branchVi} vào trụ tháng (đề cương), báo hiệu giai đoạn tái cấu trúc công việc rõ nét.`
      : '';

  if ((mh.definiteHarm && mh.hasHop) || mh.partialTamHinh) {
    const hasHarmAndHop = mh.definiteHarm && mh.hasHop && Boolean(mh.hopLabels[0]);
    const detail = hasHarmAndHop
      ? `${mh.harmLabels[0]} xen ${mh.hopLabels[0]}`
      : mh.definiteHarm && mh.harmLabels[0]
        ? `${mh.harmLabels[0]} kèm bán hình chạm chi tháng ${mo.branchVi}`
        : `bán hình chạm chi tháng ${mo.branchVi}`;
    return make(
      undefined,
      'undetermined',
      'ZBZQ-HINH-XUNG',
      'Tương tác hình xung xen hội hợp tại trụ tháng',
      `Trụ tháng ${mo.stemVi} ${mo.branchVi} (${main.stemVi} · ${god}) đồng thời chịu tương tác hai chiều (${detail}); nhịp nghề nghiệp vì thế đan xen giữa cơ hội điều chỉnh và áp lực thay đổi môi trường.${dvMonthClashTail}`,
      baseFlip,
      `${baseAnchor}, ${detail}`,
      interactionFactIds,
    );
  }

  const mainExposed = exposed.some((p) => p.stemVi === main.stemVi);
  const secondaryExposed = moHidden.slice(1).some((hs) => exposed.some((p) => p.stemVi === hs.stemVi));
  if (!mainExposed && secondaryExposed && !(FOUR_TOMBS.has(mo.branchVi) && mh.definiteHarm && !mh.hasHop)) {
    return make(
      undefined,
      'undetermined',
      'ZBZQ-DUNG-THAN',
      'Dụng thần biến hóa tại nguyệt lệnh',
      `Chi tháng ${mo.branchVi} không thấu bản khí ${main.stemVi} (${god}) mà lộ tàng can phụ — thế dụng thần biến hóa cho thấy đường nghề có xu hướng linh hoạt, dễ kiêm nhiệm hoặc chuyển trục chuyên môn theo từng đại vận.${dvMonthClashTail}`,
      baseFlip,
      `${baseAnchor}, tàng can phụ thấu can`,
    );
  }

  const mainEl = main.elementVi ?? STEM_ELEMENT[main.stemVi];
  if (mh.definiteHarm && !mh.hasHop && !(mh.pureEarthTombClashOnly && mainEl === 'Thổ' && mainExposed)) {
    return make(
      'ZBZQ-NGHE-NGUYET-LENH-HINH-XUNG',
      'friction',
      'ZBZQ-HINH-XUNG',
      'Nguyệt lệnh gặp hình xung vô giải',
      `Trụ tháng ${mo.stemVi} ${mo.branchVi} (${main.stemVi} · ${god}) là đề cương sự nghiệp nhưng gặp ${mh.harmLabels[0]} không có lục hợp hay tam hợp hóa giải; nhịp công việc và môi trường cộng tác dễ trải qua biến động hoặc xáo trộn cấu trúc.${dvMonthClashTail}`,
      baseFlip,
      `${baseAnchor} gặp ${mh.harmLabels[0]}`,
      interactionFactIds.slice(0, 4),
    );
  }

  // Chính Quan
  if (god === 'Chính Quan') {
    const quanBound = isExposedGodBound('Chính Quan');
    if (hasGod('Thương Quan') && !hasGod('Chính Ấn', 'Thiên Ấn')) {
      return make(
        'ZBZQ-NGHE-CHINH-QUAN-PHA-CACH',
        'friction',
        'ZBZQ-DUNG-THAN',
        'Chính Quan gặp Thương Quan thiếu Ấn',
        `Nguyệt lệnh Chính Quan (${main.stemVi} tại ${mo.branchVi}) gặp Thương Quan lộ can mà thiếu Ấn tinh hóa giải; trong công việc dễ phát sinh ma sát với quy trình, cấp trên hoặc khuôn khổ hành chính.${dvMonthClashTail}`,
        baseFlip,
        `${baseAnchor} gặp Thương Quan lộ can thiếu Ấn`,
      );
    }
    if (!quanBound && hasGod('Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn') && !hasGod('Thương Quan', 'Thất Sát')) {
      const support = exposed
        .filter((p) => ['Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn'].includes(p.tenGodStemVi))
        .map((p) => `${p.tenGodStemVi} (${p.stemVi})`)
        .join(', ');
      return make(
        'ZBZQ-NGHE-CHINH-QUAN-THANH-CACH',
        'steady',
        'ZBZQ-DUNG-THAN',
        'Chính Quan thành cách có Tài/Ấn trợ hộ',
        `Nguyệt lệnh Chính Quan (${main.stemVi} tại ${mo.branchVi}) có ${support} trợ hộ, sạch Thương Quan lẫn Thất Sát và chi tháng yên ổn — đường nghề thiên về trật tự, uy tín quản trị và thăng tiến bền theo hệ thống.${dvMonthClashTail}`,
        baseFlip,
        `${baseAnchor} có ${support} trợ hộ`,
      );
    }
  }

  // Chính Ấn / Thiên Ấn
  if (god === 'Chính Ấn' || god === 'Thiên Ấn') {
    if (strengthClass === 'THAN_NHUOC' && hasGod('Chính Tài', 'Thiên Tài') && !hasGod('Tỷ Kiên', 'Kiếp Tài')) {
      return make(
        'ZBZQ-NGHE-AN-KHINH-PHUNG-TAI',
        'friction',
        'ZBZQ-DUNG-THAN',
        'Ấn khinh phùng Tài thiếu Tỷ/Kiếp',
        `Nguyệt lệnh ${god} (${main.stemVi} tại ${mo.branchVi}) trên nền Thân Nhược lại gặp Tài tinh lộ can phá Ấn mà thiếu Tỷ/Kiếp cứu ứng; nền nâng đỡ chuyên môn dễ bị phân tán bởi áp lực lợi ích ngắn hạn.${dvMonthClashTail}`,
        baseFlip,
        `${baseAnchor} thế Thân Nhược gặp Tài lộ thiếu Tỷ/Kiếp`,
        ['bazi:strength'],
      );
    }
    if (hasGod('Chính Quan') && !hasGod('Chính Tài', 'Thiên Tài', 'Thất Sát')) {
      return make(
        'ZBZQ-NGHE-QUAN-AN-TUONG-SINH',
        'steady',
        'ZBZQ-DUNG-THAN',
        'Quan–Ấn tương sinh thành cách',
        `Nguyệt lệnh ${god} (${main.stemVi} tại ${mo.branchVi}) phối Chính Quan lộ can (Quan–Ấn tương sinh), sạch Tài phá Ấn lẫn Thất Sát — đường nghề có chiều sâu học thuật, trật tự rõ và dễ được trọng dụng bền vững.${dvMonthClashTail}`,
        baseFlip,
        `${baseAnchor} phối Chính Quan lộ can`,
      );
    }
  }

  // Chính Tài / Thiên Tài
  if (god === 'Chính Tài' || god === 'Thiên Tài') {
    if (hasGod('Thất Sát') && !hasGod('Thực Thần')) {
      return make(
        'ZBZQ-NGHE-TAI-THAU-THAT-SAT',
        'friction',
        'ZBZQ-LUAN-TAI',
        'Tài thấu Thất Sát thiếu Thực Thần chế',
        `Nguyệt lệnh ${god} (${main.stemVi} tại ${mo.branchVi}) lộ Thất Sát thiếu Thực Thần chế phục; công việc dễ chịu sức ép cạnh tranh gay gắt và trách nhiệm nặng vượt biên độ an toàn.${dvMonthClashTail}`,
        baseFlip,
        `${baseAnchor} lộ Thất Sát thiếu Thực Thần chế`,
      );
    }
    const quanClean = hasGod('Chính Quan') && !hasGod('Thương Quan');
    const thucClean = hasGod('Thực Thần') && !hasGod('Kiếp Tài');
    if (knownStrength && strengthClass !== 'THAN_NHUOC' && !hasGod('Thất Sát') && (quanClean || thucClean)) {
      const mode = quanClean ? 'Tài vượng sinh Quan' : 'Tài phùng Thực sinh';
      return make(
        'ZBZQ-NGHE-TAI-THANH-CACH',
        'steady',
        'ZBZQ-LUAN-TAI',
        `Nguyệt lệnh Tài đủ thế ${mode}`,
        `Nguyệt lệnh ${god} (${main.stemVi} tại ${mo.branchVi}) lập thành thế ${mode} trên nền ${strengthLabelVi}, sạch Thất Sát — đường nghề hợp hướng thực tế, thương mại hoặc quản trị nguồn lực có điểm tựa vững.${dvMonthClashTail}`,
        baseFlip,
        `${baseAnchor} đủ thế ${mode}`,
      );
    }
  }

  // Thực Thần
  if (god === 'Thực Thần') {
    if (hasGod('Thiên Ấn') && !hasGod('Chính Tài', 'Thiên Tài')) {
      return make(
        'ZBZQ-NGHE-THUC-THAN-PHUNG-KIEU',
        'friction',
        'ZBZQ-DUNG-THAN',
        'Thực Thần phùng Kiêu thiếu Tài',
        `Nguyệt lệnh Thực Thần (${main.stemVi} tại ${mo.branchVi}) gặp Thiên Ấn lộ can đoạt Thực mà thiếu Tài chế hóa; nhịp sáng tạo và tiến độ công việc dễ bị cản trở hoặc đứt quãng giữa chừng.${dvMonthClashTail}`,
        baseFlip,
        `${baseAnchor} gặp Thiên Ấn lộ can thiếu Tài`,
      );
    }
    if (knownStrength && strengthClass !== 'THAN_NHUOC' && hasGod('Chính Tài', 'Thiên Tài') && !hasGod('Thiên Ấn', 'Thất Sát')) {
      return make(
        'ZBZQ-NGHE-THUC-THAN-SINH-TAI',
        'steady',
        'ZBZQ-DUNG-THAN',
        'Thực Thần sinh Tài thành cách',
        `Nguyệt lệnh Thực Thần (${main.stemVi} tại ${mo.branchVi}) phối Tài lộ can, sạch Thiên Ấn lẫn Thất Sát — đường nghề thuận nhịp chuyển hóa tay nghề và chuyên môn sâu thành thành quả ổn định.${dvMonthClashTail}`,
        baseFlip,
        `${baseAnchor} phối Tài lộ can`,
      );
    }
  }

  // Thất Sát
  if (god === 'Thất Sát') {
    if (hasGod('Chính Tài', 'Thiên Tài') && !hasGod('Thực Thần', 'Chính Ấn', 'Thiên Ấn')) {
      return make(
        'ZBZQ-NGHE-THAT-SAT-VO-CHE',
        'friction',
        'ZBZQ-DUNG-THAN',
        'Thất Sát phùng Tài vô chế',
        `Nguyệt lệnh Thất Sát (${main.stemVi} tại ${mo.branchVi}) gặp Tài tinh lộ can mà thiếu Thực Thần hay Ấn chế hóa; môi trường nghề nghiệp nhiều sức ép, đòi hỏi kỷ luật kiểm soát rủi ro chặt chẽ.${dvMonthClashTail}`,
        baseFlip,
        `${baseAnchor} gặp Tài lộ vô chế`,
      );
    }
    const isThucCheSat =
      knownStrength &&
      strengthClass !== 'THAN_NHUOC' &&
      hasGod('Thực Thần') &&
      !hasGod('Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn');
    const isSatAn =
      knownStrength &&
      strengthClass !== 'THAN_VUONG' &&
      hasGod('Chính Ấn', 'Thiên Ấn') &&
      !hasGod('Chính Tài', 'Thiên Tài');
    if (isThucCheSat || isSatAn) {
      const mode = isThucCheSat ? 'Thực Thần chế Sát' : 'Sát Ấn tương sinh';
      return make(
        'ZBZQ-NGHE-THAT-SAT-CO-CHE',
        'steady',
        'ZBZQ-DUNG-THAN',
        `Thất Sát thành cách (${mode})`,
        `Nguyệt lệnh Thất Sát (${main.stemVi} tại ${mo.branchVi}) có thế ${mode} rõ ràng — đường nghề nổi bật ở khả năng xử lý việc khó, giữ bản lĩnh dưới áp lực và xây dựng uy quyền thực chiến.${dvMonthClashTail}`,
        baseFlip,
        `${baseAnchor} có thế ${mode}`,
      );
    }
  }

  // Thương Quan (aligned with evaluateBaziSelf Prio 16-17, preserves Kim-Thủy Thương Quan!)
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
          ? 'Thương Quan kiến Chính Quan thiếu Ấn cứu ứng'
          : 'Thương Quan sinh Tài đới Sát trên nền Thân Nhược thiếu Ấn';
      return make(
        'ZBZQ-NGHE-THUONG-QUAN-PHA-CACH',
        'friction',
        'ZBZQ-THUONG-QUAN',
        `Cách Thương Quan phá cách (${detailVi})`,
        `Nguyệt lệnh Thương Quan (${main.stemVi} tại ${mo.branchVi}) gặp thế ${detailVi}; trong sự nghiệp dễ cọ xát với khuôn khổ cũ hoặc chịu sức ép đa chiều nếu ôm đồm quá sức gánh.${dvMonthClashTail}`,
        baseFlip,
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
      const mode = isThuongSinhTai ? 'Thương Quan sinh Tài' : 'Thương Quan bội Ấn';
      return make(
        'ZBZQ-NGHE-THUONG-QUAN-THANH-CACH',
        'steady',
        'ZBZQ-THUONG-QUAN',
        `Cách Thương Quan thành cách (${mode})`,
        `Nguyệt lệnh Thương Quan (${main.stemVi} tại ${mo.branchVi}) lập thành thế ${mode} có căn khí vững — đường nghề phát huy mạnh tư duy độc lập, kỹ năng sáng tạo hoặc học thuật có chuẩn mực.${dvMonthClashTail}`,
        baseFlip,
        `${baseAnchor}, ${mode}`,
      );
    }
  }

  // Dương Nhận (Yang DM)
  if ((god === 'Tỷ Kiên' || god === 'Kiếp Tài') && YANG_BLADE[dmStem] === mo.branchVi) {
    const hasAnyQuanSat =
      hasGod('Chính Quan', 'Thất Sát') ||
      hasHiddenGodInPillars(bazi.pillars, dmStem, ['Chính Quan', 'Thất Sát']);
    if (!hasAnyQuanSat) {
      return make(
        'ZBZQ-NGHE-DUONG-NHAN-VO-CHE',
        'friction',
        'ZBZQ-KIEN-LOC-DUONG-NHAN',
        'Dương Nhận vô Quan Sát chế phục',
        `Nguyệt lệnh Dương Nhận (${mo.branchVi}) thiếu Chính Quan lẫn Thất Sát chế phục; trong công việc cần đặc biệt giữ kỷ luật phối hợp và tránh quyết định nóng vội gây đối đầu.${dvMonthClashTail}`,
        baseFlip,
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
        'ZBZQ-NGHE-DUONG-NHAN-THANH-CACH',
        'steady',
        'ZBZQ-KIEN-LOC-DUONG-NHAN',
        'Dương Nhận giá Sát/Quan phối Tài Ấn',
        `Nguyệt lệnh Dương Nhận (${mo.branchVi}) có Quan/Sát lộ can phối Tài/Ấn trợ hộ và sạch Thương Quan — đường nghề hợp các vị trí đòi hỏi bản lĩnh điều hành, quyết đoán và kỷ luật rõ ràng.${dvMonthClashTail}`,
        baseFlip,
        `${baseAnchor}, Dương Nhận phối Quan/Sát`,
      );
    }
  }

  // Kiến Lộc / Nguyệt Kiếp (unified with evaluateBaziSelf Prio 20-21 — fixes Chart 2!)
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
        'ZBZQ-NGHE-LOC-KIEP-PHA-CACH',
        'friction',
        'ZBZQ-KIEN-LOC-DUONG-NHAN',
        `Kiến Lộc / Nguyệt Kiếp phá cách (${detailVi})`,
        `Nguyệt lệnh Kiến Lộc / Nguyệt Kiếp tại ${mo.branchVi} chọn dụng thần ngoài nguyệt lệnh nhưng gặp thế phá cách (${detailVi}); đường nghề dễ gặp trở ngại phân quyền hoặc xung đột hướng đi.${dvMonthClashTail}`,
        baseFlip,
        `${baseAnchor}, ${detailVi}`,
      );
    }
    if (
      (hasGod('Chính Quan') && hasGod('Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn') && !hasGod('Thương Quan', 'Thất Sát')) ||
      (hasGod('Chính Tài', 'Thiên Tài') && hasTaiRoot && hasGod('Thực Thần', 'Thương Quan') && !hasGod('Chính Quan', 'Thất Sát')) ||
      (hasGod('Thất Sát') && hasGod('Thực Thần', 'Thương Quan') && !hasGod('Chính Tài', 'Thiên Tài'))
    ) {
      const modeVi = hasGod('Chính Quan')
        ? 'thấu Chính Quan phối Tài/Ấn'
        : hasGod('Chính Tài', 'Thiên Tài')
          ? 'thấu Tài phối Thực/Thương hóa Kiếp'
          : 'thấu Thất Sát gặp Thực/Thương chế phục';
      return make(
        'ZBZQ-NGHE-LOC-KIEP-THANH-CACH',
        'steady',
        'ZBZQ-KIEN-LOC-DUONG-NHAN',
        `Kiến Lộc / Nguyệt Kiếp thành cách (${modeVi})`,
        `Nguyệt lệnh Kiến Lộc tại ${mo.branchVi} (chi tháng đồng khí bản mệnh) chọn dụng thần phối ngoài nguyệt lệnh thành cách (${modeVi}) trên nền chi tháng yên ổn — đường nghề thiên về tự lập vững vàng, có kỷ luật tổ chức và lộ trình khẳng định vị thế rõ ràng.${dvMonthClashTail}`,
        baseFlip,
        `${baseAnchor}, ${modeVi}`,
      );
    }
  }

  return make(
    undefined,
    'undetermined',
    'ZBZQ-DUNG-THAN',
    'Cách cục nghề nghiệp Bát Tự pha trộn',
    `Trụ tháng ${mo.stemVi} ${mo.branchVi} (${main.stemVi} · ${god}) trên nền ${strengthLabelVi} mang sắc thái pha trộn giữa nhiều thập thần hỗ trợ và cạnh tranh, chưa nghiêng hẳn về một nhánh thành cách hay phá cách cực đoan.${dvMonthClashTail}`,
    baseFlip,
    baseAnchor,
  );
}

// ===========================================================================
// 3. TÀI–ĐIỀN (`tai-dien`) — 15 Priority-Ordered ZBZQ Rules
// ===========================================================================

export function evaluateBaziWealth(
  bazi: ZbzqBaziInput,
  pillarFactIds: readonly string[] = [],
  interactionFactIds: readonly string[] = [],
): ZbzqTopicEval {
  const defaultSourceId = 'ZBZQ-LUAN-TAI';
  let depthTail = '';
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
    summaryVi: depthTail ? `${summaryVi} ${depthTail}` : summaryVi,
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
      'Bát Tự chưa đủ bốn trụ hợp lệ để xét nguồn sinh Tài, sức gánh Tài và độ bền tích lũy.',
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
  const dmEl = normalizeElementVi(bazi.dayMasterElement) ?? STEM_ELEMENT[dmStem];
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
      'Trụ tháng thiếu tàng can chính nên chưa đủ căn cứ xét nguồn sinh Tài và sức gánh Tài.',
      'Cần đủ bốn trụ hợp lệ và bảng tàng can đầy đủ.',
      `trụ tháng ${mo.stemVi} ${mo.branchVi} thiếu tàng can chính`,
    );
  }

  depthTail = resolveZbzqDepthTail(bazi, 'tai-dien');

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

  const baseAnchor = `nhật chủ ${dmStem} · ${strengthLabelVi}, trụ tháng ${mo.stemVi} ${mo.branchVi} · ${god}`;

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
      `Trụ tháng ${mo.stemVi} ${mo.branchVi} mang yếu tố Tài tinh hoặc Tài khố nhưng đồng thời chịu tương tác hai chiều (${interactionDetail}); dòng tiền có nhịp vào ra đan xen và phụ thuộc rõ vào thời vận giữ của.`,
      'Nếu không còn tương tác xung xen hợp hoặc bán tam hình chạm chi tháng, hướng nhận định sẽ tách rõ hơn.',
      `${baseAnchor}, ${interactionDetail}`,
      interactionFactIds,
    );
  }

  // Prio 3: Earth DM, Month Thìn with exposed Water Tài + Tuất clash stirs Kiếp Tài
  const hasTuatHopProtection = hasBranch('Mão') || (hasBranch('Dần') && hasBranch('Ngọ'));
  if (
    dmEl === 'Thổ' &&
    mo.branchVi === 'Thìn' &&
    hasTaiExposed &&
    mh.definiteHarm &&
    !mh.hasHop &&
    !hasTuatHopProtection &&
    hasBranch('Tuất')
  ) {
    return make(
      'ZBZQ-TAI-DIEN-MO-KHO-THUY-XUNG-KIEP',
      'friction',
      'ZBZQ-TAP-KHI-MO-KHO',
      'Tài khố Thủy tháng Thìn bị Tuất xung động Kiếp Tài',
      `Nhật chủ Thổ ${dmStem} sinh tháng Thìn lộ Tài Thủy nhưng gặp lục xung Thìn–Tuất không có hợp giải; theo phép luận mộ khố của Tử Bình Chân Thuyên, xung tứ mộ ở thế này làm động Thổ Kiếp Tài chứ không 'mở kho phát tài', dễ gây hao tán nếu thiếu kỷ luật giữ quỹ.`,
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
      `Nguyệt lệnh ${god} tại chi tháng ${mo.branchVi} là gốc nguồn tài nhưng gặp ${mh.harmLabels[0]} không có lục hợp hay tam hợp giải trừ; dòng thu–chi và nền tích lũy dễ dao động mạnh theo biến động bên ngoài.`,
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
      `Tài tinh đi cùng Thất Sát lộ can mà thiếu Thực Thần chế phục; thế Tài sinh Sát dễ biến tham vọng tài chính thành áp lực và gánh nặng rủi ro nếu dùng đòn bẩy quá đà hoặc thiếu lớp phòng vệ.`,
      'Nếu trụ giờ có Thực Thần lộ chế Sát sinh Tài, hoặc có thế hợp Sát tồn Tài, hướng bất lợi này sẽ đổi.',
      `${baseAnchor}, Tài hội Thất Sát thiếu Thực chế`,
    );
  }

  // Prio 6: Adjacent Year–Month Chính Tài bound away by Tỷ Kiên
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
      `Chính Tài lộ ở trụ ${taiRole} bị Tỷ Kiên ở trụ ${tyRole} đứng kề hợp khứ (${stemPairVi}) trong khi thiếu Chính Quan hộ Tài; nguồn lợi dễ phải chia sẻ hoặc gặp cạnh tranh trực tiếp khi hùn hạp.`,
      'Nếu giữa Tài và Tỷ Kiên có can ngăn cách, hoặc có Chính Quan chế Tỷ hộ Tài, nhận định này sẽ đổi.',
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
      `Tài tinh lộ trên thiên can (${exposedTaiVi}) nhưng gặp thế Tỷ/Kiếp vượng mà thiếu Thực/Thương hóa giải hay Chính Quan bảo hộ; nguồn tiền dễ bị phân tán, khó tụ nếu thiếu cơ chế tách bạch quỹ tích lũy.`,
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
      `Nhật chủ ${dmStem} ở thế Thân Nhược nhưng Tài tinh chiếm trọng lượng lớn mà thiếu Ấn hoặc Tỷ/Kiếp trợ thân hợp vị; việc dàn trải quá nhiều hạng mục tài chính cùng lúc dễ làm quá tải sức gánh và hụt nhịp tích lũy.`,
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
      `Nhật chủ ${dmStem} (${strengthLabelVi}) với nguyệt lệnh ${god} tại ${mo.branchVi} có Tài thông căn và Chính Quan lộ can bảo hộ (Tài vượng sinh Quan), sạch Thương Quan lẫn Thất Sát — tài chính có trật tự, thuận giữ nền tích lũy theo kỷ luật.`,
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
      `Nhật chủ ${dmStem} (${strengthLabelVi}) với trụ tháng ${mo.stemVi} ${mo.branchVi} hình thành mạch ${modeVi} có Tài thông căn trong chi, sạch Kiêu/Sát và chi tháng yên ổn — thuận tạo nguồn thu bền từ tay nghề, chuyên môn hoặc thành quả cụ thể.`,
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
      `Nguyệt lệnh ${god} tại ${mo.branchVi} có Thực/Thương lộ can làm cầu hóa Kiếp sinh Tài (${exposedTaiVi}) và Tài đã thông căn — sức chủ động và tinh thần cạnh tranh được chuyển hóa thành động lực tự gây dựng tài sản.`,
      'Nếu thiếu Thực/Thương hóa giải hoặc Tài mất căn trong địa chi, thế này đảo ngay sang Tỷ Kiếp đoạt Tài.',
      `${baseAnchor}, Thực/Thương hóa Kiếp sinh Tài`,
    );
  }

  // Prio 11b: Kiến Lộc / Nguyệt Kiếp dụng Chính Quan phối Ấn hộ Tài (Tài tàng hữu căn) — unifies Chart 2!
  if (
    (god === 'Tỷ Kiên' || god === 'Kiếp Tài') &&
    YANG_BLADE[dmStem] !== mo.branchVi &&
    knownStrength &&
    strengthClass !== 'THAN_NHUOC' &&
    hasGod('Chính Quan') &&
    hasGod('Chính Ấn', 'Thiên Ấn') &&
    hasTaiRoot &&
    !hasGod('Thương Quan', 'Thất Sát') &&
    !(mh.definiteHarm && !mh.hasHop)
  ) {
    const hiddenTaiLocs = collectHiddenGodLocations(bazi.pillars, dmStem, ['Chính Tài', 'Thiên Tài']);
    const taiLocDetail = hiddenTaiLocs.length > 0 ? ` (${hiddenTaiLocs.slice(0, 2).join(', ')})` : '';
    return make(
      'ZBZQ-TAI-DIEN-LOC-KIEP-DUNG-QUAN',
      'steady',
      'ZBZQ-KIEN-LOC-DUONG-NHAN',
      'Kiến Lộc thấu Chính Quan hộ Tài có căn',
      `Nguyệt lệnh Kiến Lộc tại ${mo.branchVi} có Chính Quan lộ can chế ước Tỷ/Kiếp kèm Ấn tinh bảo hộ, đồng thời Tài tinh tàng sẵn căn khí trong địa chi${taiLocDetail} — nền tài chính thiên về tích lũy bền theo kỷ luật nghề nghiệp và cấu trúc quản trị chặt chẽ.`,
      'Nếu Chính Quan bị Thương Quan phá, lộ Thất Sát hỗn cục hoặc chi tháng gặp hình/xung vô giải, thế giữ của ổn định này sẽ đổi.',
      `${baseAnchor}, Kiến Lộc thấu Quan hộ Tài`,
    );
  }

  // Prio 12: Tài khố thấu thanh (includes Mộc-DM pure Earth tomb clash exemption!)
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
      `Nhật chủ ${dmStem} (${strengthLabelVi}) với chi tháng tứ mộ ${mo.branchVi} có Tài tàng trong mộ khố thấu lộ thanh thuần lên thiên can, sạch Thất Sát lẫn Tỷ Kiếp đoạt Tài — nguồn tích lũy đã khai mở rõ ràng mà không lệ thuộc thuyết phải hình xung mới phát.`,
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
      `Chi tháng tứ mộ ${mo.branchVi} tàng Tài phi-Thổ kèm tương tác xung tứ mộ; Tử Bình Chân Thuyên bác bỏ quan niệm dân gian 'xung mộ tất phát' vì xung tứ mộ chỉ làm động Thổ, nên dòng tích lũy cần nhìn thêm vận trình mới định rõ tăng giảm.`,
      'Nếu Tài trong tứ mộ thấu can thanh thuần và chi tháng không bị xung phá, nhận định có thể chuyển sang hướng thuận.',
      `${baseAnchor}, xung tứ mộ tàng Tài phi-Thổ`,
      interactionFactIds,
    );
  }

  // Prio 14: Honest neutral synthesis (crisp, non-boilerplate)
  return make(
    'ZBZQ-TAI-DIEN-CHUA-CHOT',
    'undetermined',
    'ZBZQ-LUAN-TAI',
    'Cấu trúc Tài–Điền Bát Tự cân bằng pha trộn',
    `Nhật chủ ${dmStem} (${strengthLabelVi}) với trụ tháng ${mo.stemVi} ${mo.branchVi} (${god}) không rơi vào thế tụ Tài đột biến hay Tỷ Kiếp đoạt Tài cực đoan; khả năng tích lũy nghiêng về nhịp đều tay và phụ thuộc rõ vào thời vận dẫn khí.`,
    'Nếu giờ sinh bổ sung Tài thông căn, Thực/Thương sinh Tài, Chính Quan hộ Tài hoặc yếu tố Tỷ Kiếp/Thất Sát phá cục, nhận định Bát Tự sẽ cập nhật theo.',
    baseAnchor,
  );
}

// ===========================================================================
// 4. PHU THÊ (`phu-the`) — Exact Classical Branch-Pair & Spouse-Palace Evaluator
// (ZERO false `Tỵ` vs `Mão` claims — verifies exact pair relations!)
// ===========================================================================

export function evaluateBaziPhuThe(
  bazi: ZbzqBaziInput,
  pillarFactIds: readonly string[] = [],
  interactionFactIds: readonly string[] = [],
): ZbzqTopicEval {
  const defaultSourceId = 'ZBZQ-LUAN-THE-TU';
  const dayMonthFacts = pillarFactIds.filter((id) => id.includes(':month') || id.includes(':day') || id.includes(':hour'));
  let depthTail = '';
  const make = (
    ruleId: string | undefined,
    direction: IndependentDirection,
    term: string,
    summaryVi: string,
    anchorVi: string,
    extraFactIds: readonly string[] = [],
  ): ZbzqTopicEval => ({
    ...(ruleId ? { ruleId } : {}),
    direction,
    sourceId: defaultSourceId,
    sourceVi: SOURCE_LABELS[defaultSourceId]!,
    term,
    summaryVi: depthTail ? `${summaryVi} ${depthTail}` : summaryVi,
    flipVi:
      'Nếu chi ngày có hội hợp hóa giải xung/hình, hoặc tương quan giữa chi ngày và dụng thần nguyệt lệnh thay đổi theo giờ sinh, hướng nhận định phối ngẫu sẽ đổi.',
    anchorVi,
    conditionVi: term,
    factIds: [...new Set([...dayMonthFacts, ...extraFactIds])],
  });

  if (!hasValidFourPillars(bazi)) {
    return make(
      undefined,
      'undetermined',
      'Thiếu dữ kiện bốn trụ',
      'Bát Tự chưa đủ bốn trụ hợp lệ để xét cung phối ngẫu tại chi ngày và tương quan với nguyệt lệnh.',
      'chưa đủ bốn trụ hợp lệ',
    );
  }

  depthTail = resolveZbzqDepthTail(bazi, 'phu-the');

  const [yr, mo, dy, hr] = bazi.pillars as readonly [
    ZbzqPillarInput,
    ZbzqPillarInput,
    ZbzqPillarInput,
    ZbzqPillarInput,
  ];
  const dmStem = bazi.dayMasterStemVi || dy.stemVi;
  const dh = analyzeExactPillarBranchHits(bazi.pillars, 2);
  const mh = analyzeExactPillarBranchHits(bazi.pillars, 1);

  // 1. Direct unresolved clash/hình on Day Branch (cung phối ngẫu)
  if (dh.definiteHarm && !dh.hasHop) {
    return make(
      'ZBZQ-PT-TOA-HA-HINH-XUNG',
      'friction',
      'Chi ngày tọa hạ hình xung',
      `Cung phối ngẫu tại chi ngày ${dy.branchVi} gặp ${dh.harmLabels[0]} mà không có lục hợp hay tam hợp hóa giải; theo phép luận thê tử của Tử Bình Chân Thuyên, chi ngày bị xung hình trực tiếp dễ làm nảy sinh va chạm nhịp sống chung cần kiên nhẫn dung hòa.`,
      `chi ngày ${dy.branchVi} gặp ${dh.harmLabels[0]}`,
      interactionFactIds.slice(0, 4),
    );
  }

  // 2. Mixed/complex interactions: ALWAYS name ONLY exact verified classical pairs (grouped cleanly by partner pillar; NEVER conflate unrelated Day & Month branches!)
  if ((dh.definiteHarm && dh.hasHop) || dh.partialTamHinh || dh.hasHaiOrPha || mh.definiteHarm || mh.partialTamHinh) {
    const roles = ['năm', 'tháng', 'ngày', 'giờ'] as const;
    const dayDetailParts: string[] = [];
    let dayHasLucHai = false;
    let dayHasLucPha = false;
    if (dh.hasFullTamHop) {
      dayDetailParts.push(dh.fullTamHopLabels[0]!);
    }
    if (dh.hasFullTamHoi) {
      dayDetailParts.push(dh.fullTamHoiLabels[0]!);
    }
    for (let i = 0; i < bazi.pillars.length; i++) {
      if (i === 2) continue;
      const other = bazi.pillars[i]!.branchVi;
      const rel = describeExactBranchPairRelation(dy.branchVi, other);
      if (!rel.hasAnyInteraction) continue;
      const kinds: string[] = [];
      if (rel.lucXung) kinds.push('lục xung');
      if (rel.tuongHinhTyMao) kinds.push('tương hình');
      if (rel.tuHinh) kinds.push('tự hình');
      if (rel.lucHop) kinds.push('lục hợp');
      if (rel.banTamHopElement && !dh.hasFullTamHop) kinds.push(`bán tam hợp ${rel.banTamHopElement}`);
      if (rel.lucHai) {
        dayHasLucHai = true;
        kinds.push('lục hại');
      }
      if (rel.lucPha) {
        dayHasLucPha = true;
        kinds.push('lục phá');
      }
      if (rel.banTamHinh) kinds.push('bán hình');
      if (kinds.length > 0) {
        const kindLabel =
          kinds.length === 1
            ? kinds[0]!
            : `${kinds[0]} kèm ${kinds.slice(1).join(' và ')}`;
        dayDetailParts.push(`${kindLabel} ${dy.branchVi}–${other} (chi ngày–chi ${roles[i]})`);
      }
    }

    const monthSeparateParts: string[] = [];
    if (mh.definiteHarm && mh.harmLabels[0] && !mh.harmLabels[0].includes('chi ngày')) {
      monthSeparateParts.push(mh.harmLabels[0]);
    } else if (mh.partialTamHinh && mh.partialHinhLabels[0] && !mh.partialHinhLabels[0].includes('chi ngày')) {
      monthSeparateParts.push(mh.partialHinhLabels[0]);
    }

    const clauses: string[] = [];
    if (dayDetailParts.length > 0) {
      clauses.push(
        `Cung phối ngẫu ở chi ngày ${dy.branchVi} mang các tương tác ${dayDetailParts.slice(0, 3).join('; ')}`,
      );
    } else {
      clauses.push(`Cung phối ngẫu ở chi ngày ${dy.branchVi} yên ổn, không bị xung phá trực tiếp`);
    }
    if (monthSeparateParts.length > 0) {
      clauses.push(`trong khi trụ tháng ${mo.stemVi} ${mo.branchVi} riêng có ${monthSeparateParts[0]}`);
    }

    const haiPhaLabelVi =
      dayHasLucHai && dayHasLucPha
        ? 'lục hại và lục phá'
        : dayHasLucHai
          ? 'lục hại'
          : dayHasLucPha
            ? 'lục phá'
            : 'xung hình đan xen';

    const closingNote = dh.hasFullTamHop
      ? dayHasLucHai || dayHasLucPha
        ? `Thế tam hợp tại chi ngày ${dy.branchVi} tạo lực gắn kết sẵn có, nhưng điểm ${haiPhaLabelVi} nhắc giữ ranh giới tinh tế để tránh va chạm từ bên ngoài.`
        : `Thế tam hợp tại chi ngày ${dy.branchVi} tạo lực gắn kết sẵn có, nhưng các tương tác xung hình đan xen nhắc giữ ranh giới tinh tế để tránh va chạm từ bên ngoài.`
      : dh.definiteHarm && dh.hasHop
        ? `Vì có lực hợp kìm giảm thế xung tại chi ngày ${dy.branchVi} nên nhịp tình cảm vừa có sức hút vừa dễ dao động khi áp lực bên ngoài tăng cao.`
        : dh.hasHop && dh.partialTamHinh
          ? `Trên nền chi ngày ${dy.branchVi}, lực hợp đi kèm bán hình khiến hai người dễ đồng hành sâu nhưng cần thẳng thắn tháo gỡ khác biệt trước khi tích tụ căng thẳng.`
          : dh.hasHop && (dayHasLucHai || dayHasLucPha) && monthSeparateParts.length > 0
            ? `Chi ngày ${dy.branchVi} vừa có lực hợp nâng đỡ vừa chịu ${haiPhaLabelVi} bên cạnh biến động ở trụ tháng ${mo.branchVi}, nên sự bền chặt phụ thuộc vào thỏa thuận rành mạch thay vì dồn nén.`
            : dh.hasHop && (dayHasLucHai || dayHasLucPha)
              ? `Chi ngày ${dy.branchVi} mang thế vừa hợp vừa ${haiPhaLabelVi}: sợi dây gắn bó sẵn có nhưng khác biệt nếp sống nhỏ cần được trao đổi sớm để giữ ấm lâu dài.`
              : dayHasLucHai || dayHasLucPha
                ? `Chi ngày ${dy.branchVi} ghi nhận điểm ${haiPhaLabelVi}: không tạo xung đột trực diện gay gắt nhưng dễ nảy sinh cọ xát âm ỉ từ khác biệt nếp sống, nên trao đổi sớm thay vì giữ trong lòng.`
                : `Tác động nằm ở tầng nền tảng bên ngoài nhiều hơn là xung trực diện vào chi ngày ${dy.branchVi}, nên ổn định tình cảm phụ thuộc chủ yếu vào nhịp chung sống.`;

    const flattenAnchorParens = (s: string) => s.replace(/\s*\(([^)]+)\)/g, ' · $1');
    const anchorBits = [...dayDetailParts.slice(0, 2), ...monthSeparateParts.slice(0, 1)].map(flattenAnchorParens);
    return make(
      undefined,
      'undetermined',
      'Tương tác địa chi phối ngẫu đan xen',
      `${clauses.join(', ')}. ${closingNote}`,
      anchorBits.length > 0 ? anchorBits.join('; ') : `chi ngày ${dy.branchVi}`,
      interactionFactIds.slice(0, 4),
    );
  }

  const moMain = getHiddenStems(mo, dmStem)[0];
  const dyMain = getHiddenStems(dy, dmStem)[0];
  const exposed = [yr, mo, hr];
  const exposedGods = exposed.map((p) => p.tenGodStemVi);
  const hasGod = (...gods: string[]) => exposedGods.some((g) => gods.includes(g));
  const moGod = moMain?.tenGodVi;
  const dyGod = dyMain?.tenGodVi;

  if (!moGod || !dyGod) {
    return make(
      undefined,
      'undetermined',
      'Thiếu tàng can chính chi ngày hoặc chi tháng',
      `Thiếu dữ kiện tàng can chính tại chi tháng ${mo.branchVi} hoặc chi ngày ${dy.branchVi} để xét tương quan cung phối ngẫu với nguyệt lệnh.`,
      `chi ngày ${dy.branchVi} và trụ tháng ${mo.stemVi} ${mo.branchVi}`,
    );
  }

  const pairAnchor = `chi ngày ${dy.branchVi} · ${dyGod} phối nguyệt lệnh ${mo.branchVi} · ${moGod}`;
  const mainExposed = exposed.some((p) => p.stemVi === moMain.stemVi);
  const secExposed = getHiddenStems(mo, dmStem)
    .slice(1)
    .some((hs) => exposed.some((p) => p.stemVi === hs.stemVi));
  if (!mainExposed && secExposed) {
    return make(
      undefined,
      'undetermined',
      'Nguyệt lệnh biến hóa khi đối chiếu cung phối ngẫu',
      `Nguyệt lệnh ${mo.branchVi} biến hóa qua tàng can phụ thấu can trong khi chi ngày ${dy.branchVi} mang bản khí ${dyGod} yên ổn, nên tương quan phối ngẫu mang sắc thái linh hoạt theo từng giai đoạn vận trình.`,
      `${pairAnchor}, nguyệt lệnh biến hóa`,
    );
  }

  if ((moGod === 'Chính Tài' || moGod === 'Thiên Tài') && ['Thực Thần', 'Thương Quan', 'Chính Quan'].includes(dyGod) && !hasGod('Thất Sát')) {
    return make(
      'ZBZQ-PT-NGUYET-LENH-TUONG-TRO',
      'steady',
      'Cung phối ngẫu trợ dụng thần nguyệt lệnh',
      `Nguyệt lệnh ${moGod} tại ${mo.branchVi} gặp cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí ${dyGod} trợ sinh và bảo hộ dụng thần, lại sạch hình xung phá hại — theo Tử Bình Chân Thuyên, đây là thế tương trợ thuận nhịp trong đời sống chung.`,
      pairAnchor,
    );
  }

  if (moGod === 'Chính Quan' && ['Chính Tài', 'Thiên Tài', 'Chính Ấn', 'Thiên Ấn'].includes(dyGod) && !hasGod('Thương Quan', 'Thất Sát')) {
    return make(
      'ZBZQ-PT-NGUYET-LENH-TUONG-TRO',
      'steady',
      'Cung phối ngẫu trợ hộ Chính Quan nguyệt lệnh',
      `Nguyệt lệnh Chính Quan tại ${mo.branchVi} gặp cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí ${dyGod} trợ hộ, sạch Thương Quan và không hình xung phá hại — nghiêng về nền tảng đồng hành vững vàng và tôn trọng trật tự chung.`,
      pairAnchor,
    );
  }

  if ((moGod === 'Chính Ấn' || moGod === 'Thiên Ấn') && dyGod === 'Chính Quan' && !hasGod('Chính Tài', 'Thiên Tài')) {
    return make(
      'ZBZQ-PT-NGUYET-LENH-TUONG-TRO',
      'steady',
      'Cung phối ngẫu Quan–Ấn tương sinh',
      `Nguyệt lệnh ${moGod} tại ${mo.branchVi} gặp cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí Chính Quan tương sinh Ấn, sạch Tài phá Ấn và không hình xung phá hại — cung phối ngẫu đóng vai trò nâng đỡ rõ cho toàn cục.`,
      pairAnchor,
    );
  }

  if (moGod === 'Thất Sát' && ['Thực Thần', 'Thương Quan'].includes(dyGod) && !hasGod('Chính Tài', 'Thiên Tài')) {
    return make(
      'ZBZQ-PT-NGUYET-LENH-TUONG-TRO',
      'steady',
      'Cung phối ngẫu chế phục Thất Sát nguyệt lệnh',
      `Nguyệt lệnh Thất Sát tại ${mo.branchVi} gặp chi ngày ${dy.branchVi} mang bản khí ${dyGod} giúp chế phục Sát trên nền sạch hình xung phá hại — bạn đời dễ trở thành điểm tựa hóa giải áp lực ngoài xã hội.`,
      pairAnchor,
    );
  }

  if ((moGod === 'Chính Ấn' || moGod === 'Thiên Ấn') && ['Chính Tài', 'Thiên Tài'].includes(dyGod)) {
    return make(
      'ZBZQ-PT-NGUYET-LENH-TUONG-KHAC',
      'friction',
      'Chi ngày khắc dụng thần Ấn nguyệt lệnh',
      `Nguyệt lệnh ${moGod} tại ${mo.branchVi} nhưng cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí ${dyGod} tương khắc dụng thần Ấn — dễ nảy sinh lệch nhịp giữa nhu cầu thực tế và mong muốn bình yên nội tâm nếu thiếu thỏa thuận sớm.`,
      `${pairAnchor}, khắc dụng thần Ấn`,
    );
  }

  if (moGod === 'Chính Quan' && dyGod === 'Thương Quan') {
    return make(
      'ZBZQ-PT-NGUYET-LENH-TUONG-KHAC',
      'friction',
      'Chi ngày Thương Quan khắc Chính Quan',
      `Nguyệt lệnh Chính Quan tại ${mo.branchVi} nhưng cung phối ngẫu ở chi ngày ${dy.branchVi} mang bản khí Thương Quan tương khắc Chính Quan — điểm dễ phát sinh tranh luận thẳng thắn khi chung sống nếu thiếu nhún nhường đúng lúc.`,
      `${pairAnchor}, Thương Quan khắc Chính Quan`,
    );
  }

  return make(
    undefined,
    'undetermined',
    'Tương quan phối ngẫu trung hòa',
    `Nguyệt lệnh ${mo.branchVi} (${moGod}) và chi ngày ${dy.branchVi} (${dyGod}) yên ổn, không hình xung trực tiếp và không rơi vào thế tương khắc gắt — đời sống tình cảm nghiêng về nhịp bình ổn, phụ thuộc chủ yếu vào sự chăm chút hằng ngày.`,
    pairAnchor,
  );
}

// ===========================================================================
// 5. THEO NĂM (`theo-nam`) — Priority-Ordered ZBZQ Annual + Active Đại Vận Rules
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

function findBoundSoleDungThan(
  pattern: MonthPatternKey,
  exposed: readonly ZbzqPillarInput[],
  annualStem: string,
  phuUcKyElements: ReadonlySet<ElementVi>,
): string | null {
  const targetGroupsByPattern: Readonly<Record<MonthPatternKey, readonly (readonly string[])[]>> = {
    CHINH_QUAN: [['Chính Quan']],
    AN: [['Chính Quan'], ['Chính Ấn', 'Thiên Ấn']],
    TAI: [['Chính Tài', 'Thiên Tài']],
    THUC_THAN: [['Thực Thần']],
    THAT_SAT: [['Thất Sát']],
    THUONG_QUAN: [['Thương Quan']],
    DUONG_NHAN: [['Chính Quan', 'Thất Sát']],
    LOC_KIEP: [['Chính Quan', 'Thất Sát'], ['Chính Tài', 'Thiên Tài']],
    UNKNOWN: [],
  };
  // Strictly evaluate EXPOSED non-day Heavenly Stems ONLY (never hidden stems inside branches).
  for (const group of targetGroupsByPattern[pattern]) {
    const groupSet = new Set(group);
    const matches = exposed.filter((p) => groupSet.has(p.tenGodStemVi));
    if (matches.length !== 1) continue;
    const candidate = matches[0]!;
    if (!STEM_HOP.has(`${annualStem}-${candidate.stemVi}`)) continue;
    // Cross-check against Phù Ức Kỵ Thần: NEVER label a Kỵ Thần element as "can dụng thần"!
    const candidateEl = normalizeElementVi(candidate.stemElement) ?? STEM_ELEMENT[candidate.stemVi];
    if (candidateEl && phuUcKyElements.has(candidateEl)) continue;
    // Skip stems already bound (tranh hợp / hợp trói) by another natal exposed stem before Lưu Niên arrives.
    const alreadyBoundInNatal = exposed.some(
      (o) => o !== candidate && STEM_HOP.has(`${o.stemVi}-${candidate.stemVi}`),
    );
    if (alreadyBoundInNatal) continue;
    return `${candidate.stemVi} (${candidate.tenGodStemVi})`;
  }
  return null;
}

interface AnnualNatalInteractionDetails {
  readonly annualStemEl: ElementVi | undefined;
  readonly annualBranchEl: ElementVi | undefined;
  readonly annualMainHiddenStem: string;
  readonly stemIsKy: boolean;
  readonly branchIsKy: boolean;
  readonly bothKy: boolean;
  readonly stemIsDungOrHy: boolean;
  readonly branchIsDungOrHy: boolean;
  readonly harmClauses: readonly string[];
  readonly hopClauses: readonly string[];
  readonly hopFeedsKyClauses: readonly string[];
  readonly quanSatMixedNote: string | null;
}

/**
 * Computes exact classical Lưu Niên × Natal Four-Pillar interactions:
 * - Five-element alignment of annual stem & branch against Phù Ức (Dụng/Hỷ/Kỵ Thần)
 * - Exact branch relations across all 4 pillars (`lục xung`, `tự hình`, `tương hình`, `lục phá`, `lục hại`, `tam hợp`, `bán tam hợp`, `lục hợp`)
 * - `Quan–Sát hỗn tạp` alongside `Điều Hậu` when annual stem mixes Chính Quan and Thất Sát with an exposed natal stem
 */
function analyzeAnnualNatalDetails(
  bazi: ZbzqBaziInput,
  pillars: readonly [ZbzqPillarInput, ZbzqPillarInput, ZbzqPillarInput, ZbzqPillarInput],
  annualStem: string,
  annualBranch: string,
  annualStemGod: string,
  phuUcProfile: ResolvedPhuUcProfile,
): AnnualNatalInteractionDetails {
  const annualStemEl = STEM_ELEMENT[annualStem];
  const annualBranchEl = BRANCH_ELEMENT[annualBranch];
  const annualMainHiddenStem = HIDDEN_STEMS_BY_BRANCH[annualBranch]?.[0]?.stemVi ?? '';
  const kySet = new Set<ElementVi>(phuUcProfile.kyThanElementsVi);
  const favSet = new Set<ElementVi>(
    [phuUcProfile.dungThanElementVi, phuUcProfile.hyThanElementVi].filter((e): e is ElementVi => e !== null),
  );

  const stemIsKy = Boolean(annualStemEl && kySet.has(annualStemEl));
  const branchIsKy = Boolean(annualBranchEl && kySet.has(annualBranchEl));
  const bothKy = stemIsKy && branchIsKy;
  const stemIsDungOrHy = Boolean(annualStemEl && favSet.has(annualStemEl));
  const branchIsDungOrHy = Boolean(annualBranchEl && favSet.has(annualBranchEl));

  const roles = ['năm', 'tháng', 'ngày', 'giờ'] as const;
  const natalBranches = pillars.map((p) => p.branchVi);
  const withAnnualSet = new Set([...natalBranches, annualBranch]);
  const harmClauses: string[] = [];
  const hopClauses: string[] = [];
  const hopFeedsKyClauses: string[] = [];
  const coveredFullTamHopElements = new Set<ElementVi>();

  // Check full Tam Hợp completed by Lưu Niên with 2+ natal branches
  for (const grp of TAM_HOP_GROUPS) {
    if (grp.branches.includes(annualBranch) && grp.branches.every((b) => withAnnualSet.has(b))) {
      const natalCount = grp.branches.filter((b) => natalBranches.includes(b)).length;
      if (natalCount >= 2 && !natalBranches.includes(annualBranch)) {
        const clause = `hội đủ tam hợp ${grp.labelVi} cùng tứ trụ gốc`;
        hopClauses.push(clause);
        coveredFullTamHopElements.add(grp.elementVi);
        if (kySet.has(grp.elementVi)) hopFeedsKyClauses.push(clause);
      }
    }
  }

  for (let i = 0; i < pillars.length; i++) {
    const p = pillars[i]!;
    const role = roles[i]!;
    const rel = describeExactBranchPairRelation(annualBranch, p.branchVi);
    if (!rel.hasAnyInteraction) continue;
    const pillarLabel = `trụ ${role} ${p.stemVi} ${p.branchVi}`;
    if (rel.lucXung) {
      harmClauses.push(`lục xung ${annualBranch}–${p.branchVi} với ${pillarLabel}`);
    }
    if (rel.tuHinh) {
      harmClauses.push(`tự hình ${annualBranch}–${p.branchVi} với ${pillarLabel}`);
    }
    if (rel.tuongHinhTyMao) {
      harmClauses.push(`tương hình ${annualBranch}–${p.branchVi} với ${pillarLabel}`);
    }
    if (rel.lucPha) {
      harmClauses.push(`lục phá ${annualBranch}–${p.branchVi} với ${pillarLabel}`);
    }
    if (rel.lucHai) {
      harmClauses.push(`lục hại ${annualBranch}–${p.branchVi} với ${pillarLabel}`);
    }
    if (rel.lucHop) {
      hopClauses.push(`lục hợp ${annualBranch}–${p.branchVi} với ${pillarLabel}`);
    } else if (rel.banTamHopElement && !coveredFullTamHopElements.has(rel.banTamHopElement)) {
      const clause = `bán tam hợp ${rel.banTamHopElement} ${annualBranch}–${p.branchVi} với ${pillarLabel}`;
      hopClauses.push(clause);
      if (kySet.has(rel.banTamHopElement)) {
        hopFeedsKyClauses.push(clause);
      }
    }
  }

  // Detect Quan–Sát hỗn tạp with an exposed natal stem (+ Điều Hậu synergy if applicable)
  let quanSatMixedNote: string | null = null;
  if (annualStemGod === 'Chính Quan' || annualStemGod === 'Thất Sát') {
    const oppositeGod = annualStemGod === 'Chính Quan' ? 'Thất Sát' : 'Chính Quan';
    const exposedPairs: readonly [string, ZbzqPillarInput][] = [
      ['năm', pillars[0]],
      ['tháng', pillars[1]],
      ['giờ', pillars[3]],
    ];
    const oppHit = exposedPairs.find(([, p]) => p.tenGodStemVi === oppositeGod);
    if (oppHit) {
      const [oppRole, oppPillar] = oppHit;
      const dieuHauStems = Array.isArray(bazi.dieuHauGodsVi)
        ? bazi.dieuHauGodsVi.filter((s): s is string => typeof s === 'string' && stemIdx(s) >= 0)
        : [];
      const annualIsDieuHau = dieuHauStems.includes(annualStem);
      const dieuHauClause = annualIsDieuHau
        ? ` song song với vai trò Điều Hậu của ${annualStem} ${annualStemEl ?? ''}`.trimEnd()
        : '';
      quanSatMixedNote = `can năm ${annualStem} (${annualStemGod}) gặp ${oppPillar.stemVi} (${oppositeGod}) lộ ở trụ ${oppRole} tạo thế ${annualStem}–${oppPillar.stemVi} Quan–Sát hỗn tạp${dieuHauClause}`;
    }
  }

  return {
    annualStemEl,
    annualBranchEl,
    annualMainHiddenStem,
    stemIsKy,
    branchIsKy,
    bothKy,
    stemIsDungOrHy,
    branchIsDungOrHy,
    harmClauses,
    hopClauses,
    hopFeedsKyClauses,
    quanSatMixedNote,
  };
}

export function evaluateBaziAnnual(
  bazi: ZbzqBaziInput,
  targetYearFallback?: number,
  pillarFactIds: readonly string[] = [],
  interactionFactIds: readonly string[] = [],
): ZbzqTopicEval {
  const defaultSourceId = 'ZBZQ-HANH-VAN';
  let depthTail = '';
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
    summaryVi: depthTail ? `${summaryVi} ${depthTail}` : summaryVi,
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
      'Cần đủ bốn trụ hợp lệ (có giờ sinh) và can–chi năm mục tiêu (tính sau mốc Lập Xuân).',
      'chưa đủ dữ kiện lưu niên Bát Tự',
    );
  }

  depthTail = resolveZbzqDepthTail(bazi, 'theo-nam', { branchVi: annualBranch, stemVi: annualStem });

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

  const phuUcProfile = extractPhuUcProfile(bazi);
  const phuUcKyElements: ReadonlySet<ElementVi> = new Set(phuUcProfile.kyThanElementsVi);
  const annualDetails = analyzeAnnualNatalDetails(
    bazi,
    [yr, mo, dy, hr],
    annualStem,
    annualBranch,
    annualStemGod,
    phuUcProfile,
  );
  const activeDvForGuard = resolveActiveDaiVan(bazi, dmStem);
  const phucPhan = detectPhucNgamPhanNgam(
    [yr, mo, dy, hr],
    annualStem,
    annualBranch,
    activeDvForGuard
      ? {
          stemVi: activeDvForGuard.stemVi,
          branchVi: activeDvForGuard.branchVi,
          labelVi: `${activeDvForGuard.stemVi} ${activeDvForGuard.branchVi}`,
        }
      : undefined,
  );

  const patternKey = detectAnnualPatternKey(bazi, dmStem, mo, mh);
  const baseAnnualStemRole = classifyTenGodRoleForAnnual(patternKey, annualStemGod, strengthClass, hasGod);
  const baseAnnualBranchMainRole = classifyTenGodRoleForAnnual(patternKey, annualHiddenMain, strengthClass, hasGod);
  const annualBranchMainEl =
    STEM_ELEMENT[annualDetails.annualMainHiddenStem] ?? annualDetails.annualBranchEl;
  const annualStemRole: 'hy' | 'ky' | 'neutral' = phuUcProfile.isTrueTongCach
    ? annualDetails.stemIsKy
      ? 'ky'
      : annualDetails.stemIsDungOrHy
        ? 'hy'
        : 'neutral'
    : baseAnnualStemRole;
  const annualBranchMainRole: 'hy' | 'ky' | 'neutral' = phuUcProfile.isTrueTongCach
    ? annualDetails.branchIsKy || (Boolean(annualBranchMainEl) && phuUcKyElements.has(annualBranchMainEl!))
      ? 'ky'
      : annualDetails.branchIsDungOrHy
        ? 'hy'
        : 'neutral'
    : baseAnnualBranchMainRole;
  const stemCouldBeHyIfStrengthKnown =
    !phuUcProfile.isTrueTongCach &&
    !knownStrength &&
    (classifyTenGodRoleForAnnual(patternKey, annualStemGod, 'THAN_VUONG', hasGod) === 'hy' ||
      classifyTenGodRoleForAnnual(patternKey, annualStemGod, 'THAN_NHUOC', hasGod) === 'hy');
  const branchCouldBeKyIfStrengthKnown =
    !phuUcProfile.isTrueTongCach &&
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
  const monthHinhProtect = hinhMonth ? findNatalProtectionForClash(bazi.pillars, 1, annualBranch) : null;

  const tkdxMonth = isStemOvercome(annualStem, mo.stemVi) && clashMonth;
  const tkdxDay = isStemOvercome(annualStem, dy.stemVi) && clashDay;
  const pureEarthTombSelfClash =
    clashMonth &&
    FOUR_TOMBS.has(annualBranch) &&
    FOUR_TOMBS.has(mo.branchVi) &&
    (moHidden[0]?.elementVi ?? STEM_ELEMENT[moHidden[0]?.stemVi ?? '']) === 'Thổ';

  const baseAnchor = `lưu niên ${targetYear} ${annualCanChi} · ${annualStemGod} phối trụ tháng ${mo.stemVi} ${mo.branchVi}`;
  const daiVanNote = buildActiveDaiVanTransitionVi(bazi, dmStem, [yr, mo, dy, hr], resolvedAnnual);
  const daiVanTail = daiVanNote ? ` ${daiVanNote}` : '';

  // Prio 1b: Completed 3-branch Tam Hình (Dần–Tỵ–Thân / Sửu–Tuất–Mùi) BEFORE Prio 2 so Tỵ–Thân Lục Hợp cannot neutralize full Tam Hình
  const completedTamHinhHits = detectCompletedTamHinh(
    [yr.branchVi, mo.branchVi, dy.branchVi, hr.branchVi],
    annualBranch,
  ).filter((h) => h.involvesExtra);
  if (completedTamHinhHits.length > 0) {
    const hit = completedTamHinhHits[0]!;
    const hasTyThanNote =
      hit.id === 'VO_AN_CHI_HINH' &&
      (annualBranch === 'Thân' || [yr.branchVi, mo.branchVi, dy.branchVi, hr.branchVi].includes('Thân'));
    const resolveNoteVi = hasTyThanNote
      ? ' (dù Tỵ–Thân có lục hợp nhưng khi hội đủ ba chi Tam Hình vẫn giữ lực hình động không giải trừ hoàn toàn)'
      : '';
    return make(
      'ZBZQ-THEO-NAM-TAM-HINH-DU-BO',
      'friction',
      `Lưu niên hội đủ ${hit.nameVi}`,
      `Lưu niên ${targetYear} (${annualCanChi}) đưa chi ${annualBranch} vào tứ trụ gốc kết thành ${hit.nameVi}${resolveNoteVi}; năm này dễ phát sinh va chạm dây chuyền, áp lực hồ sơ/quan hệ nếu thiếu kỷ luật tiết chế.${daiVanTail}`,
      `Khi qua năm ${targetYear} (từ tiết Lập Xuân năm kế) thoát thế đủ bộ Tam Hình hoặc không chạm chi ${annualBranch}, nhận định hình động này sẽ đổi.`,
      `${baseAnchor}, đủ bộ ${hit.branches.join('–')} (${hit.shortNameVi})`,
      interactionFactIds,
    );
  }

  // Prio 2: Hội hợp giải xung
  if ((clashMonth && natalProtectsMonth) || (clashDay && natalProtectsDay)) {
    const isMonthTarget = clashMonth && natalProtectsMonth;
    const targetRole = isMonthTarget ? 'tháng' : 'ngày';
    const targetBranch = isMonthTarget ? mo.branchVi : dy.branchVi;
    const protectionDetailVi = isMonthTarget ? monthProtect! : dayProtect!;
    return make(
      'ZBZQ-THEO-NAM-HOI-HOP-GIAI-XUNG',
      'undetermined',
      'Hội hợp giải xung lưu niên',
      `Lưu niên ${targetYear} (${annualCanChi}) có chi ${annualBranch} xung chi ${targetRole} ${targetBranch}, nhưng tứ trụ gốc có sẵn hội hợp hóa giải (${protectionDetailVi}) nên lực va chạm được giảm nhẹ hoặc chuyển hóa thành điều chỉnh hai chiều.${daiVanTail}`,
      'Nếu chi giờ đổi làm mất yếu tố hội hợp bảo hộ hoặc phát sinh xung vô giải, nhận định năm sẽ nghiêng rõ sang biến động.',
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
      `Lưu niên ${targetYear} (${annualCanChi}) tạo thế Thiên Khắc Địa Xung trực tiếp vào trụ tháng ${mo.stemVi} ${mo.branchVi} (đề cương của lá số) mà nguyên cục thiếu hội hợp giải trừ; theo phép luận hành vận cổ điển, xung vào trụ tháng tác động mạnh hơn trụ ngày hay giờ, báo hiệu năm dễ có xáo trộn cấu trúc và thay đổi nhịp sống đáng kể.${daiVanTail}`,
      'Nếu nguyên cục có chi lục hợp hoặc tam hợp giải xung với chi tháng hay chi lưu niên, hoặc mốc xem nằm trước tiết Lập Xuân, nhận định này sẽ đổi.',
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
      `Lưu niên ${targetYear} (${annualCanChi}) tạo Thiên Khắc Địa Xung vào trụ ngày ${dy.stemVi} ${dy.branchVi} trên nền ${strengthLabelVi} (hoặc can năm thuộc Kỵ Thần) mà không có hợp giải; năm này cần giữ nhịp thận trọng trước các áp lực tác động trực tiếp lên đời sống cá nhân.${daiVanTail}`,
      'Nếu nhật chủ ở thế Thân Vượng đi cùng can năm là Hỷ Thần, hoặc có chi hợp giải xung Nhật Chi, nhận định chuyển sang trung tính.',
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
      `Lưu niên ${targetYear} (${annualCanChi}) có chi ${annualBranch} lục xung trực tiếp vào chi tháng ${mo.branchVi} (đề cương) trong khi can năm ${annualStem} (${annualStemGod}) không thuộc nhánh Hỷ Thần nâng đỡ; nhịp công việc và nền tảng trong năm dễ xáo trộn hơn thường lệ.${daiVanTail}`,
      'Nếu can lưu niên là Hỷ Thần nâng đỡ giúp làm nhẹ lực xung, hoặc tứ trụ có chi hội hợp giải xung, nhận định sẽ chuyển sang đan xen hai chiều.',
      `${baseAnchor}, chi ${annualBranch} xung chi tháng ${mo.branchVi}`,
      interactionFactIds,
    );
  }

  // Prio 5b: Tương hình / Tự hình trực tiếp vào Đề Cương (trụ tháng) không phải Hỷ Thần — catches Chart 2 `Ngọ–Ngọ` Tự Hình!
  if (
    hinhMonth &&
    !clashMonth &&
    !monthHinhProtect &&
    annualStemRole !== 'hy' &&
    !stemCouldBeHyIfStrengthKnown
  ) {
    const hinhKindVi =
      annualBranch === mo.branchVi
        ? `tự hình ${mo.branchVi}–${annualBranch}`
        : `tương hình ${mo.branchVi}–${annualBranch}`;
    const annualOvercomesMonth = isStemOvercome(annualStem, mo.stemVi);
    const monthOvercomesAnnual = isStemOvercome(mo.stemVi, annualStem);
    const annualEl = STEM_ELEMENT[annualStem];
    const moEl = STEM_ELEMENT[mo.stemVi];
    const stemClashMonthNote = annualOvercomesMonth
      ? `, đồng thời can năm ${annualStem} (${annualEl}) trực tiếp khắc can tháng ${mo.stemVi} (${mo.tenGodStemVi})`
      : monthOvercomesAnnual
        ? `, tạo thế ${moEl}–${annualEl} tương xung khi can tháng ${mo.stemVi} (${mo.tenGodStemVi}) khắc chế lại can năm ${annualStem}`
        : '';
    return make(
      'ZBZQ-THEO-NAM-HINH-DE-CUONG-KY',
      'friction',
      `Lưu niên ${hinhKindVi} chạm trụ tháng (Đề Cương)`,
      `Lưu niên ${targetYear} (${annualCanChi}) tạo ${hinhKindVi} đánh vào trụ tháng ${mo.stemVi} ${mo.branchVi} (đề cương)${stemClashMonthNote}; nhịp công việc và cảm xúc trong năm dễ căng, cần chủ động giảm tốc và giữ kỷ luật phân bổ sức.${daiVanTail}`,
      'Nếu can lưu niên thuộc nhóm Hỷ Thần nâng đỡ hoặc tứ trụ có chi lục hợp/tam hợp tiết giảm thế hình tại chi tháng, mức áp lực sẽ dịu đi đáng kể.',
      `${baseAnchor}, ${hinhKindVi} trụ tháng`,
      interactionFactIds,
    );
  }

  // Prio 6: Lưu niên hợp khứ Dụng Thần đơn độc (strictly exposed stems, never Kỵ Thần, never pre-bound; skip standard pattern binding on validated True Tòng Cách)
  const boundStemVi = phuUcProfile.isTrueTongCach
    ? null
    : findBoundSoleDungThan(patternKey, exposed, annualStem, phuUcKyElements);
  if (boundStemVi) {
    const boundAnchorLabel = boundStemVi.replace(/\s*\(([^)]+)\)/g, ' · $1');
    return make(
      'ZBZQ-THEO-NAM-HOP-KHU-DUNG-THAN',
      'friction',
      `Lưu niên hợp khứ dụng thần đơn độc (${boundStemVi})`,
      `Lưu niên ${targetYear} (${annualCanChi}) có can ${annualStem} (${annualStemGod}) hợp trói can dụng thần đơn độc ${boundStemVi} trên tứ trụ; mục tiêu trọng tâm trong năm dễ bị ràng buộc nếu không khóa ưu tiên chặt.${daiVanTail}`,
      'Nếu tứ trụ gốc có hai can dụng thần cùng lộ (hợp một còn một) hoặc đổi giờ sinh làm thay đổi can lộ, nhận định ràng buộc này sẽ đổi.',
      `${baseAnchor}, can ${annualStem} hợp khứ ${boundAnchorLabel}`,
      interactionFactIds,
    );
  }

  // Prio 7: Kỵ Thần phá cách (không bị can gốc hợp khứ)
  const annualStemBoundByNatal = exposed.some((p) => STEM_HOP.has(`${annualStem}-${p.stemVi}`));
  if (annualStemRole === 'ky' && !annualStemBoundByNatal) {
    const stemIsFavorableEl = annualDetails.stemIsDungOrHy && Boolean(annualDetails.annualStemEl);
    const stemElRoleVi =
      annualDetails.annualStemEl && phuUcProfile.dungThanElementVi === annualDetails.annualStemEl
        ? phuUcProfile.method === 'THONG_QUAN'
          ? 'thông quan (Dụng Thần)'
          : 'Dụng Thần'
        : 'Hỷ Thần';
    const prio7SummaryVi = stemIsFavorableEl
      ? `Lưu niên ${targetYear} (${annualCanChi}) có can ${annualStem} (${annualStemGod}): dù hành ${annualDetails.annualStemEl} giữ vai trò ${stemElRoleVi} về ngũ hành, sắc thái thập thần ${annualStemGod} lại xung nghịch trực tiếp với nguyệt lệnh ${mo.branchVi} (${moMainGod}) khi nguyên cục thiếu thần cứu ứng; năm này cần giữ kỷ luật kiểm soát rủi ro và điều tiết áp lực cẩn trọng.${daiVanTail}`
      : `Lưu niên ${targetYear} (${annualCanChi}) đưa can ${annualStem} (${annualStemGod}) vào vai Kỵ Thần nghịch trực tiếp với nguyệt lệnh ${mo.branchVi} (${moMainGod}) khi nguyên cục thiếu thần cứu ứng; năm này cần giữ kỷ luật kiểm soát rủi ro cao hơn.${daiVanTail}`;
    return make(
      'ZBZQ-THEO-NAM-KY-THAN-PHA-CACH',
      'friction',
      stemIsFavorableEl
        ? `Can lưu niên (${annualStemGod}) xung nghịch cách cục`
        : `Can lưu niên mang Kỵ Thần (${annualStemGod}) phá cách`,
      prio7SummaryVi,
      'Nếu tứ trụ gốc có sẵn thần cứu ứng (chẳng hạn Chính Quan có Ấn sẵn khi gặp năm Thương Quan) hoặc can năm bị can gốc hợp khứ, nhận định sẽ đổi.',
      `${baseAnchor}, can ${annualStem} · ${annualStemGod} nghịch cách`,
    );
  }

  // Prio 8: Xung Nhật Chi + can Kỵ Thần
  if (clashDay && !natalProtectsDay && annualStemRole === 'ky') {
    return make(
      'ZBZQ-THEO-NAM-XUNG-NHAT-CHI-KY',
      'friction',
      'Lưu niên xung Nhật Chi kèm can Kỵ Thần',
      `Lưu niên ${targetYear} (${annualCanChi}) vừa có chi ${annualBranch} xung chi ngày ${dy.branchVi} vừa mang can Kỵ Thần ${annualStem} (${annualStemGod}); khi vận đã gặp kỵ khí lại thêm xung thẳng vào trụ ngày thì nhịp cá nhân và gia đạo dễ xáo trộn, nên xử lý chậm rãi và chắc tay.${daiVanTail}`,
      'Nếu can năm không phải Kỵ Thần hoặc tứ trụ có chi hợp giải xung Nhật Chi, nhận định sẽ giảm nhẹ sang trung tính.',
      `${baseAnchor}, xung chi ngày ${dy.branchVi} kèm Kỵ Thần`,
      interactionFactIds,
    );
  }

  // Guard BEFORE Prio 9: pure Kỵ-Thần Phục Ngâm (or pure bothKy when NOT AN+Tỷ/Kiếp rescuing Ấn from Tài without Phục Ngâm) MUST return friction
  const isAnPatternTyKiepRescuesAnFromTai =
    patternKey === 'AN' &&
    hasGod('Chính Tài', 'Thiên Tài') &&
    (annualStemGod === 'Tỷ Kiên' || annualStemGod === 'Kiếp Tài') &&
    !phucPhan.hasPhucNgam;
  const isPhucNgamKyThan =
    phucPhan.hasPhucNgam &&
    (annualDetails.bothKy || annualDetails.stemIsKy || annualDetails.branchIsKy);
  if (
    !isAnPatternTyKiepRescuesAnFromTai &&
    (isPhucNgamKyThan || (annualStemRole === 'hy' && annualDetails.bothKy))
  ) {
    const kyElLabel = annualDetails.annualStemEl ?? annualDetails.annualBranchEl ?? annualStemGod;
    const phucClause = isPhucNgamKyThan
      ? `, đồng thời phạm ${phucPhan.labelsVi.filter((l) => l.startsWith('Phục Ngâm')).join(', ') || 'Phục Ngâm'}`
      : '';
    return make(
      'ZBZQ-THEO-NAM-KY-THAN-PHA-CACH',
      'friction',
      isPhucNgamKyThan
        ? `Lưu niên Phục Ngâm kích Kỵ Thần (${kyElLabel})`
        : `Lưu niên thuần Kỵ Thần (${kyElLabel})`,
      `Lưu niên ${targetYear} (${annualCanChi} · ${annualStemGod}) tuy về thập thần bề nổi có nét thuận chiếu, nhưng cả can ${annualStem} và chi ${annualBranch} đều dồn khí Kỵ Thần (${kyElLabel})${phucClause}; năm này cần tiết chế áp lực và tránh mở rộng mạo hiểm.${daiVanTail}`,
      'Khi chuyển sang năm khác (từ tiết Lập Xuân) thoát thế Phục Ngâm và đưa Dụng/Hỷ Thần vào trục can–chi, nhịp vận sẽ mở sáng rõ hơn.',
      `${baseAnchor}, Kỵ Thần ${kyElLabel}${isPhucNgamKyThan ? ' · Phục Ngâm' : ''}`,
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
      `Lưu niên ${targetYear} (${annualCanChi}) đưa can ${annualStem} (${annualStemGod}) thuộc nhóm Hỷ Thần trợ cách cục nguyệt lệnh ${mo.branchVi} (${moMainGod}), địa chi ${annualBranch} sạch xung hình với trụ tháng lẫn trụ ngày — nền vận năm nghiêng về nhịp thuận và dễ triển khai kế hoạch có trật tự.${daiVanTail}`,
      `Nếu giờ sinh đổi làm thay đổi sức thân hay cách cục gốc, hoặc thời điểm xem nằm trước tiết Lập Xuân của năm ${targetYear}, nhận định thuận nhịp này sẽ đổi.`,
      `${baseAnchor}, Hỷ Thần ${annualStem} · ${annualStemGod} sạch xung`,
    );
  }

  // Prio 10: Can–Chi trái chiều or TKDX Day on non-weak DM + non-Kỵ stem
  if (
    (annualStemRole === 'hy' && (clashMonth || clashDay || hinhMonth || hinhDay || annualBranchMainRole === 'ky')) ||
    (tkdxDay && !natalProtectsDay)
  ) {
    const isHyStem = annualStemRole === 'hy';
    const termVi = isHyStem
      ? 'Tín hiệu can–chi lưu niên đan xen'
      : 'Thiên Khắc Địa Xung trụ ngày nhưng can năm trung tính';
    const tkdxStrengthNoteVi =
      strengthClass === 'THAN_VUONG' || strengthClass === 'CAN_BANG'
        ? 'và nhật chủ không ở thế Thân Nhược'
        : 'và độ vượng suy của nhật chủ chưa xác lập rõ';

    const branchFrictionParts: string[] = [];
    let reconciledHiddenClause: string | null = null;
    if (annualDetails.harmClauses.length > 0) {
      branchFrictionParts.push(`tạo ${annualDetails.harmClauses.join(', ')}`);
    }
    if (annualBranchMainRole === 'ky' && annualHiddenMain) {
      const hiddenStemName = annualDetails.annualMainHiddenStem || '';
      const hiddenStemEl = hiddenStemName ? STEM_ELEMENT[hiddenStemName] : annualDetails.annualBranchEl;
      const hiddenIsDung = Boolean(hiddenStemEl && phuUcProfile.dungThanElementVi === hiddenStemEl);
      const hiddenIsHy = Boolean(hiddenStemEl && phuUcProfile.hyThanElementVi === hiddenStemEl);
      if ((hiddenIsDung || hiddenIsHy) && hiddenStemEl) {
        const elRoleVi = hiddenIsDung
          ? phuUcProfile.method === 'THONG_QUAN'
            ? 'giữ vai trò thông quan (Dụng Thần)'
            : 'giữ vai trò Dụng Thần'
          : 'giữ vai trò Hỷ Thần';
        const isQuanSatMix =
          (annualHiddenMain === 'Thất Sát' && annualStemGod === 'Chính Quan') ||
          (annualHiddenMain === 'Chính Quan' && annualStemGod === 'Thất Sát');
        reconciledHiddenClause = isQuanSatMix
          ? `dù ${hiddenStemEl} ${elRoleVi}, tàng can ${hiddenStemName || annualBranch} (${annualHiddenMain}) đi cùng thiên can ${annualStem} (${annualStemGod}) dễ tạo thế Quan – Sát hỗn tạp, khiến áp lực trách nhiệm và kỷ luật dâng cao đòi hỏi sự điềm tĩnh hóa giải`
          : `dù hành ${hiddenStemEl} ${elRoleVi}, tàng can chính ${hiddenStemName || annualBranch} mang sắc thái ${annualHiddenMain} vẫn tạo lực ma sát về cách cục, đòi hỏi sự tiết chế và điềm tĩnh hóa giải`;
      } else {
        branchFrictionParts.push(
          `mang tàng can chính ${hiddenStemName || annualBranch} (${annualHiddenMain}) thuộc nhánh kỵ khí`,
        );
      }
    } else if (annualDetails.branchIsKy && annualDetails.annualBranchEl) {
      branchFrictionParts.push(`mang hành ${annualDetails.annualBranchEl} thuộc Kỵ Thần`);
    }
    const branchFrictionVi =
      branchFrictionParts.length > 0
        ? branchFrictionParts.join(', đồng thời ')
        : `tạo tương tác địa chi bất lợi với trụ tháng ${mo.branchVi} hoặc trụ ngày ${dy.branchVi}`;

    const hyStemBranchClauseVi = reconciledHiddenClause
      ? branchFrictionParts.length > 0
        ? `song chi ${annualBranch} lại ${branchFrictionVi}; ngoài ra, ${reconciledHiddenClause}`
        : `song ở địa chi ${annualBranch}, ${reconciledHiddenClause}`
      : `song chi ${annualBranch} lại ${branchFrictionVi}`;

    const summaryVi = isHyStem
      ? `Lưu niên ${targetYear} (${annualCanChi}) có tín hiệu can–chi đan xen: can ${annualStem} (${annualStemGod}) thuộc nhóm trợ lực giúp giữ thế điều tiết, ${hyStemBranchClauseVi} — cục diện cả năm mang hai chiều thuận nghịch song hành.${daiVanTail}`
      : `Lưu niên ${targetYear} (${annualCanChi}) tạo Thiên Khắc Địa Xung với trụ ngày ${dy.stemVi} ${dy.branchVi}, nhưng can năm ${annualStem} (${annualStemGod}) ở trạng thái trung tính ${tkdxStrengthNoteVi}; lực tác động đan xen nên cần quan sát theo từng nhịp quý thay vì gán một chiều cứng nhắc.${daiVanTail}`;
    const anchorSuffix = isHyStem
      ? 'can–chi trái chiều'
      : `Thiên Khắc Địa Xung trụ ngày ${dy.stemVi} ${dy.branchVi} · can năm trung tính`;
    const flipVi = reconciledHiddenClause
      ? 'Khi chuyển sang năm khác không còn xung phá địa chi hay thế tạp khí ở tàng can (hoặc đổi giờ sinh làm đổi cục), nhận định sẽ tách rõ một chiều hơn.'
      : 'Khi chuyển sang năm khác không còn xung phá địa chi hay tàng can kỵ khí (hoặc đổi giờ sinh làm đổi cục), nhận định sẽ tách rõ một chiều hơn.';
    return make(
      'ZBZQ-THEO-NAM-CAN-CHI-TRAI-CHIEU',
      'undetermined',
      termVi,
      summaryVi,
      flipVi,
      `${baseAnchor}, ${anchorSuffix}`,
      interactionFactIds,
    );
  }

  // Prio 11: Month pattern unknown/variable — surface exact computed branch interactions, Quan–Sát hỗn tạp, Phục/Phản Ngâm, and Phù Ức alignment
  if (patternKey === 'UNKNOWN') {
    const causalClauses: string[] = [];
    if (phucPhan.labelsVi.length > 0) {
      causalClauses.push(...phucPhan.labelsVi);
    }
    if (annualDetails.harmClauses.length > 0) {
      causalClauses.push(`chi ${annualBranch} tạo ${annualDetails.harmClauses.join(' và ')}`);
    }
    if (annualDetails.hopClauses.length > 0) {
      causalClauses.push(`phối ${annualDetails.hopClauses.join(', ')}`);
    }
    if (annualDetails.quanSatMixedNote) {
      causalClauses.push(annualDetails.quanSatMixedNote);
    }
    if (annualDetails.bothKy && annualDetails.annualStemEl) {
      causalClauses.push(
        `cả can ${annualStem} lẫn chi ${annualBranch} đều mang hành ${annualDetails.annualStemEl} thuộc Kỵ Thần`,
      );
    } else if (annualDetails.stemIsKy && annualDetails.annualStemEl) {
      causalClauses.push(`can ${annualStem} mang hành ${annualDetails.annualStemEl} thuộc Kỵ Thần`);
    } else if (annualDetails.branchIsKy && annualDetails.annualBranchEl) {
      causalClauses.push(`chi ${annualBranch} mang hành ${annualDetails.annualBranchEl} thuộc Kỵ Thần`);
    }
    const moIdx = branchIdx(mo.branchVi);
    const dyIdx = branchIdx(dy.branchVi);
    const anIdx = branchIdx(annualBranch);
    const hasMonthOrDayHarm =
      clashMonth ||
      clashDay ||
      hinhMonth ||
      hinhDay ||
      (anIdx >= 0 &&
        moIdx >= 0 &&
        (HAI_PAIRS.has(pairKey(anIdx, moIdx)) || PHA_PAIRS.has(pairKey(anIdx, moIdx)))) ||
      (anIdx >= 0 &&
        dyIdx >= 0 &&
        (HAI_PAIRS.has(pairKey(anIdx, dyIdx)) || PHA_PAIRS.has(pairKey(anIdx, dyIdx))));
    const unknownIsFriction =
      phucPhan.hasPhanNgam ||
      (phucPhan.hasPhucNgam && (annualDetails.stemIsKy || annualDetails.branchIsKy)) ||
      (annualDetails.bothKy && hasMonthOrDayHarm);
    const detailSentence =
      causalClauses.length > 0
        ? unknownIsFriction
          ? `Nguyệt lệnh ${mo.branchVi} thuộc diện biến hóa đan xen; trong năm ${targetYear} (${annualCanChi}), ${causalClauses.join(', đồng thời ')} — vận năm thiên về ma sát và áp lực, cần giữ kỷ luật tiết chế và tránh mạo hiểm.${daiVanTail}`
          : `Nguyệt lệnh ${mo.branchVi} thuộc diện biến hóa đan xen; trong năm ${targetYear} (${annualCanChi}), ${causalClauses.join(', đồng thời ')} — vận năm đan xen áp lực và cơ hội, cần giữ kỷ luật tiết chế và phân định ưu tiên rõ ràng.${daiVanTail}`
        : `Nguyệt lệnh ${mo.branchVi} thuộc diện biến hóa đan xen, còn năm ${targetYear} (${annualCanChi}) không tạo Thiên Khắc Địa Xung trực tiếp nên vận năm thiên về điều chỉnh linh hoạt.${daiVanTail}`;
    return make(
      'ZBZQ-THEO-NAM-NGUYET-LENH-BIEN-HOA',
      unknownIsFriction ? 'friction' : 'undetermined',
      'Nguyệt lệnh biến hóa phối lưu niên',
      detailSentence,
      'Nếu tứ trụ gốc xác lập một cách cục nguyệt lệnh thuần nhất không bị xung xen hợp, trục hỷ/kỵ của lưu niên mới định rõ một chiều.',
      `${baseAnchor}, nguyệt lệnh biến hóa`,
      interactionFactIds,
    );
  }

  // Prio 12: Evaluate exact Phù Ức Kỵ/Dụng/Hỷ alignment + natal branch relations (NEVER call a Kỵ Thần year "nhịp năm bình ổn"!)
  const dungHyLabel = [phuUcProfile.dungThanElementVi, phuUcProfile.hyThanElementVi]
    .filter((e): e is ElementVi => e !== null)
    .join('–');
  const hasPhuUcKyHit =
    annualDetails.bothKy ||
    annualDetails.stemIsKy ||
    annualDetails.branchIsKy ||
    annualDetails.hopFeedsKyClauses.length > 0;

  if (hasPhuUcKyHit) {
    const kyOriginVi = annualDetails.bothKy && annualDetails.annualStemEl
      ? `cả can ${annualStem} lẫn chi ${annualBranch} đều mang hành ${annualDetails.annualStemEl} thuộc Kỵ Thần`
      : annualDetails.stemIsKy && annualDetails.annualStemEl
        ? `can năm ${annualStem} mang hành ${annualDetails.annualStemEl} thuộc Kỵ Thần`
        : annualDetails.branchIsKy && annualDetails.annualBranchEl
          ? `chi năm ${annualBranch} mang hành ${annualDetails.annualBranchEl} thuộc Kỵ Thần`
          : `lưu niên kích hoạt ngũ hành thuộc Kỵ Thần`;
    const hopKyPart =
      annualDetails.hopFeedsKyClauses.length > 0
        ? `, lại kết ${annualDetails.hopFeedsKyClauses.join(' và ')} làm tăng mạnh khí Kỵ Thần`
        : annualDetails.hopClauses.length > 0
          ? `, đồng thời có ${annualDetails.hopClauses.join(', ')}`
          : '';
    const harmPart =
      annualDetails.harmClauses.length > 0
        ? ` và kéo ${annualDetails.harmClauses.join(', ')}`
        : '';
    const qsPart = annualDetails.quanSatMixedNote ? `; thêm ${annualDetails.quanSatMixedNote}` : '';
    const reliefTail = dungHyLabel
      ? ` — cần giữ tiết chế, tránh mở rộng nóng vội và nương lực ${dungHyLabel} để cân bằng khí cục.`
      : ' — cần giữ tiết chế nhịp tiến, tránh quyết định nóng vội trong các khoản cam kết lớn.';
    return make(
      'ZBZQ-THEO-NAM-CHUA-CHOT',
      'undetermined',
      `Lưu niên kích Kỵ Thần (${annualDetails.annualStemEl ?? annualDetails.annualBranchEl ?? annualStemGod})`,
      `Lưu niên ${targetYear} (${annualCanChi} · ${annualStemGod}) tuy không xung trực tiếp chi tháng ${mo.branchVi} (${moMainGod}), song xét trục Phù Ức ${kyOriginVi}${hopKyPart}${harmPart}${qsPart}${reliefTail}${daiVanTail}`,
      'Khi chuyển sang năm khác (từ tiết Lập Xuân) đưa ngũ hành Dụng/Hỷ Thần vào trục can–chi và thôi kích thế Kỵ Thần, áp lực khí cục sẽ dịu rõ.',
      baseAnchor,
      interactionFactIds,
    );
  }

  const residualContacts = [
    ...annualDetails.harmClauses,
    ...annualDetails.hopClauses,
    ...(annualDetails.quanSatMixedNote ? [annualDetails.quanSatMixedNote] : []),
  ];
  if (residualContacts.length > 0) {
    const favNote =
      annualDetails.stemIsDungOrHy || annualDetails.branchIsDungOrHy
        ? ` mang khí trợ lực (${dungHyLabel || annualStemGod}) nhưng`
        : '';
    return make(
      'ZBZQ-THEO-NAM-CHUA-CHOT',
      'undetermined',
      'Lưu niên Bát Tự phối tương tác chi',
      `Lưu niên ${targetYear} (${annualCanChi} · ${annualStemGod})${favNote} không xung trực tiếp chi tháng ${mo.branchVi}, song phát sinh ${residualContacts.join(', ')} — cần theo sát nhịp biến chuyển theo từng quý để điều chỉnh vừa sức.${daiVanTail}`,
      'Khi chuyển sang năm khác (từ tiết Lập Xuân) mang Hỷ/Kỵ Thần thuần nhất hoặc đổi tương tác địa chi, nhận định Bát Tự theo năm sẽ đổi.',
      baseAnchor,
      interactionFactIds,
    );
  }

  return make(
    'ZBZQ-THEO-NAM-CHUA-CHOT',
    'undetermined',
    'Lưu niên Bát Tự điều hòa',
    `Lưu niên ${targetYear} (${annualCanChi} · ${annualStemGod}) không xung phá trụ tháng ${mo.branchVi} (${moMainGod}) và chưa tạo tương tác xung khắc mạnh lên tứ trụ gốc — nhịp năm thiên về ổn định, ưu tiên củng cố nền tảng từng bước.${daiVanTail}`,
    'Khi chuyển sang năm khác (từ tiết Lập Xuân) mang Hỷ/Kỵ Thần rõ hoặc xung trực tiếp trụ tháng/ngày, nhận định Bát Tự theo năm sẽ đổi.',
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
    rawSummary && !DIEU_HAU_FORBIDDEN_BLEED_RE.test(rawSummary)
      ? glossClassicalBaziFormula(rawSummary)
      : '';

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
      `Nhật chủ ${dmStem} sinh tháng ${mo.branchVi} theo Cùng Thông Bảo Giám ưu tiên khí điều hậu ${stemsLabel}${safeRawSummary ? ` — ${safeRawSummary}` : ''}.`,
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

      // Surface active Đại Vận Điều Hậu match when present (e.g. Chart 1 `Mậu Tuất` bringing `Mậu`!)
      const activeDv = resolveActiveDaiVan(bazi, dmStem);
      if (activeDv) {
        const dvMainHidden = HIDDEN_STEMS_BY_BRANCH[activeDv.branchVi]?.[0]?.stemVi ?? '';
        const dvMatched = primaryStemsVi.filter((s) => s === activeDv.stemVi || s === dvMainHidden);
        if (dvMatched.length > 0) {
          parts.push(
            `Đại vận hiện hành ${activeDv.labelVi} đưa trực tiếp khí điều hậu ${dvMatched.join(', ')} vào trục vận, góp phần cân bằng hàn nhiệt cho lá số.`,
          );
        }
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
          `Lưu niên ${annual.targetYear} (${annual.stemVi} ${annual.branchVi}) mang khí ${annualMatchedStemsVi.join(', ')} thuộc nhóm điều hậu của lá số, đóng vai trò bổ trợ khí hậu theo mùa.`,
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
// 6. UNKNOWN-HOUR DAY-ONLY 3-PILLAR BÁT TỰ OBSERVATIONS (`day-only-3-pillars`)
// ===========================================================================

const MANDATORY_DAY_ONLY_CAVEATS: readonly DayOnlyBaziCaveat[] = [
  {
    caveatId: 'LATE_ZI_23_24_ROLLOVER',
    titleVi: 'Ranh giới khung 23:00–24:00 (giờ Tý muộn / Dạ Tý)',
    textVi:
      'Nếu sinh trong khung 23:00–24:00 (Dạ Tý), trụ Ngày và Nhật chủ có thể chuyển sang ngày hôm sau tùy quy ước tính giờ Tý muộn.',
  },
  {
    caveatId: 'SOLAR_TERM_BOUNDARY_SHIFT',
    titleVi: 'Ranh giới 12 Tiết Khí (đặc biệt Lập Xuân)',
    textVi:
      'Nếu ngày sinh rơi sát thời điểm giao tiết khí (thường quanh mùng 4–8 dương lịch mỗi tháng; riêng Lập Xuân khoảng 3–5/2), trụ Tháng — và quanh Lập Xuân là cả trụ Năm — đổi đúng vào phút giao tiết nên khi chưa rõ giờ sinh thì mốc năm/tháng vẫn có thể thay đổi.',
  },
  {
    caveatId: 'HOUR_PILLAR_SWING_NOTE',
    titleVi: 'Biên độ thay đổi do thiếu trụ Giờ',
    textVi:
      'Trụ Giờ chiếm 2 trong 8 chữ của Tứ Trụ và có thể bổ sung căn khí nhật chủ, đưa vào thần cứu ứng hoặc phá cách, hoặc giải/kích hoạt hình xung địa chi. Vì vậy không suy đoán giờ sinh khi chưa xác thực.',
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
  const dmEl = normalizeElementVi(bazi.dayMasterElement) ?? STEM_ELEMENT[dmStem];
  if (dmIdx < 0 || !dmEl) return null;

  const yinYangVi = dmIdx % 2 === 0 ? 'Dương' : 'Âm';
  const observations: DayOnlyBaziObservation[] = [];

  // Obs 1: Nhật chủ khí chất
  observations.push({
    observationId: 'ZBZQ-DAY3-NHAT-CHU-KHI-CHAT',
    titleVi: 'Trục Nhật chủ (Can ngày)',
    textVi: `Nhật chủ (can ngày) là ${dmStem} thuộc ${yinYangVi} ${dmEl} — đây là trục gốc để định thập thần của cả lá số trong Bát Tự, thuần mô tả cấu trúc can–chi chứ chưa đủ căn cứ kết luận toàn cục khi thiếu giờ sinh.`,
    sourceId: 'ZBZQ-CAN-CHI-THONG-CAN',
    citationVi: 'Tử Bình Chân Thuyên (Luận thập can thập nhị chi)',
  });

  // Obs 2: Nguyệt lệnh bản khí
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
      textVi: `Chi tháng ${mo.branchVi} mang bản khí ${moMain.stemVi} (${moMain.tenGodVi}), trong Tử Bình Chân Thuyên thuộc ${patternGroupVi}. Đây mới là gốc nguyệt lệnh ở tầng 3 trụ; trụ Giờ vẫn có thể làm thấu tàng can phụ hoặc quyết định thành/bại toàn cục.`,
      sourceId: 'ZBZQ-DUNG-THAN',
      citationVi: 'Tử Bình Chân Thuyên (Luận dụng thần)',
    });
  }

  // Obs 3: Đắc lệnh vs Thất lệnh theo mùa sinh — NEVER outputs final Thân Vượng/Nhược!
  const moEl = (mo.branchElement as ElementVi | undefined) ?? BRANCH_ELEMENT[mo.branchVi];
  let seasonalAlignment: 'dac_lenh' | 'that_lenh' | 'unknown' = 'unknown';
  if (moEl) {
    const dmElIdx = ELEMENTS.indexOf(dmEl);
    const moElIdx = ELEMENTS.indexOf(moEl);
    const isDacLenh = moElIdx === dmElIdx || (moElIdx + 1) % 5 === dmElIdx;
    seasonalAlignment = isDacLenh ? 'dac_lenh' : 'that_lenh';
    const seasonalLabelVi = isDacLenh
      ? 'đắc lệnh theo tiết khí (chi tháng cùng hành hoặc sinh cho Nhật chủ)'
      : 'thất lệnh theo tiết khí (chi tháng không cùng hành hay sinh trực tiếp cho Nhật chủ)';
    observations.push({
      observationId: 'ZBZQ-DAY3-DAC-LENH-THOI-TIET',
      titleVi: 'Mùa sinh (Đắc lệnh / Thất lệnh)',
      textVi: `Xét riêng mùa sinh theo chi tháng ${mo.branchVi}, nhật chủ ${dmStem} đang ở trạng thái ${seasonalLabelVi}. Tuy nhiên phép cổ nhấn mạnh được mùa chưa hẳn đã vượng, trái mùa chưa hẳn đã yếu, nên không suy độ mạnh yếu cuối cùng khi thiếu trụ Giờ.`,
      sourceId: 'ZBZQ-CAN-CHI-THONG-CAN',
      citationVi: 'Tử Bình Chân Thuyên (Luận thập can đắc thời bất vượng thất thời bất nhược)',
    });
  }

  // Obs 4: Asymmetric 3-pillar rooting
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
          : `Trong 3 địa chi đã biết (${branchChain}), chưa thấy căn khí trực tiếp của nhật chủ ${dmStem}; tuy nhiên tuyệt đối chưa kết luận vô căn vì trụ Giờ chưa rõ vẫn có thể mang Trường Sinh, Lộc hoặc Nhận.`,
    sourceId: 'ZBZQ-CAN-CHI-THONG-CAN',
    citationVi: 'Tử Bình Chân Thuyên (Luận âm dương sinh tử và thông căn)',
  });

  // Obs 5: Revealed month hidden stems on Year/Month stems (presence only)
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
      textVi: `Tàng can của chi tháng ${mo.branchVi} đã thấu lộ ở trụ Năm/Tháng: ${revealedDesc}. Trụ Giờ vẫn có thể thấu thêm tàng can khác làm thuần hoặc tạp cách cục nên chưa chốt cách cục cuối cùng.`,
      sourceId: 'ZBZQ-DUNG-THAN',
      citationVi: 'Tử Bình Chân Thuyên (Luận dụng thần biến hóa và tạp khí)',
    });
  }

  // Obs 6: Factual interactions among the 3 known branches (strictly pending_hour_resolution)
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
  const threeSet = new Set(threeBranches);
  if (['Dần', 'Tỵ', 'Thân'].every((b) => threeSet.has(b))) {
    interactions.push('tam hình đủ bộ Dần–Tỵ–Thân (Năm–Tháng–Ngày)');
    threePillarMonthHarmCount++;
  }
  if (['Sửu', 'Tuất', 'Mùi'].every((b) => threeSet.has(b))) {
    interactions.push('tam hình đủ bộ Sửu–Tuất–Mùi (Năm–Tháng–Ngày)');
    threePillarMonthHarmCount++;
  }
  if (interactions.length > 0) {
    observations.push({
      observationId: 'ZBZQ-DAY3-TUONG-TAC-BA-CHI',
      titleVi: 'Tương tác giữa 3 địa chi (chờ trụ Giờ xác định)',
      textVi: `Riêng giữa 3 địa chi Năm–Tháng–Ngày (${branchChain}) đang có tương tác: ${interactions.join('; ')}. Đây chỉ là quan sát cấu trúc 3 trụ chưa chốt thành/bại, vì chi Giờ có thể tạo lục hợp/tam hợp giải xung hoặc làm phát sinh tương tác mới.`,
      sourceId: 'ZBZQ-HINH-XUNG',
      citationVi: 'Tử Bình Chân Thuyên (Luận hình xung hội hợp giải pháp)',
    });
  }

  // Obs 7: Annual Can-Chi factual contact note (non-verdict only)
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
        citationVi: 'Tử Bình Chân Thuyên (Luận hành vận và nguyên tắc không suy đoán khi thiếu giờ sinh)',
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
      ? 'Tử Bình Chân Thuyên (Luận thập can thập nhị chi, Đắc thời bất vượng, Hình xung hội hợp, Dụng thần) và Cùng Thông Bảo Giám (khí hậu theo Nhật chủ và Chi tháng). Chỉ dùng nguồn Bát Tự cổ điển.'
      : 'Tử Bình Chân Thuyên (Luận thập can thập nhị chi, Đắc thời bất vượng, Hình xung hội hợp, Dụng thần). Chỉ dùng nguồn Bát Tự cổ điển.',
  };
}
