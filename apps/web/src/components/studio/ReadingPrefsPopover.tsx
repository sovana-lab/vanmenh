import { RotateCcw } from 'lucide-react';
import { cn } from '../../lib/cn';
import {
  DEFAULT_READING_PREFS,
  isDefaultReadingPrefs,
  READING_FONT_CSS,
  type ReadingFontId,
  type ReadingPrefs,
  type ReadingSizeId,
  type ReadingSpacingId,
} from '../../lib/readingPrefs';
import { sacredAudio } from '../../lib/sacredAudio';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';

export interface ReadingPrefsPopoverProps {
  prefs: ReadingPrefs;
  onChange: (next: ReadingPrefs) => void;
  triggerVariant?: 'icon' | 'rail';
  side?: 'top' | 'bottom' | 'right';
  align?: 'start' | 'center' | 'end';
  className?: string;
}

const FONT_OPTIONS: Array<{ id: ReadingFontId; label: string }> = [
  { id: 'modern', label: 'Hiện đại' },
  { id: 'book', label: 'Sách giấy' },
  { id: 'calligraphy', label: 'Thư pháp' },
];

const SIZE_OPTIONS: Array<{ id: ReadingSizeId; label: string }> = [
  { id: 'sm', label: 'Nhỏ' },
  { id: 'md', label: 'Vừa' },
  { id: 'lg', label: 'Lớn' },
  { id: 'xl', label: 'Rất lớn' },
];

const SPACING_OPTIONS: Array<{ id: ReadingSpacingId; label: string }> = [
  { id: 'normal', label: 'Chuẩn' },
  { id: 'relaxed', label: 'Thư giãn' },
];

export function ReadingPrefsPopover({
  prefs,
  onChange,
  triggerVariant = 'icon',
  side = 'bottom',
  align = 'end',
  className,
}: ReadingPrefsPopoverProps) {
  const isCustom = !isDefaultReadingPrefs(prefs);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-testid="reading-prefs-trigger"
          aria-label="Tùy chỉnh kiểu chữ và cỡ chữ đọc"
          title="Tùy chỉnh kiểu chữ, cỡ chữ & giãn dòng"
          onClick={() => sacredAudio.playWoodblockTap()}
          className={cn(
            'relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm transition-colors cursor-pointer',
            triggerVariant === 'rail'
              ? 'border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] hover:border-[var(--border-strong)] px-2.5'
              : 'border border-transparent bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)]',
            className,
          )}
        >
          <span className="font-display font-bold text-[15px] leading-none tracking-tight">
            Aa
          </span>
          {isCustom && (
            <span
              aria-hidden="true"
              className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[var(--vermilion-anchor)]"
            />
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        side={side}
        align={align}
        data-testid="reading-prefs-popover"
        className="w-[min(320px,calc(100vw-1.5rem))] p-3.5"
      >
        <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[var(--border-fine)]">
          <span className="text-[13px] font-bold text-[var(--ink-deep)]">
            Tùy chỉnh hiển thị đọc
          </span>
          {isCustom && (
            <button
              type="button"
              data-testid="reading-prefs-reset"
              onClick={() => {
                sacredAudio.playWoodblockTap();
                onChange({ ...DEFAULT_READING_PREFS });
              }}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-deep)] cursor-pointer"
            >
              <RotateCcw size={12} aria-hidden="true" />
              <span>Đặt lại</span>
            </button>
          )}
        </div>

        <div className="flex flex-col gap-3">
          {/* Kiểu chữ */}
          <div>
            <p className="m-0 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Kiểu chữ
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {FONT_OPTIONS.map((opt) => {
                const active = prefs.font === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      sacredAudio.playWoodblockTap();
                      onChange({ ...prefs, font: opt.id });
                    }}
                    style={{ fontFamily: READING_FONT_CSS[opt.id] }}
                    className={cn(
                      'min-h-[44px] rounded-sm border px-2 py-1 text-xs font-semibold transition-colors cursor-pointer',
                      active
                        ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                        : 'border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)]',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cỡ chữ */}
          <div>
            <p className="m-0 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Cỡ chữ
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {SIZE_OPTIONS.map((opt) => {
                const active = prefs.size === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      sacredAudio.playWoodblockTap();
                      onChange({ ...prefs, size: opt.id });
                    }}
                    className={cn(
                      'min-h-[44px] rounded-sm border px-1.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                      active
                        ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                        : 'border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)]',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Giãn dòng */}
          <div>
            <p className="m-0 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Giãn dòng
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {SPACING_OPTIONS.map((opt) => {
                const active = prefs.spacing === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      sacredAudio.playWoodblockTap();
                      onChange({ ...prefs, spacing: opt.id });
                    }}
                    className={cn(
                      'min-h-[44px] rounded-sm border px-2 py-1 text-xs font-semibold transition-colors cursor-pointer',
                      active
                        ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                        : 'border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)]',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
