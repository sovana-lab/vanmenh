import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildFullReportSpeechText,
  ChunkedSpeechPlayer,
  DEFAULT_MAX_CHUNK_LENGTH,
  splitSpeechIntoChunks,
  type SpeechPlayerState,
  type SpeechProgress,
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
        { name: 'Microsoft NamMinh Online (Natural)', lang: 'vi-VN' } as SpeechSynthesisVoice,
        { name: 'Microsoft HoaiMy Online (Natural)', lang: 'vi-VN' } as SpeechSynthesisVoice,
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
});
