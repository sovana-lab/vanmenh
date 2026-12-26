/** @vitest-environment jsdom */
import fs from 'node:fs';
import path from 'node:path';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MobilePalaceDeck } from '../src/components/MobilePalaceDeck';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { DualLayerPalaceSheet } from '../src/components/palace-editorial/DualLayerPalaceSheet';
import { PalaceCell } from '../src/components/palace-editorial/PalaceCell';
import { getCellBridgeAnchor } from '../src/components/palace-editorial/palaceGeometry';
import { ReadingAudioPlayer, isSpeechSynthesisSupported } from '../src/components/plain-reading/ReadingAudioPlayer';
import { ChartToolbar } from '../src/components/studio/ChartToolbar';
import { SacredAudioPopover } from '../src/components/studio/SacredAudioPopover';
import { sacredAudio } from '../src/lib/sacredAudio';
import { DEFAULT_SACRED_AUDIO_PREFS, SACRED_AUDIO_PREFS_KEY } from '../src/lib/sacredAudioPrefs';
import type { WebExpertPalaceScore, WebStarViewModel } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const INITIAL_INNER_WIDTH = typeof window !== 'undefined' ? window.innerWidth : 1024;
const OWNED_SOURCE_FILES = [
  '../src/components/PalaceEditorialSheet.tsx',
  '../src/components/MobilePalaceDeck.tsx',
  '../src/components/palace-editorial/PalaceCell.tsx',
  '../src/components/palace-editorial/CenterThienBan.tsx',
  '../src/components/palace-editorial/DualLayerPalaceSheet.tsx',
  '../src/components/palace-editorial/ChartCustomizeSheet.tsx',
  '../src/components/studio/ChartToolbar.tsx',
  '../src/components/studio/SacredAudioPopover.tsx',
  '../src/components/plain-reading/ReadingAudioPlayer.tsx',
].map((rel) => path.resolve(__dirname, rel));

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

function extractCssBlock(css: string, anchor: string): string {
  const start = css.indexOf(anchor);
  if (start < 0) return '';
  const openBrace = css.indexOf('{', start);
  if (openBrace < 0) return '';
  let depth = 0;
  for (let i = openBrace; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(openBrace + 1, i);
    }
  }
  return '';
}

function readCssToken(block: string, token: string): string {
  const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(new RegExp(`${escaped}:\\s*([^;]+);`));
  if (!match) throw new Error(`Missing CSS token ${token}`);
  return match[1]!.trim();
}

function parseColorRgba(raw: string): [number, number, number, number] {
  const hex = raw.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const v = hex[1]!;
    return [
      parseInt(v.slice(0, 2), 16),
      parseInt(v.slice(2, 4), 16),
      parseInt(v.slice(4, 6), 16),
      1,
    ];
  }
  const rgba = raw.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)$/i);
  if (rgba) {
    return [
      Number(rgba[1]),
      Number(rgba[2]),
      Number(rgba[3]),
      rgba[4] !== undefined ? Number(rgba[4]) : 1,
    ];
  }
  throw new Error(`Unsupported color syntax: ${raw}`);
}

function blendOver(fgRaw: string, bgRaw: string): [number, number, number] {
  const [fr, fg, fb, fa] = parseColorRgba(fgRaw);
  const [br, bg, bb] = parseColorRgba(bgRaw);
  return [
    Math.round(fr * fa + br * (1 - fa)),
    Math.round(fg * fa + bg * (1 - fa)),
    Math.round(fb * fa + bb * (1 - fa)),
  ];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const toLin = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
}

function contrastRatio(fgRgb: [number, number, number], bgRgb: [number, number, number]): number {
  const l1 = relativeLuminance(fgRgb);
  const l2 = relativeLuminance(bgRgb);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function makeStar(
  name: string,
  overrides: Partial<WebStarViewModel> = {},
): WebStarViewModel {
  return {
    name,
    isMajor: true,
    elementVi: 'Thổ',
    brightness: 'Miếu',
    sihuaTransform: null,
    ...overrides,
  };
}

function makeSyntheticScores(): WebExpertPalaceScore[] {
  const bundle = createMockBundle('saigon-1968');
  return bundle.activeSheet.palacesByBranch.map((p, idx) => ({
    branchIndex: p.branchIndex,
    branchVi: p.branchVi,
    palaceName: p.palaceName,
    score: idx === 2 ? 86 : idx === 8 ? 48 : 72,
    tierVi: idx === 2 ? 'Đại Cát' : idx === 8 ? 'Cần Lưu Tâm' : 'Thuận Lợi',
    isVoChinhDieu: p.voChinhDieu,
    effectiveMajorStars: p.majorStars.map((s) => s.name),
    catStars: [],
    satStars: [],
    externalSupports: [],
    externalPressures: [],
    tuanTrietFlags: [],
    summaryVi: `Tổng hợp cung ${p.palaceName}.`,
  }));
}

describe('XQC Track VM-4 — 12-Palace Astrolabe, Mobile Deck, Toolbar & Sacred Audio Polish', () => {
  afterEach(() => {
    cleanup();
    sacredAudio.setEnabled(false);
    sacredAudio.setDucked(false);
    sacredAudio.setScene('sanctuary');
    sacredAudio.updatePrefs({ ...DEFAULT_SACRED_AUDIO_PREFS });
    window.localStorage.removeItem(SACRED_AUDIO_PREFS_KEY);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: INITIAL_INNER_WIDTH,
    });
    Object.defineProperty(navigator, 'onLine', {
      configurable: true,
      value: true,
    });
  });

  it('1. purges all <Sparkles> icons and sparkle emoji across all 9 VM-4 owned files (uses classical Compass in SacredAudioPopover)', () => {
    for (const filePath of OWNED_SOURCE_FILES) {
      const src = fs.readFileSync(filePath, 'utf8');
      expect(src, `${path.basename(filePath)} must not reference Sparkles`).not.toMatch(/\bSparkles\b/);
      expect(src, `${path.basename(filePath)} must not contain sparkle emoji`).not.toContain('✨');
    }

    const { container } = render(
      <SacredAudioPopover
        audioPlaying={false}
        onToggleAudio={vi.fn()}
        userElement="Thổ"
        triggerVariant="header"
      />,
    );
    fireEvent.click(screen.getByTestId('global-audio-toggle'));
    const popover = screen.getByTestId('sacred-audio-popover');
    expect(container.querySelector('.lucide-sparkles')).toBeNull();
    expect(popover.querySelector('.lucide-sparkles')).toBeNull();
    expect(popover.querySelector('.lucide-compass')).not.toBeNull();
  });

  it('2. gives immediate school-switch clarity across Nam Phái, Toàn Thư, and Bắc Phái Phi Tinh in ChartToolbar & 360px/390px mobile customize popover', () => {
    const onToggleSilo = vi.fn();
    const baseProps = {
      targetYear: 2026,
      consensusMode: false,
      hasSihuaFork: true,
      forkedStars: ['Thái Âm'],
      showDualDiff: false,
      showAllStars: false,
      showDaiVanScrubber: false,
      showDvMenhOverlay: false,
      showDvSihuaOverlay: false,
      showLnSihuaOverlay: false,
      zoomPct: 100 as const,
      mobileBoardMode: 'overview' as const,
      onToggleSilo,
      onChangeTargetYear: vi.fn(),
      onToggleAllStars: vi.fn(),
      onToggleDaiVanScrubber: vi.fn(),
      onToggleDvMenh: vi.fn(),
      onToggleDvSihua: vi.fn(),
      onToggleLnSihua: vi.fn(),
      onChangeZoomPct: vi.fn(),
      onChangeMobileBoardMode: vi.fn(),
    };

    const { rerender } = render(<ChartToolbar {...baseProps} activeSilo="nam-phai" />);
    const select = screen.getByTestId('toolbar-silo-select') as HTMLSelectElement;
    expect(select.getAttribute('data-active-silo')).toBe('nam-phai');
    expect(screen.getByTestId('toolbar-silo-announcement').textContent).toContain('Nam Phái');

    fireEvent.change(select, { target: { value: 'toan-thu' } });
    expect(onToggleSilo).toHaveBeenCalledWith('toan-thu');

    rerender(<ChartToolbar {...baseProps} activeSilo="toan-thu" />);
    expect(select.getAttribute('data-active-silo')).toBe('toan-thu');
    expect(select.className).toContain('bg-[var(--astral-gold-soft)]');
    expect(screen.getByTestId('toolbar-silo-announcement').textContent).toContain('Đẩu Số Toàn Thư');

    rerender(<ChartToolbar {...baseProps} activeSilo="bac-phai-phi-tinh" />);
    expect(select.getAttribute('data-active-silo')).toBe('bac-phai-phi-tinh');
    expect(select.className).toContain('bg-[var(--vermilion-soft)]');
    expect(screen.getByTestId('toolbar-silo-announcement').textContent).toContain('Bắc Phái Phi Tinh');

    // Mobile 360px: balanced 3-column school pills, live school summary, 5-button strip intact
    cleanup();
    mockViewportWidth(360);
    const bundle = createMockBundle('saigon-1968');
    const mobileToggle = vi.fn();
    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceEditorialSheet
            profileName="Lê Thanh Bình"
            gender="male"
            sheet={bundle.activeSheet}
            temporal={bundle.temporal}
            readingDocument={bundle.readingDocument}
            activeSilo="bac-phai-phi-tinh"
            targetYear={2026}
            studioMode={true}
            onToggleSilo={mobileToggle}
            onChangeTargetYear={vi.fn()}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const strip = screen.getByTestId('laso-mobile-control-strip');
    expect(strip.getAttribute('data-active-silo')).toBe('bac-phai-phi-tinh');
    expect(within(strip).getAllByRole('button')).toHaveLength(5);

    fireEvent.click(screen.getByTestId('mobile-strip-customize-btn'));
    const popover = screen.getByTestId('mobile-customize-popover');
    const schoolGroup = within(popover).getByRole('group', { name: 'Chọn trường phái Tử Vi' });
    expect(schoolGroup.className).toContain('grid-cols-3');

    const namBtn = within(popover).getByTestId('mobile-silo-btn-nam-phai');
    const toanBtn = within(popover).getByTestId('mobile-silo-btn-toan-thu');
    const phiBtn = within(popover).getByTestId('mobile-silo-btn-bac-phai-phi-tinh');
    for (const btn of [namBtn, toanBtn, phiBtn]) {
      expect(btn.className).toContain('min-h-[44px]');
      expect(btn.className).toContain('min-w-[44px]');
      expect(btn.className).toContain('whitespace-nowrap');
      expect(btn.className).toContain('focus-visible:outline-2');
    }
    expect(phiBtn.getAttribute('aria-pressed')).toBe('true');
    expect(within(popover).getByTestId('mobile-active-silo-summary').textContent).toContain('Bắc Phái Phi Tinh');

    fireEvent.click(toanBtn);
    expect(mobileToggle).toHaveBeenCalledWith('toan-thu');
  });

  it('3. renders canonical star brightness (Miếu/Vượng/Đắc/Bình/Hãm), Tứ Hóa tags, and Tam Phương Tứ Chính highlights on PalaceCell & DualLayerPalaceSheet with >= 44x44 targets', () => {
    const bundle = createMockBundle('saigon-1968');
    const basePalace = bundle.activeSheet.palacesByBranch[2]!;
    const richPalace = {
      ...basePalace,
      majorStars: [
        makeStar('Tử Vi', { brightness: 'M', sihuaTransform: 'Hóa Quyền', elementVi: 'Thổ' }),
        makeStar('Thiên Phủ', { brightness: 'Vượng', sihuaTransform: 'Hóa Khoa', elementVi: 'Thổ' }),
      ],
      minorStars: [
        makeStar('Văn Xương', { isMajor: false, brightness: 'Đ', sihuaTransform: 'Hóa Lộc', elementVi: 'Kim' }),
        makeStar('Văn Khúc', { isMajor: false, brightness: 'Bình', elementVi: 'Thủy' }),
        makeStar('Kình Dương', { isMajor: false, brightness: 'H', sihuaTransform: 'Hóa Kỵ', elementVi: 'Kim' }),
      ],
    };
    const patchedSheet = {
      ...bundle.activeSheet,
      palacesByBranch: bundle.activeSheet.palacesByBranch.map((p) =>
        p.branchIndex === richPalace.branchIndex ? richPalace : p,
      ),
    };
    const anchor = getCellBridgeAnchor(0);

    // 3A. PalaceCell: brightness normalization, Tứ Hóa pills, Xung Chiếu highlight, 44x44 floor
    const { container } = render(
      <PalaceCell
        palace={richPalace}
        sheet={patchedSheet}
        activeBranch={(richPalace.branchIndex + 6) % 12}
        tamPhuongBranches={new Set([2, 6, 10, 8])}
        isPhiTinh={false}
        showDualDiff={false}
        showAllStars={true}
        showDvMenhOverlay={false}
        showDvSihuaOverlay={false}
        showLnSihuaOverlay={false}
        showBorrowedVcdStars={false}
        effectiveDaiHanBranch={null}
        eastAsianAge={28}
        luuNienBranch={6}
        effectiveTargetYear={2026}
        dvSihuaTags={[]}
        lnSihuaTags={[]}
        sameTuanTriet={false}
        tuanBridgeAnchor={anchor}
        trietBridgeAnchor={anchor}
        seamAnchors={[]}
        onSelectPalace={vi.fn()}
        onPreviewBranch={vi.fn()}
      />,
    );

    const cell = container.querySelector<HTMLElement>('.laso-palace[role="button"]')!;
    expect(cell.className).toContain('min-h-[44px]');
    expect(cell.className).toContain('min-w-[44px]');
    expect(cell.getAttribute('data-sightline-role')).toBe('xung-chieu');
    expect(cell.getAttribute('aria-label')).toContain('Xung Chiếu');

    const brightnessEls = Array.from(cell.querySelectorAll('[data-brightness]')).map((el) =>
      el.getAttribute('data-brightness'),
    );
    expect(brightnessEls).toEqual(expect.arrayContaining(['Miếu', 'Vượng', 'Đắc', 'Bình', 'Hãm']));
    expect(cell.textContent).toContain('(Miếu)');
    expect(cell.textContent).toContain('(Vượng)');
    expect(cell.textContent).toContain('(Đắc)');
    expect(cell.textContent).toContain('(Bình)');
    expect(cell.textContent).toContain('(Hãm)');

    const sihuaEls = Array.from(cell.querySelectorAll('[data-sihua]')).map((el) =>
      el.getAttribute('data-sihua'),
    );
    expect(sihuaEls).toEqual(
      expect.arrayContaining(['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ']),
    );

    // 3B. DualLayerPalaceSheet Layer 1: brightness + Tứ Hóa strip + clickable Tam Phương Tứ Chính pills
    cleanup();
    mockViewportWidth(1280);
    const onSelectBranch = vi.fn();
    render(
      <DualLayerPalaceSheet
        palace={richPalace}
        sheet={patchedSheet}
        palaceScore={makeSyntheticScores()[2]}
        onSelectBranch={onSelectBranch}
        onClose={vi.fn()}
      />,
    );

    const starsStrip = screen.getByTestId('dual-sheet-stars-strip');
    expect(starsStrip.textContent).toContain('(Miếu)');
    expect(starsStrip.textContent).toContain('(Vượng)');
    expect(starsStrip.textContent).toContain('Hóa Quyền');
    expect(starsStrip.textContent).toContain('Hóa Khoa');
    expect(starsStrip.textContent).toContain('Hóa Lộc');
    expect(starsStrip.textContent).toContain('Hóa Kỵ');

    const tpStrip = screen.getByTestId('dual-sheet-tam-phuong');
    const tpButtons = within(tpStrip).getAllByRole('button');
    expect(tpButtons).toHaveLength(3);
    for (const btn of tpButtons) {
      expect(btn.className).toContain('min-h-[44px]');
      expect(btn.className).toContain('min-w-[44px]');
      expect(btn.className).toContain('focus-visible:outline-2');
    }
    const xungBtn = within(tpStrip).getByTestId(`dual-sheet-tp-${(richPalace.branchIndex + 6) % 12}`);
    expect(xungBtn.getAttribute('data-sightline-role')).toBe('xung-chieu');
    fireEvent.click(xungBtn);
    expect(onSelectBranch).toHaveBeenCalledWith((richPalace.branchIndex + 6) % 12);
  });

  it('4. satisfies WCAG AA >= 4.5:1 contrast for stars, Tứ Hóa seals, and sightline highlights in BOTH Hoàng Giấy (light) and Sơn Mài (dark)', () => {
    const appCss = fs.readFileSync(APP_CSS_PATH, 'utf8');
    const themes = [
      { name: 'hoang-giay', block: extractCssBlock(appCss, '[data-theme="hoang-giay"],') },
      { name: 'son-mai', block: extractCssBlock(appCss, ':root[data-theme="son-mai"],') },
    ] as const;

    for (const { name, block } of themes) {
      const bgSurface = readCssToken(block, '--bg-surface');
      const bgSelected = blendOver(readCssToken(block, '--vermilion-soft'), bgSurface);
      const bgTamHop = blendOver(readCssToken(block, '--astral-gold-soft'), bgSurface);
      const bgXung = blendOver(readCssToken(block, '--jade-soft'), bgSurface);
      const baseSurfaceRgb = blendOver(bgSurface, bgSurface);

      // Core ink + accent tokens on base surface
      for (const token of [
        '--ink-deep',
        '--ink-secondary',
        '--ink-muted',
        '--vermilion-ink',
        '--astral-gold-ink',
        '--jade-ink',
      ]) {
        const fg = blendOver(readCssToken(block, token), bgSurface);
        expect(contrastRatio(fg, baseSurfaceRgb), `${name}: ${token} on --bg-surface`).toBeGreaterThanOrEqual(4.5);
      }

      // All 5 Five-Element star colors on base, selected, Tam Hợp, and Xung Chiếu backgrounds
      for (const elemToken of ['--elem-kim', '--elem-moc', '--elem-thuy', '--elem-hoa', '--elem-tho']) {
        const fg = blendOver(readCssToken(block, elemToken), bgSurface);
        expect(contrastRatio(fg, baseSurfaceRgb), `${name}: ${elemToken} on surface`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(fg, bgSelected), `${name}: ${elemToken} on selected`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(fg, bgTamHop), `${name}: ${elemToken} on tam-hop`).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(fg, bgXung), `${name}: ${elemToken} on xung-chieu`).toBeGreaterThanOrEqual(4.5);
      }

      // All 4 Tứ Hóa seal-grade badges (ink on badge bg blended over surface)
      for (const sh of ['loc', 'quyen', 'khoa', 'ky']) {
        const pillBg = blendOver(readCssToken(block, `--sihua-${sh}-bg`), bgSurface);
        const pillInk = blendOver(readCssToken(block, `--sihua-${sh}-ink`), bgSurface);
        expect(contrastRatio(pillInk, pillBg), `${name}: --sihua-${sh}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('5. provides 12-palace quick-jump pills, tap/swipe navigation, school badge, and non-wrapping score pills in MobilePalaceDeck', () => {
    const bundle = createMockBundle('saigon-1968');
    const scores = makeSyntheticScores();
    const onSelectBranch = vi.fn();
    const onOpenDrawer = vi.fn();

    render(
      <MobilePalaceDeck
        sheet={bundle.activeSheet}
        activeSilo="bac-phai-phi-tinh"
        selectedBranch={2}
        palaceScores={scores}
        onSelectBranch={onSelectBranch}
        onOpenDrawer={onOpenDrawer}
      />,
    );

    const deck = screen.getByTestId('mobile-palace-deck');
    expect(deck.getAttribute('data-active-silo')).toBe('bac-phai-phi-tinh');
    expect(screen.getByTestId('mobile-deck-silo-badge').textContent?.trim()).toBe('Bắc Phái Phi Tinh');

    // 12 non-wrapping 44x44 quick-jump pills with Tam Phương highlight
    const rail = screen.getByTestId('mobile-palace-quick-jump');
    const pills = within(rail).getAllByRole('button');
    expect(pills).toHaveLength(12);
    for (const pill of pills) {
      expect(pill.className).toContain('min-h-[44px]');
      expect(pill.className).toContain('min-w-[44px]');
      expect(pill.className).toContain('whitespace-nowrap');
      expect(pill.className).toContain('focus-visible:outline-2');
    }
    expect(screen.getByTestId('mobile-quick-jump-2').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('mobile-quick-jump-8').getAttribute('data-tam-phuong')).toBe('true');

    fireEvent.click(screen.getByTestId('mobile-quick-jump-8'));
    expect(onSelectBranch).toHaveBeenCalledWith(8);

    // Non-wrapping classical tier pill + 2-axis pill + separated annual pulse pill on Mệnh card (zero /100)
    const scorePill = screen.getByTestId('mobile-palace-score-pill-2');
    expect(scorePill.textContent).toBe('Đại Cát');
    expect(scorePill.style.whiteSpace).toBe('nowrap');
    expect(scorePill.style.flexShrink).toBe('0');
    const axisPill = screen.getByTestId('mobile-palace-2axis-pill-2');
    expect(axisPill.textContent).toMatch(/^Nội lực .+ · .+$/);
    expect(axisPill.style.whiteSpace).toBe('nowrap');
    const annualPill = screen.getByTestId('mobile-palace-annual-pill-2');
    expect(annualPill.textContent).toMatch(/^Nhịp năm \d{4}: .+$/);
    expect(annualPill.style.whiteSpace).toBe('nowrap');
    expect(deck.textContent).not.toMatch(/\/100/);

    // Tapping a card selects it; swiping left advances branch (2 -> 3); swiping right rewinds (2 -> 1)
    onSelectBranch.mockClear();
    const quanLocPalace = bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Quan Lộc')!;
    fireEvent.click(screen.getByTestId(`mobile-palace-card-${quanLocPalace.branchIndex}`));
    expect(onSelectBranch).toHaveBeenCalledWith(quanLocPalace.branchIndex);

    onSelectBranch.mockClear();
    fireEvent.touchStart(deck, { touches: [{ clientX: 260, clientY: 180 }] });
    fireEvent.touchEnd(deck, { changedTouches: [{ clientX: 160, clientY: 186 }] });
    expect(onSelectBranch).toHaveBeenCalledWith(3);

    onSelectBranch.mockClear();
    fireEvent.touchStart(deck, { touches: [{ clientX: 140, clientY: 180 }] });
    fireEvent.touchEnd(deck, { changedTouches: [{ clientX: 240, clientY: 185 }] });
    expect(onSelectBranch).toHaveBeenCalledWith(1);

    // Swiping inside quick-jump rail must NOT hijack rail scroll into palace swipe
    onSelectBranch.mockClear();
    fireEvent.touchStart(rail, { touches: [{ clientX: 260, clientY: 50 }] });
    fireEvent.touchEnd(rail, { changedTouches: [{ clientX: 120, clientY: 52 }] });
    expect(onSelectBranch).not.toHaveBeenCalled();
  });

  it('6. handles SacredAudioPopover ARIA, focus rings, volume/track feedback, offline & unsupported WebAudio/HTMLAudio fallbacks with ZERO console errors', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});

    // 6A. WebAudio missing (AudioContext undefined) + offline notice
    vi.stubGlobal('AudioContext', undefined);
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });

    render(
      <SacredAudioPopover
        audioPlaying={true}
        onToggleAudio={vi.fn()}
        userElement="Thủy"
        triggerVariant="header"
      />,
    );

    const trigger = screen.getByTestId('global-audio-toggle');
    expect(trigger.getAttribute('aria-label')).toBe('Nhạc nền & Âm thanh tĩnh thất');
    expect(trigger.className).toContain('focus-visible:outline-2');
    fireEvent.click(trigger);

    const popover = screen.getByTestId('sacred-audio-popover');
    expect(screen.getByTestId('sacred-audio-status').textContent).toContain('Đang phát');
    expect(screen.getByTestId('sacred-audio-offline-notice')).toBeTruthy();
    expect(screen.getByTestId('sacred-audio-webaudio-notice')).toBeTruthy();

    const bgmSlider = within(popover).getByLabelText('Âm lượng Nhạc nền');
    const sfxSlider = within(popover).getByLabelText('Âm lượng Hiệu ứng và Gieo xu');
    expect(bgmSlider.getAttribute('aria-valuetext')).toMatch(/^\d+%$/);
    expect(sfxSlider.getAttribute('aria-valuetext')).toMatch(/^\d+%$/);
    expect(bgmSlider.className).toContain('focus-visible:outline-2');
    expect(sfxSlider.className).toContain('focus-visible:outline-2');

    // Selecting track & adjusting slider with no AudioContext produces zero errors
    fireEvent.click(screen.getByTestId('soundscape-btn-mua-dem'));
    fireEvent.change(bgmSlider, { target: { value: '50' } });
    expect(screen.getByTestId('sacred-audio-status').textContent).toContain('Mưa Đêm Mái Hiên');
    expect(screen.getByTestId('sacred-audio-status').textContent).toContain('50%');

    // 6B. Completely unsupported (both Audio & AudioContext missing)
    cleanup();
    vi.stubGlobal('Audio', undefined);
    vi.stubGlobal('AudioContext', undefined);
    const onToggle = vi.fn();
    render(
      <SacredAudioPopover
        audioPlaying={false}
        onToggleAudio={onToggle}
        triggerVariant="rail"
      />,
    );
    fireEvent.click(screen.getByTestId('global-audio-toggle'));
    expect(onToggle).not.toHaveBeenCalled();
    expect(screen.getByTestId('sacred-audio-fallback-notice')).toBeTruthy();
    expect((screen.getByTestId('audio-master-toggle') as HTMLButtonElement).disabled).toBe(true);

    expect(errorSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });

  it('7. handles ReadingAudioPlayer ARIA, focus rings, live playback status, throwing speechSynthesis & offline fallback with ZERO console errors', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    // 7A. Throwing speechSynthesis getter degrades gracefully to unsupported notice
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      get() {
        throw new Error('SecurityError: speechSynthesis blocked');
      },
    });
    expect(isSpeechSynthesisSupported()).toBe(false);

    render(
      <ReadingAudioPlayer
        id="xqc-unsupported"
        variant="bar"
        label="Nghe bài luận"
        text="Nội dung thử nghiệm."
        activeAudioId={null}
        onActiveAudioChange={vi.fn()}
        testId="xqc-tts-unsupported"
      />,
    );
    const fallbackEl = screen.getByTestId('xqc-tts-unsupported');
    expect(fallbackEl.getAttribute('data-audio-state')).toBe('unsupported');
    expect(fallbackEl.getAttribute('aria-label')).toBe('Nghe bài luận');
    expect(within(fallbackEl).getByRole('status').textContent).toContain('không hỗ trợ đọc giọng nói');

    // 7B. Supported speechSynthesis + remote-only offline notice + playback status feedback
    cleanup();
    class MockUtterance {
      text: string;
      lang = '';
      rate = 1;
      pitch = 1;
      voice: SpeechSynthesisVoice | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }
    vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance);
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: false });
    const mockSynth = {
      speaking: false,
      paused: false,
      speak: vi.fn(),
      cancel: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
      getVoices: vi.fn(() => [
        { name: 'Microsoft NamMinh Online', lang: 'vi-VN', localService: false },
      ]),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      writable: true,
      value: mockSynth,
    });

    render(
      <ReadingAudioPlayer
        id="xqc-offline"
        variant="bar"
        label="Nghe tổng quan"
        text="Bản mệnh điềm tĩnh và có nguyên tắc rõ ràng."
        activeAudioId={null}
        onActiveAudioChange={vi.fn()}
        testId="xqc-tts-offline"
      />,
    );

    expect(screen.getByTestId('xqc-tts-offline-offline-notice').textContent).toContain('ngoại tuyến');
    const toggleBtn = screen.getByTestId('xqc-tts-offline-toggle');
    expect(toggleBtn.className).toContain('focus-visible:outline-2');
    fireEvent.click(screen.getByRole('button', { name: 'Tùy chỉnh giọng và tốc độ đọc' }));
    expect(screen.getByTestId('xqc-tts-offline-voice-nam-minh').className).toContain('focus-visible:outline-2');
    expect(screen.getByTestId('xqc-tts-offline-speed-1.0x').className).toContain('focus-visible:outline-2');

    // Opt in and play -> live playback status shows Đang đọc / Đã tạm dừng cleanly alongside exact chunk progress
    fireEvent.click(screen.getByTestId('xqc-tts-offline-remote-opt-in-toggle'));
    fireEvent.click(toggleBtn);
    expect(screen.getByTestId('xqc-tts-offline-status').textContent).toBe('Đang đọc');
    expect(screen.getByTestId('xqc-tts-offline-progress').textContent).toMatch(/^Đoạn \d+\/\d+ · \d+%$/);

    act(() => {
      fireEvent.click(toggleBtn);
    });
    expect(screen.getByTestId('xqc-tts-offline-status').textContent).toBe('Đã tạm dừng');

    expect(errorSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
  });
});
