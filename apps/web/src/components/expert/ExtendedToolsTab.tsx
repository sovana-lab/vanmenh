import { lazy, Suspense, useState } from 'react';
import {
  Compass,
  FolderHeart,
  HeartHandshake,
  Layers,
} from 'lucide-react';
import type { RectificationAnswerInput } from '../../lib/apiClient';
import { sacredAudio } from '../../lib/sacredAudio';
import { handleRovingTabKeyDown } from '../../lib/useDialogA11y';
import type { BirthProfileState, ToolSubTabId } from '../../lib/urlState';
import type {
  LiuyaoLineValue,
  RectificationHeadToHeadChoice,
  RectificationLifeEventAnchor,
  WebFullBundle,
  WebRectificationViewModel,
} from '../../types/viewModels';

const BaziLiuyaoPanel = lazy(() =>
  import('../BaziLiuyaoPanel').then((m) => ({ default: m.BaziLiuyaoPanel })),
);
const Step2Rectification = lazy(() =>
  import('../Step2Rectification').then((m) => ({ default: m.Step2Rectification })),
);

export type ExtendedSubTab = ToolSubTabId | 'tien-ich';

function normalizeSubTab(raw: ExtendedSubTab): ToolSubTabId {
  if (raw === 'tien-ich') return 'hop-ban';
  if (raw === 'hoi-chuyen-gia' || raw === 'chon-ngay') return 'bazi-liuyao';
  return raw;
}

export interface ExtendedToolsTabProps {
  initialSubTab?: ExtendedSubTab;
  section?: 'gieo-que' | 'bat-tu';
  onChangeSection?: (next: 'gieo-que' | 'bat-tu') => void;
  activeSubTab?: ToolSubTabId;
  onChangeSubTab?: (next: ToolSubTabId) => void;
  profile: BirthProfileState;
  bundle: WebFullBundle | null;
  bundleLoading?: boolean;
  bundleError?: string | null;
  onRetryBundle?: () => void;
  rectification: WebRectificationViewModel | null;
  rectError: string | null;
  rectBusy?: boolean;
  consecutiveSkips?: number;
  onBackRectification?: () => void;
  onRetryRectification?: () => void;
  userAge: number;
  castMode: 'mai-hoa' | 'coin-cast';
  onCastMaiHoa: () => void;
  onCastThreeCoins: () => void;
  onReplayLiuyaoLines?: (lines: readonly LiuyaoLineValue[]) => void;
  onAnswerQuestion: (questionId: string, optionId: string) => void;
  onSkipQuestion?: (questionId: string) => void;
  rectLifeEvents?: RectificationLifeEventAnchor[];
  onLifeEventsChange?: (lifeEvents: RectificationLifeEventAnchor[]) => void;
  onHeadToHeadChoice?: (choice: RectificationHeadToHeadChoice, challengeId?: string) => void;
  onConfirmHospitalHour: () => void;
  onManualLockBranch: (branchIndex: number, origin?: 'manual' | 'estimated') => void;
  onResetRectification: () => void;
  onProceedToReading: () => void;
  onReadGeneral?: () => void;
  onStartRectificationFromUnknown?: () => void;
  onOpenHopBan: () => void;
  onOpenSavedProfiles: () => void;
  onOpenPoster?: () => void;
  onOpenShare?: () => void;
  onOpenCalibration?: () => void;
  savedCount: number;
  rectAnswers?: readonly RectificationAnswerInput[];
  rectStatus?: 'IN_PROGRESS' | 'LOCKED' | 'INVARIANT_INTERSECTION' | 'HOSPITAL_VERIFIED' | null;
  onInspectPalace?: (branchIndex: number) => void;
  shareOpen?: boolean;
  shareMaskName?: boolean;
  copiedUrlToast?: boolean;
  copiedAiPromptToast?: boolean;
  onToggleShareMask?: (masked: boolean) => void;
  onCopyShareUrl?: () => void;
  onCopyAiPrompt?: () => void;
}

// Web v1 strictly exposes the 3 core extended tools (Bát Tự, Hợp bàn, Khảo giờ sinh).
const TOOL_SUBTABS: ReadonlyArray<{
  id: ToolSubTabId;
  label: string;
  icon: (active: boolean) => React.ReactNode;
}> = [
  {
    id: 'bazi-liuyao',
    label: 'Bát Tự',
    icon: () => <Layers size={15} aria-hidden="true" />,
  },
  {
    id: 'hop-ban',
    label: 'Hợp bàn',
    icon: () => <HeartHandshake size={15} aria-hidden="true" />,
  },
  {
    id: 'khao-gio',
    label: 'Khảo giờ sinh',
    icon: () => <Compass size={15} aria-hidden="true" />,
  },
];

export function ExtendedToolsTab({
  initialSubTab = 'bazi-liuyao',
  activeSubTab,
  section,
  onChangeSubTab,
  profile,
  bundle,
  bundleLoading = false,
  bundleError = null,
  onRetryBundle,
  rectification,
  rectError,
  onRetryRectification,
  onBackRectification,
  rectBusy,
  consecutiveSkips,
  userAge,
  castMode,
  onCastMaiHoa,
  onCastThreeCoins,
  onReplayLiuyaoLines,
  onAnswerQuestion,
  onSkipQuestion,
  rectLifeEvents,
  onLifeEventsChange,
  onHeadToHeadChoice,
  onConfirmHospitalHour,
  onManualLockBranch,
  onResetRectification,
  onProceedToReading,
  onReadGeneral = onProceedToReading,
  onOpenHopBan,
  onOpenSavedProfiles,
  onOpenCalibration,
  savedCount,
  rectAnswers = [],
}: ExtendedToolsTabProps) {
  const [internalSubTab, setInternalSubTab] = useState<ToolSubTabId>(() =>
    normalizeSubTab(initialSubTab),
  );

  const subTab = activeSubTab ? normalizeSubTab(activeSubTab) : internalSubTab;

  const handleSelectSubTab = (next: ToolSubTabId) => {
    sacredAudio.playWoodblockTap();
    setInternalSubTab(next);
    onChangeSubTab?.(next);
  };

  const hasRealBirthDate = profile.hasBirthDate !== false;

  const isInvariantOnly = Boolean(
    bundle &&
      (bundle.activeSheet.isInvariantMasked ||
        bundle.effectiveShichenBranch === null ||
        bundle.expertReport?.mode === 'INVARIANT_ONLY' ||
        bundle.activeSheet.palacesByBranch.length < 12),
  );

  const renderMissingBirthDateCard = (featureTitle: string, showSavedShortcut = false) => (
    <section className="vm-expert-card">
      <p className="vm-kicker-label">CHƯA CÓ THÔNG TIN SINH THẦN</p>
      <h2 className="vm-expert-h2">Nhập ngày giờ sinh để dùng {featureTitle}</h2>
      <p className="vm-reading-prose" style={{ fontSize: '0.95rem', color: 'var(--ink-secondary)' }}>
        Hệ thống chỉ an sao và luận giải khi bạn đã nhập ngày sinh thật — không tự tạo lá số mẫu hay đoán giờ sinh ngầm.
      </p>
      <div className="flex flex-wrap gap-2 pt-1">
        {onOpenCalibration && (
          <button
            type="button"
            className="vm-btn vm-btn-primary"
            style={{ minHeight: '44px' }}
            onClick={onOpenCalibration}
          >
            <span>Nhập ngày giờ sinh</span>
          </button>
        )}
        {showSavedShortcut && (
          <button
            type="button"
            className="vm-btn"
            style={{ minHeight: '44px' }}
            onClick={onOpenSavedProfiles}
          >
            <FolderHeart size={16} aria-hidden="true" />
            <span>Hồ sơ đã lưu trên máy ({savedCount})</span>
          </button>
        )}
      </div>
    </section>
  );

  const renderBundleFallback = (loadingMessage: string) => {
    if (bundleError) {
      return (
        <div className="vm-expert-card vm-expert-card-accent" role="alert">
          <h3 className="vm-expert-h3">Không thể tải dữ liệu lá số</h3>
          <p className="vm-reading-prose">{bundleError}</p>
          {onRetryBundle && (
            <button
              type="button"
              className="vm-btn vm-btn-primary"
              style={{ minHeight: '44px' }}
              onClick={onRetryBundle}
            >
              Thử lại
            </button>
          )}
        </div>
      );
    }
    return (
      <div className="vm-expert-card" style={{ textAlign: 'center', padding: '1.5rem 1rem' }}>
        <p className="vm-kicker-label">ĐANG TẢI DỮ LIỆU</p>
        <p className="vm-reading-prose" style={{ margin: '0.4rem auto', textAlign: 'center' }}>
          {bundleLoading ? loadingMessage : 'Đang chuẩn bị công cụ luận giải...'}
        </p>
      </div>
    );
  };

  return (
    <div className="vm-workspace-column">
      {!section && (
        <div
          className="vm-subtab-bar vm-print-hide lg:hidden"
          role="tablist"
          aria-label="Công cụ mở rộng"
        >
          {TOOL_SUBTABS.map((item, idx) => {
            const isActive = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                className={`vm-subtab-btn ${isActive ? 'active' : ''}`}
                onClick={() => handleSelectSubTab(item.id)}
                onKeyDown={(e) => {
                  const target = e.target as HTMLElement | null;
                  if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
                  handleRovingTabKeyDown(e, idx, TOOL_SUBTABS.length, (nextIdx) => {
                    const nextItem = TOOL_SUBTABS[nextIdx];
                    if (nextItem) handleSelectSubTab(nextItem.id);
                  });
                }}
              >
                {item.icon(isActive)}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {subTab === 'hop-ban' && !hasRealBirthDate && renderMissingBirthDateCard('Hợp bàn', true)}

      {subTab === 'hop-ban' && hasRealBirthDate && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <section className="vm-expert-card">
            <p className="vm-kicker-label">HỢP BÀN &amp; HỒ SƠ</p>
            <h2 className="vm-expert-h2">Đối chiếu hai lá số (Hợp bàn)</h2>
            <p className="vm-reading-prose" style={{ fontSize: '0.95rem', color: 'var(--ink-secondary)' }}>
              Chọn người thứ hai hoặc hồ sơ đã lưu cục bộ trên máy để xem điểm tương đồng và khác biệt.
            </p>
            <div className="vm-expert-grid-2">
              <button
                type="button"
                className="vm-btn vm-btn-primary"
                style={{ minHeight: '52px', justifyContent: 'flex-start' }}
                onClick={onOpenHopBan}
              >
                <HeartHandshake size={18} aria-hidden="true" />
                <span>Hợp Bàn Vợ Chồng · Đối Tác · Cha Mẹ – Con Cái</span>
              </button>
              <button
                type="button"
                className="vm-btn"
                style={{ minHeight: '52px', justifyContent: 'flex-start' }}
                onClick={onOpenSavedProfiles}
              >
                <FolderHeart size={18} aria-hidden="true" />
                <span>Hồ sơ đã lưu trên máy ({savedCount})</span>
              </button>
            </div>
          </section>
        </div>
      )}

      {subTab === 'bazi-liuyao' &&
        (bundle ? (
          <section className="vm-expert-card">
            <Suspense
              fallback={
                <div style={{ padding: '1rem', color: 'var(--ink-muted)' }}>
                  Đang mở bảng Tứ Trụ Bát Tự...
                </div>
              }
            >
              <BaziLiuyaoPanel
                bazi={bundle.bazi}
                liuyao={bundle.liuyao}
                castMode={castMode}
                onCastMaiHoa={onCastMaiHoa}
                onCastThreeCoins={onCastThreeCoins}
                onReplayLiuyaoLines={onReplayLiuyaoLines}
                hasBirthDate={profile.hasBirthDate !== false}
                isInvariantOnly={isInvariantOnly}
                onOpenCalibration={onOpenCalibration}
                mode="bazi-only"
                activeSection="bat-tu"
              />
            </Suspense>
          </section>
        ) : (
          renderBundleFallback('Đang lập bảng Tứ Trụ Bát Tự...')
        ))}

      {subTab === 'khao-gio' && !hasRealBirthDate && renderMissingBirthDateCard('Khảo giờ sinh')}

      {subTab === 'khao-gio' && hasRealBirthDate && (
        <section className="vm-expert-card">
          {rectError ? (
            <div className="vm-expert-card-accent" role="alert" style={{ padding: '0.4rem 0 0.4rem 0.85rem' }}>
              <h3 className="vm-expert-h3">Chưa thể cập nhật câu trả lời</h3>
              <p className="vm-reading-prose">{rectError}</p>
              <button type="button" className="vm-btn min-h-[44px]" onClick={onReadGeneral}>
                Đọc phần chung
              </button>
              {onRetryRectification && (
                <button
                  type="button"
                  className="vm-btn vm-btn-primary"
                  style={{ minHeight: '44px' }}
                  onClick={onRetryRectification}
                >
                  Thử lại
                </button>
              )}
            </div>
          ) : rectification ? (
            <Suspense
              fallback={
                <div style={{ padding: '1rem', color: 'var(--ink-muted)' }}>
                  Đang mở bộ câu hỏi Khảo giờ sinh...
                </div>
              }
            >
              <Step2Rectification
                rectification={rectification}
                userAge={userAge}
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
                onAnswerQuestion={onAnswerQuestion}
                onSkipQuestion={onSkipQuestion}
                onConfirmHospitalHour={onConfirmHospitalHour}
                onManualLockBranch={onManualLockBranch}
                onResetRectification={onResetRectification}
                onProceedStep3={onProceedToReading}
              />
            </Suspense>
          ) : (
            <div role="status" className="py-6 text-center text-sm">
              Đang chuẩn bị câu hỏi…
              <button type="button" className="vm-btn min-h-[44px]" onClick={onReadGeneral}>
                Đọc phần chung
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
