import { chartPalaceGuide, relatedReading } from '../plain-reading/palaceGuide';
import { useEffect, useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Compass, Sparkles, X } from 'lucide-react';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import { cn } from '../../lib/cn';
import { ensureClassicalCjkFont } from '../../lib/loadClassicalCjkFont';
import type {
  WebExpertPalaceScore,
  WebPalaceViewModel,
  WebProvenanceChip,
  WebZiweiSheetViewModel,
} from '../../types/viewModels';
import { buildPalacePlainSummary, type PlainCardTone } from '../plain-reading/plainVietnameseTranslator';
import { PalaceDetailContent } from '../studio/PalaceDetailContent';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '../ui/dialog';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '../ui/drawer';

export interface DualLayerPalaceSheetProps {
  palace: WebPalaceViewModel | null;
  sheet: WebZiweiSheetViewModel;
  palaceScore?: WebExpertPalaceScore | null;
  provenanceChips?: WebProvenanceChip[];
  showScholarlyXRay?: boolean;
  onSelectBranch?: (branchIndex: number) => void;
  onClose: () => void;
}

function toneBadgeClass(tone: PlainCardTone): string {
  if (tone === 'good') {
    return 'border-[var(--jade-border)] bg-[var(--jade-soft)] text-[var(--jade-ink)]';
  }
  if (tone === 'mindful') {
    return 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]';
  }
  return 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]';
}

function DualLayerBody({
  palace,
  sheet,
  palaceScore,
  plainSummary,
  provenanceChips,
  showScholarlyXRay,
  onSelectBranch,
}: {
  palace: WebPalaceViewModel;
  sheet: WebZiweiSheetViewModel;
  palaceScore?: WebExpertPalaceScore | null;
  plainSummary: ReturnType<typeof buildPalacePlainSummary>;
  provenanceChips?: WebProvenanceChip[];
  showScholarlyXRay?: boolean;
  onSelectBranch?: (branchIndex: number) => void;
}) {
  const [showScholarly, setShowScholarly] = useState(false);

  useEffect(() => {
    setShowScholarly(false);
  }, [palace.branchIndex]);

  useEffect(() => {
    if (showScholarly) {
      void ensureClassicalCjkFont();
    }
  }, [showScholarly]);

  const comparison = relatedReading(palace, sheet.palacesByBranch);
  return (
    <div className="flex flex-col gap-6 pt-4 pb-3">
      {/* LAYER 1 (TOP): Ý NGHĨA ĐỜI THƯỜNG */}
      <section aria-label="Ý nghĩa đời thường" data-testid="palace-plain-layer" className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--astral-gold-ink)]">
            <Sparkles size={13} aria-hidden="true" />
            <span>Ý nghĩa đời thường</span>
          </span>
          <span
            className={cn(
              'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
              toneBadgeClass(plainSummary.tone),
            )}
          >
            {plainSummary.toneLabelVi}
          </span>
        </div>

        <p className="m-0 text-[17px] leading-[1.78] text-[var(--ink-deep)] max-w-[62ch]">
          {plainSummary.everydayOverviewVi}
        </p>

        {plainSummary.everydayTraitsVi.length > 0 && (
          <ul className="m-0 space-y-2 pl-5 text-[15.5px] leading-[1.7] text-[var(--ink-secondary)] max-w-[62ch]">
            {plainSummary.everydayTraitsVi.map((trait, idx) => (
              <li key={idx}>{trait}</li>
            ))}
          </ul>
        )}

        <div className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-recessed)]/75 p-4 space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--vermilion-ink)]">
            <Compass size={13} aria-hidden="true" />
            <span>Gợi ý ứng dụng</span>
          </div>
          <p className="m-0 text-[15.5px] leading-[1.7] text-[var(--ink-deep)] max-w-[62ch]">
            {plainSummary.actionTipVi}
          </p>
        </div>
        {comparison && <p className="leading-relaxed">{comparison.text}</p>}
      </section>

      {/* LAYER 2 (BOTTOM): CƠ SỞ HỌC THUẬT & CỔ THƯ (Collapsible) */}
      <section
        aria-label="Cơ sở học thuật và cổ thư"
        className="border-t border-[var(--border-fine)] pt-4"
      >
        <button
          type="button"
          data-testid="palace-scholarly-toggle"
          aria-expanded={showScholarly}
          onClick={() => setShowScholarly((v) => !v)}
          className="inline-flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--border-strong)] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <BookOpen size={15} aria-hidden="true" className="shrink-0 text-[var(--astral-gold-ink)]" />
            <span>Cơ sở học thuật &amp; Cổ thư</span>
          </span>
          {showScholarly ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
        </button>

        {showScholarly && (
          <div data-testid="palace-scholarly-layer" className="mt-4">
            <p className="mb-3 leading-relaxed">{chartPalaceGuide(palace, sheet.palacesByBranch).source}</p>
            {comparison && <p>Ví dụ trên đối chiếu với {comparison.basis}. Các cung liên quan · {comparison.source}.</p>}
            <PalaceDetailContent
              palace={palace}
              sheet={sheet}
              palaceScore={palaceScore}
              provenanceChips={provenanceChips}
              showScholarlyXRay={showScholarlyXRay || showScholarly}
              readingMode="expert"
              hideHeader
              onSelectBranch={onSelectBranch}
            />
          </div>
        )}
      </section>
    </div>
  );
}

export function DualLayerPalaceSheet({
  palace,
  sheet,
  palaceScore = null,
  provenanceChips = [],
  showScholarlyXRay = false,
  onSelectBranch,
  onClose,
}: DualLayerPalaceSheetProps) {
  const isDesktop = useIsDesktop();
  const isOpen = palace !== null;

  const plainSummary = useMemo(
    () => (palace ? buildPalacePlainSummary(palace, palaceScore, sheet.palacesByBranch) : null),
    [palace, palaceScore, sheet.palacesByBranch],
  );

  const subtitleText = palace
    ? `Cung ${palace.palaceName} · ${palace.stemVi} ${palace.branchVi}`
    : '';

  if (isDesktop) {
    return (
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        {palace && plainSummary && (
          <DialogContent
            hideCloseButton
            data-testid="palace-dual-sheet"
            className="left-auto right-0 top-0 bottom-0 translate-x-0 translate-y-0 h-dvh max-h-dvh w-full max-w-[540px] rounded-none rounded-l-2xl border-l border-[var(--border-strong)] bg-[var(--bg-surface)] p-0 flex flex-col overflow-hidden"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-fine)] px-6 py-5 shrink-0">
              <div className="min-w-0">
                <DialogTitle className="font-display text-2xl font-bold text-[var(--ink-deep)]">
                  {plainSummary.palaceTitlePlainVi}
                </DialogTitle>
                <DialogDescription className="mt-1 text-sm text-[var(--ink-muted)]">
                  {subtitleText}
                </DialogDescription>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng ngăn giải nghĩa cung"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] cursor-pointer"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 pb-8">
              <DualLayerBody
                palace={palace}
                sheet={sheet}
                palaceScore={palaceScore}
                plainSummary={plainSummary}
                provenanceChips={provenanceChips}
                showScholarlyXRay={showScholarlyXRay}
                onSelectBranch={onSelectBranch}
              />
            </div>
          </DialogContent>
        )}
      </Dialog>
    );
  }

  return (
    <Drawer open={isOpen} onOpenChange={(open) => !open && onClose()}>
      {palace && plainSummary && (
        <DrawerContent data-testid="mobile-palace-vaul-drawer" className="max-h-[90dvh]">
          <DrawerHeader className="flex-row items-start justify-between gap-3">
            <div className="min-w-0">
              <DrawerTitle className="text-xl">{plainSummary.palaceTitlePlainVi}</DrawerTitle>
              <DrawerDescription>{subtitleText}</DrawerDescription>
            </div>
            <button
              type="button"
              aria-label="Đóng ngăn giải nghĩa cung"
              onClick={onClose}
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] cursor-pointer"
            >
              <X size={18} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </DrawerHeader>
          <DualLayerBody
            palace={palace}
            sheet={sheet}
            palaceScore={palaceScore}
            plainSummary={plainSummary}
            provenanceChips={provenanceChips}
            showScholarlyXRay={showScholarlyXRay}
            onSelectBranch={onSelectBranch}
          />
        </DrawerContent>
      )}
    </Drawer>
  );
}
