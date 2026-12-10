import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { X } from 'lucide-react';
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
import { SelectedPalaceDrawer } from './SelectedPalaceDrawer';
import { ChartToolbar } from './studio/ChartToolbar';
import type { ToolbarMode } from '../lib/workspacePrefs';
import { PalaceDetailContent } from './studio/PalaceDetailContent';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from './ui/drawer';
import { CenterThienBan } from './palace-editorial/CenterThienBan';
import { ChartCustomizeSheet } from './palace-editorial/ChartCustomizeSheet';
import { PalaceCell } from './palace-editorial/PalaceCell';
import {
  CANONICAL_MOBILE_GRID_WIDTH,
  FIVE_ELEMENTS_LIST,
  ORDERED_GRID_BRANCHES,
  computePhiArrowPaths,
  computeSightlineData,
  getCellBridgeAnchor,
  type BoardViewMode,
} from './palace-editorial/palaceGeometry';
import { PalaceSightlineOverlay } from './palace-editorial/PalaceSightlineOverlay';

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
  toolbarMode?: ToolbarMode;
  inspectorOpen?: boolean;
  onToggleInspector?: () => void;
  onPrint?: () => void;
  onOpenXRay?: () => void;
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
  const [mobileBoardMode, setMobileBoardMode] = useState<BoardViewMode>('overview');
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

  const shouldReduceMotion = Boolean(useReducedMotion());
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const [wrapWidth, setWrapWidth] = useState<number>(0);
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
    const wrapEl = wrapRef.current;
    if (!wrapEl) return;
    const measureWrap = () => {
      const w = wrapEl.clientWidth;
      if (w > 0) {
        setWrapWidth((prev) => (prev === w ? prev : w));
      }
    };
    measureWrap();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(measureWrap);
      ro.observe(wrapEl);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', measureWrap);
    return () => window.removeEventListener('resize', measureWrap);
  }, [mobileBoardMode, sheet]);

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
  }, [mobileBoardMode, zoomPct, mobileZoom, wrapWidth, sheet]);

  if (sheet.isInvariantMasked || sheet.palacesByBranch.length < 12) {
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

  const drawerPalace =
    isDrawerOpen && activeBranch !== null
      ? sheet.palacesByBranch[activeBranch] ?? null
      : null;
  const drawerPalaceScore =
    drawerPalace ? (palaceScoreByBranch.get(drawerPalace.branchIndex) ?? null) : null;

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
    }
  }

  function handleChangeZoomPct(pct: 100 | 125 | 150) {
    setZoomPct(pct);
    if (pct > 100 && mobileBoardMode === 'overview') {
      setMobileBoardMode('full-grid');
    }
  }

  const isMobileAutoFit =
    mobileBoardMode === 'overview' &&
    wrapWidth > 0 &&
    wrapWidth < CANONICAL_MOBILE_GRID_WIDTH;
  const baseFitScale = isMobileAutoFit
    ? Math.min(1, Math.max(0.36, wrapWidth / CANONICAL_MOBILE_GRID_WIDTH))
    : 1;
  const effectiveAutoFitScale = isMobileAutoFit
    ? Math.min(1.15, baseFitScale * mobileZoom)
    : 1;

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
          onToggleDaiVanScrubber={() => setShowDaiVanScrubber((v) => !v)}
          onToggleDvMenh={() => setShowDvMenhOverlay((v) => !v)}
          onToggleDvSihua={() => setShowDvSihuaOverlay((v) => !v)}
          onToggleLnSihua={() => setShowLnSihuaOverlay((v) => !v)}
          onToggleBorrowedVcdStars={() => setShowBorrowedVcdStars((v) => !v)}
          onChangeZoomPct={handleChangeZoomPct}
          onChangeMobileBoardMode={handleChangeMobileBoardMode}
          onEditProfile={onEditProfile}
          onPrint={onPrint}
          onOpenPoster={onOpenPoster}
          onOpenShare={onOpenShare}
          onOpenXRay={onOpenXRay}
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
          onOpenPoster={onOpenPoster}
          onOpenShare={onOpenShare}
          onToggleShareMask={onToggleShareMask}
          onCopyShareUrl={onCopyShareUrl}
          onCopyAiPrompt={onCopyAiPrompt}
        />
      )}

      {/* Mobile View Mode Switcher: Auto-Fit 4x4 Full Lá Số (Default) vs Crisp Palace Cards */}
      <div className="vm-print-hide flex md:hidden flex-col gap-1.5">
        <div
          className="flex items-center gap-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] p-1"
          role="group"
          aria-label="Chế độ xem Lá Số trên điện thoại"
        >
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
          <button
            type="button"
            aria-pressed={mobileBoardMode === 'cards'}
            onClick={() => {
              setMobileBoardMode('cards');
              setZoomPct(100);
              setMobileZoom(1);
            }}
            className={`flex-1 min-h-[44px] rounded-md text-xs font-semibold transition-colors cursor-pointer ${
              mobileBoardMode === 'cards'
                ? 'border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                : 'border border-transparent bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)]'
            }`}
          >
            Thẻ Cung
          </button>
        </div>

        {mobileBoardMode === 'overview' && (
          <div
            className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 py-1"
            role="group"
            aria-label="Phóng to thu nhỏ Lá Số"
          >
            <span className="text-[11px] text-[var(--ink-muted)] truncate">
              Tự vừa khung · chạm cung để soi
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {([
                { val: 1 as const, label: 'Vừa khung' },
                { val: 1.4 as const, label: '1.4×' },
                { val: 1.85 as const, label: '1.85×' },
              ]).map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  aria-pressed={mobileZoom === opt.val}
                  onClick={() => setMobileZoom(opt.val)}
                  className={`min-h-[32px] px-2 rounded text-[11px] font-semibold transition-colors cursor-pointer ${
                    mobileZoom === opt.val
                      ? 'bg-[var(--vermilion-anchor)] text-white'
                      : 'bg-[var(--bg-surface)] text-[var(--ink-secondary)] border border-[var(--border-fine)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}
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
        className={`laso-sheet-wrap laso-scroll-wrap ${
          mobileBoardMode === 'full-grid' ? 'vm-force-grid-mobile' : ''
        } ${mobileBoardMode === 'cards' ? 'vm-hide-grid' : ''}`}
        style={{
          maxWidth: '100%',
          overflowX: mobileBoardMode === 'overview' && zoomPct === 100 && mobileZoom === 1 ? 'clip' : 'auto',
          paddingTop: studioMode ? '2px' : '8px',
          paddingBottom: studioMode ? '2px' : '12px',
          WebkitOverflowScrolling: 'touch',
          touchAction: isMobileAutoFit ? 'pan-x pan-y pinch-zoom' : undefined,
        }}
      >
        <div
          className={
            isMobileAutoFit
              ? 'laso-autofit-stage'
              : studioMode
                ? 'laso-glass-frame'
                : undefined
          }
          style={
            isMobileAutoFit
              ? {
                  position: 'relative',
                  width: `${Math.round(CANONICAL_MOBILE_GRID_WIDTH * effectiveAutoFitScale)}px`,
                  height: gridSize.h > 0 ? `${Math.ceil(gridSize.h * effectiveAutoFitScale)}px` : undefined,
                  overflow: 'hidden',
                }
              : undefined
          }
        >
          <div
            ref={gridRef}
            data-testid="astrolabe-grid"
            className={`laso-grid ${studioMode ? 'vm-studio-laso-grid ' : ''}${
              mobileBoardMode === 'overview' ? 'is-mobile-overview ' : ''
            }${isMobileAutoFit ? 'is-mobile-autofit' : ''}`.trim()}
            style={
              isMobileAutoFit
                ? {
                    position: 'relative',
                    isolation: 'isolate',
                    width: `${CANONICAL_MOBILE_GRID_WIDTH}px`,
                    minWidth: `${CANONICAL_MOBILE_GRID_WIDTH}px`,
                    transform: `scale(${effectiveAutoFitScale})`,
                    transformOrigin: 'top left',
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
        className="vm-ngu-hanh-legend"
        data-testid="ngu-hanh-legend"
        aria-label="Chú giải màu Ngũ Hành các sao"
      >
        <div className="vm-ngu-hanh-legend-group">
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
        {daiHanCycles.length > 0 && (
          <button
            type="button"
            className={`vm-print-hide vm-daivan-footer-toggle ${showDaiVanScrubber ? 'is-open' : ''}`}
            aria-expanded={showDaiVanScrubber}
            onClick={() => setShowDaiVanScrubber((v) => !v)}
          >
            <span>10 Đại Vận {showDaiVanScrubber ? '▴' : '▾'}</span>
          </button>
        )}
      </div>

      {/* Optional 100-Year 10-Đại-Vận Interactive Timeline Scrubber (BELOW chart + legend when toggled ON) */}
      {showDaiVanScrubber && (
        <DaiVanTimelineScrubber
          cycles={daiHanCycles}
          palacesByBranch={sheet.palacesByBranch}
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
                  hideHeader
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
