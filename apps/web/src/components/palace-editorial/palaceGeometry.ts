import type React from 'react';
import { getStarElement } from '../../lib/starMetadata';
import type { ActiveSiloMode } from '../../lib/urlState';
import type {
  FiveElementVi,
  WebExpertClassicalPalaceProfile,
  WebExpertPalaceScore,
  WebPalaceViewModel,
} from '../../types/viewModels';

export type BoardViewMode = 'overview' | 'full-grid' | 'cards';

// Grid cell placement [col 1..4, row 1..4] for each Earthly Branch 0..11
export const GRID_POS_BY_BRANCH: readonly [number, number][] = [
  [3, 4], // 0 Tý
  [2, 4], // 1 Sửu
  [1, 4], // 2 Dần
  [1, 3], // 3 Mão
  [1, 2], // 4 Thìn
  [1, 1], // 5 Tỵ
  [2, 1], // 6 Ngọ
  [3, 1], // 7 Mùi
  [4, 1], // 8 Thân
  [4, 2], // 9 Dậu
  [4, 3], // 10 Tuất
  [4, 4], // 11 Hợi
] as const;

export const CANONICAL_MOBILE_GRID_WIDTH = 760;
export const MOBILE_MIN_GRID_WIDTH = 680;

// Lục Hợp / Nhị Hợp pairs (Tý↔Sửu, Dần↔Hợi, Mão↔Tuất, Thìn↔Dậu, Tỵ↔Thân, Ngọ↔Mùi)
export const NHI_HOP_BY_BRANCH = [1, 0, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2] as const;

export const ORDERED_GRID_BRANCHES = [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11] as const;
export const FIVE_ELEMENTS_LIST: readonly FiveElementVi[] = ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ'];

const TUAN_TRIET_VARIANTS: ReadonlySet<string> = new Set([
  'tuần',
  'tuần trung',
  'tuần không',
  'triệt',
  'triệt lộ',
  'triệt không',
  'tuần · triệt',
  'tuần triệt',
]);

const CORE_OVERVIEW_AUX_STARS: ReadonlySet<string> = new Set([
  // Lục Cát (supports both Tả Phụ and Tả Phù classical orthography)
  'tả phù',
  'tả phụ',
  'hữu bật',
  'văn xương',
  'văn khúc',
  'thiên khôi',
  'thiên việt',
  // Lục Sát (supports both Hỏa and Hoả tone placement)
  'kình dương',
  'đà la',
  'hỏa tinh',
  'hoả tinh',
  'linh tinh',
  'địa không',
  'địa kiếp',
  // Key classical auxiliaries
  'lộc tồn',
  'thiên mã',
  'đào hoa',
  'hồng loan',
  'cô thần',
  'quả tú',
]);

export function normalizeStarLabel(label: string): string {
  return label.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
}

export function isTuanTrietVariant(label: string): boolean {
  return TUAN_TRIET_VARIANTS.has(normalizeStarLabel(label));
}

export function isCoreOverviewAuxStar(label: string): boolean {
  return CORE_OVERVIEW_AUX_STARS.has(normalizeStarLabel(label));
}

export function formatThienBanSiloLabel(label: string): string {
  return label
    .normalize('NFC')
    .replace(/\bT[uư]\s+Vi\b/gi, 'Tử Vi')
    .replace(/\bLa\s+So\b/gi, 'Lá Số')
    .replace(/\bNam\s+Phai\b/gi, 'Nam Phái')
    .replace(/\bViet\s+Nam\b/gi, 'Việt Nam')
    .replace(/\bToan\s+Thu\b/gi, 'Toàn Thư')
    .replace(/\bBac\s+Phai\b/gi, 'Bắc Phái')
    .toLocaleUpperCase('vi-VN');
}

export function resolveStarElement(
  starName: string,
  branchIndex: number,
  explicit?: FiveElementVi,
): FiveElementVi {
  if (explicit) return explicit;
  const normalized = starName.replace(/^(Lưu\s+|L\.)/i, '').trim();
  return getStarElement(normalized, branchIndex);
}

export function getTierBarColor(tierVi: WebExpertPalaceScore['tierVi']): string {
  switch (tierVi) {
    case 'Đại Cát':
      return 'var(--jade-ink)';
    case 'Thuận Lợi':
      return 'var(--elem-thuy)';
    case 'Trung Hòa':
      return 'var(--elem-kim)';
    case 'Cần Lưu Tâm':
      return 'var(--astral-gold)';
    case 'Báo Động':
      return 'var(--vermilion-anchor)';
  }
}

export interface ResolvedClassicalPalaceProfile extends WebExpertClassicalPalaceProfile {
  tierLabelVi: string;
  annualPulseVi: string;
  stageNoteVi: string | null;
}

const HEAVY_CLASSICAL_PRESSURE_STARS: ReadonlySet<string> = new Set([
  'kình dương',
  'đà la',
  'hỏa tinh',
  'hoả tinh',
  'linh tinh',
  'địa không',
  'địa kiếp',
  'hóa kỵ',
  'hoá kỵ',
]);

function dedupeStarLabels(labels: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of labels) {
    const clean = raw.normalize('NFC').trim();
    if (!clean) continue;
    const key = normalizeStarLabel(clean);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

export function formatClassicalTierLabel(
  tierVi: WebExpertPalaceScore['tierVi'],
  overrideLabel?: string | null,
): string {
  const custom = overrideLabel?.trim();
  if (custom) return custom === 'Báo Động' ? 'Có Thử Thách' : custom;
  if (tierVi === 'Báo Động') return 'Có Thử Thách';
  return tierVi;
}

export function deriveAnnualPulseVi(
  annualDelta?: number | null,
  overridePulse?: string | null,
): string {
  const custom = overridePulse?.trim();
  if (custom) return custom;
  const delta = annualDelta ?? 0;
  if (delta >= 5) return 'Vượng khí';
  if (delta >= 1) return 'Thuận nhịp';
  if (delta <= -5) return 'Áp lực cao';
  if (delta <= -1) return 'Chậm lại';
  return 'Bình hòa';
}

export function annualPulseBadgeClass(pulseVi: string): string {
  const norm = normalizeStarLabel(pulseVi);
  if (norm === 'vượng khí' || norm === 'thuận nhịp') {
    return 'vm-badge vm-badge-consensus';
  }
  if (norm === 'áp lực cao') {
    return 'vm-badge vm-badge-vermilion';
  }
  if (norm === 'chậm lại') {
    return 'vm-badge vm-badge-gold';
  }
  return 'vm-badge';
}

function deriveStrengthAxisVi(palaceScore: WebExpertPalaceScore): string {
  const majors = palaceScore.effectiveMajorStars ?? [];
  const cats = palaceScore.catStars ?? [];
  const hasMieuVuong = majors.some((s) => /\((miếu|vượng)\b/i.test(s));
  const hasDac = majors.some((s) => /\((đắc|lợi)\b/i.test(s));
  const hasHam = majors.length > 0 && majors.every((s) => /\((hãm|bất)\b/i.test(s));

  let points = 0;
  if (hasMieuVuong) points += 3;
  else if (hasDac) points += 2;
  else if (majors.length > 0 && !hasHam) points += 1;
  else if (hasHam) points -= 1;

  if (palaceScore.isVoChinhDieu) points -= 1;
  if (cats.length >= 3) points += 2;
  else if (cats.length >= 1) points += 1;
  if ((palaceScore.externalSupports?.length ?? 0) >= 2) points += 1;

  if (points >= 5 || (hasMieuVuong && cats.length >= 1) || (palaceScore.score >= 82 && !hasHam)) {
    return 'Rất vững';
  }
  if (points >= 2 || (palaceScore.score >= 70 && !hasHam)) {
    return 'Vững';
  }
  if (points <= -1 || palaceScore.score < 48) {
    return 'Mỏng';
  }
  return 'Trung bình';
}

function derivePressureAxisVi(palaceScore: WebExpertPalaceScore): string {
  const ttFlags = palaceScore.tuanTrietFlags ?? [];
  const satStars = palaceScore.satStars ?? [];
  const extPressures = palaceScore.externalPressures ?? [];

  const hasTuan = ttFlags.some((f) => normalizeStarLabel(f).includes('tuần'));
  const hasTriet = ttFlags.some((f) => normalizeStarLabel(f).includes('triệt'));
  const hasTuanOrTriet = hasTuan || hasTriet;

  let heavyCount = 0;
  let secondaryCount = 0;
  for (const star of satStars) {
    const norm = normalizeStarLabel(star);
    if (HEAVY_CLASSICAL_PRESSURE_STARS.has(norm)) {
      heavyCount += 1;
    } else if (norm) {
      secondaryCount += 1;
    }
  }

  if (
    heavyCount >= 2 ||
    (heavyCount >= 1 && hasTuanOrTriet) ||
    (hasTuan && hasTriet && secondaryCount >= 1) ||
    (palaceScore.tierVi === 'Báo Động' && (heavyCount >= 1 || hasTuanOrTriet || secondaryCount >= 1))
  ) {
    return 'Áp lực cao';
  }
  if (hasTuanOrTriet || heavyCount >= 1 || secondaryCount >= 2) {
    return 'Có cản trở';
  }
  if (secondaryCount >= 1 || extPressures.length > 0) {
    return 'Nhẹ';
  }
  return 'Thông thoáng';
}

function deriveTuanTrietStageNoteVi(tuanTrietFlags: readonly string[]): string | null {
  const hasTuan = tuanTrietFlags.some((f) => normalizeStarLabel(f).includes('tuần'));
  const hasTriet = tuanTrietFlags.some((f) => normalizeStarLabel(f).includes('triệt'));
  if (hasTuan && hasTriet) {
    return 'Tuần – Triệt đồng cung: tiền vận nhiều thử thách mở lối, trung hậu vận vào quỹ đạo ổn định hơn.';
  }
  if (hasTriet) {
    return 'Triệt án ngữ: nhịp đầu đời (nhất là trước 30 tuổi) dễ gặp độ trễ, rồi mở thoáng dần từ trung vận.';
  }
  if (hasTuan) {
    return 'Tuần án ngữ: bước đầu đi chậm để giữ nền chắc, càng về hậu vận càng bền nhịp.';
  }
  return null;
}

export function deriveClassicalPalaceProfile(
  palaceScore: WebExpertPalaceScore,
): ResolvedClassicalPalaceProfile {
  const explicit = palaceScore.classicalProfile;
  const derivedStrengthStars = dedupeStarLabels([
    ...(palaceScore.effectiveMajorStars ?? []),
    ...(palaceScore.catStars ?? []),
  ]);
  const derivedPressureStars = dedupeStarLabels([
    ...(palaceScore.tuanTrietFlags ?? []),
    ...(palaceScore.satStars ?? []),
  ]);
  const derivedStageNote = deriveTuanTrietStageNoteVi(palaceScore.tuanTrietFlags ?? []);

  return {
    tierLabelVi: formatClassicalTierLabel(palaceScore.tierVi, explicit?.tierLabelVi),
    strengthVi: explicit?.strengthVi?.trim() || deriveStrengthAxisVi(palaceScore),
    pressureVi: explicit?.pressureVi?.trim() || derivePressureAxisVi(palaceScore),
    strengthStarsVi:
      explicit?.strengthStarsVi && explicit.strengthStarsVi.length > 0
        ? dedupeStarLabels(explicit.strengthStarsVi)
        : derivedStrengthStars,
    pressureStarsVi:
      explicit?.pressureStarsVi !== undefined
        ? dedupeStarLabels(explicit.pressureStarsVi)
        : derivedPressureStars,
    annualPulseVi: deriveAnnualPulseVi(palaceScore.annualDelta, explicit?.annualPulseVi),
    stageNoteVi:
      explicit && explicit.stageNoteVi !== undefined
        ? explicit.stageNoteVi?.trim() || null
        : derivedStageNote,
  };
}

export function getSchoolShortLabel(silo: ActiveSiloMode): string {
  switch (silo) {
    case 'toan-thu':
      return 'Toàn Thư';
    case 'bac-phai-phi-tinh':
      return 'Phi Tinh';
    case 'nam-phai':
    default:
      return 'Nam Phái';
  }
}

/**
 * Anchor each of the 12 palaces to the exact inner perimeter of the center 2x2
 * Thiên Bàn ([100..300] x [100..300] in the 400x400 SVG viewBox) so Tam Hợp
 * triangles and Xung Chiếu chords stay strictly inside Thiên Bàn and never
 * slash across star names inside palace cells.
 */
export function branchInnerAnchorCoords(branchIndex: number): [number, number] {
  const [col, row] = GRID_POS_BY_BRANCH[branchIndex] ?? [1, 1];
  const x = col === 1 ? 100 : col === 4 ? 300 : (col - 0.5) * 100;
  const y = row === 1 ? 100 : row === 4 ? 300 : (row - 0.5) * 100;
  return [x, y];
}

export interface CellBridgeAnchor {
  hostBranch: number;
  neighborBranch: number;
  orientation: 'horizontal' | 'vertical';
  style: React.CSSProperties;
}

export function getCellBridgeAnchor(pairFirstBranch: number): CellBridgeAnchor {
  switch (pairFirstBranch) {
    case 0: // Tý (3,4) & Sửu (2,4) -> outer bottom of vertical seam, clear of Thiên Bàn bottom border
      return {
        hostBranch: 1,
        neighborBranch: 0,
        orientation: 'vertical',
        style: { right: 0, bottom: '8px', transform: 'translate(50%, 0)' },
      };
    case 2: // Dần (1,4) & Mão (1,3) -> centered cleanly on horizontal border seam between Mão & Dần
      return {
        hostBranch: 3,
        neighborBranch: 2,
        orientation: 'horizontal',
        style: { left: '50%', bottom: 0, transform: 'translate(-50%, 50%)' },
      };
    case 4: // Thìn (1,2) & Tỵ (1,1) -> centered cleanly on horizontal border seam between Tỵ & Thìn
      return {
        hostBranch: 5,
        neighborBranch: 4,
        orientation: 'horizontal',
        style: { left: '50%', bottom: 0, transform: 'translate(-50%, 50%)' },
      };
    case 6: // Ngọ (2,1) & Mùi (3,1) -> outer top of vertical seam, never overhangs Thiên Bàn top border
      return {
        hostBranch: 6,
        neighborBranch: 7,
        orientation: 'vertical',
        style: { right: 0, top: '8px', transform: 'translate(50%, 0)' },
      };
    case 8: // Thân (4,1) & Dậu (4,2) -> centered cleanly on horizontal border seam between Thân & Dậu
      return {
        hostBranch: 8,
        neighborBranch: 9,
        orientation: 'horizontal',
        style: { left: '50%', bottom: 0, transform: 'translate(-50%, 50%)' },
      };
    default: // (10,11) Tuất (4,3) & Hợi (4,4) -> centered cleanly on horizontal border seam between Tuất & Hợi
      return {
        hostBranch: 10,
        neighborBranch: 11,
        orientation: 'horizontal',
        style: { left: '50%', bottom: 0, transform: 'translate(-50%, 50%)' },
      };
  }
}

export function sihuaBadgeClass(sihua: string): string {
  if (sihua === 'Hóa Lộc') return 'is-loc';
  if (sihua === 'Hóa Quyền') return 'is-quyen';
  if (sihua === 'Hóa Khoa') return 'is-khoa';
  return 'is-ky';
}

export function sihuaBadgeStyle(sihua: string): React.CSSProperties {
  if (sihua === 'Hóa Lộc') {
    return {
      background: 'var(--sihua-loc-bg)',
      color: 'var(--sihua-loc-ink)',
      border: '1px solid var(--sihua-loc-border)',
    };
  }
  if (sihua === 'Hóa Quyền') {
    return {
      background: 'var(--sihua-quyen-bg)',
      color: 'var(--sihua-quyen-ink)',
      border: '1px solid var(--sihua-quyen-border)',
    };
  }
  if (sihua === 'Hóa Khoa') {
    return {
      background: 'var(--sihua-khoa-bg)',
      color: 'var(--sihua-khoa-ink)',
      border: '1px solid var(--sihua-khoa-border)',
    };
  }
  return {
    background: 'var(--sihua-ky-bg)',
    color: 'var(--sihua-ky-ink)',
    border: '1px solid var(--sihua-ky-border)',
  };
}

export interface SightlineData {
  tamHopPath1: string;
  tamHopPath2: string;
  tamHopChord: string;
  xungChieuPath: string;
  nhiHopPath: string;
  anchors: Array<{
    key: string;
    left: string;
    top: string;
    size: number;
    color: string;
    opacity: number;
  }>;
}

export function computeSightlineData(activeBranch: number | null): SightlineData | null {
  if (activeBranch === null) return null;
  const tamHop1 = (activeBranch + 4) % 12;
  const tamHop2 = (activeBranch + 8) % 12;
  const xungChieu = (activeBranch + 6) % 12;
  const nhiHop = NHI_HOP_BY_BRANCH[activeBranch] ?? 0;
  const [sx, sy] = branchInnerAnchorCoords(activeBranch);
  const [t1x, t1y] = branchInnerAnchorCoords(tamHop1);
  const [t2x, t2y] = branchInnerAnchorCoords(tamHop2);
  const [xx, xy] = branchInnerAnchorCoords(xungChieu);
  const [nx, ny] = branchInnerAnchorCoords(nhiHop);

  const anchorPct = (bIdx: number) => {
    const [ax, ay] = branchInnerAnchorCoords(bIdx);
    return { left: `${ax / 4}%`, top: `${ay / 4}%` };
  };

  return {
    tamHopPath1: `M ${sx} ${sy} L ${t1x} ${t1y}`,
    tamHopPath2: `M ${sx} ${sy} L ${t2x} ${t2y}`,
    tamHopChord: `M ${t1x} ${t1y} L ${t2x} ${t2y}`,
    xungChieuPath: `M ${sx} ${sy} L ${xx} ${xy}`,
    nhiHopPath: `M ${sx} ${sy} L ${nx} ${ny}`,
    anchors: [
      { key: 'self', ...anchorPct(activeBranch), size: 8, color: 'var(--vermilion-anchor)', opacity: 0.85 },
      { key: 'th1', ...anchorPct(tamHop1), size: 6, color: 'var(--vermilion-anchor)', opacity: 0.58 },
      { key: 'th2', ...anchorPct(tamHop2), size: 6, color: 'var(--vermilion-anchor)', opacity: 0.58 },
      { key: 'xc', ...anchorPct(xungChieu), size: 6.5, color: 'var(--jade-ink)', opacity: 0.76 },
      { key: 'nh', ...anchorPct(nhiHop), size: 5.5, color: 'var(--elem-thuy)', opacity: 0.64 },
    ],
  };
}

export type PhiTransform = 'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ';

export interface PhiArrowPathItem {
  key: string;
  kind: 'IN' | 'OUT' | 'SELF';
  transform: PhiTransform;
  d: string;
  label: string;
}

export function computePhiArrowPaths(
  isPhiTinh: boolean,
  activeBranch: number | null,
  focusedPalace: WebPalaceViewModel | null,
  focusedPhiFlows: NonNullable<WebPalaceViewModel['incomingPhiTinh']>,
  palacesByBranch: readonly WebPalaceViewModel[],
  gridSize: { w: number; h: number },
): PhiArrowPathItem[] {
  if (!isPhiTinh || activeBranch === null || !focusedPalace) return [];
  const normalizeTransform = (t: string): PhiTransform => {
    if (t === 'Hóa Lộc' || t === 'Hóa Quyền' || t === 'Hóa Khoa' || t === 'Hóa Kỵ') return t;
    return 'Hóa Kỵ';
  };
  const items: PhiArrowPathItem[] = [];

  const branchPx = (bIdx: number): [number, number] => {
    const [ax, ay] = branchInnerAnchorCoords(bIdx);
    return [(ax / 400) * gridSize.w, (ay / 400) * gridSize.h];
  };

  const buildCurvedArc = (
    fromB: number,
    toB: number,
    bendSign: number,
    idxOffset: number,
  ): string => {
    const [sx, sy] = branchPx(fromB);
    const [tx, ty] = branchPx(toB);
    const dx = tx - sx;
    const dy = ty - sy;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const bend = Math.min(38, len * 0.14) * bendSign + (idxOffset % 2 === 0 ? 6 : -6);
    const cx = (sx + tx) / 2 + nx * bend;
    const cy = (sy + ty) / 2 + ny * bend;

    const sDx = cx - sx;
    const sDy = cy - sy;
    const sLen = Math.hypot(sDx, sDy) || 1;
    const eDx = tx - cx;
    const eDy = ty - cy;
    const eLen = Math.hypot(eDx, eDy) || 1;

    const startInset = Math.min(20, len * 0.16);
    const endInset = Math.min(24, len * 0.2);

    const x1 = sx + (sDx / sLen) * startInset;
    const y1 = sy + (sDy / sLen) * startInset;
    const x2 = tx - (eDx / eLen) * endInset;
    const y2 = ty - (eDy / eLen) * endInset;

    return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
  };

  const seenIn = new Set<string>();
  let inIdx = 0;
  for (const inc of focusedPhiFlows) {
    const dedupKey = `${inc.fromBranchIndex}-${inc.transform}-${inc.relation ?? 'IN'}`;
    if (seenIn.has(dedupKey)) continue;
    seenIn.add(dedupKey);
    const transform = normalizeTransform(inc.transform);
    if (inc.fromBranchIndex === activeBranch) {
      const [px, py] = branchPx(activeBranch);
      const r = Math.min(16, Math.min(gridSize.w, gridSize.h) * 0.04);
      items.push({
        key: `in-self-${dedupKey}`,
        kind: 'SELF',
        transform,
        d: `M ${(px - r).toFixed(1)} ${(py - 2).toFixed(1)} A ${r.toFixed(1)} ${r.toFixed(1)} 0 1 1 ${(px + r * 0.6).toFixed(1)} ${(py - r * 0.7).toFixed(1)}`,
        label: `${inc.fromPalaceName} tự ${transform}`,
      });
    } else {
      items.push({
        key: `in-${dedupKey}`,
        kind: 'IN',
        transform,
        d: buildCurvedArc(inc.fromBranchIndex, activeBranch, 1, inIdx++),
        label: `${inc.fromPalaceName} phi ${transform} vào ${focusedPalace.palaceName}`,
      });
    }
  }

  const seenOut = new Set<string>();
  let outIdx = 0;
  for (const targetPalace of palacesByBranch) {
    for (const inc of targetPalace.incomingPhiTinh ?? []) {
      if (inc.fromBranchIndex !== activeBranch || inc.relation !== 'NHAP_CUNG') {
        continue;
      }
      const dedupKey = `${targetPalace.branchIndex}-${inc.transform}`;
      if (seenOut.has(dedupKey)) continue;
      seenOut.add(dedupKey);
      if (targetPalace.branchIndex !== activeBranch) {
        const transform = normalizeTransform(inc.transform);
        items.push({
          key: `out-${dedupKey}`,
          kind: 'OUT',
          transform,
          d: buildCurvedArc(activeBranch, targetPalace.branchIndex, -1, outIdx++),
          label: `${focusedPalace.palaceName} phi ${transform} nhập ${targetPalace.palaceName}`,
        });
      }
    }
  }

  return items;
}
