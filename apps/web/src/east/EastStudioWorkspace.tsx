import { Suspense, useEffect, useState } from 'react';
import type { ReadingChapterId } from '../../../../shared/contracts/index.js';
import { describeBirthHour } from '../lib/textDossier';
import { lazyWithRetry } from '../lib/lazyWithRetry';
import { Compass, Edit3, PlusCircle, User, X } from 'lucide-react';
import { ChunkErrorBoundary } from '../components/ChunkErrorBoundary';
import { InlineStarRatingBar, type FeedbackChartContext } from '../components/feedbackBus';
import { HourSourceCheck } from '../components/HourSourceCheck';
import { MotionProvider } from '../components/MotionProvider';
import type { InspectorTabId } from '../components/studio/LiveReadingInspector';
import type { StudioTierMode, StudioWorkspaceView } from '../components/studio/StudioShell';
import type { QimenPresetInput } from '../components/expert/ExtendedToolsTab';
import { isXrayQueryEnabled, type RectificationAnswerInput } from '../lib/apiClient';
import type { ReadingModeId } from '../lib/readingPrefs';
import type {
  ActiveSiloMode,
  BirthProfileState,
  PrimaryTabId,
  ToolSubTabId,
} from '../lib/urlState';
import type { WorkspacePrefs } from '../lib/workspacePrefs';
import type {
  LiuyaoLineValue,
  LuuNienLayerPrefs,
  RectificationHeadToHeadChoice,
  RectificationLifeEventAnchor,
  WebFullBundle,
  WebRectificationViewModel,
} from '../types/viewModels';
import { pad2 } from './eastInitialState';
import type { RectStatusOverride } from './useEastRectification';

const PlainReadingView = lazyWithRetry(() =>
  import('../components/plain-reading/PlainReadingView').then((m) => ({
    default: m.PlainReadingView,
  })),
);
const ExpertOverviewTab = lazyWithRetry(() =>
  import('../components/expert/ExpertOverviewTab').then((m) => ({
    default: m.ExpertOverviewTab,
  })),
);
const PalaceEditorialSheet = lazyWithRetry(() =>
  import('../components/PalaceEditorialSheet').then((m) => ({ default: m.PalaceEditorialSheet })),
);
const ExtendedToolsTab = lazyWithRetry(() =>
  import('../components/expert/ExtendedToolsTab').then((m) => ({ default: m.ExtendedToolsTab })),
);
const Step2Rectification = lazyWithRetry(() =>
  import('../components/Step2Rectification').then((m) => ({ default: m.Step2Rectification })),
);
const SharpBriefCard = lazyWithRetry(() =>
  import('../components/studio/SharpBriefCard').then((m) => ({ default: m.SharpBriefCard })),
);

export interface EastStudioWorkspaceProps {
  isDesktop: boolean;
  isDemoChart?: boolean;
  primaryTab: PrimaryTabId;
  studioTier: StudioTierMode;
  onSelectStudioTier: (tier: StudioTierMode) => void;
  onSelectStudioView: (view: StudioWorkspaceView) => void;
  section?: 'bat-tu' | 'gieo-que';
  onChangeSection?: (next: 'bat-tu' | 'gieo-que') => void;
  toolSubTab: ToolSubTabId;
  hasRealBirthDate: boolean;
  isInvariantBundle: boolean;
  profile: BirthProfileState;
  setProfile: React.Dispatch<React.SetStateAction<BirthProfileState>>;
  bundle: WebFullBundle | null;
  bundleLoading: boolean;
  bundleError: string | null;
  rectification: WebRectificationViewModel | null;
  rectError: string | null;
  rectAnswers: RectificationAnswerInput[];
  rectLifeEvents: RectificationLifeEventAnchor[];
  effectiveRectStatus: RectStatusOverride;
  userAge: number;
  castMode: 'mai-hoa' | 'coin-cast';
  savedProfiles?: BirthProfileState[];
  hopBanPartner?: BirthProfileState | null;
  qimenPreset?: QimenPresetInput | null;
  onOpenQimenAt?: (preset: QimenPresetInput) => void;
  savedProfilesCount: number;
  selectedBranch: number | null;
  setSelectedBranch: (b: number | null) => void;
  palaceDrawerNonce: number;
  inspectorTab: InspectorTabId;
  setInspectorTab: (tab: InspectorTabId) => void;
  isInspectorFocused: boolean;
  setIsInspectorFocused: (focused: boolean) => void;
  showDualDiff: boolean;
  setShowDualDiff: React.Dispatch<React.SetStateAction<boolean>>;
  readingMode: ReadingModeId;
  workspacePrefs: WorkspacePrefs;
  setWorkspacePrefs: React.Dispatch<React.SetStateAction<WorkspacePrefs>>;
  shareOpen: boolean;
  setShareOpen: React.Dispatch<React.SetStateAction<boolean>>;
  shareMaskName: boolean;
  setShareMaskName: (masked: boolean) => void;
  copiedUrlToast: boolean;
  copiedDossierToast: boolean;
  copiedAiPromptToast: boolean;
  feedbackChartContext: FeedbackChartContext | null;
  onUpdateProfile: (patch: Partial<BirthProfileState>) => void;
  onRetryBundle: () => void;
  rectBusy?: boolean;
  consecutiveSkips?: number;
  onBackRectification?: () => void;
  onRetryRectification: () => void;
  onSelectToolSubTab: (next: ToolSubTabId) => void;
  onCastMaiHoa: () => void;
  onCastThreeCoins: () => void;
  onReplayLiuyaoLines: (
    lines: readonly LiuyaoLineValue[],
    meta?: { createdAtMs?: number; focusRelative?: string },
  ) => void;
  onAnswerRectQuestion: (qid: string, oid: string) => void;
  onSkipRectQuestion: (qid: string) => void;
  onLifeEventsChange: (events: RectificationLifeEventAnchor[]) => void;
  onHeadToHeadChoice: (choice: RectificationHeadToHeadChoice) => void;
  onConfirmHospitalHour: () => void;
  onManualLockBranch: (branchIndex: number, origin?: 'manual' | 'estimated') => void;
  onResetRectification: () => void;
  onProceedToReading: () => void;
  onReadGeneral: () => void;
  onInspectPalace: (branchIndex: number) => void;
  onGoToRectification: () => void;
  onToggleSilo: (silo: ActiveSiloMode) => void;
  onOpenSchoolCompare?: () => void;
  showSharpBrief?: boolean;
  scanVisualCues?: readonly string[];
  pendingChapterId?: ReadingChapterId | null;
  onDismissSharpBrief?: () => void;
  onSharpBriefJumpChapter?: (chapterId: ReadingChapterId) => void;
  onConsumePendingChapter?: () => void;
  onChangeTargetYear: (year: number) => void;
  luuNienLayers?: LuuNienLayerPrefs;
  onChangeLuuNienLayers?: (layers: LuuNienLayerPrefs) => void;
  onChangeReadingMode: (mode: ReadingModeId) => void;
  onOpenGlossary: () => void;
  onOpenHopBan: () => void;
  onOpenSavedProfiles: () => void;
  onOpenPoster: () => void;
  onOpenXRay: () => void;
  onOpenProfileDialog: (mode: 'new' | 'edit') => void;
  onCopyShareUrl: () => void;
  onCopyTextDossier: () => void;
  onCopyAiMasterPrompt: () => void;
}

export function EastStudioWorkspace({
  isDemoChart = false,
  primaryTab,
  studioTier,
  onSelectStudioTier,
  onSelectStudioView,
  toolSubTab,
  section,
  onChangeSection,
  hasRealBirthDate,
  isInvariantBundle,
  profile,
  setProfile,
  bundle,
  bundleLoading,
  bundleError,
  rectification,
  rectError,
  rectAnswers,
  rectLifeEvents,
  effectiveRectStatus,
  userAge,
  castMode,
  savedProfiles = [],
  hopBanPartner = null,
  qimenPreset = null,
  onOpenQimenAt,
  savedProfilesCount,
  selectedBranch,
  setSelectedBranch,
  palaceDrawerNonce,
  showDualDiff,
  setShowDualDiff,
  readingMode,
  workspacePrefs,
  shareOpen,
  setShareOpen,
  shareMaskName,
  setShareMaskName,
  copiedUrlToast,
  copiedAiPromptToast,
  feedbackChartContext,
  onUpdateProfile,
  onRetryBundle,
  onRetryRectification,
  onBackRectification,
  rectBusy,
  consecutiveSkips,
  onSelectToolSubTab,
  onCastMaiHoa,
  onCastThreeCoins,
  onReplayLiuyaoLines,
  onAnswerRectQuestion,
  onSkipRectQuestion,
  onLifeEventsChange,
  onHeadToHeadChoice,
  onConfirmHospitalHour,
  onManualLockBranch,
  onResetRectification,
  onProceedToReading,
  onReadGeneral,
  onInspectPalace,
  onGoToRectification,
  onToggleSilo,
  onOpenSchoolCompare,
  showSharpBrief = false,
  scanVisualCues,
  pendingChapterId = null,
  onDismissSharpBrief,
  onSharpBriefJumpChapter,
  onConsumePendingChapter,
  onChangeTargetYear,
  luuNienLayers,
  onChangeLuuNienLayers,
  onChangeReadingMode,
  onOpenHopBan,
  onOpenSavedProfiles,
  onOpenPoster,
  onOpenXRay,
  onOpenProfileDialog,
  onCopyShareUrl,
  onCopyAiMasterPrompt,
}: EastStudioWorkspaceProps) {
  const birthHour = describeBirthHour(profile);
  const xrayEnabled = isXrayQueryEnabled();
  const [demoBannerDismissed, setDemoBannerDismissed] = useState(false);
  const [khaoGioPhase, setKhaoGioPhase] = useState<'source-check' | 'bayesian'>('source-check');

  useEffect(() => {
    if (!isDemoChart) {
      setDemoBannerDismissed(false);
    }
  }, [isDemoChart]);

  useEffect(() => {
    if (primaryTab !== 'cong-cu' || toolSubTab !== 'khao-gio') {
      setKhaoGioPhase('source-check');
    }
  }, [primaryTab, toolSubTab]);

  const handleOpenBayesianPhase = () => {
    setKhaoGioPhase('bayesian');
    if (!rectification && !rectBusy) {
      onRetryRectification();
    }
  };

  const handleResetPhase2 = () => {
    onResetRectification();
    onRetryRectification();
  };

  return (
    <MotionProvider>
      <div className="mx-auto w-full max-w-[1280px] px-2 sm:px-4 py-2">
          {isDemoChart && !demoBannerDismissed && (
            <aside
              role="status"
              aria-label="Thông báo lá số mẫu"
              data-testid="demo-chart-banner"
              className="vm-print-hide mx-auto mb-3 max-w-[760px] rounded-xl border border-[var(--astral-gold-border)] bg-[var(--bg-surface)] px-2.5 py-0.5 sm:px-3.5 sm:py-1"
            >
              <div className="flex flex-nowrap items-center justify-between gap-2">
                <p className="m-0 min-w-0 flex-1 truncate text-[13px] font-medium leading-tight text-[var(--ink-deep)]">
                  <span className="sm:hidden">Đang xem lá số mẫu (1995)</span>
                  <span className="hidden sm:inline">
                    Đang xem lá số mẫu (15/06/1995 · 10:00 · Hà Nội) — nhập ngày sinh để lập lá số riêng
                  </span>
                </p>
                <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                  <button
                    type="button"
                    data-testid="demo-banner-enter-birth-btn"
                    className="inline-flex h-[44px] min-h-[44px] items-center justify-center rounded-lg bg-[var(--vermilion-anchor)] px-2.5 sm:px-3 text-[13px] font-semibold text-[var(--vermilion-cta-text)] whitespace-nowrap transition-colors hover:bg-[var(--vermilion-hover)] cursor-pointer"
                    onClick={() => onOpenProfileDialog('new')}
                  >
                    Nhập ngày sinh
                  </button>
                  <button
                    type="button"
                    data-testid="demo-banner-dismiss-btn"
                    aria-label="Đóng thông báo lá số mẫu"
                    onClick={() => setDemoBannerDismissed(true)}
                    className="inline-flex h-[44px] min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--ink-deep)] cursor-pointer"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </aside>
          )}
          {primaryTab === 'cong-cu' && hasRealBirthDate && (
            <div
              data-testid="mobile-profile-context-ribbon"
              className="mx-auto mb-3 max-w-[1040px] sm:hidden"
            >
              <div className="vm-profile-bar py-2! px-3!">
                <div className="vm-profile-bar-info">
                  <div className="vm-profile-bar-name text-[13.5px]">
                    <User size={14} aria-hidden="true" className="shrink-0 text-[var(--astral-gold-ink)]" />
                    <span className="truncate">{profile.fullName.trim() || 'Lá Số Cá Nhân'}</span>
                    <span className="vm-badge" style={{ fontSize: '0.75rem' }}>
                      {profile.gender === 'male' ? 'Nam' : 'Nữ'}
                    </span>
                    {bundle && hasRealBirthDate && !isInvariantBundle && (
                      <span className="vm-badge vm-badge-gold" style={{ fontSize: '0.75rem' }}>
                        {bundle.activeSheet.cucNameVi}
                      </span>
                    )}
                  </div>
                  <div className="vm-profile-bar-meta truncate">
                    {pad2(profile.day)}/{pad2(profile.month)}/{profile.year} ·{' '}
                    {birthHour.showClock
                      ? `${pad2(profile.hour)}:${pad2(profile.minute)}`
                      : birthHour.label}{' '}
                    · {profile.birthLocation || 'Hà Nội'} · Xem năm {profile.targetYear}
                  </div>
                </div>

                <div className="vm-profile-bar-actions">
                  <button
                    type="button"
                    className="vm-btn vm-btn-sm"
                    style={{ minHeight: '44px', minWidth: '44px' }}
                    onClick={() => onOpenProfileDialog('edit')}
                  >
                    <Edit3 size={14} aria-hidden="true" />
                    <span>Sửa</span>
                  </button>
                  <button
                    type="button"
                    className="vm-btn vm-btn-sm"
                    style={{ minHeight: '44px', minWidth: '44px' }}
                    onClick={() => onOpenProfileDialog('new')}
                  >
                    <PlusCircle size={14} aria-hidden="true" />
                    <span>Mới</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {primaryTab !== 'cong-cu' && bundleLoading && !bundle && (
            <div className="mx-auto w-full max-w-[760px] px-4 py-10 vm-print-hide">
              <div className="rounded-2xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-8 text-center space-y-3">
                <p className="m-0 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--astral-gold-ink)]">
                  Đang chuẩn bị bài đọc của bạn
                </p>
                <p className="m-0 text-[16.5px] leading-relaxed text-[var(--ink-secondary)]">
                  Đang tính toán lịch pháp, sắp xếp bản đồ và tóm tắt ý chính dễ hiểu...
                </p>
              </div>
            </div>
          )}

          {primaryTab !== 'cong-cu' && bundleError && (
            <div className="mx-auto w-full max-w-[760px] px-4 py-8 vm-print-hide">
              <div className="rounded-2xl border border-[var(--vermilion-border)] bg-[var(--bg-surface)] p-6 space-y-3" role="alert">
                <h1 className="m-0 font-display text-xl font-bold text-[var(--ink-deep)]">
                  Không thể tải dữ liệu lá số
                </h1>
                <p className="m-0 text-[15.5px] leading-relaxed text-[var(--ink-secondary)]">
                  {bundleError}
                </p>
                <button
                  type="button"
                  className="vm-btn vm-btn-primary"
                  style={{ minHeight: '44px' }}
                  onClick={onRetryBundle}
                >
                  Thử lại
                </button>
              </div>
            </div>
          )}

          {primaryTab === 'cong-cu' && toolSubTab === 'khao-gio' && (
            khaoGioPhase === 'source-check' ? (
              <HourSourceCheck
                profile={profile}
                bundle={bundle}
                onChange={onUpdateProfile}
                onRead={onProceedToReading}
                onOpenBayesianRectification={hasRealBirthDate ? handleOpenBayesianPhase : undefined}
              />
            ) : (
              <div data-testid="khao-gio-bayesian-phase" className="mx-auto max-w-[760px] space-y-4 px-4 py-6">
                <button
                  type="button"
                  data-testid="back-to-hour-source-btn"
                  className="vm-plain-link min-h-[44px]"
                  onClick={() => setKhaoGioPhase('source-check')}
                >
                  Quay lại kiểm tra nguồn giờ
                </button>
                {rectError ? (
                  <div className="vm-card space-y-3" role="alert">
                    <h3 className="vm-expert-h3">Chưa thể cập nhật câu trả lời</h3>
                    <p className="vm-reading-prose">{rectError}</p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="vm-btn vm-btn-primary min-h-[44px]"
                        onClick={onRetryRectification}
                      >
                        Thử lại
                      </button>
                      <button type="button" className="vm-btn min-h-[44px]" onClick={onReadGeneral}>
                        Đọc phần chung
                      </button>
                    </div>
                  </div>
                ) : rectification ? (
                  <ChunkErrorBoundary fallbackTitle="Không thể tải bộ câu hỏi khảo giờ sinh">
                    <Suspense
                      fallback={
                        <div role="status" className="vm-card py-6 text-center text-sm text-[var(--ink-secondary)]">
                          Đang mở bộ câu hỏi đối chiếu mốc đời thực…
                        </div>
                      }
                    >
                      <Step2Rectification
                        rectification={rectification}
                        userAge={userAge}
                        birthDate={`${profile.year}-${pad2(profile.month)}-${pad2(profile.day)}`}
                        gender={profile.gender}
                        location={profile.birthLocation}
                        birthInputBranch={
                          rectification.posteriors.find((item) => item.isBirthInput)?.branchIndex ?? -1
                        }
                        onReadGeneral={onReadGeneral}
                        timeMode={profile.timeMode}
                        busy={rectBusy}
                        consecutiveSkips={consecutiveSkips}
                        onBack={onBackRectification}
                        hourCertaintyMode={profile.hourCertaintyMode}
                        chartSha256={bundle?.chartSha256 ?? null}
                        rectAnswers={rectAnswers}
                        lifeEvents={rectLifeEvents}
                        onLifeEventsChange={onLifeEventsChange}
                        onHeadToHeadChoice={onHeadToHeadChoice}
                        onAnswerQuestion={onAnswerRectQuestion}
                        onSkipQuestion={onSkipRectQuestion}
                        onConfirmHospitalHour={onConfirmHospitalHour}
                        onManualLockBranch={onManualLockBranch}
                        onResetRectification={handleResetPhase2}
                        onProceedStep3={onProceedToReading}
                      />
                    </Suspense>
                  </ChunkErrorBoundary>
                ) : (
                  <div role="status" className="vm-card space-y-3 py-6 text-center text-sm">
                    <p className="m-0">Đang chuẩn bị câu hỏi đối chiếu mốc đời thực…</p>
                    <button type="button" className="vm-btn min-h-[44px]" onClick={onReadGeneral}>
                      Đọc phần chung
                    </button>
                  </div>
                )}
              </div>
            )
          )}
          {primaryTab === 'cong-cu' && toolSubTab !== 'khao-gio' && (
            <div className={hasRealBirthDate ? 'mx-auto max-w-[1040px] vm-screen-workspace' : 'mx-auto max-w-[1040px]'}>
              <ChunkErrorBoundary fallbackTitle="Không thể tải công cụ chuyên sâu">
                <Suspense
                  fallback={
                    <div
                      role="status"
                      aria-live="polite"
                      className="rounded-2xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--ink-secondary)]"
                    >
                      Đang mở công cụ chuyên sâu...
                    </div>
                  }
                >
                <ExtendedToolsTab
                  section={section}
                  onChangeSection={onChangeSection ?? onSelectStudioView}
                  initialSubTab={toolSubTab}
                  activeSubTab={toolSubTab}
                  onChangeSubTab={onSelectToolSubTab}
                  profile={profile}
                  savedProfiles={savedProfiles}
                  initialPartnerProfile={hopBanPartner}
                  qimenPreset={qimenPreset}
                  onOpenQimenAt={onOpenQimenAt}
                  bundle={bundle}
                  bundleLoading={bundleLoading}
                  bundleError={bundleError}
                  onRetryBundle={onRetryBundle}
                  readingMode={readingMode}
                  rectification={rectification}
                  rectError={rectError}
                  onRetryRectification={onRetryRectification}
                  onBackRectification={onBackRectification}
                  rectBusy={rectBusy}
                  consecutiveSkips={consecutiveSkips}
                  userAge={userAge}
                  castMode={castMode}
                  onCastMaiHoa={onCastMaiHoa}
                  onCastThreeCoins={onCastThreeCoins}
                  onReplayLiuyaoLines={onReplayLiuyaoLines}
                  onAnswerQuestion={onAnswerRectQuestion}
                  onSkipQuestion={onSkipRectQuestion}
                  rectLifeEvents={rectLifeEvents}
                  onLifeEventsChange={onLifeEventsChange}
                  onHeadToHeadChoice={onHeadToHeadChoice}
                  onConfirmHospitalHour={onConfirmHospitalHour}
                  onManualLockBranch={onManualLockBranch}
                  onResetRectification={onResetRectification}
                  onProceedToReading={onProceedToReading}
                  onReadGeneral={onReadGeneral}
                  onOpenHopBan={onOpenHopBan}
                  onOpenSavedProfiles={onOpenSavedProfiles}
                  onOpenPoster={onOpenPoster}
                  onOpenShare={() => setShareOpen((v) => !v)}
                  onOpenCalibration={() => onOpenProfileDialog('edit')}
                  savedCount={savedProfilesCount}
                  rectAnswers={rectAnswers}
                  rectStatus={effectiveRectStatus}
                  onInspectPalace={onInspectPalace}
                  shareOpen={shareOpen}
                  shareMaskName={shareMaskName}
                  copiedUrlToast={copiedUrlToast}
                  copiedAiPromptToast={copiedAiPromptToast}
                  onToggleShareMask={setShareMaskName}
                  onCopyShareUrl={onCopyShareUrl}
                  onCopyAiPrompt={onCopyAiMasterPrompt}
                />
                </Suspense>
              </ChunkErrorBoundary>
            </div>
          )}

          {bundle && hasRealBirthDate && primaryTab !== 'cong-cu' && (
            <div className="vm-screen-workspace">
              {primaryTab === 'tong-quan' ? (
                <div
                  data-testid="studio-overview-workspace"
                  className="mx-auto w-full max-w-[1040px] px-1 sm:px-2 py-2"
                >
                  {bundle.expertReport ? (
                    <ChunkErrorBoundary fallbackTitle="Không thể tải tổng quan theo năm">
                      <Suspense
                        fallback={
                          <div
                            role="status"
                            aria-live="polite"
                            className="mx-auto w-full max-w-[760px] px-4 py-8 text-sm text-[var(--ink-muted)]"
                          >
                            Đang mở tổng quan theo năm &amp; 12 Lưu Nguyệt...
                          </div>
                        }
                      >
                        <ExpertOverviewTab
                          bundle={bundle}
                          birthHour={birthHour}
                          report={bundle.expertReport}
                          readingMode={readingMode}
                          onSwitchToExpert={
                            readingMode === 'plain' ? () => onChangeReadingMode('expert') : undefined
                          }
                          onInspectPalace={onInspectPalace}
                          onGoToHandbook={() => onSelectStudioTier('plain')}
                          onGoToQa={() => onSelectStudioView('hoi-chuyen-gia')}
                          onGoToRectification={onGoToRectification}
                          onChangeTargetYear={onChangeTargetYear}
                        />
                        <InlineStarRatingBar
                          className="mt-4"
                          chartContext={feedbackChartContext}
                        />
                      </Suspense>
                    </ChunkErrorBoundary>
                  ) : (
                    <section className="mx-auto max-w-[760px] rounded-2xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-6 space-y-3">
                      <p className="m-0 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--astral-gold-ink)]">
                        TỔNG QUAN THEO NĂM
                      </p>
                      <h1 className="m-0 font-display text-xl font-bold text-[var(--ink-deep)]">
                        Chưa có dữ liệu báo cáo Lưu Nguyệt cho lá số này
                      </h1>
                      <button
                        type="button"
                        className="vm-btn vm-btn-primary min-h-[44px]"
                        onClick={() => onSelectStudioTier('plain')}
                      >
                        Quay lại Luận giải
                      </button>
                    </section>
                  )}
                </div>
              ) : studioTier === 'plain' ? (
                /* TIER 1 (DEFAULT): Style A Continuous 6-Chapter Reading or DateReading */
                <ChunkErrorBoundary fallbackTitle="Không thể tải bản luận giải">
                  <Suspense
                    fallback={
                      <div
                        role="status"
                        aria-live="polite"
                        className="mx-auto w-full max-w-[760px] px-4 py-8 text-sm text-[var(--ink-muted)]"
                      >
                        Đang mở bản đọc dễ hiểu...
                      </div>
                    }
                  >
                    {showSharpBrief && !isInvariantBundle && !isDemoChart && (
                      <SharpBriefCard
                        bundle={bundle}
                        activeSilo={profile.activeSilo}
                        scanVisualCues={scanVisualCues}
                        onJumpChapter={(chapterId) => {
                          onSharpBriefJumpChapter?.(chapterId);
                        }}
                        onSkip={() => {
                          onDismissSharpBrief?.();
                        }}
                      />
                    )}
                    <PlainReadingView
                      profile={profile}
                      bundle={bundle}
                      isInvariantBundle={isInvariantBundle}
                      feedbackChartContext={feedbackChartContext}
                      report={bundle.expertReport}
                      readingMode={readingMode}
                      onReadingModeChange={onChangeReadingMode}
                      onChangeSilo={onToggleSilo}
                      onOpenSchoolCompare={onOpenSchoolCompare}
                      initialChapterId={pendingChapterId}
                      onConsumeInitialChapter={onConsumePendingChapter}
                      onOpenBoard={(branchIndex) => {
                        if (typeof branchIndex === 'number') {
                          onInspectPalace(branchIndex);
                        } else {
                          onSelectStudioTier('board');
                        }
                      }}
                      onOpenBaziLiuyao={() => onSelectStudioView('bat-tu')}
                      onOpenRectification={onGoToRectification}
                    />
                  </Suspense>
                </ChunkErrorBoundary>
              ) : isInvariantBundle ? (
                /* TIER 2 INVARIANT GUARD */
                <div className="mx-auto w-full max-w-[760px] px-4 py-8">
                  <section className="rounded-2xl border border-[var(--astral-gold-border)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-4">
                    <p className="m-0 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--astral-gold-ink)]">
                      CHẾ ĐỘ BẢO TOÀN · CHƯA KHÓA GIỜ SINH
                    </p>
                    <h1 className="m-0 font-display text-2xl font-bold text-[var(--ink-deep)]">
                      Chưa hiển thị toàn bàn 12 cung khi giờ sinh chưa được xác nhận
                    </h1>
                    <p className="m-0 text-[16.5px] leading-[1.78] text-[var(--ink-secondary)]">
                      Khi chưa rõ giờ, vị trí các cung chưa được xác định. Bạn có thể tiếp tục đọc theo ngày sinh hoặc kiểm tra nguồn giờ mình biết.
                    </p>
                    <button
                      type="button"
                      className="vm-btn vm-btn-primary"
                      style={{ minHeight: '46px' }}
                      onClick={onGoToRectification}
                    >
                      <Compass size={17} aria-hidden="true" />
                      <span>Kiểm tra giờ sinh</span>
                    </button>
                  </section>
                </div>
              ) : (
                /* TIER 2: Centered Clean 12-Palace Astrolabe (no permanent split sidebar) */
                <div
                  data-testid="studio-board-workspace"
                  className="mx-auto w-full max-w-[1120px] px-1 sm:px-2 py-2 space-y-3"
                >
                  <h1 className="sr-only">
                    Toàn bàn 12 cung Tử Vi — {profile.fullName.trim() || 'Lá Số Cá Nhân'}
                  </h1>
                  <ChunkErrorBoundary fallbackTitle="Không thể tải toàn bàn 12 cung">
                    <Suspense
                      fallback={
                        <div role="status" aria-live="polite" className="vm-expert-card">
                          Đang mở toàn bàn 12 cung...
                        </div>
                      }
                    >
                    {birthHour.showClock && bundle.temporal.civilTime?.isDivergentFromSolar && (
                      <div
                        role="status"
                        data-testid="chart-civil-solar-banner"
                        className="vm-print-hide flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-recessed)]/70 px-3 py-2 text-xs text-[var(--ink-secondary)]"
                      >
                        <span className="leading-relaxed">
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
                          className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--vermilion-ink)] hover:bg-[var(--bg-elevated)] cursor-pointer whitespace-nowrap"
                        >
                          {(profile.timeMode ?? 'civil') === 'true-solar'
                            ? `Đổi sang giờ ${bundle.temporal.civilTime.shichenBranchVi}`
                            : `Thử giờ ${bundle.temporal.trueSolarTime.shichenBranchVi}`}
                        </button>
                      </div>
                    )}

                    <PalaceEditorialSheet
                      profileName={profile.fullName}
                      birthHour={birthHour}
                      gender={profile.gender}
                      sheet={bundle.activeSheet}
                      temporal={bundle.temporal}
                      readingDocument={bundle.readingDocument}
                      provenanceChips={bundle.allProvenanceChips}
                      showScholarlyXRay={xrayEnabled}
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
                      hideInternalDrawer={false}
                      useVaulDrawerOnMobile={true}
                      toolbarMode={workspacePrefs.toolbarMode === 'hidden' ? 'compact' : workspacePrefs.toolbarMode}
                      inspectorOpen={false}
                      defaultShowDaiVanScrubber={workspacePrefs.showDaiVanBar}
                      schoolLens={bundle.expertReport?.schoolLens ?? bundle.schoolLens}
                      onToggleSilo={onToggleSilo}
                      onOpenSchoolCompare={onOpenSchoolCompare}
                      onToggleDualDiff={() => setShowDualDiff((v) => !v)}
                      onChangeTargetYear={onChangeTargetYear}
                      luuNienLayers={luuNienLayers}
                      onChangeLuuNienLayers={onChangeLuuNienLayers}
                      onSelectBranch={(b) => setSelectedBranch(b)}
                      onOpenPoster={onOpenPoster}
                      onOpenShare={() => setShareOpen((v) => !v)}
                      shareOpen={shareOpen}
                      shareMaskName={shareMaskName}
                      copiedUrlToast={copiedUrlToast}
                      copiedAiPromptToast={copiedAiPromptToast}
                      onToggleShareMask={setShareMaskName}
                      onCopyShareUrl={onCopyShareUrl}
                      onCopyAiPrompt={onCopyAiMasterPrompt}
                      onPrint={() => window.print()}
                      onOpenXRay={xrayEnabled ? onOpenXRay : undefined}
                      onEditProfile={() => onOpenProfileDialog('edit')}
                    />

                    <InlineStarRatingBar
                      className="mt-3"
                      chartContext={feedbackChartContext}
                    />
                    </Suspense>
                  </ChunkErrorBoundary>
                </div>
              )}
            </div>
          )}
      </div>
    </MotionProvider>
  );
}
