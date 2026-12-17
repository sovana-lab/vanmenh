import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BaziLiuyaoPanel } from '../src/components/BaziLiuyaoPanel';
import { RetinaPosterModal } from '../src/components/RetinaPosterModal';
import { BirthProfileForm } from '../src/components/studio/BirthProfileForm';
import { ChartToolbar } from '../src/components/studio/ChartToolbar';
import { PalaceDetailContent } from '../src/components/studio/PalaceDetailContent';
import { ShareChartDialog } from '../src/components/studio/ShareChartDialog';
import { TermHelpPopover } from '../src/components/ui/term-help-popover';
import { DEMO_PRESETS, parseProfileFromUrl } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

vi.mock('../src/lib/posterFontCss', () => ({
  getEmbeddedPosterFontCss: () => '',
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function mockViewport(isDesktop: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('1024px') ? isDesktop : false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }));
}

describe('Phase 2 QA & Security Regressions', () => {
  afterEach(async () => {
    await act(async () => {
      await vi.dynamicImportSettled();
    });
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('PalaceDetailContent excludes duplicate Tuần and Triệt badges from tamKhongTypes beside TUẦN TRUNG / TRIỆT LỘ pills', () => {
    const bundle = createMockBundle('saigon-1968');
    const targetPalace = {
      ...bundle.activeSheet.palacesByBranch[0]!,
      voChinhDieu: true,
      majorStars: [],
      tuanTrung: true,
      trietLo: true,
      tamKhongTypes: ['Tuần', 'Triệt', 'Địa Không'],
    };

    const { container } = render(
      <PalaceDetailContent
        palace={targetPalace}
        sheet={bundle.activeSheet}
        onSelectBranch={() => {}}
      />,
    );

    const pills = Array.from(container.querySelectorAll('.tuan-triet-pill')).map((el) =>
      (el.textContent ?? '').trim(),
    );
    expect(pills).toContain('TUẦN TRUNG');
    expect(pills).toContain('TRIỆT LỘ');

    const badges = Array.from(container.querySelectorAll('.vm-badge')).map((el) =>
      (el.textContent ?? '').trim(),
    );
    expect(badges).toContain('Địa Không');
    expect(badges).not.toContain('Tuần');
    expect(badges).not.toContain('Triệt');
  });

  it('BaziLiuyaoPanel displays Không vong on valid 4 Pillar & Đại Vận cards by default while keeping masked unknown-hour Không vong hidden until showScholarlyXRay=true', () => {
    const bundle = createMockBundle('saigon-1968');

    const { container, rerender } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <BaziLiuyaoPanel
            bazi={bundle.bazi}
            liuyao={bundle.liuyao}
            castMode="mai-hoa"
            onCastMaiHoa={() => {}}
            onCastThreeCoins={() => {}}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    expect(container.textContent).toContain(`Không vong: ${bundle.bazi.pillars[0]!.tuanKhongVi}`);
    expect(container.textContent).toContain(`Không vong: ${bundle.bazi.daiVanList[0]!.tuanKhongVi}`);

    // Invariant-only masked hour pillar omits Không vong: — by default while valid 3 pillars show it
    rerender(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <BaziLiuyaoPanel
            bazi={bundle.bazi}
            liuyao={bundle.liuyao}
            castMode="mai-hoa"
            onCastMaiHoa={() => {}}
            onCastThreeCoins={() => {}}
            isInvariantOnly={true}
          />
        </MotionConfig>
      </LazyMotion>,
    );
    expect(container.textContent).toContain(`Không vong: ${bundle.bazi.pillars[0]!.tuanKhongVi}`);
    const maskedHourDefault = screen.getByTestId('bazi-masked-hour-pillar');
    expect(maskedHourDefault.textContent).not.toContain('Không vong:');

    // Enabled scholarly X-ray reveals Không vong: — on the masked hour pillar too
    rerender(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <BaziLiuyaoPanel
            bazi={bundle.bazi}
            liuyao={bundle.liuyao}
            castMode="mai-hoa"
            onCastMaiHoa={() => {}}
            onCastThreeCoins={() => {}}
            isInvariantOnly={true}
            showScholarlyXRay={true}
          />
        </MotionConfig>
      </LazyMotion>,
    );
    const maskedHourXray = screen.getByTestId('bazi-masked-hour-pillar');
    expect(maskedHourXray.textContent).toContain('Không vong: —');
  });

  it('ChartToolbar closes the Tùy chỉnh popover whenever Share, Poster, Print, or XRay action is triggered', () => {
    const onOpenShare = vi.fn();
    const onOpenPoster = vi.fn();
    const onPrint = vi.fn();
    const onOpenXRay = vi.fn();

    render(
      <ChartToolbar
        activeSilo="nam-phai"
        targetYear={2026}
        consensusMode={true}
        showDualDiff={false}
        showDaiVanScrubber={false}
        showDvMenhOverlay={false}
        showDvSihuaOverlay={false}
        showLnSihuaOverlay={false}
        zoomPct={100}
        mobileBoardMode="overview"
        onToggleDaiVanScrubber={() => {}}
        onToggleDvMenh={() => {}}
        onToggleDvSihua={() => {}}
        onToggleLnSihua={() => {}}
        onChangeZoomPct={() => {}}
        onChangeMobileBoardMode={() => {}}
        onOpenShare={onOpenShare}
        onOpenPoster={onOpenPoster}
        onPrint={onPrint}
        onOpenXRay={onOpenXRay}
      />,
    );

    const trigger = screen.getByTestId('chart-customize-trigger');

    // Open popover -> click Chia sẻ -> popover must close
    fireEvent.click(trigger);
    expect(screen.getByText(/Lớp phủ Vận Hạn/i)).toBeTruthy();
    expect(screen.queryByText('Đủ sao')).toBeNull();
    expect(screen.getByRole('button', { name: 'Bảng 4×4 phóng to' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /^Chia sẻ$/i }));
    expect(onOpenShare).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Lớp phủ Vận Hạn/i)).toBeNull();

    // Open popover -> click Lưu Poster -> popover must close
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('button', { name: /Lưu Poster/i }));
    expect(onOpenPoster).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Lớp phủ Vận Hạn/i)).toBeNull();

    // Open popover -> click In A4 -> popover must close
    fireEvent.click(trigger);
    fireEvent.click(screen.getByTestId('toolbar-print-btn'));
    expect(onPrint).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Lớp phủ Vận Hạn/i)).toBeNull();

    // Open popover -> click Đối chiếu học thuật -> popover must close
    fireEvent.click(trigger);
    fireEvent.click(screen.getByTestId('toolbar-xray-btn'));
    expect(onOpenXRay).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(/Lớp phủ Vận Hạn/i)).toBeNull();
  });

  it('ChartToolbar opens a 12-year Can-Chi calendar popover on year click, supports cycle navigation, quick jump to current year, and clamps [1900, 2100]', () => {
    const onChangeTargetYear = vi.fn();

    const { rerender } = render(
      <ChartToolbar
        activeSilo="nam-phai"
        targetYear={2028}
        birthYear={1995}
        consensusMode={true}
        showDualDiff={false}
        showDaiVanScrubber={false}
        showDvMenhOverlay={false}
        showDvSihuaOverlay={false}
        showLnSihuaOverlay={false}
        zoomPct={100}
        mobileBoardMode="overview"
        onChangeTargetYear={onChangeTargetYear}
        onToggleDaiVanScrubber={() => {}}
        onToggleDvMenh={() => {}}
        onToggleDvSihua={() => {}}
        onToggleLnSihua={() => {}}
        onChangeZoomPct={() => {}}
        onChangeMobileBoardMode={() => {}}
      />,
    );

    // Stepper arrows work
    fireEvent.click(screen.getByRole('button', { name: 'Năm trước' }));
    expect(onChangeTargetYear).toHaveBeenLastCalledWith(2027);
    fireEvent.click(screen.getByRole('button', { name: 'Năm sau' }));
    expect(onChangeTargetYear).toHaveBeenLastCalledWith(2029);

    // Clicking the year button opens the 12-year calendar popover (2020 - 2031)
    const yearTrigger = screen.getByTestId('toolbar-year-picker-trigger');
    fireEvent.click(yearTrigger);
    expect(screen.getByTestId('toolbar-year-calendar-popover')).toBeTruthy();
    expect(screen.getByTestId('year-calendar-range-label').textContent).toBe('2020 – 2031');

    // WAI-ARIA 1.2 grid structure: role="grid" -> 4 role="row" -> 12 role="gridcell"
    const grid = screen.getByRole('grid', { name: /Danh sách năm trong chu kỳ 12 năm/i });
    expect(grid.querySelectorAll('[role="row"]').length).toBe(4);
    expect(grid.querySelectorAll('[role="gridcell"]').length).toBe(12);

    const cell2028 = screen.getByTestId('year-calendar-cell-2028');
    expect(cell2028.getAttribute('aria-pressed')).toBe('true');
    expect(cell2028.getAttribute('tabindex')).toBe('0');
    expect(cell2028.textContent).toContain('Mậu Thân');

    // Keyboard roving navigation inside the 12-year calendar grid (ArrowRight, ArrowDown, PageUp)
    fireEvent.keyDown(cell2028, { key: 'ArrowRight' });
    expect(screen.getByTestId('year-calendar-cell-2029').getAttribute('tabindex')).toBe('0');
    fireEvent.keyDown(screen.getByTestId('year-calendar-cell-2029'), { key: 'ArrowDown' });
    expect(screen.getByTestId('year-calendar-range-label').textContent).toBe('2032 – 2043');
    expect(screen.getByTestId('year-calendar-cell-2032').getAttribute('tabindex')).toBe('0');
    fireEvent.keyDown(screen.getByTestId('year-calendar-cell-2032'), { key: 'PageUp' });
    expect(screen.getByTestId('year-calendar-range-label').textContent).toBe('2020 – 2031');

    // Clicking the already-selected year closes popover without redundant onChangeTargetYear call
    const callsBeforeSameYear = onChangeTargetYear.mock.calls.length;
    fireEvent.click(screen.getByTestId('year-calendar-cell-2028'));
    expect(onChangeTargetYear.mock.calls.length).toBe(callsBeforeSameYear);
    expect(screen.queryByTestId('toolbar-year-calendar-popover')).toBeNull();

    // Reopen and navigate previous 12-year cycle -> 2008 – 2019
    fireEvent.click(yearTrigger);
    fireEvent.click(screen.getByTestId('year-calendar-prev-cycle'));
    expect(screen.getByTestId('year-calendar-range-label').textContent).toBe('2008 – 2019');
    expect(screen.getByTestId('year-calendar-cell-2012').textContent).toContain('Nhâm Thìn');

    // Navigate forward 2 cycles -> 2032 – 2043
    fireEvent.click(screen.getByTestId('year-calendar-next-cycle'));
    fireEvent.click(screen.getByTestId('year-calendar-next-cycle'));
    expect(screen.getByTestId('year-calendar-range-label').textContent).toBe('2032 – 2043');

    // Select a year from the grid -> calls onChangeTargetYear and closes popover
    fireEvent.click(screen.getByTestId('year-calendar-cell-2035'));
    expect(onChangeTargetYear).toHaveBeenLastCalledWith(2035);
    expect(screen.queryByTestId('toolbar-year-calendar-popover')).toBeNull();

    // Reopen and click "Năm nay" quick jump
    fireEvent.click(yearTrigger);
    const todayYear = new Date().getFullYear();
    fireEvent.click(screen.getByTestId('year-calendar-today-btn'));
    expect(onChangeTargetYear).toHaveBeenLastCalledWith(todayYear);
    expect(screen.queryByTestId('toolbar-year-calendar-popover')).toBeNull();

    // Non-finite targetYear (NaN) safely falls back to current calendar year
    rerender(
      <ChartToolbar
        activeSilo="nam-phai"
        targetYear={Number.NaN}
        consensusMode={true}
        showDualDiff={false}
        showDaiVanScrubber={false}
        showDvMenhOverlay={false}
        showDvSihuaOverlay={false}
        showLnSihuaOverlay={false}
        zoomPct={100}
        mobileBoardMode="overview"
        onChangeTargetYear={onChangeTargetYear}
        onToggleDaiVanScrubber={() => {}}
        onToggleDvMenh={() => {}}
        onToggleDvSihua={() => {}}
        onToggleLnSihua={() => {}}
        onChangeZoomPct={() => {}}
        onChangeMobileBoardMode={() => {}}
      />,
    );
    expect(screen.getByTestId('toolbar-year-picker-trigger').textContent).toContain(String(todayYear));

    // Boundary check at MIN (1900): prev stepper and prev cycle disabled
    rerender(
      <ChartToolbar
        activeSilo="nam-phai"
        targetYear={1900}
        consensusMode={true}
        showDualDiff={false}
        showDaiVanScrubber={false}
        showDvMenhOverlay={false}
        showDvSihuaOverlay={false}
        showLnSihuaOverlay={false}
        zoomPct={100}
        mobileBoardMode="overview"
        onChangeTargetYear={onChangeTargetYear}
        onToggleDaiVanScrubber={() => {}}
        onToggleDvMenh={() => {}}
        onToggleDvSihua={() => {}}
        onToggleLnSihua={() => {}}
        onChangeZoomPct={() => {}}
        onChangeMobileBoardMode={() => {}}
      />,
    );
    expect((screen.getByRole('button', { name: 'Năm trước' }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByTestId('toolbar-year-picker-trigger'));
    expect(screen.getByTestId('year-calendar-range-label').textContent).toBe('1900 – 1911');
    expect((screen.getByTestId('year-calendar-prev-cycle') as HTMLButtonElement).disabled).toBe(true);

    // Boundary check at MAX (2100): next stepper and next cycle disabled, no 2101 cell
    rerender(
      <ChartToolbar
        activeSilo="nam-phai"
        targetYear={2100}
        consensusMode={true}
        showDualDiff={false}
        showDaiVanScrubber={false}
        showDvMenhOverlay={false}
        showDvSihuaOverlay={false}
        showLnSihuaOverlay={false}
        zoomPct={100}
        mobileBoardMode="overview"
        onChangeTargetYear={onChangeTargetYear}
        onToggleDaiVanScrubber={() => {}}
        onToggleDvMenh={() => {}}
        onToggleDvSihua={() => {}}
        onToggleLnSihua={() => {}}
        onChangeZoomPct={() => {}}
        onChangeMobileBoardMode={() => {}}
      />,
    );
    expect((screen.getByRole('button', { name: 'Năm sau' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByTestId('year-calendar-range-label').textContent).toBe('2092 – 2100');
    expect((screen.getByTestId('year-calendar-next-cycle') as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByTestId('year-calendar-cell-2101')).toBeNull();
  });

  it('ShareChartDialog renders an explicit accessible close button on mobile drawer without #hash jargon', () => {
    mockViewport(false);
    const onOpenChange = vi.fn();

    render(
      <ShareChartDialog
        open={true}
        onOpenChange={onOpenChange}
        shareUrl="https://vanmenh.example/#name=Test&y=1992&m=3&d=9&loc=Ha+Noi"
        shareMaskName={false}
        copiedUrlToast={false}
        copiedDossierToast={false}
        onToggleShareMask={() => {}}
        onCopyShareUrl={() => {}}
        onCopyTextDossier={() => {}}
      />,
    );

    const dialog = screen.getByTestId('share-chart-dialog');
    expect(dialog.textContent).not.toContain('#hash');

    const closeBtn = screen.getByTestId('share-drawer-close-btn');
    expect(closeBtn.getAttribute('aria-label')).toContain('Đóng');
    fireEvent.click(closeBtn);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('RetinaPosterModal renders sandboxed <img> preview via data/Blob SVG URL without inline <svg> DOM injection and revokes object URL on unmount', () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = createMockBundle('saigon-1968');

    const origCreate = URL.createObjectURL;
    const origRevoke = URL.revokeObjectURL;

    // 1) Fallback data:image/svg+xml path when URL.createObjectURL is unavailable
    Object.defineProperty(URL, 'createObjectURL', { value: undefined, configurable: true, writable: true });
    try {
      const fallbackView = render(
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <RetinaPosterModal isOpen={true} profile={profile} bundle={bundle} onClose={() => {}} />
          </MotionConfig>
        </LazyMotion>,
      );
      const fallbackPreview = fallbackView.container.querySelector('.vm-poster-preview');
      expect(fallbackPreview).not.toBeNull();
      expect(fallbackPreview!.querySelector('svg')).toBeNull();
      const fallbackImg = screen.getByTestId('poster-svg-preview-img') as HTMLImageElement;
      expect(fallbackImg.tagName).toBe('IMG');
      expect(fallbackImg.getAttribute('src')).toMatch(/^data:image\/svg\+xml;charset=utf-8,/);
      fallbackView.unmount();
    } finally {
      Object.defineProperty(URL, 'createObjectURL', { value: origCreate, configurable: true, writable: true });
    }

    // 2) Blob URL path when URL.createObjectURL / revokeObjectURL exist (browser runtime)
    const createMock = vi.fn(() => 'blob:mock-poster-svg');
    const revokeMock = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: createMock, configurable: true, writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revokeMock, configurable: true, writable: true });

    try {
      const { container, unmount } = render(
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <RetinaPosterModal isOpen={true} profile={profile} bundle={bundle} onClose={() => {}} />
          </MotionConfig>
        </LazyMotion>,
      );

      const previewContainer = container.querySelector('.vm-poster-preview');
      expect(previewContainer).not.toBeNull();
      expect(previewContainer!.querySelector('svg')).toBeNull();

      const img = screen.getByTestId('poster-svg-preview-img') as HTMLImageElement;
      expect(img.tagName).toBe('IMG');
      expect(img.getAttribute('src')).toBe('blob:mock-poster-svg');
      expect(createMock).toHaveBeenCalledTimes(1);

      unmount();
      expect(revokeMock).toHaveBeenCalledWith('blob:mock-poster-svg');
    } finally {
      Object.defineProperty(URL, 'createObjectURL', { value: origCreate, configurable: true, writable: true });
      Object.defineProperty(URL, 'revokeObjectURL', { value: origRevoke, configurable: true, writable: true });
    }
  });

  it('parseProfileFromUrl strips control characters, caps text fields to <=120 chars, and clamps targetYear & lockedShichenBranch', () => {
    const longName = `A\u0000\u0007\u001FB${'x'.repeat(200)}`;
    const longLoc = `Hà Nội\u0000\u001B${'y'.repeat(200)}`;
    const longDest = `Đà Nẵng\u007F\u0008${'z'.repeat(200)}`;
    const fallbackYear = new Date().getFullYear();

    const malformed = `#name=${encodeURIComponent(longName)}&y=1992&m=3&d=9&h=10&min=0&loc=${encodeURIComponent(longLoc)}&dest=${encodeURIComponent(longDest)}&yr=Infinity&lock=99&step=3`;
    const parsed = parseProfileFromUrl(malformed);
    expect(parsed).not.toBeNull();
    expect(parsed!.profile.fullName.length).toBe(120);
    expect(parsed!.profile.fullName).not.toMatch(/[\u0000-\u001F\u007F-\u009F]/);
    expect(parsed!.profile.birthLocation.length).toBe(120);
    expect(parsed!.profile.birthLocation).not.toMatch(/[\u0000-\u001F\u007F-\u009F]/);
    expect(parsed!.profile.currentLocation.length).toBe(120);
    expect(parsed!.profile.currentLocation).not.toMatch(/[\u0000-\u001F\u007F-\u009F]/);
    expect(parsed!.profile.targetYear).toBe(fallbackYear);
    expect(parsed!.profile.lockedShichenBranch).toBeNull();

    // Non-integer / out-of-range yr & lock
    const badNumbers = parseProfileFromUrl('#y=1992&m=3&d=9&loc=Hu%E1%BA%BF&yr=2026.5&lock=-1');
    expect(badNumbers!.profile.targetYear).toBe(fallbackYear);
    expect(badNumbers!.profile.lockedShichenBranch).toBeNull();

    const outOfRangeYear = parseProfileFromUrl('#y=1992&m=3&d=9&loc=Hu%E1%BA%BF&yr=1850&lock=12');
    expect(outOfRangeYear!.profile.targetYear).toBe(fallbackYear);
    expect(outOfRangeYear!.profile.lockedShichenBranch).toBeNull();

    // A bare lock carries no provenance, so it is dropped instead of promoted.
    const validEdges = parseProfileFromUrl('#y=1992&m=3&d=9&loc=Hu%E1%BA%BF&yr=2100&lock=0');
    expect(validEdges!.profile.targetYear).toBe(2100);
    expect(validEdges!.profile.lockedShichenBranch).toBeNull();

    // Valid edge values are preserved when a person chose the branch.
    const validLock11 = parseProfileFromUrl(
      '#y=1992&m=3&d=9&loc=Hu%E1%BA%BF&yr=1900&lock=11&hs=manual',
    );
    expect(validLock11!.profile.targetYear).toBe(1900);
    expect(validLock11!.profile.lockedShichenBranch).toBe(11);
  });

  it('TermHelpPopover opens on click with title, body, and defaultTip, and closes on Escape or second click', () => {
    render(
      <TermHelpPopover
        term="Giờ đồng hồ và Giờ Mặt Trời thật"
        testId="help-demo-popover"
        defaultTip="Mặc định cứ giữ Giờ đồng hồ."
      >
        Giải thích ngắn gọn bằng tiếng Việt dễ hiểu cho người mới.
      </TermHelpPopover>,
    );

    const trigger = screen.getByTestId('help-demo-popover');
    expect(trigger.getAttribute('aria-label')).toBe('Giải thích: Giờ đồng hồ và Giờ Mặt Trời thật');
    expect(screen.queryByText('Giải thích ngắn gọn bằng tiếng Việt dễ hiểu cho người mới.')).toBeNull();

    // Open on click
    fireEvent.click(trigger);
    expect(screen.getByText('Giờ đồng hồ và Giờ Mặt Trời thật')).toBeTruthy();
    expect(screen.getByText('Giải thích ngắn gọn bằng tiếng Việt dễ hiểu cho người mới.')).toBeTruthy();
    expect(screen.getByText('Mặc định cứ giữ Giờ đồng hồ.')).toBeTruthy();

    // Close on Escape
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByText('Giải thích ngắn gọn bằng tiếng Việt dễ hiểu cho người mới.')).toBeNull();

    // Re-open and close on second click
    fireEvent.click(trigger);
    expect(screen.getByText('Giải thích ngắn gọn bằng tiếng Việt dễ hiểu cho người mới.')).toBeTruthy();
    fireEvent.click(trigger);
    expect(screen.queryByText('Giải thích ngắn gọn bằng tiếng Việt dễ hiểu cho người mới.')).toBeNull();
  });

  it('BirthProfileForm renders [data-testid="help-time-mode"] beside Chuẩn giờ lập lá số and reveals plain-Vietnamese explanation on click', () => {
    const bundle = createMockBundle('saigon-1968');
    const profile = { ...DEMO_PRESETS[0]!.profile, hourCertaintyMode: 'EXACT_TIME' as const };

    render(
      <BirthProfileForm
        profile={profile}
        temporal={bundle.temporal}
        isLunarDivergentVnCn={false}
        onUpdateProfile={() => {}}
        onProceedStep2={() => {}}
        onSkipToStep3={() => {}}
      />,
    );

    expect(screen.getByText('Chuẩn giờ lập lá số:')).toBeTruthy();
    const helpBtn = screen.getByTestId('help-time-mode');
    expect(helpBtn).toBeTruthy();
    expect(helpBtn.closest('label')).toBeNull();

    fireEvent.click(helpBtn);
    expect(screen.getByText('Giờ đồng hồ và Giờ Mặt Trời thật')).toBeTruthy();
    expect(
      screen.getByText(/Giờ đồng hồ là giờ ghi trên giấy khai sinh hoặc đồng hồ treo tường/i),
    ).toBeTruthy();
    expect(screen.getByText(/Đa số chỉ cần giữ Giờ đồng hồ \(mặc định\)/i)).toBeTruthy();
  });
});
