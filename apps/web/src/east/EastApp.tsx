import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import {
  BookOpenCheck,
  Bot,
  Check,
  Compass,
  Edit3,
  FolderHeart,
  HeartHandshake,
  Moon,
  PlusCircle,
  Sun,
  User,
} from 'lucide-react';
import {
  fetchChartBundle,
  initRectification,
  stepRectification,
  toBirthInputPayload,
  type RectificationAnswerInput,
} from '../lib/apiClient';
import { buildAiMasterPromptExport } from '../lib/aiMasterPromptExport';
import { copyTextWithFallback } from '../lib/clipboard';
import { EAST_STUDIO_PATH, resolveRoute } from '../lib/router';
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
import { buildPlainTextDossier } from '../lib/textDossier';
import {
  FeedbackWidget,
  InlineStarRatingBar,
  openFeedbackModal,
  type FeedbackChartContext,
} from '../components/FeedbackWidget';
import {
  applySacredThemeToDocument,
  hasStoredThemePreference,
  readStoredTheme,
  type SacredTheme,
} from '../lib/theme';
import {
  createBlankBirthProfile,
  deleteProfileFromStorage,
  loadSavedProfiles,
  mapPrimaryTabToRealm,
  parsePrimaryTabAndSubView,
  parseProfileFromUrl,
  parseTabOverrideFromUrl,
  saveProfileToStorage,
  serializeProfileToUrl,
  type ActiveSiloMode,
  type BirthProfileState,
  type OverviewSubView,
  type PrimaryTabId,
  type ToolSubTabId,
} from '../lib/urlState';
import type {
  LiuyaoLineValue,
  RectificationHeadToHeadChoice,
  RectificationLifeEventAnchor,
  WebFullBundle,
  WebRectificationViewModel,
} from '../types/viewModels';
import { ExtendedToolsTab } from '../components/expert/ExtendedToolsTab';
import { PrintFullDossier } from '../components/PrintFullDossier';
import { WorldSwitcher } from '../components/WorldSwitcher';
import { BirthProfileForm } from '../components/studio/BirthProfileForm';
import { LandingPage } from '../components/studio/LandingPage';
import {
  StudioShell,
  type MobileBottomNavTab,
  type StudioWorkspaceView,
} from '../components/studio/StudioShell';
import { ReadingPrefsPopover } from '../components/studio/ReadingPrefsPopover';
import { SacredAudioPopover } from '../components/studio/SacredAudioPopover';
import { useIsDesktop } from '../hooks/useIsDesktop';
import type { InspectorTabId } from '../components/studio/LiveReadingInspector';

const LiveReadingInspector = lazy(() =>
  import('../components/studio/LiveReadingInspector'),
);
const ShareChartDialog = lazy(() =>
  import('../components/studio/ShareChartDialog'),
);
const BirthProfileDialog = lazy(() =>
  import('../components/studio/BirthProfileDialog'),
);
const PalaceEditorialSheet = lazy(() =>
  import('../components/PalaceEditorialSheet').then((m) => ({ default: m.PalaceEditorialSheet })),
);
const HopBanModal = lazy(() =>
  import('../components/HopBanModal').then((m) => ({ default: m.HopBanModal })),
);
const RetinaPosterModal = lazy(() =>
  import('../components/RetinaPosterModal').then((m) => ({ default: m.RetinaPosterModal })),
);
const AgentsGuidePage = lazy(() =>
  import('../components/AgentsGuidePage').then((m) => ({ default: m.AgentsGuidePage })),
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

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getInitialEastState(): {
  profile: BirthProfileState;
  hasCast: boolean;
  primaryTab: PrimaryTabId;
  overviewSubView: OverviewSubView;
  toolSubTab: ToolSubTabId;
} {
  if (typeof window !== 'undefined') {
    const search = window.location.search;
    const hash = window.location.hash;
    const searchParams = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    const hashParams = new URLSearchParams(hash.replace(/^[#?]+/, ''));
    const isStep2 = searchParams.get('step') === '2' || hashParams.get('step') === '2';

    const tabOverride = parseTabOverrideFromUrl(search, hash);
    const resolved = parsePrimaryTabAndSubView(search, hash);
    const combinedUrl = search && hash ? `${search}${hash}` : hash || search;
    const parsed = parseProfileFromUrl(combinedUrl);
    if (parsed) {
      const hasCast = parsed.step >= 2 || parsed.realm !== 'thien-thoi' || tabOverride !== null;
      return {
        profile: parsed.profile,
        hasCast,
        primaryTab: resolved.primaryTab,
        overviewSubView: resolved.overviewSubView ?? 'bat-mach',
        toolSubTab: resolved.toolSubTab ?? 'hoi-chuyen-gia',
      };
    }
    const isStandaloneTarget =
      resolved.primaryTab === 'cong-cu' &&
      (resolved.toolSubTab === 'bazi-liuyao' || resolved.toolSubTab === 'chon-ngay');
    if (tabOverride || isStep2 || isStandaloneTarget) {
      const saved = loadSavedProfiles();
      const hasSaved = saved.length > 0;
      const fallbackProfile: BirthProfileState = hasSaved
        ? { ...saved[0]!, hasBirthDate: true, hasBirthTime: true }
        : createBlankBirthProfile();
      return {
        profile: fallbackProfile,
        hasCast: hasSaved || isStandaloneTarget,
        primaryTab: resolved.primaryTab,
        overviewSubView: resolved.overviewSubView ?? 'bat-mach',
        toolSubTab: resolved.toolSubTab ?? 'hoi-chuyen-gia',
      };
    }
  }
  return {
    profile: createBlankBirthProfile(),
    hasCast: false,
    primaryTab: 'tong-quan',
    overviewSubView: 'bat-mach',
    toolSubTab: 'hoi-chuyen-gia',
  };
}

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
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);
  const [audioPlaying, setAudioPlaying] = useState<boolean>(() => sacredAudio.isPlaying());
  const [profile, setProfile] = useState<BirthProfileState>(initialRef.current.profile);
  const profileRef = useRef<BirthProfileState>(profile);
  profileRef.current = profile;
  const [hasCast, setHasCast] = useState<boolean>(initialRef.current.hasCast);
  const [primaryTab, setPrimaryTab] = useState<PrimaryTabId>(initialRef.current.primaryTab);
  const [, setOverviewSubView] = useState<OverviewSubView>(initialRef.current.overviewSubView);
  const [toolSubTab, setToolSubTab] = useState<ToolSubTabId>(initialRef.current.toolSubTab);

  // Server bundle state
  const [bundle, setBundle] = useState<WebFullBundle | null>(null);
  const [bundleLoading, setBundleLoading] = useState<boolean>(false);
  const [bundleError, setBundleError] = useState<string | null>(null);
  const [retrySeed, setRetrySeed] = useState<number>(0);

  // Rectification state
  const [rectification, setRectification] = useState<WebRectificationViewModel | null>(null);
  const [rectAnswers, setRectAnswers] = useState<RectificationAnswerInput[]>([]);
  const [rectLifeEvents, setRectLifeEvents] = useState<RectificationLifeEventAnchor[]>([]);
  const [rectStatusOverride, setRectStatusOverride] = useState<
    'IN_PROGRESS' | 'LOCKED' | 'INVARIANT_INTERSECTION' | 'HOSPITAL_VERIFIED' | null
  >(null);
  const [rectError, setRectError] = useState<string | null>(null);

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
  const [copiedUrlToast, setCopiedUrlToast] = useState(false);
  const [copiedDossierToast, setCopiedDossierToast] = useState(false);
  const [copiedAiPromptToast, setCopiedAiPromptToast] = useState(false);
  const aiPromptToastTimerRef = useRef<number | null>(null);

  const hasRealBirthDate = profile.hasBirthDate !== false;
  const isStandaloneToolView =
    primaryTab === 'cong-cu' && (toolSubTab === 'bazi-liuyao' || toolSubTab === 'chon-ngay');
  const isAgentsRoute = route === 'agents';
  const isLandingRoute = route === 'landing';

  useEffect(() => {
    return () => {
      if (aiPromptToastTimerRef.current !== null) {
        window.clearTimeout(aiPromptToastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    applySacredThemeToDocument(theme, hasUserToggledThemeRef.current);
  }, [theme]);

  useEffect(() => {
    applyReadingPrefsToDocument(readingPrefs, true);
  }, [readingPrefs]);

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
      setTheme('hoang-giay');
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

  // Fetch chart bundle whenever profile has valid birth date (preview or cast)
  const effectiveRectStatus =
    rectStatusOverride ?? (rectification ? rectification.status : null);

  const prevFetchedTargetYearRef = useRef<number>(profile.targetYear);

  useEffect(() => {
    const shouldFetchBundle = hasRealBirthDate || (hasCast && isStandaloneToolView);
    if (!shouldFetchBundle) return;
    const ctrl = new AbortController();
    const isTargetYearStep = prevFetchedTargetYearRef.current !== profile.targetYear;
    prevFetchedTargetYearRef.current = profile.targetYear;
    // Coalesce rapid `<` / `>` year stepper clicks while keeping initial cast instant
    const delayMs = isLandingRoute ? 350 : isTargetYearStep ? 160 : 0;

    const timer = window.setTimeout(() => {
      setBundleLoading(true);
      setBundleError(null);

      fetchChartBundle(
        {
          birthInput: toBirthInputPayload(profile),
          inquiryNowMs,
          ...(customCoinLines ? { customCoinLines } : {}),
          rectAnswers,
          rectStatus: effectiveRectStatus,
        },
        ctrl.signal,
      )
        .then((res) => {
          if (!ctrl.signal.aborted) {
            setBundle(res);
            setBundleLoading(false);
          }
        })
        .catch((err) => {
          if (!ctrl.signal.aborted) {
            setBundleError(err instanceof Error ? err.message : 'Không thể lập lá số lúc này.');
            setBundleLoading(false);
          }
        });
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [
    hasCast,
    isLandingRoute,
    profile,
    inquiryNowMs,
    customCoinLines,
    rectAnswers,
    effectiveRectStatus,
    retrySeed,
    hasRealBirthDate,
    isStandaloneToolView,
  ]);

  // Sync Studio profile & realm state when browser Back/Forward lands on a /vi/east URL
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncFromPopState = () => {
      const resolvedRoute = resolveRoute(
        window.location.pathname,
        window.location.search,
        window.location.hash,
      );
      if (resolvedRoute.route !== 'studio') return;
      const search = window.location.search;
      const hash = window.location.hash;
      if (!search && !hash) return;

      const tabOverride = parseTabOverrideFromUrl(search, hash);
      const tabResolved = parsePrimaryTabAndSubView(search, hash);
      const combinedUrl = search && hash ? `${search}${hash}` : hash || search;
      const parsed = parseProfileFromUrl(combinedUrl);

      if (parsed) {
        const prev = profileRef.current;
        const sameBirth =
          prev.fullName === parsed.profile.fullName &&
          prev.gender === parsed.profile.gender &&
          prev.year === parsed.profile.year &&
          prev.month === parsed.profile.month &&
          prev.day === parsed.profile.day &&
          prev.hour === parsed.profile.hour &&
          prev.minute === parsed.profile.minute &&
          prev.birthLocation === parsed.profile.birthLocation &&
          prev.currentLocation === parsed.profile.currentLocation &&
          prev.activeSilo === parsed.profile.activeSilo &&
          prev.targetYear === parsed.profile.targetYear &&
          prev.calendarMode === parsed.profile.calendarMode &&
          prev.leapMonthPolicy === parsed.profile.leapMonthPolicy &&
          (prev.timeMode ?? 'civil') === (parsed.profile.timeMode ?? 'civil') &&
          prev.hourCertaintyMode === parsed.profile.hourCertaintyMode &&
          prev.lockedShichenBranch === parsed.profile.lockedShichenBranch &&
          prev.hasBirthDate === true;
        if (!sameBirth) {
          setProfile(parsed.profile);
          setRectAnswers([]);
          setRectStatusOverride(null);
          setRectification(null);
          setSelectedBranch(null);
        }
        setHasCast(parsed.step >= 2 || parsed.realm !== 'thien-thoi' || tabOverride !== null);
        setPrimaryTab(tabResolved.primaryTab);
        setOverviewSubView(tabResolved.overviewSubView ?? 'bat-mach');
        setToolSubTab(tabResolved.toolSubTab ?? 'hoi-chuyen-gia');
      } else {
        const isStandaloneTarget =
          tabResolved.primaryTab === 'cong-cu' &&
          (tabResolved.toolSubTab === 'bazi-liuyao' || tabResolved.toolSubTab === 'chon-ngay');
        if (tabOverride || isStandaloneTarget) {
          setHasCast(true);
          setPrimaryTab(tabResolved.primaryTab);
          setOverviewSubView(tabResolved.overviewSubView ?? 'bat-mach');
          setToolSubTab(tabResolved.toolSubTab ?? 'hoi-chuyen-gia');
        }
      }
    };
    window.addEventListener('popstate', syncFromPopState);
    return () => window.removeEventListener('popstate', syncFromPopState);
  }, []);

  // Sync URL hash strictly when inside East Studio (/vi/east) so / and /agents remain untouched
  useEffect(() => {
    if (route !== 'studio' || !hasCast || typeof window === 'undefined') return;
    if (!hasRealBirthDate) {
      if (isStandaloneToolView) {
        const realm = mapPrimaryTabToRealm(primaryTab, toolSubTab);
        window.history.replaceState(
          null,
          '',
          `${EAST_STUDIO_PATH}#step=3&realm=${encodeURIComponent(realm)}`,
        );
      }
      return;
    }
    const nextUrl = serializeProfileToUrl(profile, 3, {
      realm: mapPrimaryTabToRealm(primaryTab, toolSubTab),
    });
    const hashIdx = nextUrl.indexOf('#');
    if (hashIdx >= 0) {
      const nextRelative = `${EAST_STUDIO_PATH}${nextUrl.slice(hashIdx)}`;
      window.history.replaceState(null, '', nextRelative);
    }
  }, [route, hasCast, hasRealBirthDate, isStandaloneToolView, profile, primaryTab, toolSubTab]);

  const handleUpdateProfile = useCallback((patch: Partial<BirthProfileState>) => {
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
      setRectAnswers([]);
      setRectStatusOverride(null);
      setRectification(null);
    }
  }, []);

  const handleSelectPreset = useCallback((presetProfile: BirthProfileState) => {
    setProfile({ ...presetProfile, hasBirthDate: true, hasBirthTime: true });
    setRectAnswers([]);
    setRectStatusOverride(null);
    setRectification(null);
    setSelectedBranch(null);
  }, []);

  const handleResetBlank = useCallback(() => {
    setProfile(createBlankBirthProfile());
    setHasCast(false);
    setBundle(null);
    setRectAnswers([]);
    setRectStatusOverride(null);
    setRectification(null);
    setSelectedBranch(null);
    setPrimaryTab('tong-quan');
    setOverviewSubView('bat-mach');
    setToolSubTab('hoi-chuyen-gia');
  }, []);

  const startRectificationSession = useCallback(
    async (
      targetProfile: BirthProfileState,
      lifeEventsOverride?: readonly RectificationLifeEventAnchor[],
    ) => {
      setRectError(null);
      try {
        const res = await initRectification(
          toBirthInputPayload(targetProfile),
          undefined,
          lifeEventsOverride ?? rectLifeEvents,
        );
        setRectification(res);
        setRectAnswers([]);
        setRectStatusOverride(null);
      } catch (err) {
        setRectError(
          err instanceof Error ? err.message : 'Không thể khởi tạo phiên Khảo giờ sinh.',
        );
      }
    },
    [rectLifeEvents],
  );

  // Auto-init rectification session when landing directly on #step=2 / realm=khao-gio
  const didAutoInitRectRef = useRef(false);
  useEffect(() => {
    if (
      !didAutoInitRectRef.current &&
      hasCast &&
      primaryTab === 'cong-cu' &&
      toolSubTab === 'khao-gio' &&
      !rectification
    ) {
      didAutoInitRectRef.current = true;
      void startRectificationSession(profile);
    }
  }, [hasCast, primaryTab, toolSubTab, rectification, profile, startRectificationSession]);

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
      setOverviewSubView('bat-mach');
      setInspectorTab('tong-quan');
      setIsInspectorFocused(false);
    }
    onNavigatePath(EAST_STUDIO_PATH);
  }, [bundle, onNavigatePath, profile, startRectificationSession]);

  const handleAnswerRectQuestion = useCallback(
    async (questionId: string, optionId: string) => {
      const nextAnswers = [
        ...rectAnswers.filter((a) => a.questionId !== questionId),
        { questionId, optionId },
      ];
      setRectAnswers(nextAnswers);
      setRectError(null);
      try {
        const res = await stepRectification(toBirthInputPayload(profile), nextAnswers, undefined, {
          lifeEvents: rectLifeEvents,
        });
        setRectification(res);
        if (res.status === 'LOCKED') {
          setProfile((prev) => ({
            ...prev,
            lockedShichenBranch: res.topBranchIndex,
          }));
          setRectStatusOverride('LOCKED');
        }
      } catch (err) {
        setRectError(err instanceof Error ? err.message : 'Không thể cập nhật câu trả lời.');
      }
    },
    [profile, rectAnswers, rectLifeEvents],
  );

  const handleLifeEventsChange = useCallback(
    async (nextLifeEvents: RectificationLifeEventAnchor[]) => {
      setRectLifeEvents(nextLifeEvents);
      setRectError(null);
      try {
        const res =
          rectAnswers.length > 0
            ? await stepRectification(toBirthInputPayload(profile), rectAnswers, undefined, {
                lifeEvents: nextLifeEvents,
              })
            : await initRectification(toBirthInputPayload(profile), undefined, nextLifeEvents);
        setRectification(res);
        if (res.status === 'LOCKED') {
          setProfile((prev) => ({
            ...prev,
            lockedShichenBranch: res.topBranchIndex,
          }));
          setRectStatusOverride('LOCKED');
        }
      } catch (err) {
        setRectError(
          err instanceof Error ? err.message : 'Không thể cập nhật mốc biến cố cuộc đời.',
        );
      }
    },
    [profile, rectAnswers],
  );

  const handleHeadToHeadChoice = useCallback(
    async (choice: RectificationHeadToHeadChoice) => {
      setRectError(null);
      try {
        const res = await stepRectification(toBirthInputPayload(profile), rectAnswers, undefined, {
          lifeEvents: rectLifeEvents,
          headToHeadChoice: choice,
        });
        setRectification(res);
        if (res.status === 'LOCKED') {
          setProfile((prev) => ({
            ...prev,
            lockedShichenBranch: res.topBranchIndex,
          }));
          setRectStatusOverride('LOCKED');
        }
      } catch (err) {
        setRectError(
          err instanceof Error ? err.message : 'Không thể cập nhật lựa chọn đối chiếu A/B.',
        );
      }
    },
    [profile, rectAnswers, rectLifeEvents],
  );

  const handleConfirmHospitalHour = useCallback(() => {
    setProfile((prev) => ({ ...prev, hospitalVerifiedHour: true }));
    setRectStatusOverride('HOSPITAL_VERIFIED');
    setPrimaryTab('la-so');
    setOverviewSubView('bat-mach');
    setInspectorTab('tong-quan');
  }, []);

  const handleSelectAndOpenRectificationBranch = useCallback((branchIndex: number) => {
    setProfile((prev) => ({ ...prev, lockedShichenBranch: branchIndex }));
    setRectStatusOverride('LOCKED');
    setPrimaryTab('la-so');
    setOverviewSubView('bat-mach');
    setInspectorTab('tong-quan');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleResetRectification = useCallback(() => {
    setRectAnswers([]);
    setRectStatusOverride(null);
    const nextProfile: BirthProfileState = { ...profile, lockedShichenBranch: null };
    setProfile(nextProfile);
    void startRectificationSession(nextProfile);
  }, [profile, startRectificationSession]);

  const handleInspectPalace = useCallback(
    (branchIndex: number) => {
      setSelectedBranch(branchIndex);
      setPrimaryTab('la-so');
      if (isDesktop && route === 'studio') {
        setInspectorTab('cung');
      } else {
        setPalaceDrawerNonce((n) => n + 1);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [isDesktop, route],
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

  const handleCopyShareUrl = useCallback(async () => {
    const url = serializeProfileToUrl(profile, 3, {
      maskName: shareMaskName,
      realm: mapPrimaryTabToRealm(primaryTab, toolSubTab),
    });
    const ok = await copyTextWithFallback(url);
    if (ok) {
      setCopiedUrlToast(true);
      window.setTimeout(() => setCopiedUrlToast(false), 2200);
    }
  }, [profile, shareMaskName, primaryTab, toolSubTab]);

  const handleCopyTextDossier = useCallback(async () => {
    if (!bundle) return;
    const fallbackRect: WebRectificationViewModel = rectification ?? {
      status: 'HOSPITAL_VERIFIED',
      entropyBits: 0,
      initialEntropyBits: 0,
      askedCount: 0,
      maxQuestions: 0,
      topBranchIndex: bundle.effectiveShichenBranch ?? bundle.temporal.trueSolarTime.shichenBranch,
      topProbabilityPct: 100,
      top1ToTop2Ratio: 99,
      posteriors: [],
      nextQuestion: null,
      answeredHistory: [],
      invariantSummaryVi: null,
    };
    const text = buildPlainTextDossier(profile, bundle, fallbackRect);
    const ok = await copyTextWithFallback(text);
    if (ok) {
      setCopiedDossierToast(true);
      window.setTimeout(() => setCopiedDossierToast(false), 2200);
    }
  }, [bundle, profile, rectification]);

  const handleCopyAiMasterPrompt = useCallback(async () => {
    if (!bundle) return;
    const text = buildAiMasterPromptExport(profile, bundle, { maskIdentity: shareMaskName });
    const ok = await copyTextWithFallback(text);
    if (ok) {
      setCopiedAiPromptToast(true);
      if (aiPromptToastTimerRef.current !== null) {
        window.clearTimeout(aiPromptToastTimerRef.current);
      }
      aiPromptToastTimerRef.current = window.setTimeout(() => {
        setCopiedAiPromptToast(false);
        aiPromptToastTimerRef.current = null;
      }, 2400);
    }
  }, [bundle, profile, shareMaskName]);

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

  useEffect(() => {
    void import('../components/BaziLiuyaoPanel')
      .then((m) => m.preloadLiuyaoJournal())
      .catch(() => {
        // Ignore transient preload errors
      });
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
        setInspectorTab('tong-quan');
        setIsInspectorFocused(false);
      }
      onNavigatePath(EAST_STUDIO_PATH);
    },
    [onNavigatePath, startRectificationSession],
  );

  const activeStudioView: StudioWorkspaceView =
    route === 'agents'
      ? 'agents'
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
    : primaryTab === 'tong-quan'
      ? 'luan-giai'
      : primaryTab === 'cong-cu'
        ? 'cong-cu'
        : 'la-so';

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
      if (view === 'la-so') {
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
      if (tab === 'la-so') {
        setPrimaryTab('la-so');
      } else if (tab === 'luan-giai') {
        setPrimaryTab('tong-quan');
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

  const feedbackChartContext: FeedbackChartContext | null =
    hasCast && bundle && hasRealBirthDate
      ? {
          birthDate: `${profile.year}-${String(profile.month).padStart(2, '0')}-${String(profile.day).padStart(2, '0')}`,
          birthTime: `${String(profile.hour).padStart(2, '0')}:${String(profile.minute).padStart(2, '0')}`,
          timeMode: profile.timeMode ?? 'civil',
          civilShichenVi: bundle.temporal.civilTime?.shichenBranchVi,
          trueSolarTime: bundle.temporal.trueSolarTime.formattedTime,
          trueSolarShichenVi: bundle.temporal.trueSolarTime.shichenBranchVi,
          birthLocation: profile.birthLocation || bundle.temporal.location.canonicalName,
          activeSilo: profile.activeSilo,
          calendarMode: profile.calendarMode,
          leapMonthPolicy: profile.leapMonthPolicy,
          chartSha256: bundle.chartSha256,
          effectiveShichenBranch: bundle.effectiveShichenBranch ?? null,
        }
      : null;

  const studioBody = (
    <div className="mx-auto w-full max-w-[1600px] px-3 py-2 sm:px-4 sm:py-2">
      {showStudioOnboarding && (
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
      )}

      {!showStudioOnboarding && (
        <>
          {primaryTab === 'cong-cu' && hasRealBirthDate && (
            <div className="vm-profile-bar">
              <div className="vm-profile-bar-info">
                <div className="vm-profile-bar-name">
                  <User size={16} aria-hidden="true" />
                  <span>{profile.fullName.trim() || 'Lá Số Cá Nhân'}</span>
                  <span className="vm-badge" style={{ fontSize: '0.75rem' }}>
                    {profile.gender === 'male' ? 'Nam' : 'Nữ'}
                  </span>
                  {bundle && hasRealBirthDate && !isInvariantBundle && (
                    <span className="vm-badge vm-badge-gold" style={{ fontSize: '0.75rem' }}>
                      {bundle.activeSheet.cucNameVi}
                    </span>
                  )}
                </div>
                <div className="vm-profile-bar-meta">
                  {pad2(profile.day)}/{pad2(profile.month)}/{profile.year} ·{' '}
                  {profile.hourCertaintyMode === 'EXACT_TIME'
                    ? `${pad2(profile.hour)}:${pad2(profile.minute)}`
                    : profile.hourCertaintyMode === 'TIME_WINDOW'
                      ? 'Khoảng giờ'
                      : 'Chưa rõ giờ'}{' '}
                  · {profile.birthLocation || 'Hà Nội'} · Xem năm {profile.targetYear}
                </div>
              </div>

              <div className="vm-profile-bar-actions">
                <button
                  type="button"
                  className="vm-btn vm-btn-sm"
                  style={{ minHeight: '44px', minWidth: '44px' }}
                  onClick={() => setProfileDialogMode('edit')}
                >
                  <Edit3 size={14} aria-hidden="true" />
                  <span>Sửa</span>
                </button>
                <button
                  type="button"
                  className="vm-btn vm-btn-sm"
                  style={{ minHeight: '44px', minWidth: '44px' }}
                  onClick={() => setProfileDialogMode('new')}
                >
                  <PlusCircle size={14} aria-hidden="true" />
                  <span>Mới</span>
                </button>
              </div>
            </div>
          )}

          {primaryTab !== 'cong-cu' && bundleLoading && !bundle && (
            <div className="vm-reading-column vm-print-hide">
              <div className="vm-parchment-sheet" style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                <p className="vm-kicker-label">ĐANG AN SAO &amp; TỔNG HỢP LUẬN GIẢI</p>
                <p className="vm-reading-prose" style={{ margin: '0.5rem auto', textAlign: 'center' }}>
                  Đang hiệu chỉnh Giờ Mặt Trời thật, an 109 sao, đối chiếu 3 năm qua và tổng hợp 6 chương chuyên gia...
                </p>
              </div>
            </div>
          )}

          {primaryTab !== 'cong-cu' && bundleError && (
            <div className="vm-reading-column vm-print-hide">
              <div className="vm-expert-card vm-expert-card-accent" role="alert">
                <h3 className="vm-expert-h3">Không thể tải dữ liệu lá số</h3>
                <p className="vm-reading-prose">{bundleError}</p>
                <button
                  type="button"
                  className="vm-btn vm-btn-primary"
                  style={{ minHeight: '44px' }}
                  onClick={() => setRetrySeed((n) => n + 1)}
                >
                  Thử lại
                </button>
              </div>
            </div>
          )}

          {primaryTab === 'cong-cu' && (
            <div className={hasRealBirthDate ? 'vm-screen-workspace' : undefined}>
              <ExtendedToolsTab
                initialSubTab={toolSubTab}
                activeSubTab={toolSubTab}
                onChangeSubTab={handleSelectToolSubTab}
                profile={profile}
                bundle={bundle}
                bundleLoading={bundleLoading}
                bundleError={bundleError}
                onRetryBundle={() => setRetrySeed((n) => n + 1)}
                rectification={rectification}
                rectError={rectError}
                onRetryRectification={() => {
                  void startRectificationSession(profile);
                  setRetrySeed((n) => n + 1);
                }}
                userAge={userAge}
                castMode={castMode}
                onCastMaiHoa={handleCastMaiHoa}
                onCastThreeCoins={handleCastThreeCoins}
                onReplayLiuyaoLines={handleReplayLiuyaoLines}
                onAnswerQuestion={(qid, oid) => void handleAnswerRectQuestion(qid, oid)}
                rectLifeEvents={rectLifeEvents}
                onLifeEventsChange={(events) => void handleLifeEventsChange(events)}
                onHeadToHeadChoice={(choice) => void handleHeadToHeadChoice(choice)}
                onConfirmHospitalHour={handleConfirmHospitalHour}
                onManualLockBranch={handleSelectAndOpenRectificationBranch}
                onResetRectification={handleResetRectification}
                onProceedToReading={() => {
                  setPrimaryTab('la-so');
                  setInspectorTab('tong-quan');
                  setOverviewSubView('bat-mach');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onStartRectificationFromUnknown={() => void startRectificationSession(profile)}
                onOpenHopBan={() => setIsHopBanOpen(true)}
                onOpenSavedProfiles={() => setIsSavedOpen(true)}
                onOpenPoster={() => setIsPosterOpen(true)}
                onOpenShare={() => setShareOpen((v) => !v)}
                onOpenCalibration={() => setProfileDialogMode('edit')}
                savedCount={savedProfiles.length}
                rectAnswers={rectAnswers}
                rectStatus={effectiveRectStatus}
                onInspectPalace={handleInspectPalace}
                shareOpen={shareOpen}
                shareMaskName={shareMaskName}
                copiedUrlToast={copiedUrlToast}
                copiedAiPromptToast={copiedAiPromptToast}
                onToggleShareMask={setShareMaskName}
                onCopyShareUrl={() => void handleCopyShareUrl()}
                onCopyAiPrompt={() => void handleCopyAiMasterPrompt()}
              />
            </div>
          )}

          {bundle && hasRealBirthDate && (
            <>
              {primaryTab !== 'cong-cu' && (
                <div className={hasRealBirthDate ? 'vm-screen-workspace' : undefined}>
                  {isDesktop ? (
                    isInspectorFocused ? (
                      <Suspense
                        fallback={
                          <div className="vm-expert-card">Đang mở ngăn Luận Giải tập trung...</div>
                        }
                      >
                        <LiveReadingInspector
                          profile={profile}
                          bundle={bundle}
                          selectedBranch={selectedBranch}
                          activeTab={inspectorTab}
                          isFocused={true}
                          showFocusToggle={true}
                          readingMode={readingPrefs.mode}
                          onChangeReadingMode={handleChangeReadingMode}
                          onOpenGlossary={handleOpenGlossary}
                          rectAnswers={rectAnswers}
                          rectStatus={effectiveRectStatus}
                          copiedDossierToast={copiedDossierToast}
                          onChangeTab={setInspectorTab}
                          onToggleFocus={() => setIsInspectorFocused(false)}
                          onSelectBranch={(b) => {
                            setSelectedBranch(b);
                            setInspectorTab('cung');
                          }}
                          onCopyDossier={() => void handleCopyTextDossier()}
                          onGoToRectification={handleGoToRectification}
                          onOpenXRay={() => setIsXRayOpen(true)}
                          onChangeTargetYear={handleChangeTargetYear}
                        />
                      </Suspense>
                    ) : (
                      <div
                        ref={splitContainerRef}
                        data-testid="studio-split-workspace"
                        className={
                          workspacePrefs.inspectorOpen
                            ? 'flex flex-col lg:flex-row lg:items-start gap-3 lg:gap-1 w-full'
                            : 'mx-auto w-full max-w-[1140px]'
                        }
                      >
                        <div className="min-w-0 flex-1">
                          {workspacePrefs.toolbarMode === 'hidden' && (
                            <div className="vm-print-hide mb-2 flex justify-end gap-1.5">
                              <button
                                type="button"
                                data-testid="studio-restore-toolbar-btn"
                                onClick={() =>
                                  setWorkspacePrefs((prev) => ({ ...prev, toolbarMode: 'full' }))
                                }
                                className="vm-glass-chrome inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold text-[var(--ink-deep)] cursor-pointer"
                              >
                                <span>Hiện thanh công cụ</span>
                              </button>
                            </div>
                          )}
                          {isInvariantBundle ? (
                            <section className="vm-expert-card vm-expert-card-gold">
                              <p className="vm-kicker-label">CHẾ ĐỘ BẢO TOÀN · CHƯA KHÓA GIỜ SINH</p>
                              <h2 className="vm-expert-h2">
                                Chưa hiển thị bản đồ 12 cung khi giờ sinh chưa được xác nhận
                              </h2>
                              <p className="vm-reading-prose">
                                Vì lá số Tử Vi thay đổi hoàn toàn theo khung giờ 2 tiếng (12 canh giờ), hệ thống không đoán bừa bản đồ 12 cung khi chưa khóa giờ sinh. Hãy hoàn tất bài Khảo Giờ Sinh (chỉ 2–3 phút) để mở chính xác Lá Số 12 Cung.
                              </p>
                              <button
                                type="button"
                                className="vm-btn vm-btn-primary"
                                style={{ minHeight: '46px' }}
                                onClick={handleGoToRectification}
                              >
                                <Compass size={17} aria-hidden="true" />
                                <span>Bắt đầu Khảo Giờ Sinh</span>
                              </button>
                            </section>
                          ) : (
                            <Suspense
                              fallback={<div className="vm-expert-card">Đang mở bản đồ 12 cung...</div>}
                            >
                              {bundle.temporal.civilTime?.isDivergentFromSolar && (
                                <div
                                  role="status"
                                  data-testid="chart-civil-solar-banner"
                                  className="vm-print-hide mb-2 flex items-center justify-between gap-2 rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)]/60 px-2.5 py-1.5 text-[11.5px] text-[var(--ink-secondary)]"
                                >
                                  <span className="truncate">
                                    Đồng hồ:{' '}
                                    <strong className="text-[var(--ink-deep)]">
                                      giờ {bundle.temporal.civilTime.shichenBranchVi}
                                    </strong>{' '}
                                    ({String(profile.hour).padStart(2, '0')}:{String(profile.minute).padStart(2, '0')}) · Mặt Trời thật:{' '}
                                    <strong className="text-[var(--ink-deep)]">
                                      giờ {bundle.temporal.trueSolarTime.shichenBranchVi}
                                    </strong>{' '}
                                    ({bundle.temporal.trueSolarTime.formattedTime}) · Đang xem:{' '}
                                    <strong className="text-[var(--ink-deep)]">
                                      {(profile.timeMode ?? 'civil') === 'true-solar' ? 'Mặt Trời thật' : 'Đồng Hồ'}
                                    </strong>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setProfile((prev) => ({
                                        ...prev,
                                        timeMode: (prev.timeMode ?? 'civil') === 'true-solar' ? 'civil' : 'true-solar',
                                        lockedShichenBranch: null,
                                      }))
                                    }
                                    className="inline-flex min-h-[28px] shrink-0 items-center rounded-sm border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2 text-[11px] font-semibold text-[var(--vermilion-ink)] hover:bg-[var(--bg-elevated)] cursor-pointer whitespace-nowrap"
                                  >
                                    {(profile.timeMode ?? 'civil') === 'true-solar'
                                      ? `Đổi sang giờ ${bundle.temporal.civilTime.shichenBranchVi}`
                                      : `Thử giờ ${bundle.temporal.trueSolarTime.shichenBranchVi}`}
                                  </button>
                                </div>
                              )}
                              <PalaceEditorialSheet
                                profileName={profile.fullName}
                                gender={profile.gender}
                                sheet={bundle.activeSheet}
                                temporal={bundle.temporal}
                                provenanceChips={bundle.allProvenanceChips}
                                consensusMode={bundle.consensusMode}
                                hasSihuaFork={bundle.hasSihuaFork}
                                forkedStars={bundle.forkedStars}
                                activeSilo={profile.activeSilo}
                                targetYear={profile.targetYear}
                                selectedBranch={selectedBranch}
                                openDrawerNonce={palaceDrawerNonce}
                                chartSha256={bundle.chartSha256}
                                showDualDiff={showDualDiff}
                                palaceScores={bundle.expertReport?.palaceScores}
                                studioMode={true}
                                hideInternalDrawer={true}
                                useVaulDrawerOnMobile={false}
                                toolbarMode={workspacePrefs.toolbarMode}
                                inspectorOpen={workspacePrefs.inspectorOpen}
                                defaultShowDaiVanScrubber={workspacePrefs.showDaiVanBar}
                                onToggleInspector={() =>
                                  setWorkspacePrefs((prev) => ({
                                    ...prev,
                                    inspectorOpen: !prev.inspectorOpen,
                                  }))
                                }
                                onToggleSilo={handleToggleSilo}
                                onToggleDualDiff={() => setShowDualDiff((v) => !v)}
                                onChangeTargetYear={handleChangeTargetYear}
                                onSelectBranch={(b) => {
                                  setSelectedBranch(b);
                                  setInspectorTab('cung');
                                }}
                                onPrint={() => window.print()}
                                onOpenPoster={() => setIsPosterOpen(true)}
                                onOpenShare={() => setShareOpen(true)}
                                onOpenXRay={() => setIsXRayOpen(true)}
                                shareOpen={shareOpen}
                                shareMaskName={shareMaskName}
                                copiedUrlToast={copiedUrlToast}
                                copiedAiPromptToast={copiedAiPromptToast}
                                onToggleShareMask={setShareMaskName}
                                onCopyShareUrl={() => void handleCopyShareUrl()}
                                onCopyAiPrompt={() => void handleCopyAiMasterPrompt()}
                                onEditProfile={() => setProfileDialogMode('edit')}
                              />
                              <InlineStarRatingBar
                                className="mt-3"
                                chartContext={feedbackChartContext}
                              />
                            </Suspense>
                          )}
                        </div>

                        {workspacePrefs.inspectorOpen ? (
                          <>
                            <div
                              role="separator"
                              tabIndex={0}
                              aria-orientation="vertical"
                              aria-label="Kéo để thay đổi độ rộng ngăn Luận Giải"
                              aria-valuemin={22}
                              aria-valuemax={48}
                              aria-valuenow={workspacePrefs.inspectorWidthPct}
                              data-testid="studio-split-resizer"
                              onPointerDown={(e) => {
                                e.preventDefault();
                                setIsDraggingSplit(true);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'ArrowLeft') {
                                  e.preventDefault();
                                  setWorkspacePrefs((prev) => ({
                                    ...prev,
                                    inspectorWidthPct: clampInspectorWidthPct(
                                      prev.inspectorWidthPct + 2,
                                    ),
                                  }));
                                } else if (e.key === 'ArrowRight') {
                                  e.preventDefault();
                                  setWorkspacePrefs((prev) => ({
                                    ...prev,
                                    inspectorWidthPct: clampInspectorWidthPct(
                                      prev.inspectorWidthPct - 2,
                                    ),
                                  }));
                                }
                              }}
                              className="hidden lg:flex w-2.5 shrink-0 self-stretch min-h-[240px] cursor-col-resize items-center justify-center group select-none"
                              title="Kéo để chỉnh độ rộng lá số & ngăn luận giải"
                            >
                              <span
                                className={`h-16 w-1 rounded-full transition-colors ${
                                  isDraggingSplit
                                    ? 'bg-[var(--vermilion-anchor)]'
                                    : 'bg-[var(--border-strong)] group-hover:bg-[var(--vermilion-anchor)]'
                                }`}
                              />
                            </div>

                            <div
                              className="min-w-0 w-full lg:shrink-0"
                              style={
                                isDesktop
                                  ? {
                                      width: `${workspacePrefs.inspectorWidthPct}%`,
                                      minWidth: '320px',
                                    }
                                  : undefined
                              }
                            >
                              <Suspense
                                fallback={
                                  <div className="vm-expert-card">Đang mở ngăn Luận Giải...</div>
                                }
                              >
                                <LiveReadingInspector
                                  profile={profile}
                                  bundle={bundle}
                                  selectedBranch={selectedBranch}
                                  activeTab={inspectorTab}
                                  isFocused={false}
                                  showFocusToggle={true}
                                  readingMode={readingPrefs.mode}
                                  onChangeReadingMode={handleChangeReadingMode}
                                  onOpenGlossary={handleOpenGlossary}
                                  rectAnswers={rectAnswers}
                                  rectStatus={effectiveRectStatus}
                                  copiedDossierToast={copiedDossierToast}
                                  onChangeTab={setInspectorTab}
                                  onToggleFocus={() => setIsInspectorFocused(true)}
                                  onSelectBranch={(b) => {
                                    setSelectedBranch(b);
                                    setInspectorTab('cung');
                                  }}
                                  onCopyDossier={() => void handleCopyTextDossier()}
                                  onGoToRectification={handleGoToRectification}
                                  onOpenXRay={() => setIsXRayOpen(true)}
                                  onChangeTargetYear={handleChangeTargetYear}
                                />
                              </Suspense>
                            </div>
                          </>
                        ) : (
                          <button
                            type="button"
                            data-testid="studio-open-inspector-btn"
                            onClick={() =>
                              setWorkspacePrefs((prev) => ({ ...prev, inspectorOpen: true }))
                            }
                            className="vm-glass-chrome vm-print-hide fixed bottom-5 right-5 z-50 inline-flex h-11 items-center gap-2 rounded-full border px-4 text-xs font-semibold text-[var(--ink-deep)] hover:text-[var(--vermilion-ink)] cursor-pointer"
                          >
                            <span>Mở ngăn Luận Giải</span>
                          </button>
                        )}
                      </div>
                    )
                  ) : primaryTab === 'tong-quan' ? (
                    <Suspense
                      fallback={<div className="vm-expert-card">Đang mở ngăn Luận Giải...</div>}
                    >
                      <LiveReadingInspector
                        profile={profile}
                        bundle={bundle}
                        selectedBranch={selectedBranch}
                        activeTab={inspectorTab}
                        isFocused={false}
                        showFocusToggle={false}
                        readingMode={readingPrefs.mode}
                        onChangeReadingMode={handleChangeReadingMode}
                        onOpenGlossary={handleOpenGlossary}
                        rectAnswers={rectAnswers}
                        rectStatus={effectiveRectStatus}
                        copiedDossierToast={copiedDossierToast}
                        onChangeTab={setInspectorTab}
                        onToggleFocus={() => {}}
                        onSelectBranch={(b) => {
                          setSelectedBranch(b);
                          setInspectorTab('cung');
                        }}
                        onCopyDossier={() => void handleCopyTextDossier()}
                        onGoToRectification={handleGoToRectification}
                        onOpenXRay={() => setIsXRayOpen(true)}
                        onChangeTargetYear={handleChangeTargetYear}
                      />
                    </Suspense>
                  ) : isInvariantBundle ? (
                    <div className="vm-reading-column">
                      <section className="vm-expert-card vm-expert-card-gold">
                        <p className="vm-kicker-label">CHẾ ĐỘ BẢO TOÀN · CHƯA KHÓA GIỜ SINH</p>
                        <h2 className="vm-expert-h2">
                          Chưa hiển thị bản đồ 12 cung khi giờ sinh chưa được xác nhận
                        </h2>
                        <p className="vm-reading-prose">
                          Vì lá số Tử Vi thay đổi hoàn toàn theo khung giờ 2 tiếng (12 canh giờ), hệ thống không đoán bừa bản đồ 12 cung khi chưa khóa giờ sinh. Hãy hoàn tất bài Khảo Giờ Sinh (chỉ 2–3 phút) để mở chính xác Lá Số 12 Cung.
                        </p>
                        <button
                          type="button"
                          className="vm-btn vm-btn-primary"
                          style={{ minHeight: '46px' }}
                          onClick={handleGoToRectification}
                        >
                          <Compass size={17} aria-hidden="true" />
                          <span>Bắt đầu Khảo Giờ Sinh</span>
                        </button>
                      </section>
                    </div>
                  ) : (
                    <Suspense
                      fallback={<div className="vm-expert-card">Đang mở bản đồ 12 cung...</div>}
                    >
                      {bundle.temporal.civilTime?.isDivergentFromSolar && (
                        <div
                          role="status"
                          data-testid="chart-civil-solar-banner"
                          className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs text-[var(--ink-deep)]"
                        >
                          <span className="leading-relaxed">
                            Giờ đồng hồ là <strong>giờ {bundle.temporal.civilTime.shichenBranchVi}</strong> ({String(profile.hour).padStart(2, '0')}:{String(profile.minute).padStart(2, '0')}), còn Giờ Mặt Trời thật là{' '}
                            <strong>giờ {bundle.temporal.trueSolarTime.shichenBranchVi}</strong> ({bundle.temporal.trueSolarTime.formattedTime}). Đang hiển thị theo{' '}
                            <strong>{(profile.timeMode ?? 'civil') === 'true-solar' ? 'Giờ Mặt Trời thật' : 'Giờ Đồng Hồ (UTC+7)'}</strong>.
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setProfile((prev) => ({
                                ...prev,
                                timeMode: (prev.timeMode ?? 'civil') === 'true-solar' ? 'civil' : 'true-solar',
                                lockedShichenBranch: null,
                              }))
                            }
                            className="inline-flex min-h-[36px] shrink-0 items-center rounded-sm border border-[var(--vermilion-anchor)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--vermilion-ink)] hover:bg-[var(--bg-recessed)] cursor-pointer"
                          >
                            {(profile.timeMode ?? 'civil') === 'true-solar'
                              ? `Xem theo giờ ${bundle.temporal.civilTime.shichenBranchVi} (Đồng hồ)`
                              : `Thử giờ ${bundle.temporal.trueSolarTime.shichenBranchVi} (Mặt Trời thật)`}
                          </button>
                        </div>
                      )}
                      <PalaceEditorialSheet
                        profileName={profile.fullName}
                        gender={profile.gender}
                        sheet={bundle.activeSheet}
                        temporal={bundle.temporal}
                        provenanceChips={bundle.allProvenanceChips}
                        consensusMode={bundle.consensusMode}
                        hasSihuaFork={bundle.hasSihuaFork}
                        forkedStars={bundle.forkedStars}
                        activeSilo={profile.activeSilo}
                        targetYear={profile.targetYear}
                        selectedBranch={selectedBranch}
                        openDrawerNonce={palaceDrawerNonce}
                        chartSha256={bundle.chartSha256}
                        showDualDiff={showDualDiff}
                        palaceScores={bundle.expertReport?.palaceScores}
                        studioMode={true}
                        hideInternalDrawer={true}
                        useVaulDrawerOnMobile={true}
                        onToggleSilo={handleToggleSilo}
                        onToggleDualDiff={() => setShowDualDiff((v) => !v)}
                        onChangeTargetYear={handleChangeTargetYear}
                        onSelectBranch={(b) => setSelectedBranch(b)}
                        onPrint={() => window.print()}
                        onOpenPoster={() => setIsPosterOpen(true)}
                        onOpenShare={() => setShareOpen((v) => !v)}
                        onOpenXRay={() => setIsXRayOpen(true)}
                        shareOpen={shareOpen}
                        shareMaskName={shareMaskName}
                        copiedUrlToast={copiedUrlToast}
                        copiedAiPromptToast={copiedAiPromptToast}
                        onToggleShareMask={setShareMaskName}
                        onCopyShareUrl={() => void handleCopyShareUrl()}
                        onCopyAiPrompt={() => void handleCopyAiMasterPrompt()}
                        onEditProfile={() => setProfileDialogMode('edit')}
                      />
                      <InlineStarRatingBar
                        className="mt-4"
                        chartContext={feedbackChartContext}
                      />
                    </Suspense>
                  )}
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  );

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
            onOpenSavedModal={() => setIsSavedOpen(true)}
            onLoadSavedProfile={(loaded) => {
              setProfile({ ...loaded, hasBirthDate: true, hasBirthTime: true });
              setHasCast(true);
              setPrimaryTab('la-so');
              setInspectorTab('tong-quan');
              setIsInspectorFocused(false);
            }}
          >
            {studioBody}
          </StudioShell>
        ) : (
          <div className="vm-app-shell">
            {/* Clean Sticky Header — East VI Landing / Agents with compact World Switcher */}
            <header className="vm-clean-header">
              <div className="vm-clean-header-inner">
                <a
                  href="/"
                  className="vm-brand"
                  style={{ textDecoration: 'none', minHeight: '44px' }}
                  onClick={(e) => {
                    e.preventDefault();
                    if (isAgentsRoute) {
                      navigateHome();
                    } else {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                >
                  <span
                    className="vm-topic-seal"
                    lang="zh-Hant"
                    style={{ width: '30px', height: '30px', fontSize: '0.95rem' }}
                  >
                    命
                  </span>
                  <span className="vm-brand-title" style={{ fontSize: '1.1rem', whiteSpace: 'nowrap' }}>
                    VẬN MỆNH
                  </span>
                  <span className="vm-expert-tab-free vm-header-desktop-only" style={{ whiteSpace: 'nowrap' }}>
                    Miễn phí 100%
                  </span>
                </a>

                <div className="vm-clean-header-actions">
                  <WorldSwitcher
                    activeWorld="east"
                    onSelectEast={navigateHome}
                    onSelectWest={onOpenWest}
                    compact
                  />

                  <SacredAudioPopover
                    audioPlaying={audioPlaying}
                    onToggleAudio={handleToggleAudio}
                    userElement={audioUserElement}
                    triggerVariant="header"
                    side="bottom"
                    align="end"
                  />

                  <ReadingPrefsPopover
                    prefs={readingPrefs}
                    onChange={setReadingPrefs}
                    side="bottom"
                    align="end"
                    className="vm-btn vm-btn-sm vm-header-action-btn"
                  />

                  <button
                    type="button"
                    data-testid="global-theme-toggle"
                    className="vm-btn vm-btn-sm vm-header-action-btn"
                    style={{ minWidth: '44px', minHeight: '44px', flexShrink: 0 }}
                    aria-pressed={theme === 'son-mai'}
                    aria-label={
                      theme === 'hoang-giay'
                        ? 'Chuyển sang giao diện tối (Sơn Mài)'
                        : 'Chuyển sang giao diện giấy sáng (Hoàng Giấy)'
                    }
                    onClick={handleToggleTheme}
                  >
                    {theme === 'hoang-giay' ? <Moon size={16} aria-hidden="true" /> : <Sun size={16} aria-hidden="true" />}
                  </button>

                  <button
                    type="button"
                    className="vm-btn vm-btn-sm vm-header-action-btn"
                    style={{ minWidth: '44px', minHeight: '44px', whiteSpace: 'nowrap', flexShrink: 0 }}
                    aria-label={`Hồ sơ đã lưu (${savedProfiles.length})`}
                    onClick={() => {
                      sacredAudio.playWoodblockTap();
                      setIsSavedOpen(true);
                    }}
                  >
                    <FolderHeart size={16} aria-hidden="true" />
                    <span className="vm-header-desktop-only">Đã lưu</span>
                    <span>({savedProfiles.length})</span>
                  </button>

                  {hasCast && bundle && !isAgentsRoute && (
                    <button
                      type="button"
                      className="vm-btn vm-btn-sm vm-header-desktop-only"
                      style={{ minWidth: '44px', minHeight: '44px', whiteSpace: 'nowrap', flexShrink: 0 }}
                      aria-label="Hợp bàn 2 lá số"
                      onClick={() => {
                        sacredAudio.playWoodblockTap();
                        setIsHopBanOpen(true);
                      }}
                    >
                      <HeartHandshake size={16} aria-hidden="true" />
                      <span>Hợp bàn</span>
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid="header-methodology-btn"
                    className="vm-btn vm-btn-sm vm-header-action-btn vm-header-desktop-only"
                    style={{ minWidth: '44px', minHeight: '44px', whiteSpace: 'nowrap', flexShrink: 0 }}
                    aria-label="Phương pháp luận & Kiểm chứng Học thuật"
                    onClick={() => {
                      sacredAudio.playWoodblockTap();
                      setIsMethodologyOpen(true);
                    }}
                  >
                    <BookOpenCheck size={16} aria-hidden="true" />
                    <span className="vm-header-desktop-only">Phương pháp luận</span>
                  </button>

                  <a
                    href="/agents"
                    data-testid="header-agents-link"
                    className={`vm-btn vm-btn-sm vm-header-action-btn vm-header-desktop-only ${isAgentsRoute ? 'vm-btn-ink' : ''}`}
                    style={{ minWidth: '44px', minHeight: '44px', whiteSpace: 'nowrap', flexShrink: 0, textDecoration: 'none' }}
                    aria-label="Hướng dẫn cho AI Agents và MCP"
                    aria-current={isAgentsRoute ? 'page' : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      if (isAgentsRoute) {
                        navigateHome();
                      } else {
                        openAgentsPage();
                      }
                    }}
                  >
                    <Bot size={16} aria-hidden="true" />
                    <span className="vm-header-desktop-only">AI Agents</span>
                  </a>

                  <a
                    href="https://github.com/sovana-lab"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="header-github-link"
                    className="vm-btn vm-btn-sm vm-header-action-btn vm-header-desktop-only"
                    style={{ minWidth: '44px', minHeight: '44px', flexShrink: 0, textDecoration: 'none' }}
                    aria-label="Sovana Lab trên GitHub"
                    title="Sovana Lab trên GitHub (AGPL-3.0)"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
                    </svg>
                  </a>
                </div>
              </div>
            </header>

            <main className="vm-main-container" id="top">
              {isAgentsRoute ? (
                <Suspense
                  fallback={
                    <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--ink-muted)' }}>
                      Đang tải hướng dẫn AI Agents…
                    </div>
                  }
                >
                  <AgentsGuidePage onBack={navigateHome} />
                </Suspense>
              ) : (
                <LandingPage
                  profile={profile}
                  temporal={hasRealBirthDate ? (bundle?.temporal ?? null) : null}
                  isLunarDivergentVnCn={hasRealBirthDate && isLunarDivergentVnCn}
                  hasCast={hasCast && hasRealBirthDate}
                  onCloseTray={
                    hasCast && hasRealBirthDate ? () => openStudioPage(false) : undefined
                  }
                  onUpdateProfile={handleUpdateProfile}
                  onSelectPreset={handleSelectPreset}
                  onResetBlank={handleResetBlank}
                  onProceedStep2={handleProceedStep2}
                  onSkipToStep3={handleSkipToStep3}
                  onOpenStudio={openStudioPage}
                  onOpenGieoQue={() => {
                    sacredAudio.playWoodblockTap();
                    setHasCast(true);
                    setToolSubTab('bazi-liuyao');
                    setPrimaryTab('cong-cu');
                    onNavigatePath(EAST_STUDIO_PATH);
                  }}
                  onOpenAgents={openAgentsPage}
                />
              )}

              {/* Grounded Footer */}
              <footer
                className="vm-footer"
                style={{
                  marginTop: '2.5rem',
                  paddingTop: '1rem',
                  borderTop: '1px solid var(--border-fine)',
                  textAlign: 'center',
                  fontSize: '0.84rem',
                  color: 'var(--ink-muted)',
                  lineHeight: 1.6,
                }}
              >
                <div>
                  <strong>VẬN MỆNH™</strong> · Miễn phí 100% · Mã nguồn mở AGPL-3.0 · Tác giả:{' '}
                  <strong>Nguyễn Thanh Thế</strong> (Sovana Lab™) · Không lưu dữ liệu cá nhân.
                </div>
                <div className="font-classical" style={{ marginTop: '0.25rem', color: 'var(--ink-secondary)' }}>
                  Biết mệnh để tu tâm · Hiểu thời để giữ mình
                </div>
                <div style={{ marginTop: '0.25rem' }}>
                  <Compass size={13} style={{ verticalAlign: 'middle', marginRight: '0.25rem' }} aria-hidden="true" />
                  Lịch thiên văn chuẩn mực · Giờ Mặt Trời thật · Tử Vi Nam Phái · Toàn Thư · Tứ Trụ Bát Tự · Chu Dịch Lục Hào
                </div>
                <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <button
                    type="button"
                    data-testid="footer-methodology-btn"
                    className="vm-btn vm-btn-sm"
                    style={{ minHeight: '44px' }}
                    onClick={() => {
                      sacredAudio.playWoodblockTap();
                      setIsMethodologyOpen(true);
                    }}
                  >
                    <BookOpenCheck size={14} aria-hidden="true" />
                    <span>Phương pháp luận &amp; Kiểm chứng</span>
                  </button>
                  <a
                    href="/agents"
                    className="vm-btn vm-btn-sm"
                    style={{ minHeight: '44px', textDecoration: 'none' }}
                    onClick={(e) => {
                      e.preventDefault();
                      openAgentsPage();
                    }}
                  >
                    <Bot size={14} aria-hidden="true" />
                    <span>Hướng dẫn AI Agents (/agents)</span>
                  </a>
                  <a
                    href="/skill.md"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="vm-btn vm-btn-sm"
                    style={{ minHeight: '44px', textDecoration: 'none' }}
                  >
                    <span>API cho AI Agents (/skill.md)</span>
                  </a>
                  <a
                    href="https://github.com/sovana-lab/sovana"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="vm-btn vm-btn-sm"
                    style={{ minHeight: '44px', textDecoration: 'none' }}
                  >
                    <span>GitHub: sovana</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => openFeedbackModal()}
                    data-testid="footer-feedback-link"
                    className="vm-btn vm-btn-sm"
                    style={{ minHeight: '44px' }}
                  >
                    <span>Góp ý / Báo lỗi</span>
                  </button>
                </div>
              </footer>
            </main>
          </div>
        )}

        {route === 'studio' && hasCast && bundle && hasRealBirthDate && (
          <PrintFullDossier profile={profile} bundle={bundle} />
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
              onLoadProfile={(loaded) => {
                setProfile({ ...loaded, hasBirthDate: true, hasBirthTime: true });
                setHasCast(true);
                setIsSavedOpen(false);
                setPrimaryTab('la-so');
                setInspectorTab('tong-quan');
                setOverviewSubView('bat-mach');
                setIsInspectorFocused(false);
                onNavigatePath(EAST_STUDIO_PATH);
              }}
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
              onCopyShareUrl={() => void handleCopyShareUrl()}
              onCopyTextDossier={() => void handleCopyTextDossier()}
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
              onCommitProfile={handleCommitProfileDialog}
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
        <FeedbackWidget chartContext={feedbackChartContext} />
      </MotionConfig>
    </LazyMotion>
  );
}

export default EastApp;
