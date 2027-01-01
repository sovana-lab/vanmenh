import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import type { ReadingDocumentV2 } from '../../../../shared/contracts/index.js';
import { isXrayQueryEnabled } from '../lib/apiClient';
import { sacredAudio } from '../lib/sacredAudio';
import type { ActiveSiloMode } from '../lib/urlState';
import { useDialogA11y } from '../lib/useDialogA11y';
import { emitTienSinhMood } from './companion/tienSinhBus';
import { getPalaceCompanionHint } from './companion/tienSinhScripts';
import {
  DEFAULT_ACTIVE_LUU_NIEN_LAYERS,
  FULL_LUU_NIEN_LAYERS,
  OFF_LUU_NIEN_LAYERS,
  isLuuNienAnyLayerActive,
} from '../lib/luuNienHelpers';
import type {
  LuuNienLayerPrefs,
  WebDaiHanCycleViewModel,
  WebExpertPalaceScore,
  WebProvenanceChip,
  WebSchoolLensViewModel,
  WebTemporalViewModel,
  WebZiweiSheetViewModel,
} from '../types/viewModels';
import { SchoolSwitcherBar } from './studio/SchoolSwitcherBar';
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

const EMPTY_TAGS: readonly string[] = [];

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
  schoolLens?: WebSchoolLensViewModel | null;
  targetYear?: number;
  selectedBranch?: number | null;
  openDrawerNonce?: number;
  chartSha256?: string;
  showDualDiff?: boolean;
  onToggleSilo?: (silo: ActiveSiloMode) => void;
  onOpenSchoolCompare?: () => void;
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
  luuNienLayers?: LuuNienLayerPrefs;
  onChangeLuuNienLayers?: (layers: LuuNienLayerPrefs) => void;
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
  schoolLens = null,
  targetYear,
  selectedBranch,
  openDrawerNonce = 0,
  chartSha256,
  showDualDiff = false,
  onToggleSilo,
  onOpenSchoolCompare,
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
  luuNienLayers: controlledLuuNienLayers,
  onChangeLuuNienLayers,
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
  const [internalLuuNienLayers, setInternalLuuNienLayers] = useState<LuuNienLayerPrefs>(() =>
    defaultShowLnOverlay ? FULL_LUU_NIEN_LAYERS : OFF_LUU_NIEN_LAYERS,
  );
  const luuNienLayers = controlledLuuNienLayers ?? internalLuuNienLayers;
  const updateLuuNienLayers = useCallback(
    (updater: LuuNienLayerPrefs | ((prev: LuuNienLayerPrefs) => LuuNienLayerPrefs)) => {
      const next = typeof updater === 'function' ? updater(luuNienLayers) : updater;
      if (onChangeLuuNienLayers) {
        onChangeLuuNienLayers(next);
      } else {
        setInternalLuuNienLayers(next);
      }
    },
    [luuNienLayers, onChangeLuuNienLayers],
  );
  const showLnSihuaOverlay = luuNienLayers.showSihua;
  const isLuuNienModeActive = isLuuNienAnyLayerActive(luuNienLayers);
  const [lnYearToast, setLnYearToast] = useState<number | null>(null);
  const lnToastTimerRef = useRef<number | null>(null);
  const handleTargetYearChange = useCallback(
    (year: number) => {
      const wasOff = !isLuuNienAnyLayerActive(luuNienLayers);
      onChangeTargetYear?.(year);
      if (wasOff) {
        updateLuuNienLayers(DEFAULT_ACTIVE_LUU_NIEN_LAYERS);
        setLnYearToast(year);
        if (typeof window !== 'undefined') {
          if (lnToastTimerRef.current !== null) window.clearTimeout(lnToastTimerRef.current);
          lnToastTimerRef.current = window.setTimeout(() => setLnYearToast(null), 2800);
        }
      }
    },
    [luuNienLayers, onChangeTargetYear, updateLuuNienLayers],
  );
  useEffect(() => () => {
    if (typeof window !== 'undefined' && lnToastTimerRef.current !== null) {
      window.clearTimeout(lnToastTimerRef.current);
    }
  }, []);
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
    const gridEl = gridRef.current;
    if (!wrapEl && !gridEl) return undefined;

    const measureWrap = (entry?: ResizeObserverEntry) => {
      if (!wrapEl) return;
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

    const measureGrid = (entry?: ResizeObserverEntry) => {
      if (!gridEl) return;
      const entryW = entry?.contentRect?.width ?? entry?.borderBoxSize?.[0]?.inlineSize;
      const w = gridEl.clientWidth || (typeof entryW === 'number' ? Math.round(entryW) : 0);
      const natH =
        gridEl.offsetHeight ||
        Math.ceil(
          entry?.borderBoxSize?.[0]?.blockSize ?? entry?.contentRect?.height ?? gridEl.clientHeight,
        );
      const h = gridEl.clientHeight || natH;
      if (w > 0 && h > 0) {
        setGridSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
      if (natH > 0) {
        setNaturalGridHeight((prev) => (prev === natH ? prev : natH));
      }
    };

    measureWrap();
    measureGrid();

    let cancelled = false;
    let wrapRafId = 0;
    let gridRafId = 0;
    let wrapHasTrailing = false;
    let gridHasTrailing = false;
    let wrapPendingEntry: ResizeObserverEntry | undefined;
    let gridPendingEntry: ResizeObserverEntry | undefined;
    const canRaf =
      typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function';

    const scheduleWrap = (entry?: ResizeObserverEntry) => {
      if (wrapRafId === 0) {
        measureWrap(entry);
        if (canRaf) {
          wrapHasTrailing = false;
          wrapRafId = window.requestAnimationFrame(() => {
            wrapRafId = 0;
            if (cancelled) return;
            if (wrapHasTrailing) {
              const pending = wrapPendingEntry;
              wrapPendingEntry = undefined;
              wrapHasTrailing = false;
              measureWrap(pending);
            }
          });
        }
        return;
      }
      wrapPendingEntry = entry;
      wrapHasTrailing = true;
    };

    const scheduleGrid = (entry?: ResizeObserverEntry) => {
      if (gridRafId === 0) {
        measureGrid(entry);
        if (canRaf) {
          gridHasTrailing = false;
          gridRafId = window.requestAnimationFrame(() => {
            gridRafId = 0;
            if (cancelled) return;
            if (gridHasTrailing) {
              const pending = gridPendingEntry;
              gridPendingEntry = undefined;
              gridHasTrailing = false;
              measureGrid(pending);
            }
          });
        }
        return;
      }
      gridPendingEntry = entry;
      gridHasTrailing = true;
    };

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (entry.target === wrapEl) {
            scheduleWrap(entry);
          } else if (entry.target === gridEl) {
            scheduleGrid(entry);
          }
        }
      });
      if (wrapEl) ro.observe(wrapEl);
      if (gridEl) ro.observe(gridEl);
      return () => {
        cancelled = true;
        ro.disconnect();
        if (wrapRafId && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
          window.cancelAnimationFrame(wrapRafId);
        }
        if (gridRafId && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
          window.cancelAnimationFrame(gridRafId);
        }
      };
    }

    if (typeof window !== 'undefined') {
      const onResize = () => {
        scheduleWrap();
        scheduleGrid();
      };
      window.addEventListener('resize', onResize);
      return () => {
        cancelled = true;
        window.removeEventListener('resize', onResize);
        if (wrapRafId && typeof window.cancelAnimationFrame === 'function') {
          window.cancelAnimationFrame(wrapRafId);
        }
        if (gridRafId && typeof window.cancelAnimationFrame === 'function') {
          window.cancelAnimationFrame(gridRafId);
        }
      };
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
    luuNienLayers.showStars,
    luuNienLayers.showTieuHanNguyet,
    luuNienLayers.showSihua,
    showBorrowedVcdStars,
  ]);

  const activeBranch = selectedBranch ?? internalBranch;
  const rovingTabBranch = activeBranch ?? sheet.menhBranch;
  const effectiveSilo = activeSilo ?? sheet.silo;
  const isPhiTinh = effectiveSilo === 'bac-phai-phi-tinh';

  const effectiveTargetYear =
    sheet.luuNienSummary?.targetYear ?? targetYear ?? new Date().getFullYear();
  const displayTargetYear = targetYear ?? effectiveTargetYear;
  const lunarBirthYear = temporal?.lunarActive.lunarYear;
  const eastAsianAge =
    sheet.luuNienSummary?.nominalAge ??
    (lunarBirthYear !== undefined ? Math.max(1, effectiveTargetYear - lunarBirthYear + 1) : 1);
  const luuNienBranch =
    sheet.luuNienSummary?.luuNienPalaceBranch ?? ((effectiveTargetYear - 4) % 12 + 12) % 12;
  const tieuHanPalaceBranch = sheet.luuNienSummary?.tieuHanPalaceBranch ?? null;
  const serverActiveDaiHanBranch = useMemo(
    () =>
      sheet.luuNienSummary?.activeDaiHanPalaceBranch ??
      sheet.palacesByBranch.find(
        (p) => eastAsianAge >= p.daiHanStartAge && eastAsianAge <= p.daiHanEndAge,
      )?.branchIndex ??
      null,
    [sheet.luuNienSummary?.activeDaiHanPalaceBranch, sheet.palacesByBranch, eastAsianAge],
  );

  const daiHanCycles: WebDaiHanCycleViewModel[] = useMemo(
    () =>
      sheet.daiHanCycles && sheet.daiHanCycles.length >= 10
        ? sheet.daiHanCycles
        : [...sheet.palacesByBranch]
            .sort((a, b) => a.daiHanStartAge - b.daiHanStartAge)
            .slice(0, 10)
            .map((p, idx) => {
              const birthYear = lunarBirthYear ?? effectiveTargetYear - eastAsianAge + 1;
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
            }),
    [
      sheet.daiHanCycles,
      sheet.palacesByBranch,
      sheet.daiHanSihua?.transforms,
      lunarBirthYear,
      effectiveTargetYear,
      eastAsianAge,
      serverActiveDaiHanBranch,
    ],
  );

  const effectiveDaiHanBranch =
    selectedDaiHanBranch ?? serverActiveDaiHanBranch ?? daiHanCycles[0]?.branchIndex ?? null;
  const matchedDaiHanCycle = useMemo(
    () => daiHanCycles.find((c) => c.branchIndex === effectiveDaiHanBranch) ?? null,
    [daiHanCycles, effectiveDaiHanBranch],
  );
  const effectiveDaiHanTransforms = useMemo(
    () =>
      matchedDaiHanCycle && matchedDaiHanCycle.transforms.length > 0
        ? matchedDaiHanCycle.transforms
        : effectiveDaiHanBranch === serverActiveDaiHanBranch
          ? (sheet.daiHanSihua?.transforms ?? [])
          : [],
    [
      matchedDaiHanCycle,
      effectiveDaiHanBranch,
      serverActiveDaiHanBranch,
      sheet.daiHanSihua?.transforms,
    ],
  );

  const nguyetHanByBranch = useMemo(() => {
    const map = new Map<number, number>();
    for (const nh of sheet.nguyetHan) {
      map.set(nh.branchIndex, nh.lunarMonth);
    }
    return map;
  }, [sheet.nguyetHan]);

  const luuNienSihuaByBranch = useMemo(() => {
    const map = new Map<number, string[]>();
    if (showLnSihuaOverlay) {
      for (const sh of sheet.luuNienSihua) {
        const arr = map.get(sh.branchIndex) ?? [];
        arr.push(`L.${sh.transform.replace('Hóa ', '')}`);
        map.set(sh.branchIndex, arr);
      }
    }
    return map;
  }, [showLnSihuaOverlay, sheet.luuNienSihua]);

  const daiHanSihuaByBranch = useMemo(() => {
    const map = new Map<number, string[]>();
    if (showDvSihuaOverlay) {
      for (const sh of effectiveDaiHanTransforms) {
        const arr = map.get(sh.branchIndex) ?? [];
        arr.push(`ĐV.${sh.transform.replace('Hóa ', '')}`);
        map.set(sh.branchIndex, arr);
      }
    }
    return map;
  }, [showDvSihuaOverlay, effectiveDaiHanTransforms]);

  const palaceScoreByBranch = useMemo(() => {
    const map = new Map<number, WebExpertPalaceScore>();
    if (palaceScores) {
      for (const sc of palaceScores) {
        map.set(sc.branchIndex, sc);
      }
    }
    return map;
  }, [palaceScores]);

  const tamPhuongBranches = useMemo(
    () =>
      activeBranch !== null
        ? new Set([
            activeBranch,
            (activeBranch + 4) % 12,
            (activeBranch + 8) % 12,
            (activeBranch + 6) % 12,
          ])
        : new Set<number>(),
    [activeBranch],
  );

  const tuanStart = Math.min(sheet.tuanBranches?.[0] ?? 0, sheet.tuanBranches?.[1] ?? 0);
  const trietStart = Math.min(sheet.trietBranches?.[0] ?? 0, sheet.trietBranches?.[1] ?? 0);
  const sameTuanTriet = tuanStart === trietStart;
  const tuanBridgeAnchor = useMemo(() => getCellBridgeAnchor(tuanStart), [tuanStart]);
  const trietBridgeAnchor = useMemo(() => getCellBridgeAnchor(trietStart), [trietStart]);
  const seamAnchors = useMemo(
    () => (sameTuanTriet ? [tuanBridgeAnchor] : [tuanBridgeAnchor, trietBridgeAnchor]),
    [sameTuanTriet, tuanBridgeAnchor, trietBridgeAnchor],
  );

  const handleSelectPalace = useCallback(
    (branchIndex: number) => {
      setInternalBranch(branchIndex);
      if (!hideInternalDrawer || useVaulDrawerOnMobile) {
        setIsDrawerOpen(true);
      }
      sacredAudio.playPalaceChime(branchIndex);
      const palace = sheet.palacesByBranch[branchIndex];
      emitTienSinhMood(
        'explaining',
        getPalaceCompanionHint(palace?.palaceName, branchIndex),
        6500,
      );
      onSelectBranch?.(branchIndex);
    },
    [hideInternalDrawer, useVaulDrawerOnMobile, onSelectBranch, sheet.palacesByBranch],
  );

  const handlePreviewBranch = useCallback(
    (branchIndex: number) => {
      setInternalBranch(branchIndex);
      onSelectBranch?.(branchIndex);
    },
    [onSelectBranch],
  );

  const focusedPalace =
    hasRenderableGrid && activeBranch !== null
      ? (sheet.palacesByBranch[activeBranch] ?? null)
      : null;
  const focusedPhiFlows = useMemo(
    () => (isPhiTinh && focusedPalace ? (focusedPalace.incomingPhiTinh ?? []) : []),
    [isPhiTinh, focusedPalace],
  );
  const focusedLocKyFlows = useMemo(
    () =>
      focusedPhiFlows.filter(
        (inc) => inc.transform === 'Hóa Lộc' || inc.transform === 'Hóa Kỵ',
      ),
    [focusedPhiFlows],
  );

  const sightlineData = useMemo(
    () => (hasRenderableGrid ? computeSightlineData(activeBranch) : null),
    [hasRenderableGrid, activeBranch],
  );
  const phiArrowPaths = useMemo(
    () =>
      hasRenderableGrid
        ? computePhiArrowPaths(
            isPhiTinh,
            activeBranch,
            focusedPalace,
            focusedPhiFlows,
            sheet.palacesByBranch,
            gridSize,
          )
        : [],
    [
      hasRenderableGrid,
      isPhiTinh,
      activeBranch,
      focusedPalace,
      focusedPhiFlows,
      sheet.palacesByBranch,
      gridSize,
    ],
  );

  if (!hasRenderableGrid) {
    return null;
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
      data-active-silo={effectiveSilo}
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
          luuNienLayers={luuNienLayers}
          showBorrowedVcdStars={showBorrowedVcdStars}
          zoomPct={zoomPct}
          mobileBoardMode={mobileBoardMode}
          toolbarMode={toolbarMode}
          inspectorOpen={inspectorOpen}
          onToggleInspector={onToggleInspector}
          onToggleSilo={onToggleSilo}
          onChangeTargetYear={handleTargetYearChange}
          onToggleDualDiff={onToggleDualDiff}
          onToggleAllStars={() => setShowAllStars((v) => !v)}
          onToggleDaiVanScrubber={() => setShowDaiVanScrubber((v) => !v)}
          onToggleDvMenh={() => setShowDvMenhOverlay((v) => !v)}
          onToggleDvSihua={() => setShowDvSihuaOverlay((v) => !v)}
          onToggleLnSihua={() =>
            updateLuuNienLayers((prev) => ({ ...prev, showSihua: !prev.showSihua }))
          }
          onChangeLuuNienLayers={updateLuuNienLayers}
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
          luuNienLayers={luuNienLayers}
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
          onChangeTargetYear={handleTargetYearChange}
          onToggleDaiVanScrubber={() => setShowDaiVanScrubber((v) => !v)}
          onToggleDvMenh={() => setShowDvMenhOverlay((v) => !v)}
          onToggleDvSihua={() => setShowDvSihuaOverlay((v) => !v)}
          onToggleLnSihua={() =>
            updateLuuNienLayers((prev) => ({ ...prev, showSihua: !prev.showSihua }))
          }
          onChangeLuuNienLayers={updateLuuNienLayers}
          onChangeMobileBoardMode={handleChangeMobileBoardMode}
          onChangeZoomPct={handleChangeZoomPct}
          onEditProfile={onEditProfile}
        />
      )}

      {studioMode && onToggleSilo && (
        <SchoolSwitcherBar
          activeSilo={effectiveSilo}
          schoolLens={schoolLens}
          onChangeSilo={onToggleSilo}
          onOpenComparison={onOpenSchoolCompare}
          compact
          defaultLensOpen={false}
        />
      )}

      {/* Consolidated Single-Row 44px Mobile Control Strip */}
      <div
        data-testid="laso-mobile-control-strip"
        data-active-silo={effectiveSilo}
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
            className={`min-h-[44px] min-w-[44px] whitespace-nowrap rounded-md px-1 sm:px-2 text-[13px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)] ${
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
            className={`min-h-[44px] min-w-[44px] whitespace-nowrap rounded-md px-1 sm:px-2 text-[13px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)] ${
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
              onChangeTargetYear={handleTargetYearChange}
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
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-0.5 sm:gap-1 whitespace-nowrap rounded-md border px-1 sm:px-2 text-[13px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)] ${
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
              luuNienLayers={luuNienLayers}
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
              onToggleLnSihua={() =>
                updateLuuNienLayers((prev) => ({ ...prev, showSihua: !prev.showSihua }))
              }
              onChangeLuuNienLayers={updateLuuNienLayers}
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
              className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center whitespace-nowrap rounded-md border px-2 text-[13px] font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)] ${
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

      {lnYearToast !== null && (
        <div
          role="status"
          aria-live="polite"
          data-testid="luu-nien-auto-toast"
          className="vm-print-hide mb-1.5 flex items-center justify-between gap-2 rounded-md border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-2.5 py-1 text-xs font-medium text-[var(--vermilion-ink)]"
        >
          <span>Đã bật lớp Lưu Niên {lnYearToast} (9 sao L. &amp; Tiểu Hạn/Lưu Nguyệt)</span>
          <button
            type="button"
            className="underline cursor-pointer"
            onClick={() => setLnYearToast(null)}
          >
            Đóng
          </button>
        </div>
      )}

      {/* Mobile Vertical Card Deck (hidden unless 'cards' mode is chosen) */}
      <div className={mobileBoardMode === 'cards' ? 'vm-mobile-deck-visible' : 'vm-mobile-deck-hidden'}>
        <MobilePalaceDeck
          sheet={sheet}
          activeSilo={effectiveSilo}
          selectedBranch={activeBranch}
          activeDaiHanBranch={effectiveDaiHanBranch}
          showDvMenhOverlay={showDvMenhOverlay}
          showLnSihuaOverlay={showLnSihuaOverlay}
          luuNienLayers={luuNienLayers}
          effectiveTargetYear={effectiveTargetYear}
          luuNienBranch={luuNienBranch}
          tieuHanPalaceBranch={tieuHanPalaceBranch}
          nguyetHanByBranch={nguyetHanByBranch}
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
                  luuNienLayers={luuNienLayers}
                  showBorrowedVcdStars={showBorrowedVcdStars}
                  effectiveDaiHanBranch={effectiveDaiHanBranch}
                  eastAsianAge={eastAsianAge}
                  luuNienBranch={luuNienBranch}
                  tieuHanPalaceBranch={tieuHanPalaceBranch}
                  effectiveTargetYear={effectiveTargetYear}
                  nguyetMonth={luuNienLayers.showTieuHanNguyet ? nguyetHanByBranch.get(palace.branchIndex) : undefined}
                  dvSihuaTags={daiHanSihuaByBranch.get(palace.branchIndex) ?? EMPTY_TAGS}
                  lnSihuaTags={luuNienSihuaByBranch.get(palace.branchIndex) ?? EMPTY_TAGS}
                  sameTuanTriet={sameTuanTriet}
                  tuanBridgeAnchor={tuanBridgeAnchor}
                  trietBridgeAnchor={trietBridgeAnchor}
                  seamAnchors={seamAnchors}
                  isTabStop={palace.branchIndex === rovingTabBranch}
                  compactBrightness={isMobileAutoFit}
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
              isLuuNienActive={isLuuNienModeActive}
              onSwitchToThienBan={() => updateLuuNienLayers(OFF_LUU_NIEN_LAYERS)}
              onSwitchToLuuNien={() =>
                updateLuuNienLayers((prev) =>
                  isLuuNienAnyLayerActive(prev) ? prev : DEFAULT_ACTIVE_LUU_NIEN_LAYERS,
                )
              }
              focusedPalace={focusedPalace}
              focusedLocKyFlows={focusedLocKyFlows}
            />
          </div>
        </div>
      </div>

      {/* Ngũ Hành 5-Element Legend + quiet 10 Đại Vận toggle */}
      <div
        className="vm-ngu-hanh-legend flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:pr-[132px]"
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
              className={`vm-print-hide vm-daivan-footer-toggle min-h-[44px] min-w-[44px] shrink-0 sm:order-3 sm:ml-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)] ${showDaiVanScrubber ? 'is-open' : ''}`}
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
          <span
            className="hidden sm:inline text-[11px] font-medium text-[var(--ink-muted)] ml-1"
            aria-label="Chú giải miếu vượng đắc bình hãm"
          >
            M: Miếu · V: Vượng · Đ: Đắc · B: Bình hòa · H: Hãm
          </span>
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
