import { useEffect, useRef, useState } from 'react';
import { m, useReducedMotion } from 'motion/react';
import {
  ArrowLeftRight,
  Bot,
  Check,
  Compass,
  Edit3,
  FileImage,
  Link2,
  SlidersHorizontal,
  X,
  ZoomIn,
} from 'lucide-react';
import { BRANCHES_VI, STEMS_VI } from '../lib/constants';
import { getRelativePalaceShortName, getStarElement, SHA_STAR_NAMES } from '../lib/starMetadata';
import { formatCalendarModeVi, type ActiveSiloMode } from '../lib/urlState';
import { useDialogA11y } from '../lib/useDialogA11y';
import type {
  FiveElementVi,
  WebDaiHanCycleViewModel,
  WebExpertPalaceScore,
  WebPalaceViewModel,
  WebProvenanceChip,
  WebStarViewModel,
  WebTemporalViewModel,
  WebZiweiSheetViewModel,
} from '../types/viewModels';
import { DaiVanTimelineScrubber } from './DaiVanTimelineScrubber';
import { MobilePalaceDeck } from './MobilePalaceDeck';
import { SelectedPalaceDrawer } from './SelectedPalaceDrawer';
import { ChartToolbar } from './studio/ChartToolbar';
import { PalaceDetailContent } from './studio/PalaceDetailContent';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from './ui/drawer';

export interface PalaceEditorialSheetProps {
  profileName?: string;
  gender?: 'male' | 'female';
  sheet: WebZiweiSheetViewModel;
  temporal?: WebTemporalViewModel;
  provenanceChips?: WebProvenanceChip[];
  palaceScores?: readonly WebExpertPalaceScore[];
  showScholarlyXRay?: boolean;
  consensusMode?: boolean;
  hasSihuaFork?: boolean;
  forkedStars?: string[];
  activeSilo?: ActiveSiloMode;
  targetYear?: number;
  selectedBranch?: number | null;
  openDrawerNonce?: number;
  chartSha256?: string;
  showDualDiff?: boolean;
  onToggleSilo?: (silo: ActiveSiloMode) => void;
  onToggleDualDiff?: () => void;
  onChangeTargetYear?: (year: number) => void;
  onSelectBranch?: (branchIndex: number) => void;
  onOpenPoster?: () => void;
  onOpenShare?: () => void;
  shareOpen?: boolean;
  shareMaskName?: boolean;
  copiedUrlToast?: boolean;
  copiedAiPromptToast?: boolean;
  onToggleShareMask?: (masked: boolean) => void;
  onCopyShareUrl?: () => void;
  onCopyAiPrompt?: () => void;
  onEditProfile?: () => void;
  defaultShowDaiVanScrubber?: boolean;
  defaultShowDvOverlay?: boolean;
  defaultShowLnOverlay?: boolean;
  studioMode?: boolean;
  hideInternalDrawer?: boolean;
  useVaulDrawerOnMobile?: boolean;
  onPrint?: () => void;
  onOpenXRay?: () => void;
}

type BoardViewMode = 'overview' | 'full-grid' | 'cards';

// Grid cell placement [col 1..4, row 1..4] for each Earthly Branch 0..11
const GRID_POS_BY_BRANCH: readonly [number, number][] = [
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

const ORDERED_GRID_BRANCHES = [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11] as const;
const PHI_TINH_AUX_STARS = new Set(['Tả Phụ', 'Hữu Bật', 'Văn Xương', 'Văn Khúc']);
const FIVE_ELEMENTS_LIST: readonly FiveElementVi[] = ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ'];

function resolveStarElement(
  starName: string,
  branchIndex: number,
  explicit?: FiveElementVi,
): FiveElementVi {
  if (explicit) return explicit;
  const normalized = starName.replace(/^(Lưu\s+|L\.)/i, '').trim();
  return getStarElement(normalized, branchIndex);
}

function getTierBarColor(tierVi: WebExpertPalaceScore['tierVi']): string {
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

function getSchoolShortLabel(silo: ActiveSiloMode): string {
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
function branchInnerAnchorCoords(branchIndex: number): [number, number] {
  const [col, row] = GRID_POS_BY_BRANCH[branchIndex] ?? [1, 1];
  const x = col === 1 ? 100 : col === 4 ? 300 : (col - 0.5) * 100;
  const y = row === 1 ? 100 : row === 4 ? 300 : (row - 0.5) * 100;
  return [x, y];
}

function getCellBridgeAnchor(
  pairFirstBranch: number,
): { hostBranch: number; style: React.CSSProperties } {
  switch (pairFirstBranch) {
    case 0: // Tý (3,4) & Sửu (2,4) -> clear of top header & Thiên Bàn bottom border
      return {
        hostBranch: 1,
        style: { right: 0, top: '20px', transform: 'translate(50%, 0)' },
      };
    case 2: // Dần (1,4) & Mão (1,3) -> centered cleanly on horizontal border seam between Mão & Dần
      return {
        hostBranch: 3,
        style: { left: '50%', bottom: 0, transform: 'translate(-50%, 50%)' },
      };
    case 4: // Thìn (1,2) & Tỵ (1,1) -> centered cleanly on horizontal border seam between Tỵ & Thìn
      return {
        hostBranch: 5,
        style: { left: '50%', bottom: 0, transform: 'translate(-50%, 50%)' },
      };
    case 6: // Ngọ (2,1) & Mùi (3,1) -> clear of Mộc Dục / Phúc Đức footers & Thiên Bàn top border
      return {
        hostBranch: 6,
        style: { right: 0, bottom: '20px', transform: 'translate(50%, 0)' },
      };
    case 8: // Thân (4,1) & Dậu (4,2) -> centered cleanly on horizontal border seam between Thân & Dậu
      return {
        hostBranch: 8,
        style: { left: '50%', bottom: 0, transform: 'translate(-50%, 50%)' },
      };
    default: // (10,11) Tuất (4,3) & Hợi (4,4) -> centered cleanly on horizontal border seam between Tuất & Hợi
      return {
        hostBranch: 10,
        style: { left: '50%', bottom: 0, transform: 'translate(-50%, 50%)' },
      };
  }
}

function sihuaBadgeStyle(sihua: string): React.CSSProperties {
  if (sihua === 'Hóa Lộc') {
    return {
      background: 'var(--elem-moc-bg)',
      color: 'var(--elem-moc)',
      border: '1px solid var(--border-strong)',
    };
  }
  if (sihua === 'Hóa Quyền') {
    return {
      background: 'var(--elem-hoa-bg)',
      color: 'var(--elem-hoa)',
      border: '1px solid var(--border-strong)',
    };
  }
  if (sihua === 'Hóa Khoa') {
    return {
      background: 'var(--elem-thuy-bg)',
      color: 'var(--elem-thuy)',
      border: '1px solid var(--border-strong)',
    };
  }
  return {
    background: 'var(--ink-deep)',
    color: 'var(--bg-surface)',
    border: '1px solid var(--ink-deep)',
  };
}

function renderStarItem(
  star: WebStarViewModel,
  branchIndex: number,
  showDualDiff: boolean,
) {
  const elem = resolveStarElement(star.name, branchIndex, star.elementVi);
  return (
    <div key={star.name} style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
      <div className="laso-major-star">
        <span className={`elem-${elem} laso-major-star-name`}>
          {star.name}
          {star.brightness ? (
            <span className="mono laso-star-brightness" style={{ fontSize: '0.75rem', fontWeight: 500 }}>
              {' '}({star.brightness})
            </span>
          ) : null}
        </span>
        {star.sihuaTransform && (
          <span
            className="mono laso-sihua-pill"
            style={sihuaBadgeStyle(star.sihuaTransform)}
          >
            {star.sihuaTransform.replace('Hóa ', '')}
          </span>
        )}
      </div>
      {showDualDiff && star.isForked && (
        <span
          className="mono laso-dual-diff-pill"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.25rem',
            fontSize: '0.75rem',
            color: 'var(--astral-gold-ink)',
            background: 'var(--astral-gold-soft)',
            padding: '0.1rem 0.35rem',
            borderRadius: 'var(--radius-xs)',
          }}
        >
          <ArrowLeftRight size={12} strokeWidth={1.5} aria-hidden="true" />
          <span>
            Khác phái: {star.altSiloSihua ?? 'Không Hóa'}
            {star.altSiloBrightness && star.altSiloBrightness !== star.brightness
              ? ` · ${star.altSiloBrightness}`
              : ''}
          </span>
        </span>
      )}
    </div>
  );
}

export function PalaceEditorialSheet({
  profileName = 'Hồ Sơ Lá Số',
  gender = 'male',
  sheet,
  temporal,
  provenanceChips = [],
  palaceScores,
  showScholarlyXRay = false,
  consensusMode = true,
  hasSihuaFork = false,
  forkedStars = [],
  activeSilo,
  targetYear,
  selectedBranch,
  openDrawerNonce = 0,
  chartSha256,
  showDualDiff = false,
  onToggleSilo,
  onToggleDualDiff,
  onChangeTargetYear,
  onSelectBranch,
  onOpenPoster,
  onOpenShare,
  shareOpen = false,
  shareMaskName = false,
  copiedUrlToast = false,
  copiedAiPromptToast = false,
  onToggleShareMask,
  onCopyShareUrl,
  onCopyAiPrompt,
  onEditProfile,
  defaultShowDaiVanScrubber = false,
  defaultShowDvOverlay = false,
  defaultShowLnOverlay = false,
  studioMode = false,
  hideInternalDrawer = false,
  useVaulDrawerOnMobile = false,
  onPrint,
  onOpenXRay,
}: PalaceEditorialSheetProps) {
  const [internalBranch, setInternalBranch] = useState<number>(sheet.menhBranch);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [isCustomizeOpen, setIsCustomizeOpen] = useState<boolean>(false);
  const [zoomPct, setZoomPct] = useState<100 | 125 | 150>(100);
  const [mobileBoardMode, setMobileBoardMode] = useState<BoardViewMode>('cards');
  const [selectedDaiHanBranch, setSelectedDaiHanBranch] = useState<number | null>(null);
  const [showDaiVanScrubber, setShowDaiVanScrubber] = useState<boolean>(defaultShowDaiVanScrubber);
  const [showDvMenhOverlay, setShowDvMenhOverlay] = useState<boolean>(defaultShowDvOverlay);
  const [showDvSihuaOverlay, setShowDvSihuaOverlay] = useState<boolean>(defaultShowDvOverlay);
  const [showLnSihuaOverlay, setShowLnSihuaOverlay] = useState<boolean>(defaultShowLnOverlay);

  const shouldReduceMotion = useReducedMotion();
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [gridSize, setGridSize] = useState<{ w: number; h: number }>({ w: 400, h: 400 });

  const customizeDialogRef = useRef<HTMLDivElement | null>(null);
  function closeCustomize() {
    setIsCustomizeOpen(false);
    if (shareOpen) {
      onOpenShare?.();
    }
  }
  useDialogA11y(isCustomizeOpen, closeCustomize, customizeDialogRef);

  useEffect(() => {
    setSelectedDaiHanBranch(null);
  }, [sheet]);

  useEffect(() => {
    if (openDrawerNonce > 0 && (!hideInternalDrawer || useVaulDrawerOnMobile)) {
      setIsDrawerOpen(true);
    }
  }, [openDrawerNonce, hideInternalDrawer, useVaulDrawerOnMobile]);

  useEffect(() => {
    if (shareOpen && !studioMode) {
      setIsCustomizeOpen(true);
    }
  }, [shareOpen, studioMode]);

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        setGridSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measure);
      ro.observe(el);
      return () => ro.disconnect();
    }
    return undefined;
  }, [mobileBoardMode, zoomPct, sheet]);

  if (sheet.isInvariantMasked || sheet.palacesByBranch.length < 12) {
    return null;
  }

  const activeBranch = selectedBranch ?? internalBranch;

  const effectiveSilo = activeSilo ?? sheet.silo;
  const isPhiTinh = effectiveSilo === 'bac-phai-phi-tinh';

  const effectiveTargetYear =
    sheet.luuNienSummary?.targetYear ?? targetYear ?? new Date().getFullYear();
  const eastAsianAge =
    sheet.luuNienSummary?.nominalAge ??
    (temporal ? Math.max(1, effectiveTargetYear - temporal.lunarActive.lunarYear + 1) : 1);
  const luuNienBranch =
    sheet.luuNienSummary?.luuNienPalaceBranch ?? ((effectiveTargetYear - 4) % 12 + 12) % 12;
  const serverActiveDaiHanBranch =
    sheet.luuNienSummary?.activeDaiHanPalaceBranch ??
    sheet.palacesByBranch.find(
      (p) => eastAsianAge >= p.daiHanStartAge && eastAsianAge <= p.daiHanEndAge,
    )?.branchIndex ??
    null;

  const daiHanCycles: WebDaiHanCycleViewModel[] =
    sheet.daiHanCycles && sheet.daiHanCycles.length >= 10
      ? sheet.daiHanCycles
      : [...sheet.palacesByBranch]
          .sort((a, b) => a.daiHanStartAge - b.daiHanStartAge)
          .slice(0, 10)
          .map((p, idx) => {
            const birthYear =
              temporal?.lunarActive.lunarYear ?? effectiveTargetYear - eastAsianAge + 1;
            const isCurr =
              serverActiveDaiHanBranch !== null && p.branchIndex === serverActiveDaiHanBranch;
            return {
              index: idx + 1,
              branchIndex: p.branchIndex,
              branchVi: p.branchVi,
              stemIndex: p.stemIndex,
              stemVi: p.stemVi,
              palaceName: p.palaceName,
              startAge: p.daiHanStartAge,
              endAge: p.daiHanEndAge,
              startYear: birthYear + p.daiHanStartAge - 1,
              endYear: birthYear + p.daiHanEndAge - 1,
              isCurrent: isCurr,
              transforms: isCurr ? (sheet.daiHanSihua?.transforms ?? []) : [],
            };
          });

  const effectiveDaiHanBranch =
    selectedDaiHanBranch ?? serverActiveDaiHanBranch ?? daiHanCycles[0]?.branchIndex ?? null;
  const matchedDaiHanCycle =
    daiHanCycles.find((c) => c.branchIndex === effectiveDaiHanBranch) ?? null;
  const effectiveDaiHanTransforms =
    matchedDaiHanCycle && matchedDaiHanCycle.transforms.length > 0
      ? matchedDaiHanCycle.transforms
      : effectiveDaiHanBranch === serverActiveDaiHanBranch
        ? (sheet.daiHanSihua?.transforms ?? [])
        : [];

  const nguyetHanByBranch = new Map<number, number>();
  for (const nh of sheet.nguyetHan) {
    nguyetHanByBranch.set(nh.branchIndex, nh.lunarMonth);
  }
  const luuNienSihuaByBranch = new Map<number, string[]>();
  if (showLnSihuaOverlay) {
    for (const sh of sheet.luuNienSihua) {
      const arr = luuNienSihuaByBranch.get(sh.branchIndex) ?? [];
      arr.push(`L.${sh.transform.replace('Hóa ', '')}`);
      luuNienSihuaByBranch.set(sh.branchIndex, arr);
    }
  }
  const daiHanSihuaByBranch = new Map<number, string[]>();
  if (showDvSihuaOverlay) {
    for (const sh of effectiveDaiHanTransforms) {
      const arr = daiHanSihuaByBranch.get(sh.branchIndex) ?? [];
      arr.push(`ĐV.${sh.transform.replace('Hóa ', '')}`);
      daiHanSihuaByBranch.set(sh.branchIndex, arr);
    }
  }

  const palaceScoreByBranch = new Map<number, WebExpertPalaceScore>();
  if (palaceScores) {
    for (const sc of palaceScores) {
      palaceScoreByBranch.set(sc.branchIndex, sc);
    }
  }

  const tamPhuongBranches =
    activeBranch !== null
      ? new Set([
          activeBranch,
          (activeBranch + 4) % 12,
          (activeBranch + 8) % 12,
          (activeBranch + 6) % 12,
        ])
      : new Set<number>();

  const tuanStart = Math.min(sheet.tuanBranches[0], sheet.tuanBranches[1]);
  const trietStart = Math.min(sheet.trietBranches[0], sheet.trietBranches[1]);
  const sameTuanTriet = tuanStart === trietStart;
  const tuanBridgeAnchor = getCellBridgeAnchor(tuanStart);
  const trietBridgeAnchor = getCellBridgeAnchor(trietStart);

  function handleSelectPalace(branchIndex: number) {
    setInternalBranch(branchIndex);
    if (!hideInternalDrawer || useVaulDrawerOnMobile) {
      setIsDrawerOpen(true);
    }
    onSelectBranch?.(branchIndex);
  }

  function handlePreviewBranch(branchIndex: number) {
    setInternalBranch(branchIndex);
    onSelectBranch?.(branchIndex);
  }

  const drawerPalace =
    isDrawerOpen && activeBranch !== null
      ? sheet.palacesByBranch[activeBranch] ?? null
      : null;
  const drawerPalaceScore =
    drawerPalace ? (palaceScoreByBranch.get(drawerPalace.branchIndex) ?? null) : null;

  const focusedPalace = activeBranch !== null ? (sheet.palacesByBranch[activeBranch] ?? null) : null;
  const focusedLocKyFlows =
    isPhiTinh && focusedPalace
      ? (focusedPalace.incomingPhiTinh ?? []).filter(
          (inc) => inc.transform === 'Hóa Lộc' || inc.transform === 'Hóa Kỵ',
        )
      : [];

  // Geodesic sightline coordinates for Tam Phương Tứ Chính (anchored strictly to inner Thiên Bàn perimeter)
  const sightlineData = (() => {
    if (activeBranch === null) return null;
    const tamHop1 = (activeBranch + 4) % 12;
    const tamHop2 = (activeBranch + 8) % 12;
    const xungChieu = (activeBranch + 6) % 12;
    const [sx, sy] = branchInnerAnchorCoords(activeBranch);
    const [t1x, t1y] = branchInnerAnchorCoords(tamHop1);
    const [t2x, t2y] = branchInnerAnchorCoords(tamHop2);
    const [xx, xy] = branchInnerAnchorCoords(xungChieu);

    const anchorPct = (bIdx: number) => {
      const [ax, ay] = branchInnerAnchorCoords(bIdx);
      return { left: `${ax / 4}%`, top: `${ay / 4}%` };
    };

    return {
      tamHopPath1: `M ${sx} ${sy} L ${t1x} ${t1y}`,
      tamHopPath2: `M ${sx} ${sy} L ${t2x} ${t2y}`,
      tamHopChord: `M ${t1x} ${t1y} L ${t2x} ${t2y}`,
      xungChieuPath: `M ${sx} ${sy} L ${xx} ${xy}`,
      anchors: [
        { key: 'self', ...anchorPct(activeBranch), size: 8, color: 'var(--vermilion-anchor)', opacity: 0.86 },
        { key: 'th1', ...anchorPct(tamHop1), size: 6, color: 'var(--vermilion-anchor)', opacity: 0.62 },
        { key: 'th2', ...anchorPct(tamHop2), size: 6, color: 'var(--vermilion-anchor)', opacity: 0.62 },
        { key: 'xc', ...anchorPct(xungChieu), size: 6, color: 'var(--astral-gold)', opacity: 0.9 },
      ],
    };
  })();

  // Bắc Phái Phi Tinh directional Lộc–Kỵ flight arcs (inner-perimeter anchored so arrows arc cleanly across Thiên Bàn)
  const phiArrowPaths = (() => {
    if (!isPhiTinh || activeBranch === null || !focusedPalace) return [];
    const items: Array<{
      key: string;
      kind: 'IN' | 'OUT' | 'SELF';
      transform: 'Hóa Lộc' | 'Hóa Kỵ';
      d: string;
      label: string;
    }> = [];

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
    for (const inc of focusedLocKyFlows) {
      const dedupKey = `${inc.fromBranchIndex}-${inc.transform}-${inc.relation}`;
      if (seenIn.has(dedupKey)) continue;
      seenIn.add(dedupKey);
      const transform = inc.transform === 'Hóa Lộc' ? 'Hóa Lộc' : 'Hóa Kỵ';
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
    for (const targetPalace of sheet.palacesByBranch) {
      for (const inc of targetPalace.incomingPhiTinh ?? []) {
        if (
          inc.fromBranchIndex !== activeBranch ||
          inc.relation !== 'NHAP_CUNG' ||
          (inc.transform !== 'Hóa Lộc' && inc.transform !== 'Hóa Kỵ')
        ) {
          continue;
        }
        const dedupKey = `${targetPalace.branchIndex}-${inc.transform}`;
        if (seenOut.has(dedupKey)) continue;
        seenOut.add(dedupKey);
        if (targetPalace.branchIndex !== activeBranch) {
          const transform = inc.transform === 'Hóa Lộc' ? 'Hóa Lộc' : 'Hóa Kỵ';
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
  })();

  function handleChangeMobileBoardMode(mode: BoardViewMode) {
    setMobileBoardMode(mode);
    if (mode === 'overview') {
      setZoomPct(100);
    }
  }

  function handleChangeZoomPct(pct: 100 | 125 | 150) {
    setZoomPct(pct);
    if (pct > 100 && mobileBoardMode === 'overview') {
      setMobileBoardMode('full-grid');
    }
  }

  function renderPalaceCell(palace: WebPalaceViewModel) {
    const [col, row] = GRID_POS_BY_BRANCH[palace.branchIndex]!;
    const oppositeBranch = (palace.branchIndex + 6) % 12;
    const isSelected = activeBranch === palace.branchIndex;
    const isTamPhuong = tamPhuongBranches.has(palace.branchIndex);
    const scoreObj = palaceScoreByBranch.get(palace.branchIndex);

    const isActiveDaiHan =
      (showDvMenhOverlay || showDvSihuaOverlay) &&
      (effectiveDaiHanBranch !== null
        ? effectiveDaiHanBranch === palace.branchIndex
        : eastAsianAge >= palace.daiHanStartAge && eastAsianAge <= palace.daiHanEndAge);
    const isLuuNien = showLnSihuaOverlay && palace.branchIndex === luuNienBranch;
    const nguyetMonth = showLnSihuaOverlay ? nguyetHanByBranch.get(palace.branchIndex) : undefined;
    const dvSihuaTags = daiHanSihuaByBranch.get(palace.branchIndex) ?? [];
    const lnSihuaTags = luuNienSihuaByBranch.get(palace.branchIndex) ?? [];
    const dvRoleShort =
      showDvMenhOverlay && effectiveDaiHanBranch !== null
        ? getRelativePalaceShortName(effectiveDaiHanBranch, palace.branchIndex)
        : '';
    const lnRoleShort = showLnSihuaOverlay
      ? getRelativePalaceShortName(luuNienBranch, palace.branchIndex)
      : '';
    const visibleLuuDongTinh = showLnSihuaOverlay ? palace.luuDongTinh : [];
    const showDongHanBadge =
      (showDvMenhOverlay || showLnSihuaOverlay) &&
      sheet.dongHan?.activeEntry?.branchIndex === palace.branchIndex;
    const isLaiNhan = isPhiTinh && sheet.laiNhanCung?.primaryBranchIndex === palace.branchIndex;
    const selfTransforms = isPhiTinh ? (palace.selfTransforms ?? []) : [];
    const tuHoaClass = isPhiTinh ? palace.tuHoaClass : 'NONE';
    const cellLocKyFlows =
      isPhiTinh && isSelected
        ? (palace.incomingPhiTinh ?? []).filter(
            (inc) => inc.transform === 'Hóa Lộc' || inc.transform === 'Hóa Kỵ',
          )
        : [];

    const visibleMinorStars = isPhiTinh
      ? palace.minorStars.filter((s) => PHI_TINH_AUX_STARS.has(s.name))
      : palace.minorStars;
    const catStars = visibleMinorStars.filter(
      (s) => !SHA_STAR_NAMES.has(s.name) && s.sihuaTransform !== 'Hóa Kỵ',
    );
    const hungStars = visibleMinorStars.filter(
      (s) => SHA_STAR_NAMES.has(s.name) || s.sihuaTransform === 'Hóa Kỵ',
    );

    const hasFooterPills =
      isActiveDaiHan ||
      isLuuNien ||
      showDongHanBadge ||
      isLaiNhan ||
      (isPhiTinh && tuHoaClass && tuHoaClass !== 'NONE') ||
      selfTransforms.length > 0 ||
      cellLocKyFlows.length > 0 ||
      dvSihuaTags.length > 0 ||
      lnSihuaTags.length > 0 ||
      visibleLuuDongTinh.length > 0;

    return (
      <div
        key={palace.branchIndex}
        style={{
          gridColumn: col,
          gridRow: row,
          background: isSelected
            ? 'var(--vermilion-soft)'
            : isTamPhuong
              ? 'var(--astral-gold-soft)'
              : undefined,
        }}
        className={`laso-palace ${isSelected ? 'selected' : ''} ${palace.isMenh ? 'menh-palace' : ''} ${isActiveDaiHan && showDvMenhOverlay ? 'is-active-daihan' : ''}`}
        tabIndex={0}
        role="button"
        onClick={() => handleSelectPalace(palace.branchIndex)}
        onKeyDown={(e) => {
          const target = e.target as HTMLElement | null;
          if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSelectPalace(palace.branchIndex);
            return;
          }
          const grid = e.currentTarget.closest('.laso-grid');
          if (!grid) return;
          const cells = Array.from(grid.querySelectorAll<HTMLElement>('.laso-palace[role="button"]'));
          const idx = cells.indexOf(e.currentTarget);
          if (idx < 0 || cells.length === 0) return;
          let nextIdx: number | null = null;
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            nextIdx = (idx + 1) % cells.length;
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            nextIdx = (idx - 1 + cells.length) % cells.length;
          } else if (e.key === 'Home') {
            nextIdx = 0;
          } else if (e.key === 'End') {
            nextIdx = cells.length - 1;
          }
          if (nextIdx !== null) {
            e.preventDefault();
            const nextBranch = ORDERED_GRID_BRANCHES[nextIdx];
            if (nextBranch !== undefined) {
              handlePreviewBranch(nextBranch);
            }
            cells[nextIdx]?.focus({ preventScroll: false });
          }
        }}
      >
        {scoreObj && (
          <span
            className="laso-palace-tier-bar"
            aria-hidden="true"
            style={{ background: getTierBarColor(scoreObj.tierVi) }}
          />
        )}

        <div className="laso-palace-content">
          <div>
            <div className="laso-palace-head">
              <span className={`laso-canchi laso-canchi-desktop ${isPhiTinh ? 'is-phi-stem' : ''}`}>
                {isPhiTinh ? `${palace.stemVi} ${palace.branchVi}` : `${palace.stemVi[0]}.${palace.branchVi}`}
              </span>
              <span className={`laso-palace-name ${palace.isMenh ? 'is-menh' : ''}`}>
                {palace.palaceName}
                {palace.isThan ? (
                  <span className="laso-than-badge">
                    <span className="laso-than-sep"> · </span>THÂN
                  </span>
                ) : null}
              </span>
              <span
                className="laso-daihan"
                title={
                  nguyetMonth !== undefined
                    ? `Đại hạn từ ${palace.daiHanStartAge} tuổi · Nguyệt hạn Tháng ${nguyetMonth} (${effectiveTargetYear})`
                    : 'Tuổi bắt đầu Đại Hạn'
                }
              >
                {palace.daiHanStartAge}
                {nguyetMonth !== undefined ? ` · Th.${nguyetMonth}` : ''}
              </span>
            </div>

            {/* Major Stars */}
            <div className="laso-major-stars" style={{ marginTop: '0.28rem' }}>
              {palace.majorStars.length > 0 ? (
                palace.majorStars.map((st) => renderStarItem(st, palace.branchIndex, showDualDiff))
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.16rem', minWidth: 0, maxWidth: '100%' }}>
                  <span className="mono laso-vcd-label">
                    Vô Chính Diệu
                  </span>
                  {palace.borrowedMajorStars.length > 0 && (
                    <div className="laso-borrowed-row">
                      <span className="laso-borrowed-prefix">Mượn:</span>
                      {palace.borrowedMajorStars.map((st, idx) => {
                        const elem = resolveStarElement(st.name, oppositeBranch, st.elementVi);
                        return (
                          <span key={st.name} className="laso-borrowed-star-item">
                            <span className={`elem-${elem}`} style={{ fontWeight: 600 }}>
                              {st.name}
                              {st.brightness ? (
                                <span className="laso-star-brightness"> ({st.brightness})</span>
                              ) : null}
                            </span>
                            {st.sihuaTransform && (
                              <span
                                className="mono laso-sihua-pill"
                                style={{ ...sihuaBadgeStyle(st.sihuaTransform), marginLeft: '2px' }}
                              >
                                {st.sihuaTransform.replace('Hóa ', '')}
                              </span>
                            )}
                            {idx < palace.borrowedMajorStars.length - 1 ? <span aria-hidden="true">,</span> : null}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  {palace.tamKhongTypes.length > 0 && (
                    <div className="laso-tamkhong-row" style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                      {palace.tamKhongTypes.map((tk) => (
                        <span
                          key={tk}
                          className="vm-badge"
                          style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem', color: 'var(--ink-secondary)' }}
                        >
                          {tk}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Two-column Auxiliary Stars: Cát Tinh left, Hung/Sát Tinh right-aligned */}
            <div className="laso-minor-stars" style={{ marginTop: '0.24rem' }}>
              <div className="laso-minor-col laso-minor-col-cat">
                {catStars.map((s, idx) => {
                  const elem = resolveStarElement(s.name, palace.branchIndex, s.elementVi);
                  return (
                    <span
                      key={`${s.name}-${idx}`}
                      className={`laso-minor-star-item ${s.sihuaTransform ? 'has-sihua' : 'is-plain'} elem-${elem}`}
                      style={{ fontWeight: s.sihuaTransform ? 700 : 500 }}
                    >
                      {s.name}
                      {s.brightness ? (
                        <span className="laso-star-brightness"> ({s.brightness})</span>
                      ) : null}
                      {s.sihuaTransform ? (
                        <span
                          className="mono laso-sihua-pill"
                          style={{ ...sihuaBadgeStyle(s.sihuaTransform), marginLeft: '3px' }}
                        >
                          {s.sihuaTransform.replace('Hóa ', '')}
                        </span>
                      ) : null}
                    </span>
                  );
                })}
              </div>
              {(!isPhiTinh || hungStars.length > 0) && (
                <div className="laso-minor-col laso-minor-col-hung">
                  {hungStars.map((s, idx) => {
                    const elem = resolveStarElement(s.name, palace.branchIndex, s.elementVi);
                    return (
                      <span
                        key={`${s.name}-${idx}`}
                        className={`laso-minor-star-item ${s.sihuaTransform ? 'has-sihua' : 'is-plain'} elem-${elem}`}
                        style={{ fontWeight: 600 }}
                      >
                        {s.name}
                        {s.brightness ? (
                          <span className="laso-star-brightness"> ({s.brightness})</span>
                        ) : null}
                        {s.sihuaTransform ? (
                          <span
                            className="mono laso-sihua-pill"
                            style={{ ...sihuaBadgeStyle(s.sihuaTransform), marginLeft: '3px' }}
                          >
                            {s.sihuaTransform.replace('Hóa ', '')}
                          </span>
                        ) : null}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Palace Footer: Overlays (only when enabled) / Phi Tinh (only in Phi Tinh) & Tuần/Triệt */}
          <div>
            {hasFooterPills && (
              <div className="laso-palace-tags" style={{ display: 'flex', gap: '0.2rem', flexWrap: 'wrap', marginBottom: '0.22rem' }}>
                {isLaiNhan && (
                  <span className="vm-badge vm-badge-vermilion" style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}>
                    Lai Nhân Cung
                  </span>
                )}
                {isPhiTinh &&
                  tuHoaClass &&
                  tuHoaClass !== 'NONE' && (
                    <span className="vm-badge vm-badge-gold" style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}>
                      {tuHoaClass === 'SONG_TU_HOA'
                        ? 'Song Tự Hóa'
                        : tuHoaClass === 'HUONG_TAM'
                          ? 'Hướng Tâm ↓'
                          : 'Ly Tâm ↑'}
                    </span>
                  )}
                {selfTransforms.map((th) => (
                  <span
                    key={`tu-${th.transform}-${th.starName}`}
                    className={`vm-badge ${th.transform === 'Hóa Kỵ' ? 'vm-badge-vermilion' : ''}`}
                    style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}
                    title={`Cung Can ${palace.stemVi} tự ${th.transform} (${th.starName})`}
                  >
                    Tự {th.transform.replace('Hóa ', '')} ↑
                  </span>
                ))}
                {cellLocKyFlows.slice(0, 3).map((inc, idx) => (
                  <span
                    key={`lk-${inc.fromBranchIndex}-${inc.transform}-${idx}`}
                    className={`vm-badge ${inc.transform === 'Hóa Kỵ' ? 'vm-badge-vermilion' : 'vm-badge-consensus'}`}
                    style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}
                    title={`${inc.fromPalaceName} (${inc.fromStemVi}) phi ${inc.transform} (${inc.starName} · ${inc.relation === 'NHAP_CUNG' ? 'Nhập' : 'Xung'})`}
                  >
                    {inc.fromPalaceName}→{inc.transform.replace('Hóa ', '')}
                  </span>
                ))}
                {showDongHanBadge && sheet.dongHan?.activeEntry && (
                  <span className="vm-badge vm-badge-gold" style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}>
                    Đồng hạn {sheet.dongHan.activeEntry.nominalAge}t
                  </span>
                )}
                {isActiveDaiHan && (
                  <span className="vm-badge vm-badge-gold" style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}>
                    ĐH {palace.daiHanStartAge}–{palace.daiHanEndAge}t
                  </span>
                )}
                {isLuuNien && (
                  <span className="vm-badge vm-badge-vermilion" style={{ fontSize: '0.75rem', padding: '0.05rem 0.35rem' }}>
                    LN {effectiveTargetYear}
                  </span>
                )}
                {dvSihuaTags.map((tag) => (
                  <span
                    key={`dv-sh-${tag}`}
                    className="vm-badge vm-badge-gold"
                    style={{ fontSize: '0.75rem', padding: '0.05rem 0.32rem' }}
                    title={`Đại Hạn ${tag}`}
                  >
                    {tag}
                  </span>
                ))}
                {lnSihuaTags.map((tag) => (
                  <span
                    key={`ln-sh-${tag}`}
                    className="vm-badge vm-badge-vermilion"
                    style={{ fontSize: '0.75rem', padding: '0.05rem 0.32rem' }}
                    title={`Lưu Niên ${effectiveTargetYear} ${tag}`}
                  >
                    {tag}
                  </span>
                ))}
                {visibleLuuDongTinh.length > 0 && (
                  <span className="mono" style={{ fontSize: '0.75rem' }} title={visibleLuuDongTinh.join(', ')}>
                    {visibleLuuDongTinh.map((st, idx) => (
                      <span key={`${st}-${idx}`}>
                        {idx > 0 ? ' · ' : ''}
                        <span className={`elem-${resolveStarElement(st, palace.branchIndex)}`}>{st}</span>
                      </span>
                    ))}
                  </span>
                )}
              </div>
            )}

            {(dvRoleShort || lnRoleShort) && (
              <div
                className="mono laso-overlay-roles"
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '0.3rem',
                  fontSize: '0.75rem',
                  color: 'var(--ink-muted)',
                  marginBottom: '0.15rem',
                }}
              >
                <span
                  style={
                    dvRoleShort === 'Mệnh'
                      ? { fontWeight: 700, color: 'var(--astral-gold-ink)' }
                      : undefined
                  }
                >
                  {dvRoleShort ? `ĐV.${dvRoleShort}` : ''}
                </span>
                <span>{lnRoleShort ? `LN.${lnRoleShort}` : ''}</span>
              </div>
            )}

            <div className="laso-palace-foot">
              <span className={`laso-canchi-mobile ${isPhiTinh ? 'is-phi-stem' : ''}`}>
                {palace.stemVi[0]}.{palace.branchVi}
              </span>
              {!isPhiTinh ? (
                <span className={`laso-foot-ring-label elem-${resolveStarElement(palace.thaiTueLabel, palace.branchIndex)}`}>
                  {palace.thaiTueLabel}
                </span>
              ) : (
                <span className="laso-foot-ring-label" style={{ fontWeight: 700, color: 'var(--ink-secondary)' }}>
                  Can {palace.stemVi}
                </span>
              )}
              <span style={{ display: 'inline-flex', gap: '0.2rem', alignItems: 'center' }}>
                {palace.tuanTrung && (
                  <span className="tuan-triet-pill laso-inline-tt">
                    T
                  </span>
                )}
                {palace.trietLo && (
                  <span className="tuan-triet-pill triet laso-inline-tt">
                    Tr
                  </span>
                )}
              </span>
              {!isPhiTinh && (
                <span
                  className={`laso-foot-ring-label elem-${resolveStarElement(palace.trangSinhLabel, palace.branchIndex)}`}
                  style={{ fontWeight: 600 }}
                >
                  {palace.trangSinhLabel}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Tuần / Triệt Seam Bridges (zIndex 6 above SVG sightlines and Thiên Bàn text; desktop/full-grid only) */}
        {sameTuanTriet && tuanBridgeAnchor.hostBranch === palace.branchIndex && (
          <div
            className="laso-seam-bridge"
            style={{
              position: 'absolute',
              zIndex: 6,
              pointerEvents: 'none',
              ...tuanBridgeAnchor.style,
            }}
          >
            <span className="tuan-triet-pill triet">TUẦN · TRIỆT</span>
          </div>
        )}
        {!sameTuanTriet && tuanBridgeAnchor.hostBranch === palace.branchIndex && (
          <div
            className="laso-seam-bridge"
            style={{
              position: 'absolute',
              zIndex: 6,
              pointerEvents: 'none',
              ...tuanBridgeAnchor.style,
            }}
          >
            <span className="tuan-triet-pill">TUẦN</span>
          </div>
        )}
        {!sameTuanTriet && trietBridgeAnchor.hostBranch === palace.branchIndex && (
          <div
            className="laso-seam-bridge"
            style={{
              position: 'absolute',
              zIndex: 6,
              pointerEvents: 'none',
              ...trietBridgeAnchor.style,
            }}
          >
            <span className="tuan-triet-pill triet">TRIỆT</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={studioMode ? 'vm-studio-sheet-root' : undefined}
      style={{ display: 'flex', flexDirection: 'column', gap: studioMode ? '0.35rem' : '0.65rem' }}
    >
      {studioMode ? (
        <ChartToolbar
          activeSilo={effectiveSilo}
          targetYear={effectiveTargetYear}
          consensusMode={consensusMode}
          hasSihuaFork={hasSihuaFork}
          forkedStars={forkedStars}
          showDualDiff={showDualDiff}
          showDaiVanScrubber={showDaiVanScrubber}
          showDvMenhOverlay={showDvMenhOverlay}
          showDvSihuaOverlay={showDvSihuaOverlay}
          showLnSihuaOverlay={showLnSihuaOverlay}
          zoomPct={zoomPct}
          mobileBoardMode={mobileBoardMode}
          onToggleSilo={onToggleSilo}
          onChangeTargetYear={onChangeTargetYear}
          onToggleDualDiff={onToggleDualDiff}
          onToggleDaiVanScrubber={() => setShowDaiVanScrubber((v) => !v)}
          onToggleDvMenh={() => setShowDvMenhOverlay((v) => !v)}
          onToggleDvSihua={() => setShowDvSihuaOverlay((v) => !v)}
          onToggleLnSihua={() => setShowLnSihuaOverlay((v) => !v)}
          onChangeZoomPct={handleChangeZoomPct}
          onChangeMobileBoardMode={handleChangeMobileBoardMode}
          onEditProfile={onEditProfile}
          onPrint={onPrint}
          onOpenPoster={onOpenPoster}
          onOpenShare={onOpenShare}
          onOpenXRay={onOpenXRay}
        />
      ) : (
        <>
          {/* Compact 1-Row Chart Bar */}
      <div className="vm-chart-bar">
        <div className="vm-chart-bar-left">
          <span className="vm-badge vm-badge-gold mono vm-chart-school-pill">
            {getSchoolShortLabel(effectiveSilo)} · {effectiveTargetYear}
          </span>
          {!consensusMode && (
            <span
              className="vm-badge vm-badge-vermilion vm-chart-fork-pill"
              title={
                hasSihuaFork && forkedStars.length > 0
                  ? `Khác Tứ Hóa: ${forkedStars.join(', ')}`
                  : 'Có điểm khác giữa 2 phái'
              }
            >
              Khác 2 phái
            </span>
          )}
        </div>

        <div className="vm-chart-bar-right">
          {onEditProfile && (
            <button
              type="button"
              className="vm-btn vm-btn-sm vm-chart-bar-btn"
              aria-label="Sửa thông tin lá số"
              onClick={onEditProfile}
            >
              <Edit3 size={14} strokeWidth={1.6} aria-hidden="true" />
              <span>Sửa</span>
            </button>
          )}
          {onCopyAiPrompt && (
            <button
              type="button"
              data-testid="chart-bar-copy-ai-btn"
              className={`vm-btn vm-btn-sm vm-chart-bar-btn vm-chart-bar-desktop-only ${copiedAiPromptToast ? 'vm-btn-ink' : ''}`}
              title="Sao chép hồ sơ Markdown (<4KB) để dán vào ChatGPT, Claude, Gemini, Cursor..."
              onClick={onCopyAiPrompt}
            >
              {copiedAiPromptToast ? (
                <Check size={14} strokeWidth={1.6} aria-hidden="true" />
              ) : (
                <Bot size={14} strokeWidth={1.6} aria-hidden="true" />
              )}
              <span>{copiedAiPromptToast ? 'Đã sao chép AI!' : 'Copy cho AI Thầy Số'}</span>
            </button>
          )}
          <button
            type="button"
            data-testid="chart-customize-trigger"
            className={`vm-btn vm-btn-sm vm-chart-bar-btn ${isCustomizeOpen ? 'vm-btn-ink' : ''}`}
            aria-expanded={isCustomizeOpen}
            aria-haspopup="dialog"
            onClick={() => setIsCustomizeOpen((v) => !v)}
          >
            <SlidersHorizontal size={14} strokeWidth={1.6} aria-hidden="true" />
            <span>Tùy chỉnh ▾</span>
          </button>
        </div>
      </div>

      {/* Customize Popover (Desktop) / Bottom Sheet (Mobile) */}
      {isCustomizeOpen && (
        <div
          className="vm-customize-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeCustomize();
            }
          }}
        >
          <div
            ref={customizeDialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="vm-customize-title"
            className="vm-customize-sheet"
          >
            <div className="vm-customize-head">
              <div>
                <h2 id="vm-customize-title" className="vm-customize-title">
                  Tùy chỉnh Địa Bàn &amp; Lớp phủ
                </h2>
                <p className="vm-customize-sub">
                  Chọn trường phái, lớp vận hạn và chế độ hiển thị lá số.
                </p>
              </div>
              <button
                type="button"
                className="vm-btn vm-btn-sm"
                aria-label="Đóng bảng tùy chỉnh"
                style={{ minWidth: '44px', minHeight: '44px', padding: '0.4rem' }}
                onClick={closeCustomize}
              >
                <X size={18} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>

            {/* Section 1: Trường phái Tử Vi */}
            <section className="vm-customize-section">
              <div className="vm-customize-section-label">Trường phái Tử Vi</div>
              {onToggleSilo && (
                <div
                  role="group"
                  aria-label="Chọn trường phái Tử Vi"
                  className="vm-customize-btn-row"
                >
                  <button
                    type="button"
                    aria-pressed={effectiveSilo === 'nam-phai'}
                    className={`vm-btn vm-btn-sm ${effectiveSilo === 'nam-phai' ? 'vm-btn-ink' : ''}`}
                    style={{ minHeight: '44px' }}
                    onClick={() => onToggleSilo('nam-phai')}
                  >
                    Nam Phái (VN)
                  </button>
                  <button
                    type="button"
                    aria-pressed={effectiveSilo === 'toan-thu'}
                    className={`vm-btn vm-btn-sm ${effectiveSilo === 'toan-thu' ? 'vm-btn-ink' : ''}`}
                    style={{ minHeight: '44px' }}
                    onClick={() => onToggleSilo('toan-thu')}
                  >
                    Đẩu Số Toàn Thư
                  </button>
                  <button
                    type="button"
                    aria-pressed={effectiveSilo === 'bac-phai-phi-tinh'}
                    className={`vm-btn vm-btn-sm ${effectiveSilo === 'bac-phai-phi-tinh' ? 'vm-btn-ink' : ''}`}
                    style={{ minHeight: '44px' }}
                    onClick={() => onToggleSilo('bac-phai-phi-tinh')}
                  >
                    Bắc Phái Phi Tinh
                  </button>
                </div>
              )}

              <div className="vm-customize-btn-row" style={{ alignItems: 'center' }}>
                {consensusMode ? (
                  <span className="vm-badge vm-badge-consensus">Hai phái đọc giống nhau</span>
                ) : (
                  <span className="vm-badge vm-badge-vermilion" title={forkedStars.join(', ')}>
                    Có điểm khác giữa 2 phái{hasSihuaFork && forkedStars.length > 0 ? `: ${forkedStars.join(', ')}` : ''}
                  </span>
                )}
                {onToggleDualDiff && (
                  <button
                    type="button"
                    aria-pressed={showDualDiff}
                    className={`vm-btn vm-btn-sm ${showDualDiff ? 'vm-btn-primary' : ''}`}
                    style={{ minHeight: '44px' }}
                    onClick={onToggleDualDiff}
                  >
                    {showDualDiff ? (
                      <Check size={14} strokeWidth={1.5} aria-hidden="true" />
                    ) : (
                      <ArrowLeftRight size={14} strokeWidth={1.5} aria-hidden="true" />
                    )}
                    <span>{showDualDiff ? 'Đang so sánh 2 trường phái' : 'So sánh Nam / Bắc Phái'}</span>
                  </button>
                )}
              </div>
            </section>

            {/* Section 2: Vận hạn & Lớp phủ (all default false) */}
            <section className="vm-customize-section">
              <div className="vm-customize-section-label">Vận hạn &amp; Lớp phủ</div>
              {onChangeTargetYear && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <label htmlFor="vm-target-year" className="mono" style={{ fontSize: '0.8125rem', color: 'var(--ink-secondary)' }}>
                    Năm xem hạn (Lưu Niên · {eastAsianAge} tuổi Âm):
                  </label>
                  <select
                    id="vm-target-year"
                    className="vm-select mono h-[44px]"
                    style={{ width: 'auto', minHeight: '44px', height: '44px', padding: '0.35rem 0.65rem' }}
                    value={effectiveTargetYear}
                    onChange={(e) => onChangeTargetYear(Number(e.target.value))}
                  >
                    {(() => {
                      const currentYear = new Date().getFullYear();
                      const years = Array.from({ length: 11 }, (_, idx) => currentYear - 2 + idx);
                      if (!years.includes(effectiveTargetYear)) {
                        years.push(effectiveTargetYear);
                        years.sort((a, b) => a - b);
                      }
                      return years.map((y) => {
                        const stem = STEMS_VI[((y - 4) % 10 + 10) % 10] ?? '';
                        const branch = BRANCHES_VI[((y - 4) % 12 + 12) % 12] ?? '';
                        return (
                          <option key={y} value={y}>
                            {y} · {stem} {branch}
                          </option>
                        );
                      });
                    })()}
                  </select>
                </div>
              )}

              <div className="vm-customize-btn-row">
                <button
                  type="button"
                  aria-pressed={showDaiVanScrubber}
                  className={`vm-btn vm-btn-sm ${showDaiVanScrubber ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px' }}
                  onClick={() => setShowDaiVanScrubber((v) => !v)}
                >
                  Thanh 10 Đại Vận (100 năm)
                </button>
                <button
                  type="button"
                  aria-pressed={showDvMenhOverlay}
                  className={`vm-btn vm-btn-sm ${showDvMenhOverlay ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px' }}
                  onClick={() => setShowDvMenhOverlay((v) => !v)}
                >
                  Hiện ĐV.Mệnh
                </button>
                <button
                  type="button"
                  aria-pressed={showDvSihuaOverlay}
                  className={`vm-btn vm-btn-sm ${showDvSihuaOverlay ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px' }}
                  onClick={() => setShowDvSihuaOverlay((v) => !v)}
                >
                  Hiện ĐV.Tứ Hóa
                </button>
                <button
                  type="button"
                  aria-pressed={showLnSihuaOverlay}
                  className={`vm-btn vm-btn-sm ${showLnSihuaOverlay ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px' }}
                  onClick={() => setShowLnSihuaOverlay((v) => !v)}
                >
                  Hiện LN.Tứ Hóa
                </button>
              </div>
            </section>

            {/* Section 3: Hiển thị & Thu phóng */}
            <section className="vm-customize-section">
              <div className="vm-customize-section-label">Hiển thị &amp; Thu phóng</div>
              <div className="vm-customize-btn-row" role="group" aria-label="Chế độ hiển thị Địa Bàn">
                <button
                  type="button"
                  aria-pressed={mobileBoardMode === 'overview'}
                  className={`vm-btn vm-btn-sm ${mobileBoardMode === 'overview' ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px' }}
                  onClick={() => {
                    setMobileBoardMode('overview');
                    setZoomPct(100);
                  }}
                >
                  Tổng quan 4×4 (Vừa màn hình)
                </button>
                <button
                  type="button"
                  aria-pressed={mobileBoardMode === 'full-grid'}
                  className={`vm-btn vm-btn-sm ${mobileBoardMode === 'full-grid' ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px' }}
                  onClick={() => setMobileBoardMode('full-grid')}
                >
                  Bảng 4×4 đầy đủ (Thu phóng)
                </button>
                <button
                  type="button"
                  aria-pressed={mobileBoardMode === 'cards'}
                  className={`vm-btn vm-btn-sm ${mobileBoardMode === 'cards' ? 'vm-btn-ink' : ''}`}
                  style={{ minHeight: '44px' }}
                  onClick={() => setMobileBoardMode('cards')}
                >
                  Thẻ đọc dọc
                </button>
              </div>

              <div
                role="group"
                aria-label="Thu phóng bản đồ 12 cung"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}
              >
                <ZoomIn size={16} strokeWidth={1.5} aria-hidden="true" style={{ color: 'var(--ink-muted)' }} />
                {([100, 125, 150] as const).map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    aria-pressed={zoomPct === pct}
                    className={`vm-btn vm-btn-sm ${zoomPct === pct ? 'vm-btn-ink' : ''}`}
                    style={{ minHeight: '44px', minWidth: '44px', padding: '0.35rem 0.65rem' }}
                    onClick={() => handleChangeZoomPct(pct)}
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </section>

            {/* Section 4: Xuất & Chia sẻ */}
            {(onOpenPoster || onCopyShareUrl || onOpenShare || onCopyAiPrompt) && (
              <section className="vm-customize-section">
                <div className="vm-customize-section-label">Xuất &amp; Chia sẻ</div>
                <div className="vm-customize-btn-row">
                  {onOpenPoster && (
                    <button
                      type="button"
                      className="vm-btn vm-btn-sm"
                      style={{ minHeight: '44px' }}
                      onClick={() => {
                        closeCustomize();
                        onOpenPoster();
                      }}
                    >
                      <FileImage size={15} strokeWidth={1.5} aria-hidden="true" />
                      <span>Lưu ảnh lá số (.PNG / .SVG)</span>
                    </button>
                  )}
                  {(onCopyShareUrl || onOpenShare) && (
                    <button
                      type="button"
                      className="vm-btn vm-btn-primary vm-btn-sm"
                      style={{ minHeight: '44px' }}
                      onClick={() => {
                        if (onCopyShareUrl) {
                          onCopyShareUrl();
                        } else {
                          onOpenShare?.();
                        }
                      }}
                    >
                      <Link2 size={15} strokeWidth={1.5} aria-hidden="true" />
                      <span>{copiedUrlToast ? 'Đã sao chép liên kết!' : 'Chia sẻ liên kết'}</span>
                    </button>
                  )}
                  {onCopyAiPrompt && (
                    <button
                      type="button"
                      data-testid="chart-copy-ai-prompt-btn"
                      className={`vm-btn vm-btn-sm ${copiedAiPromptToast ? 'vm-btn-ink' : ''}`}
                      style={{ minHeight: '44px' }}
                      onClick={onCopyAiPrompt}
                    >
                      {copiedAiPromptToast ? (
                        <Check size={15} strokeWidth={1.5} aria-hidden="true" />
                      ) : (
                        <Bot size={15} strokeWidth={1.5} aria-hidden="true" />
                      )}
                      <span>
                        {copiedAiPromptToast ? 'Đã sao chép cho AI Thầy Số!' : 'Copy cho AI Thầy Số'}
                      </span>
                    </button>
                  )}
                </div>
                {onToggleShareMask && (
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      minHeight: '44px',
                      cursor: 'pointer',
                      fontSize: '0.875rem',
                      color: 'var(--ink-secondary)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(shareMaskName)}
                      onChange={(e) => onToggleShareMask(e.target.checked)}
                    />
                    <span>Ẩn họ tên thật khi chia sẻ &amp; xuất AI</span>
                  </label>
                )}
              </section>
            )}
          </div>
        </div>
      )}
        </>
      )}

      {/* Mobile View Mode Switcher: Crisp Palace Cards vs Scrollable 4x4 Grid */}
      <div
        className="vm-print-hide flex md:hidden items-center gap-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] p-1"
        role="group"
        aria-label="Chế độ xem Lá Số trên điện thoại"
      >
        <button
          type="button"
          aria-pressed={mobileBoardMode === 'cards'}
          onClick={() => {
            setMobileBoardMode('cards');
            setZoomPct(100);
          }}
          className={`flex-1 min-h-[44px] rounded-md text-xs font-semibold transition-colors cursor-pointer ${
            mobileBoardMode === 'cards'
              ? 'border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
              : 'border border-transparent bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)]'
          }`}
        >
          Thẻ Cung
        </button>
        <button
          type="button"
          aria-pressed={mobileBoardMode !== 'cards'}
          onClick={() => {
            setMobileBoardMode(zoomPct > 100 ? 'full-grid' : 'overview');
          }}
          className={`flex-1 min-h-[44px] rounded-md text-xs font-semibold transition-colors cursor-pointer ${
            mobileBoardMode !== 'cards'
              ? 'border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
              : 'border border-transparent bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)]'
          }`}
        >
          Lưới 4×4
        </button>
      </div>

      {/* Mobile Vertical Card Deck (hidden unless 'cards' mode is chosen) */}
      <div className={mobileBoardMode === 'cards' ? 'vm-mobile-deck-visible' : 'vm-mobile-deck-hidden'}>
        <MobilePalaceDeck
          sheet={sheet}
          selectedBranch={activeBranch}
          activeDaiHanBranch={effectiveDaiHanBranch}
          showDvMenhOverlay={showDvMenhOverlay}
          showLnSihuaOverlay={showLnSihuaOverlay}
          daiHanSihuaByBranch={daiHanSihuaByBranch}
          luuNienSihuaByBranch={luuNienSihuaByBranch}
          palaceScores={palaceScores}
          onSelectBranch={handlePreviewBranch}
          onOpenDrawer={handleSelectPalace}
        />
      </div>

      {/* 4x4 Traditional 12-Palace Địa Bàn + Center 2x2 Thiên Bàn */}
      <div
        className={`laso-sheet-wrap laso-scroll-wrap ${
          mobileBoardMode === 'full-grid' ? 'vm-force-grid-mobile' : ''
        } ${mobileBoardMode === 'cards' ? 'vm-hide-grid' : ''}`}
        style={{
          maxWidth: '100%',
          overflowX: mobileBoardMode === 'overview' && zoomPct === 100 ? 'clip' : 'auto',
          paddingTop: studioMode ? '2px' : '8px',
          paddingBottom: studioMode ? '2px' : '12px',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        <div
          ref={gridRef}
          data-testid="astrolabe-grid"
          className={`laso-grid ${studioMode ? 'vm-studio-laso-grid ' : ''}${
            mobileBoardMode === 'overview' ? 'is-mobile-overview' : ''
          }`}
          style={{
            position: 'relative',
            isolation: 'isolate',
            width: zoomPct === 100 ? '100%' : `${zoomPct}%`,
            minWidth: zoomPct === 100 ? undefined : `${zoomPct}%`,
          }}
        >
          {ORDERED_GRID_BRANCHES.map((bIdx) => renderPalaceCell(sheet.palacesByBranch[bIdx]!))}

          {/* Tam Phương Tứ Chính Sightlines (animate opacity only so non-scaling-stroke never breaks dasharray lengths) */}
          {sightlineData && activeBranch !== null && (
            <>
              <svg
                data-testid="laso-sightlines"
                viewBox="0 0 400 400"
                preserveAspectRatio="none"
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  pointerEvents: 'none',
                  zIndex: 3,
                }}
              >
                <g key={`sightlines-${activeBranch}`}>
                  <m.path
                    d={sightlineData.tamHopPath1}
                    fill="none"
                    stroke="var(--vermilion-anchor)"
                    strokeWidth="1.5"
                    strokeOpacity={isPhiTinh ? '0.26' : '0.62'}
                    vectorEffect="non-scaling-stroke"
                    initial={shouldReduceMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                  />
                  <m.path
                    d={sightlineData.tamHopPath2}
                    fill="none"
                    stroke="var(--vermilion-anchor)"
                    strokeWidth="1.5"
                    strokeOpacity={isPhiTinh ? '0.26' : '0.62'}
                    vectorEffect="non-scaling-stroke"
                    initial={shouldReduceMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                  />
                  <m.path
                    d={sightlineData.tamHopChord}
                    fill="none"
                    stroke="var(--vermilion-anchor)"
                    strokeWidth="1.1"
                    strokeOpacity={isPhiTinh ? '0.18' : '0.38'}
                    vectorEffect="non-scaling-stroke"
                    initial={shouldReduceMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                  />
                  <m.path
                    d={sightlineData.xungChieuPath}
                    fill="none"
                    stroke="var(--astral-gold)"
                    strokeWidth="1.5"
                    strokeDasharray="5 5"
                    strokeOpacity={isPhiTinh ? '0.35' : '0.85'}
                    vectorEffect="non-scaling-stroke"
                    initial={shouldReduceMotion ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
                  />
                </g>
              </svg>

              {/* True circular vertex anchor dots (unaffected by SVG preserveAspectRatio="none") */}
              <div
                className="laso-vertex-anchors"
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: 0,
                  pointerEvents: 'none',
                  zIndex: 3,
                }}
              >
                {sightlineData.anchors.map((a) => (
                  <span
                    key={a.key}
                    style={{
                      position: 'absolute',
                      left: a.left,
                      top: a.top,
                      width: `${a.size}px`,
                      height: `${a.size}px`,
                      borderRadius: '999px',
                      background: a.color,
                      opacity: isPhiTinh ? a.opacity * 0.45 : a.opacity,
                      transform: 'translate(-50%, -50%)',
                    }}
                  />
                ))}
              </div>
            </>
          )}

          {/* Bắc Phái Phi Tinh Directional Lộc–Kỵ Flight Arrows */}
          {isPhiTinh && phiArrowPaths.length > 0 && (
            <svg
              data-testid="laso-phi-tinh-arrows"
              viewBox={`0 0 ${gridSize.w} ${gridSize.h}`}
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                zIndex: 3,
              }}
            >
              <defs>
                <marker
                  id="vm-phi-arrow-loc"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="var(--elem-moc)" />
                </marker>
                <marker
                  id="vm-phi-arrow-ky"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 1 1.5 L 9 5 L 1 8.5 z" fill="var(--vermilion-anchor)" />
                </marker>
              </defs>
              <g key={`phi-arrows-${activeBranch}`}>
                {phiArrowPaths.map((arc) => {
                  const isLoc = arc.transform === 'Hóa Lộc';
                  return (
                    <path
                      key={arc.key}
                      data-phi-kind={arc.kind}
                      data-phi-transform={arc.transform}
                      d={arc.d}
                      fill="none"
                      stroke={isLoc ? 'var(--elem-moc)' : 'var(--vermilion-anchor)'}
                      strokeWidth={arc.kind === 'IN' ? '1.85' : '1.45'}
                      strokeOpacity={arc.kind === 'IN' ? '0.88' : '0.72'}
                      strokeDasharray={arc.kind === 'OUT' ? '5 3' : undefined}
                      markerEnd={isLoc ? 'url(#vm-phi-arrow-loc)' : 'url(#vm-phi-arrow-ky)'}
                    />
                  );
                })}
              </g>
            </svg>
          )}

          {/* Center 2x2 Thiên Bàn (Archival Dossier Plaque; transparent content z=4 over SVG z=3) */}
          <div className="laso-center">
            <div className="laso-center-content">
              {/* Concise Mobile Overview Thiên Bàn */}
              <div className="laso-center-mobile-summary">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px', flexWrap: 'wrap' }}>
                  <span className="vm-badge vm-badge-vermilion" style={{ fontSize: '0.625rem', padding: '1px 5px' }}>
                    THIÊN BÀN
                  </span>
                  <span className="mono" style={{ fontSize: '0.625rem', fontWeight: 700, color: 'var(--astral-gold-ink)' }}>
                    {getSchoolShortLabel(effectiveSilo)}
                  </span>
                </div>
                <strong className="laso-center-mobile-name">
                  {profileName?.trim() || 'Lá Số Cá Nhân'}
                </strong>
                <div className="mono laso-center-mobile-meta">
                  {gender === 'male' ? 'Nam' : 'Nữ'} · {sheet.cucNameVi}
                </div>
                {temporal && (
                  <div className="mono laso-center-mobile-meta">
                    ÂL {temporal.lunarActive.lunarDay}/{temporal.lunarActive.lunarMonth}
                    {temporal.lunarActive.isLeapMonth ? 'N' : ''}/{temporal.lunarActive.lunarYear} ·{' '}
                    <span style={{ color: 'var(--vermilion-ink)', fontWeight: 700 }}>
                      {temporal.trueSolarTime.formattedTime} ({temporal.trueSolarTime.shichenBranchVi})
                    </span>
                  </div>
                )}
                <div className="laso-center-mobile-meta">
                  M.Chủ: {sheet.menhChu} · T.Chủ: {sheet.thanChu}
                  {isPhiTinh && sheet.laiNhanCung
                    ? ` · Lai Nhân: ${sheet.laiNhanCung.primaryPalaceName} (${sheet.laiNhanCung.stemVi[0]}.${sheet.laiNhanCung.primaryBranchVi})`
                    : ''}
                </div>
                {isPhiTinh && focusedPalace && focusedLocKyFlows.length > 0 && (
                  <div className="mono laso-center-mobile-meta" style={{ color: 'var(--vermilion-ink)', fontWeight: 600 }}>
                    {focusedPalace.palaceName}: {focusedLocKyFlows.slice(0, 2).map((f) => `${f.fromPalaceName}→${f.transform.replace('Hóa ', '')}`).join(', ')}
                  </div>
                )}
                <div className="laso-center-mobile-hint">
                  Chạm cung để xem sâu
                </div>
              </div>

              {/* Full Desktop / Full-Grid Thiên Bàn */}
              <div className="laso-center-desktop-wrap">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <span className="vm-section-index">
                      LÁ SỐ 12 CUNG · {sheet.siloLabelVi.toUpperCase()}
                    </span>
                    {showScholarlyXRay ? (
                      <span className="sovana-badge">
                        <Compass size={14} strokeWidth={1.5} aria-hidden="true" />
                        <span>THIÊN BÀN GỐC</span>
                      </span>
                    ) : (
                      <span className="vm-badge vm-badge-vermilion">
                        <Compass size={14} strokeWidth={1.5} aria-hidden="true" />
                        <span>THIÊN BÀN</span>
                      </span>
                    )}
                  </div>

                  <h3 style={{ margin: '0.4rem 0 0.2rem', fontSize: '1.125rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
                    {profileName?.trim() || 'Lá Số Cá Nhân'}
                  </h3>
                  <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                    {sheet.yinYangLabelVi ?? (gender === 'male' ? 'Nam Mạng' : 'Nữ Mạng')}
                    {sheet.amDuongLyVi ? ` (${sheet.amDuongLyVi})` : ''}
                    {temporal ? ` · Năm ${temporal.pillars.lunarYearPillar.labelVi}` : ''} ·{' '}
                    {sheet.napAmVi} · <strong>{sheet.cucNameVi}</strong>
                    {sheet.menhCucRelationVi ? ` (${sheet.menhCucRelationVi})` : ''}
                  </div>
                </div>

                <dl
                  className="laso-center-desktop-dl"
                  style={{
                    margin: 0,
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '0.5rem 0.85rem',
                    paddingTop: '0.65rem',
                    borderTop: '1px solid var(--border-fine)',
                    fontSize: '0.8125rem',
                  }}
                >
                  {temporal && (
                    <div>
                      <dt style={{ color: 'var(--ink-muted)', fontSize: '0.75rem' }}>Dương lịch gốc:</dt>
                      <dd className="mono" style={{ margin: 0, fontWeight: 600, fontSize: '0.75rem' }}>
                        {temporal.inputEcho.isoWallClock.replace('T', ' ')} ({temporal.timezone.utcOffsetLabel})
                      </dd>
                    </div>
                  )}
                  {temporal && (
                    <div>
                      <dt style={{ color: 'var(--ink-muted)', fontSize: '0.75rem' }}>Giờ Mặt Trời Thật:</dt>
                      <dd className="mono" style={{ margin: 0, fontWeight: 700, fontSize: '0.75rem', color: 'var(--vermilion-ink)' }}>
                        {temporal.trueSolarTime.formattedTime} (Giờ {temporal.trueSolarTime.shichenBranchVi})
                      </dd>
                    </div>
                  )}
                  {temporal && (
                    <div>
                      <dt style={{ color: 'var(--ink-muted)', fontSize: '0.75rem' }}>
                        Âm lịch ({formatCalendarModeVi(temporal.lunarActive.calendarMode)}):
                      </dt>
                      <dd className="mono" style={{ margin: 0, fontWeight: 600, fontSize: '0.75rem' }}>
                        {temporal.lunarActive.lunarDay}/{temporal.lunarActive.lunarMonth}
                        {temporal.lunarActive.isLeapMonth ? ' (Nhuận)' : ''}/{temporal.lunarActive.lunarYear}
                      </dd>
                    </div>
                  )}
                  {temporal && (
                    <div>
                      <dt style={{ color: 'var(--ink-muted)', fontSize: '0.75rem' }}>Tọa độ nơi sinh:</dt>
                      <dd className="mono" style={{ margin: 0, fontWeight: 600, fontSize: '0.75rem' }}>
                        {temporal.location.lat.toFixed(3)}°N, {temporal.location.lon.toFixed(3)}°E
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt style={{ color: 'var(--ink-muted)', fontSize: '0.75rem' }}>
                      Mệnh Chủ / Thân Chủ{isPhiTinh && sheet.laiNhanCung ? ' / Lai Nhân' : ''}:
                    </dt>
                    <dd style={{ margin: 0, fontWeight: 600, fontSize: '0.8125rem' }}>
                      {sheet.menhChu} · {sheet.thanChu}
                      {isPhiTinh && sheet.laiNhanCung
                        ? ` · ${sheet.laiNhanCung.primaryPalaceName} (${sheet.laiNhanCung.stemVi[0]}.${sheet.laiNhanCung.primaryBranchVi})`
                        : ''}
                    </dd>
                  </div>
                  {temporal && (
                    <div>
                      <dt style={{ color: 'var(--ink-muted)', fontSize: '0.75rem' }}>Tứ Trụ Bát Tự:</dt>
                      <dd className="mono" style={{ margin: 0, fontWeight: 600, fontSize: '0.75rem' }}>
                        {temporal.pillars.baziYearPillar.labelVi} · {temporal.pillars.baziMonthPillar.labelVi} ·{' '}
                        {temporal.pillars.dayPillar.labelVi} · {temporal.pillars.hourPillar.labelVi}
                      </dd>
                    </div>
                  )}
                </dl>

                {isPhiTinh && focusedPalace && focusedLocKyFlows.length > 0 && (
                  <div
                    className="mono"
                    style={{
                      fontSize: '0.75rem',
                      color: 'var(--ink-secondary)',
                      paddingTop: '0.35rem',
                      borderTop: '1px dashed var(--border-fine)',
                    }}
                  >
                    <strong>Lộc–Kỵ nhập/xung {focusedPalace.palaceName}:</strong>{' '}
                    {focusedLocKyFlows
                      .slice(0, 4)
                      .map((inc) => `${inc.fromPalaceName} (${inc.fromStemVi})→${inc.transform.replace('Hóa ', '')} (${inc.starName})`)
                      .join(' · ')}
                  </div>
                )}

                <div
                  className="mono laso-center-desktop-foot"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '0.4rem',
                    fontSize: '0.75rem',
                    color: 'var(--ink-muted)',
                    borderTop: '1px solid var(--border-fine)',
                    paddingTop: '0.45rem',
                  }}
                >
                  <span>
                    {showScholarlyXRay && chartSha256
                      ? `SHA-256: ${chartSha256.slice(0, 16)}…`
                      : `Lưu Niên ${effectiveTargetYear} · ${sheet.luuNienSummary?.yearCanChiVi ?? ''}`}
                  </span>
                  {temporal && <span>Tiết khí: {temporal.solarTerm.termNameVi}</span>}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Ngũ Hành 5-Element Legend */}
      <div
        className="vm-ngu-hanh-legend"
        data-testid="ngu-hanh-legend"
        aria-label="Chú giải màu Ngũ Hành các sao"
      >
        <span className="vm-ngu-hanh-legend-label">Ngũ Hành:</span>
        <div className="vm-ngu-hanh-items">
          {FIVE_ELEMENTS_LIST.map((el) => (
            <span key={el} className={`vm-ngu-hanh-chip elem-pill-${el}`}>
              <span className="vm-ngu-hanh-dot" aria-hidden="true" />
              <span>{el}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Desktop Quick Bát Tự & 10-Đại-Vận Summary Bar (fills left column cleanly without adding clutter on mobile) */}
      {studioMode && !showDaiVanScrubber && daiHanCycles.length > 0 && (
        <section
          data-testid="desktop-chart-footer-summary"
          aria-label="Tóm tắt Tứ Trụ và lộ trình 10 Đại Vận"
          className="vm-print-hide hidden lg:flex flex-col gap-2 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--ink-secondary)] shadow-[var(--shadow-card)]"
        >
          {temporal && (
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-[var(--border-fine)] pb-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-[var(--ink-deep)]">Tứ Trụ:</span>
                <span className="mono font-medium text-[var(--ink-deep)]">
                  {temporal.pillars.baziYearPillar.labelVi} · {temporal.pillars.baziMonthPillar.labelVi} ·{' '}
                  {temporal.pillars.dayPillar.labelVi} · {temporal.pillars.hourPillar.labelVi}
                </span>
              </div>
              <span className="text-[11px] text-[var(--ink-muted)]">
                {sheet.napAmVi} · {sheet.cucNameVi} · Mệnh Chủ {sheet.menhChu}
              </span>
            </div>
          )}

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                10 Đại Vận (chọn để soi lớp vận hạn)
              </span>
              {selectedDaiHanBranch !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDaiHanBranch(null);
                    setShowDvMenhOverlay(false);
                    setShowDvSihuaOverlay(false);
                  }}
                  className="text-[11px] font-semibold text-[var(--vermilion-ink)] hover:underline cursor-pointer"
                >
                  Tắt lớp ĐV
                </button>
              )}
            </div>
            <div className="grid grid-cols-5 gap-1">
              {daiHanCycles.slice(0, 10).map((cycle) => {
                const isSelected = effectiveDaiHanBranch === cycle.branchIndex && (showDvMenhOverlay || selectedDaiHanBranch !== null);
                const isNow = cycle.isCurrent;
                return (
                  <button
                    key={cycle.branchIndex}
                    type="button"
                    aria-pressed={isSelected}
                    title={`Đại vận ${cycle.startAge}–${cycle.endAge} tuổi (${cycle.startYear}–${cycle.endYear}) · Cung ${cycle.palaceName}`}
                    onClick={() => {
                      if (selectedDaiHanBranch === cycle.branchIndex && showDvMenhOverlay) {
                        setSelectedDaiHanBranch(null);
                        setShowDvMenhOverlay(false);
                        setShowDvSihuaOverlay(false);
                      } else {
                        setSelectedDaiHanBranch(cycle.branchIndex);
                        setShowDvMenhOverlay(true);
                        setShowDvSihuaOverlay(true);
                      }
                    }}
                    className={
                      isSelected
                        ? 'flex flex-col items-start rounded-sm border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-1.5 py-1 text-left text-[11px] font-semibold text-[var(--vermilion-ink)] cursor-pointer'
                        : isNow
                          ? 'flex flex-col items-start rounded-sm border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-1.5 py-1 text-left text-[11px] font-semibold text-[var(--astral-gold-ink)] cursor-pointer'
                          : 'flex flex-col items-start rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/65 px-1.5 py-1 text-left text-[11px] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] cursor-pointer'
                    }
                  >
                    <span className="mono leading-tight">{cycle.startAge}–{cycle.endAge}t</span>
                    <span className="truncate w-full text-[10px] opacity-85">{cycle.palaceName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Optional 100-Year 10-Đại-Vận Interactive Timeline Scrubber (BELOW chart + legend when toggled ON) */}
      {showDaiVanScrubber && (
        <DaiVanTimelineScrubber
          cycles={daiHanCycles}
          selectedBranch={effectiveDaiHanBranch}
          currentBranch={serverActiveDaiHanBranch}
          showDvMenhOverlay={showDvMenhOverlay}
          showDvSihuaOverlay={showDvSihuaOverlay}
          activeTransforms={effectiveDaiHanTransforms}
          onSelectBranch={(b) => setSelectedDaiHanBranch(b)}
          onResetToCurrent={() => setSelectedDaiHanBranch(null)}
          onToggleDvMenh={() => setShowDvMenhOverlay((v) => !v)}
          onToggleDvSihua={() => setShowDvSihuaOverlay((v) => !v)}
        />
      )}

      {/* Slide-Over (Desktop) / Vaul Bottom-Sheet (Mobile Studio) Palace Deep-Dive Drawer */}
      {useVaulDrawerOnMobile ? (
        <Drawer
          open={Boolean(drawerPalace)}
          onOpenChange={(open) => {
            if (!open) setIsDrawerOpen(false);
          }}
        >
          {drawerPalace && (
            <DrawerContent data-testid="mobile-palace-vaul-drawer">
              <DrawerHeader className="relative pr-12">
                <DrawerTitle>
                  Cung {drawerPalace.palaceName} · {drawerPalace.stemVi} {drawerPalace.branchVi}
                </DrawerTitle>
                <DrawerDescription>
                  Đại hạn {drawerPalace.daiHanStartAge}–{drawerPalace.daiHanEndAge} tuổi ·{' '}
                  {drawerPalace.trangSinhLabel} · {drawerPalace.thaiTueLabel}
                </DrawerDescription>
                <button
                  type="button"
                  aria-label="Đóng ngăn giải nghĩa cung"
                  onClick={() => setIsDrawerOpen(false)}
                  className="absolute top-0 right-0 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] cursor-pointer"
                >
                  <X size={18} strokeWidth={1.5} aria-hidden="true" />
                </button>
              </DrawerHeader>
              <div className="py-3">
                <PalaceDetailContent
                  palace={drawerPalace}
                  sheet={sheet}
                  palaceScore={drawerPalaceScore}
                  provenanceChips={provenanceChips}
                  showScholarlyXRay={showScholarlyXRay}
                  onSelectBranch={handleSelectPalace}
                />
              </div>
            </DrawerContent>
          )}
        </Drawer>
      ) : !hideInternalDrawer ? (
        <SelectedPalaceDrawer
          palace={drawerPalace}
          sheet={sheet}
          palaceScore={drawerPalaceScore}
          provenanceChips={provenanceChips}
          showScholarlyXRay={showScholarlyXRay}
          onSelectBranch={handleSelectPalace}
          onClose={() => setIsDrawerOpen(false)}
        />
      ) : null}
    </div>
  );
}
