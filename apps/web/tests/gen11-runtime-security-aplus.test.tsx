/** @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AgentsGuidePage } from '../src/components/AgentsGuidePage';
import { FeedbackWidget } from '../src/components/FeedbackWidget';
import { TrachNhatTab } from '../src/components/TrachNhatTab';
import { AiThaySoCard } from '../src/components/expert/AiThaySoCard';
import { DailyBriefingCard } from '../src/components/expert/DailyBriefingCard';
import { ReadingAudioPlayer } from '../src/components/plain-reading/ReadingAudioPlayer';
import { sacredAudio } from '../src/lib/sacredAudio';
import { DEFAULT_SACRED_AUDIO_PREFS, SACRED_AUDIO_PREFS_KEY } from '../src/lib/sacredAudioPrefs';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import { ChunkedSpeechPlayer } from '../src/lib/voiceTts';
import type { WebExpertReportViewModel, WebTrachNhatReport } from '../src/types/viewModels';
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

function createAbortRejectingFetch(capturedSignals: AbortSignal[]) {
  return vi.fn((_url: string, init?: RequestInit) => {
    const signal = init?.signal;
    if (signal) capturedSignals.push(signal);
    return new Promise<Response>((_resolve, reject) => {
      if (signal?.aborted) {
        reject(new DOMException('The operation was aborted.', 'AbortError'));
        return;
      }
      signal?.addEventListener(
        'abort',
        () => {
          reject(new DOMException('The operation was aborted.', 'AbortError'));
        },
        { once: true },
      );
    });
  });
}

function createSyntheticProfile(overrides: Partial<BirthProfileState> = {}): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    id: 'synthetic-gen11',
    fullName: 'Trần Quốc Bảo',
    gender: 'male',
    year: 1993,
    month: 5,
    day: 14,
    hour: 9,
    minute: 30,
    birthLocation: 'Đà Nẵng',
    currentLocation: 'Đà Nẵng',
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

function makeMockSynth(voices: Partial<SpeechSynthesisVoice>[]) {
  const utterances: MockSpeechSynthesisUtterance[] = [];
  const synth = {
    speaking: false,
    paused: false,
    speak: vi.fn((u: MockSpeechSynthesisUtterance) => {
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

function mockBrowserAudio(initialPlayImpl?: () => Promise<void>) {
  const instances: MockAudioInstance[] = [];
  let playImpl = initialPlayImpl ?? (() => Promise.resolve());
  const playSpy = vi.fn(() => playImpl());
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

    public play = vi.fn(() => {
      this.paused = false;
      return playSpy();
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
    .mockImplementation(() => `blob:mock-gen11-tts-${++urlCounter}`);
  const revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

  return {
    instances,
    playSpy,
    pauseSpy,
    createObjectURLSpy,
    revokeObjectURLSpy,
    setPlayImpl: (next: () => Promise<void>) => {
      playImpl = next;
    },
  };
}

function createShortExpertReport(verdictVi = 'Bản mệnh ổn định, nhịp tiến vững vàng.'): WebExpertReportViewModel {
  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear: 2026,
    nominalAge: 34,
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

function createMockTrachNhatReport(): WebTrachNhatReport {
  return {
    sha256: 'a'.repeat(64),
    basis: 'SOLAR_TERM_MONTH',
    calendarMode: 'VN_HISTORICAL',
    location: 'Đà Nẵng',
    startDate: '2026-05-01',
    endDate: '2026-05-02',
    activity: 'tong-quat',
    personalized: true,
    totalDaysEvaluated: 2,
    topDays: [],
    days: [
      {
        date: '2026-05-01',
        epochDay: 20574,
        jdn: 2461162,
        lunarDate: {
          year: 2026,
          month: 3,
          day: 15,
          isLeapMonth: false,
          labelVi: '15/03/2026 Âm lịch',
        },
        solarTermVi: 'Cốc Vũ',
        canChiYear: 'Bính Ngọ',
        canChiMonth: 'Nhâm Thìn',
        canChiDay: 'Giáp Tý',
        dayStemIndex: 0,
        dayBranchIndex: 0,
        baziMonthBranchIndex: 4,
        truc12: {
          index: 8,
          id: 'thanh',
          nameVi: 'Thành',
          hanZi: '成',
          rating: 'CAT',
          isNguyetPha: false,
          summaryVi: 'Thuận cho việc khởi sự.',
        },
        tu28: {
          index: 0,
          nameVi: 'Giác',
          hanZi: '角',
          fullNameVi: 'Giác Mộc Giao',
          elementVi: 'Mộc',
          quadrantVi: 'Thanh Long',
          rating: 'CAT',
          summaryVi: 'Hanh thông, ổn định.',
        },
        hoangDaoDay: true,
        hoangDaoGodIndex: 0,
        hoangDaoGodVi: 'Thanh Long',
        hoangDaoHours: [
          {
            branchIndex: 0,
            branchVi: 'Tý',
            canChiVi: 'Giáp Tý',
            timeRange: '23:00–01:00',
            godVi: 'Kim Quỹ',
            isPersonalClash: false,
          },
        ],
        taboos: [],
        score: 86,
        tierVi: 'Đại Cát',
        clashReasons: [],
        auspiciousReasons: ['Ngày Hoàng Đạo Thanh Long'],
      },
    ],
  };
}

interface MockAudioContextHandle {
  ctx: {
    state: AudioContextState;
    currentTime: number;
    destination: Record<string, never>;
    onstatechange: (() => void) | null;
    suspend: ReturnType<typeof vi.fn>;
    resume: ReturnType<typeof vi.fn>;
    createOscillator: ReturnType<typeof vi.fn>;
    createGain: ReturnType<typeof vi.fn>;
  };
  oscillators: Array<{ start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }>;
  suspend: ReturnType<typeof vi.fn>;
  resume: ReturnType<typeof vi.fn>;
  setState: (next: AudioContextState) => void;
}

const trackedMockAudioContexts: MockAudioContextHandle[] = [];

function createMockAudioContext(
  initialState: AudioContextState = 'running',
  options: { resumeResolvesToRunning?: boolean } = {},
): MockAudioContextHandle {
  let state: AudioContextState = initialState;
  const oscillators: Array<{ start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }> = [];
  const suspend = vi.fn(async () => {
    state = 'suspended';
  });
  const resume = vi.fn(async () => {
    if (options.resumeResolvesToRunning !== false) {
      state = 'running';
    }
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
    onstatechange: null as (() => void) | null,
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
      },
      connect: vi.fn(),
    })),
  };

  const handle: MockAudioContextHandle = {
    ctx,
    oscillators,
    suspend,
    resume,
    setState: (next: AudioContextState) => {
      state = next;
    },
  };
  trackedMockAudioContexts.push(handle);
  return handle;
}

describe('Gen-11 Runtime Hardening & Security A+ Suite', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    for (const handle of trackedMockAudioContexts.splice(0)) {
      handle.setState('closed');
      handle.ctx.onstatechange?.();
    }
    sacredAudio.stopCharge();
    sacredAudio.setDucked(false, 'default');
    sacredAudio.setDucked(false, 'reading-player');
    sacredAudio.setDucked(false, 'daily-briefing');
    sacredAudio.setDucked(false, 'daily-briefing-browser');
    sacredAudio.setDucked(false, 'ai-thay-so');
    sacredAudio.setDucked(false, 'ai-thay-so-browser');
    sacredAudio.setEnabled(false);
    sacredAudio.setScene('sanctuary');
    sacredAudio.updatePrefs({ ...DEFAULT_SACRED_AUDIO_PREFS });
    window.localStorage.clear();
    window.localStorage.removeItem(SACRED_AUDIO_PREFS_KEY);
    document.body.style.overflow = '';
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // =========================================================================
  // (a) FeedbackWidget.handleSubmit abort on Escape close and unmount
  // =========================================================================
  describe('(a) FeedbackWidget.handleSubmit abort on Escape close & unmount', () => {
    it('aborts in-flight submission on Escape close, ignores stale responses, and unlocks submit button on reopen', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const capturedSignals: AbortSignal[] = [];
      const deferreds: Array<ReturnType<typeof createDeferred<Response>>> = [];
      const fetchSpy = vi.fn((_url: string, init?: RequestInit) => {
        if (init?.signal) capturedSignals.push(init.signal);
        const d = createDeferred<Response>();
        deferreds.push(d);
        return d.promise;
      });
      vi.stubGlobal('fetch', fetchSpy);

      render(<FeedbackWidget showFloatingButton={true} />);

      // Open modal, enter message, and submit
      fireEvent.click(screen.getByTestId('floating-feedback-btn'));
      fireEvent.change(screen.getByTestId('feedback-message-input'), {
        target: { value: 'Kiểm thử hủy gửi khi đóng hộp thoại.' },
      });
      fireEvent.click(screen.getByTestId('feedback-submit-btn'));

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(capturedSignals[0]?.aborted).toBe(false);
      expect((screen.getByTestId('feedback-submit-btn') as HTMLButtonElement).disabled).toBe(true);

      // Close modal via Escape keydown -> aborts in-flight request and clears submitting
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(capturedSignals[0]?.aborted).toBe(true);
      expect(screen.queryByTestId('feedback-modal')).toBeNull();

      // Late resolution of stale fetch must produce zero stale state updates or warnings
      await act(async () => {
        deferreds[0]!.resolve(
          new Response(JSON.stringify({ ok: true, referenceId: 'FB-STALE' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
        await Promise.resolve();
        await Promise.resolve();
      });

      // Reopen modal -> submit button is unlocked and no stale success banner appears
      fireEvent.click(screen.getByTestId('floating-feedback-btn'));
      const reopenedSubmit = screen.getByTestId('feedback-submit-btn') as HTMLButtonElement;
      expect(reopenedSubmit.disabled).toBe(false);
      expect(screen.queryByTestId('feedback-success')).toBeNull();
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    it('aborts in-flight submission on unmount with zero post-unmount state updates', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const capturedSignals: AbortSignal[] = [];
      const deferred = createDeferred<Response>();
      vi.stubGlobal(
        'fetch',
        vi.fn((_url: string, init?: RequestInit) => {
          if (init?.signal) capturedSignals.push(init.signal);
          return deferred.promise;
        }),
      );

      const { unmount } = render(<FeedbackWidget showFloatingButton={true} />);
      fireEvent.click(screen.getByTestId('floating-feedback-btn'));
      fireEvent.change(screen.getByTestId('feedback-message-input'), {
        target: { value: 'Kiểm thử hủy gửi khi unmount component.' },
      });
      fireEvent.click(screen.getByTestId('feedback-submit-btn'));

      expect(capturedSignals[0]?.aborted).toBe(false);
      unmount();
      expect(capturedSignals[0]?.aborted).toBe(true);

      await act(async () => {
        deferred.reject(new Error('Network fail after unmount'));
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });
  });

  // =========================================================================
  // (b) ChunkedSpeechPlayer + component ducking isolation
  // =========================================================================
  describe('(b) ChunkedSpeechPlayer + real component ducking isolation', () => {
    it('enforces per-owner duckSourceId and prevents idle stop()/dispose() from unducking another active player', () => {
      makeMockSynth([{ name: 'Microsoft NamMinh Local', lang: 'vi-VN', localService: true }]);
      const setDuckedSpy = vi.spyOn(sacredAudio, 'setDucked');

      const playerA = new ChunkedSpeechPlayer({ duckSourceId: 'reading-player' });
      const playerIdleOther = new ChunkedSpeechPlayer({}, 'daily-briefing-browser');
      const playerIdleSameOwner = new ChunkedSpeechPlayer({ duckSourceId: 'reading-player' });

      // Idle stop/dispose before any playback must NEVER call setDucked
      playerIdleOther.stop();
      playerIdleOther.dispose();
      playerIdleSameOwner.stop();
      playerIdleSameOwner.dispose();
      expect(setDuckedSpy).not.toHaveBeenCalled();

      // Start playerA -> ducks with 'reading-player'
      expect(playerA.speak('Đoạn văn bản ngắn kiểm thử giữ âm nền.', { voice: 'nam-minh' })).toBe(true);
      expect(setDuckedSpy).toHaveBeenCalledWith(true, 'reading-player');
      expect(sacredAudio.isDucked()).toBe(true);

      // Idle stop/dispose on sibling OR same-ID idle players must NOT call setDucked or clobber active ducking
      setDuckedSpy.mockClear();
      playerIdleOther.stop();
      playerIdleOther.dispose();
      playerIdleSameOwner.stop();
      playerIdleSameOwner.dispose();
      expect(setDuckedSpy).not.toHaveBeenCalled();
      expect(sacredAudio.isDucked()).toBe(true);

      // Pause/resume/dispose on active playerA toggles 'reading-player' cleanly
      playerA.pause();
      expect(setDuckedSpy).toHaveBeenLastCalledWith(false, 'reading-player');
      expect(sacredAudio.isDucked()).toBe(false);

      playerA.resume();
      expect(setDuckedSpy).toHaveBeenLastCalledWith(true, 'reading-player');
      expect(sacredAudio.isDucked()).toBe(true);

      playerA.dispose();
      expect(setDuckedSpy).toHaveBeenLastCalledWith(false, 'reading-player');
      expect(sacredAudio.isDucked()).toBe(false);
    });

    it('keeps ReadingAudioPlayer ducking intact when idle DailyBriefingCard and AiThaySoCard rerender, stop, or unmount', () => {
      makeMockSynth([{ name: 'Microsoft NamMinh Local', lang: 'vi-VN', localService: true }]);
      const bundleA = createMockBundle('saigon-1968');
      const bundleB = { ...createMockBundle('hanoi-hcmc-1996'), chartSha256: 'd'.repeat(64) };
      const report = createShortExpertReport();

      const dailyView = render(<DailyBriefingCard bundle={bundleA} onInspectPalace={vi.fn()} />);
      const aiView = render(<AiThaySoCard bundle={bundleA} report={report} />);
      const readingView = render(
        <ReadingAudioPlayer
          id="reading-full"
          label="Đọc bài luận"
          text="Đoạn luận giải mẫu để kiểm tra tách biệt kênh giảm âm lượng."
          variant="bar"
          activeAudioId={null}
          onActiveAudioChange={vi.fn()}
          testId="reading-audio"
        />,
      );

      // Initialize DailyBriefingCard & AiThaySoCard speechPlayerRefs then stop them so they are idle with live player instances
      fireEvent.click(screen.getByTestId('daily-briefing-voice-btn'));
      fireEvent.click(screen.getByTestId('daily-briefing-stop-btn'));
      fireEvent.click(screen.getByTestId('ai-tts-play-btn'));
      fireEvent.click(screen.getByTestId('ai-tts-stop-btn'));
      expect(sacredAudio.isDucked()).toBe(false);

      // Now start ReadingAudioPlayer -> ducks sacredAudio under 'reading-player'
      fireEvent.click(screen.getByTestId('reading-audio-toggle'));
      expect(screen.getByTestId('reading-audio').getAttribute('data-audio-state')).toBe('playing');
      expect(sacredAudio.isDucked()).toBe(true);

      const setDuckedSpy = vi.spyOn(sacredAudio, 'setDucked');

      // Rerendering idle DailyBriefingCard & AiThaySoCard (chartSha256 change calls stopSpeech/stopAudio) must NOT unduck ReadingAudioPlayer
      dailyView.rerender(<DailyBriefingCard bundle={bundleB} onInspectPalace={vi.fn()} />);
      aiView.rerender(<AiThaySoCard bundle={bundleB} report={report} />);
      expect(sacredAudio.isDucked()).toBe(true);
      expect(setDuckedSpy).not.toHaveBeenCalledWith(false, 'reading-player');
      expect(setDuckedSpy).not.toHaveBeenCalledWith(false, 'default');
      expect(setDuckedSpy).not.toHaveBeenCalledWith(false, 'daily-briefing-browser');
      expect(setDuckedSpy).not.toHaveBeenCalledWith(false, 'ai-thay-so-browser');

      // Unmounting idle DailyBriefingCard & AiThaySoCard (calling speechPlayerRef.current.dispose()) must NOT unduck ReadingAudioPlayer
      dailyView.unmount();
      aiView.unmount();
      expect(sacredAudio.isDucked()).toBe(true);
      expect(setDuckedSpy).not.toHaveBeenCalledWith(false, 'reading-player');
      expect(setDuckedSpy).not.toHaveBeenCalledWith(false, 'daily-briefing-browser');
      expect(setDuckedSpy).not.toHaveBeenCalledWith(false, 'ai-thay-so-browser');

      // Stopping ReadingAudioPlayer releases 'reading-player'
      fireEvent.click(screen.getByTestId('reading-audio-stop'));
      expect(sacredAudio.isDucked()).toBe(false);
      readingView.unmount();
    });
  });

  // =========================================================================
  // (c) AiThaySoCard /ai/synthesize & DailyBriefingCard/AiThaySoCard /ai/tts
  // =========================================================================
  describe('(c) AiThaySoCard & DailyBriefingCard AbortController, 15s timeout, paused resume staleness & onerror revocation', () => {
    it('AiThaySoCard /ai/synthesize aborts prior request on rapid double-click in one act, chartSha256 change, and unmount', async () => {
      const bundleA = createMockBundle('saigon-1968');
      const bundleB = { ...createMockBundle('hanoi-hcmc-1996'), chartSha256: '1'.repeat(64) };
      const report = createShortExpertReport();

      const abortSpy = vi.spyOn(AbortController.prototype, 'abort');
      const capturedSignals: AbortSignal[] = [];
      const deferreds: Array<ReturnType<typeof createDeferred<Response>>> = [];
      const fetchSpy = vi.fn((_url: string, init?: RequestInit) => {
        if (init?.signal) capturedSignals.push(init.signal);
        const d = createDeferred<Response>();
        deferreds.push(d);
        return d.promise;
      });
      vi.stubGlobal('fetch', fetchSpy);

      const { rerender, unmount } = render(<AiThaySoCard bundle={bundleA} report={report} />);
      const sendBtn = screen.getByRole('button', { name: 'Gửi cho AI' }) as HTMLButtonElement;

      // Two synchronous clicks in ONE act(...) before disabled re-render commits
      await act(async () => {
        fireEvent.click(sendBtn);
        fireEvent.click(sendBtn);
        await Promise.resolve();
        await Promise.resolve();
      });

      // First request aborted synchronously before reaching fetch; only second request hits fetch
      expect(abortSpy).toHaveBeenCalledTimes(1);
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(capturedSignals[0]?.aborted).toBe(false);
      expect(sendBtn.disabled).toBe(true);

      await act(async () => {
        deferreds[0]!.resolve(
          new Response(JSON.stringify({ ok: true, readingMarkdown: 'Luận giải hợp lệ.' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(screen.getByText('Luận giải hợp lệ.')).toBeTruthy();
      expect(sendBtn.disabled).toBe(false);

      // Request #2 -> aborted on chartSha256 change
      await act(async () => {
        fireEvent.click(sendBtn);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(capturedSignals[1]?.aborted).toBe(false);

      rerender(<AiThaySoCard bundle={bundleB} report={report} />);
      expect(capturedSignals[1]?.aborted).toBe(true);
      expect(sendBtn.disabled).toBe(false);

      // Request #3 -> aborted on unmount
      await act(async () => {
        fireEvent.click(sendBtn);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(fetchSpy).toHaveBeenCalledTimes(3);
      expect(capturedSignals[2]?.aborted).toBe(false);

      unmount();
      expect(capturedSignals[2]?.aborted).toBe(true);
    });

    it('AiThaySoCard /ai/synthesize enforces 15_000ms abort timeout and cleans up timer on fast completion', async () => {
      vi.useFakeTimers();
      const bundle = createMockBundle('saigon-1968');
      const report = createShortExpertReport();
      const capturedSignals: AbortSignal[] = [];
      let rejectNextMode: 'hang' | 'fast' = 'hang';
      const abortFetch = createAbortRejectingFetch(capturedSignals);

      const fetchSpy = vi.fn((url: string, init?: RequestInit) => {
        if (rejectNextMode === 'hang') {
          return abortFetch(url, init);
        }
        if (init?.signal) capturedSignals.push(init.signal);
        return Promise.resolve(
          new Response(JSON.stringify({ ok: true, readingMarkdown: 'Luận giải phản hồi nhanh.' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
        );
      });
      vi.stubGlobal('fetch', fetchSpy);

      render(<AiThaySoCard bundle={bundle} report={report} />);
      const sendBtn = screen.getByRole('button', { name: 'Gửi cho AI' }) as HTMLButtonElement;

      await act(async () => {
        fireEvent.click(sendBtn);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(sendBtn.disabled).toBe(true);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(14_999);
      });
      expect(capturedSignals[0]?.aborted).toBe(false);
      expect(sendBtn.disabled).toBe(true);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(1);
        await Promise.resolve();
      });
      expect(capturedSignals[0]?.aborted).toBe(true);
      expect(sendBtn.disabled).toBe(false);
      expect(screen.getByText('Kết nối luận giải quá thời gian chờ, vui lòng thử lại sau.')).toBeTruthy();

      // Fast completion cleans up abort timer
      rejectNextMode = 'fast';
      const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');
      await act(async () => {
        fireEvent.click(sendBtn);
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(clearTimeoutSpy).toHaveBeenCalled();
      expect(screen.getByText('Luận giải phản hồi nhanh.')).toBeTruthy();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(20_000);
      });
      expect(capturedSignals[1]?.aborted).toBe(false);
      expect(screen.queryByText('Kết nối luận giải quá thời gian chờ, vui lòng thử lại sau.')).toBeNull();
    });

    it('DailyBriefingCard /ai/tts enforces 15s timeout, guards paused cloud resume staleness, and revokes ObjectURL immediately on audio.onerror', async () => {
      vi.useFakeTimers();
      const bundleA = createMockBundle('saigon-1968');
      const bundleB = { ...createMockBundle('hanoi-hcmc-1996'), chartSha256: '2'.repeat(64) };
      const audioMock = mockBrowserAudio();
      makeMockSynth([{ name: 'Microsoft NamMinh Online', lang: 'vi-VN', localService: false }]);

      const capturedSignals: AbortSignal[] = [];
      let fetchMode: 'hang' | 'ok' = 'hang';
      const abortFetch = createAbortRejectingFetch(capturedSignals);
      vi.stubGlobal(
        'fetch',
        vi.fn((url: string, init?: RequestInit) => {
          if (fetchMode === 'hang') return abortFetch(url, init);
          if (init?.signal) capturedSignals.push(init.signal);
          return Promise.resolve(
            new Response(new Blob(['daily-mp3'], { type: 'audio/mpeg' }), {
              status: 200,
              headers: { 'Content-Type': 'audio/mpeg' },
            }),
          );
        }),
      );

      const { rerender } = render(<DailyBriefingCard bundle={bundleA} onInspectPalace={vi.fn()} />);
      fireEvent.click(screen.getByTestId('daily-briefing-cloud-voice-toggle'));
      const voiceBtn = screen.getByTestId('daily-briefing-voice-btn') as HTMLButtonElement;

      // 15s timeout aborts fetch, unlocks button, and falls back to browser speech
      fireEvent.click(voiceBtn);
      expect(voiceBtn.disabled).toBe(true);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(14_999);
      });
      expect(capturedSignals[0]?.aborted).toBe(false);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1);
        await Promise.resolve();
      });
      expect(capturedSignals[0]?.aborted).toBe(true);
      expect(voiceBtn.disabled).toBe(false);
      fireEvent.click(screen.getByTestId('daily-briefing-stop-btn'));

      // Fast completion cleans up timer and tests immediate onerror revocation + paused resume staleness
      fetchMode = 'ok';
      const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');
      await act(async () => {
        fireEvent.click(voiceBtn);
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(clearTimeoutSpy).toHaveBeenCalled();
      expect(audioMock.instances).toHaveLength(1);
      expect(audioMock.createObjectURLSpy).toHaveBeenCalledTimes(1);

      // Trigger audio.onerror -> MUST revoke ObjectURL immediately before any next play or unmount
      audioMock.revokeObjectURLSpy.mockClear();
      act(() => {
        audioMock.instances[0]!.onerror?.();
      });
      expect(audioMock.revokeObjectURLSpy).toHaveBeenCalledTimes(1);
      expect(audioMock.revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-gen11-tts-1');
      expect(audioMock.instances[0]!.src).toBe('');
      expect(audioMock.instances[0]!.onerror).toBeNull();
      fireEvent.click(screen.getByTestId('daily-briefing-stop-btn'));

      // Start cloud audio again -> pause -> resume while play() pends -> change chartSha256 before play() resolves
      await act(async () => {
        fireEvent.click(voiceBtn);
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(voiceBtn.textContent).toContain('Tạm dừng');
      fireEvent.click(voiceBtn);
      expect(voiceBtn.textContent).toContain('Tiếp tục');

      const resumeDeferred = createDeferred<void>();
      audioMock.setPlayImpl(() => resumeDeferred.promise);
      audioMock.pauseSpy.mockClear();
      fireEvent.click(voiceBtn);

      rerender(<DailyBriefingCard bundle={bundleB} onInspectPalace={vi.fn()} />);

      await act(async () => {
        resumeDeferred.resolve(undefined);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(audioMock.pauseSpy).toHaveBeenCalled();
      expect(sacredAudio.isDucked()).toBe(false);
      expect(screen.getByTestId('daily-briefing-voice-btn').textContent).toContain('Nghe bản tin');

      // Also verify rejected resume after chartSha256 change bails silently without resetting new chart state
      await act(async () => {
        audioMock.setPlayImpl(() => Promise.resolve());
        fireEvent.click(voiceBtn);
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
      });
      fireEvent.click(voiceBtn); // pause
      const resumeRejectDeferred = createDeferred<void>();
      audioMock.setPlayImpl(() => resumeRejectDeferred.promise);
      fireEvent.click(voiceBtn);
      const bundleC = { ...createMockBundle('saigon-1968'), chartSha256: '4'.repeat(64) };
      rerender(<DailyBriefingCard bundle={bundleC} onInspectPalace={vi.fn()} />);

      await act(async () => {
        resumeRejectDeferred.reject(new Error('Autoplay interrupted after chart change'));
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(sacredAudio.isDucked()).toBe(false);
      expect(screen.getByTestId('daily-briefing-voice-btn').textContent).toContain('Nghe bản tin');
    });

    it('AiThaySoCard /ai/tts enforces 15s timeout, guards paused cloud resume staleness (chart + voice change), and revokes ObjectURL immediately on audio.onerror', async () => {
      vi.useFakeTimers();
      const bundleA = createMockBundle('saigon-1968');
      const bundleB = { ...createMockBundle('hanoi-hcmc-1996'), chartSha256: '3'.repeat(64) };
      const report = createShortExpertReport('Luận ngắn để kiểm thử TTS đám mây.');
      const audioMock = mockBrowserAudio();
      clearSpeechSynthesis();

      const capturedSignals: AbortSignal[] = [];
      let fetchMode: 'hang' | 'ok' = 'hang';
      const abortFetch = createAbortRejectingFetch(capturedSignals);
      vi.stubGlobal(
        'fetch',
        vi.fn((url: string, init?: RequestInit) => {
          if (fetchMode === 'hang') return abortFetch(url, init);
          if (init?.signal) capturedSignals.push(init.signal);
          return Promise.resolve(
            new Response(new Blob(['ai-tts-mp3'], { type: 'audio/mpeg' }), {
              status: 200,
              headers: { 'Content-Type': 'audio/mpeg' },
            }),
          );
        }),
      );

      const { rerender } = render(<AiThaySoCard bundle={bundleA} report={report} />);
      fireEvent.click(screen.getByTestId('ai-tts-cloud-voice-toggle'));
      const playBtn = screen.getByTestId('ai-tts-play-btn') as HTMLButtonElement;

      // 15s timeout on /ai/tts -> unlocks button and displays Vietnamese timeout error when browser fallback unavailable
      fireEvent.click(playBtn);
      expect(playBtn.disabled).toBe(true);
      await act(async () => {
        await vi.advanceTimersByTimeAsync(15_000);
        await Promise.resolve();
      });
      expect(capturedSignals[0]?.aborted).toBe(true);
      expect(playBtn.disabled).toBe(false);
      expect(screen.getByText('Kết nối giọng đọc quá thời gian chờ, vui lòng thử lại sau.')).toBeTruthy();
      expect(sacredAudio.isDucked()).toBe(false);

      // Immediate audio.onerror ObjectURL revocation (before next play or unmount)
      fetchMode = 'ok';
      const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');
      await act(async () => {
        fireEvent.click(playBtn);
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(clearTimeoutSpy).toHaveBeenCalled();
      audioMock.revokeObjectURLSpy.mockClear();
      act(() => {
        audioMock.instances[0]!.onerror?.();
      });
      expect(audioMock.revokeObjectURLSpy).toHaveBeenCalledTimes(1);
      expect(audioMock.revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-gen11-tts-1');
      expect(audioMock.instances[0]!.src).toBe('');
      expect(audioMock.instances[0]!.onerror).toBeNull();

      // Paused cloud resume staleness #1: chartSha256 changes while play() is pending
      await act(async () => {
        fireEvent.click(playBtn);
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
      });
      fireEvent.click(playBtn); // pause
      expect(playBtn.textContent).toContain('Tiếp tục đọc');

      const resumeChartDeferred = createDeferred<void>();
      audioMock.setPlayImpl(() => resumeChartDeferred.promise);
      audioMock.pauseSpy.mockClear();
      fireEvent.click(playBtn);
      rerender(<AiThaySoCard bundle={bundleB} report={report} />);

      await act(async () => {
        resumeChartDeferred.resolve(undefined);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(audioMock.pauseSpy).toHaveBeenCalled();
      expect(sacredAudio.isDucked()).toBe(false);
      expect(playBtn.textContent).toContain('Nghe Thầy luận');

      // Paused cloud resume staleness #2: voice changes while play() is pending
      audioMock.setPlayImpl(() => Promise.resolve());
      await act(async () => {
        fireEvent.click(playBtn);
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
      });
      fireEvent.click(playBtn); // pause
      expect(playBtn.textContent).toContain('Tiếp tục đọc');

      const resumeVoiceDeferred = createDeferred<void>();
      audioMock.setPlayImpl(() => resumeVoiceDeferred.promise);
      audioMock.pauseSpy.mockClear();
      fireEvent.click(playBtn);
      fireEvent.change(screen.getByLabelText('Giọng đọc Thầy Số'), { target: { value: 'hoai-my' } });

      await act(async () => {
        resumeVoiceDeferred.resolve(undefined);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(audioMock.pauseSpy).toHaveBeenCalled();
      expect(sacredAudio.isDucked()).toBe(false);
      expect(playBtn.textContent).toContain('Nghe Thầy luận');

      // Paused cloud resume staleness #3: rejected play() after chart/voice change must NOT emit stale error
      audioMock.setPlayImpl(() => Promise.resolve());
      await act(async () => {
        fireEvent.click(playBtn);
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
      });
      fireEvent.click(playBtn); // pause
      const resumeRejectDeferred = createDeferred<void>();
      audioMock.setPlayImpl(() => resumeRejectDeferred.promise);
      fireEvent.click(playBtn);
      fireEvent.change(screen.getByLabelText('Giọng đọc Thầy Số'), { target: { value: 'nam-minh' } });

      await act(async () => {
        resumeRejectDeferred.reject(new Error('Play rejected after voice switch'));
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(sacredAudio.isDucked()).toBe(false);
      expect(screen.queryByText('Không phát được âm thanh trên trình duyệt này.')).toBeNull();
    });
  });

  // =========================================================================
  // (d) sacredAudio suspended SFX guard & closed context recovery
  // =========================================================================
  describe('(d) sacredAudio suspended SFX oscillator guard & closed AudioContext recovery', () => {
    it('schedules zero oscillators across all 9 SFX methods while AudioContext.state === suspended, then schedules when running', () => {
      vi.useFakeTimers();
      const mockAudio = createMockAudioContext('suspended', { resumeResolvesToRunning: false });
      class MockAudioContext {
        constructor() {
          return mockAudio.ctx as unknown as MockAudioContext;
        }
      }
      vi.stubGlobal('AudioContext', MockAudioContext);

      sacredAudio.updatePrefs({ bgmEnabled: false, sfxEnabled: true, sfxVolume: 0.8 });
      sacredAudio.setEnabled(true);

      vi.advanceTimersByTime(300);
      sacredAudio.playScrollBambooTick();
      sacredAudio.playHoverGlint(2);
      sacredAudio.playSwipeWhoosh(1);
      sacredAudio.playBronzeDetent();
      sacredAudio.playWoodblockTap();
      sacredAudio.playBellHarmonic(1);
      sacredAudio.startSealCharge();
      sacredAudio.playSealImpact();
      sacredAudio.playCoinBounce(0.75);

      expect(mockAudio.ctx.createOscillator).not.toHaveBeenCalled();
      expect(mockAudio.oscillators).toHaveLength(0);
      expect(sacredAudio.isPlaying()).toBe(false);

      // Once AudioContext transitions to 'running', all 9 SFX methods schedule oscillators
      mockAudio.setState('running');
      vi.advanceTimersByTime(300);

      const callsToVerify: Array<() => void> = [
        () => sacredAudio.playScrollBambooTick(),
        () => sacredAudio.playHoverGlint(2),
        () => sacredAudio.playSwipeWhoosh(1),
        () => sacredAudio.playBronzeDetent(),
        () => sacredAudio.playWoodblockTap(),
        () => sacredAudio.playBellHarmonic(1),
        () => sacredAudio.startSealCharge(),
        () => sacredAudio.playSealImpact(),
        () => sacredAudio.playCoinBounce(0.75),
      ];

      for (const invoke of callsToVerify) {
        const before = mockAudio.oscillators.length;
        invoke();
        expect(mockAudio.oscillators.length).toBeGreaterThan(before);
      }
    });

    it('recovers from closed AudioContext via onstatechange and visibilitychange visible', () => {
      const contexts: MockAudioContextHandle[] = [];
      const AudioCtxCtor = vi.fn(function MockAudioContextCtor() {
        const h = createMockAudioContext('running');
        contexts.push(h);
        return h.ctx as unknown as AudioContext;
      });
      vi.stubGlobal('AudioContext', AudioCtxCtor);

      sacredAudio.updatePrefs({ bgmEnabled: false, sfxEnabled: true, sfxVolume: 0.8 });
      sacredAudio.setEnabled(true);
      expect(AudioCtxCtor).toHaveBeenCalledTimes(1);

      // Case 1: onstatechange transitions ctx1 to 'closed' while seal charge is active -> stops charge & recreates ctx2 on next SFX
      sacredAudio.startSealCharge();
      expect(sacredAudio.isPlaying()).toBe(true);
      const chargeOsc = contexts[0]!.oscillators[0]!;

      contexts[0]!.setState('closed');
      contexts[0]!.ctx.onstatechange?.();
      expect(chargeOsc.stop).toHaveBeenCalled();
      expect(sacredAudio.isPlaying()).toBe(false);

      sacredAudio.playWoodblockTap();
      expect(AudioCtxCtor).toHaveBeenCalledTimes(2);
      expect(contexts[1]!.oscillators.length).toBeGreaterThanOrEqual(1);

      // Case 2: ctx2 becomes 'closed' without onstatechange -> visibilitychange 'visible' recovers by creating ctx3
      contexts[1]!.setState('closed');
      const origVis = Object.getOwnPropertyDescriptor(document, 'visibilityState');
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
      try {
        document.dispatchEvent(new Event('visibilitychange'));
      } finally {
        if (origVis) Object.defineProperty(document, 'visibilityState', origVis);
        else delete (document as unknown as Record<string, unknown>).visibilityState;
      }

      expect(AudioCtxCtor).toHaveBeenCalledTimes(3);
      sacredAudio.playWoodblockTap();
      expect(contexts[2]!.oscillators.length).toBeGreaterThanOrEqual(1);
    });
  });

  // =========================================================================
  // (e) TrachNhatTab & AgentsGuidePage copy-timer cleanup & false guard
  // =========================================================================
  describe('(e) TrachNhatTab & AgentsGuidePage copy-timer unmount cleanup & copyTextWithFallback false guard', () => {
    it('TrachNhatTab guards against failed copy (stays Sao chép mã kiểm chứng) and clears copy timer on unmount', async () => {
      vi.useFakeTimers();
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const profile = createSyntheticProfile();
      const mockReport = createMockTrachNhatReport();

      vi.stubGlobal(
        'fetch',
        vi.fn().mockImplementation(() =>
          Promise.resolve(
            new Response(JSON.stringify(mockReport), {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            }),
          ),
        ),
      );

      const writeTextSpy = vi.fn().mockRejectedValue(new Error('Clipboard blocked'));
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: writeTextSpy },
      });
      Object.defineProperty(document, 'execCommand', {
        configurable: true,
        writable: true,
        value: vi.fn(() => false),
      });

      const { unmount } = render(<TrachNhatTab profile={profile} />);
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
        await Promise.resolve();
      });

      const copyBtn = screen.getByRole('button', { name: 'Sao chép mã kiểm chứng' });
      await act(async () => {
        fireEvent.click(copyBtn);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(copyBtn.textContent).toBe('Sao chép mã kiểm chứng');

      // Now allow copy -> schedules 2200ms reset timer -> unmount must call window.clearTimeout
      writeTextSpy.mockResolvedValue(undefined);
      await act(async () => {
        fireEvent.click(copyBtn);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(copyBtn.textContent).toBe('Đã sao chép mã');

      const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');
      unmount();
      expect(clearTimeoutSpy).toHaveBeenCalled();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(3000);
      });
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });

    it('AgentsGuidePage guards against failed copy (stays Sao chép URL MCP) and clears copy timer on unmount', async () => {
      vi.useFakeTimers();
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const writeTextSpy = vi.fn().mockRejectedValue(new Error('Clipboard blocked'));
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: writeTextSpy },
      });
      Object.defineProperty(document, 'execCommand', {
        configurable: true,
        writable: true,
        value: vi.fn(() => false),
      });

      const { unmount } = render(<AgentsGuidePage onBack={vi.fn()} />);
      const copyBtn = screen.getByTestId('copy-remote-mcp-url-btn');
      expect(copyBtn.textContent).toBe('Sao chép URL MCP');

      await act(async () => {
        fireEvent.click(copyBtn);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(copyBtn.textContent).toBe('Sao chép URL MCP');

      // Allow copy -> schedules 2200ms reset timer -> unmount must call window.clearTimeout
      writeTextSpy.mockResolvedValue(undefined);
      await act(async () => {
        fireEvent.click(copyBtn);
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(copyBtn.textContent).toBe('Đã chép URL!');

      const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');
      unmount();
      expect(clearTimeoutSpy).toHaveBeenCalled();

      await act(async () => {
        await vi.advanceTimersByTimeAsync(3000);
      });
      expect(consoleErrorSpy).not.toHaveBeenCalled();
    });
  });
});
