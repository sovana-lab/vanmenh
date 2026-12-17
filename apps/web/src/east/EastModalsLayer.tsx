import { lazy, Suspense, useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import {
  FEEDBACK_EVENT,
  hasPendingFeedbackDetail,
  type FeedbackChartContext,
} from '../components/feedbackBus';
import {
  deleteProfileFromStorage,
  mapPrimaryTabToRealm,
  saveProfileToStorage,
  serializeProfileToUrl,
  type BirthProfileState,
  type PrimaryTabId,
  type ToolSubTabId,
} from '../lib/urlState';
import type { WebFullBundle, WebRectificationViewModel } from '../types/viewModels';

const PrintFullDossier = lazy(() =>
  import('../components/PrintFullDossier').then((m) => ({ default: m.PrintFullDossier })),
);
const ShareChartDialog = lazy(() => import('../components/studio/ShareChartDialog'));
const BirthProfileDialog = lazy(() => import('../components/studio/BirthProfileDialog'));
const HopBanModal = lazy(() =>
  import('../components/HopBanModal').then((m) => ({ default: m.HopBanModal })),
);
const RetinaPosterModal = lazy(() =>
  import('../components/RetinaPosterModal').then((m) => ({ default: m.RetinaPosterModal })),
);
const SavedProfilesModal = lazy(() =>
  import('../components/SavedProfilesModal').then((m) => ({ default: m.SavedProfilesModal })),
);
const ScholarlyXRayDrawer = lazy(() =>
  import('../components/ScholarlyXRayDrawer').then((m) => ({ default: m.ScholarlyXRayDrawer })),
);
const MethodologyModal = lazy(() =>
  import('../components/MethodologyPage').then((m) => ({ default: m.MethodologyModal })),
);
const HanVietGlossaryDrawer = lazy(() =>
  import('../components/studio/HanVietGlossaryDrawer').then((m) => ({
    default: m.HanVietGlossaryDrawer,
  })),
);
const FeedbackWidget = lazy(() =>
  import('../components/FeedbackWidget').then((m) => ({ default: m.FeedbackWidget })),
);

export interface EastModalsLayerProps {
  route: 'landing' | 'studio' | 'agents';
  hasCast: boolean;
  hasRealBirthDate: boolean;
  profile: BirthProfileState;
  bundle: WebFullBundle | null;
  rectification: WebRectificationViewModel | null;
  isLunarDivergentVnCn: boolean;
  primaryTab: PrimaryTabId;
  toolSubTab: ToolSubTabId;
  savedProfiles: BirthProfileState[];
  setSavedProfiles: React.Dispatch<React.SetStateAction<BirthProfileState[]>>;
  isHopBanOpen: boolean;
  setIsHopBanOpen: (open: boolean) => void;
  hopBanPartner: BirthProfileState | null;
  setHopBanPartner: (partner: BirthProfileState | null) => void;
  isPosterOpen: boolean;
  setIsPosterOpen: (open: boolean) => void;
  isSavedOpen: boolean;
  setIsSavedOpen: (open: boolean) => void;
  isXRayOpen: boolean;
  setIsXRayOpen: (open: boolean) => void;
  isMethodologyOpen: boolean;
  setIsMethodologyOpen: (open: boolean) => void;
  shareOpen: boolean;
  setShareOpen: (open: boolean) => void;
  shareMaskName: boolean;
  setShareMaskName: (masked: boolean) => void;
  copiedUrlToast: boolean;
  copiedDossierToast: boolean;
  copiedAiPromptToast: boolean;
  profileDialogMode: 'new' | 'edit' | null;
  setProfileDialogMode: (mode: 'new' | 'edit' | null) => void;
  isGlossaryOpen: boolean;
  setIsGlossaryOpen: (open: boolean) => void;
  feedbackChartContext: FeedbackChartContext | null;
  onLoadSavedProfile: (loaded: BirthProfileState) => void;
  onCopyShareUrl: () => void;
  onCopyAiPrompt?: () => void;
  onCopyTextDossier: () => void;
  onCommitProfileDialog: (nextProfile: BirthProfileState, targetStep: 2 | 3) => void;
}

export function EastModalsLayer({
  route,
  hasCast,
  hasRealBirthDate,
  profile,
  bundle,
  rectification,
  isLunarDivergentVnCn,
  primaryTab,
  toolSubTab,
  savedProfiles,
  setSavedProfiles,
  isHopBanOpen,
  setIsHopBanOpen,
  hopBanPartner,
  setHopBanPartner,
  isPosterOpen,
  setIsPosterOpen,
  isSavedOpen,
  setIsSavedOpen,
  isXRayOpen,
  setIsXRayOpen,
  isMethodologyOpen,
  setIsMethodologyOpen,
  shareOpen,
  setShareOpen,
  shareMaskName,
  setShareMaskName,
  copiedUrlToast,
  copiedDossierToast,
  copiedAiPromptToast,
  profileDialogMode,
  setProfileDialogMode,
  isGlossaryOpen,
  setIsGlossaryOpen,
  feedbackChartContext,
  onLoadSavedProfile,
  onCopyShareUrl,
  onCopyAiPrompt,
  onCopyTextDossier,
  onCommitProfileDialog,
}: EastModalsLayerProps) {
  const [feedbackMounted, setFeedbackMounted] = useState<boolean>(() => hasPendingFeedbackDetail());

  useEffect(() => {
    if (feedbackMounted || typeof window === 'undefined') return;
    const mountNow = () => setFeedbackMounted(true);
    if (hasPendingFeedbackDetail()) {
      setFeedbackMounted(true);
      return;
    }
    window.addEventListener(FEEDBACK_EVENT, mountNow);

    // Only idle-mount FeedbackWidget when no in-page footer trigger exists
    // (so landing `/` and studio `/vi/east` never eagerly download the 23 KB modal chunk,
    // while views without a footer button still get the desktop floating trigger on idle).
    const hasFooterTrigger =
      typeof document !== 'undefined' &&
      Boolean(document.querySelector('[data-testid="footer-feedback-link"]'));
    let idleHandle: number | null = null;
    let timeoutHandle: number | null = null;
    if (!hasFooterTrigger) {
      const win = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (typeof win.requestIdleCallback === 'function') {
        idleHandle = win.requestIdleCallback(mountNow, { timeout: 1500 });
      } else {
        timeoutHandle = window.setTimeout(mountNow, 300);
      }
    }

    return () => {
      window.removeEventListener(FEEDBACK_EVENT, mountNow);
      const win = window as Window & { cancelIdleCallback?: (id: number) => void };
      if (idleHandle !== null && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleHandle);
      }
      if (timeoutHandle !== null) {
        window.clearTimeout(timeoutHandle);
      }
    };
  }, [feedbackMounted, route]);

  return (
    <>
      {route === 'studio' && hasCast && bundle && hasRealBirthDate && (
        <Suspense fallback={null}>
          <PrintFullDossier profile={profile} bundle={bundle} />
        </Suspense>
      )}

      {/* Accessible AI Master Prompt Copied Live Toast */}
      {copiedAiPromptToast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="ai-prompt-copied-toast"
          className="vm-copy-toast vm-print-hide"
        >
          <Check
            size={16}
            strokeWidth={2}
            aria-hidden="true"
            style={{ color: 'var(--jade-ink)', flexShrink: 0 }}
          />
          <span>Đã sao chép hồ sơ AI Thầy Số (dán vào ChatGPT, Claude, Gemini, Cursor...)</span>
        </div>
      )}

      {/* Lazy Modals (shared across /, /vi/east, /agents) */}
      <Suspense fallback={null}>
        {isHopBanOpen && (
          <HopBanModal
            isOpen={isHopBanOpen}
            currentProfile={profile}
            savedProfiles={savedProfiles}
            initialPartnerProfile={hopBanPartner}
            onClose={() => {
              setIsHopBanOpen(false);
              setHopBanPartner(null);
            }}
          />
        )}

        {isPosterOpen && bundle && (
          <RetinaPosterModal
            isOpen={isPosterOpen}
            profile={profile}
            bundle={bundle}
            onClose={() => setIsPosterOpen(false)}
          />
        )}

        {isSavedOpen && (
          <SavedProfilesModal
            isOpen={isSavedOpen}
            savedProfiles={savedProfiles}
            currentProfile={profile}
            onSaveCurrent={() => setSavedProfiles(saveProfileToStorage(profile))}
            onLoadProfile={onLoadSavedProfile}
            onCompareHopBan={
              hasCast && hasRealBirthDate
                ? (partner) => {
                    setIsSavedOpen(false);
                    setHopBanPartner(partner);
                    setIsHopBanOpen(true);
                  }
                : undefined
            }
            onDeleteProfile={(id) => setSavedProfiles(deleteProfileFromStorage(id))}
            onClose={() => setIsSavedOpen(false)}
          />
        )}

        {isXRayOpen && bundle && (
          <ScholarlyXRayDrawer
            open={isXRayOpen}
            onClose={() => setIsXRayOpen(false)}
            bundle={bundle}
            rectification={rectification}
          />
        )}

        {isMethodologyOpen && (
          <MethodologyModal
            isOpen={isMethodologyOpen}
            onClose={() => setIsMethodologyOpen(false)}
          />
        )}

        {shareOpen && bundle && (
          <ShareChartDialog
            open={shareOpen}
            onOpenChange={setShareOpen}
            shareUrl={serializeProfileToUrl(profile, 3, {
              maskName: shareMaskName,
              realm: mapPrimaryTabToRealm(primaryTab, toolSubTab),
            })}
            shareMaskName={shareMaskName}
            copiedUrlToast={copiedUrlToast}
            copiedDossierToast={copiedDossierToast}
            onToggleShareMask={setShareMaskName}
            onCopyShareUrl={onCopyShareUrl}
            onCopyTextDossier={onCopyTextDossier}
            onCopyAiPrompt={onCopyAiPrompt}
            onPrint={onCopyAiPrompt ? () => { setShareOpen(false); window.setTimeout(() => window.print(), 150); } : undefined}
            onOpenPoster={onCopyAiPrompt ? () => { setShareOpen(false); setIsPosterOpen(true); } : undefined}
          />
        )}

        {profileDialogMode && (
          <BirthProfileDialog
            open={Boolean(profileDialogMode)}
            mode={profileDialogMode}
            profile={profile}
            temporal={bundle?.temporal ?? null}
            isLunarDivergentVnCn={isLunarDivergentVnCn}
            onOpenChange={(open) => {
              if (!open) setProfileDialogMode(null);
            }}
            onCommitProfile={onCommitProfileDialog}
          />
        )}

        {isGlossaryOpen && (
          <HanVietGlossaryDrawer
            open={isGlossaryOpen}
            onOpenChange={setIsGlossaryOpen}
            bundle={bundle}
          />
        )}
      </Suspense>
      {feedbackMounted && (
        <Suspense fallback={null}>
          <FeedbackWidget chartContext={feedbackChartContext} />
        </Suspense>
      )}
    </>
  );
}
