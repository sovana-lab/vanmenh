import { describe, expect, it, vi } from 'vitest';
import {
  createBlankBirthProfile,
  hasResolvedHour,
  normalizeBirthProfile,
  parseProfileFromUrl,
} from '../src/lib/urlState';

describe('legacy lock links after the quiz removal', () => {
  it('drops a lock that carries no entered clock back to a date-only reading', () => {
    const p = parseProfileFromUrl('#y=1990&m=1&d=2&loc=Hue&lock=3&step=2')!.profile;
    expect(p.lockedShichenBranch).toBeNull();
    expect(p.hourCertaintyMode).toBe('UNKNOWN');
    expect(p.hasBirthTime).toBe(false);
    expect(hasResolvedHour(p)).toBe(false);
    expect(p.hospitalVerifiedHour).toBe(false);
  });

  it('keeps an entered clock on a clear link and lets the clock beat a stale branch', () => {
    const p = parseProfileFromUrl(
      '#y=1990&m=1&d=2&h=23&min=30&hs=entered&lock=0&loc=Hue&step=3',
    )!.profile;
    expect(p.hour).toBe(23);
    expect(p.minute).toBe(30);
    expect(p.hourCertaintyMode).toBe('EXACT_TIME');
    expect(p.hasBirthTime).toBe(true);
    expect(p.lockedShichenBranch).toBeNull();
    expect(p.hourOrigin).toBe('entered');
    expect(p.hospitalVerifiedHour).toBe(false);
  });

  it('keeps an explicit clock but never invents provenance or verification', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    const p = parseProfileFromUrl('#y=1990&m=1&d=2&h=23&min=30&loc=Hue')!.profile;
    expect(p.hourOrigin).toBe('legacy');
    expect(p.hour).toBe(23);
    expect(p.minute).toBe(30);
    expect(p.lockedShichenBranch).toBeNull();
    expect(p.hospitalVerifiedHour).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('keeps a branch only when a person chose it, not when it was estimated', () => {
    const estimated = normalizeBirthProfile({
      ...createBlankBirthProfile(),
      hourOrigin: 'estimated',
      lockedShichenBranch: 3,
    });
    expect(estimated.lockedShichenBranch).toBeNull();
    const manual = normalizeBirthProfile({
      ...createBlankBirthProfile(),
      hourOrigin: 'manual',
      lockedShichenBranch: 3,
    });
    expect(manual.lockedShichenBranch).toBe(3);
  });

  it('round-trips an entered branch without dropping it or adding verification', () => {
    const p = parseProfileFromUrl(
      '#y=1990&m=1&d=2&loc=Hue&hmode=UNKNOWN&hs=manual&lock=2&step=2',
    )!.profile;
    expect(p.lockedShichenBranch).toBe(2);
    expect(p.hourOrigin).toBe('manual');
    expect(p.hospitalVerifiedHour).toBe(false);
  });
});
