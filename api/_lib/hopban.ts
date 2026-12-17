import {
  BRANCHES_VI,
  STEMS_VI,
  floorMod,
  type NormalizedBirthTemporal,
  type PillarPair,
} from 'sovana-geo-time';
import {
  analyzeZiweiMultiLayerSihua,
  castBaziChart,
  castZiweiChart,
  compileChartIR,
  computeTenGodIndex,
  findZiweiPalace,
  loadBaziAxiom,
  normalizePalaceKey,
  resolveSihuaPlacements,
  stemElementIndex,
  type BaziChartIR,
  type BaziPillarDetailIR,
  type GengSihuaVariant,
  type SihuaTransform,
  type ZiweiChartIR,
  type ZiweiMultiLayerSihuaIR,
  type ZiweiPalaceIR,
  type ZiweiSihuaPlacementIR,
  type ZiweiStarIR,
} from 'sovana-kernel';
import type {
  HopBanBondType,
  HopBanCrossPhiHoaFlightIR,
  HopBanModeEvaluationIR,
  HopBanPersonSummaryIR,
  HopBanPillarScoreIR,
} from 'sovana-solver';
import {
  canonicalizeBirthInputForInvariant,
  isUnconfirmedHourMode,
  projectInvariantThreePillarBazi,
} from './invariantSanitizer.js';
import { resolveChartTime } from './readingHour.js';
import { resolveRequestedShichenBranch } from './rectification.js';
import { BRANCH_ELEMENTS, STEM_ELEMENTS, type FiveElementVi } from './starMetadata.js';
import type { ActiveSiloMode, ValidatedBirthInput, ValidatedHopBanRequest } from './validation.js';

export type ExtendedHopBanMode =
  | 'HON_NHAN'
  | 'HOP_TAC'
  | 'CHA_ME_CON_CAI'
  | 'BAN_BE_DONG_NGHIEP';

export type HopBanPrecision = 'FULL_2_CHART' | 'INVARIANT_3_PILLAR';

export type HopBanPhiHoaLayer =
  | 'SINH_NIEN'
  | 'CUNG_MENH'
  | 'CUNG_CHUYEN_TRACH'
  | 'LAI_NHAN_CUNG';

export interface ExtendedHopBanCrossPhiHoaFlight extends HopBanCrossPhiHoaFlightIR {
  sourceLayer?: HopBanPhiHoaLayer | undefined;
  sourcePalaceName?: string | undefined;
  isTuHoaCollision?: boolean | undefined;
  isSongKyCollision?: boolean | undefined;
  impactByMode?: Record<ExtendedHopBanMode, 'CAT' | 'TRUNG' | 'CANH_BAO'> | undefined;
  noteByMode?: Record<ExtendedHopBanMode, string> | undefined;
}

export interface ExtendedHopBanPersonSummary extends HopBanPersonSummaryIR {
  noBocMajorStars: string[];
  huynhDeMajorStars: string[];
  kyThanElementsVi: string[];
  dungThanPriorityMode: string;
  specialPattern: string;
  hasConfirmedHour: boolean;
  lockedShichenBranch: number | null;
  baziThreePillarsVi: string;
}

export interface ExtendedHopBanPillarScore extends HopBanPillarScoreIR {
  applicable?: boolean | undefined;
}

export interface ExtendedHopBanModeEvaluation
  extends Omit<HopBanModeEvaluationIR, 'mode' | 'pillars'> {
  mode: ExtendedHopBanMode;
  pillars: ExtendedHopBanPillarScore[];
}

export interface HopBanPalaceSuperposition {
  aMenhInBPalace: string;
  aThanInBPalace: string;
  bMenhInAPalace: string;
  bThanInAPalace: string;
  menhBranchRelationVi: string;
  notesVi: string[];
}

export interface HopBanBacPhaiAnalysis {
  personALaiNhanPalace: string;
  personBLaiNhanPalace: string;
  laiNhanCrossHighlightsVi: string[];
  tuHoaCollisionsVi: string[];
  songKyAlertsVi: string[];
}

export interface ExtendedHopBanReport {
  schemaVersion: string;
  silo: ActiveSiloMode;
  targetYear: number;
  precision: HopBanPrecision;
  precisionNoticeVi: string;
  mode?: ExtendedHopBanMode | undefined;
  personA: ExtendedHopBanPersonSummary;
  personB: ExtendedHopBanPersonSummary;
  crossPhiHoaFlights: ExtendedHopBanCrossPhiHoaFlight[];
  layeredPhiHoaFlights: Record<ExtendedHopBanMode, ExtendedHopBanCrossPhiHoaFlight[]>;
  palaceSuperposition: HopBanPalaceSuperposition | null;
  bacPhaiAnalysis: HopBanBacPhaiAnalysis | null;
  honNhan: ExtendedHopBanModeEvaluation;
  hopTac: ExtendedHopBanModeEvaluation;
  chaMeConCai: ExtendedHopBanModeEvaluation;
  banBeDongNghiep: ExtendedHopBanModeEvaluation;
}

export type ExtendedHopBanRequest = Omit<ValidatedHopBanRequest, 'mode'> & {
  mode?: ExtendedHopBanMode | undefined;
};

const ALL_MODES: readonly ExtendedHopBanMode[] = [
  'HON_NHAN',
  'HOP_TAC',
  'CHA_ME_CON_CAI',
  'BAN_BE_DONG_NGHIEP',
];

const MODE_LABELS_VI: Readonly<Record<ExtendedHopBanMode, string>> = {
  HON_NHAN: 'Hợp Hôn & Tình Duyên Gia Đạo',
  HOP_TAC: 'Hợp Tác Kinh Doanh & Đồng Sự',
  CHA_ME_CON_CAI: 'Tình Thân Cha Mẹ – Con Cái',
  BAN_BE_DONG_NGHIEP: 'Bạn Bè & Đồng Nghiệp',
};

const INVARIANT_NOTICE_VI =
  'Đang đối chiếu Bát Tự 3 trụ do thiếu giờ sinh — bổ sung giờ sinh để mở thêm 12 cung Tử Vi & Phi Tứ Hóa.';
const FULL_NOTICE_VI =
  'Đối chiếu đầy đủ 2 lá số Tử Vi 12 cung, Phi Tứ Hóa đa tầng và Bát Tự Tứ Trụ.';

const ELEMENT_INDEX: Readonly<Record<string, number>> = {
  'Mộc': 0,
  'Hỏa': 1,
  'Thổ': 2,
  'Kim': 3,
  'Thủy': 4,
};

const CUC_ELEMENT_BY_NUMBER: Readonly<Record<number, FiveElementVi>> = {
  2: 'Thủy',
  3: 'Mộc',
  4: 'Kim',
  5: 'Thổ',
  6: 'Hỏa',
};

const ARCHETYPE_LABELS_VI: Readonly<
  Record<HopBanPersonSummaryIR['archetypeId'], string>
> = {
  TU_PHU_VU_TUONG: 'Tử Phủ Vũ Tướng (Quản trị & Giữ nền)',
  CO_NGUYET_DONG_LUONG: 'Cơ Nguyệt Đồng Lương (Mưu lược & Chuyên môn)',
  SAT_PHA_THAM: 'Sát Phá Tham (Khai phá & Bứt phá)',
  CU_NHAT: 'Cự Nhật (Ngôn từ & Khai sáng)',
  HON_HOP: 'Phối Hợp Đa Tinh (Linh hoạt)',
};

const CAT_STARS_SET = new Set([
  'Tả Phụ',
  'Tả Phù',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
  'Lộc Tồn',
  'Thiên Mã',
  'Ân Quang',
  'Thiên Quý',
  'Thiên Quan',
  'Thiên Phúc',
  'Hồng Loan',
  'Đào Hoa',
  'Thiên Hỷ',
  'Long Trì',
  'Phượng Các',
]);

const SAT_STARS_SET = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Thiên Hình',
  'Thiên Riêu',
  'Cô Thần',
  'Quả Tú',
  'Tang Môn',
  'Bạch Hổ',
]);

const WARM_PARENT_CHILD_STARS = new Set([
  'Thiên Lương',
  'Thiên Đồng',
  'Thái Dương',
  'Thái Âm',
  'Thiên Phủ',
  'Tử Vi',
]);

const ROMANCE_STARS = new Set(['Đào Hoa', 'Hồng Loan', 'Thiên Hỷ', 'Tham Lang', 'Thái Âm', 'Thái Dương']);

const HINH_SUBTYPE_LABELS_VI: Readonly<Record<string, string>> = {
  TU_HINH: 'Tự Hình',
  VO_LE: 'Vô Lễ chi hình',
  VO_AN: 'Vô Ân chi hình',
  THI_THE: 'Thị Thế chi hình',
};

const NGU_HOP_BY_PAIR: Readonly<Record<string, { resultElementVi: string; classicalNameVi: string }>> = {
  '0-5': { resultElementVi: 'Thổ', classicalNameVi: 'Giáp Kỷ hợp Thổ (Trung Chính chi hợp)' },
  '1-6': { resultElementVi: 'Kim', classicalNameVi: 'Ất Canh hợp Kim (Nhân Nghĩa chi hợp)' },
  '2-7': { resultElementVi: 'Thủy', classicalNameVi: 'Bính Tân hợp Thủy (Uy Chế chi hợp)' },
  '3-8': { resultElementVi: 'Mộc', classicalNameVi: 'Đinh Nhâm hợp Mộc (Dâm Nặc chi hợp)' },
  '4-9': { resultElementVi: 'Hỏa', classicalNameVi: 'Mậu Quý hợp Hỏa (Vô Tình chi hợp)' },
};

interface ModePhiHoaPolicy {
  readonly directCat: ReadonlySet<string>;
  readonly directKyWarn: ReadonlySet<string>;
  readonly oppositeKyWarnTargets: ReadonlySet<string>;
}

const MODE_PHI_HOA_POLICIES: Readonly<Record<ExtendedHopBanMode, ModePhiHoaPolicy>> = {
  HON_NHAN: {
    directCat: new Set(['Phu Thê', 'Mệnh', 'Phúc Đức', 'Tử Tức', 'Điền Trạch']),
    directKyWarn: new Set(['Phu Thê', 'Mệnh', 'Phúc Đức', 'Tử Tức', 'Điền Trạch']),
    oppositeKyWarnTargets: new Set(['Phu Thê', 'Mệnh', 'Phúc Đức']),
  },
  HOP_TAC: {
    directCat: new Set(['Nô Bộc', 'Huynh Đệ', 'Quan Lộc', 'Tài Bạch', 'Mệnh']),
    directKyWarn: new Set(['Nô Bộc', 'Huynh Đệ', 'Quan Lộc', 'Tài Bạch', 'Mệnh']),
    oppositeKyWarnTargets: new Set(),
  },
  BAN_BE_DONG_NGHIEP: {
    directCat: new Set(['Nô Bộc', 'Huynh Đệ', 'Mệnh', 'Thiên Di', 'Quan Lộc', 'Phúc Đức']),
    directKyWarn: new Set(['Nô Bộc', 'Huynh Đệ', 'Mệnh', 'Thiên Di', 'Quan Lộc', 'Phúc Đức']),
    oppositeKyWarnTargets: new Set(),
  },
  CHA_ME_CON_CAI: {
    directCat: new Set(['Phụ Mẫu', 'Tử Tức', 'Mệnh', 'Điền Trạch', 'Phúc Đức']),
    directKyWarn: new Set(['Phụ Mẫu', 'Tử Tức', 'Mệnh', 'Điền Trạch', 'Phúc Đức']),
    oppositeKyWarnTargets: new Set(),
  },
};

interface CompiledPersonContext {
  readonly rawInput: ValidatedBirthInput;
  readonly effectiveInput: ValidatedBirthInput;
  readonly label: string;
  readonly confirmed: boolean;
  readonly effectiveLockedBranch: number | null;
  readonly temporal: NormalizedBirthTemporal;
  readonly bazi: BaziChartIR;
  readonly gengVariant: GengSihuaVariant;
  readonly ziwei: ZiweiChartIR | null;
  readonly multiSihua: ZiweiMultiLayerSihuaIR | null;
  readonly palaceByBranch: Map<number, ZiweiPalaceIR>;
}

interface BranchRelation {
  readonly isSame: boolean;
  readonly isLucHop: boolean;
  readonly isTamHop: boolean;
  readonly isLucXung: boolean;
  readonly isLucHai: boolean;
  readonly tuongHinhSubtype: string | null;
}

interface YearScanEntry {
  readonly year: number;
  readonly canChiVi: string;
  readonly score: number;
  readonly positiveNotes: string[];
  readonly cautionNotes: string[];
}

function clampInt(value: number, min: number, max: number): number {
  const clamped = Math.max(min, Math.min(max, Math.round(value)));
  return clamped === 0 ? 0 : clamped;
}

function uniqueStrings(items: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const item = raw.trim();
    if (!item || seen.has(item)) continue;
    seen.add(item);
    out.push(item);
  }
  return out;
}

function fiveElementRelation(
  elA: string,
  elB: string,
): 'TY_HOA' | 'A_SINH_B' | 'B_SINH_A' | 'A_KHAC_B' | 'B_KHAC_A' {
  const iA = ELEMENT_INDEX[elA];
  const iB = ELEMENT_INDEX[elB];
  if (iA === undefined || iB === undefined || iA === iB) return 'TY_HOA';
  if ((iA + 1) % 5 === iB) return 'A_SINH_B';
  if ((iB + 1) % 5 === iA) return 'B_SINH_A';
  if ((iA + 2) % 5 === iB) return 'A_KHAC_B';
  return 'B_KHAC_A';
}

function getStrongElements(bazi: BaziChartIR): string[] {
  return Object.entries(bazi.elementScoresBps)
    .filter(([, bps]) => bps >= 2000)
    .sort((a, b) => b[1] - a[1])
    .map(([el]) => el);
}

function analyzeBranchPair(branchA: number, branchB: number): BranchRelation {
  const bA = floorMod(branchA, 12);
  const bB = floorMod(branchB, 12);
  const catalog = loadBaziAxiom().interactionsCatalog;

  const isLucHop = (catalog?.lucHop ?? []).some(
    ([x, y]) => (x === bA && y === bB) || (x === bB && y === bA),
  );
  const isTamHop =
    bA !== bB &&
    (catalog?.tamHop ?? []).some(
      ([x, y, z]) =>
        (x === bA || y === bA || z === bA) && (x === bB || y === bB || z === bB),
    );
  const isLucXung = (bA + 6) % 12 === bB;
  const isLucHai = (catalog?.lucHai ?? []).some(
    ([x, y]) => (x === bA && y === bB) || (x === bB && y === bA),
  );
  const hinhRule = (catalog?.tamHinhRules ?? []).find(
    ([x, y]) => (x === bA && y === bB) || (x === bB && y === bA),
  );
  const tuongHinhSubtype = hinhRule
    ? (HINH_SUBTYPE_LABELS_VI[hinhRule[2]] ?? hinhRule[2])
    : null;

  return {
    isSame: bA === bB,
    isLucHop,
    isTamHop,
    isLucXung,
    isLucHai,
    tuongHinhSubtype,
  };
}

function isStemKhacOrXung(stemA: number, stemB: number): { isXung: boolean; isKhac: boolean } {
  const sA = floorMod(stemA, 10);
  const sB = floorMod(stemB, 10);
  const isXung = Math.abs(sA - sB) === 6;
  const eA = stemElementIndex(sA);
  const eB = stemElementIndex(sB);
  const isKhac = isXung || (eA + 2) % 5 === eB || (eB + 2) % 5 === eA;
  return { isXung, isKhac };
}

function getNguHopInfo(stemA: number, stemB: number) {
  const sA = floorMod(stemA, 10);
  const sB = floorMod(stemB, 10);
  const lo = Math.min(sA, sB);
  const hi = Math.max(sA, sB);
  return NGU_HOP_BY_PAIR[`${lo}-${hi}`] ?? null;
}

function cloneAndApplyGengVariant(
  rawZiwei: ZiweiChartIR,
  temporal: NormalizedBirthTemporal,
  gengVariant: GengSihuaVariant,
): ZiweiChartIR {
  const ziwei = structuredClone(rawZiwei);
  if (gengVariant === 'default') return ziwei;

  if (temporal.pillars.lunarYearPillar.stemIndex === 6) {
    const placements = resolveSihuaPlacements(ziwei, 6, gengVariant);
    const map = new Map<string, SihuaTransform>(
      placements.map((p) => [p.starName, p.transform]),
    );
    for (const pal of ziwei.palaces) {
      for (const group of [pal.majorStars, pal.minorStars, pal.borrowedMajorStars]) {
        for (const star of group) {
          star.sihuaTransform = map.get(star.name) ?? null;
        }
      }
    }
  }
  if (ziwei.luuNien && ziwei.luuNien.yearStemIndex === 6) {
    ziwei.luuNien.luuNienSihua = resolveSihuaPlacements(ziwei, 6, gengVariant);
  }
  return ziwei;
}

function compilePersonContext(
  input: ValidatedBirthInput,
  fallbackLabel: string,
  targetYear: number,
  activeSilo: ActiveSiloMode,
): CompiledPersonContext {
  const confirmed = !isUnconfirmedHourMode(input);
  const effectiveInput = canonicalizeBirthInputForInvariant(input, !confirmed);
  const resolved = resolveChartTime(
    effectiveInput,
    confirmed ? input.lockedShichenBranch : null,
    !confirmed,
  );
  const temporal = resolved.effectiveTemporal;
  const includeBacPhai = activeSilo === 'bac-phai-phi-tinh';

  const rawChart = compileChartIR({
    temporal,
    gender: effectiveInput.gender,
    targetYear,
    ...(includeBacPhai ? { includeBacPhaiPhiTinh: true } : {}),
  });

  const bazi = confirmed
    ? rawChart.bazi
    : projectInvariantThreePillarBazi(rawChart.bazi);
  const gengVariant: GengSihuaVariant = input.gengSihuaVariant ?? 'default';

  let effectiveLockedBranch: number | null = null;
  if (confirmed) {
    if (input.hourCertaintyMode === 'EXACT_TIME') {
      const requested = resolveRequestedShichenBranch(effectiveInput, resolved.baseTemporal);
      effectiveLockedBranch =
        input.lockedShichenBranch !== null && input.lockedShichenBranch !== requested
          ? input.lockedShichenBranch
          : null;
    } else {
      effectiveLockedBranch = input.lockedShichenBranch;
    }
  }

  let ziwei: ZiweiChartIR | null = null;
  let multiSihua: ZiweiMultiLayerSihuaIR | null = null;
  const palaceByBranch = new Map<number, ZiweiPalaceIR>();

  if (confirmed) {
    const rawZiwei =
      activeSilo === 'toan-thu'
        ? rawChart.ziweiToanThu
        : activeSilo === 'bac-phai-phi-tinh'
          ? (rawChart.ziweiBacPhaiPhiTinh ?? rawChart.ziweiToanThu)
          : rawChart.ziweiNamPhai;
    ziwei = cloneAndApplyGengVariant(rawZiwei, temporal, gengVariant);
    multiSihua = analyzeZiweiMultiLayerSihua(ziwei, temporal, {
      targetYear,
      gengVariant,
    });
    for (const p of ziwei.palaces) {
      palaceByBranch.set(p.branchIndex, p);
    }
  }

  return {
    rawInput: input,
    effectiveInput,
    label: input.fullName.trim() || fallbackLabel,
    confirmed,
    effectiveLockedBranch,
    temporal,
    bazi,
    gengVariant,
    ziwei,
    multiSihua,
    palaceByBranch,
  };
}

function getEffectiveMajors(
  palace: ZiweiPalaceIR | undefined,
  palaceByBranch: ReadonlyMap<number, ZiweiPalaceIR>,
): ZiweiStarIR[] {
  if (!palace) return [];
  if (!palace.voChinhDieu && palace.majorStars.length > 0) {
    return palace.majorStars;
  }
  if (palace.borrowedMajorStars.length > 0) {
    return palace.borrowedMajorStars;
  }
  const opp = palaceByBranch.get((palace.branchIndex + 6) % 12);
  return opp?.majorStars ?? [];
}

function classifyArchetype(
  menhMajors: readonly ZiweiStarIR[],
): HopBanPersonSummaryIR['archetypeId'] {
  const names = new Set(menhMajors.map((s) => s.name));
  if (names.has('Thất Sát') || names.has('Phá Quân') || names.has('Tham Lang')) {
    return 'SAT_PHA_THAM';
  }
  if (
    names.has('Tử Vi') ||
    names.has('Thiên Phủ') ||
    names.has('Vũ Khúc') ||
    names.has('Thiên Tướng')
  ) {
    return 'TU_PHU_VU_TUONG';
  }
  if (
    names.has('Thiên Cơ') ||
    names.has('Thái Âm') ||
    names.has('Thiên Đồng') ||
    names.has('Thiên Lương')
  ) {
    return 'CO_NGUYET_DONG_LUONG';
  }
  if (names.has('Cự Môn') || names.has('Thái Dương')) {
    return 'CU_NHAT';
  }
  return 'HON_HOP';
}

function formatBaziThreePillarsVi(bazi: BaziChartIR): string {
  return `${bazi.yearPillar.pillar.labelVi} · ${bazi.monthPillar.pillar.labelVi} · ${bazi.dayPillar.pillar.labelVi}`;
}

function buildPersonSummary(ctx: CompiledPersonContext): ExtendedHopBanPersonSummary {
  const syn = ctx.bazi.dungThanSynthesis;
  const baseBazi = {
    label: ctx.label,
    gender: ctx.effectiveInput.gender,
    lunarYearCanChiVi: ctx.temporal.pillars.lunarYearPillar.labelVi,
    napAmVi: ctx.bazi.yearPillar.napAmVi,
    dayMasterVi: ctx.bazi.dayMasterStemVi,
    dayMasterElementVi: ctx.bazi.dayMasterElementVi,
    dungThanElementVi: syn.dungThanElementVi,
    hyThanElementVi: syn.hyThanElementVi,
    kyThanElementsVi: [...syn.kyThanElementsVi],
    dungThanPriorityMode: syn.priorityMode,
    specialPattern: syn.specialPattern,
    hasConfirmedHour: ctx.confirmed,
    lockedShichenBranch: ctx.effectiveLockedBranch,
    baziThreePillarsVi: formatBaziThreePillarsVi(ctx.bazi),
  };

  if (!ctx.confirmed || !ctx.ziwei) {
    return {
      ...baseBazi,
      cucNameVi: 'Chưa áp dụng (thiếu giờ sinh)',
      archetypeId: 'HON_HOP',
      archetypeLabelVi: 'Chưa áp dụng (thiếu giờ sinh)',
      menhBranchVi: 'Chưa rõ giờ',
      menhMajorStars: [],
      phuTheMajorStars: [],
      phucDucMajorStars: [],
      quanLocMajorStars: [],
      taiBachMajorStars: [],
      phuMauMajorStars: [],
      tuTucMajorStars: [],
      noBocMajorStars: [],
      huynhDeMajorStars: [],
      activeDaiHanRange: 'Chưa áp dụng (thiếu giờ sinh)',
      activeDaiHanPalaceName: 'Chưa áp dụng',
    };
  }

  const ziwei = ctx.ziwei;
  const majorNames = (palaceKey: string): string[] => {
    const pal =
      palaceKey === 'Mệnh'
        ? ctx.palaceByBranch.get(ziwei.menhBranch)
        : findZiweiPalace(ziwei, palaceKey);
    return getEffectiveMajors(pal, ctx.palaceByBranch).map((s) => s.name);
  };

  const menhPalace = ctx.palaceByBranch.get(ziwei.menhBranch);
  const menhEffective = getEffectiveMajors(menhPalace, ctx.palaceByBranch);
  const archetypeId = classifyArchetype(menhEffective);
  const dhBranch = ziwei.luuNien?.activeDaiHanPalaceBranch ?? null;
  const dhPalace = dhBranch !== null ? ctx.palaceByBranch.get(dhBranch) : undefined;

  return {
    ...baseBazi,
    cucNameVi: ziwei.cucNameVi,
    archetypeId,
    archetypeLabelVi: ARCHETYPE_LABELS_VI[archetypeId],
    menhBranchVi: menhPalace?.branchVi ?? BRANCHES_VI[ziwei.menhBranch] ?? '',
    menhMajorStars: majorNames('Mệnh'),
    phuTheMajorStars: majorNames('Phu Thê'),
    phucDucMajorStars: majorNames('Phúc Đức'),
    quanLocMajorStars: majorNames('Quan Lộc'),
    taiBachMajorStars: majorNames('Tài Bạch'),
    phuMauMajorStars: majorNames('Phụ Mẫu'),
    tuTucMajorStars: majorNames('Tử Tức'),
    noBocMajorStars: majorNames('Nô Bộc'),
    huynhDeMajorStars: majorNames('Huynh Đệ'),
    activeDaiHanRange: dhPalace
      ? `${dhPalace.daiHanStartAge}–${dhPalace.daiHanEndAge}t`
      : 'Tiểu vận khởi đầu',
    activeDaiHanPalaceName: dhPalace?.palaceName ?? 'Mệnh',
  };
}

function getTargetModePalaceSpec(
  mode: ExtendedHopBanMode,
  yearA: number,
  yearB: number,
): { palaceA: string; palaceB: string } {
  switch (mode) {
    case 'HON_NHAN':
      return { palaceA: 'Phu Thê', palaceB: 'Phu Thê' };
    case 'HOP_TAC':
      return { palaceA: 'Quan Lộc', palaceB: 'Quan Lộc' };
    case 'BAN_BE_DONG_NGHIEP':
      return { palaceA: 'Nô Bộc', palaceB: 'Nô Bộc' };
    case 'CHA_ME_CON_CAI':
      return yearA <= yearB
        ? { palaceA: 'Tử Tức', palaceB: 'Phụ Mẫu' }
        : { palaceA: 'Phụ Mẫu', palaceB: 'Tử Tức' };
  }
}

function classifyFlightForMode(
  mode: ExtendedHopBanMode,
  transform: SihuaTransform,
  targetPalaceNorm: string,
  oppPalaceNorm: string,
): 'CAT' | 'TRUNG' | 'CANH_BAO' {
  const policy = MODE_PHI_HOA_POLICIES[mode];
  if (transform === 'Hóa Kỵ') {
    if (
      policy.directKyWarn.has(targetPalaceNorm) ||
      policy.oppositeKyWarnTargets.has(oppPalaceNorm)
    ) {
      return 'CANH_BAO';
    }
    return 'TRUNG';
  }
  return policy.directCat.has(targetPalaceNorm) ? 'CAT' : 'TRUNG';
}

function buildFlightNoteForMode(params: {
  mode: ExtendedHopBanMode;
  impact: 'CAT' | 'TRUNG' | 'CANH_BAO';
  fromLabel: string;
  toLabel: string;
  stemVi: string;
  transform: SihuaTransform;
  starName: string;
  targetPalaceNorm: string;
  oppPalaceNorm: string;
  sourceLayer: HopBanPhiHoaLayer;
  sourcePalaceName: string;
  isTuHoaCollision: boolean;
  isSongKyCollision: boolean;
}): string {
  const {
    mode,
    impact,
    fromLabel,
    toLabel,
    stemVi,
    transform,
    starName,
    targetPalaceNorm,
    oppPalaceNorm,
    sourceLayer,
    sourcePalaceName,
    isTuHoaCollision,
    isSongKyCollision,
  } = params;

  const layerPrefix =
    sourceLayer === 'SINH_NIEN'
      ? `Can năm (${stemVi})`
      : sourceLayer === 'CUNG_MENH'
        ? `Cung Mệnh (${stemVi})`
        : sourceLayer === 'LAI_NHAN_CUNG'
          ? `Lai Nhân Cung ${sourcePalaceName} (${stemVi})`
          : `Cung ${sourcePalaceName} (${stemVi})`;

  const collisionSuffix = [
    isSongKyCollision ? 'tạo Song Kỵ cộng hưởng' : '',
    isTuHoaCollision ? 'chạm Tự Hóa tại cung' : '',
  ]
    .filter(Boolean)
    .join(', ');
  const tailNote = collisionSuffix ? ` (${collisionSuffix})` : '';

  if (transform === 'Hóa Kỵ') {
    if (impact === 'TRUNG') {
      const scopeHint =
        mode === 'HOP_TAC'
          ? 'ít động trực tiếp tới trục công việc Quan – Tài – Nô Bộc'
          : mode === 'BAN_BE_DONG_NGHIEP'
            ? 'nằm ngoài vùng tương tác bằng hữu – đồng nghiệp chính'
            : mode === 'CHA_ME_CON_CAI'
              ? 'thuộc phương diện riêng tư ngoài trục Phụ Mẫu – Tử Tức'
              : 'ít xung trực tiếp trục trọng tâm';
      return `${fromLabel} từ ${layerPrefix} phi Hóa Kỵ (${starName}) vào ${targetPalaceNorm} của ${toLabel}${tailNote}: ${scopeHint}, giữ mức trung bình.`;
    }
    const modeCaution =
      mode === 'HON_NHAN'
        ? oppPalaceNorm === 'Phu Thê' && targetPalaceNorm !== 'Phu Thê'
          ? `vào ${targetPalaceNorm} (xung chiếu Phu Thê) — dễ lệch kỳ vọng hoặc căng thẳng lời nói`
          : `vào ${targetPalaceNorm} — cần đối thoại thẳng thắn để tránh tích tụ hiểu lầm`
        : mode === 'HOP_TAC'
          ? `vào ${targetPalaceNorm} — cần điều khoản minh bạch và ranh giới trách nhiệm rõ ràng`
          : mode === 'BAN_BE_DONG_NGHIEP'
            ? `vào ${targetPalaceNorm} — dễ vướng hiểu lầm giao tiếp hoặc tranh công ngầm`
            : `vào ${targetPalaceNorm} — cần giảm kỳ vọng áp đặt và giữ tôn trọng nhịp riêng`;
    return `${fromLabel} từ ${layerPrefix} phi Hóa Kỵ (${starName}) ${modeCaution} với ${toLabel}${tailNote}.`;
  }

  if (impact === 'CAT') {
    const modeBenefit =
      mode === 'HON_NHAN'
        ? transform === 'Hóa Lộc'
          ? 'tăng tình cảm ấm áp và duyên gắn bó'
          : transform === 'Hóa Khoa'
            ? 'hóa giải va chạm bằng sự thấu hiểu'
            : 'tạo lực đồng lòng gánh vác gia đạo'
        : mode === 'HOP_TAC'
          ? transform === 'Hóa Lộc'
            ? 'khơi thông tài lộc và cơ hội sinh lời'
            : transform === 'Hóa Khoa'
              ? 'tăng chữ tín và minh bạch chuyên môn'
              : 'thúc đẩy quyết đoán và hiệu suất thực thi'
          : mode === 'BAN_BE_DONG_NGHIEP'
            ? transform === 'Hóa Lộc'
              ? 'tạo thiện cảm, dễ chia sẻ cơ hội quý nhân'
              : transform === 'Hóa Khoa'
                ? 'tôn trọng tri thức và hỗ trợ bền lâu'
                : 'phối hợp ăn ý trong việc chung'
            : transform === 'Hóa Lộc'
              ? 'tăng ấm áp và sự nâng đỡ tự nhiên'
              : transform === 'Hóa Khoa'
                ? 'thuận truyền đạt kinh nghiệm và nếp nhà'
                : 'tăng điểm tựa vững vàng giữa hai thế hệ';
    return `${fromLabel} từ ${layerPrefix} phi ${transform} (${starName}) nhập ${targetPalaceNorm} của ${toLabel}${tailNote}: ${modeBenefit}.`;
  }

  return `${fromLabel} từ ${layerPrefix} phi ${transform} (${starName}) → ${targetPalaceNorm} của ${toLabel}${tailNote}.`;
}

function enrichSingleFlight(params: {
  placement: ZiweiSihuaPlacementIR;
  direction: 'A_TO_B' | 'B_TO_A';
  fromCtx: CompiledPersonContext;
  toCtx: CompiledPersonContext;
  stemIndex: number;
  sourceLayer: HopBanPhiHoaLayer;
  sourcePalaceName: string;
  activeDisplayMode: ExtendedHopBanMode;
  senderKysInTarget: ReadonlySet<number>;
}): ExtendedHopBanCrossPhiHoaFlight {
  const {
    placement,
    direction,
    fromCtx,
    toCtx,
    stemIndex,
    sourceLayer,
    sourcePalaceName,
    activeDisplayMode,
    senderKysInTarget,
  } = params;

  const targetBranch = floorMod(placement.branchIndex, 12);
  const oppBranch = (targetBranch + 6) % 12;
  const targetPalace = toCtx.palaceByBranch.get(targetBranch);
  const oppPalace = toCtx.palaceByBranch.get(oppBranch);
  const targetPalaceNorm = normalizePalaceKey(placement.palaceName);
  const oppPalaceNorm = normalizePalaceKey(oppPalace?.palaceName ?? '');
  const stemVi = STEMS_VI[floorMod(stemIndex, 10)] ?? '';

  const tuHoaInfo = toCtx.multiSihua?.tuHoaByBranch[targetBranch];
  const isTuHoaCollision = Boolean(
    tuHoaInfo &&
      (tuHoaInfo.selfTransforms.some(
        (t) => t.transform === placement.transform || t.transform === 'Hóa Kỵ',
      ) ||
        tuHoaInfo.oppositeOutwardTransforms.some(
          (t) => t.transform === placement.transform || t.transform === 'Hóa Kỵ',
        ) ||
        (placement.transform === 'Hóa Kỵ' && tuHoaInfo.tuHoaClass !== 'NONE')),
  );

  const targetHasNatalKyAtBranchOrOpp =
    [targetPalace, oppPalace].some((pal) =>
      pal
        ? [...pal.majorStars, ...pal.minorStars].some((s) => s.sihuaTransform === 'Hóa Kỵ')
        : false,
    ) ||
    Boolean(
      tuHoaInfo &&
        (tuHoaInfo.selfTransforms.some((t) => t.transform === 'Hóa Kỵ') ||
          tuHoaInfo.oppositeOutwardTransforms.some((t) => t.transform === 'Hóa Kỵ')),
    );

  const isSongKyCollision =
    placement.transform === 'Hóa Kỵ' &&
    (targetHasNatalKyAtBranchOrOpp ||
      senderKysInTarget.has(targetBranch) ||
      senderKysInTarget.has(oppBranch));

  const impactByMode = {} as Record<ExtendedHopBanMode, 'CAT' | 'TRUNG' | 'CANH_BAO'>;
  const noteByMode = {} as Record<ExtendedHopBanMode, string>;

  for (const m of ALL_MODES) {
    const impact = classifyFlightForMode(
      m,
      placement.transform,
      targetPalaceNorm,
      oppPalaceNorm,
    );
    impactByMode[m] = impact;
    noteByMode[m] = buildFlightNoteForMode({
      mode: m,
      impact,
      fromLabel: fromCtx.label,
      toLabel: toCtx.label,
      stemVi,
      transform: placement.transform,
      starName: placement.starName,
      targetPalaceNorm,
      oppPalaceNorm,
      sourceLayer,
      sourcePalaceName,
      isTuHoaCollision,
      isSongKyCollision,
    });
  }

  return {
    direction,
    fromPersonLabel: fromCtx.label,
    toPersonLabel: toCtx.label,
    stemIndex: floorMod(stemIndex, 10),
    stemVi,
    transform: placement.transform,
    starName: placement.starName,
    targetBranchIndex: targetBranch,
    targetBranchVi: placement.branchVi,
    targetPalaceName: targetPalaceNorm,
    impact: impactByMode[activeDisplayMode],
    noteVi: noteByMode[activeDisplayMode],
    sourceLayer,
    sourcePalaceName,
    isTuHoaCollision,
    isSongKyCollision,
    impactByMode,
    noteByMode,
  };
}

function buildLayerFlights(params: {
  ctxA: CompiledPersonContext;
  ctxB: CompiledPersonContext;
  stemA: number;
  palaceNameA: string;
  stemB: number;
  palaceNameB: string;
  sourceLayer: HopBanPhiHoaLayer;
  activeDisplayMode: ExtendedHopBanMode;
  aKysInB: ReadonlySet<number>;
  bKysInA: ReadonlySet<number>;
}): ExtendedHopBanCrossPhiHoaFlight[] {
  const {
    ctxA,
    ctxB,
    stemA,
    palaceNameA,
    stemB,
    palaceNameB,
    sourceLayer,
    activeDisplayMode,
    aKysInB,
    bKysInA,
  } = params;
  if (!ctxA.ziwei || !ctxB.ziwei) return [];

  const aToB = resolveSihuaPlacements(ctxB.ziwei, stemA, ctxA.gengVariant).map((placement) =>
    enrichSingleFlight({
      placement,
      direction: 'A_TO_B',
      fromCtx: ctxA,
      toCtx: ctxB,
      stemIndex: stemA,
      sourceLayer,
      sourcePalaceName: palaceNameA,
      activeDisplayMode,
      senderKysInTarget: aKysInB,
    }),
  );

  const bToA = resolveSihuaPlacements(ctxA.ziwei, stemB, ctxB.gengVariant).map((placement) =>
    enrichSingleFlight({
      placement,
      direction: 'B_TO_A',
      fromCtx: ctxB,
      toCtx: ctxA,
      stemIndex: stemB,
      sourceLayer,
      sourcePalaceName: palaceNameB,
      activeDisplayMode,
      senderKysInTarget: bKysInA,
    }),
  );

  return [...aToB, ...bToA];
}

function collectSenderKyBranches(
  fromCtx: CompiledPersonContext,
  toZiwei: ZiweiChartIR,
  stems: readonly number[],
): Map<number, number> {
  const counts = new Map<number, number>();
  for (const stem of stems) {
    const ky = resolveSihuaPlacements(toZiwei, stem, fromCtx.gengVariant).find(
      (p) => p.transform === 'Hóa Kỵ',
    );
    if (ky) {
      const br = floorMod(ky.branchIndex, 12);
      counts.set(br, (counts.get(br) ?? 0) + 1);
    }
  }
  return counts;
}

function computeMultiLayerAndBacPhai(
  ctxA: CompiledPersonContext,
  ctxB: CompiledPersonContext,
  activeSilo: ActiveSiloMode,
  activeDisplayMode: ExtendedHopBanMode,
): {
  sinhNienFlights: ExtendedHopBanCrossPhiHoaFlight[];
  layeredPhiHoaFlights: Record<ExtendedHopBanMode, ExtendedHopBanCrossPhiHoaFlight[]>;
  bacPhaiAnalysis: HopBanBacPhaiAnalysis | null;
} {
  if (!ctxA.ziwei || !ctxB.ziwei) {
    return {
      sinhNienFlights: [],
      layeredPhiHoaFlights: {
        HON_NHAN: [],
        HOP_TAC: [],
        CHA_ME_CON_CAI: [],
        BAN_BE_DONG_NGHIEP: [],
      },
      bacPhaiAnalysis: null,
    };
  }

  const sinhStemA = ctxA.temporal.pillars.lunarYearPillar.stemIndex;
  const sinhStemB = ctxB.temporal.pillars.lunarYearPillar.stemIndex;
  const menhPalA = ctxA.palaceByBranch.get(ctxA.ziwei.menhBranch);
  const menhPalB = ctxB.palaceByBranch.get(ctxB.ziwei.menhBranch);
  const menhStemA = menhPalA?.stemIndex ?? sinhStemA;
  const menhStemB = menhPalB?.stemIndex ?? sinhStemB;

  const isBacPhai = activeSilo === 'bac-phai-phi-tinh';
  const lnA = ctxA.multiSihua?.laiNhanCung;
  const lnB = ctxB.multiSihua?.laiNhanCung;

  // Identify branches hit >= 2 times by sender's core Hóa Kỵ layers
  const aCoreStems = [sinhStemA, menhStemA, ...(isBacPhai && lnA ? [lnA.stemIndex] : [])];
  const bCoreStems = [sinhStemB, menhStemB, ...(isBacPhai && lnB ? [lnB.stemIndex] : [])];
  const aKyCounts = collectSenderKyBranches(ctxA, ctxB.ziwei, aCoreStems);
  const bKyCounts = collectSenderKyBranches(ctxB, ctxA.ziwei, bCoreStems);
  const aMultiKys = new Set([...aKyCounts.entries()].filter(([, n]) => n >= 2).map(([b]) => b));
  const bMultiKys = new Set([...bKyCounts.entries()].filter(([, n]) => n >= 2).map(([b]) => b));

  const sinhNienFlights = buildLayerFlights({
    ctxA,
    ctxB,
    stemA: sinhStemA,
    palaceNameA: 'Năm sinh',
    stemB: sinhStemB,
    palaceNameB: 'Năm sinh',
    sourceLayer: 'SINH_NIEN',
    activeDisplayMode,
    aKysInB: aMultiKys,
    bKysInA: bMultiKys,
  });

  const menhFlights = buildLayerFlights({
    ctxA,
    ctxB,
    stemA: menhStemA,
    palaceNameA: 'Mệnh',
    stemB: menhStemB,
    palaceNameB: 'Mệnh',
    sourceLayer: 'CUNG_MENH',
    activeDisplayMode,
    aKysInB: aMultiKys,
    bKysInA: bMultiKys,
  });

  const laiNhanFlights =
    isBacPhai && lnA && lnB
      ? buildLayerFlights({
          ctxA,
          ctxB,
          stemA: lnA.stemIndex,
          palaceNameA: lnA.primaryPalaceName,
          stemB: lnB.stemIndex,
          palaceNameB: lnB.primaryPalaceName,
          sourceLayer: 'LAI_NHAN_CUNG',
          activeDisplayMode,
          aKysInB: aMultiKys,
          bKysInA: bMultiKys,
        })
      : [];

  const layeredPhiHoaFlights = {} as Record<
    ExtendedHopBanMode,
    ExtendedHopBanCrossPhiHoaFlight[]
  >;
  for (const m of ALL_MODES) {
    const spec = getTargetModePalaceSpec(m, ctxA.rawInput.year, ctxB.rawInput.year);
    const palA = findZiweiPalace(ctxA.ziwei, spec.palaceA);
    const palB = findZiweiPalace(ctxB.ziwei, spec.palaceB);
    const chuyênFlights = buildLayerFlights({
      ctxA,
      ctxB,
      stemA: palA?.stemIndex ?? menhStemA,
      palaceNameA: normalizePalaceKey(palA?.palaceName ?? spec.palaceA),
      stemB: palB?.stemIndex ?? menhStemB,
      palaceNameB: normalizePalaceKey(palB?.palaceName ?? spec.palaceB),
      sourceLayer: 'CUNG_CHUYEN_TRACH',
      activeDisplayMode: m,
      aKysInB: aMultiKys,
      bKysInA: bMultiKys,
    });

    const combined = [...sinhNienFlights, ...menhFlights, ...chuyênFlights, ...laiNhanFlights].map(
      (fl) => ({
        ...fl,
        impact: fl.impactByMode?.[m] ?? fl.impact,
        noteVi: fl.noteByMode?.[m] ?? fl.noteVi,
      }),
    );
    layeredPhiHoaFlights[m] = combined;
  }

  let bacPhaiAnalysis: HopBanBacPhaiAnalysis | null = null;
  if (isBacPhai && lnA && lnB) {
    const allBacPhaiFlights = layeredPhiHoaFlights[activeDisplayMode];
    const laiNhanCrossHighlightsVi = uniqueStrings(
      laiNhanFlights
        .filter((f) => f.transform === 'Hóa Lộc' || f.transform === 'Hóa Khoa' || f.transform === 'Hóa Quyền')
        .slice(0, 4)
        .map(
          (f) =>
            `${f.fromPersonLabel} (Lai Nhân ${f.sourcePalaceName ?? 'Cung'}) phi ${f.transform} (${f.starName}) → ${f.targetPalaceName} của ${f.toPersonLabel}.`,
        ),
    );
    if (laiNhanCrossHighlightsVi.length === 0) {
      laiNhanCrossHighlightsVi.push(
        `Lai Nhân Cung ${ctxA.label} tại ${lnA.primaryPalaceName} (${lnA.theDung.theRoleVi}); ${ctxB.label} tại ${lnB.primaryPalaceName} (${lnB.theDung.theRoleVi}).`,
      );
    }

    const tuHoaCollisionsVi = uniqueStrings(
      allBacPhaiFlights
        .filter((f) => f.isTuHoaCollision)
        .slice(0, 6)
        .map(
          (f) =>
            `${f.fromPersonLabel} phi ${f.transform} (${f.starName}) chạm Tự Hóa tại cung ${f.targetPalaceName} (${f.targetBranchVi}) của ${f.toPersonLabel}.`,
        ),
    );

    const songKyAlertsVi = uniqueStrings(
      allBacPhaiFlights
        .filter((f) => f.isSongKyCollision)
        .slice(0, 6)
        .map(
          (f) =>
            `${f.fromPersonLabel} phi Hóa Kỵ (${f.starName}) vào ${f.targetPalaceName} (${f.targetBranchVi}) của ${f.toPersonLabel} tạo Song Kỵ cộng hưởng.`,
        ),
    );

    bacPhaiAnalysis = {
      personALaiNhanPalace: `${lnA.primaryPalaceName} (${lnA.primaryBranchVi}, can ${lnA.stemVi})`,
      personBLaiNhanPalace: `${lnB.primaryPalaceName} (${lnB.primaryBranchVi}, can ${lnB.stemVi})`,
      laiNhanCrossHighlightsVi,
      tuHoaCollisionsVi,
      songKyAlertsVi,
    };
  }

  return {
    sinhNienFlights,
    layeredPhiHoaFlights,
    bacPhaiAnalysis,
  };
}

function computePalaceSuperposition(
  ctxA: CompiledPersonContext,
  ctxB: CompiledPersonContext,
): HopBanPalaceSuperposition | null {
  if (!ctxA.ziwei || !ctxB.ziwei) return null;
  const ziA = ctxA.ziwei;
  const ziB = ctxB.ziwei;

  const aMenhInBPalace = normalizePalaceKey(
    ctxB.palaceByBranch.get(ziA.menhBranch)?.palaceName ?? 'Mệnh',
  );
  const aThanInBPalace = normalizePalaceKey(
    ctxB.palaceByBranch.get(ziA.thanBranch)?.palaceName ?? 'Thân',
  );
  const bMenhInAPalace = normalizePalaceKey(
    ctxA.palaceByBranch.get(ziB.menhBranch)?.palaceName ?? 'Mệnh',
  );
  const bThanInAPalace = normalizePalaceKey(
    ctxA.palaceByBranch.get(ziB.thanBranch)?.palaceName ?? 'Thân',
  );

  const rel = analyzeBranchPair(ziA.menhBranch, ziB.menhBranch);
  const menhBranchRelationVi = rel.isSame
    ? 'Đồng cung Mệnh'
    : rel.isLucXung
      ? 'Lục Xung đối chiếu'
      : rel.isTamHop
        ? 'Tam Hợp đồng khí'
        : rel.isLucHop
          ? 'Lục Hợp tương thân'
          : rel.isLucHai
            ? 'Lục Hại dễ lệch nhịp'
            : rel.tuongHinhSubtype
              ? `Tương Hình (${rel.tuongHinhSubtype})`
              : 'Bình hòa giao hội';

  const brA = BRANCHES_VI[floorMod(ziA.menhBranch, 12)] ?? '';
  const brB = BRANCHES_VI[floorMod(ziB.menhBranch, 12)] ?? '';
  const notesVi = [
    `Mệnh ${ctxA.label} (${brA}) đóng tại cung ${aMenhInBPalace} của ${ctxB.label}; Thân cư tại ${aThanInBPalace}.`,
    `Mệnh ${ctxB.label} (${brB}) đóng tại cung ${bMenhInAPalace} của ${ctxA.label}; Thân cư tại ${bThanInAPalace}.`,
    `Địa chi hai cung Mệnh (${brA} – ${brB}) ở thế ${menhBranchRelationVi}.`,
  ];

  return {
    aMenhInBPalace,
    aThanInBPalace,
    bMenhInAPalace,
    bThanInAPalace,
    menhBranchRelationVi,
    notesVi,
  };
}

function evaluateBaziPillar4(
  ctxA: CompiledPersonContext,
  ctxB: CompiledPersonContext,
  mode: ExtendedHopBanMode,
  isInvariant3Pillar: boolean,
): ExtendedHopBanPillarScore {
  const baziA = ctxA.bazi;
  const baziB = ctxB.bazi;
  const synA = baziA.dungThanSynthesis;
  const synB = baziB.dungThanSynthesis;

  const strongA = getStrongElements(baziA);
  const strongB = getStrongElements(baziB);

  let delta = 0;
  const highlights: string[] = [];
  const cautions: string[] = [];

  const checkDungHy = (
    receiverLabel: string,
    syn: BaziChartIR['dungThanSynthesis'],
    supplierLabel: string,
    supplierBazi: BaziChartIR,
    supplierStrong: readonly string[],
  ): boolean => {
    const dung = syn.dungThanElementVi;
    const hy = syn.hyThanElementVi;
    const kySet = new Set(syn.kyThanElementsVi);
    const dungHySet = new Set([dung, hy]);

    let supplied = false;
    if (supplierStrong.includes(dung)) {
      delta += 3;
      supplied = true;
      highlights.push(
        `Khí vượng ${supplierStrong.filter((e) => e === dung)[0]} của ${supplierLabel} bổ trợ trực tiếp Dụng Thần ${dung} của ${receiverLabel}.`,
      );
    } else if (supplierStrong.includes(hy)) {
      delta += 2;
      supplied = true;
      highlights.push(
        `Hành ${hy} của ${supplierLabel} trợ Hỷ Thần ${hy} cho ${receiverLabel}.`,
      );
    }

    const dominant = supplierStrong[0];
    const kyCollision = supplierStrong.find(
      (el) =>
        ((supplierBazi.elementScoresBps[el] ?? 0) >= 2500 || el === dominant) &&
        kySet.has(el) &&
        !dungHySet.has(el),
    );
    if (kyCollision) {
      delta -= 2;
      cautions.push(
        `Khí trội ${kyCollision} của ${supplierLabel} chạm Kỵ Thần (${syn.kyThanElementsVi.join(', ')}) của ${receiverLabel}, dễ tạo áp lực ngũ hành khi gắn bó lâu dài.`,
      );
    }
    return supplied;
  };

  const bHelpsA = checkDungHy(ctxA.label, synA, ctxB.label, baziB, strongB);
  const aHelpsB = checkDungHy(ctxB.label, synB, ctxA.label, baziA, strongA);
  if (bHelpsA && aHelpsB) {
    delta += 1;
    highlights.push(
      `Dụng – Hỷ Thần hai chiều (${synA.dungThanElementVi} ↔ ${synB.dungThanElementVi}) tương trợ lẫn nhau.`,
    );
  }

  // Day Master Heaven Stem interactions
  const dmA = baziA.dayMasterStemIndex;
  const dmB = baziB.dayMasterStemIndex;
  const nguHop = getNguHopInfo(dmA, dmB);
  const dmStemCheck = isStemKhacOrXung(dmA, dmB);

  if (nguHop) {
    delta += mode === 'HON_NHAN' ? 2.5 : 2;
    highlights.push(`Nhật Chủ ${nguHop.classicalNameVi}, tự nhiên hút lực và dễ thông cảm.`);
  } else if (dmStemCheck.isXung) {
    delta -= 2;
    cautions.push(
      `Nhật Chủ ${baziA.dayMasterStemVi} – ${baziB.dayMasterStemVi} phạm Thiên Can Tương Xung, dễ bất đồng chủ kiến khi cùng quyết định.`,
    );
  } else {
    const dmRel = fiveElementRelation(baziA.dayMasterElementVi, baziB.dayMasterElementVi);
    if (dmRel === 'A_SINH_B' || dmRel === 'B_SINH_A') {
      delta += 1;
      highlights.push(
        `Nhật Chủ ${baziA.dayMasterStemVi} (${baziA.dayMasterElementVi}) – ${baziB.dayMasterStemVi} (${baziB.dayMasterElementVi}) ngũ hành tương sinh.`,
      );
    } else if (dmRel === 'TY_HOA') {
      delta += 0.5;
    } else {
      delta -= 1;
      cautions.push(
        `Nhật Chủ ${baziA.dayMasterStemVi} (${baziA.dayMasterElementVi}) – ${baziB.dayMasterStemVi} (${baziB.dayMasterElementVi}) tương khắc nhẹ, cần nhường bước khi tranh luận.`,
      );
    }
  }

  // Day Pillar & Year Pillar classical Earthly Branch + Thiên Khắc Địa Xung checks
  const evalPillarInteraction = (
    pA: BaziPillarDetailIR,
    pB: BaziPillarDetailIR,
    pillarTitle: string,
    weight: number,
  ) => {
    const pa = pA.pillar;
    const pb = pB.pillar;
    const rel = analyzeBranchPair(pa.branchIndex, pb.branchIndex);
    const stemPair = isStemKhacOrXung(pa.stemIndex, pb.stemIndex);
    const stemNguHop = getNguHopInfo(pa.stemIndex, pb.stemIndex);

    if (rel.isLucXung && stemPair.isKhac) {
      delta -= 2.5 * weight;
      cautions.push(
        `${pillarTitle} ${pa.labelVi} – ${pb.labelVi} phạm Thiên Khắc Địa Xung, dễ nảy sinh biến động hoặc va chạm gốc rễ.`,
      );
    } else if (stemNguHop && rel.isLucHop) {
      delta += 2.5 * weight;
      highlights.push(
        `${pillarTitle} ${pa.labelVi} – ${pb.labelVi} đắc cách Thiên Hợp Địa Hợp (Song Hợp Trụ: ${stemNguHop.classicalNameVi}, chi ${pa.branchVi} – ${pb.branchVi} Lục Hợp), nhân duyên gắn kết sâu và đồng nhịp cao.`,
      );
    } else {
      if (rel.isLucHop) {
        delta += 1.5 * weight;
        highlights.push(`${pillarTitle} ${pa.branchVi} – ${pb.branchVi} Lục Hợp, dễ giữ hòa khí.`);
      } else if (rel.isTamHop) {
        delta += 1.2 * weight;
        highlights.push(`${pillarTitle} ${pa.branchVi} – ${pb.branchVi} Tam Hợp, dễ chung chí hướng.`);
      }
      if (rel.isLucXung) {
        delta -= 1.5 * weight;
        cautions.push(
          `${pillarTitle} ${pa.branchVi} – ${pb.branchVi} Lục Xung, cần giữ khoảng đệm khi xử lý việc lớn.`,
        );
      }
    }

    if (rel.isLucHai) {
      delta -= 1.2 * weight;
      cautions.push(
        `${pillarTitle} ${pa.branchVi} – ${pb.branchVi} phạm Lục Hại, dễ nảy sinh hiểu lầm ngầm hoặc hụt kỳ vọng.`,
      );
    }
    if (rel.tuongHinhSubtype) {
      delta -= 1.2 * weight;
      cautions.push(
        `${pillarTitle} ${pa.branchVi} – ${pb.branchVi} phạm Tương Hình (${rel.tuongHinhSubtype}), cần tiết chế nóng vội và lời nói thẳng gắt.`,
      );
    }
  };

  evalPillarInteraction(baziA.dayPillar, baziB.dayPillar, 'Trụ Ngày', 1.0);
  evalPillarInteraction(baziA.yearPillar, baziB.yearPillar, 'Trụ Năm', 0.75);

  // Cross-chart 3-branch Tam Hình triad completion (strictly 3-pillar safe when unconfirmed)
  const collectChartBranches = (ctx: CompiledPersonContext): Set<number> => {
    const pillars = ctx.confirmed
      ? [ctx.bazi.yearPillar, ctx.bazi.monthPillar, ctx.bazi.dayPillar, ctx.bazi.hourPillar]
      : [ctx.bazi.yearPillar, ctx.bazi.monthPillar, ctx.bazi.dayPillar];
    return new Set(pillars.map((p) => floorMod(p.pillar.branchIndex, 12)));
  };
  const branchesA = collectChartBranches(ctxA);
  const branchesB = collectChartBranches(ctxB);
  const combinedBranches = new Set<number>([...branchesA, ...branchesB]);

  const TAM_HINH_TRIADS: ReadonlyArray<{
    branches: readonly [number, number, number];
    triadLabelVi: string;
    nameVi: string;
    guidanceVi: string;
  }> = [
    {
      branches: [2, 5, 8], // Dần – Tỵ – Thân
      triadLabelVi: 'Dần–Tỵ–Thân',
      nameVi: 'Vô Ân Chi Hình',
      guidanceVi:
        'dễ nảy sinh hiểu lầm ơn nghĩa hoặc nóng nảy khi áp lực; nên rõ ràng ranh giới và giữ lời nhẹ nhàng.',
    },
    {
      branches: [1, 10, 7], // Sửu – Tuất – Mùi
      triadLabelVi: 'Sửu–Tuất–Mùi',
      nameVi: 'Trì Thế Chi Hình',
      guidanceVi:
        'dễ cứng nhắc bảo thủ quan điểm khi tranh luận; nên chủ động lắng nghe và nhường bước đúng lúc.',
    },
  ];

  for (const triad of TAM_HINH_TRIADS) {
    const combinedFull = triad.branches.every((b) => combinedBranches.has(b));
    if (!combinedFull) continue;
    const aHasAll = triad.branches.every((b) => branchesA.has(b));
    const bHasAll = triad.branches.every((b) => branchesB.has(b));
    const aContrib = triad.branches.filter((b) => branchesA.has(b));
    const bContrib = triad.branches.filter((b) => branchesB.has(b));
    if (aContrib.length > 0 && bContrib.length > 0 && (!aHasAll || !bHasAll)) {
      delta -= 1.8;
      const aNames = aContrib.map((b) => BRANCHES_VI[b] ?? '').join(', ');
      const bNames = bContrib.map((b) => BRANCHES_VI[b] ?? '').join(', ');
      cautions.push(
        `Hợp trụ hai lá số ghép đủ Tam Hình ${triad.triadLabelVi} (${triad.nameVi}: ${ctxA.label} góp ${aNames}, ${ctxB.label} góp ${bNames}), ${triad.guidanceVi}`,
      );
    }
  }

  // Nạp Âm Bản Mệnh
  const napAmRel = fiveElementRelation(
    baziA.yearPillar.napAmElementVi,
    baziB.yearPillar.napAmElementVi,
  );
  if (napAmRel === 'A_SINH_B' || napAmRel === 'B_SINH_A') {
    delta += 1;
    highlights.push(
      `Nạp Âm Bản Mệnh tương sinh: ${baziA.yearPillar.napAmVi} (${baziA.yearPillar.napAmElementVi}) – ${baziB.yearPillar.napAmVi} (${baziB.yearPillar.napAmElementVi}).`,
    );
  } else if (napAmRel === 'TY_HOA') {
    delta += 0.5;
    highlights.push(
      `Nạp Âm Bản Mệnh đồng hành (${baziA.yearPillar.napAmElementVi}): ${baziA.yearPillar.napAmVi} – ${baziB.yearPillar.napAmVi}.`,
    );
  } else {
    delta -= 1;
    cautions.push(
      `Nạp Âm Bản Mệnh tương khắc: ${baziA.yearPillar.napAmVi} (${baziA.yearPillar.napAmElementVi}) – ${baziB.yearPillar.napAmVi} (${baziB.yearPillar.napAmElementVi}).`,
    );
  }

  // Mode-Specific Thập Thần
  const tgAB = computeTenGodIndex(dmA, dmB);
  const tgBA = computeTenGodIndex(dmB, dmA);
  const tgNames = loadBaziAxiom().tenGodsNamesVi;
  const tgABVi = tgNames[tgAB] ?? '';
  const tgBAVi = tgNames[tgBA] ?? '';

  if (mode === 'HON_NHAN') {
    const goodPairs = [5, 7]; // Chính Tài, Chính Quan
    const goodCount = [tgAB, tgBA].filter((idx) => goodPairs.includes(idx)).length;
    const clashCount = [tgAB, tgBA].filter((idx) => idx === 3 || idx === 6).length; // Thương Quan, Thất Sát
    if (goodCount > 0) {
      delta += goodCount === 2 ? 1.5 : 1;
      highlights.push(
        `Thập Thần Nhật Chủ (${tgABVi} / ${tgBAVi}) ứng Chính Tài – Chính Quan, thuận nghĩa phu thê và trách nhiệm gia đạo.`,
      );
    }
    if (clashCount > 0) {
      delta -= clashCount === 2 ? 1.5 : 1;
      cautions.push(
        `Thập Thần Nhật Chủ gặp ${tgABVi} / ${tgBAVi} (Thương Quan – Thất Sát), dễ đòi hỏi cao hoặc nói thẳng làm đối phương chạnh lòng.`,
      );
    }
  } else if (mode === 'HOP_TAC') {
    const hasThucThuong = [2, 3].includes(tgAB) || [2, 3].includes(tgBA);
    const hasTai = [4, 5].includes(tgAB) || [4, 5].includes(tgBA);
    const isTyKiep = tgAB === 0 || tgAB === 1 || tgBA === 0 || tgBA === 1;
    if (hasThucThuong || hasTai) {
      delta += hasThucThuong && hasTai ? 1.5 : 1;
      highlights.push(
        `Thập Thần cộng tác (${tgABVi} / ${tgBAVi}) tạo mạch Thực Thương sinh Tài, thuận khai thác giá trị và dòng tiền.`,
      );
    }
    if (isTyKiep) {
      delta -= tgAB === 1 || tgBA === 1 ? 1.5 : 1;
      cautions.push(
        `Nhật Chủ đồng hành Tỷ Kiếp (${tgABVi} / ${tgBAVi}) dễ vướng Tỷ Kiếp tranh tài nếu không tách bạch cổ phần và quyền quyết.`,
      );
    }
  } else if (mode === 'BAN_BE_DONG_NGHIEP') {
    const isTyKien = tgAB === 0 && tgBA === 0;
    const isKiepTai = tgAB === 1 || tgBA === 1;
    const hasThucTai = [2, 3, 4, 5].includes(tgAB) || [2, 3, 4, 5].includes(tgBA);
    if (isTyKien || hasThucTai) {
      delta += 1.5;
      highlights.push(
        isTyKien
          ? `Nhật Chủ đồng khí Tỷ Kiên (${tgABVi}), bạn bè – đồng nghiệp dễ đồng cảm, sát cánh ngang vai.`
          : `Thập Thần (${tgABVi} / ${tgBAVi}) thuận chia sẻ sáng kiến và hỗ trợ công việc.`,
      );
    }
    if (isKiepTai) {
      delta -= 1.5;
      cautions.push(
        `Thập Thần xuất hiện Kiếp Tài (${tgABVi} / ${tgBAVi}), nên giữ ranh giới công – tư rõ ràng để tránh cạnh tranh ngầm.`,
      );
    }
  } else {
    // CHA_ME_CON_CAI age-ordered
    const aIsParent = ctxA.rawInput.year <= ctxB.rawInput.year;
    const dmParent = aIsParent ? dmA : dmB;
    const dmChild = aIsParent ? dmB : dmA;
    const tgParentSeesChild = computeTenGodIndex(dmParent, dmChild);
    const tgChildSeesParent = computeTenGodIndex(dmChild, dmParent);
    const tgPCVi = tgNames[tgParentSeesChild] ?? '';
    const tgCPVi = tgNames[tgChildSeesParent] ?? '';

    const warmChild = tgChildSeesParent === 8 || tgChildSeesParent === 9 || tgChildSeesParent === 2;
    const warmParent = tgParentSeesChild === 2 || tgParentSeesChild === 8 || tgParentSeesChild === 9;
    const hardParent = tgParentSeesChild === 6 || tgParentSeesChild === 3;
    const hardChild = tgChildSeesParent === 6 || tgChildSeesParent === 3;

    if (warmChild || warmParent) {
      delta += warmChild && warmParent ? 1.5 : 1;
      highlights.push(
        `Thập Thần phụ tử (${tgPCVi} / ${tgCPVi}) thiên về Ấn Tinh – Thực Thần, thuận nâng đỡ và truyền nối nền nếp.`,
      );
    }
    if (hardParent || hardChild) {
      delta -= hardParent && hardChild ? 1.5 : 1;
      cautions.push(
        `Thập Thần phụ tử có nét Thất Sát / Thương Quan (${tgPCVi} / ${tgCPVi}), dễ có sự nghiêm khắc hoặc phản biện mạnh giữa hai thế hệ.`,
      );
    }
  }

  const maxScore = isInvariant3Pillar ? 70 : 15;
  const score = isInvariant3Pillar
    ? clampInt(40 + delta * 3.2, 12, 70)
    : clampInt(8 + delta, 2, 15);

  const ratio = score / maxScore;
  const verdictVi =
    ratio >= 0.78
      ? 'Bổ khuyết đắc lực'
      : ratio >= 0.56
        ? 'Cân bằng hài hòa'
        : ratio >= 0.38
          ? 'Có nét tương khắc nhẹ'
          : 'Cần điều hòa ngũ hành';

  return {
    id: 'bo_khuyet_bat_tu_ngu_hanh',
    titleVi: isInvariant3Pillar
      ? 'Bát Tự 3 Trụ, Dụng Thần & Tương Tác Can Chi'
      : 'Bổ Khuyết Bát Tự & Dụng Thần',
    score,
    maxScore,
    verdictVi,
    highlightsVi: uniqueStrings(highlights),
    cautionsVi: uniqueStrings(cautions),
    applicable: true,
  };
}

interface AnnualPersonSnapshot {
  readonly baziByYear: Map<number, BaziChartIR>;
  readonly ziweiByYear: Map<number, ZiweiChartIR>;
}

function buildAnnualSnapshots(
  ctx: CompiledPersonContext,
  targetYear: number,
  activeSilo: ActiveSiloMode,
  isInvariant3Pillar: boolean,
): AnnualPersonSnapshot {
  const baziByYear = new Map<number, BaziChartIR>();
  const ziweiByYear = new Map<number, ZiweiChartIR>();
  for (let offset = 0; offset < 4; offset++) {
    const yr = targetYear + offset;
    if (yr < 1900 || yr > 2100) continue;
    const rawBazi = castBaziChart(ctx.temporal, ctx.effectiveInput.gender, yr);
    baziByYear.set(yr, ctx.confirmed ? rawBazi : projectInvariantThreePillarBazi(rawBazi));
    if (!isInvariant3Pillar && ctx.confirmed) {
      ziweiByYear.set(yr, castZiweiChart(ctx.temporal, ctx.effectiveInput.gender, activeSilo, yr));
    }
  }
  return { baziByYear, ziweiByYear };
}

function scanFourYearsTiming(params: {
  ctxA: CompiledPersonContext;
  ctxB: CompiledPersonContext;
  snapA: AnnualPersonSnapshot;
  snapB: AnnualPersonSnapshot;
  mode: ExtendedHopBanMode;
  targetYear: number;
  isInvariant3Pillar: boolean;
}): {
  entries: YearScanEntry[];
  bestTimingHintVi: string;
  pillar5Score: number;
  pillar5Highlights: string[];
  pillar5Cautions: string[];
} {
  const { ctxA, ctxB, snapA, snapB, mode, targetYear, isInvariant3Pillar } = params;
  const modePolicy = MODE_PHI_HOA_POLICIES[mode];
  const entries: YearScanEntry[] = [];

  for (let offset = 0; offset < 4; offset++) {
    const yr = targetYear + offset;
    const yearStem = floorMod(yr - 4, 10);
    const yearBranch = floorMod(yr - 4, 12);
    const canChiVi = `${STEMS_VI[yearStem]} ${BRANCHES_VI[yearBranch]}`;
    const stemEl = STEM_ELEMENTS[yearStem]!;
    const branchEl = BRANCH_ELEMENTS[yearBranch]!;

    let yearScore = 0;
    const posNotes: string[] = [];
    const cautNotes: string[] = [];

    const evalPersonBaziYear = (ctx: CompiledPersonContext, snap: AnnualPersonSnapshot) => {
      const syn = ctx.bazi.dungThanSynthesis;
      const dung = syn.dungThanElementVi;
      const hy = syn.hyThanElementVi;
      const kySet = new Set(syn.kyThanElementsVi);

      const baziYear = snap.baziByYear.get(yr) ?? null;
      const ln = baziYear?.luuNien ?? null;

      if (stemEl === dung || branchEl === dung) {
        yearScore += 2.5;
        posNotes.push(`hành ${dung} của năm trợ Dụng Thần ${ctx.label}`);
      } else if (stemEl === hy || branchEl === hy) {
        yearScore += 1.5;
        posNotes.push(`hành ${hy} trợ Hỷ Thần ${ctx.label}`);
      }
      if (
        (kySet.has(stemEl) && stemEl !== dung && stemEl !== hy) ||
        (kySet.has(branchEl) && branchEl !== dung && branchEl !== hy)
      ) {
        yearScore -= 1.8;
        cautNotes.push(`khí năm chạm Kỵ Thần của ${ctx.label}`);
      }

      if (ln) {
        const tags = new Set(ln.interactions.summaryTags);
        if (tags.has('NGU_HOP') || tags.has('LUC_HOP') || tags.has('TAM_HOP')) {
          yearScore += 1.5;
          posNotes.push(`Lưu Niên hợp trụ ${ctx.label}`);
        }
        if (tags.has('LUC_XUNG') || tags.has('THIEN_CAN_XUNG') || tags.has('TAM_HINH') || tags.has('LUC_HAI')) {
          yearScore -= 1.5;
          cautNotes.push(`Lưu Niên xung/hình/hại trụ ${ctx.label}`);
        }
      }

      const activeDaiVan = ctx.bazi.daiVan.find((dv) => yr >= dv.startYear && yr <= dv.endYear);
      if (activeDaiVan) {
        if (activeDaiVan.elementVi === dung || activeDaiVan.elementVi === hy) {
          yearScore += 1.2;
          posNotes.push(`Đại Vận ${activeDaiVan.pillar.labelVi} (${activeDaiVan.elementVi}) trợ lực ${ctx.label}`);
        } else if (kySet.has(activeDaiVan.elementVi)) {
          yearScore -= 1;
          cautNotes.push(`Đại Vận ${activeDaiVan.pillar.labelVi} thiên Kỵ Thần của ${ctx.label}`);
        }
        if (activeDaiVan.tuanKhongBranches.includes(yearBranch)) {
          yearScore -= 0.7;
          cautNotes.push(`năm rơi Tuần Không Đại Vận ${ctx.label}`);
        }
      }
    };

    evalPersonBaziYear(ctxA, snapA);
    evalPersonBaziYear(ctxB, snapB);

    if (!isInvariant3Pillar && ctxA.ziwei && ctxB.ziwei) {
      const evalPersonZiweiYear = (ctx: CompiledPersonContext, snap: AnnualPersonSnapshot) => {
        const zi = ctx.ziwei!;
        const ziYear = snap.ziweiByYear.get(yr) ?? null;

        let sihuaList: ReadonlyArray<{
          transform: SihuaTransform;
          starName: string;
          branchIndex: number;
          palaceName: string;
        }>;
        if (yearStem === 6 && ctx.gengVariant !== 'default') {
          sihuaList = resolveSihuaPlacements(zi, 6, ctx.gengVariant);
        } else if (ziYear?.luuNien?.luuNienSihua) {
          sihuaList = ziYear.luuNien.luuNienSihua;
        } else {
          sihuaList = resolveSihuaPlacements(zi, yearStem, ctx.gengVariant);
        }

        const lnPalBranch = ziYear?.luuNien?.luuNienPalaceBranch ?? yearBranch;
        const lnPal = ctx.palaceByBranch.get(floorMod(lnPalBranch, 12));
        if (lnPal) {
          const lnPalNorm = normalizePalaceKey(lnPal.palaceName);
          if (modePolicy.directCat.has(lnPalNorm)) {
            yearScore += 1.5;
            posNotes.push(`Lưu Niên nhập ${lnPalNorm} (${lnPal.branchVi}) của ${ctx.label}`);
            if (lnPal.tuanTrung || lnPal.trietLo) {
              yearScore -= 0.6;
              cautNotes.push(`cung ${lnPalNorm} của ${ctx.label} gặp Tuần/Triệt nên mở nhịp từ tốn`);
            }
          }
        }

        for (const tr of sihuaList) {
          const palNorm = normalizePalaceKey(tr.palaceName);
          const pal = ctx.palaceByBranch.get(floorMod(tr.branchIndex, 12));
          const hasTT = Boolean(pal && (pal.tuanTrung || pal.trietLo));
          if (tr.transform === 'Hóa Kỵ') {
            const oppPalNorm = normalizePalaceKey(
              ctx.palaceByBranch.get(floorMod(tr.branchIndex + 6, 12))?.palaceName ?? '',
            );
            if (
              modePolicy.directKyWarn.has(palNorm) ||
              modePolicy.oppositeKyWarnTargets.has(oppPalNorm)
            ) {
              yearScore -= hasTT ? 1.8 : 2.8;
              cautNotes.push(
                `Lưu Niên Hóa Kỵ (${tr.starName}) ghé ${palNorm} của ${ctx.label}${hasTT ? ' (có Tuần/Triệt hãm bớt)' : ''}`,
              );
            }
          } else if (modePolicy.directCat.has(palNorm)) {
            const boost =
              tr.transform === 'Hóa Lộc' ? 2.5 : tr.transform === 'Hóa Khoa' ? 2.2 : 1.8;
            yearScore += hasTT ? boost * 0.75 : boost;
            posNotes.push(
              `Lưu Niên ${tr.transform} (${tr.starName}) hội ${palNorm} của ${ctx.label}`,
            );
          }
        }
      };

      evalPersonZiweiYear(ctxA, snapA);
      evalPersonZiweiYear(ctxB, snapB);
    }

    entries.push({
      year: yr,
      canChiVi,
      score: yearScore,
      positiveNotes: uniqueStrings(posNotes),
      cautionNotes: uniqueStrings(cautNotes),
    });
  }

  const sortedByBest = [...entries].sort((a, b) => b.score - a.score || a.year - b.year);
  const sortedByCaution = [...entries].sort((a, b) => a.score - b.score || a.year - b.year);
  const peak = sortedByBest[0]!;
  const caution =
    sortedByCaution.find((e) => e.year !== peak.year && (e.cautionNotes.length > 0 || e.score < peak.score)) ??
    sortedByCaution[0]!;

  const peakReason =
    peak.positiveNotes.slice(0, 2).join('; ') ||
    `nhịp ngũ hành ${STEM_ELEMENTS[floorMod(peak.year - 4, 10)]} – ${BRANCH_ELEMENTS[floorMod(peak.year - 4, 12)]} ổn định nhất trong chu kỳ`;

  const cautionPart =
    caution.year !== peak.year && caution.cautionNotes.length > 0
      ? ` Năm cần giữ nhịp là ${caution.year} (${caution.canChiVi}) do ${caution.cautionNotes.slice(0, 2).join('; ')}.`
      : caution.year !== peak.year
        ? ` Năm ${caution.year} (${caution.canChiVi}) tiết khí bình ổn hơn, hợp củng cố nền tảng sẵn có.`
        : '';

  const daiHanContext = !isInvariant3Pillar && ctxA.ziwei && ctxB.ziwei
    ? ` trong khung Đại Hạn ${ctxA.label} (${ctxA.palaceByBranch.get(ctxA.ziwei.luuNien?.activeDaiHanPalaceBranch ?? ctxA.ziwei.menhBranch)?.palaceName ?? 'Mệnh'}) & ${ctxB.label} (${ctxB.palaceByBranch.get(ctxB.ziwei.luuNien?.activeDaiHanPalaceBranch ?? ctxB.ziwei.menhBranch)?.palaceName ?? 'Mệnh'}),`
    : '';

  const bestTimingHintVi = `Trong 4 năm ${targetYear}–${targetYear + 3},${daiHanContext} năm ${peak.year} (${peak.canChiVi}) thuận lực nhất nhờ ${peakReason}.${cautionPart}`;

  const currentYearEntry = entries[0]!;
  const avg4 = entries.reduce((acc, e) => acc + e.score, 0) / entries.length;
  const combinedDelta = currentYearEntry.score * 0.6 + avg4 * 0.4;

  const pillar5Score = isInvariant3Pillar
    ? clampInt(16 + combinedDelta * 1.4, 3, 25)
    : clampInt(9 + combinedDelta * 0.85, 2, 15);

  const pillar5Highlights = uniqueStrings([
    ...currentYearEntry.positiveNotes.slice(0, 2),
    ...peak.positiveNotes.slice(0, 1).map((n) => `Mốc ${peak.year} (${peak.canChiVi}): ${n}`),
  ]);
  const pillar5Cautions = uniqueStrings([
    ...currentYearEntry.cautionNotes.slice(0, 2),
    ...(caution.year !== currentYearEntry.year ? caution.cautionNotes.slice(0, 1).map((n) => `Mốc ${caution.year} (${caution.canChiVi}): ${n}`) : []),
  ]);

  return {
    entries,
    bestTimingHintVi,
    pillar5Score,
    pillar5Highlights,
    pillar5Cautions,
  };
}

function evaluateFullModePillar1(
  ctxA: CompiledPersonContext,
  ctxB: CompiledPersonContext,
  mode: ExtendedHopBanMode,
  superposition: HopBanPalaceSuperposition,
): ExtendedHopBanPillarScore {
  const ziA = ctxA.ziwei!;
  const ziB = ctxB.ziwei!;
  const menhPalA = ctxA.palaceByBranch.get(ziA.menhBranch);
  const menhPalB = ctxB.palaceByBranch.get(ziB.menhBranch);
  const phucPalA = findZiweiPalace(ziA, 'Phúc Đức');
  const phucPalB = findZiweiPalace(ziB, 'Phúc Đức');

  const menhStarsA = getEffectiveMajors(menhPalA, ctxA.palaceByBranch);
  const menhStarsB = getEffectiveMajors(menhPalB, ctxB.palaceByBranch);
  const archA = classifyArchetype(menhStarsA);
  const archB = classifyArchetype(menhStarsB);

  let score = 12;
  const highlights: string[] = [];
  const cautions: string[] = [];

  if (menhPalA?.voChinhDieu || menhPalB?.voChinhDieu) {
    const vcdWho = [
      menhPalA?.voChinhDieu
        ? `${ctxA.label} Mệnh Vô Chính Diệu (mượn ${menhStarsA.map((s) => s.name).join(', ') || 'sao đối cung'})`
        : '',
      menhPalB?.voChinhDieu
        ? `${ctxB.label} Mệnh Vô Chính Diệu (mượn ${menhStarsB.map((s) => s.name).join(', ') || 'sao đối cung'})`
        : '',
    ]
      .filter(Boolean)
      .join('; ');
    highlights.push(`${vcdWho}, linh hoạt tiếp nhận khí chất từ người đồng hành.`);
  }

  // Archetype pairing by mode
  if (archA === archB) {
    if (archA === 'SAT_PHA_THAM') {
      if (mode === 'HOP_TAC' || mode === 'BAN_BE_DONG_NGHIEP') {
        score += 2;
        highlights.push(
          `Cùng hệ Sát Phá Tham quyết đoán, bứt phá nhanh nhưng cần phân rõ người chốt cuối.`,
        );
      } else {
        score -= 1;
        cautions.push(
          `Cùng hệ Sát Phá Tham cá tính mạnh, dễ tranh phần chủ động khi bất đồng.`,
        );
      }
    } else {
      score += 2;
      highlights.push(
        `Cùng hệ ${ARCHETYPE_LABELS_VI[archA].split(' (')[0]}, dễ đồng điệu nhịp sống và hệ giá trị.`,
      );
    }
  } else if (
    (archA === 'SAT_PHA_THAM' && archB === 'TU_PHU_VU_TUONG') ||
    (archB === 'SAT_PHA_THAM' && archA === 'TU_PHU_VU_TUONG') ||
    (archA === 'SAT_PHA_THAM' && archB === 'CO_NGUYET_DONG_LUONG') ||
    (archB === 'SAT_PHA_THAM' && archA === 'CO_NGUYET_DONG_LUONG')
  ) {
    score += 2.5;
    highlights.push(
      `Bổ trợ tính cách: ${ARCHETYPE_LABELS_VI[archA].split(' (')[0]} kết hợp ${ARCHETYPE_LABELS_VI[archB].split(' (')[0]} cân bằng giữa mở đường và giữ nền.`,
    );
  } else {
    score += 1;
  }

  // Mệnh-Mệnh branch relation
  const menhRel = analyzeBranchPair(ziA.menhBranch, ziB.menhBranch);
  if (menhRel.isSame || menhRel.isTamHop || menhRel.isLucHop) {
    score += 2.5;
    highlights.push(
      `Hai cung Mệnh ở thế ${superposition.menhBranchRelationVi}, tạo độ ăn khớp tự nhiên.`,
    );
  } else if (menhRel.isLucXung || menhRel.isLucHai || menhRel.tuongHinhSubtype) {
    score -= 2;
    cautions.push(
      `Hai cung Mệnh ở thế ${superposition.menhBranchRelationVi}, phong cách phản ứng khác nhịp nên cần bao dung.`,
    );
  }

  // Cục Ngũ Hành relation
  const cucElA = CUC_ELEMENT_BY_NUMBER[ziA.cucNumber] ?? 'Thủy';
  const cucElB = CUC_ELEMENT_BY_NUMBER[ziB.cucNumber] ?? 'Thủy';
  const cucRel = fiveElementRelation(cucElA, cucElB);
  if (cucRel === 'A_SINH_B' || cucRel === 'B_SINH_A' || cucRel === 'TY_HOA') {
    score += 1.5;
    highlights.push(`${ziA.cucNameVi} & ${ziB.cucNameVi} tương sinh / đồng khí.`);
  } else {
    score -= 1;
    cautions.push(`${ziA.cucNameVi} & ${ziB.cucNameVi} tương khắc, nhịp trưởng thành khác tốc độ.`);
  }

  // Tuần/Triệt & Phúc Đức check
  for (const [label, pal, stars] of [
    [ctxA.label, menhPalA, menhStarsA],
    [ctxB.label, menhPalB, menhStarsB],
    [`Phúc Đức ${ctxA.label}`, phucPalA, getEffectiveMajors(phucPalA, ctxA.palaceByBranch)],
    [`Phúc Đức ${ctxB.label}`, phucPalB, getEffectiveMajors(phucPalB, ctxB.palaceByBranch)],
  ] as const) {
    if (!pal) continue;
    const hasSat = pal.minorStars.some((s) => SAT_STARS_SET.has(s.name));
    const hasBright = stars.some((s) => s.brightness === 'Miếu' || s.brightness === 'Vượng');
    if (pal.tuanTrung || pal.trietLo) {
      if (hasSat) {
        score += 0.5;
        highlights.push(`Tuần/Triệt tại ${label} giúp tiết chế bớt xung sát.`);
      } else if (hasBright) {
        score -= 0.7;
        cautions.push(`Tuần/Triệt án ngữ ${label} khiến lực cát tinh phát lộ chậm hơn ở chặng đầu.`);
      }
    }
    const catCount = pal.minorStars.filter((s) => CAT_STARS_SET.has(s.name)).length;
    if (catCount >= 2) score += 0.5;
  }

  const clamped = clampInt(score, 4, 20);
  return {
    id: 'cot_cach_menh_phuc',
    titleVi: 'Cốt Cách Mệnh – Phúc Đức',
    score: clamped,
    maxScore: 20,
    verdictVi: clamped >= 16 ? 'Cốt cách tương đắc' : clamped >= 12 ? 'Hài hòa' : 'Cần nhường nhịn',
    highlightsVi: uniqueStrings(highlights),
    cautionsVi: uniqueStrings(cautions),
    applicable: true,
  };
}

function countPalaceAux(palace: ZiweiPalaceIR | undefined): {
  catCount: number;
  satCount: number;
  hasKy: boolean;
  hasTuầnTriệt: boolean;
  hasRomance: boolean;
} {
  if (!palace) {
    return { catCount: 0, satCount: 0, hasKy: false, hasTuầnTriệt: false, hasRomance: false };
  }
  const all = [...palace.majorStars, ...palace.minorStars];
  return {
    catCount: palace.minorStars.filter((s) => CAT_STARS_SET.has(s.name)).length,
    satCount: palace.minorStars.filter((s) => SAT_STARS_SET.has(s.name)).length,
    hasKy: all.some((s) => s.sihuaTransform === 'Hóa Kỵ'),
    hasTuầnTriệt: palace.tuanTrung || palace.trietLo,
    hasRomance: all.some((s) => ROMANCE_STARS.has(s.name)),
  };
}

function evaluateFullModePillar2(
  ctxA: CompiledPersonContext,
  ctxB: CompiledPersonContext,
  mode: ExtendedHopBanMode,
  superposition: HopBanPalaceSuperposition,
  flightsForMode: readonly ExtendedHopBanCrossPhiHoaFlight[] = [],
): ExtendedHopBanPillarScore {
  const ziA = ctxA.ziwei!;
  const ziB = ctxB.ziwei!;
  const menhNamesA = new Set(
    getEffectiveMajors(ctxA.palaceByBranch.get(ziA.menhBranch), ctxA.palaceByBranch).map((s) => s.name),
  );
  const menhNamesB = new Set(
    getEffectiveMajors(ctxB.palaceByBranch.get(ziB.menhBranch), ctxB.palaceByBranch).map((s) => s.name),
  );

  let score = 14;
  const highlights: string[] = [];
  const cautions: string[] = [];

  const checkSuperpositionHit = (targets: readonly string[]) => {
    if (targets.includes(superposition.aMenhInBPalace)) {
      score += 2;
      highlights.push(
        `Mệnh ${ctxA.label} rơi đúng cung ${superposition.aMenhInBPalace} của ${ctxB.label}, tăng duyên gắn kết trực tiếp.`,
      );
    }
    if (targets.includes(superposition.bMenhInAPalace)) {
      score += 2;
      highlights.push(
        `Mệnh ${ctxB.label} rơi đúng cung ${superposition.bMenhInAPalace} của ${ctxA.label}, tạo sự tương ứng rõ rệt.`,
      );
    }
  };

  const checkPalaceTuanTrietAndSat = (
    palace: ZiweiPalaceIR | undefined,
    ownerLabel: string,
    palaceByBranch: ReadonlyMap<number, ZiweiPalaceIR>,
    palTitle: string,
  ) => {
    if (!palace) return;
    const stats = countPalaceAux(palace);
    const effMajors = getEffectiveMajors(palace, palaceByBranch);
    if (palace.voChinhDieu) {
      highlights.push(
        `${palTitle} của ${ownerLabel} Vô Chính Diệu (mượn ${effMajors.map((s) => s.name).join(', ') || 'đối cung'}), dễ thích nghi với đối phương.`,
      );
    }
    if (stats.satCount >= 2 || stats.hasKy) {
      if (stats.hasTuầnTriệt) {
        score -= 0.8;
        cautions.push(`${palTitle} của ${ownerLabel} có sát tinh/Hóa Kỵ nhưng được Tuần/Triệt hãm bớt.`);
      } else {
        score -= 2;
        cautions.push(`${palTitle} của ${ownerLabel} hội sát tinh hoặc Hóa Kỵ, cần thận trọng giao tiếp.`);
      }
    } else if (stats.hasTuầnTriệt) {
      score -= 0.8;
      cautions.push(`${palTitle} của ${ownerLabel} có Tuần/Triệt, nhân duyên thường chín muồi chậm hơn.`);
    }
    if (stats.catCount >= 2) {
      score += 1.5;
      highlights.push(`${palTitle} của ${ownerLabel} hội nhiều cát tinh nâng đỡ.`);
    }
  };

  if (mode === 'HON_NHAN') {
    const ptA = findZiweiPalace(ziA, 'Phu Thê');
    const ptB = findZiweiPalace(ziB, 'Phu Thê');
    const ptNamesA = getEffectiveMajors(ptA, ctxA.palaceByBranch).map((s) => s.name);
    const ptNamesB = getEffectiveMajors(ptB, ctxB.palaceByBranch).map((s) => s.name);

    const aMatch = ptNamesA.some((n) => menhNamesB.has(n));
    const bMatch = ptNamesB.some((n) => menhNamesA.has(n));
    if (aMatch || bMatch) {
      score += aMatch && bMatch ? 4 : 2.5;
      highlights.push(
        `Chính tinh cung Phu Thê (${[...ptNamesA, ...ptNamesB].slice(0, 3).join(', ')}) ứng trực tiếp với tinh bàn Mệnh đối phương.`,
      );
    }
    checkSuperpositionHit(['Phu Thê', 'Phúc Đức', 'Điền Trạch']);
    checkPalaceTuanTrietAndSat(ptA, ctxA.label, ctxA.palaceByBranch, 'Cung Phu Thê');
    checkPalaceTuanTrietAndSat(ptB, ctxB.label, ctxB.palaceByBranch, 'Cung Phu Thê');

    if (countPalaceAux(ptA).hasRomance && countPalaceAux(ptB).hasRomance) {
      score += 1;
      highlights.push(`Song phương đều có Đào – Hồng tinh tại Phu Thê, tăng sức hút tình cảm.`);
    }

    // Non-medical, culturally grounded Tử Tức family-continuity & shared-home harmony check
    const ttA = findZiweiPalace(ziA, 'Tử Tức');
    const ttB = findZiweiPalace(ziB, 'Tử Tức');
    const ttNamesA = getEffectiveMajors(ttA, ctxA.palaceByBranch).map((s) => s.name);
    const ttNamesB = getEffectiveMajors(ttB, ctxB.palaceByBranch).map((s) => s.name);
    let emittedTuTucNote = false;

    if (superposition.aMenhInBPalace === 'Tử Tức' || superposition.aThanInBPalace === 'Tử Tức') {
      const isMenh = superposition.aMenhInBPalace === 'Tử Tức';
      score += isMenh ? 1.5 : 1;
      emittedTuTucNote = true;
      highlights.push(
        `${isMenh ? 'Mệnh' : 'Thân'} ${ctxA.label} giao hội cung Tử Tức của ${ctxB.label}, tăng nhịp đồng lòng trong việc vun đắp tổ ấm, nuôi dạy thế hệ sau và gầy dựng dự án chung dài hạn.`,
      );
    }
    if (superposition.bMenhInAPalace === 'Tử Tức' || superposition.bThanInAPalace === 'Tử Tức') {
      const isMenh = superposition.bMenhInAPalace === 'Tử Tức';
      score += isMenh ? 1.5 : 1;
      emittedTuTucNote = true;
      highlights.push(
        `${isMenh ? 'Mệnh' : 'Thân'} ${ctxB.label} giao hội cung Tử Tức của ${ctxA.label}, thuận đồng thuận nếp gia phong và cùng nuôi dưỡng các mục tiêu chung của gia đình.`,
      );
    }

    const tuTucPhiHoa = flightsForMode.filter((f) => f.targetPalaceName === 'Tử Tức');
    const tuTucCatFlights = tuTucPhiHoa.filter((f) => f.impact === 'CAT');
    const tuTucKyFlights = tuTucPhiHoa.filter((f) => f.impact === 'CANH_BAO');
    if (tuTucCatFlights.length > 0) {
      score += 1;
      emittedTuTucNote = true;
      const summary = tuTucCatFlights
        .slice(0, 2)
        .map((f) => `${f.transform} (${f.starName})`)
        .join(', ');
      highlights.push(
        `Phi Hóa cát tinh ${summary} chiếu trợ cung Tử Tức, bồi đắp không khí gia đình ấm áp và sự đồng sức khi cùng xây dựng kế hoạch chung.`,
      );
    }
    if (tuTucKyFlights.length > 0) {
      score -= 1;
      emittedTuTucNote = true;
      const firstKy = tuTucKyFlights[0]!;
      cautions.push(
        `Phi Hóa Kỵ (${firstKy.starName}) từ ${firstKy.fromPersonLabel} chiếu cung Tử Tức của ${firstKy.toPersonLabel}: hai bên nên chia sẻ đều trách nhiệm chăm lo tổ ấm, thống nhất cách nuôi dạy con cái và mục tiêu chung thay vì để áp lực dồn một phía.`,
      );
    }

    const ttAuxA = countPalaceAux(ttA);
    const ttAuxB = countPalaceAux(ttB);
    const ttWarmMatch =
      ttNamesA.some((n) => menhNamesB.has(n) || ttNamesB.includes(n)) ||
      ttNamesB.some((n) => menhNamesA.has(n)) ||
      (ttNamesA.some((n) => WARM_PARENT_CHILD_STARS.has(n)) &&
        ttNamesB.some((n) => WARM_PARENT_CHILD_STARS.has(n)));
    if (ttWarmMatch || (ttAuxA.catCount >= 2 && ttAuxB.catCount >= 2)) {
      score += 1;
      emittedTuTucNote = true;
      highlights.push(
        `Cung Tử Tức hai lá số (${[...ttNamesA, ...ttNamesB].slice(0, 3).join(', ') || 'cát tinh hội chiếu'}) có nét hòa khí ấm áp, thuận tiếp nối gia phong và chăm chút tổ ấm chung.`,
      );
    }
    if (ttAuxA.satCount >= 2 || ttAuxA.hasKy || ttAuxB.satCount >= 2 || ttAuxB.hasKy) {
      score -= 0.8;
      emittedTuTucNote = true;
      cautions.push(
        `Trục Tử Tức – Điền Trạch có sát tinh hoặc Hóa Kỵ: hai bên nên chủ động trao đổi cởi mở về nếp sinh hoạt gia đình, cách giáo dục thế hệ sau và phân bổ thời gian cho tổ ấm.`,
      );
    }

    if (!emittedTuTucNote && ttA && ttB) {
      const ttBranchRel = analyzeBranchPair(ttA.branchIndex, ttB.branchIndex);
      const brA = BRANCHES_VI[floorMod(ttA.branchIndex, 12)] ?? '';
      const brB = BRANCHES_VI[floorMod(ttB.branchIndex, 12)] ?? '';
      if (ttBranchRel.isLucHop || ttBranchRel.isTamHop || ttBranchRel.isSame) {
        score += 0.8;
        highlights.push(
          `Cung Tử Tức hai lá số (${brA} – ${brB}) ở thế tương hợp, thuận đồng điệu nếp sống gia đình và định hướng các dự án chung dài hạn.`,
        );
      } else if (ttBranchRel.isLucXung || ttBranchRel.isLucHai || ttBranchRel.tuongHinhSubtype) {
        score -= 0.6;
        cautions.push(
          `Cung Tử Tức hai lá số (${brA} – ${brB}) có nét khác nhịp, nên sớm thống nhất quan điểm chăm lo tổ ấm và kế hoạch gia đình chung.`,
        );
      } else {
        highlights.push(
          `Trục Tử Tức – Điền Trạch hai lá số giữ thế bình hòa, thuận cùng vun đắp tổ ấm và các kế hoạch chung theo từng giai đoạn.`,
        );
      }
    }

    const clamped = clampInt(score, 5, 25);
    return {
      id: 'doi_chieu_cung_chuyen_trach',
      titleVi: 'Phu Thê ↔ Mệnh & Nhật Nguyệt',
      score: clamped,
      maxScore: 25,
      verdictVi: clamped >= 19 ? 'Ứng hợp sâu' : clamped >= 14 ? 'Thuận hòa' : 'Cần bồi đắp',
      highlightsVi: uniqueStrings(highlights),
      cautionsVi: uniqueStrings(cautions),
      applicable: true,
    };
  }

  if (mode === 'HOP_TAC') {
    const qlA = findZiweiPalace(ziA, 'Quan Lộc');
    const qlB = findZiweiPalace(ziB, 'Quan Lộc');
    const nbA = findZiweiPalace(ziA, 'Nô Bộc');
    const nbB = findZiweiPalace(ziB, 'Nô Bộc');
    const hdA = findZiweiPalace(ziA, 'Huynh Đệ');
    const hdB = findZiweiPalace(ziB, 'Huynh Đệ');

    const coopNamesA = [
      ...getEffectiveMajors(qlA, ctxA.palaceByBranch),
      ...getEffectiveMajors(nbA, ctxA.palaceByBranch),
      ...getEffectiveMajors(hdA, ctxA.palaceByBranch),
    ].map((s) => s.name);
    const coopNamesB = [
      ...getEffectiveMajors(qlB, ctxB.palaceByBranch),
      ...getEffectiveMajors(nbB, ctxB.palaceByBranch),
      ...getEffectiveMajors(hdB, ctxB.palaceByBranch),
    ].map((s) => s.name);

    if (coopNamesA.some((n) => menhNamesB.has(n)) || coopNamesB.some((n) => menhNamesA.has(n))) {
      score += 3;
      highlights.push(
        `Trục Quan Lộc – Nô Bộc – Huynh Đệ ứng hợp tinh bàn Mệnh, thuận phân vai thực thi.`,
      );
    }
    checkSuperpositionHit(['Quan Lộc', 'Tài Bạch', 'Nô Bộc', 'Huynh Đệ']);
    checkPalaceTuanTrietAndSat(nbA, ctxA.label, ctxA.palaceByBranch, 'Cung Nô Bộc');
    checkPalaceTuanTrietAndSat(nbB, ctxB.label, ctxB.palaceByBranch, 'Cung Nô Bộc');
    checkPalaceTuanTrietAndSat(qlA, ctxA.label, ctxA.palaceByBranch, 'Cung Quan Lộc');
    checkPalaceTuanTrietAndSat(qlB, ctxB.label, ctxB.palaceByBranch, 'Cung Quan Lộc');

    const clamped = clampInt(score, 5, 25);
    return {
      id: 'doi_chieu_cung_chuyen_trach',
      titleVi: 'Trục Quan – Tài – Nô Bộc ↔ Mệnh',
      score: clamped,
      maxScore: 25,
      verdictVi: clamped >= 19 ? 'Đắc lực cộng tác' : clamped >= 14 ? 'Thuận lợi' : 'Cần ranh giới rõ',
      highlightsVi: uniqueStrings(highlights),
      cautionsVi: uniqueStrings(cautions),
      applicable: true,
    };
  }

  if (mode === 'BAN_BE_DONG_NGHIEP') {
    const nbA = findZiweiPalace(ziA, 'Nô Bộc');
    const nbB = findZiweiPalace(ziB, 'Nô Bộc');
    const hdA = findZiweiPalace(ziA, 'Huynh Đệ');
    const hdB = findZiweiPalace(ziB, 'Huynh Đệ');

    const peerNamesA = [
      ...getEffectiveMajors(nbA, ctxA.palaceByBranch),
      ...getEffectiveMajors(hdA, ctxA.palaceByBranch),
    ].map((s) => s.name);
    const peerNamesB = [
      ...getEffectiveMajors(nbB, ctxB.palaceByBranch),
      ...getEffectiveMajors(hdB, ctxB.palaceByBranch),
    ].map((s) => s.name);

    if (peerNamesA.some((n) => menhNamesB.has(n)) || peerNamesB.some((n) => menhNamesA.has(n))) {
      score += 3.5;
      highlights.push(
        `Nô Bộc – Huynh Đệ (${[...peerNamesA, ...peerNamesB].slice(0, 3).join(', ')}) ứng trực tiếp sao Mệnh đối phương, dễ kết giao lâu bền.`,
      );
    }
    checkSuperpositionHit(['Nô Bộc', 'Huynh Đệ', 'Thiên Di', 'Phúc Đức']);
    checkPalaceTuanTrietAndSat(nbA, ctxA.label, ctxA.palaceByBranch, 'Cung Nô Bộc');
    checkPalaceTuanTrietAndSat(nbB, ctxB.label, ctxB.palaceByBranch, 'Cung Nô Bộc');
    checkPalaceTuanTrietAndSat(hdA, ctxA.label, ctxA.palaceByBranch, 'Cung Huynh Đệ');
    checkPalaceTuanTrietAndSat(hdB, ctxB.label, ctxB.palaceByBranch, 'Cung Huynh Đệ');

    const clamped = clampInt(score, 5, 25);
    return {
      id: 'doi_chieu_cung_chuyen_trach',
      titleVi: 'Trục Nô Bộc – Huynh Đệ ↔ Mệnh',
      score: clamped,
      maxScore: 25,
      verdictVi: clamped >= 19 ? 'Tình bạn tri kỷ' : clamped >= 14 ? 'Hòa nhã hợp tác' : 'Giữ chừng mực',
      highlightsVi: uniqueStrings(highlights),
      cautionsVi: uniqueStrings(cautions),
      applicable: true,
    };
  }

  // CHA_ME_CON_CAI: Age-ordered Parent Tử Tức <-> Child Mệnh, Child Phụ Mẫu <-> Parent Mệnh
  const aIsParent = ctxA.rawInput.year <= ctxB.rawInput.year;
  const parentCtx = aIsParent ? ctxA : ctxB;
  const childCtx = aIsParent ? ctxB : ctxA;
  const parentZi = parentCtx.ziwei!;
  const childZi = childCtx.ziwei!;

  const parentTuTuc = findZiweiPalace(parentZi, 'Tử Tức');
  const childPhuMau = findZiweiPalace(childZi, 'Phụ Mẫu');
  const parentMenhSet = new Set(
    getEffectiveMajors(parentCtx.palaceByBranch.get(parentZi.menhBranch), parentCtx.palaceByBranch).map((s) => s.name),
  );
  const childMenhSet = new Set(
    getEffectiveMajors(childCtx.palaceByBranch.get(childZi.menhBranch), childCtx.palaceByBranch).map((s) => s.name),
  );
  const pTuTucStars = getEffectiveMajors(parentTuTuc, parentCtx.palaceByBranch).map((s) => s.name);
  const cPhuMauStars = getEffectiveMajors(childPhuMau, childCtx.palaceByBranch).map((s) => s.name);

  if (pTuTucStars.some((n) => childMenhSet.has(n))) {
    score += 2.5;
    highlights.push(
      `Cung Tử Tức của ${parentCtx.label} (${pTuTucStars.join(', ')}) ứng trực tiếp Mệnh của ${childCtx.label}.`,
    );
  }
  if (cPhuMauStars.some((n) => parentMenhSet.has(n))) {
    score += 2.5;
    highlights.push(
      `Cung Phụ Mẫu của ${childCtx.label} (${cPhuMauStars.join(', ')}) ứng trực tiếp Mệnh của ${parentCtx.label}.`,
    );
  }
  if ([...pTuTucStars, ...cPhuMauStars].some((n) => WARM_PARENT_CHILD_STARS.has(n))) {
    score += 1.5;
    highlights.push(`Trục Tử Tức – Phụ Mẫu có ấm tinh che chở, nâng đỡ thế hệ.`);
  }

  const childInParent = aIsParent ? superposition.bMenhInAPalace : superposition.aMenhInBPalace;
  const parentInChild = aIsParent ? superposition.aMenhInBPalace : superposition.bMenhInAPalace;
  if (['Tử Tức', 'Điền Trạch', 'Phúc Đức'].includes(childInParent)) {
    score += 1.5;
    highlights.push(`Mệnh ${childCtx.label} cư cung ${childInParent} của ${parentCtx.label}, gắn bó gia phong.`);
  }
  if (['Phụ Mẫu', 'Điền Trạch', 'Phúc Đức'].includes(parentInChild)) {
    score += 1.5;
    highlights.push(`Mệnh ${parentCtx.label} cư cung ${parentInChild} của ${childCtx.label}, có lực dẫn dắt.`);
  }

  checkPalaceTuanTrietAndSat(parentTuTuc, parentCtx.label, parentCtx.palaceByBranch, 'Cung Tử Tức');
  checkPalaceTuanTrietAndSat(childPhuMau, childCtx.label, childCtx.palaceByBranch, 'Cung Phụ Mẫu');

  const clamped = clampInt(score, 5, 25);
  return {
    id: 'doi_chieu_cung_chuyen_trach',
    titleVi: 'Trục Tử Tức (Bề Trên) ↔ Phụ Mẫu (Con)',
    score: clamped,
    maxScore: 25,
    verdictVi: clamped >= 19 ? 'Sâu nghĩa gia đình' : clamped >= 14 ? 'Thuận hòa' : 'Cần lắng nghe nhau',
    highlightsVi: uniqueStrings(highlights),
    cautionsVi: uniqueStrings(cautions),
    applicable: true,
  };
}

function evaluateFullModePillar3(
  flights: readonly ExtendedHopBanCrossPhiHoaFlight[],
  mode: ExtendedHopBanMode,
): {
  pillar: ExtendedHopBanPillarScore;
  bondType: HopBanBondType;
  bondTypeLabelVi: string;
} {
  let raw = 14;
  let catLocA = false;
  let catLocB = false;
  let khoaCount = 0;
  let quyenCount = 0;
  let kyWarnCount = 0;
  const highlights: string[] = [];
  const cautions: string[] = [];

  for (const fl of flights) {
    const layerWeight =
      fl.sourceLayer === 'SINH_NIEN'
        ? 1.0
        : fl.sourceLayer === 'LAI_NHAN_CUNG'
          ? 0.9
          : fl.sourceLayer === 'CUNG_MENH'
            ? 0.75
            : 0.7;

    if (fl.impact === 'CAT') {
      const trBoost =
        fl.transform === 'Hóa Lộc'
          ? 2.2
          : fl.transform === 'Hóa Khoa'
            ? 1.8
            : 1.5;
      raw += trBoost * layerWeight;
      if (fl.transform === 'Hóa Lộc') {
        if (fl.direction === 'A_TO_B') catLocA = true;
        else catLocB = true;
      }
      if (fl.transform === 'Hóa Khoa') khoaCount += 1;
      if (fl.transform === 'Hóa Quyền') quyenCount += 1;
      if (highlights.length < 4) highlights.push(fl.noteVi);
    } else if (fl.impact === 'CANH_BAO') {
      let penalty = 2.2 * layerWeight;
      if (fl.isSongKyCollision) penalty += 1.0;
      if (fl.isTuHoaCollision) penalty += 0.6;
      raw -= penalty;
      kyWarnCount += 1;
      if (cautions.length < 4) cautions.push(fl.noteVi);
    }
  }

  if (catLocA && catLocB) {
    raw += 2;
  }

  const score = clampInt(raw, 5, 25);
  let bondType: HopBanBondType = 'BINH_HOA_DONG_HANH';
  let bondTypeLabelVi = 'Bình Hòa Đồng Hành';

  if (catLocA && catLocB && kyWarnCount <= 1) {
    bondType = 'SONG_LOC_GIAO_DUYEN';
    bondTypeLabelVi = 'Song Lộc Giao Duyên';
  } else if (kyWarnCount >= 3 && !catLocA && !catLocB) {
    bondType = 'NGHICH_DUYEN_CAN_TU';
    bondTypeLabelVi = 'Nghịch Duyên Cần Tu';
  } else if ((catLocA || catLocB) && khoaCount >= 1) {
    bondType = 'KHOA_LOC_TUONG_TRO';
    bondTypeLabelVi = 'Khoa Lộc Tương Trợ';
  } else if ((catLocA || catLocB) && quyenCount >= 1) {
    bondType = 'QUYEN_LOC_BO_KHUYET';
    bondTypeLabelVi = 'Quyền Lộc Bổ Khuyết';
  }

  return {
    pillar: {
      id: 'phi_hoa_tuong_tac_cheo',
      titleVi:
        mode === 'HOP_TAC'
          ? 'Phi Hóa Tương Tác Cộng Sự'
          : mode === 'BAN_BE_DONG_NGHIEP'
            ? 'Phi Hóa Tương Tác Giao Hữu'
            : 'Phi Hóa Tương Tác Chéo',
      score,
      maxScore: 25,
      verdictVi: bondTypeLabelVi,
      highlightsVi: uniqueStrings(highlights),
      cautionsVi: uniqueStrings(cautions),
      applicable: true,
    },
    bondType,
    bondTypeLabelVi,
  };
}

function resolveRatingAndBondFor3Pillar(
  score: number,
  p4: ExtendedHopBanPillarScore,
): {
  starRating: 1 | 2 | 3 | 4 | 5;
  ratingLabelVi: string;
  bondType: HopBanBondType;
  bondTypeLabelVi: string;
} {
  const starRating: 1 | 2 | 3 | 4 | 5 =
    score >= 82 ? 5 : score >= 70 ? 4 : score >= 56 ? 3 : score >= 42 ? 2 : 1;
  const ratingLabelVi =
    starRating === 5
      ? 'Đại Cát Tương Hợp'
      : starRating === 4
        ? 'Tương Đắc Bền Vững'
        : starRating === 3
          ? 'Hòa Hợp Có Điều Kiện'
          : starRating === 2
            ? 'Cần Nhẫn Nại Điều Tiết'
            : 'Nhiều Khác Biệt Cần Hóa Giải';

  let bondType: HopBanBondType = 'BINH_HOA_DONG_HANH';
  let bondTypeLabelVi = 'Bình Hòa Đồng Hành';
  if (score >= 72 && p4.highlightsVi.length >= p4.cautionsVi.length) {
    bondType = 'QUYEN_LOC_BO_KHUYET';
    bondTypeLabelVi = 'Dụng Thần Bổ Khuyết';
  } else if (score < 45 || p4.cautionsVi.length >= p4.highlightsVi.length + 2) {
    bondType = 'NGHICH_DUYEN_CAN_TU';
    bondTypeLabelVi = 'Nghịch Duyên Cần Tu';
  }
  return { starRating, ratingLabelVi, bondType, bondTypeLabelVi };
}

function buildBespokeNarrative(params: {
  mode: ExtendedHopBanMode;
  totalScore: number;
  ratingLabelVi: string;
  bondTypeLabelVi: string;
  ctxA: CompiledPersonContext;
  ctxB: CompiledPersonContext;
  summaryA: ExtendedHopBanPersonSummary;
  summaryB: ExtendedHopBanPersonSummary;
  pillars: readonly ExtendedHopBanPillarScore[];
  superposition: HopBanPalaceSuperposition | null;
  flights: readonly ExtendedHopBanCrossPhiHoaFlight[];
  isInvariant3Pillar: boolean;
  targetYear: number;
}): {
  headlineVi: string;
  strengthsVi: string[];
  frictionPointsVi: string[];
  actionableAdviceVi: string[];
} {
  const {
    mode,
    totalScore,
    ratingLabelVi,
    bondTypeLabelVi,
    ctxA,
    ctxB,
    summaryA,
    summaryB,
    pillars,
    superposition,
    flights,
    isInvariant3Pillar,
    targetYear,
  } = params;

  const modeTitle = MODE_LABELS_VI[mode];
  const anchorDetail = isInvariant3Pillar
    ? `qua 3 trụ Bát Tự (${summaryA.dayMasterVi} ${summaryA.napAmVi} & ${summaryB.dayMasterVi} ${summaryB.napAmVi}, Dụng Thần ${summaryA.dungThanElementVi} / ${summaryB.dungThanElementVi})`
    : `trên trục Mệnh ${summaryA.menhBranchVi} (${summaryA.menhMajorStars.join('–') || 'VCD'}) & ${summaryB.menhBranchVi} (${summaryB.menhMajorStars.join('–') || 'VCD'}), ${superposition?.menhBranchRelationVi ?? 'giao hội'}`;

  const headlineVi = `${modeTitle} giữa ${ctxA.label} & ${ctxB.label} đạt ${totalScore}/100 (${ratingLabelVi}), nổi bật thế "${bondTypeLabelVi}" ${anchorDetail}.`;

  const rawStrengths = pillars.flatMap((p) => p.highlightsVi);
  const strengthsVi = uniqueStrings(rawStrengths).slice(0, 6);
  if (strengthsVi.length === 0) {
    strengthsVi.push(
      isInvariant3Pillar
        ? `Nền tảng Nhật Chủ ${summaryA.dayMasterVi} (${summaryA.dayMasterElementVi}) & ${summaryB.dayMasterVi} (${summaryB.dayMasterElementVi}) vẫn giữ được điểm tựa trao đổi chừng mực.`
        : `Hai lá số (${summaryA.cucNameVi} & ${summaryB.cucNameVi}) giữ được điểm cân bằng để phối hợp theo thế ${superposition?.menhBranchRelationVi ?? 'bình hòa'}.`,
    );
  }

  const rawFrictions = pillars.flatMap((p) => p.cautionsVi);
  const frictionPointsVi = uniqueStrings(rawFrictions).slice(0, 6);
  if (frictionPointsVi.length === 0) {
    frictionPointsVi.push(
      isInvariant3Pillar
        ? `Chưa mở đủ 12 cung Tử Vi do thiếu giờ sinh; cần lưu tâm điều tiết khác biệt ngũ hành Kỵ Thần (${uniqueStrings([...summaryA.kyThanElementsVi, ...summaryB.kyThanElementsVi]).join(', ') || 'theo mùa'}).`
        : `Chưa ghi nhận xung Kỵ gay gắt trong năm ${targetYear}, song vẫn nên giữ nhịp trao đổi minh bạch giữa ${summaryA.label} và ${summaryB.label}.`,
    );
  }

  const advice: string[] = [];
  const topWarn = flights.find((f) => f.impact === 'CANH_BAO');
  const topCat = flights.find((f) => f.impact === 'CAT');

  if (mode === 'HON_NHAN') {
    advice.push(
      isInvariant3Pillar
        ? `Lấy bổ trợ Dụng Thần (${summaryA.dungThanElementVi} cho ${ctxA.label}, ${summaryB.dungThanElementVi} cho ${ctxB.label}) làm nguyên tắc giữ hòa khí gia đạo; khi có giờ sinh chính xác nên lập thêm 12 cung Phu Thê.`
        : `Giữ nhịp gia đạo theo thế ${superposition?.aMenhInBPalace ?? 'Phu Thê'} – ${superposition?.bMenhInAPalace ?? 'Phúc Đức'}: tôn trọng khoảng riêng của ${summaryA.menhMajorStars[0] ?? 'bản mệnh'} và ${summaryB.menhMajorStars[0] ?? 'đối phương'}.`,
    );
  } else if (mode === 'HOP_TAC') {
    advice.push(
      isInvariant3Pillar
        ? `Phân công vai trò hợp tác theo Nhật Chủ ${summaryA.dayMasterVi} (${summaryA.dayMasterElementVi}) & ${summaryB.dayMasterVi} (${summaryB.dayMasterElementVi}), lập văn bản minh bạch quyền lợi từ đầu.`
        : `Phân vai theo tinh bàn: ${ctxA.label} (${summaryA.archetypeLabelVi.split(' (')[0]}) phụ trách trục ${summaryA.quanLocMajorStars[0] ?? 'Quan Lộc'}, ${ctxB.label} (${summaryB.archetypeLabelVi.split(' (')[0]}) phối hợp trục ${summaryB.taiBachMajorStars[0] ?? 'Tài Bạch'}.`,
    );
  } else if (mode === 'BAN_BE_DONG_NGHIEP') {
    advice.push(
      isInvariant3Pillar
        ? `Duy trì tình đồng nghiệp từ sự tương trợ Dụng Thần (${summaryA.dungThanElementVi} / ${summaryB.dungThanElementVi}), tách rõ giao tiếp công việc với chuyện riêng tư.`
        : `Nuôi dưỡng kết nối qua trục Nô Bộc – Huynh Đệ (${summaryA.noBocMajorStars[0] ?? 'chính tinh'} & ${summaryB.noBocMajorStars[0] ?? 'chính tinh'}), giữ ranh giới sòng phẳng khi cùng góp sức.`,
    );
  } else {
    const aIsParent = ctxA.rawInput.year <= ctxB.rawInput.year;
    const parentName = aIsParent ? ctxA.label : ctxB.label;
    const childName = aIsParent ? ctxB.label : ctxA.label;
    advice.push(
      isInvariant3Pillar
        ? `${parentName} và ${childName} lấy sự lắng nghe nhịp Nhật Chủ (${summaryA.dayMasterVi} – ${summaryB.dayMasterVi}) làm gốc, tránh áp đặt kỳ vọng cứng nhắc.`
        : `${parentName} (cung Tử Tức) và ${childName} (cung Phụ Mẫu) đối thoại thẳng thắn không so sánh, tôn trọng nhịp tự chủ của thế hệ trẻ.`,
    );
  }

  if (topWarn) {
    advice.push(
      `Lưu tâm điểm ${topWarn.transform} (${topWarn.starName}) từ ${topWarn.fromPersonLabel} chiếu vào ${topWarn.targetPalaceName} của ${topWarn.toPersonLabel}: chủ động làm rõ kỳ vọng bằng lời cụ thể trước khi quyết việc chung.`,
    );
  } else if (topCat) {
    advice.push(
      `Tận dụng mạch ${topCat.transform} (${topCat.starName}) vào cung ${topCat.targetPalaceName} của ${topCat.toPersonLabel} để mở rộng các đầu việc thuận thế trong năm ${targetYear}.`,
    );
  }

  advice.push(
    `Về ngũ hành Bát Tự: ${ctxA.label} ưu tiên môi trường vượng ${summaryA.dungThanElementVi} (tiết chế ${summaryA.kyThanElementsVi.join(', ') || 'thiên lệch'}), ${ctxB.label} hợp khí ${summaryB.dungThanElementVi} để hai bên bền sức lâu dài.`,
  );

  return {
    headlineVi,
    strengthsVi,
    frictionPointsVi,
    actionableAdviceVi: uniqueStrings(advice).slice(0, 4),
  };
}

function evaluateMode(params: {
  mode: ExtendedHopBanMode;
  ctxA: CompiledPersonContext;
  ctxB: CompiledPersonContext;
  snapA: AnnualPersonSnapshot;
  snapB: AnnualPersonSnapshot;
  summaryA: ExtendedHopBanPersonSummary;
  summaryB: ExtendedHopBanPersonSummary;
  targetYear: number;
  isInvariant3Pillar: boolean;
  superposition: HopBanPalaceSuperposition | null;
  flightsForMode: readonly ExtendedHopBanCrossPhiHoaFlight[];
}): ExtendedHopBanModeEvaluation {
  const {
    mode,
    ctxA,
    ctxB,
    snapA,
    snapB,
    summaryA,
    summaryB,
    targetYear,
    isInvariant3Pillar,
    superposition,
    flightsForMode,
  } = params;

  const p4 = evaluateBaziPillar4(ctxA, ctxB, mode, isInvariant3Pillar);
  const timing = scanFourYearsTiming({
    ctxA,
    ctxB,
    snapA,
    snapB,
    mode,
    targetYear,
    isInvariant3Pillar,
  });

  if (isInvariant3Pillar) {
    const omittedMsg = 'Chưa đủ dữ kiện giờ sinh để lập 12 cung Tử Vi và Phi Tứ Hóa.';
    const p1: ExtendedHopBanPillarScore = {
      id: 'cot_cach_menh_phuc',
      titleVi: 'Cốt Cách Mệnh – Phúc Đức',
      score: 0,
      maxScore: 0,
      verdictVi: 'Chưa áp dụng (thiếu giờ sinh)',
      highlightsVi: [],
      cautionsVi: [omittedMsg],
      applicable: false,
    };
    const p2: ExtendedHopBanPillarScore = {
      id: 'doi_chieu_cung_chuyen_trach',
      titleVi: 'Đối Chiếu Cung Chuyên Trách',
      score: 0,
      maxScore: 0,
      verdictVi: 'Chưa áp dụng (thiếu giờ sinh)',
      highlightsVi: [],
      cautionsVi: [omittedMsg],
      applicable: false,
    };
    const p3: ExtendedHopBanPillarScore = {
      id: 'phi_hoa_tuong_tac_cheo',
      titleVi: 'Phi Hóa Tương Tác Chéo',
      score: 0,
      maxScore: 0,
      verdictVi: 'Chưa áp dụng (thiếu giờ sinh)',
      highlightsVi: [],
      cautionsVi: [omittedMsg],
      applicable: false,
    };
    const p5: ExtendedHopBanPillarScore = {
      id: 'dong_pha_dai_han_luu_nien',
      titleVi: `Vận Hạn Bát Tự 3 Trụ (${targetYear}–${targetYear + 3})`,
      score: timing.pillar5Score,
      maxScore: 30,
      verdictVi: timing.pillar5Score >= 20 ? 'Thuận thời vận' : timing.pillar5Score >= 13 ? 'Ổn định' : 'Giữ nhịp chậm',
      highlightsVi: timing.pillar5Highlights,
      cautionsVi: timing.pillar5Cautions,
      applicable: true,
    };

    const totalScore = clampInt(p4.score + p5.score, 15, 95);
    const { starRating, ratingLabelVi, bondType, bondTypeLabelVi } =
      resolveRatingAndBondFor3Pillar(totalScore, p4);
    const pillars = [p1, p2, p3, p4, p5];
    const narrative = buildBespokeNarrative({
      mode,
      totalScore,
      ratingLabelVi,
      bondTypeLabelVi,
      ctxA,
      ctxB,
      summaryA,
      summaryB,
      pillars: [p4, p5],
      superposition: null,
      flights: [],
      isInvariant3Pillar: true,
      targetYear,
    });

    return {
      mode,
      modeLabelVi: MODE_LABELS_VI[mode],
      totalScore,
      starRating,
      ratingLabelVi,
      bondType,
      bondTypeLabelVi,
      pillars,
      bestTimingHintVi: timing.bestTimingHintVi,
      ...narrative,
    };
  }

  const p1 = evaluateFullModePillar1(ctxA, ctxB, mode, superposition!);
  const p2 = evaluateFullModePillar2(ctxA, ctxB, mode, superposition!, flightsForMode);
  const { pillar: p3, bondType, bondTypeLabelVi } = evaluateFullModePillar3(flightsForMode, mode);
  const p5: ExtendedHopBanPillarScore = {
    id: 'dong_pha_dai_han_luu_nien',
    titleVi: `Đồng Pha Đại Hạn & Lưu Niên (${targetYear})`,
    score: timing.pillar5Score,
    maxScore: 15,
    verdictVi: timing.pillar5Score >= 12 ? 'Thuận thời điểm' : timing.pillar5Score >= 8 ? 'Ổn định' : 'Cần thủ vững',
    highlightsVi: timing.pillar5Highlights,
    cautionsVi: timing.pillar5Cautions,
    applicable: true,
  };

  const pillars = [p1, p2, p3, p4, p5];
  const totalScore = clampInt(p1.score + p2.score + p3.score + p4.score + p5.score, 15, 99);
  const starRating: 1 | 2 | 3 | 4 | 5 =
    totalScore >= 82 ? 5 : totalScore >= 70 ? 4 : totalScore >= 56 ? 3 : totalScore >= 42 ? 2 : 1;
  const ratingLabelVi =
    starRating === 5
      ? 'Đại Cát Tương Hợp'
      : starRating === 4
        ? 'Tương Đắc Bền Vững'
        : starRating === 3
          ? 'Hòa Hợp Có Điều Kiện'
          : starRating === 2
            ? 'Cần Nhẫn Nại Điều Tiết'
            : 'Nhiều Khác Biệt Cần Hóa Giải';

  const narrative = buildBespokeNarrative({
    mode,
    totalScore,
    ratingLabelVi,
    bondTypeLabelVi,
    ctxA,
    ctxB,
    summaryA,
    summaryB,
    pillars,
    superposition,
    flights: flightsForMode,
    isInvariant3Pillar: false,
    targetYear,
  });

  return {
    mode,
    modeLabelVi: MODE_LABELS_VI[mode],
    totalScore,
    starRating,
    ratingLabelVi,
    bondType,
    bondTypeLabelVi,
    pillars,
    bestTimingHintVi: timing.bestTimingHintVi,
    ...narrative,
  };
}

export function computeServerHopBan(req: ExtendedHopBanRequest): ExtendedHopBanReport {
  const ctxA = compilePersonContext(
    req.personA,
    'Người thứ nhất (A)',
    req.targetYear,
    req.activeSilo,
  );
  const ctxB = compilePersonContext(
    req.personB,
    'Người thứ hai (B)',
    req.targetYear,
    req.activeSilo,
  );

  const isInvariant3Pillar = !ctxA.confirmed || !ctxB.confirmed;
  const precision: HopBanPrecision = isInvariant3Pillar
    ? 'INVARIANT_3_PILLAR'
    : 'FULL_2_CHART';
  const precisionNoticeVi = isInvariant3Pillar ? INVARIANT_NOTICE_VI : FULL_NOTICE_VI;
  const activeDisplayMode: ExtendedHopBanMode = req.mode ?? 'HON_NHAN';

  const personA = buildPersonSummary(ctxA);
  const personB = buildPersonSummary(ctxB);

  const palaceSuperposition = isInvariant3Pillar
    ? null
    : computePalaceSuperposition(ctxA, ctxB);

  const { sinhNienFlights, layeredPhiHoaFlights, bacPhaiAnalysis } = isInvariant3Pillar
    ? {
        sinhNienFlights: [],
        layeredPhiHoaFlights: {
          HON_NHAN: [],
          HOP_TAC: [],
          CHA_ME_CON_CAI: [],
          BAN_BE_DONG_NGHIEP: [],
        } as Record<ExtendedHopBanMode, ExtendedHopBanCrossPhiHoaFlight[]>,
        bacPhaiAnalysis: null,
      }
    : computeMultiLayerAndBacPhai(ctxA, ctxB, req.activeSilo, activeDisplayMode);

  const snapA = buildAnnualSnapshots(ctxA, req.targetYear, req.activeSilo, isInvariant3Pillar);
  const snapB = buildAnnualSnapshots(ctxB, req.targetYear, req.activeSilo, isInvariant3Pillar);

  const evalFor = (mode: ExtendedHopBanMode) =>
    evaluateMode({
      mode,
      ctxA,
      ctxB,
      snapA,
      snapB,
      summaryA: personA,
      summaryB: personB,
      targetYear: req.targetYear,
      isInvariant3Pillar,
      superposition: palaceSuperposition,
      flightsForMode: layeredPhiHoaFlights[mode],
    });

  const report: ExtendedHopBanReport = {
    schemaVersion: '1.0.0',
    silo: req.activeSilo,
    targetYear: req.targetYear,
    precision,
    precisionNoticeVi,
    ...(req.mode !== undefined ? { mode: req.mode } : {}),
    personA,
    personB,
    crossPhiHoaFlights: sinhNienFlights,
    layeredPhiHoaFlights,
    palaceSuperposition,
    bacPhaiAnalysis,
    honNhan: evalFor('HON_NHAN'),
    hopTac: evalFor('HOP_TAC'),
    chaMeConCai: evalFor('CHA_ME_CON_CAI'),
    banBeDongNghiep: evalFor('BAN_BE_DONG_NGHIEP'),
  };

  return report;
}
