import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('Milestone M3 Regression Suite (M2-C1 & M2-C2 Cleanups)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('M2-C1: theme.css enforces the unified 3-breakpoint responsive cascade (<768px, 768-1023px, >=1024px) without legacy clobber queries', () => {
    const themeCss = readFileSync(resolve(process.cwd(), 'src/styles/theme.css'), 'utf8');
    expect(themeCss).toContain('@media (min-width: 1024px) and (max-width: 1279px)');
    expect(themeCss).toContain('@media (max-width: 1023px)');
    expect(themeCss).toContain('@media (max-width: 767px)');
    expect(themeCss).not.toContain('@media (min-width: 1180px)');
    expect(themeCss).not.toContain('@media (min-width: 1321px)');
    expect(themeCss).not.toContain('Water Brush');
  });

  it('M2-C2: triggerHaptic skips navigator.vibrate until navigator.userActivation.hasBeenActive is true', async () => {
    vi.resetModules();
    const vibrateSpy = vi.fn().mockReturnValue(true);

    Object.defineProperty(navigator, 'vibrate', {
      configurable: true,
      value: vibrateSpy,
    });
    Object.defineProperty(navigator, 'userActivation', {
      configurable: true,
      value: undefined,
    });

    const { sacredAudio } = await import('../src/lib/sacredAudio');
    sacredAudio.triggerHaptic(10);
    expect(vibrateSpy).not.toHaveBeenCalled();

    Object.defineProperty(navigator, 'userActivation', {
      configurable: true,
      value: { hasBeenActive: false, isActive: false },
    });
    sacredAudio.triggerHaptic(10);
    expect(vibrateSpy).not.toHaveBeenCalled();

    Object.defineProperty(navigator, 'userActivation', {
      configurable: true,
      value: { hasBeenActive: true, isActive: false },
    });
    sacredAudio.triggerHaptic([8, 30, 8]);
    expect(vibrateSpy).toHaveBeenCalledTimes(1);
    expect(vibrateSpy).toHaveBeenCalledWith([8, 30, 8]);
  });
});
