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
      { name: 'Microsoft NamMinh Online (Natural)', lang: 'vi-VN' } as SpeechSynthesisVoice,
      { name: 'Microsoft HoaiMy Online (Natural)', lang: 'vi-VN' } as SpeechSynthesisVoice,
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

    const buttons = within(nav).getAllByRole('button');
    expect(buttons).toHaveLength(6);
    for (const btn of buttons) {
      expect(btn.getAttribute('type')).toBe('button');
    }

    const normalizedLabels = buttons.map((btn) =>
      (btn.textContent ?? '').replace(/\s+/g, ' ').trim(),
    );
    expect(normalizedLabels).toEqual([
      '01Bản thân',
      '02Nghề',
      '03Tài – Điền',
      '04Tình cảm',
      '05Tật Ách',
      '06Theo năm',
    ]);

    expect(screen.getByTestId('plain-reading-progress')).toBeTruthy();
  });

  it('enforces single-row nowrap solid sticky .vm-chapter-nav, scroll-driven progress bar, prefers-reduced-motion, 0.95em prose rhythm, Newsreader 1.38 line-height, and zero backdrop-filter in plainReading.css', () => {
    const css = readFileSync(resolve(PLAIN_READING_DIR, 'plainReading.css'), 'utf8');

    const navBlock = css.match(/\.vm-chapter-nav\s*\{[^}]*\}/)?.[0] ?? '';
    expect(navBlock).toContain('position: sticky');
    expect(navBlock).toContain('flex-wrap: nowrap');
    expect(navBlock).toContain('overflow-x: auto');
    expect(navBlock).toContain('scroll-snap-type: x proximity');
    expect(navBlock).toContain('scrollbar-width: none');
    expect(navBlock).toContain('background: var(--bg-canvas)');
    expect(navBlock).toContain('min-height: 44px');
    expect(css).toContain('.vm-chapter-nav::-webkit-scrollbar');
    expect(css).not.toMatch(/\.vm-chapter-nav\s*\{[^}]*flex-wrap:\s*wrap/);

    expect(css).toContain('@supports (animation-timeline: scroll())');
    expect(css).toContain('linear-gradient(90deg, var(--astral-gold), var(--vermilion-anchor))');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');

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
    const stop = screen.getByTestId('reading-audio-full-stop') as HTMLButtonElement;
    const hoaiMy = screen.getByTestId('reading-audio-full-voice-hoai-my');
    const speed115 = screen.getByTestId('reading-audio-full-speed-1.15x');

    expect(stop.disabled).toBe(true);
    fireEvent.click(hoaiMy);
    fireEvent.click(speed115);
    fireEvent.click(toggle);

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
    expect(stop.disabled).toBe(true);
  });
});
