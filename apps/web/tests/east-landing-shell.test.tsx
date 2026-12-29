import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EastLandingShell, type EastLandingShellProps } from '../src/east/EastLandingShell';
import { DEFAULT_READING_PREFS } from '../src/lib/readingPrefs';
import { sacredAudio } from '../src/lib/sacredAudio';
import { DEFAULT_SACRED_AUDIO_PREFS, SACRED_AUDIO_PREFS_KEY } from '../src/lib/sacredAudioPrefs';
import { createBlankBirthProfile } from '../src/lib/urlState';

afterEach(() => {
  cleanup();
  sacredAudio.setEnabled(false);
  sacredAudio.setDucked(false);
  sacredAudio.setScene('sanctuary');
  sacredAudio.updatePrefs({ ...DEFAULT_SACRED_AUDIO_PREFS });
  window.localStorage.removeItem(SACRED_AUDIO_PREFS_KEY);
  vi.restoreAllMocks();
});

function makeShellProps(overrides: Partial<EastLandingShellProps> = {}): EastLandingShellProps {
  return {
    isAgentsRoute: false,
    theme: 'son-mai',
    audioPlaying: false,
    audioUserElement: null,
    readingPrefs: { ...DEFAULT_READING_PREFS },
    savedProfilesCount: 2,
    hasCast: false,
    hasRealBirthDate: false,
    bundle: null,
    profile: { ...createBlankBirthProfile(), fullName: 'Minh' },
    isLunarDivergentVnCn: false,
    onChangeReadingPrefs: vi.fn(),
    onToggleTheme: vi.fn(),
    onToggleAudio: vi.fn(),
    onNavigateHome: vi.fn(),
    onOpenWest: vi.fn(),
    onOpenAgents: vi.fn(),
    onOpenStudio: vi.fn(),
    onOpenSavedProfiles: vi.fn(),
    onOpenHopBan: vi.fn(),
    onOpenMethodology: vi.fn(),
    onOpenGieoQue: vi.fn(),
    onOpenTrachNhat: vi.fn(),
    onOpenAskExpert: vi.fn(),
    onStartNewChart: vi.fn(),
    onOpenScanChart: vi.fn(),
    onReplayIntro: vi.fn(),
    onUpdateProfile: vi.fn(),
    onSelectPreset: vi.fn(),
    onResetBlank: vi.fn(),
    onProceedStep2: vi.fn(),
    onSkipToStep3: vi.fn(),
    ...overrides,
  };
}

describe('EastLandingShell — Ceremonial Header & Landing Prop Forwarding', () => {
  it('restores SacredAudioPopover in landing header with aria-pressed state and Ngũ Âm soundscapes', () => {
    const onToggleAudio = vi.fn();
    const { rerender } = render(
      <EastLandingShell {...makeShellProps({ audioPlaying: false, onToggleAudio })} />,
    );

    const header = screen.getByRole('banner');
    expect(header.className).toContain('vm-landing-header');
    const audioToggle = within(header).getByTestId('global-audio-toggle');
    expect(audioToggle.className).toContain('vm-landing-audio-trigger');
    expect(audioToggle.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(audioToggle);
    expect(onToggleAudio).toHaveBeenCalledTimes(1);

    const popover = screen.getByTestId('sacred-audio-popover');
    expect(popover).toBeTruthy();

    const coCam = within(popover).getByTestId('soundscape-btn-co-cam');
    const muaDem = within(popover).getByTestId('soundscape-btn-mua-dem');
    const thienChuong = within(popover).getByTestId('soundscape-btn-thien-chuong');
    const suoiRung = within(popover).getByTestId('soundscape-btn-suoi-rung');

    expect(coCam.textContent).toContain('Cổ Cầm');
    expect(muaDem.textContent).toContain('Mưa Đêm');
    expect(thienChuong.textContent).toContain('Chuông Xoay Thiền Viện');
    expect(suoiRung.textContent).toContain('Suối Rừng');

    rerender(<EastLandingShell {...makeShellProps({ audioPlaying: true, onToggleAudio })} />);
    expect(within(screen.getByRole('banner')).getByTestId('global-audio-toggle').getAttribute('aria-pressed')).toBe(
      'true',
    );
  });

  it('renders ReadingPrefsPopover, theme toggle, Đã lưu (N), Phương pháp, AI Agents, and GitHub link in header', () => {
    const props = makeShellProps({
      theme: 'hoang-giay',
      savedProfilesCount: 4,
    });
    render(<EastLandingShell {...props} />);

    const header = screen.getByRole('banner');

    expect(within(header).getByTestId('reading-prefs-trigger')).toBeTruthy();

    const themeToggle = within(header).getByTestId('global-theme-toggle');
    expect(themeToggle.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(themeToggle);
    expect(props.onToggleTheme).toHaveBeenCalledTimes(1);

    const savedBtn = within(header).getByRole('button', { name: 'Hồ sơ đã lưu (4)' });
    expect(savedBtn.textContent).toContain('Đã lưu');
    expect(savedBtn.textContent).toContain('(4)');
    fireEvent.click(savedBtn);
    expect(props.onOpenSavedProfiles).toHaveBeenCalledTimes(1);

    const methodologyBtn = within(header).getByTestId('header-methodology-btn');
    expect(methodologyBtn.textContent).toContain('Phương pháp');
    fireEvent.click(methodologyBtn);
    expect(props.onOpenMethodology).toHaveBeenCalledTimes(1);

    const agentsLink = within(header).getByTestId('header-agents-link');
    expect(agentsLink.textContent).toContain('AI Agents');
    fireEvent.click(agentsLink);
    expect(props.onOpenAgents).toHaveBeenCalledTimes(1);

    const githubLink = within(header).getByTestId('header-github-link');
    expect(githubLink.getAttribute('href')).toBe('https://github.com/sovana-lab');
  });

  it('forwards tool, onboarding, scan, replay, and saved-profile props into LandingPage', () => {
    const props = makeShellProps({ savedProfilesCount: 3 });
    render(<EastLandingShell {...props} />);

    // Single-portal anti-duplication invariant
    expect(screen.queryByTestId('landing-story-start-btn')).toBeNull();
    expect(screen.queryByTestId('landing-tool-chart')).toBeNull();

    fireEvent.click(screen.getByTestId('landing-start-chart-btn'));
    expect(props.onStartNewChart).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('landing-scan-chart-btn'));
    expect(props.onOpenScanChart).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('footer-replay-intro-btn'));
    expect(props.onReplayIntro).toHaveBeenCalledTimes(1);

    const savedShortcut = screen.getByTestId('landing-saved-profiles-btn');
    expect(savedShortcut.textContent).toContain('(3)');
    fireEvent.click(savedShortcut);
    expect(props.onOpenSavedProfiles).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('landing-tool-expert'));
    expect(props.onOpenAskExpert).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('landing-tool-gieo-que'));
    expect(props.onOpenGieoQue).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('landing-tool-trach-nhat'));
    expect(props.onOpenTrachNhat).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('landing-tool-hop-ban'));
    expect(props.onOpenHopBan).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('landing-tool-agents'));
    expect(props.onOpenAgents).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('landing-demo-chart-btn'));
    expect(props.onOpenStudio).toHaveBeenCalledWith(true);
  });
});
