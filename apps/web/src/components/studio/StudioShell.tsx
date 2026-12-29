import { useEffect, useState, type ReactNode } from 'react';
import {
  BookOpen,
  Bot,
  CalendarCheck,
  CalendarRange,
  ChevronDown,
  Coins,
  Compass,
  Download,
  Edit3,
  FolderHeart,
  Globe,
  Grid2X2,
  Grid3X3,
  HeartHandshake,
  Layers,
  MessageSquareHeart,
  MessageSquareText,
  Moon,
  PlusCircle,
  ScanLine,
  ScrollText,
  Share2,
  SlidersHorizontal,
  Sun,
  User,
  Wrench,
} from 'lucide-react';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import { cn } from '../../lib/cn';
import { handleRovingTabKeyDown } from '../../lib/useDialogA11y';
import { openFeedbackModal, registerFooterFeedbackTrigger } from '../feedbackBus';
import {
  DEFAULT_READING_PREFS,
  type ReadingFontId,
  type ReadingPrefs,
  type ReadingSizeId,
} from '../../lib/readingPrefs';
import type { WorkspacePrefs } from '../../lib/workspacePrefs';
import type { SacredTheme } from '../../lib/theme';
import type { BirthProfileState } from '../../lib/urlState';
import type { FiveElementVi } from '../../types/viewModels';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { ImperialAtmosphere } from './ImperialAtmosphere';
import { SacredAudioPopover } from './SacredAudioPopover';

export type StudioTierMode = 'plain' | 'board';

export type StudioWorkspaceView =
  | 'la-so'
  | 'bat-tu'
  | 'hop-ban'
  | 'chon-ngay'
  | 'ky-mon'
  | 'khao-gio'
  | 'hoi-chuyen-gia'
  | 'sau-chuong'
  | 'tong-quan' | 'cung' | 'gieo-que' | 'agents';

export type MobileBottomNavTab = 'luan-giai' | 'la-so' | 'cong-cu' | 'ho-so';

export interface StudioShellProps {
  theme: SacredTheme;
  audioPlaying?: boolean;
  userElement?: FiveElementVi | null;
  readingPrefs?: ReadingPrefs;
  onChangeReadingPrefs?: (next: ReadingPrefs) => void;
  workspacePrefs?: WorkspacePrefs;
  onChangeWorkspacePrefs?: (next: WorkspacePrefs) => void;
  studioTier?: StudioTierMode;
  onSelectStudioTier?: (tier: StudioTierMode) => void;
  activeView: StudioWorkspaceView;
  mobileActiveTab: MobileBottomNavTab;
  profile: BirthProfileState;
  hasCast: boolean;
  savedProfiles: readonly BirthProfileState[];
  onToggleTheme: () => void;
  onToggleAudio?: () => void;
  onNavigateHome: () => void;
  onOpenWest?: () => void;
  onOpenGlossary?: () => void;
  onOpenShare?: () => void;
  onOpenPoster?: () => void;
  onSelectView: (view: StudioWorkspaceView) => void;
  onSelectMobileTab: (tab: MobileBottomNavTab) => void;
  onNewProfile: () => void;
  onScanChart?: () => void;
  onEditProfile?: () => void;
  onOpenSavedModal: () => void;
  onLoadSavedProfile: (profile: BirthProfileState) => void;
  children: ReactNode;
}

type ToolMenuGroupId = 'menh-ly' | 'chiem-doan' | 'mo-rong';

const TOOL_MENU_GROUPS: ReadonlyArray<{
  id: ToolMenuGroupId;
  label: string;
}> = [
  { id: 'menh-ly', label: 'Mệnh Lý & Luận Giải' },
  { id: 'chiem-doan', label: 'Chiêm Đoán & Trạch Nhật' },
  { id: 'mo-rong', label: 'Mở Rộng & Hệ Sinh Thái' },
];

const TOOL_MENU_ITEMS: ReadonlyArray<{
  id: StudioWorkspaceView;
  group: ToolMenuGroupId;
  label: string;
  hint: string;
  icon: typeof Grid2X2;
}> = [
  {
    id: 'hoi-chuyen-gia',
    group: 'menh-ly',
    label: 'Hỏi Chuyên Gia',
    hint: 'Đặt câu hỏi trực tiếp theo lá số (chạy ngay + AI mở rộng)',
    icon: MessageSquareText,
  },
  {
    id: 'tong-quan',
    group: 'menh-ly',
    label: 'Xem theo năm & 12 Lưu Nguyệt',
    hint: 'Biểu đồ sóng 12 tháng âm lịch & Đại Vận',
    icon: CalendarRange,
  },
  {
    id: 'bat-tu',
    group: 'menh-ly',
    label: 'Bát Tự (Tứ Trụ)',
    hint: 'Ngũ hành, Thập Thần & Điều Hậu độc lập',
    icon: Layers,
  },
  {
    id: 'hop-ban',
    group: 'menh-ly',
    label: 'Hợp Bàn 2 Lá Số',
    hint: 'Đối chiếu độ hòa hợp giữa 2 hồ sơ trực tiếp toàn trang',
    icon: HeartHandshake,
  },
  {
    id: 'khao-gio',
    group: 'menh-ly',
    label: 'Khảo Giờ Sinh',
    hint: 'Kiểm tra nguồn giờ và đối chiếu khung giờ',
    icon: Compass,
  },
  {
    id: 'gieo-que',
    group: 'chiem-doan',
    label: 'Gieo Quẻ Lục Hào',
    hint: 'Mai Hoa & Gieo 3 đồng xu 3D + Nhật ký quẻ',
    icon: Coins,
  },
  {
    id: 'ky-mon',
    group: 'chiem-doan',
    label: 'Kỳ Môn Độn Giáp',
    hint: 'An bàn Cửu Cung Lạc Thư, Cửu Độn & phương vị cát hung',
    icon: Grid3X3,
  },
  {
    id: 'chon-ngay',
    group: 'chiem-doan',
    label: 'Chọn Ngày Tốt (Trạch Nhật)',
    hint: 'Xem ngày giờ cát lợi theo việc & mệnh',
    icon: CalendarCheck,
  },
  {
    id: 'agents',
    group: 'mo-rong',
    label: 'AI Agents / MCP',
    hint: 'Kết nối Claude, Cursor, ChatGPT (2025-06-18)',
    icon: Bot,
  },
];

const MOBILE_BOTTOM_TABS: ReadonlyArray<{
  id: MobileBottomNavTab;
  label: string;
  icon: typeof Grid2X2;
}> = [
  { id: 'luan-giai', label: 'Luận giải', icon: ScrollText },
  { id: 'la-so', label: '12 Cung', icon: Grid2X2 },
  { id: 'cong-cu', label: 'Công cụ', icon: Wrench },
  { id: 'ho-so', label: 'Hồ sơ', icon: FolderHeart },
];

const SIZE_OPTIONS: ReadonlyArray<{ id: ReadingSizeId; label: string }> = [
  { id: 'sm', label: 'Nhỏ' },
  { id: 'md', label: 'Vừa' },
  { id: 'lg', label: 'Lớn' },
  { id: 'xl', label: 'Rất lớn' },
];

const FONT_OPTIONS: ReadonlyArray<{ id: ReadingFontId; label: string }> = [
  { id: 'modern', label: 'Hiện đại' },
  { id: 'book', label: 'Sách in' },
  { id: 'calligraphy', label: 'Thư pháp' },
];

const SPACING_OPTIONS: ReadonlyArray<{ id: ReadingPrefs['spacing']; label: string }> = [
  { id: 'normal', label: 'Chuẩn' },
  { id: 'relaxed', label: 'Thoáng' },
];

export function StudioShell({
  theme,
  audioPlaying,
  userElement,
  readingPrefs = DEFAULT_READING_PREFS,
  onChangeReadingPrefs = () => {},
  studioTier = 'plain',
  onSelectStudioTier,
  activeView,
  mobileActiveTab,
  profile,
  hasCast,
  savedProfiles,
  onToggleTheme,
  onToggleAudio,
  onNavigateHome,
  onOpenWest,
  onOpenGlossary,
  onOpenShare,
  onOpenPoster,
  onSelectView,
  onSelectMobileTab,
  onNewProfile,
  onScanChart,
  onEditProfile,
  onOpenSavedModal,
  onLoadSavedProfile,
  children,
}: StudioShellProps) {
  const isDesktop = useIsDesktop();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [toolsMenuOpen, setToolsMenuOpen] = useState(false);
  const [utilityMenuOpen, setUtilityMenuOpen] = useState(false);
  const [suppressThemeHover, setSuppressThemeHover] = useState(false);

  useEffect(() => registerFooterFeedbackTrigger(), []);

  const activeProfileTitle =
    hasCast && profile.hasBirthDate !== false
      ? (profile.fullName ?? '').trim() || 'Lá Số Cá Nhân'
      : 'Hồ sơ mới';

  const toolsList = (
    <PopoverContent
      side={isDesktop ? 'bottom' : 'top'}
      align="end"
      sideOffset={8}
      aria-label="Công cụ mở rộng"
      className="w-80 max-w-[calc(100vw-1rem)] max-h-[min(75dvh,var(--radix-popover-content-available-height))] overflow-y-auto p-2"
    >
      {TOOL_MENU_GROUPS.map((group, groupIdx) => {
        const groupItems = TOOL_MENU_ITEMS.filter((item) => item.group === group.id);
        return (
          <div
            key={group.id}
            className={cn(groupIdx > 0 && 'mt-1.5 border-t border-[var(--border-fine)] pt-1.5')}
          >
            <div className="px-2.5 py-1 text-[13px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              {group.label}
            </div>
            <div className="flex flex-col gap-0.5">
              {group.id === 'mo-rong' && onOpenWest && (
                <button
                  type="button"
                  data-testid="studio-tool-item-west"
                  onClick={() => {
                    setToolsMenuOpen(false);
                    onOpenWest();
                  }}
                  className="flex min-h-[44px] w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)]"
                >
                  <Globe size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--astral-gold-ink)]" />
                  <span className="min-w-0">
                    <span className="block text-[14px] font-semibold leading-snug">
                      Chiêm Tinh Tây Phương &amp; Vedic
                    </span>
                    <span className="block text-[13px] text-[var(--ink-muted)] leading-snug">
                      Bản đồ sao Tây Phương, Jyotish &amp; đối chiếu hành tinh
                    </span>
                  </span>
                </button>
              )}
              {groupItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`studio-tool-item-${item.id}`}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      setToolsMenuOpen(false);
                      onSelectView(item.id);
                    }}
                    className={cn(
                      'flex min-h-[44px] w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer',
                      isActive
                        ? 'bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                        : 'text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)]',
                    )}
                  >
                    <Icon size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--astral-gold-ink)]" />
                    <span className="min-w-0">
                      <span className="block text-[14px] font-semibold leading-snug">{item.label}</span>
                      <span className="block text-[13px] text-[var(--ink-muted)] leading-snug">{item.hint}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </PopoverContent>
  );
  const isOnReadingCanvas = activeView === 'la-so';

  const handleSelectTier = (nextTier: StudioTierMode) => {
    if (onSelectStudioTier) {
      onSelectStudioTier(nextTier);
      return;
    }
    onSelectView('la-so');
  };

  const hasSelectedMobileTab = MOBILE_BOTTOM_TABS.some((tab) => tab.id === mobileActiveTab);

  return (
    <div className="vm-print-hide print:hidden relative min-h-dvh w-full overflow-x-clip bg-[var(--bg-canvas)] text-[var(--ink-deep)] flex flex-col">
      <ImperialAtmosphere variant="studio" />
      <a
        href="#top"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:rounded-md focus:border focus:border-[var(--border-strong)] focus:bg-[var(--bg-surface)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-[var(--ink-deep)] focus:shadow-lg focus:outline-2 focus:outline-offset-2 focus:outline-[var(--focus-ring-ink)]"
      >
        Bỏ qua tới nội dung chính
      </a>
      {/* SINGLE-ROW ULTRA-CLEAN TOP BAR (PC + Mobile) */}
      <header
        data-testid="studio-topbar"
        className="vm-print-hide print:hidden sticky top-0 z-40 w-full border-b border-[var(--border-fine)] bg-[var(--bg-canvas)] shadow-xs"
      >
        <div className="mx-auto flex h-[56px] w-full max-w-[1280px] items-center justify-between gap-2 px-2.5 sm:px-4">
          {/* Left: Brand Logo + Compact Profile Trigger */}
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              title="Về trang chủ VẬN MỆNH"
              className="inline-flex min-h-[44px] min-w-[44px] sm:min-w-0 shrink-0 items-center justify-center sm:justify-start gap-2 rounded-lg px-1 sm:px-1.5 no-underline text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)]/70 transition-colors"
            >
              <span
                lang="zh-Hant"
                aria-hidden="true"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-[var(--vermilion-anchor)] text-[var(--vermilion-cta-text)] font-display text-sm font-bold"
              >
                命
              </span>
              <span className="sr-only">Về trang chủ </span>
              <span className="sr-only sm:not-sr-only font-display text-[15px] font-bold tracking-[0.015em] whitespace-nowrap">
                VẬN MỆNH
              </span>
            </a>

            {/* Profile Popover (hidden on very small mobile because Mobile Bottom Bar has Hồ sơ) */}
            <Popover open={profileMenuOpen} onOpenChange={setProfileMenuOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  data-testid="studio-profile-trigger"
                  aria-label={`Hồ sơ hiện tại: ${activeProfileTitle}`}
                  className="hidden sm:inline-flex min-h-[44px] min-w-[44px] max-w-[190px] items-center gap-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2.5 text-[13px] font-medium text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  <User size={14} aria-hidden="true" className="shrink-0 text-[var(--astral-gold-ink)]" />
                  <span data-testid="studio-topbar-title" className="truncate">
                    {activeProfileTitle}
                  </span>
                  <ChevronDown size={14} aria-hidden="true" className="shrink-0 text-[var(--ink-muted)]" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                sideOffset={8}
                aria-label="Hồ sơ đang xem"
                className="w-72 p-2"
              >
                <div className="px-2.5 py-2 border-b border-[var(--border-fine)]">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    Hồ sơ đang xem
                  </div>
                  <div className="mt-0.5 text-sm font-semibold text-[var(--ink-deep)] truncate">
                    {activeProfileTitle}
                  </div>
                </div>

                <div className="py-1.5 flex flex-col gap-1">
                  {onEditProfile && hasCast && (
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onEditProfile();
                      }}
                      className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)] cursor-pointer"
                    >
                      <Edit3 size={15} aria-hidden="true" className="text-[var(--ink-muted)]" />
                      <span>Sửa ngày giờ sinh</span>
                    </button>
                  )}
                  <button
                    type="button"
                    data-testid="studio-new-profile-btn"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onNewProfile();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-medium text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)] cursor-pointer"
                  >
                    <PlusCircle size={15} aria-hidden="true" className="text-[var(--vermilion-ink)]" />
                    <span>Lập hồ sơ mới</span>
                  </button>
                  {onScanChart && (
                    <button
                      type="button"
                      data-testid="studio-scan-chart-btn"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onScanChart();
                      }}
                      className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-medium text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)] cursor-pointer"
                    >
                      <ScanLine size={15} aria-hidden="true" className="text-[var(--astral-gold-ink)]" />
                      <span>Quét ảnh lá số</span>
                    </button>
                  )}
                </div>

                {savedProfiles.length > 0 && (
                  <div className="border-t border-[var(--border-fine)] pt-1.5">
                    <div className="px-2.5 py-1 text-[13px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                      Hồ sơ đã lưu ({savedProfiles.length})
                    </div>
                    <div className="flex flex-col gap-0.5 max-h-48 overflow-y-auto">
                      {savedProfiles.slice(0, 5).map((saved) => {
                        const isCurrent = saved.id === profile.id;
                        return (
                          <button
                            key={saved.id}
                            type="button"
                            onClick={() => {
                              setProfileMenuOpen(false);
                              onLoadSavedProfile(saved);
                            }}
                            className={cn(
                              'flex min-h-[44px] w-full items-center gap-2 rounded-lg px-2.5 text-left text-[13px] cursor-pointer',
                              isCurrent
                                ? 'bg-[var(--bg-recessed)] font-semibold text-[var(--ink-deep)]'
                                : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)]/70 hover:text-[var(--ink-deep)]',
                            )}
                          >
                            <User size={13} aria-hidden="true" className="shrink-0 text-[var(--ink-muted)]" />
                            <span className="truncate flex-1">{saved.fullName || 'Lá Số'}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="border-t border-[var(--border-fine)] pt-1.5 mt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onOpenSavedModal();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-2.5 text-left text-xs font-semibold text-[var(--astral-gold-ink)] hover:bg-[var(--bg-recessed)] cursor-pointer"
                  >
                    <FolderHeart size={14} aria-hidden="true" />
                    <span>Quản lý tất cả hồ sơ</span>
                  </button>
                </div>
              </PopoverContent>
            </Popover>
          </div>

          {/* Center: 2-State Mode Switch [ Dễ hiểu | Toàn bàn 12 cung ] */}
          <div
            style={isDesktop ? undefined : { display: "none" }}
            data-testid="studio-tier-switch"
            role="group"
            aria-label="Chế độ xem lá số"
            className="inline-flex shrink-0 items-center rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-0.5"
          >
            <button
              type="button"
              data-testid="studio-tier-plain-btn"
              aria-pressed={isOnReadingCanvas && studioTier === 'plain'}
              onClick={() => handleSelectTier('plain')}
              className={cn(
                'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[10px] px-3 sm:px-3.5 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer',
                isOnReadingCanvas && studioTier === 'plain'
                  ? 'bg-[var(--bg-elevated)] text-[var(--ink-deep)] shadow-xs border border-[var(--border-strong)]'
                  : 'border border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]',
              )}
            >
              <ScrollText size={14} aria-hidden="true" className="hidden sm:inline shrink-0 text-[var(--astral-gold-ink)]" />
              <span>Luận giải</span>
            </button>
            <button
              type="button"
              data-testid="studio-tier-board-btn"
              aria-pressed={isOnReadingCanvas && studioTier === 'board'}
              onClick={() => handleSelectTier('board')}
              className={cn(
                'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-[10px] px-3 sm:px-3.5 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer',
                isOnReadingCanvas && studioTier === 'board'
                  ? 'bg-[var(--bg-elevated)] text-[var(--ink-deep)] shadow-xs border border-[var(--border-strong)]'
                  : 'border border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]',
              )}
            >
              <Grid2X2 size={14} aria-hidden="true" className="hidden sm:inline shrink-0 text-[var(--astral-gold-ink)]" />
              <span className="sm:hidden">12 cung</span>
              <span className="hidden sm:inline">Toàn bàn 12 cung</span>
            </button>
          </div>

          {/* Right: Compact Tools Menu (PC) + Theme + Utility Popover */}
          <div
            data-testid="studio-topbar-actions"
            className="flex shrink-0 items-center gap-1 sm:gap-1.5"
          >
            {/* Tools Dropdown (PC / tablet) */}
            {isDesktop && <Popover open={toolsMenuOpen} onOpenChange={setToolsMenuOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  data-testid="studio-tools-menu-btn"
                  className={cn(
                    'hidden md:inline-flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition-colors cursor-pointer',
                    !isOnReadingCanvas
                      ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)] font-semibold'
                      : 'border-[var(--border-fine)] bg-[var(--bg-surface)] text-[var(--ink-deep)] hover:border-[var(--border-strong)]',
                  )}
                >
                  <span>Công cụ</span>
                  <ChevronDown size={14} aria-hidden="true" className="text-[var(--ink-muted)]" />
                </button>
              </PopoverTrigger>
              {toolsList}
            </Popover>}

            {/* Sacred Audio Popover (Desktop + Mobile) — uniform compact icon trigger matching Theme & Utility */}
            <SacredAudioPopover
              audioPlaying={Boolean(audioPlaying)}
              onToggleAudio={onToggleAudio ?? (() => {})}
              userElement={userElement ?? null}
              triggerVariant="header"
              className="h-11! w-11! min-h-[44px] min-w-[44px] p-0! rounded-md! border border-transparent hover:border-[var(--border-fine)] hover:bg-[var(--bg-recessed)] [&_.vm-header-desktop-only]:hidden [&_.vm-eq-bars]:hidden"
            />

            {/* Quick Theme Toggle */}
            <button
              type="button"
              data-testid="global-theme-toggle"
              aria-pressed={theme === 'son-mai'}
              aria-label={
                theme === 'hoang-giay'
                  ? 'Chuyển sang giao diện tối (Sơn Mài)'
                  : 'Chuyển sang giao diện giấy sáng (Hoàng Giấy)'
              }
              title={theme === 'hoang-giay' ? 'Chuyển sang Sơn Mài (Tối)' : 'Chuyển sang Hoàng Giấy (Sáng)'}
              style={
                suppressThemeHover
                  ? { backgroundColor: 'transparent', borderColor: 'transparent' }
                  : undefined
              }
              onClick={() => {
                setSuppressThemeHover(true);
                onToggleTheme();
              }}
              onPointerLeave={() => {
                if (suppressThemeHover) setSuppressThemeHover(false);
              }}
              onMouseLeave={() => {
                if (suppressThemeHover) setSuppressThemeHover(false);
              }}
              onBlur={() => {
                if (suppressThemeHover) setSuppressThemeHover(false);
              }}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-transparent bg-transparent text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-fine)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)] cursor-pointer"
            >
              {theme === 'hoang-giay' ? <Moon size={17} aria-hidden="true" /> : <Sun size={17} aria-hidden="true" />}
            </button>

            {/* Consolidated Utility Menu */}
            <Popover open={utilityMenuOpen} onOpenChange={setUtilityMenuOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  data-testid="studio-utility-menu-btn"
                  aria-label="Mở menu tùy chỉnh và tiện ích"
                  title="Tùy chỉnh & Tiện ích"
                  className={cn(
                    'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border transition-colors cursor-pointer',
                    utilityMenuOpen
                      ? 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-deep)]'
                      : 'border-transparent bg-transparent text-[var(--ink-secondary)] hover:border-[var(--border-fine)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)]',
                  )}
                >
                  <SlidersHorizontal size={16} aria-hidden="true" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                sideOffset={8}
                aria-label="Tùy chỉnh và tiện ích Studio"
                className="w-72 max-h-[min(75dvh,calc(100dvh-5rem))] overflow-y-auto p-3 space-y-3"
              >
                {/* Reading Size */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    Cỡ chữ đọc
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {SIZE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={readingPrefs.size === opt.id}
                        onClick={() => onChangeReadingPrefs({ ...readingPrefs, size: opt.id })}
                        className={cn(
                          'min-h-[44px] rounded-lg border text-xs font-medium cursor-pointer',
                          readingPrefs.size === opt.id
                            ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)] font-semibold'
                            : 'border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]',
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Reading Font */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    Kiểu chữ
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {FONT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={readingPrefs.font === opt.id}
                        onClick={() => onChangeReadingPrefs({ ...readingPrefs, font: opt.id })}
                        className={cn(
                          'min-h-[44px] rounded-lg border text-xs font-medium cursor-pointer',
                          readingPrefs.font === opt.id
                            ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)] font-semibold'
                            : 'border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]',
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Line Spacing */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    Giãn dòng
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {SPACING_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={readingPrefs.spacing === opt.id}
                        onClick={() => onChangeReadingPrefs({ ...readingPrefs, spacing: opt.id })}
                        className={cn(
                          'min-h-[44px] rounded-lg border text-xs font-medium cursor-pointer',
                          readingPrefs.spacing === opt.id
                            ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)] font-semibold'
                            : 'border-[var(--border-fine)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]',
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick Utility Actions */}
                <div className="border-t border-[var(--border-fine)] pt-2 flex flex-col gap-1">
                  {hasCast && onOpenShare && (
                    <button
                      type="button"
                      data-testid="studio-utility-share-btn"
                      onClick={() => {
                        setUtilityMenuOpen(false);
                        onOpenShare();
                      }}
                      className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)] cursor-pointer"
                    >
                      <Share2 size={15} aria-hidden="true" className="text-[var(--astral-gold-ink)]" />
                      <span>Chia sẻ lá số</span>
                    </button>
                  )}

                  {hasCast && onOpenPoster && (
                    <button
                      type="button"
                      data-testid="studio-utility-poster-btn"
                      onClick={() => {
                        setUtilityMenuOpen(false);
                        onOpenPoster();
                      }}
                      className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)] cursor-pointer"
                    >
                      <Download size={15} aria-hidden="true" className="text-[var(--astral-gold-ink)]" />
                      <span>Tải Poster PNG</span>
                    </button>
                  )}

                  {onOpenGlossary && (
                    <button
                      type="button"
                      data-testid="studio-utility-glossary-btn"
                      onClick={() => {
                        setUtilityMenuOpen(false);
                        onOpenGlossary();
                      }}
                      className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)] cursor-pointer"
                    >
                      <BookOpen size={15} aria-hidden="true" className="text-[var(--astral-gold-ink)]" />
                      <span>Từ điển Hán-Việt</span>
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid="studio-mobile-new-btn"
                    onClick={() => {
                      setUtilityMenuOpen(false);
                      onNewProfile();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)] cursor-pointer sm:hidden"
                  >
                    <PlusCircle size={15} aria-hidden="true" className="text-[var(--vermilion-ink)]" />
                    <span>Lập hồ sơ mới</span>
                  </button>
                  {onScanChart && (
                    <button
                      type="button"
                      data-testid="studio-utility-scan-chart-btn"
                      onClick={() => {
                        setUtilityMenuOpen(false);
                        onScanChart();
                      }}
                      className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)] cursor-pointer sm:hidden"
                    >
                      <ScanLine size={15} aria-hidden="true" className="text-[var(--astral-gold-ink)]" />
                      <span>Quét ảnh lá số</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setUtilityMenuOpen(false);
                      openFeedbackModal();
                    }}
                    className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-2.5 text-left text-sm text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
                  >
                    <MessageSquareHeart size={15} aria-hidden="true" />
                    <span>Góp ý / Báo lỗi</span>
                  </button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT CANVAS */}
      <div
        className={cn(
          'relative z-10 flex-1 min-w-0 flex flex-col',
          !isDesktop && 'pb-[calc(5.25rem+env(safe-area-inset-bottom))]',
        )}
      >
        <main id="top" className="flex-1 min-w-0 w-full">
          {children}
        </main>

        <footer className="vm-print-hide print:hidden mt-10 border-t border-[var(--border-fine)] px-4 py-5 text-center text-xs text-[var(--ink-muted)] space-y-2">
          <div>
            VẬN MỆNH™ · Hồ sơ chỉ lưu cục bộ trên máy bạn · Biết mệnh để tu tâm · Hiểu thời để giữ mình
          </div>
          <div>Tác giả: <strong>Nguyễn Thanh Thế</strong> (Sovana Lab™)</div>
          <div>
            <button
              type="button"
              data-testid="footer-feedback-link"
              onClick={() => openFeedbackModal()}
              style={{ minHeight: '44px' }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-fine)] px-3 text-xs text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] cursor-pointer"
            >
              <MessageSquareHeart size={14} aria-hidden="true" />
              <span>Góp ý / Báo lỗi</span>
            </button>
          </div>
        </footer>
      </div>

      {/* MOBILE THUMB-ZONE BOTTOM NAVIGATION BAR (44px+ targets, safe-area-inset, solid surface for Helio P35) */}
      {!isDesktop && (
        <nav
          aria-label="Điều hướng Studio di động"
          className="vm-print-hide print:hidden fixed bottom-0 inset-x-0 z-50 border-t border-[var(--border-fine)] bg-[var(--mobile-surface-solid)] pb-[env(safe-area-inset-bottom)]"
        >
          <div
            data-testid="studio-mobile-nav"
            role="tablist"
            aria-label="Điều hướng Studio di động"
            className="grid grid-cols-4"
          >
            {MOBILE_BOTTOM_TABS.map((tab, index) => {
              const Icon = tab.icon;
              const isSelected = mobileActiveTab === tab.id;
              const isTabStop = isSelected || (!hasSelectedMobileTab && index === 0);
              const button = (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  tabIndex={isTabStop ? 0 : -1}
                  aria-selected={isSelected}
                  onClick={() => onSelectMobileTab(tab.id)}
                  onKeyDown={(e) =>
                    handleRovingTabKeyDown(e, index, MOBILE_BOTTOM_TABS.length, (nextIdx) => {
                      const nextTab = MOBILE_BOTTOM_TABS[nextIdx];
                      if (nextTab) onSelectMobileTab(nextTab.id);
                    })
                  }
                  className={cn(
                    'relative flex min-h-[56px] min-w-[44px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[12px] leading-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--focus-ring-ink)] cursor-pointer',
                    isSelected
                      ? 'text-[var(--vermilion-ink)] font-semibold'
                      : 'text-[var(--ink-muted)] font-medium hover:text-[var(--ink-secondary)]',
                  )}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 inset-x-4 h-[2px] rounded-full bg-[var(--vermilion-ink)]"
                    />
                  )}
                  <Icon
                    size={18}
                    aria-hidden="true"
                    className={isSelected ? 'text-[var(--vermilion-ink)]' : undefined}
                  />
                  <span>{tab.label}</span>
                </button>
              );
              return tab.id === 'cong-cu' ? (
                <Popover key={tab.id} open={toolsMenuOpen} onOpenChange={setToolsMenuOpen}>
                  <PopoverTrigger asChild>{button}</PopoverTrigger>
                  {toolsList}
                </Popover>
              ) : button;
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
