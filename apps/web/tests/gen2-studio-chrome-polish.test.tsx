/** @vitest-environment jsdom */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  FeedbackWidget,
  openFeedbackModal,
} from '../src/components/FeedbackWidget';
import {
  StudioShell,
  type StudioWorkspaceView,
} from '../src/components/studio/StudioShell';
import {
  EastStudioWorkspace,
  type EastStudioWorkspaceProps,
} from '../src/east/EastStudioWorkspace';
import { DEMO_PRESETS } from '../src/lib/urlState';
import { DEFAULT_WORKSPACE_PREFS } from '../src/lib/workspacePrefs';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function mockViewport(isDesktop: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('1024px') ? isDesktop : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

function buildWorkspaceProps(
  overrides: Partial<EastStudioWorkspaceProps> = {},
): EastStudioWorkspaceProps {
  const bundle = createMockBundle('saigon-1968');
  return {
    isDesktop: false,
    isDemoChart: true,
    primaryTab: 'la-so',
    studioTier: 'plain',
    onSelectStudioTier: vi.fn(),
    onSelectStudioView: vi.fn(),
    toolSubTab: 'bazi-liuyao',
    hasRealBirthDate: true,
    isInvariantBundle: false,
    profile: {
      ...DEMO_PRESETS[0]!.profile,
      fullName: 'Lá Số Mẫu · Minh An',
      hasBirthDate: true,
      hasBirthTime: true,
    },
    setProfile: vi.fn(),
    bundle,
    bundleLoading: false,
    bundleError: null,
    rectification: null,
    rectError: null,
    rectAnswers: [],
    rectLifeEvents: [],
    effectiveRectStatus: null,
    userAge: 31,
    castMode: 'mai-hoa',
    savedProfilesCount: 0,
    selectedBranch: null,
    setSelectedBranch: vi.fn(),
    palaceDrawerNonce: 0,
    inspectorTab: 'tong-quan',
    setInspectorTab: vi.fn(),
    isInspectorFocused: false,
    setIsInspectorFocused: vi.fn(),
    showDualDiff: false,
    setShowDualDiff: vi.fn(),
    readingMode: 'plain',
    workspacePrefs: DEFAULT_WORKSPACE_PREFS,
    setWorkspacePrefs: vi.fn(),
    shareOpen: false,
    setShareOpen: vi.fn(),
    shareMaskName: false,
    setShareMaskName: vi.fn(),
    copiedUrlToast: false,
    copiedDossierToast: false,
    copiedAiPromptToast: false,
    feedbackChartContext: null,
    onUpdateProfile: vi.fn(),
    onRetryBundle: vi.fn(),
    onRetryRectification: vi.fn(),
    onSelectToolSubTab: vi.fn(),
    onCastMaiHoa: vi.fn(),
    onCastThreeCoins: vi.fn(),
    onReplayLiuyaoLines: vi.fn(),
    onAnswerRectQuestion: vi.fn(),
    onSkipRectQuestion: vi.fn(),
    onLifeEventsChange: vi.fn(),
    onHeadToHeadChoice: vi.fn(),
    onConfirmHospitalHour: vi.fn(),
    onManualLockBranch: vi.fn(),
    onResetRectification: vi.fn(),
    onProceedToReading: vi.fn(),
    onReadGeneral: vi.fn(),
    onInspectPalace: vi.fn(),
    onGoToRectification: vi.fn(),
    onToggleSilo: vi.fn(),
    onChangeTargetYear: vi.fn(),
    onChangeReadingMode: vi.fn(),
    onOpenGlossary: vi.fn(),
    onOpenHopBan: vi.fn(),
    onOpenSavedProfiles: vi.fn(),
    onOpenPoster: vi.fn(),
    onOpenXRay: vi.fn(),
    onOpenProfileDialog: vi.fn(),
    onCopyShareUrl: vi.fn(),
    onCopyTextDossier: vi.fn(),
    onCopyAiMasterPrompt: vi.fn(),
    ...overrides,
  };
}

describe('Gen-2 Studio Chrome Polish (P0 Sample Banner, P1 Duplicate Profile Bar & Sparkles Purge, P1 FeedbackWidget)', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders an ultra-compact single-row demo banner without Sparkles, aligned to max-w-[760px] with 44px tap targets and zero backdrop-blur', () => {
    const onOpenProfileDialog = vi.fn();
    render(<EastStudioWorkspace {...buildWorkspaceProps({ isDemoChart: true, onOpenProfileDialog })} />);

    const banner = screen.getByTestId('demo-chart-banner');
    expect(banner.className).toContain('max-w-[760px]');
    expect(banner.className).toContain('bg-[var(--bg-surface)]');
    expect(banner.className).not.toContain('backdrop-blur');

    // Compact mobile copy + crisp desktop copy on a single non-wrapping row
    const mobileCopy = screen.getByText('Đang xem lá số mẫu (1995)');
    expect(mobileCopy.className).toContain('sm:hidden');
    const desktopCopy = screen.getByText(
      /Đang xem lá số mẫu \(15\/06\/1995 · 10:00 · Hà Nội\)/,
    );
    expect(desktopCopy.className).toContain('hidden');
    expect(desktopCopy.className).toContain('sm:inline');
    expect(mobileCopy.parentElement?.className).toContain('truncate');
    expect(banner.firstElementChild?.className).toContain('flex-nowrap');

    // No sparkle emoji or lucide-sparkles SVG inside banner
    expect(banner.textContent).not.toContain('✨');
    expect(banner.querySelector('.lucide-sparkles')).toBeNull();

    // Compact CTA + 44x44 dismiss button
    const enterBtn = screen.getByTestId('demo-banner-enter-birth-btn');
    expect(enterBtn.textContent?.trim()).toBe('Nhập ngày sinh');
    expect(enterBtn.className).toContain('min-h-[44px]');
    fireEvent.click(enterBtn);
    expect(onOpenProfileDialog).toHaveBeenCalledWith('new');

    const dismissBtn = screen.getByTestId('demo-banner-dismiss-btn');
    expect(dismissBtn.className).toContain('min-h-[44px]');
    expect(dismissBtn.className).toContain('min-w-[44px]');
    fireEvent.click(dismissBtn);
    expect(screen.queryByTestId('demo-chart-banner')).toBeNull();
  });

  it('hides redundant .vm-profile-bar on desktop (sm:hidden) so tools view keeps clean vertical rhythm', () => {
    render(
      <EastStudioWorkspace
        {...buildWorkspaceProps({
          isDesktop: true,
          isDemoChart: false,
          primaryTab: 'cong-cu',
          toolSubTab: 'khao-gio',
          hasRealBirthDate: true,
        })}
      />,
    );

    const mobileRibbon = screen.getByTestId('mobile-profile-context-ribbon');
    expect(mobileRibbon.className).toContain('sm:hidden');
    expect(mobileRibbon.querySelector('.vm-profile-bar')).not.toBeNull();
    expect(mobileRibbon.querySelector('.vm-profile-bar-meta')).not.toBeNull();
  });

  it('purges all Sparkles icons from owned studio chrome files and replaces Luận giải icon with ScrollText while keeping compact SacredAudioPopover', () => {
    const workspaceSrc = readFileSync(
      resolve(process.cwd(), 'src/east/EastStudioWorkspace.tsx'),
      'utf8',
    );
    const shellSrc = readFileSync(
      resolve(process.cwd(), 'src/components/studio/StudioShell.tsx'),
      'utf8',
    );
    const feedbackSrc = readFileSync(
      resolve(process.cwd(), 'src/components/FeedbackWidget.tsx'),
      'utf8',
    );

    for (const src of [workspaceSrc, shellSrc, feedbackSrc]) {
      expect(src).not.toContain('Sparkles');
      expect(src).not.toContain('✨');
    }
    expect(shellSrc).toContain('ScrollText');

    mockViewport(true);
    const onToggleAudio = vi.fn();
    render(
      <StudioShell
        theme="son-mai"
        audioPlaying={false}
        userElement="Thủy"
        activeView={'la-so' as StudioWorkspaceView}
        mobileActiveTab="luan-giai"
        profile={{
          ...DEMO_PRESETS[0]!.profile,
          fullName: 'Lá Số Mẫu · Minh An',
          hasBirthDate: true,
          hasBirthTime: true,
        }}
        hasCast={true}
        savedProfiles={[]}
        onToggleTheme={vi.fn()}
        onToggleAudio={onToggleAudio}
        onNavigateHome={vi.fn()}
        onSelectView={vi.fn()}
        onSelectMobileTab={vi.fn()}
        onNewProfile={vi.fn()}
        onOpenSavedModal={vi.fn()}
        onLoadSavedProfile={vi.fn()}
      >
        <div>Studio Canvas</div>
      </StudioShell>,
    );

    // Luận giải tab pill uses classical ScrollText, zero sparkles
    const plainTabBtn = screen.getByTestId('studio-tier-plain-btn');
    expect(plainTabBtn.querySelector('.lucide-sparkles')).toBeNull();
    expect(plainTabBtn.querySelector('.lucide-scroll-text')).not.toBeNull();

    // MANDATORY KEEP: SacredAudioPopover remains in Studio topbar as a compact 44x44 icon trigger
    const audioTrigger = screen.getByTestId('global-audio-toggle');
    expect(audioTrigger.getAttribute('aria-label')).toBe('Nhạc nền & Âm thanh tĩnh thất');
    expect(audioTrigger.style.minHeight).toBe('44px');
    expect(audioTrigger.style.minWidth).toBe('44px');
    expect(audioTrigger.className).toContain('h-11!');
    expect(audioTrigger.className).toContain('w-11!');
    expect(audioTrigger.className).toContain('[&_.vm-header-desktop-only]:hidden');

    fireEvent.click(audioTrigger);
    expect(onToggleAudio).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('sacred-audio-popover')).toBeTruthy();
  });

  it('suppresses FeedbackWidget floating FAB whenever a footer trigger exists (Landing & Studio) while keeping modal opening via event & footer button', () => {
    mockViewport(true);
    render(
      <>
        <StudioShell
          theme="hoang-giay"
          audioPlaying={false}
          activeView="la-so"
          mobileActiveTab="luan-giai"
          profile={{ ...DEMO_PRESETS[0]!.profile, hasBirthDate: true, hasBirthTime: true }}
          hasCast={true}
          savedProfiles={[]}
          onToggleTheme={vi.fn()}
          onNavigateHome={vi.fn()}
          onSelectView={vi.fn()}
          onSelectMobileTab={vi.fn()}
          onNewProfile={vi.fn()}
          onOpenSavedModal={vi.fn()}
          onLoadSavedProfile={vi.fn()}
        >
          <div>12 Palaces Canvas</div>
        </StudioShell>
        <FeedbackWidget />
      </>,
    );

    // No stray floating FAB colliding with or duplicating the footer feedback button
    expect(screen.queryByTestId('floating-feedback-btn')).toBeNull();

    // Footer trigger still opens the modal cleanly
    fireEvent.click(screen.getByTestId('footer-feedback-link'));
    expect(screen.getByTestId('feedback-modal')).toBeTruthy();

    // Escape closes modal cleanly
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('feedback-modal')).toBeNull();

    // Custom event openFeedbackModal() also opens the modal cleanly
    act(() => {
      openFeedbackModal({ rating: 5, category: 'praise' });
    });
    expect(screen.getByTestId('feedback-modal')).toBeTruthy();
  });

  it('keeps standalone FeedbackWidget fallback FAB hidden on mobile (<640px) with accessible desktop spacing', () => {
    render(<FeedbackWidget />);

    const fab = screen.getByTestId('floating-feedback-btn');
    expect(fab.getAttribute('aria-label')).toBe('Góp ý');
    expect(fab.className).toContain('hidden');
    expect(fab.className).toContain('sm:inline-flex');
    expect(fab.className).toContain('min-h-[44px]');
    expect(fab.className).not.toContain('backdrop-blur');

    fireEvent.click(fab);
    expect(screen.getByTestId('feedback-modal')).toBeTruthy();
  });
});
