import type { NormalizedBirthTemporal } from 'sovana-geo-time';
import {
  castZiweiChart,
  type BaziChartIR,
  type BaziStrengthClass,
  type Gender,
  type SihuaTransform,
  type ZiweiChartIR,
  type ZiweiMultiLayerSihuaIR,
  type ZiweiPalaceIR,
  type ZiweiSihuaPlacementIR,
  type ZiweiSilo,
  type ZiweiStarIR,
  type ZiweiStructuredPatternIR,
} from 'sovana-kernel';
import {
  CAT_AUX_STARS,
  SAT_AUX_STARS,
  STRONG_SAT_STARS,
  getEffectiveMajorStars,
  scoreTierFromNumber,
} from 'sovana-solver';
import type {
  ClassicalAnnualPulseVi,
  ClassicalPressureLevel,
  ClassicalStrengthLevel,
  ExpertClassicalPalaceProfile,
  ExpertMonthlyWaveEntry,
  ExpertPalaceScore,
  ExpertPastYearCheck,
  ExpertScoreTierVi,
  ExpertTuHuyetAlert,
} from './expertTypes.js';
import { vanmenhWasm } from './wasmDispatch.js';

export {
  CAT_AUX_STARS,
  SAT_AUX_STARS,
  STRONG_SAT_STARS,
  getEffectiveMajorStars,
  scoreTierFromNumber,
};

export interface ExpertPalaceScoreBreakdown {
  majorBase: number;
  catBonus: number;
  satPenalty: number;
  tuanTrietAdj: number;
  tamPhuongGiapAdj: number;
  factorsVi: string[];
}

export interface ExpertPalaceAnnualBreakdown {
  lnSihua: number;
  dhSihua: number;
  luuDongTinh: number;
  hanPalaceHit: number;
  labelVi: string;
  triggersVi: string[];
}

export interface ComputeExpertPalaceScoresOptions {
  multiSihua?: ZiweiMultiLayerSihuaIR | undefined;
  targetYear?: number | undefined;
  nominalAge?: number | undefined;
}

declare module './expertTypes.js' {
  interface ExpertPalaceScore {
    breakdown?: ExpertPalaceScoreBreakdown | undefined;
    annualBreakdown?: ExpertPalaceAnnualBreakdown | undefined;
  }
}

export interface EnrichedExpertMonthlyWaveEntry extends ExpertMonthlyWaveEntry {
  plainSummaryVi: string;
  expertDetailVi: string;
}

export interface ExpertAnnualSihuaPlacement {
  transform: 'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ';
  starName: string;
  palaceName: string;
  branchIndex: number;
  branchVi: string;
}

export interface ExpertAnnualMonthHighlight {
  lunarMonth: number;
  palaceName: string;
  branchVi: string;
  score: number;
  reasonVi: string;
}

export interface ExpertAnnualTransitSummary {
  targetYear: number;
  yearCanChiVi: string;
  nominalAge: number;
  luuNienPalaceName: string;
  luuNienBranchIndex: number;
  luuNienBranchVi: string;
  tieuHanPalaceName: string;
  tieuHanBranchIndex: number;
  tieuHanBranchVi: string;
  luuNienSihua: ExpertAnnualSihuaPlacement[];
  brightestMonths: ExpertAnnualMonthHighlight[];
  defensiveMonths: ExpertAnnualMonthHighlight[];
  plainSummaryVi: string;
  expertSummaryVi: string;
}

export interface BaziStrengthAssessment {
  effectiveStrengthClass: BaziStrengthClass;
  rawStrengthClass: BaziStrengthClass;
  effectiveDayMasterScoreBps: number;
  isBorderline: boolean;
  strengthLabelVi: 'Thân Vượng' | 'Thân Nhược' | 'Cân Bằng';
  borderlineNoteVi: string | null;
  specialPattern: string;
  specialPatternLabelVi: string;
  priorityMode: string;
  dungThanElementVi: string;
  hyThanElementVi: string;
  kyThanElementsVi: string[];
  dieuHauPrimaryStemsVi: string[];
  benhDuocSummaryVi: string;
  dieuHauSummaryVi: string;
}

export interface StructuralPatternPriorityItem {
  nameVi: string;
  hanziOriginal: string;
  effectiveLevel: string;
  isBroken: boolean;
  palaces: string[];
  tuanTrietModifiers: string[];
  satModifiers: string[];
  classicalSource: string;
}

export interface TamPhuongSihuaConvergence {
  focusPalaceName: string;
  focusBranchVi: string;
  oppositePalaceName: string;
  tamHopPalaces: [string, string];
  sihuaHits: string[];
  tuanTrietOnFocus: string[];
  netCatVsSat: number;
}

export interface StructuralHierarchySummary {
  topPatterns: StructuralPatternPriorityItem[];
  brokenPatterns: StructuralPatternPriorityItem[];
  tamPhuongConvergence: TamPhuongSihuaConvergence;
}

const BAC_PHAI_18_CORE_STARS = new Set<string>([
  'Tử Vi',
  'Thiên Cơ',
  'Thái Dương',
  'Vũ Khúc',
  'Thiên Đồng',
  'Liêm Trinh',
  'Thiên Phủ',
  'Thái Âm',
  'Tham Lang',
  'Cự Môn',
  'Thiên Tướng',
  'Thiên Lương',
  'Thất Sát',
  'Phá Quân',
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
]);

const TOP_CAT_STARS = new Set<string>([
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
  'Lộc Tồn',
  'Thiên Mã',
]);

const SECONDARY_CAT_STARS = new Set<string>([
  'Hồng Loan',
  'Đào Hoa',
  'Thiên Hỷ',
  'Long Trì',
  'Phượng Các',
  'Ân Quang',
  'Thiên Quý',
  'Thiên Quan',
  'Thiên Phúc',
  'Thiên Đức',
  'Nguyệt Đức',
  'Tam Thai',
  'Bát Tọa',
  'Thanh Long',
  'Quốc Ấn',
  'Đường Phù',
  'Giải Thần',
]);

const LUC_SAT_STARS = new Set<string>([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
]);

const SECONDARY_SAT_STARS = new Set<string>([
  'Thiên Hình',
  'Thiên Riêu',
  'Cô Thần',
  'Quả Tú',
  'Đẩu Quân',
  'Phá Toái',
  'Kiếp Sát',
  'Tang Môn',
  'Bạch Hổ',
  'Thiên Khốc',
  'Thiên Hư',
  'Đại Hao',
  'Tiểu Hao',
  'Phục Binh',
]);

const SIHUA_ORDER: readonly SihuaTransform[] = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'];

const COMMON_SIHUA_BY_STEM: Readonly<Record<number, readonly [string, string, string, string]>> = {
  0: ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'],
  1: ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],
  2: ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'],
  3: ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],
  4: ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],
  5: ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],
  7: ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],
  9: ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],
};

const SILO_SIHUA_FOR_CANH_NHAM: Readonly<
  Record<ZiweiSilo, { 6: readonly [string, string, string, string]; 8: readonly [string, string, string, string] }>
> = {
  'nam-phai': {
    6: ['Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Thái Âm'],
    8: ['Thiên Lương', 'Tử Vi', 'Thiên Phủ', 'Vũ Khúc'],
  },
  'toan-thu': {
    6: ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],
    8: ['Thiên Lương', 'Tử Vi', 'Tả Phụ', 'Vũ Khúc'],
  },
  'bac-phai-phi-tinh': {
    6: ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],
    8: ['Thiên Lương', 'Tử Vi', 'Tả Phụ', 'Vũ Khúc'],
  },
};

const POSITIVE_FLANK_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['Thái Dương', 'Thái Âm'],
  ['Tả Phụ', 'Hữu Bật'],
  ['Văn Xương', 'Văn Khúc'],
  ['Thiên Khôi', 'Thiên Việt'],
];

const NEGATIVE_FLANK_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['Địa Không', 'Địa Kiếp'],
  ['Kình Dương', 'Đà La'],
  ['Hỏa Tinh', 'Linh Tinh'],
];

const LUU_DONG_TINH_WEIGHTS: Readonly<Record<string, number>> = {
  'Lộc Tồn': 3,
  'Thiên Mã': 2,
  'Kình Dương': -3,
  'Đà La': -3,
  'Tang Môn': -2,
  'Bạch Hổ': -2,
  'Thiên Khốc': -2,
  'Thiên Hư': -2,
};

function clampInt(value: number, min: number, max: number): number {
  const clamped = Math.max(min, Math.min(max, value));
  return clamped === 0 ? 0 : clamped;
}

function normZero(n: number): number {
  return n === 0 ? 0 : n;
}

function signed(n: number): string {
  return n > 0 ? `+${n}` : `${n}`;
}

function canonicalStarName(name: string): string {
  const trimmed = name.trim();
  return trimmed === 'Tả Phù' ? 'Tả Phụ' : trimmed;
}

function majorBrightnessWeight(brightness: string | null | undefined): number {
  if (!brightness) return 0;
  const b = brightness.trim().toLowerCase();
  if (b.startsWith('miếu')) return 14;
  if (b.startsWith('vượng')) return 10;
  if (b.startsWith('đắc')) return 6;
  if (b.startsWith('lợi')) return 3;
  // Toàn Thư / Bắc Phái emits 'Bất'; Nam Phái / tests may emit 'Bất đắc'.
  if (b.startsWith('bất')) return -5;
  if (b.startsWith('hãm')) return -10;
  return 0;
}

function isBright(brightness: string | null | undefined): boolean {
  return majorBrightnessWeight(brightness) >= 6;
}

function isHam(brightness: string | null | undefined): boolean {
  return majorBrightnessWeight(brightness) <= -10;
}

function collectSeatedStars(palace: ZiweiPalaceIR, isPhiTinh = false): ZiweiStarIR[] {
  const byName = new Map<string, ZiweiStarIR>();
  for (const star of [...palace.majorStars, ...palace.minorStars]) {
    const name = canonicalStarName(star.name);
    if (!name) continue;
    if (isPhiTinh && !BAC_PHAI_18_CORE_STARS.has(name)) continue;
    const prev = byName.get(name);
    if (!prev) {
      byName.set(name, { ...star, name, ...(isPhiTinh ? { brightness: null } : {}) });
    } else {
      byName.set(name, {
        ...prev,
        brightness: isPhiTinh ? null : (prev.brightness ?? star.brightness),
        sihuaTransform: prev.sihuaTransform ?? star.sihuaTransform,
      });
    }
  }
  if (!isPhiTinh) {
    for (const ringName of [palace.thaiTueStar, palace.bacSyStar]) {
      const name = canonicalStarName(ringName ?? '');
      if (name && !byName.has(name)) {
        byName.set(name, {
          name,
          category: 'ring',
          brightness: null,
          sihuaTransform: null,
        });
      }
    }
  }
  return Array.from(byName.values());
}

function computeDirectMajorRaw(stars: readonly ZiweiStarIR[], isPhiTinh = false): number {
  if (isPhiTinh || stars.length === 0) return 0;
  if (stars.length === 1) return majorBrightnessWeight(stars[0]!.brightness);
  const weights = stars.map((s) => majorBrightnessWeight(s.brightness));
  const avg = weights.reduce((acc, w) => acc + w, 0) / weights.length;
  const combo = weights.every((w) => w >= 6) ? 2 : weights.every((w) => w <= -5) ? -2 : 0;
  return clampInt(Math.round(avg + combo), -12, 16);
}

function getNatalTransforms(stars: readonly ZiweiStarIR[]): Set<SihuaTransform> {
  const out = new Set<SihuaTransform>();
  for (const s of stars) {
    if (s.sihuaTransform) {
      out.add(s.sihuaTransform);
    } else if (
      s.name === 'Hóa Lộc' ||
      s.name === 'Hóa Quyền' ||
      s.name === 'Hóa Khoa' ||
      s.name === 'Hóa Kỵ'
    ) {
      out.add(s.name);
    }
  }
  return out;
}

function getSihuaTuple(stemIndex: number, silo: ZiweiSilo): readonly [string, string, string, string] {
  const stem = ((Math.trunc(stemIndex) % 10) + 10) % 10;
  if (stem === 6 || stem === 8) {
    return SILO_SIHUA_FOR_CANH_NHAM[silo][stem];
  }
  return COMMON_SIHUA_BY_STEM[stem]!;
}

function resolveDaiHanTransforms(
  sheet: ZiweiChartIR,
  palaceByBranch: Map<number, ZiweiPalaceIR>,
  seatedByBranch: readonly ZiweiStarIR[][],
  options?: ComputeExpertPalaceScoresOptions,
): readonly ZiweiSihuaPlacementIR[] {
  if (options?.multiSihua) {
    return options.multiSihua.daiHanSihua?.transforms ?? [];
  }
  const dhBranch = sheet.luuNien?.activeDaiHanPalaceBranch;
  if (dhBranch === null || dhBranch === undefined) return [];
  const dhPalace = palaceByBranch.get(dhBranch);
  if (!dhPalace) return [];
  const tuple = getSihuaTuple(dhPalace.stemIndex, sheet.silo);
  const out: ZiweiSihuaPlacementIR[] = [];
  for (let i = 0; i < 4; i++) {
    const starName = canonicalStarName(tuple[i]!);
    const transform = SIHUA_ORDER[i]!;
    for (let b = 0; b < 12; b++) {
      if (seatedByBranch[b]!.some((s) => s.name === starName)) {
        const pal = palaceByBranch.get(b)!;
        out.push({
          transform,
          starName,
          branchIndex: pal.branchIndex,
          branchVi: pal.branchVi,
          palaceName: pal.palaceName,
        });
        break;
      }
    }
  }
  return out;
}

function sihuaWeight(transform: SihuaTransform): number {
  switch (transform) {
    case 'Hóa Lộc':
      return 5;
    case 'Hóa Quyền':
      return 4;
    case 'Hóa Khoa':
      return 3;
    case 'Hóa Kỵ':
      return -6;
  }
}

function spatialWeight(targetBranch: number, selfBranch: number): number {
  if (targetBranch === selfBranch) return 1.0;
  if (targetBranch === (selfBranch + 6) % 12) return 0.3;
  if (targetBranch === (selfBranch + 4) % 12 || targetBranch === (selfBranch + 8) % 12) return 0.18;
  return 0;
}

function formatExternalLine(prefix: string, stars: readonly string[]): string | null {
  if (stars.length === 0) return null;
  return `${prefix}: ${stars.slice(0, 2).join(', ')}`;
}

function buildCompactSummaryVi(params: {
  palace: ZiweiPalaceIR;
  isVcd: boolean;
  effectiveMajors: readonly ZiweiStarIR[];
  catStars: readonly string[];
  satStars: readonly string[];
  score: number;
  isPhiTinh?: boolean;
}): string {
  const { palace, isVcd, effectiveMajors, catStars, satStars, score, isPhiTinh = false } = params;
  const majorNames = effectiveMajors.slice(0, 2).map((s) => s.name).join('–');
  if (palace.palaceName === 'Tật Ách') {
    const majorShort = isVcd
      ? majorNames
        ? `VCD (mượn ${majorNames})`
        : 'Vô Chính Diệu'
      : effectiveMajors.map((s) => s.name).join(', ') || 'Vô Chính Diệu';
    return `Cung Tật Ách (${palace.branchVi}): ${majorShort} — giữ nếp sinh hoạt điều độ.`;
  }

  const tierTail =
    score >= 82
      ? 'nền sáng, thuận phát.'
      : score >= 70
        ? 'nền vững, có lực.'
        : score >= 56
          ? 'cân bằng, ổn định.'
          : score >= 45
            ? 'cản lực, đi chậm.'
            : 'áp lực, cần thủ.';

  const majorShort = isVcd
    ? `VCD (${majorNames || 'trống'})`
    : majorNames || 'Vô Chính Diệu';

  const ttFlag = isPhiTinh
    ? ''
    : palace.tuanTrung && palace.trietLo
      ? 'Tuần·Triệt'
      : palace.tuanTrung
        ? 'Tuần'
        : palace.trietLo
          ? 'Triệt'
          : '';
  const cue =
    satStars[0]
      ? `gặp ${satStars[0]}`
      : ttFlag || (catStars[0] ? `có ${catStars[0]}` : '');

  const full = cue
    ? `${majorShort} (${cue}) — ${tierTail}`
    : `${majorShort} — ${tierTail}`;
  if (full.length <= 82) return full;
  return `${majorShort}${ttFlag ? ` (${ttFlag})` : ''} — ${tierTail}`;
}

function buildAnnualLabelVi(annualDelta: number, yr: number): string {
  if (annualDelta >= 2) return `+${annualDelta} · Năm ${yr} Thuận khí`;
  if (annualDelta === 1) return `+1 · Năm ${yr} Khởi sắc nhẹ`;
  if (annualDelta === 0) return `Năm ${yr} Bình ổn (±0)`;
  if (annualDelta === -1) return `-1 · Năm ${yr} Giữ nhịp chắc`;
  return `${annualDelta} · Năm ${yr} Cần thủ`;
}

export function classifyAnnualPulseVi(annualDelta: number): ClassicalAnnualPulseVi {
  if (annualDelta >= 6) return 'Vượng khí';
  if (annualDelta >= 2) return 'Thuận nhịp';
  if (annualDelta <= -6) return 'Áp lực cao';
  if (annualDelta <= -2) return 'Chậm lại';
  return 'Bình hòa';
}

export function classifyMonthlyPulseVi(score: number): ClassicalAnnualPulseVi {
  if (score >= 82) return 'Vượng khí';
  if (score >= 70) return 'Thuận nhịp';
  if (score >= 55) return 'Bình hòa';
  if (score >= 42) return 'Chậm lại';
  return 'Áp lực cao';
}

export function computeExpertPalaceScores(
  sheet: ZiweiChartIR,
  options?: ComputeExpertPalaceScoresOptions,
): ExpertPalaceScore[] {
  const isPhiTinh = sheet.silo === 'bac-phai-phi-tinh';
  const nominalAge = options?.nominalAge ?? sheet.luuNien?.nominalAge ?? 30;
  const targetYear = options?.targetYear ?? sheet.luuNien?.targetYear ?? null;
  const yr = targetYear ?? new Date(Date.now() + 7 * 3600_000).getUTCFullYear();

  const palaceByBranch = new Map<number, ZiweiPalaceIR>();
  for (const p of sheet.palaces) {
    palaceByBranch.set(p.branchIndex, p);
  }

  const seatedByBranch: ZiweiStarIR[][] = [];
  const natalTransformsByBranch: Set<SihuaTransform>[] = [];
  for (let b = 0; b < 12; b++) {
    const p = palaceByBranch.get(b)!;
    const seated = collectSeatedStars(p, isPhiTinh);
    seatedByBranch[b] = seated;
    natalTransformsByBranch[b] = getNatalTransforms(seated);
  }

  const hasStar = (b: number, starName: string): boolean =>
    seatedByBranch[b]!.some((s) => s.name === starName);

  // Pass 1: majorBase, localCatOnly, localSatOnly
  const majorBaseArr: number[] = [];
  const localCatOnlyArr: number[] = [];
  const localSatOnlyArr: number[] = [];
  const isVcdArr: boolean[] = [];
  const effectiveMajorsArr: ZiweiStarIR[][] = [];

  for (let b = 0; b < 12; b++) {
    const palace = palaceByBranch.get(b)!;
    const oppPalace = palaceByBranch.get((b + 6) % 12)!;
    const isVcd = palace.voChinhDieu || palace.majorStars.length === 0;
    isVcdArr[b] = isVcd;

    const effectiveMajors = isVcd
      ? palace.borrowedMajorStars.length > 0
        ? palace.borrowedMajorStars
        : oppPalace.majorStars
      : palace.majorStars;
    effectiveMajorsArr[b] = effectiveMajors;

    if (isPhiTinh) {
      majorBaseArr[b] = 0;
    } else if (!isVcd) {
      majorBaseArr[b] = computeDirectMajorRaw(palace.majorStars, false);
    } else {
      const oppRaw = computeDirectMajorRaw(effectiveMajors, false);
      const hasKhong =
        palace.tuanTrung ||
        palace.trietLo ||
        palace.tamKhongTypes.length > 0 ||
        hasStar(b, 'Địa Không') ||
        hasStar(b, 'Thiên Không');
      const rawVcd = Math.round(oppRaw * 0.65) + (hasKhong ? 3 : -4);
      majorBaseArr[b] = clampInt(Math.min(hasKhong ? 5 : 4, rawVcd), -12, 5);
    }

    const transforms = natalTransformsByBranch[b]!;
    let localCatOnly = 0;
    if (transforms.has('Hóa Lộc')) localCatOnly += 9;
    if (transforms.has('Hóa Quyền')) localCatOnly += 7;
    if (transforms.has('Hóa Khoa')) localCatOnly += 6;
    for (const s of seatedByBranch[b]!) {
      if (isPhiTinh && !BAC_PHAI_18_CORE_STARS.has(s.name)) continue;
      if (TOP_CAT_STARS.has(s.name)) localCatOnly += 4;
      else if (!isPhiTinh && SECONDARY_CAT_STARS.has(s.name)) localCatOnly += 2;
    }
    localCatOnlyArr[b] = localCatOnly;

    const tamPhuong = [b, (b + 6) % 12, (b + 4) % 12, (b + 8) % 12];
    const hasHoaKhoaInTamPhuong = tamPhuong.some((idx) =>
      natalTransformsByBranch[idx]!.has('Hóa Khoa'),
    );
    let localSatOnly = 0;
    if (transforms.has('Hóa Kỵ')) {
      localSatOnly += hasHoaKhoaInTamPhuong ? -5 : -10;
    }
    if (!isPhiTinh) {
      for (const s of seatedByBranch[b]!) {
        if (LUC_SAT_STARS.has(s.name)) {
          localSatOnly += isBright(s.brightness) ? -3 : -6;
        } else if (SECONDARY_SAT_STARS.has(s.name)) {
          localSatOnly -= 2;
        }
      }
    }
    localSatOnlyArr[b] = localSatOnly;
  }

  // Annual Tứ Hóa placements (resolved once for all 12 palaces)
  const lnPlacements: readonly {
    transform: SihuaTransform;
    starName: string;
    branchIndex: number;
    palaceName: string;
  }[] =
    options?.multiSihua?.luuNienSihua && options.multiSihua.luuNienSihua.length > 0
      ? options.multiSihua.luuNienSihua
      : (sheet.luuNien?.luuNienSihua ?? []);
  const dhPlacements = resolveDaiHanTransforms(sheet, palaceByBranch, seatedByBranch, options);

  // Pass 2: combos, Tuần/Triệt, Tam Phương + Giáp Cung, Annual Delta, Output
  const results: ExpertPalaceScore[] = [];
  for (let b = 0; b < 12; b++) {
    const palace = palaceByBranch.get(b)!;
    const opp = (b + 6) % 12;
    const th1 = (b + 4) % 12;
    const th2 = (b + 8) % 12;
    const tamPhuong = [b, opp, th1, th2];

    const tpHasStar = (starName: string): boolean => tamPhuong.some((idx) => hasStar(idx, starName));
    const tpHasTransform = (tr: SihuaTransform): boolean =>
      tamPhuong.some((idx) => natalTransformsByBranch[idx]!.has(tr));

    let comboCatBonus = 0;
    if (tpHasStar('Lộc Tồn') && tpHasTransform('Hóa Lộc')) comboCatBonus += 4;
    if ((tpHasStar('Lộc Tồn') || tpHasTransform('Hóa Lộc')) && tpHasStar('Thiên Mã')) {
      comboCatBonus += 3;
    }
    if (tpHasStar('Văn Xương') && tpHasStar('Văn Khúc')) comboCatBonus += 3;
    if (tpHasStar('Tả Phụ') && tpHasStar('Hữu Bật')) comboCatBonus += 3;
    if (tpHasStar('Thiên Khôi') && tpHasStar('Thiên Việt')) comboCatBonus += 3;
    const catBonus = clampInt(localCatOnlyArr[b]! + comboCatBonus, 0, 32);

    const selfTransforms = natalTransformsByBranch[b]!;
    let comboSatPenalty = 0;
    if (
      (hasStar(b, 'Địa Không') || hasStar(b, 'Địa Kiếp')) &&
      tpHasStar('Địa Không') &&
      tpHasStar('Địa Kiếp')
    ) {
      comboSatPenalty -= 4;
    }
    if (
      (hasStar(b, 'Thiên Hình') || selfTransforms.has('Hóa Kỵ')) &&
      tpHasStar('Thiên Hình') &&
      tpHasTransform('Hóa Kỵ')
    ) {
      comboSatPenalty -= 4;
    }
    const satPenalty = clampInt(localSatOnlyArr[b]! + comboSatPenalty, -32, 0);

    const isVcd = isVcdArr[b]!;
    const isPhuThe = palace.palaceName === 'Phu Thê';
    const lucSatSeated = isPhiTinh
      ? []
      : seatedByBranch[b]!.filter((s) => LUC_SAT_STARS.has(s.name));
    const lucSatCount = lucSatSeated.length;
    const hasHamMajor = !isPhiTinh && !isVcd && palace.majorStars.some((s) => isHam(s.brightness));
    const hasBrightMajor =
      !isPhiTinh && !isVcd && !hasHamMajor && palace.majorStars.some((s) => isBright(s.brightness));
    const hasLocMa = !isPhiTinh && (hasStar(b, 'Lộc Tồn') || hasStar(b, 'Thiên Mã'));
    // Classical Tân Biên / Toàn Thư: Tuần Trung & Triệt Lộ on Phu Thê obstruct marital ease
    // and never manufacture a protective score bonus on dim or sát-heavy marriage palaces.
    const isProtective = !isPhuThe && (hasHamMajor || lucSatCount >= 2);
    const isModerating = !isProtective && (hasBrightMajor || hasLocMa);

    // Natal Tuần/Triệt adjustment is strictly age/year-invariant (trietScale = 1.0).
    // Classical pre-30 vs post-30 Triệt lifecycle nuance is expressed in classicalProfile.stageNoteVi.
    let tuanTrietAdj = 0;
    if (!isPhiTinh && (palace.tuanTrung || palace.trietLo)) {
      const trietBase = hasHamMajor && lucSatCount >= 2 ? 6 : 5;
      const trietVal = isProtective
        ? trietBase
        : isModerating
          ? -6
          : isVcd
            ? 0
            : -2;

      const tuanVal = isProtective
        ? hasHamMajor && lucSatCount >= 2
          ? 6
          : 4
        : isModerating
          ? -4
          : isVcd
            ? 0
            : -1;

      if (palace.tuanTrung && palace.trietLo) {
        tuanTrietAdj = clampInt(Math.round(trietVal + tuanVal * 0.5), -8, 6);
      } else if (palace.trietLo) {
        tuanTrietAdj = normZero(trietVal);
      } else {
        tuanTrietAdj = normZero(tuanVal);
      }
    }

    const localNet = (idx: number): number =>
      majorBaseArr[idx]! + localCatOnlyArr[idx]! + localSatOnlyArr[idx]!;
    const tamPhuongPart = clampInt(
      Math.round(localNet(opp) * 0.25 + localNet(th1) * 0.15 + localNet(th2) * 0.15),
      -12,
      12,
    );

    const prev = (b + 11) % 12;
    const next = (b + 1) % 12;
    const isFlanking = (a: string, c: string): boolean =>
      (hasStar(prev, a) && hasStar(next, c)) || (hasStar(prev, c) && hasStar(next, a));
    let giapRaw = 0;
    for (const [a, c] of POSITIVE_FLANK_PAIRS) {
      if (isFlanking(a, c)) giapRaw += 3;
    }
    for (const [a, c] of NEGATIVE_FLANK_PAIRS) {
      if (isFlanking(a, c)) giapRaw -= 3;
    }
    const giapPart = clampInt(giapRaw, -4, 4);
    const tamPhuongGiapAdj = clampInt(tamPhuongPart + giapPart, -14, 14);

    const majorBase = majorBaseArr[b]!;
    const hasNatalKy = selfTransforms.has('Hóa Kỵ');
    const hasDirectKhongKiep = hasStar(b, 'Địa Không') || hasStar(b, 'Địa Kiếp');
    const hasKhongKiepPair =
      hasDirectKhongKiep && tpHasStar('Địa Không') && tpHasStar('Địa Kiếp');
    const rawScore = clampInt(
      Math.round(58 + majorBase + catBonus + satPenalty + tuanTrietAdj + tamPhuongGiapAdj),
      25,
      98,
    );
    // Classical Cát trung tàng Sát & Không Kiếp ceilings:
    // - Direct Không/Kiếp or Hóa Kỵ on Phu Thê caps bright clusters below "Đại Cát" (>= 82).
    // - Vô Chính Diệu struck by full Không–Kiếp Tam Phương hội chiếu cannot inflate into "Thuận Lợi" (>= 70).
    let score = rawScore;
    if (isPhuThe && (hasDirectKhongKiep || hasNatalKy)) {
      score = Math.min(score, 74);
    }
    if (isVcd && hasKhongKiepPair && palace.palaceName !== 'Tật Ách') {
      score = Math.min(score, 64);
    }
    const tierVi: ExpertScoreTierVi = scoreTierFromNumber(score);

    // Breakdown factorsVi (always include majorBase, omit 0-value non-major items)
    const factorsVi: string[] = [
      isVcd ? `VCD ${signed(majorBase)}` : `Chính tinh ${signed(majorBase)}`,
    ];
    if (catBonus !== 0) factorsVi.push(`Cát ${signed(catBonus)}`);
    if (satPenalty !== 0) factorsVi.push(`Sát ${satPenalty}`);
    if (tuanTrietAdj !== 0) {
      const ttName =
        palace.tuanTrung && palace.trietLo
          ? 'Tuần·Triệt'
          : palace.trietLo
            ? 'Triệt'
            : 'Tuần';
      factorsVi.push(`${ttName} ${signed(tuanTrietAdj)}`);
    }
    if (tamPhuongGiapAdj !== 0) {
      factorsVi.push(`Tam phương ${signed(tamPhuongGiapAdj)}`);
    }

    // Multi-layer Annual Delta
    let lnSihuaSum = 0;
    const directLnTriggers: string[] = [];
    const oppLnTriggers: string[] = [];
    const thLnTriggers: string[] = [];
    for (const tr of lnPlacements) {
      const w = spatialWeight(tr.branchIndex, b);
      if (w === 0) continue;
      lnSihuaSum += sihuaWeight(tr.transform) * w;
      if (tr.branchIndex === b) {
        directLnTriggers.push(`LN ${tr.transform} (${tr.starName})`);
      } else if (tr.branchIndex === opp) {
        oppLnTriggers.push(`Đối ${palaceByBranch.get(opp)!.branchVi}: LN ${tr.transform.replace('Hóa ', '')}`);
      } else {
        thLnTriggers.push(`TH ${palaceByBranch.get(tr.branchIndex)!.branchVi}: LN ${tr.transform.replace('Hóa ', '')}`);
      }
    }
    const lnSihua = normZero(Math.round(lnSihuaSum));

    let dhSihuaSum = 0;
    const directDhTriggers: string[] = [];
    const fallbackDhTriggers: string[] = [];
    for (const tr of dhPlacements) {
      const w = spatialWeight(tr.branchIndex, b);
      if (w === 0) continue;
      dhSihuaSum += sihuaWeight(tr.transform) * 0.5 * w;
      if (tr.branchIndex === b) {
        directDhTriggers.push(`ĐH ${tr.transform} (${tr.starName})`);
      } else if (tr.branchIndex === opp) {
        fallbackDhTriggers.push(`Đối ${palaceByBranch.get(opp)!.branchVi}: ĐH ${tr.transform.replace('Hóa ', '')}`);
      } else {
        fallbackDhTriggers.push(`TH ${palaceByBranch.get(tr.branchIndex)!.branchVi}: ĐH ${tr.transform.replace('Hóa ', '')}`);
      }
    }
    const dhSihua = normZero(Math.round(dhSihuaSum));

    const luuStars = isPhiTinh ? [] : (sheet.luuNien?.luuDongTinhByBranch?.[b] ?? []);
    let luuDongTinhSum = 0;
    const luuTriggers: string[] = [];
    for (const rawStar of luuStars) {
      const clean = canonicalStarName(rawStar.replace(/^(?:Lưu\s+|L\.)/i, '').trim());
      if (clean === 'Thái Tuế') {
        const ttDelta =
          score >= 62 ? 1 : score <= 54 ? -1 : catBonus >= Math.abs(satPenalty) ? 1 : -1;
        luuDongTinhSum += ttDelta;
        luuTriggers.push('Lưu Thái Tuế');
      } else if (Object.hasOwn(LUU_DONG_TINH_WEIGHTS, clean)) {
        luuDongTinhSum += LUU_DONG_TINH_WEIGHTS[clean]!;
        luuTriggers.push(rawStar.trim());
      }
    }
    const luuDongTinh = normZero(luuDongTinhSum);

    const isLN = sheet.luuNien?.luuNienPalaceBranch === b;
    const isTH = sheet.luuNien?.tieuHanPalaceBranch === b;
    let hanPalaceHit = 0;
    const hanTriggers: string[] = [];
    if (isLN || isTH) {
      const dir =
        score >= 62
          ? 1
          : score <= 54
            ? -1
            : majorBase + catBonus >= Math.abs(satPenalty)
              ? 1
              : -1;
      const mag = isLN ? 2 : score >= 68 || score <= 50 ? 2 : 1;
      hanPalaceHit = clampInt(dir * mag, -2, 2);
      if (isLN) hanTriggers.push(`Lưu Niên ${yr}`);
      if (isTH) hanTriggers.push(`Tiểu Hạn ${yr}`);
    }

    const annualDelta = clampInt(lnSihua + dhSihua + luuDongTinh + hanPalaceHit, -15, 15);
    const annualScore = clampInt(score + annualDelta, 25, 98);

    const directAndSelf = [
      ...directLnTriggers,
      ...directDhTriggers,
      ...luuTriggers,
      ...hanTriggers,
    ];
    const triggersVi: string[] = [];
    for (const trig of directAndSelf) {
      if (!triggersVi.includes(trig)) {
        triggersVi.push(trig);
        if (triggersVi.length >= 2) break;
      }
    }
    if (triggersVi.length < 2) {
      const extPool =
        oppLnTriggers.length > 0
          ? [...oppLnTriggers, ...(annualDelta !== 0 ? fallbackDhTriggers : [])]
          : annualDelta !== 0
            ? [...fallbackDhTriggers, ...thLnTriggers]
            : [];
      for (const trig of extPool) {
        if (!triggersVi.includes(trig)) {
          triggersVi.push(trig);
          if (triggersVi.length >= 2) break;
        }
      }
    }

    // Star lists for UI & synthesis
    const catStars: string[] = [];
    for (const s of seatedByBranch[b]!) {
      if (isPhiTinh && !BAC_PHAI_18_CORE_STARS.has(s.name)) continue;
      if (TOP_CAT_STARS.has(s.name) && !catStars.includes(s.name)) catStars.push(s.name);
    }
    if (!isPhiTinh) {
      for (const s of seatedByBranch[b]!) {
        if (SECONDARY_CAT_STARS.has(s.name) && !catStars.includes(s.name)) catStars.push(s.name);
      }
    }

    const satStars: string[] = [];
    if (!isPhiTinh) {
      for (const s of lucSatSeated) {
        if (!satStars.includes(s.name)) satStars.push(s.name);
      }
    }
    if (hasNatalKy && !satStars.includes('Hóa Kỵ')) satStars.push('Hóa Kỵ');
    if (!isPhiTinh) {
      for (const s of seatedByBranch[b]!) {
        if (SECONDARY_SAT_STARS.has(s.name) && !satStars.includes(s.name)) satStars.push(s.name);
      }
    }

    // External supports & pressures (max 2 compact items each like 'Đối Ngọ: Hữu Bật')
    const externalSupports: string[] = [];
    const externalPressures: string[] = [];
    for (const [extIdx, prefix] of [
      [opp, `Đối ${palaceByBranch.get(opp)!.branchVi}`],
      [th1, `TH ${palaceByBranch.get(th1)!.branchVi}`],
      [th2, `TH ${palaceByBranch.get(th2)!.branchVi}`],
    ] as const) {
      const extStars = seatedByBranch[extIdx]!;
      const extTr = natalTransformsByBranch[extIdx]!;
      if (externalSupports.length < 2) {
        const sup: string[] = [];
        for (const tr of ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa'] as const) {
          if (extTr.has(tr)) sup.push(tr);
        }
        for (const s of extStars) {
          if (isPhiTinh && !BAC_PHAI_18_CORE_STARS.has(s.name)) continue;
          if (TOP_CAT_STARS.has(s.name)) sup.push(s.name);
        }
        const line = sup[0] ? formatExternalLine(prefix, [sup[0]]) : null;
        if (line) externalSupports.push(line);
      }
      if (externalPressures.length < 2) {
        const pres: string[] = [];
        if (extTr.has('Hóa Kỵ')) pres.push('Hóa Kỵ');
        if (!isPhiTinh) {
          for (const s of extStars) {
            if (LUC_SAT_STARS.has(s.name)) pres.push(s.name);
          }
        }
        const line = pres[0] ? formatExternalLine(prefix, [pres[0]]) : null;
        if (line) externalPressures.push(line);
      }
    }

    const tuanTrietFlags: string[] = [];
    if (!isPhiTinh) {
      if (palace.tuanTrung) tuanTrietFlags.push('Tuần');
      if (palace.trietLo) tuanTrietFlags.push('Triệt');
    }

    const effectiveMajors = effectiveMajorsArr[b]!;
    const effectiveMajorStars = effectiveMajors.map(
      (s) => `${s.name}${!isPhiTinh && s.brightness ? ` (${s.brightness})` : ''}`,
    );

    const summaryVi = buildCompactSummaryVi({
      palace,
      isVcd,
      effectiveMajors,
      catStars,
      satStars,
      score,
      isPhiTinh,
    });

    const isBrightPhuTheHeavySat = isPhuThe && hasBrightMajor && lucSatSeated.length >= 2;
    const catTrungTangSatHits =
      palace.palaceName !== 'Tật Ách' &&
      ((score >= 70 && (hasNatalKy || lucSatSeated.length > 0)) || isBrightPhuTheHeavySat)
        ? [...(hasNatalKy ? ['Hóa Kỵ'] : []), ...lucSatSeated.map((s) => s.name)]
        : [];

    let strengthLevel: ClassicalStrengthLevel;
    let strengthVi: ExpertClassicalPalaceProfile['strengthVi'];
    if ((!isVcd && majorBase >= 10 && catBonus >= 12) || (!isVcd && majorBase >= 6 && catBonus >= 18)) {
      strengthLevel = 'RAT_VUNG';
      strengthVi = 'Rất vững';
    } else if (
      (!isVcd && (majorBase >= 6 || (majorBase >= 0 && catBonus >= 12))) ||
      (isVcd && majorBase >= 6 && catBonus >= 12)
    ) {
      strengthLevel = 'VUNG';
      strengthVi = 'Vững';
    } else if ((isVcd && catBonus < 8) || (!isVcd && majorBase <= -5 && catBonus < 10)) {
      strengthLevel = 'MONG';
      strengthVi = 'Mỏng / VCD';
    } else {
      strengthLevel = 'TRUNG_BINH';
      strengthVi = 'Trung bình';
    }

    let pressureLevel: ClassicalPressureLevel;
    let pressureVi: ExpertClassicalPalaceProfile['pressureVi'];
    if (
      satPenalty <= -12 ||
      hasKhongKiepPair ||
      (hasNatalKy && lucSatCount >= 1) ||
      lucSatCount >= 2
    ) {
      pressureLevel = 'AP_LUC_MANH';
      pressureVi = 'Áp lực mạnh';
    } else if (
      satPenalty <= -4 ||
      hasDirectKhongKiep ||
      hasNatalKy ||
      (!isPhiTinh && (palace.tuanTrung || palace.trietLo))
    ) {
      pressureLevel = 'CO_THU_THACH';
      pressureVi = 'Có cản trở';
    } else if (satPenalty < 0 || externalPressures.length > 0) {
      pressureLevel = 'IT_CAN_TRO';
      pressureVi = 'Ít cản trở';
    } else {
      pressureLevel = 'RAT_EM';
      pressureVi = 'Rất êm';
    }

    const strengthStarsVi = [...effectiveMajorStars, ...catStars].slice(0, 4);
    const pressureStarsVi = [...tuanTrietFlags, ...satStars].slice(0, 4);
    const annualPulseVi = classifyAnnualPulseVi(annualDelta);
    const stageNoteVi =
      !isPhiTinh && palace.trietLo
        ? nominalAge < 30
          ? 'Triệt án ngữ — nhịp cản trở rõ hơn ở giai đoạn trước tuổi 30; càng về trung vận lực cản càng lắng dần.'
          : 'Triệt án ngữ — sau tuổi 30 lực cản của Triệt lắng dần, nền chính tinh dễ phát huy hơn giai đoạn đầu.'
        : undefined;

    const classicalProfile: ExpertClassicalPalaceProfile = {
      rubricVersion: 'classical-2axis-v1',
      strengthLevel,
      strengthVi,
      strengthStarsVi,
      pressureLevel,
      pressureVi,
      pressureStarsVi,
      annualPulseVi,
      ...(stageNoteVi ? { stageNoteVi } : {}),
    };

    const entry: ExpertPalaceScore = {
      branchIndex: palace.branchIndex,
      branchVi: palace.branchVi,
      palaceName: palace.palaceName,
      score,
      tierVi,
      annualYear: targetYear,
      annualDelta,
      annualScore,
      isVoChinhDieu: isVcd,
      effectiveMajorStars,
      catStars,
      satStars,
      externalSupports,
      externalPressures,
      tuanTrietFlags,
      summaryVi,
      ...(catTrungTangSatHits.length > 0
        ? {
            catTrungTangSatVi: `Cát trung tàng Sát: có ${catTrungTangSatHits.slice(0, 2).join(', ')}, tránh chủ quan.`,
          }
        : {}),
      classicalProfile,
      breakdown: {
        majorBase,
        catBonus,
        satPenalty,
        tuanTrietAdj,
        tamPhuongGiapAdj,
        factorsVi,
      },
      annualBreakdown: {
        lnSihua,
        dhSihua,
        luuDongTinh,
        hanPalaceHit,
        labelVi: buildAnnualLabelVi(annualDelta, yr),
        triggersVi,
      },
    };
    results.push(entry);
  }

  return results;
}

function sanitizeSheetForPhiTinh(sheet: ZiweiChartIR): ZiweiChartIR {
  if (sheet.silo !== 'bac-phai-phi-tinh') return sheet;
  return {
    ...sheet,
    palaces: sheet.palaces.map((p) => ({
      ...p,
      tuanTrung: false,
      trietLo: false,
      majorStars: p.majorStars.map((s) => ({ ...s, brightness: null })),
      minorStars: p.minorStars.filter((s) => BAC_PHAI_18_CORE_STARS.has(s.name)),
    })),
  };
}

export function detectTuHuyetAlert(
  sheet: ZiweiChartIR,
  scores: readonly ExpertPalaceScore[],
  lunarBirthYear?: number,
): ExpertTuHuyetAlert {
  const wasmSheet = sanitizeSheetForPhiTinh(sheet);
  const alert = vanmenhWasm<ExpertTuHuyetAlert>('scoring.detectTuHuyetAlert', {
    sheet: wasmSheet,
    scores,
    ...(lunarBirthYear !== undefined ? { lunarBirthYear } : {}),
  });
  const stripRawScore = (text: string): string => text.replace(/\s*\(\d+\/100\)/g, '');
  return {
    ...alert,
    headlineVi: stripRawScore(alert.headlineVi),
    plainReasonVi: stripRawScore(alert.plainReasonVi),
  };
}

export function computePastThreeYears(
  temporal: NormalizedBirthTemporal,
  gender: Gender,
  birthYear: number,
  targetYear: number,
  silo: ZiweiSilo,
): ExpertPastYearCheck[] {
  const baseChecks = vanmenhWasm<ExpertPastYearCheck[]>('scoring.pastThreeYears', {
    temporal,
    gender,
    birthYear,
    targetYear,
    silo,
  });
  const targetNominalAge = Math.max(1, targetYear - birthYear + 1);
  return baseChecks.map((check) => {
    const yearSheet = castZiweiChart(temporal, gender, silo, check.year);
    const calibrated = computeExpertPalaceScores(yearSheet, {
      targetYear: check.year,
      nominalAge: targetNominalAge,
    });
    const matched = calibrated.find((s) => s.palaceName === check.luuNienPalaceName);
    if (!matched) return check;
    const natalScore = matched.score;
    const annualDelta = matched.annualDelta ?? 0;
    const annualScore = matched.annualScore ?? natalScore;
    return {
      ...check,
      natalScore,
      annualDelta,
      annualScore,
    };
  });
}

export function computeMonthlyFortuneWave(
  sheet: ZiweiChartIR,
  temporal: NormalizedBirthTemporal,
  scores: readonly ExpertPalaceScore[],
  targetYear: number,
): EnrichedExpertMonthlyWaveEntry[] {
  const isPhiTinh = sheet.silo === 'bac-phai-phi-tinh';
  const wasmSheet = sanitizeSheetForPhiTinh(sheet);
  const rawWave = vanmenhWasm<EnrichedExpertMonthlyWaveEntry[]>('scoring.monthlyFortuneWave', {
    sheet: wasmSheet,
    temporal,
    scores,
    targetYear,
  });
  const cleanPhiTinhWaveText = (text: string): string =>
    text
      .replace(/;\s*(?:Tuần Trung|Triệt Lộ|Sát:\s*[^.;]+)/gi, '')
      .replace(/\s*\.\s*$/, '.')
      .trim();
  return rawWave.map((entry) => ({
    ...entry,
    ...(isPhiTinh
      ? {
          expertDetailVi: cleanPhiTinhWaveText(entry.expertDetailVi),
          plainSummaryVi: cleanPhiTinhWaveText(entry.plainSummaryVi),
        }
      : {}),
    pulseLabelVi: classifyMonthlyPulseVi(entry.score),
  }));
}

export function computeAnnualTransitSummary(
  sheet: ZiweiChartIR,
  _temporal: NormalizedBirthTemporal,
  _scores: readonly ExpertPalaceScore[],
  monthlyWave: readonly ExpertMonthlyWaveEntry[],
  targetYear: number,
): ExpertAnnualTransitSummary {
  const wasmSheet = sanitizeSheetForPhiTinh(sheet);
  return vanmenhWasm('scoring.annualTransitSummary', {
    sheet: wasmSheet,
    monthlyWave,
    targetYear,
  });
}

export function formatBaziStrengthLabelVi(
  cls: BaziStrengthClass,
): 'Thân Vượng' | 'Thân Nhược' | 'Cân Bằng' {
  if (cls === 'THAN_VUONG') return 'Thân Vượng';
  if (cls === 'THAN_NHUOC') return 'Thân Nhược';
  return 'Cân Bằng';
}

export function assessBaziStrengthConsistency(bazi: BaziChartIR): BaziStrengthAssessment {
  return vanmenhWasm('scoring.assessBaziStrength', bazi);
}

export function isRuleConsistentWithBaziStrength(
  rule: { silo?: string; claimVi?: string; when?: unknown },
  effectiveStrengthClass: BaziStrengthClass,
): boolean {
  return vanmenhWasm('scoring.isRuleConsistentWithBaziStrength', {
    rule,
    effectiveStrengthClass,
  });
}

export function rankStructuralHierarchy(
  sheet: ZiweiChartIR,
  scores: readonly ExpertPalaceScore[],
  patterns: readonly ZiweiStructuredPatternIR[],
  focusPalace?: ZiweiPalaceIR,
  multiSihua?: ZiweiMultiLayerSihuaIR,
): StructuralHierarchySummary {
  const wasmSheet = sanitizeSheetForPhiTinh(sheet);
  return vanmenhWasm('scoring.rankStructuralHierarchy', {
    sheet: wasmSheet,
    scores,
    patterns,
    ...(focusPalace ? { focusPalace } : {}),
    ...(multiSihua ? { multiSihua } : {}),
  });
}
