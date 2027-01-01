import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  ArrowLeftRight,
  BookOpenCheck,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Edit3,
  FileImage,
  Layers,
  Link2,
  Maximize2,
  Minimize2,
  Printer,
  RotateCcw,
  X,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import {
  FULL_LUU_NIEN_LAYERS,
  OFF_LUU_NIEN_LAYERS,
  isLuuNienAnyLayerActive,
} from '../../lib/luuNienHelpers';
import type { ActiveSiloMode } from '../../lib/urlState';
import type { LuuNienLayerPrefs } from '../../types/viewModels';
import type { ToolbarMode } from '../../lib/workspacePrefs';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { TermHelpPopover } from '../ui/term-help-popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';

export type BoardViewMode = 'overview' | 'full-grid' | 'cards';

export interface ChartToolbarProps {
  activeSilo: ActiveSiloMode;
  targetYear: number;
  birthYear?: number;
  consensusMode: boolean;
  hasSihuaFork?: boolean;
  forkedStars?: string[];
  showDualDiff: boolean;
  showAllStars?: boolean;
  showDaiVanScrubber: boolean;
  showDvMenhOverlay: boolean;
  showDvSihuaOverlay: boolean;
  showLnSihuaOverlay: boolean;
  luuNienLayers?: LuuNienLayerPrefs;
  showBorrowedVcdStars?: boolean;
  zoomPct: 100 | 125 | 150;
  mobileBoardMode: BoardViewMode;
  toolbarMode?: ToolbarMode;
  inspectorOpen?: boolean;
  onToggleInspector?: () => void;
  onToggleSilo?: (silo: ActiveSiloMode) => void;
  onChangeTargetYear?: (year: number) => void;
  onToggleDualDiff?: () => void;
  onToggleAllStars?: () => void;
  onToggleDaiVanScrubber: () => void;
  onToggleDvMenh: () => void;
  onToggleDvSihua: () => void;
  onToggleLnSihua: () => void;
  onChangeLuuNienLayers?: (layers: LuuNienLayerPrefs) => void;
  onToggleBorrowedVcdStars?: () => void;
  onChangeZoomPct: (zoom: 100 | 125 | 150) => void;
  onChangeMobileBoardMode: (mode: BoardViewMode) => void;
  onEditProfile?: () => void;
  onPrint?: () => void;
  onOpenPoster?: () => void;
  onOpenShare?: () => void;
  onOpenXRay?: () => void;
}

const FOCUS_RING =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]';

interface SiloOptionMeta {
  readonly id: ActiveSiloMode;
  readonly label: string;
  readonly fullLabel: string;
  readonly hintVi: string;
}

const SILO_OPTIONS: readonly SiloOptionMeta[] = [
  {
    id: 'nam-phai',
    label: 'Nam Phái',
    fullLabel: 'Nam Phái (Việt Nam)',
    hintVi: 'Cân bằng chính–phụ tinh & ngũ hành phổ thông',
  },
  {
    id: 'toan-thu',
    label: 'Toàn Thư',
    fullLabel: 'Đẩu Số Toàn Thư',
    hintVi: 'Bám sát nguyên bản cổ thư Đẩu Số Toàn Thư',
  },
  {
    id: 'bac-phai-phi-tinh',
    label: 'Phi Tinh',
    fullLabel: 'Bắc Phái Phi Tinh',
    hintVi: 'Tập trung dòng chảy Tứ Hóa phi tinh & Lai Nhân Cung',
  },
];

function getSiloOptionMeta(silo: ActiveSiloMode): SiloOptionMeta {
  return SILO_OPTIONS.find((opt) => opt.id === silo) ?? SILO_OPTIONS[0]!;
}

const MIN_TARGET_YEAR = 1900;
const MAX_TARGET_YEAR = 2100;
const CALENDAR_PAGE_SIZE = 12;

const CAN_VI = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'] as const;
const CHI_VI = [
  'Tý',
  'Sửu',
  'Dần',
  'Mão',
  'Thìn',
  'Tỵ',
  'Ngọ',
  'Mùi',
  'Thân',
  'Dậu',
  'Tuất',
  'Hợi',
] as const;

function clampTargetYear(year: number): number {
  const safeYear = Number.isFinite(year) ? Math.trunc(year) : new Date().getFullYear();
  return Math.min(MAX_TARGET_YEAR, Math.max(MIN_TARGET_YEAR, safeYear));
}

function formatYearCanChi(year: number): string {
  const stem = CAN_VI[((year - 4) % 10 + 10) % 10] ?? '';
  const branch = CHI_VI[((year - 4) % 12 + 12) % 12] ?? '';
  return `${stem} ${branch}`;
}

/**
 * Calm minimal 4-star astronomical constellation mark (replaces AI-cliché sparkles).
 */
export function ConstellationIcon({ size = 13 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      data-icon="constellation"
      className="shrink-0"
    >
      <line
        x1="3.5"
        y1="11.5"
        x2="7.2"
        y2="7.5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.65"
      />
      <line
        x1="7.2"
        y1="7.5"
        x2="11.5"
        y2="9.2"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.65"
      />
      <line
        x1="7.2"
        y1="7.5"
        x2="12.5"
        y2="3.8"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.65"
      />
      <circle cx="3.5" cy="11.5" r="1.5" fill="currentColor" />
      <circle cx="7.2" cy="7.5" r="1.7" fill="currentColor" />
      <circle cx="11.5" cy="9.2" r="1.4" fill="currentColor" />
      <circle cx="12.5" cy="3.8" r="1.5" fill="currentColor" />
    </svg>
  );
}

/**
 * Aligns each 12-year calendar page to a full 12-year Địa Chi cycle (Tý -> Hợi),
 * starting from 1900 (Canh Tý).
 */
function getCalendarPageStart(year: number): number {
  const clamped = clampTargetYear(year);
  return Math.floor((clamped - MIN_TARGET_YEAR) / CALENDAR_PAGE_SIZE) * CALENDAR_PAGE_SIZE + MIN_TARGET_YEAR;
}

export interface YearCalendarPopoverProps {
  targetYear: number;
  birthYear?: number;
  onChangeTargetYear: (year: number) => void;
  triggerTestId: string;
  align?: 'start' | 'center' | 'end';
  compact?: boolean;
}

export function YearCalendarPopover({
  targetYear,
  birthYear,
  onChangeTargetYear,
  triggerTestId,
  align = 'start',
  compact = false,
}: YearCalendarPopoverProps) {
  const [yearPickerOpen, setYearPickerOpen] = useState(false);
  const clampedTargetYear = clampTargetYear(targetYear);
  const [calendarPageStart, setCalendarPageStart] = useState(() => getCalendarPageStart(clampedTargetYear));
  const [focusedCalendarYear, setFocusedCalendarYear] = useState<number>(clampedTargetYear);

  useEffect(() => {
    setCalendarPageStart(getCalendarPageStart(clampedTargetYear));
    setFocusedCalendarYear(clampedTargetYear);
  }, [clampedTargetYear]);

  const currentCalendarYear = clampTargetYear(new Date().getFullYear());
  const targetYearCanChi = formatYearCanChi(clampedTargetYear);
  const calendarPageEnd = Math.min(MAX_TARGET_YEAR, calendarPageStart + CALENDAR_PAGE_SIZE - 1);
  const canPrevPage = calendarPageStart > MIN_TARGET_YEAR;
  const canNextPage = calendarPageStart + CALENDAR_PAGE_SIZE <= MAX_TARGET_YEAR;
  const pageYears = Array.from(
    { length: calendarPageEnd - calendarPageStart + 1 },
    (_, idx) => calendarPageStart + idx,
  );
  const pageRows: number[][] = [];
  for (let i = 0; i < pageYears.length; i += 3) {
    pageRows.push(pageYears.slice(i, i + 3));
  }
  const activeGridFocusYear =
    focusedCalendarYear >= calendarPageStart && focusedCalendarYear <= calendarPageEnd
      ? focusedCalendarYear
      : clampedTargetYear >= calendarPageStart && clampedTargetYear <= calendarPageEnd
        ? clampedTargetYear
        : calendarPageStart;

  function focusCalendarCell(year: number) {
    window.requestAnimationFrame(() => {
      const btn = document.querySelector<HTMLButtonElement>(
        `[data-testid="year-calendar-cell-${year}"]`,
      );
      btn?.focus();
    });
  }

  function handleYearPickerOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setCalendarPageStart(getCalendarPageStart(clampedTargetYear));
      setFocusedCalendarYear(clampedTargetYear);
    }
    setYearPickerOpen(nextOpen);
  }

  function handleSelectCalendarYear(year: number) {
    const next = clampTargetYear(year);
    if (next !== clampedTargetYear) {
      onChangeTargetYear(next);
    }
    setYearPickerOpen(false);
  }

  function handleCalendarCellKeyDown(e: KeyboardEvent<HTMLButtonElement>, year: number) {
    let delta = 0;
    if (e.key === 'ArrowRight') delta = 1;
    else if (e.key === 'ArrowLeft') delta = -1;
    else if (e.key === 'ArrowDown') delta = 3;
    else if (e.key === 'ArrowUp') delta = -3;
    else if (e.key === 'PageDown') delta = CALENDAR_PAGE_SIZE;
    else if (e.key === 'PageUp') delta = -CALENDAR_PAGE_SIZE;
    else if (e.key === 'Home') delta = calendarPageStart - year;
    else if (e.key === 'End') delta = calendarPageEnd - year;
    else return;

    e.preventDefault();
    const nextYear = clampTargetYear(year + delta);
    const nextPageStart = getCalendarPageStart(nextYear);
    if (nextPageStart !== calendarPageStart) {
      setCalendarPageStart(nextPageStart);
    }
    setFocusedCalendarYear(nextYear);
    focusCalendarCell(nextYear);
  }

  return (
    <Popover open={yearPickerOpen} onOpenChange={handleYearPickerOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-testid={triggerTestId}
          aria-label={`${clampedTargetYear} — Mở lịch chọn năm Lưu Niên (${targetYearCanChi})`}
          aria-haspopup="dialog"
          aria-expanded={yearPickerOpen}
          title={`Chọn năm Lưu Niên (${clampedTargetYear} · ${targetYearCanChi})`}
          className={cn(
            compact
              ? 'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-md border px-2 text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]'
              : 'inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 border-x border-[var(--border-fine)] px-2.5 text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]',
            yearPickerOpen
              ? compact
                ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                : 'bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
              : compact
                ? 'border-[var(--hairline-subtle,var(--border-fine))] bg-[var(--bg-canvas)] text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)]'
                : 'text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)] hover:text-[var(--vermilion-ink)]',
          )}
        >
          <span className="mono shrink-0">{clampedTargetYear}</span>
          <ChevronDown
            size={compact ? 11 : 12}
            aria-hidden="true"
            className={cn(
              'opacity-65 transition-transform duration-150 shrink-0',
              yearPickerOpen && 'rotate-180',
            )}
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        sideOffset={6}
        collisionPadding={8}
        data-testid="toolbar-year-calendar-popover"
        aria-label="Lịch chọn năm Lưu Niên"
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          focusCalendarCell(clampedTargetYear);
        }}
        className="w-[min(312px,calc(100vw-1.5rem))] p-3 flex flex-col gap-2.5"
      >
        {/* Calendar Header: 12-year cycle navigation */}
        <div className="flex items-center justify-between gap-1">
          <button
            type="button"
            data-testid="year-calendar-prev-cycle"
            aria-label="Chu kỳ 12 năm trước"
            disabled={!canPrevPage}
            onClick={() => {
              const next = Math.max(MIN_TARGET_YEAR, calendarPageStart - CALENDAR_PAGE_SIZE);
              setCalendarPageStart(next);
              setFocusedCalendarYear(next);
            }}
            className={cn(
              'inline-flex min-h-[44px] min-w-[44px] lg:min-h-[32px] lg:min-w-[32px] lg:h-8 lg:w-8 items-center justify-center rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-deep)] active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer',
              FOCUS_RING,
            )}
          >
            <ChevronLeft size={15} aria-hidden="true" />
          </button>
          <div className="flex flex-col items-center text-center leading-tight min-w-0">
            <span
              data-testid="year-calendar-range-label"
              className="mono text-[13px] font-bold text-[var(--ink-deep)]"
            >
              {calendarPageStart} – {calendarPageEnd}
            </span>
            <span className="text-[13px] font-medium text-[var(--ink-muted)]">
              Lịch năm Lưu Niên (12 Chi)
            </span>
          </div>
          <button
            type="button"
            data-testid="year-calendar-next-cycle"
            aria-label="Chu kỳ 12 năm sau"
            disabled={!canNextPage}
            onClick={() => {
              const next = Math.min(getCalendarPageStart(MAX_TARGET_YEAR), calendarPageStart + CALENDAR_PAGE_SIZE);
              setCalendarPageStart(next);
              setFocusedCalendarYear(next);
            }}
            className={cn(
              'inline-flex min-h-[44px] min-w-[44px] lg:min-h-[32px] lg:min-w-[32px] lg:h-8 lg:w-8 items-center justify-center rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-deep)] active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer',
              FOCUS_RING,
            )}
          >
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </div>

        {/* 3x4 Calendar Year Grid (Tý -> Hợi) */}
        <div
          role="grid"
          aria-label="Danh sách năm trong chu kỳ 12 năm"
          className="flex flex-col gap-1.5"
        >
          {pageRows.map((rowYears) => (
            <div key={rowYears[0]} role="row" className="grid grid-cols-3 gap-1.5">
              {rowYears.map((year) => {
                const isSelected = year === clampedTargetYear;
                const isCurrent = year === currentCalendarYear;
                const canChi = formatYearCanChi(year);
                const age =
                  birthYear !== undefined && year >= birthYear ? year - birthYear + 1 : null;
                return (
                  <div key={year} role="gridcell" aria-selected={isSelected}>
                    <button
                      type="button"
                      data-testid={`year-calendar-cell-${year}`}
                      tabIndex={year === activeGridFocusYear ? 0 : -1}
                      aria-pressed={isSelected}
                      aria-current={isCurrent ? 'date' : undefined}
                      title={
                        age !== null
                          ? `Năm ${year} (${canChi}) · ${age} tuổi Âm`
                          : `Năm ${year} (${canChi})`
                      }
                      onClick={() => handleSelectCalendarYear(year)}
                      onFocus={() => setFocusedCalendarYear(year)}
                      onKeyDown={(e) => handleCalendarCellKeyDown(e, year)}
                      className={cn(
                        'group relative flex min-h-[44px] min-w-[44px] w-full flex-col items-center justify-center rounded-sm border px-1 py-2 text-center transition-all duration-150 cursor-pointer active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]',
                        isSelected
                          ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)] shadow-xs'
                          : isCurrent
                            ? 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--ink-deep)] hover:border-[var(--astral-gold)]'
                            : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]',
                      )}
                    >
                      <span className="mono text-[13px] font-bold leading-tight">{year}</span>
                      <span
                        className={cn(
                          'mt-0.5 text-[13px] leading-tight whitespace-nowrap',
                          isSelected ? 'text-[var(--vermilion-ink)] font-semibold' : 'text-[var(--ink-muted)]',
                        )}
                      >
                        {canChi}
                      </span>
                      {isCurrent && (
                        <span
                          aria-hidden="true"
                          className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-[var(--astral-gold)]"
                        />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {/* Footer: Quick jump to current year + active Can Chi summary */}
        <div className="flex items-center justify-between gap-2 border-t border-[var(--border-fine)] pt-2">
          <button
            type="button"
            data-testid="year-calendar-today-btn"
            onClick={() => handleSelectCalendarYear(currentCalendarYear)}
            className={cn(
              'inline-flex min-h-[44px] min-w-[44px] lg:min-h-[32px] items-center gap-1 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 text-[13px] font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--astral-gold-border)] hover:bg-[var(--astral-gold-soft)] hover:text-[var(--astral-gold-ink)] active:scale-[0.98] cursor-pointer',
              FOCUS_RING,
            )}
          >
            <RotateCcw size={12} aria-hidden="true" />
            <span>Năm nay ({currentCalendarYear})</span>
          </button>
          <span className="text-[13px] font-medium text-[var(--ink-muted)] whitespace-nowrap">
            {targetYearCanChi}
            {birthYear !== undefined && clampedTargetYear >= birthYear
              ? ` · ${clampedTargetYear - birthYear + 1}t`
              : ''}
          </span>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export interface ChartCustomizePopoverProps {
  activeSilo: ActiveSiloMode;
  targetYear: number;
  consensusMode: boolean;
  hasSihuaFork?: boolean;
  forkedStars?: string[];
  showDualDiff: boolean;
  showDaiVanScrubber: boolean;
  showDvMenhOverlay: boolean;
  showDvSihuaOverlay: boolean;
  showLnSihuaOverlay: boolean;
  luuNienLayers?: LuuNienLayerPrefs;
  showBorrowedVcdStars?: boolean;
  zoomPct: 100 | 125 | 150;
  mobileBoardMode: BoardViewMode;
  mobileZoom?: 1 | 1.4 | 1.85;
  includeMobileControls?: boolean;
  triggerTestId: string;
  onToggleSilo?: (silo: ActiveSiloMode) => void;
  onToggleDualDiff?: () => void;
  onToggleDaiVanScrubber: () => void;
  onToggleDvMenh: () => void;
  onToggleDvSihua: () => void;
  onToggleLnSihua: () => void;
  onChangeLuuNienLayers?: (layers: LuuNienLayerPrefs) => void;
  onToggleBorrowedVcdStars?: () => void;
  onChangeZoomPct: (zoom: 100 | 125 | 150) => void;
  onChangeMobileBoardMode: (mode: BoardViewMode) => void;
  onCycleMobileZoom?: () => void;
  onEditProfile?: () => void;
  onPrint?: () => void;
  onOpenPoster?: () => void;
  onOpenShare?: () => void;
  onOpenXRay?: () => void;
}

export function ChartCustomizePopover({
  activeSilo,
  targetYear,
  consensusMode,
  hasSihuaFork = false,
  forkedStars = [],
  showDualDiff,
  showDaiVanScrubber,
  showDvMenhOverlay,
  showDvSihuaOverlay,
  showLnSihuaOverlay,
  luuNienLayers,
  showBorrowedVcdStars = false,
  zoomPct,
  mobileBoardMode,
  mobileZoom = 1,
  includeMobileControls = false,
  triggerTestId,
  onToggleSilo,
  onToggleDualDiff,
  onToggleDaiVanScrubber,
  onToggleDvMenh,
  onToggleDvSihua,
  onToggleLnSihua,
  onChangeLuuNienLayers,
  onToggleBorrowedVcdStars,
  onChangeZoomPct,
  onChangeMobileBoardMode,
  onCycleMobileZoom,
  onEditProfile,
  onPrint,
  onOpenPoster,
  onOpenShare,
  onOpenXRay,
}: ChartCustomizePopoverProps) {
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [canScrollDown, setCanScrollDown] = useState(false);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const clampedTargetYear = clampTargetYear(targetYear);
  const activeSiloMeta = getSiloOptionMeta(activeSilo);

  const updateScrollCue = useCallback(() => {
    const el = contentRef.current;
    if (!el) {
      setCanScrollDown(false);
      return;
    }
    const scrollable = el.scrollHeight > el.clientHeight + 2;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    setCanScrollDown(scrollable && !atBottom);
  }, []);

  useEffect(() => {
    if (!customizeOpen) {
      setCanScrollDown(false);
      return undefined;
    }
    const rafId =
      typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
        ? window.requestAnimationFrame(updateScrollCue)
        : 0;
    updateScrollCue();
    const el = contentRef.current;
    let ro: ResizeObserver | undefined;
    if (el && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(updateScrollCue);
      ro.observe(el);
    }
    return () => {
      if (rafId && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
      }
      ro?.disconnect();
    };
  }, [customizeOpen, includeMobileControls, mobileBoardMode, zoomPct, consensusMode, updateScrollCue]);

  return (
    <Popover open={customizeOpen} onOpenChange={setCustomizeOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-testid={triggerTestId}
          data-active-silo={activeSilo}
          aria-label="Tùy chỉnh Địa Bàn và xuất lá số"
          aria-expanded={customizeOpen}
          aria-haspopup="dialog"
          title={`Tùy chỉnh Địa Bàn · ${activeSiloMeta.fullLabel}`}
          className={cn(
            'relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap',
            FOCUS_RING,
            includeMobileControls
              ? customizeOpen
                ? 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)] px-2'
                : 'border-[var(--hairline-subtle,var(--border-fine))] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)] px-2'
              : customizeOpen
                ? 'gap-1 border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-2 text-[var(--astral-gold-ink)]'
                : 'gap-1 border-transparent bg-transparent px-2 text-[var(--ink-secondary)] hover:border-[var(--border-fine)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)]',
          )}
        >
          <Layers size={14} aria-hidden="true" />
          {includeMobileControls && activeSilo !== 'nam-phai' && (
            <span
              aria-hidden="true"
              className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[var(--vermilion-ink)]"
            />
          )}
          {!includeMobileControls && <span className="hidden xl:inline">Tùy chỉnh</span>}
        </button>
      </PopoverTrigger>
      <PopoverContent
        ref={contentRef}
        side="bottom"
        align="end"
        collisionPadding={{ top: 64, bottom: 72, left: 8, right: 8 }}
        data-testid={includeMobileControls ? 'mobile-customize-popover' : 'desktop-customize-popover'}
        aria-label="Tùy chỉnh Địa Bàn và xuất lá số"
        onScroll={updateScrollCue}
        className="w-[min(21.5rem,calc(100vw-1rem))] block space-y-3 overflow-y-auto overscroll-contain pt-3 pb-4 scroll-pb-6"
        style={{ maxHeight: 'min(calc(100dvh - 104px), var(--radix-popover-content-available-height, 82dvh))' }}
      >
        <div className="shrink-0 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-display text-sm font-bold leading-tight text-[var(--ink-deep)]">
              Lớp phủ Vận Hạn &amp; Hiển thị
            </div>
            {!includeMobileControls && (
              <p className="mt-0.5 mb-0 text-xs leading-tight text-[var(--ink-muted)]">
                Bật/tắt lớp Đại Vận, Lưu Niên hoặc thu phóng Địa Bàn.
              </p>
            )}
          </div>
          <button
            type="button"
            data-testid="customize-popover-close-btn"
            aria-label="Đóng bảng tùy chỉnh"
            onClick={() => setCustomizeOpen(false)}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)] cursor-pointer"
          >
            <X size={18} strokeWidth={1.6} aria-hidden="true" />
          </button>
        </div>

        {includeMobileControls && onToggleSilo && (
          <div className="shrink-0 flex flex-col gap-1 border-t border-[var(--border-fine)] pt-1">
            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Trường phái Tử Vi
              </span>
              {!consensusMode && (
                <span
                  className="inline-flex items-center rounded-xs border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--vermilion-ink)] whitespace-nowrap"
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
            <div
              role="group"
              aria-label="Chọn trường phái Tử Vi"
              className="grid grid-cols-3 gap-1.5"
            >
              {SILO_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`mobile-silo-btn-${opt.id}`}
                  aria-pressed={activeSilo === opt.id}
                  title={opt.fullLabel}
                  onClick={() => onToggleSilo(opt.id)}
                  className={cn(
                    'min-h-[44px] min-w-[44px] rounded-sm border px-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap text-center',
                    FOCUS_RING,
                    activeSilo === opt.id
                      ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                      : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)]',
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p
              data-testid="mobile-active-silo-summary"
              aria-live="polite"
              className="m-0 pt-0.5 text-[11.5px] leading-snug text-[var(--ink-secondary)]"
            >
              <strong className="text-[var(--ink-deep)]">{activeSiloMeta.fullLabel}:</strong>{' '}
              {activeSiloMeta.hintVi}
            </p>
          </div>
        )}

        {includeMobileControls && (
          <div className="shrink-0 flex flex-col gap-1 border-t border-[var(--border-fine)] pt-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Vận hạn &amp; Hồ sơ
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                data-testid="mobile-customize-daivan-btn"
                aria-pressed={showDaiVanScrubber}
                onClick={onToggleDaiVanScrubber}
                className={cn(
                  'inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-sm border px-2.5 text-xs font-semibold cursor-pointer',
                  FOCUS_RING,
                  showDaiVanScrubber
                    ? 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]'
                    : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]',
                )}
              >
                <CalendarDays size={14} aria-hidden="true" />
                <span>Đại Vận</span>
              </button>
              {onEditProfile && (
                <button
                  type="button"
                  data-testid="mobile-customize-edit-btn"
                  aria-label="Sửa thông tin lá số"
                  onClick={() => {
                    setCustomizeOpen(false);
                    onEditProfile();
                  }}
                  className={cn(
                    'inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 text-xs font-medium text-[var(--ink-deep)] cursor-pointer',
                    FOCUS_RING,
                  )}
                >
                  <Edit3 size={14} aria-hidden="true" />
                  <span>Sửa hồ sơ</span>
                </button>
              )}
            </div>
          </div>
        )}

        <div className="shrink-0 flex flex-col gap-1 border-t border-[var(--border-fine)] pt-1">
          <div className="flex items-center gap-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Lớp phủ sao &amp; hạn
            </span>
            <TermHelpPopover term="Đại Vận, Lưu Niên & VCD" testId="customize-sao-han-help-btn">
              Đại Vận là chặng 10 năm lớn; Lưu Niên là vận hạn riêng từng năm; Tứ Hóa (Lộc–Quyền–Khoa–Kỵ) là 4 biến hóa nổi bật. &ldquo;Mượn sao VCD&rdquo; hiện sao mượn từ cung đối diện cho cung trống chính tinh.
            </TermHelpPopover>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              aria-pressed={showDvMenhOverlay}
              onClick={onToggleDvMenh}
              className={cn(
                'min-h-[44px] min-w-[44px] rounded-sm border px-2.5 text-xs font-medium cursor-pointer',
                FOCUS_RING,
                showDvMenhOverlay
                  ? 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]'
                  : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]',
              )}
            >
              ĐV.Mệnh &amp; cung
            </button>
            <button
              type="button"
              aria-pressed={showDvSihuaOverlay}
              onClick={onToggleDvSihua}
              className={cn(
                'min-h-[44px] min-w-[44px] rounded-sm border px-2.5 text-xs font-medium cursor-pointer',
                FOCUS_RING,
                showDvSihuaOverlay
                  ? 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]'
                  : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]',
              )}
            >
              ĐV.Tứ Hóa
            </button>
            {onChangeLuuNienLayers && luuNienLayers ? (
              <div
                data-testid="luu-nien-layers-group"
                className="w-full rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)] p-2 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    Lớp Lưu Niên {clampedTargetYear}
                  </span>
                  <span
                    className={cn(
                      'rounded px-1.5 py-0.5 text-[10px] font-semibold',
                      isLuuNienAnyLayerActive(luuNienLayers)
                        ? 'bg-[#0F766E]/15 text-[#0F766E]'
                        : 'bg-[var(--bg-canvas)] text-[var(--ink-muted)]',
                    )}
                  >
                    {isLuuNienAnyLayerActive(luuNienLayers) ? 'Đang bật' : 'Thiên Bàn'}
                  </span>
                </div>
                <label className="flex min-h-[32px] items-center gap-2 text-xs text-[var(--ink-deep)] cursor-pointer">
                  <input
                    type="checkbox"
                    data-testid="ln-toggle-stars"
                    checked={luuNienLayers.showStars}
                    onChange={() =>
                      onChangeLuuNienLayers({ ...luuNienLayers, showStars: !luuNienLayers.showStars })
                    }
                    className="h-3.5 w-3.5 accent-[#0F766E]"
                  />
                  <span>9 Sao Lưu Niên (L.)</span>
                </label>
                <label className="flex min-h-[32px] items-center gap-2 text-xs text-[var(--ink-deep)] cursor-pointer">
                  <input
                    type="checkbox"
                    data-testid="ln-toggle-tieuhan-nguyet"
                    checked={luuNienLayers.showTieuHanNguyet}
                    onChange={() =>
                      onChangeLuuNienLayers({
                        ...luuNienLayers,
                        showTieuHanNguyet: !luuNienLayers.showTieuHanNguyet,
                      })
                    }
                    className="h-3.5 w-3.5 accent-[#0F766E]"
                  />
                  <span>Tiểu Hạn &amp; Lưu Nguyệt (Tháng 1–12)</span>
                </label>
                <label className="flex min-h-[32px] items-center gap-2 text-xs text-[var(--ink-deep)] cursor-pointer">
                  <input
                    type="checkbox"
                    data-testid="ln-toggle-sihua"
                    checked={luuNienLayers.showSihua}
                    onChange={() =>
                      onChangeLuuNienLayers({ ...luuNienLayers, showSihua: !luuNienLayers.showSihua })
                    }
                    className="h-3.5 w-3.5 accent-[var(--vermilion-ink)]"
                  />
                  <span>Lưu Tứ Hóa (L. Lộc / Quyền / Khoa / Kỵ)</span>
                </label>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    type="button"
                    data-testid="ln-preset-thienban"
                    onClick={() => onChangeLuuNienLayers(OFF_LUU_NIEN_LAYERS)}
                    className={cn(
                      'min-h-[32px] rounded-sm border px-2 text-[11px] font-medium cursor-pointer',
                      FOCUS_RING,
                      !isLuuNienAnyLayerActive(luuNienLayers)
                        ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                        : 'border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]',
                    )}
                  >
                    Chỉ xem Thiên Bàn
                  </button>
                  <button
                    type="button"
                    data-testid="ln-preset-full"
                    onClick={() => onChangeLuuNienLayers(FULL_LUU_NIEN_LAYERS)}
                    className={cn(
                      'min-h-[32px] rounded-sm border px-2 text-[11px] font-medium cursor-pointer',
                      FOCUS_RING,
                      luuNienLayers.showStars &&
                        luuNienLayers.showTieuHanNguyet &&
                        luuNienLayers.showSihua
                        ? 'border-[#0F766E]/40 bg-[#0F766E]/15 text-[#0F766E]'
                        : 'border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]',
                    )}
                  >
                    Xem đủ Vận Hạn
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                aria-pressed={showLnSihuaOverlay}
                onClick={onToggleLnSihua}
                className={cn(
                  'min-h-[44px] min-w-[44px] rounded-sm border px-2.5 text-xs font-medium cursor-pointer',
                  FOCUS_RING,
                  showLnSihuaOverlay
                    ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                    : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]',
                )}
              >
                Lưu Niên {clampedTargetYear}
              </button>
            )}
            {onToggleBorrowedVcdStars && (
              <button
                type="button"
                data-testid="toolbar-toggle-vcd-borrowed"
                aria-pressed={showBorrowedVcdStars}
                onClick={onToggleBorrowedVcdStars}
                className={cn(
                  'min-h-[44px] min-w-[44px] rounded-sm border px-2.5 text-xs font-medium cursor-pointer',
                  FOCUS_RING,
                  showBorrowedVcdStars
                    ? 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]'
                    : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]',
                )}
              >
                Mượn sao VCD
              </button>
            )}
            {onToggleDualDiff && !consensusMode && (
              <button
                type="button"
                aria-pressed={showDualDiff}
                onClick={onToggleDualDiff}
                className={cn(
                  'inline-flex min-h-[44px] min-w-[44px] items-center gap-1 rounded-sm border px-2.5 text-xs font-medium cursor-pointer',
                  FOCUS_RING,
                  showDualDiff
                    ? 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]'
                    : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]',
                )}
              >
                <ArrowLeftRight size={13} aria-hidden="true" />
                <span>So sánh 2 phái</span>
              </button>
            )}
          </div>
        </div>

        <div className="shrink-0 flex flex-col gap-1 border-t border-[var(--border-fine)] pt-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Kiểu xem &amp; Thu phóng
          </span>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'overview', label: 'Lá số 4×4' },
                { id: 'full-grid', label: 'Bảng 4×4 phóng to' },
                { id: 'cards', label: 'Thẻ cung' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mobileBoardMode === m.id}
                onClick={() => onChangeMobileBoardMode(m.id)}
                className={cn(
                  'min-h-[44px] min-w-[44px] rounded-sm border px-2 text-xs font-medium cursor-pointer whitespace-nowrap',
                  FOCUS_RING,
                  mobileBoardMode === m.id
                    ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                    : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]',
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
          <div
            role="group"
            aria-label="Mức thu phóng Địa Bàn"
            data-testid="customize-zoom-row"
            className="flex flex-wrap gap-1.5"
          >
            {(
              [
                { pct: 100, label: 'Vừa màn hình (1×)' },
                { pct: 125, label: '125%' },
                { pct: 150, label: '150%' },
              ] as const
            ).map(({ pct, label }) => {
              const isActive =
                pct === 100
                  ? zoomPct === 100 &&
                    mobileZoom === 1 &&
                    (!includeMobileControls || mobileBoardMode !== 'full-grid')
                  : zoomPct === pct;
              return (
                <button
                  key={pct}
                  type="button"
                  data-testid={`customize-zoom-${pct}`}
                  aria-pressed={isActive}
                  onClick={() => onChangeZoomPct(pct)}
                  className={cn(
                    'min-h-[44px] min-w-[44px] rounded-sm border px-2.5 text-xs font-medium cursor-pointer whitespace-nowrap',
                    FOCUS_RING,
                    pct !== 100 && 'mono',
                    isActive
                      ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                      : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]',
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
          {includeMobileControls && mobileBoardMode === 'overview' && onCycleMobileZoom && (
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[11px] text-[var(--ink-muted)]">
                Phóng nhanh 4×4 (1× / 1.4× / 1.85×)
              </span>
              <button
                type="button"
                data-testid="mobile-zoom-cycle-btn"
                aria-pressed={mobileZoom > 1}
                aria-label={`Thu phóng Lá Số: ${mobileZoom === 1 ? 'Vừa khung (1×)' : `${mobileZoom}×`}`}
                onClick={onCycleMobileZoom}
                className={cn(
                  'mono min-h-[44px] min-w-[44px] shrink-0 rounded-sm border px-2.5 text-xs font-semibold cursor-pointer',
                  FOCUS_RING,
                  mobileZoom > 1
                    ? 'border-[var(--vermilion-anchor)] bg-[var(--vermilion-anchor)] text-[var(--vermilion-cta-text)]'
                    : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]',
                )}
              >
                {mobileZoom === 1 ? '1×' : `${mobileZoom}×`}
              </button>
            </div>
          )}
        </div>

        {(onPrint || onOpenPoster || onOpenShare || onOpenXRay) && (
          <div className="shrink-0 flex flex-col gap-1 border-t border-[var(--border-fine)] pt-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Xuất &amp; Kiểm chứng
            </span>
            <div className="flex flex-wrap gap-1.5">
              {onPrint && (
                <button
                  type="button"
                  data-testid="toolbar-print-btn"
                  aria-label="In lá số A4"
                  onClick={() => {
                    setCustomizeOpen(false);
                    onPrint();
                  }}
                  className={cn(
                    'inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-xs font-medium text-[var(--ink-deep)] cursor-pointer',
                    FOCUS_RING,
                  )}
                >
                  <Printer size={14} aria-hidden="true" />
                  <span>In A4</span>
                </button>
              )}
              {onOpenPoster && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomizeOpen(false);
                    onOpenPoster();
                  }}
                  className={cn(
                    'inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-xs font-medium text-[var(--ink-deep)] cursor-pointer',
                    FOCUS_RING,
                  )}
                >
                  <FileImage size={14} aria-hidden="true" />
                  <span>Lưu Poster</span>
                </button>
              )}
              {onOpenShare && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomizeOpen(false);
                    onOpenShare();
                  }}
                  className={cn(
                    'inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-sm border border-[var(--vermilion-anchor)] bg-[var(--vermilion-anchor)] px-3 text-xs font-semibold text-[var(--vermilion-cta-text)] cursor-pointer',
                    FOCUS_RING,
                  )}
                >
                  <Link2 size={14} aria-hidden="true" />
                  <span>Chia sẻ</span>
                </button>
              )}
              {onOpenXRay && (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="toolbar-xray-btn"
                    onClick={() => {
                      setCustomizeOpen(false);
                      onOpenXRay();
                    }}
                    className={cn(
                      'inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-sm border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-3 text-xs font-semibold text-[var(--astral-gold-ink)] cursor-pointer',
                      FOCUS_RING,
                    )}
                  >
                    <BookOpenCheck size={14} aria-hidden="true" />
                    <span>Đối chiếu học thuật</span>
                  </button>
                  <TermHelpPopover term="Đối chiếu học thuật">
                    Mở phụ lục nguồn cổ thư, tọa độ thiên văn và mã kiểm chứng toán học. Dành cho người nghiên cứu sâu — người xem thông thường không cần bật.
                  </TermHelpPopover>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="shrink-0 flex items-center gap-1.5 pt-0.5 text-[11px] text-[var(--ink-muted)]">
          <Compass size={13} aria-hidden="true" />
          <span>Chạm cung bất kỳ để đồng bộ luận giải ngay</span>
        </div>

        {canScrollDown && (
          <span
            data-testid="customize-scroll-cue"
            aria-hidden="true"
            className="vm-customize-scroll-cue pointer-events-none sticky bottom-0 z-10 !mt-0 -mx-4 -mb-4 flex w-[calc(100%+2rem)] items-center justify-center gap-1 bg-gradient-to-t from-[var(--bg-surface)] from-40% via-[var(--bg-surface)]/95 to-transparent px-4 pt-4 pb-1.5 text-[11px] font-medium text-[var(--ink-muted)]"
          >
            <ChevronDown size={12} aria-hidden="true" />
            <span>Cuộn thêm</span>
          </span>
        )}
      </PopoverContent>
    </Popover>
  );
}

export function ChartToolbar({
  activeSilo,
  targetYear,
  birthYear,
  consensusMode,
  hasSihuaFork = false,
  forkedStars = [],
  showDualDiff,
  showAllStars = false,
  showDaiVanScrubber,
  showDvMenhOverlay,
  showDvSihuaOverlay,
  showLnSihuaOverlay,
  luuNienLayers,
  showBorrowedVcdStars = false,
  zoomPct,
  mobileBoardMode,
  toolbarMode = 'full',
  inspectorOpen = true,
  onToggleInspector,
  onToggleSilo,
  onChangeTargetYear,
  onToggleDualDiff,
  onToggleAllStars,
  onToggleDaiVanScrubber,
  onToggleDvMenh,
  onToggleDvSihua,
  onToggleLnSihua,
  onChangeLuuNienLayers,
  onToggleBorrowedVcdStars,
  onChangeZoomPct,
  onChangeMobileBoardMode,
  onEditProfile,
  onPrint,
  onOpenPoster,
  onOpenShare,
  onOpenXRay,
}: ChartToolbarProps) {
  const clampedTargetYear = clampTargetYear(targetYear);
  const activeSiloMeta = getSiloOptionMeta(activeSilo);

  if (toolbarMode === 'hidden') return null;

  const isCompact = toolbarMode === 'compact';

  return (
    <TooltipProvider delayDuration={250}>
      <div
        data-testid="studio-chart-toolbar"
        data-active-silo={activeSilo}
        className="vm-glass-chrome vm-print-hide hidden md:flex flex-wrap xl:flex-nowrap items-center justify-between gap-1 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)]/90 px-2 py-1 min-h-[40px] text-[12px]"
      >
        <span className="sr-only" aria-live="polite" data-testid="toolbar-silo-announcement">
          Đang xem trường phái {activeSiloMeta.fullLabel}: {activeSiloMeta.hintVi}
        </span>
        {/* Left: School selector + Year stepper + Đại Vận scrubber */}
        <div className="flex flex-wrap xl:flex-nowrap items-center gap-1 min-w-0">
          {onToggleSilo && (
            <div className="inline-flex items-center gap-0.5">
              <select
                data-testid="toolbar-silo-select"
                data-active-silo={activeSilo}
                aria-label="Chọn trường phái Tử Vi"
                title={`${activeSiloMeta.fullLabel} — ${activeSiloMeta.hintVi}`}
                value={activeSilo}
                onChange={(e) => onToggleSilo(e.target.value as ActiveSiloMode)}
                className={cn(
                  'h-[44px] min-h-[44px] min-w-[44px] rounded-md border px-2 text-[12px] font-semibold transition-colors cursor-pointer',
                  FOCUS_RING,
                  activeSilo === 'bac-phai-phi-tinh'
                    ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                    : activeSilo === 'toan-thu'
                      ? 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]'
                      : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)]',
                )}
              >
                {SILO_OPTIONS.map((opt) => (
                  <option
                    key={opt.id}
                    value={opt.id}
                    className="bg-[var(--bg-surface)] text-[var(--ink-deep)]"
                  >
                    {opt.id === 'bac-phai-phi-tinh' ? opt.fullLabel : opt.label}
                  </option>
                ))}
              </select>
              <TermHelpPopover term="3 trường phái Tử Vi" side="bottom" align="start">
                Nam Phái phổ biến nhất tại Việt Nam, cân bằng sao và ngũ hành. Toàn Thư bám sát cổ thư gốc; Bắc Phái Phi Tinh chuyên soi dòng chảy Tứ Hóa giữa các cung. Mới xem chỉ cần giữ Nam Phái.
              </TermHelpPopover>
            </div>
          )}

          {onToggleSilo && onChangeTargetYear && (
            <span
              aria-hidden="true"
              className="hidden sm:inline-block w-px h-4 bg-[var(--border-fine)] mx-0.5 shrink-0"
            />
          )}

          {onChangeTargetYear && (
            <div
              className="inline-flex items-center rounded-md border border-[var(--border-fine)] bg-transparent"
              role="group"
              aria-label="Chọn năm Lưu Niên"
            >
              <button
                type="button"
                aria-label="Năm trước"
                disabled={clampedTargetYear <= MIN_TARGET_YEAR}
                onClick={() => onChangeTargetYear(Math.max(MIN_TARGET_YEAR, clampedTargetYear - 1))}
                className={cn(
                  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-l-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] active:scale-95 disabled:opacity-40 disabled:pointer-events-none cursor-pointer',
                  FOCUS_RING,
                )}
              >
                <ChevronLeft size={14} aria-hidden="true" />
              </button>

              <YearCalendarPopover
                targetYear={clampedTargetYear}
                birthYear={birthYear}
                onChangeTargetYear={onChangeTargetYear}
                triggerTestId="toolbar-year-picker-trigger"
                align="start"
              />

              <button
                type="button"
                aria-label="Năm sau"
                disabled={clampedTargetYear >= MAX_TARGET_YEAR}
                onClick={() => onChangeTargetYear(Math.min(MAX_TARGET_YEAR, clampedTargetYear + 1))}
                className={cn(
                  'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-r-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] active:scale-95 disabled:opacity-40 disabled:pointer-events-none cursor-pointer',
                  FOCUS_RING,
                )}
              >
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>
          )}

          <button
            type="button"
            aria-pressed={showDaiVanScrubber}
            onClick={onToggleDaiVanScrubber}
            className={cn(
              'inline-flex min-h-[44px] min-w-[44px] items-center gap-1 rounded-md border px-2 text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap',
              FOCUS_RING,
              showDaiVanScrubber
                ? 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]'
                : 'border-transparent bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)]',
            )}
          >
            <CalendarDays size={14} aria-hidden="true" />
            <span>Đại Vận</span>
          </button>

          {onToggleAllStars && (
            <button
              type="button"
              data-testid="toggle-all-stars-btn"
              aria-pressed={showAllStars}
              onClick={onToggleAllStars}
              className={cn(
                'inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border px-2.5 text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap',
                FOCUS_RING,
                showAllStars
                  ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                  : 'border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)]',
              )}
            >
              <ConstellationIcon size={13} />
              <span>Hiện đủ 105 sao</span>
            </button>
          )}

          {!consensusMode && (
            <span
              className="hidden 2xl:inline-flex items-center rounded-xs border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--vermilion-ink)] whitespace-nowrap"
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

        {/* Right: Quick Action Ghost Icons + Focus Mode + Customize Popover */}
        <div className="flex flex-wrap xl:flex-nowrap items-center gap-0.5 shrink-0">
          {onToggleInspector && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  data-testid="toolbar-focus-chart-btn"
                  aria-pressed={!inspectorOpen}
                  aria-label={inspectorOpen ? 'Mở rộng toàn lá số (ẩn luận giải)' : 'Hiện lại ngăn luận giải'}
                  onClick={onToggleInspector}
                  className={cn(
                    'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-md border text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap',
                    FOCUS_RING,
                    !inspectorOpen
                      ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-2 font-semibold text-[var(--vermilion-ink)]'
                      : 'border-transparent bg-transparent 2xl:w-auto 2xl:px-2 text-[var(--ink-secondary)] hover:border-[var(--border-fine)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)]',
                  )}
                >
                  {inspectorOpen ? (
                    <Maximize2 size={14} aria-hidden="true" />
                  ) : (
                    <Minimize2 size={14} aria-hidden="true" />
                  )}
                  <span className={cn(inspectorOpen ? 'hidden 2xl:inline' : 'hidden sm:inline')}>
                    {inspectorOpen ? 'Toàn lá số' : 'Hiện luận giải'}
                  </span>
                </button>
              </TooltipTrigger>
              <TooltipContent>
                {inspectorOpen ? 'Toàn lá số — Ẩn panel Luận Giải' : 'Mở lại panel Luận Giải bên phải'}
              </TooltipContent>
            </Tooltip>
          )}

          {!isCompact && onEditProfile && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label="Sửa thông tin lá số"
                  onClick={onEditProfile}
                  className={cn(
                    'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-transparent bg-transparent text-[12px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-fine)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer',
                    FOCUS_RING,
                  )}
                >
                  <Edit3 size={14} aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Sửa thông tin sinh</TooltipContent>
            </Tooltip>
          )}

          {onOpenPoster && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  data-testid="toolbar-poster-btn"
                  aria-label="Lưu ảnh Poster"
                  onClick={onOpenPoster}
                  className={cn(
                    'hidden sm:inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-transparent bg-transparent text-[12px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-fine)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer',
                    FOCUS_RING,
                  )}
                >
                  <FileImage size={14} aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Xuất ảnh lá số độ phân giải cao</TooltipContent>
            </Tooltip>
          )}

          {onOpenShare && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  data-testid="toolbar-share-btn"
                  aria-label="Chia sẻ lá số"
                  onClick={onOpenShare}
                  className={cn(
                    'hidden sm:inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-transparent bg-transparent text-[12px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-fine)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer',
                    FOCUS_RING,
                  )}
                >
                  <Link2 size={14} aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Chia sẻ liên kết hoặc sao chép văn bản</TooltipContent>
            </Tooltip>
          )}

          <ChartCustomizePopover
            activeSilo={activeSilo}
            targetYear={clampedTargetYear}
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
            triggerTestId="chart-customize-trigger"
            onToggleSilo={onToggleSilo}
            onToggleDualDiff={onToggleDualDiff}
            onToggleDaiVanScrubber={onToggleDaiVanScrubber}
            onToggleDvMenh={onToggleDvMenh}
            onToggleDvSihua={onToggleDvSihua}
            onToggleLnSihua={onToggleLnSihua}
            onChangeLuuNienLayers={onChangeLuuNienLayers}
            onToggleBorrowedVcdStars={onToggleBorrowedVcdStars}
            onChangeZoomPct={onChangeZoomPct}
            onChangeMobileBoardMode={onChangeMobileBoardMode}
            onEditProfile={onEditProfile}
            onPrint={onPrint}
            onOpenPoster={onOpenPoster}
            onOpenShare={onOpenShare}
            onOpenXRay={onOpenXRay}
          />
        </div>
      </div>
    </TooltipProvider>
  );
}
