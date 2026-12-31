import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { cn } from '../../lib/cn';
import {
  readPrefersReducedMotion,
  readStoredGraphicsQuality,
  resolveEffectiveGraphicsQuality,
  subscribeGraphicsQuality,
  writeStoredGraphicsQuality,
  type GraphicsQualityMode,
} from '../../lib/qualityGovernor';
import {
  readShowMascot,
  subscribeShowMascot,
  writeShowMascot,
} from '../companion/tienSinhBus';
import {
  DEFAULT_READING_PREFS,
  isDefaultReadingPrefs,
  READING_FONT_CSS,
  type ReadingFontId,
  type ReadingPrefs,
  type ReadingSizeId,
  type ReadingSpacingId,
} from '../../lib/readingPrefs';
import {
  applyWorkspacePreset,
  DEFAULT_WORKSPACE_PREFS,
  isDefaultWorkspacePrefs,
  WORKSPACE_PRESETS,
  type ChartDensityId,
  type ChartStarScaleId,
  type RailMode,
  type ToolbarMode,
  type WorkspacePrefs,
} from '../../lib/workspacePrefs';
import { sacredAudio } from '../../lib/sacredAudio';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';

export interface ReadingPrefsPopoverProps {
  prefs: ReadingPrefs;
  onChange: (next: ReadingPrefs) => void;
  workspacePrefs?: WorkspacePrefs;
  onChangeWorkspacePrefs?: (next: WorkspacePrefs) => void;
  triggerVariant?: 'icon' | 'rail';
  side?: 'top' | 'bottom' | 'right';
  align?: 'start' | 'center' | 'end';
  className?: string;
}

const STAR_SCALE_OPTIONS: Array<{ id: ChartStarScaleId; label: string }> = [
  { id: 'sm', label: 'Nhỏ' },
  { id: 'md', label: 'Vừa' },
  { id: 'lg', label: 'Lớn' },
];

const DENSITY_OPTIONS: Array<{ id: ChartDensityId; label: string }> = [
  { id: 'compact', label: 'Gọn' },
  { id: 'comfortable', label: 'Vừa' },
  { id: 'spacious', label: 'Thoáng' },
];

const RAIL_MODE_OPTIONS: Array<{ id: RailMode; label: string }> = [
  { id: 'expanded', label: 'Mở' },
  { id: 'collapsed', label: 'Gọn' },
  { id: 'hidden', label: 'Ẩn' },
];

const TOOLBAR_MODE_OPTIONS: Array<{ id: ToolbarMode; label: string }> = [
  { id: 'full', label: 'Đủ' },
  { id: 'compact', label: 'Gọn' },
  { id: 'hidden', label: 'Ẩn' },
];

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

const GRAPHICS_QUALITY_OPTIONS: Array<{ id: GraphicsQualityMode; label: string }> = [
  { id: 'high', label: 'Cao nhất' },
  { id: 'medium', label: 'Trung bình' },
  { id: 'low', label: 'Thấp nhất' },
];

export function ReadingPrefsPopover({
  prefs,
  onChange,
  workspacePrefs,
  onChangeWorkspacePrefs,
  triggerVariant = 'icon',
  side = 'bottom',
  align = 'end',
  className,
}: ReadingPrefsPopoverProps) {
  const isCustom =
    !isDefaultReadingPrefs(prefs) ||
    (workspacePrefs ? !isDefaultWorkspacePrefs(workspacePrefs) : false);
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQualityMode>(() =>
    resolveEffectiveGraphicsQuality(readPrefersReducedMotion()),
  );
  const [showMascot, setShowMascot] = useState<boolean>(() => readShowMascot());

  useEffect(() => subscribeGraphicsQuality(setGraphicsQuality), []);
  useEffect(() => subscribeShowMascot(setShowMascot), []);
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event: MediaQueryListEvent) => {
      if (!readStoredGraphicsQuality()) {
        setGraphicsQuality(resolveEffectiveGraphicsQuality(event.matches));
      }
    };
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    }
    return undefined;
  }, []);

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
              className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[var(--vermilion-ink)]"
            />
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        side={side}
        align={align}
        data-testid="reading-prefs-popover"
        className="vm-glass-chrome w-[min(352px,calc(100vw-1.5rem))] max-h-[82dvh] overflow-y-auto p-3.5"
      >
        <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[var(--border-fine)]">
          <span className="text-[13px] font-bold text-[var(--ink-deep)]">
            Tùy chỉnh hiển thị &amp; bố cục
          </span>
          {isCustom && (
            <button
              type="button"
              data-testid="reading-prefs-reset"
              onClick={() => {
                sacredAudio.playWoodblockTap();
                onChange({ ...DEFAULT_READING_PREFS });
                onChangeWorkspacePrefs?.({ ...DEFAULT_WORKSPACE_PREFS });
              }}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-deep)] cursor-pointer"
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

          <div className="hidden md:block" data-testid="prefs-graphics-quality">
            <p className="m-0 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Đồ họa 3D (PC)
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {GRAPHICS_QUALITY_OPTIONS.map((opt) => {
                const active = graphicsQuality === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`prefs-graphics-${opt.id}`}
                    aria-pressed={active}
                    onClick={() => {
                      sacredAudio.playWoodblockTap();
                      writeStoredGraphicsQuality(opt.id);
                    }}
                    className={cn(
                      'min-h-[44px] rounded-sm border px-1.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                      active
                        ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                        : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] hover:border-[var(--border-strong)]',
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Linh vật Tiên Sinh */}
          <div>
            <p className="m-0 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Linh vật đồng hành
            </p>
            <button
              type="button"
              data-testid="prefs-toggle-mascot"
              aria-pressed={showMascot}
              onClick={() => {
                sacredAudio.playWoodblockTap();
                writeShowMascot(!showMascot);
              }}
              className={cn(
                'flex w-full min-h-[44px] items-center justify-between rounded-sm border px-2.5 text-xs font-semibold transition-colors cursor-pointer',
                showMascot
                  ? 'border-[var(--jade-border)] bg-[var(--jade-soft)] text-[var(--jade-ink)]'
                  : 'border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)]',
              )}
            >
              <span>Hiện Linh vật Tiên Sinh</span>
              <span>{showMascot ? 'Hiện' : 'Ẩn'}</span>
            </button>
          </div>
          {/* Bố cục & Thanh công cụ (Workspace Customizer) */}
          {workspacePrefs && onChangeWorkspacePrefs && (
            <div className="flex flex-col gap-3 pt-2.5 border-t border-[var(--border-fine)]">
              <div>
                <p className="m-0 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Bố cục nhanh (Preset)
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {WORKSPACE_PRESETS.map((p) => {
                    const active = workspacePrefs.preset === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        data-testid={`workspace-preset-${p.id}`}
                        aria-pressed={active}
                        title={p.hint}
                        onClick={() => {
                          sacredAudio.playWoodblockTap();
                          onChangeWorkspacePrefs(applyWorkspacePreset(p.id, workspacePrefs));
                        }}
                        className={cn(
                          'min-h-[44px] rounded-sm border px-2 py-1 text-xs font-semibold transition-colors cursor-pointer',
                          active
                            ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                            : 'border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)]',
                        )}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="m-0 mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    Menu trái
                  </p>
                  <div className="grid grid-cols-3 gap-1">
                    {RAIL_MODE_OPTIONS.map((opt) => {
                      const active = workspacePrefs.railMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`workspace-rail-${opt.id}`}
                          aria-pressed={active}
                          onClick={() => {
                            sacredAudio.playWoodblockTap();
                            onChangeWorkspacePrefs({ ...workspacePrefs, railMode: opt.id });
                          }}
                          className={cn(
                            'min-h-[44px] rounded-sm border px-1 text-[11px] font-semibold transition-colors cursor-pointer',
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

                <div>
                  <p className="m-0 mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    Thanh công cụ
                  </p>
                  <div className="grid grid-cols-3 gap-1">
                    {TOOLBAR_MODE_OPTIONS.map((opt) => {
                      const active = workspacePrefs.toolbarMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`workspace-toolbar-${opt.id}`}
                          aria-pressed={active}
                          onClick={() => {
                            sacredAudio.playWoodblockTap();
                            onChangeWorkspacePrefs({ ...workspacePrefs, toolbarMode: opt.id });
                          }}
                          className={cn(
                            'min-h-[44px] rounded-sm border px-1 text-[11px] font-semibold transition-colors cursor-pointer',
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

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  data-testid="workspace-toggle-inspector"
                  aria-pressed={workspacePrefs.inspectorOpen}
                  onClick={() => {
                    sacredAudio.playWoodblockTap();
                    onChangeWorkspacePrefs({
                      ...workspacePrefs,
                      inspectorOpen: !workspacePrefs.inspectorOpen,
                    });
                  }}
                  className={cn(
                    'min-h-[44px] rounded-sm border px-2 text-xs font-semibold transition-colors cursor-pointer',
                    workspacePrefs.inspectorOpen
                      ? 'border-[var(--jade-border)] bg-[var(--jade-soft)] text-[var(--jade-ink)]'
                      : 'border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)]',
                  )}
                >
                  Luận giải: {workspacePrefs.inspectorOpen ? 'Hiện' : 'Ẩn'}
                </button>
                <button
                  type="button"
                  data-testid="workspace-toggle-daivan"
                  aria-pressed={workspacePrefs.showDaiVanBar}
                  onClick={() => {
                    sacredAudio.playWoodblockTap();
                    onChangeWorkspacePrefs({
                      ...workspacePrefs,
                      showDaiVanBar: !workspacePrefs.showDaiVanBar,
                    });
                  }}
                  className={cn(
                    'min-h-[44px] rounded-sm border px-2 text-xs font-semibold transition-colors cursor-pointer',
                    workspacePrefs.showDaiVanBar
                      ? 'border-[var(--jade-border)] bg-[var(--jade-soft)] text-[var(--jade-ink)]'
                      : 'border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)]',
                  )}
                >
                  Đại Vận: {workspacePrefs.showDaiVanBar ? 'Hiện' : 'Ẩn'}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="m-0 mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    Cỡ chữ sao
                  </p>
                  <div className="grid grid-cols-3 gap-1">
                    {STAR_SCALE_OPTIONS.map((opt) => {
                      const active = workspacePrefs.chartStarScale === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`chart-star-scale-${opt.id}`}
                          aria-pressed={active}
                          onClick={() => {
                            sacredAudio.playWoodblockTap();
                            onChangeWorkspacePrefs({ ...workspacePrefs, chartStarScale: opt.id });
                          }}
                          className={cn(
                            'min-h-[44px] rounded-sm border px-1 text-[11px] font-semibold transition-colors cursor-pointer',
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

                <div>
                  <p className="m-0 mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    Mật độ cung
                  </p>
                  <div className="grid grid-cols-3 gap-1">
                    {DENSITY_OPTIONS.map((opt) => {
                      const active = workspacePrefs.chartDensity === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`chart-density-${opt.id}`}
                          aria-pressed={active}
                          onClick={() => {
                            sacredAudio.playWoodblockTap();
                            onChangeWorkspacePrefs({ ...workspacePrefs, chartDensity: opt.id });
                          }}
                          className={cn(
                            'min-h-[44px] rounded-sm border px-1 text-[11px] font-semibold transition-colors cursor-pointer',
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
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
