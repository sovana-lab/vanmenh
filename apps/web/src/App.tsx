import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import {
  ArrowUp,
  BookOpen,
  Bot,
  Check,
  Compass,
  Edit3,
  FolderHeart,
  Grid2X2,
  HeartHandshake,
  Moon,
  PlusCircle,
  Sparkles,
  Sun,
  User,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import {
  fetchChartBundle,
  initRectification,
  stepRectification,
  toBirthInputPayload,
  type RectificationAnswerInput,
} from './lib/apiClient';
import { buildAiMasterPromptExport } from './lib/aiMasterPromptExport';
import { copyTextWithFallback } from './lib/clipboard';
import { resolveRoute, type AppRoute } from './lib/router';
import {
  applyReadingPrefsToDocument,
  readStoredReadingPrefs,
  type ReadingPrefs,
} from './lib/readingPrefs';
import { sacredAudio } from './lib/sacredAudio';
import { buildPlainTextDossier } from './lib/textDossier';
import {
  applySacredThemeToDocument,
  hasStoredThemePreference,
  readStoredTheme,
  type SacredTheme,
} from './lib/theme';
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
} from './lib/urlState';
import { handleRovingTabKeyDown } from './lib/useDialogA11y';
import type {
  LiuyaoLineValue,
  WebFullBundle,
  WebRectificationViewModel,
} from './types/viewModels';
import { ExpertOverviewTab } from './components/expert/ExpertOverviewTab';
import { ExtendedToolsTab } from './components/expert/ExtendedToolsTab';
import { PrintFullDossier } from './components/PrintFullDossier';
import { BirthProfileForm } from './components/studio/BirthProfileForm';
import { LandingPage } from './components/studio/LandingPage';
import {
  StudioShell,
  type MobileBottomNavTab,
  type StudioWorkspaceView,
} from './components/studio/StudioShell';
import { ReadingPrefsPopover } from './components/studio/ReadingPrefsPopover';
import { useIsDesktop } from './hooks/useIsDesktop';

const LiveReadingInspector = lazy(() =>
  import('./components/studio/LiveReadingInspector'),
);
const ShareChartDialog = lazy(() =>
  import('./components/studio/ShareChartDialog'),
);
import type { InspectorTabId } from './components/studio/LiveReadingInspector';

const BirthProfileDialog = lazy(() =>
  import('./components/studio/BirthProfileDialog'),
);

const ExpertHandbookTab = lazy(() =>
  import('./components/expert/ExpertHandbookTab').then((m) => ({ default: m.ExpertHandbookTab })),
);
const PalaceEditorialSheet = lazy(() =>
  import('./components/PalaceEditorialSheet').then((m) => ({ default: m.PalaceEditorialSheet })),
);
const HopBanModal = lazy(() =>
  import('./components/HopBanModal').then((m) => ({ default: m.HopBanModal })),
);
const RetinaPosterModal = lazy(() =>
  import('./components/RetinaPosterModal').then((m) => ({ default: m.RetinaPosterModal })),
);
const AgentsGuidePage = lazy(() =>
  import('./components/AgentsGuidePage').then((m) => ({ default: m.AgentsGuidePage })),
);
const SavedProfilesModal = lazy(() =>
  import('./components/SavedProfilesModal').then((m) => ({ default: m.SavedProfilesModal })),
);
const ScholarlyXRayDrawer = lazy(() =>
  import('./components/ScholarlyXRayDrawer').then((m) => ({ default: m.ScholarlyXRayDrawer })),
);

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getInitialAppState(): {
  route: AppRoute;
  profile: BirthProfileState;
  hasCast: boolean;
  primaryTab: PrimaryTabId;
  overviewSubView: OverviewSubView;
  toolSubTab: ToolSubTabId;
} {
  if (typeof window !== 'undefined') {
    const resolvedRoute = resolveRoute(
      window.location.pathname,
      window.location.search,
      window.location.hash,
    );
    if (resolvedRoute.redirectUrl) {
      window.history.replaceState(null, '', resolvedRoute.redirectUrl);
    }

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
        route: resolvedRoute.route === 'landing' && hasCast ? 'studio' : resolvedRoute.route,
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
        route: resolvedRoute.route === 'agents' ? 'agents' : 'studio',
        profile: fallbackProfile,
        hasCast: hasSaved || isStandaloneTarget,
        primaryTab: resolved.primaryTab,
        overviewSubView: resolved.overviewSubView ?? 'bat-mach',
        toolSubTab: resolved.toolSubTab ?? 'hoi-chuyen-gia',
      };
    }
    return {
      route: resolvedRoute.route,
      profile: createBlankBirthProfile(),
      hasCast: false,
      primaryTab: 'tong-quan',
      overviewSubView: 'bat-mach',
      toolSubTab: 'hoi-chuyen-gia',
    };
  }
  return {
    route: 'landing',
    profile: createBlankBirthProfile(),
    hasCast: false,
    primaryTab: 'tong-quan',
    overviewSubView: 'bat-mach',
    toolSubTab: 'hoi-chuyen-gia',
  };
}

export function App() {
  const initialRef = useRef<ReturnType<typeof getInitialAppState> | null>(null);
  if (!initialRef.current) {
    initialRef.current = getInitialAppState();
  }

  const isDesktop = useIsDesktop();
  const [route, setRoute] = useState<AppRoute>(initialRef.current.route);
  const hasUserToggledThemeRef = useRef<boolean>(false);
  const [theme, setTheme] = useState<SacredTheme>(() => readStoredTheme());
  const [readingPrefs, setReadingPrefs] = useState<ReadingPrefs>(() => readStoredReadingPrefs());
  const [audioPlaying, setAudioPlaying] = useState<boolean>(() => sacredAudio.isPlaying());
  const [profile, setProfile] = useState<BirthProfileState>(initialRef.current.profile);
  const [hasCast, setHasCast] = useState<boolean>(initialRef.current.hasCast);
  const [isEditingForm, setIsEditingForm] = useState<boolean>(!initialRef.current.hasCast);
  const [primaryTab, setPrimaryTab] = useState<PrimaryTabId>(initialRef.current.primaryTab);
  const [overviewSubView, setOverviewSubView] = useState<OverviewSubView>(
    initialRef.current.overviewSubView,
  );
  const [toolSubTab, setToolSubTab] = useState<ToolSubTabId>(initialRef.current.toolSubTab);

  // Server bundle state
  const [bundle, setBundle] = useState<WebFullBundle | null>(null);
  const [bundleLoading, setBundleLoading] = useState<boolean>(false);
  const [bundleError, setBundleError] = useState<string | null>(null);
  const [retrySeed, setRetrySeed] = useState<number>(0);

  // Rectification state
  const [rectification, setRectification] = useState<WebRectificationViewModel | null>(null);
  const [rectAnswers, setRectAnswers] = useState<RectificationAnswerInput[]>([]);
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
  const [profileDialogMode, setProfileDialogMode] = useState<'new' | 'edit' | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shareMaskName, setShareMaskName] = useState(false);
  const [copiedUrlToast, setCopiedUrlToast] = useState(false);
  const [copiedDossierToast, setCopiedDossierToast] = useState(false);
  const [copiedAiPromptToast, setCopiedAiPromptToast] = useState(false);
  const aiPromptToastTimerRef = useRef<number | null>(null);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const hasRealBirthDate = profile.hasBirthDate !== false;
  const isStandaloneToolView =
    primaryTab === 'cong-cu' && (toolSubTab === 'bazi-liuyao' || toolSubTab === 'chon-ngay');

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

  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 420);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Fetch chart bundle whenever profile has valid birth date (preview or cast)
  const effectiveRectStatus =
    rectStatusOverride ?? (rectification ? rectification.status : null);

  useEffect(() => {
    const shouldFetchBundle = hasRealBirthDate || (hasCast && isStandaloneToolView);
    if (!shouldFetchBundle) return;
    const ctrl = new AbortController();
    const delayMs = isEditingForm ? 350 : 0;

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
    isEditingForm,
    profile,
    inquiryNowMs,
    customCoinLines,
    rectAnswers,
    effectiveRectStatus,
    retrySeed,
    hasRealBirthDate,
    isStandaloneToolView,
  ]);

  const isAgentsRoute = route === 'agents';

  // Sync URL hash quietly when cast; keep standalone tools free of phantom 1995 birth params
  useEffect(() => {
    if (!hasCast || isAgentsRoute || typeof window === 'undefined') return;
    if (!hasRealBirthDate) {
      if (isStandaloneToolView) {
        const realm = mapPrimaryTabToRealm(primaryTab, toolSubTab);
        window.history.replaceState(null, '', `/app#step=3&realm=${encodeURIComponent(realm)}`);
      }
      return;
    }
    const nextUrl = serializeProfileToUrl(profile, 3, {
      realm: mapPrimaryTabToRealm(primaryTab, toolSubTab),
    });
    const hashIdx = nextUrl.indexOf('#');
    if (hashIdx >= 0) {
      const nextRelative = `/app${nextUrl.slice(hashIdx)}`;
      window.history.replaceState(null, '', nextRelative);
    }
  }, [hasCast, hasRealBirthDate, isStandaloneToolView, isAgentsRoute, profile, primaryTab, toolSubTab]);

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
    setIsEditingForm(true);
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
    async (targetProfile: BirthProfileState) => {
      setRectError(null);
      try {
        const res = await initRectification(toBirthInputPayload(targetProfile));
        setRectification(res);
        setRectAnswers([]);
        setRectStatusOverride(null);
      } catch (err) {
        setRectError(err instanceof Error ? err.message : 'Không thể khởi tạo phiên Khảo giờ sinh.');
      }
    },
    [],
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
    setIsEditingForm(false);
    setRoute('studio');
    setToolSubTab('khao-gio');
    setPrimaryTab('cong-cu');
    void startRectificationSession(nextProfile);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [profile, startRectificationSession]);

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
    setIsEditingForm(false);
    setRoute('studio');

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
      setPrimaryTab('tong-quan');
      setOverviewSubView('bat-mach');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [bundle, profile, startRectificationSession]);

  const handleAnswerRectQuestion = useCallback(
    async (questionId: string, optionId: string) => {
      const nextAnswers = [...rectAnswers.filter((a) => a.questionId !== questionId), { questionId, optionId }];
      setRectAnswers(nextAnswers);
      setRectError(null);
      try {
        const res = await stepRectification(toBirthInputPayload(profile), nextAnswers);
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
    [profile, rectAnswers],
  );

  const handleConfirmHospitalHour = useCallback(() => {
    setProfile((prev) => ({ ...prev, hospitalVerifiedHour: true }));
    setRectStatusOverride('HOSPITAL_VERIFIED');
    setPrimaryTab('tong-quan');
    setOverviewSubView('bat-mach');
  }, []);

  const handleManualLockBranch = useCallback((branchIndex: number) => {
    setProfile((prev) => ({ ...prev, lockedShichenBranch: branchIndex }));
    setRectStatusOverride('LOCKED');
    setPrimaryTab('tong-quan');
    setOverviewSubView('bat-mach');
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
    setProfile((prev) => ({ ...prev, activeSilo: silo }));
  }, []);

  const handleChangeTargetYear = useCallback((year: number) => {
    setProfile((prev) => ({ ...prev, targetYear: year }));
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
    void import('./components/BaziLiuyaoPanel')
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

  const PRIMARY_TABS: Array<{ id: PrimaryTabId; label: string; icon: React.ReactNode }> = [
    { id: 'tong-quan', label: 'Tổng Quan', icon: <Sparkles size={15} aria-hidden="true" /> },
    { id: 'la-so', label: 'Lá Số 12 Cung', icon: <Grid2X2 size={15} aria-hidden="true" /> },
    { id: 'cong-cu', label: 'Công Cụ', icon: <Wrench size={15} aria-hidden="true" /> },
  ];

  const applyLocationRoute = useCallback((nextPath?: string) => {
    if (typeof window === 'undefined') return;
    if (nextPath && `${window.location.pathname}${window.location.search}${window.location.hash}` !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
    const resolvedRoute = resolveRoute(
      window.location.pathname,
      window.location.search,
      window.location.hash,
    );
    if (resolvedRoute.redirectUrl) {
      window.history.replaceState(null, '', resolvedRoute.redirectUrl);
    }
    setRoute(resolvedRoute.route);
    if (resolvedRoute.route === 'landing') {
      setIsEditingForm(true);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      applyLocationRoute();
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [applyLocationRoute]);

  const openAgentsPage = useCallback(() => {
    sacredAudio.playWoodblockTap();
    applyLocationRoute('/agents');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [applyLocationRoute]);

  const navigateHome = useCallback(() => {
    sacredAudio.playWoodblockTap();
    applyLocationRoute('/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [applyLocationRoute]);

  const openStudioPage = useCallback(
    (_demo = false) => {
      sacredAudio.playWoodblockTap();
      applyLocationRoute('/app');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [applyLocationRoute],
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
      setIsEditingForm(false);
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
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [startRectificationSession],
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
        setIsEditingForm(false);
        setHasCast(true);
        setPrimaryTab('cong-cu');
        handleSelectToolSubTab(view === 'bat-tu' ? 'bazi-liuyao' : 'chon-ngay');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (!hasRealBirthDate) {
        setHasCast(false);
        setIsEditingForm(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setIsEditingForm(false);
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
        setIsEditingForm(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      setIsEditingForm(false);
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

  const showStudioOnboarding = !hasCast || (!hasRealBirthDate && !isStandaloneToolView);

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
                onConfirmHospitalHour={handleConfirmHospitalHour}
                onManualLockBranch={handleManualLockBranch}
                onResetRectification={handleResetRectification}
                onProceedToReading={() => {
                  setPrimaryTab('tong-quan');
                  setOverviewSubView('bat-mach');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onStartRectificationFromUnknown={() => void startRectificationSession(profile)}
                onOpenHopBan={() => setIsHopBanOpen(true)}
                onOpenSavedProfiles={() => setIsSavedOpen(true)}
                onOpenPoster={() => setIsPosterOpen(true)}
                onOpenShare={() => setShareOpen((v) => !v)}
                onOpenCalibration={() =>
                  route === 'studio' && hasCast ? setProfileDialogMode('edit') : setIsEditingForm(true)
                }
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
                        />
                      </Suspense>
                    ) : (
                      <div
                        data-testid="studio-split-workspace"
                        className="grid grid-cols-1 lg:grid-cols-[minmax(0,58%)_minmax(0,42%)] gap-3 items-start"
                      >
                        <div className="min-w-0">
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
                            </Suspense>
                          )}
                        </div>

                        <div className="min-w-0">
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
                            />
                          </Suspense>
                        </div>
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
                    </Suspense>
                  )}
                </div>
              )}
              {/* PrintFullDossier mounted at root level for exact A4 margins */}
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
            readingPrefs={readingPrefs}
            onChangeReadingPrefs={setReadingPrefs}
            activeView={activeStudioView}
            mobileActiveTab={mobileActiveTab}
            profile={profile}
            hasCast={hasCast}
            savedProfiles={savedProfiles}
            onToggleTheme={handleToggleTheme}
            onToggleAudio={handleToggleAudio}
            onNavigateHome={navigateHome}
            onSelectView={handleSelectStudioView}
            onSelectMobileTab={handleSelectMobileTab}
            onNewProfile={() => setProfileDialogMode('new')}
            onOpenSavedModal={() => setIsSavedOpen(true)}
            onLoadSavedProfile={(loaded) => {
              setProfile({ ...loaded, hasBirthDate: true, hasBirthTime: true });
              setHasCast(true);
              setIsEditingForm(false);
              setPrimaryTab('la-so');
              setInspectorTab('tong-quan');
              setIsInspectorFocused(false);
            }}
          >
            {studioBody}
          </StudioShell>
        ) : (
        <div className="vm-app-shell">
        {/* Clean Sticky Header — Single Row at 375px */}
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
              <span className="vm-topic-seal" lang="zh-Hant" style={{ width: '30px', height: '30px', fontSize: '0.95rem' }}>
                命
              </span>
              <span className="vm-brand-title" style={{ fontSize: '1.1rem', whiteSpace: 'nowrap' }}>
                VẬN MỆNH
              </span>
              <span className="vm-expert-tab-free vm-header-desktop-only" style={{ whiteSpace: 'nowrap' }}>
                Miễn phí 100%
              </span>
            </a>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexShrink: 0 }}>
              <button
                type="button"
                data-sacred-audio-toggle="true"
                data-testid="global-audio-toggle"
                className={`vm-btn vm-btn-sm vm-header-action-btn vm-audio-toggle-btn ${audioPlaying ? 'vm-btn-ink' : ''}`}
                style={{ minWidth: '44px', minHeight: '44px', whiteSpace: 'nowrap', flexShrink: 0 }}
                aria-label="Nhạc nền & Âm thanh tĩnh thất"
                title={
                  audioPlaying
                    ? 'Đang phát nhạc nền Ngũ Cung tĩnh thất — Bấm để tắt'
                    : 'Bật nhạc nền Ngũ Cung & âm thanh tĩnh thất'
                }
                aria-pressed={audioPlaying}
                onClick={() => {
                  sacredAudio.toggle();
                  setAudioPlaying(sacredAudio.isPlaying());
                }}
              >
                {audioPlaying ? (
                  <Volume2 size={16} strokeWidth={1.6} aria-hidden="true" />
                ) : (
                  <VolumeX size={16} strokeWidth={1.6} aria-hidden="true" />
                )}
                <span className="vm-header-desktop-only">Âm thanh</span>
                {audioPlaying && (
                  <span className="vm-eq-bars" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                )}
              </button>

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
                aria-label={theme === 'hoang-giay' ? 'Chuyển sang giao diện tối (Sơn Mài)' : 'Chuyển sang giao diện giấy sáng (Hoàng Giấy)'}
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  hasUserToggledThemeRef.current = true;
                  setTheme((t) => (t === 'hoang-giay' ? 'son-mai' : 'hoang-giay'));
                }}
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
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
                </svg>
              </a>
            </div>
          </div>
        </header>

        <main className="vm-main-container" id="top">
          {isAgentsRoute ? (
            <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: 'var(--ink-muted)' }}>Đang tải hướng dẫn AI Agents…</div>}>
              <AgentsGuidePage onBack={navigateHome} />
            </Suspense>
          ) : (
            <>
          {/* Landing Hero + Input Form (before cast OR when editing) */}
          {(!hasCast || !hasRealBirthDate || isEditingForm) && (
            <LandingPage
              profile={profile}
              temporal={hasRealBirthDate ? (bundle?.temporal ?? null) : null}
              isLunarDivergentVnCn={hasRealBirthDate && isLunarDivergentVnCn}
              hasCast={hasCast && hasRealBirthDate}
              onCloseTray={hasCast && hasRealBirthDate ? () => setIsEditingForm(false) : undefined}
              onUpdateProfile={handleUpdateProfile}
              onSelectPreset={handleSelectPreset}
              onResetBlank={handleResetBlank}
              onProceedStep2={handleProceedStep2}
              onSkipToStep3={handleSkipToStep3}
              onOpenStudio={openStudioPage}
              onOpenGieoQue={() => {
                sacredAudio.playWoodblockTap();
                setHasCast(true);
                setIsEditingForm(false);
                setRoute('studio');
                setToolSubTab('bazi-liuyao');
                setPrimaryTab('cong-cu');
              }}
              onOpenAgents={openAgentsPage}
            />
          )}

          {/* Post-Cast Reading Experience */}
          {hasCast && !isEditingForm && (
            <>
              {/* Profile Summary Bar — shown on Tổng Quan & Công Cụ (hidden on Lá Số 12 Cung where Sửa sits inside the 1-row chart bar) */}
              {primaryTab !== 'la-so' && (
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
                      onClick={() => setIsEditingForm(true)}
                    >
                      <Edit3 size={14} aria-hidden="true" />
                      <span>Sửa</span>
                    </button>
                    <button
                      type="button"
                      className="vm-btn vm-btn-sm"
                      style={{ minHeight: '44px', minWidth: '44px' }}
                      onClick={handleResetBlank}
                    >
                      <PlusCircle size={14} aria-hidden="true" />
                      <span>Mới</span>
                    </button>
                  </div>
                </div>
              )}

              {/* 3 Clean Top-Level Tabs with WAI-ARIA APG Roving Keyboard Navigation */}
              <div className="vm-expert-tabs-wrap">
                <nav className="vm-expert-tabs" role="tablist" aria-label="Điều hướng luận giải lá số">
                  {PRIMARY_TABS.map((t, idx) => (
                    <button
                      key={t.id}
                      type="button"
                      role="tab"
                      aria-selected={primaryTab === t.id}
                      tabIndex={primaryTab === t.id ? 0 : -1}
                      className={`vm-expert-tab-btn ${primaryTab === t.id ? 'active' : ''}`}
                      onClick={() => {
                        sacredAudio.playWoodblockTap();
                        setPrimaryTab(t.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      onKeyDown={(e) => {
                        const target = e.target as HTMLElement | null;
                        if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
                        handleRovingTabKeyDown(e, idx, PRIMARY_TABS.length, (nextIdx) => {
                          const nextTab = PRIMARY_TABS[nextIdx];
                          if (!nextTab) return;
                          sacredAudio.playWoodblockTap();
                          setPrimaryTab(nextTab.id);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        });
                      }}
                    >
                      {t.icon}
                      <span>{t.label}</span>
                    </button>
                  ))}
                </nav>
              </div>

              {/* Loading / Error states for Tổng Quan & Lá Số 12 Cung (Công Cụ handles its own bundle/rect states) */}
              {primaryTab !== 'cong-cu' && bundleLoading && !bundle && (
                <div className="vm-reading-column vm-print-hide">
                  <div className="vm-parchment-sheet" style={{ textAlign: 'center', padding: '2rem 1rem' }}>
                    <p className="vm-kicker-label">ĐANG AN SAO &amp; TỔNG HỢP LUẬN GIẢI</p>
                    <p className="vm-reading-prose" style={{ margin: '0.5rem auto', textAlign: 'center' }}>
                      Đang hiệu chỉnh Giờ Mặt Trời thật, an 109 sao, đối chiếu 3 năm quá khứ và tổng hợp 6 chương chuyên gia...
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

              {/* Tab 3: Công Cụ — renders synchronously so sub-tabs (e.g. Chọn Ngày Tốt) work immediately */}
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
                    onConfirmHospitalHour={handleConfirmHospitalHour}
                    onManualLockBranch={handleManualLockBranch}
                    onResetRectification={handleResetRectification}
                    onProceedToReading={() => {
                      setPrimaryTab('tong-quan');
                      setOverviewSubView('bat-mach');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    onStartRectificationFromUnknown={() => void startRectificationSession(profile)}
                    onOpenHopBan={() => setIsHopBanOpen(true)}
                    onOpenSavedProfiles={() => setIsSavedOpen(true)}
                    onOpenPoster={() => setIsPosterOpen(true)}
                    onOpenShare={() => setShareOpen((v) => !v)}
                    onOpenCalibration={() => setIsEditingForm(true)}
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

              {/* Tab 1 (Tổng Quan) & Tab 2 (Lá Số 12 Cung) */}
              {bundle && (
                <>
                  {primaryTab !== 'cong-cu' && (
                    <div className={hasRealBirthDate ? 'vm-screen-workspace' : undefined}>
                      {primaryTab === 'tong-quan' && bundle.expertReport && (
                        <div className="vm-workspace-column">
                          <div
                            className="vm-subtab-bar vm-print-hide"
                            role="tablist"
                            aria-label="Chế độ đọc Tổng Quan"
                          >
                            {(
                              [
                                {
                                  id: 'bat-mach' as const,
                                  label: 'Bắt Mạch',
                                  icon: <Sparkles size={15} aria-hidden="true" />,
                                },
                                {
                                  id: 'chuyen-gia' as const,
                                  label: 'Luận Giải Sâu (6 Chương)',
                                  icon: <BookOpen size={15} aria-hidden="true" />,
                                },
                              ] as const
                            ).map((sub, idx) => (
                              <button
                                key={sub.id}
                                type="button"
                                role="tab"
                                aria-selected={overviewSubView === sub.id}
                                tabIndex={overviewSubView === sub.id ? 0 : -1}
                                className={`vm-subtab-btn ${overviewSubView === sub.id ? 'active' : ''}`}
                                onClick={() => {
                                  sacredAudio.playWoodblockTap();
                                  setOverviewSubView(sub.id);
                                }}
                                onKeyDown={(e) => {
                                  const target = e.target as HTMLElement | null;
                                  if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
                                  handleRovingTabKeyDown(e, idx, 2, (nextIdx) => {
                                    const nextSub: OverviewSubView = nextIdx === 0 ? 'bat-mach' : 'chuyen-gia';
                                    sacredAudio.playWoodblockTap();
                                    setOverviewSubView(nextSub);
                                  });
                                }}
                              >
                                {sub.icon}
                                <span>{sub.label}</span>
                              </button>
                            ))}
                          </div>

                          {overviewSubView === 'bat-mach' ? (
                            <ExpertOverviewTab
                              bundle={bundle}
                              report={bundle.expertReport}
                              onInspectPalace={handleInspectPalace}
                              onGoToHandbook={() => {
                                setPrimaryTab('tong-quan');
                                setOverviewSubView('chuyen-gia');
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              onGoToQa={() => {
                                setToolSubTab('hoi-chuyen-gia');
                                setPrimaryTab('cong-cu');
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              onGoToRectification={handleGoToRectification}
                            />
                          ) : (
                            <Suspense
                              fallback={
                                <div className="vm-expert-card">
                                  Đang mở Luận Giải Sâu (6 Chương)...
                                </div>
                              }
                            >
                              <ExpertHandbookTab
                                bundle={bundle}
                                report={bundle.expertReport}
                                onInspectPalace={handleInspectPalace}
                                onCopyDossier={() => void handleCopyTextDossier()}
                                copiedToast={copiedDossierToast}
                                onGoToRectification={handleGoToRectification}
                                onOpenXRay={() => setIsXRayOpen(true)}
                              />
                            </Suspense>
                          )}
                        </div>
                      )}

                      {primaryTab === 'la-so' &&
                        (bundle.expertReport?.mode === 'INVARIANT_ONLY' || bundle.activeSheet.isInvariantMasked ? (
                          <div className="vm-reading-column">
                            <section className="vm-expert-card vm-expert-card-gold">
                              <p className="vm-kicker-label">CHẾ ĐỘ BẢO TOÀN · CHƯA KHÓA GIỜ SINH</p>
                              <h2 className="vm-expert-h2">Chưa hiển thị bản đồ 12 cung khi giờ sinh chưa được xác nhận</h2>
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
                          <Suspense fallback={<div className="vm-expert-card">Đang mở bản đồ 12 cung...</div>}>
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
                              onToggleSilo={handleToggleSilo}
                              onToggleDualDiff={() => setShowDualDiff((v) => !v)}
                              onChangeTargetYear={handleChangeTargetYear}
                              onSelectBranch={(b) => setSelectedBranch(b)}
                              onOpenPoster={() => setIsPosterOpen(true)}
                              onOpenShare={() => setShareOpen((v) => !v)}
                              shareOpen={shareOpen}
                              shareMaskName={shareMaskName}
                              copiedUrlToast={copiedUrlToast}
                              copiedAiPromptToast={copiedAiPromptToast}
                              onToggleShareMask={setShareMaskName}
                              onCopyShareUrl={() => void handleCopyShareUrl()}
                              onCopyAiPrompt={() => void handleCopyAiMasterPrompt()}
                              onEditProfile={() => setProfileDialogMode('edit')}
                            />
                          </Suspense>
                        ))}
                    </div>
                  )}
                  {/* PrintFullDossier mounted at root level for exact A4 margins */}
                </>
              )}
            </>
          )}
            </>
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
              <strong>VẬN MỆNH™</strong> · Miễn phí 100% · Mã nguồn mở AGPL-3.0 · Tác giả: <strong>Nguyễn Thanh Thế</strong> (Sovana Lab™) · Không lưu dữ liệu cá nhân.
            </div>
            <div className="font-classical" style={{ marginTop: '0.25rem', color: 'var(--ink-secondary)' }}>
              Biết mệnh để tu tâm · Hiểu thời để giữ mình
            </div>
            <div style={{ marginTop: '0.25rem' }}>
              <Compass size={13} style={{ verticalAlign: 'middle', marginRight: '0.25rem' }} aria-hidden="true" />
              Lịch thiên văn chuẩn mực · Giờ Mặt Trời thật · Tử Vi Nam Phái · Toàn Thư · Tứ Trụ Bát Tự · Chu Dịch Lục Hào
            </div>
            <div style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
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
              <a
                href="https://github.com/sovana-lab/sovana/discussions"
                target="_blank"
                rel="noopener noreferrer"
                data-testid="footer-feedback-link"
                className="vm-btn vm-btn-sm"
                style={{ minHeight: '44px', textDecoration: 'none' }}
              >
                <span>Góp ý / Báo lỗi</span>
              </a>
            </div>
          </footer>
        </main>

        {/* Floating Scroll-To-Top Button (hidden while editing onboarding form so it never overlaps CTAs) */}
        {showScrollTop && hasCast && hasRealBirthDate && !isEditingForm && (
          <button
            type="button"
            className="vm-scroll-top-fab vm-print-hide"
            aria-label="Cuộn lên đầu trang"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <ArrowUp size={20} aria-hidden="true" />
          </button>
        )}

        </div>
        )}

        {route === 'studio' && hasCast && !isEditingForm && bundle && hasRealBirthDate && (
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

        {/* Lazy Modals (shared across /, /app, /agents) */}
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
                setIsEditingForm(false);
                setIsSavedOpen(false);
                setPrimaryTab('tong-quan');
                setOverviewSubView('bat-mach');
                if (isAgentsRoute) {
                  navigateHome();
                }
              }}
              onCompareWithCurrent={(partner) => {
                setIsSavedOpen(false);
                setHopBanPartner(partner);
                setIsHopBanOpen(true);
              }}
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
        </Suspense>
      </MotionConfig>
    </LazyMotion>
  );
}

export { App as RootRouter };
export default App;
