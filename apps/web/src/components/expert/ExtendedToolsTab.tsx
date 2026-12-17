import { Suspense, useState } from 'react';
import {
  Bot,
  CalendarCheck,
  Check,
  Compass,
  FileImage,
  FolderHeart,
  Grid3X3,
  HeartHandshake,
  Layers,
  Link2,
  MessageSquareText,
} from 'lucide-react';
import type { RectificationAnswerInput } from '../../lib/apiClient';
import type { ReadingModeId } from '../../lib/readingPrefs';
import { lazyWithRetry } from '../../lib/lazyWithRetry';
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
import { ChunkErrorBoundary } from '../ChunkErrorBoundary';

const ExpertQaTab = lazyWithRetry(() =>
  import('./ExpertQaTab').then((m) => ({ default: m.ExpertQaTab })),
);
const BaziLiuyaoPanel = lazyWithRetry(() =>
  import('../BaziLiuyaoPanel').then((m) => ({ default: m.BaziLiuyaoPanel })),
);
const TrachNhatTab = lazyWithRetry(() =>
  import('../TrachNhatTab').then((m) => ({ default: m.TrachNhatTab })),
);
const QimenPanel = lazyWithRetry(() =>
  import('../QimenPanel').then((m) => ({ default: m.QimenPanel })),
);
const Step2Rectification = lazyWithRetry(() =>
  import('../Step2Rectification').then((m) => ({ default: m.Step2Rectification })),
);

export type ExtendedSubTab = ToolSubTabId | 'tien-ich';

function normalizeSubTab(raw: ExtendedSubTab): ToolSubTabId {
  return raw === 'tien-ich' ? 'hop-ban' : raw;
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
  readingMode?: ReadingModeId;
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
  onReplayLiuyaoLines?: (
    lines: readonly LiuyaoLineValue[],
    meta?: { createdAtMs?: number; focusRelative?: string },
  ) => void;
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

const TOOL_SUBTABS: ReadonlyArray<{
  id: ToolSubTabId;
  label: string;
  icon: (active: boolean) => React.ReactNode;
}> = [
  {
    id: 'hoi-chuyen-gia',
    label: 'Hỏi Chuyên Gia',
    icon: () => <MessageSquareText size={15} aria-hidden="true" />,
  },
  {
    id: 'bazi-liuyao',
    label: 'Bát Tự & Gieo Quẻ',
    icon: () => <Layers size={15} aria-hidden="true" />,
  },
  {
    id: 'chon-ngay',
    label: 'Chọn Ngày Tốt',
    icon: () => <CalendarCheck size={15} aria-hidden="true" />,
  },
  {
    id: 'ky-mon',
    label: 'Kỳ Môn',
    icon: () => <Grid3X3 size={15} aria-hidden="true" />,
  },
  {
    id: 'hop-ban',
    label: 'Hợp Bàn',
    icon: () => <HeartHandshake size={15} aria-hidden="true" />,
  },
  {
    id: 'khao-gio',
    label: 'Khảo Giờ Sinh',
    icon: () => <Compass size={15} aria-hidden="true" />,
  },
];

export function ExtendedToolsTab({
  initialSubTab = 'bazi-liuyao',
  activeSubTab,
  section,
  onChangeSection,
  onChangeSubTab,
  profile,
  bundle,
  bundleLoading = false,
  bundleError = null,
  onRetryBundle,
  readingMode = 'plain',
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
  onOpenPoster,
  onOpenShare,
  onOpenCalibration,
  savedCount,
  rectAnswers = [],
  rectStatus = null,
  onInspectPalace,
  shareOpen = false,
  shareMaskName = false,
  copiedUrlToast = false,
  copiedAiPromptToast = false,
  onToggleShareMask,
  onCopyShareUrl,
  onCopyAiPrompt,
}: ExtendedToolsTabProps) {
  const [internalSubTab, setInternalSubTab] = useState<ToolSubTabId>(() =>
    normalizeSubTab(initialSubTab),
  );
  const [localShareOpen, setLocalShareOpen] = useState(false);

  const subTab = activeSubTab ? normalizeSubTab(activeSubTab) : internalSubTab;
  const effectiveShareOpen = onCopyShareUrl ? shareOpen : localShareOpen;

  const handleSelectSubTab = (next: ToolSubTabId) => {
    sacredAudio.playWoodblockTap();
    setInternalSubTab(next);
    onChangeSubTab?.(next);
  };

  const hasRealBirthDate = profile.hasBirthDate !== false;

  const trachNhatProfileKey = [
    hasRealBirthDate ? '1' : '0',
    profile.inputCalendarType,
    profile.year,
    profile.month,
    profile.day,
    profile.lunarYear,
    profile.lunarMonth,
    profile.lunarDay,
    profile.lunarIsLeapMonth ? '1' : '0',
    profile.hour,
    profile.minute,
    profile.gender,
    profile.birthLocation,
    profile.calendarMode,
    profile.hourCertaintyMode,
    profile.lockedShichenBranch ?? '',
    profile.leapMonthPolicy,
    profile.lateZiPolicy,
  ].join('|');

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
      <h1 className="vm-expert-h2">Nhập ngày giờ sinh để dùng {featureTitle}</h1>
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
      <div
        className="vm-subtab-bar vm-print-hide lg:hidden"
        role="tablist"
        aria-label="Công cụ chuyên sâu và tiện ích"
      >
        {TOOL_SUBTABS.map((item, idx) => {
          const isActive = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`extended-tool-tab-${item.id}`}
              aria-selected={isActive}
              aria-controls={`extended-tool-panel-${item.id}`}
              tabIndex={isActive ? 0 : -1}
              className={`vm-subtab-btn ${isActive ? 'active' : ''}`}
              style={{ minHeight: '44px' }}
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

      <div
        role="tabpanel"
        id={`extended-tool-panel-${subTab}`}
        aria-labelledby={`extended-tool-tab-${subTab}`}
      >
        {subTab === 'hoi-chuyen-gia' &&
          (!hasRealBirthDate ? (
            renderMissingBirthDateCard('Hỏi Chuyên Gia', true)
          ) : bundle?.expertReport ? (
            <ChunkErrorBoundary>
              <Suspense
                fallback={
                  <div className="vm-expert-card" role="status" aria-live="polite">
                    Đang mở mục Hỏi Chuyên Gia...
                  </div>
                }
              >
                <ExpertQaTab
                  profile={profile}
                  bundle={bundle}
                  report={bundle.expertReport}
                  readingMode={readingMode}
                  rectAnswers={rectAnswers}
                  rectStatus={rectStatus}
                  onInspectPalace={onInspectPalace ?? (() => {})}
                />
              </Suspense>
            </ChunkErrorBoundary>
          ) : (
            renderBundleFallback('Đang tổng hợp dữ liệu lá số cho Hỏi Chuyên Gia...')
          ))}

        {subTab === 'chon-ngay' && (
          <div className="vm-print-hide">
            <ChunkErrorBoundary>
              <Suspense
                fallback={
                  <div className="vm-expert-card" role="status" aria-live="polite">
                    Đang mở lịch Chọn Ngày Tốt (12 Trực · 28 Tú · Hoàng Đạo)...
                  </div>
                }
              >
                <TrachNhatTab key={trachNhatProfileKey} profile={profile} />
              </Suspense>
            </ChunkErrorBoundary>
          </div>
        )}

        {subTab === 'ky-mon' && (
          <div className="vm-print-hide">
            <ChunkErrorBoundary fallbackTitle="Không thể tải bàn Kỳ Môn Độn Giáp">
              <Suspense
                fallback={
                  <div className="vm-expert-card" role="status" aria-live="polite">
                    Đang mở bàn Kỳ Môn Độn Giáp (Cửu Cung Lạc Thư · Chai Bổ)...
                  </div>
                }
              >
                <QimenPanel
                  defaultLocation={profile.currentLocation || profile.birthLocation || 'Hà Nội'}
                  defaultCalendarMode={profile.calendarMode}
                />
              </Suspense>
            </ChunkErrorBoundary>
          </div>
        )}

        {subTab === 'hop-ban' && !hasRealBirthDate && renderMissingBirthDateCard('Hợp Bàn & Lưu Trữ', true)}

        {subTab === 'hop-ban' && hasRealBirthDate && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            <section className="vm-expert-card">
              <p className="vm-kicker-label">HỢP BÀN, LƯU TRỮ &amp; CHIA SẺ</p>
              <h1 className="vm-expert-h2">Hợp Bàn 2 Lá Số &amp; Xuất Ấn Bản</h1>
            <p className="vm-reading-prose" style={{ fontSize: '0.95rem', color: 'var(--ink-secondary)' }}>
              Tất cả công cụ dưới đây chạy riêng tư trên trình duyệt, không lưu trữ thông tin cá nhân trên máy chủ.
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
                disabled={!bundle || isInvariantOnly || !onOpenPoster}
                title={
                  !bundle || isInvariantOnly
                    ? 'Cần khóa giờ sinh (Khảo Giờ Sinh) trước khi xuất ảnh lá số 12 cung'
                    : undefined
                }
                onClick={() => onOpenPoster?.()}
              >
                <FileImage size={18} aria-hidden="true" />
                <span>
                  {!bundle || isInvariantOnly
                    ? 'Lưu Ảnh Lá Số Rõ Nét (Cần khóa giờ sinh)'
                    : 'Lưu Ảnh Lá Số Rõ Nét (PNG/SVG)'}
                </span>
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
              <button
                type="button"
                className="vm-btn"
                style={{ minHeight: '52px', justifyContent: 'flex-start' }}
                disabled={!onOpenShare && !onCopyShareUrl}
                onClick={() => {
                  if (onCopyShareUrl) {
                    onOpenShare?.();
                  } else {
                    setLocalShareOpen((v) => !v);
                    onOpenShare?.();
                  }
                }}
              >
                <Link2 size={18} aria-hidden="true" />
                <span>{copiedUrlToast ? 'Đã sao chép liên kết!' : 'Chia sẻ liên kết riêng tư'}</span>
              </button>
              <button
                type="button"
                data-testid="tools-copy-ai-prompt-btn"
                className={`vm-btn ${copiedAiPromptToast ? 'vm-btn-ink' : ''}`}
                style={{ minHeight: '52px', justifyContent: 'flex-start' }}
                disabled={!bundle || isInvariantOnly || !onCopyAiPrompt}
                title={
                  !bundle || isInvariantOnly
                    ? 'Cần khóa giờ sinh (Khảo Giờ Sinh) trước khi xuất hồ sơ AI Thầy Số'
                    : 'Sao chép hồ sơ Markdown (<4KB) để dán vào ChatGPT, Claude, Gemini, Cursor...'
                }
                onClick={() => onCopyAiPrompt?.()}
              >
                {copiedAiPromptToast ? (
                  <Check size={18} aria-hidden="true" />
                ) : (
                  <Bot size={18} aria-hidden="true" />
                )}
                <span>
                  {copiedAiPromptToast
                    ? 'Đã sao chép cho AI Thầy Số!'
                    : !bundle || isInvariantOnly
                      ? 'Copy cho AI Thầy Số (Cần khóa giờ sinh)'
                      : 'Copy cho AI Thầy Số'}
                </span>
              </button>
            </div>

            {(onToggleShareMask || (effectiveShareOpen && onCopyShareUrl)) && (
              <div
                style={{
                  marginTop: '0.85rem',
                  paddingTop: '0.85rem',
                  borderTop: '1px solid var(--border-fine)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.6rem',
                }}
              >
                {onToggleShareMask && (
                  <label
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      minHeight: '44px',
                      cursor: 'pointer',
                      fontSize: '0.92rem',
                      color: 'var(--ink-secondary)',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={shareMaskName}
                      onChange={(e) => onToggleShareMask(e.target.checked)}
                    />
                    <span>Ẩn họ tên thật khi chia sẻ &amp; xuất AI</span>
                  </label>
                )}
                {effectiveShareOpen && onCopyShareUrl && (
                  <button
                    type="button"
                    className="vm-btn vm-btn-primary vm-btn-sm"
                    style={{ minHeight: '44px' }}
                    onClick={onCopyShareUrl}
                  >
                    {copiedUrlToast ? 'Đã sao chép liên kết!' : 'Sao chép liên kết'}
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      )}

        {subTab === 'bazi-liuyao' &&
          (bundle ? (
            <section className="vm-expert-card">
              <ChunkErrorBoundary>
                <Suspense
                  fallback={
                    <div
                      role="status"
                      aria-live="polite"
                      style={{ padding: '1rem', color: 'var(--ink-muted)' }}
                    >
                      Đang mở bảng Tứ Trụ Bát Tự &amp; Gieo Quẻ Lục Hào...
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
                    hasBirthDate={hasRealBirthDate}
                    defaultLiuyaoOpen={!hasRealBirthDate}
                    isInvariantOnly={isInvariantOnly}
                    onOpenCalibration={onOpenCalibration}
                    mode="realm5"
                    activeSection={section}
                    onChangeSection={onChangeSection}
                  />
                </Suspense>
              </ChunkErrorBoundary>
            </section>
          ) : (
            renderBundleFallback('Đang lập Tứ Trụ Bát Tự & Quẻ Lục Hào...')
          ))}

        {subTab === 'khao-gio' && !hasRealBirthDate && renderMissingBirthDateCard('Khảo Giờ Sinh')}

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
              <ChunkErrorBoundary>
                <Suspense
                  fallback={
                    <div
                      role="status"
                      aria-live="polite"
                      style={{ padding: '1rem', color: 'var(--ink-muted)' }}
                    >
                      Đang mở bộ câu hỏi Khảo Giờ Sinh...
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
              </ChunkErrorBoundary>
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
    </div>
  );
}
