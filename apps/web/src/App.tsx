import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  Bookmark,
  Check,
  Coins,
  Columns3,
  Compass,
  Grid2X2,
  Heart,
  Link2,
  Printer,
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
import type { LiuyaoLineValue } from '@sovana/kernel';
import { BaziLiuyaoPanel } from './components/BaziLiuyaoPanel';
import { DonateSection } from './components/DonateSection';
import { PalaceEditorialSheet } from './components/PalaceEditorialSheet';
import { SacPhongScrollReader } from './components/SacPhongScrollReader';
import { ScholarlyXRayDrawer } from './components/ScholarlyXRayDrawer';
import { Step1Calibration } from './components/Step1Calibration';
import { Step2Rectification } from './components/Step2Rectification';
import { ThienThoiThresholdOverlay } from './components/ThienThoiThresholdOverlay';
import { TopographicTimeRing } from './components/TopographicTimeRing';
import {
  buildRectificationViewModel,
  compile12CandidateCharts,
  computeFullWebBundle,
  initWebRectificationSession,
  normalizeTemporalSafe,
  preloadRectificationBank,
  preloadVanmenhKb,
  stepWebRectificationAnswer,
} from './lib/engineBridge';
import { computeLiveThienThoi, detectSacredQualityProfile } from './lib/qualityGovernor';
import { sacredAudio } from './lib/sacredAudio';
import { buildPlainTextDossier } from './lib/textDossier';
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
  const [maskShareName, setMaskShareName] = useState(() => initialFromUrl?.maskName ?? false);
  const [customCoinLines, setCustomCoinLines] = useState<LiuyaoLineValue[] | null>(null);
  const [savedProfiles, setSavedProfiles] = useState<BirthProfileState[]>(() => loadSavedProfiles());
  const [isSavedModalOpen, setIsSavedModalOpen] = useState(false);
  const [isPosterModalOpen, setIsPosterModalOpen] = useState(false);
  const [isDonateModalOpen, setIsDonateModalOpen] = useState(false);
  const [showChartPreviewInStep1, setShowChartPreviewInStep1] = useState(false);
  const [copiedDossierToast, setCopiedDossierToast] = useState(false);
  const [copiedUrlToast, setCopiedUrlToast] = useState(false);
  const [asyncDataVersion, setAsyncDataVersion] = useState(0);
  const [inquiryNowMs, setInquiryNowMs] = useState<number>(() => Date.now());
  const [thienThoiNowMs, setThienThoiNowMs] = useState<number>(() => Date.now());

  // 3D Sanctuary sensory state
  const [sealCharge, setSealCharge] = useState(0);
  const [pulseTrigger, setPulseTrigger] = useState(0);
  const [coinCastTrigger, setCoinCastTrigger] = useState(0);
  const [audioEnabled, setAudioEnabled] = useState(() => sacredAudio.isEnabled());

  const qualityProfile = useMemo(
    () => detectSacredQualityProfile(Boolean(shouldReduceMotion)),
    [shouldReduceMotion],
  );

  const liveThienThoi = useMemo(
    () => computeLiveThienThoi(new Date(thienThoiNowMs)),
    [thienThoiNowMs],
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setThienThoiNowMs(Date.now());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([preloadVanmenhKb(), preloadRectificationBank()]).then(() => {
      if (!cancelled) {
        setAsyncDataVersion((v) => v + 1);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const currentYear = new Date().getFullYear();
  const userAge = Math.max(1, currentYear - profile.year);

  const candidateCharts = useMemo(
    () => compile12CandidateCharts(profile),
    [
      profile.year,
      profile.month,
      profile.day,
      profile.birthLocation,
      profile.gender,
      profile.targetYear,
      profile.calendarMode,
      profile.leapMonthPolicy,
      profile.lateZiPolicy,
    ],
  );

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

  const [rectSeedPair, setRectSeedPair] = useState(() => {
    const initialTemporal = normalizeTemporalSafe(profile);
    const session = initWebRectificationSession(profile, candidateCharts, userAge, initialTemporal);
    return {
      key: seedKey,
      bankVersion: asyncDataVersion,
      session,
      state: session.state,
      initialEntropy: session.state.entropyMillibits,
    };
  });

  useEffect(() => {
    const needsReseed =
      rectSeedPair.key !== seedKey ||
      (rectSeedPair.bankVersion !== asyncDataVersion && rectSeedPair.state.answers.length === 0);
    if (needsReseed) {
      const nextTemporal = normalizeTemporalSafe(profile);
      const session = initWebRectificationSession(profile, candidateCharts, userAge, nextTemporal);
      setRectSeedPair({
        key: seedKey,
        bankVersion: asyncDataVersion,
        session,
        state: session.state,
        initialEntropy: session.state.entropyMillibits,
      });
    }
  }, [
    seedKey,
    asyncDataVersion,
    profile,
    candidateCharts,
    rectSeedPair.key,
    rectSeedPair.bankVersion,
    rectSeedPair.state.answers.length,
    userAge,
  ]);

  const bundle = useMemo(
    () => computeFullWebBundle(profile, customCoinLines, rectSeedPair.state, inquiryNowMs),
    [profile, customCoinLines, rectSeedPair.state, asyncDataVersion, inquiryNowMs],
  );

  const [selectedBranch, setSelectedBranch] = useState<number>(() => bundle.activeSheet.menhBranch);

  useEffect(() => {
    setSelectedBranch(bundle.activeSheet.menhBranch);
  }, [bundle.activeSheet.menhBranch]);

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
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (!sharePopoverOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setSharePopoverOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sharePopoverOpen]);

  const rectificationVm = useMemo(
    () =>
      buildRectificationViewModel(
        rectSeedPair.state,
        rectSeedPair.initialEntropy,
        profile.hourCertaintyMode === 'EXACT_TIME' && profile.hospitalVerifiedHour,
        profile.lockedShichenBranch,
        bundle.temporal.trueSolarTime.shichenBranch,
        rectSeedPair.session.compiledBank,
        profile.hourCertaintyMode,
      ),
    [
      rectSeedPair.state,
      rectSeedPair.initialEntropy,
      rectSeedPair.session.compiledBank,
      profile.hourCertaintyMode,
      profile.hospitalVerifiedHour,
      profile.lockedShichenBranch,
      bundle.temporal.trueSolarTime.shichenBranch,
      asyncDataVersion,
    ],
  );

  function updateProfile(patch: Partial<BirthProfileState>) {
    setProfile((prev) => ({ ...prev, ...patch }));
  }

  function navigateToRealm(nextRealm: SacredRealm, nextStep?: JourneyStep, openTray = false) {
    setActiveRealm(nextRealm);
    if (nextStep) {
      setStep(nextStep);
    }
    setIsCalibrationOpen(openTray);
    setPulseTrigger((c) => c + 1);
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
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(shareUrl);
    }
    setCopiedUrlToast(true);
    setTimeout(() => setCopiedUrlToast(false), 2400);
  }

  function handleCopyTextDossier() {
    const text = buildPlainTextDossier(profile, bundle, rectificationVm, {
      maskIdentity: maskShareName,
    });
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text);
    }
    setCopiedDossierToast(true);
    setTimeout(() => setCopiedDossierToast(false), 2600);
  }

  function handleSelectBranchSpatial(branchIdx: number) {
    const normalized = ((Math.trunc(branchIdx) % 12) + 12) % 12;
    sacredAudio.playBronzeDetent();
    sacredAudio.playBellHarmonic(normalized, 0.045);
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

  const hasBirthProfile = profile.hasBirthDate !== false;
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
    bundle.activeSheet.palacesByBranch[selectedBranch] ??
    bundle.activeSheet.palacesByBranch[bundle.activeSheet.menhBranch]!;

  return (
    <div style={{ position: 'relative', minHeight: '100dvh' }}>
      {/* Persistent 3D Vietnamese Sanctuary Stage */}
      <div className={`vm-sanctuary-stage ${isReadingFocused ? 'dimmed' : ''}`}>
        <Suspense fallback={null}>
          <SacredSanctuaryCanvas
            activeRealm={activeRealm}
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
            sheet={bundle.activeSheet}
            bazi={bundle.bazi}
            liuyao={bundle.liuyao}
            rectification={rectificationVm}
            quality={qualityProfile}
            shichenBranch={
              hasBirthProfile
                ? bundle.temporal.trueSolarTime.shichenBranch
                : liveThienThoi.shichenBranch
            }
          />
        </Suspense>
      </div>

      {/* Foreground Spatial HUD & Sacred Scroll Layer */}
      <div className="vm-ui-layer">
        <header className="vm-header">
          <div className="vm-header-inner">
            <a
              href="#top"
              className="vm-brand"
              style={{ minHeight: '44px' }}
              onClick={(e) => {
                e.preventDefault();
                sacredAudio.playWoodblockTap();
                navigateToRealm('thien-thoi', 1, false);
              }}
            >
              <img
                src="/brand/vanmenh-mark.svg"
                alt="Biểu tượng Vận Mệnh"
                className="vm-brand-mark"
              />
              <div>
                <h1 className="vm-brand-title">VẬN MỆNH</h1>
                <div className="vm-brand-sub">
                  <span>Tĩnh Thất Quan Tượng Đại Việt</span>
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
                        navigateToRealm('thien-thoi', 1, false);
                        return;
                      }
                      if (item.id === 'ngay-sinh') {
                        navigateToRealm('thien-thoi', 1, true);
                        return;
                      }
                      if (item.id === 'gieo-que') {
                        navigateToRealm(hasBirthProfile ? 'bat-tu' : 'gieo-que', step, false);
                        return;
                      }
                      if (!hasBirthProfile) {
                        navigateToRealm('thien-thoi', 1, true);
                        window.setTimeout(() => {
                          document.getElementById('vm-day')?.focus();
                        }, 60);
                        return;
                      }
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

            {/* Header Utility Bar: Audio Chime + Tàng Thư Các + Share + Poster */}
            <div className="vm-header-actions">
              <button
                type="button"
                className={`vm-btn vm-btn-sm ${audioEnabled ? 'vm-btn-ink' : ''}`}
                aria-label="Âm thanh tĩnh thất"
                aria-pressed={audioEnabled}
                onClick={() => {
                  const next = sacredAudio.toggle();
                  setAudioEnabled(next);
                }}
              >
                {audioEnabled ? (
                  <Volume2 size={15} strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <VolumeX size={15} strokeWidth={1.5} aria-hidden="true" />
                )}
                <span className="vm-header-action-label">Âm thanh</span>
              </button>

              <button
                type="button"
                className="vm-btn vm-btn-sm"
                aria-label={`Đã lưu (${savedProfiles.length})`}
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  setIsSavedModalOpen(true);
                }}
              >
                <Bookmark size={15} strokeWidth={1.5} aria-hidden="true" />
                <span className="vm-header-action-label">Đã lưu ({savedProfiles.length})</span>
              </button>

              <button
                type="button"
                className="vm-btn vm-btn-sm"
                aria-label={copiedUrlToast ? 'Đã chép!' : 'Chia sẻ'}
                aria-expanded={sharePopoverOpen}
                aria-controls="vm-share-popover"
                onClick={() => {
                  sacredAudio.playWoodblockTap();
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
                className="vm-btn vm-btn-sm vm-btn-ink"
                aria-label="Lưu ảnh"
                onClick={() => {
                  sacredAudio.playWoodblockTap();
                  setIsPosterModalOpen(true);
                }}
              >
                <Printer size={15} strokeWidth={1.5} aria-hidden="true" />
                <span className="vm-header-action-label">Lưu ảnh</span>
              </button>
            </div>
          </div>
        </header>

        {/* Clean Hairline Privacy Share Popover */}
        <AnimatePresence>
          {sharePopoverOpen && (
            <m.div
              id="vm-share-popover"
              className="vm-interactive-panel"
              role="dialog"
              aria-label="Tùy chọn chia sẻ liên kết riêng tư"
              initial={shouldReduceMotion ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.16,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{
                position: 'fixed',
                top: '5rem',
                right: '1rem',
                width: 'min(340px, calc(100vw - 2rem))',
                zIndex: 70,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-strong)',
                borderRadius: 'var(--radius-md)',
                boxShadow: 'var(--shadow-popover)',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem',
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
            <m.div
              key={`${activeRealm}-${isCalibrationOpen ? 'tray' : 'sanctuary'}`}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{
                duration: shouldReduceMotion ? 0 : 0.22,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {/* REALM I: Sảnh Thiên Thời 3D (Zero-Form Entry) */}
              {activeRealm === 'thien-thoi' && !isCalibrationOpen && (
                <ThienThoiThresholdOverlay
                  thienThoi={liveThienThoi}
                  hasActiveProfile={hasBirthProfile}
                  activeProfileName={profile.fullName}
                  onOpenCalibration={() => setIsCalibrationOpen(true)}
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

              {/* REALM II: Frosted Lacquer Calibration Tray over Live 3D Hỗn Thiên Rings */}
              {activeRealm === 'thien-thoi' && isCalibrationOpen && (
                <Step1Calibration
                  profile={profile}
                  temporal={bundle.temporal}
                  isLunarDivergentVnCn={
                    bundle.temporal.lunarVn.lunarDay !== bundle.temporal.lunarCn.lunarDay ||
                    bundle.temporal.lunarVn.lunarMonth !== bundle.temporal.lunarCn.lunarMonth ||
                    bundle.temporal.lunarVn.isLeapMonth !== bundle.temporal.lunarCn.isLeapMonth
                  }
                  showScholarlyXRay={showScholarlyXRay}
                  showChartPreview={showChartPreviewInStep1}
                  onToggleChartPreview={() => setShowChartPreviewInStep1((v) => !v)}
                  onCloseTray={() => setIsCalibrationOpen(false)}
                  onSealChargeChange={setSealCharge}
                  onUpdateProfile={updateProfile}
                  onSelectPreset={(presetProfile) => {
                    setProfile({ ...presetProfile, hasBirthDate: true, hasBirthTime: true });
                    setCustomCoinLines(null);
                  }}
                  onResetBlank={() => {
                    setProfile(createBlankBirthProfile());
                    setCustomCoinLines(null);
                    setShowChartPreviewInStep1(false);
                    if (typeof window !== 'undefined') {
                      window.history.replaceState(null, '', window.location.pathname);
                    }
                  }}
                  onProceedStep2={() => {
                    setSealCharge(0);
                    navigateToRealm('khao-gio', 2, false);
                  }}
                  onSkipToStep3={() => {
                    setSealCharge(0);
                    if (profile.hourCertaintyMode === 'EXACT_TIME') {
                      updateProfile({ hospitalVerifiedHour: true });
                      navigateToRealm('tu-vi', 3, false);
                    }
                  }}
                />
              )}

              {/* REALM III: 12 Đèn Dầu Sinh Thần 3D & Blind Birth-Hour Rectification */}
              {activeRealm === 'khao-gio' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div
                    style={{
                      minHeight: '195px',
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'center',
                      pointerEvents: 'none',
                    }}
                  >
                    <span className="vm-badge vm-badge-gold">
                      12 Đèn Dầu Sinh Thần 3D · Độ sáng ngọn bấc hội tụ theo từng mốc cuộc đời
                    </span>
                  </div>
                  <Step2Rectification
                    rectification={rectificationVm}
                  userAge={userAge}
                  birthInputBranch={bundle.temporal.trueSolarTime.shichenBranch}
                  hourCertaintyMode={profile.hourCertaintyMode}
                  showScholarlyXRay={showScholarlyXRay}
                  onAnswerQuestion={(qId, optId) => {
                    updateProfile({ hospitalVerifiedHour: false, lockedShichenBranch: null });
                    setPulseTrigger((c) => c + 1);
                    setRectSeedPair((prev) => ({
                      ...prev,
                      state: stepWebRectificationAnswer(
                        prev.state,
                        qId,
                        optId,
                        prev.session.compiledBank,
                      ),
                    }));
                  }}
                  onConfirmHospitalHour={() => {
                    if (profile.hourCertaintyMode === 'EXACT_TIME') {
                      sacredAudio.playSealImpact();
                      updateProfile({ hospitalVerifiedHour: true, lockedShichenBranch: null });
                      setPulseTrigger((c) => c + 1);
                    }
                  }}
                  onManualLockBranch={(branchIdx) => {
                    updateProfile({ hospitalVerifiedHour: false, lockedShichenBranch: branchIdx });
                    setPulseTrigger((c) => c + 1);
                  }}
                  onResetRectification={() => {
                    updateProfile({ hospitalVerifiedHour: false, lockedShichenBranch: null });
                    const freshSession = initWebRectificationSession(
                      profile,
                      candidateCharts,
                      userAge,
                      bundle.temporal,
                    );
                    setRectSeedPair({
                      key: seedKey,
                      bankVersion: asyncDataVersion,
                      session: freshSession,
                      state: freshSession.state,
                      initialEntropy: freshSession.state.entropyMillibits,
                    });
                  }}
                  onProceedStep3={() => navigateToRealm('tu-vi', 3, false)}
                />
                </div>
              )}

              {/* REALM IV: 12 Lá Kim Sách 3D Orbit + 18px Sắc Phong Scroll Reader */}
              {activeRealm === 'tu-vi' && (
                <div className="vm-tuvi-spatial-split">
                  <aside
                    className="vm-3d-viewport-anchor"
                    aria-label="Khung tương tác 12 Lá Kim Sách 3D"
                  >
                    <div className="vm-card" style={{ padding: '0.75rem 0.95rem' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.45rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <button
                          type="button"
                          className="vm-btn vm-btn-sm"
                          aria-label="Xoay sang lá trước trên Kim Sách 3D"
                          onClick={() => handleSelectBranchSpatial(selectedBranch - 1)}
                        >
                          <ArrowLeft size={15} strokeWidth={1.5} aria-hidden="true" />
                          <span>Lá trước</span>
                        </button>

                        <div style={{ textAlign: 'center', fontWeight: 700, fontSize: '0.875rem' }}>
                          {activePalace.palaceName} ({activePalace.branchVi})
                        </div>

                        <button
                          type="button"
                          className="vm-btn vm-btn-sm"
                          aria-label="Xoay sang lá kế tiếp trên Kim Sách 3D"
                          onClick={() => handleSelectBranchSpatial(selectedBranch + 1)}
                        >
                          <span>Lá kế</span>
                          <ArrowRight size={15} strokeWidth={1.5} aria-hidden="true" />
                        </button>
                      </div>

                      <div
                        style={{
                          marginTop: '0.5rem',
                          paddingTop: '0.5rem',
                          borderTop: '1px solid var(--border-fine)',
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '0.4rem',
                        }}
                      >
                        <button
                          type="button"
                          className="vm-btn vm-btn-sm"
                          style={{ flex: '1 1 auto' }}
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
                          style={{ flex: '1 1 auto' }}
                          onClick={() => {
                            sacredAudio.playCoinBounce(0);
                            navigateToRealm('gieo-que', 3, false);
                          }}
                        >
                          <Coins size={15} strokeWidth={1.5} aria-hidden="true" />
                          <span>Gieo Xu 3D</span>
                        </button>
                      </div>
                    </div>
                  </aside>

                  <SacPhongScrollReader
                    profile={profile}
                    bundle={bundle}
                    rectification={rectificationVm}
                    selectedBranch={selectedBranch}
                    onSelectBranch={handleSelectBranchSpatial}
                    onOpenClassicGrid={handleOpenClassicGridSection}
                    showScholarlyXRay={showScholarlyXRay}
                    onOpenXRay={() => setXRayOpen(true)}
                    onOpenExportPoster={() => setIsPosterModalOpen(true)}
                    onCopyTextDossier={handleCopyTextDossier}
                    copiedToast={copiedDossierToast}
                  />
                </div>
              )}

              {/* REALM V: Bia Đá Tứ Trụ 3D & Gieo 3 Đồng Xu Cảnh Hưng 3D */}
              {(activeRealm === 'bat-tu' || activeRealm === 'gieo-que') && (
                <div className="vm-tuvi-spatial-split">
                  <aside
                    className="vm-3d-viewport-anchor"
                    aria-label="Khung tương tác Bia Đá Tứ Trụ và Đồng Xu Cảnh Hưng 3D"
                  >
                    <div className="vm-card" style={{ padding: '0.75rem 0.95rem' }}>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.5rem',
                          marginBottom: '0.55rem',
                        }}
                      >
                        <span className="vm-section-index">
                          {activeRealm === 'gieo-que'
                            ? '3 ĐỒNG XU CẢNH HƯNG THÔNG BẢO 3D'
                            : '4 BIA ĐÁ THANH HÓA TỨ TRỤ 3D'}
                        </span>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                        <button
                          type="button"
                          className={`vm-btn vm-btn-sm ${activeRealm === 'gieo-que' ? 'vm-btn-primary' : ''}`}
                          onClick={() => {
                            setActiveRealm('gieo-que');
                            sacredAudio.playCoinBounce(1);
                            handleCastThreeCoins();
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
                          }}
                        >
                          <Columns3 size={15} strokeWidth={1.5} aria-hidden="true" />
                          <span>Ngắm 4 Bia Đá Tứ Trụ</span>
                        </button>

                        {hasBirthProfile && (
                          <button
                            type="button"
                            className="vm-btn vm-btn-sm"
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

                  <div className="vm-card">
                    <BaziLiuyaoPanel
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
                      }}
                      onCastThreeCoins={() => {
                        setActiveRealm('gieo-que');
                        handleCastThreeCoins();
                      }}
                    />
                  </div>
                </div>
              )}
            </m.div>
          </AnimatePresence>

          {/* Signature Traditional 2D Charts Workspace (12-Palace 4x4 Grid, Topographic Ring & Bát Tự) */}
          {(activeRealm === 'tu-vi' ||
            (activeRealm === 'thien-thoi' && isCalibrationOpen && showChartPreviewInStep1)) && (
            <section
              className="vm-card"
              style={{ marginTop: '1.5rem' }}
              aria-labelledby="signature-visual-heading"
            >
              <div className="vm-card-header">
                <div>
                  <h2 id="signature-visual-heading" className="vm-section-title">
                    {profile.fullName.trim()
                      ? `Lá số của ${profile.fullName.trim()}`
                      : 'Bản đồ lá số của bạn'}
                  </h2>
                  <p className="vm-subtitle">
                    Xem biểu đồ tròn, bảng 12 cung 4x4 truyền thống hoặc Bát Tự &amp; gieo quẻ.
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
                  bazi={bundle.bazi}
                  liuyao={bundle.liuyao}
                  castMode={customCoinLines ? 'coin-cast' : 'mai-hoa'}
                  showScholarlyXRay={showScholarlyXRay}
                  onCastMaiHoa={() => {
                    setCustomCoinLines(null);
                    setInquiryNowMs(Date.now());
                  }}
                  onCastThreeCoins={handleCastThreeCoins}
                />
              )}
            </section>
          )}

          {/* Sacred Sanctuary Colophon Footer */}
          <footer
            style={{
              marginTop: '2.5rem',
              border: '1px solid var(--border-fine)',
              background: 'var(--bg-surface)',
              borderRadius: 'var(--radius-md)',
              padding: '1rem 1.25rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
              fontSize: '0.8125rem',
              color: 'var(--ink-secondary)',
            }}
          >
            <div>
              <strong>VẬN MỆNH</strong> — Miễn phí 100% · Dữ liệu chỉ lưu trên máy của bạn (không
              gửi lên máy chủ).
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
              <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                {bundle.totalKbRulesLoaded} quy tắc cổ thư · {bundle.totalQuestionsLoaded} câu hỏi
                tìm giờ sinh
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
              <button
                type="button"
                className="vm-btn vm-btn-sm"
                aria-expanded={xRayOpen}
                onClick={() => setXRayOpen(true)}
              >
                <BookOpenCheck size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Kiểm chứng Học thuật &amp; Cổ thư gốc</span>
              </button>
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
      {isPosterModalOpen && (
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

      <ScholarlyXRayDrawer
        open={xRayOpen}
        onClose={() => setXRayOpen(false)}
        bundle={bundle}
        rectification={rectificationVm}
      />

      {isSavedModalOpen && (
        <Suspense fallback={null}>
          <SavedProfilesModal
            isOpen={isSavedModalOpen}
            savedProfiles={savedProfiles}
            currentProfile={profile}
            onSaveCurrent={() => setSavedProfiles(saveProfileToStorage(profile))}
            onLoadProfile={(p) => {
              setProfile(normalizeBirthProfile(p));
              navigateToRealm('tu-vi', 3, false);
            }}
            onDeleteProfile={(id) => setSavedProfiles(deleteProfileFromStorage(id))}
            onClose={() => setIsSavedModalOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
