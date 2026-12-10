import { lazy, Suspense } from 'react';
import { Compass, Edit3, PlusCircle, User } from 'lucide-react';
import { InlineStarRatingBar, type FeedbackChartContext } from '../components/FeedbackWidget';
import { ExtendedToolsTab } from '../components/expert/ExtendedToolsTab';
import { BirthProfileForm } from '../components/studio/BirthProfileForm';
import type { InspectorTabId } from '../components/studio/LiveReadingInspector';
import type { RectificationAnswerInput } from '../lib/apiClient';
import type { ReadingModeId } from '../lib/readingPrefs';
import type {
  ActiveSiloMode,
  BirthProfileState,
  PrimaryTabId,
  ToolSubTabId,
} from '../lib/urlState';
import { clampInspectorWidthPct, type WorkspacePrefs } from '../lib/workspacePrefs';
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
const PalaceEditorialSheet = lazy(() =>
  import('../components/PalaceEditorialSheet').then((m) => ({ default: m.PalaceEditorialSheet })),
);

export interface EastStudioWorkspaceProps {
  showStudioOnboarding: boolean;
  isDesktop: boolean;
  primaryTab: PrimaryTabId;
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
  splitContainerRef: React.RefObject<HTMLDivElement>;
  isDraggingSplit: boolean;
  setIsDraggingSplit: (dragging: boolean) => void;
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
  onRetryRectification: () => void;
  onSelectToolSubTab: (next: ToolSubTabId) => void;
  onCastMaiHoa: () => void;
  onCastThreeCoins: () => void;
  onReplayLiuyaoLines: (lines: readonly LiuyaoLineValue[]) => void;
  onAnswerRectQuestion: (qid: string, oid: string) => void;
  onLifeEventsChange: (events: RectificationLifeEventAnchor[]) => void;
  onHeadToHeadChoice: (choice: RectificationHeadToHeadChoice) => void;
  onConfirmHospitalHour: () => void;
  onManualLockBranch: (branchIndex: number) => void;
  onResetRectification: () => void;
  onProceedToReading: () => void;
  onStartRectificationFromUnknown: () => void;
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
  isDesktop,
  primaryTab,
  toolSubTab,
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
  setWorkspacePrefs,
  splitContainerRef,
  isDraggingSplit,
  setIsDraggingSplit,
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
  onSelectToolSubTab,
  onCastMaiHoa,
  onCastThreeCoins,
  onReplayLiuyaoLines,
  onAnswerRectQuestion,
  onLifeEventsChange,
  onHeadToHeadChoice,
  onConfirmHospitalHour,
  onManualLockBranch,
  onResetRectification,
  onProceedToReading,
  onStartRectificationFromUnknown,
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
                  onClick={onRetryBundle}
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
                onChangeSubTab={onSelectToolSubTab}
                profile={profile}
                bundle={bundle}
                bundleLoading={bundleLoading}
                bundleError={bundleError}
                onRetryBundle={onRetryBundle}
                rectification={rectification}
                rectError={rectError}
                onRetryRectification={onRetryRectification}
                userAge={userAge}
                castMode={castMode}
                onCastMaiHoa={onCastMaiHoa}
                onCastThreeCoins={onCastThreeCoins}
                onReplayLiuyaoLines={onReplayLiuyaoLines}
                onAnswerQuestion={onAnswerRectQuestion}
                rectLifeEvents={rectLifeEvents}
                onLifeEventsChange={onLifeEventsChange}
                onHeadToHeadChoice={onHeadToHeadChoice}
                onConfirmHospitalHour={onConfirmHospitalHour}
                onManualLockBranch={onManualLockBranch}
                onResetRectification={onResetRectification}
                onProceedToReading={onProceedToReading}
                onStartRectificationFromUnknown={onStartRectificationFromUnknown}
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
                                onClick={onGoToRectification}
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
                                onToggleSilo={onToggleSilo}
                                onToggleDualDiff={() => setShowDualDiff((v) => !v)}
                                onChangeTargetYear={onChangeTargetYear}
                                onSelectBranch={(b) => {
                                  setSelectedBranch(b);
                                  setInspectorTab('cung');
                                }}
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
                                  readingMode={readingMode}
                                  onChangeReadingMode={onChangeReadingMode}
                                  onOpenGlossary={onOpenGlossary}
                                  rectAnswers={rectAnswers}
                                  rectStatus={effectiveRectStatus}
                                  copiedDossierToast={copiedDossierToast}
                                  onChangeTab={setInspectorTab}
                                  onToggleFocus={() => setIsInspectorFocused(true)}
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
                        readingMode={readingMode}
                        onChangeReadingMode={onChangeReadingMode}
                        onOpenGlossary={onOpenGlossary}
                        rectAnswers={rectAnswers}
                        rectStatus={effectiveRectStatus}
                        copiedDossierToast={copiedDossierToast}
                        onChangeTab={setInspectorTab}
                        onToggleFocus={() => {}}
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
                          onClick={onGoToRectification}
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
                        onToggleSilo={onToggleSilo}
                        onToggleDualDiff={() => setShowDualDiff((v) => !v)}
                        onChangeTargetYear={onChangeTargetYear}
                        onSelectBranch={(b) => setSelectedBranch(b)}
                        onPrint={() => window.print()}
                        onOpenPoster={onOpenPoster}
                        onOpenShare={() => setShareOpen((v) => !v)}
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
}
