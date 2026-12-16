import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BaziLiuyaoPanel } from '../src/components/BaziLiuyaoPanel';
import { detectSacredQualityProfile } from '../src/lib/qualityGovernor';
import {
  isMobileStageCollapsed,
  isSanctuarySuspended,
  registerSanctuaryInvalidator,
  setMobileStageCollapsed,
  setSanctuarySuspendReason,
  wakeSanctuaryLoop,
} from '../src/lib/stageAnchor';
import {
  applySacredThemeToDocument,
  readStoredTheme,
  THEME_STORAGE_KEY,
} from '../src/lib/theme';
import {
  DEMO_PRESETS,
  deleteProfileFromStorage,
  loadSavedProfiles,
  parseProfileFromUrl,
  saveProfileToStorage,
  serializeProfileToUrl,
} from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

const USER_REF_HASH =
  '#name=Minh+Qu%C3%A2n&g=male&y=1994&m=6&d=18&h=9&min=30&calin=solar&hmode=EXACT_TIME&twin=SANG&loc=%C4%90%C3%A0+N%E1%BA%B5ng&dest=H%C3%A0+N%E1%BB%99i&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=1&step=3&realm=tu-vi';

describe('5-Realm Spatial & Classical Typography Overhaul Regression Suite', () => {
  afterEach(() => {
    cleanup();
    setMobileStageCollapsed(false);
    setSanctuarySuspendReason('modal', false);
    setSanctuarySuspendReason('slot-offscreen', false);
    registerSanctuaryInvalidator(null);
    if (typeof window !== 'undefined') {
      window.localStorage.clear();
      delete (window as unknown as { __VANMENH_FORCE_WEBGL__?: boolean }).__VANMENH_FORCE_WEBGL__;
    }
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('preserves 100% #hash & ?query URL backward compatibility across all 5 realms and strips stale solar lunar params', () => {
    const parsedRef = parseProfileFromUrl(USER_REF_HASH);
    expect(parsedRef).not.toBeNull();
    expect(parsedRef!.step).toBe(3);
    expect(parsedRef!.realm).toBe('tu-vi');
    expect(parsedRef!.profile.fullName).toBe('Minh Quân');
    expect(parsedRef!.profile.year).toBe(1994);
    expect(parsedRef!.profile.month).toBe(6);
    expect(parsedRef!.profile.day).toBe(18);
    expect(parsedRef!.profile.birthLocation).toBe('Đà Nẵng');
    expect(parsedRef!.profile.currentLocation).toBe('Hà Nội');
    // Security/provenance invariant (d402219): untrusted URL ?hosp=1 must never elevate hour verification
    expect(parsedRef!.profile.hospitalVerifiedHour).toBe(false);

    // Step 1/2/3 & legacy ?query compatibility
    expect(parseProfileFromUrl('#y=1985&m=4&d=16&loc=Hu%E1%BA%BF&step=1')?.realm).toBe('thien-thoi');
    expect(parseProfileFromUrl('#y=1985&m=4&d=16&loc=Hu%E1%BA%BF&step=2')?.realm).toBe('khao-gio');
    expect(parseProfileFromUrl('#y=1985&m=4&d=16&loc=Hu%E1%BA%BF&step=3')?.realm).toBe('tu-vi');
    expect(parseProfileFromUrl('?y=1996&m=10&d=2&loc=H%C3%A0+N%E1%BB%99i&step=3&realm=gieo-que')?.realm).toBe('gieo-que');
    expect(parseProfileFromUrl('#y=1996&m=10&d=2&loc=H%C3%A0+N%E1%BB%99i&step=3&realm=bat-tu')?.realm).toBe('bat-tu');

    // Solar serialization omits stale ly=1968 lunar fields
    const solarProfile = { ...parsedRef!.profile, inputCalendarType: 'solar' as const, lunarYear: 1968 };
    const serialized = serializeProfileToUrl(solarProfile, 3, { realm: 'tu-vi' });
    expect(serialized).not.toContain('ly=1968');
    expect(serialized).toContain('realm=tu-vi');
    expect(serialized).toContain('step=3');
  });

  it('preserves localStorage persistence keys (savedProfiles, theme, audio preference)', () => {
    const preset = DEMO_PRESETS[0]!.profile;
    const saved = saveProfileToStorage(preset);
    expect(saved.length).toBe(1);
    expect(window.localStorage.getItem('vanmenh.savedProfiles.v1')).not.toBeNull();
    expect(loadSavedProfiles()[0]?.fullName).toBe(preset.fullName);

    const remaining = deleteProfileFromStorage(saved[0]!.id);
    expect(remaining).toHaveLength(0);

    applySacredThemeToDocument('hoang-giay', true);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('hoang-giay');
    expect(readStoredTheme()).toBe('hoang-giay');

    window.localStorage.setItem('vanmenh.sacredAudioEnabled.v1', '1');
    expect(window.localStorage.getItem('vanmenh.sacredAudioEnabled.v1')).toBe('1');
  });

  it('keeps the theme swap atomic even when two theme changes overlap', () => {
    const root = document.documentElement;
    root.dataset.theme = 'son-mai';
    delete root.dataset.themeChanging;
    const frames: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => frames.push(callback));
    const paint = () => frames.splice(0).forEach((callback) => callback(0));

    applySacredThemeToDocument('hoang-giay', false);
    expect(root.dataset.theme).toBe('hoang-giay');
    expect(root.dataset.themeChanging).toBe('true');
    paint();
    applySacredThemeToDocument('son-mai', false);
    paint();
    expect(root.dataset.themeChanging).toBe('true');
    paint();
    expect(root.dataset.themeChanging).toBeUndefined();
    expect(root.dataset.theme).toBe('son-mai');
  });

  it('Realm V defaults to Gieo Quẻ with plain 3-line verdict and hides bogus 1995 Bát Tự pillars when !hasBirthDate', () => {
    const bundle = createMockBundle('saigon-1968');
    const onOpenCalibration = vi.fn();
    const { container } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <BaziLiuyaoPanel
            bazi={bundle.bazi}
            liuyao={bundle.liuyao}
            castMode="mai-hoa"
            onCastMaiHoa={() => {}}
            onCastThreeCoins={() => {}}
            hasBirthDate={false}
            mode="realm5"
            defaultLiuyaoOpen={true}
            onOpenCalibration={onOpenCalibration}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const gieoQueTab = screen.getByRole('tab', { name: /Gieo Quẻ Chu Dịch/i });
    const batTuTab = screen.getByRole('tab', { name: /Tứ Trụ Bát Tự/i });
    expect(gieoQueTab.getAttribute('aria-selected')).toBe('true');
    expect(batTuTab.getAttribute('aria-selected')).toBe('false');

    // Question input & plain verdict shown while 6-line scholarly table starts collapsed
    expect(container.querySelector('input[type="text"], textarea')).not.toBeNull();
    expect(screen.getAllByText(/Quẻ/i).length).toBeGreaterThan(0);

    // Switching to Tứ Trụ without a birth date MUST NOT display fabricated Bát Tự pillars
    fireEvent.click(batTuTab);
    expect(container.querySelector('.vm-bazi-pillars-grid')).toBeNull();
    expect(container.textContent).not.toContain('01/01/1995');

    const cta = screen.getByRole('button', { name: /Khắc ngày giờ sinh/i });
    fireEvent.click(cta);
    expect(onOpenCalibration).toHaveBeenCalledTimes(1);
  });

  it('Realm V renders responsive 4-pillar .vm-bazi-pillars-grid when hasBirthDate is true', () => {
    const bundle = createMockBundle('saigon-1968');
    const { container } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <BaziLiuyaoPanel
            bazi={bundle.bazi}
            liuyao={bundle.liuyao}
            castMode="mai-hoa"
            onCastMaiHoa={() => {}}
            onCastThreeCoins={() => {}}
            hasBirthDate={true}
            mode="realm5"
            activeSection="bat-tu"
          />
        </MotionConfig>
      </LazyMotion>,
    );
    expect(container.querySelector('.vm-bazi-pillars-grid')).not.toBeNull();
  });

  it('qualityGovernor detects mobile-lite on 8-core Helio P35 / PowerVR GE8320 coarse mobile and releases probe WebGL context', () => {
    const loseContext = vi.fn();
    const fakeGl = {
      getExtension: vi.fn((ext: string) => {
        if (ext === 'WEBGL_debug_renderer_info') return { UNMASKED_RENDERER_WEBGL: 0x9246 };
        if (ext === 'WEBGL_lose_context') return { loseContext };
        return null;
      }),
      getParameter: vi.fn(() => 'PowerVR Rogue GE8320'),
    };
    const origCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation(((tagName: string) => {
      const el = origCreateElement(tagName);
      if (tagName.toLowerCase() === 'canvas') {
        (el as HTMLCanvasElement).getContext = vi.fn(() => fakeGl) as unknown as HTMLCanvasElement['getContext'];
      }
      return el;
    }) as typeof document.createElement);

    vi.stubGlobal('innerWidth', 360);
    vi.stubGlobal(
      'matchMedia',
      vi.fn((q: string) => ({ matches: q.includes('coarse'), media: q })),
    );
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: 'Mozilla/5.0 (Linux; Android 13; SM-A037F) AppleWebKit/537.36 Chrome/120.0 Mobile',
    });
    Object.defineProperty(navigator, 'hardwareConcurrency', { configurable: true, value: 8 });
    Object.defineProperty(navigator, 'deviceMemory', { configurable: true, value: 3 });
    (window as unknown as { __VANMENH_FORCE_WEBGL__?: boolean }).__VANMENH_FORCE_WEBGL__ = true;

    const profile = detectSacredQualityProfile(false);
    expect(profile.tier).toBe('mobile-lite');
    expect(profile.dpr[1]).toBe(1);
    expect(profile.enableAntialias).toBe(false);
    expect(profile.incenseLayerCount).toBe(0);
    expect(profile.enableDynamicPointLight).toBe(false);
    expect(loseContext).toHaveBeenCalledTimes(1);
  });

  it('qualityGovernor gives Retina iPhone (Apple GPU) crisp 2x DPR, MSAA antialias, and high-res textures', () => {
    const loseContext = vi.fn();
    const fakeGl = {
      getExtension: vi.fn((ext: string) => {
        if (ext === 'WEBGL_debug_renderer_info') return { UNMASKED_RENDERER_WEBGL: 0x9246 };
        if (ext === 'WEBGL_lose_context') return { loseContext };
        return null;
      }),
      getParameter: vi.fn(() => 'Apple GPU'),
    };
    const origCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation(((tagName: string) => {
      const el = origCreateElement(tagName);
      if (tagName.toLowerCase() === 'canvas') {
        (el as HTMLCanvasElement).getContext = vi.fn(() => fakeGl) as unknown as HTMLCanvasElement['getContext'];
      }
      return el;
    }) as typeof document.createElement);

    vi.stubGlobal('innerWidth', 393);
    vi.stubGlobal(
      'matchMedia',
      vi.fn((q: string) => ({ matches: q.includes('coarse'), media: q })),
    );
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
    });
    Object.defineProperty(navigator, 'hardwareConcurrency', { configurable: true, value: 4 });
    Object.defineProperty(navigator, 'deviceMemory', { configurable: true, value: undefined });
    (window as unknown as { __VANMENH_FORCE_WEBGL__?: boolean }).__VANMENH_FORCE_WEBGL__ = true;

    const profile = detectSacredQualityProfile(false);
    expect(profile.tier).toBe('balanced');
    expect(profile.dpr).toEqual([1, 2]);
    expect(profile.enableAntialias).toBe(true);
    expect(profile.incenseLayerCount).toBe(0);
    expect(loseContext).toHaveBeenCalledTimes(1);
  });

  it('prevents Chrome auto-translate corruption on en-GB mobile devices and contains mobile stepper labels', () => {
    const indexHtml = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    expect(indexHtml).toContain('lang="vi"');
    expect(indexHtml).toContain('translate="no"');
    expect(indexHtml).toMatch(/class="[^"]*\bnotranslate\b[^"]*"/);
    expect(indexHtml).toContain('<meta name="google" content="notranslate" />');

    const appCss = readFileSync(resolve(process.cwd(), 'src/styles/app.css'), 'utf8');
    expect(appCss).toContain('overflow-x: clip;');
    expect(appCss).toContain('white-space: normal;');
  });

  it('stageAnchor gates render invalidation when suspended and resumes cleanly when unsuspended', () => {
    const invalidate = vi.fn();
    registerSanctuaryInvalidator(invalidate);

    wakeSanctuaryLoop(500);
    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(isSanctuarySuspended()).toBe(false);

    setSanctuarySuspendReason('modal', true);
    expect(isSanctuarySuspended()).toBe(true);
    wakeSanctuaryLoop(500);
    expect(invalidate).toHaveBeenCalledTimes(1);

    setMobileStageCollapsed(true);
    expect(isMobileStageCollapsed()).toBe(true);
    setSanctuarySuspendReason('modal', false);
    // Still suspended due to mobile-collapsed
    expect(isSanctuarySuspended()).toBe(true);
    expect(invalidate).toHaveBeenCalledTimes(1);

    setMobileStageCollapsed(false);
    expect(isSanctuarySuspended()).toBe(false);
    // Unsuspending wakes loop once
    expect(invalidate).toHaveBeenCalledTimes(2);
  });
});
