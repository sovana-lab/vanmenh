/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AiThaySoCard } from '../src/components/expert/AiThaySoCard';
import { DailyBriefingCard } from '../src/components/expert/DailyBriefingCard';
import type { WebExpertReportViewModel } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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

function mockBrowserAudio() {
  const playSpy = vi.fn().mockResolvedValue(undefined);
  const pauseSpy = vi.fn();

  class MockAudio {
    public src = '';
    public paused = true;
    public currentTime = 0;
    public playbackRate = 1;
    public onended: (() => void) | null = null;
    public onerror: (() => void) | null = null;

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
  const createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-tts');
  const revokeObjectURLSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

  return { playSpy, pauseSpy, createObjectURLSpy, revokeObjectURLSpy };
}

function createMockExpertReport(verdictVi: string): WebExpertReportViewModel {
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
      topics: [],
      suggestedQuestions: [],
    },
  };
}

describe('Gen-6 CWE-359 Privacy Guard for DailyBriefingCard & AiThaySoCard TTS', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('DailyBriefingCard defaults to local-only Web Speech and NEVER calls /ai/tts without explicit opt-in', () => {
    const bundle = createMockBundle('saigon-1968');
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const { synth, utterances } = makeMockSynth([
      { name: 'Local NamMinh Offline', lang: 'vi-VN', localService: true },
    ]);

    render(<DailyBriefingCard bundle={bundle} onInspectPalace={vi.fn()} />);

    const optInToggle = screen.getByTestId('daily-briefing-cloud-voice-toggle');
    expect(optInToggle.getAttribute('role')).toBe('switch');
    expect(optInToggle.getAttribute('aria-checked')).toBe('false');
    expect(optInToggle.className).toContain('min-h-[44px]');
    expect(optInToggle.textContent).toContain('Dùng giọng đọc đám mây');

    const playBtn = screen.getByTestId('daily-briefing-voice-btn');
    expect(playBtn.className).toContain('min-h-[44px]');
    fireEvent.click(playBtn);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(synth.speak).toHaveBeenCalledTimes(1);
    expect(utterances[0]?.voice?.localService).toBe(true);
    expect(screen.queryByTestId('daily-briefing-voice-privacy-banner')).toBeNull();
  });

  it('DailyBriefingCard blocks unconsented cloud TTS and surfaces a calm inline privacy opt-in banner via onVoiceStatusChange when no local Vietnamese voice exists', () => {
    const bundle = createMockBundle('saigon-1968');
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const { synth } = makeMockSynth([
      { name: 'Microsoft NamMinh Online (Natural)', lang: 'vi-VN', localService: false },
    ]);

    render(<DailyBriefingCard bundle={bundle} onInspectPalace={vi.fn()} />);

    fireEvent.click(screen.getByTestId('daily-briefing-voice-btn'));

    // Never calls remote /ai/tts and never synthesizes through remote browser voice without opt-in
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(synth.speak).not.toHaveBeenCalled();

    const card = screen.getByTestId('daily-briefing-card');
    expect(card.getAttribute('data-voice-status')).toBe('remote-opt-in-required');

    const banner = screen.getByTestId('daily-briefing-voice-privacy-banner');
    expect(banner.getAttribute('role')).toBe('status');
    expect(banner.textContent).toContain('ngoại tuyến');
    expect(banner.textContent).toContain('Dùng giọng đọc đám mây');
  });

  it('DailyBriefingCard honors explicit cloud voice opt-in (POST /ai/tts) and stops immediately when opt-in is revoked', async () => {
    const bundle = createMockBundle('saigon-1968');
    const { playSpy, pauseSpy } = mockBrowserAudio();
    makeMockSynth([
      { name: 'Microsoft NamMinh Online (Natural)', lang: 'vi-VN', localService: false },
    ]);

    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(new Blob(['fake-mp3'], { type: 'audio/mpeg' }), {
        status: 200,
        headers: { 'Content-Type': 'audio/mpeg' },
      }),
    );
    vi.stubGlobal('fetch', fetchSpy);

    render(<DailyBriefingCard bundle={bundle} onInspectPalace={vi.fn()} />);

    const optInToggle = screen.getByTestId('daily-briefing-cloud-voice-toggle');
    expect(optInToggle.getAttribute('aria-checked')).toBe('false');

    // Explicitly enable cloud voice opt-in
    fireEvent.click(optInToggle);
    expect(optInToggle.getAttribute('aria-checked')).toBe('true');

    fireEvent.click(screen.getByTestId('daily-briefing-voice-btn'));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(playSpy).toHaveBeenCalledTimes(1);
    });

    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/ai/tts');
    expect(init.method).toBe('POST');
    expect(screen.getByTestId('daily-briefing-voice-btn').textContent).toContain('Tạm dừng');

    // Revoking opt-in while cloud audio is playing stops playback cleanly
    fireEvent.click(optInToggle);
    expect(optInToggle.getAttribute('aria-checked')).toBe('false');
    expect(pauseSpy).toHaveBeenCalled();
    expect(screen.getByTestId('daily-briefing-voice-btn').textContent).toContain('Nghe bản tin');
  });

  it('DailyBriefingCard falls back to ChunkedSpeechPlayer with allowRemoteVoice: true when opted in and /ai/tts fails', async () => {
    const bundle = createMockBundle('saigon-1968');
    const { synth, utterances } = makeMockSynth([
      { name: 'Microsoft NamMinh Online (Natural)', lang: 'vi-VN', localService: false },
    ]);
    const fetchSpy = vi.fn().mockResolvedValue(new Response('unavailable', { status: 503 }));
    vi.stubGlobal('fetch', fetchSpy);

    render(<DailyBriefingCard bundle={bundle} onInspectPalace={vi.fn()} />);

    fireEvent.click(screen.getByTestId('daily-briefing-cloud-voice-toggle'));
    fireEvent.click(screen.getByTestId('daily-briefing-voice-btn'));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(synth.speak).toHaveBeenCalledTimes(1);
    });
    expect(utterances[0]?.voice?.name).toContain('NamMinh');
    expect(screen.getByTestId('daily-briefing-card').getAttribute('data-voice-status')).toBe('remote-allowed');
  });

  it('AiThaySoCard wires onVoiceStatusChange to surface a calm inline privacy opt-in banner instead of failing silently or posting to /ai/tts', () => {
    const bundle = createMockBundle('saigon-1968');
    const longReport = createMockExpertReport(
      'Cung Mệnh vững vàng giúp bạn đi đường dài bền bỉ. '.repeat(12),
    );
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const { synth, utterances } = makeMockSynth([
      { name: 'Microsoft NamMinh Online (Natural)', lang: 'vi-VN', localService: false },
    ]);

    render(<AiThaySoCard bundle={bundle} report={longReport} />);

    const optInToggle = screen.getByTestId('ai-tts-cloud-voice-toggle');
    expect(optInToggle.getAttribute('role')).toBe('switch');
    expect(optInToggle.getAttribute('aria-checked')).toBe('false');
    expect(optInToggle.className).toContain('min-h-[44px]');

    // Default play with no local Vietnamese voice must NOT call /ai/tts or remote browser speech
    const playBtn = screen.getByTestId('ai-tts-play-btn');
    fireEvent.click(playBtn);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(synth.speak).not.toHaveBeenCalled();

    const card = screen.getByTestId('ai-thay-so-card');
    expect(card.getAttribute('data-voice-status')).toBe('remote-opt-in-required');

    const banner = screen.getByTestId('ai-tts-voice-privacy-banner');
    expect(banner.getAttribute('role')).toBe('status');
    expect(banner.textContent).toContain('ngoại tuyến');

    // Explicit opt-in enables playback cleanly without hitting unconsented endpoints
    fireEvent.click(optInToggle);
    expect(optInToggle.getAttribute('aria-checked')).toBe('true');

    fireEvent.click(playBtn);
    expect(synth.speak).toHaveBeenCalledTimes(1);
    expect(utterances[0]?.voice?.name).toContain('NamMinh');
    expect(card.getAttribute('data-voice-status')).toBe('remote-allowed');
    expect(screen.queryByTestId('ai-tts-voice-privacy-banner')).toBeNull();

    // Revoking opt-in stops remote playback immediately
    fireEvent.click(optInToggle);
    expect(optInToggle.getAttribute('aria-checked')).toBe('false');
    expect(synth.cancel).toHaveBeenCalled();
  });

  it('AiThaySoCard blocks /ai/tts for short readings without opt-in and honors explicit opt-in cleanly', async () => {
    const bundle = createMockBundle('saigon-1968');
    const shortReport = createMockExpertReport('Bản mệnh ổn định, thuận làm việc có kế hoạch.');
    const { playSpy } = mockBrowserAudio();
    makeMockSynth([
      { name: 'Microsoft NamMinh Online (Natural)', lang: 'vi-VN', localService: false },
    ]);
    const fetchSpy = vi.fn().mockResolvedValue(
      new Response(new Blob(['fake-mp3'], { type: 'audio/mpeg' }), {
        status: 200,
        headers: { 'Content-Type': 'audio/mpeg' },
      }),
    );
    vi.stubGlobal('fetch', fetchSpy);

    render(<AiThaySoCard bundle={bundle} report={shortReport} />);

    // Without opt-in, even short text (<=450 chars) must NEVER POST to /ai/tts
    fireEvent.click(screen.getByTestId('ai-tts-play-btn'));
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(screen.getByTestId('ai-tts-voice-privacy-banner')).toBeTruthy();

    // After explicit opt-in, short text uses /ai/tts cleanly
    fireEvent.click(screen.getByTestId('ai-tts-cloud-voice-toggle'));
    fireEvent.click(screen.getByTestId('ai-tts-play-btn'));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(playSpy).toHaveBeenCalledTimes(1);
    });
    const [url, init] = fetchSpy.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/ai/tts');
    expect(init.method).toBe('POST');
  });

  it('AiThaySoCard plays directly via verified local Vietnamese voice with zero network calls', () => {
    const bundle = createMockBundle('saigon-1968');
    const shortReport = createMockExpertReport('Bản mệnh ổn định, thuận làm việc có kế hoạch.');
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const { synth, utterances } = makeMockSynth([
      { name: 'Offline NamMinh Local', lang: 'vi-VN', localService: true },
    ]);

    render(<AiThaySoCard bundle={bundle} report={shortReport} />);

    fireEvent.click(screen.getByTestId('ai-tts-play-btn'));

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(synth.speak).toHaveBeenCalledTimes(1);
    expect(utterances[0]?.voice?.localService).toBe(true);
    expect(screen.queryByTestId('ai-tts-voice-privacy-banner')).toBeNull();
  });
});
