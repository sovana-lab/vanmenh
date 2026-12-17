import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import type { ReadingDocumentV2 } from '../../../../shared/contracts/index.js';
import { isXrayQueryEnabled } from '../lib/apiClient';
import type { ActiveSiloMode } from '../lib/urlState';
import { useDialogA11y } from '../lib/useDialogA11y';
import type {
  WebDaiHanCycleViewModel,
  WebExpertPalaceScore,
  WebProvenanceChip,
  WebTemporalViewModel,
  WebZiweiSheetViewModel,
} from '../types/viewModels';
import { DaiVanTimelineScrubber } from './DaiVanTimelineScrubber';
import { MobilePalaceDeck } from './MobilePalaceDeck';
import {
  ChartCustomizePopover,
  ChartToolbar,
  ConstellationIcon,
  YearCalendarPopover,
} from './studio/ChartToolbar';
import type { ToolbarMode } from '../lib/workspacePrefs';
import { CenterThienBan } from './palace-editorial/CenterThienBan';
import { ChartCustomizeSheet } from './palace-editorial/ChartCustomizeSheet';
import { DualLayerPalaceSheet } from './palace-editorial/DualLayerPalaceSheet';
import { PalaceCell } from './palace-editorial/PalaceCell';
import {
  CANONICAL_MOBILE_GRID_WIDTH,
  FIVE_ELEMENTS_LIST,
  MOBILE_MIN_GRID_WIDTH,
  ORDERED_GRID_BRANCHES,
  computePhiArrowPaths,
  computeSightlineData,
  getCellBridgeAnchor,
  type BoardViewMode,
} from './palace-editorial/palaceGeometry';
import { PalaceSightlineOverlay } from './palace-editorial/PalaceSightlineOverlay';

const SON_MAI_SIGHTLINE_LAYER_OPACITY = '0.58';

export interface PalaceEditorialSheetProps {
  profileName?: string;
  birthHour?: import('../lib/textDossier').BirthHourDescription;
  gender?: 'male' | 'female';
  sheet: WebZiweiSheetViewModel;
  temporal?: WebTemporalViewModel;
  readingDocument?: ReadingDocumentV2 | null;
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
  defaultShowAllStars?: boolean;
  studioMode?: boolean;
  hideInternalDrawer?: boolean;
  useVaulDrawerOnMobile?: boolean;
  toolbarMode?: ToolbarMode;
  inspectorOpen?: boolean;
  onToggleInspector?: () => void;
  onPrint?: () => void;
  onOpenXRay?: () => void;
}

function isCompactMobileViewport(): boolean {
  if (typeof window === 'undefined') return false;
  if (typeof window.innerWidth === 'number' && window.innerWidth > 0 && window.innerWidth < 768) {
    return true;
  }
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(max-width: 767px)').matches
  );
}

export function PalaceEditorialSheet({
  profileName = 'Hồ Sơ Lá Số',
  birthHour,
  gender = 'male',
  sheet,
  temporal,
  readingDocument = null,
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
  onOpenShare,
  shareOpen = false,
  shareMaskName = false,
  copiedUrlToast = false,
  copiedAiPromptToast = false,
  onEditProfile,
  defaultShowDaiVanScrubber = false,
  defaultShowDvOverlay = false,
  defaultShowLnOverlay = false,
  defaultShowAllStars,
  studioMode = false,
  hideInternalDrawer = false,
  useVaulDrawerOnMobile = false,
  toolbarMode = 'full',
  inspectorOpen = true,
  onToggleInspector,
  onPrint,
  onOpenXRay,
}: PalaceEditorialSheetProps) {
  const [internalBranch, setInternalBranch] = useState<number>(sheet.menhBranch);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [isCustomizeOpen, setIsCustomizeOpen] = useState<boolean>(false);
  const [zoomPct, setZoomPct] = useState<100 | 125 | 150>(100);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(isCompactMobileViewport);
  const [viewportW, setViewportW] = useState<number>(() =>
    typeof window !== 'undefined' && typeof window.innerWidth === 'number' && window.innerWidth > 0
      ? window.innerWidth
      : 390,
  );
  const [measuredWrapW, setMeasuredWrapW] = useState<number>(0);
  const [naturalGridHeight, setNaturalGridHeight] = useState<number>(0);
  const [mobileBoardMode, setMobileBoardMode] = useState<BoardViewMode>(() =>
    isCompactMobileViewport() ? 'cards' : 'overview',
  );
  const [mobileZoom, setMobileZoom] = useState<1 | 1.4 | 1.85>(1);
  const [selectedDaiHanBranch, setSelectedDaiHanBranch] = useState<number | null>(null);
  const [showDaiVanScrubber, setShowDaiVanScrubber] = useState<boolean>(defaultShowDaiVanScrubber);

  useEffect(() => {
    setShowDaiVanScrubber(defaultShowDaiVanScrubber);
  }, [defaultShowDaiVanScrubber]);
  const [showDvMenhOverlay, setShowDvMenhOverlay] = useState<boolean>(defaultShowDvOverlay);
  const [showDvSihuaOverlay, setShowDvSihuaOverlay] = useState<boolean>(defaultShowDvOverlay);
  const [showLnSihuaOverlay, setShowLnSihuaOverlay] = useState<boolean>(defaultShowLnOverlay);
  const [showBorrowedVcdStars, setShowBorrowedVcdStars] = useState<boolean>(false);
  const [showAllStars, setShowAllStars] = useState<boolean>(defaultShowAllStars ?? !studioMode);

  const shouldReduceMotion = Boolean(useReducedMotion());
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [gridSize, setGridSize] = useState<{ w: number; h: number }>({ w: 400, h: 400 });

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const syncViewport = () => {
      setIsMobileViewport(isCompactMobileViewport());
      if (typeof window.innerWidth === 'number' && window.innerWidth > 0) {
        setViewportW(window.innerWidth);
      }
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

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
    setInternalBranch(sheet.menhBranch);
    setIsDrawerOpen(false);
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

  const hasRenderableGrid = !sheet.isInvariantMasked && sheet.palacesByBranch.length >= 12;

  useEffect(() => {
    if (!hasRenderableGrid) return undefined;
    const wrapEl = wrapRef.current;
    if (!wrapEl) return undefined;

    const measureWrap = (entry?: ResizeObserverEntry) => {
      const entryW = entry?.contentRect?.width;
      const rawW =
        typeof entryW === 'number' && entryW > 0
          ? entryW
          : wrapEl.getBoundingClientRect().width || wrapEl.clientWidth;
      const nextW = Math.floor(rawW);
      if (nextW > 0) {
        setMeasuredWrapW((prev) => (prev === nextW ? prev : nextW));
      }
    };

    measureWrap();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        const matched = entries.find((e) => e.target === wrapEl) ?? entries[0];
        measureWrap(matched);
      });
      ro.observe(wrapEl);
      return () => ro.disconnect();
    }

    if (typeof window !== 'undefined') {
      const onResize = () => measureWrap();
      window.addEventListener('resize', onResize);
      return () => window.removeEventListener('resize', onResize);
    }

    return undefined;
  }, [hasRenderableGrid, mobileBoardMode, isMobileViewport]);

  useEffect(() => {
    if (!hasRenderableGrid) return undefined;
    const el = gridRef.current;
    if (!el) return undefined;
    const measure = (entry?: ResizeObserverEntry) => {
      const entryW = entry?.contentRect?.width ?? entry?.borderBoxSize?.[0]?.inlineSize;
      const w = el.clientWidth || (typeof entryW === 'number' ? Math.round(entryW) : 0);
      const natH =
        el.offsetHeight ||
        Math.ceil(
          entry?.borderBoxSize?.[0]?.blockSize ?? entry?.contentRect?.height ?? el.clientHeight,
        );
      const h = el.clientHeight || natH;
      if (w > 0 && h > 0) {
        setGridSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
      if (natH > 0) {
        setNaturalGridHeight((prev) => (prev === natH ? prev : natH));
      }
    };
    measure();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        const matched = entries.find((e) => e.target === el) ?? entries[0];
        measure(matched);
      });
      ro.observe(el);
      return () => ro.disconnect();
    }
    return undefined;
  }, [hasRenderableGrid, mobileBoardMode, isMobileViewport]);

  useEffect(() => {
    if (!hasRenderableGrid) return;
    const el = gridRef.current;
    if (!el) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    if (w > 0 && h > 0) {
      setGridSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    }
    const natH = el.offsetHeight || el.clientHeight;
    if (natH > 0) {
      setNaturalGridHeight((prev) => (prev === natH ? prev : natH));
    }
  }, [
    hasRenderableGrid,
    mobileBoardMode,
    zoomPct,
    mobileZoom,
    showAllStars,
    showDvMenhOverlay,
    showDvSihuaOverlay,
    showLnSihuaOverlay,
    showBorrowedVcdStars,
  ]);

  useLayoutEffect(() => {
    if (!hasRenderableGrid || typeof document === 'undefined') return undefined;
    const gridEl = gridRef.current;
    if (!gridEl) return undefined;

    const syncSightlineOpacity = () => {
      if (document.documentElement.getAttribute('data-theme') === 'hoang-giay') return;
      const svg = gridEl.querySelector<SVGSVGElement>('[data-testid="laso-sightlines"]');
      if (!svg) return;
      if (svg.getAttribute('data-sightline-opacity') !== SON_MAI_SIGHTLINE_LAYER_OPACITY) {
        svg.setAttribute('data-sightline-opacity', SON_MAI_SIGHTLINE_LAYER_OPACITY);
      }
      if (svg.style.opacity !== SON_MAI_SIGHTLINE_LAYER_OPACITY) {
        svg.style.opacity = SON_MAI_SIGHTLINE_LAYER_OPACITY;
      }
    };

    syncSightlineOpacity();
    if (typeof MutationObserver !== 'function') return undefined;

    const rootObserver = new MutationObserver(syncSightlineOpacity);
    rootObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });

    const gridObserver = new MutationObserver(syncSightlineOpacity);
    gridObserver.observe(gridEl, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-sightline-theme', 'data-sightline-opacity'],
    });

    return () => {
      rootObserver.disconnect();
      gridObserver.disconnect();
    };
  }, [hasRenderableGrid, selectedBranch, internalBranch, activeSilo, sheet.silo, mobileBoardMode]);

  if (!hasRenderableGrid) {
    return null;
  }

  const activeBranch = selectedBranch ?? internalBranch;
  const effectiveSilo = activeSilo ?? sheet.silo;
  const isPhiTinh = effectiveSilo === 'bac-phai-phi-tinh';

  const effectiveTargetYear =
    sheet.luuNienSummary?.targetYear ?? targetYear ?? new Date().getFullYear();
  const displayTargetYear = targetYear ?? effectiveTargetYear;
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
  const seamAnchors = sameTuanTriet ? [tuanBridgeAnchor] : [tuanBridgeAnchor, trietBridgeAnchor];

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

  function handleStepPalace(delta: -1 | 1) {
    if (activeBranch === null) return;
    const total = sheet.palacesByBranch.length || 12;
    const nextBranch = (activeBranch + delta + total) % total;
    handleSelectPalace(nextBranch);
  }

  function handleCycleMobileZoom() {
    setMobileZoom((prev) => (prev === 1 ? 1.4 : prev === 1.4 ? 1.85 : 1));
  }

  const xrayEnabled = isXrayQueryEnabled();
  const drawerPalace =
    isDrawerOpen && activeBranch !== null
      ? sheet.palacesByBranch[activeBranch] ?? null
      : null;
  const drawerPalaceScore =
    drawerPalace ? (palaceScoreByBranch.get(drawerPalace.branchIndex) ?? null) : null;
  const drawerPalaceReading =
    drawerPalace && readingDocument
      ? (readingDocument.palaceDetailsByBranch[drawerPalace.branchIndex] ?? null)
      : null;

  const focusedPalace = activeBranch !== null ? (sheet.palacesByBranch[activeBranch] ?? null) : null;
  const focusedPhiFlows =
    isPhiTinh && focusedPalace ? (focusedPalace.incomingPhiTinh ?? []) : [];
  const focusedLocKyFlows = focusedPhiFlows.filter(
    (inc) => inc.transform === 'Hóa Lộc' || inc.transform === 'Hóa Kỵ',
  );

  const sightlineData = computeSightlineData(activeBranch);
  const phiArrowPaths = computePhiArrowPaths(
    isPhiTinh,
    activeBranch,
    focusedPalace,
    focusedPhiFlows,
    sheet.palacesByBranch,
    gridSize,
  );

  function handleChangeMobileBoardMode(mode: BoardViewMode) {
    setMobileBoardMode(mode);
    if (mode === 'overview') {
      setZoomPct(100);
      setMobileZoom(1);
    }
  }

  function handleChangeZoomPct(pct: 100 | 125 | 150) {
    setZoomPct(pct);
    if (pct === 100) {
      setMobileZoom(1);
      if (isMobileViewport && mobileBoardMode === 'full-grid') {
        setMobileBoardMode('overview');
      }
    } else if (pct > 100 && mobileBoardMode === 'overview') {
      setMobileBoardMode('full-grid');
    }
  }

  // Gen-13 Mobile 4x4 auto-fit: scale the canonical 760px grid cleanly to fit the viewport at 1x
  // overview with 0px horizontal overflow, and switch to an unscaled >= 680px scroll grid when zoomed.
  const isMobileScrollGrid =
    isMobileViewport && (mobileBoardMode === 'full-grid' || mobileZoom > 1 || zoomPct > 100);
  const isMobileAutoFit =
    isMobileViewport && mobileBoardMode === 'overview' && mobileZoom === 1 && zoomPct <= 100;
  const fallbackWrapW = Math.max(240, Math.min(viewportW - 16, 374));
  const effectiveWrapW = measuredWrapW > 0 ? measuredWrapW : fallbackWrapW;
  const mobileFitScale = Math.min(1, effectiveWrapW / CANONICAL_MOBILE_GRID_WIDTH);
  const mobileZoomFactor = Math.max(mobileZoom, zoomPct / 100);
  const mobileScrollGridWidth = Math.round(MOBILE_MIN_GRID_WIDTH * mobileZoomFactor);

  return (
    <div
      className={studioMode ? 'vm-studio-sheet-root' : undefined}
      style={{ display: 'flex', flexDirection: 'column', gap: studioMode ? '0.35rem' : '0.65rem' }}
    >
      {studioMode ? (
        <ChartToolbar
          activeSilo={effectiveSilo}
          targetYear={displayTargetYear}
          birthYear={temporal?.lunarActive.lunarYear}
          consensusMode={consensusMode}
          hasSihuaFork={hasSihuaFork}
          forkedStars={forkedStars}
          showDualDiff={showDualDiff}
          showAllStars={showAllStars}
          showDaiVanScrubber={showDaiVanScrubber}
          showDvMenhOverlay={showDvMenhOverlay}
          showDvSihuaOverlay={showDvSihuaOverlay}
          showLnSihuaOverlay={showLnSihuaOverlay}
          showBorrowedVcdStars={showBorrowedVcdStars}
          zoomPct={zoomPct}
          mobileBoardMode={mobileBoardMode}
          toolbarMode={toolbarMode}
          inspectorOpen={inspectorOpen}
          onToggleInspector={onToggleInspector}
          onToggleSilo={onToggleSilo}
          onChangeTargetYear={onChangeTargetYear}
          onToggleDualDiff={onToggleDualDiff}
          onToggleAllStars={() => setShowAllStars((v) => !v)}
          onToggleDaiVanScrubber={() => setShowDaiVanScrubber((v) => !v)}
          onToggleDvMenh={() => setShowDvMenhOverlay((v) => !v)}
          onToggleDvSihua={() => setShowDvSihuaOverlay((v) => !v)}
          onToggleLnSihua={() => setShowLnSihuaOverlay((v) => !v)}
          onToggleBorrowedVcdStars={() => setShowBorrowedVcdStars((v) => !v)}
          onChangeZoomPct={handleChangeZoomPct}
          onChangeMobileBoardMode={handleChangeMobileBoardMode}
          onEditProfile={onEditProfile}
          onPrint={onPrint}
          onOpenXRay={xrayEnabled ? onOpenXRay : undefined}
        />
      ) : (
        <ChartCustomizeSheet
          effectiveSilo={effectiveSilo}
          effectiveTargetYear={effectiveTargetYear}
          eastAsianAge={eastAsianAge}
          consensusMode={consensusMode}
          hasSihuaFork={hasSihuaFork}
          forkedStars={forkedStars}
          showDualDiff={showDualDiff}
          showDaiVanScrubber={showDaiVanScrubber}
          showDvMenhOverlay={showDvMenhOverlay}
          showDvSihuaOverlay={showDvSihuaOverlay}
          showLnSihuaOverlay={showLnSihuaOverlay}
          mobileBoardMode={mobileBoardMode}
          zoomPct={zoomPct}
          isCustomizeOpen={isCustomizeOpen}
          customizeDialogRef={customizeDialogRef}
          shareMaskName={shareMaskName}
          copiedUrlToast={copiedUrlToast}
          copiedAiPromptToast={copiedAiPromptToast}
          onToggleCustomize={() => setIsCustomizeOpen((v) => !v)}
          onCloseCustomize={closeCustomize}
          onToggleSilo={onToggleSilo}
          onToggleDualDiff={onToggleDualDiff}
          onChangeTargetYear={onChangeTargetYear}
          onToggleDaiVanScrubber={() => setShowDaiVanScrubber((v) => !v)}
          onToggleDvMenh={() => setShowDvMenhOverlay((v) => !v)}
          onToggleDvSihua={() => setShowDvSihuaOverlay((v) => !v)}
          onToggleLnSihua={() => setShowLnSihuaOverlay((v) => !v)}
          onChangeMobileBoardMode={handleChangeMobileBoardMode}
          onChangeZoomPct={handleChangeZoomPct}
          onEditProfile={onEditProfile}
        />
      )}

      {/* Consolidated Single-Row 44px Mobile Control Strip */}
      <div
        data-testid="laso-mobile-control-strip"
        className="laso-mobile-control-strip vm-print-hide md:hidden"
        role="toolbar"
        aria-label="Điều khiển nhanh Lá Số trên điện thoại"
      >
        <div
          className="inline-flex items-center gap-0.5 shrink-0"
          role="group"
          aria-label="Chế độ xem Lá Số trên điện thoại"
        >
          <button
            type="button"
            aria-pressed={mobileBoardMode !== 'cards'}
            onClick={() => {
              setMobileBoardMode('overview');
              setZoomPct(100);
              setMobileZoom(1);
            }}
            className={`min-h-[44px] min-w-[44px] whitespace-nowrap rounded-md px-1 sm:px-2 text-[13px] font-semibold transition-colors cursor-pointer ${
              mobileBoardMode !== 'cards'
                ? 'border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                : 'border border-transparent bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)]'
            }`}
          >
            Lưới 4×4
          </button>
          <button
            type="button"
            aria-pressed={mobileBoardMode === 'cards'}
            onClick={() => {
              setMobileBoardMode('cards');
              setZoomPct(100);
              setMobileZoom(1);
            }}
            className={`min-h-[44px] min-w-[44px] whitespace-nowrap rounded-md px-1 sm:px-2 text-[13px] font-semibold transition-colors cursor-pointer ${
              mobileBoardMode === 'cards'
                ? 'border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                : 'border border-transparent bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)]'
            }`}
          >
            Thẻ Cung
          </button>
        </div>

        <div className="inline-flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onChangeTargetYear && (
            <YearCalendarPopover
              targetYear={displayTargetYear}
              birthYear={temporal?.lunarActive.lunarYear}
              onChangeTargetYear={onChangeTargetYear}
              triggerTestId="mobile-strip-year-btn"
              align="center"
              compact
            />
          )}

          <button
            type="button"
            data-testid="mobile-strip-all-stars-btn"
            aria-pressed={showAllStars}
            aria-label="Hiện đủ 105 sao"
            onClick={() => setShowAllStars((v) => !v)}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-0.5 sm:gap-1 whitespace-nowrap rounded-md border px-1 sm:px-2 text-[13px] font-semibold transition-colors cursor-pointer ${
              showAllStars
                ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                : 'border-[var(--hairline-subtle,var(--border-fine))] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)]'
            }`}
          >
            <ConstellationIcon size={13} />
            <span>105 sao</span>
          </button>

          {studioMode ? (
            <ChartCustomizePopover
              activeSilo={effectiveSilo}
              targetYear={displayTargetYear}
              consensusMode={consensusMode}
              hasSihuaFork={hasSihuaFork}
              forkedStars={forkedStars}
              showDualDiff={showDualDiff}
              showDaiVanScrubber={showDaiVanScrubber}
              showDvMenhOverlay={showDvMenhOverlay}
              showDvSihuaOverlay={showDvSihuaOverlay}
              showLnSihuaOverlay={showLnSihuaOverlay}
              showBorrowedVcdStars={showBorrowedVcdStars}
              zoomPct={zoomPct}
              mobileBoardMode={mobileBoardMode}
              mobileZoom={mobileZoom}
              includeMobileControls
              triggerTestId="mobile-strip-customize-btn"
              onToggleSilo={onToggleSilo}
              onToggleDualDiff={onToggleDualDiff}
              onToggleDaiVanScrubber={() => setShowDaiVanScrubber((v) => !v)}
              onToggleDvMenh={() => setShowDvMenhOverlay((v) => !v)}
              onToggleDvSihua={() => setShowDvSihuaOverlay((v) => !v)}
              onToggleLnSihua={() => setShowLnSihuaOverlay((v) => !v)}
              onToggleBorrowedVcdStars={() => setShowBorrowedVcdStars((v) => !v)}
              onChangeZoomPct={handleChangeZoomPct}
              onChangeMobileBoardMode={handleChangeMobileBoardMode}
              onCycleMobileZoom={handleCycleMobileZoom}
              onEditProfile={onEditProfile}
              onPrint={onPrint}
              onOpenXRay={xrayEnabled ? onOpenXRay : undefined}
            />
          ) : (
            <button
              type="button"
              data-testid="mobile-strip-customize-btn"
              aria-label="Tùy chỉnh Địa Bàn"
              aria-expanded={isCustomizeOpen}
              aria-haspopup="dialog"
              onClick={() => setIsCustomizeOpen((v) => !v)}
              className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center whitespace-nowrap rounded-md border px-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                isCustomizeOpen
                  ? 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]'
                  : 'border-[var(--hairline-subtle,var(--border-fine))] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)]'
              }`}
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
            </button>
          )}
        </div>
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
        ref={wrapRef}
        data-testid="laso-grid-scroll-container"
        className={`laso-sheet-wrap laso-scroll-wrap ${
          isMobileAutoFit ? 'overflow-x-hidden' : 'overflow-x-auto'
        } max-w-full${mobileBoardMode === 'full-grid' ? ' vm-force-grid-mobile' : ''}${
          mobileBoardMode === 'cards' ? ' vm-hide-grid' : ''
        }`}
        style={{
          maxWidth: '100%',
          overflowX: isMobileAutoFit ? 'hidden' : 'auto',
          paddingTop: studioMode ? '2px' : '8px',
          paddingBottom: studioMode ? '2px' : '12px',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        <div
          data-testid={isMobileAutoFit ? 'laso-mobile-autofit-stage' : undefined}
          data-mobile-fit-scale={isMobileAutoFit ? mobileFitScale.toFixed(3) : undefined}
          className={isMobileAutoFit ? 'laso-autofit-stage' : studioMode ? 'laso-glass-frame' : undefined}
          style={
            isMobileAutoFit
              ? {
                  position: 'relative',
                  width: '100%',
                  height:
                    naturalGridHeight > 0
                      ? `${Math.ceil(naturalGridHeight * mobileFitScale)}px`
                      : 'auto',
                  overflow: 'hidden',
                }
              : isMobileScrollGrid
                ? {
                    minWidth: `${mobileScrollGridWidth}px`,
                    width: `${mobileScrollGridWidth}px`,
                  }
                : undefined
          }
        >
          <div
            ref={gridRef}
            data-testid="astrolabe-grid"
            className={`laso-grid ${isMobileScrollGrid ? 'min-w-[680px] md:min-w-0' : 'md:min-w-0'}${
              studioMode ? ' vm-studio-laso-grid' : ''
            }${!showAllStars ? ' is-clean-stars' : ''}${
              mobileBoardMode === 'overview' ? ' is-mobile-overview' : ''
            }${
              isMobileAutoFit || (isMobileScrollGrid && mobileBoardMode === 'overview')
                ? ' is-mobile-autofit'
                : ''
            }`}
            style={
              isMobileAutoFit
                ? {
                    position: 'relative',
                    isolation: 'isolate',
                    width: `${CANONICAL_MOBILE_GRID_WIDTH}px`,
                    minWidth: `${CANONICAL_MOBILE_GRID_WIDTH}px`,
                    maxWidth: 'none',
                    margin: 0,
                    transform: `scale(${mobileFitScale})`,
                    transformOrigin: 'top left',
                  }
                : isMobileScrollGrid
                  ? {
                      position: 'relative',
                      isolation: 'isolate',
                      width: `${mobileScrollGridWidth}px`,
                      minWidth: `${mobileScrollGridWidth}px`,
                    }
                  : {
                      position: 'relative',
                      isolation: 'isolate',
                      width: zoomPct === 100 ? '100%' : `${zoomPct}%`,
                      minWidth: zoomPct === 100 ? undefined : `${zoomPct}%`,
                    }
            }
          >
            {ORDERED_GRID_BRANCHES.map((bIdx) => {
              const palace = sheet.palacesByBranch[bIdx]!;
              return (
                <PalaceCell
                  key={palace.branchIndex}
                  palace={palace}
                  sheet={sheet}
                  activeBranch={activeBranch}
                  tamPhuongBranches={tamPhuongBranches}
                  scoreObj={palaceScoreByBranch.get(palace.branchIndex)}
                  isPhiTinh={isPhiTinh}
                  showDualDiff={showDualDiff}
                  showAllStars={showAllStars}
                  showDvMenhOverlay={showDvMenhOverlay}
                  showDvSihuaOverlay={showDvSihuaOverlay}
                  showLnSihuaOverlay={showLnSihuaOverlay}
                  showBorrowedVcdStars={showBorrowedVcdStars}
                  effectiveDaiHanBranch={effectiveDaiHanBranch}
                  eastAsianAge={eastAsianAge}
                  luuNienBranch={luuNienBranch}
                  effectiveTargetYear={effectiveTargetYear}
                  nguyetMonth={showLnSihuaOverlay ? nguyetHanByBranch.get(palace.branchIndex) : undefined}
                  dvSihuaTags={daiHanSihuaByBranch.get(palace.branchIndex) ?? []}
                  lnSihuaTags={luuNienSihuaByBranch.get(palace.branchIndex) ?? []}
                  sameTuanTriet={sameTuanTriet}
                  tuanBridgeAnchor={tuanBridgeAnchor}
                  trietBridgeAnchor={trietBridgeAnchor}
                  seamAnchors={seamAnchors}
                  onSelectPalace={handleSelectPalace}
                  onPreviewBranch={handlePreviewBranch}
                />
              );
            })}

            <PalaceSightlineOverlay
              activeBranch={activeBranch}
              isPhiTinh={isPhiTinh}
              shouldReduceMotion={shouldReduceMotion}
              sightlineData={sightlineData}
              phiArrowPaths={phiArrowPaths}
              gridSize={gridSize}
            />

            <CenterThienBan
              profileName={profileName}
              birthHour={birthHour}
              gender={gender}
              sheet={sheet}
              temporal={temporal}
              effectiveSilo={effectiveSilo}
              isPhiTinh={isPhiTinh}
              showScholarlyXRay={showScholarlyXRay}
              chartSha256={chartSha256}
              effectiveTargetYear={effectiveTargetYear}
              focusedPalace={focusedPalace}
              focusedLocKyFlows={focusedLocKyFlows}
            />
          </div>
        </div>
      </div>

      {/* Ngũ Hành 5-Element Legend + quiet 10 Đại Vận toggle */}
      <div
        className="vm-ngu-hanh-legend flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between"
        data-testid="ngu-hanh-legend"
        aria-label="Chú giải màu Ngũ Hành các sao"
      >
        <div
          className="vm-ngu-hanh-legend-header flex w-full items-center justify-between gap-2 sm:contents"
          data-testid="ngu-hanh-legend-header"
        >
          <span className="vm-ngu-hanh-legend-label sm:order-1">Ngũ Hành:</span>
          {daiHanCycles.length > 0 && (
            <button
              type="button"
              data-testid="daivan-footer-toggle"
              className={`vm-print-hide vm-daivan-footer-toggle min-h-[44px] min-w-[44px] shrink-0 sm:order-3 sm:ml-auto ${showDaiVanScrubber ? 'is-open' : ''}`}
              aria-expanded={showDaiVanScrubber}
              onClick={() => setShowDaiVanScrubber((v) => !v)}
            >
              <span>10 Đại Vận {showDaiVanScrubber ? '▴' : '▾'}</span>
            </button>
          )}
        </div>
        <div
          className="vm-ngu-hanh-items flex w-full flex-nowrap items-center justify-between gap-1 sm:order-2 sm:w-auto sm:flex-wrap sm:justify-start sm:gap-1.5"
          data-testid="ngu-hanh-legend-chips"
        >
          {FIVE_ELEMENTS_LIST.map((el) => (
            <span key={el} className={`vm-ngu-hanh-chip elem-pill-${el}`}>
              <span className="vm-ngu-hanh-dot" aria-hidden="true" />
              <span>{el}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Optional 100-Year 10-Đại-Vận Interactive Timeline Scrubber (BELOW chart + legend when toggled ON) */}
      {showDaiVanScrubber && (
        <DaiVanTimelineScrubber
          cycles={daiHanCycles}
          palacesByBranch={sheet.palacesByBranch}
          selectedBranch={effectiveDaiHanBranch}
          currentBranch={serverActiveDaiHanBranch}
          targetYear={effectiveTargetYear}
          showDvMenhOverlay={showDvMenhOverlay}
          showDvSihuaOverlay={showDvSihuaOverlay}
          activeTransforms={effectiveDaiHanTransforms}
          onSelectBranch={(b) => setSelectedDaiHanBranch(b)}
          onResetToCurrent={() => setSelectedDaiHanBranch(null)}
          onToggleDvMenh={() => setShowDvMenhOverlay((v) => !v)}
          onToggleDvSihua={() => setShowDvSihuaOverlay((v) => !v)}
        />
      )}

      {/* Dual-Layer Palace Sheet: Plain Vietnamese (Top) + Scholarly/Classics (Bottom) */}
      {(!hideInternalDrawer || useVaulDrawerOnMobile) && (
        <DualLayerPalaceSheet
          palace={drawerPalace}
          sheet={sheet}
          palaceScore={drawerPalaceScore}
          palaceReading={drawerPalaceReading}
          provenanceChips={provenanceChips}
          showScholarlyXRay={showScholarlyXRay}
          onSelectBranch={handleSelectPalace}
          onPrevPalace={() => handleStepPalace(-1)}
          onNextPalace={() => handleStepPalace(1)}
          onClose={() => setIsDrawerOpen(false)}
        />
      )}
    </div>
  );
}
