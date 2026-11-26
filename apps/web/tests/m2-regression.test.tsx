import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Step1Calibration } from '../src/components/Step1Calibration';
import { ThienThoiThresholdOverlay } from '../src/components/ThienThoiThresholdOverlay';
import { createFallbackThienThoi } from '../src/lib/qualityGovernor';
import { createBlankBirthProfile, DEMO_PRESETS } from '../src/lib/urlState';
import { Fallback2DSanctuaryPlate } from '../src/three/SacredSanctuaryCanvas';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('Milestone M2 Regression Suite (R2 Mobile/3D UX + 3 M1 Cleanups)', () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('M1-C1: returning-user pageshow before any gesture does not instantiate a suspended AudioContext', async () => {
    vi.resetModules();
    window.localStorage.setItem('vanmenh.sacredAudioEnabled.v1', '1');

    const ctorSpy = vi.fn();
    vi.stubGlobal('AudioContext', function MockAudioContext() {
      ctorSpy();
      return {
        state: 'suspended',
        currentTime: 0,
        destination: {},
        resume: vi.fn().mockResolvedValue(undefined),
        suspend: vi.fn().mockResolvedValue(undefined),
        onstatechange: null,
        createDynamicsCompressor: () => ({
          connect: vi.fn(),
          disconnect: vi.fn(),
          threshold: { value: 0 },
          knee: { value: 0 },
          ratio: { value: 0 },
          attack: { value: 0 },
          release: { value: 0 },
        }),
        createGain: () => ({
          connect: vi.fn(),
          disconnect: vi.fn(),
          gain: {
            value: 0,
            setValueAtTime: vi.fn(),
            linearRampToValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
            setTargetAtTime: vi.fn(),
            cancelScheduledValues: vi.fn(),
          },
        }),
        createBiquadFilter: () => ({
          connect: vi.fn(),
          disconnect: vi.fn(),
          type: 'lowpass',
          frequency: { value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        }),
        createOscillator: () => ({
          connect: vi.fn(),
          disconnect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
          type: 'sine',
          frequency: { value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
          onended: null,
        }),
        createDelay: () => ({
          connect: vi.fn(),
          disconnect: vi.fn(),
          delayTime: { value: 0 },
        }),
      };
    });

    const { sacredAudio: freshAudio } = await import('../src/lib/sacredAudio');
    expect(freshAudio.isEnabled()).toBe(true);

    // Dispatch initial pageshow before any user gesture
    window.dispatchEvent(new Event('pageshow'));
    expect(ctorSpy).toHaveBeenCalledTimes(0);

    // Subsequent user gesture (click) unlocks AudioContext cleanly
    window.dispatchEvent(new Event('click'));
    expect(ctorSpy).toHaveBeenCalledTimes(1);

    freshAudio.setEnabled(false);
  });

  it('M1-C2: changing #vm-gender on blank profile does not set id="custom", while filled profile does', () => {
    const onUpdateBlank = vi.fn();
    const blank = createBlankBirthProfile();
    const bundle = createMockBundle('saigon-1968');

    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <Step1Calibration
            profile={blank}
            temporal={null}
            isLunarDivergentVnCn={false}
            onUpdateProfile={onUpdateBlank}
            onSelectPreset={() => {}}
            onProceedStep2={() => {}}
            onSkipToStep3={() => {}}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const genderSelect = document.getElementById('vm-gender') as HTMLSelectElement;
    fireEvent.change(genderSelect, { target: { value: 'female' } });
    expect(onUpdateBlank).toHaveBeenCalledWith({ gender: 'female' });
    expect(onUpdateBlank.mock.calls[0]![0]).not.toHaveProperty('id');

    cleanup();
    const onUpdateFilled = vi.fn();
    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <Step1Calibration
            profile={{ ...DEMO_PRESETS[0]!.profile, hasBirthDate: true, hasBirthTime: true }}
            temporal={bundle.temporal}
            isLunarDivergentVnCn={false}
            onUpdateProfile={onUpdateFilled}
            onSelectPreset={() => {}}
            onProceedStep2={() => {}}
            onSkipToStep3={() => {}}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    fireEvent.change(document.getElementById('vm-gender') as HTMLSelectElement, {
      target: { value: 'female' },
    });
    expect(onUpdateFilled).toHaveBeenCalledWith({ gender: 'female', id: 'custom' });
  });

  it('M1-C3: serve-e2e.mjs includes .wav MIME type and media-src CSP parity with vercel.json', () => {
    const serveSrc = readFileSync(resolve(process.cwd(), 'scripts/serve-e2e.mjs'), 'utf8');
    expect(serveSrc).toContain("'.wav': 'audio/wav'");
    expect(serveSrc).toContain("media-src 'self' data: blob:;");
  });

  it('R2.1 & R2.2: Landing preserves card content + 2D hoang-giay wash; Step 1 uses .vm-date-grid, .vm-certainty-tabs, and exact unknown-hour label', () => {
    const thienThoi = createFallbackThienThoi(new Date('2026-11-26T02:30:00Z'));
    const { container: landingContainer } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <ThienThoiThresholdOverlay
            thienThoi={thienThoi}
            hasActiveProfile={false}
            activeProfileName=""
            onOpenCalibration={() => {}}
            onResumeReading={() => {}}
            onOpenQuickDivination={() => {}}
            onSelectPreset={() => {}}
          />
        </MotionConfig>
      </LazyMotion>,
    );
    expect(landingContainer.querySelector('.vm-threshold-spacer')).not.toBeNull();
    expect(landingContainer.querySelector('.vm-stage-slot')).not.toBeNull();
    expect(screen.getByLabelText('Lịch Thiên Thời đương lệnh')).toBeTruthy();
    expect(screen.getByText(/Tiết khí:/i)).toBeTruthy();
    expect(screen.getByText('Tịnh Tâm Quán Mệnh')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Khai Mở Mệnh Bàn' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Gieo Quẻ Hỏi Việc Ngay' })).toBeTruthy();

    const { container: fbContainer } = render(
      <Fallback2DSanctuaryPlate
        activeRealm="thien-thoi"
        theme="hoang-giay"
        isReadingFocused={false}
        selectedBranch={5}
        maskBranches={false}
        onSelectBranch={() => {}}
      />,
    );
    const fbRoot = fbContainer.querySelector('[data-testid="sacred-sanctuary-fallback-2d"]')!;
    expect(fbRoot.querySelector('svg')).not.toBeNull();
    // Includes bottom parchment wash overlay for hoang-giay contrast
    expect(fbRoot.children.length).toBeGreaterThanOrEqual(2);

    cleanup();
    const bundle = createMockBundle('saigon-1968');
    const { container: step1Container } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <Step1Calibration
            profile={{ ...createBlankBirthProfile() }}
            temporal={bundle.temporal}
            isLunarDivergentVnCn={false}
            onUpdateProfile={() => {}}
            onSelectPreset={() => {}}
            onProceedStep2={() => {}}
            onSkipToStep3={() => {}}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    expect(step1Container.querySelector('.vm-date-grid')).not.toBeNull();
    expect(step1Container.querySelector('.vm-certainty-tabs')).not.toBeNull();
    expect((document.getElementById('vm-year') as HTMLInputElement).placeholder).toBe('VD: 2006');
    expect(screen.getByRole('button', { name: 'Hoàn toàn không nhớ giờ sinh' })).toBeTruthy();

    // Confirm theme.css has non-zero top opacity in hoang-giay --altar-mist and .vm-date-grid rules
    const themeCss = readFileSync(resolve(process.cwd(), 'src/styles/theme.css'), 'utf8');
    expect(themeCss).toContain('rgba(246, 238, 219, 0.88)');
    expect(themeCss).toContain('.vm-date-grid');
    expect(themeCss).toContain('.vm-certainty-tabs');
  });

  it('Bug 2 regression: returning-user pointerup -> click on audio toggle unlocks and stays playing until second click', async () => {
    vi.resetModules();
    window.localStorage.setItem('vanmenh.sacredAudioEnabled.v1', '1');

    let ctxState: AudioContextState = 'suspended';
    vi.stubGlobal('AudioContext', function MockAudioContext() {
      ctxState = 'running';
      return {
        get state() {
          return ctxState;
        },
        currentTime: 0,
        destination: {},
        resume: vi.fn().mockImplementation(async () => {
          ctxState = 'running';
        }),
        suspend: vi.fn().mockImplementation(async () => {
          ctxState = 'suspended';
        }),
        onstatechange: null,
        createDynamicsCompressor: () => ({
          connect: vi.fn(),
          disconnect: vi.fn(),
          threshold: { value: 0 },
          knee: { value: 0 },
          ratio: { value: 0 },
          attack: { value: 0 },
          release: { value: 0 },
        }),
        createGain: () => ({
          connect: vi.fn(),
          disconnect: vi.fn(),
          gain: {
            value: 0,
            setValueAtTime: vi.fn(),
            linearRampToValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
            setTargetAtTime: vi.fn(),
            cancelScheduledValues: vi.fn(),
          },
        }),
        createBiquadFilter: () => ({
          connect: vi.fn(),
          disconnect: vi.fn(),
          type: 'lowpass',
          frequency: { value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        }),
        createOscillator: () => ({
          connect: vi.fn(),
          disconnect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
          type: 'sine',
          frequency: { value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
          onended: null,
        }),
        createDelay: () => ({
          connect: vi.fn(),
          disconnect: vi.fn(),
          delayTime: { value: 0 },
        }),
      };
    });

    const { sacredAudio: freshAudio } = await import('../src/lib/sacredAudio');
    expect(freshAudio.isEnabled()).toBe(true);
    expect(freshAudio.isPlaying()).toBe(false);

    render(
      <button
        type="button"
        data-sacred-audio-toggle="true"
        aria-label="Nhạc nền & Âm thanh tĩnh thất"
        onClick={() => {
          freshAudio.toggle();
        }}
      >
        Âm thanh
      </button>,
    );

    const btn = screen.getByRole('button', { name: 'Nhạc nền & Âm thanh tĩnh thất' });
    // Real browser sequence on button: pointerup bubbles to window before click runs React onClick
    fireEvent.pointerUp(btn);
    fireEvent.click(btn);
    expect(freshAudio.isEnabled()).toBe(true);
    expect(freshAudio.isPlaying()).toBe(true);
    expect(window.localStorage.getItem('vanmenh.sacredAudioEnabled.v1')).toBe('1');

    // Second click mutes & disables audio
    fireEvent.pointerUp(btn);
    fireEvent.click(btn);
    expect(freshAudio.isEnabled()).toBe(false);
    expect(freshAudio.isPlaying()).toBe(false);
    expect(window.localStorage.getItem('vanmenh.sacredAudioEnabled.v1')).toBe('0');

    // Also verify same-turn window pointerup -> toggle() fallback (even without button target)
    freshAudio.setEnabled(false);
    vi.resetModules();
    window.localStorage.setItem('vanmenh.sacredAudioEnabled.v1', '1');
    const { sacredAudio: freshAudio2 } = await import('../src/lib/sacredAudio');
    window.dispatchEvent(new Event('pointerup'));
    expect(freshAudio2.toggle()).toBe(true);
    expect(freshAudio2.isEnabled()).toBe(true);
    expect(window.localStorage.getItem('vanmenh.sacredAudioEnabled.v1')).toBe('1');
    // Subsequent toggle after gesture turn mutes cleanly
    await new Promise((r) => setTimeout(r, 150));
    expect(freshAudio2.toggle()).toBe(false);
    expect(window.localStorage.getItem('vanmenh.sacredAudioEnabled.v1')).toBe('0');
  });

  it('Minor Step1Calibration: certainty tabs, time window chips, and locations do not set id="custom" on blank profile', () => {
    const onUpdateBlank = vi.fn();
    const blank = createBlankBirthProfile();

    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <Step1Calibration
            profile={blank}
            temporal={null}
            isLunarDivergentVnCn={false}
            onUpdateProfile={onUpdateBlank}
            onSelectPreset={() => {}}
            onProceedStep2={() => {}}
            onSkipToStep3={() => {}}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Khoảng buổi' }));
    fireEvent.click(screen.getByRole('button', { name: 'Hoàn toàn không nhớ giờ sinh' }));
    fireEvent.change(screen.getByPlaceholderText('Ví dụ: Hà Nội, Sài Gòn, Đà Nẵng...'), {
      target: { value: 'Đà Nẵng' },
    });

    expect(onUpdateBlank).toHaveBeenCalled();
    for (const [patch] of onUpdateBlank.mock.calls) {
      expect(patch).not.toHaveProperty('id');
    }
  });

  it('Bug 1 regression: SacredSanctuaryCanvas renders RealmRelics3D when rectification is null (quick divination)', () => {
    const canvasSrc = readFileSync(resolve(process.cwd(), 'src/three/SacredSanctuaryCanvas.tsx'), 'utf8');
    expect(canvasSrc).toContain('{bazi && liuyao && (');
    expect(canvasSrc).not.toContain('{bazi && liuyao && rectification && (');
  });
});
