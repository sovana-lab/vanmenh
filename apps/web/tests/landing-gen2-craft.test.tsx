import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LandingPage, type LandingPageProps } from '../src/components/studio/LandingPage';
import { EastLandingShell, type EastLandingShellProps } from '../src/east/EastLandingShell';
import { DEFAULT_READING_PREFS } from '../src/lib/readingPrefs';
import { createBlankBirthProfile } from '../src/lib/urlState';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makeLandingProps(overrides: Partial<LandingPageProps> = {}): LandingPageProps {
  return {
    profile: { ...createBlankBirthProfile(), fullName: 'Minh' },
    temporal: null,
    isLunarDivergentVnCn: false,
    hasCast: false,
    onUpdateProfile: vi.fn(),
    onSelectPreset: vi.fn(),
    onResetBlank: vi.fn(),
    onProceedStep2: vi.fn(),
    onSkipToStep3: vi.fn(),
    onOpenStudio: vi.fn(),
    onOpenAgents: vi.fn(),
    ...overrides,
  };
}

function makeShellProps(overrides: Partial<EastLandingShellProps> = {}): EastLandingShellProps {
  return {
    isAgentsRoute: false,
    theme: 'son-mai',
    audioPlaying: false,
    audioUserElement: null,
    readingPrefs: { ...DEFAULT_READING_PREFS },
    savedProfilesCount: 1,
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
    onUpdateProfile: vi.fn(),
    onSelectPreset: vi.fn(),
    onResetBlank: vi.fn(),
    onProceedStep2: vi.fn(),
    onSkipToStep3: vi.fn(),
    ...overrides,
  };
}

describe('Gen 2 Landing Craft — Imperial Lacquer Motto, Single-Row Header & Flat Editorial Hierarchy', () => {
  it('removes all .vm-motto-sparkle and ✨ AI sparkles while framing motto with 4 Kim Sách L-corner brackets and lacquer mat', () => {
    const { container } = render(<EastLandingShell {...makeShellProps()} />);

    expect(container.querySelectorAll('.vm-motto-sparkle')).toHaveLength(0);
    expect(container.textContent).not.toContain('✨');

    const artwork = screen.getByTestId('hero-mountain-artwork');
    const mat = artwork.querySelector('.vm-hero-mountain-mat');
    expect(mat).toBeTruthy();
    expect(mat?.querySelector('img')?.getAttribute('src')).toBe('/brand/son-thuy-hero.jpg');
    expect(artwork.querySelector('[data-testid="floating-feedback-btn"]')).toBeNull();

    const motto = screen.getByTestId('humanistic-motto');
    const corners = motto.querySelectorAll('.vm-motto-corner');
    expect(corners).toHaveLength(4);
    for (const corner of corners) {
      expect(corner.getAttribute('aria-hidden')).toBe('true');
    }
    expect(motto.querySelector('.vm-motto-corner--tl')).toBeTruthy();
    expect(motto.querySelector('.vm-motto-corner--tr')).toBeTruthy();
    expect(motto.querySelector('.vm-motto-corner--bl')).toBeTruthy();
    expect(motto.querySelector('.vm-motto-corner--br')).toBeTruthy();

    // Couplet stays intact with both classical lines
    const lines = motto.querySelectorAll('.vm-motto-shimmer-text');
    expect(lines).toHaveLength(2);
    expect(lines[0]?.textContent).toContain('Biết mệnh để tu tâm');
    expect(lines[1]?.textContent).toContain('Hiểu thời để giữ mình');
  });

  it('keeps SacredAudioPopover accessible inside single-row vm-landing-header with vm-landing-shell wrapper', () => {
    const { container } = render(<EastLandingShell {...makeShellProps()} />);

    const shell = container.querySelector('.vm-landing-shell');
    expect(shell).toBeTruthy();

    const header = screen.getByRole('banner');
    expect(header.className).toContain('vm-landing-header');
    expect(within(header).getByText('VẬN MỆNH')).toBeTruthy();

    const audioBtn = within(header).getByTestId('global-audio-toggle');
    expect(audioBtn.className).toContain('vm-landing-audio-trigger');
    expect(audioBtn.getAttribute('aria-label')).toBe('Nhạc nền & Âm thanh tĩnh thất');
  });

  it('purges Sparkles icon and ✨ characters from LandingPage and EastLandingShell source files', () => {
    const landingSrc = readFileSync(
      resolve(process.cwd(), 'src/components/studio/LandingPage.tsx'),
      'utf8',
    );
    const shellSrc = readFileSync(
      resolve(process.cwd(), 'src/east/EastLandingShell.tsx'),
      'utf8',
    );

    expect(landingSrc).not.toContain('vm-motto-sparkle');
    expect(landingSrc).not.toContain('Sparkles');
    expect(landingSrc).not.toContain('✨');
    expect(shellSrc).not.toContain('Sparkles');
    expect(shellSrc).not.toContain('✨');

    render(<LandingPage {...makeLandingProps()} />);
    expect(screen.getByTestId('landing-tool-gieo-que')).toBeTruthy();
  });

  it('enforces semantic tokens, static high-contrast calligraphy, Kim Sách corners, and Sơn Mài lacquer mat in motto-shimmer.css', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/motto-shimmer.css'), 'utf8');

    // Zero hardcoded hex colors
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    // Zero sparkle, surface sheen, or text glare shimmer animations
    expect(css).not.toContain('vm-motto-sparkle');
    expect(css).not.toContain('@keyframes vm-motto-shimmer');
    expect(css).not.toContain('@keyframes vm-motto-surface-sheen');
    expect(css).not.toContain('@keyframes vm-motto-twinkle');
    expect(css).not.toContain('background-clip: text');
    expect(css).not.toContain('-webkit-text-fill-color: transparent');
    expect(css).not.toMatch(/backdrop-filter\s*:/i);

    // Architectural 8px x 8px Kim Sách L-corner brackets
    expect(css).toMatch(/\.vm-motto-corner\s*\{[^}]*width:\s*8px;[^}]*height:\s*8px;/s);
    expect(css).toContain('border-color: var(--astral-gold)');

    // Static high-contrast calligraphy on semantic surface token
    expect(css).toMatch(/\.vm-motto-shimmer-text\s*\{[^}]*color:\s*var\(--ink-deep\)/s);
    expect(css).toMatch(/\.vm-motto-shimmer-text\s*\{[^}]*line-height:\s*1\.38/s);

    // Sơn Mài dark lacquer museum mat frame
    expect(css).toMatch(/\[data-theme="son-mai"\]\s*\.vm-hero-mountain-frame[^{]*\{[^}]*padding:\s*10px;[^}]*background:\s*var\(--bg-recessed\)/s);
    expect(css).toContain('[data-theme="son-mai"] .vm-hero-mountain-mat');
    expect(css).toContain('[data-theme="son-mai"] .vm-hero-mountain-fade');
  });

  it('enforces single-row 52px header, FAB suppression on landing, balanced desktop hero, flat editorial hierarchy, and Newsreader typography in landing-sanctuary.css', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/landing-sanctuary.css'), 'utf8');

    // Single-row 52px nowrap header + quiet audio trigger
    expect(css).toMatch(/\.vm-landing-header\s+\.vm-clean-header-inner\s*\{[^}]*flex-wrap:\s*nowrap;[^}]*min-height:\s*52px;/s);
    expect(css).toMatch(/\.vm-landing-header\s+\.vm-clean-header-actions\s*\{[^}]*flex-wrap:\s*nowrap;[^}]*width:\s*auto;/s);
    expect(css).toContain('.vm-landing-header .vm-landing-audio-trigger');

    // Suppresses stray floating circular feedback button on landing
    expect(css).toMatch(/\.vm-landing-shell\s*~\s*\[data-testid="floating-feedback-btn"\]\s*\{[^}]*display:\s*none;/s);

    // Zero backdrop-filter blur (Helio P35 safe)
    expect(css).not.toMatch(/backdrop-filter:\s*blur\(/i);

    // Desktop above-the-fold balance
    expect(css).toMatch(/\.vm-sanctuary-hero\s*\{[^}]*min-height:\s*clamp\(/s);

    // Flat editorial Section 1 & single-border Section 2 tool tiles
    expect(css).toMatch(/\.vm-sanctuary-preview-card\s*\{[^}]*border:\s*none;[^}]*background:\s*transparent;/s);
    expect(css).toMatch(/\.vm-sanctuary-excerpt-box\s*\{[^}]*border:\s*none;[^}]*border-left:\s*2px solid var\(--astral-gold-border\);[^}]*background:\s*transparent;/s);
    expect(css).toMatch(/\.vm-sanctuary-tool-icon\s*\{[^}]*border:\s*none;[^}]*background:\s*transparent;/s);

    // Newsreader typography polish (Vietnamese stacked diacritics safe)
    expect(css).toMatch(/\.vm-sanctuary-h1\s*\{[^}]*line-height:\s*1\.38;[^}]*font-optical-sizing:\s*auto;[^}]*font-kerning:\s*normal;/s);
    expect(css).toMatch(/\.vm-sanctuary-section-title\s*\{[^}]*line-height:\s*1\.38;[^}]*font-optical-sizing:\s*auto;[^}]*font-kerning:\s*normal;/s);
    expect(css).toMatch(/\.vm-sanctuary-card-title\s*\{[^}]*line-height:\s*1\.38;[^}]*font-optical-sizing:\s*auto;[^}]*font-kerning:\s*normal;/s);
    expect(css).toMatch(/\.vm-sanctuary-tool-title\s*\{[^}]*line-height:\s*1\.38;[^}]*font-optical-sizing:\s*auto;[^}]*font-kerning:\s*normal;/s);

    // Trust strip uses clipped inter-item hairline dividers so flex wraps never leave dangling middots
    expect(css).toMatch(/\.vm-sanctuary-trust-strip\s*\{[^}]*overflow:\s*hidden;/s);
    expect(css).toMatch(/\.vm-sanctuary-trust-strip\s*>\s*li::before\s*\{[^}]*left:\s*-0\.625rem;/s);
  });

  it('removes the stray block-level Compass SVG from the landing footer colophon', () => {
    render(<EastLandingShell {...makeShellProps()} />);

    const footer = screen.getByRole('contentinfo');
    const colophon = within(footer).getByText(/Lịch thiên văn chuẩn mực/);
    expect(colophon.querySelectorAll('svg')).toHaveLength(0);

    const shellSrc = readFileSync(
      resolve(process.cwd(), 'src/east/EastLandingShell.tsx'),
      'utf8',
    );
    expect(shellSrc).not.toContain('Compass');
  });

  it('renders the 3 hero trust items as a semantic list without standalone middot separator spans', () => {
    const { container } = render(<LandingPage {...makeLandingProps()} />);

    const trustStrip = container.querySelector('.vm-sanctuary-trust-strip');
    expect(trustStrip).toBeTruthy();
    expect(trustStrip?.tagName).toBe('UL');

    const items = Array.from(trustStrip?.children ?? []);
    expect(items).toHaveLength(3);
    expect(items.every((item) => item.tagName === 'LI')).toBe(true);
    expect(items.every((item) => item.textContent?.trim() !== '·')).toBe(true);
    expect(items[0]?.textContent).toBe('Miễn phí · Hồ sơ chỉ lưu trên máy bạn');
    expect(items[1]?.textContent).toBe('Đọc theo ngày nếu chưa rõ giờ');
    expect(items[2]?.textContent).toBe('Chuẩn MCP 2025-06-18 cho AI Agents');
  });
});
