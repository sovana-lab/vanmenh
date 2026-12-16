import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MobilePalaceDeck } from '../src/components/MobilePalaceDeck';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { DualLayerPalaceSheet } from '../src/components/palace-editorial/DualLayerPalaceSheet';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function mockViewport(isDesktop: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: isDesktop && query.includes('min-width'),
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

describe('Gen-2 Astrolabe Mobile Chrome, Clean Chính Tinh Typography & DualLayer Stepper', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('consolidates mobile astrolabe chrome into a single 44px strip with view mode, compact year picker, single 105-star toggle, and customize trigger', () => {
    mockViewport(false);
    const bundle = createMockBundle('saigon-1968');
    const onChangeTargetYear = vi.fn();

    const { container } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceEditorialSheet
            profileName="Kiểm Thử Mobile Strip"
            gender="male"
            sheet={bundle.activeSheet}
            temporal={bundle.temporal}
            readingDocument={bundle.readingDocument}
            targetYear={2026}
            onChangeTargetYear={onChangeTargetYear}
            studioMode={false}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const strip = screen.getByTestId('laso-mobile-control-strip');
    expect(strip.className).toContain('laso-mobile-control-strip');
    expect(strip.className).toContain('md:hidden');

    // Legacy stacked second row text ("Chạm cung để soi" / "Vừa khung") is gone
    expect(strip.textContent).not.toContain('Chạm cung để soi');
    expect(strip.textContent).not.toContain('Vừa khung');
    // Zero Sparkles icon in mobile strip
    expect(strip.querySelector('.lucide-sparkles')).toBeNull();

    // Every button inside the strip enforces >= 44x44px touch targets:
    // [Lưới 4×4] [Thẻ Cung] [2026 ▾] [105 sao] [⚙]
    const stripButtons = within(strip).getAllByRole('button');
    expect(stripButtons.length).toBe(5);
    for (const btn of stripButtons) {
      expect(btn.className).toContain('min-h-[44px]');
      expect(btn.className).toContain('min-w-[44px]');
    }

    // Compact year picker opens 12-year Can-Chi calendar and updates target year
    const yearBtn = screen.getByTestId('mobile-strip-year-btn');
    expect(yearBtn.textContent).toContain('2026');
    fireEvent.click(yearBtn);
    expect(screen.getByTestId('toolbar-year-calendar-popover')).toBeTruthy();
    fireEvent.click(screen.getByTestId('year-calendar-cell-2027'));
    expect(onChangeTargetYear).toHaveBeenCalledWith(2027);

    // 105-star toggle works from the compact mobile strip
    const allStarsBtn = screen.getByTestId('mobile-strip-all-stars-btn');
    const grid = screen.getByTestId('astrolabe-grid');
    expect(allStarsBtn.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(allStarsBtn);
    expect(allStarsBtn.getAttribute('aria-pressed')).toBe('false');
    expect(grid.className).toContain('is-clean-stars');

    // Customize sheet trigger opens the customize dialog cleanly
    fireEvent.click(screen.getByTestId('mobile-strip-customize-btn'));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Đóng bảng tùy chỉnh/i }));

    // View mode switch toggles Thẻ Cung deck and back to Lưới 4×4
    fireEvent.click(within(strip).getByRole('button', { name: 'Thẻ Cung' }));
    expect(container.querySelector('.vm-mobile-deck-visible')).not.toBeNull();
    fireEvent.click(within(strip).getByRole('button', { name: 'Lưới 4×4' }));
    expect(container.querySelector('.vm-mobile-deck-hidden')).not.toBeNull();
  });

  it('wires prev/next palace stepping from PalaceEditorialSheet into DualLayerPalaceSheet without closing the sheet', () => {
    mockViewport(false);
    const bundle = createMockBundle('saigon-1968');

    const { container } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceEditorialSheet
            profileName="Điều Hướng Cung"
            gender="male"
            sheet={bundle.activeSheet}
            temporal={bundle.temporal}
            readingDocument={bundle.readingDocument}
            studioMode={true}
            hideInternalDrawer={false}
            useVaulDrawerOnMobile={true}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    // Click Mệnh palace cell (branch 2 = Dần) to open DualLayerPalaceSheet
    const menhCell = Array.from(container.querySelectorAll<HTMLElement>('.laso-palace[role="button"]')).find(
      (cell) => cell.querySelector('.laso-palace-name')?.textContent?.includes('Mệnh'),
    );
    expect(menhCell).toBeTruthy();
    fireEvent.click(menhCell!);

    const drawer = screen.getByTestId('mobile-palace-vaul-drawer');
    expect(drawer.textContent).toContain('Cung Mệnh');
    expect(screen.getByTestId('palace-stepper-position').textContent).toContain('3/12');

    // Step forward to next palace (branch 3 = Mão) while keeping sheet open
    fireEvent.click(screen.getByTestId('palace-stepper-next'));
    expect(screen.getByTestId('mobile-palace-vaul-drawer')).toBeTruthy();
    expect(screen.getByTestId('palace-stepper-position').textContent).toContain('4/12');

    // Step back to Mệnh (branch 2 = Dần)
    fireEvent.click(screen.getByTestId('palace-stepper-prev'));
    expect(screen.getByTestId('palace-stepper-position').textContent).toContain('3/12');
    expect(screen.getByTestId('mobile-palace-vaul-drawer').textContent).toContain('Cung Mệnh');
  });

  it('renders MobilePalaceDeck Chính Tinh as clean display typography (no .vm-badge pill) with element dot, seal-grade Hóa badge, and twin TUẦN/TRIỆT seals', () => {
    const bundle = createMockBundle('saigon-1968');
    // Inject a Hóa Kỵ major star on Quan Lộc (branch 6) and both Tuần & Triệt on Mệnh (branch 2) to verify seal tokens
    const patchedSheet = {
      ...bundle.activeSheet,
      palacesByBranch: bundle.activeSheet.palacesByBranch.map((p) => {
        if (p.branchIndex === bundle.activeSheet.menhBranch) {
          return { ...p, tuanTrung: true, trietLo: true };
        }
        if (p.palaceName === 'Quan Lộc') {
          return {
            ...p,
            majorStars: [
              {
                name: 'Cự Môn',
                isMajor: true,
                elementVi: 'Thủy' as const,
                brightness: 'Vượng',
                sihuaTransform: 'Hóa Kỵ' as const,
              },
            ],
          };
        }
        return p;
      }),
    };

    const { container } = render(
      <MobilePalaceDeck
        sheet={patchedSheet}
        selectedBranch={patchedSheet.menhBranch}
        onSelectBranch={vi.fn()}
        onOpenDrawer={vi.fn()}
      />,
    );

    const majorRows = Array.from(container.querySelectorAll('[data-testid="mobile-major-stars"]'));
    expect(majorRows.length).toBeGreaterThanOrEqual(4);

    // Zero boxed .vm-badge pills inside any Chính Tinh row
    for (const row of majorRows) {
      expect(row.querySelector('.vm-badge')).toBeNull();
    }

    // Every Chính Tinh item uses .vm-mobile-major-star + Five-Element class + .vm-mobile-elem-dot
    const majorStarItems = Array.from(container.querySelectorAll('.vm-mobile-major-star'));
    expect(majorStarItems.length).toBeGreaterThanOrEqual(4);
    for (const starItem of majorStarItems) {
      expect(starItem.className).toMatch(/(?:^|\s)elem-(Kim|Mộc|Thủy|Hỏa|Thổ)(?:\s|$)/);
      const dot = starItem.querySelector('.vm-mobile-elem-dot');
      expect(dot).not.toBeNull();
      expect(dot!.getAttribute('aria-hidden')).toBe('true');
    }

    // Inline Hóa Khoa seal uses --sihua-khoa-* tokens
    const khoaSeal = container.querySelector<HTMLElement>('.vm-mobile-major-star .laso-sihua-pill.is-khoa');
    expect(khoaSeal).not.toBeNull();
    expect(khoaSeal!.textContent?.trim()).toBe('Hóa Khoa');
    expect(khoaSeal!.style.background).toBe('var(--sihua-khoa-bg)');
    expect(khoaSeal!.style.color).toBe('var(--sihua-khoa-ink)');

    // Inline Hóa Kỵ seal uses --sihua-ky-* tokens (NEVER raw var(--ink-deep))
    const kySeal = container.querySelector<HTMLElement>('.vm-mobile-major-star .laso-sihua-pill.is-ky');
    expect(kySeal).not.toBeNull();
    expect(kySeal!.textContent?.trim()).toBe('Hóa Kỵ');
    expect(kySeal!.style.background).toBe('var(--sihua-ky-bg)');
    expect(kySeal!.style.color).toBe('var(--sihua-ky-ink)');
    expect(kySeal!.style.background).not.toContain('ink-deep');

    // Twin carved TUẦN / TRIỆT seals rendered in header
    const menhCard = Array.from(container.querySelectorAll('.vm-mobile-palace-card')).find((card) =>
      card.textContent?.includes('Cung Mệnh'),
    )!;
    expect(menhCard.querySelector('.tuan-triet-pill.tuan')?.textContent?.trim()).toBe('TUẦN');
    expect(menhCard.querySelector('.tuan-triet-pill.triet')?.textContent?.trim()).toBe('TRIỆT');
  });

  it('renders 44px thumb-zone ← Cung trước | Cung tiếp → stepper in DualLayerPalaceSheet with 0↔11 wrapping and standalone backward compatibility', () => {
    const bundle = createMockBundle('saigon-1968');
    const branch0 = bundle.activeSheet.palacesByBranch[0]!;
    const branch11 = bundle.activeSheet.palacesByBranch[11]!;

    // 1. Mobile drawer wrapping 0 -> 11 on prev
    mockViewport(false);
    const onSelectBranch = vi.fn();
    const { rerender } = render(
      <DualLayerPalaceSheet
        palace={branch0}
        sheet={bundle.activeSheet}
        palaceReading={bundle.readingDocument!.palaceDetailsByBranch[0]}
        onSelectBranch={onSelectBranch}
        onClose={vi.fn()}
      />,
    );

    const stepper = screen.getByTestId('dual-layer-stepper');
    expect(stepper.className).toContain('dual-layer-stepper');
    const prevBtn = screen.getByTestId('palace-stepper-prev') as HTMLButtonElement;
    const nextBtn = screen.getByTestId('palace-stepper-next') as HTMLButtonElement;
    expect(prevBtn.textContent).toContain('←');
    expect(prevBtn.textContent).toContain('Cung trước');
    expect(nextBtn.textContent).toContain('Cung tiếp');
    expect(nextBtn.textContent).toContain('→');
    expect(prevBtn.style.minHeight).toBe('44px');
    expect(nextBtn.style.minHeight).toBe('44px');
    expect(screen.getByTestId('palace-stepper-position').textContent).toBe(`${branch0.branchVi} · 1/12`);

    fireEvent.click(prevBtn);
    expect(onSelectBranch).toHaveBeenCalledWith(11);

    // 2. Wrapping 11 -> 0 on next
    rerender(
      <DualLayerPalaceSheet
        palace={branch11}
        sheet={bundle.activeSheet}
        palaceReading={bundle.readingDocument!.palaceDetailsByBranch[11]}
        onSelectBranch={onSelectBranch}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByTestId('palace-stepper-position').textContent).toBe(`${branch11.branchVi} · 12/12`);
    fireEvent.click(screen.getByTestId('palace-stepper-next'));
    expect(onSelectBranch).toHaveBeenCalledWith(0);

    // 3. Desktop Dialog uses explicit onPrevPalace / onNextPalace callbacks
    cleanup();
    mockViewport(true);
    const onPrevPalace = vi.fn();
    const onNextPalace = vi.fn();
    render(
      <DualLayerPalaceSheet
        palace={branch0}
        sheet={bundle.activeSheet}
        palaceReading={bundle.readingDocument!.palaceDetailsByBranch[0]}
        onPrevPalace={onPrevPalace}
        onNextPalace={onNextPalace}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByTestId('palace-dual-sheet')).toBeTruthy();
    fireEvent.click(screen.getByTestId('palace-stepper-prev'));
    expect(onPrevPalace).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId('palace-stepper-next'));
    expect(onNextPalace).toHaveBeenCalledTimes(1);

    // 4. Standalone backward compatibility (no navigation callbacks -> no stepper rendered)
    cleanup();
    render(
      <DualLayerPalaceSheet
        palace={branch0}
        sheet={bundle.activeSheet}
        palaceReading={bundle.readingDocument!.palaceDetailsByBranch[0]}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByTestId('palace-plain-layer')).toBeTruthy();
    expect(screen.queryByTestId('dual-layer-stepper')).toBeNull();
  });
});
