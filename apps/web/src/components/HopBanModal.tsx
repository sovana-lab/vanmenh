import { useCallback, useEffect, useRef } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'motion/react';
import type { BirthProfileState } from '../lib/urlState';
import { useDialogA11y } from '../lib/useDialogA11y';
import {
  HopBanWorkspace,
  buildHopBanSummaryText,
  type HopBanWorkspaceProps,
} from './HopBanWorkspace';

export { HopBanWorkspace, buildHopBanSummaryText, type HopBanWorkspaceProps };

export interface HopBanModalProps {
  isOpen: boolean;
  currentProfile: BirthProfileState;
  savedProfiles?: BirthProfileState[];
  initialPartnerProfile?: BirthProfileState | null;
  onClose: () => void;
}

export function HopBanModal({
  isOpen,
  currentProfile,
  savedProfiles = [],
  initialPartnerProfile = null,
  onClose,
}: HopBanModalProps) {
  const shouldReduceMotion = useReducedMotion();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const abortPendingRef = useRef<(() => void) | null>(null);
  const registerAbortPending = useCallback((fn: (() => void) | null) => {
    abortPendingRef.current = fn;
  }, []);

  useEffect(() => {
    if (!isOpen) {
      abortPendingRef.current?.();
    }
  }, [isOpen]);

  useDialogA11y(isOpen, onClose, dialogRef);

  return (
    <AnimatePresence>
      {isOpen && (
        <m.div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="hopban-modal-title"
          initial={shouldReduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={shouldReduceMotion ? undefined : { opacity: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
          className="fixed inset-0 z-[105] flex items-center justify-center overflow-hidden p-2 sm:p-4 lg:backdrop-blur-[4px]"
          style={{ background: 'var(--backdrop-scrim)' }}
          onClick={onClose}
        >
          <m.div
            className="vm-modal-sheet w-full max-w-full sm:max-w-[940px] min-w-0 max-h-[calc(100dvh-1rem)] sm:max-h-[90dvh] overflow-y-auto overflow-x-hidden flex flex-col gap-4"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: 8 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            style={{ width: '100%', maxWidth: 'min(940px, 100%)', margin: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <HopBanWorkspace
              inline={false}
              isActive={isOpen}
              registerAbortPending={registerAbortPending}
              currentProfile={currentProfile}
              savedProfiles={savedProfiles}
              initialPartnerProfile={initialPartnerProfile}
              onClose={onClose}
            />
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
