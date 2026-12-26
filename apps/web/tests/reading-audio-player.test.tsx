import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReadingDocumentV2 } from '../../../shared/contracts/index.js';
import {
  buildChapterSpeechText,
  buildDateReadingSpeechText,
  buildFullReadingSpeechText,
  isSpeechSynthesisSupported,
  ReadingAudioPlayer,
  type DeepChapterDocumentV2,
} from '../src/components/plain-reading/ReadingAudioPlayer';
import { sacredAudio } from '../src/lib/sacredAudio';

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

interface SpeechCallEvent {
  type: 'speak' | 'cancel' | 'pause' | 'resume';
  text?: string;
}

function createSampleDeepChapter(): DeepChapterDocumentV2 {
  return {
    id: 'ban-than',
    titleVi: 'Bản thân và khí chất',
    hasTuViRules: true,
    hasBaziCrossCheck: true,
    leadParagraphVi: 'Bạn có nền tảng điềm tĩnh và giữ nguyên tắc khá rõ.',
    sections: [
      {
        id: 'ban-than-core',
        kind: 'core',
        headingVi: 'Cốt lõi tính cách',
        bodyVi:
          'Bạn thích nhìn tổng thể trước khi quyết định.\nKhi gặp biến động, bạn thường lùi một nhịp để cân nhắc kỹ.',
        highlightsVi: ['Giữ chữ tín trong cam kết', 'Ưu tiên sự chắc chắn dài hạn'],
      },
      {
        id: 'ban-than-timing',
        kind: 'timing',
        headingVi: 'Nhịp vận hiện tại',
        bodyVi: 'Giai đoạn này thuận lợi cho việc củng cố chuyên môn sâu.',
      },
    ],
    baziBlock: {
      verdict: 'cung_huong',
      verdictLabelVi: 'Cùng hướng',
      tuviDirection: 'steady',
      baziDirection: 'steady',
      summaryVi: 'Nhật chủ vững giúp bạn chịu áp lực công việc tốt.',
      comparisonSummaryVi: 'Cả hai hệ đều nhấn mạnh tính bền bỉ và kỷ luật.',
      practicalShiftVi: 'Tập trung hoàn thiện từng mục tiêu lớn thay vì ôm đồm.',
      baziSourceId: 'bazi-ref-1',
      baziSourceVi: 'Tử Bình Chân Thuyên',
      flipConditionVi: 'Nếu chạy theo nhịp ngắn hạn sẽ dễ mất tập trung.',
      dieuHauNoteVi: 'Khí hậu sinh hơi khô nên cần giữ nhịp nghỉ điều độ.',
    },
    practicalImplicationVi: 'Hãy đặt lịch rà soát mục tiêu mỗi quý để giữ đà ổn định.',
    guidanceBulletsVi: ['Chốt 2 ưu tiên chính trong quý', 'Giữ quỹ thời gian học sâu mỗi tuần'],
    culturalScopeNoteVi: 'Đây là góc nhìn tham khảo văn hóa, không thay thế tư vấn chuyên môn.',
    provenance: {
      ruleCount: 0,
      rules: [],
      supportingExcerpts: [],
    },
    wordCount: 320,
    readingMinutes: 2,
  };
}

function createSampleLegacyChapter(): DeepChapterDocumentV2 {
  return {
    id: 'nghe',
    titleVi: 'Công việc và sự nghiệp',
    hasTuViRules: true,
    hasBaziCrossCheck: false,
    leadParagraphVi: 'Con đường nghề nghiệp hợp với vai trò tổ chức và điều phối.',
    practicalImplicationVi: 'Chủ động nhận các đầu việc có tiêu chí đo lường rõ.',
    provenance: {
      ruleCount: 0,
      rules: [],
      supportingExcerpts: [],
    },
    wordCount: 160,
  };
}

function createSampleFullDocument(): ReadingDocumentV2 {
  return {
    schemaVersion: '2.0.0',
    ruleVersion: 'test-v1',
    mode: 'full_6_chapters',
    silo: 'nam-phai',
    targetYear: 2026,
    hero: {
      headlineVi: 'Nền tảng vững vàng, tiến chậm nhưng chắc',
      subtitleVi: 'Lá số thiên về tích lũy nội lực và mở rộng dần theo độ chín chuyên môn.',
      keyTakeawaysVi: [
        'Điểm mạnh nằm ở sự điềm tĩnh và giữ kỷ luật.',
        'Tài chính ổn nhất khi bám kế hoạch dài hạn.',
      ],
      chartBasisMetaVi: 'Nam · 1990 · Giờ Sửu',
    },
    chapters: [createSampleDeepChapter(), createSampleLegacyChapter()],
    palaceDetailsByBranch: {},
    methodologyFooterVi: 'Đối chiếu độc lập Tử Vi và Bát Tự.',
  };
}

function createSampleDateOnlyDocument(): ReadingDocumentV2 {
  return {
    schemaVersion: '2.0.0',
    ruleVersion: 'test-v1',
    mode: 'date_only',
    silo: 'nam-phai',
    targetYear: 2026,
    hero: {
      headlineVi: 'Đọc theo ngày sinh',
      subtitleVi: 'Chưa xác nhận giờ sinh.',
      keyTakeawaysVi: [],
      chartBasisMetaVi: 'Nam · 1990 · Chưa rõ giờ sinh',
    },
    chapters: [],
    dateReading: {
      headlineVi: 'Bạn có thể đọc gì từ ngày sinh?',
      explanationVi: 'Chỉ hiển thị 3 trụ Năm Tháng Ngày, không suy diễn 12 cung Tử Vi.',
      pillars: [
        { roleVi: 'Năm', stemVi: 'Canh', branchVi: 'Ngọ', labelVi: 'Canh Ngọ' },
        { roleVi: 'Tháng', stemVi: 'Tân', branchVi: 'Tỵ', labelVi: 'Tân Tỵ' },
        { roleVi: 'Ngày', stemVi: 'Giáp', branchVi: 'Tý', labelVi: 'Giáp Tý' },
      ],
      dayOnlyBaziNotesVi: ['Nhật chủ Giáp Mộc sinh tháng Tỵ cần giữ sự điềm tĩnh.'],
      dieuHauNoteVi: 'Khí hậu đầu hạ ấm, hợp môi trường có tính điều hòa.',
      hourRectificationHintVi: 'Bạn có thể mở mục Kiểm tra giờ sinh để đối chiếu thêm.',
    },
    palaceDetailsByBranch: {},
    methodologyFooterVi: 'Đọc giới hạn 3 trụ theo ngày sinh.',
  };
}

describe('ReadingAudioPlayer & Speech Text Builders', () => {
  let spokenUtterances: MockSpeechSynthesisUtterance[];
  let callLog: SpeechCallEvent[];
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
    spokenUtterances = [];
    callLog = [];

    mockSynth = {
      speaking: false,
      paused: false,
      speak: vi.fn((u: MockSpeechSynthesisUtterance) => {
        mockSynth.speaking = true;
        mockSynth.paused = false;
        spokenUtterances.push(u);
        callLog.push({ type: 'speak', text: u.text });
      }),
      cancel: vi.fn(() => {
        mockSynth.speaking = false;
        mockSynth.paused = false;
        callLog.push({ type: 'cancel' });
      }),
      pause: vi.fn(() => {
        mockSynth.paused = true;
        callLog.push({ type: 'pause' });
      }),
      resume: vi.fn(() => {
        mockSynth.paused = false;
        callLog.push({ type: 'resume' });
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
    sacredAudio.setDucked(false);
  });

  afterEach(() => {
    cleanup();
    sacredAudio.setDucked(false);
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('supports Play, Pause, Resume, Stop lifecycle and live progress updates in bar variant', () => {
    const onActiveChange = vi.fn();
    const longText = [
      'Đoạn một giới thiệu tổng quan về khí chất bản mệnh với nhịp điệu vững vàng và rõ ràng trong từng quyết định quan trọng.',
      'Đoạn hai phân tích sâu hơn về cách bạn phối hợp cùng đồng đội và giữ sự ổn định trong công việc dài hạn.',
      'Đoạn ba gợi ý những bước thực hành cụ thể giúp cân bằng sức khỏe, tài chính và đời sống tinh thần.',
    ].join('\n\n');

    function StatefulBarHarness() {
      const [activeId, setActiveId] = useState<string | null>(null);
      return (
        <ReadingAudioPlayer
          id="full-reading"
          label="Nghe toàn bộ bài luận"
          text={longText}
          variant="bar"
          activeAudioId={activeId}
          onActiveAudioChange={(next) => {
            onActiveChange(next);
            setActiveId(next);
          }}
          testId="reading-audio-full"
        />
      );
    }

    render(<StatefulBarHarness />);

    const toggleBtn = screen.getByTestId('reading-audio-full-toggle');

    expect(toggleBtn.textContent).toContain('Nghe');
    expect(screen.queryByTestId('reading-audio-full-stop')).toBeNull();

    // Play
    fireEvent.click(toggleBtn);
    const stopBtn = screen.getByTestId('reading-audio-full-stop') as HTMLButtonElement;
    expect(onActiveChange).toHaveBeenCalledWith('full-reading');
    expect(toggleBtn.textContent).toContain('Tạm dừng');
    expect(stopBtn.disabled).toBe(false);
    expect(sacredAudio.isDucked()).toBe(true);
    expect(spokenUtterances).toHaveLength(1);

    const progressEl = screen.getByTestId('reading-audio-full-progress');
    expect(progressEl.textContent).toMatch(/^Đoạn 1\/3 · 33%$/);
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar.getAttribute('aria-valuenow')).toBe('33');

    // Advance to chunk 2
    act(() => {
      spokenUtterances[0].onend?.(new Event('end'));
    });
    expect(spokenUtterances).toHaveLength(2);
    expect(screen.getByTestId('reading-audio-full-progress').textContent).toBe('Đoạn 2/3 · 67%');
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('67');

    // Pause
    fireEvent.click(toggleBtn);
    expect(mockSynth.pause).toHaveBeenCalledTimes(1);
    expect(toggleBtn.textContent).toContain('Tiếp tục');
    expect(sacredAudio.isDucked()).toBe(false);

    // Resume
    fireEvent.click(toggleBtn);
    expect(mockSynth.resume).toHaveBeenCalledTimes(1);
    expect(toggleBtn.textContent).toContain('Tạm dừng');
    expect(sacredAudio.isDucked()).toBe(true);

    // Stop
    fireEvent.click(stopBtn);
    expect(mockSynth.cancel).toHaveBeenCalled();
    expect(toggleBtn.textContent).toContain('Nghe');
    expect(screen.queryByTestId('reading-audio-full-stop')).toBeNull();
    expect(sacredAudio.isDucked()).toBe(false);
    expect(onActiveChange).toHaveBeenLastCalledWith(null);
    expect(screen.queryByTestId('reading-audio-full-progress')).toBeNull();
  });

  it('supports voice toggle (Nam Minh / Hoài My) and speed selector (0.9x, 1.0x, 1.15x, 1.3x)', () => {
    function Harness() {
      const [activeId, setActiveId] = useState<string | null>(null);
      return (
        <ReadingAudioPlayer
          id="full-reading"
          label="Nghe toàn bộ bài luận"
          text={'Câu đầu tiên của bài luận.\n\nCâu thứ hai của bài luận.'}
          variant="bar"
          activeAudioId={activeId}
          onActiveAudioChange={setActiveId}
          testId="reading-audio-full"
        />
      );
    }

    render(<Harness />);

    fireEvent.click(screen.getByRole('button', { name: 'Tùy chỉnh giọng và tốc độ đọc' }));
    const namMinhBtn = screen.getByTestId('reading-audio-full-voice-nam-minh');
    const hoaiMyBtn = screen.getByTestId('reading-audio-full-voice-hoai-my');
    const speed09 = screen.getByTestId('reading-audio-full-speed-0.9x');
    const speed10 = screen.getByTestId('reading-audio-full-speed-1.0x');
    const speed115 = screen.getByTestId('reading-audio-full-speed-1.15x');
    const speed13 = screen.getByTestId('reading-audio-full-speed-1.3x');

    expect(namMinhBtn.getAttribute('aria-pressed')).toBe('true');
    expect(hoaiMyBtn.getAttribute('aria-pressed')).toBe('false');
    expect(speed10.getAttribute('aria-pressed')).toBe('true');

    // Start playing with default Nam Minh @ 1.0x
    fireEvent.click(screen.getByTestId('reading-audio-full-toggle'));
    expect(spokenUtterances[0].voice?.name).toContain('NamMinh');
    expect(spokenUtterances[0].rate).toBe(1);

    // Switch speed to 1.15x while playing -> next chunk uses 1.15x
    fireEvent.click(speed115);
    expect(speed115.getAttribute('aria-pressed')).toBe('true');
    expect(speed10.getAttribute('aria-pressed')).toBe('false');

    act(() => {
      spokenUtterances[0].onend?.(new Event('end'));
    });
    expect(spokenUtterances[1].rate).toBe(1.15);

    // Switch voice to Hoài My while playing -> restarts smoothly with HoaiMy voice
    fireEvent.click(hoaiMyBtn);
    expect(hoaiMyBtn.getAttribute('aria-pressed')).toBe('true');
    expect(namMinhBtn.getAttribute('aria-pressed')).toBe('false');
    const latestUtterance = spokenUtterances[spokenUtterances.length - 1];
    expect(latestUtterance.voice?.name).toContain('HoaiMy');
    expect(mockSynth.speaking).toBe(true);
    expect(sacredAudio.isDucked()).toBe(true);

    // Verify 0.9x and 1.3x buttons also toggle aria-pressed cleanly
    fireEvent.click(speed09);
    expect(speed09.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(speed13);
    expect(speed13.getAttribute('aria-pressed')).toBe('true');
    expect(speed09.getAttribute('aria-pressed')).toBe('false');
  });

  it('enforces single-active-voice mutual exclusion WITHOUT cancelling the newly started speech', () => {
    function TwoPlayerHarness() {
      const [activeId, setActiveId] = useState<string | null>(null);
      return (
        <div>
          <ReadingAudioPlayer
            id="full-reading"
            label="Nghe toàn bộ bài luận"
            text="Nội dung bài luận tổng thể cho toàn bộ sáu chương."
            variant="bar"
            activeAudioId={activeId}
            onActiveAudioChange={setActiveId}
            testId="reading-audio-full"
          />
          <ReadingAudioPlayer
            id="chapter-ban-than"
            label="Nghe chương này"
            text="Nội dung chi tiết chương Bản thân và khí chất."
            variant="compact"
            activeAudioId={activeId}
            onActiveAudioChange={setActiveId}
            testId="reading-audio-chapter-ban-than"
          />
        </div>
      );
    }

    render(<TwoPlayerHarness />);

    const fullRoot = screen.getByTestId('reading-audio-full');
    const fullToggle = screen.getByTestId('reading-audio-full-toggle');
    const chapterRoot = screen.getByTestId('reading-audio-chapter-ban-than');
    const chapterToggle = screen.getByTestId('reading-audio-chapter-ban-than-toggle');

    // 1. Start full reading
    fireEvent.click(fullToggle);
    expect(fullRoot.getAttribute('data-audio-state')).toBe('playing');
    expect(chapterRoot.getAttribute('data-audio-state')).toBe('idle');
    expect(mockSynth.speaking).toBe(true);

    // Clear callLog to inspect the exact transition sequence when switching to chapter
    callLog.length = 0;

    // 2. Click Play on chapter-ban-than while full-reading is active
    fireEvent.click(chapterToggle);

    // Full reading stopped, chapter is now playing
    expect(fullRoot.getAttribute('data-audio-state')).toBe('idle');
    expect(chapterRoot.getAttribute('data-audio-state')).toBe('playing');
    expect(screen.getByTestId('reading-audio-chapter-ban-than-stop')).toBeTruthy();
    expect(screen.getByTestId('reading-audio-chapter-ban-than-progress').textContent).toBe(
      '1/1 · 100%',
    );

    // CRITICAL RACE-CONDITION ASSERTION:
    // The final speechSynthesis operation MUST be `speak` for chapter-ban-than,
    // with ZERO `cancel` calls happening after it!
    const speakIdx = callLog.findIndex(
      (ev) => ev.type === 'speak' && ev.text?.includes('chương Bản thân'),
    );
    expect(speakIdx).toBeGreaterThanOrEqual(0);
    const cancelsAfterSpeak = callLog.slice(speakIdx + 1).filter((ev) => ev.type === 'cancel');
    expect(cancelsAfterSpeak).toHaveLength(0);
    expect(mockSynth.speaking).toBe(true);
    expect(sacredAudio.isDucked()).toBe(true);

    // 3. Switch back to full-reading and verify reverse direction has zero cancel-after-speak race
    callLog.length = 0;
    fireEvent.click(fullToggle);
    expect(chapterRoot.getAttribute('data-audio-state')).toBe('idle');
    expect(fullRoot.getAttribute('data-audio-state')).toBe('playing');
    const fullSpeakIdx = callLog.findIndex(
      (ev) => ev.type === 'speak' && ev.text?.includes('bài luận tổng thể'),
    );
    expect(fullSpeakIdx).toBeGreaterThanOrEqual(0);
    expect(callLog.slice(fullSpeakIdx + 1).filter((ev) => ev.type === 'cancel')).toHaveLength(0);
    expect(mockSynth.speaking).toBe(true);
    expect(sacredAudio.isDucked()).toBe(true);
  });

  it('cleans up cleanly on unmount and on resetKey change, releasing sacredAudio ducking', () => {
    const onActiveChange = vi.fn();

    function ResettableHarness({ resetKey }: { resetKey: string }) {
      const [activeId, setActiveId] = useState<string | null>(null);
      return (
        <ReadingAudioPlayer
          id="full-reading"
          label="Nghe toàn bộ bài luận"
          text="Đoạn văn bản cho lá số đầu tiên."
          variant="bar"
          activeAudioId={activeId}
          onActiveAudioChange={(next) => {
            onActiveChange(next);
            setActiveId(next);
          }}
          resetKey={resetKey}
          testId="reading-audio-full"
        />
      );
    }

    const { rerender, unmount } = render(<ResettableHarness resetKey="chart-a" />);

    // Start playing on chart-a
    fireEvent.click(screen.getByTestId('reading-audio-full-toggle'));
    expect(sacredAudio.isDucked()).toBe(true);
    expect(mockSynth.speaking).toBe(true);

    // Switch chart -> resetKey changes -> stops playback, cancels speech, releases ducking
    mockSynth.cancel.mockClear();
    rerender(<ResettableHarness resetKey="chart-b" />);

    expect(mockSynth.cancel).toHaveBeenCalled();
    expect(sacredAudio.isDucked()).toBe(false);
    expect(onActiveChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByTestId('reading-audio-full').getAttribute('data-audio-state')).toBe('idle');

    // Start playing again, then unmount -> cancels speech & releases ducking
    fireEvent.click(screen.getByTestId('reading-audio-full-toggle'));
    expect(sacredAudio.isDucked()).toBe(true);
    mockSynth.cancel.mockClear();

    unmount();
    expect(mockSynth.cancel).toHaveBeenCalled();
    expect(sacredAudio.isDucked()).toBe(false);
  });

  it('does not cancel another active player when an idle player unmounts', () => {
    function ConditionalHarness({ showIdle }: { showIdle: boolean }) {
      const [activeId, setActiveId] = useState<string | null>(null);
      return (
        <div>
          <ReadingAudioPlayer
            id="active-player"
            label="Nghe chương đang phát"
            text="Nội dung đang phát."
            variant="compact"
            activeAudioId={activeId}
            onActiveAudioChange={setActiveId}
            testId="player-active"
          />
          {showIdle && (
            <ReadingAudioPlayer
              id="idle-player"
              label="Nghe chương nhàn rỗi"
              text="Nội dung không phát."
              variant="compact"
              activeAudioId={activeId}
              onActiveAudioChange={setActiveId}
              testId="player-idle"
            />
          )}
        </div>
      );
    }

    const { rerender } = render(<ConditionalHarness showIdle={true} />);
    fireEvent.click(screen.getByTestId('player-active-toggle'));
    expect(mockSynth.speaking).toBe(true);
    expect(sacredAudio.isDucked()).toBe(true);

    mockSynth.cancel.mockClear();
    rerender(<ConditionalHarness showIdle={false} />);

    expect(mockSynth.cancel).not.toHaveBeenCalled();
    expect(mockSynth.speaking).toBe(true);
    expect(sacredAudio.isDucked()).toBe(true);
  });

  it('renders graceful unsupported browser fallback without throwing when speechSynthesis is unavailable', () => {
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      writable: true,
      value: undefined,
    });

    expect(isSpeechSynthesisSupported()).toBe(false);

    render(
      <div>
        <ReadingAudioPlayer
          id="full-reading"
          label="Nghe toàn bộ bài luận"
          text="Nội dung bài luận."
          variant="bar"
          activeAudioId={null}
          onActiveAudioChange={vi.fn()}
          testId="unsupported-bar"
        />
        <ReadingAudioPlayer
          id="chapter-ban-than"
          label="Nghe chương này"
          text="Nội dung chương."
          variant="compact"
          activeAudioId={null}
          onActiveAudioChange={vi.fn()}
          testId="unsupported-compact"
        />
      </div>,
    );

    const statuses = screen.getAllByRole('status');
    expect(statuses).toHaveLength(2);
    for (const status of statuses) {
      expect(status.textContent).toContain('Trình duyệt hiện tại không hỗ trợ đọc giọng nói.');
    }
    expect(screen.getByTestId('unsupported-bar').getAttribute('data-audio-state')).toBe(
      'unsupported',
    );
    expect(screen.getByTestId('unsupported-compact').getAttribute('data-audio-state')).toBe(
      'unsupported',
    );
  });

  it('builds speech text cleanly for deep chapters, legacy chapters, full readings, and date_only readings', () => {
    const deepChapter = createSampleDeepChapter();
    const deepText = buildChapterSpeechText(deepChapter);
    expect(deepText).toContain('Bản thân và khí chất');
    expect(deepText).toContain('Bạn có nền tảng điềm tĩnh');
    expect(deepText).toContain('Cốt lõi tính cách');
    expect(deepText).toContain('Giữ chữ tín trong cam kết');
    expect(deepText).toContain('Nhịp vận hiện tại');
    expect(deepText).toContain('Cùng hướng');
    expect(deepText).toContain('Nhật chủ vững giúp bạn chịu áp lực công việc tốt.');
    expect(deepText).toContain('Cả hai hệ đều nhấn mạnh tính bền bỉ và kỷ luật.');
    expect(deepText).toContain('Tập trung hoàn thiện từng mục tiêu lớn');
    expect(deepText).toContain('Khí hậu sinh hơi khô');
    expect(deepText).toContain('Hãy đặt lịch rà soát mục tiêu mỗi quý');
    expect(deepText).toContain('Chốt 2 ưu tiên chính trong quý');
    expect(deepText).toContain('không thay thế tư vấn chuyên môn');
    expect(deepText).not.toContain('undefined');

    const legacyChapter = createSampleLegacyChapter();
    const legacyText = buildChapterSpeechText(legacyChapter);
    expect(legacyText).toContain('Công việc và sự nghiệp');
    expect(legacyText).toContain('Con đường nghề nghiệp hợp với vai trò tổ chức');
    expect(legacyText).toContain('Chủ động nhận các đầu việc có tiêu chí đo lường rõ.');
    expect(legacyText).not.toContain('undefined');

    const fullDoc = createSampleFullDocument();
    const fullText = buildFullReadingSpeechText(fullDoc);
    expect(fullText).toContain(fullDoc.hero.headlineVi);
    expect(fullText).toContain(fullDoc.hero.subtitleVi);
    expect(fullText).toContain('Điểm mạnh nằm ở sự điềm tĩnh');
    expect(fullText).toContain('Bản thân và khí chất');
    expect(fullText).toContain('Công việc và sự nghiệp');

    const dateDoc = createSampleDateOnlyDocument();
    const dateText = buildDateReadingSpeechText(dateDoc);
    expect(dateText).toContain('Bạn có thể đọc gì từ ngày sinh?');
    expect(dateText).toContain('Chỉ hiển thị 3 trụ Năm Tháng Ngày');
    expect(dateText).toContain('Nhật chủ Giáp Mộc sinh tháng Tỵ');
    expect(dateText).toContain('Khí hậu đầu hạ ấm');
    expect(dateText).toContain('Kiểm tra giờ sinh');
    // Strictly never fabricates palaces or hours
    expect(dateText).not.toContain('Cung Mệnh');
    expect(dateText).not.toContain('Giờ Sửu');
    expect(buildDateReadingSpeechText(fullDoc)).toBe('');
  });

  it('requires explicit user opt-in before using remote Vietnamese voices and plays seamlessly once consented', () => {
    mockSynth.getVoices.mockReturnValue([
      {
        name: 'Microsoft NamMinh Online (Natural)',
        lang: 'vi-VN',
        localService: false,
      } as SpeechSynthesisVoice,
    ]);

    function RemoteOptInHarness() {
      const [activeId, setActiveId] = useState<string | null>(null);
      return (
        <div>
          <ReadingAudioPlayer
            id="full-reading"
            label="Nghe toàn bộ bài luận"
            text="Nội dung bài luận cá nhân cần giữ riêng tư."
            variant="bar"
            activeAudioId={activeId}
            onActiveAudioChange={setActiveId}
            testId="remote-bar"
          />
          <ReadingAudioPlayer
            id="chapter-1"
            label="Nghe chương này"
            text="Nội dung chương một."
            variant="compact"
            activeAudioId={activeId}
            onActiveAudioChange={setActiveId}
            testId="remote-compact"
          />
        </div>
      );
    }

    render(<RemoteOptInHarness />);

    // Bar shows inline remote opt-in notice/switch proactively when only remote voices exist
    const barRoot = screen.getByTestId('remote-bar');
    expect(barRoot.getAttribute('data-voice-status')).toBe('remote-opt-in-required');
    const barOptInSwitch = screen.getByTestId('remote-bar-remote-opt-in-toggle');
    expect(barOptInSwitch.getAttribute('role')).toBe('switch');
    expect(barOptInSwitch.getAttribute('aria-checked')).toBe('false');
    expect(barOptInSwitch.textContent).toContain('Giọng đọc trình duyệt ngoài máy (cần đồng ý)');
    expect(barOptInSwitch.className).toContain('min-h-[44px]');

    // Clicking Play BEFORE opting in must NEVER call speechSynthesis.speak
    fireEvent.click(screen.getByTestId('remote-bar-toggle'));
    expect(mockSynth.speak).not.toHaveBeenCalled();
    expect(barRoot.getAttribute('data-audio-state')).toBe('idle');

    // Compact stays clean until Play is clicked, then prompts for opt-in without leaking narration
    expect(screen.queryByTestId('remote-compact-remote-opt-in-toggle')).toBeNull();
    fireEvent.click(screen.getByTestId('remote-compact-toggle'));
    expect(mockSynth.speak).not.toHaveBeenCalled();
    expect(screen.getByTestId('remote-compact-remote-opt-in-toggle')).toBeTruthy();

    // User explicitly opts in on bar -> now Play synthesizes via remote voice
    fireEvent.click(barOptInSwitch);
    expect(barOptInSwitch.getAttribute('aria-checked')).toBe('true');
    expect(barRoot.getAttribute('data-voice-status')).toBe('remote-allowed');

    fireEvent.click(screen.getByTestId('remote-bar-toggle'));
    expect(mockSynth.speak).toHaveBeenCalledTimes(1);
    expect(spokenUtterances[0].voice?.name).toContain('NamMinh Online');
    expect(barRoot.getAttribute('data-audio-state')).toBe('playing');

    // Turning opt-in OFF while playing stops remote synthesis immediately
    mockSynth.cancel.mockClear();
    fireEvent.click(barOptInSwitch);
    expect(barOptInSwitch.getAttribute('aria-checked')).toBe('false');
    expect(mockSynth.cancel).toHaveBeenCalled();
    expect(barRoot.getAttribute('data-audio-state')).toBe('idle');
  });

  it('calls synth.resume() after synth.cancel() and before synth.speak() when switching chapters or restarting from paused state', () => {
    // Simulate real browser quirk: cancel() clears speaking but leaves paused === true
    mockSynth.cancel.mockImplementation(() => {
      mockSynth.speaking = false;
      callLog.push({ type: 'cancel' });
    });

    function PausedSwitchHarness() {
      const [activeId, setActiveId] = useState<string | null>(null);
      return (
        <div>
          <ReadingAudioPlayer
            id="full-reading"
            label="Nghe toàn bộ bài luận"
            text="Nội dung bài luận tổng quan."
            variant="bar"
            activeAudioId={activeId}
            onActiveAudioChange={setActiveId}
            testId="paused-full"
          />
          <ReadingAudioPlayer
            id="chapter-ban-than"
            label="Nghe chương này"
            text="Nội dung chương Bản thân."
            variant="compact"
            activeAudioId={activeId}
            onActiveAudioChange={setActiveId}
            testId="paused-chapter"
          />
        </div>
      );
    }

    render(<PausedSwitchHarness />);

    const fullToggle = screen.getByTestId('paused-full-toggle');
    const chapterToggle = screen.getByTestId('paused-chapter-toggle');

    // 1. Play full reading -> Pause -> Switch to chapter
    fireEvent.click(fullToggle);
    fireEvent.click(fullToggle); // pause
    expect(screen.getByTestId('paused-full').getAttribute('data-audio-state')).toBe('paused');
    expect(mockSynth.paused).toBe(true);

    callLog.length = 0;
    fireEvent.click(chapterToggle);

    expect(screen.getByTestId('paused-full').getAttribute('data-audio-state')).toBe('idle');
    expect(screen.getByTestId('paused-chapter').getAttribute('data-audio-state')).toBe('playing');

    const lastCancelIdx1 = callLog.map((e) => e.type).lastIndexOf('cancel');
    const resumeIdx1 = callLog.findIndex((e) => e.type === 'resume');
    const speakIdx1 = callLog.findIndex(
      (e) => e.type === 'speak' && e.text?.includes('chương Bản thân'),
    );
    expect(lastCancelIdx1).toBeGreaterThanOrEqual(0);
    expect(resumeIdx1).toBeGreaterThan(lastCancelIdx1);
    expect(speakIdx1).toBeGreaterThan(resumeIdx1);
    expect(mockSynth.paused).toBe(false);

    // 2. Pause chapter -> Stop -> Play full reading
    fireEvent.click(chapterToggle); // pause chapter
    expect(mockSynth.paused).toBe(true);
    callLog.length = 0;
    fireEvent.click(screen.getByTestId('paused-chapter-stop'));
    expect(mockSynth.paused).toBe(true); // browser cancel() left paused === true
    fireEvent.click(fullToggle);

    const lastCancelIdx2 = callLog.map((e) => e.type).lastIndexOf('cancel');
    const resumeIdx2 = callLog.findIndex((e) => e.type === 'resume');
    const speakIdx2 = callLog.findIndex(
      (e) => e.type === 'speak' && e.text?.includes('bài luận tổng quan'),
    );
    expect(lastCancelIdx2).toBeGreaterThanOrEqual(0);
    expect(resumeIdx2).toBeGreaterThan(lastCancelIdx2);
    expect(speakIdx2).toBeGreaterThan(resumeIdx2);
    expect(mockSynth.paused).toBe(false);

    // 3. Same-player Pause -> Stop -> Play
    fireEvent.click(fullToggle); // pause full
    expect(mockSynth.paused).toBe(true);
    callLog.length = 0;
    fireEvent.click(screen.getByTestId('paused-full-stop'));
    fireEvent.click(fullToggle);

    const lastCancelIdx3 = callLog.map((e) => e.type).lastIndexOf('cancel');
    const resumeIdx3 = callLog.findIndex((e) => e.type === 'resume');
    const speakIdx3 = callLog.findIndex(
      (e) => e.type === 'speak' && e.text?.includes('bài luận tổng quan'),
    );
    expect(lastCancelIdx3).toBeGreaterThanOrEqual(0);
    expect(resumeIdx3).toBeGreaterThan(lastCancelIdx3);
    expect(speakIdx3).toBeGreaterThan(resumeIdx3);
    expect(mockSynth.paused).toBe(false);
  });
});
