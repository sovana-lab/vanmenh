import fs from 'node:fs';
import path from 'node:path';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { ChartToolbar } from '../src/components/studio/ChartToolbar';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const OWNED_SOURCE_FILES = [
  path.resolve(__dirname, '../src/components/studio/ChartToolbar.tsx'),
  path.resolve(__dirname, '../src/components/PalaceEditorialSheet.tsx'),
];

describe('Gen-3 Mobile Single 44px Control Strip & Zero Sparkles Guard', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('source guard: purges Sparkles icon imports, usage, and sparkle emoji from ChartToolbar and PalaceEditorialSheet', () => {
    for (const filePath of OWNED_SOURCE_FILES) {
      const src = fs.readFileSync(filePath, 'utf8');
      expect(src, `${path.basename(filePath)} must not import or reference Sparkles`).not.toMatch(/\bSparkles\b/);
      expect(src, `${path.basename(filePath)} must not contain sparkle emoji`).not.toContain('✨');
    }
  });

  it('hides desktop ChartToolbar below 768px (hidden md:flex) and replaces Sparkles with calm ConstellationIcon', () => {
    const { container } = render(
      <ChartToolbar
        activeSilo="nam-phai"
        targetYear={2026}
        consensusMode={true}
        showDualDiff={false}
        showAllStars={false}
        showDaiVanScrubber={false}
        showDvMenhOverlay={false}
        showDvSihuaOverlay={false}
        showLnSihuaOverlay={false}
        zoomPct={100}
        mobileBoardMode="overview"
        onToggleSilo={vi.fn()}
        onChangeTargetYear={vi.fn()}
        onToggleAllStars={vi.fn()}
        onToggleDaiVanScrubber={vi.fn()}
        onToggleDvMenh={vi.fn()}
        onToggleDvSihua={vi.fn()}
        onToggleLnSihua={vi.fn()}
        onChangeZoomPct={vi.fn()}
        onChangeMobileBoardMode={vi.fn()}
      />,
    );

    const toolbar = screen.getByTestId('studio-chart-toolbar');
    const tokens = toolbar.className.split(/\s+/);
    expect(tokens).toContain('hidden');
    expect(tokens).toContain('md:flex');

    const allStarsBtn = screen.getByTestId('toggle-all-stars-btn');
    expect(container.querySelector('.lucide-sparkles')).toBeNull();
    expect(allStarsBtn.querySelector('[data-icon="constellation"]')).not.toBeNull();
    expect(allStarsBtn.querySelector('[data-icon="constellation"]')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('renders ONE consolidated 44px mobile strip in studioMode with [Lưới 4×4 | Thẻ Cung], year picker, single 105 sao toggle, and customize popover with school/Đại Vận/zoom/edit/print', () => {
    const bundle = createMockBundle('saigon-1968');
    const onToggleSilo = vi.fn();
    const onChangeTargetYear = vi.fn();
    const onEditProfile = vi.fn();
    const onPrint = vi.fn();

    const { container } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceEditorialSheet
            profileName="Studio Mobile Gen-3"
            gender="male"
            sheet={bundle.activeSheet}
            temporal={bundle.temporal}
            readingDocument={bundle.readingDocument}
            activeSilo="nam-phai"
            targetYear={2026}
            studioMode={true}
            onToggleSilo={onToggleSilo}
            onChangeTargetYear={onChangeTargetYear}
            onEditProfile={onEditProfile}
            onPrint={onPrint}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    // Desktop toolbar is hidden below md (< 768px) so 105 sao is never duplicated on mobile
    const desktopToolbar = screen.getByTestId('studio-chart-toolbar');
    expect(desktopToolbar.className.split(/\s+/)).toContain('hidden');
    expect(desktopToolbar.className.split(/\s+/)).toContain('md:flex');

    // Mobile strip is shown only below md (< 768px)
    const strip = screen.getByTestId('laso-mobile-control-strip');
    expect(strip.className.split(/\s+/)).toContain('md:hidden');

    // Zero Sparkles icon anywhere inside PalaceEditorialSheet
    expect(container.querySelector('.lucide-sparkles')).toBeNull();

    // Exactly one 105-star button inside the mobile strip, using calm ConstellationIcon
    const mobileStarsButtons = within(strip).getAllByRole('button', { name: /105 sao/i });
    expect(mobileStarsButtons).toHaveLength(1);
    const mobileStarsBtn = screen.getByTestId('mobile-strip-all-stars-btn');
    expect(mobileStarsBtn.querySelector('[data-icon="constellation"]')).not.toBeNull();

    // All 5 strip buttons enforce >= 44x44px touch targets
    const stripButtons = within(strip).getAllByRole('button');
    expect(stripButtons).toHaveLength(5);
    for (const btn of stripButtons) {
      expect(btn.className).toContain('min-h-[44px]');
      expect(btn.className).toContain('min-w-[44px]');
    }

    // 1. Toggle 105 sao from mobile strip updates astrolabe-grid
    const grid = screen.getByTestId('astrolabe-grid');
    expect(mobileStarsBtn.getAttribute('aria-pressed')).toBe('false');
    expect(grid.className).toContain('is-clean-stars');
    fireEvent.click(mobileStarsBtn);
    expect(mobileStarsBtn.getAttribute('aria-pressed')).toBe('true');
    expect(grid.className).not.toContain('is-clean-stars');

    // 2. Compact year picker opens 12-year calendar popover and selects a year
    const yearBtn = screen.getByTestId('mobile-strip-year-btn');
    expect(yearBtn.textContent).toContain('2026');
    fireEvent.click(yearBtn);
    expect(screen.getByTestId('toolbar-year-calendar-popover')).toBeTruthy();
    fireEvent.click(screen.getByTestId('year-calendar-cell-2029'));
    expect(onChangeTargetYear).toHaveBeenCalledWith(2029);

    // 3. Customize trigger opens popover with school switcher, Đại Vận, zoom cycle, edit profile, print
    const customizeBtn = screen.getByTestId('mobile-strip-customize-btn');
    fireEvent.click(customizeBtn);
    const popover = screen.getByTestId('mobile-customize-popover');
    expect(popover).toBeTruthy();

    // School switcher works
    fireEvent.click(within(popover).getByRole('button', { name: 'Toàn Thư' }));
    expect(onToggleSilo).toHaveBeenCalledWith('toan-thu');

    // Đại Vận scrubber toggle works
    const daiVanBtn = screen.getByTestId('mobile-customize-daivan-btn');
    expect(daiVanBtn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(daiVanBtn);
    expect(daiVanBtn.getAttribute('aria-pressed')).toBe('true');

    // Mobile overview zoom cycle steps 1× -> 1.4× -> 1.85× -> 1× inside customize popover
    const zoomBtn = screen.getByTestId('mobile-zoom-cycle-btn');
    expect(zoomBtn.textContent?.trim()).toBe('1×');
    fireEvent.click(zoomBtn);
    expect(zoomBtn.textContent?.trim()).toBe('1.4×');
    fireEvent.click(zoomBtn);
    expect(zoomBtn.textContent?.trim()).toBe('1.85×');
    fireEvent.click(zoomBtn);
    expect(zoomBtn.textContent?.trim()).toBe('1×');

    // Print action triggers callback and closes popover
    fireEvent.click(screen.getByTestId('toolbar-print-btn'));
    expect(onPrint).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('mobile-customize-popover')).toBeNull();

    // Reopen and trigger edit profile
    fireEvent.click(customizeBtn);
    fireEvent.click(screen.getByTestId('mobile-customize-edit-btn'));
    expect(onEditProfile).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('mobile-customize-popover')).toBeNull();

    // 4. Segmented [Lưới 4×4 | Thẻ Cung] toggle works cleanly
    fireEvent.click(within(strip).getByRole('button', { name: 'Thẻ Cung' }));
    expect(container.querySelector('.vm-mobile-deck-visible')).not.toBeNull();
    fireEvent.click(within(strip).getByRole('button', { name: 'Lưới 4×4' }));
    expect(container.querySelector('.vm-mobile-deck-hidden')).not.toBeNull();
  });
});
