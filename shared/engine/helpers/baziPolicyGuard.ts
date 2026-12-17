/**
 * Tier 1 Bát Tự Policy Guard — Deterministic Classical Validation & Reconciliation.
 *
 * Strict DAG Invariant: imports ONLY `./baziHelpers.js`.
 * Zero Node/DOM deps, zero Tử Vi bleed, zero PII.
 */
import {
  BAZI_ELEMENTS,
  BRANCH_ELEMENT,
  HAI_PAIRS,
  HEAVY_ROOTS,
  HIDDEN_STEMS_BY_BRANCH,
  LUC_HOP,
  PHA_PAIRS,
  SELF_HINH,
  STEM_ELEMENT,
  STEM_HOP,
  branchIdx,
  computeTenGod,
  detectCompletedTamHinh,
  isBranchClash,
  isPairPartialTamHinh,
  isStemOvercome,
  pairKey,
  stemIdx,
  type BaziElementVi,
} from './baziHelpers.js';

export interface BaziGuardHiddenStemInput {
  readonly stemVi: string;
  readonly elementVi?: string | undefined;
  readonly tenGodVi?: string | undefined;
  readonly tenGod?: string | undefined;
  readonly weightPct?: number | undefined;
  readonly weightBps?: number | undefined;
}

export interface BaziGuardPillarInput {
  readonly roleVi?: string | undefined;
  readonly stemVi?: string | undefined;
  readonly branchVi?: string | undefined;
  readonly pillar?: { readonly stemVi?: string | undefined; readonly branchVi?: string | undefined } | null | undefined;
  readonly stemElement?: string | undefined;
  readonly branchElement?: string | undefined;
  readonly tenGodStemVi?: string | undefined;
  readonly stemTenGod?: string | undefined;
  readonly hiddenStems?: readonly BaziGuardHiddenStemInput[] | undefined;
}

export interface BaziGuardPhuUcInput {
  readonly method?: string | undefined;
  readonly dungThanElementVi?: string | undefined;
  readonly hyThanElementVi?: string | undefined;
  readonly kyThanElementsVi?: readonly string[] | undefined;
  readonly summaryVi?: string | undefined;
}

export interface BaziGuardDungThanSynthesisInput {
  readonly priorityMode?: string | undefined;
  readonly specialPattern?: string | undefined;
  readonly specialPatternLabelVi?: string | undefined;
  readonly dungThanElementVi?: string | undefined;
  readonly hyThanElementVi?: string | undefined;
  readonly kyThanElementsVi?: readonly string[] | undefined;
  readonly method?: string | undefined;
  readonly benhDuocSummaryVi?: string | undefined;
}

export interface BaziGuardDaiVanInput {
  readonly index?: number | undefined;
  readonly stemVi?: string | undefined;
  readonly branchVi?: string | undefined;
  readonly pillar?: { readonly stemVi?: string | undefined; readonly branchVi?: string | undefined } | null | undefined;
  readonly labelVi?: string | undefined;
  readonly canChiVi?: string | undefined;
  readonly isCurrent?: boolean | undefined;
  readonly startAge?: number | undefined;
  readonly endAge?: number | undefined;
  readonly tenGodVi?: string | undefined;
  readonly stemTenGod?: string | undefined;
  readonly napAmVi?: string | undefined;
}

export interface BaziGuardLuuNienInput {
  readonly targetYear?: number | undefined;
  readonly activeDaiVanIndex?: number | undefined;
  readonly activeDaiVanPillar?: { readonly stemVi?: string | undefined; readonly branchVi?: string | undefined } | null | undefined;
}

export interface BaziGuardThanSatInput {
  readonly id?: string | undefined;
  readonly nameVi: string;
  readonly category?: string | undefined;
  readonly pillarPositions?: readonly string[] | undefined;
  readonly branchesVi?: readonly string[] | undefined;
  readonly meaningVi?: string | undefined;
}

export interface BaziGuardInput {
  readonly dayMasterStemVi?: string | undefined;
  readonly dayMasterElement?: string | undefined;
  readonly strengthClass?: string | undefined;
  readonly pillars?: readonly BaziGuardPillarInput[] | undefined;
  readonly yearPillar?: BaziGuardPillarInput | null | undefined;
  readonly monthPillar?: BaziGuardPillarInput | null | undefined;
  readonly dayPillar?: BaziGuardPillarInput | null | undefined;
  readonly hourPillar?: BaziGuardPillarInput | null | undefined;
  readonly phuUcDungThanVi?: string | undefined;
  readonly phuUcDungThan?: BaziGuardPhuUcInput | null | undefined;
  readonly dungThanSynthesis?: BaziGuardDungThanSynthesisInput | null | undefined;
  readonly strengthBreakdown?: Record<string, unknown> | null | undefined;
  readonly activeDaiVan?: BaziGuardDaiVanInput | null | undefined;
  readonly activeDaiVanIndex?: number | undefined;
  readonly daiVan?: readonly BaziGuardDaiVanInput[] | undefined;
  readonly daiVanList?: readonly BaziGuardDaiVanInput[] | undefined;
  readonly luuNien?: BaziGuardLuuNienInput | null | undefined;
  readonly thanSat?: readonly BaziGuardThanSatInput[] | undefined;
}

export interface ResolvedEffectiveBaziDungThan {
  readonly priorityMode: string | null;
  readonly specialPattern: string;
  readonly specialPatternLabelVi: string;
  readonly isTrueTongCach: boolean;
  readonly wasDowngradedFromFalseTong: boolean;
  readonly downgradeCaveatVi: string | null;
  readonly dungThanElementVi: BaziElementVi | null;
  readonly hyThanElementVi: BaziElementVi | null;
  readonly kyThanElementsVi: readonly BaziElementVi[];
  readonly method: string | null;
  readonly benhDuocSummaryVi: string;
  readonly wasHyThanReconciled: boolean;
  readonly wasDieuHauSanitized: boolean;
}

export interface PhucNgamPhanNgamHit {
  readonly targetKind: 'natal' | 'dai_van';
  readonly roleVi: string;
  readonly canChiVi: string;
}

export interface PhucNgamPhanNgamResult {
  readonly hasPhucNgam: boolean;
  readonly hasPhanNgam: boolean;
  readonly phucNgamHits: readonly PhucNgamPhanNgamHit[];
  readonly phanNgamHits: readonly PhucNgamPhanNgamHit[];
  readonly labelsVi: readonly string[];
}

export interface DaiVanNatalInteractionResult {
  readonly hasActiveDaiVan: boolean;
  readonly activeDaiVanCanChiVi: string | null;
  readonly phucNgam: readonly string[];
  readonly phanNgam: readonly string[];
  readonly completedTamHinh: readonly string[];
  readonly lucXung: readonly string[];
  readonly tuongHinh: readonly string[];
  readonly tuHinh: readonly string[];
  readonly banHinh: readonly string[];
  readonly lucHop: readonly string[];
  readonly tamHop: readonly string[];
  readonly banTamHop: readonly string[];
  readonly lucHai: readonly string[];
  readonly lucPha: readonly string[];
  readonly nguHop: readonly string[];
  readonly allLabelsVi: readonly string[];
}

export interface ClassifiedThanSatAnchorNote {
  readonly id: string;
  readonly nameVi: string;
  readonly category: string;
  readonly pillarPositions: readonly string[];
  readonly branchesVi: readonly string[];
  readonly anchorVi: string;
  readonly isYinYangBlade: boolean;
  readonly classicalNoteVi: string | null;
}

const WEAK_TONG_PATTERNS = new Set(['TONG_TAI', 'TONG_SAT', 'TONG_NHI', 'TONG_THE']);
const STRONG_TONG_PATTERNS = new Set(['TONG_VUONG', 'CHUYEN_VUONG']);
const EXTREME_WINTER_BRANCHES = new Set(['Hợi', 'Tý', 'Sửu']);
const EXTREME_SUMMER_BRANCHES = new Set(['Tỵ', 'Ngọ', 'Mùi']);
const YIN_STEMS = new Set(['Ất', 'Đinh', 'Kỷ', 'Tân', 'Quý']);

const GUARD_TAM_HOP_GROUPS: readonly {
  readonly branches: readonly [string, string, string];
  readonly elementVi: BaziElementVi;
  readonly labelVi: string;
}[] = [
  { branches: ['Thân', 'Tý', 'Thìn'], elementVi: 'Thủy', labelVi: 'Thân–Tý–Thìn (Thủy)' },
  { branches: ['Hợi', 'Mão', 'Mùi'], elementVi: 'Mộc', labelVi: 'Hợi–Mão–Mùi (Mộc)' },
  { branches: ['Dần', 'Ngọ', 'Tuất'], elementVi: 'Hỏa', labelVi: 'Dần–Ngọ–Tuất (Hỏa)' },
  { branches: ['Tỵ', 'Dậu', 'Sửu'], elementVi: 'Kim', labelVi: 'Tỵ–Dậu–Sửu (Kim)' },
];

const TAM_HOP_THAN_SAT_RULES: readonly {
  readonly triad: readonly [string, string, string];
  readonly stars: Readonly<Record<string, string>>;
}[] = [
  {
    triad: ['Dần', 'Ngọ', 'Tuất'],
    stars: { 'Dịch Mã': 'Thân', 'Đào Hoa': 'Mão', 'Hoa Cái': 'Tuất', 'Tướng Tinh': 'Ngọ' },
  },
  {
    triad: ['Thân', 'Tý', 'Thìn'],
    stars: { 'Dịch Mã': 'Dần', 'Đào Hoa': 'Dậu', 'Hoa Cái': 'Thìn', 'Tướng Tinh': 'Tý' },
  },
  {
    triad: ['Tỵ', 'Dậu', 'Sửu'],
    stars: { 'Dịch Mã': 'Hợi', 'Đào Hoa': 'Ngọ', 'Hoa Cái': 'Sửu', 'Tướng Tinh': 'Dậu' },
  },
  {
    triad: ['Hợi', 'Mão', 'Mùi'],
    stars: { 'Dịch Mã': 'Tỵ', 'Đào Hoa': 'Tý', 'Hoa Cái': 'Mùi', 'Tướng Tinh': 'Mão' },
  },
];

const STEM_ANCHORED_THAN_SAT = new Set([
  'Thiên Ất Quý Nhân',
  'Văn Xương',
  'Học Đường',
  'Lộc Thần',
  'Dương Nhận',
  'Quốc Ấn',
  'Kim Dư',
]);

function normalizeElementVi(raw: string | undefined | null): BaziElementVi | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  for (const el of BAZI_ELEMENTS) {
    if (trimmed === el || trimmed.toLowerCase() === el.toLowerCase()) return el;
  }
  return null;
}

function normalizeElementList(raw: readonly string[] | undefined | null): BaziElementVi[] {
  if (!Array.isArray(raw)) return [];
  const out: BaziElementVi[] = [];
  for (const item of raw) {
    const el = normalizeElementVi(item);
    if (el && !out.includes(el)) out.push(el);
  }
  return out;
}

function isElementControlling(controller: BaziElementVi, target: BaziElementVi): boolean {
  const cIdx = BAZI_ELEMENTS.indexOf(controller);
  const tIdx = BAZI_ELEMENTS.indexOf(target);
  return cIdx >= 0 && tIdx >= 0 && (cIdx + 2) % 5 === tIdx;
}

interface NormalizedGuardPillar {
  readonly roleVi?: string | undefined;
  readonly stemVi: string;
  readonly branchVi: string;
  readonly stemElement?: string | undefined;
  readonly branchElement?: string | undefined;
  readonly tenGodStemVi?: string | undefined;
  readonly hiddenStems?: readonly BaziGuardHiddenStemInput[] | undefined;
}

function normalizeGuardPillar(p: BaziGuardPillarInput | null | undefined): NormalizedGuardPillar | null {
  if (!p) return null;
  const stemVi = (p.stemVi ?? p.pillar?.stemVi ?? '').trim();
  const branchVi = (p.branchVi ?? p.pillar?.branchVi ?? '').trim();
  if (stemIdx(stemVi) < 0 || branchIdx(branchVi) < 0) return null;
  return {
    roleVi: p.roleVi,
    stemVi,
    branchVi,
    stemElement: p.stemElement,
    branchElement: p.branchElement,
    tenGodStemVi: p.tenGodStemVi ?? p.stemTenGod,
    hiddenStems: p.hiddenStems,
  };
}

function extractFourPillars(
  bazi: BaziGuardInput | undefined | null,
): readonly [NormalizedGuardPillar, NormalizedGuardPillar, NormalizedGuardPillar, NormalizedGuardPillar] | null {
  if (!bazi) return null;
  if (Array.isArray(bazi.pillars) && bazi.pillars.length === 4) {
    const yr = normalizeGuardPillar(bazi.pillars[0]);
    const mo = normalizeGuardPillar(bazi.pillars[1]);
    const dy = normalizeGuardPillar(bazi.pillars[2]);
    const hr = normalizeGuardPillar(bazi.pillars[3]);
    if (yr && mo && dy && hr) {
      return [yr, mo, dy, hr];
    }
  }
  const yr = normalizeGuardPillar(bazi.yearPillar);
  const mo = normalizeGuardPillar(bazi.monthPillar);
  const dy = normalizeGuardPillar(bazi.dayPillar);
  const hr = normalizeGuardPillar(bazi.hourPillar);
  if (yr && mo && dy && hr) {
    return [yr, mo, dy, hr];
  }
  return null;
}

function extractAnyPillars(bazi: BaziGuardInput | undefined | null): readonly NormalizedGuardPillar[] {
  const four = extractFourPillars(bazi);
  if (four) return four;
  if (!bazi) return [];
  const raw = Array.isArray(bazi.pillars)
    ? bazi.pillars
    : [bazi.yearPillar, bazi.monthPillar, bazi.dayPillar, bazi.hourPillar];
  return raw.map(normalizeGuardPillar).filter((p): p is NormalizedGuardPillar => p !== null);
}

interface NormalizedHiddenStem {
  readonly stemVi: string;
  readonly tenGodVi: string;
  readonly weightPct: number;
}

function getNormalizedHiddenStems(
  pillar: NormalizedGuardPillar,
  dmStem: string,
): readonly NormalizedHiddenStem[] {
  const fallback = HIDDEN_STEMS_BY_BRANCH[pillar.branchVi] ?? [];
  if (Array.isArray(pillar.hiddenStems) && pillar.hiddenStems.length > 0) {
    const totalBps = pillar.hiddenStems.reduce(
      (sum, hs) => sum + (typeof hs.weightBps === 'number' ? hs.weightBps : 0),
      0,
    );
    const bpsDivisor = totalBps > 1500 ? 100 : 10;
    return pillar.hiddenStems.map((hs, idx) => {
      const weightPct =
        typeof hs.weightPct === 'number'
          ? hs.weightPct
          : typeof hs.weightBps === 'number'
            ? hs.weightBps / bpsDivisor
            : fallback[idx]?.weightPct ?? 0;
      const tenGodVi = hs.tenGodVi || hs.tenGod || computeTenGod(dmStem, hs.stemVi);
      return { stemVi: hs.stemVi, tenGodVi, weightPct };
    });
  }
  return fallback.map((h) => ({
    stemVi: h.stemVi,
    tenGodVi: computeTenGod(dmStem, h.stemVi),
    weightPct: h.weightPct,
  }));
}

function parseRawPhuUc(bazi: BaziGuardInput | undefined | null): {
  readonly dung: BaziElementVi | null;
  readonly hy: BaziElementVi | null;
  readonly ky: readonly BaziElementVi[];
  readonly method: string | null;
  readonly summaryVi: string;
} {
  if (!bazi) return { dung: null, hy: null, ky: [], method: null, summaryVi: '' };
  const s = bazi.phuUcDungThan;
  const sDung = normalizeElementVi(s?.dungThanElementVi);
  const sHy = normalizeElementVi(s?.hyThanElementVi);
  const sKy = normalizeElementList(s?.kyThanElementsVi);
  const sMethod = typeof s?.method === 'string' && s.method.trim() ? s.method.trim() : null;
  const rawText = [bazi.phuUcDungThanVi, s?.summaryVi].find(
    (v) => typeof v === 'string' && v.trim().length > 0,
  )?.trim() ?? '';

  if (sDung || sHy || sKy.length > 0) {
    return { dung: sDung, hy: sHy, ky: sKy, method: sMethod, summaryVi: rawText };
  }
  if (!rawText) {
    return { dung: null, hy: null, ky: [], method: null, summaryVi: '' };
  }

  const dungMatch =
    rawText.match(/chọn\s+(Mộc|Hỏa|Thổ|Kim|Thủy)\s+làm\s+(?:Dụng\s+[Tt]hần|cầu\s+thông\s+quan)/i) ??
    rawText.match(/Dụng\s+[Tt]hần\s*[:\s]+(Mộc|Hỏa|Thổ|Kim|Thủy)/i) ??
    rawText.match(/ưu\s+tiên\s+(Mộc|Hỏa|Thổ|Kim|Thủy)/i);
  const hyMatch =
    rawText.match(/Hỷ\s+[Tt]hần\s*[:\s]+(Mộc|Hỏa|Thổ|Kim|Thủy)/i) ??
    rawText.match(/(Mộc|Hỏa|Thổ|Kim|Thủy)\s+làm\s+Hỷ\s+[Tt]hần/i);
  const kySection = rawText.match(/Kỵ\s+[Tt]hần\s*[:\s]+([^.;]+)/i)?.[1] ?? '';
  const ky = kySection
    ? normalizeElementList(kySection.match(/Mộc|Hỏa|Thổ|Kim|Thủy/g) ?? [])
    : [];
  const method = /Thông\s+Quan/i.test(rawText) ? 'THONG_QUAN' : 'PHU_UC';

  return {
    dung: normalizeElementVi(dungMatch?.[1]),
    hy: normalizeElementVi(hyMatch?.[1]),
    ky,
    method,
    summaryVi: rawText,
  };
}

function validateTongPattern(
  specialPattern: string,
  bazi: BaziGuardInput | undefined | null,
): { readonly isTongPattern: boolean; readonly isValid: boolean; readonly isStrongFollow: boolean } {
  const isWeak = WEAK_TONG_PATTERNS.has(specialPattern);
  const isStrong = STRONG_TONG_PATTERNS.has(specialPattern);
  if (!isWeak && !isStrong) {
    return { isTongPattern: false, isValid: false, isStrongFollow: false };
  }
  const pillars = extractFourPillars(bazi);
  if (!pillars || !bazi) {
    return { isTongPattern: true, isValid: false, isStrongFollow: isStrong };
  }
  const [yr, mo, dy, hr] = pillars;
  const dmStem = bazi.dayMasterStemVi || dy.stemVi;
  const dmEl = normalizeElementVi(bazi.dayMasterElement) ?? STEM_ELEMENT[dmStem];
  if (!dmStem || !dmEl) {
    return { isTongPattern: true, isValid: false, isStrongFollow: isStrong };
  }

  const exposed = [yr, mo, hr];
  if (isWeak) {
    if (bazi.strengthClass === 'THAN_VUONG') {
      return { isTongPattern: true, isValid: false, isStrongFollow: false };
    }
    const blockingExposed = new Set(['Tỷ Kiên', 'Kiếp Tài', 'Chính Ấn', 'Thiên Ấn']);
    const hasBlockingExposedStem = exposed.some((p) => {
      const tg = p.tenGodStemVi || computeTenGod(dmStem, p.stemVi);
      return blockingExposed.has(tg);
    });
    if (hasBlockingExposedStem) {
      return { isTongPattern: true, isValid: false, isStrongFollow: false };
    }

    const heavyRoots = HEAVY_ROOTS[dmStem] ?? [];
    for (const p of pillars) {
      if (heavyRoots.includes(p.branchVi)) {
        return { isTongPattern: true, isValid: false, isStrongFollow: false };
      }
      const hidden = getNormalizedHiddenStems(p, dmStem);
      // Secondary Dm-element root >= 30% (e.g. Ất 30% in Thìn, Canh 30% in Tỵ, Đinh 30% in Mùi) disqualifies weak Tòng,
      // while preserving 30% secondary Ấn in non-root branches (e.g. Nhâm 30% in Thân for Giáp DM).
      const hasMediumDmRoot = hidden.some(
        (hs) => STEM_ELEMENT[hs.stemVi] === dmEl && hs.weightPct >= 30,
      );
      if (hasMediumDmRoot) {
        return { isTongPattern: true, isValid: false, isStrongFollow: false };
      }
      const mainHidden = hidden[0];
      if (
        mainHidden &&
        mainHidden.weightPct >= 60 &&
        (mainHidden.tenGodVi === 'Chính Ấn' || mainHidden.tenGodVi === 'Thiên Ấn')
      ) {
        return { isTongPattern: true, isValid: false, isStrongFollow: false };
      }
    }
    return { isTongPattern: true, isValid: true, isStrongFollow: false };
  }

  // Strong-follow (`TONG_VUONG`, `CHUYEN_VUONG`)
  if (bazi.strengthClass !== 'THAN_VUONG') {
    return { isTongPattern: true, isValid: false, isStrongFollow: true };
  }
  const opposingGods = new Set(['Chính Quan', 'Thất Sát', 'Chính Tài', 'Thiên Tài']);
  const hasOpposingExposed = exposed.some((p) => {
    const tg = p.tenGodStemVi || computeTenGod(dmStem, p.stemVi);
    return opposingGods.has(tg);
  });
  if (hasOpposingExposed) {
    return { isTongPattern: true, isValid: false, isStrongFollow: true };
  }
  for (const p of pillars) {
    const mainHidden = getNormalizedHiddenStems(p, dmStem)[0];
    if (mainHidden && opposingGods.has(mainHidden.tenGodVi)) {
      return { isTongPattern: true, isValid: false, isStrongFollow: true };
    }
  }
  return { isTongPattern: true, isValid: true, isStrongFollow: true };
}

export function resolveEffectiveBaziDungThan(
  bazi: BaziGuardInput | undefined | null,
): ResolvedEffectiveBaziDungThan {
  const phuUc = parseRawPhuUc(bazi);
  const synth = bazi?.dungThanSynthesis;

  const rawSpecialPattern = synth?.specialPattern?.trim() || 'NONE';
  const rawSpecialLabel =
    synth?.specialPatternLabelVi?.trim() ||
    (rawSpecialPattern === 'NONE' ? 'Bình thường (Chính Cách)' : rawSpecialPattern);
  const synthDung = normalizeElementVi(synth?.dungThanElementVi);
  const synthHy = normalizeElementVi(synth?.hyThanElementVi);
  const synthKy = normalizeElementList(synth?.kyThanElementsVi);
  const synthMethod = synth?.method?.trim() || null;

  let priorityMode = synth?.priorityMode?.trim() || (phuUc.dung ? 'PHU_UC_PRIMARY' : null);
  let specialPattern = rawSpecialPattern;
  let specialPatternLabelVi = rawSpecialLabel;
  let dung = synthDung ?? phuUc.dung;
  let hy = synthHy ?? phuUc.hy;
  let ky: readonly BaziElementVi[] = synthKy.length > 0 ? synthKy : phuUc.ky;
  let method = synthMethod ?? phuUc.method;
  let summary = synth?.benhDuocSummaryVi?.trim() || phuUc.summaryVi;
  let isTrueTongCach = false;
  let wasDowngradedFromFalseTong = false;
  let downgradeCaveatVi: string | null = null;
  let wasHyThanReconciled = false;
  let wasDieuHauSanitized = false;

  const tongCheck = validateTongPattern(rawSpecialPattern, bazi);
  if (tongCheck.isTongPattern) {
    if (tongCheck.isValid) {
      isTrueTongCach = true;
    } else {
      wasDowngradedFromFalseTong = true;
      priorityMode = 'PHU_UC_PRIMARY';
      specialPattern = 'NONE';
      specialPatternLabelVi = 'Bình thường (Chính Cách)';
      dung = phuUc.dung ?? dung;
      hy = phuUc.hy ?? hy;
      ky = phuUc.ky.length > 0 ? phuUc.ky : ky;
      method = phuUc.method ?? method;
      downgradeCaveatVi = tongCheck.isStrongFollow
        ? 'Phát hiện Quan/Sát/Tài nghịch cách lộ can hoặc còn căn khí nên chưa thành Chân Tòng, lấy Phù Ức làm chuẩn.'
        : 'Phát hiện Tỷ/Kiếp/Ấn lộ can hoặc còn căn khí nên chưa thành Chân Tòng, lấy Phù Ức làm chuẩn.';
      const phuUcTail = phuUc.summaryVi && !/Tòng/i.test(phuUc.summaryVi)
        ? ` ${phuUc.summaryVi}`
        : dung
          ? ` Phù Ức chọn ${dung} làm Dụng Thần${hy ? `, Hỷ Thần ${hy}` : ''}${ky.length > 0 ? `; Kỵ Thần: ${ky.join(', ')}` : ''}.`
          : '';
      summary = `${downgradeCaveatVi}${phuUcTail}`;
    }
  }

  // Reconcile CONVERGENT hyThan divergence when phuUc offers a non-Kỵ, non-controlling Hỷ Thần
  const kySet = new Set<BaziElementVi>(ky);
  if (
    !wasDowngradedFromFalseTong &&
    (priorityMode === 'CONVERGENT' || (synthDung !== null && synthDung === phuUc.dung)) &&
    phuUc.hy !== null &&
    hy !== phuUc.hy &&
    !kySet.has(phuUc.hy) &&
    (dung === null || !isElementControlling(phuUc.hy, dung))
  ) {
    hy = phuUc.hy;
    wasHyThanReconciled = true;
    if (/Hỷ\s+Thần\s+(Mộc|Hỏa|Thổ|Kim|Thủy)/i.test(summary)) {
      summary = summary.replace(/Hỷ\s+Thần\s+(Mộc|Hỏa|Thổ|Kim|Thủy)/gi, `Hỷ Thần ${phuUc.hy}`);
    } else if (summary) {
      summary = `${summary.replace(/\.+$/, '')}, Hỷ Thần ${phuUc.hy}.`;
    }
  }

  // Sanitize extreme winter/summer climate phrasing + contradictory Điều Hầu Kỵ-Thần reference
  const pillars = extractAnyPillars(bazi);
  const monthBranch = pillars[1]?.branchVi ?? '';
  if (summary) {
    if (EXTREME_WINTER_BRANCHES.has(monthBranch) && /Mùa khí ôn hòa/i.test(summary)) {
      summary = summary.replace(/Mùa khí ôn hòa/gi, 'Mùa đông hàn khí nặng');
      wasDieuHauSanitized = true;
    } else if (EXTREME_SUMMER_BRANCHES.has(monthBranch) && /Mùa khí ôn hòa/i.test(summary)) {
      summary = summary.replace(/Mùa khí ôn hòa/gi, 'Mùa hạ viêm táo');
      wasDieuHauSanitized = true;
    }

    const updated = summary.replace(
      /,?\s*tham chiếu Điều Hầu\s+(Mộc|Hỏa|Thổ|Kim|Thủy)\s+hỗ trợ/gi,
      (full, elRaw: string) => {
        const el = normalizeElementVi(elRaw);
        if (el && kySet.has(el)) {
          wasDieuHauSanitized = true;
          return '';
        }
        return full;
      },
    );
    summary = updated;
  }

  return {
    priorityMode,
    specialPattern,
    specialPatternLabelVi,
    isTrueTongCach,
    wasDowngradedFromFalseTong,
    downgradeCaveatVi,
    dungThanElementVi: dung,
    hyThanElementVi: hy,
    kyThanElementsVi: ky,
    method,
    benhDuocSummaryVi: summary,
    wasHyThanReconciled,
    wasDieuHauSanitized,
  };
}

function parseCanChiPair(
  stemVi: string | undefined,
  branchVi: string | undefined,
  labelVi?: string | undefined,
): { readonly stemVi: string; readonly branchVi: string } | null {
  if (stemVi && branchVi && stemIdx(stemVi) >= 0 && branchIdx(branchVi) >= 0) {
    return { stemVi, branchVi };
  }
  if (labelVi) {
    const parts = labelVi.trim().split(/\s+/);
    if (parts.length >= 2 && stemIdx(parts[0]!) >= 0 && branchIdx(parts[1]!) >= 0) {
      return { stemVi: parts[0]!, branchVi: parts[1]! };
    }
  }
  return null;
}

export function detectPhucNgamPhanNgam(
  pillars: readonly BaziGuardPillarInput[],
  targetStem: string,
  targetBranch: string,
  activeDaiVan?: BaziGuardDaiVanInput | null,
): PhucNgamPhanNgamResult {
  if (stemIdx(targetStem) < 0 || branchIdx(targetBranch) < 0) {
    return {
      hasPhucNgam: false,
      hasPhanNgam: false,
      phucNgamHits: [],
      phanNgamHits: [],
      labelsVi: [],
    };
  }

  const roleFallbacks = ['trụ năm', 'trụ tháng', 'trụ ngày', 'trụ giờ'];
  const phucNgamHits: PhucNgamPhanNgamHit[] = [];
  const phanNgamHits: PhucNgamPhanNgamHit[] = [];
  const labelsVi: string[] = [];

  for (let i = 0; i < pillars.length; i += 1) {
    const p = normalizeGuardPillar(pillars[i]);
    if (!p) continue;
    const roleVi = p.roleVi ? `trụ ${p.roleVi.toLowerCase()}` : roleFallbacks[i] ?? `trụ ${i + 1}`;
    const canChiVi = `${p.stemVi} ${p.branchVi}`;
    if (targetStem === p.stemVi && targetBranch === p.branchVi) {
      phucNgamHits.push({ targetKind: 'natal', roleVi, canChiVi });
      labelsVi.push(`Phục Ngâm với ${roleVi} ${canChiVi}`);
    } else if (
      (isStemOvercome(targetStem, p.stemVi) || isStemOvercome(p.stemVi, targetStem)) &&
      isBranchClash(targetBranch, p.branchVi)
    ) {
      phanNgamHits.push({ targetKind: 'natal', roleVi, canChiVi });
      labelsVi.push(`Phản Ngâm (Thiên Khắc Địa Xung) với ${roleVi} ${canChiVi}`);
    }
  }

  const dvPair = activeDaiVan
    ? parseCanChiPair(
        activeDaiVan.stemVi ?? activeDaiVan.pillar?.stemVi,
        activeDaiVan.branchVi ?? activeDaiVan.pillar?.branchVi,
        activeDaiVan.labelVi ?? activeDaiVan.canChiVi,
      )
    : null;
  if (dvPair) {
    const dvCanChi = `${dvPair.stemVi} ${dvPair.branchVi}`;
    if (targetStem === dvPair.stemVi && targetBranch === dvPair.branchVi) {
      phucNgamHits.push({ targetKind: 'dai_van', roleVi: 'đại vận', canChiVi: dvCanChi });
      labelsVi.push(`Phục Ngâm với đại vận ${dvCanChi}`);
    } else if (
      (isStemOvercome(targetStem, dvPair.stemVi) || isStemOvercome(dvPair.stemVi, targetStem)) &&
      isBranchClash(targetBranch, dvPair.branchVi)
    ) {
      phanNgamHits.push({ targetKind: 'dai_van', roleVi: 'đại vận', canChiVi: dvCanChi });
      labelsVi.push(`Phản Ngâm (Thiên Khắc Địa Xung) với đại vận ${dvCanChi}`);
    }
  }

  return {
    hasPhucNgam: phucNgamHits.length > 0,
    hasPhanNgam: phanNgamHits.length > 0,
    phucNgamHits,
    phanNgamHits,
    labelsVi,
  };
}

function resolveGuardActiveDaiVan(
  bazi: BaziGuardInput | undefined | null,
): { readonly stemVi: string; readonly branchVi: string } | null {
  if (!bazi) return null;
  const list = Array.isArray(bazi.daiVan)
    ? bazi.daiVan
    : Array.isArray(bazi.daiVanList)
      ? bazi.daiVanList
      : [];

  const currentItem = list.find((dv) => dv.isCurrent === true);
  if (currentItem) {
    const parsed = parseCanChiPair(
      currentItem.stemVi ?? currentItem.pillar?.stemVi,
      currentItem.branchVi ?? currentItem.pillar?.branchVi,
      currentItem.labelVi ?? currentItem.canChiVi,
    );
    if (parsed) return parsed;
  }

  const activeIdx =
    typeof bazi.luuNien?.activeDaiVanIndex === 'number'
      ? bazi.luuNien.activeDaiVanIndex
      : typeof bazi.activeDaiVanIndex === 'number'
        ? bazi.activeDaiVanIndex
        : undefined;
  if (typeof activeIdx === 'number' && list.length > 0) {
    // WASM activeDaiVanIndex is 1-based matching dv.index
    const byField = list.find((dv) => dv.index === activeIdx);
    const byOffset = activeIdx >= 1 ? list[activeIdx - 1] : undefined;
    const candidate = byField ?? byOffset;
    if (candidate) {
      const parsed = parseCanChiPair(
        candidate.stemVi ?? candidate.pillar?.stemVi,
        candidate.branchVi ?? candidate.pillar?.branchVi,
        candidate.labelVi ?? candidate.canChiVi,
      );
      if (parsed) return parsed;
    }
  }

  if (bazi.luuNien?.activeDaiVanPillar) {
    const parsed = parseCanChiPair(
      bazi.luuNien.activeDaiVanPillar.stemVi,
      bazi.luuNien.activeDaiVanPillar.branchVi,
    );
    if (parsed) return parsed;
  }

  if (bazi.activeDaiVan) {
    const parsed = parseCanChiPair(
      bazi.activeDaiVan.stemVi ?? bazi.activeDaiVan.pillar?.stemVi,
      bazi.activeDaiVan.branchVi ?? bazi.activeDaiVan.pillar?.branchVi,
      bazi.activeDaiVan.labelVi ?? bazi.activeDaiVan.canChiVi,
    );
    if (parsed) return parsed;
  }

  return null;
}

export function analyzeDaiVanNatalInteractions(
  bazi: BaziGuardInput | undefined | null,
): DaiVanNatalInteractionResult {
  const empty: DaiVanNatalInteractionResult = {
    hasActiveDaiVan: false,
    activeDaiVanCanChiVi: null,
    phucNgam: [],
    phanNgam: [],
    completedTamHinh: [],
    lucXung: [],
    tuongHinh: [],
    tuHinh: [],
    banHinh: [],
    lucHop: [],
    tamHop: [],
    banTamHop: [],
    lucHai: [],
    lucPha: [],
    nguHop: [],
    allLabelsVi: [],
  };

  const pillars = extractFourPillars(bazi);
  const dv = resolveGuardActiveDaiVan(bazi);
  if (!pillars || !dv) return empty;

  const dvIdx = branchIdx(dv.branchVi);
  if (dvIdx < 0) return empty;

  const dvCanChi = `${dv.stemVi} ${dv.branchVi}`;
  const roles = ['năm', 'tháng', 'ngày', 'giờ'] as const;
  const natalBranches = pillars.map((p) => p.branchVi);
  const withDvBranches = new Set([...natalBranches, dv.branchVi]);

  const phucNgam: string[] = [];
  const phanNgam: string[] = [];
  const completedTamHinh: string[] = [];
  const lucXung: string[] = [];
  const tuongHinh: string[] = [];
  const tuHinh: string[] = [];
  const banHinh: string[] = [];
  const lucHop: string[] = [];
  const tamHop: string[] = [];
  const banTamHop: string[] = [];
  const lucHai: string[] = [];
  const lucPha: string[] = [];
  const nguHop: string[] = [];

  const phucPhan = detectPhucNgamPhanNgam(pillars, dv.stemVi, dv.branchVi);
  for (const hit of phucPhan.phucNgamHits) {
    phucNgam.push(`Đại vận ${dvCanChi} Phục Ngâm với ${hit.roleVi} ${hit.canChiVi}`);
  }
  for (const hit of phucPhan.phanNgamHits) {
    phanNgam.push(`Đại vận ${dvCanChi} Phản Ngâm với ${hit.roleVi} ${hit.canChiVi}`);
  }

  const completedHinhBranches = new Set<string>();
  for (const hit of detectCompletedTamHinh(natalBranches, dv.branchVi)) {
    if (!hit.involvesExtra) continue;
    completedTamHinh.push(`tam hình đủ bộ ${hit.branches.join('–')} (${hit.shortNameVi})`);
    for (const b of hit.branches) completedHinhBranches.add(b);
  }

  const coveredFullTamHopElements = new Set<BaziElementVi>();
  for (const grp of GUARD_TAM_HOP_GROUPS) {
    if (grp.branches.includes(dv.branchVi) && grp.branches.every((b) => withDvBranches.has(b))) {
      const natalCount = grp.branches.filter((b) => natalBranches.includes(b)).length;
      if (natalCount >= 2 && !natalBranches.includes(dv.branchVi)) {
        tamHop.push(`hội đủ tam hợp ${grp.labelVi} với tứ trụ`);
        coveredFullTamHopElements.add(grp.elementVi);
      }
    }
  }

  for (let i = 0; i < pillars.length; i += 1) {
    const p = pillars[i]!;
    const role = roles[i]!;
    const pi = branchIdx(p.branchVi);
    if (pi < 0) continue;
    const pk = pairKey(dvIdx, pi);
    const pillarDesc = `trụ ${role} ${p.stemVi} ${p.branchVi}`;

    if (isBranchClash(dv.branchVi, p.branchVi)) {
      lucXung.push(`lục xung ${dv.branchVi}–${p.branchVi} với ${pillarDesc}`);
    }
    if ((dv.branchVi === 'Tý' && p.branchVi === 'Mão') || (dv.branchVi === 'Mão' && p.branchVi === 'Tý')) {
      tuongHinh.push(`tương hình ${dv.branchVi}–${p.branchVi} với ${pillarDesc}`);
    }
    if (dvIdx === pi && SELF_HINH.has(dvIdx)) {
      tuHinh.push(`tự hình ${dv.branchVi}–${p.branchVi} với ${pillarDesc}`);
    }
    if (
      isPairPartialTamHinh(dv.branchVi, p.branchVi) &&
      !(completedHinhBranches.has(dv.branchVi) && completedHinhBranches.has(p.branchVi))
    ) {
      banHinh.push(`bán hình ${dv.branchVi}–${p.branchVi} với ${pillarDesc}`);
    }
    if (LUC_HOP.has(pk)) {
      lucHop.push(`lục hợp ${dv.branchVi}–${p.branchVi} với ${pillarDesc}`);
    } else if (dvIdx !== pi && dvIdx % 4 === pi % 4) {
      const grp = GUARD_TAM_HOP_GROUPS.find((g) => g.branches.includes(dv.branchVi) && g.branches.includes(p.branchVi));
      if (grp && !coveredFullTamHopElements.has(grp.elementVi)) {
        banTamHop.push(`bán tam hợp ${grp.elementVi} ${dv.branchVi}–${p.branchVi} với ${pillarDesc}`);
      }
    }
    if (HAI_PAIRS.has(pk)) {
      lucHai.push(`lục hại ${dv.branchVi}–${p.branchVi} với ${pillarDesc}`);
    }
    if (PHA_PAIRS.has(pk)) {
      lucPha.push(`lục phá ${dv.branchVi}–${p.branchVi} với ${pillarDesc}`);
    }
    if (STEM_HOP.has(`${dv.stemVi}-${p.stemVi}`)) {
      nguHop.push(`ngũ hợp thiên can ${dv.stemVi}–${p.stemVi} với ${pillarDesc}`);
    }
  }

  const allLabelsVi = [
    ...phucNgam,
    ...phanNgam,
    ...completedTamHinh,
    ...lucXung,
    ...tuongHinh,
    ...tuHinh,
    ...banHinh,
    ...tamHop,
    ...lucHop,
    ...banTamHop,
    ...lucHai,
    ...lucPha,
    ...nguHop,
  ];

  return {
    hasActiveDaiVan: true,
    activeDaiVanCanChiVi: dvCanChi,
    phucNgam,
    phanNgam,
    completedTamHinh,
    lucXung,
    tuongHinh,
    tuHinh,
    banHinh,
    lucHop,
    tamHop,
    banTamHop,
    lucHai,
    lucPha,
    nguHop,
    allLabelsVi,
  };
}

function findTamHopTargetBranch(branchVi: string, starNameVi: string): string | null {
  for (const rule of TAM_HOP_THAN_SAT_RULES) {
    if (rule.triad.includes(branchVi)) {
      return rule.stars[starNameVi] ?? null;
    }
  }
  return null;
}

export function classifyThanSatAnchorNotes(
  bazi: BaziGuardInput | undefined | null,
): readonly ClassifiedThanSatAnchorNote[] {
  const list = Array.isArray(bazi?.thanSat) ? bazi.thanSat : [];
  if (list.length === 0) return [];

  const pillars = extractAnyPillars(bazi);
  const yrBranch = pillars[0]?.branchVi ?? '';
  const dyBranch = pillars[2]?.branchVi ?? '';
  const dmStem = bazi?.dayMasterStemVi || pillars[2]?.stemVi || '';
  const pillarBranchByPos: Record<string, string> = {
    year: pillars[0]?.branchVi ?? '',
    month: pillars[1]?.branchVi ?? '',
    day: pillars[2]?.branchVi ?? '',
    hour: pillars[3]?.branchVi ?? '',
  };

  return list.map((item) => {
    const nameVi = item.nameVi;
    const pillarPositions = Array.isArray(item.pillarPositions) ? [...item.pillarPositions] : [];
    const branchesVi = Array.isArray(item.branchesVi) && item.branchesVi.length > 0
      ? [...item.branchesVi]
      : pillarPositions.map((pos) => pillarBranchByPos[pos] ?? '').filter(Boolean);

    let anchorVi = 'An theo tứ trụ Bát Tự';
    let isYinYangBlade = false;
    let classicalNoteVi: string | null = null;

    if (nameVi === 'Đào Hoa' || nameVi === 'Dịch Mã' || nameVi === 'Hoa Cái' || nameVi === 'Tướng Tinh') {
      const fromYear = yrBranch ? findTamHopTargetBranch(yrBranch, nameVi) : null;
      const fromDay = dyBranch ? findTamHopTargetBranch(dyBranch, nameVi) : null;
      const hitsYear = Boolean(fromYear && branchesVi.includes(fromYear));
      const hitsDay = Boolean(fromDay && branchesVi.includes(fromDay));
      if (hitsYear && hitsDay) {
        anchorVi = 'An theo cả Trụ Năm (niên chi) và Trụ Ngày (nhật chi)';
      } else if (hitsYear) {
        anchorVi = 'An theo Trụ Năm (niên chi)';
      } else if (hitsDay) {
        anchorVi = 'An theo Trụ Ngày (nhật chi)';
      } else {
        anchorVi = 'An theo Tam Hợp Niên chi / Nhật chi';
      }
    } else if (nameVi === 'Thiên Y') {
      anchorVi = 'An theo Trụ Tháng (nguyệt chi)';
    } else if (nameVi === 'Khôi Cương') {
      anchorVi = 'An theo Trụ Ngày (nhật trụ)';
    } else if (STEM_ANCHORED_THAN_SAT.has(nameVi)) {
      anchorVi = 'An theo Nhật Chủ (can Ngày)';
      if (nameVi === 'Dương Nhận' && dmStem && YIN_STEMS.has(dmStem)) {
        isYinYangBlade = true;
        classicalNoteVi = `Nhật chủ âm can (${dmStem}): theo Tử Bình Chân Thuyên (Âm can vô Nhận), chi ${branchesVi.join(', ') || 'hiện tại'} chỉ mang tính Âm Nhận phụ tham khảo, lực xung sát nhẹ hơn Dương Nhận thuần của dương can.`;
      }
    }

    return {
      id: item.id ?? nameVi,
      nameVi,
      category: item.category ?? 'TRUNG_TINH',
      pillarPositions,
      branchesVi,
      anchorVi,
      isYinYangBlade,
      classicalNoteVi,
    };
  });
}

export { BRANCH_ELEMENT };
