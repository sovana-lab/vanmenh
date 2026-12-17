/** @vitest-environment jsdom */
import fs from 'node:fs';
import path from 'node:path';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import {
  CANONICAL_MOBILE_GRID_WIDTH,
  MOBILE_MIN_GRID_WIDTH,
} from '../src/components/palace-editorial/palaceGeometry';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const INITIAL_INNER_WIDTH = typeof window !== 'undefined' ? window.innerWidth : 1024;
const CHART_TOOLBAR_PATH = path.resolve(__dirname, '../src/components/studio/ChartToolbar.tsx');
const APP_CSS_PATH = path.resolve(__dirname, '../src/styles/app.css');

function mockViewportWidth(width: number) {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: width,
  });
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => {
      let matches = false;
      const maxMatch = query.match(/max-width:\s*(\d+)px/);
      const minMatch = query.match(/min-width:\s*(\d+)px/);
      if (maxMatch) matches = width <= Number(maxMatch[1]);
      else if (minMatch) matches = width >= Number(minMatch[1]);
      return {
        matches,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      };
    }),
  );
}

function renderSheet(overrides: Partial<React.ComponentProps<typeof PalaceEditorialSheet>> = {}) {
  const bundle = createMockBundle('saigon-1968');
  return render(
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="always">
        <PalaceEditorialSheet
          profileName="Lá Số Kiểm Thử"
          gender="male"
          sheet={bundle.activeSheet}
          temporal={bundle.temporal}
          readingDocument={bundle.readingDocument}
          activeSilo="nam-phai"
          targetYear={2026}
          studioMode={true}
          onToggleSilo={vi.fn()}
          onChangeTargetYear={vi.fn()}
          onEditProfile={vi.fn()}
          onPrint={vi.fn()}
          {...overrides}
        />
      </MotionConfig>
    </LazyMotion>,
  );
}

describe('Gen-13 Mobile 4x4 Auto-Fit Overview & Customize Popover Clipping Fix', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.style.overflow = '';
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: INITIAL_INNER_WIDTH,
    });
  });

  it.each([390, 360, 430])(
    'defaults %ipx viewport to Thẻ Cung and scales Lưới 4×4 canonical 760px grid cleanly with 0px overflow',
    (viewportW) => {
      mockViewportWidth(viewportW);
      const { container } = renderSheet();

      const strip = screen.getByTestId('laso-mobile-control-strip');
      const cardsBtn = within(strip).getByRole('button', { name: 'Thẻ Cung' });
      const gridBtn = within(strip).getByRole('button', { name: 'Lưới 4×4' });

      expect(cardsBtn.getAttribute('aria-pressed')).toBe('true');
      expect(gridBtn.getAttribute('aria-pressed')).toBe('false');
      expect(container.querySelector('.vm-mobile-deck-visible')).not.toBeNull();
      const scrollWrap = screen.getByTestId('laso-grid-scroll-container');
      expect(scrollWrap.className).toContain('vm-hide-grid');

      fireEvent.click(gridBtn);

      const expectedWrapW = Math.max(240, Math.min(viewportW - 16, 374));
      const expectedScale = Math.min(1, expectedWrapW / CANONICAL_MOBILE_GRID_WIDTH);

      expect(container.querySelector('.vm-mobile-deck-hidden')).not.toBeNull();
      expect(scrollWrap.className).toContain('overflow-x-hidden');
      expect(scrollWrap.className).toContain('max-w-full');
      expect(scrollWrap.className).not.toContain('overflow-x-auto');
      expect(scrollWrap.className).not.toContain('vm-hide-grid');
      expect(scrollWrap.className).not.toContain('vm-force-grid-mobile');
      expect(scrollWrap.style.overflowX).toBe('hidden');
      expect(scrollWrap.style.maxWidth).toBe('100%');

      const stage = screen.getByTestId('laso-mobile-autofit-stage');
      expect(stage.className).toContain('laso-autofit-stage');
      expect(stage.getAttribute('data-mobile-fit-scale')).toBe(expectedScale.toFixed(3));
      expect(stage.style.overflow).toBe('hidden');
      expect(stage.style.width).toBe('100%');
      expect(stage.style.position).toBe('relative');

      const grid = screen.getByTestId('astrolabe-grid');
      expect(grid.className).toContain('is-mobile-overview');
      expect(grid.className).toContain('is-mobile-autofit');
      expect(grid.className).not.toContain('min-w-[680px]');
      expect(grid.style.width).toBe(`${CANONICAL_MOBILE_GRID_WIDTH}px`);
      expect(grid.style.minWidth).toBe(`${CANONICAL_MOBILE_GRID_WIDTH}px`);
      expect(grid.style.maxWidth).toBe('none');
      expect(grid.style.margin).toBe('0px');
      expect(grid.style.transformOrigin).toBe('top left');
      expect(grid.style.transform).toBe(`scale(${expectedScale})`);

      // 12 PalaceCell + CenterThienBan + Tam Phương Tứ Chính sightlines stay visible
      expect(grid.querySelectorAll('.laso-palace[role="button"]')).toHaveLength(12);
      expect(grid.querySelector('.laso-center')).not.toBeNull();
      expect(within(grid).getByTestId('thienban-scrim')).toBeTruthy();
      expect(within(grid).getByTestId('laso-sightlines')).toBeTruthy();
    },
  );

  it('tracks ResizeObserver width/height dynamically (369x840 -> 0.486, 408px) and keeps scaled fit intact when toggling 105 sao', () => {
    mockViewportWidth(390);

    type ObserverEntry = {
      observer: ResizeObserver;
      callback: ResizeObserverCallback;
      targets: Element[];
    };
    const observers: ObserverEntry[] = [];

    class StubResizeObserver implements ResizeObserver {
      private readonly entry: ObserverEntry;
      constructor(callback: ResizeObserverCallback) {
        this.entry = { observer: this, callback, targets: [] };
        observers.push(this.entry);
      }
      observe(target: Element) {
        if (!this.entry.targets.includes(target)) {
          this.entry.targets.push(target);
        }
      }
      unobserve(target: Element) {
        this.entry.targets = this.entry.targets.filter((t) => t !== target);
      }
      disconnect() {
        this.entry.targets = [];
      }
    }

    vi.stubGlobal('ResizeObserver', StubResizeObserver);

    renderSheet();
    const strip = screen.getByTestId('laso-mobile-control-strip');
    fireEvent.click(within(strip).getByRole('button', { name: 'Lưới 4×4' }));

    const scrollWrap = screen.getByTestId('laso-grid-scroll-container');
    const grid = screen.getByTestId('astrolabe-grid');

    act(() => {
      for (const rec of observers) {
        for (const target of rec.targets) {
          if (target === scrollWrap) {
            rec.callback(
              [
                {
                  target,
                  contentRect: { width: 369, height: 408 } as DOMRectReadOnly,
                  borderBoxSize: [{ inlineSize: 369, blockSize: 408 }] as unknown as ReadonlyArray<ResizeObserverSize>,
                  contentBoxSize: [{ inlineSize: 369, blockSize: 408 }] as unknown as ReadonlyArray<ResizeObserverSize>,
                  devicePixelContentBoxSize: [],
                },
              ],
              rec.observer,
            );
          } else if (target === grid) {
            rec.callback(
              [
                {
                  target,
                  contentRect: { width: 760, height: 840 } as DOMRectReadOnly,
                  borderBoxSize: [{ inlineSize: 760, blockSize: 840 }] as unknown as ReadonlyArray<ResizeObserverSize>,
                  contentBoxSize: [{ inlineSize: 760, blockSize: 840 }] as unknown as ReadonlyArray<ResizeObserverSize>,
                  devicePixelContentBoxSize: [],
                },
              ],
              rec.observer,
            );
          }
        }
      }
    });

    const expectedScale = 369 / 760;
    const expectedHeight = `${Math.ceil(840 * expectedScale)}px`;
    expect(expectedScale.toFixed(3)).toBe('0.486');
    expect(expectedHeight).toBe('408px');

    const stage = screen.getByTestId('laso-mobile-autofit-stage');
    expect(stage.getAttribute('data-mobile-fit-scale')).toBe('0.486');
    expect(stage.style.height).toBe('408px');
    expect(grid.style.transform).toBe(`scale(${expectedScale})`);

    // Toggling 105 sao keeps scaled auto-fit intact
    const allStarsBtn = screen.getByTestId('mobile-strip-all-stars-btn');
    expect(allStarsBtn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(allStarsBtn);
    expect(allStarsBtn.getAttribute('aria-pressed')).toBe('true');
    expect(grid.className).not.toContain('is-clean-stars');
    expect(grid.className).toContain('is-mobile-autofit');
    expect(grid.className).toContain('is-mobile-overview');
    expect(screen.getByTestId('laso-mobile-autofit-stage').getAttribute('data-mobile-fit-scale')).toBe('0.486');
    expect(grid.style.transform).toBe(`scale(${expectedScale})`);
    expect(grid.style.width).toBe('760px');
  });

  it('opens mobile-palace-vaul-drawer when tapping a palace cell inside the scaled 4×4 grid', () => {
    mockViewportWidth(390);
    renderSheet({ hideInternalDrawer: false, useVaulDrawerOnMobile: true });

    const strip = screen.getByTestId('laso-mobile-control-strip');
    fireEvent.click(within(strip).getByRole('button', { name: 'Lưới 4×4' }));

    expect(screen.getByTestId('laso-mobile-autofit-stage')).toBeTruthy();
    const grid = screen.getByTestId('astrolabe-grid');
    const palaceCell = grid.querySelector<HTMLElement>('.laso-palace[role="button"]');
    expect(palaceCell).not.toBeNull();

    fireEvent.click(palaceCell!);
    expect(screen.getByTestId('mobile-palace-vaul-drawer')).toBeTruthy();
  });

  it('transitions cleanly between auto-fit overview, Bảng 4×4 phóng to (1×/125%/150%), Vừa màn hình (1×), and mobile-zoom-cycle-btn', () => {
    mockViewportWidth(390);
    renderSheet();

    const strip = screen.getByTestId('laso-mobile-control-strip');
    fireEvent.click(within(strip).getByRole('button', { name: 'Lưới 4×4' }));

    const scrollWrap = screen.getByTestId('laso-grid-scroll-container');
    const grid = screen.getByTestId('astrolabe-grid');

    // Open customize popover -> Bảng 4×4 phóng to (680px scroll grid)
    fireEvent.click(screen.getByTestId('mobile-strip-customize-btn'));
    const popover = screen.getByTestId('mobile-customize-popover');
    fireEvent.click(within(popover).getByRole('button', { name: 'Bảng 4×4 phóng to' }));

    expect(scrollWrap.className).toContain('overflow-x-auto');
    expect(scrollWrap.className).toContain('vm-force-grid-mobile');
    expect(screen.queryByTestId('laso-mobile-autofit-stage')).toBeNull();
    expect(grid.style.width).toBe(`${MOBILE_MIN_GRID_WIDTH}px`);
    expect(grid.style.minWidth).toBe(`${MOBILE_MIN_GRID_WIDTH}px`);
    expect(grid.style.transform).toBe('');

    // 125% -> 850px
    fireEvent.click(within(popover).getByTestId('customize-zoom-125'));
    expect(scrollWrap.className).toContain('overflow-x-auto');
    expect(grid.style.width).toBe('850px');
    expect(grid.style.minWidth).toBe('850px');
    expect(grid.style.transform).toBe('');

    // 150% -> 1020px
    fireEvent.click(within(popover).getByTestId('customize-zoom-150'));
    expect(scrollWrap.className).toContain('overflow-x-auto');
    expect(grid.style.width).toBe('1020px');
    expect(grid.style.minWidth).toBe('1020px');
    expect(grid.style.transform).toBe('');

    // Vừa màn hình (1×) -> returns cleanly to 760px scaled auto-fit
    fireEvent.click(within(popover).getByTestId('customize-zoom-100'));
    expect(scrollWrap.className).toContain('overflow-x-hidden');
    expect(scrollWrap.className).not.toContain('vm-force-grid-mobile');
    expect(screen.getByTestId('laso-mobile-autofit-stage')).toBeTruthy();
    expect(grid.className).toContain('is-mobile-overview');
    expect(grid.className).toContain('is-mobile-autofit');
    expect(grid.style.width).toBe(`${CANONICAL_MOBILE_GRID_WIDTH}px`);
    expect(grid.style.minWidth).toBe(`${CANONICAL_MOBILE_GRID_WIDTH}px`);
    expect(grid.style.transform).toMatch(/^scale\(0\.\d+\)$/);

    // Overview quick-zoom cycle: 1× -> 1.4× (952px, no transform, KEEPS .is-mobile-autofit) -> 1.85× -> 1× (restores scale auto-fit)
    const cycleBtn = within(popover).getByTestId('mobile-zoom-cycle-btn');
    expect(cycleBtn.textContent?.trim()).toBe('1×');

    fireEvent.click(cycleBtn);
    expect(cycleBtn.textContent?.trim()).toBe('1.4×');
    expect(scrollWrap.className).toContain('overflow-x-auto');
    expect(screen.queryByTestId('laso-mobile-autofit-stage')).toBeNull();
    expect(grid.style.width).toBe('952px');
    expect(grid.style.minWidth).toBe('952px');
    expect(grid.style.transform).toBe('');
    expect(grid.className).toContain('is-mobile-overview');
    expect(grid.className).toContain('is-mobile-autofit');

    fireEvent.click(cycleBtn);
    expect(cycleBtn.textContent?.trim()).toBe('1.85×');
    expect(grid.style.width).toBe('1258px');
    expect(grid.className).toContain('is-mobile-autofit');

    fireEvent.click(cycleBtn);
    expect(cycleBtn.textContent?.trim()).toBe('1×');
    expect(scrollWrap.className).toContain('overflow-x-hidden');
    expect(screen.getByTestId('laso-mobile-autofit-stage')).toBeTruthy();
    expect(grid.style.width).toBe(`${CANONICAL_MOBILE_GRID_WIDTH}px`);
    expect(grid.style.transform).toMatch(/^scale\(0\.\d+\)$/);
  });

  it.each([1440, 768])(
    'keeps desktop %ipx grid unscaled (width 100%%, no transform, no mobile autofit stage)',
    (viewportW) => {
      mockViewportWidth(viewportW);
      renderSheet();

      const grid = screen.getByTestId('astrolabe-grid');
      expect(grid.style.transform).toBe('');
      expect(grid.style.width).toBe('100%');
      expect(screen.queryByTestId('laso-mobile-autofit-stage')).toBeNull();
    },
  );

  it('verifies mobile-customize-popover non-clipping block scroll layout, shrink-0 sections, zoom labels, and source guards', () => {
    mockViewportWidth(390);
    renderSheet();

    fireEvent.click(screen.getByTestId('mobile-strip-customize-btn'));
    const popover = screen.getByTestId('mobile-customize-popover');
    const popoverClasses = popover.className.split(/\s+/);

    expect(popoverClasses).toContain('block');
    expect(popoverClasses).toContain('space-y-3');
    expect(popoverClasses).toContain('overflow-y-auto');
    expect(popoverClasses).toContain('pt-3');
    expect(popoverClasses).toContain('pb-4');
    expect(popoverClasses).not.toContain('flex-col');

    const directChildDivs = Array.from(popover.children).filter(
      (el): el is HTMLElement => el.tagName.toLowerCase() === 'div',
    );
    expect(directChildDivs.length).toBeGreaterThanOrEqual(6);
    for (const section of directChildDivs) {
      expect(section.className.split(/\s+/)).toContain('shrink-0');
    }

    const vanHanHeading = within(popover).getByText('Vận hạn & Hồ sơ');
    const vanHanSection = vanHanHeading.closest('div');
    expect(vanHanSection).not.toBeNull();
    expect(vanHanSection!.parentElement).toBe(popover);
    expect(vanHanSection!.className.split(/\s+/)).toContain('shrink-0');

    const zoomRow = within(popover).getByTestId('customize-zoom-row');
    const zoomButtons = within(zoomRow).getAllByRole('button');
    expect(zoomButtons.map((b) => b.textContent?.trim())).toEqual([
      'Vừa màn hình (1×)',
      '125%',
      '150%',
    ]);
    for (const btn of zoomButtons) {
      expect(btn.className.split(/\s+/)).toContain('min-h-[44px]');
    }
    expect(within(zoomRow).queryByRole('button', { name: '100%' })).toBeNull();
    expect(within(popover).queryByRole('button', { name: '100%' })).toBeNull();

    // Source guards on ChartToolbar.tsx and app.css
    const chartToolbarSrc = fs.readFileSync(CHART_TOOLBAR_PATH, 'utf8');
    expect(chartToolbarSrc).toContain('side="bottom"');
    expect(chartToolbarSrc).toContain('align="end"');
    expect(chartToolbarSrc).toContain('collisionPadding={{ top: 64, bottom: 72, left: 8, right: 8 }}');
    expect(chartToolbarSrc).toContain('block space-y-3');
    expect(chartToolbarSrc).not.toMatch(/\bSparkles\b/);
    expect(chartToolbarSrc).not.toContain('✨');

    const appCssSrc = fs.readFileSync(APP_CSS_PATH, 'utf8');
    expect(appCssSrc).toContain('.laso-autofit-stage');
    expect(appCssSrc).toMatch(/\.laso-autofit-stage\s*\{[^}]*box-sizing:\s*border-box/);
  });
});
