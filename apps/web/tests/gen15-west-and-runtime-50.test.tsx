/** @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeWestNatal,
  computeWestSynastry,
  computeWestTransits,
  computeWestVedic,
} from '../../../api/_lib/westEngine';
import { AiThaySoCard } from '../src/components/expert/AiThaySoCard';
import { DailyBriefingCard } from '../src/components/expert/DailyBriefingCard';
import { sacredAudio } from '../src/lib/sacredAudio';
import type { WebExpertReportViewModel } from '../src/types/viewModels';
import { WestApp } from '../src/west/WestApp';
import { fetchWestNatal } from '../src/west/westApi';
import { createMockBundle } from './fixtures/mockBundle';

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
  voices: Partial<SpeechSynthesisVoice>[],
  onSpeak?: () => void,
) {
  const utterances: MockSpeechSynthesisUtterance[] = [];
  const synth = {
    speaking: false,
    paused: false,
    speak: vi.fn((u: MockSpeechSynthesisUtterance) => {
      onSpeak?.();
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
    getVoices: vi.fn(() => voices as SpeechSynthesisVoice[]),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  };

  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    writable: true,
    value: synth,
  });
  vi.stubGlobal('SpeechSynthesisUtterance', MockSpeechSynthesisUtterance);

  return { synth, utterances };
}

function clearSpeechSynthesis() {
  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    writable: true,
    value: undefined,
  });
  vi.stubGlobal('SpeechSynthesisUtterance', undefined);
}

interface MockAudioInstance {
  src: string;
  paused: boolean;
  currentTime: number;
  playbackRate: number;
  onended: (() => void) | null;
  onerror: (() => void) | null;
  play: ReturnType<typeof vi.fn>;
  pause: ReturnType<typeof vi.fn>;
}

function mockBrowserAudio(
  playImpl?: (audio: MockAudioInstance) => Promise<void>,
  onRevoke?: (url: string) => void,
) {
  const instances: MockAudioInstance[] = [];
  const playSpy = vi.fn((audio: MockAudioInstance): Promise<void> =>
    playImpl ? playImpl(audio) : Promise.resolve(),
  );
  const pauseSpy = vi.fn();

  class MockAudio implements MockAudioInstance {
    public src = '';
    public paused = true;
    public currentTime = 0;
    public playbackRate = 1;
    public onended: (() => void) | null = null;
    public onerror: (() => void) | null = null;

    constructor() {
      instances.push(this);
    }

    public play = vi.fn((): Promise<void> => {
      this.paused = false;
      return playSpy(this);
    });

    public pause = vi.fn(() => {
      this.paused = true;
      pauseSpy();
    });
  }

  vi.stubGlobal('Audio', MockAudio);
  let urlCounter = 0;
  const createObjectURLSpy = vi
    .spyOn(URL, 'createObjectURL')
    .mockImplementation(() => `blob:mock-gen15-tts-${++urlCounter}`);
  const revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation((url) => {
    onRevoke?.(url);
  });

  return { instances, playSpy, pauseSpy, createObjectURLSpy, revokeObjectURLSpy };
}

function createShortExpertReport(verdictVi = 'Bản mệnh ổn định, nhịp tiến vững vàng.'): WebExpertReportViewModel {
  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear: 2026,
    nominalAge: 33,
    headline: {
      archetypeTitleVi: 'Tử Vi tại Dần',
      oneMinuteVerdictVi: verdictVi,
      cucMenhPlainVi: 'Thổ Ngũ Cục nâng đỡ.',
      activeDaiHanSummaryVi: 'Đại hạn ổn định.',
      tuHuyetAlert: {
        palaceName: 'Quan Lộc',
        branchVi: 'Ngọ',
        branchIndex: 6,
        score: 72,
        riskPercent: 20,
        headlineVi: 'Giữ nhịp đều',
        plainReasonVi: 'Tránh vội vàng.',
        remedyVi: 'Ưu tiên từng việc.',
        sourceVi: 'Nam Phái',
      },
    },
    sixAspects: [],
    pastYears: [],
    palaceScores: [],
    monthlyWave: [],
    chapters: [],
    daiHanRoadmap: [],
    qaPresets: {
      topics: [],
      suggestedQuestions: [],
    },
  };
}

const SYNTHETIC_WEST_REQ = {
  name: 'Synthetic West QA',
  date: '1993-05-14',
  time: '09:30',
  timezone: 'Asia/Ho_Chi_Minh',
  tzOffsetMinutes: 420,
  latitudeDeg: 16.0544,
  longitudeDeg: 108.2022,
};

describe('Gen-15 West & Runtime Hardening Suite', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    sacredAudio.setDucked(false, 'default');
    sacredAudio.setDucked(false, 'ai-thay-so');
    sacredAudio.setDucked(false, 'ai-thay-so-browser');
    sacredAudio.setDucked(false, 'daily-briefing');
    sacredAudio.setDucked(false, 'daily-briefing-browser');
    sacredAudio.setEnabled(false);
    vi.doUnmock('../src/styles/chiron-cjk.css');
    vi.resetModules();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // =========================================================================
  // 1. westApi postWestEndpoint body-phase timeout, caller AbortSignal, direct AbortError & 500 fallback
  // =========================================================================
  describe('1. westApi postWestEndpoint body-phase raceWithAbort & error semantics', () => {
    it('throws Vietnamese 15s timeout error when res.json() stalls after fetch resolves', async () => {
      vi.useFakeTimers();
      vi.stubGlobal(
        'fetch',
        vi.fn(() =>
          Promise.resolve({
            ok: true,
            status: 200,
            // Deliberately ignores AbortSignal to verify postWestEndpoint's own raceWithAbort timer
            json: () => new Promise(() => {}),
          } as unknown as Response),
        ),
      );

      let settled = false;
      const errPromise = fetchWestNatal(SYNTHETIC_WEST_REQ).then(
        () => {
          settled = true;
          return null;
        },
        (err: unknown) => {
          settled = true;
          return err;
        },
      );

      await act(async () => {
        await vi.advanceTimersByTimeAsync(14_999);
      });
      expect(settled).toBe(false);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1);
        await Promise.resolve();
      });

      expect(settled).toBe(true);
      const err = await errPromise;
      expect(err).toBeInstanceOf(Error);
      expect((err as Error).message).toBe(
        'Kết nối máy chủ Chiêm Tinh quá thời gian chờ (15 giây). Vui lòng kiểm tra mạng và thử lại.',
      );
    });

    it('propagates AbortError cleanly when caller AbortSignal aborts during a stalled res.json() or when res.json() throws AbortError directly', async () => {
      let jsonMode: 'stall' | 'direct-abort' | 'non-json-500' | 'fast-json' = 'stall';
      vi.stubGlobal(
        'fetch',
        vi.fn(() => {
          if (jsonMode === 'stall') {
            return Promise.resolve({
              ok: true,
              status: 200,
              json: () => new Promise(() => {}),
            } as unknown as Response);
          }
          if (jsonMode === 'direct-abort') {
            return Promise.resolve({
              ok: true,
              status: 200,
              json: () => Promise.reject(new DOMException('Body stream aborted directly', 'AbortError')),
            } as unknown as Response);
          }
          if (jsonMode === 'non-json-500') {
            return Promise.resolve({
              ok: false,
              status: 500,
              json: () => Promise.reject(new SyntaxError('Unexpected token < in JSON')),
            } as unknown as Response);
          }
          return Promise.resolve(
            new Response(JSON.stringify({ ok: true, bodies: [] }), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          );
        }),
      );

      // (a) Caller AbortSignal aborts while res.json() stalls -> propagates AbortError, cleans up listener
      const callerCtrl = new AbortController();
      const removeListenerSpy = vi.spyOn(callerCtrl.signal, 'removeEventListener');
      const stalledPromise = fetchWestNatal(SYNTHETIC_WEST_REQ, callerCtrl.signal).catch((e: unknown) => e);
      await act(async () => {
        await Promise.resolve();
      });
      callerCtrl.abort();
      const stalledErr = await stalledPromise;
      expect(stalledErr).toBeInstanceOf(DOMException);
      expect((stalledErr as DOMException).name).toBe('AbortError');
      expect((stalledErr as DOMException).message).not.toContain('Empty response');
      expect(removeListenerSpy).toHaveBeenCalledWith('abort', expect.any(Function));

      // (b) res.json() directly rejects with AbortError without caller signal -> propagates AbortError (never 'Empty response...')
      jsonMode = 'direct-abort';
      const directAbortErr = await fetchWestNatal(SYNTHETIC_WEST_REQ).catch((e: unknown) => e);
      expect(directAbortErr).toBeInstanceOf(DOMException);
      expect((directAbortErr as DOMException).name).toBe('AbortError');
      expect((directAbortErr as DOMException).message).not.toContain('Empty response');

      // (c) Non-abort JSON parse failure on 500 response -> returns null internally and throws West API status error
      jsonMode = 'non-json-500';
      const serverErr = await fetchWestNatal(SYNTHETIC_WEST_REQ).catch((e: unknown) => e);
      expect(serverErr).toBeInstanceOf(Error);
      expect((serverErr as Error).message).toBe('West API request failed (500)');

      // (d) Fast success also removes caller abort listener cleanly
      jsonMode = 'fast-json';
      const fastCtrl = new AbortController();
      const fastRemoveSpy = vi.spyOn(fastCtrl.signal, 'removeEventListener');
      const okRes = await fetchWestNatal(SYNTHETIC_WEST_REQ, fastCtrl.signal);
      expect(okRes).toEqual({ ok: true, bodies: [] });
      expect(fastRemoveSpy).toHaveBeenCalledWith('abort', expect.any(Function));
    });
  });

  // =========================================================================
  // 2. WestApp explicit recast lifecycle, unmount safety & debounce cancellation
  // =========================================================================
  describe('2. WestApp explicit recast abort on unmount, debounce cancellation & input/mode abort', () => {
    function stubWestFetch(options: {
      holdNextNatal?: () => boolean;
      onDeferredNatal?: (deferred: ReturnType<typeof createDeferred<Response>>, body: Record<string, unknown>, signal?: AbortSignal | null) => void;
    } = {}) {
      const capturedSignals: AbortSignal[] = [];
      const fetchSpy = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const body = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        if (init?.signal) capturedSignals.push(init.signal);

        if (url === '/api/west/natal') {
          if (options.holdNextNatal?.()) {
            const deferred = createDeferred<Response>();
            options.onDeferredNatal?.(deferred, body, init?.signal);
            return deferred.promise;
          }
          return new Response(JSON.stringify(computeWestNatal(body as never)), { status: 200 });
        }
        if (url === '/api/west/transits') {
          return new Response(JSON.stringify(computeWestTransits(body as never)), { status: 200 });
        }
        if (url === '/api/west/synastry') {
          return new Response(JSON.stringify(computeWestSynastry(body as never)), { status: 200 });
        }
        if (url === '/api/west/vedic') {
          return new Response(JSON.stringify(computeWestVedic(body as never)), { status: 200 });
        }
        return new Response('{}', { status: 200 });
      });
      vi.stubGlobal('fetch', fetchSpy);
      return { fetchSpy, capturedSignals };
    }

    it('explicit recast cancels pending 120ms debounce and avoids duplicate fetch', async () => {
      vi.useFakeTimers();
      const { fetchSpy, capturedSignals } = stubWestFetch();

      render(<WestApp onSwitchToEast={vi.fn()} />);

      // Initial 120ms debounce timer is still pending: no fetch has fired yet
      await act(async () => {
        await vi.advanceTimersByTimeAsync(50);
      });
      expect(fetchSpy).toHaveBeenCalledTimes(0);

      // Clicking explicit recast cancels the pending 120ms debounce and fetches immediately
      await act(async () => {
        fireEvent.click(screen.getByTestId('west-recompute-btn'));
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(capturedSignals[0]?.aborted).toBe(false);

      // Advancing well past 120ms must NOT fire the cancelled debounce request
      await act(async () => {
        await vi.advanceTimersByTimeAsync(500);
      });
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('west-natal-wheel-svg')).toBeTruthy();
    });

    it('aborts in-flight explicit recast on unmount with zero post-unmount state updates or warnings', async () => {
      vi.useFakeTimers();
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const pendingDeferreds: Array<ReturnType<typeof createDeferred<Response>>> = [];
      let lastBody: Record<string, unknown> = {};

      const { fetchSpy, capturedSignals } = stubWestFetch({
        holdNextNatal: () => true,
        onDeferredNatal: (d, body) => {
          pendingDeferreds.push(d);
          lastBody = body;
        },
      });

      const { unmount } = render(<WestApp onSwitchToEast={vi.fn()} />);

      // Start an explicit recast before initial debounce fires
      fireEvent.click(screen.getByTestId('west-recompute-btn'));
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      const recastSignal = capturedSignals[0]!;
      expect(recastSignal.aborted).toBe(false);
      expect(screen.getByTestId('west-recompute-btn').getAttribute('aria-busy')).toBe('true');

      // Unmount while explicit recast is still in-flight
      unmount();
      expect(recastSignal.aborted).toBe(true);

      // Even if the underlying fetch resolves late after unmount (ignoring AbortSignal), zero state updates occur
      await act(async () => {
        pendingDeferreds[0]!.resolve(
          new Response(JSON.stringify(computeWestNatal(lastBody as never)), { status: 200 }),
        );
        await Promise.resolve();
        await Promise.resolve();
        await vi.advanceTimersByTimeAsync(500);
      });

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    it('changing inputs or switching mode aborts an in-flight explicit recast and ignores stale resolution', async () => {
      vi.useFakeTimers();
      let holdNext = false;
      const deferreds: Array<{ deferred: ReturnType<typeof createDeferred<Response>>; body: Record<string, unknown> }> = [];
      const { fetchSpy, capturedSignals } = stubWestFetch({
        holdNextNatal: () => holdNext,
        onDeferredNatal: (deferred, body) => {
          deferreds.push({ deferred, body });
        },
      });

      render(<WestApp onSwitchToEast={vi.fn()} />);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(120);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(screen.getByTestId('west-natal-wheel-svg')).toBeTruthy();

      // 1. Start explicit recast while held -> change birth date input -> aborts in-flight recast immediately
      holdNext = true;
      fireEvent.click(screen.getByTestId('west-recompute-btn'));
      const recastInputSignal = capturedSignals.at(-1)!;
      expect(recastInputSignal.aborted).toBe(false);
      expect(screen.getByTestId('west-recompute-btn').getAttribute('aria-busy')).toBe('true');

      fireEvent.change(screen.getByTestId('west-input-date'), { target: { value: '1994-08-20' } });
      expect(recastInputSignal.aborted).toBe(true);

      // Resolving the aborted recast during the 120ms debounce window must not flip loading back to false prematurely
      await act(async () => {
        const stale = deferreds[0]!;
        stale.deferred.resolve(
          new Response(JSON.stringify(computeWestNatal(stale.body as never)), { status: 200 }),
        );
        await Promise.resolve();
      });

      // Let 120ms debounce settle for the new date
      holdNext = false;
      const callsBeforeDebounce = fetchSpy.mock.calls.length;
      await act(async () => {
        await vi.advanceTimersByTimeAsync(120);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(fetchSpy.mock.calls.length).toBe(callsBeforeDebounce + 1);
      expect(screen.getByTestId('west-recompute-btn').getAttribute('aria-busy')).toBe('false');

      // 2. Start another explicit recast while held -> switch mode to Vedic -> aborts in-flight explicit recast
      holdNext = true;
      fireEvent.click(screen.getByTestId('west-recompute-btn'));
      const recastModeSignal = capturedSignals.at(-1)!;
      expect(recastModeSignal.aborted).toBe(false);

      fireEvent.click(screen.getByTestId('west-mode-vedic'));
      expect(recastModeSignal.aborted).toBe(true);

      holdNext = false;
      await act(async () => {
        await vi.advanceTimersByTimeAsync(120);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(screen.getByTestId('west-vedic-panel')).toBeTruthy();

      // 3. Explicit recast in Vedic mode when target date has not changed runs immediately without extra debounce
      const countInVedic = fetchSpy.mock.calls.length;
      await act(async () => {
        fireEvent.click(screen.getByTestId('west-recompute-btn'));
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(fetchSpy.mock.calls.length).toBe(countInVedic + 1);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(300);
      });
      expect(fetchSpy.mock.calls.length).toBe(countInVedic + 1);
    });
  });

  // =========================================================================
  // 3. AiThaySoCard P1-3, P2-1, P2-3, P2-4
  // =========================================================================
  describe('3. AiThaySoCard cloud audio race, onended revocation, OS pause sync & body timeouts', () => {
    it('P1-3: releases cloud audio BEFORE browser fallback on audio.play() rejection so delayed onerror cannot double-trigger', async () => {
      const bundle = createMockBundle('saigon-1968');
      const report = createShortExpertReport('Bản mệnh ổn định.');
      const callOrder: string[] = [];
      let capturedOnError: (() => void) | null = null;

      const { instances, revokeObjectURLSpy } = mockBrowserAudio(
        (audio) => {
          // Capture the handler before releaseCloudAudio nulls audio.onerror to simulate a queued browser error callback
          capturedOnError = audio.onerror;
          return Promise.reject(new DOMException('Playback blocked', 'NotAllowedError'));
        },
        () => callOrder.push('revoke'),
      );
      const { synth } = makeMockSynth(
        [{ name: 'Microsoft NamMinh Online', lang: 'vi-VN', localService: false }],
        () => callOrder.push('speak'),
      );

      vi.stubGlobal(
        'fetch',
        vi.fn(() =>
          Promise.resolve(
            new Response(new Blob(['mp3-data'], { type: 'audio/mpeg' }), {
              status: 200,
              headers: { 'Content-Type': 'audio/mpeg' },
            }),
          ),
        ),
      );

      render(<AiThaySoCard bundle={bundle} report={report} />);
      fireEvent.click(screen.getByTestId('ai-tts-cloud-voice-toggle'));
      fireEvent.click(screen.getByTestId('ai-tts-play-btn'));

      await waitFor(() => {
        expect(synth.speak).toHaveBeenCalledTimes(1);
      });

      expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-gen15-tts-1');
      expect(callOrder.indexOf('revoke')).toBeGreaterThan(-1);
      expect(callOrder.indexOf('speak')).toBeGreaterThan(callOrder.indexOf('revoke'));
      expect(instances[0]?.onerror).toBeNull();
      expect(instances[0]?.src).toBe('');
      expect(screen.getByTestId('ai-tts-play-btn').textContent).toContain('Tạm dừng');

      // Delayed queued onerror firing afterward must be ignored completely (no 2nd speak, no state clobber)
      act(() => {
        capturedOnError?.();
      });
      expect(synth.speak).toHaveBeenCalledTimes(1);
      expect(screen.getByTestId('ai-tts-play-btn').textContent).toContain('Tạm dừng');
    });

    it('P2-1: audio.onended immediately revokes Blob ObjectURL, clears src, unducks & resets state', async () => {
      const bundle = createMockBundle('saigon-1968');
      const report = createShortExpertReport('Bản mệnh ổn định.');
      const { instances, playSpy, revokeObjectURLSpy } = mockBrowserAudio();
      clearSpeechSynthesis();

      vi.stubGlobal(
        'fetch',
        vi.fn(() =>
          Promise.resolve(
            new Response(new Blob(['mp3-data'], { type: 'audio/mpeg' }), {
              status: 200,
              headers: { 'Content-Type': 'audio/mpeg' },
            }),
          ),
        ),
      );

      render(<AiThaySoCard bundle={bundle} report={report} />);
      fireEvent.click(screen.getByTestId('ai-tts-cloud-voice-toggle'));
      fireEvent.click(screen.getByTestId('ai-tts-play-btn'));

      await waitFor(() => {
        expect(playSpy).toHaveBeenCalledTimes(1);
      });
      expect(revokeObjectURLSpy).not.toHaveBeenCalled();
      expect(sacredAudio.isDucked()).toBe(true);
      expect(screen.getByTestId('ai-tts-play-btn').textContent).toContain('Tạm dừng');

      act(() => {
        instances[0]?.onended?.();
      });

      expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-gen15-tts-1');
      expect(instances[0]?.src).toBe('');
      expect(sacredAudio.isDucked()).toBe(false);
      expect(screen.getByTestId('ai-tts-play-btn').textContent).toContain('Nghe Thầy luận');
      expect(screen.queryByTestId('ai-tts-stop-btn')).toBeNull();
    });

    it('P2-3: syncs OS/Bluetooth-paused cloud audio to paused state while preserving currentTime and unducking without stopAudio()', async () => {
      const bundle = createMockBundle('saigon-1968');
      const report = createShortExpertReport('Bản mệnh ổn định.');
      const { instances, playSpy, pauseSpy, revokeObjectURLSpy } = mockBrowserAudio();
      clearSpeechSynthesis();

      const fetchSpy = vi.fn(() =>
        Promise.resolve(
          new Response(new Blob(['mp3-data'], { type: 'audio/mpeg' }), {
            status: 200,
            headers: { 'Content-Type': 'audio/mpeg' },
          }),
        ),
      );
      vi.stubGlobal('fetch', fetchSpy);

      render(<AiThaySoCard bundle={bundle} report={report} />);
      fireEvent.click(screen.getByTestId('ai-tts-cloud-voice-toggle'));
      fireEvent.click(screen.getByTestId('ai-tts-play-btn'));

      await waitFor(() => {
        expect(playSpy).toHaveBeenCalledTimes(1);
      });
      expect(sacredAudio.isDucked()).toBe(true);
      expect(screen.getByTestId('ai-tts-play-btn').textContent).toContain('Tạm dừng');

      // Simulate OS/Bluetooth pausing the underlying audio element externally
      const audio = instances[0]!;
      audio.paused = true;
      audio.currentTime = 14.25;
      pauseSpy.mockClear();

      // Clicking pause syncs React UI to 'paused' without calling stopAudio() (currentTime & blob URL preserved)
      fireEvent.click(screen.getByTestId('ai-tts-play-btn'));
      expect(audio.currentTime).toBe(14.25);
      expect(pauseSpy).not.toHaveBeenCalled();
      expect(revokeObjectURLSpy).not.toHaveBeenCalled();
      expect(sacredAudio.isDucked()).toBe(false);
      expect(screen.getByTestId('ai-tts-play-btn').textContent).toContain('Tiếp tục đọc');

      // Clicking resume continues on the same audio element without refetching
      fireEvent.click(screen.getByTestId('ai-tts-play-btn'));
      await waitFor(() => {
        expect(playSpy).toHaveBeenCalledTimes(2);
      });
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(audio.currentTime).toBe(14.25);
      expect(sacredAudio.isDucked()).toBe(true);
      expect(screen.getByTestId('ai-tts-play-btn').textContent).toContain('Tạm dừng');
    });

    it('P2-4: aborts stalled resp.json() in handleSynthesize and stalled resp.blob()/error resp.json() in handlePlayVoice at 15s timeout', async () => {
      vi.useFakeTimers();
      const bundle = createMockBundle('saigon-1968');
      const report = createShortExpertReport('Bản mệnh ổn định.');
      mockBrowserAudio();
      clearSpeechSynthesis();

      let mode: 'synth-stall-json' | 'tts-stall-blob' | 'tts-stall-err-json' = 'synth-stall-json';
      vi.stubGlobal(
        'fetch',
        vi.fn(() => {
          if (mode === 'synth-stall-json') {
            return Promise.resolve({
              ok: true,
              status: 200,
              headers: new Headers({ 'Content-Type': 'application/json' }),
              json: () => new Promise(() => {}),
            } as unknown as Response);
          }
          if (mode === 'tts-stall-blob') {
            return Promise.resolve({
              ok: true,
              status: 200,
              headers: new Headers({ 'Content-Type': 'audio/mpeg' }),
              blob: () => new Promise(() => {}),
            } as unknown as Response);
          }
          return Promise.resolve({
            ok: false,
            status: 503,
            headers: new Headers({ 'Content-Type': 'application/json' }),
            json: () => new Promise(() => {}),
          } as unknown as Response);
        }),
      );

      render(<AiThaySoCard bundle={bundle} report={report} />);

      // 1. Stalled resp.json() in handleSynthesize
      const synthBtn = screen.getByRole('button', { name: 'Gửi cho AI' }) as HTMLButtonElement;
      fireEvent.click(synthBtn);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(14_999);
      });
      expect(synthBtn.disabled).toBe(true);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(synthBtn.disabled).toBe(false);
      expect(screen.getByText('Kết nối luận giải quá thời gian chờ, vui lòng thử lại sau.')).toBeTruthy();

      // 2. Stalled resp.blob() in handlePlayVoice
      mode = 'tts-stall-blob';
      fireEvent.click(screen.getByTestId('ai-tts-cloud-voice-toggle'));
      const playBtn = screen.getByTestId('ai-tts-play-btn') as HTMLButtonElement;
      fireEvent.click(playBtn);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(14_999);
      });
      expect(playBtn.disabled).toBe(true);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(playBtn.disabled).toBe(false);
      expect(screen.getByText('Kết nối giọng đọc quá thời gian chờ, vui lòng thử lại sau.')).toBeTruthy();

      // 3. Stalled error resp.json() in handlePlayVoice propagates timeout instead of swallowing to {}
      mode = 'tts-stall-err-json';
      fireEvent.click(playBtn);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(15_000);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(playBtn.disabled).toBe(false);
      expect(screen.getByText('Kết nối giọng đọc quá thời gian chờ, vui lòng thử lại sau.')).toBeTruthy();
    });
  });

  // =========================================================================
  // 4. loadClassicalCjkFont single-flight & failure cache reset
  // =========================================================================
  describe('4. loadClassicalCjkFont single-flight caching & rejection retry', () => {
    it('shares one Promise across concurrent calls and resets cache on rejection so retry succeeds', async () => {
      // (a) Concurrent calls share the single Promise and perform only 1 import
      vi.resetModules();
      const deferredCss = createDeferred<Record<string, unknown>>();
      const concurrentMock = vi.fn(() => deferredCss.promise);
      vi.doMock('../src/styles/chiron-cjk.css', concurrentMock);

      const modA = await import('../src/lib/loadClassicalCjkFont');
      const p1 = modA.ensureClassicalCjkFont();
      const p2 = modA.ensureClassicalCjkFont();
      expect(p1).toBe(p2);

      await vi.waitFor(() => {
        expect(concurrentMock).toHaveBeenCalledTimes(1);
      });

      deferredCss.resolve({});
      await Promise.all([p1, p2]);
      await modA.ensureClassicalCjkFont();
      expect(concurrentMock).toHaveBeenCalledTimes(1);

      // (b) Rejected import resets cjkFontPromise to null so a subsequent retry re-imports and succeeds
      vi.resetModules();
      let attempt = 0;
      const retryMock = vi.fn(async () => {
        attempt += 1;
        if (attempt === 1) {
          throw new Error('Simulated CJK CSS load failure');
        }
        return {};
      });
      vi.doMock('../src/styles/chiron-cjk.css', retryMock);

      const modB = await import('../src/lib/loadClassicalCjkFont');
      await expect(modB.ensureClassicalCjkFont()).resolves.toBeUndefined();
      expect(retryMock).toHaveBeenCalledTimes(1);

      await expect(modB.ensureClassicalCjkFont()).resolves.toBeUndefined();
      expect(retryMock).toHaveBeenCalledTimes(2);

      // Cached after successful retry
      await expect(modB.ensureClassicalCjkFont()).resolves.toBeUndefined();
      expect(retryMock).toHaveBeenCalledTimes(2);
    });
  });

  // =========================================================================
  // 5. Runtime Judge #8 & #9 Closure Regressions (50/50)
  // =========================================================================
  describe('5. Runtime Judge #8/#9 Closure: Audio onpause/onplay & Stop Revoke, apiClient & AiThaySoCard Non-Object JSON, FeedbackWidget [] & GlossaryText Retry', () => {
    it('AiThaySoCard syncs external OS audio.onpause/onplay, handles onended after pause/resume, revokes URL on Stop, and shows role=alert on HTTP 200 null JSON', async () => {
      const bundle = createMockBundle('saigon-1968');
      const report = createShortExpertReport('Nội dung ngắn gọn.');
      const revokedUrls: string[] = [];
      let nextBlobId = 1;
      const origCreateObjUrl = URL.createObjectURL;
      const origRevokeObjUrl = URL.revokeObjectURL;
      URL.createObjectURL = vi.fn(() => `blob:test-audio-${nextBlobId++}`);
      URL.revokeObjectURL = vi.fn((u: string) => {
        revokedUrls.push(u);
      });

      const createdAudios: Array<{
        src: string;
        paused: boolean;
        ended: boolean;
        currentTime: number;
        playbackRate: number;
        onended: (() => void) | null;
        onerror: (() => void) | null;
        onpause: (() => void) | null;
        onplay: (() => void) | null;
        play: ReturnType<typeof vi.fn>;
        pause: ReturnType<typeof vi.fn>;
      }> = [];
      const OrigAudio = globalThis.Audio;
      class TrackedMockAudio {
        src = '';
        paused = true;
        ended = false;
        currentTime = 0;
        playbackRate = 1;
        onended: (() => void) | null = null;
        onerror: (() => void) | null = null;
        onpause: (() => void) | null = null;
        onplay: (() => void) | null = null;
        play = vi.fn(async () => {
          this.paused = false;
          this.ended = false;
        });
        pause = vi.fn(() => {
          this.paused = true;
        });
        constructor() {
          createdAudios.push(this);
        }
      }
      globalThis.Audio = TrackedMockAudio as unknown as typeof Audio;

      let synthMode: 'ok' | 'null200' = 'ok';
      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
        const url = String(input);
        if (url.includes('/ai/synthesize')) {
          if (synthMode === 'null200') {
            return new Response('null', { status: 200, headers: { 'Content-Type': 'application/json' } });
          }
          return new Response(
            JSON.stringify({ ok: true, readingMarkdown: '## Luận giải\nNội dung ngắn gọn.', speechText: 'Nội dung ngắn.' }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        return new Response(new Blob(['mp3'], { type: 'audio/mpeg' }), {
          status: 200,
          headers: { 'Content-Type': 'audio/mpeg' },
        });
      });

      try {
        render(<AiThaySoCard bundle={bundle} report={report} readingMode="expert" />);
        fireEvent.click(screen.getByRole('button', { name: 'Gửi cho AI' }));
        await screen.findByText(/Nội dung ngắn gọn/i);

        fireEvent.click(screen.getByTestId('ai-tts-cloud-voice-toggle'));
        fireEvent.click(screen.getByTestId('ai-tts-play-btn'));
        await waitFor(() => {
          expect(createdAudios.length).toBe(1);
          expect(createdAudios[0]!.onpause).toBeTypeOf('function');
          expect(createdAudios[0]!.onplay).toBeTypeOf('function');
          expect(screen.getByTestId('ai-tts-play-btn').textContent).toMatch(/Tạm dừng/i);
        });

        const audio = createdAudios[0]!;
        // External OS/headset pause syncs state to paused without killing URL
        act(() => {
          audio.paused = true;
          audio.onpause?.();
        });
        expect(screen.getByTestId('ai-tts-play-btn').textContent).toMatch(/Tiếp tục/i);

        // External OS/headset play syncs state back to playing
        act(() => {
          audio.paused = false;
          audio.onplay?.();
        });
        expect(screen.getByTestId('ai-tts-play-btn').textContent).toMatch(/Tạm dừng/i);

        // Natural end after pause/resume cycle cleans up & revokes ObjectURL
        act(() => {
          audio.ended = true;
          audio.onended?.();
        });
        expect(revokedUrls).toContain('blob:test-audio-1');

        // Start second playback then click Stop -> revokes ObjectURL immediately
        fireEvent.click(screen.getByTestId('ai-tts-play-btn'));
        await waitFor(() => {
          expect(audio.src).toBe('blob:test-audio-2');
          expect(screen.getByTestId('ai-tts-stop-btn')).toBeTruthy();
          expect(screen.getByTestId('ai-tts-play-btn').textContent).toMatch(/Tạm dừng/i);
        });
        fireEvent.click(screen.getByTestId('ai-tts-stop-btn'));
        expect(revokedUrls).toContain('blob:test-audio-2');

        // HTTP 200 JSON null renders safe fallback message inside role="alert" (no raw TypeError)
        synthMode = 'null200';
        fireEvent.click(screen.getByRole('button', { name: 'Gửi cho AI' }));
        const alertEl = await screen.findByRole('alert');
        expect(alertEl.textContent).not.toMatch(/TypeError|reading 'ok'/i);
      } finally {
        globalThis.Audio = OrigAudio;
        URL.createObjectURL = origCreateObjUrl;
        URL.revokeObjectURL = origRevokeObjUrl;
      }
    });

    it('DailyBriefingCard syncs external OS/headset audio.onpause/onplay and revokes ObjectURL on Stop', async () => {
      const bundle = createMockBundle('saigon-1968');
      const revokedUrls: string[] = [];
      let nextBlobId = 1;
      const origCreateObjUrl = URL.createObjectURL;
      const origRevokeObjUrl = URL.revokeObjectURL;
      URL.createObjectURL = vi.fn(() => `blob:daily-briefing-audio-${nextBlobId++}`);
      URL.revokeObjectURL = vi.fn((u: string) => {
        revokedUrls.push(u);
      });

      const createdAudios: Array<{
        src: string;
        paused: boolean;
        ended: boolean;
        currentTime: number;
        onended: (() => void) | null;
        onerror: (() => void) | null;
        onpause: (() => void) | null;
        onplay: (() => void) | null;
        play: ReturnType<typeof vi.fn>;
        pause: ReturnType<typeof vi.fn>;
      }> = [];
      const OrigAudio = globalThis.Audio;
      class TrackedDailyAudio {
        src = '';
        paused = true;
        ended = false;
        currentTime = 0;
        onended: (() => void) | null = null;
        onerror: (() => void) | null = null;
        onpause: (() => void) | null = null;
        onplay: (() => void) | null = null;
        play = vi.fn(async () => {
          this.paused = false;
          this.ended = false;
        });
        pause = vi.fn(() => {
          this.paused = true;
        });
        constructor() {
          createdAudios.push(this);
        }
      }
      globalThis.Audio = TrackedDailyAudio as unknown as typeof Audio;
      clearSpeechSynthesis();

      vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
        new Response(new Blob(['mp3'], { type: 'audio/mpeg' }), {
          status: 200,
          headers: { 'Content-Type': 'audio/mpeg' },
        }),
      );

      try {
        render(<DailyBriefingCard bundle={bundle} onInspectPalace={vi.fn()} />);
        fireEvent.click(screen.getByTestId('daily-briefing-cloud-voice-toggle'));
        fireEvent.click(screen.getByTestId('daily-briefing-voice-btn'));

        await waitFor(() => {
          expect(createdAudios.length).toBe(1);
          expect(createdAudios[0]!.onpause).toBeTypeOf('function');
          expect(createdAudios[0]!.onplay).toBeTypeOf('function');
          expect(screen.getByTestId('daily-briefing-voice-btn').textContent).toMatch(/Tạm dừng/i);
        });
        expect(sacredAudio.isDucked()).toBe(true);

        const audio = createdAudios[0]!;
        act(() => {
          audio.paused = true;
          audio.onpause?.();
        });
        expect(screen.getByTestId('daily-briefing-voice-btn').textContent).toMatch(/Tiếp tục/i);
        expect(sacredAudio.isDucked()).toBe(false);

        act(() => {
          audio.paused = false;
          audio.onplay?.();
        });
        expect(screen.getByTestId('daily-briefing-voice-btn').textContent).toMatch(/Tạm dừng/i);
        expect(sacredAudio.isDucked()).toBe(true);

        fireEvent.click(screen.getByTestId('daily-briefing-stop-btn'));
        expect(revokedUrls).toContain('blob:daily-briefing-audio-1');
        expect(sacredAudio.isDucked()).toBe(false);
        expect(screen.getByTestId('daily-briefing-voice-btn').textContent).toMatch(/Nghe bản tin/i);
      } finally {
        globalThis.Audio = OrigAudio;
        URL.createObjectURL = origCreateObjUrl;
        URL.revokeObjectURL = origRevokeObjUrl;
      }
    });

    it('requestJson (apiClient) rejects empty/null/array/primitive HTTP 200 JSON with INVALID_JSON, westApi rejects HTTP 200 []/"ok"/primitives, & FeedbackWidget rejects HTTP 200 []', async () => {
      const { fetchHealth, ApiClientError } = await import('../src/lib/apiClient');
      const { FeedbackWidget } = await import('../src/components/FeedbackWidget');

      const badPayloads = ['', 'null', '[]', '"ok"', '123', 'true'] as const;
      let healthBody: string = badPayloads[0];
      let westBody: string = '[]';

      vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
        const url = String(input);
        if (url.includes('/api/health')) {
          return new Response(healthBody, {
            status: 200,
            headers: { 'Content-Type': healthBody ? 'application/json' : 'text/html' },
          });
        }
        if (url.includes('/api/west/')) {
          return new Response(westBody, {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response('[]', { status: 200, headers: { 'Content-Type': 'application/json' } });
      });

      for (const payload of badPayloads) {
        healthBody = payload;
        const err = await fetchHealth().catch((e: unknown) => e);
        expect(err, `apiClient should reject HTTP 200 payload: ${payload}`).toBeInstanceOf(ApiClientError);
        expect((err as InstanceType<typeof ApiClientError>).status).toBe(502);
        expect((err as InstanceType<typeof ApiClientError>).code).toBe('INVALID_JSON');
      }

      for (const payload of ['[]', '"ok"', '123', 'true', 'null'] as const) {
        westBody = payload;
        await expect(
          fetchWestNatal(SYNTHETIC_WEST_REQ),
          `westApi should reject HTTP 200 payload: ${payload}`,
        ).rejects.toThrow(/Empty response/i);
      }

      render(<FeedbackWidget />);
      fireEvent.click(screen.getByRole('button', { name: /Góp ý/i }));
      const textarea = await screen.findByRole('textbox', { name: /Nội dung|Góp ý|Mô tả/i });
      fireEvent.change(textarea, { target: { value: 'Kiểm tra phản hồi mảng JSON rỗng từ máy chủ.' } });
      fireEvent.click(screen.getByTestId('feedback-submit-btn'));
      await screen.findByText(/Không gửi được phản hồi lúc này/i);
    });

    it('GlossaryText resets poisoned dynamic import promise on transient failure and retries cleanly', async () => {
      vi.resetModules();
      (globalThis as { __VM_DISABLE_TEST_GLOSSARY_PRELOAD__?: boolean }).__VM_DISABLE_TEST_GLOSSARY_PRELOAD__ = true;
      let attempts = 0;
      const realGlossary = await vi.importActual<typeof import('../src/lib/hanVietGlossary')>('../src/lib/hanVietGlossary');
      vi.doMock('../src/lib/hanVietGlossary', () => {
        attempts += 1;
        if (attempts === 1) {
          return Promise.reject(new Error('Simulated transient glossary chunk error'));
        }
        return Promise.resolve(realGlossary);
      });

      try {
        const { GlossaryText } = await import('../src/components/ui/GlossaryText');
        const first = render(<GlossaryText text="Cung Mệnh gặp Hóa Lộc." enabled />);
        await act(async () => {
          await Promise.resolve();
          await Promise.resolve();
        });
        expect(first.container.textContent).toContain('Cung Mệnh gặp Hóa Lộc.');
        first.unmount();

        // Second mount retries import and succeeds cleanly
        const second = render(<GlossaryText text="Cung Mệnh gặp Hóa Lộc." enabled />);
        await waitFor(() => {
          expect(attempts).toBeGreaterThanOrEqual(2);
          expect(second.container.querySelectorAll('button').length).toBeGreaterThanOrEqual(1);
        });
        second.unmount();
      } finally {
        delete (globalThis as { __VM_DISABLE_TEST_GLOSSARY_PRELOAD__?: boolean }).__VM_DISABLE_TEST_GLOSSARY_PRELOAD__;
        vi.doUnmock('../src/lib/hanVietGlossary');
      }
    });
  });
});
