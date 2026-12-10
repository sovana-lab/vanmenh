import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FeedbackWidget } from '../src/components/FeedbackWidget';
import { StudioShell } from '../src/components/studio/StudioShell';
import { DEMO_PRESETS } from '../src/lib/urlState';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function mockMobileViewport() {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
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

describe('Mobile 360dp Polish (Topbar truncation, compact Feedback FAB, and V5 E2E selector)', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('keeps Studio mobile topbar title readable on 360dp with compact West EN label, tightened gaps, and preserved accessible names', () => {
    mockMobileViewport();
    const profile = {
      ...DEMO_PRESETS[0]!.profile,
      fullName: 'Lê Minh Anh',
      hasBirthDate: true,
    };

    render(
      <StudioShell
        theme="hoang-giay"
        audioPlaying={false}
        activeView="la-so"
        mobileActiveTab="la-so"
        profile={profile}
        hasCast={true}
        savedProfiles={[]}
        onToggleTheme={() => {}}
        onToggleAudio={() => {}}
        onNavigateHome={() => {}}
        onOpenWest={() => {}}
        onSelectView={() => {}}
        onSelectMobileTab={() => {}}
        onNewProfile={() => {}}
        onOpenSavedModal={() => {}}
        onLoadSavedProfile={() => {}}
      >
        <div>Canvas</div>
      </StudioShell>,
    );

    const topbar = screen.getByTestId('studio-topbar');
    expect(topbar).toBeTruthy();

    const homeLink = screen.getByRole('link', { name: 'Về trang chủ VẬN MỆNH' });
    expect(homeLink.className).toContain('min-h-[44px]');

    const tierSwitch = screen.getByTestId('studio-tier-switch');
    expect(tierSwitch).toBeTruthy();

    const themeBtn = screen.getByTestId('global-theme-toggle');
    expect(themeBtn.getAttribute('aria-label')).toBe('Chuyển sang giao diện tối (Sơn Mài)');
    expect(themeBtn.className).toContain('min-h-[44px]');
    expect(themeBtn.className).toContain('min-w-[44px]');

    const utilityBtn = screen.getByTestId('studio-utility-menu-btn');
    expect(utilityBtn.className).toContain('min-h-[44px]');
    expect(utilityBtn.className).toContain('min-w-[44px]');

    // Opening consolidated utility menu surfaces mobile New Profile & West EN cleanly
    fireEvent.click(utilityBtn);
    expect(screen.getByTestId('studio-mobile-new-btn')).toBeTruthy();
    expect(screen.getByTestId('studio-mobile-west-link')).toBeTruthy();
  });

  it('renders FeedbackWidget floating trigger as a compact 44x44 icon-only circle on mobile with sr-only sm:not-sr-only label', () => {
    render(<FeedbackWidget />);

    const fab = screen.getByTestId('floating-feedback-btn');
    expect(fab.getAttribute('aria-label')).toBe('Góp ý');
    expect(fab.className).toContain('h-11');
    expect(fab.className).toContain('w-11');
    expect(fab.className).toContain('sm:h-auto');
    expect(fab.className).toContain('sm:w-auto');
    expect(fab.className).toContain('bottom-3');
    expect(fab.className).toContain('right-3');
    expect(fab.className).toContain('opacity-80');
    expect(fab.className).toContain('hover:opacity-100');

    // Label remains queryable via getByText & screen readers while visually hidden on < sm:
    const label = screen.getByText('Góp ý');
    expect(label.className).toContain('sr-only');
    expect(label.className).toContain('sm:not-sr-only');
    expect(screen.getByRole('button', { name: 'Góp ý' })).toBe(fab);

    // Clicking opens feedback modal cleanly
    fireEvent.click(fab);
    expect(screen.getByTestId('feedback-modal')).toBeTruthy();
  });

  it('removes stale pre-V5 section.vm-hero-banner selector from vanmenh.e2e.mjs while preserving security gates', () => {
    const e2eSource = readFileSync(resolve(process.cwd(), 'tests/e2e/vanmenh.e2e.mjs'), 'utf8');
    expect(e2eSource).not.toContain('section.vm-hero-banner');
    expect(e2eSource).toContain('birth-profile-onboarding-card');
    expect(e2eSource).toContain('assertBuiltBundleSecurity');
    expect(e2eSource).toContain('assertApiContractAndHeaders');
  });
});
