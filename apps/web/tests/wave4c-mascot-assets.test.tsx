/** @vitest-environment jsdom */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BatQuaiEmblem,
  NguHanhElementEmblem,
  NguHanhEmblem,
  SacredEmblem,
  TruongPhaiEmblem,
  VongThaiTueEmblem,
} from '../src/components/brand/SacredEmblems';
import { TienSinhCompanion } from '../src/components/companion/TienSinhCompanion';
import {
  SHOW_MASCOT_STORAGE_KEY,
  clearTienSinhBusForTests,
  emitTienSinhMood,
  getTienSinhAvatar,
  getTienSinhAvatar160,
  getTienSinhAvatarSrcSet,
  readShowMascot,
  subscribeShowMascot,
  writeShowMascot,
  type TienSinhMood,
} from '../src/components/companion/tienSinhBus';
import {
  StoryInsightCardModal,
  buildStoryInsightSvgMarkup,
} from '../src/components/StoryInsightCardModal';
import { LandingPage } from '../src/components/studio/LandingPage';
import { buildDailyPersonalBriefing } from '../src/lib/dailyBriefing';
import { createBlankBirthProfile } from '../src/lib/urlState';
import { ARCHIVAL_DARK_COLORS } from '../src/styles/tokens';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  cleanup();
  clearTienSinhBusForTests();
  window.localStorage.removeItem(SHOW_MASCOT_STORAGE_KEY);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Wave 4C — Mascot Cutouts, Hero Variants, Dead Assets, Story Sơn Mài & SacredEmblems', () => {
  it('ships all 6 mascot WebPs (320px + 160px + master), hero 480w/768w variants, and deletes dead assets', () => {
    const publicDir = resolve(process.cwd(), 'public');
    const repoRoot = resolve(process.cwd(), '../..');
    const moods: TienSinhMood[] = [
      'greeting',
      'explaining',
      'thinking',
      'auspicious',
      'caution',
      'grand-auspicious',
    ];

    for (const mood of moods) {
      const f320 = resolve(publicDir, `brand/tien-sinh-${mood}.webp`);
      const f160 = resolve(publicDir, `brand/tien-sinh-${mood}-160.webp`);
      const fMaster = resolve(repoRoot, `brand/mascot/tien-sinh-${mood}.webp`);
      expect(existsSync(f320), f320).toBe(true);
      expect(existsSync(f160), f160).toBe(true);
      expect(existsSync(fMaster), fMaster).toBe(true);
      // RIFF/WEBP header check
      const header = readFileSync(f320).subarray(0, 12);
      expect(header.subarray(0, 4).toString('ascii')).toBe('RIFF');
      expect(header.subarray(8, 12).toString('ascii')).toBe('WEBP');
    }

    expect(existsSync(resolve(publicDir, 'brand/hero-sanctuary-v5-480w.webp'))).toBe(true);
    expect(existsSync(resolve(publicDir, 'brand/hero-sanctuary-v5-768w.webp'))).toBe(true);

    // Dead assets deleted
    expect(existsSync(resolve(publicDir, 'brand/son-thuy-hero.jpg'))).toBe(false);
    expect(existsSync(resolve(publicDir, 'brand/son-thuy-hero.webp'))).toBe(false);
    expect(existsSync(resolve(publicDir, 'brand/vanmenh-logo.svg'))).toBe(false);
    expect(existsSync(resolve(publicDir, 'audio/silence.wav'))).toBe(false);
  });

  it('supports all 6 moods (incl. grand-auspicious) and localStorage visibility contract in tienSinhBus', () => {
    expect(getTienSinhAvatar('caution')).toBe('/brand/tien-sinh-caution.webp');
    expect(getTienSinhAvatar('grand-auspicious')).toBe('/brand/tien-sinh-grand-auspicious.webp');
    expect(getTienSinhAvatar160('grand-auspicious')).toBe('/brand/tien-sinh-grand-auspicious-160.webp');
    expect(getTienSinhAvatarSrcSet('greeting')).toBe(
      '/brand/tien-sinh-greeting-160.webp 160w, /brand/tien-sinh-greeting.webp 320w',
    );

    expect(readShowMascot()).toBe(true);
    const seen: boolean[] = [];
    const unsub = subscribeShowMascot((v) => seen.push(v));

    writeShowMascot(false);
    expect(readShowMascot()).toBe(false);
    expect(window.localStorage.getItem(SHOW_MASCOT_STORAGE_KEY)).toBe('false');

    writeShowMascot(true);
    expect(readShowMascot()).toBe(true);
    expect(seen).toEqual([false, true]);
    unsub();
  });

  it('renders clean alpha-cutout mascot in docked mode with zero minimize/restore/命 seal, and reacts to showMascot', () => {
    render(
      <TienSinhCompanion
        mode="docked"
        defaultBubbleText="Xin chào hữu duyên"
        onClick={vi.fn()}
      />,
    );

    expect(screen.queryByTestId('tien-sinh-dock-minimize')).toBeNull();
    expect(screen.queryByTestId('tien-sinh-dock-restore')).toBeNull();
    const dock = screen.getByTestId('tien-sinh-dock-container');
    expect(dock.textContent).not.toContain('命');

    const fab = screen.getByTestId('floating-ai-chat-fab');
    expect(fab.className).toContain('bottom-[76px]');
    expect(fab.className).toContain('sm:bottom-6');
    const img = fab.querySelector('img');
    expect(img?.getAttribute('src')).toBe('/brand/tien-sinh-greeting-160.webp');
    expect(img?.getAttribute('srcset')).toContain('160w');
    expect(img?.getAttribute('srcset')).toContain('320w');
    expect(img?.getAttribute('loading')).toBe('lazy');

    act(() => {
      emitTienSinhMood('grand-auspicious', 'Đại cát khai vận!');
    });
    expect(dock.getAttribute('data-mood')).toBe('grand-auspicious');
    expect(fab.querySelector('img')?.getAttribute('src')).toBe(
      '/brand/tien-sinh-grand-auspicious-160.webp',
    );

    act(() => {
      writeShowMascot(false);
    });
    expect(screen.queryByTestId('tien-sinh-dock-container')).toBeNull();

    act(() => {
      writeShowMascot(true);
    });
    expect(screen.getByTestId('tien-sinh-dock-container')).toBeTruthy();
  });

  it('renders inline TienSinhCompanion with lazy loading, srcSet, and exact 40/56/76 dimensions', () => {
    const { rerender } = render(
      <TienSinhCompanion mode="inline" mood="caution" size="sm" message="Lưu tâm" />,
    );
    let img = screen.getByTestId('tien-sinh-inline').querySelector('img')!;
    expect(img.getAttribute('loading')).toBe('lazy');
    expect(img.getAttribute('width')).toBe('40');
    expect(img.getAttribute('height')).toBe('40');
    expect(img.getAttribute('sizes')).toBe('40px');
    expect(img.getAttribute('src')).toBe('/brand/tien-sinh-caution-160.webp');
    expect(img.getAttribute('srcset')).toBe(
      '/brand/tien-sinh-caution-160.webp 160w, /brand/tien-sinh-caution.webp 320w',
    );

    rerender(<TienSinhCompanion mode="inline" mood="explaining" size="md" />);
    img = screen.getByTestId('tien-sinh-inline').querySelector('img')!;
    expect(img.getAttribute('width')).toBe('56');
    expect(img.getAttribute('height')).toBe('56');

    rerender(<TienSinhCompanion mode="inline" mood="grand-auspicious" size="lg" />);
    img = screen.getByTestId('tien-sinh-inline').querySelector('img')!;
    expect(img.getAttribute('width')).toBe('76');
    expect(img.getAttribute('height')).toBe('76');
  });

  it('renders LandingPage hero <img> at exact 1152x864 (4:3) with srcSet and sizes', () => {
    render(
      <LandingPage
        profile={createBlankBirthProfile()}
        temporal={null}
        isLunarDivergentVnCn={false}
        hasCast={false}
        onUpdateProfile={vi.fn()}
        onSelectPreset={vi.fn()}
        onResetBlank={vi.fn()}
        onProceedStep2={vi.fn()}
        onSkipToStep3={vi.fn()}
        onOpenStudio={vi.fn()}
        onOpenAgents={vi.fn()}
      />,
    );

    const img = screen.getByTestId('hero-mountain-artwork').querySelector('img')!;
    expect(img.getAttribute('src')).toBe('/brand/hero-sanctuary-v5.webp');
    expect(img.getAttribute('width')).toBe('1152');
    expect(img.getAttribute('height')).toBe('864');
    expect(img.getAttribute('srcset')).toContain('/brand/hero-sanctuary-v5-480w.webp 480w');
    expect(img.getAttribute('srcset')).toContain('/brand/hero-sanctuary-v5-768w.webp 768w');
    expect(img.getAttribute('srcset')).toContain('/brand/hero-sanctuary-v5.webp 1152w');
    expect(img.getAttribute('sizes')).toBeTruthy();
  });

  it('supports Sơn Mài dark theme and gates backdropFilter OFF below 1024px in StoryInsightCardModal', () => {
    const bundle = createMockBundle('saigon-1968');
    const briefing = buildDailyPersonalBriefing(bundle, new Date('2026-12-09T03:00:00Z'));

    const sonMaiSvg = buildStoryInsightSvgMarkup({
      bundle,
      briefing,
      profileName: 'Nguyễn Minh',
      theme: 'son-mai',
    });
    expect(sonMaiSvg).toContain(ARCHIVAL_DARK_COLORS.bgCanvas);
    expect(sonMaiSvg).toContain(ARCHIVAL_DARK_COLORS.bgSurface);

    // Below 1024px -> backdropFilter must be 'none'
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation(() => ({
        matches: false,
        media: '(min-width: 1024px)',
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
      })),
    );

    const origCreateObjectUrl = URL.createObjectURL;
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: undefined });
    try {
      render(
        <StoryInsightCardModal
          isOpen={true}
          bundle={bundle}
          briefing={briefing}
          profileName="Nguyễn Minh"
          onClose={vi.fn()}
        />,
      );

      const modal = screen.getByTestId('story-card-modal') as HTMLElement;
      expect(modal.style.backdropFilter).toBe('none');

      const sonMaiBtn = screen.getByTestId('story-theme-son-mai');
      fireEvent.click(sonMaiBtn);
      expect(sonMaiBtn.getAttribute('aria-pressed')).toBe('true');

      const previewImg = screen.getByTestId('story-card-svg-preview') as HTMLImageElement;
      const decoded = decodeURIComponent(previewImg.getAttribute('src') ?? '');
      expect(decoded).toContain(ARCHIVAL_DARK_COLORS.bgCanvas);
    } finally {
      Object.defineProperty(URL, 'createObjectURL', {
        configurable: true,
        value: origCreateObjectUrl,
      });
    }
  });

  it('renders crisp inline Sơn Mài SVG SacredEmblems for Ngũ Hành, Bát Quái, 3 Trường Phái, and Vòng Thái Tuế', () => {
    const { container } = render(
      <div>
        <NguHanhEmblem label="Ngũ Hành" />
        <NguHanhElementEmblem element="Kim" />
        <NguHanhElementEmblem element="Mộc" />
        <NguHanhElementEmblem element="Thủy" />
        <NguHanhElementEmblem element="Hỏa" />
        <NguHanhElementEmblem element="Thổ" />
        <BatQuaiEmblem label="Bát Quái" />
        <TruongPhaiEmblem />
        <TruongPhaiEmblem school="nam-phai" />
        <TruongPhaiEmblem school="toan-thu" />
        <TruongPhaiEmblem school="bac-phai-phi-tinh" />
        <VongThaiTueEmblem label="Vòng Thái Tuế" />
        <SacredEmblem name="ngu-hanh" size={24} />
        <SacredEmblem name="bat-quai" size={24} />
        <SacredEmblem name="truong-phai" size={24} />
        <SacredEmblem name="vong-thai-tue" size={24} />
      </div>,
    );

    const svgs = container.querySelectorAll('svg');
    expect(svgs).toHaveLength(16);
    expect(screen.getByRole('img', { name: 'Ngũ Hành' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Bát Quái' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Vòng Thái Tuế' })).toBeTruthy();
  });
});
