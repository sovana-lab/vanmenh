import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { ExtendedToolsTab } from '../src/components/expert/ExtendedToolsTab';
import { DEMO_PRESETS, serializeProfileToUrl } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function stubAppGlobals(mockBundle = createMockBundle('saigon-1968')) {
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

  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/thien-thoi') {
        return new Response(JSON.stringify({ solarDate: '2026-12-07', shichenBranch: 5 }), { status: 200 });
      }
      if (url === '/api/chart/bundle') {
        return new Response(JSON.stringify(mockBundle), { status: 200 });
      }
      return new Response('{}', { status: 200 });
    }),
  );

  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText },
    configurable: true,
  });
  return { writeText };
}

describe('AI Master Prompt UI Wiring (PalaceEditorialSheet, ExtendedToolsTab, App Toast & CSS)', () => {
  afterEach(() => {
    cleanup();
    window.history.replaceState(null, '', '/');
    window.localStorage.clear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('hides AI Master Prompt & Share/Poster buttons in PalaceEditorialSheet for Web v1 while keeping customize drawer accessible', () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = createMockBundle('saigon-1968');

    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceEditorialSheet
            profileName={profile.fullName}
            gender={profile.gender}
            sheet={bundle.activeSheet}
            temporal={bundle.temporal}
            activeSilo="nam-phai"
            targetYear={2026}
            shareMaskName={false}
            copiedAiPromptToast={false}
            onToggleShareMask={vi.fn()}
            onCopyAiPrompt={vi.fn()}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    // Web v1 prunes Copy AI Master Prompt, Poster PNG, and Share Link from the 12-palace toolbar
    expect(screen.queryByTestId('chart-bar-copy-ai-btn')).toBeNull();
    expect(screen.queryByTestId('toolbar-poster-btn')).toBeNull();
    expect(screen.queryByTestId('toolbar-share-btn')).toBeNull();

    fireEvent.click(screen.getByTestId('chart-customize-trigger'));
    expect(screen.queryByTestId('chart-copy-ai-prompt-btn')).toBeNull();
  });

  it('renders full-page inline HopBanWorkspace in ExtendedToolsTab hop-ban without duplicating Share/Poster/AI Prompt buttons', async () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = createMockBundle('saigon-1968');

    render(
      <ExtendedToolsTab
        initialSubTab="hop-ban"
        activeSubTab="hop-ban"
        profile={profile}
        bundle={bundle}
        rectification={null}
        rectError={null}
        userAge={59}
        castMode="mai-hoa"
        onCastMaiHoa={vi.fn()}
        onCastThreeCoins={vi.fn()}
        onAnswerQuestion={vi.fn()}
        onConfirmHospitalHour={vi.fn()}
        onManualLockBranch={vi.fn()}
        onResetRectification={vi.fn()}
        onProceedToReading={vi.fn()}
        onOpenHopBan={vi.fn()}
        onOpenSavedProfiles={vi.fn()}
        onOpenPoster={vi.fn()}
        onOpenShare={vi.fn()}
        savedCount={1}
        shareOpen={false}
        shareMaskName={false}
        copiedUrlToast={false}
        copiedAiPromptToast={false}
        onToggleShareMask={vi.fn()}
        onCopyShareUrl={vi.fn()}
        onCopyAiPrompt={vi.fn()}
      />,
    );

    expect(await screen.findByTestId('hopban-inline-workspace')).toBeTruthy();
    expect(screen.getByTestId('run-hopban-btn')).toBeTruthy();
    expect(screen.queryByTestId('tools-copy-ai-prompt-btn')).toBeNull();
    expect(screen.queryByRole('button', { name: /Lưu Ảnh Lá Số Rõ Nét/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /Chia sẻ liên kết riêng tư/i })).toBeNull();
  });

  it('keeps toolbar-share-btn hidden in App 12 Cung toolbar for Web v1 while preserving app.css toast & responsive utility rules', async () => {
    const mockBundle = createMockBundle('saigon-1968');
    stubAppGlobals(mockBundle);
    const seededUrl = `${serializeProfileToUrl(DEMO_PRESETS[0]!.profile, 3)}&view=plain`;
    window.history.replaceState(null, '', seededUrl);

    render(<App />);

    await screen.findByTestId('plain-reading-view', {}, { timeout: 5000 });
    fireEvent.click(screen.getByTestId('studio-tier-board-btn'));
    await screen.findByTestId('astrolabe-grid', {}, { timeout: 5000 });

    expect(screen.queryByTestId('toolbar-share-btn')).toBeNull();
    expect(screen.queryByTestId('chart-bar-copy-ai-btn')).toBeNull();

    // Verify app.css defines .vm-copy-toast and mobile hide rule for .vm-chart-bar-desktop-only
    const cssText = readFileSync(resolve(process.cwd(), 'src/styles/app.css'), 'utf8');
    expect(cssText).toMatch(/\.vm-copy-toast\s*\{[^}]*var\(--bg-surface\)[^}]*var\(--astral-gold\)/s);
    expect(cssText).toMatch(/\.vm-chart-bar\s+\.vm-chart-bar-desktop-only\s*\{\s*display:\s*none\s*!important;\s*\}/);
  });
});
