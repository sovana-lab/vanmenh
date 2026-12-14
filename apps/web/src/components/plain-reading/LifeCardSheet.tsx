import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Grid2X2,
  Heart,
  HeartPulse,
  ShieldAlert,
  Wallet,
  X,
} from 'lucide-react';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import { cn } from '../../lib/cn';
import { ensureClassicalCjkFont } from '../../lib/loadClassicalCjkFont';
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
import type { PlainCardTone, PlainLifeCard, PlainLifeCardId } from './plainVietnameseTranslator';

export interface LifeCardSheetProps {
  card: PlainLifeCard | null;
  onClose: () => void;
  onOpenBoardPalace?: (branchIndex: number) => void;
}

const CARD_ICONS: Record<PlainLifeCardId, typeof Briefcase> = {
  'su-nghiep': Briefcase,
  'tien-bac': Wallet,
  'tinh-cam': Heart,
  'suc-khoe': HeartPulse,
};

function toneBadgeClass(tone: PlainCardTone): string {
  if (tone === 'good') {
    return 'border-[var(--jade-border)] bg-[var(--jade-soft)] text-[var(--jade-ink)]';
  }
  if (tone === 'mindful') {
    return 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]';
  }
  return 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]';
}

function LifeCardSheetBody({
  card,
  onOpenBoardPalace,
}: {
  card: PlainLifeCard;
  onOpenBoardPalace?: (branchIndex: number) => void;
}) {
  const [showBasis, setShowBasis] = useState(false);

  useEffect(() => {
    setShowBasis(false);
  }, [card.id]);

  useEffect(() => {
    if (showBasis) {
      void ensureClassicalCjkFont();
    }
  }, [showBasis]);

  return (
    <div className="flex flex-col gap-6 pt-4 pb-2 [overflow-wrap:anywhere]">
      {/* Main Plain-Vietnamese Narrative */}
      <div className="space-y-4">
        <p className="m-0 vm-plain-prose font-semibold text-[var(--ink-deep)] max-w-[62ch]">
          {card.oneLineSummaryVi}
        </p>

        <div className="space-y-[var(--vm-reading-gap)] vm-plain-prose text-[var(--ink-secondary)] max-w-[62ch]">
          {card.deepParagraphsVi.map((para, idx) => (
            <p key={idx} className="m-0">
              {para}
            </p>
          ))}
        </div>
      </div>

      {/* Actionable Do / Don't */}
      <div className="grid grid-cols-1 gap-4">
        {card.doListVi.length > 0 && (
          <section
            aria-label="Gợi ý nên làm"
            className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-recessed)]/70 p-4"
          >
            <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-[var(--ink-deep)]">
              <CheckCircle2 size={16} aria-hidden="true" className="shrink-0 text-[var(--jade-ink)]" />
              <span>Nên ưu tiên</span>
            </div>
            <ul className="m-0 space-y-2 pl-5 vm-plain-prose text-[var(--ink-secondary)]">
              {card.doListVi.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>
        )}

        {card.dontListVi.length > 0 && (
          <section
            aria-label="Điều nên tránh"
            className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-canvas)]/70 p-4"
          >
            <div className="mb-2.5 flex items-center gap-2 text-sm font-semibold text-[var(--ink-deep)]">
              <ShieldAlert size={16} aria-hidden="true" className="shrink-0 text-[var(--astral-gold-ink)]" />
              <span>Nên tránh</span>
            </div>
            <ul className="m-0 space-y-2 pl-5 vm-plain-prose text-[var(--ink-secondary)]">
              {card.dontListVi.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Collapsible Scholarly Basis ("Xem cơ sở Tử Vi") */}
      <div className="border-t border-[var(--border-fine)] pt-4">
        <button
          type="button"
          data-testid="life-card-basis-toggle"
          aria-expanded={showBasis}
          onClick={() => setShowBasis((v) => !v)}
          className="inline-flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <BookOpen size={15} aria-hidden="true" className="shrink-0 text-[var(--astral-gold-ink)]" />
            <span>Xem cơ sở Tử Vi</span>
          </span>
          {showBasis ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
        </button>

        {showBasis && (
          <div
            data-testid="life-card-basis-content"
            className="mt-3 space-y-3 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-canvas)] p-4 text-[14px] leading-relaxed text-[var(--ink-secondary)]"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[var(--ink-deep)]">
                Cung {card.scholarlyBasis.palaceName} ({card.scholarlyBasis.branchVi})
              </span>
              {card.scholarlyBasis.scoreLabel && (
                <span className="mono rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2 py-0.5 text-[13px] text-[var(--ink-muted)]">
                  {card.scholarlyBasis.scoreLabel}
                </span>
              )}
            </div>

            <p className="m-0">
              <span className="text-[var(--ink-muted)]">Chính tinh: </span>
              <span className="font-medium text-[var(--ink-deep)]">
                {card.scholarlyBasis.majorStarsLabel}
              </span>
            </p>

            {card.scholarlyBasis.sourceNoteVi && (
              <p className="m-0 text-[13.5px] text-[var(--ink-muted)]">
                {card.scholarlyBasis.sourceNoteVi}
              </p>
            )}

            {card.scholarlyBasis.rawSummaryVi && (
              <p className="m-0 text-[13.5px] text-[var(--ink-muted)]">
                {card.scholarlyBasis.rawSummaryVi}
              </p>
            )}

            {card.scholarlyBasis.matchedPatterns.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="text-[13px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Cách cục ghi nhận
                </div>
                <ul className="m-0 space-y-1 pl-4 text-[13.5px]">
                  {card.scholarlyBasis.matchedPatterns.map((pat, idx) => (
                    <li key={idx}>
                      <span className="font-medium text-[var(--ink-deep)]">{pat.nameVi}</span>
                      {pat.hanziOriginal && (
                        <span lang="zh-Hant" className="font-classical ml-1.5 text-[var(--ink-muted)]">
                          ({pat.hanziOriginal})
                        </span>
                      )}
                      {pat.classicalSource ? ` — ${pat.classicalSource}` : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {card.scholarlyBasis.citations.length > 0 && (
              <div className="space-y-2 pt-1">
                <div className="text-[13px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Trích dẫn cổ thư
                </div>
                {card.scholarlyBasis.citations.map((cit, idx) => (
                  <blockquote
                    key={idx}
                    className="m-0 border-l-2 border-[var(--border-strong)] pl-3 text-[13.5px] text-[var(--ink-secondary)]"
                  >
                    <p className="m-0">“{cit.quoteVi}”</p>
                    <footer className="mt-1 text-[13px] text-[var(--ink-muted)]">
                      — {cit.sourceVi}
                    </footer>
                  </blockquote>
                ))}
              </div>
            )}

            {onOpenBoardPalace && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onOpenBoardPalace(card.scholarlyBasis.branchIndex)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-[13px] font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--vermilion-border)] hover:text-[var(--vermilion-ink)] cursor-pointer"
                >
                  <Grid2X2 size={14} aria-hidden="true" />
                  <span>Xem cung {card.scholarlyBasis.palaceName} trên Toàn bàn 12 cung</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function LifeCardSheet({ card, onClose, onOpenBoardPalace }: LifeCardSheetProps) {
  const isDesktop = useIsDesktop();
  const isOpen = card !== null;
  const Icon = card ? CARD_ICONS[card.id] : Briefcase;
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const skipReturnFocusRef = useRef<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      skipReturnFocusRef.current = false;
      const active = document.activeElement;
      if (active instanceof HTMLElement) {
        lastTriggerRef.current = active;
      }
    }
  }, [isOpen]);

  if (isDesktop) {
    return (
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        {card && (
          <DialogContent
            hideCloseButton
            data-testid="life-card-sheet"
            onCloseAutoFocus={(e) => {
              if (skipReturnFocusRef.current) return;
              const trigger = lastTriggerRef.current;
              if (trigger && trigger.isConnected) {
                e.preventDefault();
                trigger.focus();
              }
            }}
            className="left-auto right-0 top-0 bottom-0 translate-x-0 translate-y-0 h-dvh max-h-dvh w-full max-w-[540px] rounded-none rounded-l-2xl border-l border-[var(--border-strong)] bg-[var(--bg-surface)] p-0 flex flex-col overflow-hidden"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-fine)] px-6 py-5 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--astral-gold-ink)]">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <DialogTitle className="font-display text-2xl font-bold text-[var(--ink-deep)]">
                      {card.titleVi}
                    </DialogTitle>
                    <DialogDescription className="mt-1 flex items-center gap-2">
                      <span
                        className={cn(
                          'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[13px] font-medium',
                          toneBadgeClass(card.tone),
                        )}
                      >
                        {card.toneLabelVi}
                      </span>
                    </DialogDescription>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng bảng đọc chi tiết"
                className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] cursor-pointer"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 pb-8">
              <LifeCardSheetBody
                card={card}
                onOpenBoardPalace={
                  onOpenBoardPalace
                    ? (branchIndex) => {
                        skipReturnFocusRef.current = true;
                        onClose();
                        onOpenBoardPalace(branchIndex);
                      }
                    : undefined
                }
              />
            </div>
          </DialogContent>
        )}
      </Dialog>
    );
  }

  return (
    <Drawer open={isOpen} autoFocus onOpenChange={(open) => !open && onClose()}>
      {card && (
        <DrawerContent
          data-testid="life-card-sheet"
          onCloseAutoFocus={(e) => {
            if (skipReturnFocusRef.current) return;
            const trigger = lastTriggerRef.current;
            if (trigger && trigger.isConnected) {
              e.preventDefault();
              trigger.focus();
            }
          }}
          className="max-h-[90dvh]"
        >
          <DrawerHeader className="flex-row items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--astral-gold-ink)]">
                <Icon size={18} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DrawerTitle className="text-xl">{card.titleVi}</DrawerTitle>
                <DrawerDescription className="mt-1">
                  <span
                    className={cn(
                      'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[13px] font-medium',
                      toneBadgeClass(card.tone),
                    )}
                  >
                    {card.toneLabelVi}
                  </span>
                </DrawerDescription>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng đọc chi tiết"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] cursor-pointer"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </DrawerHeader>
          <LifeCardSheetBody
            card={card}
            onOpenBoardPalace={
              onOpenBoardPalace
                ? (branchIndex) => {
                    skipReturnFocusRef.current = true;
                    onClose();
                    onOpenBoardPalace(branchIndex);
                  }
                : undefined
            }
          />
        </DrawerContent>
      )}
    </Drawer>
  );
}
