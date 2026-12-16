/**
 * Tier 1 Shared Engine Helpers — Palace, Star, Brightness, Tuần–Triệt,
 * Tam Hợp / Xung Chiếu, Fact Collection, and Lookup Primitives.
 *
 * Strict DAG Invariant: imports ONLY Tier 0 (`shared/contracts/`).
 * Zero Node/DOM deps, zero PII.
 */
import type {
  EvidenceBlockedRule,
  EvidenceFact,
  EvidenceMatchedRule,
} from '../../contracts/groundedReadingTypes.js';

// ---------------------------------------------------------------------------
// Core Palace & Topic Input Types (formerly in topicEvidenceCore/ExpandedTopics)
// ---------------------------------------------------------------------------

export interface TopicStarInput {
  readonly name: string;
  readonly brightness?: string | null | undefined;
  readonly sihuaTransform?: string | null | undefined;
}

export interface TopicPalaceInput {
  readonly branchIndex: number;
  readonly branchVi: string;
  readonly palaceName: string;
  readonly isMenh?: boolean | undefined;
  readonly isThan?: boolean | undefined;
  readonly voChinhDieu: boolean;
  readonly tuanTrung: boolean;
  readonly trietLo: boolean;
  readonly majorStars: readonly TopicStarInput[];
  readonly minorStars: readonly TopicStarInput[];
  readonly borrowedMajorStars: readonly TopicStarInput[];
  readonly trangSinhLabel?: string | null | undefined;
  readonly thaiTueLabel?: string | null | undefined;
  readonly bacSyLabel?: string | null | undefined;
  readonly tamKhongTypes?: readonly string[] | undefined;
  readonly luuDongTinh?: readonly string[] | undefined;
}

export interface TopicAnnualInput {
  readonly targetYear: number;
  readonly yearCanChiVi?: string | undefined;
  readonly luuNienPalaceBranch?: number | null | undefined;
  readonly tieuHanPalaceBranch?: number | null | undefined;
  readonly activeDaiHanPalaceBranch?: number | null | undefined;
}

export interface PalaceFactsBundle {
  readonly facts: EvidenceFact[];
  readonly palaceFactId: string;
  readonly factIdByStarName: Map<string, string>;
  readonly hoaKyFactId?: string | undefined;
}

export type StandardFlipBlocker = 'Tuần' | 'Triệt' | 'Kình Dương' | 'Hóa Kỵ';

export interface ExpandedTopicHelperKit {
  readonly slugifyId: (raw: string) => string;
  readonly formatBrightnessVi: (raw: string | null | undefined) => string | undefined;
  readonly describePalacePlacement: (palace: TopicPalaceInput, focusStars: readonly string[]) => string;
  readonly buildFlipCondition: (
    specificFlip?: string,
    excludeBlockers?: readonly StandardFlipBlocker[],
  ) => string;
  readonly collectPalaceFacts: (palace: TopicPalaceInput) => PalaceFactsBundle;
  readonly buildPalaceBlockers: (
    palace: TopicPalaceInput,
    topicLabelForAbstention: string,
  ) => { blockers: EvidenceBlockedRule[]; abstentionReasonVi: string };
}

export interface ExpandedExtractorOutput {
  readonly rules: EvidenceMatchedRule[];
  readonly extraAllowedSourceIds: string[];
  readonly extraFacts: EvidenceFact[];
}

export type FiveElementVi = 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';
export type LunarSeasonVi = 'Xuân' | 'Hạ' | 'Thu' | 'Đông';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const BRANCHES_VI = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ',
  'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
] as const;

export const BRIGHTNESS_VI: Readonly<Record<string, string>> = {
  M: 'Miếu',
  V: 'Vượng',
  D: 'Đắc',
  B: 'Bình',
  H: 'Hãm',
  'Miếu': 'Miếu',
  'Vượng': 'Vượng',
  'Đắc': 'Đắc',
  'Bình': 'Bình',
  'Hãm': 'Hãm',
  'Miếu địa': 'Miếu',
  'Vượng địa': 'Vượng',
  'Đắc địa': 'Đắc',
  'Bình hòa': 'Bình',
  'Hãm địa': 'Hãm',
  'Bất': 'Bất đắc địa',
  'Bất đắc': 'Bất đắc địa',
  'Bất đắc địa': 'Bất đắc địa',
  'Lợi': 'Lợi địa',
  'Lợi địa': 'Lợi địa',
};

/**
 * Tân Biên §8.29 canonical Phá Toái placement by lunar birth year branch mod 3:
 * - Tý(0), Mão(3), Ngọ(6), Dậu(9)    -> Tỵ (5)
 * - Sửu(1), Thìn(4), Mùi(7), Tuất(10) -> Sửu (1)
 * - Dần(2), Tỵ(5), Thân(8), Hợi(11)   -> Dậu (9)
 */
export const TAN_BIEN_PHA_TOAI_BRANCH_BY_MOD3 = [5, 1, 9] as const;

export const BRIGHT_LEVELS: ReadonlySet<string> = new Set(['Miếu', 'Vượng', 'Đắc']);
export const BRIGHT_RAW: ReadonlySet<string> = new Set([
  'M', 'V', 'D', 'Miếu', 'Vượng', 'Đắc', 'Miếu địa', 'Vượng địa', 'Đắc địa',
]);
export const DIM_RAW: ReadonlySet<string> = new Set(['H', 'Hãm', 'Hãm địa']);
export const HOA_KY_DAC_BRANCHES: ReadonlySet<string> = new Set(['Thìn', 'Tuất', 'Sửu', 'Mùi']);
export const DAC_BRANCH_INDICES: ReadonlySet<number> = new Set([1, 5, 7, 11]);
export const DAC_LABELS: ReadonlySet<string> = new Set(['D', 'Đắc', 'Đắc địa']);
export const MIEU_LABELS: ReadonlySet<string> = new Set(['M', 'Miếu', 'Miếu địa']);
export const DEFAULT_FLIP_BLOCKERS: readonly StandardFlipBlocker[] = [
  'Tuần',
  'Triệt',
  'Kình Dương',
  'Hóa Kỵ',
];

const SIHUA_TRANSFORM_NAMES: ReadonlySet<string> = new Set([
  'Hóa Lộc',
  'Hóa Quyền',
  'Hóa Khoa',
  'Hóa Kỵ',
]);

// ---------------------------------------------------------------------------
// Pure Predicates & Formatting Helpers
// ---------------------------------------------------------------------------

export function slugifyId(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function stripTrailingPeriod(text: string): string {
  return text.replace(/\.$/, '');
}

export function formatBrightnessVi(raw: string | null | undefined): string | undefined {
  if (!raw) return undefined;
  return BRIGHTNESS_VI[raw.trim()] ?? raw.trim();
}

export function isBrightLabel(raw: string | null | undefined): boolean {
  if (!raw) return false;
  return BRIGHT_RAW.has(raw.trim());
}

export function isDimLabel(raw: string | null | undefined): boolean {
  if (!raw) return false;
  return DIM_RAW.has(raw.trim());
}

export function formatStarLabel(star: TopicStarInput): string {
  const br = formatBrightnessVi(star.brightness);
  const parts = [br, star.sihuaTransform].filter(Boolean);
  return parts.length > 0 ? `${star.name} (${parts.join(', ')})` : star.name;
}

export function hasPalaceResident(palace: TopicPalaceInput, name: string): boolean {
  if (palace.trangSinhLabel === name || palace.thaiTueLabel === name || palace.bacSyLabel === name) {
    return true;
  }
  return [...palace.majorStars, ...palace.minorStars].some(
    (s) => s.name === name || s.sihuaTransform === name,
  );
}

/**
 * Normalizes a Vietnamese earthly branch name, Can–Chi label (e.g. "Ất Hợi"),
 * or numeric branch index into a canonical 0..11 index (`Tý=0 .. Hợi=11`).
 */
export function normalizeBranchIndex(branch: string | number | null | undefined): number | null {
  if (typeof branch === 'number') {
    if (!Number.isFinite(branch)) return null;
    return ((Math.trunc(branch) % 12) + 12) % 12;
  }
  if (typeof branch !== 'string') return null;
  const trimmed = branch.trim();
  if (!trimmed) return null;
  const exactIdx = BRANCHES_VI.indexOf(trimmed as (typeof BRANCHES_VI)[number]);
  if (exactIdx >= 0) return exactIdx;
  const lower = trimmed.toLowerCase();
  const ciIdx = BRANCHES_VI.findIndex((b) => b.toLowerCase() === lower);
  if (ciIdx >= 0) return ciIdx;
  const tokens = trimmed.split(/[\s–—-]+/).filter(Boolean);
  const lastToken = tokens[tokens.length - 1]?.toLowerCase();
  if (lastToken) {
    const tailIdx = BRANCHES_VI.findIndex((b) => b.toLowerCase() === lastToken);
    if (tailIdx >= 0) return tailIdx;
  }
  return null;
}

/**
 * Returns the canonical Tân Biên §8.29 Phá Toái branch index (0..11) from the
 * lunar birth year earthly branch:
 * - Tý(0), Mão(3), Ngọ(6), Dậu(9)    -> Tỵ (5)
 * - Sửu(1), Thìn(4), Mùi(7), Tuất(10) -> Sửu (1)
 * - Dần(2), Tỵ(5), Thân(8), Hợi(11)   -> Dậu (9)
 */
export function getTanBienPhaToaiBranch(yearBranch: string | number): number | null {
  const yearBranchIdx = normalizeBranchIndex(yearBranch);
  if (yearBranchIdx === null) return null;
  return TAN_BIEN_PHA_TOAI_BRANCH_BY_MOD3[((yearBranchIdx % 3) + 3) % 3]!;
}

/**
 * Resolves the lunar birth year branch index (0..11) from an explicit override or
 * from the chart's natal Thái Tuế palace (Thái Tuế always sits at the birth year branch).
 */
export function resolveNatalYearBranchIndex(
  chart: readonly Pick<TopicPalaceInput, 'branchIndex' | 'minorStars' | 'thaiTueLabel'>[],
  explicitYearBranch?: string | number | null,
): number | null {
  if (explicitYearBranch !== undefined && explicitYearBranch !== null) {
    const explicit = normalizeBranchIndex(explicitYearBranch);
    if (explicit !== null) return explicit;
  }
  const thaiTuePalace = chart.find(
    (p) =>
      p.thaiTueLabel === 'Thái Tuế' ||
      p.minorStars.some((s) => s.name === 'Thái Tuế'),
  );
  if (!thaiTuePalace || !Number.isFinite(thaiTuePalace.branchIndex)) return null;
  return ((Math.trunc(thaiTuePalace.branchIndex) % 12) + 12) % 12;
}

/**
 * Verifies whether `palace` truly holds Phá Toái under Nam Phái Tân Biên §8.29.
 * Whenever the lunar birth year branch is known (explicitly or via natal Thái Tuế),
 * validates strictly against `[5, 1, 9][yearBranchIdx % 3]` instead of relying on
 * upstream WASM kernel placement (`[9, 1, 5]`). Falls back to resident check on
 * `{Sửu, Tỵ, Dậu}` only for minimal synthetic unit-test charts lacking Thái Tuế.
 */
export function palaceHasTanBienPhaToai(
  chart: readonly Pick<TopicPalaceInput, 'branchIndex' | 'minorStars' | 'thaiTueLabel'>[],
  palace: Pick<
    TopicPalaceInput,
    'branchIndex' | 'majorStars' | 'minorStars' | 'trangSinhLabel' | 'thaiTueLabel' | 'bacSyLabel'
  >,
  explicitYearBranch?: string | number | null,
): boolean {
  const normPalaceBranch = ((Math.trunc(palace.branchIndex) % 12) + 12) % 12;
  const yearBranchIdx = resolveNatalYearBranchIndex(chart, explicitYearBranch);
  if (yearBranchIdx !== null) {
    const expectedBranch = getTanBienPhaToaiBranch(yearBranchIdx);
    return expectedBranch !== null && normPalaceBranch === expectedBranch;
  }
  return (
    (normPalaceBranch === 1 || normPalaceBranch === 5 || normPalaceBranch === 9) &&
    hasPalaceResident(palace as TopicPalaceInput, 'Phá Toái')
  );
}

export function hasTuanOrTriet(palace: TopicPalaceInput): boolean {
  return Boolean(palace.tuanTrung || palace.trietLo);
}

export function hasDirectKinhOrKy(palace: TopicPalaceInput): boolean {
  return [...palace.majorStars, ...palace.minorStars].some(
    (s) => s.name === 'Kình Dương' || s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ',
  );
}

export function isPalaceClear(
  palace: TopicPalaceInput,
  extraBlockers: readonly string[] = [],
): boolean {
  return (
    !palace.tuanTrung &&
    !palace.trietLo &&
    !hasDirectKinhOrKy(palace) &&
    !extraBlockers.some((b) => hasPalaceResident(palace, b))
  );
}

export function getTamHopIndices(branchIndex: number): readonly [number, number] {
  const norm = ((branchIndex % 12) + 12) % 12;
  return [(norm + 4) % 12, (norm + 8) % 12];
}

export function getXungChieuIndex(branchIndex: number): number {
  return (((branchIndex % 12) + 12) % 12 + 6) % 12;
}

export function getTamPhuongIndices(
  branchIndex: number,
): readonly [number, number, number, number] {
  const norm = ((branchIndex % 12) + 12) % 12;
  return [norm, (norm + 4) % 12, (norm + 8) % 12, (norm + 6) % 12];
}

export function findPalaceByBranch(
  palaces: readonly TopicPalaceInput[],
  branchIndex: number,
): TopicPalaceInput | undefined {
  const norm = ((branchIndex % 12) + 12) % 12;
  return palaces.find((p) => p.branchIndex === norm);
}

export function findStarInIndices(
  palaces: readonly TopicPalaceInput[],
  indices: readonly number[],
  starName: string,
): TopicPalaceInput | undefined {
  for (const idx of indices) {
    const p = palaces.find((x) => x.branchIndex === idx);
    if (p && hasPalaceResident(p, starName)) return p;
  }
  return undefined;
}

export function collectLocalStarNames(palace: TopicPalaceInput): Set<string> {
  const names = new Set<string>();
  for (const s of [...palace.majorStars, ...palace.minorStars]) {
    names.add(s.name);
    if (s.sihuaTransform) names.add(s.sihuaTransform);
  }
  if (palace.trangSinhLabel) names.add(palace.trangSinhLabel);
  if (palace.thaiTueLabel) names.add(palace.thaiTueLabel);
  if (palace.bacSyLabel) names.add(palace.bacSyLabel);
  return names;
}

export function collectTamPhuongStarNames(
  palace: TopicPalaceInput,
  palacesByBranch: readonly TopicPalaceInput[],
): Set<string> {
  const names = collectLocalStarNames(palace);
  for (const offset of [4, 8, 6]) {
    const linked = palacesByBranch.find(
      (p) => p.branchIndex === (palace.branchIndex + offset) % 12,
    );
    if (!linked) continue;
    for (const s of collectLocalStarNames(linked)) names.add(s);
  }
  return names;
}

export function describePalacePlacement(
  palace: TopicPalaceInput,
  focusStars: readonly string[],
): string {
  const residents = [...palace.majorStars, ...palace.minorStars];
  const focusSet = new Set(focusStars);
  const resolvedTransformHosts = new Set<string>();

  const matchedStars = focusStars.flatMap((name) => {
    if (SIHUA_TRANSFORM_NAMES.has(name)) {
      const host =
        residents.find((s) => s.sihuaTransform === name) ??
        residents.find((s) => s.name === name);
      if (!host) return [];
      if (host.name === name) return [name];
      resolvedTransformHosts.add(host.name);
      const br = formatBrightnessVi(host.brightness);
      return [`${name} (gắn với ${host.name}${br ? `, ${br}` : ''})`];
    }
    const found = residents.find((s) => s.name === name);
    if (found) return [formatStarLabel(found)];
    if (
      palace.trangSinhLabel === name ||
      palace.thaiTueLabel === name ||
      palace.bacSyLabel === name
    ) {
      return [name];
    }
    return [];
  });

  const otherMajors = palace.majorStars
    .filter(
      (s) =>
        !focusSet.has(s.name) &&
        !resolvedTransformHosts.has(s.name) &&
        !(s.sihuaTransform && focusSet.has(s.sihuaTransform)),
    )
    .map(formatStarLabel);
  const coNote = otherMajors.length > 0
    ? `đồng cung với ${otherMajors.join(', ')}`
    : palace.majorStars.length > 0
      ? 'không có chính tinh khác đồng cung'
      : palace.borrowedMajorStars.length > 0
        ? `cung Vô Chính Diệu (sao mượn từ cung đối chiếu: ${palace.borrowedMajorStars.map(formatStarLabel).join(', ')} — chỉ tham khảo chiếu, không tính như sao cư trực tiếp)`
        : 'cung Vô Chính Diệu';

  const marks = [palace.tuanTrung ? 'có Tuần' : '', palace.trietLo ? 'có Triệt' : ''].filter(Boolean);
  const markSuffix = marks.length > 0 ? `; ${marks.join(', ')}` : '';
  const starPart = matchedStars.length > 0 ? matchedStars.join(' và ') : focusStars.join(', ');

  return `Cung ${palace.palaceName} tại chi ${palace.branchVi}: ${starPart} cư trực tiếp (${coNote}${markSuffix}).`;
}

export function buildFlipCondition(
  specificFlip?: string,
  excludeBlockers?: readonly StandardFlipBlocker[],
): string {
  const excluded = new Set(excludeBlockers ?? []);
  const active = DEFAULT_FLIP_BLOCKERS.filter((b) => !excluded.has(b));
  const blockerClause = active.length > 0
    ? `nếu cung gặp ${active.length === 1 ? active[0] : `${active.slice(0, -1).join(', ')} hoặc ${active[active.length - 1]}`}, `
    : 'nếu ';
  const tail = `${blockerClause}sao chỉ là sao mượn từ cung đối chiếu, khác địa chi/độ sáng, thiếu giờ sinh hoặc đổi phái thì không giữ nguyên cách đọc này.`;
  return specificFlip
    ? `Điều kiện làm đổi lời luận: ${specificFlip}; ngoài ra, ${tail}`
    : `Điều kiện làm đổi lời luận: ${tail}`;
}

export function describePalaceAbstentionReason(palace: TopicPalaceInput): string {
  const residents = [...palace.majorStars, ...palace.minorStars];
  const hasKinh = residents.some((s) => s.name === 'Kình Dương');
  const hasKy = residents.some((s) => s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
  const isVcd = palace.voChinhDieu || palace.majorStars.length === 0;
  const majorList = palace.majorStars.map(formatStarLabel).join(', ');
  const borrowedList = palace.borrowedMajorStars.map(formatStarLabel).join(', ');
  const reasons: string[] = [];

  if (palace.tuanTrung && palace.trietLo) {
    reasons.push('đang có cả Tuần Trung và Triệt Lộ đồng cung nên các quy tắc đơn thủ/đồng cung yêu cầu cung không gặp Tuần/Triệt bị chặn không áp dụng');
  } else if (palace.tuanTrung) {
    reasons.push('đang có Tuần Trung án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung không gặp Tuần bị chặn không áp dụng');
  } else if (palace.trietLo) {
    reasons.push('đang có Triệt Lộ án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung không gặp Triệt bị chặn không áp dụng');
  }

  if (isVcd) {
    reasons.push(
      borrowedList
        ? `là cung Vô Chính Diệu (sao mượn từ cung đối chiếu: ${borrowedList} chỉ mang tính tham khảo chiếu, không tính như sao cư trực tiếp)`
        : 'là cung Vô Chính Diệu (không có chính tinh cư trực tiếp)',
    );
  }

  if (hasKinh && hasKy) {
    reasons.push('có Kình Dương và Hóa Kỵ đồng cung nên điều kiện sạch sao cho quy tắc chính tinh bị chặn');
  } else if (hasKinh) {
    reasons.push('có Kình Dương đồng cung nên điều kiện sạch sao cho quy tắc chính tinh bị chặn');
  } else if (hasKy) {
    reasons.push('có Hóa Kỵ đồng cung làm đổi điều kiện so với các quy tắc chính tinh sạch sao');
  }

  if (reasons.length > 0) {
    const starNote = majorList ? ` (chính tinh cư trực tiếp: ${majorList})` : '';
    return `Cung ${palace.palaceName} tại chi ${palace.branchVi}${starNote} ${reasons.join('; ')}.`;
  }

  return `Cung ${palace.palaceName} tại chi ${palace.branchVi} có chính tinh cư trực tiếp là ${majorList}, nhưng tổ hợp sao và địa chi này chưa nằm trong tập quy tắc nguồn đã đối chiếu cho ${palace.palaceName}.`;
}

export function describePalaceAbstention(
  palace: TopicPalaceInput | undefined,
  topicLabel: string,
): string {
  const prefix = `Chưa có quy tắc nguồn đã rà cho ${topicLabel} ở lá số này.`;
  if (!palace) return prefix;
  return `${prefix} ${describePalaceAbstentionReason(palace)}`;
}

export function describePalacesAbstention(
  palaces: readonly (TopicPalaceInput | undefined)[],
  topicLabel: string,
): string {
  const prefix = `Chưa có quy tắc nguồn đã rà cho ${topicLabel} ở lá số này.`;
  const details = palaces
    .filter((p): p is TopicPalaceInput => Boolean(p))
    .map(describePalaceAbstentionReason);
  return details.length > 0 ? `${prefix} ${details.join(' ')}` : prefix;
}

/** Purely factual chart placement for Tật Ách — zero organ, symptom, disease, or medical claims. */
export function describeHealthCulturalFacts(palace: TopicPalaceInput | undefined): string | undefined {
  if (!palace) return undefined;
  const marks = [palace.tuanTrung ? 'có Tuần Trung' : '', palace.trietLo ? 'có Triệt Lộ' : ''].filter(Boolean);
  const markSuffix = marks.length > 0 ? `; ${marks.join(', ')}` : '';
  if (palace.majorStars.length > 0) {
    const majors = palace.majorStars.map(formatStarLabel).join(', ');
    return `Cung Tật Ách nằm tại chi ${palace.branchVi}; chính tinh cư trực tiếp: ${majors}${markSuffix}. Đây chỉ là vị trí và tên sao trên lá số, không phải nhận định về cơ quan hay thể trạng.`;
  }
  if (palace.borrowedMajorStars.length > 0) {
    const borrowed = palace.borrowedMajorStars.map(formatStarLabel).join(', ');
    return `Cung Tật Ách nằm tại chi ${palace.branchVi} (cung Vô Chính Diệu; sao mượn tham khảo từ cung đối chiếu: ${borrowed}${markSuffix}). Đây chỉ là vị trí dữ kiện trên lá số, không phải nhận định về cơ quan hay thể trạng.`;
  }
  return `Cung Tật Ách nằm tại chi ${palace.branchVi} (cung Vô Chính Diệu${markSuffix}). Đây chỉ là vị trí dữ kiện trên lá số, không phải nhận định về cơ quan hay thể trạng.`;
}

export function collectPalaceFacts(palace: TopicPalaceInput): PalaceFactsBundle {
  const palaceSlug = slugifyId(palace.palaceName);
  const facts: EvidenceFact[] = [];
  const factIdByStarName = new Map<string, string>();
  let hoaKyFactId: string | undefined;

  const palaceFactId = `tuvi:palace:${palaceSlug}`;
  facts.push({
    factId: palaceFactId,
    system: 'tuvi-nam-phai',
    kind: 'palace_placement',
    palace: palace.palaceName,
    branchVi: palace.branchVi,
    summaryVi: `Cung ${palace.palaceName} đóng tại chi ${palace.branchVi}${palace.voChinhDieu ? ' (Vô Chính Diệu)' : ''}.`,
  });

  for (const star of palace.majorStars) {
    const fid = `tuvi:major:${palaceSlug}:${slugifyId(star.name)}`;
    const br = formatBrightnessVi(star.brightness);
    factIdByStarName.set(star.name, fid);
    if (star.sihuaTransform === 'Hóa Kỵ') hoaKyFactId = fid;
    facts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'direct_star',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      starName: star.name,
      ...(br ? { brightnessVi: br } : {}),
      ...(star.sihuaTransform ? { sihuaTransform: star.sihuaTransform } : {}),
      summaryVi: `Chính tinh cư trực tiếp tại ${palace.palaceName} (${palace.branchVi}): ${formatStarLabel(star)}.`,
    });
  }

  for (const star of palace.minorStars) {
    const fid = `tuvi:minor:${palaceSlug}:${slugifyId(star.name)}`;
    const br = formatBrightnessVi(star.brightness);
    if (!factIdByStarName.has(star.name)) factIdByStarName.set(star.name, fid);
    if (star.name === 'Hóa Kỵ' || star.sihuaTransform === 'Hóa Kỵ') hoaKyFactId = fid;
    facts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'direct_star',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      starName: star.name,
      ...(br ? { brightnessVi: br } : {}),
      ...(star.sihuaTransform ? { sihuaTransform: star.sihuaTransform } : {}),
      summaryVi: `Phụ tinh cư trực tiếp tại ${palace.palaceName} (${palace.branchVi}): ${formatStarLabel(star)}.`,
    });
  }

  if (palace.trangSinhLabel && !factIdByStarName.has(palace.trangSinhLabel)) {
    const fid = `tuvi:ring:${palaceSlug}:${slugifyId(palace.trangSinhLabel)}`;
    factIdByStarName.set(palace.trangSinhLabel, fid);
    facts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'direct_star',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      starName: palace.trangSinhLabel,
      summaryVi: `Vòng Tràng Sinh tại ${palace.palaceName} (${palace.branchVi}): ${palace.trangSinhLabel}.`,
    });
  }

  if (palace.thaiTueLabel && !factIdByStarName.has(palace.thaiTueLabel)) {
    const fid = `tuvi:tue:${palaceSlug}:${slugifyId(palace.thaiTueLabel)}`;
    factIdByStarName.set(palace.thaiTueLabel, fid);
    facts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'direct_star',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      starName: palace.thaiTueLabel,
      summaryVi: `Vòng Thái Tuế tại ${palace.palaceName} (${palace.branchVi}): ${palace.thaiTueLabel}.`,
    });
  }

  if (palace.bacSyLabel && !factIdByStarName.has(palace.bacSyLabel)) {
    const fid = `tuvi:bacsy:${palaceSlug}:${slugifyId(palace.bacSyLabel)}`;
    factIdByStarName.set(palace.bacSyLabel, fid);
    facts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'direct_star',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      starName: palace.bacSyLabel,
      summaryVi: `Vòng Bác Sỹ tại ${palace.palaceName} (${palace.branchVi}): ${palace.bacSyLabel}.`,
    });
  }

  for (const star of palace.borrowedMajorStars) {
    const fid = `tuvi:borrowed:${palaceSlug}:${slugifyId(star.name)}`;
    const br = formatBrightnessVi(star.brightness);
    facts.push({
      factId: fid,
      system: 'tuvi-nam-phai',
      kind: 'borrowed_star',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      starName: star.name,
      ...(br ? { brightnessVi: br } : {}),
      ...(star.sihuaTransform ? { sihuaTransform: star.sihuaTransform } : {}),
      summaryVi: `Sao mượn từ cung đối chiếu sang ${palace.palaceName} (${palace.branchVi}): ${formatStarLabel(star)} (chỉ tham khảo chiếu, không tính như sao cư trực tiếp).`,
    });
  }

  if (palace.tuanTrung) {
    facts.push({
      factId: `tuvi:mark:${palaceSlug}:tuan-trung`,
      system: 'tuvi-nam-phai',
      kind: 'palace_mark',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      summaryVi: `Cung ${palace.palaceName} (${palace.branchVi}) có Tuần Trung án ngữ.`,
    });
  }

  if (palace.trietLo) {
    facts.push({
      factId: `tuvi:mark:${palaceSlug}:triet-lo`,
      system: 'tuvi-nam-phai',
      kind: 'palace_mark',
      palace: palace.palaceName,
      branchVi: palace.branchVi,
      summaryVi: `Cung ${palace.palaceName} (${palace.branchVi}) có Triệt Lộ án ngữ.`,
    });
  }

  return {
    facts,
    palaceFactId,
    factIdByStarName,
    ...(hoaKyFactId ? { hoaKyFactId } : {}),
  };
}

export function buildPalaceBlockers(
  palace: TopicPalaceInput,
  topicLabelForAbstention: string,
): {
  blockers: EvidenceBlockedRule[];
  abstentionReasonVi: string;
} {
  const residents = [...palace.majorStars, ...palace.minorStars];
  const hasKinh = residents.some((s) => s.name === 'Kình Dương');
  const hasKy = residents.some((s) => s.name === 'Hóa Kỵ' || s.sihuaTransform === 'Hóa Kỵ');
  const isVcd = palace.voChinhDieu || palace.majorStars.length === 0;
  const majorList = palace.majorStars.map(formatStarLabel).join(', ');
  const borrowedList = palace.borrowedMajorStars.map(formatStarLabel).join(', ');
  const blockers: EvidenceBlockedRule[] = [];
  const reasons: string[] = [];
  const slug = slugifyId(palace.palaceName);

  if (palace.tuanTrung) {
    blockers.push({
      ruleId: `BLOCK-${slug}-TUAN`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'tuan_trung',
      reasonVi: `Cung ${palace.palaceName} tại chi ${palace.branchVi} có Tuần Trung án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung sạch không gặp Tuần bị chặn.`,
      status: 'blocked',
    });
  }
  if (palace.trietLo) {
    blockers.push({
      ruleId: `BLOCK-${slug}-TRIET`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'triet_lo',
      reasonVi: `Cung ${palace.palaceName} tại chi ${palace.branchVi} có Triệt Lộ án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung sạch không gặp Triệt bị chặn.`,
      status: 'blocked',
    });
  }
  if (palace.tuanTrung && palace.trietLo) {
    reasons.push('đang có cả Tuần Trung và Triệt Lộ đồng cung nên các quy tắc đơn thủ/đồng cung yêu cầu cung không gặp Tuần/Triệt bị chặn không áp dụng');
  } else if (palace.tuanTrung) {
    reasons.push('đang có Tuần Trung án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung không gặp Tuần bị chặn không áp dụng');
  } else if (palace.trietLo) {
    reasons.push('đang có Triệt Lộ án ngữ nên các quy tắc đơn thủ/đồng cung yêu cầu cung không gặp Triệt bị chặn không áp dụng');
  }

  if (isVcd) {
    const vcdReason = borrowedList
      ? `là cung Vô Chính Diệu (sao mượn từ cung đối chiếu: ${borrowedList} chỉ mang tính tham khảo chiếu, không tính như sao cư trực tiếp)`
      : 'là cung Vô Chính Diệu (không có chính tinh cư trực tiếp)';
    reasons.push(vcdReason);
    blockers.push({
      ruleId: `BLOCK-${slug}-VCD`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'vo_chinh_dieu',
      reasonVi: `Cung ${palace.palaceName} tại chi ${palace.branchVi} ${vcdReason}.`,
      status: 'blocked',
    });
  }

  if (hasKinh) {
    blockers.push({
      ruleId: `BLOCK-${slug}-KINH`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'kinh_duong',
      reasonVi: `Cung ${palace.palaceName} tại chi ${palace.branchVi} có Kình Dương đồng cung nên điều kiện sạch sao cho quy tắc chính tinh bị chặn.`,
      status: 'blocked',
    });
  }
  if (hasKy) {
    blockers.push({
      ruleId: `BLOCK-${slug}-HOA-KY`,
      system: 'tuvi-nam-phai',
      palace: palace.palaceName,
      blockerCode: 'hoa_ky',
      reasonVi: `Cung ${palace.palaceName} tại chi ${palace.branchVi} có Hóa Kỵ đồng cung làm đổi điều kiện so với các quy tắc chính tinh sạch sao.`,
      status: 'blocked',
    });
  }
  if (hasKinh && hasKy) {
    reasons.push('có Kình Dương và Hóa Kỵ đồng cung nên điều kiện sạch sao cho quy tắc chính tinh bị chặn');
  } else if (hasKinh) {
    reasons.push('có Kình Dương đồng cung nên điều kiện sạch sao cho quy tắc chính tinh bị chặn');
  } else if (hasKy) {
    reasons.push('có Hóa Kỵ đồng cung làm đổi điều kiện so với các quy tắc chính tinh sạch sao');
  }

  const prefix = `Chưa có quy tắc nguồn đã rà cho ${topicLabelForAbstention} ở lá số này.`;
  if (reasons.length > 0) {
    const starNote = majorList ? ` (chính tinh cư trực tiếp: ${majorList})` : '';
    return {
      blockers,
      abstentionReasonVi: `${prefix} Cung ${palace.palaceName} tại chi ${palace.branchVi}${starNote} ${reasons.join('; ')}.`,
    };
  }

  const fallbackReason = `Cung ${palace.palaceName} tại chi ${palace.branchVi} có chính tinh cư trực tiếp là ${majorList}, nhưng tổ hợp sao và địa chi này chưa nằm trong tập quy tắc nguồn đã đối chiếu cho ${palace.palaceName}.`;
  blockers.push({
    ruleId: `ABSTAIN-${slug}-NO-RULE`,
    system: 'tuvi-nam-phai',
    palace: palace.palaceName,
    blockerCode: 'no_verified_rule',
    reasonVi: fallbackReason,
    status: 'abstained',
  });
  return {
    blockers,
    abstentionReasonVi: `${prefix} ${fallbackReason}`,
  };
}

export function createDefaultExpandedTopicHelperKit(): ExpandedTopicHelperKit {
  return {
    slugifyId,
    formatBrightnessVi,
    describePalacePlacement,
    buildFlipCondition,
    collectPalaceFacts,
    buildPalaceBlockers,
  };
}

// ---------------------------------------------------------------------------
// Shared Tier-1 Lookup Primitives for Direct Pair & Auxiliary Rules
// (keeps Tier-2 rule modules strictly acyclic with 0 cross-rule imports)
// ---------------------------------------------------------------------------

export type Pair = [
  palace: string,
  first: string,
  second: string,
  branches: number[],
  section: string,
  reading: string,
];

export type PairPlacement = {
  palaceName: string;
  branchIndex: number;
  majorStars: readonly { name: string }[];
};

export const PAIR_READINGS_DATA: readonly Pair[] = [
  ['Huynh Đệ', 'Tử Vi', 'Thiên Phủ', [2, 8], '15.2.1', 'Điều kiện riêng của anh chị em có thể khá thuận, nhưng chưa nói lên mức độ tương trợ.'], // ST-002, L13876
  ['Phu Thê', 'Tử Vi', 'Thiên Phủ', [2, 8], '14.7', 'Hai người có thể tìm được tiếng nói chung khi xây dựng cuộc sống lâu dài.'], // ST-003, L13353
  ['Tài Bạch', 'Tử Vi', 'Thiên Phủ', [2, 8], '12.1', 'Điểm đáng chú ý là khả năng quản lý tiền và nguồn lực chung.'], // ST-005, L11936
  ['Thiên Di', 'Tử Vi', 'Thiên Phủ', [2, 8], '10.7', 'Khi bước vào môi trường mới, bạn có thể gặp người sẵn lòng giúp đỡ.'], // ST-007, L11013
  ['Quan Lộc', 'Tử Vi', 'Thiên Phủ', [2, 8], '8.7', 'Bạn có thể có cơ hội được giao trách nhiệm và được công nhận.'], // ST-009, L10002
  ['Điền Trạch', 'Tử Vi', 'Thiên Phủ', [2, 8], '7.7', 'Có thể thuận lợi khi từng bước mở rộng nơi ở do mình gây dựng.'], // ST-010, L9319
  ['Phúc Đức', 'Tử Vi', 'Thiên Phủ', [2, 8], '6.1.1', 'Hoàn cảnh gia đình có thể tạo thêm cảm giác an tâm.'], // ST-011, L8002
  ['Phụ Mẫu', 'Tử Vi', 'Thiên Phủ', [2, 8], '5.2.1', 'Sự hỗ trợ vật chất từ cha mẹ là một điểm có thể trông cậy.'], // ST-012, L7488
  ['Phu Thê', 'Tử Vi', 'Phá Quân', [1, 7], '14.1', 'Hai người dễ thấy khó hòa hợp khi phải sống chung và chia sẻ quyết định hằng ngày.'], // ST-015, L13193
  ['Tử Tức', 'Tử Vi', 'Phá Quân', [1, 7], '13.2.1', 'Lựa chọn riêng của con có thể khác xa dự định của cha mẹ.'], // ST-016, L12581
  ['Tài Bạch', 'Tử Vi', 'Phá Quân', [1, 7], '12.1', 'Việc tạo nguồn thu có thể khó hơn lúc đầu và dễ hơn khi đã có nền tảng.'], // ST-017, L11942
  ['Thiên Di', 'Tử Vi', 'Phá Quân', [1, 7], '10.1', 'Ra ngoài làm việc có thể giúp bạn tìm được người hỗ trợ.'], // ST-019, L10873
  ['Quan Lộc', 'Tử Vi', 'Phá Quân', [1, 7], '8.1', 'Dù có thành tích, vị trí công việc vẫn có thể thay đổi nhiều lần.'], // ST-021, L9826
  ['Điền Trạch', 'Tử Vi', 'Phá Quân', [1, 7], '7.1', 'Nơi ở do mình gây dựng có thể khác xa nền tảng gia đình để lại.'], // ST-022, L9175
  ['Phúc Đức', 'Tử Vi', 'Phá Quân', [1, 7], '6.1.1', 'Khi rời quê lập nghiệp, bạn có thể phải tự lo nhiều việc.'], // ST-023, L8010
  ['Phụ Mẫu', 'Tử Vi', 'Phá Quân', [1, 7], '5.2.1', 'Gia đình có điều kiện vẫn có thể thường xuyên bất đồng.'], // ST-024, L7498
  ['Huynh Đệ', 'Tử Vi', 'Thất Sát', [5, 11], '15.2.1', 'Sự ổn định riêng của anh chị em chưa nói lên mức độ gắn bó.'], // ST-026, L13882
  ['Tử Tức', 'Tử Vi', 'Thất Sát', [5, 11], '13.2.1', 'Khi con sống xa, hai thế hệ có thể cần chủ động giữ liên lạc.'], // ST-028, L12577
  ['Tài Bạch', 'Tử Vi', 'Thất Sát', [5, 11], '12.1', 'Cơ hội có nguồn thu nhanh chưa nói lên khả năng giữ tiền.'], // ST-029, L11940
  ['Thiên Di', 'Tử Vi', 'Thất Sát', [5, 11], '10.13', 'Khi làm việc với người ngoài, bạn có thể được tin cậy và lắng nghe.'], // ST-031, L11157
  ['Quan Lộc', 'Tử Vi', 'Thất Sát', [5, 11], '8.1', 'Điểm nổi bật có thể là vai trò chỉ huy khi cần quyết định rõ ràng.'], // ST-033, L9824
  ['Điền Trạch', 'Tử Vi', 'Thất Sát', [5, 11], '7.1', 'Có tài sản gia đình để lại chưa chắc đã dễ giữ được lâu.'], // ST-034, L9171
  ['Phúc Đức', 'Tử Vi', 'Thất Sát', [5, 11], '6.1.1', 'Bạn có thể tìm được hướng đi riêng khi lập nghiệp xa quê.'], // ST-035, L8006
  ['Phụ Mẫu', 'Tử Vi', 'Thất Sát', [5, 11], '5.2.1', 'Dù có điều kiện vật chất, cha mẹ và con vẫn có thể khó đồng thuận.'], // ST-036, L7494
  ['Huynh Đệ', 'Tử Vi', 'Thiên Tướng', [4, 10], '15.2.1', 'Đông người trong nhà chưa chắc đã dễ thống nhất việc chung.'], // ST-038, L13878
  ['Phu Thê', 'Tử Vi', 'Thiên Tướng', [4, 10], '14.1', 'Ban đầu hai người có thể rất hợp nhau, về sau dễ va chạm khi cả hai đều giữ ý riêng.'], // ST-039, L13182
  ['Tài Bạch', 'Tử Vi', 'Thiên Tướng', [4, 10], '12.11', 'Khả năng dành dụm là điểm đáng chú ý bên cạnh việc tạo thu nhập.'], // ST-041, L12151
  ['Thiên Di', 'Tử Vi', 'Thiên Tướng', [4, 10], '10.11', 'Khi làm việc với người ngoài, bạn có thể được tín nhiệm.'], // ST-043, L11101
  ['Quan Lộc', 'Tử Vi', 'Thiên Tướng', [4, 10], '8.1', 'Bạn có thể tổ chức công việc tốt nhưng cần tránh quyết định thay người có trách nhiệm.'], // ST-045, L9820
  ['Điền Trạch', 'Tử Vi', 'Thiên Tướng', [4, 10], '7.10', 'Bạn có thể từng bước mở rộng phần nhà đất tự gây dựng.'], // ST-046, L9416
  ['Phúc Đức', 'Tử Vi', 'Thiên Tướng', [4, 10], '6.1.11', 'Sự gắn bó với họ hàng có thể là một nguồn động viên.'], // ST-047, L8291
  ['Phụ Mẫu', 'Tử Vi', 'Thiên Tướng', [4, 10], '5.2.1', 'Sự ổn định của cha mẹ có thể góp phần tạo không khí yên vui trong nhà.'], // ST-048, L7492
  ['Huynh Đệ', 'Thiên Cơ', 'Cự Môn', [3, 9], '15.2.6', 'Anh chị em có thể đều tự lập nhưng khác tính và khó nhường nhau.'], // ST-062, L13995
  ['Phu Thê', 'Thiên Cơ', 'Cự Môn', [3, 9], '14.6', 'Hai người đều có năng lực riêng, nhưng vội cam kết có thể khiến bất đồng khó giải quyết hơn.'], // ST-063, L13331
  ['Tài Bạch', 'Thiên Cơ', 'Cự Môn', [3, 9], '12.6', 'Bạn có thể tìm được nguồn thu trong môi trường cạnh tranh.'], // ST-065, L12042
  ['Thiên Di', 'Thiên Cơ', 'Cự Môn', [3, 9], '10.6', 'Ra ngoài có thể gặp người giúp đỡ nhưng cũng dễ vướng hiểu lầm.'], // ST-067, L10990
  ['Quan Lộc', 'Thiên Cơ', 'Cự Môn', [3, 9], '8.6', 'Bạn có thể phát huy năng lực ở nhiều loại công việc và duy trì vị trí lâu dài.'], // ST-069, L9984
  ['Phúc Đức', 'Thiên Cơ', 'Cự Môn', [3, 9], '6.1.6', 'Dù có chỗ dựa gia đình, những năm đầu tự lập vẫn có thể khó khăn.'], // ST-071, L8138
  ['Phụ Mẫu', 'Thiên Cơ', 'Cự Môn', [3, 9], '5.2.6', 'Khoảng cách với cha mẹ có thể làm thay đổi cách gia đình hỗ trợ nhau.'], // ST-072, L7622
  ['Huynh Đệ', 'Thiên Cơ', 'Thiên Lương', [4, 10], '15.2.6', 'Anh chị em có thể vừa tự lo được việc riêng vừa dễ bàn bạc với nhau.'], // ST-074, L13993
  ['Phu Thê', 'Thiên Cơ', 'Thiên Lương', [4, 10], '14.6', 'Quan hệ có thể tiến triển tự nhiên từ một mối quen biết sẵn có.'], // ST-075, L13327
  ['Tài Bạch', 'Thiên Cơ', 'Thiên Lương', [4, 10], '12.6', 'Việc tạo nguồn thu có thể tương đối thuận lợi khi có điều kiện phù hợp.'], // ST-077, L12040
  ['Thiên Di', 'Thiên Cơ', 'Thiên Lương', [4, 10], '10.6', 'Làm việc xa nhà có thể mở ra cơ hội gặp người hỗ trợ.'], // ST-079, L10986
  ['Quan Lộc', 'Thiên Cơ', 'Thiên Lương', [4, 10], '8.6', 'Khả năng đảm nhiệm nhiều loại công việc có thể giúp bạn tiến xa hơn.'], // ST-081, L9988
  ['Điền Trạch', 'Thiên Cơ', 'Thiên Lương', [4, 10], '7.6', 'Tự gây dựng là hướng nổi bật khi tính chuyện nhà cửa về lâu dài.'], // ST-082, L9293
  ['Phúc Đức', 'Thiên Cơ', 'Thiên Lương', [4, 10], '6.1.6', 'Nền tảng họ hàng có thể giúp bạn cảm thấy an tâm hơn.'], // ST-083, L8142
  ['Phụ Mẫu', 'Thiên Cơ', 'Thiên Lương', [4, 10], '5.2.6', 'Điều kiện vật chất của cha mẹ có thể là một chỗ dựa.'], // ST-084, L7620
  ['Huynh Đệ', 'Thái Dương', 'Thái Âm', [1, 7], '15.2.5', 'Dù từng người có điều kiện sống tốt, anh chị em vẫn có thể khó hòa hợp.'], // ST-086, L13981
  ['Phu Thê', 'Thái Dương', 'Thái Âm', [1, 7], '14.5', 'Nên dành thời gian tìm hiểu kỹ trước khi quyết định gắn bó lâu dài.'], // ST-087, L13313
  ['Thiên Di', 'Thái Dương', 'Thái Âm', [1, 7], '10.5', 'Môi trường bên ngoài có thể đem lại nhiều cơ hội hơn khi chỉ quanh quẩn ở nơi quen thuộc.'], // ST-091, L10973
  ['Điền Trạch', 'Thái Dương', 'Thái Âm', [1, 7], '7.5', 'Nơi ở có thể đến từ cả phần được để lại và phần tự gây dựng.'], // ST-094, L9281
  ['Phúc Đức', 'Thái Dương', 'Thái Âm', [1, 7], '6.1.5', 'Nền tảng gia đình có thể chưa đủ để giúp bạn vượt qua mọi trở ngại.'], // ST-095, L8116
  ['Phụ Mẫu', 'Thái Dương', 'Thái Âm', [1, 7], '5.2.5', 'Cha mẹ có thể khá giả mà vẫn khó thống nhất quan điểm.'], // ST-096, L7595
  ['Huynh Đệ', 'Vũ Khúc', 'Thiên Phủ', [0, 6], '15.2.4', 'Điều kiện sống của từng người có thể khá thuận, chưa đủ để suy ra mức độ thân thiết.'], // ST-110, L13949
  ['Phu Thê', 'Vũ Khúc', 'Thiên Phủ', [0, 6], '14.4', 'Hai người có thể cùng xây dựng nền tảng vật chất tốt mà vẫn bất đồng trong sinh hoạt.'], // ST-111, L13268
  ['Tài Bạch', 'Vũ Khúc', 'Thiên Phủ', [0, 6], '12.4', 'Điểm đáng chú ý là khả năng giữ lại phần đã kiếm được.'], // ST-113, L12006
  ['Quan Lộc', 'Vũ Khúc', 'Thiên Phủ', [0, 6], '8.4', 'Bạn có thể có cơ hội được giao vai trò quan trọng khá bất ngờ.'], // ST-117, L9901
  ['Điền Trạch', 'Vũ Khúc', 'Thiên Phủ', [0, 6], '7.4', 'Khả năng duy trì phần gia đình để lại là một điểm đáng chú ý.'], // ST-118, L9243
  ['Phúc Đức', 'Vũ Khúc', 'Thiên Phủ', [0, 6], '6.1.4', 'Điều kiện sống của họ hàng có thể đem lại cảm giác an tâm.'], // ST-119, L8088
  ['Phụ Mẫu', 'Vũ Khúc', 'Thiên Phủ', [0, 6], '5.2.4', 'Cha mẹ có thể có nền tảng vật chất tương đối ổn định.'], // ST-120, L7568
  ['Huynh Đệ', 'Vũ Khúc', 'Tham Lang', [1, 7], '15.2.4', 'Anh chị em có thể sớm sống xa nhau dù về sau từng người đều ổn định.'], // ST-122, L13953
  ['Phu Thê', 'Vũ Khúc', 'Tham Lang', [1, 7], '14.4', 'Hai người có thể cần thêm thời gian để hiểu khác biệt trước khi gắn bó.'], // ST-123, L13276
  ['Tài Bạch', 'Vũ Khúc', 'Tham Lang', [1, 7], '12.4', 'Khả năng tích lũy có thể rõ hơn khi đã qua giai đoạn đầu lập nghiệp.'], // ST-125, L12010
  ['Thiên Di', 'Vũ Khúc', 'Tham Lang', [1, 7], '10.4', 'Khi mở rộng làm ăn, bạn có thể gặp cạnh tranh mạnh trước khi tìm được chỗ đứng.'], // ST-127, L10949
  ['Quan Lộc', 'Vũ Khúc', 'Tham Lang', [1, 7], '8.4', 'Kinh doanh là một hướng có thể giúp bạn phát huy năng lực.'], // ST-129, L9917
  ['Điền Trạch', 'Vũ Khúc', 'Tham Lang', [1, 7], '7.4', 'Phần gia đình để lại có thể chỉ là điểm khởi đầu khi tính chuyện nơi ở.'], // ST-130, L9251
  ['Phúc Đức', 'Vũ Khúc', 'Tham Lang', [1, 7], '6.1.9', 'Cảm giác an tâm có thể rõ hơn khi cuộc sống dần ổn định về sau.'], // ST-131, L8240
  ['Phụ Mẫu', 'Vũ Khúc', 'Tham Lang', [1, 7], '5.2.4', 'Cha mẹ có thể hỗ trợ về vật chất nhưng vẫn khó đồng thuận với con.'], // ST-132, L7572
  ['Huynh Đệ', 'Liêm Trinh', 'Thất Sát', [1, 7], '15.2.2', 'Khi chia sẻ trách nhiệm gia đình, anh chị em có thể dễ bất đồng.'], // ST-134, L13904
  ['Phu Thê', 'Liêm Trinh', 'Thất Sát', [1, 7], '14.2', 'Nếu cam kết quá sớm, hai người có thể khó dung hòa những khác biệt trong cuộc sống chung.'], // ST-135, L13220
  ['Tài Bạch', 'Liêm Trinh', 'Thất Sát', [1, 7], '12.2', 'Cơ hội kiếm tiền lúc biến động cũng có thể kéo theo rủi ro.'], // ST-137, L11958
  ['Thiên Di', 'Liêm Trinh', 'Thất Sát', [1, 7], '10.2', 'Khi đi xa, hãy dành thời gian chuẩn bị cho những tình huống ngoài dự tính.'], // ST-139, L10898
  ['Quan Lộc', 'Liêm Trinh', 'Thất Sát', [1, 7], '8.2', 'Cơ hội thăng tiến nhanh có thể đi cùng những lần thay đổi vị trí bất ngờ.'], // ST-141, L9846
  ['Điền Trạch', 'Liêm Trinh', 'Thất Sát', [1, 7], '7.2', 'Việc tự gây dựng nơi ở có thể trải qua nhiều thay đổi trước khi ổn định.'], // ST-142, L9193
  ['Phúc Đức', 'Liêm Trinh', 'Thất Sát', [1, 7], '6.1.2', 'Khi lập nghiệp xa quê, bạn có thể cần tự tạo thêm chỗ dựa.'], // ST-143, L8036
  ['Phụ Mẫu', 'Liêm Trinh', 'Thất Sát', [1, 7], '5.2.2', 'Khi hoàn cảnh gia đình thay đổi, bạn có thể có ít thời gian gần cha mẹ hơn.'], // ST-144, L7520
];

export function matchDirectPairReading(
  place: PairPlacement,
  palaceName = place.palaceName,
): Pair | undefined {
  if (place.majorStars.length !== 2) return undefined;
  const names = new Set(place.majorStars.map((star) => star.name));
  return PAIR_READINGS_DATA.find(
    ([palace, first, second, branches]) =>
      palace === palaceName &&
      names.has(first) &&
      names.has(second) &&
      branches.includes(place.branchIndex),
  );
}

export type AuxiliaryRule = {
  palace: string;
  section: string;
  line: number;
  stars: string[];
  branches?: number[];
  scope?: 'local' | 'tam_phuong' | 'tam_hop';
  text: string;
};

export const AUXILIARY_RULES_DATA: readonly AuxiliaryRule[] = [
  { palace: 'Phụ Mẫu', section: '5.2.20', line: 7886, stars: ['Tả Phụ', 'Hữu Bật'],
    text: 'Cha mẹ có thể giúp bạn lúc cần tự lập. Hãy trao đổi cụ thể về việc bạn cần giúp.' },
  { palace: 'Phụ Mẫu', section: '5.2.29', line: 7953, stars: ['Đào Hoa', 'Hồng Loan'],
    text: 'Bạn có thể nhận ra nét khéo léo hoặc sở thích nghệ thuật ở cha mẹ.' },
  { palace: 'Phúc Đức', section: '6.1.38', line: 8599, scope: 'tam_phuong',
    stars: ['Vũ Khúc', 'Văn Xương', 'Văn Khúc', 'Thiên Khôi', 'Thiên Việt'],
    text: 'Sách xem đây là dấu hiệu thuận về Phúc Đức và nhắc đến những người có thành tựu trong họ.' },
  { palace: 'Phúc Đức', section: '6.1.43', line: 8641, stars: ['Thái Dương', 'Thái Âm', 'Hóa Kỵ'], branches: [1, 7],
    text: 'Bạn có thể thuận hơn khi lập nghiệp xa quê, dù họ hàng ít gần nhau và đôi khi bất đồng.' },
  { palace: 'Phúc Đức', section: '6.1.47', line: 8668, stars: ['Cự Môn', 'Hỏa Tinh'],
    text: 'Sách nhấn mạnh bất hòa và xa cách trong họ hàng.' },
  { palace: 'Phúc Đức', section: '6.1.49', line: 8680, scope: 'tam_phuong',
    stars: ['Kình Dương', 'Đà La', 'Địa Không', 'Địa Kiếp'],
    text: 'Sách nhấn mạnh sự ly tán trong họ. Bạn có thể tự đối chiếu mức độ gắn bó khi người thân sống xa nhau.' },
  { palace: 'Phúc Đức', section: '6.1.50', line: 8686, scope: 'tam_phuong',
    stars: ['Kình Dương', 'Đà La', 'Hỏa Tinh'],
    text: 'Sách luận đây là tổ hợp bất lợi cho sự gắn kết của họ hàng.' },
  { palace: 'Phúc Đức', section: '6.1.53', line: 8711, stars: ['Hóa Kỵ', 'Địa Không', 'Địa Kiếp'],
    text: 'Sách luận họ hàng có thể xa cách và suy giảm sự gắn kết.' },
  { palace: 'Điền Trạch', section: '7.23', line: 9577, stars: ['Hóa Lộc', 'Hóa Khoa'],
    text: 'Điều kiện nơi ở có thể có dư địa cải thiện.' },
  { palace: 'Quan Lộc', section: '8.17', line: 10301, stars: ['Tả Phụ', 'Hữu Bật'],
    text: 'Bạn có thể tiến bộ nhanh hơn khi có người chia sẻ kinh nghiệm và cùng gánh việc.' },
  { palace: 'Quan Lộc', section: '8.20', line: 10315, scope: 'tam_phuong',
    stars: ['Hóa Khoa', 'Hóa Quyền', 'Hóa Lộc'],
    text: 'Khi được ghi nhận chuyên môn, bạn có thể có thêm quyền quyết định và cơ hội tăng thu nhập.' },
  { palace: 'Quan Lộc', section: '8.23', line: 10343, stars: ['Tham Lang', 'Văn Xương'], branches: [11, 0],
    text: 'Sở trường diễn đạt có thể giúp công việc của bạn được biết đến rộng hơn.' },
  { palace: 'Quan Lộc', section: '8.23', line: 10343, stars: ['Tham Lang', 'Văn Khúc'], branches: [11, 0],
    text: 'Sở trường diễn đạt có thể giúp công việc của bạn được biết đến rộng hơn.' },
  { palace: 'Quan Lộc', section: '8.24', line: 10347, stars: ['Cự Môn', 'Thiên Đồng', 'Thiên Hình'],
    text: 'Sách nhấn mạnh vai trò của người đi trước trong việc giúp bạn tiến lên trong công việc.' },
  { palace: 'Quan Lộc', section: '8.34', line: 10404, scope: 'tam_phuong',
    stars: ['Thái Tuế', 'Bạch Hổ', 'Quan Phù', 'Văn Xương', 'Văn Khúc'],
    text: 'Khả năng lập luận và trình bày có thể hữu ích trong công việc cần bảo vệ một quan điểm.' },
  { palace: 'Quan Lộc', section: '8.35', line: 10410, stars: ['Văn Xương', 'Văn Khúc', 'Tấu Thư', 'Long Trì', 'Phượng Các'],
    text: 'Bạn có thể thử sức ở việc cần cảm thụ nghệ thuật và diễn đạt ý tưởng.' },
  { palace: 'Quan Lộc', section: '8.40', line: 10432, scope: 'tam_hop',
    stars: ['Thiên Hình', 'Thiên Riêu', 'Thiên Y'],
    text: 'Sách liên hệ tổ hợp này với nghề y và báo chí. Hãy đối chiếu với kinh nghiệm học tập thực tế.' },
  { palace: 'Quan Lộc', section: '8.41', line: 10436, stars: ['Thiên Mã', 'Hỏa Tinh', 'Linh Tinh'],
    text: 'Cơ khí và vận tải là hai lĩnh vực được sách nhắc đến, bạn có thể đối chiếu với sở thích của mình.' },
  { palace: 'Quan Lộc', section: '8.42', line: 10440, scope: 'tam_phuong',
    stars: ['Tam Thai', 'Bát Tọa', 'Đào Hoa', 'Hồng Loan'],
    text: 'Bạn có thể sớm có cơ hội được giao việc và thể hiện năng lực.' },
  { palace: 'Nô Bộc', section: '9.2.4', line: 10756, scope: 'tam_phuong',
    stars: ['Hóa Khoa', 'Hóa Quyền', 'Hóa Lộc'],
    text: 'Người hỗ trợ có thể có năng lực nhưng cũng dễ lấn quyền. Sách đồng thời luận thuận về bạn bè.' },
  { palace: 'Nô Bộc', section: '9.2.13', line: 10820, scope: 'tam_phuong',
    stars: ['Tả Phụ', 'Hữu Bật', 'Tướng Quân', 'Phục Binh'],
    text: 'Bạn có thể gặp người sẵn lòng theo việc đến cùng khi đã nhận trách nhiệm.' },
  { palace: 'Thiên Di', section: '10.18', line: 11205, scope: 'tam_phuong',
    stars: ['Văn Xương', 'Văn Khúc', 'Thiên Khôi', 'Thiên Việt'],
    text: 'Khi ra ngoài, bạn có thể gặp người giàu kinh nghiệm sẵn sàng chỉ dẫn.' },
  { palace: 'Thiên Di', section: '10.19', line: 11209, stars: ['Tả Phụ', 'Hữu Bật'],
    text: 'Ở môi trường mới, bạn có thể nhận được nhiều sự giúp đỡ.' },
  { palace: 'Thiên Di', section: '10.20', line: 11213, stars: ['Lộc Tồn', 'Hóa Lộc'],
    text: 'Những tiếp xúc bên ngoài có thể mở thêm cơ hội tạo nguồn thu.' },
  { palace: 'Thiên Di', section: '10.26', line: 11245, scope: 'tam_phuong',
    stars: ['Đào Hoa', 'Hồng Loan', 'Thiên Hỷ'],
    text: 'Bạn có thể gặp người hợp ý trong một chuyến đi xa.' },
  { palace: 'Thiên Di', section: '10.30', line: 11273, stars: ['Thái Tuế', 'Đà La', 'Hóa Kỵ'],
    text: 'Khi làm việc với người mới, hãy xác nhận lại thỏa thuận để hạn chế tranh cãi.' },
  { palace: 'Thiên Di', section: '10.32', line: 11281, stars: ['Phục Binh', 'Địa Không', 'Địa Kiếp'],
    text: 'Khi nhận lời mời hợp tác, hãy kiểm tra thông tin trước khi tin vào lời hứa.' },
  { palace: 'Thiên Di', section: '10.33', line: 11285, scope: 'tam_phuong',
    stars: ['Tướng Quân', 'Phục Binh', 'Hồng Loan', 'Đào Hoa'],
    text: 'Sách lưu ý chuyện tình cảm khi gặp gỡ ngoài môi trường quen thuộc có thể gặp rắc rối. Hãy dành thời gian kiểm chứng lời hứa trước khi tin tưởng.' },
  { palace: 'Tài Bạch', section: '12.17', line: 12250, stars: ['Địa Không', 'Địa Kiếp'],
    text: 'Hãy kiểm tra phần tiền giữ lại sau các khoản chi lớn trước khi đánh giá nguồn thu.' },
  { palace: 'Tài Bạch', section: '12.20', line: 12273, stars: ['Tả Phụ', 'Hữu Bật'],
    text: 'Bạn có thể tìm được nguồn thu nhờ người giới thiệu hoặc hỗ trợ công việc.' },
  { palace: 'Tài Bạch', section: '12.21', line: 12277, stars: ['Lộc Tồn', 'Hóa Lộc'],
    text: 'Bạn có thể có điều kiện tạo nguồn thu và giữ lại một phần.' },
  { palace: 'Tài Bạch', section: '12.44', line: 12399, stars: ['Hóa Lộc', 'Thiên Mã'],
    text: 'Nguồn thu có thể đến từ công việc cần di chuyển hoặc tìm khách hàng mới.' },
  { palace: 'Tài Bạch', section: '12.41', line: 12385, stars: ['Hóa Lộc', 'Đại Hao'],
    text: 'Bạn có thể chi nhiều hơn khoản vừa kiếm được.' },
  { palace: 'Tài Bạch', section: '12.41', line: 12385, stars: ['Hóa Lộc', 'Tiểu Hao'],
    text: 'Các khoản chi nhỏ có thể làm phần tiền giữ lại thấp hơn dự tính.' },
  { palace: 'Tài Bạch', section: '12.43', line: 12395, stars: ['Hóa Lộc', 'Địa Không', 'Địa Kiếp'],
    text: 'Có nguồn thu vẫn có thể đi cùng hao hụt lớn. Hãy xem phần còn lại sau chi phí.' },
  { palace: 'Tài Bạch', section: '12.45', line: 12405, scope: 'tam_phuong',
    stars: ['Đại Hao', 'Tiểu Hao', 'Hỏa Tinh', 'Linh Tinh'],
    text: 'Sách nhấn mạnh nguy cơ hao hụt tiền. Khi tự đối chiếu, hãy xem các khoản chi lặp lại và những lần quyết định chi tiêu vội.' },
  { palace: 'Tài Bạch', section: '12.50', line: 12433, stars: ['Thái Tuế', 'Đà La', 'Hóa Kỵ'],
    text: 'Khi làm việc chung, cần làm rõ cách chia tiền và thời điểm thanh toán để tránh tranh chấp.' },
  { palace: 'Tài Bạch', section: '12.51', line: 12439, stars: ['Thiên Hình', 'Thiên Cơ', 'Thái Tuế'],
    text: 'Tay nghề có thể là một nguồn thu đáng chú ý.' },
  { palace: 'Phu Thê', section: '14.39', line: 13710, stars: ['Thiên Tướng', 'Đào Hoa', 'Hồng Loan'],
    text: 'Sách luận thuận về phẩm chất và hoàn cảnh của người phối ngẫu. Có thể tự đối chiếu sự hòa nhã và cách hai người cùng xây dựng cuộc sống.' },
  { palace: 'Phu Thê', section: '14.48', line: 13754, stars: ['Hóa Lộc', 'Thiên Mã', 'Thanh Long'],
    text: 'Sách gợi ý duyên gặp gỡ ở xa và luận thuận về sự hòa hợp của hai người.' },
  { palace: 'Huynh Đệ', section: '15.2.20', line: 14195, scope: 'tam_phuong',
    stars: ['Hóa Khoa', 'Hóa Quyền', 'Hóa Lộc'],
    text: 'Trong nhà có thể có người nổi bật về học tập hoặc công việc. Điều đó chưa nói lên mức độ hòa thuận.' },
  { palace: 'Huynh Đệ', section: '15.2.42', line: 14310, stars: ['Thái Tuế', 'Văn Xương', 'Văn Khúc'],
    text: 'Sách luận trong số anh chị em có người nổi bật về văn chương và công danh.' },
];
