/** @vitest-environment jsdom */
import fs from 'node:fs';
import path from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { computeWestNatal } from '../../../../api/_lib/westEngine';
import { HopBanModal } from '../components/HopBanModal';
import { MobilePalaceDeck } from '../components/MobilePalaceDeck';
import { PalaceEditorialSheet } from '../components/PalaceEditorialSheet';
import { QimenPanel, isQimenAbortError } from '../components/QimenPanel';
import { TrachNhatTab } from '../components/TrachNhatTab';
import { DualLayerPalaceSheet } from '../components/palace-editorial/DualLayerPalaceSheet';
import { ChartCustomizePopover } from '../components/studio/ChartToolbar';
import * as apiClient from '../lib/apiClient';
import { createBlankBirthProfile, type BirthProfileState } from '../lib/urlState';
import type { WebExpertPalaceScore } from '../types/viewModels';
import { WestApp } from '../west/WestApp';
import { createMockBundle } from '../../tests/fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const INITIAL_INNER_WIDTH = typeof window !== 'undefined' ? window.innerWidth : 1024;
const APP_CSS_PATH = path.resolve(__dirname, '../styles/app.css');

function hexToRelativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const toLin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function contrastRatio(fgHex: string, bgHex: string): number {
  const l1 = hexToRelativeLuminance(fgHex);
  const l2 = hexToRelativeLuminance(bgHex);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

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

function makeSyntheticProfile(overrides: Partial<BirthProfileState> = {}): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    id: 'synth-gen17',
    fullName: 'Trần Quốc Bảo',
    gender: 'male',
    year: 1992,
    month: 4,
    day: 12,
    hour: 9,
    minute: 30,
    birthLocation: 'Đà Nẵng',
    currentLocation: 'Hà Nội',
    hasBirthDate: true,
    hasBirthTime: true,
    hourOrigin: 'entered',
    hourCertaintyMode: 'EXACT_TIME',
    lockedShichenBranch: null,
    calendarMode: 'VN_HISTORICAL',
    activeSilo: 'nam-phai',
    targetYear: 2026,
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.style.overflow = '';
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: INITIAL_INNER_WIDTH,
  });
});

describe('Gen-17D Visual Craft, Real-Phone, Runtime & Interactive UI 50/50 Suite', () => {
  it('1. MobilePalaceDeck renders properly spaced classical tier pill ("Trung Hòa") + 2-axis pill (zero /100) & dark-mode astrolabe muted metadata meets WCAG AA >= 4.5:1', () => {
    const bundle = createMockBundle('saigon-1968');
    const menhPalace = bundle.activeSheet.palacesByBranch[bundle.activeSheet.menhBranch]!;
    const scores: WebExpertPalaceScore[] = [
      {
        branchIndex: menhPalace.branchIndex,
        branchVi: menhPalace.branchVi,
        palaceName: menhPalace.palaceName,
        score: 59,
        tierVi: 'Trung Hòa',
        isVoChinhDieu: menhPalace.voChinhDieu,
        effectiveMajorStars: menhPalace.majorStars.map((s) => s.name),
        catStars: [],
        satStars: [],
        externalSupports: [],
        externalPressures: [],
        tuanTrietFlags: [],
        summaryVi: 'Cân bằng',
      },
    ];

    render(
      <MobilePalaceDeck
        sheet={bundle.activeSheet}
        selectedBranch={menhPalace.branchIndex}
        palaceScores={scores}
        onSelectBranch={vi.fn()}
      />,
    );

    const scorePill = screen.getByTestId(`mobile-palace-score-pill-${menhPalace.branchIndex}`);
    expect(scorePill.textContent).toBe('Trung Hòa');
    expect(scorePill.childNodes).toHaveLength(1);
    expect(scorePill.style.wordSpacing).toBe('normal');
    expect(scorePill.style.letterSpacing).toBe('normal');
    const axisPill = screen.getByTestId(`mobile-palace-2axis-pill-${menhPalace.branchIndex}`);
    expect(axisPill.textContent).toBe('Nội lực Trung bình · Thông thoáng');
    expect(screen.getByTestId('mobile-palace-deck').textContent).not.toMatch(/\/100/);

    const appCss = fs.readFileSync(APP_CSS_PATH, 'utf8');
    expect(appCss).toMatch(
      /\.vm-mobile-palace-card\s*>\s*div:first-child\s*\.mono\.vm-badge\s*\{[^}]*word-spacing:\s*normal/,
    );

    const metaTokenMatch = /--laso-meta-muted:\s*(#[0-9A-Fa-f]{6});/.exec(appCss);
    expect(metaTokenMatch).not.toBeNull();
    const darkMetaHex = metaTokenMatch![1]!;
    expect(contrastRatio(darkMetaHex, '#221B15')).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(darkMetaHex, '#1A1510')).toBeGreaterThanOrEqual(4.5);
  });

  it('2. ChartToolbar mobile customize popover has explicit 44x44 × close button that closes popover cleanly and 44x44 (?) help target', () => {
    render(
      <ChartCustomizePopover
        activeSilo="nam-phai"
        targetYear={2026}
        consensusMode={true}
        showDualDiff={false}
        showDaiVanScrubber={false}
        showDvMenhOverlay={false}
        showDvSihuaOverlay={false}
        showLnSihuaOverlay={false}
        zoomPct={100}
        mobileBoardMode="cards"
        includeMobileControls={true}
        triggerTestId="mobile-strip-customize-btn"
        onToggleSilo={vi.fn()}
        onToggleDaiVanScrubber={vi.fn()}
        onToggleDvMenh={vi.fn()}
        onToggleDvSihua={vi.fn()}
        onToggleLnSihua={vi.fn()}
        onChangeZoomPct={vi.fn()}
        onChangeMobileBoardMode={vi.fn()}
      />,
    );

    const trigger = screen.getByTestId('mobile-strip-customize-btn');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(trigger);
    const popover = screen.getByTestId('mobile-customize-popover');
    expect(popover).toBeTruthy();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    const closeBtn = within(popover).getByTestId('customize-popover-close-btn');
    expect(closeBtn.getAttribute('aria-label')).toBe('Đóng bảng tùy chỉnh');
    expect(closeBtn.className).toContain('min-h-[44px]');
    expect(closeBtn.className).toContain('min-w-[44px]');

    const helpBtn = within(popover).getByTestId('customize-sao-han-help-btn');
    expect(helpBtn.className).toContain('min-h-[44px]');
    expect(helpBtn.className).toContain('min-w-[44px]');

    fireEvent.click(closeBtn);
    expect(screen.queryByTestId('mobile-customize-popover')).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('3. DualLayerPalaceSheet renders top scroll-fade scrim under both mobile DrawerHeader and desktop Dialog header', () => {
    const bundle = createMockBundle('saigon-1968');
    const menhPalace = bundle.activeSheet.palacesByBranch[bundle.activeSheet.menhBranch]!;

    // Mobile drawer
    mockViewportWidth(360);
    const mobileRender = render(
      <DualLayerPalaceSheet
        palace={menhPalace}
        sheet={bundle.activeSheet}
        onClose={vi.fn()}
      />,
    );
    const mobileFade = screen.getByTestId('mobile-palace-scroll-fade');
    expect(mobileFade.getAttribute('aria-hidden')).toBe('true');
    expect(mobileFade.className).toContain('pointer-events-none');
    expect(mobileFade.className).toContain('bg-gradient-to-b');
    expect(mobileFade.parentElement?.className).toContain('relative');
    expect(mobileFade.parentElement?.contains(screen.getByTestId('mobile-palace-scroll-body'))).toBe(true);
    mobileRender.unmount();

    // Desktop dialog
    mockViewportWidth(1440);
    render(
      <DualLayerPalaceSheet
        palace={menhPalace}
        sheet={bundle.activeSheet}
        onClose={vi.fn()}
      />,
    );
    const desktopFade = screen.getByTestId('palace-sheet-scroll-fade');
    expect(desktopFade.getAttribute('aria-hidden')).toBe('true');
    expect(desktopFade.className).toContain('pointer-events-none');
    expect(desktopFade.className).toContain('bg-gradient-to-b');
  });

  it('4. 360px 4x4 auto-fit uses compact brightness tags (M/V/Đ/B/H) while desktop and zoomed 4x4 preserve full labels', () => {
    const bundle = createMockBundle('saigon-1968');

    // 360px mobile auto-fit overview -> compact brightness
    mockViewportWidth(360);
    const mobileView = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceEditorialSheet
            profileName="Gen17 Mobile 360"
            gender="male"
            sheet={bundle.activeSheet}
            temporal={bundle.temporal}
            readingDocument={bundle.readingDocument}
            activeSilo="nam-phai"
            targetYear={2026}
            studioMode={true}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const strip = screen.getByTestId('laso-mobile-control-strip');
    fireEvent.click(within(strip).getByRole('button', { name: 'Lưới 4×4' }));

    const grid = screen.getByTestId('astrolabe-grid');
    const mobileTags = Array.from(grid.querySelectorAll<HTMLElement>('.laso-star-brightness'));
    expect(mobileTags.length).toBeGreaterThan(0);
    for (const tag of mobileTags) {
      expect(tag.textContent?.trim()).toMatch(/^\((M|V|Đ|B|H)\)$/);
      expect(tag.getAttribute('title')).toMatch(/^(Miếu|Vượng|Đắc|Bình|Hãm)/i);
    }

    // Switching to zoomed 4x4 (Bảng 4×4 phóng to) restores full brightness tags
    fireEvent.click(screen.getByTestId('mobile-strip-customize-btn'));
    const popover = screen.getByTestId('mobile-customize-popover');
    fireEvent.click(within(popover).getByRole('button', { name: 'Bảng 4×4 phóng to' }));
    const zoomedTags = Array.from(grid.querySelectorAll<HTMLElement>('.laso-star-brightness'));
    expect(zoomedTags.some((t) => /\((Miếu|Vượng|Đắc|Bình|Hãm)\)/.test(t.textContent ?? ''))).toBe(true);
    mobileView.unmount();

    // Desktop 1440px -> full brightness tags
    mockViewportWidth(1440);
    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceEditorialSheet
            profileName="Gen17 Desktop"
            gender="male"
            sheet={bundle.activeSheet}
            temporal={bundle.temporal}
            readingDocument={bundle.readingDocument}
            activeSilo="nam-phai"
            targetYear={2026}
            studioMode={true}
          />
        </MotionConfig>
      </LazyMotion>,
    );
    const desktopGrid = screen.getByTestId('astrolabe-grid');
    const desktopTags = Array.from(desktopGrid.querySelectorAll<HTMLElement>('.laso-star-brightness'));
    expect(desktopTags.some((t) => /\((Miếu|Vượng|Đắc|Bình|Hãm)\)/.test(t.textContent ?? ''))).toBe(true);
  });

  it('5. QimenPanel narrows AbortError strictly to err.name === "AbortError" and guards finally on unmount', async () => {
    expect(isQimenAbortError(new DOMException('Aborted', 'AbortError'))).toBe(true);
    expect(isQimenAbortError(Object.assign(new Error('Cancelled'), { name: 'AbortError' }))).toBe(true);
    expect(isQimenAbortError(new Error('Upstream gateway aborted transaction'))).toBe(false);
    expect(
      isQimenAbortError(new apiClient.ApiClientError(502, 'UPSTREAM_ABORT', 'Server aborted pipeline')),
    ).toBe(false);

    // Non-AbortError with substring "abort" surfaces error banner instead of being swallowed
    const fetchSpy = vi
      .spyOn(apiClient, 'fetchQimenChart')
      .mockRejectedValueOnce(new apiClient.ApiClientError(502, 'UPSTREAM', 'Gateway aborted upstream'));

    const firstRender = render(<QimenPanel defaultLocation="Hà Nội" />);
    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('Gateway aborted upstream');
    firstRender.unmount();

    // Unmount while in-flight -> controller signal aborted and finally is a no-op with zero console.error warnings
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let capturedSignal: AbortSignal | undefined;
    let rejectDeferred!: (err: unknown) => void;
    fetchSpy.mockImplementationOnce((_payload, signal) => {
      capturedSignal = signal;
      return new Promise((_res, rej) => {
        rejectDeferred = rej;
      });
    });

    const secondRender = render(<QimenPanel defaultLocation="Hà Nội" />);
    expect(capturedSignal).toBeDefined();
    expect(capturedSignal?.aborted).toBe(false);

    secondRender.unmount();
    expect(capturedSignal?.aborted).toBe(true);

    await act(async () => {
      rejectDeferred(new Error('Late rejection after unmount'));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(consoleErrorSpy).not.toHaveBeenCalled();
  });

  it('6. TrachNhatTab inline event-location selector updates request location cleanly without mutating birth profile', async () => {
    const profile = makeSyntheticProfile({
      birthLocation: 'Đà Nẵng',
      currentLocation: 'Hà Nội',
    });
    const sentLocations: string[] = [];
    vi.spyOn(apiClient, 'fetchTrachNhat').mockImplementation(async (req) => {
      sentLocations.push(req.location ?? '');
      return {
        sha256: 'a'.repeat(64),
        basis: 'SOLAR_TERM_MONTH',
        calendarMode: req.calendarMode ?? 'VN_HISTORICAL',
        location: req.location ?? 'Hà Nội',
        startDate: req.startDate,
        endDate: req.endDate,
        activity: req.activity,
        personalized: Boolean(req.birthInput),
        totalDaysEvaluated: 0,
        days: [],
        topDays: [],
      };
    });

    render(<TrachNhatTab profile={profile} />);
    await waitFor(() => {
      expect(sentLocations).toEqual(['Hà Nội']);
    });

    const locInput = screen.getByTestId('trach-nhat-location-input') as HTMLInputElement;
    expect(locInput.value).toBe('Hà Nội');

    // Quick preset TP.HCM resolves to canonical TP. Hồ Chí Minh
    fireEvent.click(screen.getByTestId('trach-nhat-loc-preset-tp-hcm'));
    await waitFor(() => {
      expect(sentLocations.at(-1)).toBe('TP. Hồ Chí Minh');
    });
    expect(locInput.value).toBe('TP. Hồ Chí Minh');

    // Custom venue text input commits cleanly on blur without altering birth profile
    fireEvent.change(locInput, { target: { value: 'Huế' } });
    fireEvent.blur(locInput);
    await waitFor(() => {
      expect(sentLocations.at(-1)).toBe('Huế');
    });

    // Shorthand TP.HCM typed by hand normalizes safely on submit
    fireEvent.change(locInput, { target: { value: 'TP.HCM' } });
    fireEvent.submit(locInput.closest('form')!);
    await waitFor(() => {
      expect(sentLocations.at(-1)).toBe('TP. Hồ Chí Minh');
    });

    expect(profile.birthLocation).toBe('Đà Nẵng');
    expect(profile.currentLocation).toBe('Hà Nội');
  });

  it('7. HopBanModal sanitizes RECTIFIED_BRANCH hour/minute and certainty mode without leaking unverified exact minutes', async () => {
    const fetchSpy = vi.spyOn(apiClient, 'fetchHopBan').mockResolvedValue({
      schemaVersion: '2.0.0',
      silo: 'nam-phai',
      targetYear: 2026,
      precision: 'FULL_2_CHART',
      precisionNoticeVi: '',
      personA: {
        label: 'A',
        gender: 'male',
        lunarYearCanChiVi: 'Nhâm Thân',
        cucNameVi: 'Kim tứ cục',
        napAmVi: 'Kiếm Phong Kim',
        archetypeId: 'TU_PHU_VU_TUONG',
        archetypeLabelVi: 'Tử Phủ Vũ Tướng',
        menhBranchVi: 'Tý',
        menhMajorStars: ['Tử Vi'],
        phuTheMajorStars: [],
        phucDucMajorStars: [],
        quanLocMajorStars: [],
        taiBachMajorStars: [],
        phuMauMajorStars: [],
        tuTucMajorStars: [],
        dayMasterVi: 'Giáp',
        dayMasterElementVi: 'Mộc',
        dungThanElementVi: 'Thủy',
        hyThanElementVi: 'Kim',
        activeDaiHanRange: '24–33 tuổi',
        activeDaiHanPalaceName: 'Phúc Đức',
      },
      personB: {
        label: 'B',
        gender: 'female',
        lunarYearCanChiVi: 'Giáp Tuất',
        cucNameVi: 'Hỏa lục cục',
        napAmVi: 'Sơn Đầu Hỏa',
        archetypeId: 'CO_NGUYET_DONG_LUONG',
        archetypeLabelVi: 'Cơ Nguyệt Đồng Lương',
        menhBranchVi: 'Thìn',
        menhMajorStars: ['Thiên Cơ'],
        phuTheMajorStars: [],
        phucDucMajorStars: [],
        quanLocMajorStars: [],
        taiBachMajorStars: [],
        phuMauMajorStars: [],
        tuTucMajorStars: [],
        dayMasterVi: 'Ất',
        dayMasterElementVi: 'Mộc',
        dungThanElementVi: 'Hỏa',
        hyThanElementVi: 'Mộc',
        activeDaiHanRange: '26–35 tuổi',
        activeDaiHanPalaceName: 'Quan Lộc',
      },
      crossPhiHoaFlights: [],
      honNhan: {
        mode: 'HON_NHAN',
        modeLabelVi: 'Hợp Hôn',
        totalScore: 78,
        starRating: 4,
        ratingLabelVi: 'Khá Tương Hợp',
        bondType: 'SONG_LOC_GIAO_DUYEN',
        bondTypeLabelVi: 'Song Lộc Giao Duyên',
        headlineVi: 'Ổn định',
        pillars: [],
        strengthsVi: [],
        frictionPointsVi: [],
        actionableAdviceVi: [],
        bestTimingHintVi: '',
      },
      hopTac: {
        mode: 'HOP_TAC',
        modeLabelVi: 'Hợp Tác',
        totalScore: 80,
        starRating: 4,
        ratingLabelVi: 'Khá Tương Hợp',
        bondType: 'SONG_LOC_GIAO_DUYEN',
        bondTypeLabelVi: 'Song Lộc Giao Duyên',
        headlineVi: 'Ổn định',
        pillars: [],
        strengthsVi: [],
        frictionPointsVi: [],
        actionableAdviceVi: [],
        bestTimingHintVi: '',
      },
      chaMeConCai: {
        mode: 'CHA_ME_CON_CAI',
        modeLabelVi: 'Cha mẹ – Con cái',
        totalScore: 75,
        starRating: 4,
        ratingLabelVi: 'Khá Tương Hợp',
        bondType: 'SONG_LOC_GIAO_DUYEN',
        bondTypeLabelVi: 'Song Lộc Giao Duyên',
        headlineVi: 'Ổn định',
        pillars: [],
        strengthsVi: [],
        frictionPointsVi: [],
        actionableAdviceVi: [],
        bestTimingHintVi: '',
      },
    } as never);

    const rectifiedA = makeSyntheticProfile({
      hour: 23,
      minute: 47,
      hourCertaintyMode: 'EXACT_TIME',
      lockedShichenBranch: 0, // Tý -> canonical hour 0, minute 0, birthTimeMode UNKNOWN
    });
    const rectifiedB = makeSyntheticProfile({
      id: 'synth-b',
      fullName: 'Lê Thu Hà',
      gender: 'female',
      year: 1994,
      month: 9,
      day: 18,
      hour: 11,
      minute: 53,
      hourCertaintyMode: 'TIME_WINDOW',
      lockedShichenBranch: 4, // Thìn -> canonical hour 8, minute 0, birthTimeMode TIME_WINDOW
    });

    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <HopBanModal
            isOpen={true}
            currentProfile={rectifiedA}
            initialPartnerProfile={rectifiedB}
            savedProfiles={[]}
            onClose={vi.fn()}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(1));

    const payload = fetchSpy.mock.calls[0]![0];
    expect(payload.personA.lockedShichenBranch).toBe(0);
    expect(payload.personA.hour).toBe(0);
    expect(payload.personA.minute).toBe(0);
    expect(payload.personA.birthTimeMode).toBe('UNKNOWN');

    expect(payload.personB.lockedShichenBranch).toBe(4);
    expect(payload.personB.hour).toBe(8);
    expect(payload.personB.minute).toBe(0);
    expect(payload.personB.birthTimeMode).toBe('TIME_WINDOW');
  });

  it('8. WestApp initializes profectionYear dynamically from current year while preserving user edits', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2029-05-10T10:00:00.000Z'));

    const capturedProfectionYears: number[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_input: RequestInfo | URL, init?: RequestInit) => {
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        if (typeof body.profectionYear === 'number') {
          capturedProfectionYears.push(body.profectionYear);
        }
        return new Response(JSON.stringify(computeWestNatal(body as never)), { status: 200 });
      }),
    );

    render(<WestApp onSwitchToEast={vi.fn()} />);
    const profInput = screen.getByTestId('west-input-profection-year') as HTMLInputElement;
    expect(profInput.value).toBe('2029');

    await act(async () => {
      await vi.advanceTimersByTimeAsync(150);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(capturedProfectionYears.at(-1)).toBe(2029);

    // User-selected profection year is preserved
    fireEvent.change(profInput, { target: { value: '2033' } });
    expect(profInput.value).toBe('2033');
    await act(async () => {
      await vi.advanceTimersByTimeAsync(150);
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(capturedProfectionYears.at(-1)).toBe(2033);
  });
});
