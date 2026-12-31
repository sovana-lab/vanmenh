import { useCallback, useEffect, useRef, useState, type Ref } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { sacredAudio } from '../../lib/sacredAudio';
import {
  getTienSinhAvatar160,
  getTienSinhAvatarSrcSet,
  getTienSinhMoodLabel,
  readShowMascot,
  subscribeShowMascot,
  subscribeTienSinhMood,
  type TienSinhMood,
} from './tienSinhBus';

export type { TienSinhMood };

export type TienSinhCompanionMode = 'inline' | 'docked';
export type TienSinhCompanionSize = 'sm' | 'md' | 'lg';

export interface TienSinhCompanionProps {
  mode?: TienSinhCompanionMode;
  mood?: TienSinhMood;
  message?: string;
  size?: TienSinhCompanionSize;
  className?: string;
  showName?: boolean;
  /** Docked mode props (used by FloatingAiChatWidget to avoid duplicate FABs) */
  onClick?: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
  testId?: string;
  ariaLabel?: string;
  ariaHasPopup?: 'dialog' | 'menu' | 'listbox' | 'tree' | 'grid' | boolean;
  ariaExpanded?: boolean;
  defaultBubbleText?: string;
  listenToBus?: boolean;
}

const DEFAULT_BUBBLE_TIMEOUT_MS = 7000;

const INLINE_SIZE_CONFIG: Record<
  TienSinhCompanionSize,
  { frame: string; text: string; px: number }
> = {
  sm: { frame: 'h-10 w-10', text: 'text-[12.5px] leading-snug', px: 40 },
  md: { frame: 'h-14 w-14', text: 'text-[13.5px] leading-relaxed', px: 56 },
  lg: { frame: 'h-[76px] w-[76px]', text: 'text-[14px] leading-relaxed', px: 76 },
};

const COMPANION_KEYFRAMES = `
  @keyframes vm-ts-float {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-3px); }
  }
  @keyframes vm-ts-aura-pulse {
    0%, 100% { opacity: 0.72; transform: scale(0.97); }
    50% { opacity: 1; transform: scale(1.04); }
  }
  @keyframes vm-ts-bubble-in {
    from { transform: translateY(3px); }
    to { transform: translateY(0); }
  }
  .vm-ts-float {
    animation: vm-ts-float 4.8s ease-in-out infinite;
  }
  .vm-ts-aura-pulse {
    animation: vm-ts-aura-pulse 3.6s ease-in-out infinite;
  }
  .vm-ts-bubble {
    opacity: 1;
    animation: vm-ts-bubble-in 0.2s ease-out both;
  }
  @media (prefers-reduced-motion: reduce) {
    .vm-ts-float,
    .vm-ts-aura-pulse,
    .vm-ts-bubble {
      animation: none !important;
      opacity: 1 !important;
      transform: none !important;
    }
  }
`;

function moodAuraGradient(mood: TienSinhMood): string {
  switch (mood) {
    case 'grand-auspicious':
      return 'radial-gradient(circle at 50% 54%, rgba(240, 207, 133, 0.44) 0%, rgba(216, 179, 101, 0.20) 48%, transparent 76%)';
    case 'auspicious':
      return 'radial-gradient(circle at 50% 54%, rgba(216, 179, 101, 0.36) 0%, rgba(216, 179, 101, 0.14) 48%, transparent 75%)';
    case 'caution':
      return 'radial-gradient(circle at 50% 54%, rgba(212, 59, 33, 0.26) 0%, rgba(216, 179, 101, 0.14) 48%, transparent 75%)';
    case 'thinking':
      return 'radial-gradient(circle at 50% 54%, rgba(232, 184, 91, 0.34) 0%, rgba(78, 122, 107, 0.14) 50%, transparent 76%)';
    case 'explaining':
    case 'greeting':
    default:
      return 'radial-gradient(circle at 50% 54%, rgba(216, 179, 101, 0.30) 0%, rgba(216, 179, 101, 0.10) 48%, transparent 74%)';
  }
}

interface MascotCutoutProps {
  mood: TienSinhMood;
  sizeClass: string;
  px: number;
  sizesAttr: string;
  dropShadow?: boolean;
}

function MascotCutout({
  mood,
  sizeClass,
  px,
  sizesAttr,
  dropShadow = false,
}: MascotCutoutProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = getTienSinhAvatar160(mood);
  const srcSet = getTienSinhAvatarSrcSet(mood);
  const hasFailed = failedSrc === src;
  const isPulsing =
    mood === 'thinking' || mood === 'auspicious' || mood === 'grand-auspicious';

  return (
    <span className={cn('relative inline-flex shrink-0 items-center justify-center', sizeClass)}>
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute -inset-1.5 rounded-full',
          isPulsing && 'vm-ts-aura-pulse',
        )}
        style={{ background: moodAuraGradient(mood) }}
      />
      {hasFailed ? (
        <span
          aria-hidden="true"
          className="relative h-full w-full rounded-full"
          style={{ background: moodAuraGradient(mood) }}
        />
      ) : (
        <img
          src={src}
          srcSet={srcSet}
          sizes={sizesAttr}
          alt=""
          aria-hidden="true"
          width={px}
          height={px}
          decoding="async"
          loading="lazy"
          onError={() => setFailedSrc(src)}
          style={
            dropShadow
              ? { filter: 'drop-shadow(0 6px 14px rgba(11, 9, 7, 0.38))' }
              : undefined
          }
          className="relative h-full w-full object-contain object-bottom select-none pointer-events-none"
        />
      )}
    </span>
  );
}

export function TienSinhCompanion({
  mode = 'inline',
  mood = 'greeting',
  message,
  size = 'md',
  className,
  showName = false,
  onClick,
  buttonRef,
  testId,
  ariaLabel = 'Hỏi AI — Mở Trợ lý Vận Mệnh',
  ariaHasPopup = 'dialog',
  ariaExpanded = false,
  defaultBubbleText,
  listenToBus,
}: TienSinhCompanionProps) {
  const shouldListen = listenToBus ?? mode === 'docked';

  const [busMood, setBusMood] = useState<TienSinhMood>(mood);
  const [busMessage, setBusMessage] = useState<string | undefined>(undefined);
  const [bubbleVisible, setBubbleVisible] = useState<boolean>(
    Boolean(mode === 'docked' && defaultBubbleText),
  );
  const [showMascot, setShowMascot] = useState<boolean>(() =>
    mode === 'docked' ? readShowMascot() : true,
  );
  const bubbleTimerRef = useRef<ReturnType<typeof globalThis.setTimeout> | null>(null);

  const activeMood = shouldListen ? busMood : mood;
  const activeMessage = shouldListen ? (busMessage ?? message ?? defaultBubbleText) : message;

  const clearBubbleTimer = useCallback(() => {
    if (bubbleTimerRef.current !== null) {
      globalThis.clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = null;
    }
  }, []);

  const scheduleBubbleHide = useCallback(
    (durationMs = DEFAULT_BUBBLE_TIMEOUT_MS) => {
      clearBubbleTimer();
      bubbleTimerRef.current = globalThis.setTimeout(() => {
        bubbleTimerRef.current = null;
        setBubbleVisible(false);
      }, durationMs);
    },
    [clearBubbleTimer],
  );

  useEffect(() => {
    if (!shouldListen) {
      setBusMood(mood);
    }
  }, [mood, shouldListen]);

  // Subscribe to shared visibility preference (ReadingPrefsPopover <-> TienSinhCompanion)
  useEffect(() => {
    if (mode !== 'docked') return undefined;
    setShowMascot(readShowMascot());
    return subscribeShowMascot((visible) => {
      setShowMascot(visible);
      if (!visible) {
        setBubbleVisible(false);
        clearBubbleTimer();
      }
    });
  }, [mode, clearBubbleTimer]);

  // Subscribe to global companion mood bus (docked mode by default)
  useEffect(() => {
    if (!shouldListen) return undefined;
    const unsub = subscribeTienSinhMood((detail) => {
      setBusMood(detail.mood);
      if (detail.message) {
        setBusMessage(detail.message);
        setBubbleVisible(true);
        scheduleBubbleHide(detail.durationMs ?? DEFAULT_BUBBLE_TIMEOUT_MS);
        sacredAudio.playCompanionWhisper();
      }
    });
    return () => {
      unsub();
      clearBubbleTimer();
    };
  }, [shouldListen, scheduleBubbleHide, clearBubbleTimer]);

  // Auto-hide initial docked bubble after a calm pause & on mobile scroll
  useEffect(() => {
    if (mode !== 'docked') return undefined;
    if (bubbleVisible && showMascot) {
      scheduleBubbleHide(DEFAULT_BUBBLE_TIMEOUT_MS);
    }
    const handleScroll = () => {
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setBubbleVisible(false);
        clearBubbleTimer();
      }
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', handleScroll, { passive: true });
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('scroll', handleScroll);
      }
      clearBubbleTimer();
    };
  }, [mode, bubbleVisible, showMascot, scheduleBubbleHide, clearBubbleTimer]);

  // ---------------- INLINE MODE ----------------
  if (mode === 'inline') {
    const dims = INLINE_SIZE_CONFIG[size];
    return (
      <div
        data-testid={testId ?? 'tien-sinh-inline'}
        data-mood={activeMood}
        className={cn('inline-flex max-w-full items-center gap-3', className)}
      >
        <style>{COMPANION_KEYFRAMES}</style>
        <div className="vm-ts-float relative shrink-0">
          <MascotCutout
            mood={activeMood}
            sizeClass={dims.frame}
            px={dims.px}
            sizesAttr={`${dims.px}px`}
          />
        </div>

        {activeMessage && (
          <div
            key={`${activeMood}:${activeMessage}`}
            data-testid="tien-sinh-inline-bubble"
            style={{ opacity: 1 }}
            className={cn(
              'vm-ts-bubble relative min-w-0 rounded-2xl rounded-bl-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)]/95 px-3.5 py-2 text-[var(--ink-deep)] shadow-sm',
              dims.text,
            )}
          >
            {showName && (
              <span className="mb-0.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--astral-gold-ink)]">
                Tiên Sinh · {getTienSinhMoodLabel(activeMood)}
              </span>
            )}
            <p className="m-0 break-words">{activeMessage}</p>
          </div>
        )}
      </div>
    );
  }

  // ---------------- DOCKED MODE ----------------
  if (!showMascot) {
    return null;
  }

  const triggerTestId = testId ?? 'floating-ai-chat-fab';

  return (
    <div
      data-testid="tien-sinh-dock-container"
      data-mood={activeMood}
      className="vm-print-hide print:hidden pointer-events-none"
    >
      <style>{COMPANION_KEYFRAMES}</style>

      {/* Contextual Speech Bubble (auto-hides on mobile scroll or timeout) */}
      {bubbleVisible && activeMessage && (
        <div
          key={`dock-bubble-${activeMessage}`}
          data-testid="tien-sinh-dock-bubble"
          style={{ opacity: 1 }}
          className="pointer-events-auto fixed bottom-[148px] right-3 sm:bottom-[108px] sm:right-6 z-40 max-w-[min(272px,calc(100vw-24px))] mb-[env(safe-area-inset-bottom,0px)] rounded-2xl rounded-br-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[13px] leading-snug text-[var(--ink-deep)] shadow-lg transition-transform duration-200 motion-reduce:transition-none"
        >
          <div className="flex items-start gap-2">
            <button
              type="button"
              onClick={() => {
                setBubbleVisible(false);
                clearBubbleTimer();
                onClick?.();
              }}
              className="min-w-0 flex-1 text-left bg-transparent border-0 p-0 text-[13px] leading-snug text-[var(--ink-deep)] hover:text-[var(--vermilion-ink)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]"
            >
              <span className="mb-0.5 block text-[11px] font-semibold tracking-[0.04em] text-[var(--astral-gold-ink)]">
                Tiên Sinh gợi ý
              </span>
              <span className="break-words">{activeMessage}</span>
            </button>
            <button
              type="button"
              aria-label="Ẩn gợi ý"
              onClick={() => {
                setBubbleVisible(false);
                clearBubbleTimer();
              }}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-0 bg-transparent text-[var(--ink-muted)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
            >
              <X size={13} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Clean Floating Alpha-Cutout Official Mascot Trigger */}
      <button
        ref={buttonRef}
        type="button"
        data-testid={triggerTestId}
        aria-label={ariaLabel}
        aria-haspopup={ariaHasPopup}
        aria-expanded={ariaExpanded}
        onClick={() => {
          setBubbleVisible(false);
          clearBubbleTimer();
          sacredAudio.playWoodblockTap();
          onClick?.();
        }}
        className={cn(
          'vm-print-hide print:hidden vm-ts-float pointer-events-auto fixed bottom-[76px] right-3 sm:bottom-6 sm:right-6 z-40 mb-[env(safe-area-inset-bottom,0px)] inline-flex min-h-[44px] min-w-[44px] h-[64px] w-[64px] sm:h-[76px] sm:w-[76px] items-center justify-center border-0 bg-transparent p-0 transition-transform duration-200 hover:scale-[1.05] active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)] cursor-pointer',
          className,
        )}
      >
        <MascotCutout
          mood={activeMood}
          sizeClass="h-full w-full"
          px={76}
          sizesAttr="(max-width: 639px) 64px, 76px"
          dropShadow
        />
        <span className="sr-only">{ariaLabel}</span>
      </button>
    </div>
  );
}

export default TienSinhCompanion;
