import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Columns3,
  Compass,
  Grid2X2,
  Heart,
  Link2,
  Menu,
  Moon,
  Printer,
  Sun,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AnimatePresence,
  domAnimation,
  LazyMotion,
  m,
  MotionConfig,
  useReducedMotion,
} from 'motion/react';
import { DonateSection } from './components/DonateSection';
import { SacPhongScrollReader } from './components/SacPhongScrollReader';
import { SacredMicroInteractions } from './components/SacredMicroInteractions';
import { Step1Calibration } from './components/Step1Calibration';
import { Step2Rectification } from './components/Step2Rectification';
import { ThienThoiThresholdOverlay } from './components/ThienThoiThresholdOverlay';
import {
  fetchChartBundle,
  fetchLiveThienThoi,
  initRectification,
  stepRectification,
  toBirthInputPayload,
  type RectificationAnswerInput,
} from './lib/apiClient';
import { copyTextSafe } from './lib/clipboard';
import {
  createFallbackThienThoi,
  detectSacredQualityProfile,
  type LiveThienThoiSnapshot,
} from './lib/qualityGovernor';
import { sacredAudio } from './lib/sacredAudio';
import {
  refreshStageSlotRect,
  setMobileStageCollapsed,
  setSanctuarySuspendReason,
  setStageSlotElement,
  updateSanctuaryDiag,
  wakeSanctuaryLoop,
} from './lib/stageAnchor';
import { buildPlainTextDossier } from './lib/textDossier';
import {
  applySacredThemeToDocument,
  readStoredTheme,
  type SacredTheme,
} from './lib/theme';
import {
  createBlankBirthProfile,
  deleteProfileFromStorage,
  loadSavedProfiles,
  normalizeBirthProfile,
  parseProfileFromUrl,
  saveProfileToStorage,
  serializeProfileToUrl,
  type BirthProfileState,
  type JourneyStep,
  type SacredRealm,
} from './lib/urlState';
import type {
  LiuyaoLineValue,
  WebFullBundle,
  WebRectificationViewModel,
} from './types/viewModels';

const SacredSanctuaryCanvas = lazy(() =>
  import('./three').then((mod) => ({
    default: mod.SacredSanctuaryCanvas,
  })),
);

const RetinaPosterModal = lazy(() =>
  import('./components/RetinaPosterModal').then((mod) => ({
    default: mod.RetinaPosterModal,
  })),
);

const SavedProfilesModal = lazy(() =>
  import('./components/SavedProfilesModal').then((mod) => ({
    default: mod.SavedProfilesModal,
  })),
);

const HopBanModal = lazy(() =>
  import('./components/HopBanModal').then((mod) => ({
    default: mod.HopBanModal,
  })),
);

// ponytail: lazy-load secondary 2D chart & scholarly panels to keep entry chunk well below 280 KB ceiling
const PalaceEditorialSheet = lazy(() =>
  import('./components/PalaceEditorialSheet').then((mod) => ({
    default: mod.PalaceEditorialSheet,
  })),
);

const BaziLiuyaoPanel = lazy(() =>
  import('./components/BaziLiuyaoPanel').then((mod) => ({
    default: mod.BaziLiuyaoPanel,
  })),
);

const TopographicTimeRing = lazy(() =>
  import('./components/TopographicTimeRing').then((mod) => ({
    default: mod.TopographicTimeRing,
  })),
);

const ScholarlyXRayDrawer = lazy(() =>
  import('./components/ScholarlyXRayDrawer').then((mod) => ({
    default: mod.ScholarlyXRayDrawer,
  })),
);

type VisualCanvasTab = 'topographic' | 'editorial-sheet' | 'bazi-liuyao';
type RealmNavId = 'thien-thoi' | 'ngay-sinh' | 'khao-gio' | 'tu-vi' | 'gieo-que';

export function App() {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <AppShell />
      </MotionConfig>
    </LazyMotion>
  );
}

function AppShell() {
  const shouldReduceMotion = useReducedMotion();
  const initialFromUrl = useMemo(
    () =>
      typeof window !== 'undefined'
        ? parseProfileFromUrl(window.location.hash || window.location.search)
        : null,
    [],
  );

  const [profile, setProfile] = useState<BirthProfileState>(
    () => initialFromUrl?.profile ?? createBlankBirthProfile(),
  );
  const [step, setStep] = useState<JourneyStep>(() => initialFromUrl?.step ?? 1);
  const [activeRealm, setActiveRealm] = useState<SacredRealm>(
    () => initialFromUrl?.realm ?? 'thien-thoi',
  );
  // ponytail: zero-form sacred threshold on fresh root visit; open tray immediately only for explicit step=1 profile URLs
  const [isCalibrationOpen, setIsCalibrationOpen] = useState<boolean>(() => {
    if (!initialFromUrl) return false;
    const rawHash = typeof window !== 'undefined' ? window.location.hash : '';
    if (rawHash.includes('realm=thien-thoi')) return false;
    return initialFromUrl.step === 1 && initialFromUrl.realm === 'thien-thoi';
  });

  const [visualTab, setVisualTab] = useState<VisualCanvasTab>('topographic');
  const [showDualDiff, setShowDualDiff] = useState(false);
  const [showScholarlyXRay, setShowScholarlyXRay] = useState(false);
  const [xRayOpen, setXRayOpen] = useState(false);
  const [sharePopoverOpen, setSharePopoverOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [maskShareName, setMaskShareName] = useState(() => initialFromUrl?.maskName ?? false);
  const [customCoinLines, setCustomCoinLines] = useState<LiuyaoLineValue[] | null>(null);
  const [savedProfiles, setSavedProfiles] = useState<BirthProfileState[]>(() => loadSavedProfiles());
  const [isSavedModalOpen, setIsSavedModalOpen] = useState(false);
  const [isHopBanModalOpen, setIsHopBanModalOpen] = useState(false);
  const [hopBanPartnerProfile, setHopBanPartnerProfile] = useState<BirthProfileState | null>(null);
  const [isPosterModalOpen, setIsPosterModalOpen] = useState(false);
  const [isDonateModalOpen, setIsDonateModalOpen] = useState(false);
  const [showChartPreviewInStep1, setShowChartPreviewInStep1] = useState(false);
  const [copiedDossierToast, setCopiedDossierToast] = useState(false);
  const [copiedUrlToast, setCopiedUrlToast] = useState(false);
  const [inquiryNowMs, setInquiryNowMs] = useState<number>(() => Date.now());
  const [retrySeed, setRetrySeed] = useState(0);
  const [realmNotice, setRealmNotice] = useState<string | null>(null);
  const [realm5DetailTrigger, setRealm5DetailTrigger] = useState(0);
  const [mobileStageCollapsed, setMobileStageCollapsedState] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 1023px)').matches
      : false,
  );

  // 3D Sanctuary sensory state
  const [sealCharge, setSealCharge] = useState(0);
  const [pulseTrigger, setPulseTrigger] = useState(0);
  const [coinCastTrigger, setCoinCastTrigger] = useState(0);
  const [audioPlaying, setAudioPlaying] = useState(() => sacredAudio.isPlaying());
  const [theme, setTheme] = useState<SacredTheme>(() => readStoredTheme());

  const headerRef = useRef<HTMLElement | null>(null);
  const stageSlotNodeRef = useRef<HTMLElement | null>(null);
  const stageSlotRoRef = useRef<ResizeObserver | null>(null);

  // Responsive mobile/tablet media query watcher (< 1024px)
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 1023px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Measure header.vm-header dynamically via ResizeObserver -> --vm-header-h
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const el = headerRef.current;
    if (!el) return;
    const writeHeight = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 0) {
        document.documentElement.style.setProperty('--vm-header-h', `${h}px`);
      }
    };
    writeHeight();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(writeHeight) : null;
    ro?.observe(el);
    window.addEventListener('resize', writeHeight, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', writeHeight);
    };
  }, []);

  // Stage slot DOM bridge -> stageAnchor.ts (ResizeObserver attached directly in ref so AnimatePresence mode="wait" mounts always bind)
  const syncStageSlotMetrics = useCallback(() => {
    const el = stageSlotNodeRef.current;
    if (!el) {
      setSanctuarySuspendReason('slot-offscreen', false);
      return;
    }
    const rect = refreshStageSlotRect();
    setSanctuarySuspendReason('slot-offscreen', !rect?.inViewport);
  }, []);

  const stageSlotRef = useCallback(
    (el: HTMLElement | null) => {
      stageSlotRoRef.current?.disconnect();
      stageSlotRoRef.current = null;
      stageSlotNodeRef.current = el;
      setStageSlotElement(el);
      if (!el) {
        setSanctuarySuspendReason('slot-offscreen', false);
        return;
      }
      const rect = refreshStageSlotRect();
      setSanctuarySuspendReason('slot-offscreen', !rect?.inViewport);
      if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => {
          const next = refreshStageSlotRect();
          setSanctuarySuspendReason('slot-offscreen', !next?.inViewport);
        });
        ro.observe(el);
        stageSlotRoRef.current = ro;
      }
    },
    [],
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let rafId: number | null = null;
    const scheduleSync = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        syncStageSlotMetrics();
      });
    };

    syncStageSlotMetrics();
    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('resize', scheduleSync);
    };
  }, [activeRealm, isCalibrationOpen, isMobileViewport, mobileStageCollapsed, syncStageSlotMetrics]);

  useEffect(() => {
    return () => {
      stageSlotRoRef.current?.disconnect();
      stageSlotRoRef.current = null;
      setStageSlotElement(null);
    };
  }, []);

  // Suspend WebGL at 0fps whenever any modal or drawer overlays the stage
  useEffect(() => {
    const modalOpen =
      isSavedModalOpen ||
      isHopBanModalOpen ||
      isPosterModalOpen ||
      isDonateModalOpen ||
      xRayOpen;
    setSanctuarySuspendReason('modal', modalOpen);
  }, [isSavedModalOpen, isHopBanModalOpen, isPosterModalOpen, isDonateModalOpen, xRayOpen]);

  // Suspend WebGL at 0fps on Mobile Realm II (0px 3D window for keyboard safety)
  useEffect(() => {
    setSanctuarySuspendReason(
      'mobile-realm2',
      isMobileViewport && activeRealm === 'thien-thoi' && isCalibrationOpen,
    );
  }, [isMobileViewport, activeRealm, isCalibrationOpen]);

  // Mobile Realm IV 1-tap collapsible 3D band -> suspends WebGL cleanly at 0fps
  useEffect(() => {
    setMobileStageCollapsed(isMobileViewport && activeRealm === 'tu-vi' && mobileStageCollapsed);
  }, [isMobileViewport, activeRealm, mobileStageCollapsed]);

  // Keep __vmDiag layoutMode & wake loop synced across realm/theme changes
  useEffect(() => {
    const layoutMode = isMobileViewport
      ? activeRealm === 'thien-thoi' && isCalibrationOpen
        ? 'mobile-workspace'
        : 'mobile-stage'
      : activeRealm === 'thien-thoi' && !isCalibrationOpen
        ? 'desktop-threshold'
        : 'desktop-split';
    updateSanctuaryDiag({ activeRealm, isCalibrationOpen, layoutMode });
    wakeSanctuaryLoop(900);
  }, [activeRealm, isCalibrationOpen, isMobileViewport, theme]);

  useEffect(() => {
    setAudioPlaying(sacredAudio.isPlaying());
    return sacredAudio.subscribe((_enabled, playing) => {
      setAudioPlaying(playing);
    });
  }, []);

  useEffect(() => {
    applySacredThemeToDocument(theme, true);
  }, [theme]);

  const [liveThienThoi, setLiveThienThoi] = useState<LiveThienThoiSnapshot>(() =>
    createFallbackThienThoi(),
  );
  const [rectAnswers, setRectAnswers] = useState<RectificationAnswerInput[]>([]);
  const [rectificationVm, setRectificationVm] = useState<WebRectificationViewModel | null>(null);
  const [loadedRectKey, setLoadedRectKey] = useState<string | null>(null);
  const [rectLoading, setRectLoading] = useState(false);
  const [rectError, setRectError] = useState<string | null>(null);
  const [bundle, setBundle] = useState<WebFullBundle | null>(null);
  const [loadedBundleKey, setLoadedBundleKey] = useState<string | null>(null);
  const [bundleLoading, setBundleLoading] = useState(false);
  const [bundleError, setBundleError] = useState<string | null>(null);

  const thienThoiAbortRef = useRef<AbortController | null>(null);
  const rectAbortRef = useRef<AbortController | null>(null);
  const rectSeqRef = useRef(0);
  const bundleAbortRef = useRef<AbortController | null>(null);
  const bundleSeqRef = useRef(0);
  const loadedBundleKeyRef = useRef<string | null>(null);
  const prevMenhBranchRef = useRef<number | null>(null);
  const dockSwipeStartXRef = useRef<number | null>(null);

  const qualityProfile = useMemo(
    () => detectSacredQualityProfile(Boolean(shouldReduceMotion)),
    [shouldReduceMotion],
  );

  useEffect(() => {
    const syncThienThoi = () => {
      thienThoiAbortRef.current?.abort();
      const controller = new AbortController();
      thienThoiAbortRef.current = controller;
      void fetchLiveThienThoi(controller.signal)
        .then((snap) => {
          if (!controller.signal.aborted) {
            setLiveThienThoi(snap);
          }
        })
        .catch(() => {
          // Retain local UTC+7 fallback when offline or aborted
        });
    };

    syncThienThoi();
    const timer = window.setInterval(syncThienThoi, 60_000);
    return () => {
      window.clearInterval(timer);
      thienThoiAbortRef.current?.abort();
    };
  }, []);

  const currentYear = new Date().getFullYear();
  const userAge = Math.max(1, currentYear - profile.year);
  const hasBirthProfile = profile.hasBirthDate !== false;

  useEffect(() => {
    if (hasBirthProfile && realmNotice) {
      setRealmNotice(null);
    }
  }, [hasBirthProfile, realmNotice]);

  const seedKey = [
    profile.year,
    profile.month,
    profile.day,
    profile.hour,
    profile.minute,
    profile.birthLocation,
    profile.gender,
    profile.calendarMode,
    profile.leapMonthPolicy,
    profile.lateZiPolicy,
    profile.hourCertaintyMode,
    profile.birthTimeWindow,
  ].join('|');

  useEffect(() => {
    setRectAnswers([]);
  }, [seedKey]);

  const birthPayload = useMemo(
    () =>
      toBirthInputPayload({
        ...profile,
        id: '',
        fullName: '',
      }),
    [
      profile.gender,
      profile.year,
      profile.month,
      profile.day,
      profile.hour,
      profile.minute,
      profile.calendarMode,
      profile.leapMonthPolicy,
      profile.lateZiPolicy,
      profile.birthLocation,
      profile.currentLocation,
      profile.activeSilo,
      profile.targetYear,
      profile.hourCertaintyMode,
      profile.birthTimeWindow,
      profile.hospitalVerifiedHour,
      profile.lockedShichenBranch,
      profile.careerCategory,
    ],
  );

  const profileBundleKey = `${seedKey}|${profile.hospitalVerifiedHour ? 1 : 0}|${profile.lockedShichenBranch ?? ''}`;

  useEffect(() => {
    if (!bundle) {
      setXRayOpen(false);
    } else if (activeRealm === 'tu-vi') {
      // ponytail: warm-prefetch lazy 2D sheet & Bát Tự chunks after Realm IV bundle loads for 0ms tab-switch feel
      void import('./components/PalaceEditorialSheet');
      void import('./components/BaziLiuyaoPanel');
    }
  }, [bundle, activeRealm]);

  useEffect(() => {
    const needsRect =
      hasBirthProfile &&
      (activeRealm === 'khao-gio' || activeRealm === 'tu-vi' || isCalibrationOpen);
    if (!needsRect) return;

    const shouldDebounce = isCalibrationOpen && activeRealm === 'thien-thoi';
    const runRectFetch = () => {
      rectAbortRef.current?.abort();
      const controller = new AbortController();
      rectAbortRef.current = controller;
      const seq = ++rectSeqRef.current;
      const reqRectKey = seedKey;
      setRectLoading(true);
      setRectError(null);

      const promise =
        rectAnswers.length === 0
          ? initRectification(birthPayload, controller.signal)
          : stepRectification(birthPayload, rectAnswers, controller.signal);

      void promise
        .then((vm) => {
          if (seq !== rectSeqRef.current || controller.signal.aborted) return;
          setRectificationVm(vm);
          setLoadedRectKey(reqRectKey);
          setRectError(null);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          if (seq !== rectSeqRef.current) return;
          setRectError(
            err instanceof Error ? err.message : 'Không thể kết nối máy chủ khảo giờ sinh.',
          );
        })
        .finally(() => {
          if (seq === rectSeqRef.current) {
            setRectLoading(false);
          }
        });
    };

    if (!shouldDebounce) {
      runRectFetch();
      return () => {
        rectAbortRef.current?.abort();
      };
    }

    const timer = window.setTimeout(runRectFetch, 350);
    return () => {
      window.clearTimeout(timer);
      rectAbortRef.current?.abort();
    };
  }, [birthPayload, rectAnswers, hasBirthProfile, activeRealm, isCalibrationOpen, retrySeed, seedKey]);

  useEffect(() => {
    const needsBundle = hasBirthProfile || activeRealm !== 'thien-thoi';
    if (!needsBundle) return;

    const shouldDebounce = isCalibrationOpen && activeRealm === 'thien-thoi';
    const runBundleFetch = () => {
      bundleAbortRef.current?.abort();
      const controller = new AbortController();
      bundleAbortRef.current = controller;
      const seq = ++bundleSeqRef.current;
      const reqBundleKey = profileBundleKey;
      setBundleLoading(true);
      setBundleError(null);

      void fetchChartBundle(
        {
          birthInput: birthPayload,
          customCoinLines,
          inquiryNowMs,
          rectAnswers,
        },
        controller.signal,
      )
        .then((nextBundle) => {
          if (seq !== bundleSeqRef.current || controller.signal.aborted) return;
          setBundle(nextBundle);
          setLoadedBundleKey(reqBundleKey);
          if (
            loadedBundleKeyRef.current !== reqBundleKey ||
            prevMenhBranchRef.current !== nextBundle.activeSheet.menhBranch
          ) {
            loadedBundleKeyRef.current = reqBundleKey;
            prevMenhBranchRef.current = nextBundle.activeSheet.menhBranch;
            setSelectedBranch(nextBundle.activeSheet.menhBranch);
          }
          setBundleError(null);
        })
        .catch((err: unknown) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          if (seq !== bundleSeqRef.current) return;
          setBundleError(
            err instanceof Error ? err.message : 'Không thể kết nối máy chủ lập lá số.',
          );
        })
        .finally(() => {
          if (seq === bundleSeqRef.current) {
            setBundleLoading(false);
          }
        });
    };

    if (!shouldDebounce) {
      runBundleFetch();
      return () => {
        bundleAbortRef.current?.abort();
      };
    }

    const timer = window.setTimeout(runBundleFetch, 350);
    return () => {
      window.clearTimeout(timer);
      bundleAbortRef.current?.abort();
    };
  }, [
    birthPayload,
    customCoinLines,
    inquiryNowMs,
    rectAnswers,
    hasBirthProfile,
    activeRealm,
    isCalibrationOpen,
    retrySeed,
    profileBundleKey,
  ]);

  const [selectedBranch, setSelectedBranch] = useState<number>(0);

  const freshRectVm = rectificationVm && loadedRectKey === seedKey ? rectificationVm : null;
  const freshBundle = bundle && loadedBundleKey === profileBundleKey ? bundle : null;

  // ponytail: keep root URL clean until user enters data, picks a sample, or navigates realms
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (
      profile.id === 'blank' &&
      !profile.hasBirthDate &&
      step === 1 &&
      activeRealm === 'thien-thoi' &&
      !initialFromUrl
    ) {
      return;
    }
    const nextUrl = serializeProfileToUrl(profile, step, {
      maskName: maskShareName,
      realm: activeRealm,
    });
    window.history.replaceState(null, '', nextUrl);
  }, [profile, step, activeRealm, maskShareName, initialFromUrl]);

  useEffect(() => {
    function handleHashChange() {
      const parsed = parseProfileFromUrl(window.location.hash || window.location.search);
      if (!parsed) return;
      setProfile(parsed.profile);
      setStep(parsed.step);
      setActiveRealm(parsed.realm);
      setMaskShareName(parsed.maskName);
      setIsCalibrationOpen(
        parsed.step === 1 &&
          parsed.realm === 'thien-thoi' &&
          !window.location.hash.includes('realm=thien-thoi'),
      );
      setPulseTrigger((c) => c + 1);
      wakeSanctuaryLoop(900);
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (!sharePopoverOpen && !mobileMenuOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setSharePopoverOpen(false);
        setMobileMenuOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sharePopoverOpen, mobileMenuOpen]);

  useEffect(() => {
    if (
      activeRealm !== 'tu-vi' ||
      !bundle ||
      isPosterModalOpen ||
      isSavedModalOpen ||
      isHopBanModalOpen ||
      isDonateModalOpen ||
      xRayOpen
    ) {
      return;
    }
    function onPalaceArrowKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable ||
          target.getAttribute('role') === 'tab' ||
          target.getAttribute('role') === 'combobox')
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        sacredAudio.playSwipeWhoosh(1);
        wakeSanctuaryLoop(850);
        setSelectedBranch((prev) => (((prev + 1) % 12) + 12) % 12);
      } else if (e.key === 'ArrowLeft') {
        sacredAudio.playSwipeWhoosh(-1);
        wakeSanctuaryLoop(850);
        setSelectedBranch((prev) => (((prev - 1) % 12) + 12) % 12);
      }
    }
    window.addEventListener('keydown', onPalaceArrowKey);
    return () => window.removeEventListener('keydown', onPalaceArrowKey);
  }, [activeRealm, bundle, isPosterModalOpen, isSavedModalOpen, isHopBanModalOpen, isDonateModalOpen, xRayOpen]);

  function updateProfile(patch: Partial<BirthProfileState>) {
    setProfile((prev) => ({ ...prev, ...patch }));
  }

  function navigateToRealm(nextRealm: SacredRealm, nextStep?: JourneyStep, openTray = false) {
    setActiveRealm(nextRealm);
    if (nextStep) {
      setStep(nextStep);
    }
    setIsCalibrationOpen(openTray);
    setMobileMenuOpen(false);
    setSharePopoverOpen(false);
    setPulseTrigger((c) => c + 1);
    wakeSanctuaryLoop(900);
  }

  function handleCastThreeCoins() {
    const words = new Uint32Array(6);
    if (globalThis.crypto?.getRandomValues) {
      globalThis.crypto.getRandomValues(words);
    } else {
      for (let i = 0; i < 6; i++) {
        words[i] = Math.floor(Math.random() * 0xffffffff);
      }
    }
    const lines: LiuyaoLineValue[] = [];
    for (let i = 0; i < 6; i++) {
      const w = words[i]!;
      const sum = ((w & 1) ? 3 : 2) + ((w & 2) ? 3 : 2) + ((w & 4) ? 3 : 2);
      lines.push(sum as LiuyaoLineValue);
    }
    setCustomCoinLines(lines);
    setInquiryNowMs(Date.now());
    setCoinCastTrigger((c) => c + 1);
    setPulseTrigger((c) => c + 1);
    wakeSanctuaryLoop(1800);
  }

  function handleCopyShareUrl(overrideMask?: boolean) {
    const useMask = overrideMask ?? maskShareName;
    const shareUrl = serializeProfileToUrl(profile, step, {
      maskName: useMask,
      realm: activeRealm,
    });
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', shareUrl);
    }
    void copyTextSafe(shareUrl).then((ok) => {
      if (!ok) return;
      setCopiedUrlToast(true);
      window.setTimeout(() => setCopiedUrlToast(false), 2400);
    });
  }

  function handleCopyTextDossier() {
    if (!bundle || !rectificationVm) return;
    const text = buildPlainTextDossier(profile, bundle, rectificationVm, {
      maskIdentity: maskShareName,
    });
    void copyTextSafe(text).then((ok) => {
      if (!ok) return;
      setCopiedDossierToast(true);
      window.setTimeout(() => setCopiedDossierToast(false), 2600);
    });
  }

  function handleSelectBranchSpatial(branchIdx: number) {
    const normalized = ((Math.trunc(branchIdx) % 12) + 12) % 12;
    sacredAudio.playBronzeDetent();
    sacredAudio.playBellHarmonic(normalized, 0.045);
    wakeSanctuaryLoop(850);
    setSelectedBranch(normalized);
  }

  function handleOpenClassicGridSection() {
    setVisualTab('editorial-sheet');
    if (typeof document !== 'undefined') {
      document
        .getElementById('signature-visual-heading')
        ?.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
  }

  const isChartUnlocked = hasBirthProfile && (activeRealm === 'tu-vi' || step === 3);
  const isReadingFocused =
    activeRealm === 'tu-vi' || activeRealm === 'bat-tu' || activeRealm === 'gieo-que';

  const activeNavId: RealmNavId =
    activeRealm === 'thien-thoi'
      ? isCalibrationOpen
        ? 'ngay-sinh'
        : 'thien-thoi'
      : activeRealm === 'khao-gio'
        ? 'khao-gio'
        : activeRealm === 'tu-vi'
          ? 'tu-vi'
          : 'gieo-que';

  const realmNavItems: readonly { id: RealmNavId; num: string; label: string }[] = [
    { id: 'thien-thoi', num: 'I', label: 'Thiên thời' },
    { id: 'ngay-sinh', num: 'II', label: 'Ngày sinh' },
    { id: 'khao-gio', num: 'III', label: 'Khảo giờ' },
    { id: 'tu-vi', num: 'IV', label: 'Luận giải' },
    { id: 'gieo-que', num: 'V', label: 'Gieo quẻ' },
  ];

  const visualTabs: readonly {
    id: VisualCanvasTab;
    label: string;
    icon: typeof Compass;
  }[] = [
    { id: 'topographic', label: 'Biểu đồ tròn 12 cung', icon: Compass },
    { id: 'editorial-sheet', label: 'Lá số 12 cung', icon: Grid2X2 },
    { id: 'bazi-liuyao', label: 'Bát Tự & Gieo quẻ', icon: Columns3 },
  ];

  const activePalace =
    bundle?.activeSheet.palacesByBranch[selectedBranch] ??
    bundle?.activeSheet.palacesByBranch[bundle.activeSheet.menhBranch] ??
    null;

  return (
    <div style={{ position: 'relative', minHeight: '100dvh' }}>
      <SacredMicroInteractions />

      {/* Persistent 3D Vietnamese Sanctuary Stage */}
      <div className={`vm-sanctuary-stage ${isReadingFocused ? 'dimmed' : ''}`}>
        <Suspense fallback={null}>
          <SacredSanctuaryCanvas
            activeRealm={activeRealm}
            isCalibrationOpen={isCalibrationOpen}
            theme={theme}
            isChartUnlocked={isChartUnlocked}
            isReadingFocused={isReadingFocused}
            sealCharge={sealCharge}
            pulseTrigger={pulseTrigger}
            coinCastTrigger={coinCastTrigger}
            selectedBranch={selectedBranch}
            onSelectBranch={handleSelectBranchSpatial}
            onActivateCalibration={() => {
              if (activeRealm === 'thien-thoi' && !isCalibrationOpen) {
                sacredAudio.playBellHarmonic();
                setIsCalibrationOpen(true);
              }
            }}
            sheet={bundle?.activeSheet ?? null}
            bazi={bundle?.bazi ?? null}
            liuyao={bundle?.liuyao ?? null}
            rectification={rectificationVm}
            quality={qualityProfile}
            shichenBranch={
              hasBirthProfile && bundle
                ? bundle.temporal.trueSolarTime.shichenBranch
                : liveThienThoi.shichenBranch
            }
          />
        </Suspense>
      </div>

      {/* Foreground Spatial HUD & Sacred Scroll Layer */}
      <div className="vm-ui-layer">
        <header className="vm-header" ref={headerRef}>
          <div className="vm-header-inner">
            <a
              href="#top"
              className="vm-brand"
              style={{ minHeight: '44px' }}
              onClick={(e) => {
                e.preventDefault();
                sacredAudio.playWoodblockTap();
                setRealmNotice(null);
                navigateToRealm('thien-thoi', 1, false);
              }}
            >
              <img
                src="/brand/vanmenh-mark.svg"
                alt="Biểu tượng Vận Mệnh"
                className="vm-brand-mark"
              />
              <div>
                <span className="vm-brand-title">
                  <span>Vận Mệnh</span>
                  <span className="vm-han-seal" aria-hidden="true" lang="zh-Hant">
                    命
                  </span>
                </span>
                <div className="vm-brand-sub">
                  <span>Tĩnh Thất Quan Tượng</span>
                </div>
              </div>
            </a>

            {/* 5-Realm Spatial Sanctuary Navigation */}
            <nav className="vm-stepper" aria-label="Điều hướng 5 cõi Tĩnh Thất Vận Mệnh">
              {realmNavItems.map((item) => {
                const isActive = activeNavId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'step' : undefined}
                    className={`vm-step-btn has-pill ${isActive ? 'active' : ''}`}
                    onClick={() => {
                      sacredAudio.playWoodblockTap();
                      if (item.id === 'thien-thoi') {
                        setRealmNotice(null);
                        navigateToRealm('thien-thoi', 1, false);
                        return;
                      }
                      if (item.id === 'ngay-sinh') {
                        setRealmNotice(null);
                        navigateToRealm('thien-thoi', 1, true);
                        return;
                      }
                      if (item.id === 'gieo-que') {
                        setRealmNotice(null);
                        // Always open Gieo Quẻ Chu Dịch first (never silently trap user in Bát Tự)
                        navigateToRealm('gieo-que', step, false);
                        return;
                      }
                      if (!hasBirthProfile) {
                        setRealmNotice(
                          item.id === 'khao-gio'
                            ? 'Nhập ngày sinh trước để mở Khảo giờ sinh thần.'
                            : 'Nhập ngày sinh trước để mở Luận giải lá số.',
                        );
                        navigateToRealm('thien-thoi', 1, true);
                        window.setTimeout(() => {
                          document.getElementById('vm-day')?.focus();
                        }, 60);
                        return;
                      }
                      setRealmNotice(null);
                      if (item.id === 'khao-gio') {
                        navigateToRealm('khao-gio', 2, false);
                        return;
                      }
                      navigateToRealm('tu-vi', 3, false);
                    }}
                  >
                    {isActive && (
                      <m.span
                        layoutId="step-active-pill"
                        className="vm-stepper-pill"
                        transition={
                          shouldReduceMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 320, damping: 30 }
                        }
                      />
                    )}
                    <span className="vm-step-btn-label">
                      <span className="vm-step-num">{item.num}</span>
                      <span>{item.label}</span>
                    </span>
                  </button>
                );
              })}
            </nav>

            {/* Symmetrical Header Utilities (<= 3 icons on Mobile Row 1, single row on Desktop) */}
            <div className="vm-header-actions">
              <button
                type="button"
                data-testid="global-theme-toggle"
                className={`vm-btn vm-btn-sm ${theme === 'hoang-giay' ? 'vm-btn-ink' : ''}`}
                aria-pressed={theme === 'hoang-giay'}
                aria-label={
                  theme === 'hoang-giay'
                    ? 'Chuyển sang giao diện Sơn Mài Đêm'
                    : 'Chuyển sang giao diện Hoàng Giấy Sáng'
                }
                title={theme === 'hoang-giay' ? 'Sơn Mài Đêm' : 'Hoàng Giấy Sáng'}
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  setTheme((prev) => (prev === 'son-mai' ? 'hoang-giay' : 'son-mai'));
                }}
              >
                {theme === 'hoang-giay' ? (
                  <Moon size={15} strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <Sun size={15} strokeWidth={1.5} aria-hidden="true" />
                )}
                <span className="vm-header-action-label">
                  {theme === 'hoang-giay' ? 'Sơn Mài' : 'Hoàng Giấy'}
                </span>
              </button>

              <button
                type="button"
                data-sacred-audio-toggle="true"
                className={`vm-btn vm-btn-sm vm-audio-toggle-btn ${audioPlaying ? 'vm-btn-ink' : ''}`}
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
                  <Volume2 size={15} strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <VolumeX size={15} strokeWidth={1.5} aria-hidden="true" />
                )}
                <span className="vm-header-action-label vm-audio-label">Âm thanh</span>
                {audioPlaying && (
                  <span className="vm-eq-bars" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                )}
              </button>

              <button
                type="button"
                data-testid="hopban-trigger"
                className="vm-btn vm-btn-sm vm-header-desktop-only"
                aria-label="Hợp bàn 2 lá số"
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  setHopBanPartnerProfile(null);
                  setIsHopBanModalOpen(true);
                }}
              >
                <Users size={15} strokeWidth={1.5} aria-hidden="true" />
                <span className="vm-header-action-label">Hợp bàn</span>
              </button>

              <button
                type="button"
                data-testid="saved-profiles-trigger"
                className="vm-btn vm-btn-sm vm-header-desktop-only"
                aria-label={`Đã lưu (${savedProfiles.length})`}
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  setIsSavedModalOpen(true);
                }}
              >
                <Bookmark size={15} strokeWidth={1.5} aria-hidden="true" />
                <span className="vm-header-action-label">Đã lưu ({savedProfiles.length})</span>
              </button>

              {hasBirthProfile && bundle && (
                <>
                  <button
                    type="button"
                    className="vm-btn vm-btn-sm vm-header-desktop-only vm-header-xl-only"
                    aria-label={copiedUrlToast ? 'Đã chép!' : 'Chia sẻ'}
                    aria-expanded={sharePopoverOpen}
                    aria-controls="vm-share-popover"
                    onClick={() => {
                      sacredAudio.playWoodblockTap();
                      setMobileMenuOpen(false);
                      setSharePopoverOpen((open) => !open);
                    }}
                  >
                    {copiedUrlToast ? (
                      <Check size={15} strokeWidth={1.5} aria-hidden="true" />
                    ) : (
                      <Link2 size={15} strokeWidth={1.5} aria-hidden="true" />
                    )}
                    <span className="vm-header-action-label">
                      {copiedUrlToast ? 'Đã chép!' : 'Chia sẻ'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="vm-btn vm-btn-sm vm-btn-ink vm-header-desktop-only vm-header-xl-only"
                    aria-label="Lưu ảnh"
                    onClick={() => {
                      sacredAudio.playWoodblockTap();
                      setSharePopoverOpen(false);
                      setMobileMenuOpen(false);
                      setIsPosterModalOpen(true);
                    }}
                  >
                    <Printer size={15} strokeWidth={1.5} aria-hidden="true" />
                    <span className="vm-header-action-label">Lưu ảnh</span>
                  </button>
                </>
              )}

              <button
                type="button"
                data-testid="mobile-menu-trigger"
                className={`vm-btn vm-btn-sm vm-header-menu-trigger ${
                  hasBirthProfile && bundle ? 'has-chart-actions' : ''
                } ${mobileMenuOpen ? 'vm-btn-ink' : ''}`}
                aria-label="Mở tiện ích hồ sơ và chia sẻ"
                aria-expanded={mobileMenuOpen}
                aria-controls="vm-mobile-menu-popover"
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  setSharePopoverOpen(false);
                  setMobileMenuOpen((open) => !open);
                }}
              >
                {mobileMenuOpen ? (
                  <X size={16} strokeWidth={1.6} aria-hidden="true" />
                ) : (
                  <Menu size={16} strokeWidth={1.6} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Mobile & Compact-Desktop Utility Popover (Đã lưu, Hợp bàn, Chia sẻ, Lưu ảnh) */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <m.div
              id="vm-mobile-menu-popover"
              className="vm-header-popover vm-interactive-panel"
              role="dialog"
              aria-label="Tiện ích hồ sơ và chia sẻ"
              initial={shouldReduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: shouldReduceMotion ? 0 : 0.14, ease: [0.22, 1, 0.36, 1] }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  paddingBottom: '0.45rem',
                  borderBottom: '1px solid var(--border-fine)',
                }}
              >
                <strong style={{ fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
                  Tiện ích hồ sơ
                </strong>
                <button
                  type="button"
                  className="vm-btn vm-btn-sm"
                  style={{ minWidth: '44px', minHeight: '44px', padding: '0 0.5rem' }}
                  aria-label="Đóng menu tiện ích"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <X size={16} strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>

              <div className="vm-header-popover-list">
                <button
                  type="button"
                  className="vm-btn vm-btn-sm"
                  onClick={() => {
                    sacredAudio.playWoodblockTap();
                    setMobileMenuOpen(false);
                    setIsSavedModalOpen(true);
                  }}
                >
                  <Bookmark size={15} strokeWidth={1.5} aria-hidden="true" />
                  <span>Đã lưu ({savedProfiles.length})</span>
                </button>

                <button
                  type="button"
                  className="vm-btn vm-btn-sm"
                  onClick={() => {
                    sacredAudio.playWoodblockTap();
                    setMobileMenuOpen(false);
                    setHopBanPartnerProfile(null);
                    setIsHopBanModalOpen(true);
                  }}
                >
                  <Users size={15} strokeWidth={1.5} aria-hidden="true" />
                  <span>Hợp bàn 2 lá số</span>
                </button>

                {hasBirthProfile && bundle && (
                  <>
                    <button
                      type="button"
                      className="vm-btn vm-btn-sm"
                      onClick={() => {
                        sacredAudio.playWoodblockTap();
                        setMobileMenuOpen(false);
                        setSharePopoverOpen(true);
                      }}
                    >
                      <Link2 size={15} strokeWidth={1.5} aria-hidden="true" />
                      <span>Chia sẻ link</span>
                    </button>

                    <button
                      type="button"
                      className="vm-btn vm-btn-sm vm-btn-ink"
                      aria-label="Lưu ảnh"
                      onClick={() => {
                        sacredAudio.playWoodblockTap();
                        setMobileMenuOpen(false);
                        setIsPosterModalOpen(true);
                      }}
                    >
                      <Printer size={15} strokeWidth={1.5} aria-hidden="true" />
                      <span>Lưu ảnh lá số</span>
                    </button>
                  </>
                )}
              </div>
            </m.div>
          )}
        </AnimatePresence>

        {/* Clean Hairline Privacy Share Popover */}
        <AnimatePresence>
          {sharePopoverOpen && (
            <m.div
              id="vm-share-popover"
              className="vm-header-popover vm-interactive-panel"
              role="dialog"
              aria-label="Tùy chọn chia sẻ liên kết riêng tư"
              initial={shouldReduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.16,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  paddingBottom: '0.5rem',
                  borderBottom: '1px solid var(--border-fine)',
                }}
              >
                <strong style={{ fontSize: '0.9375rem', color: 'var(--ink-deep)' }}>
                  Chia sẻ lá số riêng tư
                </strong>
                <button
                  type="button"
                  className="vm-btn vm-btn-sm"
                  style={{ minWidth: '44px', minHeight: '44px', padding: '0 0.5rem' }}
                  aria-label="Đóng hộp chia sẻ liên kết"
                  onClick={() => setSharePopoverOpen(false)}
                >
                  <X size={16} strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>

              <p
                style={{
                  margin: 0,
                  fontSize: '0.875rem',
                  color: 'var(--ink-secondary)',
                  lineHeight: 1.55,
                }}
              >
                Thông tin hồ sơ được gói gọn trong đường link trên trình duyệt, không lưu lên máy
                chủ.
              </p>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  minHeight: '44px',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color: 'var(--ink-deep)',
                  cursor: 'pointer',
                  padding: '0.25rem 0.5rem',
                  border: '1px solid var(--border-fine)',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-recessed)',
                }}
              >
                <input
                  type="checkbox"
                  checked={maskShareName}
                  onChange={(e) => setMaskShareName(e.target.checked)}
                  style={{ width: '18px', height: '18px', accentColor: 'var(--vermilion-anchor)' }}
                />
                <span>Ẩn họ tên thật khi chia sẻ</span>
              </label>

              <button
                type="button"
                className="vm-btn vm-btn-primary"
                style={{ width: '100%' }}
                onClick={() => handleCopyShareUrl(maskShareName)}
              >
                {copiedUrlToast ? (
                  <Check size={16} strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <Link2 size={16} strokeWidth={1.5} aria-hidden="true" />
                )}
                <span>{copiedUrlToast ? 'Đã sao chép link!' : 'Sao chép link chia sẻ'}</span>
              </button>
            </m.div>
          )}
        </AnimatePresence>

        <main className="vm-main" id="top">
          <AnimatePresence mode="wait">
            {/* Opacity-only realm transition — ZERO transform so position: sticky on .vm-3d-viewport-anchor works cleanly */}
            <m.div
              key={`${activeRealm}-${isCalibrationOpen ? 'tray' : 'sanctuary'}`}
              initial={shouldReduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.2,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {/* REALM I: Sảnh Thiên Thời 3D (Single Sacred Vertical Axis) */}
              {activeRealm === 'thien-thoi' && !isCalibrationOpen && (
                <ThienThoiThresholdOverlay
                  thienThoi={liveThienThoi}
                  hasActiveProfile={hasBirthProfile}
                  activeProfileName={profile.fullName}
                  stageSlotRef={stageSlotRef}
                  onOpenCalibration={() => {
                    setRealmNotice(null);
                    setIsCalibrationOpen(true);
                  }}
                  onResumeReading={() => navigateToRealm('tu-vi', 3, false)}
                  onOpenQuickDivination={() => {
                    navigateToRealm('gieo-que', step, false);
                    handleCastThreeCoins();
                  }}
                  onSelectPreset={(presetProfile) => {
                    setProfile({ ...presetProfile, hasBirthDate: true, hasBirthTime: true });
                    setCustomCoinLines(null);
                    navigateToRealm('tu-vi', 3, false);
                  }}
                />
              )}

              {/* REALM II: Calibration Form Tray (0px 3D reservation on mobile for soft-keyboard safety) */}
              {activeRealm === 'thien-thoi' && isCalibrationOpen && (
                <Step1Calibration
                  profile={profile}
                  temporal={bundle?.temporal ?? null}
                  isLunarDivergentVnCn={
                    bundle
                      ? bundle.temporal.lunarVn.lunarDay !== bundle.temporal.lunarCn.lunarDay ||
                        bundle.temporal.lunarVn.lunarMonth !== bundle.temporal.lunarCn.lunarMonth ||
                        bundle.temporal.lunarVn.isLeapMonth !== bundle.temporal.lunarCn.isLeapMonth
                      : false
                  }
                  showScholarlyXRay={showScholarlyXRay}
                  showChartPreview={showChartPreviewInStep1}
                  inlineNotice={realmNotice}
                  onToggleChartPreview={() => setShowChartPreviewInStep1((v) => !v)}
                  onCloseTray={() => {
                    setRealmNotice(null);
                    setIsCalibrationOpen(false);
                  }}
                  onSealChargeChange={setSealCharge}
                  onUpdateProfile={updateProfile}
                  onSelectPreset={(presetProfile) => {
                    setRealmNotice(null);
                    setProfile({ ...presetProfile, hasBirthDate: true, hasBirthTime: true });
                    setCustomCoinLines(null);
                  }}
                  onResetBlank={() => {
                    setRealmNotice(null);
                    setProfile(createBlankBirthProfile());
                    setCustomCoinLines(null);
                    setShowChartPreviewInStep1(false);
                    setBundle(null);
                    setLoadedBundleKey(null);
                    loadedBundleKeyRef.current = null;
                    setRectificationVm(null);
                    setLoadedRectKey(null);
                    setXRayOpen(false);
                    if (typeof window !== 'undefined') {
                      window.history.replaceState(null, '', window.location.pathname);
                    }
                  }}
                  onProceedStep2={() => {
                    setRealmNotice(null);
                    setSealCharge(0);
                    navigateToRealm('khao-gio', 2, false);
                  }}
                  onSkipToStep3={() => {
                    setRealmNotice(null);
                    setSealCharge(0);
                    if (profile.hourCertaintyMode === 'EXACT_TIME') {
                      updateProfile({ hospitalVerifiedHour: true });
                      navigateToRealm('tu-vi', 3, false);
                    }
                  }}
                />
              )}

              {/* REALM III: Unified 40/60 Split — 12 Đèn Dầu Sinh Thần 3D & Blind Birth-Hour Rectification */}
              {activeRealm === 'khao-gio' && (
                <div className="vm-tuvi-spatial-split">
                  <aside
                    className="vm-3d-viewport-anchor"
                    aria-label="Khung tương tác 12 Đèn Dầu Sinh Thần 3D"
                  >
                    <div ref={stageSlotRef} className="vm-stage-slot" aria-hidden="true" />

                    <div className="vm-card vm-dock-card">
                      <div className="vm-dock-header-row">
                        <span className="vm-badge vm-badge-gold">12 Đèn Dầu Sinh Thần 3D</span>
                        {freshRectVm && (
                          <span className="mono" style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--vermilion-ink)' }}>
                            {freshRectVm.topProbabilityPct.toFixed(1)}%
                          </span>
                        )}
                      </div>
                      <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                        Độ sáng 12 ngọn bấc hội tụ dần theo từng mốc trải nghiệm cuộc đời.
                      </p>
                    </div>
                  </aside>

                  <div className="vm-sheet-column">
                    <h1 className="vm-sr-only">Khảo giờ sinh thần</h1>
                    {rectError && !rectLoading && freshRectVm && (
                      <div
                        className="vm-callout vm-callout-vermilion"
                        role="alert"
                        style={{
                          marginBottom: '0.85rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.75rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span>{rectError}</span>
                        <button
                          type="button"
                          className="vm-btn vm-btn-sm"
                          onClick={() => setRetrySeed((n) => n + 1)}
                        >
                          Thử lại
                        </button>
                      </div>
                    )}
                    {freshRectVm ? (
                      <Step2Rectification
                        rectification={freshRectVm}
                        userAge={userAge}
                        birthInputBranch={bundle?.temporal.trueSolarTime.shichenBranch ?? 0}
                        hourCertaintyMode={profile.hourCertaintyMode}
                        showScholarlyXRay={showScholarlyXRay}
                        onAnswerQuestion={(qId, optId) => {
                          if (rectLoading) return;
                          updateProfile({ hospitalVerifiedHour: false, lockedShichenBranch: null });
                          setPulseTrigger((c) => c + 1);
                          wakeSanctuaryLoop(900);
                          setRectAnswers((prev) => [...prev, { questionId: qId, optionId: optId }]);
                        }}
                        onConfirmHospitalHour={() => {
                          if (profile.hourCertaintyMode === 'EXACT_TIME') {
                            sacredAudio.playSealImpact();
                            updateProfile({ hospitalVerifiedHour: true, lockedShichenBranch: null });
                            setPulseTrigger((c) => c + 1);
                            wakeSanctuaryLoop(900);
                          }
                        }}
                        onManualLockBranch={(branchIdx) => {
                          updateProfile({ hospitalVerifiedHour: false, lockedShichenBranch: branchIdx });
                          setPulseTrigger((c) => c + 1);
                          wakeSanctuaryLoop(900);
                        }}
                        onResetRectification={() => {
                          updateProfile({ hospitalVerifiedHour: false, lockedShichenBranch: null });
                          setRectAnswers([]);
                        }}
                        onProceedStep3={() => navigateToRealm('tu-vi', 3, false)}
                      />
                    ) : (
                      <div className="vm-card">
                        {rectError && !rectLoading ? (
                          <div
                            role="alert"
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '1rem',
                              flexWrap: 'wrap',
                            }}
                          >
                            <span>{rectError}</span>
                            <button
                              type="button"
                              className="vm-btn vm-btn-sm"
                              onClick={() => setRetrySeed((n) => n + 1)}
                            >
                              Thử lại
                            </button>
                          </div>
                        ) : (
                          <span>Đang chuẩn bị 12 Đèn Dầu Sinh Thần &amp; câu hỏi khảo giờ sinh...</span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* REALM IV: Unified 40/60 Split — 12 Lá Kim Sách 3D Orbit + Sắc Phong Scroll Reader */}
              {activeRealm === 'tu-vi' && (
                freshBundle && activePalace && freshRectVm ? (
                  <div className="vm-tuvi-spatial-split">
                    <aside
                      className="vm-3d-viewport-anchor"
                      aria-label="Khung tương tác 12 Lá Kim Sách 3D"
                    >
                      <div
                        ref={stageSlotRef}
                        className={`vm-stage-slot ${
                          isMobileViewport && mobileStageCollapsed ? 'is-collapsed' : ''
                        }`}
                        aria-hidden="true"
                      />

                      <div
                        className="vm-card vm-dock-card"
                        onPointerDown={(e) => {
                          dockSwipeStartXRef.current = e.clientX;
                        }}
                        onPointerUp={(e) => {
                          if (dockSwipeStartXRef.current === null) return;
                          const dx = e.clientX - dockSwipeStartXRef.current;
                          dockSwipeStartXRef.current = null;
                          if (Math.abs(dx) >= 38) {
                            const dir = dx < 0 ? 1 : -1;
                            sacredAudio.playSwipeWhoosh(dir);
                            handleSelectBranchSpatial(selectedBranch + dir);
                          }
                        }}
                        onPointerCancel={() => {
                          dockSwipeStartXRef.current = null;
                        }}
                      >
                        <div className="vm-dock-nav-row">
                          <button
                            type="button"
                            className="vm-btn vm-btn-sm"
                            aria-label="Xoay sang lá trước trên Kim Sách 3D"
                            onClick={() => {
                              sacredAudio.playSwipeWhoosh(-1);
                              handleSelectBranchSpatial(selectedBranch - 1);
                            }}
                          >
                            <ArrowLeft size={15} strokeWidth={1.5} aria-hidden="true" />
                            <span>Lá trước</span>
                          </button>

                          <div style={{ textAlign: 'center', fontWeight: 700, fontSize: '0.875rem' }}>
                            <div>
                              {activePalace.palaceName} ({activePalace.branchVi})
                            </div>
                            <div
                              className="mono"
                              style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--ink-muted)' }}
                            >
                              Vòng Kim Sách {((selectedBranch % 12) + 12) % 12 + 1}/12
                            </div>
                            <div className="vm-orbit-dots" aria-hidden="true">
                              {Array.from({ length: 12 }, (_, idx) => (
                                <span
                                  key={idx}
                                  className={`vm-orbit-dot ${
                                    idx === (((selectedBranch % 12) + 12) % 12) ? 'active' : ''
                                  }`}
                                />
                              ))}
                            </div>
                          </div>

                          <button
                            type="button"
                            className="vm-btn vm-btn-sm"
                            aria-label="Xoay sang lá kế tiếp trên Kim Sách 3D"
                            onClick={() => {
                              sacredAudio.playSwipeWhoosh(1);
                              handleSelectBranchSpatial(selectedBranch + 1);
                            }}
                          >
                            <span>Lá kế</span>
                            <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
                          </button>
                        </div>

                        <div className="vm-dock-action-grid">
                          <button
                            type="button"
                            className="vm-btn vm-btn-sm"
                            onClick={() => {
                              sacredAudio.playWoodblockTap();
                              navigateToRealm('bat-tu', 3, false);
                            }}
                          >
                            <Columns3 size={15} strokeWidth={1.5} aria-hidden="true" />
                            <span>Tứ Trụ Đá 3D</span>
                          </button>
                          <button
                            type="button"
                            className="vm-btn vm-btn-sm"
                            onClick={() => {
                              sacredAudio.playCoinBounce(0);
                              navigateToRealm('gieo-que', 3, false);
                            }}
                          >
                            <Coins size={15} strokeWidth={1.5} aria-hidden="true" />
                            <span>Gieo Xu 3D</span>
                          </button>
                          {isMobileViewport && (
                            <button
                              type="button"
                              className="vm-btn vm-btn-sm vm-dock-span-full"
                              aria-pressed={mobileStageCollapsed}
                              onClick={() => {
                                sacredAudio.playWoodblockTap();
                                setMobileStageCollapsedState((c) => !c);
                              }}
                            >
                              {mobileStageCollapsed ? (
                                <ChevronDown size={15} strokeWidth={1.5} aria-hidden="true" />
                              ) : (
                                <ChevronUp size={15} strokeWidth={1.5} aria-hidden="true" />
                              )}
                              <span>{mobileStageCollapsed ? 'Hiện 3D' : 'Thu gọn 3D'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </aside>

                    <div className="vm-sheet-column">
                      <SacPhongScrollReader
                        profile={profile}
                        bundle={freshBundle}
                        rectification={freshRectVm}
                        selectedBranch={selectedBranch}
                        onSelectBranch={handleSelectBranchSpatial}
                        onOpenClassicGrid={handleOpenClassicGridSection}
                        showScholarlyXRay={showScholarlyXRay}
                        onOpenXRay={() => setXRayOpen(true)}
                        onOpenExportPoster={() => setIsPosterModalOpen(true)}
                        onOpenShare={() => {
                          setMobileMenuOpen(false);
                          setSharePopoverOpen((open) => !open);
                        }}
                        onCopyTextDossier={handleCopyTextDossier}
                        copiedToast={copiedDossierToast}
                        scrollTheme={theme}
                        onChangeScrollTheme={setTheme}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="vm-card">
                    {bundleError && !bundleLoading ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                        <span>{bundleError}</span>
                        <button type="button" className="vm-btn vm-btn-sm" onClick={() => setRetrySeed((n) => n + 1)}>
                          Thử lại
                        </button>
                      </div>
                    ) : (
                      <span>Đang lập lá số và đối chiếu cổ thư trên máy chủ...</span>
                    )}
                  </div>
                )
              )}

              {/* REALM V: Unified 40/60 Split — Gieo 3 Đồng Xu Cảnh Hưng 3D & 4 Bia Đá Tứ Trụ 3D */}
              {(activeRealm === 'bat-tu' || activeRealm === 'gieo-que') && (
                bundle ? (
                  <div className="vm-tuvi-spatial-split">
                    <aside
                      className="vm-3d-viewport-anchor"
                      aria-label="Khung tương tác Bia Đá Tứ Trụ và Đồng Xu Cảnh Hưng 3D"
                    >
                      <div ref={stageSlotRef} className="vm-stage-slot" aria-hidden="true" />

                      <div className="vm-card vm-dock-card">
                        <div className="vm-dock-header-row">
                          <span className="vm-section-index">
                            {activeRealm === 'gieo-que'
                              ? '3 ĐỒNG XU CẢNH HƯNG THÔNG BẢO 3D'
                              : '4 BIA ĐÁ THANH HÓA TỨ TRỤ 3D'}
                          </span>
                        </div>

                        <div className="vm-dock-action-grid">
                          <button
                            type="button"
                            className={`vm-btn vm-btn-sm ${activeRealm === 'gieo-que' ? 'vm-btn-primary' : ''}`}
                            onClick={() => {
                              setActiveRealm('gieo-que');
                              sacredAudio.playCoinBounce(1);
                              handleCastThreeCoins();
                              setRealm5DetailTrigger((n) => n + 1);
                            }}
                          >
                            <Coins size={15} strokeWidth={1.5} aria-hidden="true" />
                            <span>Tung 3 Xu Cảnh Hưng 3D</span>
                          </button>

                          <button
                            type="button"
                            className={`vm-btn vm-btn-sm ${activeRealm === 'bat-tu' ? 'vm-btn-ink' : ''}`}
                            onClick={() => {
                              sacredAudio.playWoodblockTap();
                              setActiveRealm('bat-tu');
                              wakeSanctuaryLoop(900);
                            }}
                          >
                            <Columns3 size={15} strokeWidth={1.5} aria-hidden="true" />
                            <span>Ngắm 4 Bia Đá Tứ Trụ</span>
                          </button>

                          {hasBirthProfile && (
                            <button
                              type="button"
                              className="vm-btn vm-btn-sm vm-dock-span-full"
                              onClick={() => {
                                sacredAudio.playWoodblockTap();
                                navigateToRealm('tu-vi', 3, false);
                              }}
                            >
                              <ArrowLeft size={15} strokeWidth={1.5} aria-hidden="true" />
                              <span>Về Sắc Phong Tử Vi</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </aside>

                    <div className="vm-card vm-sheet-column">
                      <Suspense fallback={<div style={{ padding: '1rem' }}>Đang mở Bát Tự &amp; Chu Dịch...</div>}>
                        <BaziLiuyaoPanel
                          mode="realm5"
                          activeSection={activeRealm === 'bat-tu' ? 'bat-tu' : 'gieo-que'}
                          onChangeSection={(sec) => {
                            setActiveRealm(sec);
                            wakeSanctuaryLoop(900);
                          }}
                          revealDetailTrigger={realm5DetailTrigger}
                          bazi={bundle.bazi}
                          liuyao={bundle.liuyao}
                          castMode={customCoinLines ? 'coin-cast' : 'mai-hoa'}
                          showScholarlyXRay={showScholarlyXRay}
                          defaultLiuyaoOpen={activeRealm === 'gieo-que'}
                          hasBirthDate={hasBirthProfile}
                          onOpenCalibration={() => navigateToRealm('thien-thoi', 1, true)}
                          onCastMaiHoa={() => {
                            setCustomCoinLines(null);
                            setInquiryNowMs(Date.now());
                            setPulseTrigger((c) => c + 1);
                            wakeSanctuaryLoop(900);
                          }}
                          onCastThreeCoins={() => {
                            setActiveRealm('gieo-que');
                            handleCastThreeCoins();
                          }}
                        />
                      </Suspense>
                    </div>
                  </div>
                ) : (
                  <div className="vm-card">
                    {bundleError && !bundleLoading ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                        <span>{bundleError}</span>
                        <button type="button" className="vm-btn vm-btn-sm" onClick={() => setRetrySeed((n) => n + 1)}>
                          Thử lại
                        </button>
                      </div>
                    ) : (
                      <span>Đang tải dữ liệu Bát Tự &amp; Chu Dịch...</span>
                    )}
                  </div>
                )
              )}
            </m.div>
          </AnimatePresence>

          {/* Signature Traditional 2D Charts Workspace (12-Palace 4x4 Grid, Topographic Ring & Bát Tự) */}
          {bundle &&
            ((activeRealm === 'tu-vi' && Boolean(freshBundle)) ||
              (activeRealm === 'thien-thoi' && isCalibrationOpen && showChartPreviewInStep1)) && (
            <section
              className="vm-card"
              style={{ marginTop: '1.35rem' }}
              aria-labelledby="signature-visual-heading"
            >
              <div className="vm-card-header">
                <div>
                  <h2 id="signature-visual-heading" className="vm-section-title">
                    {profile.fullName.trim()
                      ? `Mệnh Đồ & Tinh Bàn · ${profile.fullName.trim()}`
                      : 'Mệnh Đồ & Tinh Bàn Cá Nhân'}
                  </h2>
                  <p className="vm-subtitle">
                    Đối chiếu trực quan vòng thiên bàn 12 cung, bản đồ lá số 4×4 truyền thống và Tứ Trụ – Lục Hào trên cùng một mặt khắc.
                  </p>
                </div>

                <div
                  className="vm-tab-list"
                  role="tablist"
                  aria-label="Chế độ hiển thị bản đồ lá số"
                >
                  {visualTabs.map((tab) => {
                    const Icon = tab.icon;
                    const isSelected = visualTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isSelected}
                        className={`vm-tab-btn ${isSelected ? 'active' : ''}`}
                        onClick={() => {
                          sacredAudio.playWoodblockTap();
                          setVisualTab(tab.id);
                        }}
                      >
                        {isSelected && (
                          <m.span
                            layoutId="visual-tab-pill"
                            className="vm-tab-pill"
                            transition={
                              shouldReduceMotion
                                ? { duration: 0 }
                                : { type: 'spring', stiffness: 320, damping: 30 }
                            }
                          />
                        )}
                        <Icon size={15} strokeWidth={1.5} aria-hidden="true" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <Suspense fallback={<div style={{ padding: '1.25rem 0', color: 'var(--ink-secondary)' }}>Đang mở bản đồ lá số...</div>}>
                {visualTab === 'topographic' && (
                  <TopographicTimeRing
                    sheet={bundle.activeSheet}
                    temporal={bundle.temporal}
                    selectedBranch={selectedBranch}
                    locationName={bundle.temporal.location.canonicalName}
                    showScholarlyXRay={showScholarlyXRay}
                    onSelectBranch={handleSelectBranchSpatial}
                  />
                )}

                {visualTab === 'editorial-sheet' && (
                  <PalaceEditorialSheet
                    profileName={profile.fullName}
                    gender={profile.gender}
                    sheet={bundle.activeSheet}
                    temporal={bundle.temporal}
                    provenanceChips={bundle.allProvenanceChips}
                    showScholarlyXRay={showScholarlyXRay}
                    consensusMode={bundle.consensusMode}
                    hasSihuaFork={bundle.hasSihuaFork}
                    forkedStars={bundle.forkedStars}
                    activeSilo={profile.activeSilo}
                    targetYear={profile.targetYear}
                    selectedBranch={selectedBranch}
                    chartSha256={bundle.chartSha256}
                    showDualDiff={showDualDiff}
                    onToggleSilo={(silo) => updateProfile({ activeSilo: silo })}
                    onToggleDualDiff={() => setShowDualDiff((d) => !d)}
                    onChangeTargetYear={(yr) => updateProfile({ targetYear: yr })}
                    onSelectBranch={handleSelectBranchSpatial}
                  />
                )}

                {visualTab === 'bazi-liuyao' && (
                  <BaziLiuyaoPanel
                    mode="stacked"
                    bazi={bundle.bazi}
                    liuyao={bundle.liuyao}
                    castMode={customCoinLines ? 'coin-cast' : 'mai-hoa'}
                    showScholarlyXRay={showScholarlyXRay}
                    hasBirthDate={hasBirthProfile}
                    onOpenCalibration={() => navigateToRealm('thien-thoi', 1, true)}
                    onCastMaiHoa={() => {
                      setCustomCoinLines(null);
                      setInquiryNowMs(Date.now());
                    }}
                    onCastThreeCoins={handleCastThreeCoins}
                  />
                )}
              </Suspense>
            </section>
          )}

          {/* Sacred Sanctuary Colophon Footer */}
          <footer
            style={{
              marginTop: '2.25rem',
              border: '1px solid var(--border-fine)',
              background: 'var(--bg-surface)',
              borderRadius: 'var(--radius-md)',
              padding: '0.95rem 1.2rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.9rem',
              fontSize: '0.8125rem',
              color: 'var(--ink-secondary)',
            }}
          >
            <div>
              <strong style={{ fontFamily: 'var(--font-display)', letterSpacing: '0.02em', color: 'var(--astral-gold-ink)' }}>
                Vận Mệnh · Tĩnh Thất Quan Tượng
              </strong>{' '}
              — Miễn phí trọn đời · Hồ sơ lưu cục bộ trên thiết bị; máy chủ chỉ tính toán tức thời, không lưu dữ liệu cá nhân.
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                {bundle
                  ? `${bundle.totalKbRulesLoaded} quy tắc cổ thư · ${bundle.totalQuestionsLoaded} câu hỏi tìm giờ sinh`
                  : 'Máy chủ tính toán tức thời · Không lưu dữ liệu cá nhân'}
              </span>
              <button
                type="button"
                data-testid="donate-trigger"
                className="vm-btn vm-btn-sm"
                onClick={() => setIsDonateModalOpen(true)}
              >
                <Heart size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Ủng hộ dự án (Miễn phí)</span>
              </button>
              {bundle && (
                <button
                  type="button"
                  className="vm-btn vm-btn-sm"
                  aria-expanded={xRayOpen}
                  onClick={() => setXRayOpen(true)}
                >
                  <BookOpenCheck size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Kiểm chứng Học thuật &amp; Cổ thư gốc</span>
                </button>
              )}
              <button
                type="button"
                className={`vm-btn vm-btn-sm ${showScholarlyXRay ? 'vm-btn-ink' : ''}`}
                aria-pressed={showScholarlyXRay}
                onClick={() => setShowScholarlyXRay((v) => !v)}
              >
                <BookOpenCheck size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>
                  {showScholarlyXRay ? 'Đang bật ghi chú học thuật' : 'Hiển thị ghi chú học thuật'}
                </span>
              </button>
            </div>
          </footer>
        </main>
      </div>

      {/* Modals & Drawers */}
      {isPosterModalOpen && bundle && (
        <Suspense fallback={null}>
          <RetinaPosterModal
            isOpen={isPosterModalOpen}
            profile={profile}
            bundle={bundle}
            defaultMaskIdentity={maskShareName}
            onClose={() => setIsPosterModalOpen(false)}
          />
        </Suspense>
      )}

      <DonateSection
        variant="modal"
        open={isDonateModalOpen}
        onClose={() => setIsDonateModalOpen(false)}
      />

      {xRayOpen && bundle && (
        <Suspense fallback={null}>
          <ScholarlyXRayDrawer
            open={xRayOpen}
            onClose={() => setXRayOpen(false)}
            bundle={bundle}
            rectification={rectificationVm}
          />
        </Suspense>
      )}

      {isSavedModalOpen && (
        <Suspense fallback={null}>
          <SavedProfilesModal
            isOpen={isSavedModalOpen}
            savedProfiles={savedProfiles}
            currentProfile={profile}
            onSaveCurrent={() => {
              const next = saveProfileToStorage(profile);
              setSavedProfiles(next);
              const saved = next[0];
              if (saved && saved.id !== profile.id && profile.hasBirthDate !== false) {
                setProfile((prev) => ({ ...prev, id: saved.id }));
              }
            }}
            onLoadProfile={(p) => {
              setProfile(normalizeBirthProfile(p));
              navigateToRealm('tu-vi', 3, false);
            }}
            onCompareWithCurrent={(partner) => {
              setHopBanPartnerProfile(normalizeBirthProfile(partner));
              setIsHopBanModalOpen(true);
            }}
            onDeleteProfile={(id) => setSavedProfiles(deleteProfileFromStorage(id))}
            onClose={() => setIsSavedModalOpen(false)}
          />
        </Suspense>
      )}

      {isHopBanModalOpen && (
        <Suspense fallback={null}>
          <HopBanModal
            isOpen={isHopBanModalOpen}
            currentProfile={profile}
            savedProfiles={savedProfiles}
            initialPartnerProfile={hopBanPartnerProfile}
            onClose={() => setIsHopBanModalOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
