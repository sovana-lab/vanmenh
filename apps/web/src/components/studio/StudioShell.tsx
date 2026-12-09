import { useEffect, useState, type ReactNode } from 'react';
import {
  BookOpen,
  Bot,
  CalendarCheck,
  Compass,
  FolderHeart,
  Grid2X2,
  HeartHandshake,
  Layers,
  MessageSquareHeart,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PlusCircle,
  Sparkles,
  Sun,
  User,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import { useIsDesktop } from '../../hooks/useIsDesktop';
import { cn } from '../../lib/cn';
import { openFeedbackModal } from '../FeedbackWidget';
import {
  DEFAULT_READING_PREFS,
  type ReadingPrefs,
} from '../../lib/readingPrefs';
import type { WorkspacePrefs } from '../../lib/workspacePrefs';
import type { SacredTheme } from '../../lib/theme';
import type { BirthProfileState } from '../../lib/urlState';
import { ReadingPrefsPopover } from './ReadingPrefsPopover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';

export type StudioWorkspaceView =
  | 'la-so'
  | 'bat-tu'
  | 'hop-ban'
  | 'chon-ngay'
  | 'khao-gio'
  | 'agents';

export type MobileBottomNavTab = 'la-so' | 'luan-giai' | 'cong-cu' | 'ho-so';

const RAIL_COLLAPSED_STORAGE_KEY = 'vanmenh.railCollapsed.v1';

function readInitialRailCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(RAIL_COLLAPSED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export interface StudioShellProps {
  theme: SacredTheme;
  audioPlaying: boolean;
  readingPrefs?: ReadingPrefs;
  onChangeReadingPrefs?: (next: ReadingPrefs) => void;
  workspacePrefs?: WorkspacePrefs;
  onChangeWorkspacePrefs?: (next: WorkspacePrefs) => void;
  activeView: StudioWorkspaceView;
  mobileActiveTab: MobileBottomNavTab;
  profile: BirthProfileState;
  hasCast: boolean;
  savedProfiles: readonly BirthProfileState[];
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onNavigateHome: () => void;
  onOpenWest?: () => void;
  onOpenGlossary?: () => void;
  onSelectView: (view: StudioWorkspaceView) => void;
  onSelectMobileTab: (tab: MobileBottomNavTab) => void;
  onNewProfile: () => void;
  onOpenSavedModal: () => void;
  onLoadSavedProfile: (profile: BirthProfileState) => void;
  children: ReactNode;
}

const WORKSPACE_VIEWS: ReadonlyArray<{
  id: StudioWorkspaceView;
  label: string;
  shortLabel: string;
  icon: typeof Grid2X2;
}> = [
  { id: 'la-so', label: 'Tinh Bàn & Luận Giải', shortLabel: 'Tinh Bàn', icon: Grid2X2 },
  { id: 'bat-tu', label: 'Bát Tự & Lục Hào', shortLabel: 'Bát Tự', icon: Layers },
  { id: 'hop-ban', label: 'Hợp Bàn 2 Lá Số', shortLabel: 'Hợp Bàn', icon: HeartHandshake },
  { id: 'chon-ngay', label: 'Trạch Nhật', shortLabel: 'Trạch Nhật', icon: CalendarCheck },
  { id: 'khao-gio', label: 'Khảo Giờ Sinh', shortLabel: 'Khảo Giờ', icon: Compass },
  { id: 'agents', label: 'AI Agents / MCP', shortLabel: 'Agents', icon: Bot },
];

const MOBILE_BOTTOM_TABS: ReadonlyArray<{
  id: MobileBottomNavTab;
  label: string;
  icon: typeof Grid2X2;
}> = [
  { id: 'la-so', label: 'Lá Số', icon: Grid2X2 },
  { id: 'luan-giai', label: 'Luận Giải', icon: Sparkles },
  { id: 'cong-cu', label: 'Công Cụ', icon: Wrench },
  { id: 'ho-so', label: 'Hồ Sơ', icon: FolderHeart },
];

export function StudioShell({
  theme,
  audioPlaying,
  readingPrefs = DEFAULT_READING_PREFS,
  onChangeReadingPrefs = () => {},
  workspacePrefs,
  onChangeWorkspacePrefs,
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
  onSelectView,
  onSelectMobileTab,
  onNewProfile,
  onOpenSavedModal,
  onLoadSavedProfile,
  children,
}: StudioShellProps) {
  const isDesktop = useIsDesktop();
  const [railCollapsed, setRailCollapsed] = useState<boolean>(() => readInitialRailCollapsed());

  const railHidden = workspacePrefs?.railMode === 'hidden';
  const effectiveRailCollapsed = workspacePrefs
    ? workspacePrefs.railMode === 'collapsed'
    : railCollapsed;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(
        RAIL_COLLAPSED_STORAGE_KEY,
        effectiveRailCollapsed ? '1' : '0',
      );
    } catch {
      // Ignore storage failures
    }
  }, [effectiveRailCollapsed]);

  const handleToggleRailCollapse = () => {
    const nextCollapsed = !effectiveRailCollapsed;
    setRailCollapsed(nextCollapsed);
    if (workspacePrefs && onChangeWorkspacePrefs) {
      onChangeWorkspacePrefs({
        ...workspacePrefs,
        railMode: nextCollapsed ? 'collapsed' : 'expanded',
      });
    }
  };

  const activeProfileTitle =
    hasCast && profile.hasBirthDate !== false
      ? (profile.fullName ?? '').trim() || 'Lá Số Cá Nhân'
      : 'Hồ sơ mới';

  return (
    <TooltipProvider delayDuration={250}>
      <div className="vm-print-hide print:hidden min-h-dvh w-full bg-[var(--bg-canvas)] text-[var(--ink-deep)] flex flex-col lg:flex-row">
        {isDesktop ? (
          railHidden ? (
            <button
              type="button"
              data-testid="studio-rail-restore-btn"
              aria-label="Hiện thanh điều hướng Studio"
              title="Hiện thanh điều hướng Studio"
              onClick={() => {
                setRailCollapsed(false);
                if (workspacePrefs && onChangeWorkspacePrefs) {
                  onChangeWorkspacePrefs({ ...workspacePrefs, railMode: 'expanded' });
                }
              }}
              className="vm-glass-chrome fixed top-3 left-3 z-50 inline-flex h-10 w-10 items-center justify-center rounded-md border text-[var(--ink-deep)] hover:text-[var(--vermilion-ink)] transition-colors cursor-pointer"
            >
              <PanelLeftOpen size={17} aria-hidden="true" />
            </button>
          ) : (
          <aside
            data-testid="studio-left-rail"
            aria-label="Thanh điều hướng Studio"
            className={cn(
              'vm-glass-chrome vm-print-hide print:hidden sticky top-0 h-dvh shrink-0 flex flex-col border-r transition-[width] duration-200 z-40 select-none',
              effectiveRailCollapsed ? 'w-[60px]' : 'w-[224px]',
            )}
          >
            {/* Brand + Collapse */}
            <div
              className={cn(
                'flex items-center border-b border-[var(--border-fine)] px-2 h-12 shrink-0',
                effectiveRailCollapsed ? 'justify-center' : 'justify-between gap-1',
              )}
            >
              {!effectiveRailCollapsed && (
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateHome();
                  }}
                  className="inline-flex min-h-[44px] lg:min-h-[36px] items-center gap-1.5 no-underline text-[var(--ink-deep)] min-w-0"
                  title="Về trang giới thiệu VẬN MỆNH"
                >
                  <span
                    lang="zh-Hant"
                    aria-hidden="true"
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-xs bg-[var(--vermilion-anchor)] text-[var(--vermilion-cta-text)] font-display text-[13px] font-bold"
                  >
                    命
                  </span>
                  <span className="font-display text-[14.5px] font-bold tracking-[0.01em] whitespace-nowrap">
                    VẬN MỆNH
                  </span>
                </a>
              )}
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    data-testid="studio-rail-collapse-btn"
                    onClick={handleToggleRailCollapse}
                    aria-label={effectiveRailCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
                    aria-expanded={!effectiveRailCollapsed}
                    className="inline-flex min-h-[44px] min-w-[44px] lg:min-h-[36px] lg:min-w-[36px] lg:w-9 lg:h-9 shrink-0 items-center justify-center rounded-sm border border-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
                  >
                    {effectiveRailCollapsed ? (
                      <PanelLeftOpen size={17} aria-hidden="true" />
                    ) : (
                      <PanelLeftClose size={17} aria-hidden="true" />
                    )}
                  </button>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {effectiveRailCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
                </TooltipContent>
              </Tooltip>
            </div>

            {/* + New Profile CTA */}
            <div className="p-2 border-b border-[var(--border-fine)] shrink-0">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    data-testid="studio-new-profile-btn"
                    onClick={onNewProfile}
                    aria-label="Lập hồ sơ mới"
                    className={cn(
                      'w-full min-h-[44px] lg:min-h-[38px] inline-flex items-center rounded-sm border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-deep)] text-[13px] font-semibold transition-colors hover:border-[var(--vermilion-border)] hover:text-[var(--vermilion-ink)] cursor-pointer',
                      effectiveRailCollapsed ? 'justify-center px-0' : 'justify-start gap-2 px-3',
                    )}
                  >
                    <PlusCircle size={16} aria-hidden="true" className="shrink-0" />
                    {!effectiveRailCollapsed && <span className="truncate">Hồ sơ mới</span>}
                  </button>
                </TooltipTrigger>
                {effectiveRailCollapsed && <TooltipContent side="right">Lập hồ sơ mới</TooltipContent>}
              </Tooltip>
            </div>

            {/* Scrollable Workspace Views & Saved Profiles */}
            <div className="flex-1 overflow-y-auto px-2 py-2 flex flex-col gap-2.5">
              <nav aria-label="Không gian làm việc Studio" className="flex flex-col gap-0.5">
                {!effectiveRailCollapsed && (
                  <div className="px-2 pb-1 text-[11px] font-semibold tracking-wider uppercase text-[var(--ink-muted)]">
                    Không gian
                  </div>
                )}
                {WORKSPACE_VIEWS.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeView === item.id;
                  return (
                    <Tooltip key={item.id}>
                      <TooltipTrigger asChild>
                        <button
                          type="button"
                          onClick={() => onSelectView(item.id)}
                          aria-current={isActive ? 'page' : undefined}
                          aria-label={item.label}
                          className={cn(
                            'w-full min-h-[44px] lg:min-h-[38px] inline-flex items-center rounded-sm border text-[13px] transition-colors cursor-pointer',
                            effectiveRailCollapsed ? 'justify-center px-0' : 'justify-start gap-2.5 px-2.5',
                            isActive
                              ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)] font-semibold'
                              : 'border-transparent bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)]/70 hover:text-[var(--ink-deep)]',
                          )}
                        >
                          <Icon
                            size={16}
                            aria-hidden="true"
                            className={cn(
                              'shrink-0',
                              isActive ? 'text-[var(--vermilion-ink)]' : 'text-[var(--ink-muted)]',
                            )}
                          />
                          {!effectiveRailCollapsed && <span className="truncate">{item.label}</span>}
                        </button>
                      </TooltipTrigger>
                      {effectiveRailCollapsed && <TooltipContent side="right">{item.label}</TooltipContent>}
                    </Tooltip>
                  );
                })}
              </nav>

              {/* Saved Profiles Dock */}
              <div className="pt-2 border-t border-[var(--border-fine)] flex flex-col gap-1">
                {!effectiveRailCollapsed && (
                  <div className="flex items-center justify-between px-2 pb-0.5">
                    <span className="text-[11px] font-semibold tracking-wider uppercase text-[var(--ink-muted)]">
                      Hồ sơ ({savedProfiles.length})
                    </span>
                    <button
                      type="button"
                      onClick={onOpenSavedModal}
                      className="min-h-[44px] lg:min-h-[32px] px-1.5 text-[12px] font-medium text-[var(--ink-deep)] hover:underline cursor-pointer"
                    >
                      Quản lý
                    </button>
                  </div>
                )}

                {effectiveRailCollapsed ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={onOpenSavedModal}
                        aria-label={`Hồ sơ đã lưu (${savedProfiles.length})`}
                        className="w-full min-h-[44px] lg:min-h-[38px] inline-flex items-center justify-center rounded-sm border border-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
                      >
                        <FolderHeart size={16} aria-hidden="true" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="right">
                      Hồ sơ đã lưu ({savedProfiles.length})
                    </TooltipContent>
                  </Tooltip>
                ) : savedProfiles.length > 0 ? (
                  savedProfiles.slice(0, 4).map((saved) => {
                    const isCurrent = saved.id === profile.id;
                    return (
                      <button
                        key={saved.id}
                        type="button"
                        onClick={() => onLoadSavedProfile(saved)}
                        className={cn(
                          'w-full min-h-[44px] lg:min-h-[38px] inline-flex items-center gap-2 rounded-sm border px-2.5 text-left text-[12.5px] transition-colors cursor-pointer',
                          isCurrent
                            ? 'border-[var(--border-strong)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] font-semibold'
                            : 'border-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)]/70 hover:text-[var(--ink-deep)]',
                        )}
                      >
                        <User size={14} aria-hidden="true" className="shrink-0 text-[var(--ink-muted)]" />
                        <span className="truncate flex-1">{saved.fullName || 'Lá Số'}</span>
                      </button>
                    );
                  })
                ) : (
                  <button
                    type="button"
                    onClick={onOpenSavedModal}
                    className="w-full min-h-[44px] lg:min-h-[38px] inline-flex items-center gap-2 rounded-sm border border-dashed border-[var(--border-fine)] px-2.5 text-left text-[12px] text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] cursor-pointer"
                  >
                    <FolderHeart size={14} aria-hidden="true" className="shrink-0" />
                    <span className="truncate">Chưa lưu hồ sơ</span>
                  </button>
                )}
              </div>
            </div>

            {/* Bottom Utility Dock */}
            <div className="border-t border-[var(--border-fine)] p-2 flex flex-col gap-1 shrink-0">
              <div
                className={cn(
                  'flex items-center gap-1',
                  effectiveRailCollapsed ? 'flex-col' : 'justify-between',
                )}
              >
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      data-testid="global-theme-toggle"
                      aria-pressed={theme === 'son-mai'}
                      aria-label={
                        theme === 'hoang-giay'
                          ? 'Hoàng Giấy — Chuyển sang giao diện tối (Sơn Mài)'
                          : 'Sơn Mài — Chuyển sang giao diện giấy sáng (Hoàng Giấy)'
                      }
                      onClick={onToggleTheme}
                      className="min-h-[44px] min-w-[44px] lg:min-h-[38px] lg:min-w-[38px] inline-flex flex-1 items-center justify-center gap-1.5 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[12px] text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
                    >
                      {theme === 'hoang-giay' ? (
                        <Moon size={16} aria-hidden="true" />
                      ) : (
                        <Sun size={16} aria-hidden="true" />
                      )}
                      {!effectiveRailCollapsed && <span>{theme === 'son-mai' ? 'Sơn Mài' : 'Hoàng Giấy'}</span>}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right">
                    {theme === 'hoang-giay' ? 'Bật Sơn Mài Obsidian' : 'Bật Hoàng Giấy Sáng'}
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      data-sacred-audio-toggle="true"
                      data-testid="global-audio-toggle"
                      aria-label="Nhạc nền & Âm thanh tĩnh thất"
                      aria-pressed={audioPlaying}
                      onClick={onToggleAudio}
                      className={cn(
                        'min-h-[44px] min-w-[44px] lg:min-h-[38px] lg:min-w-[38px] inline-flex items-center justify-center rounded-sm border transition-colors cursor-pointer',
                        audioPlaying
                          ? 'border-[var(--ink-deep)] bg-[var(--bg-recessed)] text-[var(--ink-deep)]'
                          : 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]',
                      )}
                    >
                      {audioPlaying ? (
                        <Volume2 size={15} aria-hidden="true" />
                      ) : (
                        <VolumeX size={15} aria-hidden="true" />
                      )}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side="right">Âm thanh Ngũ Cung</TooltipContent>
                </Tooltip>

                <ReadingPrefsPopover
                  prefs={readingPrefs}
                  onChange={onChangeReadingPrefs}
                  workspacePrefs={workspacePrefs}
                  onChangeWorkspacePrefs={onChangeWorkspacePrefs}
                  triggerVariant="rail"
                  side="right"
                  align="end"
                />
              </div>

              {onOpenGlossary && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      data-testid="studio-rail-glossary-btn"
                      onClick={onOpenGlossary}
                      aria-label="Mở Từ điển Hán-Việt"
                      className={cn(
                        'w-full min-h-[40px] lg:min-h-[36px] inline-flex items-center rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[12px] font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--vermilion-border)] hover:text-[var(--vermilion-ink)] cursor-pointer',
                        effectiveRailCollapsed ? 'justify-center px-0' : 'justify-start gap-2 px-2.5',
                      )}
                    >
                      <BookOpen size={15} aria-hidden="true" className="shrink-0 text-[var(--vermilion-ink)]" />
                      {!effectiveRailCollapsed && <span className="truncate">Từ điển Hán-Việt</span>}
                    </button>
                  </TooltipTrigger>
                  {effectiveRailCollapsed && <TooltipContent side="right">Từ điển Hán-Việt</TooltipContent>}
                </Tooltip>
              )}

              {!effectiveRailCollapsed && onOpenWest && (
                <a
                  href="/en/west"
                  data-testid="studio-rail-west-link"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenWest();
                  }}
                  className="inline-flex min-h-[40px] lg:min-h-[36px] w-full items-center justify-between gap-2 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2.5 text-[12px] font-semibold text-[var(--ink-deep)] no-underline hover:border-[var(--border-strong)]"
                >
                  <span>West · EN</span>
                  <span className="text-[11px] font-normal text-[var(--ink-muted)]">Astrolabe →</span>
                </a>
              )}

              {!effectiveRailCollapsed && (
                <div className="flex items-center justify-between gap-1 pt-0.5">
                  <button
                    type="button"
                    onClick={() => openFeedbackModal()}
                    data-testid="footer-feedback-link"
                    style={{ minHeight: '44px' }}
                    className="inline-flex min-h-[44px] flex-1 items-center gap-1.5 rounded-sm px-2 text-[12px] text-[var(--ink-muted)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer text-left"
                  >
                    <MessageSquareHeart size={14} aria-hidden="true" />
                    <span className="truncate">Góp ý / Báo lỗi</span>
                  </button>
                  <a
                    href="https://github.com/sovana-lab"
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Sovana Lab trên GitHub"
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm text-[var(--ink-muted)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] no-underline"
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
                    </svg>
                  </a>
                </div>
              )}
            </div>
          </aside>
          )
        ) : (
          <header
            data-testid="studio-topbar"
            className="vm-print-hide print:hidden sticky top-0 z-40 flex h-[54px] w-full items-center justify-between gap-1.5 sm:gap-2 border-b border-[var(--border-fine)] bg-[var(--header-bg)] backdrop-blur-md px-2 sm:px-2.5"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              aria-label="Về trang chủ VẬN MỆNH"
              className="inline-flex flex-1 min-h-[44px] min-w-0 items-center gap-1.5 sm:gap-2 no-underline text-[var(--ink-deep)]"
            >
              <span
                lang="zh-Hant"
                className="inline-flex h-6 w-6 sm:h-7 sm:w-7 shrink-0 items-center justify-center rounded-xs bg-[var(--vermilion-anchor)] text-[var(--vermilion-cta-text)] font-display text-xs sm:text-sm font-bold"
              >
                命
              </span>
              <span
                data-testid="studio-topbar-title"
                className="font-display text-[14px] sm:text-[15px] font-bold tracking-tight sm:tracking-wide truncate"
              >
                {activeProfileTitle}
              </span>
            </a>

            <div
              data-testid="studio-topbar-actions"
              className="flex items-center gap-0.5 sm:gap-1.5 shrink-0"
            >
              {onOpenWest && (
                <a
                  href="/en/west"
                  data-testid="studio-mobile-west-link"
                  aria-label="West · EN — Chiêm tinh phương Tây"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenWest();
                  }}
                  className="inline-flex min-h-[44px] min-w-[34px] sm:min-w-[44px] items-center justify-center rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-1.5 sm:px-2 text-[11px] font-semibold text-[var(--ink-deep)] no-underline whitespace-nowrap"
                >
                  <span className="sr-only sm:not-sr-only">West · </span>
                  <span>EN</span>
                </a>
              )}
              <button
                type="button"
                data-sacred-audio-toggle="true"
                data-testid="global-audio-toggle"
                aria-label="Nhạc nền & Âm thanh tĩnh thất"
                aria-pressed={audioPlaying}
                onClick={onToggleAudio}
                className={cn(
                  'inline-flex max-[420px]:hidden min-h-[44px] min-w-[34px] sm:min-w-[44px] items-center justify-center rounded-sm border transition-colors cursor-pointer',
                  audioPlaying
                    ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                    : 'border-transparent bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)]',
                )}
              >
                {audioPlaying ? (
                  <Volume2 size={16} aria-hidden="true" />
                ) : (
                  <VolumeX size={16} aria-hidden="true" />
                )}
              </button>

              {onOpenGlossary && (
                <button
                  type="button"
                  data-testid="studio-mobile-glossary-btn"
                  aria-label="Mở Từ điển Hán-Việt"
                  title="Từ điển Hán-Việt"
                  onClick={onOpenGlossary}
                  className="inline-flex min-h-[44px] min-w-[34px] sm:min-w-[44px] items-center justify-center rounded-sm border border-transparent bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
                >
                  <BookOpen size={16} aria-hidden="true" />
                </button>
              )}

              <ReadingPrefsPopover
                prefs={readingPrefs}
                onChange={onChangeReadingPrefs}
                side="bottom"
                align="end"
                className="min-w-[34px] sm:min-w-[44px]"
              />

              <button
                type="button"
                data-testid="global-theme-toggle"
                aria-pressed={theme === 'son-mai'}
                aria-label={
                  theme === 'hoang-giay'
                    ? 'Chuyển sang giao diện tối (Sơn Mài)'
                    : 'Chuyển sang giao diện giấy sáng (Hoàng Giấy)'
                }
                onClick={onToggleTheme}
                className="inline-flex min-h-[44px] min-w-[34px] sm:min-w-[44px] items-center justify-center rounded-sm border border-transparent bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--bg-recessed)] hover:text-[var(--ink-deep)] cursor-pointer"
              >
                {theme === 'hoang-giay' ? (
                  <Moon size={16} aria-hidden="true" />
                ) : (
                  <Sun size={16} aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                data-testid="studio-mobile-new-btn"
                aria-label="Lập hồ sơ mới"
                onClick={onNewProfile}
                className="inline-flex min-h-[44px] min-w-[36px] sm:min-w-[44px] items-center justify-center rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] hover:border-[var(--vermilion-border)] hover:text-[var(--vermilion-ink)] cursor-pointer"
              >
                <PlusCircle size={16} aria-hidden="true" />
              </button>
            </div>
          </header>
        )}

        {/* Main Workspace Canvas */}
        <div className="flex-1 min-w-0 flex flex-col">
          <main
            id="top"
            className={cn(
              'flex-1 min-w-0 w-full',
              !isDesktop && 'pb-32',
            )}
          >
            {children}

            {!isDesktop && (
              <footer className="vm-print-hide print:hidden mt-12 border-t border-[var(--border-fine)] px-4 py-4 text-center text-xs text-[var(--ink-muted)]">
                <div>VẬN MỆNH™ · AGPL-3.0 · Không lưu dữ liệu cá nhân · Biết mệnh để tu tâm · Hiểu thời để giữ mình</div>
                <div className="mt-2 flex items-center justify-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => openFeedbackModal()}
                    data-testid="footer-feedback-link"
                    style={{ minHeight: '44px' }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-[var(--border-fine)] px-3 text-xs text-[var(--ink-secondary)] cursor-pointer"
                  >
                    <MessageSquareHeart size={14} aria-hidden="true" />
                    <span>Góp ý / Báo lỗi</span>
                  </button>
                </div>
              </footer>
            )}
          </main>
        </div>

        {/* Native 4-Item Mobile Bottom Navigation Bar */}
        {!isDesktop && (
          <nav
            data-testid="studio-mobile-nav"
            role="tablist"
            aria-label="Điều hướng Studio di động"
            className="vm-print-hide print:hidden fixed bottom-0 inset-x-0 z-50 grid grid-cols-4 border-t border-[var(--border-fine)] bg-[var(--mobile-surface-solid)] pb-[env(safe-area-inset-bottom)]"
          >
            {MOBILE_BOTTOM_TABS.map((tab) => {
              const Icon = tab.icon;
              const isSelected = mobileActiveTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectMobileTab(tab.id)}
                  className={cn(
                    'relative flex min-h-[56px] min-w-[44px] flex-col items-center justify-center gap-1 px-1 py-1.5 text-[11px] leading-none transition-colors cursor-pointer',
                    isSelected
                      ? 'text-[var(--vermilion-ink)] font-semibold'
                      : 'text-[var(--ink-muted)] font-medium hover:text-[var(--ink-secondary)]',
                  )}
                >
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute top-0 inset-x-4 h-[2px] rounded-full bg-[var(--vermilion-anchor)]"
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
            })}
          </nav>
        )}
      </div>
    </TooltipProvider>
  );
}
