import { readDestination, studioState, type Destination } from './studioDestination';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { ensureClassicalCjkFont } from '../lib/loadClassicalCjkFont';
import { EAST_STUDIO_PATH } from '../lib/router';
import {
  applyReadingPrefsToDocument,
  readStoredReadingPrefs,
  type ReadingModeId,
  type ReadingPrefs,
} from '../lib/readingPrefs';
import {
  applyWorkspacePrefsToDocument,
  readStoredWorkspacePrefs,
  type WorkspacePrefs,
} from '../lib/workspacePrefs';
import { sacredAudio } from '../lib/sacredAudio';
import {
  extractFiveElementFromText,
  type AudioSceneId,
} from '../lib/sacredAudioPrefs';
import {
  applySacredThemeToDocument,
  hasStoredThemePreference,
  readStoredTheme,
  type SacredTheme,
} from '../lib/theme';
import {
  createBlankBirthProfile,
  mergeBirthProfileUpdate,
  hasExactClock,
  loadSavedProfiles,
  type ActiveSiloMode,
  type BirthProfileState,
  type ToolSubTabId,
} from '../lib/urlState';
import type { LiuyaoLineValue } from '../types/viewModels';
import {
  StudioShell,
  type MobileBottomNavTab,
  type StudioTierMode,
  type StudioWorkspaceView,
} from '../components/studio/StudioShell';
import { BirthProfileForm } from '../components/studio/BirthProfileForm';
import { useIsDesktop } from '../hooks/useIsDesktop';
import { buildFeedbackChartContext, getInitialEastState } from './eastInitialState';
import { useEastRectification } from './useEastRectification';
import { useEastBundleAndSync } from './useEastBundleAndSync';
import { EastLandingShell } from './EastLandingShell';
import { EastModalsLayer } from './EastModalsLayer';

// Defer the studio contents, but keep navigation available immediately.
const EastStudioWorkspace = lazy(() =>
  import('./EastStudioWorkspace').then(({ EastStudioWorkspace }) => ({ default: EastStudioWorkspace })),
);

export interface EastAppProps {
  route: 'landing' | 'studio' | 'agents';
  onNavigatePath: (path: string, replace?: boolean) => void;
  onOpenWest: () => void;
}

export function EastApp({ route, onNavigatePath, onOpenWest }: EastAppProps) {
  const initialRef = useRef<ReturnType<typeof getInitialEastState> | null>(null);
  if (!initialRef.current) {
    initialRef.current = getInitialEastState();
  }

  const isDesktop = useIsDesktop();
  const hasUserToggledThemeRef = useRef<boolean>(false);
  const [theme, setTheme] = useState<SacredTheme>(() => readStoredTheme());
  const [readingPrefs, setReadingPrefs] = useState<ReadingPrefs>(() => readStoredReadingPrefs());
  const [workspacePrefs, setWorkspacePrefs] = useState<WorkspacePrefs>(() => readStoredWorkspacePrefs());
  const [audioPlaying, setAudioPlaying] = useState<boolean>(() => sacredAudio.isPlaying());
  const [profile, setProfile] = useState<BirthProfileState>(initialRef.current.profile);
  const profileRef = useRef<BirthProfileState>(profile);
  profileRef.current = profile;
  const [hasCast, setHasCast] = useState<boolean>(initialRef.current.hasCast);
  const [destination, setDestination] = useState<Destination>(() =>
    typeof window === 'undefined' ? 'plain' : readDestination(location.search, location.hash));
  const { primaryTab, studioTier, toolSubTab, inspectorTab, isInspectorFocused } = studioState(destination);

  // Interactive UI states
  const [selectedBranch, setSelectedBranch] = useState<number | null>(null);
  const [palaceDrawerNonce, setPalaceDrawerNonce] = useState<number>(0);
  const [showDualDiff, setShowDualDiff] = useState<boolean>(false);
  const [castMode, setCastMode] = useState<'mai-hoa' | 'coin-cast'>('mai-hoa');
  const [customCoinLines, setCustomCoinLines] = useState<readonly LiuyaoLineValue[] | null>(null);
  const [inquiryNowMs, setInquiryNowMs] = useState<number>(() => Date.now());
  const [savedProfiles, setSavedProfiles] = useState<BirthProfileState[]>(() => loadSavedProfiles());

  // Modals & drawers
  const [isHopBanOpen, setIsHopBanOpen] = useState(false);
  const [hopBanPartner, setHopBanPartner] = useState<BirthProfileState | null>(null);
  const [isPosterOpen, setIsPosterOpen] = useState(false);
  const [isSavedOpen, setIsSavedOpen] = useState(false);
  const [isXRayOpen, setIsXRayOpen] = useState(false);
  const [isMethodologyOpen, setIsMethodologyOpen] = useState(false);
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false);
  const [profileDialogMode, setProfileDialogMode] = useState<'new' | 'edit' | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareMaskName, setShareMaskName] = useState(false);

  const hasRealBirthDate = profile.hasBirthDate !== false;
  const isStandaloneToolView =
    primaryTab === 'cong-cu' && (toolSubTab === 'bazi-liuyao' || toolSubTab === 'chon-ngay');
  const isAgentsRoute = route === 'agents';
  const isLandingRoute = route === 'landing';

  const {
    rectification,
    rectAnswers,
    rectLifeEvents,
    rectError,
    effectiveRectStatus: profileRectStatus,
    clearRectificationState,
    retryRectification,
    handleBackRectification,
    rectBusy,
    consecutiveSkips,
    handleAnswerRectQuestion,
    handleSkipRectQuestion,
    handleLifeEventsChange,
    handleHeadToHeadChoice,
    handleConfirmHospitalHour,
    handleSelectAndOpenRectificationBranch,
    handleResetRectification,
  } = useEastRectification({
    profile,
    setProfile,
    active: false,
    onRead: openPlainReading,
  });

  const effectiveRectStatus = destination === 'chung' ? 'INVARIANT_INTERSECTION' : profileRectStatus;

  function openPlainReading() {
    setDestination('plain');
    setPalaceDrawerNonce(0);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const {
    bundle,
    setBundle,
    bundleLoading,
    bundleError,
    setRetrySeed,
    copiedUrlToast,
    copiedDossierToast,
    copiedAiPromptToast,
    handleCopyShareUrl,
    handleCopyTextDossier,
    handleCopyAiMasterPrompt,
  } = useEastBundleAndSync({
    route,
    profile,
    profileRef,
    setProfile,
    hasCast,
    setHasCast,
    hasRealBirthDate,
    isStandaloneToolView,
    isLandingRoute,
    primaryTab, destination, setDestination,
    toolSubTab,

    inquiryNowMs,
    customCoinLines,
    rectification,
    rectAnswers,
    effectiveRectStatus,
    shareMaskName,
    clearRectificationState,
    setSelectedBranch,
  });

  useEffect(() => {
    applySacredThemeToDocument(theme, hasUserToggledThemeRef.current);
  }, [theme]);

  useEffect(() => {
    applyReadingPrefsToDocument(readingPrefs, true);
    if (readingPrefs.font === 'calligraphy') {
      void ensureClassicalCjkFont();
    }
  }, [readingPrefs]);

  useEffect(() => {
    if (isGlossaryOpen) {
      void ensureClassicalCjkFont();
    }
  }, [isGlossaryOpen]);

  useEffect(() => {
    applyWorkspacePrefsToDocument(workspacePrefs, true);
  }, [workspacePrefs]);

  useEffect(() => {
    if (!hasUserToggledThemeRef.current && !hasStoredThemePreference()) {
      setTheme('son-mai');
    }
  }, [route]);

  useEffect(() => {
    setAudioPlaying(sacredAudio.isPlaying());
    return sacredAudio.subscribe((_enabled, playing) => {
      setAudioPlaying(playing);
    });
  }, []);

  // Derive active audio scene (Sảnh/Tinh Bàn vs Đọc Luận Giải vs Gieo Quẻ/Khảo Giờ)
  const audioUserElement = extractFiveElementFromText(bundle?.activeSheet?.napAmVi);
  const audioScene: AudioSceneId =
    route === 'studio' &&
    primaryTab === 'cong-cu' &&
    (toolSubTab === 'bazi-liuyao' || toolSubTab === 'chon-ngay' || toolSubTab === 'khao-gio')
      ? 'ritual'
      : route === 'studio' &&
          (inspectorTab === 'sau-chuong' ||
            inspectorTab === 'hoi-chuyen-gia' ||
            isInspectorFocused ||
            (!isDesktop && primaryTab === 'tong-quan'))
        ? 'reading'
        : 'sanctuary';

  useEffect(() => {
    sacredAudio.setScene(audioScene);
  }, [audioScene]);

  useEffect(() => {
    if (route !== 'studio') return;
    void import('../components/BaziLiuyaoPanel')
      .then((m) => m.preloadLiuyaoJournal())
      .catch(() => {
        // Ignore transient preload errors
      });
  }, [route]);

  const handleUpdateProfile = useCallback(
    (patch: Partial<BirthProfileState>) => {
      setProfile((prev) => mergeBirthProfileUpdate(prev, patch));
      if (
        'year' in patch ||
        'month' in patch ||
        'day' in patch ||
        'hour' in patch ||
        'minute' in patch ||
        'gender' in patch ||
        'birthLocation' in patch ||
        'hourCertaintyMode' in patch ||
        'calendarMode' in patch ||
        'leapMonthPolicy' in patch ||
        'lateZiPolicy' in patch
      ) {
        clearRectificationState();
      }
    },
    [clearRectificationState],
  );

  const handleSelectPreset = useCallback(
    (presetProfile: BirthProfileState) => {
      setProfile({ ...presetProfile, hasBirthDate: true, hasBirthTime: true });
      clearRectificationState();
      setSelectedBranch(null);
    },
    [clearRectificationState],
  );

  const handleResetBlank = useCallback(() => {
    setProfile(createBlankBirthProfile());
    setHasCast(false);
    setBundle(null);
    clearRectificationState();
    setSelectedBranch(null);
    setDestination('plain');
  }, [clearRectificationState, setBundle]);

  function openReadingStep(step: 2 | 3) {
    clearRectificationState();
    setSelectedBranch(null);
    setHasCast(true);
    setProfileDialogMode(null);
    setDestination(step === 2 ? 'khao-gio' : 'plain');
    if (route !== 'studio') onNavigatePath(EAST_STUDIO_PATH);
    window.scrollTo({ top: 0 });
  }

  const handleProceedStep2 = () => openReadingStep(2);
  const handleSkipToStep3 = () => openReadingStep(3);

  const handleInspectPalace = useCallback(
    (branchIndex: number) => {
      setSelectedBranch(branchIndex);
      setDestination('la-so');
      setPalaceDrawerNonce((n) => n + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  const handleGoToRectification = useCallback(() => {
    setDestination('khao-gio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectToolSubTab = (tab: ToolSubTabId) => setDestination(tab === 'bazi-liuyao' ? 'bat-tu' : tab);

  const handleToggleSilo = useCallback((silo: ActiveSiloMode) => {
    setProfile((prev) => (prev.activeSilo === silo ? prev : { ...prev, activeSilo: silo }));
  }, []);

  const handleChangeTargetYear = useCallback((year: number) => {
    setProfile((prev) => (prev.targetYear === year ? prev : { ...prev, targetYear: year }));
  }, []);

  const handleCastMaiHoa = useCallback(() => {
    setCastMode('mai-hoa');
    setCustomCoinLines(null);
    setInquiryNowMs(Date.now());
  }, []);

  const handleCastThreeCoins = useCallback(() => {
    const lines = Array.from({ length: 6 }, () => {
      const r = Math.floor(Math.random() * 8);
      if (r === 0) return 6;
      if (r <= 3) return 7;
      if (r <= 6) return 8;
      return 9;
    }) as LiuyaoLineValue[];
    setCastMode('coin-cast');
    setCustomCoinLines(lines);
    setInquiryNowMs(Date.now());
  }, []);

  const handleReplayLiuyaoLines = useCallback((lines: readonly LiuyaoLineValue[]) => {
    setCastMode('coin-cast');
    setCustomCoinLines([...lines]);
    setInquiryNowMs(Date.now());
  }, []);

  const userAge = Math.max(0, new Date(Date.now() + 7 * 3600_000).getUTCFullYear() - profile.year);
  const isLunarDivergentVnCn = Boolean(
    bundle &&
      (bundle.temporal.lunarVn.lunarDay !== bundle.temporal.lunarCn.lunarDay ||
        bundle.temporal.lunarVn.lunarMonth !== bundle.temporal.lunarCn.lunarMonth),
  );

  const openAgentsPage = useCallback(() => {
    sacredAudio.playWoodblockTap();
    onNavigatePath('/agents');
  }, [onNavigatePath]);

  const navigateHome = useCallback(() => {
    sacredAudio.playWoodblockTap();
    onNavigatePath('/');
  }, [onNavigatePath]);

  const openStudioPage = useCallback(
    (_demo = false) => {
      sacredAudio.playWoodblockTap();
      onNavigatePath(EAST_STUDIO_PATH);
    },
    [onNavigatePath],
  );

  const isInvariantBundle = Boolean(
    bundle &&
      (bundle.activeSheet.isInvariantMasked ||
        bundle.effectiveShichenBranch === null ||
        bundle.expertReport?.mode === 'INVARIANT_ONLY' ||
        bundle.activeSheet.palacesByBranch.length < 12),
  );

  function handleCommitProfileDialog(next: BirthProfileState, step: 2 | 3) {
    setProfile(next);
    openReadingStep(step);
  }

  const activeStudioView: StudioWorkspaceView = isAgentsRoute ? 'agents'
    : destination === 'plain' || destination === 'chung' ? 'la-so' : destination;
  const mobileActiveTab: MobileBottomNavTab = isSavedOpen ? 'ho-so'
    : primaryTab !== 'la-so' ? 'cong-cu' : studioTier === 'board' ? 'la-so' : 'luan-giai';

  function selectDestination(view: Destination) {
    sacredAudio.playWoodblockTap();
    const standalone = view === 'bat-tu' || view === 'gieo-que' || view === 'chon-ngay';
    setHasCast(hasRealBirthDate || standalone);
    setDestination(view);
    setPalaceDrawerNonce(0);
    window.scrollTo({ top: 0 });
  }

  function handleReadGeneral() {
    if (profile.lockedShichenBranch !== null && !hasExactClock(profile)) handleResetRectification();
    else clearRectificationState();
    selectDestination('chung');
  }
  const handleSelectStudioTier = (tier: StudioTierMode) => selectDestination(tier === 'board' ? 'la-so' : 'plain');
  const handleSelectStudioView = (view: StudioWorkspaceView) => view === 'agents' ? openAgentsPage() : selectDestination(view);
  function handleSelectMobileTab(tab: MobileBottomNavTab) {
    if (tab === 'ho-so') setIsSavedOpen(true);
    else if (tab !== 'cong-cu') selectDestination(tab === 'la-so' ? 'la-so' : 'plain');
  }

  const handleToggleTheme = useCallback(() => {
    sacredAudio.playWoodblockTap();
    hasUserToggledThemeRef.current = true;
    setTheme((t) => (t === 'hoang-giay' ? 'son-mai' : 'hoang-giay'));
  }, []);

  const handleToggleAudio = useCallback(() => {
    sacredAudio.toggle();
    setAudioPlaying(sacredAudio.isPlaying());
  }, []);

  const handleChangeReadingMode = useCallback((mode: ReadingModeId) => {
    setReadingPrefs((prev) => (prev.mode === mode ? prev : { ...prev, mode }));
  }, []);

  const handleOpenGlossary = useCallback(() => {
    setIsGlossaryOpen(true);
  }, []);

  const showStudioOnboarding = !hasCast || (!hasRealBirthDate && !isStandaloneToolView);
  const feedbackChartContext = buildFeedbackChartContext(hasCast, hasRealBirthDate, profile, bundle);

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        {route === 'studio' ? (
          <StudioShell
            theme={theme}
            audioPlaying={audioPlaying}
            userElement={audioUserElement}
            readingPrefs={readingPrefs}
            onChangeReadingPrefs={setReadingPrefs}
            workspacePrefs={workspacePrefs}
            onChangeWorkspacePrefs={setWorkspacePrefs}
            studioTier={studioTier}
            onSelectStudioTier={handleSelectStudioTier}
            activeView={activeStudioView}
            mobileActiveTab={mobileActiveTab}
            profile={profile}
            hasCast={hasCast}
            savedProfiles={savedProfiles}
            onToggleTheme={handleToggleTheme}
            onToggleAudio={handleToggleAudio}
            onNavigateHome={navigateHome}
            onOpenWest={onOpenWest}
            onOpenGlossary={handleOpenGlossary}
            onSelectView={handleSelectStudioView}
            onSelectMobileTab={handleSelectMobileTab}
            onNewProfile={() => setProfileDialogMode('new')}
            onEditProfile={() => setProfileDialogMode('edit')}
            onOpenSavedModal={() => setIsSavedOpen(true)}
            onLoadSavedProfile={(loaded) => {
              clearRectificationState();
              setProfile(loaded);
              setSelectedBranch(null);
              setHasCast(true);
            openPlainReading();
            }}
          >
            {showStudioOnboarding ? (
              <div className="mx-auto w-full max-w-[1280px] px-2 sm:px-4 py-2">
                <div className="flex min-h-[calc(100dvh-7rem)] items-center justify-center py-4">
                  <BirthProfileForm
                    variant="onboarding"
                    title="Lập Lá Số Mới"
                    subtitle="Nhập ngày giờ sinh và nơi sinh bên dưới."
                    profile={profile}
                    temporal={hasRealBirthDate ? (bundle?.temporal ?? null) : null}
                    isLunarDivergentVnCn={hasRealBirthDate && isLunarDivergentVnCn}
                    onUpdateProfile={handleUpdateProfile}
                    onSelectPreset={handleSelectPreset}
                    onResetBlank={handleResetBlank}
                    onProceedStep2={handleProceedStep2}
                    onSkipToStep3={handleSkipToStep3}
                  />
                </div>
              </div>
            ) : (
            <Suspense fallback={<p role="status" className="p-6 text-sm">Đang mở bàn đọc…</p>}>
            <EastStudioWorkspace
              isDesktop={isDesktop}
              primaryTab={primaryTab}
              studioTier={studioTier}
              onSelectStudioTier={handleSelectStudioTier}
              onSelectStudioView={handleSelectStudioView}
              section={destination === 'gieo-que' ? 'gieo-que' : destination === 'bat-tu' ? 'bat-tu' : undefined}
              toolSubTab={toolSubTab}
              hasRealBirthDate={hasRealBirthDate}
              isInvariantBundle={isInvariantBundle}
              profile={profile}
              setProfile={setProfile}
              bundle={bundle}
              bundleLoading={bundleLoading}
              bundleError={bundleError}
              rectification={rectification}
              rectError={rectError}
              rectAnswers={rectAnswers}
              rectLifeEvents={rectLifeEvents}
              effectiveRectStatus={effectiveRectStatus}
              userAge={userAge}
              castMode={castMode}
              savedProfilesCount={savedProfiles.length}
              selectedBranch={selectedBranch}
              setSelectedBranch={setSelectedBranch}
              palaceDrawerNonce={palaceDrawerNonce}
              inspectorTab={inspectorTab}
              setInspectorTab={setDestination}
              isInspectorFocused={isInspectorFocused}
              setIsInspectorFocused={openPlainReading}
              showDualDiff={showDualDiff}
              setShowDualDiff={setShowDualDiff}
              readingMode={readingPrefs.mode}
              workspacePrefs={workspacePrefs}
              setWorkspacePrefs={setWorkspacePrefs}
              shareOpen={shareOpen}
              setShareOpen={setShareOpen}
              shareMaskName={shareMaskName}
              setShareMaskName={setShareMaskName}
              copiedUrlToast={copiedUrlToast}
              copiedDossierToast={copiedDossierToast}
              copiedAiPromptToast={copiedAiPromptToast}
              feedbackChartContext={feedbackChartContext}
              onUpdateProfile={handleUpdateProfile}
              onRetryBundle={() => setRetrySeed((n) => n + 1)}
              onRetryRectification={retryRectification}
              onBackRectification={handleBackRectification}
              rectBusy={rectBusy}
              consecutiveSkips={consecutiveSkips}
              onSelectToolSubTab={handleSelectToolSubTab}
              onCastMaiHoa={handleCastMaiHoa}
              onCastThreeCoins={handleCastThreeCoins}
              onReplayLiuyaoLines={handleReplayLiuyaoLines}
              onAnswerRectQuestion={(qid, oid) => void handleAnswerRectQuestion(qid, oid)}
              onSkipRectQuestion={(qid) => void handleSkipRectQuestion(qid)}
              onLifeEventsChange={(events) => void handleLifeEventsChange(events)}
              onHeadToHeadChoice={(choice) => void handleHeadToHeadChoice(choice)}
              onConfirmHospitalHour={handleConfirmHospitalHour}
              onManualLockBranch={handleSelectAndOpenRectificationBranch}
              onResetRectification={handleResetRectification}
              onProceedToReading={openPlainReading}
              onReadGeneral={handleReadGeneral}
              onInspectPalace={handleInspectPalace}
              onGoToRectification={handleGoToRectification}
              onToggleSilo={handleToggleSilo}
              onChangeTargetYear={handleChangeTargetYear}
              onChangeReadingMode={handleChangeReadingMode}
              onOpenGlossary={handleOpenGlossary}
              onOpenHopBan={() => setIsHopBanOpen(true)}
              onOpenSavedProfiles={() => setIsSavedOpen(true)}
              onOpenPoster={() => setIsPosterOpen(true)}
              onOpenXRay={() => setIsXRayOpen(true)}
              onOpenProfileDialog={setProfileDialogMode}
              onCopyShareUrl={() => void handleCopyShareUrl()}
              onCopyTextDossier={() => void handleCopyTextDossier()}
              onCopyAiMasterPrompt={() => void handleCopyAiMasterPrompt()}
            />
            </Suspense>
            )}
          </StudioShell>
        ) : (
          <EastLandingShell
            isAgentsRoute={isAgentsRoute}
            theme={theme}
            audioPlaying={audioPlaying}
            audioUserElement={audioUserElement}
            readingPrefs={readingPrefs}
            savedProfilesCount={savedProfiles.length}
            hasCast={hasCast}
            hasRealBirthDate={hasRealBirthDate}
            bundle={bundle}
            profile={profile}
            isLunarDivergentVnCn={isLunarDivergentVnCn}
            onChangeReadingPrefs={setReadingPrefs}
            onToggleTheme={handleToggleTheme}
            onToggleAudio={handleToggleAudio}
            onNavigateHome={navigateHome}
            onOpenWest={onOpenWest}
            onOpenAgents={openAgentsPage}
            onOpenStudio={openStudioPage}
            onOpenSavedProfiles={() => setIsSavedOpen(true)}
            onOpenHopBan={() => setIsHopBanOpen(true)}
            onOpenMethodology={() => setIsMethodologyOpen(true)}
            onOpenGieoQue={() => {
              sacredAudio.playWoodblockTap();
              setHasCast(true);
              setDestination('gieo-que');
              onNavigatePath(EAST_STUDIO_PATH);
            }}
            onOpenTrachNhat={() => {
              sacredAudio.playWoodblockTap();
              setHasCast(true);
              setDestination('chon-ngay');
              onNavigatePath(EAST_STUDIO_PATH);
            }}
            onUpdateProfile={handleUpdateProfile}
            onSelectPreset={handleSelectPreset}
            onResetBlank={handleResetBlank}
            onProceedStep2={handleProceedStep2}
            onSkipToStep3={handleSkipToStep3}
          />
        )}

        <EastModalsLayer
          route={route}
          hasCast={hasCast}
          hasRealBirthDate={hasRealBirthDate}
          profile={profile}
          bundle={bundle}
          rectification={rectification}
          isLunarDivergentVnCn={isLunarDivergentVnCn}
          primaryTab={primaryTab}
          toolSubTab={toolSubTab}
          savedProfiles={savedProfiles}
          setSavedProfiles={setSavedProfiles}
          isHopBanOpen={isHopBanOpen}
          setIsHopBanOpen={setIsHopBanOpen}
          hopBanPartner={hopBanPartner}
          setHopBanPartner={setHopBanPartner}
          isPosterOpen={isPosterOpen}
          setIsPosterOpen={setIsPosterOpen}
          isSavedOpen={isSavedOpen}
          setIsSavedOpen={setIsSavedOpen}
          isXRayOpen={isXRayOpen}
          setIsXRayOpen={setIsXRayOpen}
          isMethodologyOpen={isMethodologyOpen}
          setIsMethodologyOpen={setIsMethodologyOpen}
          shareOpen={shareOpen}
          setShareOpen={setShareOpen}
          shareMaskName={shareMaskName}
          setShareMaskName={setShareMaskName}
          copiedUrlToast={copiedUrlToast}
          copiedDossierToast={copiedDossierToast}
          copiedAiPromptToast={copiedAiPromptToast}
          profileDialogMode={profileDialogMode}
          setProfileDialogMode={setProfileDialogMode}
          isGlossaryOpen={isGlossaryOpen}
          setIsGlossaryOpen={setIsGlossaryOpen}
          feedbackChartContext={feedbackChartContext}
          onLoadSavedProfile={(loaded) => {
            clearRectificationState();
            setProfile(loaded);
            setSelectedBranch(null);
            setHasCast(true);
            setIsSavedOpen(false);
            openPlainReading();
            onNavigatePath(EAST_STUDIO_PATH);
          }}
          onCopyShareUrl={() => void handleCopyShareUrl()}
          onCopyAiPrompt={bundle && !isInvariantBundle ? () => void handleCopyAiMasterPrompt() : undefined}
          onCopyTextDossier={() => void handleCopyTextDossier()}
          onCommitProfileDialog={handleCommitProfileDialog}
        />
      </MotionConfig>
    </LazyMotion>
  );
}

export default EastApp;
