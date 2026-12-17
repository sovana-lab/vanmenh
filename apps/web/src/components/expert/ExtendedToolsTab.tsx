import { Suspense, useState, type ComponentProps } from 'react';
import {
  CalendarCheck,
  Compass,
  FolderHeart,
  Grid3X3,
  HeartHandshake,
  Layers,
  MessageSquareText,
} from 'lucide-react';
import type { RectificationAnswerInput } from '../../lib/apiClient';
import type { ReadingModeId } from '../../lib/readingPrefs';
import { lazyWithRetry } from '../../lib/lazyWithRetry';
import { sacredAudio } from '../../lib/sacredAudio';
import { handleRovingTabKeyDown } from '../../lib/useDialogA11y';
import type { BirthProfileState, ToolSubTabId } from '../../lib/urlState';
import type { WebQimenIntent, WebQimenPresetInput } from '../../types/qimen';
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
const HopBanWorkspace = lazyWithRetry(() =>
  import('../HopBanWorkspace').then((m) => ({ default: m.HopBanWorkspace })),
);

export type ExtendedSubTab = ToolSubTabId | 'tien-ich';

export interface QimenPresetInput {
  date?: string;
  time?: string;
  hour?: number;
  minute?: number;
  location?: string;
  intent?: WebQimenIntent | string;
  note?: string;
  sourceLabel?: string;
  nonce?: number;
}

const STEMS_VI_INDEX: Readonly<Record<string, number>> = {
  Giáp: 0,
  Ất: 1,
  Bính: 2,
  Đinh: 3,
  Mậu: 4,
  Kỷ: 5,
  Canh: 6,
  Tân: 7,
  Nhâm: 8,
  Quý: 9,
};

function normalizeQimenPreset(preset: QimenPresetInput | null): WebQimenPresetInput | null {
  if (!preset || !preset.date) return null;
  const time =
    preset.time ??
    (typeof preset.hour === 'number'
      ? `${String(Math.max(0, Math.min(23, Math.floor(preset.hour)))).padStart(2, '0')}:${String(
          Math.max(0, Math.min(59, Math.floor(preset.minute ?? 0))),
        ).padStart(2, '0')}`
      : '09:00');
  return {
    date: preset.date,
    time,
    ...(preset.location ? { location: preset.location } : {}),
    ...(preset.intent ? { intent: preset.intent as WebQimenIntent } : {}),
    ...(preset.note || preset.sourceLabel ? { note: preset.note ?? preset.sourceLabel } : {}),
  };
}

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
  savedProfiles?: BirthProfileState[];
  initialPartnerProfile?: BirthProfileState | null;
  qimenPreset?: QimenPresetInput | null;
  onOpenQimenAt?: (preset: QimenPresetInput) => void;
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
  onOpenHopBan?: () => void;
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
  savedProfiles = [],
  initialPartnerProfile = null,
  qimenPreset = null,
  onOpenQimenAt,
  bundle,
  bundleLoading = false,
  bundleError = null,
  onRetryBundle,
  readingMode = 'plain',
  castMode,
  onCastMaiHoa,
  onCastThreeCoins,
  onReplayLiuyaoLines,
  onOpenSavedProfiles,
  onOpenCalibration,
  savedCount,
  rectAnswers = [],
  rectStatus = null,
  onInspectPalace,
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

  const trachNhatProps: ComponentProps<typeof TrachNhatTab> = {
    profile,
    ...(onOpenQimenAt
      ? {
          onOpenQimenAt: (handoff) =>
            onOpenQimenAt({
              date: handoff.date,
              time: handoff.time,
              location: handoff.location,
              intent: handoff.intent,
              note: handoff.note,
            }),
        }
      : {}),
  };

  const yearPillar = hasRealBirthDate ? bundle?.bazi?.pillars?.[0] : undefined;
  const dayStemVi = hasRealBirthDate ? bundle?.bazi?.dayMasterStemVi : undefined;
  const natalYearStemIndex =
    yearPillar && yearPillar.stemVi in STEMS_VI_INDEX ? STEMS_VI_INDEX[yearPillar.stemVi]! : null;
  const natalDayStemIndex =
    dayStemVi && dayStemVi in STEMS_VI_INDEX ? STEMS_VI_INDEX[dayStemVi]! : null;
  const baziDungThanElement = hasRealBirthDate
    ? (bundle?.bazi?.dungThanSynthesis?.dungThanElementVi ??
      bundle?.bazi?.phuUcDungThan?.dungThanElementVi ??
      null)
    : null;
  const natalLabelVi =
    hasRealBirthDate && yearPillar
      ? `${profile.fullName.trim() || 'Bản Mệnh'} · Năm ${yearPillar.stemVi} ${yearPillar.branchVi}`
      : null;
  const normalizedQimenPreset = normalizeQimenPreset(qimenPreset);

  const qimenProps: ComponentProps<typeof QimenPanel> = {
    defaultLocation: profile.currentLocation || profile.birthLocation || 'Hà Nội',
    defaultCalendarMode: profile.calendarMode,
    natalYearStemIndex,
    natalDayStemIndex,
    baziDungThanElement,
    natalLabelVi,
    preset: normalizedQimenPreset,
  };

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
          <div>
            <ChunkErrorBoundary>
              <Suspense
                fallback={
                  <div className="vm-expert-card" role="status" aria-live="polite">
                    Đang mở lịch Chọn Ngày Tốt (12 Trực · 28 Tú · Hoàng Đạo)...
                  </div>
                }
              >
                <TrachNhatTab
                  key={trachNhatProfileKey}
                  {...trachNhatProps}
                />
              </Suspense>
            </ChunkErrorBoundary>
          </div>
        )}

        {subTab === 'ky-mon' && (
          <div>
            <ChunkErrorBoundary fallbackTitle="Không thể tải bàn Kỳ Môn Độn Giáp">
              <Suspense
                fallback={
                  <div className="vm-expert-card" role="status" aria-live="polite">
                    Đang mở bàn Kỳ Môn Độn Giáp (Cửu Cung Lạc Thư · Chai Bổ)...
                  </div>
                }
              >
                <QimenPanel {...qimenProps} />
              </Suspense>
            </ChunkErrorBoundary>
          </div>
        )}

        {subTab === 'hop-ban' && !hasRealBirthDate && renderMissingBirthDateCard('Hợp Bàn 2 Lá Số', true)}

        {subTab === 'hop-ban' && hasRealBirthDate && (
          <ChunkErrorBoundary fallbackTitle="Không thể tải không gian Hợp Bàn 2 Lá Số">
            <Suspense
              fallback={
                <div
                  className="vm-expert-card"
                  role="status"
                  aria-live="polite"
                  data-testid="hopban-workspace-loading"
                >
                  Đang mở không gian Hợp Bàn 2 Lá Số...
                </div>
              }
            >
              <HopBanWorkspace
                inline={true}
                currentProfile={profile}
                savedProfiles={savedProfiles}
                initialPartnerProfile={initialPartnerProfile}
              />
            </Suspense>
          </ChunkErrorBoundary>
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
      </div>
    </div>
  );
}
