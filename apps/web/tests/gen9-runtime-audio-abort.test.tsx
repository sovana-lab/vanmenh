/** @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FeedbackWidget } from '../src/components/FeedbackWidget';
import { registerFooterFeedbackTrigger } from '../src/components/feedbackBus';
import { AiThaySoCard } from '../src/components/expert/AiThaySoCard';
import { DailyBriefingCard } from '../src/components/expert/DailyBriefingCard';
import { ExpertQaTab } from '../src/components/expert/ExpertQaTab';
import { sacredAudio } from '../src/lib/sacredAudio';
import { DEMO_PRESETS } from '../src/lib/urlState';
import type { WebExpertQaAnswer, WebExpertReportViewModel } from '../src/types/viewModels';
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

function mockBrowserAudio(playImpl?: () => Promise<void>) {
  const instances: MockAudioInstance[] = [];
  const playSpy = vi.fn(playImpl ?? (() => Promise.resolve()));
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
    .mockImplementation(() => `blob:mock-gen9-tts-${++urlCounter}`);
  const revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

  return { instances, playSpy, pauseSpy, createObjectURLSpy, revokeObjectURLSpy };
}

function createMockExpertReport(verdictVi = 'Bản mệnh ổn định, thuận đi đường dài.'): WebExpertReportViewModel {
  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear: 2026,
    nominalAge: 35,
    headline: {
      archetypeTitleVi: 'Tử Vi tại Dần',
      oneMinuteVerdictVi: verdictVi,
      cucMenhPlainVi: 'Thổ Ngũ Cục nâng đỡ bản mệnh.',
      activeDaiHanSummaryVi: 'Đại hạn ổn định và có chiều sâu.',
      tuHuyetAlert: {
        palaceName: 'Quan Lộc',
        branchVi: 'Ngọ',
        branchIndex: 6,
        score: 70,
        riskPercent: 25,
        headlineVi: 'Giữ nhịp đều',
        plainReasonVi: 'Tránh ôm đồm nhiều việc cùng lúc.',
        remedyVi: 'Ưu tiên từng mục tiêu rõ ràng.',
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
      topics: [
        {
          id: 'cong-danh',
          labelVi: 'Công danh',
          hanSeal: '官',
          hintVi: 'Cung Quan Lộc (Ngọ) chủ sự nghiệp.',
          focusPalaceName: 'Quan Lộc',
          focusBranchVi: 'Ngọ',
          defaultQuestionVi: 'Năm 2026 hướng sự nghiệp của tôi thế nào?',
        },
      ],
      suggestedQuestions: [
        {
          topicId: 'cong-danh',
          labelVi: 'Hướng phát triển sự nghiệp năm 2026',
          questionVi: 'Năm 2026 hướng sự nghiệp của tôi có điểm sáng nào?',
        },
      ],
    },
  };
}

function createMockQaAnswer(code: string, questionEchoVi: string): WebExpertQaAnswer {
  return {
    code,
    mode: 'FULL',
    topicId: 'cong-danh',
    topicLabelVi: 'Công danh',
    hanSeal: '官',
    questionEchoVi,
    focusYear: 2026,
    stepsTraceVi: ['Đọc câu hỏi', 'Soi cung Quan Lộc'],
    verdictVi: `Nhận định chuẩn xác cho mã ${code}.`,
    starAnalysisVi: 'Cung Quan Lộc vững chính tinh.',
    timingAnalysisVi: 'Nửa cuối năm 2026 thuận tiến.',
    cautionAndAdviceVi: 'Giữ kỷ luật tiến độ.',
    disclaimerVi: 'Tham khảo văn hóa từ lá số.',
    evidence: {
      focusPalaces: [
        {
          palaceName: 'Quan Lộc',
          branchVi: 'Ngọ',
          branchIndex: 6,
          relationVi: 'Trọng tâm',
          keyStars: ['Tử Vi'],
          tuanTriet: [],
          sihuaTags: [],
        },
      ],
      classicalCitations: [],
    },
  };
}

describe('Gen-9 Runtime Audio Isolation, Abort Safety, Dialog A11y & Security P2-2', () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    sacredAudio.setDucked(false);
    sacredAudio.setDucked(false, 'reading-player');
    sacredAudio.setDucked(false, 'daily-briefing');
    sacredAudio.setDucked(false, 'ai-thay-so');
    sacredAudio.setEnabled(false);
    document.body.style.overflow = '';
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  // =========================================================================
  // 1. sacredAudio.setDucked ref-counted multi-source isolation
  // =========================================================================
  describe('1. sacredAudio.setDucked ref-counted multi-source isolation', () => {
    it('isolates distinct ducking sources and preserves default-source backwards compatibility', () => {
      expect(sacredAudio.isDucked()).toBe(false);

      // Default source remains 100% backwards-compatible
      sacredAudio.setDucked(true);
      expect(sacredAudio.isDucked()).toBe(true);
      sacredAudio.setDucked(false);
      expect(sacredAudio.isDucked()).toBe(false);

      // Two distinct named sources
      sacredAudio.setDucked(true, 'reading-player');
      sacredAudio.setDucked(true, 'daily-briefing');
      expect(sacredAudio.isDucked()).toBe(true);

      // Releasing 'daily-briefing' must NOT clobber active ducking held by 'reading-player'
      sacredAudio.setDucked(false, 'daily-briefing');
      expect(sacredAudio.isDucked()).toBe(true);

      // Releasing default source also must NOT clobber 'reading-player'
      sacredAudio.setDucked(false);
      expect(sacredAudio.isDucked()).toBe(true);

      // Releasing the last active source restores isDucked() === false
      sacredAudio.setDucked(false, 'reading-player');
      expect(sacredAudio.isDucked()).toBe(false);
    });

    it('mounting and unmounting an idle DailyBriefingCard never clobbers active sibling ducking', () => {
      const bundle = createMockBundle('saigon-1968');
      sacredAudio.setDucked(true, 'reading-player');
      expect(sacredAudio.isDucked()).toBe(true);

      const { unmount } = render(<DailyBriefingCard bundle={bundle} onInspectPalace={vi.fn()} />);
      expect(sacredAudio.isDucked()).toBe(true);

      unmount();
      expect(sacredAudio.isDucked()).toBe(true);

      sacredAudio.setDucked(false, 'reading-player');
      expect(sacredAudio.isDucked()).toBe(false);
    });
  });

  // =========================================================================
  // 2. DailyBriefingCard abort + audio.onerror state/ducking reset
  // =========================================================================
  describe('2. DailyBriefingCard /ai/tts AbortController & audio.onerror reset', () => {
    it('passes AbortSignal to /ai/tts and aborts + clears loading on chartSha256 change, toggle-off, and unmount', async () => {
      const bundleA = createMockBundle('saigon-1968');
      const bundleB = { ...createMockBundle('hanoi-hcmc-1996'), chartSha256: 'e'.repeat(64) };
      mockBrowserAudio();
      makeMockSynth([{ name: 'Microsoft NamMinh Online', lang: 'vi-VN', localService: false }]);

      const capturedSignals: AbortSignal[] = [];
      const deferreds: Array<ReturnType<typeof createDeferred<Response>>> = [];
      const fetchSpy = vi.fn((_url: string, init?: RequestInit) => {
        if (init?.signal) capturedSignals.push(init.signal);
        const d = createDeferred<Response>();
        deferreds.push(d);
        return d.promise;
      });
      vi.stubGlobal('fetch', fetchSpy);

      const { rerender, unmount } = render(
        <DailyBriefingCard bundle={bundleA} onInspectPalace={vi.fn()} />,
      );

      // Opt in and start cloud fetch #1 -> abort via chartSha256 change
      fireEvent.click(screen.getByTestId('daily-briefing-cloud-voice-toggle'));
      fireEvent.click(screen.getByTestId('daily-briefing-voice-btn'));
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(capturedSignals[0]).toBeInstanceOf(AbortSignal);
      expect(capturedSignals[0]?.aborted).toBe(false);
      expect((screen.getByTestId('daily-briefing-voice-btn') as HTMLButtonElement).disabled).toBe(true);

      rerender(<DailyBriefingCard bundle={bundleB} onInspectPalace={vi.fn()} />);
      expect(capturedSignals[0]?.aborted).toBe(true);
      expect((screen.getByTestId('daily-briefing-voice-btn') as HTMLButtonElement).disabled).toBe(false);

      // Start cloud fetch #2 -> abort via cloud voice toggle-off
      fireEvent.click(screen.getByTestId('daily-briefing-voice-btn'));
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(capturedSignals[1]?.aborted).toBe(false);
      expect((screen.getByTestId('daily-briefing-voice-btn') as HTMLButtonElement).disabled).toBe(true);

      fireEvent.click(screen.getByTestId('daily-briefing-cloud-voice-toggle'));
      expect(capturedSignals[1]?.aborted).toBe(true);
      expect((screen.getByTestId('daily-briefing-voice-btn') as HTMLButtonElement).disabled).toBe(false);

      // Re-enable opt-in, start cloud fetch #3 -> abort via unmount
      fireEvent.click(screen.getByTestId('daily-briefing-cloud-voice-toggle'));
      fireEvent.click(screen.getByTestId('daily-briefing-voice-btn'));
      expect(fetchSpy).toHaveBeenCalledTimes(3);
      expect(capturedSignals[2]?.aborted).toBe(false);

      unmount();
      expect(capturedSignals[2]?.aborted).toBe(true);
    });

    it('audio.onerror resets speechState to idle and releases daily-briefing ducking BEFORE browser fallback', async () => {
      const bundle = createMockBundle('saigon-1968');
      const { instances, playSpy } = mockBrowserAudio();
      // Remove speechSynthesis so browser fallback returns false; guarantees no fallback hides a wedged state
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        writable: true,
        value: undefined,
      });
      vi.stubGlobal('SpeechSynthesisUtterance', undefined);

      const fetchSpy = vi.fn().mockResolvedValue(
        new Response(new Blob(['fake-mp3'], { type: 'audio/mpeg' }), {
          status: 200,
          headers: { 'Content-Type': 'audio/mpeg' },
        }),
      );
      vi.stubGlobal('fetch', fetchSpy);

      render(<DailyBriefingCard bundle={bundle} onInspectPalace={vi.fn()} />);
      fireEvent.click(screen.getByTestId('daily-briefing-cloud-voice-toggle'));
      fireEvent.click(screen.getByTestId('daily-briefing-voice-btn'));

      await waitFor(() => {
        expect(playSpy).toHaveBeenCalledTimes(1);
      });
      expect(screen.getByTestId('daily-briefing-voice-btn').textContent).toContain('Tạm dừng');
      expect(sacredAudio.isDucked()).toBe(true);

      // Trigger audio.onerror -> must unwedge state to idle and unduck even when browser fallback fails
      act(() => {
        instances[0]?.onerror?.();
      });

      expect(screen.getByTestId('daily-briefing-voice-btn').textContent).toContain('Nghe bản tin');
      expect(screen.queryByTestId('daily-briefing-stop-btn')).toBeNull();
      expect(sacredAudio.isDucked()).toBe(false);
    });
  });

  // =========================================================================
  // 3. AiThaySoCard abort, ducking isolation & Security P2-2
  // =========================================================================
  describe('3. AiThaySoCard /ai/tts abort, ducking isolation & Security P2-2', () => {
    it('aborts in-flight /ai/tts, resets ttsLoading, and revokes blob URL on chartSha256 change, voice switch, toggle-off, and unmount', async () => {
      const bundleA = createMockBundle('saigon-1968');
      const bundleB = { ...createMockBundle('hanoi-hcmc-1996'), chartSha256: 'f'.repeat(64) };
      const report = createMockExpertReport('Bản mệnh ổn định.');
      const { playSpy, revokeObjectURLSpy } = mockBrowserAudio();
      makeMockSynth([{ name: 'Microsoft NamMinh Online', lang: 'vi-VN', localService: false }]);

      const capturedSignals: AbortSignal[] = [];
      let callIndex = 0;
      const fetchSpy = vi.fn((_url: string, init?: RequestInit) => {
        callIndex += 1;
        if (init?.signal) capturedSignals.push(init.signal);
        // First call resolves immediately so an object URL is allocated; subsequent calls stay pending to verify abort
        if (callIndex === 1) {
          return Promise.resolve(
            new Response(new Blob(['mp3-1'], { type: 'audio/mpeg' }), {
              status: 200,
              headers: { 'Content-Type': 'audio/mpeg' },
            }),
          );
        }
        return createDeferred<Response>().promise;
      });
      vi.stubGlobal('fetch', fetchSpy);

      const { rerender, unmount } = render(<AiThaySoCard bundle={bundleA} report={report} />);
      fireEvent.click(screen.getByTestId('ai-tts-cloud-voice-toggle'));
      fireEvent.click(screen.getByTestId('ai-tts-play-btn'));

      await waitFor(() => {
        expect(playSpy).toHaveBeenCalledTimes(1);
      });
      expect(sacredAudio.isDucked()).toBe(true);

      // Voice switch stops playback and revokes active object URL
      revokeObjectURLSpy.mockClear();
      fireEvent.change(screen.getByLabelText('Giọng đọc Thầy Số'), { target: { value: 'hoai-my' } });
      expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-gen9-tts-1');
      expect(sacredAudio.isDucked()).toBe(false);

      // Fetch #2 in-flight -> voice switch aborts & clears loading
      fireEvent.click(screen.getByTestId('ai-tts-play-btn'));
      expect(capturedSignals[1]?.aborted).toBe(false);
      expect((screen.getByTestId('ai-tts-play-btn') as HTMLButtonElement).disabled).toBe(true);

      fireEvent.change(screen.getByLabelText('Giọng đọc Thầy Số'), { target: { value: 'nam-minh' } });
      expect(capturedSignals[1]?.aborted).toBe(true);
      expect((screen.getByTestId('ai-tts-play-btn') as HTMLButtonElement).disabled).toBe(false);

      // Fetch #3 in-flight -> chartSha256 change aborts & clears loading
      fireEvent.click(screen.getByTestId('ai-tts-play-btn'));
      expect(capturedSignals[2]?.aborted).toBe(false);
      rerender(<AiThaySoCard bundle={bundleB} report={report} />);
      expect(capturedSignals[2]?.aborted).toBe(true);
      expect((screen.getByTestId('ai-tts-play-btn') as HTMLButtonElement).disabled).toBe(false);

      // Fetch #4 in-flight -> cloud voice toggle-off aborts & clears loading
      fireEvent.click(screen.getByTestId('ai-tts-play-btn'));
      expect(capturedSignals[3]?.aborted).toBe(false);
      fireEvent.click(screen.getByTestId('ai-tts-cloud-voice-toggle'));
      expect(capturedSignals[3]?.aborted).toBe(true);
      expect((screen.getByTestId('ai-tts-play-btn') as HTMLButtonElement).disabled).toBe(false);

      // Fetch #5 in-flight -> unmount aborts cleanly
      fireEvent.click(screen.getByTestId('ai-tts-cloud-voice-toggle'));
      fireEvent.click(screen.getByTestId('ai-tts-play-btn'));
      expect(capturedSignals[4]?.aborted).toBe(false);
      unmount();
      expect(capturedSignals[4]?.aborted).toBe(true);
    });

    it('ducks sacredAudio with ai-thay-so token during cloud playback and releases on stop/ended/error/unmount without affecting sibling tokens', async () => {
      const bundle = createMockBundle('saigon-1968');
      const report = createMockExpertReport('Bản mệnh ổn định.');
      const { instances, playSpy } = mockBrowserAudio();
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        writable: true,
        value: undefined,
      });
      vi.stubGlobal('SpeechSynthesisUtterance', undefined);

      const fetchSpy = vi.fn().mockImplementation(() =>
        Promise.resolve(
          new Response(new Blob(['mp3'], { type: 'audio/mpeg' }), {
            status: 200,
            headers: { 'Content-Type': 'audio/mpeg' },
          }),
        ),
      );
      vi.stubGlobal('fetch', fetchSpy);

      const { unmount } = render(<AiThaySoCard bundle={bundle} report={report} />);
      fireEvent.click(screen.getByTestId('ai-tts-cloud-voice-toggle'));
      fireEvent.click(screen.getByTestId('ai-tts-play-btn'));

      await waitFor(() => {
        expect(playSpy).toHaveBeenCalledTimes(1);
      });
      expect(sacredAudio.isDucked()).toBe(true);

      // Hold a sibling token -> stopping AiThaySoCard must keep sibling ducking active
      sacredAudio.setDucked(true, 'reading-player');
      fireEvent.click(screen.getByTestId('ai-tts-stop-btn'));
      expect(sacredAudio.isDucked()).toBe(true);
      sacredAudio.setDucked(false, 'reading-player');
      expect(sacredAudio.isDucked()).toBe(false);

      // Play again -> audio.onended releases 'ai-thay-so'
      fireEvent.click(screen.getByTestId('ai-tts-play-btn'));
      await waitFor(() => {
        expect(playSpy).toHaveBeenCalledTimes(2);
      });
      expect(sacredAudio.isDucked()).toBe(true);
      act(() => {
        instances[0]?.onended?.();
      });
      expect(sacredAudio.isDucked()).toBe(false);

      // Play again -> audio.onerror releases 'ai-thay-so'
      fireEvent.click(screen.getByTestId('ai-tts-play-btn'));
      await waitFor(() => {
        expect(playSpy).toHaveBeenCalledTimes(3);
      });
      expect(sacredAudio.isDucked()).toBe(true);
      act(() => {
        instances[0]?.onerror?.();
      });
      expect(sacredAudio.isDucked()).toBe(false);

      // Play again -> unmount releases 'ai-thay-so'
      fireEvent.click(screen.getByTestId('ai-tts-play-btn'));
      await waitFor(() => {
        expect(playSpy).toHaveBeenCalledTimes(4);
      });
      expect(sacredAudio.isDucked()).toBe(true);
      unmount();
      expect(sacredAudio.isDucked()).toBe(false);
    });

    it('Security P2-2: chartSummary sent to /ai/synthesize emits Năm Âm lịch (Can-Chi) and NEVER leaks exact lunarDay or lunarMonth', async () => {
      const baseBundle = createMockBundle('saigon-1968');
      const bundle = {
        ...baseBundle,
        temporal: {
          ...baseBundle.temporal,
          lunarActive: {
            ...baseBundle.temporal.lunarActive,
            lunarDay: 15,
            lunarMonth: 8,
            lunarYear: 1990,
          },
          pillars: {
            ...baseBundle.temporal.pillars,
            lunarYearPillar: {
              stemIndex: 6,
              branchIndex: 6,
              stemVi: 'Canh',
              branchVi: 'Ngọ',
              labelVi: 'Canh Ngọ',
            },
          },
        },
      };
      const report = createMockExpertReport('Bản mệnh ổn định.');
      const fetchSpy = vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ ok: true, readingMarkdown: 'Luận giải mẫu.' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
      vi.stubGlobal('fetch', fetchSpy);

      render(<AiThaySoCard bundle={bundle} report={report} />);
      fireEvent.click(screen.getByRole('button', { name: 'Gửi cho AI' }));

      await waitFor(() => {
        expect(fetchSpy).toHaveBeenCalledTimes(1);
      });

      const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
      expect(url).toContain('/ai/synthesize');
      const payload = JSON.parse(String(init.body)) as { chartSummary: string };
      expect(payload.chartSummary).toContain('Năm Âm lịch: 1990 (Canh Ngọ)');
      expect(payload.chartSummary).not.toContain('15/8');
      expect(payload.chartSummary).not.toContain('15/08');
      expect(payload.chartSummary).not.toContain('Ngày 15');
      expect(payload.chartSummary).not.toContain('tháng 8');
      expect(payload.chartSummary).not.toContain('Âm lịch: 15');
    });
  });

  // =========================================================================
  // 4. ExpertQaTab runAsk AbortController, timer cleanup & chartSha256 reset
  // =========================================================================
  describe('4. ExpertQaTab runAsk AbortSignal, progress timers & chartSha256 reset', () => {
    it('passes AbortSignal, aborts and clears timers on unmount, and resets activeAnswer + history on chartSha256 change', async () => {
      const profile = DEMO_PRESETS[0]!.profile;
      const bundleA = createMockBundle('saigon-1968');
      const bundleB = { ...createMockBundle('hanoi-hcmc-1996'), chartSha256: 'c'.repeat(64) };
      const report = createMockExpertReport();

      const capturedSignals: AbortSignal[] = [];
      let callCount = 0;
      const pendingThird = createDeferred<Response>();

      const fetchSpy = vi.fn((_url: string, init?: RequestInit) => {
        if (String(_url).includes('/ai/chat')) {
          return Promise.resolve(
            new Response(JSON.stringify({ ok: false }), {
              status: 503,
              headers: { 'Content-Type': 'application/json' },
            }),
          );
        }
        callCount += 1;
        if (init?.signal) capturedSignals.push(init.signal);
        if (callCount === 1) {
          return Promise.resolve(
            new Response(
              JSON.stringify({ ok: true, answer: createMockQaAnswer('QA-001', 'Câu hỏi một về công danh?') }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        if (callCount === 2) {
          return Promise.resolve(
            new Response(
              JSON.stringify({ ok: true, answer: createMockQaAnswer('QA-002', 'Câu hỏi hai về tài lộc?') }),
              { status: 200, headers: { 'Content-Type': 'application/json' } },
            ),
          );
        }
        return pendingThird.promise;
      });
      vi.stubGlobal('fetch', fetchSpy);

      const { rerender, unmount } = render(
        <ExpertQaTab profile={profile} bundle={bundleA} report={report} onInspectPalace={vi.fn()} />,
      );

      // Ask #1
      fireEvent.change(screen.getByLabelText('Câu hỏi của bạn'), {
        target: { value: 'Câu hỏi một về công danh?' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Xem luận giải' }));

      await waitFor(() => {
        expect(screen.getByText(/Nhận định chuẩn xác cho mã QA-001/)).toBeTruthy();
      });
      expect(capturedSignals[0]).toBeInstanceOf(AbortSignal);

      // Ask #2 -> creates history (2 items)
      fireEvent.change(screen.getByLabelText('Câu hỏi của bạn'), {
        target: { value: 'Câu hỏi hai về tài lộc?' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Xem luận giải' }));

      await waitFor(() => {
        expect(screen.getByText(/Nhận định chuẩn xác cho mã QA-002/)).toBeTruthy();
        expect(screen.getByText(/Các câu đã hỏi trong phiên \(2\)/)).toBeTruthy();
      });

      // Changing bundle.chartSha256 clears both activeAnswer and history cleanly
      rerender(
        <ExpertQaTab profile={profile} bundle={bundleB} report={report} onInspectPalace={vi.fn()} />,
      );
      expect(screen.queryByText(/Nhận định chuẩn xác cho mã QA-002/)).toBeNull();
      expect(screen.queryByText(/Các câu đã hỏi trong phiên/)).toBeNull();

      // Ask #3 stays in-flight -> unmount aborts signal and clears progress timers
      const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');
      fireEvent.change(screen.getByLabelText('Câu hỏi của bạn'), {
        target: { value: 'Câu hỏi ba đang chờ phản hồi?' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Xem luận giải' }));

      expect(capturedSignals[2]).toBeInstanceOf(AbortSignal);
      expect(capturedSignals[2]?.aborted).toBe(false);

      clearTimeoutSpy.mockClear();
      unmount();
      expect(capturedSignals[2]?.aborted).toBe(true);
      expect(clearTimeoutSpy).toHaveBeenCalled();
    });

    it('aborts the prior in-flight ask on rapid re-ask and only renders the latest response', async () => {
      const profile = DEMO_PRESETS[0]!.profile;
      const bundle = createMockBundle('saigon-1968');
      const report = createMockExpertReport();

      const capturedSignals: AbortSignal[] = [];
      const firstDeferred = createDeferred<Response>();
      const secondDeferred = createDeferred<Response>();

      const fetchSpy = vi.fn((_url: string, init?: RequestInit) => {
        if (init?.signal) capturedSignals.push(init.signal);
        return capturedSignals.length === 1 ? firstDeferred.promise : secondDeferred.promise;
      });
      vi.stubGlobal('fetch', fetchSpy);

      render(<ExpertQaTab profile={profile} bundle={bundle} report={report} onInspectPalace={vi.fn()} />);

      const textarea = screen.getByLabelText('Câu hỏi của bạn');
      const form = textarea.closest('form')!;

      // First ask stays in-flight
      fireEvent.change(textarea, { target: { value: 'Câu hỏi thứ nhất chậm?' } });
      fireEvent.submit(form);
      expect(capturedSignals[0]).toBeInstanceOf(AbortSignal);
      expect(capturedSignals[0]?.aborted).toBe(false);

      // Rapid re-ask aborts the first in-flight request
      fireEvent.change(textarea, { target: { value: 'Câu hỏi thứ hai mới nhất?' } });
      fireEvent.submit(form);
      expect(capturedSignals[0]?.aborted).toBe(true);
      expect(capturedSignals[1]?.aborted).toBe(false);

      // Even if the stale first response resolves later, it must be ignored
      firstDeferred.resolve(
        new Response(
          JSON.stringify({ ok: true, answer: createMockQaAnswer('QA-STALE', 'Câu hỏi thứ nhất chậm?') }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );
      secondDeferred.resolve(
        new Response(
          JSON.stringify({ ok: true, answer: createMockQaAnswer('QA-FRESH', 'Câu hỏi thứ hai mới nhất?') }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      );

      await waitFor(() => {
        expect(screen.getByText(/Nhận định chuẩn xác cho mã QA-FRESH/)).toBeTruthy();
      });
      expect(screen.queryByText(/QA-STALE/)).toBeNull();
    });
  });

  // =========================================================================
  // 5. FeedbackWidget useDialogA11y & explicit showFloatingButton guard
  // =========================================================================
  describe('5. FeedbackWidget useDialogA11y lifecycle & MutationObserver guard', () => {
    it('engages useDialogA11y on open (scroll lock, focus inside dialog, Escape close + trigger focus restore)', () => {
      render(<FeedbackWidget showFloatingButton={true} />);

      const trigger = screen.getByTestId('floating-feedback-btn');
      trigger.focus();
      expect(document.activeElement).toBe(trigger);
      expect(document.body.style.overflow).not.toBe('hidden');

      fireEvent.click(trigger);

      const dialog = screen.getByTestId('feedback-modal');
      expect(document.body.style.overflow).toBe('hidden');
      expect(dialog.contains(document.activeElement)).toBe(true);

      fireEvent.keyDown(window, { key: 'Escape' });

      expect(screen.queryByTestId('feedback-modal')).toBeNull();
      expect(document.body.style.overflow).toBe('');
      expect(document.activeElement).toBe(trigger);
    });

    it('never attaches a MutationObserver and hides floating trigger via registerFooterFeedbackTrigger()', () => {
      const observeSpy = vi.fn();
      const disconnectSpy = vi.fn();

      class MockMutationObserver {
        public observe = observeSpy;
        public disconnect = disconnectSpy;
        public takeRecords = vi.fn(() => []);
        constructor(_cb: MutationCallback) {}
      }

      vi.stubGlobal('MutationObserver', MockMutationObserver);

      const first = render(<FeedbackWidget showFloatingButton={true} />);
      expect(observeSpy).not.toHaveBeenCalled();
      expect(screen.getByTestId('floating-feedback-btn')).toBeTruthy();
      first.unmount();

      const second = render(<FeedbackWidget showFloatingButton={false} />);
      expect(observeSpy).not.toHaveBeenCalled();
      expect(screen.queryByTestId('floating-feedback-btn')).toBeNull();
      second.unmount();

      const third = render(<FeedbackWidget />);
      expect(observeSpy).not.toHaveBeenCalled();
      expect(screen.getByTestId('floating-feedback-btn')).toBeTruthy();

      let unregister = () => {};
      act(() => {
        unregister = registerFooterFeedbackTrigger();
      });
      expect(screen.queryByTestId('floating-feedback-btn')).toBeNull();

      act(() => {
        unregister();
      });
      expect(screen.getByTestId('floating-feedback-btn')).toBeTruthy();

      third.unmount();
      expect(observeSpy).toHaveBeenCalledTimes(0);
    });
  });
});
