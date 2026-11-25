import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  BookOpenCheck,
  Bookmark,
  Check,
  Columns3,
  Compass,
  Grid2X2,
  Heart,
  Link2,
  Printer,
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
import { ScholarlyXRayDrawer } from './components/ScholarlyXRayDrawer';
import { Step1Calibration } from './components/Step1Calibration';
import { Step2Rectification } from './components/Step2Rectification';
import { Step3Synthesis } from './components/Step3Synthesis';
import { TopographicTimeRing } from './components/TopographicTimeRing';
import { buildPlainTextDossier } from './lib/textDossier';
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
} from './lib/urlState';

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

  // Seed rectification session cleanly across birth date/time/certainty/location/policy changes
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

  // ponytail: keep root URL clean until user enters data, picks a sample, or navigates
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (profile.id === 'blank' && !profile.hasBirthDate && step === 1 && !initialFromUrl) return;
    const nextUrl = serializeProfileToUrl(profile, step, { maskName: maskShareName });
    window.history.replaceState(null, '', nextUrl);
  }, [profile, step, maskShareName, initialFromUrl]);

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
  }

  function handleCopyShareUrl(overrideMask?: boolean) {
    const useMask = overrideMask ?? maskShareName;
    const shareUrl = serializeProfileToUrl(profile, step, { maskName: useMask });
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

  const stepItems: readonly { id: JourneyStep; label: string }[] = [
    { id: 1, label: 'Ngày sinh' },
    { id: 2, label: 'Tìm giờ sinh' },
    { id: 3, label: 'Luận giải' },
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

  return (
    <div>
      {/* Sticky Archival Editorial Header */}
      <header className="vm-header">
        <div className="vm-header-inner">
          <a
            href="#top"
            className="vm-brand"
            style={{ minHeight: '44px' }}
            onClick={(e) => {
              e.preventDefault();
              setStep(1);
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
                <span>Lá số Tử Vi &amp; Bát Tự cá nhân</span>
              </div>
            </div>
          </a>

          {/* 3-Step Journey Navigation */}
          <nav className="vm-stepper" aria-label="Hành trình 3 bước xem lá số">
            {stepItems.map((item) => {
              const isActive = step === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'step' : undefined}
                  className={`vm-step-btn has-pill ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    if (item.id > 1 && profile.hasBirthDate === false) {
                      setStep(1);
                      document.getElementById('vm-day')?.focus();
                      return;
                    }
                    setStep(item.id);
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
                    <span className="vm-step-num">{item.id}</span>
                    <span>{item.label}</span>
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Header Utility Bar */}
          <div className="vm-header-actions">
            <button
              type="button"
              className="vm-btn vm-btn-sm"
              aria-label={`Đã lưu (${savedProfiles.length})`}
              onClick={() => setIsSavedModalOpen(true)}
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
              onClick={() => setSharePopoverOpen((open) => !open)}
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
              onClick={() => setIsPosterModalOpen(true)}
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

            <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--ink-secondary)', lineHeight: 1.55 }}>
              Thông tin hồ sơ được gói gọn trong đường link trên trình duyệt, không lưu lên máy chủ.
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
                onChange={(e) => {
                  const nextMask = e.target.checked;
                  setMaskShareName(nextMask);
                }}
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
        {/* Active Step View */}
        <AnimatePresence mode="wait">
          <m.div
            key={step}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -6 }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.22,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {step === 1 && (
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
                onProceedStep2={() => setStep(2)}
                onSkipToStep3={() => {
                  if (profile.hourCertaintyMode === 'EXACT_TIME') {
                    updateProfile({ hospitalVerifiedHour: true });
                    setStep(3);
                  }
                }}
              />
            )}

            {step === 2 && (
              <Step2Rectification
                rectification={rectificationVm}
                userAge={userAge}
                birthInputBranch={bundle.temporal.trueSolarTime.shichenBranch}
                hourCertaintyMode={profile.hourCertaintyMode}
                showScholarlyXRay={showScholarlyXRay}
                onAnswerQuestion={(qId, optId) => {
                  updateProfile({ hospitalVerifiedHour: false, lockedShichenBranch: null });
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
                    updateProfile({ hospitalVerifiedHour: true, lockedShichenBranch: null });
                  }
                }}
                onManualLockBranch={(branchIdx) => {
                  updateProfile({ hospitalVerifiedHour: false, lockedShichenBranch: branchIdx });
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
                onProceedStep3={() => setStep(3)}
              />
            )}

            {step === 3 && (
              <Step3Synthesis
                profile={profile}
                bundle={bundle}
                rectification={rectificationVm}
                showScholarlyXRay={showScholarlyXRay}
                onOpenXRay={() => setXRayOpen(true)}
                onSelectBranch={(branchIndex) => {
                  setSelectedBranch(branchIndex);
                  setVisualTab('editorial-sheet');
                }}
                onOpenExportPoster={() => setIsPosterModalOpen(true)}
                onCopyTextDossier={handleCopyTextDossier}
                copiedToast={copiedDossierToast}
              />
            )}
          </m.div>
        </AnimatePresence>

        {/* Signature Interactive Visual Workspace: hidden on default Step 1/2 to keep entry calm & above-the-fold */}
        {(step === 3 || (step === 1 && showChartPreviewInStep1)) && (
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
                  Xem biểu đồ tròn, bảng 12 cung truyền thống hoặc Bát Tự &amp; gieo quẻ.
                </p>
              </div>

              <div className="vm-tab-list" role="tablist" aria-label="Chế độ hiển thị bản đồ lá số">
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
                      onClick={() => setVisualTab(tab.id)}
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
                onSelectBranch={setSelectedBranch}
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
                onSelectBranch={setSelectedBranch}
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

        {/* Archival Editorial Colophon Footer */}
        <footer
          style={{
            marginTop: '2.5rem',
            paddingTop: '1.25rem',
            borderTop: '1px solid var(--border-fine)',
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
            <strong>VẬN MỆNH</strong> — Miễn phí 100% · Dữ liệu chỉ lưu trên máy của bạn (không gửi lên máy
            chủ).
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
              {bundle.totalKbRulesLoaded} quy tắc cổ thư · {bundle.totalQuestionsLoaded} câu hỏi tìm giờ sinh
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
              <span>{showScholarlyXRay ? 'Đang bật ghi chú học thuật' : 'Hiển thị ghi chú học thuật'}</span>
            </button>
          </div>
        </footer>
      </main>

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
            onLoadProfile={(p) => setProfile(normalizeBirthProfile(p))}
            onDeleteProfile={(id) => setSavedProfiles(deleteProfileFromStorage(id))}
            onClose={() => setIsSavedModalOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
