import { StrictMode, useState } from 'react';
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as api from '../src/lib/apiClient';
import {
  createBlankBirthProfile, DEMO_PRESETS, normalizeBirthProfile, parseProfileFromUrl,
  serializeProfileToUrl, type BirthProfileState,
} from '../src/lib/urlState';
import { useBirthProfileForm } from '../src/hooks/useBirthProfileForm';
import { useEastRectification } from '../src/east/useEastRectification';
import { HopBanModal } from '../src/components/HopBanModal';
import { createMockRectification } from './fixtures/mockBundle';

const first = { ...DEMO_PRESETS[0]!.profile, hasBirthTime: true, hasBirthDate: true, hourOrigin: 'entered' as const };
const other = { ...DEMO_PRESETS[1]!.profile, hasBirthTime: true, hasBirthDate: true, hourOrigin: 'entered' as const };
const uncertain = { ...first, hourCertaintyMode: 'UNKNOWN' as const, hasBirthTime: false };
const ongoing = createMockRectification('IN_PROGRESS', 'UNKNOWN');

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Birth time must come from the reader', () => {
  it('does not mark an entered clock as hospital verified via a legacy confirmation', () => {
    const setProfile=vi.fn();
    const {result}=renderHook(()=>useEastRectification({profile:first,setProfile,active:false,onRead:vi.fn()}));
    act(()=>result.current.handleConfirmHospitalHour());
    const update=setProfile.mock.calls[0]?.[0] as ((p:BirthProfileState)=>BirthProfileState);
    expect(update(first).hospitalVerifiedHour).toBe(false);
  });
  it('does not submit a blank or half-entered time, accepts midnight and clears verified flags on edit', () => {
    const cast = vi.fn();
    const { result } = renderHook(() => {
      const [profile, set] = useState<BirthProfileState>({ ...createBlankBirthProfile(), hasBirthDate: true });
      return { profile, form: useBirthProfileForm({
        profile, temporal: null, isLunarDivergentVnCn: false, onProceedStep2: vi.fn(), onSkipToStep3: cast,
        onUpdateProfile: patch => set(p => ({ ...p, ...patch })),
      }) };
    });
    act(() => result.current.form.handleSubmitStep(3));
    expect(cast).not.toHaveBeenCalled();
    act(() => result.current.form.handleHourChange('00'));
    expect(result.current.form.minuteDraft).toBe('');
    act(() => result.current.form.handleSubmitStep(3));
    expect(cast).not.toHaveBeenCalled();
    act(() => result.current.form.handleMinuteChange('00'));
    act(() => result.current.form.handleSubmitStep(3));
    expect(cast).toHaveBeenCalledOnce();
    expect(result.current.profile).toMatchObject({ hour: 0, minute: 0, hasBirthTime: true });
    act(() => result.current.form.handleMinuteChange(''));
    act(() => result.current.form.handleSubmitStep(3));
    expect(cast).toHaveBeenCalledOnce();
    act(() => result.current.form.handleCertaintyModeChange('UNKNOWN'));
    act(() => result.current.form.handleSubmitStep(3));
    expect(cast).toHaveBeenCalledTimes(2);
    act(() => result.current.form.handleCertaintyModeChange('EXACT_TIME'));
    expect(result.current.form.hourDraft).toBe('');
  });

  it('retains genuine midnight and never promotes missing, invalid or conflicting saved clock data', () => {
    const hash = '#y=1990&m=6&d=15&loc=Hue&step=3';
    for (const suffix of ['', '&h=2', '&h=29&min=7', '&h=&min=0&hosp=1', '&hmode=UNKNOWN&hosp=1']) {
      expect(parseProfileFromUrl(hash + suffix)?.profile).toMatchObject({
        hourCertaintyMode: 'UNKNOWN', hospitalVerifiedHour: false, hasBirthTime: false,
      });
    }
    expect(parseProfileFromUrl(hash + '&h=0&min=0')?.profile).toMatchObject({
      hourCertaintyMode: 'EXACT_TIME', hour: 0, minute: 0, hasBirthTime: true,
    });
    expect(normalizeBirthProfile({ year: 1981, month: 5, day: 4, hospitalVerifiedHour: true }))
      .toMatchObject({ hourCertaintyMode: 'UNKNOWN', hasBirthTime: false, hospitalVerifiedHour: false });
    expect(parseProfileFromUrl(serializeProfileToUrl(uncertain, 3))?.profile.hasBirthTime).toBe(false);
  });

  it('submits Hợp Bàn in INVARIANT_3_PILLAR mode and shows the 3-pillar invariant notice when clock is unknown', async () => {
    const request = vi.spyOn(api, 'fetchHopBan').mockImplementation(() => new Promise(() => {}));
    render(<HopBanModal isOpen currentProfile={uncertain} initialPartnerProfile={other} onClose={vi.fn()} />);
    expect(screen.getByTestId('hopban-3pillar-banner').textContent).toMatch(/Bát Tự 3 trụ/i);
    const hourInput = document.getElementById('hopban-a-hour') as HTMLInputElement;
    expect(hourInput.value).toBe('');
    expect(hourInput.disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /Đối chiếu Hợp bàn 2 lá số/i }));
    await waitFor(() => expect(request).toHaveBeenCalledOnce());
    expect(request.mock.calls[0]![0].personA).toMatchObject({
      birthTimeMode: 'UNKNOWN',
      lockedShichenBranch: null,
      hospitalVerifiedHour: false,
    });
  });

  it('never promotes a rectified branch to an exact clock and invalidates it when cleared or date-edited', async () => {
    const request = vi.spyOn(api, 'fetchHopBan').mockImplementation(() => new Promise(() => {}));
    const chosen = { ...uncertain, lockedShichenBranch: 0, timeMode: 'true-solar' as const };
    render(<HopBanModal isOpen currentProfile={chosen} initialPartnerProfile={other} onClose={vi.fn()} />);
    expect(screen.getByTestId('hopban-a-rectified-badge').textContent).toMatch(/Đã khảo giờ/i);
    fireEvent.click(screen.getByRole('button', { name: /Đối chiếu Hợp bàn 2 lá số/i }));
    await waitFor(() => expect(request).toHaveBeenCalledOnce());
    expect(request.mock.calls[0]![0].personA).toMatchObject({
      birthTimeMode: 'UNKNOWN',
      lockedShichenBranch: 0,
      hour: 0,
      minute: 0,
      hospitalVerifiedHour: false,
    });

    cleanup();
    request.mockClear();
    render(<HopBanModal isOpen currentProfile={chosen} initialPartnerProfile={other} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /Nhập giờ khác/i }));
    fireEvent.click(screen.getByRole('button', { name: /Đối chiếu Hợp bàn 2 lá số/i }));
    expect(request).not.toHaveBeenCalled();
    expect((document.getElementById('hopban-a-hour') as HTMLInputElement).value).toBe('');
    expect(screen.getByText(/xác nhận giờ sinh/i)).toBeTruthy();
  });
});

function setupSession() {
  const init = vi.spyOn(api, 'initRectification').mockResolvedValue(ongoing);
  const step = vi.spyOn(api, 'stepRectification').mockResolvedValue(ongoing);
  const setProfile = vi.fn();
  const onRead = vi.fn();
  const hook = renderHook((profile: BirthProfileState) => useEastRectification({
    profile, setProfile, active: true, onRead,
  }), { initialProps: uncertain as BirthProfileState, wrapper: StrictMode });
  return { ...hook, init, step, setProfile, onRead };
}

describe('A single rectification session', () => {
  it('isolates evidence and ignores a delayed lock after switching profiles', async () => {
    const { result, init, step, setProfile, rerender } = setupSession();
    await waitFor(() => expect(init).toHaveBeenCalledOnce());
    await act(() => result.current.handleLifeEventsChange([{ year: 2010, category: 'RELOCATION' }]));
    let finish!: (value: typeof ongoing) => void;
    step.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }));
    act(() => { void result.current.handleAnswerRectQuestion('q1', 'a'); });
    rerender({ ...other, hourCertaintyMode: 'UNKNOWN' });
    await waitFor(() => expect(init).toHaveBeenCalledTimes(3));
    expect(step.mock.calls[0]?.[2]?.aborted).toBe(true);
    expect(init.mock.calls.at(-1)?.[2] ?? []).toEqual([]);
    await act(async () => finish(createMockRectification('LOCKED', 'UNKNOWN')));
    expect(setProfile).not.toHaveBeenCalled();
    expect(result.current.rectLifeEvents).toEqual([]);
    expect(result.current.rectAnswers).toEqual([]);
    expect(result.current.rectification?.status).toBe('IN_PROGRESS');
  });

  it('retries the same request, rewinds, preserves the session across year changes and waits for acceptance', async () => {
    const { result, init, step, setProfile, rerender } = setupSession();
    await waitFor(() => expect(result.current.rectification).toBeTruthy());
    step.mockRejectedValueOnce(new Error('offline'));
    await act(() => result.current.handleAnswerRectQuestion('q1', 'a'));
    expect(result.current.rectError).toBe('offline');
    await act(() => result.current.retryRectification());
    expect(step.mock.calls[1]?.[1]).toEqual([{ questionId: 'q1', optionId: 'a' }]);
    await act(() => result.current.handleAnswerRectQuestion('q2', 'b'));
    rerender({ ...uncertain, targetYear: 2031 });
    expect(init).toHaveBeenCalledOnce();
    await act(() => result.current.handleBackRectification());
    expect(step.mock.calls.at(-1)?.[1]).toEqual([{ questionId: 'q1', optionId: 'a' }]);
    step.mockResolvedValueOnce(createMockRectification('LOCKED', 'UNKNOWN'));
    await act(() => result.current.handleAnswerRectQuestion('q2', 'c'));
    expect(result.current.rectification?.status).toBe('LOCKED');
    expect(setProfile).not.toHaveBeenCalled();
    expect(result.current.effectiveRectStatus).toBe('INVARIANT_INTERSECTION');
    act(() => result.current.handleSelectAndOpenRectificationBranch(0));
    expect(setProfile).toHaveBeenCalledOnce();
  });
});

import { useEastBundleAndSync } from '../src/east/useEastBundleAndSync';
import { createMockBundle } from './fixtures/mockBundle';

describe('Bundle request identity', () => {
  it('does not cast draft forms or standalone date searches and hides an outdated year immediately', async () => {
    const fetch = vi.spyOn(api, 'fetchChartBundle').mockResolvedValue(createMockBundle('saigon-1968'));
    const noop = vi.fn();
    const base = {
      route: 'studio' as const, profile: first as BirthProfileState, profileRef: { current: first },
      setProfile: noop, hasCast: false, setHasCast: noop, hasRealBirthDate: true, isStandaloneToolView: false,
      isLandingRoute: false, primaryTab: 'la-so' as const, setPrimaryTab: noop, setOverviewSubView: noop,
      toolSubTab: 'chon-ngay' as const, setToolSubTab: noop, inquiryNowMs: 1796436000000,
      customCoinLines: null, rectification: null, rectAnswers: [], effectiveRectStatus: null,
      shareMaskName: false, clearRectificationState: noop, setSelectedBranch: noop,
    };
    const { result, rerender } = renderHook(
      (props: Parameters<typeof useEastBundleAndSync>[0]) => useEastBundleAndSync(props),
      { initialProps: base as Parameters<typeof useEastBundleAndSync>[0] },
    );
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
    expect(fetch).not.toHaveBeenCalled();
    rerender({ ...base, hasCast: true, isStandaloneToolView: true, hasRealBirthDate: false, primaryTab: 'cong-cu' });
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
    expect(fetch).not.toHaveBeenCalled();
    rerender({ ...base, hasCast: true });
    await waitFor(() => expect(result.current.bundle).toBeTruthy());
    rerender({ ...base, hasCast: true, profile: { ...first, targetYear: 2030 } });
    expect(result.current.bundle).toBeNull();
  });
});
