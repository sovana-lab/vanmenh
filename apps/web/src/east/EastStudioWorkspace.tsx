import { lazy, Suspense } from 'react';
import { ArrowLeft, BookOpen, Compass, Edit3, MessageSquareText, PlusCircle, User } from 'lucide-react';
import { InlineStarRatingBar, type FeedbackChartContext } from '../components/FeedbackWidget';
import { BirthProfileForm } from '../components/studio/BirthProfileForm';
import type { InspectorTabId } from '../components/studio/LiveReadingInspector';
import type { StudioTierMode, StudioWorkspaceView } from '../components/studio/StudioShell';
import type { RectificationAnswerInput } from '../lib/apiClient';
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
  RectificationHeadToHeadChoice,
  RectificationLifeEventAnchor,
  WebFullBundle,
  WebRectificationViewModel,
} from '../types/viewModels';
import { pad2 } from './eastInitialState';
import type { RectStatusOverride } from './useEastRectification';

const LiveReadingInspector = lazy(() => import('../components/studio/LiveReadingInspector'));
const PlainReadingView = lazy(() =>
  import('../components/plain-reading/PlainReadingView').then((m) => ({
    default: m.PlainReadingView,
  })),
);
const PalaceEditorialSheet = lazy(() =>
  import('../components/PalaceEditorialSheet').then((m) => ({ default: m.PalaceEditorialSheet })),
);
const ExtendedToolsTab = lazy(() =>
  import('../components/expert/ExtendedToolsTab').then((m) => ({ default: m.ExtendedToolsTab })),
);

export interface EastStudioWorkspaceProps {
  showStudioOnboarding: boolean;
  isDesktop: boolean;
  primaryTab: PrimaryTabId;
  studioTier: StudioTierMode;
  onSelectStudioTier: (tier: StudioTierMode) => void;
  onSelectStudioView: (view: StudioWorkspaceView) => void;
  section: 'bat-tu' | 'gieo-que';
  toolSubTab: ToolSubTabId;
  hasRealBirthDate: boolean;
  isLunarDivergentVnCn: boolean;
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
  onSelectPreset: (presetProfile: BirthProfileState) => void;
  onResetBlank: () => void;
  onProceedStep2: () => void;
  onSkipToStep3: () => void;
  onRetryBundle: () => void;
  rectBusy?: boolean;
  onBackRectification?: () => void;
  onRetryRectification: () => void;
  onSelectToolSubTab: (next: ToolSubTabId) => void;
  onCastMaiHoa: () => void;
  onCastThreeCoins: () => void;
  onReplayLiuyaoLines: (lines: readonly LiuyaoLineValue[]) => void;
  onAnswerRectQuestion: (qid: string, oid: string) => void;
  onSkipRectQuestion: (qid: string) => void;
  onLifeEventsChange: (events: RectificationLifeEventAnchor[]) => void;
  onHeadToHeadChoice: (choice: RectificationHeadToHeadChoice) => void;
  onConfirmHospitalHour: () => void;
  onManualLockBranch: (branchIndex: number) => void;
  onResetRectification: () => void;
  onProceedToReading: () => void;
  onReadGeneral: () => void;
  onInspectPalace: (branchIndex: number) => void;
  onGoToRectification: () => void;
  onToggleSilo: (silo: ActiveSiloMode) => void;
  onChangeTargetYear: (year: number) => void;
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
  showStudioOnboarding,
  primaryTab,
  studioTier,
  onSelectStudioTier,
  onSelectStudioView,
  toolSubTab, section,
  hasRealBirthDate,
  isLunarDivergentVnCn,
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
  savedProfilesCount,
  selectedBranch,
  setSelectedBranch,
  palaceDrawerNonce,
  inspectorTab,
  setInspectorTab,
  isInspectorFocused,
  setIsInspectorFocused,
  showDualDiff,
  setShowDualDiff,
  readingMode,
  workspacePrefs,
  shareOpen,
  setShareOpen,
  shareMaskName,
  setShareMaskName,
  copiedUrlToast,
  copiedDossierToast,
  copiedAiPromptToast,
  feedbackChartContext,
  onUpdateProfile,
  onSelectPreset,
  onResetBlank,
  onProceedStep2,
  onSkipToStep3,
  onRetryBundle,
  onRetryRectification,
  onBackRectification,
  rectBusy,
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
  onChangeTargetYear,
  onChangeReadingMode,
  onOpenGlossary,
  onOpenHopBan,
  onOpenSavedProfiles,
  onOpenPoster,
  onOpenXRay,
  onOpenProfileDialog,
  onCopyShareUrl,
  onCopyTextDossier,
  onCopyAiMasterPrompt,
}: EastStudioWorkspaceProps) {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-2 sm:px-4 py-2">
      {showStudioOnboarding && (
        <div className="flex min-h-[calc(100dvh-7rem)] items-center justify-center py-4">
          <BirthProfileForm
            variant="onboarding"
            title="Lập Lá Số Mới"
            subtitle="Nhập ngày giờ sinh và nơi sinh bên dưới."
            profile={profile}
            temporal={hasRealBirthDate ? (bundle?.temporal ?? null) : null}
            isLunarDivergentVnCn={hasRealBirthDate && isLunarDivergentVnCn}
            onUpdateProfile={onUpdateProfile}
            onSelectPreset={onSelectPreset}
            onResetBlank={onResetBlank}
            onProceedStep2={onProceedStep2}
            onSkipToStep3={onSkipToStep3}
          />
        </div>
      )}

      {!showStudioOnboarding && (
        <>
          {primaryTab === 'cong-cu' && hasRealBirthDate && (
            <div className="mx-auto max-w-[1040px] mb-4">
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
                <h2 className="m-0 font-display text-xl font-bold text-[var(--ink-deep)]">
                  Không thể tải dữ liệu lá số
                </h2>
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

          {primaryTab === 'cong-cu' && (
            <div className={hasRealBirthDate ? 'mx-auto max-w-[1040px] vm-screen-workspace' : 'mx-auto max-w-[1040px]'}>
              <Suspense
                fallback={
                  <div className="rounded-2xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--ink-secondary)]">
                    Đang mở công cụ chuyên sâu...
                  </div>
                }
              >
                <ExtendedToolsTab
                  section={section}
                  onChangeSection={onSelectStudioView}
                  initialSubTab={toolSubTab}
                  activeSubTab={toolSubTab}
                  onChangeSubTab={onSelectToolSubTab}
                  profile={profile}
                  bundle={bundle}
                  bundleLoading={bundleLoading}
                  bundleError={bundleError}
                  onRetryBundle={onRetryBundle}
                  rectification={rectification}
                  rectError={rectError}
                  onRetryRectification={onRetryRectification}
                  onBackRectification={onBackRectification}
                  rectBusy={rectBusy}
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
            </div>
          )}

          {bundle && hasRealBirthDate && primaryTab !== 'cong-cu' && (
            <div className="vm-screen-workspace">
              {/* Deep reading sub-views (Hỏi Chuyên Gia / 6 Chương Sâu) */}
              {isInspectorFocused ? (
                <div className="mx-auto w-full max-w-[920px] px-2 sm:px-4 py-3 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectStudioTier('plain')}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3.5 text-sm font-medium text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
                    >
                      <ArrowLeft size={15} aria-hidden="true" />
                      <span>Quay lại Đọc Dễ Hiểu</span>
                    </button>
                  </div>
                  <Suspense
                    fallback={<div className="vm-expert-card">Đang mở phần đọc chuyên sâu...</div>}
                  >
                    <LiveReadingInspector
                      profile={profile}
                      bundle={bundle}
                      selectedBranch={selectedBranch}
                      activeTab={inspectorTab}
                      isFocused={true}
                      showFocusToggle={false}
                      readingMode={readingMode}
                      onChangeReadingMode={onChangeReadingMode}
                      onOpenGlossary={onOpenGlossary}
                      rectAnswers={rectAnswers}
                      rectStatus={effectiveRectStatus}
                      copiedDossierToast={copiedDossierToast}
                      onChangeTab={setInspectorTab}
                      onToggleFocus={() => setIsInspectorFocused(false)}
                      onSelectBranch={(b) => {
                        setSelectedBranch(b);
                        setInspectorTab('cung');
                      }}
                      onCopyDossier={onCopyTextDossier}
                      onGoToRectification={onGoToRectification}
                      onOpenXRay={onOpenXRay}
                      onChangeTargetYear={onChangeTargetYear}
                    />
                  </Suspense>
                </div>
              ) : studioTier === 'plain' ? (
                /* TIER 1 (DEFAULT): Plain-Vietnamese Focus Mode */
                <Suspense
                  fallback={<div className="mx-auto w-full max-w-[760px] px-4 py-8 text-sm text-[var(--ink-muted)]">Đang mở bản đọc dễ hiểu...</div>}
                >
                  <PlainReadingView
                    profile={profile}
                    bundle={bundle}
                    isInvariantBundle={isInvariantBundle}
                    feedbackChartContext={feedbackChartContext}
                    onOpenBoard={(branchIndex) => {
                      if (typeof branchIndex === 'number') {
                        onInspectPalace(branchIndex);
                      } else {
                        onSelectStudioTier('board');
                      }
                    }}
                    onOpenAnnual={() => onSelectStudioView('tong-quan')}
                    onOpenQa={() => onSelectStudioView('hoi-chuyen-gia')}
                    onOpenHandbook={() => onSelectStudioView('sau-chuong')}
                    onOpenBaziLiuyao={() => onSelectStudioView('bat-tu')}
                    onOpenHopBan={onOpenHopBan}
                    onOpenTrachNhat={() => onSelectStudioView('chon-ngay')}
                    onOpenRectification={onGoToRectification}
                    onOpenShare={() => setShareOpen(true)}
                  />
                </Suspense>
              ) : isInvariantBundle ? (
                /* TIER 2 INVARIANT GUARD */
                <div className="mx-auto w-full max-w-[760px] px-4 py-8">
                  <section className="rounded-2xl border border-[var(--astral-gold-border)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-4">
                    <p className="m-0 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--astral-gold-ink)]">
                      CHẾ ĐỘ BẢO TOÀN · CHƯA KHÓA GIỜ SINH
                    </p>
                    <h2 className="m-0 font-display text-2xl font-bold text-[var(--ink-deep)]">
                      Chưa hiển thị toàn bàn 12 cung khi giờ sinh chưa được xác nhận
                    </h2>
                    <p className="m-0 text-[16.5px] leading-[1.78] text-[var(--ink-secondary)]">
                      Vì lá số Tử Vi thay đổi hoàn toàn theo khung giờ 2 tiếng (12 canh giờ), hệ thống không đoán bừa bản đồ 12 cung khi chưa khóa giờ sinh. Hãy hoàn tất bài Khảo Giờ Sinh (chỉ 2–3 phút) để mở chính xác Lá Số 12 Cung.
                    </p>
                    <button
                      type="button"
                      className="vm-btn vm-btn-primary"
                      style={{ minHeight: '46px' }}
                      onClick={onGoToRectification}
                    >
                      <Compass size={17} aria-hidden="true" />
                      <span>Bắt đầu Khảo Giờ Sinh</span>
                    </button>
                  </section>
                </div>
              ) : (
                /* TIER 2: Centered Clean 12-Palace Astrolabe (no permanent split sidebar) */
                <div
                  data-testid="studio-board-workspace"
                  className="mx-auto w-full max-w-[1120px] px-1 sm:px-2 py-2 space-y-3"
                >
                  <Suspense
                    fallback={<div className="vm-expert-card">Đang mở toàn bàn 12 cung...</div>}
                  >
                    {bundle.temporal.civilTime?.isDivergentFromSolar && (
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
                          className="inline-flex min-h-[36px] shrink-0 items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--vermilion-ink)] hover:bg-[var(--bg-elevated)] cursor-pointer whitespace-nowrap"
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
                      hideInternalDrawer={false}
                      useVaulDrawerOnMobile={true}
                      toolbarMode={workspacePrefs.toolbarMode === 'hidden' ? 'compact' : workspacePrefs.toolbarMode}
                      inspectorOpen={false}
                      defaultShowDaiVanScrubber={workspacePrefs.showDaiVanBar}
                      onToggleSilo={onToggleSilo}
                      onToggleDualDiff={() => setShowDualDiff((v) => !v)}
                      onChangeTargetYear={onChangeTargetYear}
                      onSelectBranch={(b) => setSelectedBranch(b)}
                      onPrint={() => window.print()}
                      onOpenPoster={onOpenPoster}
                      onOpenShare={() => setShareOpen(true)}
                      onOpenXRay={onOpenXRay}
                      shareOpen={shareOpen}
                      shareMaskName={shareMaskName}
                      copiedUrlToast={copiedUrlToast}
                      copiedAiPromptToast={copiedAiPromptToast}
                      onToggleShareMask={setShareMaskName}
                      onCopyShareUrl={onCopyShareUrl}
                      onCopyAiPrompt={onCopyAiMasterPrompt}
                      onEditProfile={() => onOpenProfileDialog('edit')}
                    />

                    {/* Subtle Deep Reading Actions below 12-Palace Board */}
                    <div className="vm-print-hide flex flex-wrap items-center justify-center gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => onSelectStudioView('sau-chuong')}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
                      >
                        <BookOpen size={15} aria-hidden="true" className="text-[var(--astral-gold-ink)]" />
                        <span>Đọc 6 Chương Sâu</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectStudioView('hoi-chuyen-gia')}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
                      >
                        <MessageSquareText size={15} aria-hidden="true" className="text-[var(--astral-gold-ink)]" />
                        <span>Hỏi Chuyên Gia</span>
                      </button>
                    </div>

                    <InlineStarRatingBar
                      className="mt-3"
                      chartContext={feedbackChartContext}
                    />
                  </Suspense>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
