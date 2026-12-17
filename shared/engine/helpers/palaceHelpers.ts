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

const VIET_PROPER_START_RE =
  /^(?:Tử Vi|Thiên |Thái |Vũ Khúc|Liêm Trinh|Tham Lang|Cự Môn|Thất Sát|Phá Quân|Văn |Tả |Hữu |Lộc |Kình |Đà La|Hỏa Tinh|Linh Tinh|Địa |Đào Hoa|Hồng Loan|Long Trì|Phượng Các|Tam Thai|Bát Tọa|Ân Quang|Quốc Ấn|Đường Phù|Thanh Long|Giải Thần|Cô Thần|Quả Tú|Tang Môn|Bạch Hổ|Đại Hao|Tiểu Hao|Kiếp Sát|Phục Binh|Lưu Hà|Tuế Phá|Hoa Cái|Thai Phụ|Phong Cáo|Đẩu Quân|Tuần |Triệt |Hóa |Mệnh|Thân|Phúc Đức|Quan Lộc|Tài Bạch|Điền Trạch|Phu Thê|Thiên Di|Tật Ách|Phụ Mẫu|Huynh Đệ|Tử Tức|Nô Bộc|Bát Tự|Tứ Trụ|Toàn Thư|Bắc Phái|Nam Phái|Xuân|Hạ|Thu|Đông|Kim|Mộc|Thủy|Hỏa|Thổ)\b/;

export function lowerFirstVi(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  if (VIET_PROPER_START_RE.test(trimmed)) return trimmed;
  return trimmed.charAt(0).toLocaleLowerCase('vi-VN') + trimmed.slice(1);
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

const BAC_PHAI_HEALTH_CORE_AUX_SET: ReadonlySet<string> = new Set([
  'Tả Phù',
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
]);

function formatHealthStarForSilo(
  star: TopicStarInput,
  silo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh',
): string {
  if (silo === 'bac-phai-phi-tinh') {
    return star.sihuaTransform ? `${star.name} (${star.sihuaTransform})` : star.name;
  }
  const rawBr = formatBrightnessVi(star.brightness);
  const br =
    silo === 'toan-thu' && rawBr === 'Lợi địa'
      ? 'Bình'
      : silo === 'toan-thu' &&
          rawBr === 'Miếu' &&
          (star.name === 'Địa Không' || star.name === 'Địa Kiếp' || star.name === 'Lộc Tồn')
        ? undefined
        : rawBr;
  const parts = [br, star.sihuaTransform].filter(Boolean);
  return parts.length > 0 ? `${star.name} (${parts.join(', ')})` : star.name;
}

/** Purely factual chart placement for Tật Ách — zero organ, symptom, disease, or medical claims. */
export function describeHealthCulturalFacts(
  palace: TopicPalaceInput | undefined,
  silo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh',
): string | undefined {
  if (!palace) return undefined;
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const marks = isBacPhai
    ? []
    : [palace.tuanTrung ? 'có Tuần Trung' : '', palace.trietLo ? 'có Triệt Lộ' : ''].filter(Boolean);
  const markSuffix = marks.length > 0 ? `; ${marks.join(', ')}` : '';
  const coreAux = isBacPhai
    ? palace.minorStars.filter((s) => BAC_PHAI_HEALTH_CORE_AUX_SET.has(s.name.trim()))
    : [];
  const coreAuxLabels = coreAux.map((s) => formatHealthStarForSilo(s, silo));
  const coreAuxSuffix =
    coreAuxLabels.length > 0 ? `; phụ tinh đồng cung: ${coreAuxLabels.join(', ')}` : '';

  if (palace.majorStars.length > 0) {
    const majors = palace.majorStars.map((s) => formatHealthStarForSilo(s, silo)).join(', ');
    if (isBacPhai) {
      return `Cung Tật Ách đóng tại chi ${palace.branchVi}, thuộc hệ 18 sao cốt lõi có ${majors}${coreAuxSuffix}. Đây chỉ là vị trí và tên sao trên lá số, không phải nhận định về cơ quan hay thể trạng.`;
    }
    return `Cung Tật Ách nằm tại chi ${palace.branchVi}; chính tinh cư trực tiếp: ${majors}${markSuffix}. Đây chỉ là vị trí và tên sao trên lá số, không phải nhận định về cơ quan hay thể trạng.`;
  }
  if (palace.borrowedMajorStars.length > 0) {
    const borrowed = palace.borrowedMajorStars.map((s) => formatHealthStarForSilo(s, silo)).join(', ');
    if (isBacPhai) {
      return `Cung Tật Ách đóng tại chi ${palace.branchVi} (Vô Chính Diệu, đối cung xung chiếu: ${borrowed}${coreAuxSuffix}). Đây chỉ là vị trí sao trên lá số, không phải nhận định về cơ quan hay thể trạng.`;
    }
    return `Cung Tật Ách nằm tại chi ${palace.branchVi} (cung Vô Chính Diệu; sao mượn tham khảo từ cung đối chiếu: ${borrowed}${markSuffix}). Đây chỉ là vị trí sao trên lá số, không phải nhận định về cơ quan hay thể trạng.`;
  }
  return `Cung Tật Ách nằm tại chi ${palace.branchVi} (cung Vô Chính Diệu${markSuffix}${coreAuxSuffix}). Đây chỉ là vị trí sao trên lá số, không phải nhận định về cơ quan hay thể trạng.`;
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

// ============================================================================
// Part 1 Core: 105-Star Real-Life Profile & Natural "Thầy Bói" Palace Synthesis
// ============================================================================

export const CAT_PHU_TINH_105_SET: ReadonlySet<string> = new Set([
  'Tả Phù',
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
  'Lộc Tồn',
  'Thiên Mã',
  'Ân Quang',
  'Thiên Quý',
  'Tam Thai',
  'Bát Tọa',
  'Thiên Quan',
  'Thiên Phúc',
  'Thiên Đức',
  'Nguyệt Đức',
  'Long Trì',
  'Phượng Các',
  'Quốc Ấn',
  'Đường Phù',
  'Thanh Long',
  'Giải Thần',
  'Thiên Giải',
  'Địa Giải',
  'Hồng Loan',
  'Thiên Hỷ',
  'Thiên Hỉ',
  'Đào Hoa',
  'Hoa Cái',
  'Thai Phụ',
  'Phong Cáo',
]);

export const SAT_BIEN_DONG_105_SET: ReadonlySet<string> = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Thiên Hình',
  'Đẩu Quân',
  'Cô Thần',
  'Quả Tú',
  'Phá Toái',
  'Tang Môn',
  'Bạch Hổ',
  'Thiên Khốc',
  'Thiên Hư',
  'Đại Hao',
  'Tiểu Hao',
  'Kiếp Sát',
  'Phục Binh',
  'Lưu Hà',
  'Thiên Không',
  'Tuế Phá',
  'Thiên Riêu',
  'Thiên Diêu',
]);

export interface StarRealLifeProfileVi {
  readonly kind: 'cat-phu' | 'sat-bien-dong';
  readonly generalVi: string;
  readonly workVi: string;
  readonly wealthVi: string;
  readonly loveVi: string;
  readonly familyVi: string;
  readonly socialVi: string;
  readonly byPalace?: Readonly<Record<string, string>>;
}

const TA_PHU_PROFILE: StarRealLifeProfileVi = {
  kind: 'cat-phu',
  generalVi: 'tinh thần trợ lực thực tế, hay có cộng sự hoặc người thân cận đỡ đần việc chung',
  workVi: 'dễ có đồng nghiệp ăn ý chia việc và cùng gánh vác công trình dài hơi',
  wealthVi: 'thu nhập thường mở rộng khi biết liên kết đội nhóm và chia sẻ trách nhiệm',
  loveVi: 'trong đời sống đôi lứa dễ có người san sẻ việc nhà và đồng hành sát cánh',
  familyVi: 'nếp gia đình có sự tiếp sức qua lại, việc lớn nhỏ thường có người chung sức',
  socialVi: 'ra ngoài dễ tạo thiện cảm bằng sự chu đáo và thái độ sẵn sàng hỗ trợ',
  byPalace: {
    'Phu Thê': 'hai người dễ hỗ trợ nhau thực tế trong sinh hoạt và công việc hằng ngày',
    'Quan Lộc': 'công việc thuận hơn khi phối hợp đội ngũ, dễ gặp người phụ tá đáng tin',
  },
};

const THIEN_HY_PROFILE: StarRealLifeProfileVi = {
  kind: 'cat-phu',
  generalVi: 'không khí cởi mở, mang lại tin vui và tâm thế lạc quan trong sinh hoạt',
  workVi: 'môi trường làm việc nhiều sinh khí, dễ đón nhận cơ hội khởi sắc và phản hồi tích cực',
  wealthVi: 'dòng tiền gắn với các dịp giao lưu thuận lợi hoặc tin vui về hợp tác',
  loveVi: 'duyên tình cảm ấm áp, dễ có dịp sum vầy và niềm vui gắn kết gia đạo',
  familyVi: 'trong nhà hay có chuyện vui hội họp, bầu không khí nhẹ nhàng và hòa khí',
  socialVi: 'giao tiếp thân thiện, dễ lan tỏa năng lượng tích cực tới người xung quanh',
  byPalace: {
    'Phu Thê': 'tình cảm dễ nảy nở tự nhiên, gắn với niềm vui sum họp và sự sẻ chia',
    'Tử Tức': 'không khí gần gũi, dễ đón tin vui và sự gắn bó đầm ấm giữa các thế hệ',
  },
};

const THIEN_RIEU_PROFILE: StarRealLifeProfileVi = {
  kind: 'sat-bien-dong',
  generalVi: 'cảm xúc phong phú, nhạy bén thẩm mỹ nhưng dễ phân tâm nếu thiếu chừng mực',
  workVi: 'hợp lĩnh vực sáng tạo, truyền thông, thẩm mỹ, song cần giữ kỷ luật và ranh giới rõ ràng',
  wealthVi: 'chi tiêu dễ nghiêng theo cảm hứng và sở thích cá nhân nếu không đặt ngân sách',
  loveVi: 'sức hút tình cảm mạnh, dễ rung động nên cần sự chung thủy và minh bạch để giữ bình yên',
  familyVi: 'nếp sinh hoạt giàu cảm xúc, hợp giữ sự thẳng thắn để tránh hiểu lầm vặt',
  socialVi: 'cuốn hút trong giao tiếp nhưng dễ vướng thị phi cảm tính nếu quá thân mật sớm',
  byPalace: {
    'Phu Thê': 'tình cảm đậm nét lãng mạn và sức hút, cần rõ ràng ranh giới để giữ tin cậy lâu dài',
    'Mệnh': 'tâm hồn nhạy cảm, có duyên thẩm mỹ nhưng dễ vướng bận chuyện tình cảm nếu thiếu điểm tựa lý trí',
  },
};

export const STAR_REAL_LIFE_PROFILE_VI: Readonly<Record<string, StarRealLifeProfileVi>> = {
  'Tả Phù': TA_PHU_PROFILE,
  'Tả Phụ': TA_PHU_PROFILE,
  'Hữu Bật': {
    kind: 'cat-phu',
    generalVi: 'năng lực điều phối mềm dẻo, khéo xoay xở và biết cách liên kết người tài',
    workVi: 'giỏi phối hợp hậu cần, xử lý tình huống phát sinh khéo léo trong tập thể',
    wealthVi: 'nguồn thu ổn định nhờ biết cộng tác nhiều bên và giữ chữ tín lâu bền',
    loveVi: 'biết quan tâm tinh tế, hay âm thầm nâng đỡ bạn đời qua những việc đời thường',
    familyVi: 'gắn kết tốt các thành viên bằng sự nhường nhịn và khéo thu xếp',
    socialVi: 'giao thiệp linh hoạt, dễ nhận được sự tin cậy từ bạn bè lẫn đối tác',
    byPalace: {
      'Quan Lộc': 'thuận lợi trong sắp xếp người việc và công tác cố vấn, hậu cần',
    },
  },
  'Văn Xương': {
    kind: 'cat-phu',
    generalVi: 'nếp nghĩ mạch lạc, yêu thích chữ nghĩa, quy củ và diễn đạt sáng rõ',
    workVi: 'nổi bật ở các việc đòi hỏi hồ sơ, viết lách, nghiên cứu và trình bày thuyết phục',
    wealthVi: 'kiếm tiền từ tri thức, chuyên môn, hợp đồng rõ ràng và tư duy phân tích',
    loveVi: 'đề cao sự đồng điệu trong câu chuyện, trân trọng lời nói lịch thiệp và hiểu biết',
    familyVi: 'gia phong coi trọng học vấn, nề nếp đọc sách và ứng xử chừng mực',
    socialVi: 'phong thái nhã nhặn, dễ tạo ấn tượng bởi sự am hiểu và ngôn từ gọn gàng',
    byPalace: {
      'Quan Lộc': 'nổi trội về văn thư, chuyên môn bài bản và khả năng truyền đạt mạch lạc',
      'Phu Thê': 'coi trọng sự ăn ý về tri thức và cách trò chuyện tinh tế giữa hai người',
    },
  },
  'Văn Khúc': {
    kind: 'cat-phu',
    generalVi: 'khiếu ăn nói uyển chuyển, nhạy cảm nghệ thuật và ứng biến linh hoạt',
    workVi: 'có duyên trong thuyết phục, giảng giải, thiết kế và các công việc cần sự tinh tế',
    wealthVi: 'thu nhập linh hoạt từ tài năng giao tiếp, dịch vụ chuyên biệt hoặc sáng tạo',
    loveVi: 'biết lắng nghe và nói lời ấm áp, tạo không khí mềm mại trong đời sống chung',
    familyVi: 'trong nhà chú trọng đời sống tinh thần, âm nhạc, chữ nghĩa và sự khéo léo',
    socialVi: 'hoạt bát trong đối thoại, dễ kết nối bằng sự duyên dáng và vốn sống phong phú',
    byPalace: {
      'Phu Thê': 'có duyên ăn nói, biết giữ không khí mềm mại và sẻ chia trong gia đạo',
    },
  },
  'Thiên Khôi': {
    kind: 'cat-phu',
    generalVi: 'khí chất đĩnh đạc, thường gặp người đi trước nâng đỡ vào thời điểm then chốt',
    workVi: 'dễ đảm nhận vai trò chủ lực hoặc được cấp trên tin cậy giao việc trọng tâm',
    wealthVi: 'tài chính thuận theo đường chính danh, coi trọng uy tín nghề nghiệp để tăng thu',
    loveVi: 'có xu hướng tìm bạn đời chững chạc, đàng hoàng và đáng tin cậy',
    familyVi: 'trong dòng họ hoặc gia đình thường giữ vị thế nòng cốt, biết lo cho người dưới',
    socialVi: 'dễ kết giao với người có kinh nghiệm, có tiếng nói trong tập thể',
    byPalace: {
      'Quan Lộc': 'có cơ hội vươn lên vị trí rõ nét và nhận sự dìu dắt từ người có kinh nghiệm',
    },
  },
  'Thiên Việt': {
    kind: 'cat-phu',
    generalVi: 'tinh tế trong quan sát, hay nhận được sự trợ duyên thầm lặng khi chuyển hướng',
    workVi: 'có nhiều cơ hội mở mang từ mạng lưới quen biết và giới thiệu đúng người',
    wealthVi: 'nguồn thu gắn với cơ hội bất ngờ từ đối tác thiện chí và dự án phù hợp',
    loveVi: 'dễ gặp người đồng hành thấu đáo, biết âm thầm giúp đỡ những lúc cần thiết',
    familyVi: 'được bề trên hoặc người thân nâng đỡ tinh thần và định hướng kịp thời',
    socialVi: 'gặp gỡ nhẹ nhàng mà sâu sắc, dễ có bạn hữu sẵn lòng mở đường lúc khó',
  },
  'Lộc Tồn': {
    kind: 'cat-phu',
    generalVi: 'tính cẩn trọng, biết giữ thành quả, coi trọng sự chắc chắn và tích lũy lâu dài',
    workVi: 'làm việc có kế hoạch, giữ nguồn lực ổn định và chuộng bước tiến an toàn',
    wealthVi: 'giỏi cân đối thu chi, biết giữ của và lo toan tài chính bài bản',
    loveVi: 'thực tế và chu đáo trong chăm lo kinh tế chung, nhưng đôi lúc hơi kín kẽ',
    familyVi: 'nếp sống tiết kiệm hợp lý, tạo dựng nền tảng vật chất vững cho gia đình',
    socialVi: 'giữ chừng mực trong chi tiêu giao tế, trọng sự sòng phẳng và tin cậy',
    byPalace: {
      'Tài Bạch': 'rất có ý thức tích lũy và giữ dòng tiền ổn định, ngại rủi ro thiếu kiểm soát',
      'Điền Trạch': 'thuận hướng tích góp nhà cửa, đất đai theo cách chắc chắn từng bước',
    },
  },
  'Thiên Mã': {
    kind: 'cat-phu',
    generalVi: 'năng động, ưa dịch chuyển, hợp va chạm thực tế và xoay chuyển tình thế nhanh',
    workVi: 'phát huy mạnh khi công tác, mở rộng thị trường, vận hành hoặc đổi mới liên tục',
    wealthVi: 'tiền bạc lưu thông nhờ sự xông xáo, di chuyển và nắm bắt nhịp thị trường',
    loveVi: 'tình cảm dễ gắn với những chuyến đi, khoảng cách địa lý hoặc nhịp sống bận rộn',
    familyVi: 'nếp sinh hoạt năng động, dễ có người đi làm ăn hoặc lập nghiệp phương xa',
    socialVi: 'cởi mở với môi trường mới, thích nghi nhanh khi thay đổi địa bàn hoạt động',
    byPalace: {
      'Thiên Di': 'càng đi xa và tiếp xúc môi trường mới càng dễ mở ra cơ hội phát triển',
      'Phu Thê': 'có duyên gặp gỡ phương xa hoặc hai người cùng năng động chia sẻ nhịp di chuyển',
    },
  },
  'Ân Quang': {
    kind: 'cat-phu',
    generalVi: 'sống trọng ân nghĩa, hay được ghi nhận công sức và hưởng sự tin yêu từ người quanh mình',
    workVi: 'làm việc tận tâm nên dễ được cấp trên và đồng nghiệp trân trọng, nâng đỡ',
    wealthVi: 'tài chính hưởng phần phúc hậu, giữ chữ tín nên nguồn lợi bền bỉ theo năm tháng',
    loveVi: 'tình nghĩa vợ chồng gắn bó, biết nhớ ơn và nhường nhịn nhau lúc thử thách',
    familyVi: 'gia đình có tình cảm ấm áp, hay giúp nhau vượt qua giai đoạn khó khăn',
    socialVi: 'được quý mến nhờ sự tử tế, có qua có lại rõ ràng trong đối nhân xử thế',
  },
  'Thiên Quý': {
    kind: 'cat-phu',
    generalVi: 'tâm tính rộng rãi, giữ chuẩn mực đạo đức và thường được tin giao trọng trách',
    workVi: 'có uy tín trong tập thể, dễ giữ vai trò làm gương hoặc cầu nối công bằng',
    wealthVi: 'tiền bạc đến từ đường ngay thẳng, chi tiêu phóng khoáng nhưng hợp tình hợp lý',
    loveVi: 'tôn trọng bạn đời, đề cao sự bao dung và chữ tín trong đời sống hôn nhân',
    familyVi: 'hòa khí gia đình dựa trên sự lễ độ, kính trên nhường dưới',
    socialVi: 'gặp nhiều bạn lành, dễ nhận sự nể trọng nhờ cách sống đường hoàng',
  },
  'Tam Thai': {
    kind: 'cat-phu',
    generalVi: 'phong thái điềm đạm, tiến bước tuần tự và coi trọng sự vững vàng hơn phô trương',
    workVi: 'làm việc chắc chắn từng bước, hợp môi trường có thứ bậc và lộ trình rõ ràng',
    wealthVi: 'tích lũy đều đặn, ít mạo hiểm, tài chính tăng trưởng chậm mà chắc',
    loveVi: 'tình cảm ổn định, hướng đến sự gắn bó lâu dài và bình yên trong nếp sống',
    familyVi: 'gia phong đi vào nền nếp, nhà cửa ngăn nắp và giữ được sự ổn định lâu dài',
    socialVi: 'thái độ từ tốn, dễ tạo cảm giác tin cậy khi làm việc cùng lâu năm',
  },
  'Bát Tọa': {
    kind: 'cat-phu',
    generalVi: 'ưa sự chỉn chu, tự trọng và biết giữ vị thế điềm tĩnh trước biến động',
    workVi: 'giỏi ổn định cục diện, đảm nhận việc hậu thuẫn hoặc quản lý trật tự quy trình',
    wealthVi: 'coi trọng sự an toàn tài chính, biết thu xếp để cuộc sống luôn đủ đầy tươm tất',
    loveVi: 'ứng xử chừng mực, muốn xây dựng mái ấm nề nếp và tôn trọng không gian chung',
    familyVi: 'thích không gian gia đình yên ấm, tiện nghi và có tôn ti rõ ràng',
    socialVi: 'giữ phong độ ổn định trong giao tiếp, ít khi bị cuốn theo sự ồn ào nhất thời',
  },
  'Thiên Quan': {
    kind: 'cat-phu',
    generalVi: 'có trách nhiệm với bổn phận, làm việc theo nguyên tắc và dễ giữ chữ tín công vụ',
    workVi: 'hợp các vai trò quản lý quy chuẩn, giám sát chất lượng và công tác hành chính',
    wealthVi: 'thu nhập ổn định gắn với chức trách rõ ràng, tránh các khoản lợi thiếu minh bạch',
    loveVi: 'có trách nhiệm cao với gia đạo, giữ lời hứa và đứng ra lo liệu việc chung',
    familyVi: 'nếp nhà ngay ngắn, đề cao ý thức tự giác và trách nhiệm của từng người',
    socialVi: 'được tin cậy nhờ phong cách nghiêm túc, rõ ràng giữa công và tư',
  },
  'Thiên Phúc': {
    kind: 'cat-phu',
    generalVi: 'tâm tính hiền hòa, biết đủ và dễ gặp may mắn nhẹ nhàng lúc tưởng chừng bế tắc',
    workVi: 'ít ưa bon chen, thường chọn giải pháp ôn hòa giúp tập thể dễ hợp tác',
    wealthVi: 'tài chính tuy không quá vội vã nhưng luôn giữ được độ an tâm và xoay sở kịp lúc',
    loveVi: 'tính tình bao dung, dễ hóa giải căng thẳng nhỏ bằng sự nhường nhịn ấm áp',
    familyVi: 'không khí gia đình ôn hòa, dễ nhận phúc ấm và sự nâng đỡ tự nhiên',
    socialVi: 'giao tiếp nhẹ nhàng, hay gặp người thiện tâm sẵn lòng sẻ chia',
  },
  'Thiên Đức': {
    kind: 'cat-phu',
    generalVi: 'nét sống thiện lương, giữ hòa khí và có khả năng xoa dịu căng thẳng xung quanh',
    workVi: 'hợp vai trò điều hòa, giữ uy tín tập thể và xử lý mâu thuẫn bằng thái độ xây dựng',
    wealthVi: 'tiền bạc đi đôi với sự an tâm, chuộng làm ăn ngay ngắn và bền vững',
    loveVi: 'thiện chí trong đối đãi, biết nghĩ cho cảm nhận của bạn đời trước khi phản ứng',
    familyVi: 'gia đạo dễ giữ nếp hòa thuận, lấy chữ hòa làm trọng',
    socialVi: 'tạo được lòng tin tự nhiên nhờ sự điềm đạm và thái độ không hiếu thắng',
  },
  'Nguyệt Đức': {
    kind: 'cat-phu',
    generalVi: 'phong cách ôn nhu, khéo giữ thể diện cho người khác và giải tỏa áp lực khéo léo',
    workVi: 'dễ hòa nhập đội nhóm, biết cách trình bày mềm mỏng giúp việc chung trôi chảy',
    wealthVi: 'biết thu chi hợp tình, ít khi rơi vào thế căng thẳng vì biết tính đường lui',
    loveVi: 'ứng xử dịu dàng, biết nói lời nâng đỡ tinh thần khi gia đình có việc lo toan',
    familyVi: 'góp phần giữ sự êm ấm, tôn trọng lẫn nhau giữa các thế hệ',
    socialVi: 'dễ kết nối bạn hiền nhờ phong thái lịch sự và giàu thiện cảm',
  },
  'Long Trì': {
    kind: 'cat-phu',
    generalVi: 'tác phong nhã nhặn, có gu thẩm mỹ tinh tế và ưa môi trường sống sạch đẹp',
    workVi: 'có năng khiếu về thiết kế, lễ nghi, văn hóa hoặc chỉnh trang quy chuẩn trình bày',
    wealthVi: 'biết đầu tư cho chất lượng sống và hình ảnh cá nhân một cách chừng mực',
    loveVi: 'trọng sự thanh lịch trong ứng xử và không gian sinh hoạt gọn gàng của hai người',
    familyVi: 'chú trọng nhà cửa tươm tất, thoáng đãng và giàu nét văn hóa gia đình',
    socialVi: 'gây ấn tượng bởi vẻ ngoài chỉn chu và thái độ giao tiếp lịch thiệp',
  },
  'Phượng Các': {
    kind: 'cat-phu',
    generalVi: 'khí chất thanh cao, trọng phẩm giá và có óc quan sát tinh tường về cái đẹp',
    workVi: 'phù hợp công việc đòi hỏi sự tinh xảo, hình ảnh đẹp và tiêu chuẩn cao',
    wealthVi: 'hướng đến thu nhập gắn với giá trị chất lượng, thương hiệu hoặc nghề tinh hoa',
    loveVi: 'mong muốn mối quan hệ tôn trọng lẫn nhau, đề cao sự tinh tế và lịch lãm',
    familyVi: 'nếp sống có gu, chăm chút cho nơi ở khang trang và bầu không khí văn nhã',
    socialVi: 'phong thái tự tin, dễ giao lưu trong giới chuyên môn và người cùng gu thẩm mỹ',
  },
  'Quốc Ấn': {
    kind: 'cat-phu',
    generalVi: 'coi trọng danh dự, pháp lý, con dấu và tính chính danh trong mọi cam kết',
    workVi: 'thuận lợi với giấy tờ, chứng chỉ, vai trò đại diện hoặc ký kết hợp đồng minh bạch',
    wealthVi: 'tài chính gắn với hợp đồng rõ ràng, văn bằng nghề nghiệp hoặc quyền hạn công việc',
    loveVi: 'tình cảm hướng đến sự danh chính ngôn thuận, coi trọng cam kết lâu dài',
    familyVi: 'giữ gìn nề nếp, rõ ràng giấy tờ nhà đất và trách nhiệm trong gia đình',
    socialVi: 'giữ lời hứa và tác phong nghiêm chỉnh, dễ được giao nhiệm vụ đại diện',
  },
  'Đường Phù': {
    kind: 'cat-phu',
    generalVi: 'tác phong nghiêm túc, hợp các công việc gắn với quy hoạch, hồ sơ và nhà cửa',
    workVi: 'thuận xử lý thủ tục hành chính, quy trình nội bộ và quản lý hồ sơ bài bản',
    wealthVi: 'biết tính toán giá trị tài sản hữu hình, đặc biệt liên quan đến cơ sở vật chất',
    loveVi: 'mong muốn sự ổn định rõ ràng về nơi chốn và kế hoạch chung của hai người',
    familyVi: 'chăm lo giấy tờ gia phong, nơi ăn chốn ở chỉnh tề và có trật tự',
    socialVi: 'giữ đúng nguyên tắc hẹn ước, tác phong lịch sự trong môi trường công sở',
  },
  'Thanh Long': {
    kind: 'cat-phu',
    generalVi: 'mang nét hanh thông, tâm thế tươi sáng và khả năng xoay chuyển cơ hội tốt',
    workVi: 'tinh thần khởi phát tốt, dễ đón tin thuận lợi khi bắt đầu dự án mới',
    wealthVi: 'dòng tiền có độ luân chuyển tích cực, dễ nắm bắt thời điểm đầu tư hợp lý',
    loveVi: 'tình cảm có sinh khí, dễ nảy sinh dịp vui và sự hòa hợp tự nhiên',
    familyVi: 'trong nhà có không khí phấn chấn, cởi mở và hướng về điều tích cực',
    socialVi: 'dễ tạo ấn tượng sáng sủa, thu hút cơ hội hợp tác mới mẻ',
  },
  'Giải Thần': {
    kind: 'cat-phu',
    generalVi: 'có khả năng tự tháo gỡ nút thắt, giảm nhẹ vướng mắc và giữ bình tĩnh trước rối ren',
    workVi: 'giỏi gỡ rối hồ sơ, hòa giải khúc mắc trong quy trình hoặc tìm phương án dự phòng',
    wealthVi: 'ít khi bị kẹt lâu ở thế khó nhờ biết chủ động cơ cấu lại khoản chi kịp lúc',
    loveVi: 'biết cách nói chuyện nhẹ nhàng để xoa dịu hiểu lầm giữa hai người',
    familyVi: 'hay đứng ra giảng hòa, giữ cho chuyện lớn hóa nhỏ trong nhà',
    socialVi: 'ứng xử điềm tĩnh giúp hóa giải bất đồng trong quan hệ đối tác',
  },
  'Thiên Giải': {
    kind: 'cat-phu',
    generalVi: 'giúp làm dịu áp lực và chuyển hóa tình huống căng thẳng theo hướng ôn hòa',
    workVi: 'khi việc gặp trắc trở thường sớm tìm được người hoặc giải pháp tháo gỡ',
    wealthVi: 'biết điều chỉnh nhịp chi tiêu để tránh áp lực kéo dài',
    loveVi: 'dễ tìm thấy tiếng nói chung sau những lúc bất đồng quan điểm',
    familyVi: 'có xu hướng tự nhắc mình buông bớt lo âu, giữ sự thanh thản cho gia đạo',
    socialVi: 'giữ hòa khí khi làm việc chung, không đẩy mâu thuẫn đi quá xa',
  },
  'Địa Giải': {
    kind: 'cat-phu',
    generalVi: 'hỗ trợ hóa giải trở ngại thực tế về chỗ ở, công việc và sắp xếp lại trật tự đời sống',
    workVi: 'thực tế trong việc thu dọn vướng mắc hậu cần và ổn định lại kế hoạch làm việc',
    wealthVi: 'biết cắt gọn khoản phát sinh không cần thiết để giữ nền tài chính an toàn',
    loveVi: 'tháo gỡ hiểu lầm bằng hành động chăm lo thiết thực hơn lời nói hoa mỹ',
    familyVi: 'giúp thu xếp chuyện nhà cửa, sinh hoạt thực tế trở nên gọn gàng nhẹ nhàng hơn',
    socialVi: 'dễ giải quyết êm đẹp các vấn đề liên quan đến địa bàn và thủ tục thực tế',
  },
  'Hồng Loan': {
    kind: 'cat-phu',
    generalVi: 'duyên dáng, giàu khiếu thẩm mỹ, thu hút thiện cảm tự nhiên từ người đối diện',
    workVi: 'hợp các lĩnh vực cần giao tiếp tinh tế, hình ảnh đẹp, nghệ thuật hoặc phục vụ khách hàng',
    wealthVi: 'có duyên thu hút tài lộc qua dịch vụ khéo léo, sản phẩm đẹp và quan hệ tốt',
    loveVi: 'duyên tình cảm ấm áp, trân trọng vẻ đẹp tâm hồn và sự chăm chút lẫn nhau',
    familyVi: 'không khí gia đình nhiều nét vui tươi, biết chăm chút hình thức và tình cảm',
    socialVi: 'dễ gây cảm tình ngay từ lần gặp đầu nhờ thái độ tươi tắn, lịch thiệp',
    byPalace: {
      'Phu Thê': 'tăng thêm nét duyên dáng, hòa nhã và sự chăm chút tình cảm trong đời sống vợ chồng',
    },
  },
  'Thiên Hỷ': THIEN_HY_PROFILE,
  'Thiên Hỉ': THIEN_HY_PROFILE,
  'Đào Hoa': {
    kind: 'cat-phu',
    generalVi: 'hoạt bát, giàu sức hút cá nhân, cởi mở và dễ tạo không khí thân thiện',
    workVi: 'có lợi thế trong đối ngoại, bán hàng, nghệ thuật và hoạt động kết nối cộng đồng',
    wealthVi: 'dễ thu hút nguồn lợi từ quan hệ xã giao rộng và sức hấp dẫn nghề nghiệp',
    loveVi: 'giàu cảm xúc lãng mạn, dễ thu hút sự quan tâm nhưng cần giữ rõ sự chung thủy',
    familyVi: 'nếp nhà sôi nổi, cởi mở giao lưu, trọng vẻ đẹp và niềm vui tinh thần',
    socialVi: 'rất có duyên kết bạn, dễ trở thành tâm điểm thiện cảm trong tập thể',
    byPalace: {
      'Phu Thê': 'tình cảm nhiều nét cuốn hút và lãng mạn, hợp giữ sự tin cậy song hành cùng sức hút',
    },
  },
  'Hoa Cái': {
    kind: 'cat-phu',
    generalVi: 'ưa sự lịch lãm, có bản sắc riêng, thích không gian tinh gọn và đôi chút kiêu hãnh',
    workVi: 'có gu thẩm mỹ độc đáo, hợp làm chuyên gia độc lập hoặc định hình phong cách riêng',
    wealthVi: 'ưa chất lượng hơn số lượng, sẵn sàng đầu tư cho hình ảnh và sự tinh tế',
    loveVi: 'tiêu chuẩn chọn bạn đời có nét riêng, tôn trọng sự trang nhã và không gian cá nhân',
    familyVi: 'chăm chút nhà cửa theo phong cách riêng, thích sự gọn đẹp và kín đáo',
    socialVi: 'giữ vẻ ngoài đĩnh đạc, chỉ kết thân sâu với những người đồng điệu về chiều sâu',
  },
  'Thai Phụ': {
    kind: 'cat-phu',
    generalVi: 'ưa sự tôn vinh trang trọng, coi trọng bằng cấp, thành tích và sự công nhận chính thức',
    workVi: 'có động lực hoàn thiện chuyên môn để đạt chứng nhận, giải thưởng hoặc vị trí xứng đáng',
    wealthVi: 'thu nhập thường gắn với uy tín danh hiệu và sự ghi nhận năng lực bài bản',
    loveVi: 'tự hào về bạn đời và muốn hai người cùng giữ hình ảnh đẹp trước gia đình, xã hội',
    familyVi: 'nếp nhà trân trọng truyền thống học hành và thành tựu của các thành viên',
    socialVi: 'coi trọng lễ nghi trong giao tế và dễ gắn với các mối quan hệ có vị thế',
  },
  'Phong Cáo': {
    kind: 'cat-phu',
    generalVi: 'chú trọng danh phận, chứng nhận, quyết định bổ nhiệm và uy tín phát ngôn',
    workVi: 'thuận lợi khi trình hồ sơ thăng tiến, bảo vệ đề án hoặc khẳng định vai trò quản lý',
    wealthVi: 'tài chính đi liền với vị thế nghề nghiệp và các cam kết được ghi nhận rõ ràng',
    loveVi: 'mong muốn mối quan hệ công khai rõ ràng, nhận được sự chúc phúc từ hai bên',
    familyVi: 'gia đình coi trọng chữ tín, lễ nghĩa và thành tích đáng tự hào',
    socialVi: 'giữ hình ảnh chững chạc, thích hợp vai trò điều phối hoặc phát biểu đại diện',
  },
  'Kình Dương': {
    kind: 'sat-bien-dong',
    generalVi: 'tính cách quyết liệt, thẳng thắn, dám làm dám chịu nhưng dễ nóng vội khi gặp cản trở',
    workVi: 'bứt phá mạnh trong việc khó, xử lý sự cố nhanh, song cần tiết chế thái độ cứng rắn',
    wealthVi: 'kiếm tiền bằng sự xông xáo và quyết đoán, tránh đầu tư theo tâm lý hơn thua',
    loveVi: 'thẳng tính và chủ động trong tình cảm, cần học cách lắng nghe mềm mại để giữ hòa khí',
    familyVi: 'không khí trao đổi thẳng thắn, cần bớt lời nói gay gắt để tránh va chạm nhỏ',
    socialVi: 'rõ ràng ranh giới yêu ghét, dễ tạo uy thế nhưng cần khéo léo để bớt đối đầu',
    byPalace: {
      'Phu Thê': 'cá tính mạnh và thẳng thắn trong hôn nhân, cần giữ sự nhường nhịn trước chuyện nhỏ',
      'Quan Lộc': 'rất quyết đoán trong hành động, hợp môi trường cạnh tranh nhưng cần tiết chế nóng nảy',
    },
  },
  'Đà La': {
    kind: 'sat-bien-dong',
    generalVi: 'suy nghĩ kỹ lưỡng đến mức dễ dây dưa, hay cân nhắc lâu và ngại thay đổi đột ngột',
    workVi: 'bền bỉ theo đuổi việc khó, hợp phân tích sâu nhưng dễ bị trì hoãn bởi tâm lý do dự',
    wealthVi: 'giữ tiền kỹ nhưng dễ vướng chậm trễ thu hồi hoặc trăn trở lâu trước quyết định chi',
    loveVi: 'tình cảm sâu sắc nhưng hay giữ suy nghĩ trong lòng, dễ tạo khoảng cách vì ngại nói ra',
    familyVi: 'nếp nghĩ cẩn trọng, hay lo toan âm thầm và đôi lúc khó dứt khoát chuyện cũ',
    socialVi: 'ít bộc lộ hết ý ngay lập tức, cần tránh vướng thị phi ngầm hoặc hiểu lầm kéo dài',
    byPalace: {
      'Phu Thê': 'dễ giữ suy nghĩ trong lòng hoặc kéo dài hiểu lầm nhỏ nếu thiếu trao đổi thẳng thắn',
    },
  },
  'Hỏa Tinh': {
    kind: 'sat-bien-dong',
    generalVi: 'nhịp hành động nhanh, bộc phát mạnh mẽ và dễ thay đổi quyết định theo hứng đột ngột',
    workVi: 'khởi động rất nhanh và giàu nhiệt thành, cần thêm sự kiên nhẫn để đi trọn kế hoạch dài',
    wealthVi: 'thu chi biến động nhanh, hợp kiểm soát các quyết định mua bán hoặc đầu tư vội',
    loveVi: 'cảm xúc mãnh liệt và nồng nhiệt, song dễ bùng tranh cãi nhanh nếu thiếu khoảng lặng',
    familyVi: 'nếp sinh hoạt sôi nổi nhưng đôi khi vội vàng, dễ thiếu kiên nhẫn khi góp ý',
    socialVi: 'nhiệt tình và xông xáo, cần giữ bình tĩnh khi làm việc với người có nhịp chậm hơn',
  },
  'Linh Tinh': {
    kind: 'sat-bien-dong',
    generalVi: 'nhạy bén, phản ứng tinh tế nhưng hay dồn nén suy nghĩ bên trong trước khi bộc lộ',
    workVi: 'giỏi xoay sở trong áp lực và nghĩ ra lối đi riêng, cần cân bằng để không quá căng thẳng',
    wealthVi: 'có toan tính sắc sảo về tiền bạc nhưng đôi khi biến động theo tâm trạng bất chợt',
    loveVi: 'giàu cảm xúc ngầm và nhạy với tiểu tiết, cần chia sẻ nhẹ nhàng thay vì suy diễn một mình',
    familyVi: 'nhạy cảm với không khí trong nhà, hợp trò chuyện cởi mở để giải tỏa băn khoăn',
    socialVi: 'quan sát sâu sắc, ít nói bề ngoài nhưng phản ứng nhanh khi chạm giới hạn riêng',
  },
  'Địa Không': {
    kind: 'sat-bien-dong',
    generalVi: 'tư duy phá cách khác lối mòn, song dễ gặp biến động bất ngờ và hụt nhịp nếu thiếu dự phòng',
    workVi: 'giàu ý tưởng phi truyền thống, nhưng kế hoạch dễ đổi chiều đột ngột nếu thiếu nền thực thi chắc',
    wealthVi: 'biến động bất ngờ và tiềm ẩn rủi ro hao hụt cao nếu ham mạo hiểm mà thiếu kỷ luật giữ vốn gốc',
    loveVi: 'quan điểm tình cảm khác biệt số đông, cần sự bao dung với nhịp thay đổi của hoàn cảnh',
    familyVi: 'nếp sống phóng khoáng ít câu nệ khuôn cũ, nhưng chuyện chỗ ở và kế hoạch gia đình dễ xáo trộn',
    socialVi: 'khó đoán theo khuôn mẫu thông thường, kết nối sâu với người có tư duy rộng mở',
  },
  'Địa Kiếp': {
    kind: 'sat-bien-dong',
    generalVi: 'cá tính mạnh, hay gặp biến động cắt ngang buộc phải giữ kỷ luật bền chí tự đứng dậy',
    workVi: 'có sức xoay chuyển trong hoàn cảnh biến động lớn, song dễ đứt mạch nếu dồn hết lực vào một cửa',
    wealthVi: 'dễ phát sinh hao hụt bất ngờ hoặc hụt vốn gốc nếu chủ quan, đòi hỏi giữ kỷ luật bảo toàn tài sản chặt',
    loveVi: 'tình cảm nhiều thử thách rèn sự thấu hiểu, cần tránh thái độ cực đoan khi bất đồng',
    familyVi: 'cuộc sống chung đòi hỏi đồng lòng chia sẻ và dự phòng khi nơi ở hay hoàn cảnh thay đổi đột ngột',
    socialVi: 'cẩn trọng khi tin người quá sớm, ưu tiên hợp tác minh bạch từng giai đoạn',
  },
  'Thiên Hình': {
    kind: 'sat-bien-dong',
    generalVi: 'nguyên tắc, kỷ luật cao, rành mạch đúng sai và thích hợp công việc đòi hỏi sự chuẩn xác',
    workVi: 'nổi bật về kiểm soát quy trình, kỹ thuật, pháp chế hoặc nghề cần kỷ cương chặt chẽ',
    wealthVi: 'kiếm tiền theo khuôn phép rõ ràng, cực kỳ kỵ sự mập mờ về hợp đồng và thuế phí',
    loveVi: 'ứng xử nghiêm túc nhưng dễ tỏ ra khắt khe, cần thêm sự mềm mỏng trong đời sống riêng',
    familyVi: 'nề nếp gia đình kỷ luật, rõ ràng trách nhiệm nhưng tránh áp đặt quá cứng nhắc',
    socialVi: 'giữ thái độ nghiêm chỉnh, trọng luật lệ và ít chấp nhận sự qua loa',
    byPalace: {
      'Quan Lộc': 'rất hợp công tác kỹ thuật, thẩm định chuẩn mực, phép tắc hành sự và pháp lý',
    },
  },
  'Đẩu Quân': {
    kind: 'sat-bien-dong',
    generalVi: 'tính giữ kẽ, nguyên tắc cao, thích tự mình kiểm soát chuẩn mực và ít dễ dãi',
    workVi: 'tỉ mỉ, giữ kỷ luật công việc tốt và khó hài lòng với kết quả làm vội',
    wealthVi: 'chi tiêu có tính toán chặt chẽ, cân nhắc kỹ trước từng khoản xuất ra',
    loveVi: 'tính giữ kẽ, cầu toàn và khó tính trong việc chọn bạn đời',
    familyVi: 'giữ khoảng riêng tư rõ ràng trong sinh hoạt chung và đòi hỏi sự chỉn chu',
    socialVi: 'kén chọn bạn giao lưu, chỉ mở lòng với số ít người thực sự hợp nguyên tắc',
    byPalace: {
      'Phu Thê': 'tính giữ kẽ, cầu toàn và khó tính trong việc chọn bạn đời',
    },
  },
  'Cô Thần': {
    kind: 'sat-bien-dong',
    generalVi: 'độc lập cao, thích giữ không gian riêng tư và tự giải quyết việc mình hơn là dựa dẫm',
    workVi: 'làm việc độc lập rất hiệu quả, hợp chuyên môn sâu nhưng cần chủ động phối hợp nhóm',
    wealthVi: 'biết tự giữ tiền và phòng xa cho tương lai, ít chia sẻ chuyện tài chính ra ngoài',
    loveVi: 'đôi lúc khép kín cảm xúc, cần mở lòng chia sẻ để bạn đời không thấy khoảng cách',
    familyVi: 'tính tự lập sớm, vẫn có trách nhiệm với gia đình nhưng không quen thổ lộ nhiều',
    socialVi: 'giữ sự chừng mực trong đám đông, chuộng chất lượng mối quan hệ hơn số lượng',
    byPalace: {
      'Phu Thê': 'có nét khép kín và đề cao không gian riêng, cần chủ động trò chuyện để giữ gần gũi',
    },
  },
  'Quả Tú': {
    kind: 'sat-bien-dong',
    generalVi: 'trầm lắng, kín đáo, ưa sự yên tĩnh và có phần dè dặt khi gắn bó lâu dài',
    workVi: 'tập trung tốt ở những phần việc hậu cần, phân tích hoặc nghiên cứu thầm lặng',
    wealthVi: 'quản lý tài sản kín kẽ, thiên về phòng thủ an toàn hơn mở rộng ồn ào',
    loveVi: 'ít thể hiện tình cảm bề ngoài, dễ tạo cảm giác xa cách nếu thiếu sự quan tâm chủ động',
    familyVi: 'thích nếp sống bình lặng, tự thu xếp việc cá nhân gọn gàng ít phiền người khác',
    socialVi: 'giao tiếp từ tốn, ít tham gia hội nhóm đông người nhưng giữ chữ tín bền',
    byPalace: {
      'Phu Thê': 'thiên về sự lặng lẽ và dè dặt, cần chia sẻ thường xuyên hơn để giữ ấm hòa khí',
    },
  },
  'Phá Toái': {
    kind: 'sat-bien-dong',
    generalVi: 'thẳng tính, không ưa lễ nghi rườm rà và dễ thay đổi giữa chừng nếu thấy không hợp lý',
    workVi: 'hay phản biện thẳng vào chỗ bất cập quy trình, dễ đổi nhịp kế hoạch nếu thiếu kiên trì',
    wealthVi: 'dễ phát sinh khoản chi lặt vặt làm phân tán tích lũy nếu không gom gọn từng món',
    loveVi: 'lời nói thẳng thắn đôi lúc thiếu uyển chuyển khiến không khí dễ gợn sóng nhỏ',
    familyVi: 'ít câu nệ hình thức trong nhà, hợp giao ước đơn giản rõ ràng',
    socialVi: 'khó gượng gạo xã giao, dễ làm mất lòng người chuộng lễ nghi nếu nói quá thẳng',
  },
  'Tang Môn': {
    kind: 'sat-bien-dong',
    generalVi: 'hay suy tư sâu xa, lo trước cho nhiều tình huống và dễ mang tâm trạng nặng nề khi áp lực',
    workVi: 'cẩn trọng với rủi ro nên lập kế hoạch dự phòng tốt, song cần tránh lo nghĩ quá mức',
    wealthVi: 'có tâm lý phòng xa, hay bận tâm về sự ổn định lâu dài của nguồn thu',
    loveVi: 'dễ giữ nỗi băn khoăn trong lòng, cần không khí lạc quan và chia sẻ thẳng thắn',
    familyVi: 'giàu lòng trắc ẩn với người thân, hay lo toan chuyện trong nhà một cách lặng lẽ',
    socialVi: 'chân thành nhưng ít bộc lộ sự vô tư, cần mở lòng đón nhận năng lượng tích cực',
  },
  'Bạch Hổ': {
    kind: 'sat-bien-dong',
    generalVi: 'ý chí mạnh mẽ, thẳng thắn, tự lập cao và xử lý việc quyết đoán không ngại va chạm',
    workVi: 'bản lĩnh trước áp lực lớn, hợp vai trò điều hành, kỹ thuật chuyên sâu hoặc giải quyết khủng hoảng',
    wealthVi: 'dám tự đứng ra gây dựng nguồn thu, tránh thái độ quá cứng rắn khi thương lượng',
    loveVi: 'cá tính độc lập và hơi nghiêm nghị, cần giữ nét dịu dàng để đời sống chung nhẹ nhàng hơn',
    familyVi: 'có khí chất trụ cột, sống ngay thẳng nhưng cần bớt căng thẳng trong lời góp ý',
    socialVi: 'tạo cảm giác uy nghiêm và thẳng thắn, hợp đối tác tôn trọng sự sòng phẳng',
  },
  'Thiên Khốc': {
    kind: 'sat-bien-dong',
    generalVi: 'nhạy cảm với tâm trạng, hay trăn trở về kết quả và dễ xúc động trước chuyện trái ý',
    workVi: 'có khả năng cảm nhận sâu và truyền tải cảm xúc tốt trong viết lách, nói chuyện, tư vấn',
    wealthVi: 'hay lo lắng khi dòng tiền chững lại, cần giữ nhịp bình tĩnh để đánh giá khách quan',
    loveVi: 'dễ chạm cảm xúc vì lời nói vô tình, cần đối thoại nhẹ nhàng và rõ ràng',
    familyVi: 'nhạy với bầu không khí gia đình, dễ bận lòng trước những bất đồng nhỏ',
    socialVi: 'giàu đồng cảm với hoàn cảnh người khác, nhưng tránh ôm nỗi lo của người thành của mình',
  },
  'Thiên Hư': {
    kind: 'sat-bien-dong',
    generalVi: 'dễ hụt hẫng tinh thần khi kỳ vọng cao mà kết quả chậm tới, cần neo vào việc thực chất',
    workVi: 'hợp đối chiếu số liệu thực tế thay vì tin vào lời hứa hẹn hay bề ngoài hào nhoáng',
    wealthVi: 'cần rà soát kỹ giá trị thực của cơ hội tài chính để tránh hụt thu ngoài dự kiến',
    loveVi: 'đôi lúc thấy thiếu hụt sự thấu hiểu, cần trao đổi rõ mong muốn thực tế của hai bên',
    familyVi: 'tránh suy nghĩ tiêu cực kéo dài khi việc nhà chưa vào nếp như mong muốn',
    socialVi: 'ưu tiên giao lưu thực chất, không chạy theo danh nghĩa hình thức',
  },
  'Đại Hao': {
    kind: 'sat-bien-dong',
    generalVi: 'thoáng tính, dễ chi khoản lớn cho trải nghiệm hoặc mở rộng quy mô nên dòng tiền vào ra nhanh',
    workVi: 'hợp xoay vòng vốn nhanh, thương mại hoặc đổi mới công cụ, nhưng cần kiểm soát chi phí',
    wealthVi: 'nhắc chú ý các khoản chi lớn lặp lại và quyết định chi tiêu vội làm mỏng tích lũy',
    loveVi: 'hào phóng với người thương, song hai người cần thống nhất ngân sách chung rõ ràng',
    familyVi: 'hay phải lo toan chi phí lớn cho sinh hoạt hoặc cải thiện điều kiện sống gia đình',
    socialVi: 'rộng rãi trong giao tế, dễ chi tiêu cho bạn bè nhưng cần biết điểm dừng hợp lý',
    byPalace: {
      'Tài Bạch': 'dòng tiền luân chuyển nhanh và dễ chi khoản lớn, rất cần kỷ luật giữ quỹ dự phòng',
    },
  },
  'Tiểu Hao': {
    kind: 'sat-bien-dong',
    generalVi: 'hay có nhiều khoản chi nhỏ lẻ phát sinh đều đặn, thích sự linh hoạt và đổi mới',
    workVi: 'linh hoạt xử lý nhiều phần việc nhỏ, cần tránh phân tán sức lực và nguồn lực',
    wealthVi: 'tiền dễ tản qua những món chi vụn vặt hằng ngày nếu không ghi chép kiểm soát',
    loveVi: 'chuộng chăm chút niềm vui nhỏ trong đời sống chung, cần cân đối chi tiêu thực tế',
    familyVi: 'việc nhà hay phát sinh chi phí sửa sang, mua sắm lặt vặt thường xuyên',
    socialVi: 'chiều bạn và hay chi cho các buổi gặp gỡ ngắn, cần giữ chừng mực tài chính',
  },
  'Kiếp Sát': {
    kind: 'sat-bien-dong',
    generalVi: 'phản ứng lanh lẹ, quyết đoán dứt khoát nhưng dễ nóng vội cắt bỏ khi mất kiên nhẫn',
    workVi: 'xử lý tình huống khẩn rất nhanh, cần tránh quyết định đốt cháy giai đoạn',
    wealthVi: 'cần giữ thái độ dè dặt với lời mời đầu tư gấp gáp hoặc giao dịch thiếu thời gian xem xét kỹ',
    loveVi: 'dễ phản ứng nhanh khi tự ái, cần khoảng dừng bình tĩnh trước khi nói lời nặng',
    familyVi: 'khi có việc gấp thường đứng ra giải quyết nhanh, tránh gây áp lực tâm lý cho người thân',
    socialVi: 'tinh ý nhận ra ý đồ đối phương, hợp giữ khoảng cách an toàn với người vội vã',
  },
  'Phục Binh': {
    kind: 'sat-bien-dong',
    generalVi: 'giỏi tính toán chiến lược, nhìn xa nhưng cũng nhắc đề phòng những cạnh tranh ngầm',
    workVi: 'làm việc kín kẽ, hợp hoạch định kế hoạch và rà soát kỹ điều khoản trước khi ký',
    wealthVi: 'cần giữ kín kế hoạch tài chính và đọc kỹ chi tiết hợp đồng để tránh thiệt thòi',
    loveVi: 'giữ sự minh bạch và đối thoại thẳng thắn để tránh nghi ngờ âm thầm làm giảm tin cậy',
    familyVi: 'giải quyết mâu thuẫn bằng sự minh bạch thay vì im lặng tích tụ bực bội',
    socialVi: 'cẩn trọng khi chia sẻ chuyện riêng tư hoặc bí quyết công việc với người mới quen',
  },
  'Lưu Hà': {
    kind: 'sat-bien-dong',
    generalVi: 'ngôn ngữ linh hoạt, ứng biến nhanh nhạy, song dễ lỡ lời hoặc vội vàng khi cảm xúc lên cao',
    workVi: 'khả năng thuyết trình, đàm phán nhanh tốt, cần chuẩn bị kỹ văn bản để tránh sơ suất',
    wealthVi: 'kiếm tiền từ sự nhanh nhạy thông tin, cần rà kỹ điều khoản thanh toán bằng văn bản',
    loveVi: 'lời nói giàu cảm xúc nhưng lúc giận dễ nói nhanh hơn nghĩ, cần biết tiết chế đúng lúc',
    familyVi: 'trong nhà hợp giữ giọng nói ôn tồn, tránh tranh luận vội vàng lúc mệt mỏi',
    socialVi: 'khéo khuấy động câu chuyện, cần chú ý giữ chừng mực để lời nói không bị hiểu sai',
  },
  'Thiên Không': {
    kind: 'sat-bien-dong',
    generalVi: 'sắc sảo, tư duy nhanh nhạy, nhìn thấu bề mặt hình thức nhưng dễ thay đổi mục tiêu',
    workVi: 'sáng tạo ý tưởng mới rất tốt, cần bám sát tính thực thi thay vì bỏ dở giữa chừng',
    wealthVi: 'dễ có ý tưởng làm ăn độc đáo nhưng cần tránh mạo hiểm theo cảm giác chắc thắng',
    loveVi: 'tâm trí bay bổng và lý tưởng hóa, cần trân trọng sự hiện diện giản dị mỗi ngày',
    familyVi: 'ít ràng buộc bởi nếp cũ, cần giữ nhịp gắn kết thực tế với sinh hoạt gia đình',
    socialVi: 'ứng xử khéo léo và thông minh, hợp gắn kết bằng sự chân thành lâu dài',
  },
  'Tuế Phá': {
    kind: 'sat-bien-dong',
    generalVi: 'có tinh thần phản biện, không ngại đi ngược số đông và dễ bày tỏ sự không hài lòng thẳng thắn',
    workVi: 'hợp phát hiện lỗ hổng cũ để cải tổ, song cần trình bày mang tính xây dựng để tránh va chạm',
    wealthVi: 'khó hài lòng với cách làm cũ, dễ thử hướng mới nên cần quản trị rủi ro rõ ràng',
    loveVi: 'hay tranh luận quan điểm, cần phân biệt rõ chuyện công việc với sự nâng niu bạn đời',
    familyVi: 'khác biệt góc nhìn giữa các thế hệ đòi hỏi thái độ lắng nghe ôn hòa hơn',
    socialVi: 'thẳng tính phản bác điều chưa hợp lý, cần chọn cách góp ý mềm để giữ quan hệ',
  },
  'Thiên Riêu': THIEN_RIEU_PROFILE,
  'Thiên Diêu': THIEN_RIEU_PROFILE,
};

// Dedicated authentic Điền Trạch (home/property/family-estate/asset-keeping) auxiliary glosses
// so Điền Trạch NEVER borrows Tài Bạch cashflow/service blurbs.
const DIEN_TRACH_AUX_GLOSS_VI: Readonly<Record<string, string>> = {
  'Hồng Loan': 'chăm chút nhà cửa đẹp đẽ, không gian ở ấm cúng và giữ hòa khí gia trạch',
  'Đào Hoa': 'ưa không gian sống thoáng sáng, có gu thẩm mỹ và bầu không khí trong nhà tươi vui',
  'Thiên Hỷ': 'mang lại không khí sum vầy, nhiều tin vui tụ họp trong mái ấm gia trạch',
  'Thiên Hỉ': 'mang lại không khí sum vầy, nhiều tin vui tụ họp trong mái ấm gia trạch',
  'Nguyệt Đức': 'giữ hòa khí gia trạch êm ấm, thuận chọn chốn an cư yên ổn và láng giềng thiện chí',
  'Thiên Đức': 'nuôi dưỡng nếp nhà hiền hòa, giúp chuyện an cư và giữ gìn cơ ngơi ít vướng rắc rối',
  'Văn Khúc': 'tạo nếp nhà tinh tế, khéo bày trí nơi ở và chăm lo đời sống tinh thần ấm áp',
  'Văn Xương': 'giữ giấy tờ nhà đất minh bạch, nếp nhà coi trọng sách vở, học hành và trật tự',
  'Lộc Tồn': 'giữ chặt nền tài sản cố định, thuận tích góp nhà cửa đất đai bền gốc từng bước',
  'Thiên Mã': 'chỗ ở hay dịch chuyển theo công việc hoặc thuận chọn nhà gần trục giao thông thuận tiện',
  'Tả Phụ': 'việc dựng nhà, sửa sang hay trông coi cơ ngơi dễ có người thân và thợ giỏi phụ giúp',
  'Hữu Bật': 'dễ gặp người đồng hành hoặc người nhà chung tay thu xếp chuyện nhà cửa ổn thỏa',
  'Thiên Khôi': 'thuận chọn vị trí ở khang trang, dễ gặp người chỉ điểm tốt khi mua bán nhà đất',
  'Thiên Việt': 'có duyên nhận sự nâng đỡ thực tế từ gia đình hoặc quý nhân trong việc an cư',
  'Long Trì': 'chăm chút không gian sống thanh nhã, chọn nơi ở sạch đẹp và có nền nếp văn hóa',
  'Phượng Các': 'ưa nhà cửa khang trang, chú trọng kiến trúc tinh tế và môi trường sống yên tĩnh',
  'Hoa Cái': 'giữ nơi ở gọn đẹp có gu riêng, coi trọng sự kín đáo và chất lượng không gian sống',
  'Ân Quang': 'gia trạch ấm áp tình nghĩa, dễ nhận phúc ấm hoặc sự nhường nhịn từ người thân',
  'Thiên Quý': 'nếp nhà trọng lễ nghĩa, giữ gìn cơ ngơi bền nhờ chữ tín và sự tử tế với quanh mình',
  'Quốc Ấn': 'coi trọng sổ đỏ, pháp lý nhà đất rành mạch và quyền sở hữu chính danh lâu dài',
  'Đường Phù': 'thuận việc quy hoạch nơi ăn chốn ở, giữ hồ sơ tài sản cố định ngăn nắp bài bản',
  'Thanh Long': 'mang sinh khí hanh thông cho chốn an cư, thuận dịp chỉnh trang hoặc mở rộng nhà cửa',
  'Tam Thai': 'dựng cơ ngơi từng bước vững chãi, giữ nếp sinh hoạt gia đình nề nếp và tôn ti',
  'Bát Tọa': 'chuộng chốn ở rộng rãi yên ổn, tích lũy tài sản cố định chậm mà chắc tay',
  'Thiên Quan': 'giữ nề nếp gia trạch quy củ, phân rõ trách nhiệm trông coi việc nhà cửa',
  'Thiên Phúc': 'nhà cửa giữ được độ an tâm, khi cần thu xếp chỗ ở thường xoay xở êm thấm',
  'Thai Phụ': 'trân trọng gia phong học thức và giữ gìn thành quả nhà cửa qua nhiều thế hệ',
  'Phong Cáo': 'đề cao giấy tờ sở hữu rõ ràng và niềm tự hào về nề nếp mái ấm gia đình',
  'Giải Thần': 'giúp tháo gỡ êm các vướng mắc nhỏ về sửa sang, thủ tục chỗ ở và giữ hòa khí nhà cửa',
  'Thiên Giải': 'làm dịu bất đồng trong sinh hoạt chung và hóa giải trắc trở nhỏ quanh nơi ở',
  'Địa Giải': 'thuận thu xếp chuyện nhà đất thực tế, chọn vị trí ở yên ổn và gỡ vướng thủ tục điền sản',
  'Kình Dương': 'dễ phát sinh sửa sang gấp gáp, va chạm khi chọn chỗ ở hoặc tranh chấp ranh giới đất cát',
  'Đà La': 'chuyện mua bán, sang tên hoặc sửa chữa nhà cửa dễ chậm tiến độ, dây dưa thủ tục',
  'Hỏa Tinh': 'dễ quyết định đổi chỗ ở hay sửa nhà vội vàng, nhắc chú ý an toàn điện lửa và hòa khí',
  'Linh Tinh': 'hay bận tâm âm thầm về nơi ở và tài sản cố định, dễ sốt ruột muốn thay đổi đột ngột',
  'Địa Không': 'dễ thay đổi chỗ ở bất ngờ hoặc khó giữ tài sản cố định nếu thiếu kế hoạch an cư dài hơi',
  'Địa Kiếp': 'dễ phát sinh hao tổn đột xuất về nhà cửa hay đất cát, cần rà kỹ pháp lý trước khi xuống tiền',
  'Thiên Hình': 'cần giữ giấy tờ sở hữu, hợp đồng mua bán và ranh giới đất đai thật chuẩn xác để tránh kiện tụng',
  'Đẩu Quân': 'kỹ tính trong việc chọn nhà và giữ tài sản cố định, đôi lúc khắt khe với nếp sinh hoạt chung',
  'Cô Thần': 'ưa không gian sống yên tĩnh, có góc riêng tư tách biệt và tự chủ chuyện nhà cửa',
  'Quả Tú': 'chuộng chốn ở kín đáo bình lặng, giữ chặt điền sản theo lối phòng thủ an toàn',
  'Tang Môn': 'hay lo toan chuyện sửa sang nhà cửa hoặc bận lòng về nếp sinh hoạt của người thân trong nhà',
  'Bạch Hổ': 'nhắc giữ giấy tờ nhà đất chặt chẽ, tránh tranh cãi căng thẳng quanh tài sản chung',
  'Đại Hao': 'dễ chi khoản lớn cho xây sửa, nâng cấp nhà cửa hoặc chuyển đổi tài sản cố định',
  'Tiểu Hao': 'nhà cửa hay phát sinh khoản sửa vặt và mua sắm đồ đạc lặt vặt đều đặn',
  'Phá Toái': 'dễ phải sửa lại đồ đạc nhỏ hoặc thay đổi kế hoạch bài trí nơi ở giữa chừng',
  'Kiếp Sát': 'tránh vội chốt giao dịch nhà đất gấp gáp khi chưa kiểm tra kỹ hiện trạng và pháp lý',
  'Phục Binh': 'cần xem kỹ từng điều khoản hợp đồng thuê mua nhà đất để phòng rủi ro ẩn',
  'Thiên Khốc': 'dễ bận tâm về bầu không khí trong nhà, hợp giữ không gian thoáng sáng và trò chuyện ôn hòa',
  'Thiên Hư': 'tránh tin lời hứa hẹn bề ngoài khi xem nhà đất, cần kiểm tra thực tế hiện trạng công trình',
  'Thiên Riêu': 'chuộng trang trí nơi ở giàu cảm xúc, song cần tránh bày biện rườm rà tốn kém',
};

const PALACE_PROFILE_DOMAIN_MAP: Readonly<Record<string, keyof Pick<StarRealLifeProfileVi, 'workVi' | 'wealthVi' | 'loveVi' | 'familyVi' | 'socialVi'>>> = {
  'Quan Lộc': 'workVi',
  'Nô Bộc': 'socialVi',
  'Tài Bạch': 'wealthVi',
  'Điền Trạch': 'familyVi',
  'Phu Thê': 'loveVi',
  'Tử Tức': 'familyVi',
  'Phụ Mẫu': 'familyVi',
  'Huynh Đệ': 'familyVi',
  'Phúc Đức': 'familyVi',
  'Thiên Di': 'socialVi',
  'Mệnh': 'socialVi',
  'Thân': 'socialVi',
};

const SECONDARY_PALACE_PREFIX_VI: Readonly<Record<string, string>> = {
  'Phụ Mẫu': 'trong quan hệ với cha mẹ, bề trên và nề nếp rèn giũa',
  'Huynh Đệ': 'trong gắn kết anh em, bạn đồng lứa và sự san sẻ ngang hàng',
  'Tử Tức': 'trong việc chăm lo lớp sau, con cái hoặc dự án ươm mầm mới',
  'Nô Bộc': 'trong mạng lưới cộng sự, đối tác và bạn bè đồng hành',
};

function normalizeAuxStarKeyVi(starName: string): string {
  const trimmed = starName.trim();
  if (trimmed === 'Tả Phù') return 'Tả Phụ';
  if (trimmed === 'Thiên Hỷ') return 'Thiên Hỉ';
  if (trimmed === 'Thiên Diêu') return 'Thiên Riêu';
  return trimmed;
}

function sanitizeNominalAgeProseVi(text: string, nominalAge?: number): string {
  if (typeof nominalAge === 'number' && Number.isFinite(nominalAge) && nominalAge < 23) {
    return text.replace(/\bbạn đời\b/gi, 'người đồng hành');
  }
  return text;
}

export function describeAuxStarRealLife(
  starName: string,
  palaceName: string,
  nominalAge?: number,
): string | null {
  if (palaceName === 'Tật Ách') return null;
  const trimmed = starName.trim();
  const normKey = normalizeAuxStarKeyVi(trimmed);
  if (palaceName === 'Điền Trạch') {
    const dienGloss = DIEN_TRACH_AUX_GLOSS_VI[trimmed] ?? DIEN_TRACH_AUX_GLOSS_VI[normKey];
    if (dienGloss) return sanitizeNominalAgeProseVi(dienGloss, nominalAge);
  }
  const profile = STAR_REAL_LIFE_PROFILE_VI[trimmed] ?? STAR_REAL_LIFE_PROFILE_VI[normKey];
  if (!profile) return null;
  const exactByPalace = profile.byPalace?.[palaceName];
  if (exactByPalace) return sanitizeNominalAgeProseVi(exactByPalace, nominalAge);
  const domainKey = PALACE_PROFILE_DOMAIN_MAP[palaceName];
  const resolved = domainKey ? profile[domainKey] : profile.generalVi;
  const secondaryCtx = SECONDARY_PALACE_PREFIX_VI[palaceName];
  if (
    secondaryCtx &&
    (palaceName === 'Phụ Mẫu' || palaceName === 'Huynh Đệ' || palaceName === 'Tử Tức' || palaceName === 'Nô Bộc') &&
    !/cha mẹ|bề trên|anh em|đồng lứa|con cái|thế hệ sau|cộng sự|đối tác|bạn bè/i.test(resolved)
  ) {
    return sanitizeNominalAgeProseVi(`${resolved} (${secondaryCtx})`, nominalAge);
  }
  return sanitizeNominalAgeProseVi(resolved, nominalAge);
}

export function translateTuanTrietNaturalVi(
  palace: TopicPalaceInput,
  nominalAge?: number,
): string | null {
  if (palace.palaceName === 'Tật Ách') return null;
  if (!palace.tuanTrung && !palace.trietLo) return null;

  const hasBoth = Boolean(palace.tuanTrung && palace.trietLo);
  if (typeof nominalAge === 'number' && Number.isFinite(nominalAge)) {
    if (nominalAge <= 30) {
      if (hasBoth) {
        return 'Tuần Triệt đồng cung tạo thử thách nhịp đầu trước tuổi 30 rồi dịu dần sang trung vận.';
      }
      if (palace.trietLo) {
        return 'Triệt Lộ tạo bước ngoặt đầu đời trước tuổi 30 rồi dịu dần sang trung vận.';
      }
      return 'Tuần Trung tạo độ lắng trước tuổi 30, đi chắc nhịp thì trung vận thông suốt.';
    }
    if (nominalAge <= 45) {
      if (hasBoth) {
        return 'Tuần Triệt đồng cung nay ở độ trung vận đã dịu nhịp tiền vận, thế cung vững hơn.';
      }
      if (palace.trietLo) {
        return 'Triệt Lộ đã qua nhịp gắt tiền vận, nay sang trung vận dịu dần và ổn định hơn.';
      }
      return 'Tuần Trung đã qua nhịp chậm ban đầu, nay ở trung vận chuyển dần sang thế thông thoáng.';
    }
    if (hasBoth) {
      return 'Tuần Triệt đồng cung qua trung hậu vận đã dịu hẳn độ gắt, thiên về ổn định.';
    }
    if (palace.trietLo) {
      return 'Triệt Lộ qua trung hậu vận đã giảm hẳn độ gắt, mọi việc an ổn vững vàng hơn.';
    }
    return 'Tuần Trung theo năm tháng đã mở thoáng hơn, nhường chỗ cho sự điềm tĩnh chín chắn.';
  }

  if (hasBoth) {
    return 'Tuần Triệt đồng cung tạo nhịp thử thách trước tuổi 30 rồi dịu dần về trung vận.';
  }
  if (palace.trietLo) {
    return 'Triệt Lộ tạo thử thách nhịp đầu trước tuổi 30 rồi dịu dần sang trung vận.';
  }
  return 'Tuần Trung tạo độ lắng trước tuổi 30, kiên nhẫn tích lũy thì trung vận thông suốt.';
}

const BAC_PHAI_CORE_MINOR_KEYS: ReadonlySet<string> = new Set([
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Hóa Lộc',
  'Hóa Quyền',
  'Hóa Khoa',
  'Hóa Kỵ',
]);

function describeSpecialAuxComboVi(residentNames: readonly string[], palaceName: string): string | null {
  const keys = new Set(residentNames.map(normalizeAuxStarKeyVi));
  if (keys.has('Hồng Loan') && keys.has('Lộc Tồn') && keys.has('Văn Khúc')) {
    return 'có duyên ăn nói, biết lo toan tài chính gia đạo';
  }
  if (keys.has('Tả Phụ') && keys.has('Hữu Bật')) {
    return 'dễ gặp người đồng hành đắc lực và san sẻ việc chung';
  }
  if (keys.has('Văn Xương') && keys.has('Văn Khúc')) {
    return 'tư duy sáng rõ, có khiếu diễn đạt và học thuật';
  }
  if (keys.has('Thiên Khôi') && keys.has('Thiên Việt')) {
    return 'thường gặp người nâng đỡ đúng lúc trong bước ngoặt quan trọng';
  }
  if (keys.has('Lộc Tồn') && keys.has('Thiên Mã')) {
    return 'năng động xoay sở, tài lộc gắn với sự dịch chuyển và mở rộng';
  }
  if (keys.has('Long Trì') && keys.has('Phượng Các')) {
    return 'tác phong chỉn chu, trọng nề nếp và thẩm mỹ';
  }
  if (keys.has('Tam Thai') && keys.has('Bát Tọa')) {
    return 'làm việc điềm đạm, từng bước vững chắc và có trước sau';
  }
  if (keys.has('Ân Quang') && keys.has('Thiên Quý')) {
    return 'sống trọng tình nghĩa, dễ nhận sự tin cậy và nâng đỡ';
  }
  if (keys.has('Quốc Ấn') && keys.has('Đường Phù')) {
    return 'coi trọng giấy tờ, quy chuẩn và vị thế rõ ràng';
  }
  if (keys.has('Đào Hoa') && keys.has('Hồng Loan')) {
    return palaceName === 'Phu Thê'
      ? 'tình cảm ấm áp, giàu sức hút và biết chăm chút hòa khí gia đạo'
      : 'duyên giao tiếp cuốn hút, dễ tạo thiện cảm tự nhiên';
  }
  if (keys.has('Cô Thần') && keys.has('Quả Tú')) {
    return 'đề cao sự độc lập, thích khoảng lặng riêng hơn sự ồn ào';
  }
  if (keys.has('Đại Hao') && keys.has('Tiểu Hao')) {
    return 'dòng tiền luân chuyển nhanh, hợp hoạch định khoản chi có kế hoạch';
  }
  return null;
}

const RESIDENT_EXTRA_PROFILE_VI: Readonly<Record<string, string>> = {
  'Hóa Lộc': 'dễ đón cơ hội hanh thông về tài lộc và sự thuận lợi trong giao tiếp',
  'Hóa Quyền': 'tính chủ động cao, dễ nắm vai trò quyết định và tạo uy tín thực tế',
  'Hóa Khoa': 'coi trọng tri thức, uy tín học thuật và cách giải quyết ôn hòa',
  'Hóa Kỵ': 'suy nghĩ sâu sắc và kỹ tính, cần tránh tự tạo áp lực hay hiểu lầm nhỏ',
  'Thái Tuế': 'thẳng thắn, coi trọng lẽ phải, công danh và chữ tín rõ ràng',
  'Thiên Quan': 'trách nhiệm cao và làm việc có quy củ',
  'Tràng Sinh': 'nền sức bền ổn định và khả năng phát triển lâu bền',
  'Trường Sinh': 'nền sức bền ổn định và khả năng phát triển lâu bền',
  'Đế Vượng': 'khí thế vững vàng, tự tin và giàu động lực vươn lên',
};

function selectResidentAuxStars(
  palace: TopicPalaceInput,
  silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh',
): string[] {
  const uniqueNames: string[] = [];
  const seenKeys = new Set<string>();
  for (const s of palace.minorStars) {
    const raw = s.name.trim();
    if (!raw) continue;
    const key = normalizeAuxStarKeyVi(raw);
    if (seenKeys.has(key)) continue;
    if (silo === 'bac-phai-phi-tinh') {
      if (!BAC_PHAI_CORE_MINOR_KEYS.has(key)) continue;
    }
    seenKeys.add(key);
    uniqueNames.push(raw);
  }

  if (silo === 'bac-phai-phi-tinh') {
    return uniqueNames.slice(0, 4);
  }

  const catStarsRaw = uniqueNames.filter((n) => CAT_PHU_TINH_105_SET.has(n));
  const satStars = uniqueNames.filter((n) => SAT_BIEN_DONG_105_SET.has(n));
  const extraStars = uniqueNames.filter(
    (n) => !CAT_PHU_TINH_105_SET.has(n) && !SAT_BIEN_DONG_105_SET.has(n) && Boolean(RESIDENT_EXTRA_PROFILE_VI[n]),
  );

  // Prioritize preserving Hồng Loan + Lộc Tồn + Văn Khúc or other canonical pairs when > 3 Cát stars coexist
  const catPriorityOrder = ['Hồng Loan', 'Lộc Tồn', 'Văn Khúc', 'Tả Phụ', 'Tả Phù', 'Hữu Bật', 'Văn Xương'];
  const catStars = [...catStarsRaw].sort((a, b) => {
    const ia = catPriorityOrder.indexOf(a);
    const ib = catPriorityOrder.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return 0;
  });

  const selected: string[] = [];
  for (const s of catStars.slice(0, 3)) selected.push(s);
  const satLimit = selected.length >= 3 ? 1 : 2;
  for (const s of satStars.slice(0, satLimit)) {
    if (selected.length < 4) selected.push(s);
  }
  if (selected.length < 3) {
    for (const s of catStars.slice(3)) {
      if (selected.length < 4) selected.push(s);
    }
  }
  if (selected.length < 2) {
    for (const s of extraStars) {
      if (selected.length < 3) selected.push(s);
    }
  }
  return selected;
}

function formatTraitPhraseVi(desc: string): string {
  const lowered = lowerFirstVi(desc.trim());
  return /^(?:tính|nét|sự|có|tâm|khí|gu|duyên|dòng|lối|nếp)\b/i.test(lowered)
    ? lowered
    : `nét ${lowered}`;
}

function shortenClauseVi(desc: string): string {
  const commaIdx = desc.indexOf(',');
  return lowerFirstVi(commaIdx > 8 ? desc.slice(0, commaIdx).trim() : desc.trim());
}

export interface PalaceAuxSynthesisOptions {
  readonly compact?: boolean | undefined;
  readonly nominalAge?: number | undefined;
}

export function buildPalaceAuxSynthesisSentence(
  palace: TopicPalaceInput,
  _allPalaces: readonly TopicPalaceInput[] = [],
  silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' = 'nam-phai',
  compactOrOptions: boolean | PalaceAuxSynthesisOptions = false,
): string {
  if (palace.palaceName === 'Tật Ách') return '';

  const compact = typeof compactOrOptions === 'boolean' ? compactOrOptions : Boolean(compactOrOptions.compact);
  const nominalAge = typeof compactOrOptions === 'boolean' ? undefined : compactOrOptions.nominalAge;

  const chosen = selectResidentAuxStars(palace, silo);
  if (chosen.length === 0) return '';

  const comboPhrase = describeSpecialAuxComboVi(chosen, palace.palaceName);
  const pureCatNames = chosen.filter((n) => CAT_PHU_TINH_105_SET.has(n) && n !== 'Đào Hoa');
  const satAndDamNames = chosen.filter((n) => SAT_BIEN_DONG_105_SET.has(n) || n === 'Đào Hoa');
  const satOnlyNames = chosen.filter((n) => SAT_BIEN_DONG_105_SET.has(n));

  if (silo === 'bac-phai-phi-tinh') {
    const firstStar = chosen[0]!;
    const firstDesc = lowerFirstVi(
      describeAuxStarRealLife(firstStar, palace.palaceName, nominalAge) ??
        RESIDENT_EXTRA_PROFILE_VI[firstStar] ??
        'tăng nét hỗ trợ thực tế cho mạch vận hành',
    );
    if (comboPhrase) {
      return sanitizeNominalAgeProseVi(`Phụ tinh cốt lõi ${chosen.join(', ')} hội tụ, cho thấy ${lowerFirstVi(comboPhrase)}.`, nominalAge);
    }
    return sanitizeNominalAgeProseVi(`Sự hiện diện của ${chosen.join(', ')} cho thấy ${firstDesc}.`, nominalAge);
  }

  // Strictly separate Cát/Phụ tinh from Sát/Cô/Dâm tinh — NEVER pin a positive gloss onto Sát/Cô/Dâm stars!
  if (pureCatNames.length > 0 && satAndDamNames.length > 0) {
    const firstCat = pureCatNames[0]!;
    const firstSat = satOnlyNames[0] ?? satAndDamNames[0]!;
    const catCombo = describeSpecialAuxComboVi(pureCatNames, palace.palaceName);
    const rawCatDesc =
      catCombo ??
      describeAuxStarRealLife(firstCat, palace.palaceName, nominalAge) ??
      RESIDENT_EXTRA_PROFILE_VI[firstCat] ??
      'tạo điểm tựa thuận lợi trong ứng xử hằng ngày';
    const rawSatDesc =
      describeAuxStarRealLife(firstSat, palace.palaceName, nominalAge) ??
      'dễ phát sinh trắc trở và đòi hỏi giữ chừng mực rõ ràng';
    const catDesc = compact ? shortenClauseVi(rawCatDesc) : lowerFirstVi(rawCatDesc);
    const satDesc = compact ? shortenClauseVi(rawSatDesc) : lowerFirstVi(rawSatDesc);
    return sanitizeNominalAgeProseVi(
      `${pureCatNames.join(', ')} giúp ${catDesc}; còn ${satAndDamNames.join(', ')} khiến ${satDesc}.`,
      nominalAge,
    );
  }

  const primaryStar = (satAndDamNames.length > 0 ? satOnlyNames[0] ?? satAndDamNames[0] : pureCatNames[0] ?? chosen[0])!;
  const primaryDescRaw =
    describeAuxStarRealLife(primaryStar, palace.palaceName, nominalAge) ??
    RESIDENT_EXTRA_PROFILE_VI[primaryStar] ??
    'gợi thêm sắc nét riêng trong đời sống hằng ngày';
  const primaryDesc = compact ? shortenClauseVi(primaryDescRaw) : lowerFirstVi(primaryDescRaw);

  if (comboPhrase && satOnlyNames.length === 0) {
    const label = satAndDamNames.length > 0 ? 'Các sao' : 'Cát phụ tinh';
    return sanitizeNominalAgeProseVi(`${label} ${chosen.join(', ')} đồng hành, cho thấy ${lowerFirstVi(comboPhrase)}.`, nominalAge);
  }

  if (pureCatNames.length > 0) {
    const label = pureCatNames.length === 1 ? 'Cát tinh' : 'Cát phụ tinh';
    return sanitizeNominalAgeProseVi(`${label} ${pureCatNames.join(', ')} trợ lực tại đây, nổi bật ${formatTraitPhraseVi(primaryDesc)}.`, nominalAge);
  }

  if (satAndDamNames.length > 0) {
    const label = satOnlyNames.length > 0
      ? (satAndDamNames.length === 1 ? 'Sao biến động' : 'Các sao biến động')
      : 'Sao duyên cảm';
    return sanitizeNominalAgeProseVi(`${label} ${satAndDamNames.join(', ')} hiện diện tại đây, biểu hiện ${formatTraitPhraseVi(primaryDesc)}.`, nominalAge);
  }

  return sanitizeNominalAgeProseVi(`Các sao đi cùng như ${chosen.join(', ')} gợi thêm ${formatTraitPhraseVi(primaryDesc)}.`, nominalAge);
}

const ASCII_BRIGHTNESS_FALLBACK: Readonly<Record<string, string>> = {
  mieu: 'Miếu',
  vuong: 'Vượng',
  dac: 'Đắc địa',
  binh: 'Bình hòa',
  ham: 'Hãm địa',
  bat: 'Bất đắc địa',
  loi: 'Lợi địa',
};

function formatMajorStarForSilo(
  star: TopicStarInput,
  silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh',
): string {
  const starName = star.name.trim();
  if (silo === 'bac-phai-phi-tinh') return starName;
  const rawBrightness = (star as { brightness?: string | null }).brightness;
  if (!rawBrightness) return starName;
  const asciiMapped = ASCII_BRIGHTNESS_FALLBACK[rawBrightness.trim().toLowerCase()];
  const rawFormatted = asciiMapped ?? formatBrightnessVi(rawBrightness as Parameters<typeof formatBrightnessVi>[0]);
  if (!rawFormatted || rawFormatted.includes('/')) return starName;
  const formatted =
    silo === 'toan-thu' && (rawFormatted === 'Lợi địa' || rawFormatted === 'Lợi')
      ? 'Bình'
      : rawFormatted;
  if (
    silo === 'toan-thu' &&
    formatted === 'Miếu' &&
    (starName === 'Địa Không' || starName === 'Địa Kiếp' || starName === 'Lộc Tồn')
  ) {
    return starName;
  }
  return `${starName} (${formatted})`;
}

const MAJOR_STAR_REAL_LIFE_NUDGE: Readonly<Record<string, string>> = {
  'Tử Vi': 'mang khí chất điềm đạm, có năng lực tổ chức và giữ vai trò trụ cột',
  'Thiên Cơ': 'biểu hiện tư duy linh hoạt, nhanh nhạy nắm bắt chi tiết và dễ xoay chuyển',
  'Thái Dương': 'tạo sắc thái quang minh, nhiệt tâm gánh vác và thích sự rõ ràng công khai',
  'Vũ Khúc': 'nhấn mạnh tính thực tế, quyết đoán và kỷ luật trong hành động lẫn tài chính',
  'Thiên Đồng': 'mang nhịp điều hòa, ưa sự nhẹ nhàng và khả năng thích nghi tự nhiên',
  'Liêm Trinh': 'tạo nét nguyên tắc, nhiệt thành và ý thức giữ ranh giới danh dự rõ ràng',
  'Thiên Phủ': 'biểu hiện sự vững vàng, cẩn trọng và khả năng tích lũy nền tảng chắc chắn',
  'Thái Âm': 'mang nét tinh tế, chu đáo, giàu cảm nhận và biết thu xếp bền bỉ',
  'Tham Lang': 'khơi mở sự tháo vát, quảng giao và đa dạng mối quan tâm trong đời sống',
  'Cự Môn': 'đề cao năng lực phân tích, diễn đạt rõ ràng và xem xét kỹ lưỡng',
  'Thiên Tướng': 'tạo phong thái đàng hoàng, trọng chữ tín và tinh thần giúp đỡ người quanh mình',
  'Thiên Lương': 'biểu hiện sự điềm tĩnh, nguyên tắc chín chắn và tinh thần nâng đỡ ôn hòa',
  'Thất Sát': 'nhấn mạnh bản lĩnh quyết liệt, tự lập mạnh mẽ và khả năng xông pha việc khó',
  'Phá Quân': 'mang động lực đổi mới, dám tháo gỡ lối cũ để mở hướng đi mới mẻ',
};

const PALACE_EVERYDAY_CLOSING_VI: Readonly<Record<string, string>> = {
  'Mệnh': 'Tổng thể cho thấy cách tự lập, nếp nghĩ và phong thái ứng xử hằng ngày khá rõ nét.',
  'Phụ Mẫu': 'Mạch ảnh hưởng phản ánh cách đối thoại, sự nâng đỡ và khoảng giao thoa giữa hai thế hệ trong nhà.',
  'Phúc Đức': 'Đời sống tinh thần và nếp gia phong đóng vai trò chỗ dựa giúp giữ nhịp bình ổn lâu dài.',
  'Điền Trạch': 'Chuyện nơi ăn chốn ở và tích lũy tài sản bền vững hợp đi theo từng bước thực tế.',
  'Quan Lộc': 'Nhịp công việc phát triển rõ nhất khi giữ đúng sở trường chuyên môn và sự kiên trì.',
  'Nô Bộc': 'Mạng lưới cộng sự và bạn bè phản ánh rõ cách chia sẻ lợi ích cùng nguyên tắc đồng hành.',
  'Thiên Di': 'Việc mở rộng giao lưu bên ngoài và thích nghi môi trường mới giữ vai trò khơi mở cơ hội.',
  'Tài Bạch': 'Cách tạo nguồn thu và giữ dòng tiền đòi hỏi sự cân bằng giữa chủ động kiếm và kỷ luật giữ.',
  'Tử Tức': 'Sự gắn kết và cách truyền đạt nề nếp với lớp trẻ đề cao thái độ kiên nhẫn lắng nghe.',
  'Phu Thê': 'Chuyện gắn bó đôi lứa bền vững nhất khi hai người giữ được sự tôn trọng và chia sẻ nhịp sống.',
  'Huynh Đệ': 'Mối gắn kết anh chị em và bạn đồng lứa đề cao sự rành mạch và nâng đỡ đúng lúc.',
  'Thân': 'Sắc thái an thân phản ánh xu hướng lựa chọn môi trường sống và công việc ở chặng trưởng thành.',
};

function trimToMaxWordsCleanly(text: string, maxWords?: number): string {
  if (!maxWords || maxWords <= 0) return text;
  const words = text.trim().split(/\s+/);
  if (words.length <= maxWords) return text.trim();

  const sentences = text.split(/(?<=[.!?])\s+/).filter(Boolean);
  if (sentences.length > 1) {
    let acc = sentences[0]!;
    for (let i = 1; i < sentences.length; i++) {
      const candidate = `${acc} ${sentences[i]!}`;
      if (candidate.split(/\s+/).length <= maxWords) {
        acc = candidate;
      } else {
        break;
      }
    }
    if (acc.split(/\s+/).length <= maxWords) return acc;
  }

  const sliced = words.slice(0, maxWords).join(' ').replace(/[,;:\s]+$/, '');
  return /[.!?]$/.test(sliced) ? sliced : `${sliced}.`;
}

export interface ThayBoiPalaceSummaryOptions {
  readonly silo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' | undefined;
  readonly nominalAge?: number | undefined;
  readonly maxWords?: number | undefined;
}

export function buildThayBoiPalaceSummaryVi(
  palace: TopicPalaceInput,
  allPalaces: readonly TopicPalaceInput[] = [],
  options: ThayBoiPalaceSummaryOptions = {},
): string {
  if (palace.palaceName === 'Tật Ách') {
    const cultural = describeHealthCulturalFacts(palace);
    return (
      cultural ??
      `Tại cung Tật Ách đóng ở chi ${palace.branchVi}, phần luận giải giữ tinh thần an dưỡng điều độ theo nếp sống hài hòa.`
    );
  }

  const silo = options.silo ?? 'nam-phai';
  const hasMajor = palace.majorStars.length > 0;
  const hasBorrowed = palace.borrowedMajorStars.length > 0;
  let auxSentence = buildPalaceAuxSynthesisSentence(palace, allPalaces, silo, {
    nominalAge: options.nominalAge,
  });
  const tuanTrietSentence =
    silo === 'bac-phai-phi-tinh' ? null : translateTuanTrietNaturalVi(palace, options.nominalAge);
  const compactOpening = Boolean(auxSentence && tuanTrietSentence);

  let openingSentence: string;
  if (hasMajor) {
    const majorLabels = palace.majorStars.map((s) => formatMajorStarForSilo(s, silo));
    const leadTrait = MAJOR_STAR_REAL_LIFE_NUDGE[palace.majorStars[0]!.name.trim()];
    openingSentence =
      compactOpening
        ? `Tại cung ${palace.palaceName} đóng ở chi ${palace.branchVi} có ${majorLabels.join(', ')} tọa thủ.`
        : leadTrait
          ? `Tại cung ${palace.palaceName} đóng ở chi ${palace.branchVi} có ${majorLabels.join(', ')} tọa thủ, ${leadTrait}.`
          : `Tại cung ${palace.palaceName} đóng ở chi ${palace.branchVi} có ${majorLabels.join(', ')} tọa thủ, tạo trục vận hành chính cho phương diện này.`;
  } else if (hasBorrowed) {
    const borrowedLabels = palace.borrowedMajorStars.map((s) => formatMajorStarForSilo(s, silo));
    const leadTrait = MAJOR_STAR_REAL_LIFE_NUDGE[palace.borrowedMajorStars[0]!.name.trim()];
    if (silo === 'bac-phai-phi-tinh') {
      openingSentence = compactOpening
        ? `Tại cung ${palace.palaceName} đóng ở chi ${palace.branchVi}, xét ${borrowedLabels.join(', ')} đối cung xung chiếu.`
        : leadTrait
          ? `Tại cung ${palace.palaceName} đóng ở chi ${palace.branchVi} không có chính tinh tọa thủ, lấy ${borrowedLabels.join(', ')} từ đối cung xung chiếu làm trục chính, ${leadTrait}.`
          : `Tại cung ${palace.palaceName} đóng ở chi ${palace.branchVi} không có chính tinh tọa thủ, cần xét ${borrowedLabels.join(', ')} từ đối cung xung chiếu làm điểm tựa.`;
    } else {
      openingSentence = compactOpening
        ? `Tại cung ${palace.palaceName} đóng ở chi ${palace.branchVi} vô chính diệu, mượn chiếu ${borrowedLabels.join(', ')}.`
        : leadTrait
          ? `Tại cung ${palace.palaceName} đóng ở chi ${palace.branchVi} ở thế vô chính diệu, mượn chiếu ${borrowedLabels.join(', ')} từ đối cung, ${leadTrait}.`
          : `Tại cung ${palace.palaceName} đóng ở chi ${palace.branchVi} ở thế vô chính diệu, mượn chiếu ${borrowedLabels.join(', ')} từ đối cung để tạo điểm tựa vận trình.`;
    }
  } else if (silo === 'bac-phai-phi-tinh') {
    openingSentence = compactOpening
      ? `Tại cung ${palace.palaceName} đóng ở chi ${palace.branchVi} không có chính tinh trực tọa.`
      : `Tại cung ${palace.palaceName} đóng ở chi ${palace.branchVi} không có chính tinh trực tọa, nhịp vận hành của cung uyển chuyển theo tương tác toàn bàn.`;
  } else {
    openingSentence = compactOpening
      ? `Tại cung ${palace.palaceName} đóng ở chi ${palace.branchVi} ở thế vô chính diệu.`
      : `Tại cung ${palace.palaceName} đóng ở chi ${palace.branchVi} ở thế vô chính diệu, sắc thái của cung mang nét linh hoạt và dễ thích ứng với hoàn cảnh.`;
  }

  if (options.maxWords && auxSentence && tuanTrietSentence) {
    const preWordCount = `${openingSentence} ${auxSentence} ${tuanTrietSentence}`.trim().split(/\s+/).length;
    if (preWordCount > options.maxWords) {
      auxSentence = buildPalaceAuxSynthesisSentence(palace, allPalaces, silo, {
        compact: true,
        nominalAge: options.nominalAge,
      });
    }
  }

  const parts: string[] = [openingSentence];
  if (auxSentence) parts.push(auxSentence);
  if (tuanTrietSentence) parts.push(tuanTrietSentence);

  const currentWords = parts.join(' ').trim().split(/\s+/).length;
  if (currentWords < 42 && (!options.maxWords || options.maxWords >= currentWords + 12)) {
    const closing = PALACE_EVERYDAY_CLOSING_VI[palace.palaceName];
    if (closing) parts.push(closing);
  }

  const combined = sanitizeNominalAgeProseVi(parts.join(' ').replace(/\s+/g, ' ').trim(), options.nominalAge);
  return trimToMaxWordsCleanly(combined, options.maxWords);
}

export type AuxiliaryRuleDataEntry = (typeof AUXILIARY_RULES_DATA)[number];

function collectStarsForAuxScope(
  palace: TopicPalaceInput,
  allPalaces: readonly TopicPalaceInput[],
  scope: 'local' | 'tam_hop' | 'tam_phuong',
): Set<string> {
  const result = new Set<string>();
  const addPalaceStars = (p: TopicPalaceInput | undefined): void => {
    if (!p) return;
    for (const s of p.majorStars) result.add(normalizeAuxStarKeyVi(s.name));
    for (const s of p.minorStars) result.add(normalizeAuxStarKeyVi(s.name));
  };

  addPalaceStars(palace);
  if (scope === 'local' || allPalaces.length === 0) return result;

  const byBranch = new Map<number, TopicPalaceInput>();
  for (const p of allPalaces) byBranch.set(p.branchIndex, p);

  const norm = (idx: number): number => ((idx % 12) + 12) % 12;
  addPalaceStars(byBranch.get(norm(palace.branchIndex + 4)));
  addPalaceStars(byBranch.get(norm(palace.branchIndex + 8)));

  if (scope === 'tam_phuong') {
    addPalaceStars(byBranch.get(norm(palace.branchIndex + 6)));
  }
  return result;
}

export function matchAuxiliaryRulesForPalace(
  palace: TopicPalaceInput,
  allPalaces: readonly TopicPalaceInput[] = [],
): AuxiliaryRuleDataEntry[] {
  if (palace.palaceName === 'Tật Ách') return [];

  const matched: AuxiliaryRuleDataEntry[] = [];
  const scopeCache = new Map<'local' | 'tam_hop' | 'tam_phuong', Set<string>>();

  for (const rule of AUXILIARY_RULES_DATA) {
    if (rule.palace !== palace.palaceName) continue;
    const reqBranches = (rule as { branches?: readonly number[] }).branches;
    if (reqBranches && !reqBranches.includes(palace.branchIndex)) continue;
    const rawScope = (rule as { scope?: 'tam_hop' | 'tam_phuong' }).scope;
    const scope: 'local' | 'tam_hop' | 'tam_phuong' = rawScope ?? 'local';
    let available = scopeCache.get(scope);
    if (!available) {
      available = collectStarsForAuxScope(palace, allPalaces, scope);
      scopeCache.set(scope, available);
    }
    const allStarsPresent = rule.stars.every((reqStar) =>
      available!.has(normalizeAuxStarKeyVi(reqStar)),
    );
    if (allStarsPresent) {
      matched.push(rule);
    }
  }
  return matched;
}
