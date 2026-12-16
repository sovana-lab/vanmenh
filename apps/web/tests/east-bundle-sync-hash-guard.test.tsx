/** @vitest-environment jsdom */
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useEastBundleAndSync } from '../src/east/useEastBundleAndSync';
import type { Destination } from '../src/east/studioDestination';
import {
  createBlankBirthProfile,
  DEMO_PRESETS,
  serializeProfileToUrl,
  type BirthProfileState,
} from '../src/lib/urlState';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function createActiveProfile(): BirthProfileState {
  return {
    ...DEMO_PRESETS[0]!.profile,
    id: 'active-user',
    fullName: 'Nguyễn Minh Khôi',
    hasBirthDate: true,
    hasBirthTime: true,
    hourOrigin: 'entered',
  };
}

function firePopState(url: string) {
  window.history.pushState(null, '', url);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

function mountSyncHook(initialProfile: BirthProfileState, options?: { hasCast?: boolean; destination?: Destination }) {
  const profileRef = { current: initialProfile };
  const setProfile = vi.fn<React.Dispatch<React.SetStateAction<BirthProfileState>>>();
  const setHasCast = vi.fn<React.Dispatch<React.SetStateAction<boolean>>>();
  const setDestination = vi.fn<(next: Destination) => void>();
  const clearRectificationState = vi.fn<() => void>();
  const setSelectedBranch = vi.fn<React.Dispatch<React.SetStateAction<number | null>>>();

  const hasCast = options?.hasCast ?? true;
  const destination = options?.destination ?? 'plain';
  const hasRealBirthDate = initialProfile.hasBirthDate !== false;

  const hook = renderHook(() =>
    useEastBundleAndSync({
      route: 'studio',
      profile: initialProfile,
      profileRef,
      setProfile,
      hasCast,
      setHasCast,
      hasRealBirthDate,
      isStandaloneToolView: false,
      isLandingRoute: false,
      primaryTab: 'la-so',
      destination,
      setDestination,
      toolSubTab: 'bazi-liuyao',
      inquiryNowMs: 1_700_000_000_000,
      customCoinLines: null,
      rectification: null,
      rectAnswers: [],
      effectiveRectStatus: null,
      shareMaskName: false,
      clearRectificationState,
      setSelectedBranch,
    }),
  );

  return {
    hook,
    profileRef,
    setProfile,
    setHasCast,
    setDestination,
    clearRectificationState,
    setSelectedBranch,
  };
}

describe('useEastBundleAndSync popstate in-page hash anchor guard', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({}), { status: 200 })),
    );
    const active = createActiveProfile();
    const initialUrl = new URL(serializeProfileToUrl(active, 3, { realm: 'tu-vi' }), 'http://localhost');
    window.history.replaceState(null, '', `/vi/east${initialUrl.hash}&view=plain`);
  });

  afterEach(() => {
    cleanup();
    window.history.replaceState(null, '', '/');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it.each([
    '#chapter-ban-than',
    '#chapter-nghe',
    '#top',
    '#plain-reading',
    '#section-1',
    '#some-anchor',
  ])(
    'preserves active chart and does not wipe profile or hasCast on popstate to %s',
    (anchor) => {
      const active = createActiveProfile();
      const spies = mountSyncHook(active, { hasCast: true, destination: 'la-so' });

      act(() => {
        firePopState(`/vi/east${anchor}`);
      });

      expect(spies.setProfile).not.toHaveBeenCalled();
      expect(spies.setHasCast).not.toHaveBeenCalled();
      expect(spies.setDestination).not.toHaveBeenCalled();
      expect(spies.clearRectificationState).not.toHaveBeenCalled();
      expect(spies.setSelectedBranch).not.toHaveBeenCalled();
    },
  );

  it('preserves active chart on popstate to ?xray=1#chapter-ban-than and ?xray=1#some-anchor', () => {
    const active = createActiveProfile();
    const spies = mountSyncHook(active, { hasCast: true, destination: 'plain' });

    act(() => {
      firePopState('/vi/east?xray=1#chapter-ban-than');
      firePopState('/vi/east?xray=1#some-anchor');
    });

    expect(spies.setProfile).not.toHaveBeenCalled();
    expect(spies.setHasCast).not.toHaveBeenCalled();
    expect(spies.setDestination).not.toHaveBeenCalled();
    expect(spies.clearRectificationState).not.toHaveBeenCalled();
    expect(spies.setSelectedBranch).not.toHaveBeenCalled();
  });

  it('preserves state on known in-page anchor even when profile hasBirthDate === false', () => {
    const blank = createBlankBirthProfile();
    const spies = mountSyncHook(blank, { hasCast: true, destination: 'bat-tu' });

    act(() => {
      firePopState('/vi/east#chapter-ban-than');
      firePopState('/vi/east#top');
    });

    expect(spies.setProfile).not.toHaveBeenCalled();
    expect(spies.setHasCast).not.toHaveBeenCalled();
    expect(spies.setDestination).not.toHaveBeenCalled();
    expect(spies.clearRectificationState).not.toHaveBeenCalled();
    expect(spies.setSelectedBranch).not.toHaveBeenCalled();
  });

  it('updates profile when popstate navigates to a different valid #y=... chart URL', () => {
    const active = createActiveProfile();
    const spies = mountSyncHook(active, { hasCast: true, destination: 'plain' });

    const otherProfile = DEMO_PRESETS[1]!.profile;
    const otherHash = new URL(
      serializeProfileToUrl(otherProfile, 3, { realm: 'tu-vi' }),
      'http://localhost',
    ).hash;

    act(() => {
      firePopState(`/vi/east${otherHash}&view=la-so`);
    });

    expect(spies.setDestination).toHaveBeenCalledWith('la-so');
    expect(spies.setProfile).toHaveBeenCalledTimes(1);
    const updatedProfile = spies.setProfile.mock.calls[0]![0] as BirthProfileState;
    expect(updatedProfile.year).toBe(otherProfile.year);
    expect(updatedProfile.month).toBe(otherProfile.month);
    expect(updatedProfile.day).toBe(otherProfile.day);
    expect(updatedProfile.hasBirthDate).toBe(true);
    expect(spies.clearRectificationState).toHaveBeenCalledTimes(1);
    expect(spies.setSelectedBranch).toHaveBeenCalledWith(null);
    expect(spies.setHasCast).toHaveBeenCalledWith(true);
  });

  it('resets hasCast to false when popstate navigates back to bare /vi/east with empty search and hash', () => {
    const active = createActiveProfile();
    const spies = mountSyncHook(active, { hasCast: true, destination: 'plain' });

    act(() => {
      firePopState('/vi/east');
    });

    expect(spies.setHasCast).toHaveBeenCalledTimes(1);
    expect(spies.setHasCast).toHaveBeenCalledWith(false);
    expect(spies.setProfile).not.toHaveBeenCalled();
  });

  it('still handles standalone parameterized hash URLs like #step=3&realm=bat-tu&view=bat-tu', () => {
    const active = createActiveProfile();
    const spies = mountSyncHook(active, { hasCast: true, destination: 'plain' });

    act(() => {
      firePopState('/vi/east#step=3&realm=bat-tu&view=bat-tu');
    });

    expect(spies.setDestination).toHaveBeenCalledWith('bat-tu');
    expect(spies.setProfile).toHaveBeenCalledTimes(1);
    const blankReset = spies.setProfile.mock.calls[0]![0] as BirthProfileState;
    expect(blankReset.hasBirthDate).toBe(false);
    expect(spies.clearRectificationState).toHaveBeenCalledTimes(1);
    expect(spies.setSelectedBranch).toHaveBeenCalledWith(null);
    expect(spies.setHasCast).toHaveBeenCalledWith(true);
  });
});
