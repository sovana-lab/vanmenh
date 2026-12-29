import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Astrolabe3DStage } from '../components/studio/Astrolabe3DStage';
import { LandingPage, type LandingPageProps } from '../components/studio/LandingPage';
import { Tilt3DCard } from '../components/studio/Tilt3DCard';
import {
  applyGraphicsQualityToDocument,
  GRAPHICS_QUALITY_STORAGE_KEY,
  readStoredGraphicsQuality,
  writeStoredGraphicsQuality,
} from '../lib/qualityGovernor';
import { createBlankBirthProfile } from '../lib/urlState';

const originalMatchMedia = window.matchMedia;

function mockMatchMedia(predicate: (query: string) => boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => ({
      matches: predicate(query),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.localStorage.removeItem(GRAPHICS_QUALITY_STORAGE_KEY);
  applyGraphicsQualityToDocument(null);
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: originalMatchMedia,
  });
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

describe('Astrolabe3DStage, Tilt3DCard & LandingPage 3D integration', () => {
  it('renders fallback-2d Hồn Thiên Nghi cleanly under jsdom/reduced-motion and unmounts without errors', () => {
    const { unmount } = render(<Astrolabe3DStage />);

    const stage = screen.getByTestId('astrolabe-3d-stage');
    expect(stage.getAttribute('data-tier')).toBe('fallback-2d');
    expect(stage.getAttribute('data-mode')).toBe('fallback-2d');
    expect(stage.querySelector('.vm-astro-visual')?.getAttribute('aria-hidden')).toBe('true');

    const fallback = screen.getByTestId('astrolabe-3d-fallback');
    expect(fallback.getAttribute('data-hidden')).toBe('false');
    expect(fallback.textContent).toContain('修');
    expect(screen.queryByTestId('astrolabe-3d-canvas')).toBeNull();

    expect(() => unmount()).not.toThrow();
  });

  it('respects prefers-reduced-motion: reduce and stays in fallback-2d', () => {
    mockMatchMedia((query) => query.includes('prefers-reduced-motion'));

    const { unmount } = render(<Astrolabe3DStage />);
    expect(screen.getByTestId('astrolabe-3d-stage').getAttribute('data-tier')).toBe('fallback-2d');
    expect(screen.getByTestId('astrolabe-3d-fallback')).toBeTruthy();
    expect(screen.queryByTestId('astrolabe-3d-canvas')).toBeNull();
    unmount();
  });

  it('renders Tilt3DCard with CSS-var tilt on fine pointer and disables cleanly on coarse pointer', () => {
    mockMatchMedia((query) => query.includes('pointer: fine'));

    const rafSpy = vi
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((cb: FrameRequestCallback) => {
        cb(16);
        return 1;
      });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const { unmount } = render(
      <Tilt3DCard maxTiltDeg={5}>
        <span>Card Body</span>
      </Tilt3DCard>,
    );

    const card = screen.getByTestId('tilt-3d-card');
    expect(card.textContent).toContain('Card Body');
    expect(card.getAttribute('data-sheen')).toBe('true');

    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 200,
      height: 100,
      right: 200,
      bottom: 100,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    fireEvent(
      card,
      new MouseEvent('pointermove', { bubbles: true, clientX: 200, clientY: 0 }),
    );
    expect(card.dataset.tilting).toBe('true');
    expect(card.style.getPropertyValue('--tilt-rx')).toBe('5.00deg');
    expect(card.style.getPropertyValue('--tilt-ry')).toBe('5.00deg');
    expect(card.style.getPropertyValue('--sheen-o')).toBe('1');

    fireEvent(card, new MouseEvent('pointerleave', { bubbles: true }));
    expect(card.dataset.tilting).toBeUndefined();
    expect(card.style.getPropertyValue('--tilt-rx')).toBe('0deg');
    expect(card.style.getPropertyValue('--sheen-o')).toBe('0');
    expect(rafSpy).toHaveBeenCalled();
    unmount();

    // Coarse / touch pointer (e.g. mobile Helio P35 / iPhone): zero tilt listener overhead
    mockMatchMedia(() => false);
    const { unmount: unmountCoarse } = render(
      <Tilt3DCard maxTiltDeg={5}>
        <span>Touch Card</span>
      </Tilt3DCard>,
    );
    const coarseCard = screen.getByTestId('tilt-3d-card');
    fireEvent(
      coarseCard,
      new MouseEvent('pointermove', { bubbles: true, clientX: 100, clientY: 50 }),
    );
    expect(coarseCard.dataset.tilting).toBeUndefined();
    expect(coarseCard.style.getPropertyValue('--tilt-rx')).toBe('');
    unmountCoarse();
  });

  it('mounts Astrolabe3DStage & Tilt3DCard on LandingPage while preserving single Unified Entry Portal invariant', () => {
    render(<LandingPage {...makeLandingProps()} />);

    const artwork = screen.getByTestId('hero-mountain-artwork');
    expect(artwork.querySelector('[data-testid="astrolabe-3d-stage"]')).toBeTruthy();
    expect(artwork.querySelector('[data-testid="astrolabe-3d-fallback"]')).toBeTruthy();
    expect(artwork.querySelector('img')?.getAttribute('src')).toBe('/brand/hero-sanctuary-v5.webp');

    expect(screen.getAllByTestId('tilt-3d-card').length).toBeGreaterThanOrEqual(5);
    expect(screen.getByTestId('three-schools-showcase')).toBeTruthy();

    // Anti-duplication invariant: single unified entry portal, zero duplicate CTAs
    expect(screen.getByTestId('landing-start-chart-btn')).toBeTruthy();
    expect(screen.getByTestId('landing-scan-chart-btn')).toBeTruthy();
    expect(screen.queryByTestId('landing-story-start-btn')).toBeNull();
    expect(screen.queryByTestId('landing-tool-chart')).toBeNull();
  });

  it('keeps zero top-level three import in LandingPage.tsx and Astrolabe3DStage.tsx', () => {
    const landingSrc = readFileSync(
      resolve(process.cwd(), 'src/components/studio/LandingPage.tsx'),
      'utf8',
    );
    const stageSrc = readFileSync(
      resolve(process.cwd(), 'src/components/studio/Astrolabe3DStage.tsx'),
      'utf8',
    );
    expect(landingSrc).not.toMatch(/from\s+['"]three['"]/);
    expect(stageSrc).not.toMatch(/from\s+['"]three['"]/);
    expect(landingSrc).not.toContain('@react-three/');
    expect(stageSrc).not.toContain('@react-three/');
  });

  it('supports switching PC graphics quality across high, medium, and low and disables tilt at low', () => {
    mockMatchMedia((query) => query.includes('pointer: fine'));

    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb: FrameRequestCallback) => {
      cb(16);
      return 1;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    render(
      <div>
        <Astrolabe3DStage />
        <Tilt3DCard maxTiltDeg={5}>
          <span>Quality Card</span>
        </Tilt3DCard>
      </div>,
    );

    const highBtn = screen.getByTestId('graphics-quality-high');
    const medBtn = screen.getByTestId('graphics-quality-medium');
    const lowBtn = screen.getByTestId('graphics-quality-low');
    expect(highBtn.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(medBtn);
    expect(readStoredGraphicsQuality()).toBe('medium');
    expect(document.documentElement.dataset.graphicsQuality).toBe('medium');
    expect(medBtn.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(lowBtn);
    expect(readStoredGraphicsQuality()).toBe('low');
    expect(document.documentElement.dataset.graphicsQuality).toBe('low');
    expect(lowBtn.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('astrolabe-3d-stage').getAttribute('data-tier')).toBe('fallback-2d');

    const card = screen.getByTestId('tilt-3d-card');
    fireEvent(card, new MouseEvent('pointermove', { bubbles: true, clientX: 100, clientY: 20 }));
    expect(card.dataset.tilting).toBeUndefined();

    act(() => {
      writeStoredGraphicsQuality('high');
    });
    expect(highBtn.getAttribute('aria-pressed')).toBe('true');
  });
});
