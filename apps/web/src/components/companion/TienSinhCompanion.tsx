import { useCallback, useEffect, useRef, useState, type Ref } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { sacredAudio } from '../../lib/sacredAudio';
import {
  getTienSinhAvatar,
  getTienSinhMoodLabel,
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

const DOCK_STORAGE_KEY = 'vanmenh.tienSinhDock.v1';
const DEFAULT_BUBBLE_TIMEOUT_MS = 7000;

const INLINE_SIZE_CLASSES: Record<TienSinhCompanionSize, { frame: string; text: string }> = {
  sm: { frame: 'h-10 w-10', text: 'text-[12.5px] leading-snug' },
  md: { frame: 'h-14 w-14', text: 'text-[13.5px] leading-relaxed' },
  lg: { frame: 'h-[76px] w-[76px]', text: 'text-[14px] leading-relaxed' },
};

function readDockMinimized(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(DOCK_STORAGE_KEY) === 'minimized';
  } catch {
    return false;
  }
}

function writeDockMinimized(minimized: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DOCK_STORAGE_KEY, minimized ? 'minimized' : 'expanded');
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

function moodRingClass(mood: TienSinhMood): string {
  switch (mood) {
    case 'auspicious':
      return 'border-[var(--astral-gold)] shadow-[0_0_0_3px_rgba(216,179,101,0.28),0_10px_28px_rgba(0,0,0,0.28)]';
    case 'caution':
      return 'border-[var(--vermilion-anchor)]/85 shadow-[0_0_0_3px_rgba(200,50,25,0.22),0_10px_28px_rgba(0,0,0,0.28)]';
    case 'thinking':
      return 'border-[var(--astral-gold)]/85 shadow-[0_0_0_2px_rgba(216,179,101,0.20),0_8px_24px_rgba(0,0,0,0.25)]';
    case 'explaining':
      return 'border-[var(--astral-gold)]/80 shadow-[0_0_0_2px_rgba(216,179,101,0.18),0_8px_24px_rgba(0,0,0,0.25)]';
    case 'greeting':
    default:
      return 'border-[var(--astral-gold)]/85 shadow-[0_0_0_2px_rgba(216,179,101,0.20),0_8px_24px_rgba(0,0,0,0.26)]';
  }
}

interface MedallionPortraitProps {
  mood: TienSinhMood;
  sizeClass: string;
  compactSeal?: boolean;
}

function MedallionPortrait({ mood, sizeClass, compactSeal = false }: MedallionPortraitProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const src = getTienSinhAvatar(mood);
  const showFallback = compactSeal || failedSrc === src;

  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-[1.5px] transition-[border-color,box-shadow] duration-300',
        sizeClass,
        showFallback
          ? 'bg-[var(--vermilion-anchor)] border-[var(--astral-gold)]/80 text-[var(--vermilion-cta-text)] shadow-md'
          : cn('bg-[var(--bg-elevated)]', moodRingClass(mood)),
      )}
    >
      {showFallback ? (
        <span
          aria-hidden="true"
          className="text-[19px] font-semibold leading-none select-none"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          命
        </span>
      ) : (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          width={76}
          height={76}
          decoding="async"
          loading="eager"
          onError={() => setFailedSrc(src)}
          className="h-full w-full object-cover object-top select-none pointer-events-none"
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
  const [isMinimized, setIsMinimized] = useState<boolean>(() =>
    mode === 'docked' ? readDockMinimized() : false,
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
    if (bubbleVisible && !isMinimized) {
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
  }, [mode, bubbleVisible, isMinimized, scheduleBubbleHide, clearBubbleTimer]);

  const handleToggleMinimize = useCallback(
    (nextMinimized: boolean) => {
      setIsMinimized(nextMinimized);
      writeDockMinimized(nextMinimized);
      if (nextMinimized) {
        setBubbleVisible(false);
        clearBubbleTimer();
      } else {
        setBubbleVisible(Boolean(activeMessage));
      }
      sacredAudio.playWoodblockTap();
    },
    [activeMessage, clearBubbleTimer],
  );

  // ---------------- INLINE MODE ----------------
  if (mode === 'inline') {
    const dims = INLINE_SIZE_CLASSES[size];
    return (
      <div
        data-testid={testId ?? 'tien-sinh-inline'}
        data-mood={activeMood}
        className={cn('inline-flex max-w-full items-center gap-3', className)}
      >
        <style>{`
          @keyframes vm-ts-float {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-2.5px); }
          }
          @keyframes vm-ts-bubble-in {
            from { transform: translateY(3px); }
            to { transform: translateY(0); }
          }
          .vm-ts-float {
            animation: vm-ts-float 4.8s ease-in-out infinite;
          }
          .vm-ts-bubble {
            opacity: 1;
            animation: vm-ts-bubble-in 0.2s ease-out both;
          }
          @media (prefers-reduced-motion: reduce) {
            .vm-ts-float,
            .vm-ts-bubble {
              animation: none !important;
              opacity: 1 !important;
              transform: none !important;
            }
          }
        `}</style>
        <div className="vm-ts-float relative shrink-0">
          <MedallionPortrait mood={activeMood} sizeClass={dims.frame} />
          {activeMood === 'thinking' && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1 rounded-full border border-[var(--astral-gold)]/55 animate-pulse motion-reduce:animate-none"
            />
          )}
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
  const triggerTestId = testId ?? 'floating-ai-chat-fab';

  return (
    <div
      data-testid="tien-sinh-dock-container"
      data-mood={activeMood}
      data-minimized={isMinimized ? 'true' : 'false'}
      className="vm-print-hide print:hidden pointer-events-none"
    >
      {/* Contextual Speech Bubble (desktop-friendly, auto-hides on mobile scroll or timeout) */}
      {!isMinimized && bubbleVisible && activeMessage && (
        <div
          key={`dock-bubble-${activeMessage}`}
          data-testid="tien-sinh-dock-bubble"
          style={{ opacity: 1 }}
          className="pointer-events-auto fixed bottom-[136px] right-3 sm:bottom-[86px] sm:right-6 z-40 max-w-[min(272px,calc(100vw-24px))] mb-[env(safe-area-inset-bottom,0px)] rounded-2xl rounded-br-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[13px] leading-snug text-[var(--ink-deep)] shadow-lg transition-transform duration-200 motion-reduce:transition-none"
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

      {/* Sibling Minimize / Restore Control (never nested inside main FAB button!) */}
      {!isMinimized ? (
        <button
          type="button"
          data-testid="tien-sinh-dock-minimize"
          aria-label="Thu gọn Tiên Sinh thành ấn 命"
          title="Thu gọn"
          onClick={() => handleToggleMinimize(true)}
          className="pointer-events-auto fixed bottom-[122px] right-[54px] sm:bottom-[72px] sm:right-[70px] z-[41] mb-[env(safe-area-inset-bottom,0px)] inline-flex h-6 w-6 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] shadow-sm transition-colors hover:border-[var(--astral-gold)] hover:text-[var(--ink-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)] cursor-pointer"
        >
          <span aria-hidden="true" className="text-[13px] font-semibold leading-none -mt-0.5">
            –
          </span>
        </button>
      ) : (
        <button
          type="button"
          data-testid="tien-sinh-dock-restore"
          aria-label="Hiện lại chân dung Tiên Sinh"
          title="Hiện Tiên Sinh"
          onClick={() => handleToggleMinimize(false)}
          className="pointer-events-auto fixed bottom-[114px] right-[48px] sm:bottom-[64px] sm:right-[62px] z-[41] mb-[env(safe-area-inset-bottom,0px)] hidden sm:inline-flex h-5 w-5 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[10px] font-semibold text-[var(--astral-gold-ink)] shadow-sm transition-colors hover:border-[var(--astral-gold)] hover:text-[var(--ink-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)] cursor-pointer"
        >
          <span aria-hidden="true">+</span>
        </button>
      )}

      {/* Primary SINGLE Floating Companion Trigger (keeps bottom-[76px] & sm:bottom-6 classes on button!) */}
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
          'vm-print-hide print:hidden pointer-events-auto fixed bottom-[76px] right-3 sm:bottom-6 sm:right-6 z-40 mb-[env(safe-area-inset-bottom,0px)] inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-0 bg-transparent p-0 transition-transform duration-200 hover:scale-[1.04] active:scale-[0.97] motion-reduce:transition-none motion-reduce:hover:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)] cursor-pointer',
          isMinimized ? 'h-[44px] w-[44px]' : 'h-[52px] w-[52px]',
          className,
        )}
      >
        {!isMinimized && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1 rounded-full border border-[var(--astral-gold)]/45 animate-pulse motion-reduce:animate-none"
          />
        )}
        <MedallionPortrait
          mood={activeMood}
          sizeClass={isMinimized ? 'h-[44px] w-[44px]' : 'h-[52px] w-[52px]'}
          compactSeal={isMinimized}
        />
        <span className="sr-only">{ariaLabel}</span>
      </button>
    </div>
  );
}

export default TienSinhCompanion;
