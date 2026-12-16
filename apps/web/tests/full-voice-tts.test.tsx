import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildFullReportSpeechText,
  ChunkedSpeechPlayer,
  DEFAULT_MAX_CHUNK_LENGTH,
  pickVietnameseVoice,
  splitSpeechIntoChunks,
  type SpeechPlayerState,
  type SpeechProgress,
  type VoiceAvailabilityStatus,
} from '../src/lib/voiceTts';
import type { WebExpertReportViewModel } from '../src/types/viewModels';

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

function buildLongVietnamesePassage(): string {
  const paragraphs = [
    'Mệnh cục của đương số hội tụ Tử Vi và Thiên Phủ ở thế miếu vượng, tạo nên khí chất điềm đạm, vững vàng và có năng lực tổ chức rất tốt. Khi gặp thử thách lớn, bản mệnh thường giữ được sự bình tĩnh đáng nể để xoay chuyển tình thế.',
    'Xét về cung Quan Lộc, đường công danh mở rộng mạnh nhất từ giai đoạn trung vận trở đi; càng kiên trì tích lũy chuyên môn sâu thì uy tín càng vững chắc. Không nên nóng vội chạy theo lợi ích ngắn hạn mà đánh mất nền tảng dài lâu!',
    'Cung Tài Bạch cho thấy nguồn thu đến từ cả chính nghiệp lẫn các kênh đầu tư có chọn lọc. Tuy nhiên, cần phân bổ dòng tiền rõ ràng, giữ quỹ dự phòng an toàn và tránh đứng tên bảo lãnh tài chính cho người khác?',
    'Về phương diện Phu Thê và Gia Đạo, sự lắng nghe chân thành là chìa khóa hóa giải mọi hiểu lầm nhỏ trong đời sống thường ngày. Hai người nên thống nhất nguyên tắc chia sẻ trách nhiệm để gia đình luôn ấm êm.',
    'Trong đại vận hiện tại, các cát tinh chiếu sáng giúp mở ra cơ hội hợp tác với quý nhân phương xa; song cũng cần lưu tâm giữ gìn sức khỏe, ngủ đủ giấc và điều độ trong ăn uống.',
  ];
  const repeated: string[] = [];
  for (let i = 1; i <= 5; i++) {
    repeated.push(`Chương ${i}: Phân tích chi tiết vận trình.\n${paragraphs.join('\n')}`);
  }
  repeated.push('Kết luận cuối cùng: Giữ tâm sáng, làm việc bền bỉ và hành động đúng thời điểm sẽ gặt hái thành quả viên mãn.');
  return repeated.join('\n\n');
}

describe('Full-Passage "Giọng Thầy Đọc" TTS Engine', () => {
  let spokenUtterances: MockSpeechSynthesisUtterance[];
  let mockSynth: {
    speaking: boolean;
    paused: boolean;
    speak: ReturnType<typeof vi.fn>;
    cancel: ReturnType<typeof vi.fn>;
    pause: ReturnType<typeof vi.fn>;
    resume: ReturnType<typeof vi.fn>;
    getVoices: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    spokenUtterances = [];

    mockSynth = {
      speaking: false,
      paused: false,
      speak: vi.fn((u: MockSpeechSynthesisUtterance) => {
        mockSynth.speaking = true;
        mockSynth.paused = false;
        spokenUtterances.push(u);
      }),
      cancel: vi.fn(() => {
        mockSynth.speaking = false;
        mockSynth.paused = false;
      }),
      pause: vi.fn(() => {
        mockSynth.paused = true;
      }),
      resume: vi.fn(() => {
        mockSynth.paused = false;
      }),
      getVoices: vi.fn(() => [
        {
          name: 'Microsoft NamMinh Local',
          lang: 'vi-VN',
          localService: true,
        } as SpeechSynthesisVoice,
        {
          name: 'Microsoft HoaiMy Local',
          lang: 'vi-VN',
          localService: true,
        } as SpeechSynthesisVoice,
      ]),
    };

    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      writable: true,
      value: mockSynth,
    });
    vi.stubGlobal('SpeechSynthesisUtterance', MockSpeechSynthesisUtterance);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('splits a 3,500+ character Vietnamese reading into <= 180 char chunks with zero truncation', () => {
    const longPassage = buildLongVietnamesePassage();
    expect(longPassage.length).toBeGreaterThan(3500);

    const chunks = splitSpeechIntoChunks(longPassage, DEFAULT_MAX_CHUNK_LENGTH);
    expect(chunks.length).toBeGreaterThan(20);

    for (const chunk of chunks) {
      expect(chunk.length).toBeGreaterThan(0);
      expect(chunk.length).toBeLessThanOrEqual(DEFAULT_MAX_CHUNK_LENGTH);
    }

    // Verify 100% of words/content preserved through to the final sentence
    const normalize = (s: string) => s.replace(/\s+/g, ' ').trim();
    expect(normalize(chunks.join(' '))).toBe(normalize(longPassage));
    expect(chunks[chunks.length - 1]).toContain('gặt hái thành quả viên mãn.');
  });

  it('speaks 100% of a 3,500+ character Vietnamese reading sequentially to the final sentence', () => {
    const longPassage = buildLongVietnamesePassage();
    const expectedChunks = splitSpeechIntoChunks(longPassage, DEFAULT_MAX_CHUNK_LENGTH);

    const states: SpeechPlayerState[] = [];
    const progressLog: SpeechProgress[] = [];
    const onEnd = vi.fn();

    const player = new ChunkedSpeechPlayer({
      onStateChange: (s) => states.push(s),
      onProgress: (p) => progressLog.push(p),
      onEnd,
    });

    const started = player.speak(longPassage, { voice: 'nam-minh', rate: 1 });
    expect(started).toBe(true);
    expect(player.getState()).toBe('playing');
    expect(spokenUtterances.length).toBe(1);

    // Advance through every chunk sequentially via utterance.onend
    for (let i = 0; i < expectedChunks.length; i++) {
      const active = spokenUtterances[i];
      expect(active).toBeDefined();
      expect(active.text).toBe(expectedChunks[i]);
      expect(active.lang).toBe('vi-VN');
      expect(active.voice?.name).toContain('NamMinh');

      // Simulate Chrome keepalive firing mid-speech on the first chunk
      if (i === 0) {
        vi.advanceTimersByTime(10_000);
        expect(mockSynth.pause).toHaveBeenCalled();
        expect(mockSynth.resume).toHaveBeenCalled();
      }

      active.onend?.(new Event('end'));
    }

    expect(spokenUtterances.length).toBe(expectedChunks.length);
    expect(spokenUtterances[spokenUtterances.length - 1].text).toContain('gặt hái thành quả viên mãn.');
    expect(onEnd).toHaveBeenCalledTimes(1);
    expect(player.getState()).toBe('idle');
    expect(states[0]).toBe('playing');
    expect(states[states.length - 1]).toBe('idle');

    // Progress reached 100% on the final chunk before resetting to idle
    const maxProgress = progressLog.reduce((acc, p) => (p.percent > acc.percent ? p : acc), {
      current: 0,
      total: 0,
      percent: 0,
    });
    expect(maxProgress.current).toBe(expectedChunks.length);
    expect(maxProgress.total).toBe(expectedChunks.length);
    expect(maxProgress.percent).toBe(100);
  });

  it('supports clean pause, resume, and stop without advancing stale utterances', () => {
    const longPassage = buildLongVietnamesePassage();
    const player = new ChunkedSpeechPlayer();

    player.speak(longPassage, { voice: 'hoai-my', rate: 1.2 });
    expect(player.getState()).toBe('playing');
    expect(spokenUtterances.length).toBe(1);
    expect(spokenUtterances[0].voice?.name).toContain('HoaiMy');

    // Pause
    player.pause();
    expect(player.getState()).toBe('paused');
    expect(mockSynth.pause).toHaveBeenCalled();

    // Resume
    player.resume();
    expect(player.getState()).toBe('playing');
    expect(mockSynth.resume).toHaveBeenCalled();

    // Stop mid-passage
    const firstUtterance = spokenUtterances[0];
    player.stop();
    expect(player.getState()).toBe('idle');
    expect(mockSynth.cancel).toHaveBeenCalled();

    // Stale onend callback after stop must NOT queue another chunk
    firstUtterance.onend?.(new Event('end'));
    expect(spokenUtterances.length).toBe(1);
  });

  it('builds full deterministic report speech text across headline, sixAspects, and all chapters', () => {
    const mockReport = {
      headline: {
        archetypeTitleVi: 'Tử Phủ Triều Viên',
        oneMinuteVerdictVi: 'Cốt cách vững vàng, hậu vận hanh thông.',
        cucMenhPlainVi: 'Thổ ngũ cục sinh trợ bản mệnh.',
        activeDaiHanSummaryVi: 'Đại vận 35-44 tuổi tại cung Quan Lộc.',
      },
      sixAspects: [
        {
          id: 'career',
          titleVi: 'Sự Nghiệp',
          plainProseVi: 'Công danh tiến triển ổn định theo từng nấc thang.',
          keyTakeawayVi: 'Tập trung xây dựng chuyên môn lõi.',
        },
      ],
      chapters: [
        {
          id: 'ban-menh',
          titleVi: 'Chương 1: Bản Mệnh & Cốt Cách',
          layer1Practical: {
            bottomLineVi: 'Người có tầm nhìn dài hạn và giữ chữ tín.',
            paragraphsVi: [
              'Đoạn luận giải thứ nhất về tính cách và nội lực.',
              'Đoạn luận giải thứ hai về cách phát huy thế mạnh.',
            ],
            doListVi: ['Lập kế hoạch 3 năm rõ ràng'],
            dontListVi: ['Tránh quyết định theo cảm xúc nhất thời'],
          },
        },
      ],
    } as unknown as WebExpertReportViewModel;

    const fullText = buildFullReportSpeechText(mockReport);
    expect(fullText).toContain('Tử Phủ Triều Viên');
    expect(fullText).toContain('Đại vận 35-44 tuổi');
    expect(fullText).toContain('Sự Nghiệp');
    expect(fullText).toContain('Chương 1: Bản Mệnh & Cốt Cách');
    expect(fullText).toContain('Đoạn luận giải thứ hai về cách phát huy thế mạnh.');
    expect(fullText).toContain('Nên làm: Lập kế hoạch 3 năm rõ ràng.');
    expect(fullText).toContain('Cần tránh: Tránh quyết định theo cảm xúc nhất thời.');
  });

  it('enforces CWE-359 local-only Vietnamese voice selection by default and blocks remote/fallback synthesis without explicit opt-in', () => {
    const remoteOnlyVoices = [
      {
        name: 'Microsoft NamMinh Online (Natural)',
        lang: 'vi-VN',
        localService: false,
      } as SpeechSynthesisVoice,
      {
        name: 'Microsoft HoaiMy Online (Natural)',
        lang: 'vi-VN',
        localService: false,
      } as SpeechSynthesisVoice,
    ];

    // Unit check on pickVietnameseVoice: never picks localService: false by default
    const blockedPick = pickVietnameseVoice(remoteOnlyVoices, 'nam-minh');
    expect(blockedPick.voice).toBeUndefined();
    expect(blockedPick.status).toBe('remote-opt-in-required');
    expect(blockedPick.hasLocalVietnameseVoice).toBe(false);
    expect(blockedPick.hasRemoteVietnameseVoice).toBe(true);

    // Unverified voice (localService omitted/undefined) is also never treated as local
    const unverifiedPick = pickVietnameseVoice(
      [{ name: 'Unknown Vi Voice', lang: 'vi-VN' } as SpeechSynthesisVoice],
      'nam-minh',
    );
    expect(unverifiedPick.voice).toBeUndefined();
    expect(unverifiedPick.status).toBe('remote-opt-in-required');

    // Mixed local + remote: must prefer verified local voice even if remote matches gender
    const mixedVoices = [
      {
        name: 'Microsoft An',
        lang: 'vi-VN',
        localService: true,
      } as SpeechSynthesisVoice,
      remoteOnlyVoices[1],
    ];
    const mixedPick = pickVietnameseVoice(mixedVoices, 'hoai-my');
    expect(mixedPick.voice?.name).toBe('Microsoft An');
    expect(mixedPick.isLocalVoice).toBe(true);
    expect(mixedPick.status).toBe('local-available');

    // Player blocks speaking when only remote voices exist and allowRemoteVoice is not true
    mockSynth.getVoices.mockReturnValue(remoteOnlyVoices);
    const statuses: VoiceAvailabilityStatus[] = [];
    const player = new ChunkedSpeechPlayer({
      onVoiceStatusChange: (status) => statuses.push(status),
    });

    const blockedStart = player.speak('Nội dung lá số cá nhân cần bảo mật.');
    expect(blockedStart).toBe(false);
    expect(player.getState()).toBe('idle');
    expect(player.getVoiceStatus()).toBe('remote-opt-in-required');
    expect(statuses).toContain('remote-opt-in-required');
    expect(mockSynth.speak).not.toHaveBeenCalled();

    // Empty voice list also blocks silent browser-default remote fallback
    mockSynth.getVoices.mockReturnValue([]);
    expect(player.speak('Nội dung lá số cá nhân.')).toBe(false);
    expect(mockSynth.speak).not.toHaveBeenCalled();

    // Explicit allowRemoteVoice: true permits remote voice synthesis
    mockSynth.getVoices.mockReturnValue(remoteOnlyVoices);
    const optedInStart = player.speak('Nội dung đã được người dùng đồng ý đọc ngoài máy.', {
      voice: 'hoai-my',
      allowRemoteVoice: true,
    });
    expect(optedInStart).toBe(true);
    expect(player.getState()).toBe('playing');
    expect(player.getVoiceStatus()).toBe('remote-allowed');
    expect(mockSynth.speak).toHaveBeenCalledTimes(1);
    expect(spokenUtterances[0].voice?.name).toContain('HoaiMy Online');
  });

  it('calls synth.resume() after synth.cancel() and before synth.speak() when restarting from a paused session', () => {
    const callOrder: string[] = [];
    mockSynth.speak.mockImplementation((u: MockSpeechSynthesisUtterance) => {
      mockSynth.speaking = true;
      spokenUtterances.push(u);
      callOrder.push(`speak:${u.text}`);
    });
    // Simulate real Chromium/Safari behavior where cancel() leaves synth.paused === true
    mockSynth.cancel.mockImplementation(() => {
      mockSynth.speaking = false;
      callOrder.push('cancel');
    });
    mockSynth.pause.mockImplementation(() => {
      mockSynth.paused = true;
      callOrder.push('pause');
    });
    mockSynth.resume.mockImplementation(() => {
      mockSynth.paused = false;
      callOrder.push('resume');
    });

    const player = new ChunkedSpeechPlayer();
    expect(player.speak('Chương một đang đọc.')).toBe(true);
    player.pause();
    expect(mockSynth.paused).toBe(true);

    // Flow 1: Paused -> Stop -> Play
    callOrder.length = 0;
    player.stop();
    expect(mockSynth.paused).toBe(true); // still paused after cancel in Chromium/Safari
    expect(player.speak('Chương hai sau khi dừng.')).toBe(true);

    const lastCancelIdx1 = callOrder.lastIndexOf('cancel');
    const resumeIdx1 = callOrder.indexOf('resume');
    const speakIdx1 = callOrder.findIndex((c) => c.startsWith('speak:Chương hai'));
    expect(lastCancelIdx1).toBeGreaterThanOrEqual(0);
    expect(resumeIdx1).toBeGreaterThan(lastCancelIdx1);
    expect(speakIdx1).toBeGreaterThan(resumeIdx1);
    expect(mockSynth.paused).toBe(false);

    // Flow 2: Paused -> direct speak() switch
    player.pause();
    callOrder.length = 0;
    expect(player.speak('Chương ba chuyển trực tiếp.')).toBe(true);

    const lastCancelIdx2 = callOrder.lastIndexOf('cancel');
    const resumeIdx2 = callOrder.indexOf('resume');
    const speakIdx2 = callOrder.findIndex((c) => c.startsWith('speak:Chương ba'));
    expect(lastCancelIdx2).toBeGreaterThanOrEqual(0);
    expect(resumeIdx2).toBeGreaterThan(lastCancelIdx2);
    expect(speakIdx2).toBeGreaterThan(resumeIdx2);
    expect(mockSynth.paused).toBe(false);
  });
});
