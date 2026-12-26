/** @vitest-environment jsdom */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  PlainReadingView,
  formatCulturalScopeNote,
} from '../src/components/plain-reading/PlainReadingView';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

const PLAIN_READING_DIR = resolve(
  process.cwd(),
  'src/components/plain-reading',
);

const BASE_PROFILE: BirthProfileState = {
  ...createBlankBirthProfile(),
  hasBirthDate: true,
  hasBirthTime: true,
  hourCertaintyMode: 'EXACT_TIME',
  year: 1968,
  month: 5,
  day: 15,
  hour: 1,
  minute: 15,
};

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

function installMockSpeechSynthesis() {
  const spoken: MockSpeechSynthesisUtterance[] = [];
  const synth = {
    speaking: false,
    paused: false,
    speak: vi.fn((u: MockSpeechSynthesisUtterance) => {
      synth.speaking = true;
      synth.paused = false;
      spoken.push(u);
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
    getVoices: vi.fn(() => [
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
    ]),
  };
  Object.defineProperty(window, 'speechSynthesis', {
    configurable: true,
    writable: true,
    value: synth,
  });
  vi.stubGlobal('SpeechSynthesisUtterance', MockSpeechSynthesisUtterance);
  return { synth, spoken };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('PlainReadingView & ReadingAudioPlayer — Gen 2 Editorial Craft', () => {
  it('renders single-row .vm-chapter-nav with 6 <button type="button"> tabs (0 anchor links) and crisp short labels', () => {
    installMockSpeechSynthesis();
    render(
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

    const nav = screen.getByTestId('plain-chapter-nav');
    expect(nav.querySelectorAll('a[href^="#"]')).toHaveLength(0);
    expect(within(nav).queryAllByRole('link')).toHaveLength(0);

    const buttons = within(nav).getAllByRole('tab');
    expect(buttons).toHaveLength(6);
    for (const btn of buttons) {
      expect(btn.getAttribute('type')).toBe('button');
    }

    const normalizedLabels = buttons.map((btn) =>
      (btn.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );
    expect(normalizedLabels).toEqual([
      '01Bản thân',
      '02Học & Nghề',
      '03Tiền & Nhà',
      '04Tình cảm',
      '05Dưỡng sinh',
      '06Vận năm',
    ]);

    const progress = screen.getByTestId('reading-scroll-progress');
    expect(progress).toBeTruthy();
    expect(nav.contains(progress)).toBe(true);
    expect(progress.getAttribute('aria-hidden')).toBe('true');
  });

  it('enforces single-row nowrap solid sticky .vm-chapter-nav, deterministic JS scroll progress bar without animation-timeline, prefers-reduced-motion, 0.95em prose rhythm, Newsreader 1.38 line-height, and zero backdrop-filter in plainReading.css', () => {
    const css = readFileSync(resolve(PLAIN_READING_DIR, 'plainReading.css'), 'utf8');

    const navBlock = css.match(/\.vm-chapter-nav\s*\{[^}]*\}/)?.[0] ?? '';
    expect(navBlock).toContain('position: sticky');
    expect(navBlock).toContain('overflow: visible');
    expect(navBlock).toContain('background: var(--bg-canvas)');
    expect(navBlock).toContain('min-height: 44px');

    const trackBlock = css.match(/\.vm-chapter-nav-track\s*\{[^}]*\}/)?.[0] ?? '';
    expect(trackBlock).toContain('flex-wrap: nowrap');
    expect(trackBlock).toContain('overflow-x: auto');
    expect(trackBlock).toContain('scroll-snap-type: x proximity');
    expect(trackBlock).toContain('scrollbar-width: none');
    expect(css).toContain('.vm-chapter-nav-track::-webkit-scrollbar');
    expect(css).not.toMatch(/\.vm-chapter-nav(?:-track)?\s*\{[^}]*flex-wrap:\s*wrap/);

    expect(css).not.toContain('animation-timeline');
    expect(css).toContain('width: var(--vm-read-progress, 0%)');
    expect(css).toContain('bottom: -1px');
    expect(css).toContain('height: 2px');
    expect(css).toContain('linear-gradient(90deg, #9B2C20 0%, #C2410C 60%, #B4782C 100%)');
    expect(css).toContain('linear-gradient(90deg, #E5735E 0%, #F0A875 100%)');
    expect(css).toContain('box-shadow: 0 0 6px rgba(240, 168, 117, 0.45)');
    expect(css).toContain('linear-gradient(90deg, var(--astral-gold), var(--vermilion-anchor))');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    const reducedMotionBlock =
      css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[\s\S]*?\n\}/)?.[0] ?? '';
    expect(reducedMotionBlock).toContain('transition: none');
    expect(reducedMotionBlock).not.toContain('opacity: 0');

    expect(css).toMatch(/\.vm-chapter-heading\s*\{[^}]*line-height:\s*1\.38/);
    expect(css).toMatch(/\.vm-chapter-heading\s*\{[^}]*font-optical-sizing:\s*auto/);
    expect(css).toMatch(/\.vm-chapter-heading\s*\{[^}]*font-kerning:\s*normal/);
    expect(css).toContain('gap: 0.95em');

    const cssNoComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(cssNoComments).not.toMatch(/backdrop-filter\s*:/i);
  });

  it('never doubles "Phạm vi văn hóa:" prefix regardless of input format', () => {
    expect(formatCulturalScopeNote('Phạm vi văn hóa: Chỉ mang tính tham khảo.')).toBe(
      'Phạm vi văn hóa: Chỉ mang tính tham khảo.',
    );
    expect(
      formatCulturalScopeNote('  phạm vi văn hóa: Chỉ mang tính tham khảo.  '),
    ).toBe('phạm vi văn hóa: Chỉ mang tính tham khảo.');
    expect(
      formatCulturalScopeNote('Phạm vi văn hóa: Phạm vi văn hóa: Chỉ mang tính tham khảo.'),
    ).toBe('Phạm vi văn hóa: Chỉ mang tính tham khảo.');
    expect(
      formatCulturalScopeNote('Ghi chú phạm vi văn hóa: Chỉ mang tính tham khảo.'),
    ).toBe('Ghi chú phạm vi văn hóa: Chỉ mang tính tham khảo.');
    expect(formatCulturalScopeNote('Chỉ mang tính tham khảo.')).toBe(
      'Phạm vi văn hóa: Chỉ mang tính tham khảo.',
    );

    installMockSpeechSynthesis();
    const bundle = createMockBundle('saigon-1968');
    const doc = bundle.readingDocument!;
    bundle.readingDocument = {
      ...doc,
      chapters: doc.chapters.map((ch) =>
        ch.id === 'tat-ach'
          ? {
              ...ch,
              culturalScopeNoteVi:
                'Phạm vi văn hóa: Nội dung Tật Ách chỉ phản ánh thói quen sinh hoạt cổ thư.',
            }
          : ch,
      ),
    };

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
    fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);

    const scopeText = screen.getByTestId('chapter-cultural-scope-tat-ach').textContent ?? '';
    expect(scopeText).toBe(
      'Phạm vi văn hóa: Nội dung Tật Ách chỉ phản ánh thói quen sinh hoạt cổ thư.',
    );
    expect(scopeText.toLowerCase().match(/phạm vi văn hóa/g)).toHaveLength(1);
  });

  it('contains zero decorative ✨ sparkles in PlainReadingView, ReadingAudioPlayer, CSS, and rendered DOM', () => {
    installMockSpeechSynthesis();
    const viewSrc = readFileSync(resolve(PLAIN_READING_DIR, 'PlainReadingView.tsx'), 'utf8');
    const audioSrc = readFileSync(resolve(PLAIN_READING_DIR, 'ReadingAudioPlayer.tsx'), 'utf8');
    const cssSrc = readFileSync(resolve(PLAIN_READING_DIR, 'plainReading.css'), 'utf8');

    expect(viewSrc).not.toContain('✨');
    expect(audioSrc).not.toContain('✨');
    expect(cssSrc).not.toContain('✨');

    const { container } = render(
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
    expect(container.textContent).not.toContain('✨');
  });

  it('omits plain-hero-basis-meta when identical to subtitleVi and renders quiet colophon strip when distinct', () => {
    installMockSpeechSynthesis();
    const bundleSame = createMockBundle('saigon-1968');
    const sharedSubtitle = bundleSame.readingDocument!.hero.subtitleVi;
    bundleSame.readingDocument = {
      ...bundleSame.readingDocument!,
      hero: {
        ...bundleSame.readingDocument!.hero,
        chartBasisMetaVi: `  ${sharedSubtitle}  `,
      },
    };

    const { rerender } = render(
      <PlainReadingView
        profile={BASE_PROFILE}
        bundle={bundleSame}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );
    expect(screen.queryByTestId('plain-hero-basis-meta')).toBeNull();

    const bundleDistinct = createMockBundle('saigon-1968');
    rerender(
      <PlainReadingView
        profile={BASE_PROFILE}
        bundle={bundleDistinct}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );
    const meta = screen.getByTestId('plain-hero-basis-meta');
    expect(meta.className).toContain('vm-hero-basis-meta');
    expect(meta.className).not.toContain('rounded-lg');
  });

  it('positions compact ReadingAudioPlayer ribbon right beneath Hero while preserving voice, speed, play, pause, and stop controls', () => {
    const { synth, spoken } = installMockSpeechSynthesis();
    render(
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

    const hero = screen.getByTestId('plain-hero-verdict');
    const audioBar = screen.getByTestId('reading-audio-full');
    const summary = screen.getByTestId('plain-summary-card');

    // Hero precedes Audio Ribbon which precedes Summary
    expect(
      hero.compareDocumentPosition(audioBar) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      audioBar.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    const toggle = screen.getByTestId('reading-audio-full-toggle');
    expect(screen.queryByTestId('reading-audio-full-stop')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Tùy chỉnh giọng và tốc độ đọc' }));
    const hoaiMy = screen.getByTestId('reading-audio-full-voice-hoai-my');
    const speed115 = screen.getByTestId('reading-audio-full-speed-1.15x');

    fireEvent.click(hoaiMy);
    fireEvent.click(speed115);
    fireEvent.click(toggle);

    const stop = screen.getByTestId('reading-audio-full-stop') as HTMLButtonElement;
    expect(audioBar.getAttribute('data-audio-state')).toBe('playing');
    expect(stop.disabled).toBe(false);
    expect(hoaiMy.getAttribute('aria-pressed')).toBe('true');
    expect(speed115.getAttribute('aria-pressed')).toBe('true');
    expect(spoken[0]?.voice?.name).toContain('HoaiMy');
    expect(spoken[0]?.rate).toBeGreaterThanOrEqual(1.15);

    fireEvent.click(toggle);
    expect(synth.pause).toHaveBeenCalledTimes(1);
    expect(audioBar.getAttribute('data-audio-state')).toBe('paused');

    fireEvent.click(stop);
    expect(audioBar.getAttribute('data-audio-state')).toBe('idle');
    expect(screen.queryByTestId('reading-audio-full-stop')).toBeNull();
  });

  it('updates reading-scroll-progress deterministically on passive scroll/resize, anchors inside .vm-chapter-nav, hides at scrollY<=40, clamps >=14% when scrolled, honors prefers-reduced-motion, and cleans up on unmount', () => {
    installMockSpeechSynthesis();

    let scrollYValue = 0;
    let innerHeightValue = 1000;
    let scrollHeightValue = 2000;
    const origScrollY = Object.getOwnPropertyDescriptor(window, 'scrollY');
    const origInnerHeight = Object.getOwnPropertyDescriptor(window, 'innerHeight');
    const origScrollHeight = Object.getOwnPropertyDescriptor(
      document.documentElement,
      'scrollHeight',
    );

    Object.defineProperty(window, 'scrollY', {
      configurable: true,
      get: () => scrollYValue,
    });
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      get: () => innerHeightValue,
    });
    Object.defineProperty(document.documentElement, 'scrollHeight', {
      configurable: true,
      get: () => scrollHeightValue,
    });

    const addListenerSpy = vi.spyOn(window, 'addEventListener');
    const removeListenerSpy = vi.spyOn(window, 'removeEventListener');
    const rafQueue = new Map<number, FrameRequestCallback>();
    let nextRafId = 1;
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb: FrameRequestCallback) => {
      const id = nextRafId++;
      rafQueue.set(id, cb);
      return id;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id: number) => {
      rafQueue.delete(id);
    });
    const flushRaf = () => {
      const entries = Array.from(rafQueue.entries());
      rafQueue.clear();
      for (const [, cb] of entries) {
        cb(16);
      }
    };

    try {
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

      const nav = screen.getByTestId('plain-chapter-nav');
      const progress = screen.getByTestId('reading-scroll-progress');

      expect(progress.parentElement).toBe(nav);
      expect(progress.className).toContain('vm-reading-progress-bar');
      expect(progress.getAttribute('aria-hidden')).toBe('true');
      expect(progress.getAttribute('data-progress-driven')).toBe('js');
      expect(progress.style.width).toBe('0%');
      expect(progress.style.opacity).toBe('0');
      expect(progress.style.getPropertyValue('--vm-read-progress')).toBe('0%');

      expect(addListenerSpy).toHaveBeenCalledWith('scroll', expect.any(Function), {
        passive: true,
      });
      expect(addListenerSpy).toHaveBeenCalledWith('resize', expect.any(Function), {
        passive: true,
      });

      // Small scroll past threshold (> 40) clamps minimum visible width to 14%
      scrollYValue = 50;
      fireEvent.scroll(window);
      flushRaf();
      expect(progress.style.width).toBe('14%');
      expect(progress.style.opacity).toBe('1');
      expect(progress.style.getPropertyValue('--vm-read-progress')).toBe('14%');

      // Scroll halfway down (500 / (2000 - 1000) = 50%)
      scrollYValue = 500;
      fireEvent.scroll(window);
      flushRaf();
      expect(progress.style.width).toBe('50%');
      expect(progress.style.opacity).toBe('1');
      expect(progress.style.getPropertyValue('--vm-read-progress')).toBe('50%');

      // Resize shrinks scrollable range (500 / (2000 - 1500) = 100%)
      innerHeightValue = 1500;
      fireEvent(window, new Event('resize'));
      flushRaf();
      expect(progress.style.width).toBe('100%');
      expect(progress.style.getPropertyValue('--vm-read-progress')).toBe('100%');

      // Overscroll clamps strictly to 100%
      scrollYValue = 2500;
      fireEvent.scroll(window);
      flushRaf();
      expect(progress.style.width).toBe('100%');
      expect(progress.style.getPropertyValue('--vm-read-progress')).toBe('100%');

      // Returning to top Hero (scrollY <= 40) hides bar cleanly
      scrollYValue = 20;
      fireEvent.scroll(window);
      flushRaf();
      expect(progress.style.width).toBe('0%');
      expect(progress.style.opacity).toBe('0');

      // Clicking chapter button 01 updates progress >= 14% without mutating window.location.hash
      const hashBefore = window.location.hash;
      fireEvent.click(screen.getByTestId('chapter-jump-ban-than'));
      expect(window.location.hash).toBe(hashBefore);
      expect(parseFloat(progress.style.width)).toBeGreaterThanOrEqual(14);
      expect(progress.style.opacity).toBe('1');

      unmount();
      expect(removeListenerSpy).toHaveBeenCalledWith('scroll', expect.any(Function));
      expect(removeListenerSpy).toHaveBeenCalledWith('resize', expect.any(Function));

      // Reduced-motion mode: marks data-reduced-motion="true" while preserving deterministic progress
      const mqlRemoveSpy = vi.fn();
      vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({
          matches: true,
          media: '(prefers-reduced-motion: reduce)',
          addEventListener: vi.fn(),
          removeEventListener: mqlRemoveSpy,
        })),
      );
      scrollYValue = 250;
      innerHeightValue = 1000;
      scrollHeightValue = 2000;
      const reducedView = render(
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
      const reducedProgress = screen.getByTestId('reading-scroll-progress');
      expect(reducedProgress.getAttribute('data-reduced-motion')).toBe('true');
      expect(reducedProgress.style.width).toBe('25%');
      expect(reducedProgress.style.opacity).toBe('1');
      expect(reducedProgress.style.getPropertyValue('--vm-read-progress')).toBe('25%');
      reducedView.unmount();
      expect(mqlRemoveSpy).toHaveBeenCalledWith('change', expect.any(Function));
    } finally {
      if (origScrollY) {
        Object.defineProperty(window, 'scrollY', origScrollY);
      } else {
        delete (window as unknown as Record<string, unknown>).scrollY;
      }
      if (origInnerHeight) {
        Object.defineProperty(window, 'innerHeight', origInnerHeight);
      }
      if (origScrollHeight) {
        Object.defineProperty(document.documentElement, 'scrollHeight', origScrollHeight);
      } else {
        delete (document.documentElement as unknown as Record<string, unknown>).scrollHeight;
      }
    }
  });
});
