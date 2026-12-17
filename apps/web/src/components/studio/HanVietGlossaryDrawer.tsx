import * as React from 'react';
import { BookOpen, Search, Sparkles, X } from 'lucide-react';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import { cn } from '../../lib/cn';
import type { GlossaryFilterCategory } from '../../lib/hanVietGlossary';
import { handleRovingTabKeyDown } from '../../lib/useDialogA11y';
import type { WebFullBundle } from '../../types/viewModels';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '../ui/drawer';

export interface HanVietGlossaryDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bundle?: WebFullBundle | null;
}

type HanVietGlossaryModule = typeof import('../../lib/hanVietGlossary');

let cachedGlossaryModule: HanVietGlossaryModule | null = null;
let glossaryModulePromise: Promise<HanVietGlossaryModule> | null = null;

// Preload once in Vitest so synchronous tests keep passing while prod excludes hanVietGlossary from landing preload.
if (
  !import.meta.env.PROD &&
  import.meta.env.MODE === 'test' &&
  !(globalThis as { __VM_DISABLE_TEST_GLOSSARY_PRELOAD__?: boolean }).__VM_DISABLE_TEST_GLOSSARY_PRELOAD__
) {
  cachedGlossaryModule = await import('../../lib/hanVietGlossary');
}

function loadGlossaryModule(): Promise<HanVietGlossaryModule> {
  if (cachedGlossaryModule) return Promise.resolve(cachedGlossaryModule);
  if (!glossaryModulePromise) {
    glossaryModulePromise = import('../../lib/hanVietGlossary')
      .then((mod) => {
        cachedGlossaryModule = mod;
        return mod;
      })
      .catch((err) => {
        glossaryModulePromise = null;
        throw err;
      });
  }
  return glossaryModulePromise;
}

export function HanVietGlossaryDrawer({
  open,
  onOpenChange,
  bundle,
}: HanVietGlossaryDrawerProps) {
  const isDesktop = useIsDesktop();
  const [query, setQuery] = React.useState('');
  const [category, setCategory] = React.useState<GlossaryFilterCategory>('all');
  const [glossaryMod, setGlossaryMod] = React.useState<HanVietGlossaryModule | null>(
    () => cachedGlossaryModule,
  );
  const [loadFailed, setLoadFailed] = React.useState(false);

  React.useEffect(() => {
    if (!open || glossaryMod) return;
    let cancelled = false;
    setLoadFailed(false);
    loadGlossaryModule()
      .then((mod) => {
        if (!cancelled) setGlossaryMod(mod);
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open, glossaryMod]);

  const handleRetryLoad = () => {
    setLoadFailed(false);
    loadGlossaryModule()
      .then((mod) => setGlossaryMod(mod))
      .catch(() => setLoadFailed(true));
  };

  const categoryLabelMap = React.useMemo<ReadonlyMap<string, string>>(
    () =>
      glossaryMod
        ? new Map(glossaryMod.GLOSSARY_CATEGORIES.map((c) => [c.id, c.shortLabelVi]))
        : new Map(),
    [glossaryMod],
  );

  const chartTerms = React.useMemo(
    () => (glossaryMod && bundle ? glossaryMod.extractChartGlossaryTerms(bundle) : undefined),
    [glossaryMod, bundle],
  );
  const hasChartTerms = Boolean(chartTerms && chartTerms.size > 0);

  React.useEffect(() => {
    if (glossaryMod && !hasChartTerms && category === 'on-chart') {
      setCategory('all');
    }
  }, [glossaryMod, hasChartTerms, category]);

  const entries = React.useMemo(
    () => (glossaryMod ? glossaryMod.searchGlossaryEntries(query, category, chartTerms) : []),
    [glossaryMod, query, category, chartTerms],
  );

  const filterChips = React.useMemo(() => {
    const chips: Array<{ id: GlossaryFilterCategory; label: string; isChart?: boolean }> = [
      { id: 'all', label: 'Tất cả' },
    ];
    if (hasChartTerms) {
      chips.push({
        id: 'on-chart',
        label: `Trên lá số này (${chartTerms!.size})`,
        isChart: true,
      });
    }
    if (glossaryMod) {
      for (const cat of glossaryMod.GLOSSARY_CATEGORIES) {
        chips.push({ id: cat.id, label: cat.shortLabelVi });
      }
    }
    return chips;
  }, [glossaryMod, hasChartTerms, chartTerms]);

  const effectiveCategory: GlossaryFilterCategory = filterChips.some((c) => c.id === category)
    ? category
    : 'all';
  const gradeQuery = glossaryMod ? glossaryMod.parseGlossaryStarQuery(query) : null;
  const body = !glossaryMod ? (
    loadFailed ? (
      <div
        role="alert"
        aria-live="assertive"
        className="mt-3 flex flex-col items-center gap-3 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-4 py-8 text-center"
      >
        <p className="m-0 text-sm font-semibold text-[var(--ink-deep)]">
          Không tải được dữ liệu từ điển Hán – Việt.
        </p>
        <button
          type="button"
          onClick={handleRetryLoad}
          className="inline-flex min-h-[44px] items-center justify-center rounded-sm border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--ink-deep)] hover:bg-[var(--bg-elevated)] cursor-pointer"
        >
          Thử tải lại
        </button>
      </div>
    ) : (
      <div
        role="status"
        aria-live="polite"
        className="mt-3 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-4 py-8 text-center text-sm text-[var(--ink-secondary)]"
      >
        Đang tải từ điển Hán – Việt…
      </div>
    )
  ) : (
    <div className="flex flex-col gap-3 pt-3">
      {/* Search bar */}
      <div className="relative">
        <Search
          size={15}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--ink-secondary)]"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm thuật ngữ (VD: Hóa Kỵ, Vô Chính Diệu, Đắc địa, Tử Vi...)"
          aria-label="Tìm kiếm thuật ngữ Hán Việt"
          data-testid="glossary-search-input"
          className="min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] pr-12 pl-9 text-sm text-[var(--ink-deep)] placeholder:text-[var(--ink-secondary)]/75 focus:border-[var(--vermilion-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Xóa từ khóa tìm kiếm"
            className="absolute top-1/2 right-0.5 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-sm text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-deep)] cursor-pointer"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Category filter chips */}
      <div
        role="tablist"
        aria-label="Lọc theo nhóm thuật ngữ"
        className="flex flex-wrap gap-1.5"
      >
        {filterChips.map((chip, index) => {
          const active = effectiveCategory === chip.id;
          return (
            <button
              key={chip.id}
              id={`glossary-tab-${chip.id}`}
              type="button"
              role="tab"
              tabIndex={active ? 0 : -1}
              aria-selected={active}
              aria-controls="glossary-results-panel"
              data-testid={`glossary-chip-${chip.id}`}
              onClick={() => setCategory(chip.id)}
              onKeyDown={(e) =>
                handleRovingTabKeyDown(e, index, filterChips.length, (nextIdx) => {
                  const nextChip = filterChips[nextIdx];
                  if (nextChip) setCategory(nextChip.id);
                })
              }
              className={cn(
                'inline-flex min-h-[44px] items-center gap-1 rounded-sm border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer',
                active
                  ? 'border-[var(--astral-gold-ink)] bg-[var(--bg-recessed)] text-[var(--ink-deep)]'
                  : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:border-[var(--vermilion-ink)]/50 hover:text-[var(--ink-deep)]',
              )}
            >
              {chip.isChart && <Sparkles size={12} aria-hidden="true" />}
              <span>{chip.label}</span>
            </button>
          );
        })}
      </div>

      {/* Result count */}
      <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)]">
        <span>
          Hiển thị <strong className="text-[var(--ink-deep)]">{entries.length}</strong> /{' '}
          {glossaryMod.HAN_VIET_GLOSSARY.length} thuật ngữ
        </span>
        {(query || effectiveCategory !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('all');
            }}
            className="inline-flex min-h-[44px] items-center px-2 text-xs font-semibold text-[var(--ink-deep)] hover:underline cursor-pointer"
          >
            Xem tất cả
          </button>
        )}
      </div>

      {/* Glossary cards */}
      <div
        id="glossary-results-panel"
        role="tabpanel"
        aria-labelledby={`glossary-tab-${effectiveCategory}`}
        className="flex max-h-[55dvh] flex-col gap-2 overflow-y-auto pr-0.5"
      >
        {entries.length === 0 ? (
          <div className="rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-4 py-8 text-center">
            <p className="m-0 text-sm font-semibold text-[var(--ink-deep)]">
              Không tìm thấy thuật ngữ phù hợp
            </p>
            <p className="mt-1 mb-0 text-xs text-[var(--ink-secondary)]">
              Thử gõ không dấu (ví dụ: &ldquo;hoa loc&rdquo;, &ldquo;sat pha lang&rdquo;) hoặc đổi bộ lọc nhóm.
            </p>
          </div>
        ) : (
          entries.map((entry) => {
            const onChart = Boolean(chartTerms?.has(entry.term));
            const catLabel = categoryLabelMap.get(entry.category) ?? 'Thuật ngữ';
            const grade = gradeQuery?.entry.id === entry.id ? gradeQuery.brightnessTerm : undefined;
            const isStar = entry.category === 'chinh-tinh' || entry.category === 'phu-tinh';
            const hoaKyNotes = entry.id === 'tu-hoa-hoa-ky' ? glossaryMod.hoaKyPalaceNotes(bundle) : [];
            const focusNotes = glossaryMod.focusPalaceNotes(bundle, entry.term);
            const occurrences = isStar && (query.trim() || effectiveCategory === 'on-chart')
              ? glossaryMod.extractGlossaryStarPlacements(bundle, entry.term, grade) : [];
            return (
              <article
                key={entry.id}
                data-testid={`glossary-card-${entry.id}`}
                className="rounded-sm border border-[var(--border-fine)] bg-[var(--bg-surface)] p-3 transition-colors hover:border-[var(--vermilion-ink)]/45"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <h3 className="m-0 font-display text-[15px] font-bold text-[var(--ink-deep)]">
                      {entry.term}
                    </h3>
                    {entry.aliases && entry.aliases.length > 0 && (
                      <span className="text-[11px] text-[var(--ink-secondary)]">
                        ({entry.aliases.slice(0, 2).join(', ')})
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {onChart && (
                      <span className="inline-flex items-center gap-1 rounded-sm border border-[var(--border-strong)] bg-[var(--bg-recessed)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--ink-deep)]">
                        <Sparkles size={10} aria-hidden="true" />
                        Trên lá số
                      </span>
                    )}
                    <span className="rounded-sm bg-[var(--bg-recessed)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-secondary)]">
                      {catLabel}
                    </span>
                  </div>
                </div>

                <p className="mt-1.5 mb-0 text-[13px] leading-relaxed text-[var(--ink-deep)]">
                  {entry.shortMeaningVi}
                </p>
                {grade && <p className="mt-1.5 text-xs text-[var(--ink-secondary)]">
                  {grade} là độ sáng của sao tại một vị trí, không phải kết luận tốt hay xấu.
                </p>}
                {occurrences.length > 0 && (
                  <div className="mt-2 text-xs text-[var(--ink-secondary)]" data-testid="glossary-star-placements">
                    <strong>Vị trí trên lá số</strong>
                    <ul className="space-y-1 pl-4">
                      {occurrences.map(o => <li key={o.palace + o.branch}>
                        {o.palace} ({o.branch}){o.brightness ? ' · ' + o.brightness : ''}
                        {o.borrowed ? ' · Mượn đối cung, không phải tọa thủ' : ''}
                        {!o.borrowed && o.transform ? ' · ' + o.transform : ''}
                        {!o.borrowed && o.coPresent.length > 0 && ' · Cùng cung: ' + o.coPresent.join(', ')}
                      </li>)}
                    </ul>
                  </div>
                )}
                  {hoaKyNotes.map(note => (
                    <section key={note.palace} data-testid="glossary-hoa-ky-palace-note" className="mt-2 rounded-sm bg-[var(--bg-recessed)] p-2 text-[13px]">
                      <h4 className="font-semibold">{note.palace}</h4>
                      <p>{note.condition}.</p>
                      <p>{note.meaning}</p>
                      <p className="text-xs text-[var(--ink-secondary)]">{note.source}</p>
                    </section>
                  ))}
                  {focusNotes.map(note => (
                    <section key={note.palace} data-testid="glossary-focus-palace-note" className="mt-2 rounded-sm bg-[var(--bg-recessed)] p-2 text-[13px]">
                      <h4 className="font-semibold">{note.palace}</h4>
                      <p>{note.condition}.</p>
                      <p>{note.meaning}</p>
                      <p className="text-xs text-[var(--ink-secondary)]">{note.source}</p>
                    </section>
                  ))}
                {entry.contextNotes ? (
                  <details className="mt-2 border-t border-[var(--border-fine)] pt-1">
                    <summary className="min-h-[44px] cursor-pointer py-2 text-sm font-semibold">Nghĩa theo cung và tổ hợp</summary>
                    <p className="text-xs text-[var(--ink-secondary)]">Điều kiện tham khảo theo Nam Phái; không tự áp vào lá số.</p>
                    {entry.contextNotes.map(note => (
                      <section key={note.palace} className="mt-2 rounded-sm bg-[var(--bg-recessed)] p-2 text-[13px]">
                        <h4 className="font-semibold">{note.palace}</h4>
                        <p>{note.condition}.</p>
                        <p>{note.meaning}</p>
                        <p className="text-xs text-[var(--ink-secondary)]">{note.source}</p>
                      </section>
                    ))}
                  </details>
                ) : (
                  <p className="mt-1.5 mb-0 rounded-sm bg-[var(--bg-recessed)] px-2.5 py-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {entry.everydayExampleVi}
                  </p>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          data-testid="han-viet-glossary-drawer"
          className="max-w-[680px] bg-[var(--bg-surface)] text-[var(--ink-deep)]"
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen size={18} aria-hidden="true" className="text-[var(--vermilion-ink)]" />
              <span>Từ điển Hán – Việt đời thường</span>
            </DialogTitle>
            <DialogDescription>
              Giải thích nhanh 12 cung, chính tinh, phụ tinh, Tứ Hóa, độ sáng và các khái niệm Tử Vi bằng ngôn ngữ dễ hiểu.
            </DialogDescription>
          </DialogHeader>
          {body}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent data-testid="han-viet-glossary-drawer">
        <DrawerHeader>
          <DrawerTitle className="flex items-center gap-2">
            <BookOpen size={17} aria-hidden="true" className="text-[var(--vermilion-ink)]" />
            <span>Từ điển Hán – Việt đời thường</span>
          </DrawerTitle>
          <DrawerDescription>
            Tra nhanh thuật ngữ Tử Vi sang tiếng Việt đời thường, hỗ trợ tìm không dấu.
          </DrawerDescription>
        </DrawerHeader>
        {body}
      </DrawerContent>
    </Drawer>
  );
}
