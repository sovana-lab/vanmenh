import { readDestination, studioState, type Destination } from './studioDestination';
import { type ComponentType, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_ACTIVE_LUU_NIEN_LAYERS,
  OFF_LUU_NIEN_LAYERS,
  isLuuNienAnyLayerActive,
} from '../lib/luuNienHelpers';
import type { LuuNienLayerPrefs } from '../types/viewModels';
import type { ReadingChapterId } from '../../../../shared/contracts/index.js';
import { ensureClassicalCjkFont } from '../lib/loadClassicalCjkFont';
import { lazyWithRetry } from '../lib/lazyWithRetry';
import { EAST_STUDIO_PATH } from '../lib/router';
import { scrollWithReducedMotion } from '../lib/scroll';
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
import {
  LiuyaoFocusContext,
  isValidLiuyaoFocusRelative,
} from '../lib/liuyaoFocusContext';
import type { LiuyaoFocusRelative, LiuyaoLineValue } from '../types/viewModels';
import type {
  MobileBottomNavTab,
  StudioShellProps,
  StudioTierMode,
  StudioWorkspaceView,
} from '../components/studio/StudioShell';
import type { QimenPresetInput } from '../components/expert/ExtendedToolsTab';
import { ChunkErrorBoundary } from '../components/ChunkErrorBoundary';
import { emitTienSinhMood } from '../components/companion/tienSinhBus';
import { LazyBirthProfileForm } from '../components/studio/LazyBirthProfileForm';
import { useIsDesktop } from '../hooks/useIsDesktop';
import {
  buildFeedbackChartContext,
  createDemoBirthProfile,
  DEMO_PROFILE_ID,
  getInitialEastState,
} from './eastInitialState';
import { useEastRectification } from './useEastRectification';
import { useEastBundleAndSync } from './useEastBundleAndSync';
import { EastLandingShell } from './EastLandingShell';
import { EastModalsLayer } from './EastModalsLayer';

// Defer the studio contents, but keep navigation available immediately.
const EastStudioWorkspace = lazyWithRetry(() =>
  import('./EastStudioWorkspace').then(({ EastStudioWorkspace }) => ({ default: EastStudioWorkspace })),
);
const FloatingAiChatWidget = lazyWithRetry(() =>
  import('../components/expert/FloatingAiChatWidget').then(({ FloatingAiChatWidget }) => ({
    default: FloatingAiChatWidget,
  })),
);
const CeremonialIntro = lazyWithRetry(() =>
  import('../components/studio/CeremonialIntro').then(({ CeremonialIntro }) => ({
    default: CeremonialIntro,
  })),
);

const INTRO_SEEN_SESSION_KEY = 'vanmenh.introSeen.v1';

function canAutoShowIntro(): boolean {
  if (!import.meta.env.PROD && import.meta.env.MODE === 'test') return false;
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    return window.sessionStorage?.getItem(INTRO_SEEN_SESSION_KEY) !== '1';
  } catch {
    return false;
  }
}

let cachedStudioShell: ComponentType<StudioShellProps> | null = null;
const LazyStudioShell = lazyWithRetry(() =>
  import('../components/studio/StudioShell').then((m) => {
    cachedStudioShell = m.StudioShell;
    return { default: m.StudioShell };
  }),
);

// Preload once in Vitest so legacy synchronous Studio tests keep passing;
// Vite replaces import.meta.env.PROD with true and Rollup tree-shakes this block out of production builds.
if (
  !import.meta.env.PROD &&
  import.meta.env.MODE === 'test' &&
  !(globalThis as { __VM_DISABLE_TEST_STUDIO_PRELOAD__?: boolean }).__VM_DISABLE_TEST_STUDIO_PRELOAD__
) {
  cachedStudioShell = (await import('../components/studio/StudioShell')).StudioShell;
}

export { DEMO_PROFILE_ID, createDemoBirthProfile };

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
  const [isDemoChart, setIsDemoChart] = useState<boolean>(
    initialRef.current.profile.id === DEMO_PROFILE_ID,
  );
  const [destination, setDestination] = useState<Destination>(() =>
    typeof window === 'undefined' ? 'plain' : readDestination(location.search, location.hash));
  const { primaryTab, studioTier, toolSubTab, section, inspectorTab, isInspectorFocused } =
    studioState(destination);

  // Interactive UI states
  const [selectedBranch, setSelectedBranch] = useState<number | null>(null);
  const [palaceDrawerNonce, setPalaceDrawerNonce] = useState<number>(0);
  const [showDualDiff, setShowDualDiff] = useState<boolean>(false);
  const [castMode, setCastMode] = useState<'mai-hoa' | 'coin-cast'>('mai-hoa');
  const [customCoinLines, setCustomCoinLines] = useState<readonly LiuyaoLineValue[] | null>(null);
  const [focusRelative, setFocusRelative] = useState<LiuyaoFocusRelative | null>(null);
  const [inquiryNowMs, setInquiryNowMs] = useState<number>(() => Date.now());
  const [savedProfiles, setSavedProfiles] = useState<BirthProfileState[]>(() => loadSavedProfiles());

  // Modals & drawers
  const [isHopBanOpen, setIsHopBanOpen] = useState(false);
  const [hopBanPartner, setHopBanPartner] = useState<BirthProfileState | null>(null);
  const [qimenPreset, setQimenPreset] = useState<QimenPresetInput | null>(null);
  const [isPosterOpen, setIsPosterOpen] = useState(false);
  const [isSavedOpen, setIsSavedOpen] = useState(false);
  const [isXRayOpen, setIsXRayOpen] = useState(false);
  const [isMethodologyOpen, setIsMethodologyOpen] = useState(false);
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false);
  const [isScanChartOpen, setIsScanChartOpen] = useState(false);
  const [isSchoolCompareOpen, setIsSchoolCompareOpen] = useState(false);
  const [showSharpBrief, setShowSharpBrief] = useState(false);
  const [scanVisualCues, setScanVisualCues] = useState<string[]>([]);
  const [pendingChapterId, setPendingChapterId] = useState<ReadingChapterId | null>(null);
  const [isIntroReplayOpen, setIsIntroReplayOpen] = useState(false);
  const [introCompletedOnce, setIntroCompletedOnce] = useState(false);
  const [profileDialogMode, setProfileDialogMode] = useState<'new' | 'edit' | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareMaskName, setShareMaskName] = useState(false);

  const hasRealBirthDate = profile.hasBirthDate !== false;
  const activeIsDemoChart = isDemoChart && profile.id === DEMO_PROFILE_ID;
  const isStandaloneToolView =
    primaryTab === 'cong-cu' &&
    (toolSubTab === 'bazi-liuyao' || toolSubTab === 'chon-ngay' || toolSubTab === 'ky-mon');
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
    // khao-gio renders HourSourceCheck directly (contract d402219) without auto-calling /api/rectification/init
    active: false,
    onRead: openPlainReading,
  });

  const effectiveRectStatus = destination === 'chung' ? 'INVARIANT_INTERSECTION' : profileRectStatus;

  function openPlainReading() {
    setDestination('plain');
    setPalaceDrawerNonce(0);
    scrollWithReducedMotion(window, { top: 0 });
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
    focusRelative,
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

  // Derive active audio scene (Sảnh/Tinh Bàn vs Đọc Luận Giải vs Khảo Giờ)
  const audioUserElement = extractFiveElementFromText(bundle?.activeSheet?.napAmVi);
  const audioScene: AudioSceneId =
    route === 'studio' &&
    primaryTab === 'cong-cu' &&
    (toolSubTab === 'bazi-liuyao' || toolSubTab === 'khao-gio')
      ? 'ritual'
      : route === 'studio' && studioTier === 'plain'
        ? 'reading'
        : 'sanctuary';

  useEffect(() => {
    sacredAudio.setScene(audioScene);
  }, [audioScene]);

  const handleUpdateProfile = useCallback(
    (patch: Partial<BirthProfileState>) => {
      setIsDemoChart(false);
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
      setIsDemoChart(false);
      setProfile({ ...presetProfile, hasBirthDate: true, hasBirthTime: true });
      clearRectificationState();
      setSelectedBranch(null);
    },
    [clearRectificationState],
  );

  const handleResetBlank = useCallback(() => {
    setIsDemoChart(false);
    setShowSharpBrief(false);
    setScanVisualCues([]);
    setPendingChapterId(null);
    setProfile(createBlankBirthProfile());
    setHasCast(false);
    setBundle(null);
    clearRectificationState();
    setSelectedBranch(null);
    setDestination('plain');
  }, [clearRectificationState, setBundle]);

  function openReadingStep(step: 2 | 3) {
    setIsDemoChart(false);
    clearRectificationState();
    setSelectedBranch(null);
    setHasCast(true);
    setProfileDialogMode(null);
    setDestination(step === 2 ? 'khao-gio' : 'plain');
    if (route !== 'studio') onNavigatePath(EAST_STUDIO_PATH);
    window.scrollTo({ top: 0 });
  }

  const handleProceedStep2 = () => openReadingStep(2);
  const handleSkipToStep3 = () => {
    setScanVisualCues([]);
    setShowSharpBrief(true);
    openReadingStep(3);
  };

  const handleInspectPalace = useCallback(
    (branchIndex: number) => {
      setSelectedBranch(branchIndex);
      setDestination('la-so');
      setPalaceDrawerNonce((n) => n + 1);
      scrollWithReducedMotion(window, { top: 0 });
    },
    [],
  );

  const handleGoToRectification = useCallback(() => {
    setDestination('khao-gio');
    scrollWithReducedMotion(window, { top: 0 });
  }, []);

  const handleSelectToolSubTab = (tab: ToolSubTabId) =>
    selectDestination(tab === 'bazi-liuyao' ? (section === 'gieo-que' ? 'gieo-que' : 'bat-tu') : tab);

  const handleToggleSilo = useCallback((silo: ActiveSiloMode) => {
    setProfile((prev) => (prev.activeSilo === silo ? prev : { ...prev, activeSilo: silo }));
    sacredAudio.playPaperTurn();
    const schoolHint =
      silo === 'bac-phai-phi-tinh'
        ? 'Đã chuyển sang Bắc Phái Phi Tinh — thuần 18 tinh diệu, Sinh Niên A/B/C/D và Tự Hóa → / ←.'
        : silo === 'toan-thu'
          ? 'Đã chuyển sang Đẩu Số Toàn Thư — trọng Cổ Cách Cục, Phú Cổ và Sinh Niên Tứ Hóa.'
          : 'Đã chuyển sang Nam Phái (Tân Biên) — luận tinh hệ tổng hợp, Vòng Thái Tuế và Tuần–Triệt.';
    emitTienSinhMood('explaining', schoolHint, 6000);
  }, []);

  const [luuNienLayers, setLuuNienLayers] = useState<LuuNienLayerPrefs>(OFF_LUU_NIEN_LAYERS);

  const handleChangeTargetYear = useCallback((year: number) => {
    setProfile((prev) => (prev.targetYear === year ? prev : { ...prev, targetYear: year }));
    setLuuNienLayers((prev) =>
      isLuuNienAnyLayerActive(prev) ? prev : DEFAULT_ACTIVE_LUU_NIEN_LAYERS,
    );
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

  const handleReplayLiuyaoLines = useCallback(
    (
      lines: readonly LiuyaoLineValue[],
      meta?: { createdAtMs?: number; focusRelative?: string },
    ) => {
      setCastMode('coin-cast');
      setCustomCoinLines([...lines]);
      const replayMs =
        typeof meta?.createdAtMs === 'number' && Number.isFinite(meta.createdAtMs)
          ? meta.createdAtMs
          : Date.now();
      setInquiryNowMs(replayMs);
      if (meta !== undefined) {
        setFocusRelative(
          isValidLiuyaoFocusRelative(meta.focusRelative) ? meta.focusRelative : null,
        );
      }
    },
    [],
  );

  const liuyaoFocusContextValue = useMemo(
    () => ({
      focusRelative,
      onChangeFocusRelative: setFocusRelative,
    }),
    [focusRelative],
  );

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
    (demo = false) => {
      sacredAudio.playWoodblockTap();
      if (demo) {
        clearRectificationState();
        setProfile(createDemoBirthProfile());
        setIsDemoChart(true);
        setShowSharpBrief(false);
        setScanVisualCues([]);
        setPendingChapterId(null);
        setSelectedBranch(null);
        setHasCast(true);
        setDestination('plain');
        setPalaceDrawerNonce(0);
      }
      onNavigatePath(EAST_STUDIO_PATH);
    },
    [clearRectificationState, onNavigatePath],
  );

  const isInvariantBundle = Boolean(
    bundle &&
      (bundle.activeSheet.isInvariantMasked ||
        bundle.effectiveShichenBranch === null ||
        bundle.expertReport?.mode === 'INVARIANT_ONLY' ||
        bundle.activeSheet.palacesByBranch.length < 12),
  );

  function handleCommitProfileDialog(next: BirthProfileState, step: 2 | 3) {
    setIsDemoChart(false);
    setScanVisualCues([]);
    setShowSharpBrief(step === 3);
    setProfile(next);
    openReadingStep(step);
  }

  const handleApplyScannedProfile = useCallback(
    (patch: Partial<BirthProfileState>, scanMeta?: { visualCues?: string[] }) => {
      const hasKnownTime =
        patch.hourCertaintyMode === 'EXACT_TIME' || patch.hourCertaintyMode === 'TIME_WINDOW'
          ? true
          : patch.hourCertaintyMode === 'UNKNOWN'
            ? false
            : patch.hasBirthTime;
      setIsDemoChart(false);
      setScanVisualCues(Array.isArray(scanMeta?.visualCues) ? scanMeta.visualCues : []);
      setShowSharpBrief(true);
      clearRectificationState();
      setSelectedBranch(null);
      setProfile((prev) => {
        const merged = mergeBirthProfileUpdate(prev, {
          ...patch,
          hasBirthDate: true,
          ...(hasKnownTime !== undefined ? { hasBirthTime: hasKnownTime } : {}),
        });
        // Preserve confirmed Shichen/TIME_WINDOW branch lock (mergeBirthProfileUpdate clears locks on date change)
        if (patch.hourCertaintyMode === 'TIME_WINDOW' && patch.lockedShichenBranch != null) {
          return {
            ...merged,
            hasBirthTime: true,
            hourCertaintyMode: 'TIME_WINDOW',
            lockedShichenBranch: patch.lockedShichenBranch,
            hourOrigin: patch.hourOrigin ?? 'entered',
          };
        }
        return merged;
      });
      setIsScanChartOpen(false);
      setHasCast(true);
      setDestination('plain');
      setPalaceDrawerNonce(0);
      emitTienSinhMood(
        'auspicious',
        'Đã an sao từ ảnh lá số — mời bạn xem luận giải chi tiết.',
        6000,
      );
      if (route !== 'studio') onNavigatePath(EAST_STUDIO_PATH);
      window.scrollTo({ top: 0 });
    },
    [clearRectificationState, route, onNavigatePath],
  );

  const shouldMountIntro =
    route === 'landing' &&
    (isIntroReplayOpen || (!introCompletedOnce && canAutoShowIntro()));

  const activeStudioView: StudioWorkspaceView = isAgentsRoute ? 'agents'
    : destination === 'plain' || destination === 'chung' ? 'la-so' : destination;
  const mobileActiveTab: MobileBottomNavTab = isSavedOpen ? 'ho-so'
    : primaryTab !== 'la-so' ? 'cong-cu' : studioTier === 'board' ? 'la-so' : 'luan-giai';

  function selectDestination(view: Destination) {
    sacredAudio.playWoodblockTap();
    const safeView: Destination =
      view === 'sau-chuong' || view === 'cung' ? 'plain' : view;
    const standalone =
      safeView === 'bat-tu' ||
      safeView === 'gieo-que' ||
      safeView === 'chon-ngay' ||
      safeView === 'ky-mon';
    setHasCast(hasRealBirthDate || standalone);
    setDestination(safeView);
    setPalaceDrawerNonce(0);
    window.scrollTo({ top: 0 });
  }

  const handleOpenQimenAt = useCallback((preset: QimenPresetInput) => {
    sacredAudio.playWoodblockTap();
    setQimenPreset({ ...preset, nonce: Date.now() });
    setHasCast(true);
    setDestination('ky-mon');
    setPalaceDrawerNonce(0);
    scrollWithReducedMotion(window, { top: 0 });
  }, []);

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
  const StudioShellComponent = cachedStudioShell ?? LazyStudioShell;

  return (
    <>
      {route === 'studio' ? (
        <ChunkErrorBoundary fallbackTitle="Không thể tải không gian luận giải">
          <Suspense
            fallback={
              <div
                role="status"
                aria-live="polite"
                data-testid="studio-shell-fallback"
                className="flex min-h-dvh items-center justify-center p-6 text-sm text-[var(--ink-muted)]"
              >
                Đang mở không gian luận giải…
              </div>
            }
          >
            <StudioShellComponent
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
            onOpenShare={bundle ? () => setShareOpen(true) : undefined}
            onOpenPoster={bundle ? () => setIsPosterOpen(true) : undefined}
            onSelectView={handleSelectStudioView}
            onSelectMobileTab={handleSelectMobileTab}
            onNewProfile={() => setProfileDialogMode('new')}
            onScanChart={() => setIsScanChartOpen(true)}
            onEditProfile={() => setProfileDialogMode('edit')}
            onOpenSavedModal={() => setIsSavedOpen(true)}
            onLoadSavedProfile={(loaded) => {
              setIsDemoChart(false);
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
                  <LazyBirthProfileForm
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
            <ChunkErrorBoundary fallbackTitle="Không thể tải bàn đọc lá số">
              <Suspense
                fallback={
                  <p role="status" aria-live="polite" className="p-6 text-sm">
                    Đang mở bàn đọc…
                  </p>
                }
              >
              <LiuyaoFocusContext.Provider value={liuyaoFocusContextValue}>
              <EastStudioWorkspace
              isDesktop={isDesktop}
              isDemoChart={activeIsDemoChart}
              primaryTab={primaryTab}
              studioTier={studioTier}
              onSelectStudioTier={handleSelectStudioTier}
              onSelectStudioView={handleSelectStudioView}
              section={section}
              onChangeSection={selectDestination}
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
              savedProfiles={savedProfiles}
              hopBanPartner={hopBanPartner}
              qimenPreset={qimenPreset}
              onOpenQimenAt={handleOpenQimenAt}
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
              onOpenSchoolCompare={() => setIsSchoolCompareOpen(true)}
              showSharpBrief={showSharpBrief}
              scanVisualCues={scanVisualCues}
              pendingChapterId={pendingChapterId}
              onDismissSharpBrief={() => setShowSharpBrief(false)}
              onSharpBriefJumpChapter={(chapterId) => {
                setShowSharpBrief(false);
                setPendingChapterId(chapterId);
              }}
              onConsumePendingChapter={() => setPendingChapterId(null)}
              onChangeTargetYear={handleChangeTargetYear}
              luuNienLayers={luuNienLayers}
              onChangeLuuNienLayers={setLuuNienLayers}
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
              </LiuyaoFocusContext.Provider>
              </Suspense>
            </ChunkErrorBoundary>
            )}
          </StudioShellComponent>
          </Suspense>
        </ChunkErrorBoundary>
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
            onOpenScanChart={() => setIsScanChartOpen(true)}
            onReplayIntro={() => setIsIntroReplayOpen(true)}
            onOpenSavedProfiles={() => setIsSavedOpen(true)}
            onOpenHopBan={() => {
              sacredAudio.playWoodblockTap();
              if (hasRealBirthDate) {
                setHasCast(true);
                setDestination('hop-ban');
                setPalaceDrawerNonce(0);
                onNavigatePath(EAST_STUDIO_PATH);
              } else {
                setIsHopBanOpen(true);
              }
            }}
            onOpenMethodology={() => setIsMethodologyOpen(true)}
            onOpenGieoQue={() => {
              sacredAudio.playWoodblockTap();
              setHasCast(true);
              setDestination('gieo-que');
              setPalaceDrawerNonce(0);
              onNavigatePath(EAST_STUDIO_PATH);
            }}
            onOpenTrachNhat={() => {
              sacredAudio.playWoodblockTap();
              setHasCast(true);
              setDestination('chon-ngay');
              setPalaceDrawerNonce(0);
              onNavigatePath(EAST_STUDIO_PATH);
            }}
            onOpenQimen={() => {
              sacredAudio.playWoodblockTap();
              setHasCast(true);
              setDestination('ky-mon');
              setPalaceDrawerNonce(0);
              onNavigatePath(EAST_STUDIO_PATH);
            }}
            onOpenAskExpert={() => {
              sacredAudio.playWoodblockTap();
              setHasCast(hasRealBirthDate);
              setDestination('hoi-chuyen-gia');
              setPalaceDrawerNonce(0);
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
          luuNienLayers={luuNienLayers}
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
          isSchoolCompareOpen={isSchoolCompareOpen}
          setIsSchoolCompareOpen={setIsSchoolCompareOpen}
          onSelectSilo={handleToggleSilo}
          isScanChartOpen={isScanChartOpen}
          setIsScanChartOpen={setIsScanChartOpen}
          onApplyScannedProfile={handleApplyScannedProfile}
          onOpenScanManualForm={() => {
            setIsScanChartOpen(false);
            setProfileDialogMode('new');
          }}
          onOpenScanRectification={() => {
            setIsScanChartOpen(false);
            setHasCast(hasRealBirthDate);
            setDestination('khao-gio');
            if (route !== 'studio') onNavigatePath(EAST_STUDIO_PATH);
            scrollWithReducedMotion(window, { top: 0 });
          }}
          feedbackChartContext={feedbackChartContext}
          onLoadSavedProfile={(loaded) => {
            setIsDemoChart(false);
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

        {shouldMountIntro && (
          <ChunkErrorBoundary fallbackTitle="Không thể tải màn mở đầu">
            <Suspense fallback={null}>
              <CeremonialIntro
                forceOpen={isIntroReplayOpen}
                audioPlaying={audioPlaying}
                onToggleAudio={handleToggleAudio}
                onComplete={() => {
                  setIsIntroReplayOpen(false);
                  setIntroCompletedOnce(true);
                }}
              />
            </Suspense>
          </ChunkErrorBoundary>
        )}

        {route === 'studio' && hasCast && bundle?.expertReport && (
          <ChunkErrorBoundary fallbackTitle="Trợ lý AI tạm thời không khả dụng">
            <Suspense fallback={null}>
              <FloatingAiChatWidget
                profile={profile}
                bundle={bundle}
                report={bundle.expertReport}
                readingMode={readingPrefs.mode}
                rectAnswers={rectAnswers}
                rectStatus={effectiveRectStatus}
                onInspectPalace={handleInspectPalace}
              />
            </Suspense>
          </ChunkErrorBoundary>
        )}
    </>
  );
}

export default EastApp;
