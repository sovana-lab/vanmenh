import { useCallback, useEffect, useRef, useState } from 'react';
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
  clampInspectorWidthPct,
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
  loadSavedProfiles,
  type ActiveSiloMode,
  type BirthProfileState,
  type OverviewSubView,
  type PrimaryTabId,
  type ToolSubTabId,
} from '../lib/urlState';
import type { LiuyaoLineValue } from '../types/viewModels';
import {
  StudioShell,
  type MobileBottomNavTab,
  type StudioTierMode,
  type StudioWorkspaceView,
} from '../components/studio/StudioShell';
import { useIsDesktop } from '../hooks/useIsDesktop';
import type { InspectorTabId } from '../components/studio/LiveReadingInspector';
import { buildFeedbackChartContext, getInitialEastState, pad2 } from './eastInitialState';
import { useEastRectification } from './useEastRectification';
import { useEastBundleAndSync } from './useEastBundleAndSync';
import { EastStudioWorkspace } from './EastStudioWorkspace';
import { EastLandingShell } from './EastLandingShell';
import { EastModalsLayer } from './EastModalsLayer';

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
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);
  const [audioPlaying, setAudioPlaying] = useState<boolean>(() => sacredAudio.isPlaying());
  const [profile, setProfile] = useState<BirthProfileState>(initialRef.current.profile);
  const profileRef = useRef<BirthProfileState>(profile);
  profileRef.current = profile;
  const [hasCast, setHasCast] = useState<boolean>(initialRef.current.hasCast);
  const [primaryTab, setPrimaryTab] = useState<PrimaryTabId>(initialRef.current.primaryTab);
  const [studioTier, setStudioTier] = useState<StudioTierMode>('plain');
  const [, setOverviewSubView] = useState<OverviewSubView>(initialRef.current.overviewSubView);
  const [toolSubTab, setToolSubTab] = useState<ToolSubTabId>(initialRef.current.toolSubTab);

  // Interactive UI states
  const [selectedBranch, setSelectedBranch] = useState<number | null>(null);
  const [palaceDrawerNonce, setPalaceDrawerNonce] = useState<number>(0);
  const [inspectorTab, setInspectorTab] = useState<InspectorTabId>(() =>
    initialRef.current?.overviewSubView === 'chuyen-gia' ? 'sau-chuong' : 'tong-quan',
  );
  const [isInspectorFocused, setIsInspectorFocused] = useState<boolean>(false);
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
    effectiveRectStatus,
    setRectification,
    setRectAnswers,
    setRectStatusOverride,
    clearRectificationState,
    startRectificationSession,
    handleAnswerRectQuestion,
    handleLifeEventsChange,
    handleHeadToHeadChoice,
    handleConfirmHospitalHour,
    handleSelectAndOpenRectificationBranch,
    handleResetRectification,
  } = useEastRectification({
    profile,
    setProfile,
    hasCast,
    primaryTab,
    toolSubTab,
    setPrimaryTab,
    setOverviewSubView,
    setInspectorTab,
  });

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
    primaryTab,
    setPrimaryTab,
    setOverviewSubView,
    toolSubTab,
    setToolSubTab,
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
    if (!isDraggingSplit) return;
    const handlePointerMove = (ev: PointerEvent) => {
      const container = splitContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rightPx = rect.right - ev.clientX;
      const nextPct = clampInspectorWidthPct((rightPx / rect.width) * 100);
      setWorkspacePrefs((prev) =>
        prev.inspectorWidthPct === nextPct ? prev : { ...prev, inspectorWidthPct: nextPct },
      );
    };
    const handlePointerUp = () => setIsDraggingSplit(false);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isDraggingSplit]);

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
      setProfile((prev) => ({ ...prev, ...patch }));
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
    setPrimaryTab('tong-quan');
    setOverviewSubView('bat-mach');
    setToolSubTab('hoi-chuyen-gia');
  }, [clearRectificationState, setBundle]);

  const handleProceedStep2 = useCallback(() => {
    const nextProfile: BirthProfileState = {
      ...profile,
      hasBirthDate: true,
      hasBirthTime: true,
    };
    setProfile(nextProfile);
    setHasCast(true);
    setToolSubTab('khao-gio');
    setPrimaryTab('cong-cu');
    onNavigatePath(EAST_STUDIO_PATH);
    void startRectificationSession(nextProfile);
  }, [onNavigatePath, profile, startRectificationSession]);

  const handleSkipToStep3 = useCallback(() => {
    const isUncertainHour =
      profile.hourCertaintyMode === 'UNKNOWN' || profile.hourCertaintyMode === 'TIME_WINDOW';
    const nextProfile: BirthProfileState = {
      ...profile,
      hasBirthDate: true,
      hasBirthTime: true,
    };
    setProfile(nextProfile);
    setHasCast(true);

    const expectedIso = `${String(nextProfile.year).padStart(4, '0')}-${pad2(nextProfile.month)}-${pad2(nextProfile.day)}T${pad2(nextProfile.hour)}:${pad2(nextProfile.minute)}:00`;
    if (bundle && bundle.temporal.inputEcho.isoWallClock !== expectedIso) {
      setBundle(null);
    }

    if (isUncertainHour && profile.lockedShichenBranch === null) {
      setRectStatusOverride('INVARIANT_INTERSECTION');
      setToolSubTab('khao-gio');
      setPrimaryTab('cong-cu');
      void startRectificationSession(nextProfile);
    } else {
      setRectStatusOverride(null);
      setPrimaryTab('la-so');
      setStudioTier('plain');
      setOverviewSubView('bat-mach');
      setInspectorTab('tong-quan');
      setIsInspectorFocused(false);
    }
    onNavigatePath(EAST_STUDIO_PATH);
  }, [bundle, onNavigatePath, profile, setBundle, setRectStatusOverride, startRectificationSession]);

  const handleInspectPalace = useCallback(
    (branchIndex: number) => {
      setSelectedBranch(branchIndex);
      setPrimaryTab('la-so');
      setStudioTier('board');
      setIsInspectorFocused(false);
      setPalaceDrawerNonce((n) => n + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  const handleGoToRectification = useCallback(() => {
    setToolSubTab('khao-gio');
    setPrimaryTab('cong-cu');
    if (!rectification) {
      void startRectificationSession(profile);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [profile, rectification, startRectificationSession]);

  const handleSelectToolSubTab = useCallback(
    (next: ToolSubTabId) => {
      setToolSubTab(next);
      if (next === 'khao-gio' && !rectification && !rectError) {
        void startRectificationSession(profile);
      }
    },
    [profile, rectError, rectification, startRectificationSession],
  );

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

  const userAge = Math.max(1, profile.targetYear - profile.year + 1);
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

  const handleCommitProfileDialog = useCallback(
    (nextProfile: BirthProfileState, targetStep: 2 | 3) => {
      const isUncertainHour =
        nextProfile.hourCertaintyMode === 'UNKNOWN' ||
        nextProfile.hourCertaintyMode === 'TIME_WINDOW';
      setProfile(nextProfile);
      setHasCast(true);
      setProfileDialogMode(null);
      setRectAnswers([]);
      setRectification(null);
      setSelectedBranch(null);

      if (targetStep === 2) {
        setRectStatusOverride(null);
        setToolSubTab('khao-gio');
        setPrimaryTab('cong-cu');
        void startRectificationSession(nextProfile);
      } else if (isUncertainHour && nextProfile.lockedShichenBranch === null) {
        setRectStatusOverride('INVARIANT_INTERSECTION');
        setToolSubTab('khao-gio');
        setPrimaryTab('cong-cu');
        void startRectificationSession(nextProfile);
      } else {
        setRectStatusOverride(null);
        setPrimaryTab('la-so');
        setStudioTier('plain');
        setInspectorTab('tong-quan');
        setIsInspectorFocused(false);
      }
      onNavigatePath(EAST_STUDIO_PATH);
    },
    [onNavigatePath, setRectAnswers, setRectification, setRectStatusOverride, startRectificationSession],
  );

  const activeStudioView: StudioWorkspaceView =
    route === 'agents'
      ? 'agents'
      : isInspectorFocused && primaryTab !== 'cong-cu'
        ? inspectorTab === 'hoi-chuyen-gia'
          ? 'hoi-chuyen-gia'
          : 'sau-chuong'
        : primaryTab === 'cong-cu'
          ? toolSubTab === 'bazi-liuyao'
            ? 'bat-tu'
            : toolSubTab === 'hop-ban'
              ? 'hop-ban'
              : toolSubTab === 'chon-ngay'
                ? 'chon-ngay'
                : toolSubTab === 'khao-gio'
                  ? 'khao-gio'
                  : 'la-so'
          : 'la-so';

  const mobileActiveTab: MobileBottomNavTab = isSavedOpen
    ? 'ho-so'
    : primaryTab === 'cong-cu'
      ? 'cong-cu'
      : !isInspectorFocused && studioTier === 'board'
        ? 'la-so'
        : 'luan-giai';

  const handleSelectStudioTier = useCallback(
    (nextTier: StudioTierMode) => {
      sacredAudio.playWoodblockTap();
      if (!hasRealBirthDate) {
        setHasCast(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setHasCast(true);
      setStudioTier(nextTier);
      setPrimaryTab('la-so');
      setIsInspectorFocused(false);
      setPalaceDrawerNonce(0);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [hasRealBirthDate],
  );

  const handleSelectStudioView = useCallback(
    (view: StudioWorkspaceView) => {
      sacredAudio.playWoodblockTap();
      if (view === 'agents') {
        openAgentsPage();
        return;
      }
      if (view === 'bat-tu' || view === 'chon-ngay') {
        setHasCast(true);
        setPrimaryTab('cong-cu');
        handleSelectToolSubTab(view === 'bat-tu' ? 'bazi-liuyao' : 'chon-ngay');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (!hasRealBirthDate) {
        setHasCast(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (view === 'hoi-chuyen-gia' || view === 'sau-chuong') {
        setHasCast(true);
        setPrimaryTab('tong-quan');
        setInspectorTab(view === 'hoi-chuyen-gia' ? 'hoi-chuyen-gia' : 'sau-chuong');
        setIsInspectorFocused(true);
      } else if (view === 'la-so') {
        setHasCast(true);
        setPrimaryTab('la-so');
        setIsInspectorFocused(false);
      } else {
        setHasCast(true);
        setPrimaryTab('cong-cu');
        if (view === 'hop-ban') handleSelectToolSubTab('hop-ban');
        else if (view === 'khao-gio') handleSelectToolSubTab('khao-gio');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [handleSelectToolSubTab, hasRealBirthDate, openAgentsPage],
  );

  const handleSelectMobileTab = useCallback(
    (tab: MobileBottomNavTab) => {
      sacredAudio.playWoodblockTap();
      if (tab === 'ho-so') {
        setIsSavedOpen(true);
        return;
      }
      if (!hasRealBirthDate && (tab === 'la-so' || tab === 'luan-giai')) {
        setHasCast(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (tab === 'luan-giai') {
        setHasCast(true);
        setStudioTier('plain');
        setPrimaryTab('la-so');
        setIsInspectorFocused(false);
      } else if (tab === 'la-so') {
        setHasCast(true);
        setStudioTier('board');
        setPrimaryTab('la-so');
        setIsInspectorFocused(false);
      } else {
        setHasCast(true);
        if (toolSubTab !== 'bazi-liuyao' && toolSubTab !== 'chon-ngay' && !hasRealBirthDate) {
          handleSelectToolSubTab('bazi-liuyao');
        }
        setPrimaryTab('cong-cu');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [handleSelectToolSubTab, hasRealBirthDate, toolSubTab],
  );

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
              setProfile({ ...loaded, hasBirthDate: true, hasBirthTime: true });
              setSelectedBranch(null);
              setHasCast(true);
              setStudioTier('plain');
              setPrimaryTab('la-so');
              setInspectorTab('tong-quan');
              setIsInspectorFocused(false);
            }}
          >
            <EastStudioWorkspace
              showStudioOnboarding={showStudioOnboarding}
              isDesktop={isDesktop}
              primaryTab={primaryTab}
              studioTier={studioTier}
              onSelectStudioTier={handleSelectStudioTier}
              onSelectStudioView={handleSelectStudioView}
              toolSubTab={toolSubTab}
              hasRealBirthDate={hasRealBirthDate}
              isLunarDivergentVnCn={isLunarDivergentVnCn}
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
              setInspectorTab={setInspectorTab}
              isInspectorFocused={isInspectorFocused}
              setIsInspectorFocused={setIsInspectorFocused}
              showDualDiff={showDualDiff}
              setShowDualDiff={setShowDualDiff}
              readingMode={readingPrefs.mode}
              workspacePrefs={workspacePrefs}
              setWorkspacePrefs={setWorkspacePrefs}
              splitContainerRef={splitContainerRef}
              isDraggingSplit={isDraggingSplit}
              setIsDraggingSplit={setIsDraggingSplit}
              shareOpen={shareOpen}
              setShareOpen={setShareOpen}
              shareMaskName={shareMaskName}
              setShareMaskName={setShareMaskName}
              copiedUrlToast={copiedUrlToast}
              copiedDossierToast={copiedDossierToast}
              copiedAiPromptToast={copiedAiPromptToast}
              feedbackChartContext={feedbackChartContext}
              onUpdateProfile={handleUpdateProfile}
              onSelectPreset={handleSelectPreset}
              onResetBlank={handleResetBlank}
              onProceedStep2={handleProceedStep2}
              onSkipToStep3={handleSkipToStep3}
              onRetryBundle={() => setRetrySeed((n) => n + 1)}
              onRetryRectification={() => {
                void startRectificationSession(profile);
                setRetrySeed((n) => n + 1);
              }}
              onSelectToolSubTab={handleSelectToolSubTab}
              onCastMaiHoa={handleCastMaiHoa}
              onCastThreeCoins={handleCastThreeCoins}
              onReplayLiuyaoLines={handleReplayLiuyaoLines}
              onAnswerRectQuestion={(qid, oid) => void handleAnswerRectQuestion(qid, oid)}
              onLifeEventsChange={(events) => void handleLifeEventsChange(events)}
              onHeadToHeadChoice={(choice) => void handleHeadToHeadChoice(choice)}
              onConfirmHospitalHour={handleConfirmHospitalHour}
              onManualLockBranch={handleSelectAndOpenRectificationBranch}
              onResetRectification={handleResetRectification}
              onProceedToReading={() => {
                setPrimaryTab('la-so');
                setStudioTier('plain');
                setInspectorTab('tong-quan');
                setOverviewSubView('bat-mach');
                setIsInspectorFocused(false);
                setPalaceDrawerNonce(0);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onStartRectificationFromUnknown={() => void startRectificationSession(profile)}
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
              setToolSubTab('bazi-liuyao');
              setPrimaryTab('cong-cu');
              onNavigatePath(EAST_STUDIO_PATH);
            }}
            onOpenTrachNhat={() => {
              sacredAudio.playWoodblockTap();
              setHasCast(true);
              setToolSubTab('chon-ngay');
              setPrimaryTab('cong-cu');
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
            setProfile({ ...loaded, hasBirthDate: true, hasBirthTime: true });
            setSelectedBranch(null);
            setHasCast(true);
            setIsSavedOpen(false);
            setStudioTier('plain');
            setPrimaryTab('la-so');
            setInspectorTab('tong-quan');
            setOverviewSubView('bat-mach');
            setIsInspectorFocused(false);
            onNavigatePath(EAST_STUDIO_PATH);
          }}
          onCopyShareUrl={() => void handleCopyShareUrl()}
          onCopyTextDossier={() => void handleCopyTextDossier()}
          onCommitProfileDialog={handleCommitProfileDialog}
        />
      </MotionConfig>
    </LazyMotion>
  );
}

export default EastApp;
