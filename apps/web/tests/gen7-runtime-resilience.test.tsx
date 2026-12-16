/** @vitest-environment jsdom */
import { useRef } from 'react';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LiuyaoCoinRitual3D } from '../src/components/LiuyaoCoinRitual3D';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { PlainReadingView } from '../src/components/plain-reading';
import {
  renderSvgMarkupToPngBlob,
  RetinaPosterModal,
} from '../src/components/RetinaPosterModal';
import { SavedProfilesModal } from '../src/components/SavedProfilesModal';
import type { Destination } from '../src/east/studioDestination';
import { useEastBundleAndSync } from '../src/east/useEastBundleAndSync';
import { useEastRectification } from '../src/east/useEastRectification';
import { fetchChartBundle, toBirthInputPayload } from '../src/lib/apiClient';
import { sacredAudio } from '../src/lib/sacredAudio';
import { DEFAULT_SACRED_AUDIO_PREFS, SACRED_AUDIO_PREFS_KEY } from '../src/lib/sacredAudioPrefs';
import {
  createBlankBirthProfile,
  DEMO_PRESETS,
  loadSavedProfiles,
  normalizeBirthProfile,
  serializeProfileToUrl,
  type BirthProfileState,
} from '../src/lib/urlState';
import { useDialogA11y } from '../src/lib/useDialogA11y';
import { ChunkedSpeechPlayer, type VoiceAvailabilityStatus } from '../src/lib/voiceTts';
import type { WebRectificationViewModel } from '../src/types/viewModels';
import { createMockBundle, createMockRectification } from './fixtures/mockBundle';

vi.mock('../src/lib/posterFontCss', () => ({
  getEmbeddedPosterFontCss: () => '',
}));

vi.mock('../src/lib/loadClassicalCjkFont', () => ({
  ensureClassicalCjkFont: () => Promise.resolve(),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function createActiveProfile(overrides: Partial<BirthProfileState> = {}): BirthProfileState {
  return {
    ...DEMO_PRESETS[0]!.profile,
    id: 'gen7-active',
    fullName: 'Nguyễn Minh Khôi',
    hasBirthDate: true,
    hasBirthTime: true,
    hourOrigin: 'entered',
    ...overrides,
  };
}

class MockSpeechSynthesisUtterance {
  public text: string;
  public lang = '';
  public rate = 1;
  public pitch = 1;
  public voice: SpeechSynthesisVoice | null = null;
  public onend: ((ev: Event) => void) | null = null;
  public onerror: ((ev: { error?: string }) => void) | null = null;

  constructor(text: string) {
    this.text = text;
  }
}

function makeMockSynth(
  initialVoices: Partial<SpeechSynthesisVoice>[],
  options?: { speakThrows?: boolean },
) {
  const currentVoices = initialVoices as SpeechSynthesisVoice[];
  const utterances: MockSpeechSynthesisUtterance[] = [];
  const listeners = new Map<string, Set<EventListener>>();

  const synth = {
    speaking: false,
    paused: false,
    speak: vi.fn((u: MockSpeechSynthesisUtterance) => {
      if (options?.speakThrows) {
        throw new Error('SpeechSynthesis.speak blocked');
      }
      synth.speaking = true;
      synth.paused = false;
      utterances.push(u);
    }),
    cancel: vi.fn(() => {
      synth.speaking = false;
      synth.paused = false;
    }),
    pause: vi.fn(() => {
      synth.paused = true;
    }),
    resume: vi.fn(() => {
      synth.paused = false;
    }),
    getVoices: vi.fn(() => currentVoices),
    addEventListener: vi.fn((type: string, cb: EventListener) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(cb);
    }),
    removeEventListener: vi.fn((type: string, cb: EventListener) => {
      listeners.get(type)?.delete(cb);
    }),
  };

  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    writable: true,
    value: synth,
  });
  vi.stubGlobal('SpeechSynthesisUtterance', MockSpeechSynthesisUtterance);

  return { synth, utterances, listeners };
}

function createMockAudioContext(initialState: AudioContextState = 'running') {
  let state: AudioContextState = initialState;
  const oscillators: Array<{ stop: ReturnType<typeof vi.fn>; start: ReturnType<typeof vi.fn> }> = [];
  const suspend = vi.fn(async () => {
    state = 'suspended';
  });
  const resume = vi.fn(async () => {
    state = 'running';
  });

  const ctx = {
    get state() {
      return state;
    },
    set state(next: AudioContextState) {
      state = next;
    },
    currentTime: 1.0,
    destination: {},
    suspend,
    resume,
    createOscillator: vi.fn(() => {
      const osc = {
        type: 'sine',
        frequency: {
          setValueAtTime: vi.fn(),
          exponentialRampToValueAtTime: vi.fn(),
        },
        connect: vi.fn(),
        start: vi.fn(),
        stop: vi.fn(),
      };
      oscillators.push(osc);
      return osc;
    }),
    createGain: vi.fn(() => ({
      gain: {
        value: 0,
        setValueAtTime: vi.fn(),
        setTargetAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
        cancelScheduledValues: vi.fn(),
      },
      connect: vi.fn(),
    })),
    createBiquadFilter: vi.fn(() => ({
      type: 'lowpass',
      frequency: { setValueAtTime: vi.fn(), value: 1000 },
      Q: { value: 1 },
      connect: vi.fn(),
    })),
  };

  return { ctx, oscillators, suspend, resume, setState: (next: AudioContextState) => { state = next; } };
}

describe('Gen-7 Frontend Runtime & Memory-Safety Resilience Suite (Mission B 1–9)', () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
      Object.defineProperty(this, 'paused', { configurable: true, writable: true, value: true });
    });
  });

  afterEach(() => {
    cleanup();
    sacredAudio.stopCharge();
    sacredAudio.setEnabled(false);
    sacredAudio.setDucked(false);
    sacredAudio.setScene('sanctuary');
    sacredAudio.updatePrefs({ ...DEFAULT_SACRED_AUDIO_PREFS });
    window.localStorage.clear();
    window.localStorage.removeItem(SACRED_AUDIO_PREFS_KEY);
    window.history.replaceState(null, '', '/');
    document.body.style.overflow = '';
    delete window.turnstile;
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // =========================================================================
  // 1. P0 normalizeBirthProfile & loadSavedProfiles & toBirthInputPayload
  // =========================================================================
  describe('1. P0 normalizeBirthProfile, loadSavedProfiles & toBirthInputPayload hardening', () => {
    it('immediately returns a blank profile for arrays, null, undefined, primitives, and non-plain objects', () => {
      const blank = createBlankBirthProfile();
      class CustomObj {
        year = 1995;
      }

      const invalidInputs: unknown[] = [
        null,
        undefined,
        [],
        [{ year: 1990 }],
        '1990-01-01',
        12345,
        true,
        false,
        new Date('1995-05-14'),
        new Map([['year', 1995]]),
        new Set([1995]),
        /1995/,
        new CustomObj(),
      ];

      for (const bad of invalidInputs) {
        const normalized = normalizeBirthProfile(bad);
        expect(normalized).toEqual(blank);
        expect(normalized.hasBirthDate).toBe(false);
        expect(normalized.hasBirthTime).toBe(false);
        expect(() => toBirthInputPayload(normalized)).not.toThrow();
      }
    });

    it('strictly coerces wrong primitive types, out-of-range numbers, invalid enums, and missing keys without crashing toBirthInputPayload()', () => {
      const hostile: Record<string, unknown> = {
        id: 99999,
        fullName: 12345,
        gender: 'alien',
        year: 'NaN',
        month: 'invalid',
        day: Infinity,
        hour: {},
        minute: [],
        inputCalendarType: 'julian',
        lunarYear: -999,
        lunarMonth: 99,
        lunarDay: 0,
        lunarIsLeapMonth: 'true',
        hourCertaintyMode: 'APPROXIMATE',
        birthTimeWindow: 'MIDNIGHT',
        birthLocation: 123,
        currentLocation: { city: 'Hà Nội' },
        calendarMode: 'UTC+99',
        leapMonthPolicy: 'delete',
        lateZiPolicy: 'yesterday',
        timeMode: 'sidereal',
        activeSilo: 'secret-silo',
        targetYear: 'not-a-year',
        hospitalVerifiedHour: true,
        lockedShichenBranch: 4,
        careerCategory: ['tech'],
        hasBirthDate: 'yes',
        hasBirthTime: 'true',
        hourOrigin: 'injected',
      };

      const normalized = normalizeBirthProfile(hostile);
      expect(Number.isInteger(normalized.year)).toBe(true);
      expect(normalized.year).toBeGreaterThanOrEqual(1900);
      expect(normalized.year).toBeLessThanOrEqual(2100);
      expect(normalized.month).toBeGreaterThanOrEqual(1);
      expect(normalized.month).toBeLessThanOrEqual(12);
      expect(normalized.day).toBeGreaterThanOrEqual(1);
      expect(normalized.day).toBeLessThanOrEqual(31);
      expect(normalized.hour).toBe(12);
      expect(normalized.minute).toBe(0);
      expect(normalized.gender).toBe('male');
      expect(normalized.inputCalendarType).toBe('solar');
      expect(normalized.lunarMonth).toBe(12);
      expect(normalized.lunarDay).toBe(1);
      expect(normalized.lunarIsLeapMonth).toBe(false);
      expect(normalized.hourCertaintyMode).toBe('UNKNOWN');
      expect(normalized.birthTimeWindow).toBe('SANG');
      expect(normalized.birthLocation).toBe('');
      expect(normalized.currentLocation).toBe('');
      expect(normalized.fullName).toBe('');
      expect(normalized.calendarMode).toBe('VN_HISTORICAL');
      expect(normalized.leapMonthPolicy).toBe('keep');
      expect(normalized.lateZiPolicy).toBe('next-day');
      expect(normalized.timeMode).toBe('civil');
      expect(normalized.activeSilo).toBe('nam-phai');
      expect(normalized.hospitalVerifiedHour).toBe(false);
      // Provenance-gated: invalid/legacy hourOrigin cannot lock a branch
      expect(normalized.lockedShichenBranch).toBeNull();
      expect(normalized.hasBirthTime).toBe(false);
      expect(normalized.hourOrigin).toBe('legacy');

      const payload = toBirthInputPayload(normalized);
      expect(Number.isFinite(payload.year)).toBe(true);
      expect(typeof payload.birthLocation).toBe('string');
      expect(payload.gender).toBe('male');

      // Missing keys ({}) produces a clean profile with valid bounds
      const fromEmpty = normalizeBirthProfile({});
      expect(fromEmpty.hasBirthTime).toBe(false);
      expect(fromEmpty.hourCertaintyMode).toBe('UNKNOWN');
      expect(() => toBirthInputPayload(fromEmpty)).not.toThrow();

      // Out-of-range calendar clamping (Feb non-leap vs leap year) + control-char stripping
      const clampedNonLeap = normalizeBirthProfile({
        year: 2023,
        month: 2,
        day: 31,
        hour: 25,
        minute: -5,
        fullName: 'An\u0000\u0007 Bình',
        birthLocation: 'Hà Nội\u001F',
        hourCertaintyMode: 'EXACT_TIME',
        hasBirthTime: true,
        hourOrigin: 'entered',
        lockedShichenBranch: 12,
      });
      expect(clampedNonLeap.day).toBe(28);
      expect(clampedNonLeap.fullName).toBe('An Bình');
      expect(clampedNonLeap.birthLocation).toBe('Hà Nội');
      expect(clampedNonLeap.lockedShichenBranch).toBeNull();
      expect(clampedNonLeap.hasBirthTime).toBe(false);

      const clampedLeap = normalizeBirthProfile({
        year: 2024,
        month: 2,
        day: 31,
        hour: 9,
        minute: 45,
        hourOrigin: 'manual',
        lockedShichenBranch: 5,
      });
      expect(clampedLeap.day).toBe(29);
      expect(clampedLeap.hasBirthTime).toBe(true);
      expect(clampedLeap.lockedShichenBranch).toBe(5);
    });

    it('round-trips valid profiles cleanly and isolates crafted localStorage entries for SavedProfilesModal', () => {
      const valid: BirthProfileState = {
        ...DEMO_PRESETS[0]!.profile,
        id: 'roundtrip-1',
        fullName: 'Trần Gia Bảo',
        gender: 'female',
        year: 1995,
        month: 5,
        day: 14,
        hour: 9,
        minute: 30,
        inputCalendarType: 'lunar',
        lunarYear: 1995,
        lunarMonth: 4,
        lunarDay: 15,
        lunarIsLeapMonth: true,
        hourCertaintyMode: 'EXACT_TIME',
        birthTimeWindow: 'SANG',
        birthLocation: 'Hà Nội',
        currentLocation: 'Đà Nẵng',
        calendarMode: 'VN_UTC7',
        leapMonthPolicy: 'split-15',
        lateZiPolicy: 'current-day',
        timeMode: 'true-solar',
        activeSilo: 'bac-phai-phi-tinh',
        targetYear: 2027,
        hospitalVerifiedHour: false,
        lockedShichenBranch: 5,
        careerCategory: 'Kỹ thuật',
        hasBirthDate: true,
        hasBirthTime: true,
        hourOrigin: 'entered',
      };

      const roundTripped = normalizeBirthProfile(valid);
      expect(roundTripped).toEqual(valid);
      expect(toBirthInputPayload(roundTripped)).toMatchObject({
        year: 1995,
        month: 5,
        day: 14,
        hour: 9,
        minute: 30,
        gender: 'female',
        birthLocation: 'Hà Nội',
        activeSilo: 'bac-phai-phi-tinh',
      });

      // Poison localStorage with arrays, primitives, null, and malformed profile records
      window.localStorage.setItem(
        'vanmenh.savedProfiles.v1',
        JSON.stringify([
          null,
          [],
          'corrupted',
          42,
          { id: 'poison-1', year: 'NaN', hour: {}, birthLocation: 123, fullName: 'Hồ Sơ Lỗi' },
          valid,
        ]),
      );

      const loaded = loadSavedProfiles();
      expect(loaded).toHaveLength(2);
      expect(loaded[0]!.id).toBe('poison-1');
      expect(loaded[0]!.birthLocation).toBe('');
      expect(loaded[1]!.id).toBe('roundtrip-1');
      for (const p of loaded) {
        expect(() => toBirthInputPayload(p)).not.toThrow();
      }

      // SavedProfilesModal renders corrupted-then-normalized profiles without crashing
      render(
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <SavedProfilesModal
              isOpen={true}
              savedProfiles={loaded}
              currentProfile={valid}
              onSaveCurrent={vi.fn()}
              onLoadProfile={vi.fn()}
              onDeleteProfile={vi.fn()}
              onClose={vi.fn()}
            />
          </MotionConfig>
        </LazyMotion>,
      );
      expect(screen.getByText('Hồ Sơ Lỗi')).toBeTruthy();
      expect(screen.getAllByText('Trần Gia Bảo').length).toBeGreaterThanOrEqual(1);
    });
  });

  // =========================================================================
  // 2. useEastBundleAndSync
  // =========================================================================
  describe('2. useEastBundleAndSync loading/error cleanup, gating & popstate profile preservation', () => {
    function renderSyncHarness(initialProps: {
      profile: BirthProfileState;
      hasCast?: boolean;
      isStandaloneToolView?: boolean;
      destination?: Destination;
    }) {
      const profileRef = { current: initialProps.profile };
      const setProfile = vi.fn<React.Dispatch<React.SetStateAction<BirthProfileState>>>();
      const setHasCast = vi.fn<React.Dispatch<React.SetStateAction<boolean>>>();
      const setDestination = vi.fn<(next: Destination) => void>();
      const clearRectificationState = vi.fn<() => void>();
      const setSelectedBranch = vi.fn<React.Dispatch<React.SetStateAction<number | null>>>();

      const hook = renderHook(
        (props: {
          profile: BirthProfileState;
          hasCast: boolean;
          isStandaloneToolView: boolean;
          primaryTab: 'tong-quan' | 'la-so' | 'cong-cu';
          toolSubTab: 'hoi-chuyen-gia' | 'chon-ngay' | 'hop-ban' | 'bazi-liuyao' | 'khao-gio';
          destination: Destination;
        }) => {
          profileRef.current = props.profile;
          return useEastBundleAndSync({
            route: 'studio',
            profile: props.profile,
            profileRef,
            setProfile,
            hasCast: props.hasCast,
            setHasCast,
            hasRealBirthDate: props.profile.hasBirthDate !== false,
            isStandaloneToolView: props.isStandaloneToolView,
            isLandingRoute: false,
            primaryTab: props.primaryTab,
            destination: props.destination,
            setDestination,
            toolSubTab: props.toolSubTab,
            inquiryNowMs: 1_700_000_000_000,
            customCoinLines: null,
            rectification: null,
            rectAnswers: [],
            effectiveRectStatus: null,
            shareMaskName: false,
            clearRectificationState,
            setSelectedBranch,
          });
        },
        {
          initialProps: {
            profile: initialProps.profile,
            hasCast: initialProps.hasCast ?? true,
            isStandaloneToolView: initialProps.isStandaloneToolView ?? false,
            primaryTab: (initialProps.isStandaloneToolView ? 'cong-cu' : 'la-so') as
              | 'tong-quan'
              | 'la-so'
              | 'cong-cu',
            toolSubTab: (initialProps.isStandaloneToolView ? 'chon-ngay' : 'bazi-liuyao') as
              | 'hoi-chuyen-gia'
              | 'chon-ngay'
              | 'hop-ban'
              | 'bazi-liuyao'
              | 'khao-gio',
            destination: initialProps.destination ?? 'plain',
          },
        },
      );

      return {
        hook,
        setProfile,
        setHasCast,
        setDestination,
        clearRectificationState,
        setSelectedBranch,
      };
    }

    it('gates effectiveBundleLoading on shouldFetchBundle and clears loading/error on non-bundle navigation or supersede', async () => {
      vi.useFakeTimers();
      const pendingCalls: Array<{
        signal?: AbortSignal;
        deferred: ReturnType<typeof createDeferred<Response>>;
      }> = [];

      vi.stubGlobal(
        'fetch',
        vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
          const deferred = createDeferred<Response>();
          pendingCalls.push({ signal: init?.signal ?? undefined, deferred });
          return deferred.promise;
        }),
      );

      const profileA = createActiveProfile({ id: 'a', year: 1992 });
      const profileB = createActiveProfile({ id: 'b', year: 1996 });

      // When shouldFetchBundle is false (standalone tool view), loading & error are gated to false/null
      const { hook } = renderSyncHarness({
        profile: profileA,
        hasCast: true,
        isStandaloneToolView: true,
        destination: 'chon-ngay',
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(50);
      });
      expect(hook.result.current.bundleLoading).toBe(false);
      expect(hook.result.current.bundleError).toBeNull();
      expect(pendingCalls).toHaveLength(0);

      // Navigate into bundle-backed view -> fetch starts, bundleLoading is true
      hook.rerender({
        profile: profileA,
        hasCast: true,
        isStandaloneToolView: false,
        primaryTab: 'la-so',
        toolSubTab: 'bazi-liuyao',
        destination: 'plain',
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(10);
      });
      expect(pendingCalls).toHaveLength(1);
      expect(hook.result.current.bundleLoading).toBe(true);

      // Supersede with profileB -> first request is aborted, second starts
      hook.rerender({
        profile: profileB,
        hasCast: true,
        isStandaloneToolView: false,
        primaryTab: 'la-so',
        toolSubTab: 'bazi-liuyao',
        destination: 'plain',
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(10);
      });
      expect(pendingCalls[0]!.signal?.aborted).toBe(true);
      expect(pendingCalls).toHaveLength(2);

      // Late error from superseded request #1 must NOT surface bundleError
      await act(async () => {
        pendingCalls[0]!.deferred.reject(new Error('Stale network glitch'));
        await Promise.resolve();
      });
      expect(hook.result.current.bundleError).toBeNull();

      // Navigate away to a non-bundle view while request #2 is still in flight -> aborts #2 and clears loading
      hook.rerender({
        profile: profileB,
        hasCast: true,
        isStandaloneToolView: true,
        primaryTab: 'cong-cu',
        toolSubTab: 'chon-ngay',
        destination: 'chon-ngay',
      });
      expect(pendingCalls[1]!.signal?.aborted).toBe(true);
      expect(hook.result.current.bundleLoading).toBe(false);
      expect(hook.result.current.bundleError).toBeNull();

      // Late failure from aborted request #2 still keeps error null & loading false
      await act(async () => {
        pendingCalls[1]!.deferred.reject(new Error('Aborted late'));
        await Promise.resolve();
      });
      expect(hook.result.current.bundleLoading).toBe(false);
      expect(hook.result.current.bundleError).toBeNull();
    });

    it('preserves an already-loaded profile on popstate to standalone tool routes (?tab=chon-ngay, ?tab=gieo-que, /agents)', () => {
      vi.stubGlobal(
        'fetch',
        vi.fn(async () => new Response(JSON.stringify(createMockBundle('saigon-1968')), { status: 200 })),
      );

      const active = createActiveProfile();
      const initialHash = new URL(
        serializeProfileToUrl(active, 3, { realm: 'tu-vi' }),
        'http://localhost',
      ).hash;
      window.history.replaceState(null, '', `/vi/east${initialHash}&view=plain`);

      const spies = renderSyncHarness({ profile: active, hasCast: true, destination: 'plain' });

      const standaloneUrls = [
        { url: '/vi/east?tab=chon-ngay', expectedDest: 'chon-ngay' as const },
        { url: '/vi/east?tab=gieo-que', expectedDest: 'gieo-que' as const },
        { url: '/agents', expectedDest: null },
      ];

      for (const item of standaloneUrls) {
        spies.setDestination.mockClear();
        act(() => {
          window.history.pushState(null, '', item.url);
          window.dispatchEvent(new PopStateEvent('popstate'));
        });

        expect(spies.setProfile).not.toHaveBeenCalled();
        expect(spies.clearRectificationState).not.toHaveBeenCalled();
        expect(spies.setSelectedBranch).not.toHaveBeenCalled();
        if (item.expectedDest) {
          expect(spies.setDestination).toHaveBeenCalledWith(item.expectedDest);
        } else {
          expect(spies.setDestination).not.toHaveBeenCalled();
        }
      }
    });
  });

  // =========================================================================
  // 3. getTurnstileToken abort cleanup
  // =========================================================================
  describe('3. getTurnstileToken & fetchChartBundle abort cleanup', () => {
    async function loadTurnstileWithSiteKey() {
      vi.stubEnv('VITE_TURNSTILE_SITE_KEY', 'test-site-key');
      vi.resetModules();
      return import('../src/lib/turnstile');
    }

    it('rejects immediately with AbortError for a pre-aborted signal without mounting DOM or calling fetch', async () => {
      const { getTurnstileToken } = await loadTurnstileWithSiteKey();
      const fetchSpy = vi.fn();
      vi.stubGlobal('fetch', fetchSpy);

      const ctrl = new AbortController();
      ctrl.abort();

      const bodyCountBefore = document.body.children.length;
      await expect(getTurnstileToken('chart_bundle', ctrl.signal)).rejects.toMatchObject({
        name: 'AbortError',
      });
      expect(document.body.children.length).toBe(bodyCountBefore);

      // fetchChartBundle also aborts cleanly before hitting fetch
      await expect(
        fetchChartBundle(
          { birthInput: toBirthInputPayload(createActiveProfile()), inquiryNowMs: 1_700_000_000_000 },
          ctrl.signal,
        ),
      ).rejects.toMatchObject({ name: 'AbortError' });
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it('cleans up timers, calls turnstile.remove(), removes overlay DOM node, and rejects with AbortError on mid-flight abort', async () => {
      vi.useFakeTimers();
      const { getTurnstileToken } = await loadTurnstileWithSiteKey();

      let capturedBeforeInteractive: (() => void) | undefined;
      const removeSpy = vi.fn();
      const renderSpy = vi.fn(
        (
          _host: HTMLElement,
          opts: Parameters<NonNullable<Window['turnstile']>['render']>[1],
        ) => {
          capturedBeforeInteractive = opts['before-interactive-callback'];
          return 'widget-gen7-42';
        },
      );
      window.turnstile = {
        render: renderSpy,
        remove: removeSpy,
      };

      const ctrl = new AbortController();
      const bodyCountBefore = document.body.children.length;
      const tokenPromise = getTurnstileToken('chart_bundle', ctrl.signal);

      // Flush microtask so loadTurnstileScript resolves and widget mounts
      await Promise.resolve();
      await Promise.resolve();

      expect(renderSpy).toHaveBeenCalledTimes(1);
      expect(document.body.children.length).toBe(bodyCountBefore + 1);

      // Simulate Cloudflare escalating to interactive overlay
      capturedBeforeInteractive?.();
      const overlay = document.body.lastElementChild as HTMLElement;
      expect(overlay.style.opacity).toBe('1');
      expect(overlay.style.pointerEvents).toBe('auto');

      // Abort mid-flight -> must reject with AbortError, remove widget, remove overlay, and clear timers
      ctrl.abort();
      await expect(tokenPromise).rejects.toMatchObject({ name: 'AbortError' });
      expect(removeSpy).toHaveBeenCalledTimes(1);
      expect(removeSpy).toHaveBeenCalledWith('widget-gen7-42');
      expect(document.body.children.length).toBe(bodyCountBefore);
      expect(vi.getTimerCount()).toBe(0);
    });

    it('rejects with AbortError when aborted while the Turnstile script is still loading', async () => {
      const { getTurnstileToken } = await loadTurnstileWithSiteKey();
      delete window.turnstile;

      const ctrl = new AbortController();
      const promise = getTurnstileToken('ai_synthesize', ctrl.signal);

      const injectedScript = document.head.querySelector<HTMLScriptElement>(
        'script[src*="challenges.cloudflare.com/turnstile"]',
      );
      expect(injectedScript).not.toBeNull();

      ctrl.abort();
      await expect(promise).rejects.toMatchObject({ name: 'AbortError' });

      // Reset module scriptLoadPromise via onerror and remove script tag for test hygiene
      injectedScript?.onerror?.(new Event('error'));
      injectedScript?.remove();
    });
  });

  // =========================================================================
  // 4. useEastRectification monotonic abort
  // =========================================================================
  describe('4. useEastRectification monotonic abort & stale response rejection', () => {
    it('aborts stale in-flight requests on rapid user actions and ignores stale late resolutions/errors', async () => {
      vi.useFakeTimers();
      const calls: Array<{
        url: string;
        body: Record<string, unknown>;
        signal?: AbortSignal;
        deferred: ReturnType<typeof createDeferred<Response>>;
      }> = [];

      vi.stubGlobal(
        'fetch',
        vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
          const deferred = createDeferred<Response>();
          calls.push({
            url: String(input),
            body: init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {},
            signal: init?.signal ?? undefined,
            deferred,
          });
          return deferred.promise;
        }),
      );

      const profile = createActiveProfile({
        hourCertaintyMode: 'UNKNOWN',
        hasBirthTime: false,
      });
      const setProfile = vi.fn();
      const onRead = vi.fn();

      const { result, unmount } = renderHook(() =>
        useEastRectification({
          profile,
          setProfile,
          active: true,
          onRead,
        }),
      );

      // Flush initial setTimeout(0) -> triggers /api/rectification/init
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1);
      });
      expect(calls).toHaveLength(1);
      expect(calls[0]!.url).toBe('/api/rectification/init');

      // Rapid action #1 while init is STILL in flight (must NOT be silently dropped!)
      act(() => {
        void result.current.handleAnswerRectQuestion('Q-1', 'opt-A');
      });
      expect(calls).toHaveLength(2);
      expect(calls[0]!.signal?.aborted).toBe(true);
      expect(calls[1]!.url).toBe('/api/rectification/step');

      // Rapid action #2 while action #1 is STILL in flight -> aborts action #1
      act(() => {
        void result.current.handleAnswerRectQuestion('Q-2', 'opt-B');
      });
      expect(calls).toHaveLength(3);
      expect(calls[1]!.signal?.aborted).toBe(true);
      expect(calls[2]!.signal?.aborted).toBe(false);
      expect(result.current.rectBusy).toBe(true);
      expect(result.current.rectAnswers).toEqual([
        { questionId: 'Q-1', optionId: 'opt-A' },
        { questionId: 'Q-2', optionId: 'opt-B' },
      ]);

      const latestVm: WebRectificationViewModel = {
        ...createMockRectification(),
        askedCount: 2,
        topBranchIndex: 8,
      };
      const staleVm: WebRectificationViewModel = {
        ...createMockRectification(),
        askedCount: 1,
        topBranchIndex: 2,
      };

      // Resolve newest request (#3) first
      await act(async () => {
        calls[2]!.deferred.resolve(new Response(JSON.stringify(latestVm), { status: 200 }));
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(result.current.rectBusy).toBe(false);
      expect(result.current.rectification?.topBranchIndex).toBe(8);
      expect(result.current.rectification?.askedCount).toBe(2);

      // Now stale request #2 resolves late AND stale request #1 rejects late -> MUST NOT overwrite newer state
      await act(async () => {
        calls[1]!.deferred.resolve(new Response(JSON.stringify(staleVm), { status: 200 }));
        calls[0]!.deferred.reject(new Error('Stale init failure'));
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(result.current.rectification?.topBranchIndex).toBe(8);
      expect(result.current.rectification?.askedCount).toBe(2);
      expect(result.current.rectError).toBeNull();

      // Trigger another request and unmount mid-flight -> aborts active controller
      act(() => {
        void result.current.handleBackRectification();
      });
      expect(calls).toHaveLength(4);
      expect(calls[3]!.signal?.aborted).toBe(false);
      unmount();
      expect(calls[3]!.signal?.aborted).toBe(true);
    });
  });

  // =========================================================================
  // 5. sacredAudio
  // =========================================================================
  describe('5. sacredAudio playbackGen race guard, disable/visibility suspend & isPlaying() accuracy', () => {
    it('prevents stale play() promises and crossfade timers from resurrecting muted or switched tracks', async () => {
      vi.useFakeTimers();
      const firstPlay = createDeferred<void>();
      const secondPlay = createDeferred<void>();
      let playCount = 0;

      vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
        playCount += 1;
        Object.defineProperty(this, 'paused', { configurable: true, writable: true, value: false });
        return playCount === 1 ? firstPlay.promise : secondPlay.promise;
      });
      const pauseSpy = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
        Object.defineProperty(this, 'paused', { configurable: true, writable: true, value: true });
      });

      sacredAudio.updatePrefs({ autoScene: false, soundscape: 'co-cam', bgmEnabled: true, sfxEnabled: true });
      sacredAudio.setEnabled(true);
      expect(playCount).toBe(1);

      // User disables audio BEFORE the initial play() promise resolves
      sacredAudio.setEnabled(false);
      expect(sacredAudio.isPlaying()).toBe(false);

      // Stale play() resolves late -> must NOT mark playing or start a crossfade timer
      await act(async () => {
        firstPlay.resolve(undefined);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(sacredAudio.isPlaying()).toBe(false);
      expect(pauseSpy).toHaveBeenCalled();

      // Advance time across the entire 1s crossfade window -> must stay silent & not playing
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1500);
      });
      expect(sacredAudio.isPlaying()).toBe(false);

      // Now enable again and switch tracks while play #2 is pending -> stale play #2 cannot resurrect
      sacredAudio.setEnabled(true);
      expect(playCount).toBe(2);
      sacredAudio.updatePrefs({ soundscape: 'mua-dem' });
      expect(playCount).toBe(3);

      await act(async () => {
        secondPlay.resolve(undefined);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(sacredAudio.getEffectiveSoundscape()).toBe('mua-dem');
    });

    it('calls stopCharge() and suspends AudioContext on setEnabled(false) and visibilitychange hidden, and reflects isPlaying() accurately', async () => {
      const mockAudio = createMockAudioContext('running');
      class MockAudioContext {
        constructor() {
          return mockAudio.ctx as unknown as MockAudioContext;
        }
      }
      vi.stubGlobal('AudioContext', MockAudioContext);
      vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
        Object.defineProperty(this, 'paused', { configurable: true, writable: true, value: false });
        return Promise.resolve();
      });
      vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
        Object.defineProperty(this, 'paused', { configurable: true, writable: true, value: true });
      });

      // Reset singleton ctx reference if any prior test touched it by disabling first
      sacredAudio.setEnabled(false);
      // Force fresh AudioContext binding via public API (sfxEnabled=true, bgmEnabled=false)
      sacredAudio.updatePrefs({ bgmEnabled: false, sfxEnabled: true, sfxVolume: 0.7 });
      sacredAudio.setEnabled(true);

      // Enabled with bgmEnabled=false and no active oscillator -> isPlaying() must be false
      expect(sacredAudio.isEnabled()).toBe(true);
      expect(sacredAudio.isPlaying()).toBe(false);

      // Start seal charge oscillator -> isPlaying() becomes true
      sacredAudio.startSealCharge();
      expect(mockAudio.oscillators.length).toBeGreaterThanOrEqual(1);
      const firstOsc = mockAudio.oscillators[mockAudio.oscillators.length - 1]!;
      expect(sacredAudio.isPlaying()).toBe(true);

      // visibilitychange -> hidden must stopCharge() + suspend AudioContext + report isPlaying() === false
      const origVis = Object.getOwnPropertyDescriptor(document, 'visibilityState');
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      try {
        document.dispatchEvent(new Event('visibilitychange'));
        expect(firstOsc.stop).toHaveBeenCalled();
        expect(mockAudio.suspend).toHaveBeenCalled();
        expect(sacredAudio.isPlaying()).toBe(false);
      } finally {
        if (origVis) Object.defineProperty(document, 'visibilityState', origVis);
        else delete (document as unknown as Record<string, unknown>).visibilityState;
      }

      // Resume context and start another charge, then setEnabled(false) -> must stopCharge() & suspend()
      mockAudio.setState('running');
      mockAudio.suspend.mockClear();
      sacredAudio.startSealCharge();
      const secondOsc = mockAudio.oscillators[mockAudio.oscillators.length - 1]!;
      expect(sacredAudio.isPlaying()).toBe(true);

      sacredAudio.setEnabled(false);
      expect(secondOsc.stop).toHaveBeenCalled();
      expect(mockAudio.suspend).toHaveBeenCalled();
      expect(sacredAudio.isPlaying()).toBe(false);
    });
  });

  // =========================================================================
  // 6. voiceTts
  // =========================================================================
  describe('6. voiceTts external cancel/interrupted cleanup, synth.speak throw safety & Gen-7 opt-out', () => {
    const LOCAL_VI: Partial<SpeechSynthesisVoice> = {
      name: 'Microsoft NamMinh Local',
      lang: 'vi-VN',
      localService: true,
    };
    const REMOTE_VI: Partial<SpeechSynthesisVoice> = {
      name: 'Microsoft NamMinh Online (Natural)',
      lang: 'vi-VN',
      localService: false,
    };

    beforeEach(() => {
      sacredAudio.setDucked(false);
    });

    it.each(['canceled', 'interrupted'] as const)(
      'clears keepaliveTimer and unducks sacredAudio on active external %s error while ignoring stale session errors',
      (errorCode) => {
        vi.useFakeTimers();
        const { synth, utterances } = makeMockSynth([LOCAL_VI]);
        const onError = vi.fn();
        const states: string[] = [];
        const player = new ChunkedSpeechPlayer({
          onStateChange: (s) => states.push(s),
          onError,
        });

        expect(player.speak('Đoạn đọc thứ nhất đủ dài để kiểm tra bộ giữ nhịp.', { voice: 'nam-minh' })).toBe(true);
        expect(player.getState()).toBe('playing');
        expect(sacredAudio.isDucked()).toBe(true);
        const firstUtterance = utterances[0]!;

        // Start a second session -> bumps sessionId
        expect(player.speak('Đoạn đọc thứ hai thay thế phiên cũ ngay lập tức.', { voice: 'nam-minh' })).toBe(true);
        expect(utterances).toHaveLength(2);
        const secondUtterance = utterances[1]!;

        // Stale canceled/interrupted on first utterance must be IGNORED (session 2 stays playing & ducked)
        firstUtterance.onerror?.({ error: errorCode });
        expect(player.getState()).toBe('playing');
        expect(sacredAudio.isDucked()).toBe(true);

        // External canceled/interrupted on the ACTIVE utterance -> clears keepaliveTimer & unducks without onError
        synth.pause.mockClear();
        synth.resume.mockClear();
        secondUtterance.onerror?.({ error: errorCode });

        expect(player.getState()).toBe('idle');
        expect(sacredAudio.isDucked()).toBe(false);
        expect(onError).not.toHaveBeenCalled();
        expect(states[states.length - 1]).toBe('idle');

        // Keepalive interval (12s) must NOT fire after external cancellation
        vi.advanceTimersByTime(25_000);
        expect(synth.pause).not.toHaveBeenCalled();
        expect(synth.resume).not.toHaveBeenCalled();
      },
    );

    it('catches synchronous synth.speak() throws, cleans up keepaliveTimer, unducks sacredAudio, and returns false', () => {
      vi.useFakeTimers();
      const { synth } = makeMockSynth([LOCAL_VI], { speakThrows: true });
      const onError = vi.fn();
      const player = new ChunkedSpeechPlayer({ onError });

      let returned: boolean | undefined;
      expect(() => {
        returned = player.speak('Kiểm tra ngoại lệ đồng bộ từ SpeechSynthesis.', { voice: 'nam-minh' });
      }).not.toThrow();

      expect(returned).toBe(false);
      expect(player.getState()).toBe('idle');
      expect(sacredAudio.isDucked()).toBe(false);
      expect(onError).toHaveBeenCalledTimes(1);

      vi.advanceTimersByTime(25_000);
      expect(synth.pause).not.toHaveBeenCalled();
      expect(synth.resume).not.toHaveBeenCalled();
    });

    it('preserves Gen-7 remote voice opt-out gating and live revocation', () => {
      const { synth, utterances } = makeMockSynth([REMOTE_VI]);
      const statuses: VoiceAvailabilityStatus[] = [];
      const player = new ChunkedSpeechPlayer({
        onVoiceStatusChange: (s) => statuses.push(s),
      });

      // Default allowRemoteVoice=false blocks remote-only voice
      expect(player.speak('Nội dung thử nghiệm.', { voice: 'nam-minh' })).toBe(false);
      expect(player.getVoiceStatus()).toBe('remote-opt-in-required');
      expect(utterances).toHaveLength(0);

      // Opting in allows playback; revoking live cancels immediately & unducks
      expect(player.speak('Nội dung thử nghiệm.', { voice: 'nam-minh', allowRemoteVoice: true })).toBe(true);
      expect(sacredAudio.isDucked()).toBe(true);
      synth.cancel.mockClear();
      player.setAllowRemoteVoice(false);
      expect(synth.cancel).toHaveBeenCalledTimes(1);
      expect(player.getState()).toBe('idle');
      expect(sacredAudio.isDucked()).toBe(false);
      expect(statuses[statuses.length - 1]).toBe('remote-opt-in-required');
    });
  });

  // =========================================================================
  // 7. LiuyaoCoinRitual3D stacked dialog scroll lock + Escape
  // =========================================================================
  describe('7. LiuyaoCoinRitual3D shared useDialogA11y ref-counted scroll lock & Escape', () => {
    it('preserves an outer dialog body scroll lock when stacked cinema overlay closes, and closes on Escape', () => {
      function OuterDialog({ open }: { open: boolean }) {
        const ref = useRef<HTMLDivElement | null>(null);
        useDialogA11y(open, vi.fn(), ref);
        return open ? (
          <div ref={ref} tabIndex={-1} role="dialog" data-testid="outer-dialog">
            Outer Modal
          </div>
        ) : null;
      }

      const outer = render(<OuterDialog open={true} />);
      expect(document.body.style.overflow).toBe('hidden');

      const ritual = render(
        <LiuyaoCoinRitual3D onCompleteLines={vi.fn()} onCastMaiHoa={vi.fn()} />,
      );

      // Open the coin cinema overlay on top of outer dialog
      fireEvent.click(screen.getByTestId('coin-ritual-toss-btn'));
      expect(screen.getByTestId('coin-cinema-overlay')).toBeTruthy();
      expect(document.body.style.overflow).toBe('hidden');

      // Press Escape -> closes coin cinema overlay, MUST keep outer dialog's overflow='hidden'
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(screen.queryByTestId('coin-cinema-overlay')).toBeNull();
      expect(document.body.style.overflow).toBe('hidden');

      // Close outer dialog -> ref count hits 0, body scroll restores to ''
      outer.rerender(<OuterDialog open={false} />);
      expect(document.body.style.overflow).toBe('');

      // Re-open standalone cinema overlay -> locks body, Escape closes and restores ''
      fireEvent.click(screen.getByTestId('coin-ritual-toss-btn'));
      expect(screen.getByTestId('coin-cinema-overlay')).toBeTruthy();
      expect(document.body.style.overflow).toBe('hidden');
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(screen.queryByTestId('coin-cinema-overlay')).toBeNull();
      expect(document.body.style.overflow).toBe('');

      ritual.unmount();
      outer.unmount();
    });
  });

  // =========================================================================
  // 8. RetinaPosterModal URL lifecycle & unmount safety
  // =========================================================================
  describe('8. RetinaPosterModal try/finally URL revocation, 1000ms deferred download revoke & unmount safety', () => {
    it('revokes temporary SVG object URL in renderSvgMarkupToPngBlob on getContext(null), drawImage throw, and img.onerror', async () => {
      let urlSeq = 0;
      const createSpy = vi
        .spyOn(URL, 'createObjectURL')
        .mockImplementation(() => `blob:mock-svg-${++urlSeq}`);
      const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

      const originalImage = globalThis.Image;
      let nextImageMode: 'load' | 'error' = 'load';

      class ControlledImage {
        public onload: (() => void) | null = null;
        public onerror: (() => void) | null = null;
        public set src(_value: string) {
          queueMicrotask(() => {
            if (nextImageMode === 'error') this.onerror?.();
            else this.onload?.();
          });
        }
      }
      vi.stubGlobal('Image', ControlledImage);

      try {
        // Case A: canvas.getContext('2d') returns null
        const getContextSpy = vi
          .spyOn(HTMLCanvasElement.prototype, 'getContext')
          .mockReturnValue(null);
        const resNullCtx = await renderSvgMarkupToPngBlob('<svg></svg>');
        expect(resNullCtx).toBeNull();
        expect(revokeSpy).toHaveBeenCalledWith('blob:mock-svg-1');

        // Case B: ctx.drawImage throws
        getContextSpy.mockReturnValue({
          fillStyle: '',
          fillRect: vi.fn(),
          drawImage: vi.fn(() => {
            throw new Error('tainted canvas');
          }),
        } as unknown as CanvasRenderingContext2D);
        const resThrow = await renderSvgMarkupToPngBlob('<svg></svg>');
        expect(resThrow).toBeNull();
        expect(revokeSpy).toHaveBeenCalledWith('blob:mock-svg-2');

        // Case C: img.onerror fires
        nextImageMode = 'error';
        const resErr = await renderSvgMarkupToPngBlob('<svg></svg>');
        expect(resErr).toBeNull();
        expect(revokeSpy).toHaveBeenCalledWith('blob:mock-svg-3');
        expect(createSpy).toHaveBeenCalledTimes(3);
        expect(revokeSpy).toHaveBeenCalledTimes(3);
      } finally {
        vi.stubGlobal('Image', originalImage);
      }
    });

    it('defers download URL revocation by 1000ms, cleans up pending timers on unmount, and avoids post-unmount state updates', async () => {
      vi.useFakeTimers();
      let urlSeq = 0;
      vi.spyOn(URL, 'createObjectURL').mockImplementation(() => `blob:poster-${++urlSeq}`);
      const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
      const anchorClickSpy = vi
        .spyOn(HTMLAnchorElement.prototype, 'click')
        .mockImplementation(() => {});

      const profile = createActiveProfile();
      const bundle = createMockBundle('saigon-1968');

      const view = render(
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <RetinaPosterModal
              isOpen={true}
              profile={profile}
              bundle={bundle}
              onClose={vi.fn()}
            />
          </MotionConfig>
        </LazyMotion>,
      );

      // Flush preview URL effect
      await act(async () => {
        await Promise.resolve();
      });
      revokeSpy.mockClear();

      // Click SVG download -> creates downloadUrl, clicks anchor, does NOT revoke synchronously
      fireEvent.click(screen.getByRole('button', { name: /Tải file in khổ lớn/i }));
      expect(anchorClickSpy).toHaveBeenCalledTimes(1);
      const firstDownloadUrl = `blob:poster-${urlSeq}`;
      expect(revokeSpy).not.toHaveBeenCalledWith(firstDownloadUrl);

      // Still not revoked at 999ms; revoked at 1000ms
      vi.advanceTimersByTime(999);
      expect(revokeSpy).not.toHaveBeenCalledWith(firstDownloadUrl);
      vi.advanceTimersByTime(1);
      expect(revokeSpy).toHaveBeenCalledWith(firstDownloadUrl);

      // Trigger another download and unmount BEFORE 1000ms -> unmount clears timer & revokes immediately
      revokeSpy.mockClear();
      fireEvent.click(screen.getByRole('button', { name: /Tải file in khổ lớn/i }));
      const secondDownloadUrl = `blob:poster-${urlSeq}`;
      expect(revokeSpy).not.toHaveBeenCalledWith(secondDownloadUrl);

      view.unmount();
      expect(revokeSpy).toHaveBeenCalledWith(secondDownloadUrl);
      const revokeCountAfterUnmount = revokeSpy.mock.calls.filter(
        ([arg]) => arg === secondDownloadUrl,
      ).length;
      expect(revokeCountAfterUnmount).toBe(1);

      // Advancing past 1000ms must NOT double-revoke
      vi.advanceTimersByTime(2000);
      expect(
        revokeSpy.mock.calls.filter(([arg]) => arg === secondDownloadUrl),
      ).toHaveLength(1);

      // Post-unmount async PNG render safety: mount, start PNG render, unmount while image load pending, resolve image
      let triggerImgLoad: (() => void) | null = null;
      class PendingImage {
        public onload: (() => void) | null = null;
        public onerror: (() => void) | null = null;
        public set src(_v: string) {
          triggerImgLoad = () => this.onload?.();
        }
      }
      vi.stubGlobal('Image', PendingImage);
      vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
        fillStyle: '',
        fillRect: vi.fn(),
        drawImage: vi.fn(),
      } as unknown as CanvasRenderingContext2D);
      vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((cb) => {
        cb(new Blob(['png'], { type: 'image/png' }));
      });
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const view2 = render(
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <RetinaPosterModal
              isOpen={true}
              profile={profile}
              bundle={bundle}
              onClose={vi.fn()}
            />
          </MotionConfig>
        </LazyMotion>,
      );

      anchorClickSpy.mockClear();
      fireEvent.click(screen.getByRole('button', { name: /Tải ảnh rõ nét/i }));
      expect(triggerImgLoad).not.toBeNull();

      view2.unmount();
      await act(async () => {
        triggerImgLoad?.();
        await Promise.resolve();
        await Promise.resolve();
      });

      // Must NOT trigger download or log post-unmount state update warning
      expect(anchorClickSpy).not.toHaveBeenCalled();
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });
  });

  // =========================================================================
  // 9. PlainReadingView rAF coalescing + PalaceEditorialSheet ResizeObserver stability
  // =========================================================================
  describe('9. PlainReadingView rAF scroll coalescing & PalaceEditorialSheet ResizeObserver stability', () => {
    it('coalesces burst scroll events into a single requestAnimationFrame and cancels pending rAF on unmount', () => {
      let scrollYValue = 0;
      const origScrollY = Object.getOwnPropertyDescriptor(window, 'scrollY');
      const origInnerHeight = Object.getOwnPropertyDescriptor(window, 'innerHeight');
      const origScrollHeight = Object.getOwnPropertyDescriptor(
        document.documentElement,
        'scrollHeight',
      );
      Object.defineProperty(window, 'scrollY', { configurable: true, get: () => scrollYValue });
      Object.defineProperty(window, 'innerHeight', { configurable: true, get: () => 1000 });
      Object.defineProperty(document.documentElement, 'scrollHeight', {
        configurable: true,
        get: () => 2000,
      });

      const pendingRafs = new Map<number, FrameRequestCallback>();
      let nextRafId = 100;
      const rafSpy = vi
        .spyOn(window, 'requestAnimationFrame')
        .mockImplementation((cb: FrameRequestCallback) => {
          const id = ++nextRafId;
          pendingRafs.set(id, cb);
          return id;
        });
      const cancelRafSpy = vi
        .spyOn(window, 'cancelAnimationFrame')
        .mockImplementation((id: number) => {
          pendingRafs.delete(id);
        });

      try {
        const view = render(
          <PlainReadingView
            profile={createActiveProfile()}
            bundle={createMockBundle('saigon-1968')}
            isInvariantBundle={false}
            feedbackChartContext={null}
            onOpenBoard={vi.fn()}
            onOpenBaziLiuyao={vi.fn()}
            onOpenRectification={vi.fn()}
          />,
        );

        const progress = screen.getByTestId('reading-scroll-progress');
        rafSpy.mockClear();

        // Dispatch a burst of 5 scroll events before the animation frame fires
        for (const y of [100, 200, 350, 500, 750]) {
          scrollYValue = y;
          fireEvent(window, new Event('scroll'));
        }

        // Coalesced into exactly ONE pending rAF; DOM width has not updated yet
        expect(rafSpy).toHaveBeenCalledTimes(1);
        expect(progress.style.width).toBe('0%');

        // Flush the single rAF -> applies the latest scrollY (750 -> 75%)
        const [firstId, firstCb] = Array.from(pendingRafs.entries())[0]!;
        pendingRafs.delete(firstId);
        firstCb(16);
        expect(progress.style.width).toBe('75%');
        expect(progress.style.opacity).toBe('1');

        // Queue another scroll rAF and unmount before it runs -> must cancelAnimationFrame(id)
        scrollYValue = 900;
        fireEvent(window, new Event('scroll'));
        expect(pendingRafs.size).toBe(1);
        const queuedId = Array.from(pendingRafs.keys())[0]!;

        view.unmount();
        expect(cancelRafSpy).toHaveBeenCalledWith(queuedId);
        expect(pendingRafs.size).toBe(0);
      } finally {
        if (origScrollY) Object.defineProperty(window, 'scrollY', origScrollY);
        if (origInnerHeight) Object.defineProperty(window, 'innerHeight', origInnerHeight);
        if (origScrollHeight) {
          Object.defineProperty(document.documentElement, 'scrollHeight', origScrollHeight);
        }
      }
    });

    it('keeps PalaceEditorialSheet ResizeObservers stable across sheet prop clones and UI toggles without unnecessary teardown', () => {
      let createdCount = 0;
      const observeSpy = vi.fn();
      const disconnectSpy = vi.fn();

      class MockResizeObserver {
        constructor(_cb: ResizeObserverCallback) {
          createdCount += 1;
        }
        observe = observeSpy;
        unobserve = vi.fn();
        disconnect = disconnectSpy;
      }

      vi.stubGlobal('ResizeObserver', MockResizeObserver);

      const bundle = createMockBundle('saigon-1968');
      const { rerender, unmount } = render(
        <PalaceEditorialSheet
          profileName="Nguyễn Văn A"
          gender="male"
          sheet={bundle.activeSheet}
          temporal={bundle.temporal}
          readingDocument={bundle.readingDocument}
          palaceScores={bundle.expertReport?.palaceScores}
          studioMode={true}
          hideInternalDrawer={false}
          useVaulDrawerOnMobile={true}
        />,
      );

      const initialObservers = createdCount;
      expect(initialObservers).toBeGreaterThanOrEqual(1);
      expect(initialObservers).toBeLessThanOrEqual(2);
      expect(observeSpy).toHaveBeenCalledTimes(initialObservers);
      expect(disconnectSpy).toHaveBeenCalledTimes(0);

      // Toggle 105-star display and rerender with a new cloned sheet reference -> observers must NOT disconnect or recreate
      fireEvent.click(screen.getByTestId('toggle-all-stars-btn'));
      rerender(
        <PalaceEditorialSheet
          profileName="Nguyễn Văn A"
          gender="male"
          sheet={{ ...bundle.activeSheet }}
          temporal={bundle.temporal}
          readingDocument={bundle.readingDocument}
          palaceScores={bundle.expertReport?.palaceScores}
          studioMode={true}
          hideInternalDrawer={false}
          useVaulDrawerOnMobile={true}
        />,
      );

      expect(createdCount).toBe(initialObservers);
      expect(disconnectSpy).toHaveBeenCalledTimes(0);

      // Unmount cleanly disconnects all observers
      unmount();
      expect(disconnectSpy).toHaveBeenCalledTimes(initialObservers);
    });
  });
});
