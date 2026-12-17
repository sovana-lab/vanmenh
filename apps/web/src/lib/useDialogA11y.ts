import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type RefObject } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

let activeDialogScrollLocks = 0;
let savedBodyOverflow = '';

/**
 * Shared WCAG 2.1 AA / WAI-ARIA APG Dialog keyboard & focus lifecycle hook:
 * - Captures the triggering element before opening
 * - Locks background body scrolling on mobile/desktop while open (ref-counted)
 * - Moves focus into the dialog surface on open
 * - Traps Tab / Shift+Tab within the dialog
 * - Closes cleanly on Escape
 * - Restores focus and body scroll to the triggering state on close/unmount
 */
export interface UseDialogA11yOptions {
  readonly lockScroll?: boolean;
}

// ponytail: single reusable a11y hook replacing 6 duplicated Escape keydown listeners
export function useDialogA11y(
  open: boolean,
  onClose: (() => void) | undefined,
  dialogRef: RefObject<HTMLElement | null>,
  options?: UseDialogA11yOptions,
): void {
  const lockScroll = options?.lockScroll ?? true;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    let didLockScroll = false;
    if (lockScroll && typeof document !== 'undefined' && document.body) {
      if (activeDialogScrollLocks === 0) {
        savedBodyOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
      }
      activeDialogScrollLocks += 1;
      didLockScroll = true;
    }

    const active = document.activeElement;
    previousFocusRef.current = active instanceof HTMLElement ? active : null;

    const focusDialog = () => {
      const el = dialogRef.current;
      if (el && !el.contains(document.activeElement)) {
        el.focus({ preventScroll: true });
      }
    };

    const rafId =
      typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
        ? window.requestAnimationFrame(focusDialog)
        : 0;
    focusDialog();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current?.();
        return;
      }

      if (e.key !== 'Tab') return;
      const container = dialogRef.current;
      if (!container) return;

      const focusables = Array.from(
        container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((node) => node.offsetParent !== null || node === document.activeElement);

      if (focusables.length === 0) {
        e.preventDefault();
        container.focus({ preventScroll: true });
        return;
      }

      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      const current = document.activeElement as HTMLElement | null;

      if (e.shiftKey) {
        if (!current || current === first || current === container || !container.contains(current)) {
          e.preventDefault();
          last.focus({ preventScroll: true });
        }
      } else if (!current || current === last || !container.contains(current)) {
        e.preventDefault();
        first.focus({ preventScroll: true });
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      if (rafId && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('keydown', handleKeyDown);
      if (didLockScroll && typeof document !== 'undefined' && document.body) {
        activeDialogScrollLocks = Math.max(0, activeDialogScrollLocks - 1);
        if (activeDialogScrollLocks === 0) {
          document.body.style.overflow = savedBodyOverflow;
        }
      }
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && prev.isConnected) {
        prev.focus({ preventScroll: true });
      }
    };
  }, [open, dialogRef, lockScroll]);
}

/**
 * Shared WAI-ARIA APG horizontal tablist roving keyboard handler
 * (ArrowLeft, ArrowRight, Home, End) — moves selection and focus in lockstep.
 */
// ponytail: zero-ref DOM query over sibling [role="tab"] buttons inside the same tablist
export function handleRovingTabKeyDown(
  e: ReactKeyboardEvent<HTMLButtonElement>,
  currentIndex: number,
  total: number,
  onSelectIndex: (nextIndex: number) => void,
): void {
  if (total <= 1) return;
  let nextIndex: number | null = null;
  if (e.key === 'ArrowRight') nextIndex = (currentIndex + 1) % total;
  else if (e.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + total) % total;
  else if (e.key === 'Home') nextIndex = 0;
  else if (e.key === 'End') nextIndex = total - 1;
  if (nextIndex === null) return;

  e.preventDefault();
  onSelectIndex(nextIndex);
  const tabs = e.currentTarget.closest('[role="tablist"]')?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
  tabs?.[nextIndex]?.focus({ preventScroll: false });
}
