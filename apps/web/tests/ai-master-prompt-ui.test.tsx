import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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

  it('renders desktop chart-bar button + Customize Section 4 button, privacy mask toggle, and copied confirmation in PalaceEditorialSheet', () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = createMockBundle('saigon-1968');
    const onCopyAiPrompt = vi.fn();
    const onToggleShareMask = vi.fn();

    const { rerender } = render(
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
            onToggleShareMask={onToggleShareMask}
            onCopyAiPrompt={onCopyAiPrompt}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const chartBarBtn = screen.getByTestId('chart-bar-copy-ai-btn');
    expect(chartBarBtn.className).toContain('vm-chart-bar-desktop-only');
    expect(chartBarBtn.textContent).toContain('Copy cho AI Thầy Số');
    fireEvent.click(chartBarBtn);
    expect(onCopyAiPrompt).toHaveBeenCalledTimes(1);

    // Open Tùy chỉnh ▾ -> Section 4 renders even when only onCopyAiPrompt & onToggleShareMask are provided
    fireEvent.click(screen.getByTestId('chart-customize-trigger'));
    const sheetCopyBtn = screen.getByTestId('chart-copy-ai-prompt-btn');
    expect(sheetCopyBtn.textContent).toContain('Copy cho AI Thầy Số');
    expect(sheetCopyBtn.style.minHeight).toBe('44px');
    fireEvent.click(sheetCopyBtn);
    expect(onCopyAiPrompt).toHaveBeenCalledTimes(2);

    const maskCheckbox = screen.getByLabelText('Ẩn họ tên thật khi chia sẻ & xuất AI') as HTMLInputElement;
    expect(maskCheckbox.checked).toBe(false);
    fireEvent.click(maskCheckbox);
    expect(onToggleShareMask).toHaveBeenCalledWith(true);

    // Copied confirmation state flips labels in both places
    rerender(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceEditorialSheet
            profileName={profile.fullName}
            gender={profile.gender}
            sheet={bundle.activeSheet}
            temporal={bundle.temporal}
            activeSilo="nam-phai"
            targetYear={2026}
            shareMaskName={true}
            copiedAiPromptToast={true}
            onToggleShareMask={onToggleShareMask}
            onCopyAiPrompt={onCopyAiPrompt}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    expect(screen.getByTestId('chart-bar-copy-ai-btn').textContent).toContain('Đã sao chép AI!');
    expect(screen.getByTestId('chart-copy-ai-prompt-btn').textContent).toContain('Đã sao chép cho AI Thầy Số!');
    expect((screen.getByLabelText('Ẩn họ tên thật khi chia sẻ & xuất AI') as HTMLInputElement).checked).toBe(true);
  });

  it('renders ExtendedToolsTab hop-ban Copy button (enabled, copied, and INVARIANT_ONLY disabled) plus direct privacy mask checkbox', () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = createMockBundle('saigon-1968');
    const onCopyAiPrompt = vi.fn();
    const onToggleShareMask = vi.fn();
    const onOpenShare = vi.fn();
    const onCopyShareUrl = vi.fn();

    const baseProps = {
      initialSubTab: 'hop-ban' as const,
      activeSubTab: 'hop-ban' as const,
      profile,
      rectification: null,
      rectError: null,
      userAge: 59,
      castMode: 'mai-hoa' as const,
      onCastMaiHoa: vi.fn(),
      onCastThreeCoins: vi.fn(),
      onAnswerQuestion: vi.fn(),
      onConfirmHospitalHour: vi.fn(),
      onManualLockBranch: vi.fn(),
      onResetRectification: vi.fn(),
      onProceedToReading: vi.fn(),
      onOpenHopBan: vi.fn(),
      onOpenSavedProfiles: vi.fn(),
      onOpenPoster: vi.fn(),
      onOpenShare,
      savedCount: 1,
      shareOpen: false,
      shareMaskName: false,
      copiedUrlToast: false,
      copiedAiPromptToast: false,
      onToggleShareMask,
      onCopyShareUrl,
      onCopyAiPrompt,
    };

    const { rerender } = render(<ExtendedToolsTab {...baseProps} bundle={bundle} />);

    // Privacy mask checkbox is accessible directly even before opening the share link bar
    const directMaskCheckboxes = screen.getAllByLabelText('Ẩn họ tên thật khi chia sẻ & xuất AI');
    expect(directMaskCheckboxes).toHaveLength(1);
    fireEvent.click(directMaskCheckboxes[0]!);
    expect(onToggleShareMask).toHaveBeenCalledWith(true);

    const toolsBtn = screen.getByTestId('tools-copy-ai-prompt-btn') as HTMLButtonElement;
    expect(toolsBtn.disabled).toBe(false);
    expect(toolsBtn.style.minHeight).toBe('52px');
    expect(toolsBtn.textContent).toBe('Copy cho AI Thầy Số');
    fireEvent.click(toolsBtn);
    expect(onCopyAiPrompt).toHaveBeenCalledTimes(1);

    // When shareOpen becomes true, Sao chép liên kết appears without duplicating the checkbox
    rerender(
      <ExtendedToolsTab
        {...baseProps}
        bundle={bundle}
        shareOpen={true}
        shareMaskName={true}
        copiedAiPromptToast={true}
      />,
    );
    expect(screen.getAllByLabelText('Ẩn họ tên thật khi chia sẻ & xuất AI')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Sao chép liên kết' })).toBeTruthy();
    expect(screen.getByTestId('tools-copy-ai-prompt-btn').textContent).toBe('Đã sao chép cho AI Thầy Số!');

    // Disabled state when invariant masked / unverified birth hour
    const invariantBundle = {
      ...bundle,
      effectiveShichenBranch: null,
      activeSheet: { ...bundle.activeSheet, isInvariantMasked: true },
    };
    rerender(<ExtendedToolsTab {...baseProps} bundle={invariantBundle} />);
    const disabledBtn = screen.getByTestId('tools-copy-ai-prompt-btn') as HTMLButtonElement;
    expect(disabledBtn.disabled).toBe(true);
    expect(disabledBtn.title).toContain('Cần khóa giờ sinh (Khảo Giờ Sinh)');
    expect(disabledBtn.textContent).toBe('Copy cho AI Thầy Số (Cần khóa giờ sinh)');
  });

  it('copies masked/unmasked AI Master Prompt from App and renders accessible live toast', async () => {
    const mockBundle = createMockBundle('saigon-1968');
    const { writeText } = stubAppGlobals(mockBundle);
    const seededUrl = `${serializeProfileToUrl(DEMO_PRESETS[0]!.profile, 3)}&view=plain`;
    window.history.replaceState(null, '', seededUrl);

    render(<App />);

    await screen.findByTestId('plain-reading-view', {}, { timeout: 5000 });
    fireEvent.click(screen.getByTestId('studio-tier-board-btn'));
    fireEvent.click(await screen.findByTestId('toolbar-share-btn', {}, { timeout: 5000 }));
    const toolsBtn = await waitFor(() => {
      const btn = screen.getByRole('button', { name: 'Sao chép cho AI' }) as HTMLButtonElement;
      expect(btn.disabled).toBe(false);
      return btn;
    });

    fireEvent.click(toolsBtn);

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
      const toast = screen.getByTestId('ai-prompt-copied-toast');
      expect(toast.getAttribute('role')).toBe('status');
      expect(toast.getAttribute('aria-live')).toBe('polite');
      expect(toast.textContent).toContain('Đã sao chép hồ sơ AI Thầy Số (dán vào ChatGPT, Claude, Gemini, Cursor...)');
    });

    const unmaskedPrompt = writeText.mock.calls[0]![0] as string;
    expect(unmaskedPrompt).toContain(mockBundle.chartSha256);

    // Toggle maskIdentity via checkbox and copy again
    const maskCheckbox = screen.getByLabelText('Ẩn họ tên trong liên kết, bản chữ và nội dung cho AI') as HTMLInputElement;
    fireEvent.click(maskCheckbox);
    expect(maskCheckbox.checked).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Sao chép cho AI' }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(2);
    });
    const maskedPrompt = writeText.mock.calls[1]![0] as string;
    expect(maskedPrompt).toContain('Ẩn danh');
    expect(maskedPrompt).not.toContain(DEMO_PRESETS[0]!.profile.fullName);

    // Verify app.css defines .vm-copy-toast and mobile hide rule for .vm-chart-bar-desktop-only
    const cssText = readFileSync(resolve(process.cwd(), 'src/styles/app.css'), 'utf8');
    expect(cssText).toMatch(/\.vm-copy-toast\s*\{[^}]*var\(--bg-surface\)[^}]*var\(--astral-gold\)/s);
    expect(cssText).toMatch(/\.vm-chart-bar\s+\.vm-chart-bar-desktop-only\s*\{\s*display:\s*none\s*!important;\s*\}/);
  });
});
