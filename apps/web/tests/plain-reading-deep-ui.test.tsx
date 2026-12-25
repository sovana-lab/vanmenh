/** @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { READING_CHAPTER_IDS } from '../../../shared/contracts/index.js';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import type { DeepChapterDocumentV2 } from '../src/components/plain-reading/ReadingAudioPlayer';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

const BASE_PROFILE: BirthProfileState = {
  ...createBlankBirthProfile(),
  fullName: 'Nguyễn Minh',
  hasBirthDate: true,
  hasBirthTime: true,
  hourCertaintyMode: 'EXACT_TIME',
  year: 1968,
  month: 5,
  day: 15,
  hour: 1,
  minute: 15,
};

interface MockSpeechHarness {
  speak: ReturnType<typeof vi.fn>;
  cancel: ReturnType<typeof vi.fn>;
  pause: ReturnType<typeof vi.fn>;
  resume: ReturnType<typeof vi.fn>;
  events: string[];
  spokenTexts: string[];
}

function installMockSpeechSynthesis(): MockSpeechHarness {
  const events: string[] = [];
  const spokenTexts: string[] = [];

  class MockUtterance {
    text: string;
    lang = '';
    rate = 1;
    pitch = 1;
    voice: SpeechSynthesisVoice | null = null;
    onstart: (() => void) | null = null;
    onend: (() => void) | null = null;
    onerror: ((e: { error: string }) => void) | null = null;

    constructor(text: string) {
      this.text = text;
    }
  }

  const speak = vi.fn((utterance: MockUtterance) => {
    events.push(`speak:${utterance.text.slice(0, 24)}`);
    spokenTexts.push(utterance.text);
  });
  const cancel = vi.fn(() => {
    events.push('cancel');
  });
  const pause = vi.fn(() => {
    events.push('pause');
  });
  const resume = vi.fn(() => {
    events.push('resume');
  });

  vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance);
  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    writable: true,
    value: {
      speak,
      cancel,
      pause,
      resume,
      speaking: false,
      paused: false,
      getVoices: () => [
        {
          name: 'Microsoft NamMinh Online (Natural)',
          lang: 'vi-VN',
          localService: true,
        } as SpeechSynthesisVoice,
        {
          name: 'Microsoft HoaiMy Online (Natural)',
          lang: 'vi-VN',
          localService: true,
        } as SpeechSynthesisVoice,
      ],
    },
  });

  return { speak, cancel, pause, resume, events, spokenTexts };
}

function buildDeepBundle() {
  const bundle = createMockBundle('saigon-1968');
  const doc = bundle.readingDocument!;
  const deepChapters: DeepChapterDocumentV2[] = doc.chapters.map((chapter, idx) => ({
    ...chapter,
    readingMinutes: idx === 0 ? 4 : 3,
    sections:
      idx === 0
        ? [
            {
              id: 'cot-loi',
              kind: 'core',
              headingVi: 'Cốt lõi Mệnh – Thân',
              bodyVi:
                'Đoạn phân tích thứ nhất về Tử Vi Miếu địa và Hóa Khoa.\n\nĐoạn phân tích thứ hai về nhịp dịch chuyển cung Thân cư Thiên Di.',
              highlightsVi: [
                'Giữ trục tự chủ rõ ràng trước khi mở rộng.',
                'Tránh đốt cháy giai đoạn khi gặp Triệt Lộ.',
              ],
            },
            {
              id: 'tuong-tac',
              kind: 'interactions',
              headingVi: 'Tương tác Tam Phương Tứ Chính',
              bodyVi: 'Phân tích sự hội chiếu của Tả Phụ và Kình Dương trên trục Mệnh – Di.',
            },
          ]
        : [
            {
              id: 'phan-tich-sau',
              kind: 'core',
              headingVi: `Phân tích chiều sâu — ${chapter.titleVi}`,
              bodyVi: `Luận giải mở rộng cho chương ${chapter.titleVi}.`,
            },
          ],
    guidanceBulletsVi:
      idx === 0
        ? [
            'Lập tiêu chí đánh giá rõ trước mỗi cam kết mới.',
            'Dành 15 phút cuối tuần rà soát lại các đầu việc trọng tâm.',
          ]
        : undefined,
  }));

  return {
    ...bundle,
    readingDocument: {
      ...doc,
      chapters: deepChapters,
    },
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/vi/east');
});

describe('PlainReadingView — Deep Editorial UI, Hash-Safe Navigation & Audio Integration', () => {
  it('clicks every 01..06 chapter jump button without mutating window.location.hash, scrolls smoothly, focuses heading, and updates aria-current', async () => {
    installMockSpeechSynthesis();
    const initialHash = '#g=male&y=1968&m=5&d=15&h=1&min=15';
    window.history.replaceState(null, '', `/vi/east${initialHash}`);
    expect(window.location.hash).toBe(initialHash);

    const scrollSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollSpy;

    const bundle = createMockBundle('saigon-1968');
    render(
      <PlainReadingView
        profile={BASE_PROFILE}
        bundle={bundle}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );

    const nav = screen.getByTestId('plain-chapter-nav');
    const navButtons = within(nav).getAllByRole('tab');
    expect(navButtons).toHaveLength(6);
    expect(within(nav).queryAllByRole('link')).toHaveLength(0);
    expect(screen.getByTestId('chapter-jump-ban-than').getAttribute('aria-current')).toBe('location');

    for (const id of READING_CHAPTER_IDS) {
      scrollSpy.mockClear();
      const jumpBtn = screen.getByTestId(`chapter-jump-${id}`);
      fireEvent.click(jumpBtn);

      expect(window.location.hash).toBe(initialHash);
      await waitFor(() => {
        expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' });
      });
      expect(jumpBtn.getAttribute('aria-current')).toBe('location');
      expect(document.activeElement?.id).toBe(`continuous-chapter-heading-${id}`);

      for (const otherId of READING_CHAPTER_IDS) {
        if (otherId !== id) {
          expect(screen.getByTestId(`chapter-jump-${otherId}`).getAttribute('aria-current')).toBeNull();
        }
      }
    }
  });

  it('tracks active chapter via IntersectionObserver when available and disconnects cleanly on unmount', () => {
    installMockSpeechSynthesis();
    let capturedCallback: IntersectionObserverCallback | null = null;
    const observeSpy = vi.fn();
    const disconnectSpy = vi.fn();

    class MockIntersectionObserver implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = '';
      readonly thresholds = [];
      constructor(cb: IntersectionObserverCallback) {
        capturedCallback = cb;
      }
      observe = observeSpy;
      unobserve = vi.fn();
      disconnect = disconnectSpy;
      takeRecords = () => [];
    }

    vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);

    const { unmount } = render(
      <PlainReadingView
        profile={BASE_PROFILE}
        bundle={createMockBundle('saigon-1968')}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);

    expect(observeSpy).toHaveBeenCalledTimes(6);
    const taiDienSection = screen.getByTestId('continuous-chapter-tai-dien');

    act(() => {
      capturedCallback?.(
        [
          {
            target: taiDienSection,
            isIntersecting: true,
            intersectionRatio: 0.75,
          } as unknown as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver,
      );
    });

    expect(screen.getByTestId('chapter-jump-tai-dien').getAttribute('aria-current')).toBe('location');
    expect(screen.getByTestId('chapter-jump-ban-than').getAttribute('aria-current')).toBeNull();

    unmount();
    expect(disconnectSpy).toHaveBeenCalledOnce();
  });

  it('renders deep chapter sections, multi-paragraph prose, highlights, guidance bullets, and reading-time badges cleanly', () => {
    installMockSpeechSynthesis();
    const deepBundle = buildDeepBundle();
    const { container } = render(
      <PlainReadingView
        profile={BASE_PROFILE}
        bundle={deepBundle}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);

    // 4 + 3*5 = 19 minutes total
    expect(screen.getByTestId('plain-reading-time-badge').textContent).toContain('~19 phút đọc · 6 chương sâu');
    expect(screen.getByTestId('chapter-reading-time-ban-than').textContent).toContain('~4 phút đọc');
    expect(screen.getByTestId('chapter-reading-time-nghe').textContent).toContain('~3 phút đọc');

    // Deep subsections with h3 headings, split paragraphs, and highlights
    const banThanSections = screen.getByTestId('chapter-sections-ban-than');
    const coreSub = within(banThanSections).getByTestId('chapter-subsection-ban-than-cot-loi');
    expect(within(coreSub).getByRole('heading', { level: 3 }).textContent).toBe('Cốt lõi Mệnh – Thân');
    expect(coreSub.textContent).toContain('Đoạn phân tích thứ nhất về Tử Vi Miếu địa');
    expect(coreSub.textContent).toContain('Đoạn phân tích thứ hai về nhịp dịch chuyển');
    expect(coreSub.querySelectorAll('p').length).toBe(2);

    const highlights = within(
      screen.getByTestId('chapter-subsection-highlights-ban-than-cot-loi'),
    ).getAllByRole('listitem');
    expect(highlights).toHaveLength(2);
    expect(highlights[0]?.textContent).toContain('Giữ trục tự chủ rõ ràng');

    // Subsection without highlights does not render an empty list
    const interactionsSub = screen.getByTestId('chapter-subsection-ban-than-tuong-tac');
    expect(interactionsSub.querySelector('ul')).toBeNull();

    // Guidance bullets inside Practical Implication box
    const guidanceBullets = within(
      screen.getByTestId('chapter-guidance-bullets-ban-than'),
    ).getAllByRole('listitem');
    expect(guidanceBullets).toHaveLength(2);
    expect(guidanceBullets[1]?.textContent).toContain('Dành 15 phút cuối tuần');

    // Exactly 1 provenance drawer per chapter preserved
    expect(container.querySelectorAll('[data-testid^="chapter-provenance-"]')).toHaveLength(6);
  });

  it('falls back cleanly on legacy chapters without sections, guidanceBulletsVi, or readingMinutes', () => {
    installMockSpeechSynthesis();
    const legacyBundle = createMockBundle('saigon-1968');
    render(
      <PlainReadingView
        profile={BASE_PROFILE}
        bundle={legacyBundle}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);

    // Fallback minutes: 6 chapters * ~1 min = 6 min
    expect(screen.getByTestId('plain-reading-time-badge').textContent).toContain('~6 phút đọc · 6 chương sâu');
    for (const id of READING_CHAPTER_IDS) {
      expect(screen.queryByTestId(`chapter-sections-${id}`)).toBeNull();
      expect(screen.queryByTestId(`chapter-guidance-bullets-${id}`)).toBeNull();
      expect(screen.getByTestId(`chapter-reading-time-${id}`).textContent).toMatch(/~\d+ phút đọc/);
    }
  });

  it('enforces single-active-voice mutual exclusion between full bar and per-chapter compact players and cleans up on chart switch and unmount', () => {
    const speech = installMockSpeechSynthesis();
    const bundle1 = createMockBundle('saigon-1968');
    const bundle2 = createMockBundle('hanoi-hcmc-1996');
    bundle2.readingDocument = {
      ...bundle2.readingDocument!,
      hero: {
        ...bundle2.readingDocument!.hero,
        headlineVi: 'Lá số mới — Khác hồ sơ hoàn toàn',
        chartBasisMetaVi: 'Mệnh tại Ngọ · Hỏa Lục Cục',
      },
    };

    const { rerender, unmount } = render(
      <PlainReadingView
        profile={BASE_PROFILE}
        bundle={bundle1}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);

    const fullBar = screen.getByTestId('reading-audio-full');
    const ch1Audio = screen.getByTestId('reading-audio-chapter-ban-than');
    const ch2Audio = screen.getByTestId('reading-audio-chapter-nghe');

    // Start full reading bar
    fireEvent.click(screen.getByTestId('reading-audio-full-toggle'));
    expect(fullBar.getAttribute('data-audio-state')).toBe('playing');
    expect(ch1Audio.getAttribute('data-audio-state')).toBe('idle');
    expect(speech.speak).toHaveBeenCalled();

    // Switch to chapter 1 compact player: full bar yields cleanly WITHOUT killing ch1's speech
    speech.events.length = 0;
    fireEvent.click(screen.getByTestId('reading-audio-chapter-ban-than-toggle'));
    expect(fullBar.getAttribute('data-audio-state')).toBe('idle');
    expect(ch1Audio.getAttribute('data-audio-state')).toBe('playing');
    expect(speech.events[speech.events.length - 1]).toMatch(/^speak:/);

    // Switch from chapter 1 to chapter 2
    speech.events.length = 0;
    fireEvent.click(screen.getByTestId('reading-audio-chapter-nghe-toggle'));
    expect(ch1Audio.getAttribute('data-audio-state')).toBe('idle');
    expect(ch2Audio.getAttribute('data-audio-state')).toBe('playing');
    expect(speech.events[speech.events.length - 1]).toMatch(/^speak:/);

    // Chart switch resets active audio and cancels speech cleanly
    speech.cancel.mockClear();
    rerender(
      <PlainReadingView
        profile={{ ...BASE_PROFILE, year: 1996, month: 10, day: 12 }}
        bundle={bundle2}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );
    expect(screen.getByTestId('reading-audio-chapter-nghe').getAttribute('data-audio-state')).toBe('idle');
    expect(speech.cancel).toHaveBeenCalled();

    // Start again then unmount — cleans up speech
    fireEvent.click(screen.getByTestId('reading-audio-full-toggle'));
    expect(screen.getByTestId('reading-audio-full').getAttribute('data-audio-state')).toBe('playing');
    speech.cancel.mockClear();
    unmount();
    expect(speech.cancel).toHaveBeenCalled();
  });

  it('attaches ReadingAudioPlayer to DateReading while preserving strict date_only boundaries', () => {
    const speech = installMockSpeechSynthesis();
    const dateBundle = createMockBundle('saigon-1968', { invariantIntersection: true });

    const { unmount } = render(
      <PlainReadingView
        profile={{ ...BASE_PROFILE, hasBirthTime: false, hourCertaintyMode: 'UNKNOWN' }}
        bundle={dateBundle}
        isInvariantBundle={true}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );

    expect(screen.getByTestId('reading-audio-date')).toBeTruthy();
    expect(screen.queryByTestId('plain-chapter-nav')).toBeNull();
    for (const id of READING_CHAPTER_IDS) {
      expect(screen.queryByTestId(`continuous-chapter-${id}`)).toBeNull();
    }

    fireEvent.click(screen.getByTestId('reading-audio-date-toggle'));
    expect(screen.getByTestId('reading-audio-date').getAttribute('data-audio-state')).toBe('playing');
    expect(speech.spokenTexts.join(' ')).toContain('Bạn có thể đọc gì từ ngày sinh?');
    expect(speech.spokenTexts.join(' ')).not.toContain('Tử Vi Miếu');

    speech.cancel.mockClear();
    unmount();
    expect(speech.cancel).toHaveBeenCalled();
  });
});
