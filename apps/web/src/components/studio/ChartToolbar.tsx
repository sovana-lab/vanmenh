import { useEffect, useState, type KeyboardEvent } from 'react';
import {
  ArrowLeftRight,
  BookOpenCheck,
  Calendar,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Edit3,
  FileImage,
  Link2,
  Maximize2,
  Minimize2,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import type { ActiveSiloMode } from '../../lib/urlState';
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
  onToggleBorrowedVcdStars?: () => void;
  onChangeZoomPct: (zoom: 100 | 125 | 150) => void;
  onChangeMobileBoardMode: (mode: BoardViewMode) => void;
  onEditProfile?: () => void;
  onPrint?: () => void;
  onOpenPoster?: () => void;
  onOpenShare?: () => void;
  onOpenXRay?: () => void;
}

const SILO_OPTIONS: readonly { id: ActiveSiloMode; label: string }[] = [
  { id: 'nam-phai', label: 'Nam Phái' },
  { id: 'toan-thu', label: 'Toàn Thư' },
  { id: 'bac-phai-phi-tinh', label: 'Phi Tinh' },
];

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
 * Aligns each 12-year calendar page to a full 12-year Địa Chi cycle (Tý -> Hợi),
 * starting from 1900 (Canh Tý).
 */
function getCalendarPageStart(year: number): number {
  const clamped = clampTargetYear(year);
  return Math.floor((clamped - MIN_TARGET_YEAR) / CALENDAR_PAGE_SIZE) * CALENDAR_PAGE_SIZE + MIN_TARGET_YEAR;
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
  onToggleBorrowedVcdStars,
  onChangeZoomPct,
  onChangeMobileBoardMode,
  onEditProfile,
  onPrint,
  onOpenPoster,
  onOpenShare,
  onOpenXRay,
}: ChartToolbarProps) {
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [yearPickerOpen, setYearPickerOpen] = useState(false);
  const clampedTargetYear = clampTargetYear(targetYear);
  const [calendarPageStart, setCalendarPageStart] = useState(() => getCalendarPageStart(clampedTargetYear));
  const [focusedCalendarYear, setFocusedCalendarYear] = useState<number>(clampedTargetYear);

  useEffect(() => {
    setCalendarPageStart(getCalendarPageStart(clampedTargetYear));
    setFocusedCalendarYear(clampedTargetYear);
  }, [clampedTargetYear]);

  if (toolbarMode === 'hidden') return null;

  const isCompact = toolbarMode === 'compact';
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
      onChangeTargetYear?.(next);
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
    <TooltipProvider delayDuration={250}>
      <div
        data-testid="studio-chart-toolbar"
        className="vm-glass-chrome vm-print-hide flex flex-wrap xl:flex-nowrap items-center justify-between gap-1 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)]/90 px-2 py-1 min-h-[40px] text-[12px]"
      >
        {/* Left: School selector + Year stepper + Đại Vận scrubber */}
        <div className="flex flex-wrap xl:flex-nowrap items-center gap-1 min-w-0">
          {onToggleSilo && (
            <div className="inline-flex items-center gap-0.5">
              <select
                aria-label="Chọn trường phái Tử Vi"
                value={activeSilo}
                onChange={(e) => onToggleSilo(e.target.value as ActiveSiloMode)}
                className="h-[44px] min-h-[44px] lg:min-h-[32px] lg:h-8 rounded-md border border-[var(--border-fine)] bg-transparent hover:bg-[var(--bg-recessed)] px-1.5 text-[12px] font-semibold text-[var(--ink-deep)] focus:border-[var(--astral-gold)] focus:outline-none transition-colors cursor-pointer"
              >
                {SILO_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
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
                className="inline-flex min-h-[44px] min-w-[40px] lg:min-h-[32px] lg:min-w-[26px] lg:h-8 items-center justify-center rounded-l-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] active:scale-95 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
              >
                <ChevronLeft size={14} aria-hidden="true" />
              </button>

              <Popover open={yearPickerOpen} onOpenChange={handleYearPickerOpenChange}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    data-testid="toolbar-year-picker-trigger"
                    aria-label={`Mở lịch chọn năm Lưu Niên (đang xem ${clampedTargetYear} · ${targetYearCanChi})`}
                    aria-haspopup="dialog"
                    aria-expanded={yearPickerOpen}
                    title={`Chọn năm Lưu Niên (${clampedTargetYear} · ${targetYearCanChi})`}
                    className={cn(
                      'inline-flex min-h-[44px] lg:min-h-[32px] lg:h-8 items-center gap-1 border-x border-[var(--border-fine)] px-1.5 text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--astral-gold)]',
                      yearPickerOpen
                        ? 'bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                        : 'text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)] hover:text-[var(--vermilion-ink)]',
                    )}
                  >
                    <Calendar size={12} aria-hidden="true" className="opacity-75 shrink-0" />
                    <span className="mono">{clampedTargetYear}</span>
                    <ChevronDown
                      size={11}
                      aria-hidden="true"
                      className={cn(
                        'opacity-65 transition-transform duration-150 shrink-0',
                        yearPickerOpen && 'rotate-180',
                      )}
                    />
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="start"
                  sideOffset={6}
                  data-testid="toolbar-year-calendar-popover"
                  aria-label="Lịch chọn năm Lưu Niên"
                  onOpenAutoFocus={(e) => {
                    e.preventDefault();
                    focusCalendarCell(clampedTargetYear);
                  }}
                  className="w-[min(292px,calc(100vw-2rem))] p-3 flex flex-col gap-2.5"
                >
                  {/* Calendar Header: 12-year cycle navigation */}
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      data-testid="year-calendar-prev-cycle"
                      aria-label="Chu kỳ 12 năm trước"
                      disabled={!canPrevPage}
                      onClick={() =>
                        setCalendarPageStart((prev) => {
                          const next = Math.max(MIN_TARGET_YEAR, prev - CALENDAR_PAGE_SIZE);
                          setFocusedCalendarYear(next);
                          return next;
                        })
                      }
                      className="inline-flex h-10 w-10 lg:h-8 lg:w-8 items-center justify-center rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-deep)] active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
                    >
                      <ChevronLeft size={15} aria-hidden="true" />
                    </button>
                    <div className="flex flex-col items-center leading-tight">
                      <span
                        data-testid="year-calendar-range-label"
                        className="mono text-[13px] font-bold text-[var(--ink-deep)]"
                      >
                        {calendarPageStart} – {calendarPageEnd}
                      </span>
                      <span className="text-[10px] font-medium text-[var(--ink-muted)]">
                        Lịch năm Lưu Niên (12 Chi)
                      </span>
                    </div>
                    <button
                      type="button"
                      data-testid="year-calendar-next-cycle"
                      aria-label="Chu kỳ 12 năm sau"
                      disabled={!canNextPage}
                      onClick={() =>
                        setCalendarPageStart((prev) => {
                          const next = Math.min(getCalendarPageStart(MAX_TARGET_YEAR), prev + CALENDAR_PAGE_SIZE);
                          setFocusedCalendarYear(next);
                          return next;
                        })
                      }
                      className="inline-flex h-10 w-10 lg:h-8 lg:w-8 items-center justify-center rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-deep)] active:scale-95 disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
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
                                  'group relative flex min-h-[44px] w-full flex-col items-center justify-center rounded-sm border px-1.5 py-2 text-center transition-all duration-150 cursor-pointer active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--astral-gold)]',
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
                                    'mt-0.5 text-[10px] leading-tight whitespace-nowrap',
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
                      className="inline-flex min-h-[38px] lg:min-h-[32px] items-center gap-1 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 text-[11px] font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--astral-gold-border)] hover:bg-[var(--astral-gold-soft)] hover:text-[var(--astral-gold-ink)] active:scale-[0.98] cursor-pointer"
                    >
                      <RotateCcw size={11} aria-hidden="true" />
                      <span>Năm nay ({currentCalendarYear})</span>
                    </button>
                    <span className="text-[11px] font-medium text-[var(--ink-muted)] whitespace-nowrap">
                      {targetYearCanChi}
                      {birthYear !== undefined && clampedTargetYear >= birthYear
                        ? ` · ${clampedTargetYear - birthYear + 1}t`
                        : ''}
                    </span>
                  </div>
                </PopoverContent>
              </Popover>

              <button
                type="button"
                aria-label="Năm sau"
                disabled={clampedTargetYear >= MAX_TARGET_YEAR}
                onClick={() => onChangeTargetYear(Math.min(MAX_TARGET_YEAR, clampedTargetYear + 1))}
                className="inline-flex min-h-[44px] min-w-[40px] lg:min-h-[32px] lg:min-w-[26px] lg:h-8 items-center justify-center rounded-r-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] active:scale-95 disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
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
              'inline-flex min-h-[44px] lg:min-h-[32px] lg:h-8 items-center gap-1 rounded-md border px-2 text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap',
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
                'inline-flex min-h-[44px] lg:min-h-[32px] lg:h-8 items-center gap-1.5 rounded-md border px-2.5 text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap',
                showAllStars
                  ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                  : 'border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)]',
              )}
            >
              <Sparkles size={13} aria-hidden="true" />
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
                    'inline-flex min-h-[44px] min-w-[44px] lg:min-h-[32px] lg:min-w-[32px] lg:h-8 items-center justify-center gap-1 rounded-md border text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap',
                    !inspectorOpen
                      ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-2 font-semibold text-[var(--vermilion-ink)]'
                      : 'border-transparent bg-transparent lg:w-8 2xl:w-auto 2xl:px-2 text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)]',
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
                  className="inline-flex min-h-[44px] min-w-[44px] lg:min-h-[32px] lg:min-w-[32px] lg:w-8 lg:h-8 items-center justify-center rounded-md border border-transparent bg-transparent text-[12px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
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
                  className="hidden sm:inline-flex min-h-[44px] min-w-[44px] lg:min-h-[32px] lg:min-w-[32px] lg:w-8 lg:h-8 items-center justify-center rounded-md border border-transparent bg-transparent text-[12px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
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
                  className="hidden sm:inline-flex min-h-[44px] min-w-[44px] lg:min-h-[32px] lg:min-w-[32px] lg:w-8 lg:h-8 items-center justify-center rounded-md border border-transparent bg-transparent text-[12px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
                >
                  <Link2 size={14} aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent>Chia sẻ liên kết hoặc sao chép văn bản</TooltipContent>
            </Tooltip>
          )}

          <Popover open={customizeOpen} onOpenChange={setCustomizeOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                data-testid="chart-customize-trigger"
                aria-label="Tùy chỉnh Địa Bàn và xuất lá số"
                className="inline-flex min-h-[44px] min-w-[44px] lg:min-h-[32px] lg:min-w-[32px] lg:h-8 items-center justify-center gap-1 rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)]/70 px-2 text-[12px] font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)] cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal size={14} aria-hidden="true" />
                <span className="hidden xl:inline">Tùy chỉnh</span>
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-80 flex flex-col gap-3">
              <div>
                <div className="font-display text-sm font-bold text-[var(--ink-deep)]">
                  Lớp phủ Vận Hạn &amp; Hiển thị
                </div>
                <p className="m-0 text-xs text-[var(--ink-muted)]">
                  Bật/tắt lớp Đại Vận, Lưu Niên hoặc thu phóng Địa Bàn.
                </p>
              </div>

              <div className="flex flex-col gap-1.5 border-t border-[var(--border-fine)] pt-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    Lớp phủ sao &amp; hạn
                  </span>
                  <TermHelpPopover term="Đại Vận, Lưu Niên & VCD">
                    Đại Vận là chặng 10 năm lớn; Lưu Niên là vận hạn riêng từng năm; Tứ Hóa (Lộc–Quyền–Khoa–Kỵ) là 4 biến hóa nổi bật. &ldquo;Mượn sao VCD&rdquo; hiện sao mượn từ cung đối diện cho cung trống chính tinh.
                  </TermHelpPopover>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    aria-pressed={showDvMenhOverlay}
                    onClick={onToggleDvMenh}
                    className={cn(
                      'min-h-[44px] rounded-sm border px-2.5 text-xs font-medium cursor-pointer',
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
                      'min-h-[44px] rounded-sm border px-2.5 text-xs font-medium cursor-pointer',
                      showDvSihuaOverlay
                        ? 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]'
                        : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]',
                    )}
                  >
                    ĐV.Tứ Hóa
                  </button>
                  <button
                    type="button"
                    aria-pressed={showLnSihuaOverlay}
                    onClick={onToggleLnSihua}
                    className={cn(
                      'min-h-[44px] rounded-sm border px-2.5 text-xs font-medium cursor-pointer',
                      showLnSihuaOverlay
                        ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                        : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]',
                    )}
                  >
                    Lưu Niên {clampedTargetYear}
                  </button>
                  {onToggleBorrowedVcdStars && (
                    <button
                      type="button"
                      data-testid="toolbar-toggle-vcd-borrowed"
                      aria-pressed={showBorrowedVcdStars}
                      onClick={onToggleBorrowedVcdStars}
                      className={cn(
                        'min-h-[44px] rounded-sm border px-2.5 text-xs font-medium cursor-pointer',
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
                        'inline-flex min-h-[44px] items-center gap-1 rounded-sm border px-2.5 text-xs font-medium cursor-pointer',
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

              <div className="flex flex-col gap-1.5 border-t border-[var(--border-fine)] pt-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Kiểu xem &amp; Thu phóng
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: 'overview', label: 'Lá số 4×4' },
                      { id: 'full-grid', label: 'Đủ sao' },
                      { id: 'cards', label: 'Thẻ cung' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      aria-pressed={mobileBoardMode === m.id}
                      onClick={() => onChangeMobileBoardMode(m.id)}
                      className={cn(
                        'min-h-[44px] rounded-sm border px-2.5 text-xs font-medium cursor-pointer',
                        mobileBoardMode === m.id
                          ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                          : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]',
                      )}
                    >
                      {m.label}
                    </button>
                  ))}
                  {([100, 125, 150] as const).map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      aria-pressed={zoomPct === pct}
                      onClick={() => onChangeZoomPct(pct)}
                      className={cn(
                        'mono min-h-[44px] rounded-sm border px-2.5 text-xs font-medium cursor-pointer',
                        zoomPct === pct
                          ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                          : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]',
                      )}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              </div>

              {(onPrint || onOpenPoster || onOpenShare || onOpenXRay) && (
                <div className="flex flex-col gap-1.5 border-t border-[var(--border-fine)] pt-2">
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
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-xs font-medium text-[var(--ink-deep)] cursor-pointer"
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
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3 text-xs font-medium text-[var(--ink-deep)] cursor-pointer"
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
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-[var(--vermilion-anchor)] bg-[var(--vermilion-anchor)] px-3 text-xs font-semibold text-[var(--vermilion-cta-text)] cursor-pointer"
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
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] px-3 text-xs font-semibold text-[var(--astral-gold-ink)] cursor-pointer"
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

              <div className="flex items-center gap-1.5 pt-1 text-[11px] text-[var(--ink-muted)]">
                <Compass size={13} aria-hidden="true" />
                <span>Chạm cung bất kỳ để đồng bộ luận giải ngay</span>
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>
    </TooltipProvider>
  );
}
