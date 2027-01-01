import { type ComponentType, type ReactNode, Suspense, useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { ChunkErrorBoundary } from '../components/ChunkErrorBoundary';
import {
  FEEDBACK_EVENT,
  hasFooterFeedbackTrigger,
  hasPendingFeedbackDetail,
  subscribeFooterFeedbackTrigger,
  type FeedbackChartContext,
} from '../components/feedbackBus';
import { lazyWithRetry } from '../lib/lazyWithRetry';
import {
  deleteProfileFromStorage,
  mapPrimaryTabToRealm,
  saveProfileToStorage,
  serializeProfileToUrl,
  type ActiveSiloMode,
  type BirthProfileState,
  type PrimaryTabId,
  type ToolSubTabId,
} from '../lib/urlState';
import type { LuuNienLayerPrefs, WebFullBundle, WebRectificationViewModel } from '../types/viewModels';

const PrintFullDossier = lazyWithRetry(() =>
  import('../components/PrintFullDossier').then((m) => ({ default: m.PrintFullDossier })),
);
const ShareChartDialog = lazyWithRetry(() => import('../components/studio/ShareChartDialog'));
const BirthProfileDialog = lazyWithRetry(() => import('../components/studio/BirthProfileDialog'));
const HopBanModal = lazyWithRetry(() =>
  import('../components/HopBanModal').then((m) => ({ default: m.HopBanModal })),
);
const RetinaPosterModal = lazyWithRetry(() =>
  import('../components/RetinaPosterModal').then((m) => ({ default: m.RetinaPosterModal })),
);
const SavedProfilesModal = lazyWithRetry(() =>
  import('../components/SavedProfilesModal').then((m) => ({ default: m.SavedProfilesModal })),
);
const ScholarlyXRayDrawer = lazyWithRetry(() =>
  import('../components/ScholarlyXRayDrawer').then((m) => ({ default: m.ScholarlyXRayDrawer })),
);
const MethodologyModal = lazyWithRetry(() =>
  import('../components/MethodologyPage').then((m) => ({ default: m.MethodologyModal })),
);
const HanVietGlossaryDrawer = lazyWithRetry(() =>
  import('../components/studio/HanVietGlossaryDrawer').then((m) => ({
    default: m.HanVietGlossaryDrawer,
  })),
);
const ChartScanModal = lazyWithRetry(() =>
  import('../components/studio/ChartScanModal').then((m) => ({
    default: m.ChartScanModal,
  })),
);
const SchoolComparisonModal = lazyWithRetry(() =>
  import('../components/studio/SchoolComparisonModal').then((m) => ({
    default: m.SchoolComparisonModal,
  })),
);
const FeedbackWidget = lazyWithRetry(() =>
  import('../components/FeedbackWidget').then((m) => ({ default: m.FeedbackWidget })),
);

let cachedMotionProvider: ComponentType<{ children: ReactNode }> | null = null;
const LazyMotionProvider = lazyWithRetry(() =>
  import('../components/MotionProvider').then((m) => {
    cachedMotionProvider = m.MotionProvider;
    return { default: m.MotionProvider };
  }),
);

// Preload once in Vitest so modal tests stay snappy while landing `/` never preloads motion-vendor;
// Vite replaces import.meta.env.PROD with true and Rollup tree-shakes this out of production builds.
if (
  !import.meta.env.PROD &&
  import.meta.env.MODE === 'test' &&
  !(globalThis as { __VM_DISABLE_TEST_MOTION_PRELOAD__?: boolean }).__VM_DISABLE_TEST_MOTION_PRELOAD__
) {
  cachedMotionProvider = (await import('../components/MotionProvider')).MotionProvider;
}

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
  luuNienLayers?: LuuNienLayerPrefs;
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
  isSchoolCompareOpen?: boolean;
  setIsSchoolCompareOpen?: (open: boolean) => void;
  onSelectSilo?: (silo: ActiveSiloMode) => void;
  isScanChartOpen?: boolean;
  setIsScanChartOpen?: (open: boolean) => void;
  onApplyScannedProfile?: (patch: Partial<BirthProfileState>) => void;
  onOpenScanManualForm?: () => void;
  onOpenScanRectification?: () => void;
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
  luuNienLayers,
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
  isSchoolCompareOpen = false,
  setIsSchoolCompareOpen,
  onSelectSilo,
  isScanChartOpen = false,
  setIsScanChartOpen,
  onApplyScannedProfile,
  onOpenScanManualForm,
  onOpenScanRectification,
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
    const isFooterPresent = () =>
      hasFooterFeedbackTrigger() ||
      (typeof document !== 'undefined' &&
        Boolean(document.querySelector('[data-testid="footer-feedback-link"]')));

    let idleHandle: number | null = null;
    let timeoutHandle: number | null = null;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const cancelIdleMount = () => {
      if (idleHandle !== null && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleHandle);
      }
      if (timeoutHandle !== null) {
        window.clearTimeout(timeoutHandle);
      }
      idleHandle = null;
      timeoutHandle = null;
    };

    const mountOnIdle = () => {
      if (!isFooterPresent()) {
        mountNow();
      }
    };

    if (!isFooterPresent()) {
      if (typeof win.requestIdleCallback === 'function') {
        idleHandle = win.requestIdleCallback(mountOnIdle, { timeout: 1500 });
      } else {
        timeoutHandle = window.setTimeout(mountOnIdle, 300);
      }
    }

    const unsubscribeFooter = subscribeFooterFeedbackTrigger(() => {
      if (isFooterPresent()) {
        cancelIdleMount();
      }
    });

    return () => {
      window.removeEventListener(FEEDBACK_EVENT, mountNow);
      unsubscribeFooter();
      cancelIdleMount();
    };
  }, [feedbackMounted, route]);

  const printTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (printTimerRef.current !== null) {
        window.clearTimeout(printTimerRef.current);
        printTimerRef.current = null;
      }
    };
  }, []);

  const hasOpenMotionModal = Boolean(
    isHopBanOpen ||
      (isPosterOpen && bundle) ||
      isSavedOpen ||
      (isXRayOpen && bundle) ||
      isMethodologyOpen,
  );
  const hasOpenNonMotionModal = Boolean(
    (shareOpen && bundle) ||
      profileDialogMode ||
      isGlossaryOpen ||
      isScanChartOpen ||
      isSchoolCompareOpen,
  );
  const MotionWrapper = cachedMotionProvider ?? LazyMotionProvider;
  const modalLoadingFallback = (
    <div
      role="status"
      aria-live="polite"
      className="vm-print-hide fixed bottom-4 right-4 z-50 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-sm text-[var(--ink-deep)] shadow-lg"
    >
      Đang mở hộp thoại…
    </div>
  );

  return (
    <>
      {route === 'studio' && hasCast && bundle && hasRealBirthDate && (
        <ChunkErrorBoundary fallbackTitle="Không thể tải bản in hồ sơ">
          <Suspense fallback={null}>
            <PrintFullDossier profile={profile} bundle={bundle} />
          </Suspense>
        </ChunkErrorBoundary>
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

      {/* Lazy Motion-Using Modals (MotionProvider loaded on demand only when one of these 5 opens) */}
      <ChunkErrorBoundary
        fallbackTitle="Không thể tải hộp thoại tương tác"
        className="vm-print-hide fixed inset-x-4 bottom-4 sm:inset-x-auto sm:right-4 z-50 max-w-md shadow-xl"
      >
        <Suspense fallback={hasOpenMotionModal ? modalLoadingFallback : null}>
          {hasOpenMotionModal && (
            <MotionWrapper>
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
                  luuNienLayers={luuNienLayers}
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
            </MotionWrapper>
          )}
        </Suspense>
      </ChunkErrorBoundary>

      {/* Lazy Non-Motion Modals */}
      <ChunkErrorBoundary
        fallbackTitle="Không thể tải hộp thoại"
        className="vm-print-hide fixed inset-x-4 bottom-4 sm:inset-x-auto sm:right-4 z-50 max-w-md shadow-xl"
      >
        <Suspense fallback={hasOpenNonMotionModal ? modalLoadingFallback : null}>
          {hasOpenNonMotionModal && (
            <>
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
                  onPrint={
                    onCopyAiPrompt
                      ? () => {
                          setShareOpen(false);
                          if (printTimerRef.current !== null) {
                            window.clearTimeout(printTimerRef.current);
                          }
                          printTimerRef.current = window.setTimeout(() => {
                            printTimerRef.current = null;
                            window.print();
                          }, 150);
                        }
                      : undefined
                  }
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

              {isScanChartOpen && setIsScanChartOpen && onApplyScannedProfile && (
                <ChartScanModal
                  open={isScanChartOpen}
                  onClose={() => setIsScanChartOpen(false)}
                  onApplyProfile={onApplyScannedProfile}
                  onOpenManualForm={onOpenScanManualForm}
                  onOpenRectification={onOpenScanRectification}
                />
              )}

              {isSchoolCompareOpen && setIsSchoolCompareOpen && (
                <SchoolComparisonModal
                  open={isSchoolCompareOpen}
                  onClose={() => setIsSchoolCompareOpen(false)}
                  profile={profile}
                  activeSilo={profile.activeSilo}
                  onSelectSilo={onSelectSilo}
                />
              )}
            </>
          )}
        </Suspense>
      </ChunkErrorBoundary>

      {feedbackMounted && (
        <ChunkErrorBoundary
          fallbackTitle="Không thể tải hộp thoại góp ý"
          className="vm-print-hide fixed inset-x-4 bottom-4 sm:inset-x-auto sm:right-4 z-50 max-w-md shadow-xl"
        >
          <Suspense fallback={null}>
            <FeedbackWidget chartContext={feedbackChartContext} />
          </Suspense>
        </ChunkErrorBoundary>
      )}
    </>
  );
}
