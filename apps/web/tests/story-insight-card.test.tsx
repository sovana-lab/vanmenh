import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  StoryInsightCardModal,
  buildStoryCaptionVi,
  buildStoryInsightSvgMarkup,
} from '../src/components/StoryInsightCardModal';
import { DailyBriefingCard } from '../src/components/expert/DailyBriefingCard';
import { buildDailyPersonalBriefing } from '../src/lib/dailyBriefing';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let mountedRoot: Root | null = null;
let mountedContainer: HTMLDivElement | null = null;

function mount(ui: React.ReactElement): HTMLDivElement {
  const container = document.createElement('div');
  document.body.appendChild(container);
  mountedContainer = container;
  mountedRoot = createRoot(container);
  act(() => {
    mountedRoot!.render(ui);
  });
  return container;
}

afterEach(() => {
  if (mountedRoot) {
    act(() => {
      mountedRoot!.unmount();
    });
    mountedRoot = null;
  }
  if (mountedContainer) {
    mountedContainer.remove();
    mountedContainer = null;
  }
  vi.restoreAllMocks();
});

describe('StoryInsightCardModal & DailyBriefingCard Story 9:16 integration', () => {
  it('opens modal from daily-briefing-story-btn with sandboxed <img> SVG preview and zero dangerouslySetInnerHTML', () => {
    const source = readFileSync(
      resolve(__dirname, '../src/components/StoryInsightCardModal.tsx'),
      'utf8',
    );
    expect(source).not.toContain('dangerouslySetInnerHTML');

    const bundle = createMockBundle('saigon-1968');
    const briefing = buildDailyPersonalBriefing(bundle, new Date('2026-12-09T03:00:00Z'));

    // Retired trigger check (7719d88): DailyBriefingCard no longer exposes daily-briefing-story-btn
    const briefingContainer = mount(
      <DailyBriefingCard
        bundle={bundle}
        profileName="Nguyễn Văn A"
        onInspectPalace={vi.fn()}
      />,
    );
    expect(briefingContainer.querySelector('[data-testid="daily-briefing-story-btn"]')).toBeNull();
    act(() => {
      mountedRoot!.unmount();
    });
    mountedRoot = null;
    briefingContainer.remove();
    mountedContainer = null;

    const onClose = vi.fn();
    const container = mount(
      <StoryInsightCardModal
        isOpen={true}
        bundle={bundle}
        briefing={briefing}
        profileName="Nguyễn Văn A"
        onClose={onClose}
      />,
    );

    const modal = container.querySelector('[data-testid="story-card-modal"]');
    expect(modal).not.toBeNull();

    const previewImg = container.querySelector(
      '[data-testid="story-card-svg-preview"]',
    ) as HTMLImageElement | null;
    expect(previewImg).not.toBeNull();
    expect(previewImg!.tagName).toBe('IMG');
    expect(previewImg!.getAttribute('src')).toMatch(/^(blob:|data:image\/svg\+xml)/);

    const closeBtn = container.querySelector('[data-testid="story-card-close-btn"]') as HTMLButtonElement | null;
    expect(closeBtn).not.toBeNull();
    expect(closeBtn!.style.minHeight).toBe('44px');

    act(() => {
      closeBtn!.click();
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('safely escapes XML-unsafe profile names in 1080x1920 SVG markup', () => {
    const bundle = createMockBundle('saigon-1968');
    const briefing = buildDailyPersonalBriefing(bundle, new Date('2026-12-09T03:00:00Z'));
    const unsafeName = '<script>alert("x")&\'</script>';

    const svg = buildStoryInsightSvgMarkup({
      bundle,
      briefing,
      profileName: unsafeName,
      maskIdentity: false,
    });

    expect(svg).toContain('viewBox="0 0 1080 1920"');
    expect(svg).toContain('width="1080" height="1920"');
    expect(svg).toContain('VẬN MỆNH · TÓM TẮT 10 GIÂY');
    expect(svg).toContain('Lập lá số miễn phí tại vanmenh-tuvi.vercel.app');
    expect(svg).not.toContain('<script>');
    expect(svg).toContain('&lt;script&gt;alert(&quot;x&quot;)&amp;&apos;');
  });

  it('hides personal name in generated SVG when privacy mask checkbox is toggled', () => {
    const bundle = createMockBundle('saigon-1968');
    const originalCreateObjectURL = URL.createObjectURL;
    // Force data:image/svg+xml fallback so we can inspect the rendered SVG payload directly
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: undefined,
    });

    try {
      const briefing = buildDailyPersonalBriefing(bundle, new Date('2026-12-09T03:00:00Z'));
      const container = mount(
        <StoryInsightCardModal
          isOpen={true}
          bundle={bundle}
          briefing={briefing}
          profileName="Trần Minh Khôi"
          onClose={vi.fn()}
        />,
      );

      const previewImg = container.querySelector('[data-testid="story-card-svg-preview"]') as HTMLImageElement;
      const decodedBefore = decodeURIComponent(previewImg.getAttribute('src') ?? '');
      expect(decodedBefore).toContain('Trần Minh Khôi');
      expect(decodedBefore).not.toContain('Hồ Sơ Ẩn Danh');

      const maskCheckbox = container.querySelector(
        '[data-testid="story-card-mask-checkbox"]',
      ) as HTMLInputElement;
      expect(maskCheckbox.checked).toBe(false);

      act(() => {
        maskCheckbox.click();
      });

      const decodedAfter = decodeURIComponent(previewImg.getAttribute('src') ?? '');
      expect(decodedAfter).not.toContain('Trần Minh Khôi');
      expect(decodedAfter).toContain('Hồ Sơ Ẩn Danh');
    } finally {
      Object.defineProperty(URL, 'createObjectURL', {
        configurable: true,
        value: originalCreateObjectURL,
      });
    }
  });

  it('copies a crisp 4-line Vietnamese caption with site link to clipboard', async () => {
    const bundle = createMockBundle('saigon-1968');
    const briefing = buildDailyPersonalBriefing(bundle, new Date('2026-12-09T03:00:00Z'));
    const expectedCaption = buildStoryCaptionVi({
      bundle,
      briefing,
      profileName: 'Lê Hoàng Nam',
      maskIdentity: false,
    });
    expect(expectedCaption.split('\n')).toHaveLength(4);
    expect(expectedCaption).toContain('vanmenh-tuvi.vercel.app');

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const container = mount(
      <StoryInsightCardModal
        isOpen={true}
        bundle={bundle}
        briefing={briefing}
        profileName="Lê Hoàng Nam"
        onClose={vi.fn()}
      />,
    );

    const copyBtn = container.querySelector(
      '[data-testid="story-card-copy-caption-btn"]',
    ) as HTMLButtonElement;
    expect(copyBtn).not.toBeNull();

    await act(async () => {
      copyBtn.click();
      await Promise.resolve();
    });

    expect(writeText).toHaveBeenCalledTimes(1);
    const copied = writeText.mock.calls[0]![0] as string;
    expect(copied.split('\n')).toHaveLength(4);
    expect(copied).toContain('Lê Hoàng Nam');
    expect(copied).toContain('Nên làm:');
    expect(copied).toContain('Cần tránh:');
    expect(copied).toContain('https://vanmenh-tuvi.vercel.app');
  });
});
