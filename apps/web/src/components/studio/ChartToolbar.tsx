import { useState } from 'react';
import {
  ArrowLeftRight,
  BookOpenCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Compass,
  Edit3,
  FileImage,
  Link2,
  Maximize2,
  Minimize2,
  Printer,
  SlidersHorizontal,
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
  consensusMode: boolean;
  hasSihuaFork?: boolean;
  forkedStars?: string[];
  showDualDiff: boolean;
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

export function ChartToolbar({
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
  showBorrowedVcdStars = false,
  zoomPct,
  mobileBoardMode,
  toolbarMode = 'full',
  inspectorOpen = true,
  onToggleInspector,
  onToggleSilo,
  onChangeTargetYear,
  onToggleDualDiff,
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

  if (toolbarMode === 'hidden') return null;

  const isCompact = toolbarMode === 'compact';

  return (
    <TooltipProvider delayDuration={250}>
      <div
        data-testid="studio-chart-toolbar"
        className="vm-glass-chrome vm-print-hide flex flex-wrap 2xl:flex-nowrap items-center justify-between gap-1.5 rounded-md border px-2 py-1 text-[12px]"
      >
        {/* Left: School selector + Year stepper + Đại Vận scrubber */}
        <div className="flex flex-wrap 2xl:flex-nowrap items-center gap-1 min-w-0">
          {onToggleSilo && (
            <div className="inline-flex items-center gap-1">
              <select
                aria-label="Chọn trường phái Tử Vi"
                value={activeSilo}
                onChange={(e) => onToggleSilo(e.target.value as ActiveSiloMode)}
                className="h-[44px] min-h-[44px] lg:min-h-[32px] lg:h-8 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-1.5 text-[12px] font-semibold text-[var(--ink-deep)] focus:border-[var(--astral-gold)] focus:outline-none cursor-pointer"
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

          {onChangeTargetYear && (
            <div
              className="inline-flex items-center rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]"
              role="group"
              aria-label="Chọn năm Lưu Niên"
            >
              <button
                type="button"
                aria-label="Năm trước"
                onClick={() => onChangeTargetYear(Math.max(1900, targetYear - 1))}
                className="inline-flex min-h-[44px] min-w-[40px] lg:min-h-[32px] lg:min-w-[28px] lg:h-8 items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-deep)] cursor-pointer"
              >
                <ChevronLeft size={14} aria-hidden="true" />
              </button>
              <span className="mono px-1 text-[12px] font-semibold text-[var(--ink-deep)] whitespace-nowrap">
                {targetYear}
              </span>
              <button
                type="button"
                aria-label="Năm sau"
                onClick={() => onChangeTargetYear(Math.min(2100, targetYear + 1))}
                className="inline-flex min-h-[44px] min-w-[40px] lg:min-h-[32px] lg:min-w-[28px] lg:h-8 items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-deep)] cursor-pointer"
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
              'inline-flex min-h-[44px] lg:min-h-[32px] lg:h-8 items-center gap-1 rounded-sm border px-2 text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap',
              showDaiVanScrubber
                ? 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]'
                : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)]',
            )}
          >
            <CalendarDays size={14} aria-hidden="true" />
            <span>Đại Vận</span>
          </button>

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
        <div className="flex flex-wrap 2xl:flex-nowrap items-center gap-0.5 shrink-0">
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
                    'inline-flex min-h-[44px] lg:min-h-[32px] lg:h-8 items-center gap-1 rounded-sm border px-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                    !inspectorOpen
                      ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                      : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)]',
                  )}
                >
                  {inspectorOpen ? (
                    <Maximize2 size={13} aria-hidden="true" />
                  ) : (
                    <Minimize2 size={13} aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">{inspectorOpen ? 'Toàn lá số' : 'Hiện luận giải'}</span>
                </button>
              </TooltipTrigger>
              <TooltipContent>
                {inspectorOpen ? 'Ẩn panel Luận Giải để xem lá số lớn nhất' : 'Mở lại panel Luận Giải bên phải'}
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
                  className="inline-flex min-h-[44px] min-w-[44px] lg:min-h-[32px] lg:min-w-[32px] lg:w-8 lg:h-8 items-center justify-center rounded-sm border border-transparent bg-transparent px-1.5 text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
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
                  className="hidden sm:inline-flex min-h-[44px] min-w-[44px] lg:min-h-[32px] lg:min-w-[32px] lg:w-8 lg:h-8 items-center justify-center rounded-sm border border-transparent bg-transparent px-1.5 text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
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
                  className="hidden sm:inline-flex min-h-[44px] min-w-[44px] lg:min-h-[32px] lg:min-w-[32px] lg:w-8 lg:h-8 items-center justify-center rounded-sm border border-transparent bg-transparent px-1.5 text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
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
                className="inline-flex min-h-[44px] min-w-[44px] lg:min-h-[32px] lg:h-8 items-center justify-center gap-1 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-2 text-xs font-semibold text-[var(--ink-deep)] hover:bg-[var(--bg-elevated)] cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal size={14} aria-hidden="true" />
                <span>Tùy chỉnh</span>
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
                    Lưu Niên {targetYear}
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
