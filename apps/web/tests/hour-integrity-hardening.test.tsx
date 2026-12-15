/** @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { HourSourceCheck } from '../src/components/HourSourceCheck';
import { compareCandidateBirthTimes } from '../src/components/plain-reading/candidateBirthTimeComparison';
import { useEastRectification } from '../src/east/useEastRectification';
import * as api from '../src/lib/apiClient';
import {
  createBlankBirthProfile,
  hasResolvedHour,
  normalizeBirthProfile,
  parseProfileFromUrl,
  serializeProfileToUrl,
  type BirthProfileState,
} from '../src/lib/urlState';
import type { WebFullBundle, WebRectificationViewModel } from '../src/types/viewModels';
import { createMockRectification } from './fixtures/mockBundle';

let computeServerChartBundle: any;
beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  await (await import(/* @vite-ignore */ dataModule)).ensureServerDataReady();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function computeSyntheticBundle(params: {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  birthLocation: string;
  timeMode?: 'civil' | 'true-solar';
  lateZiPolicy?: 'next-day' | 'current-day';
}): WebFullBundle {
  const result = computeServerChartBundle({
    birthInput: {
      id: 'synthetic-hardening',
      fullName: '',
      gender: 'male',
      year: params.year,
      month: params.month,
      day: params.day,
      hour: params.hour,
      minute: params.minute,
      birthLocation: params.birthLocation,
      currentLocation: '',
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: params.lateZiPolicy ?? 'next-day',
      timeMode: params.timeMode ?? 'civil',
      activeSilo: 'nam-phai',
      targetYear: 2026,
      hourCertaintyMode: 'EXACT_TIME',
      birthTimeWindow: 'SANG',
      hospitalVerifiedHour: false,
      lockedShichenBranch: null,
      careerCategory: 'engineering_tech',
    },
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 0, 1),
    rectAnswers: [],
    rectStatus: null,
  });
  if (!result.ok) throw new Error(result.message);
  return result.bundle as WebFullBundle;
}

describe('Bug 2: hs=estimated + clock and stale hs= on date-only URLs', () => {
  it('never treats hs=estimated with a clock in URL or saved profile as a confirmed exact clock', () => {
    const parsed = parseProfileFromUrl(
      '#y=1993&m=4&d=18&h=10&min=30&hs=estimated&loc=Hue&step=3',
    )!.profile;
    expect(parsed.hourCertaintyMode).toBe('UNKNOWN');
    expect(parsed.hasBirthTime).toBe(false);
    expect(parsed.lockedShichenBranch).toBeNull();
    expect(parsed.hospitalVerifiedHour).toBe(false);
    expect(hasResolvedHour(parsed)).toBe(false);

    const normalized = normalizeBirthProfile({
      year: 1993,
      month: 4,
      day: 18,
      hour: 10,
      minute: 30,
      hasBirthDate: true,
      hasBirthTime: true,
      hourCertaintyMode: 'EXACT_TIME',
      hourOrigin: 'estimated',
      lockedShichenBranch: null,
    });
    expect(normalized.hourCertaintyMode).toBe('UNKNOWN');
    expect(normalized.hasBirthTime).toBe(false);
    expect(normalized.lockedShichenBranch).toBeNull();
    expect(hasResolvedHour(normalized)).toBe(false);

    const rawEstimatedClock: BirthProfileState = {
      ...createBlankBirthProfile(),
      hasBirthDate: true,
      hasBirthTime: true,
      hour: 10,
      minute: 30,
      hourCertaintyMode: 'EXACT_TIME',
      hourOrigin: 'estimated',
      lockedShichenBranch: null,
    };
    expect(hasResolvedHour(rawEstimatedClock)).toBe(false);
  });

  it('omits stale hs=entered from date-only URLs and clears hourOrigin on HourSourceCheck dateOnly', () => {
    const staleDateOnly: BirthProfileState = {
      ...createBlankBirthProfile(),
      year: 1993,
      month: 4,
      day: 18,
      birthLocation: 'Huế',
      hasBirthDate: true,
      hasBirthTime: false,
      hourCertaintyMode: 'UNKNOWN',
      hourOrigin: 'entered',
      lockedShichenBranch: null,
    };
    const serialized = serializeProfileToUrl(staleDateOnly, 3);
    expect(serialized).toContain('hmode=UNKNOWN');
    expect(serialized).not.toContain('hs=');
    expect(serialized).not.toMatch(/[&#]h=/);
    expect(serialized).not.toMatch(/[&#]min=/);

    const patches: Partial<BirthProfileState>[] = [];
    const enteredProfile: BirthProfileState = {
      ...createBlankBirthProfile(),
      year: 1993,
      month: 4,
      day: 18,
      hour: 10,
      minute: 30,
      birthLocation: 'Huế',
      hasBirthDate: true,
      hasBirthTime: true,
      hourCertaintyMode: 'EXACT_TIME',
      hourOrigin: 'entered',
      lockedShichenBranch: null,
    };
    render(
      <HourSourceCheck
        profile={enteredProfile}
        onChange={(patch) => patches.push(patch)}
        onRead={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Chưa biết giờ/i }));
    expect(patches).toHaveLength(1);
    const updated: BirthProfileState = { ...enteredProfile, ...patches[0] };
    expect(updated.hourOrigin).toBeUndefined();
    expect(serializeProfileToUrl(updated, 3)).not.toContain('hs=');
  });
});

describe('Bug 3: HourSourceCheck civil Late-Tý label accuracy (real WASM)', () => {
  function stubBundleFetch(resolver: (hour: number, minute: number) => WebFullBundle) {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url !== '/api/chart/bundle') throw new Error(`Unexpected URL ${url}`);
      const body = JSON.parse(String(init?.body ?? '{}'));
      const { hour, minute } = body.birthInput;
      return new Response(JSON.stringify(resolver(hour, minute)), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  }

  it('does not falsely label 1995-11-05 22:35 Quy Nhơn (civil, Hợi) as Tý muộn when only true-solar crosses 23:00', async () => {
    stubBundleFetch((hour, minute) =>
      computeSyntheticBundle({
        year: 1995,
        month: 11,
        day: 5,
        hour,
        minute,
        birthLocation: 'Quy Nhơn',
        timeMode: 'civil',
        lateZiPolicy: 'next-day',
      }),
    );

    const profile: BirthProfileState = {
      ...createBlankBirthProfile(),
      hasBirthDate: true,
      hasBirthTime: false,
      year: 1995,
      month: 11,
      day: 5,
      birthLocation: 'Quy Nhơn',
      timeMode: 'civil',
      lateZiPolicy: 'next-day',
      hourCertaintyMode: 'UNKNOWN',
      lockedShichenBranch: null,
    };
    render(<HourSourceCheck profile={profile} onChange={vi.fn()} onRead={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng/i }));
    fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '10:00' } });
    fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '22:35' } });
    fireEvent.click(screen.getByRole('button', { name: 'So sánh hai mốc' }));

    const result = await screen.findByTestId('candidate-comparison-result');
    const text = result.textContent ?? '';
    expect(text).toContain('canh Hợi (giờ đồng hồ)');
    expect(text).not.toContain('Tý muộn');
  });

  it('labels 1995-02-15 23:05 Hà Nội (civil, Tý) with the Late-Tý convention even when true-solar is before 23:00', async () => {
    stubBundleFetch((hour, minute) =>
      computeSyntheticBundle({
        year: 1995,
        month: 2,
        day: 15,
        hour,
        minute,
        birthLocation: 'Hà Nội',
        timeMode: 'civil',
        lateZiPolicy: 'next-day',
      }),
    );

    const profile: BirthProfileState = {
      ...createBlankBirthProfile(),
      hasBirthDate: true,
      hasBirthTime: false,
      year: 1995,
      month: 2,
      day: 15,
      birthLocation: 'Hà Nội',
      timeMode: 'civil',
      lateZiPolicy: 'next-day',
      hourCertaintyMode: 'UNKNOWN',
      lockedShichenBranch: null,
    };
    render(<HourSourceCheck profile={profile} onChange={vi.fn()} onRead={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng/i }));
    fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '10:00' } });
    fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '23:05' } });
    fireEvent.click(screen.getByRole('button', { name: 'So sánh hai mốc' }));

    const result = await screen.findByTestId('candidate-comparison-result');
    const text = result.textContent ?? '';
    expect(text).toContain('canh Tý (giờ đồng hồ, Tý muộn theo quy ước tính sang ngày tiếp theo)');
  });
});

describe('Bug 4: useEastRectification 3-skip local stop and Back/LifeEvents skip reset', () => {
  function mockQuestion(id: string): WebRectificationViewModel {
    const base = createMockRectification('IN_PROGRESS', 'UNKNOWN');
    return {
      ...base,
      nextQuestion: {
        id,
        category: 'RETRODICTIVE_TIMELINE',
        categoryLabelVi: 'Tiền nghiệm biến cố',
        promptVi: `Câu hỏi ${id}`,
        options: [
          { id: `${id}_A`, labelVi: 'Phương án A' },
          { id: `${id}_B`, labelVi: 'Phương án B' },
        ],
      },
    };
  }

  const unknownProfile: BirthProfileState = {
    ...createBlankBirthProfile(),
    hasBirthDate: true,
    hasBirthTime: false,
    year: 1994,
    month: 7,
    day: 19,
    birthLocation: 'Hà Nội',
    hourCertaintyMode: 'UNKNOWN',
    lockedShichenBranch: null,
  };

  it('stops locally on the 3rd consecutive skip without firing /api/rectification/step or hitting an error wall', async () => {
    vi.spyOn(api, 'initRectification').mockResolvedValue(mockQuestion('Q1'));
    const stepSpy = vi
      .spyOn(api, 'stepRectification')
      .mockResolvedValueOnce(mockQuestion('Q2'))
      .mockResolvedValueOnce(mockQuestion('Q3'))
      .mockRejectedValueOnce(new Error('network down on 3rd skip'));

    const { result } = renderHook(() =>
      useEastRectification({
        profile: unknownProfile,
        setProfile: vi.fn(),
        active: true,
        onRead: vi.fn(),
      }),
    );

    await waitFor(() => expect(result.current.rectification?.nextQuestion?.id).toBe('Q1'));

    await act(async () => {
      await result.current.handleSkipRectQuestion('Q1');
    });
    expect(result.current.consecutiveSkips).toBe(1);
    expect(result.current.rectification?.nextQuestion?.id).toBe('Q2');
    expect(stepSpy).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.handleSkipRectQuestion('Q2');
    });
    expect(result.current.consecutiveSkips).toBe(2);
    expect(result.current.rectification?.nextQuestion?.id).toBe('Q3');
    expect(stepSpy).toHaveBeenCalledTimes(2);

    await act(async () => {
      await result.current.handleSkipRectQuestion('Q3');
    });
    expect(result.current.consecutiveSkips).toBe(3);
    expect(stepSpy).toHaveBeenCalledTimes(2);
    expect(result.current.rectError).toBeNull();
    expect(result.current.rectBusy).toBe(false);
    expect(result.current.rectification).not.toBeNull();
  });

  it('resets consecutiveSkips to 0 on handleBackRectification and handleLifeEventsChange', async () => {
    const initSpy = vi.spyOn(api, 'initRectification').mockResolvedValue(mockQuestion('Q1'));
    const stepSpy = vi.spyOn(api, 'stepRectification').mockImplementation(async (_in, _ans, _sig, opts) => {
      const skipCount = opts?.skippedQuestionIds?.length ?? 0;
      return mockQuestion(`Q${skipCount + 2}`);
    });

    const { result } = renderHook(() =>
      useEastRectification({
        profile: unknownProfile,
        setProfile: vi.fn(),
        active: true,
        onRead: vi.fn(),
      }),
    );
    await waitFor(() => expect(result.current.rectification?.nextQuestion?.id).toBe('Q1'));
    expect(initSpy).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.handleAnswerRectQuestion('Q1', 'Q1_A');
    });
    await act(async () => {
      await result.current.handleSkipRectQuestion('Q2');
    });
    await act(async () => {
      await result.current.handleSkipRectQuestion('Q3');
    });
    expect(result.current.consecutiveSkips).toBe(2);

    await act(async () => {
      await result.current.handleBackRectification();
    });
    expect(result.current.consecutiveSkips).toBe(0);

    // Skipping again after Back should go 0 -> 1 (not trigger 3-skip halt)
    const qAfterBack = result.current.rectification!.nextQuestion!.id;
    const callsBeforeSkip = stepSpy.mock.calls.length;
    await act(async () => {
      await result.current.handleSkipRectQuestion(qAfterBack);
    });
    expect(result.current.consecutiveSkips).toBe(1);
    expect(stepSpy.mock.calls.length).toBe(callsBeforeSkip + 1);

    await act(async () => {
      await result.current.handleSkipRectQuestion(result.current.rectification!.nextQuestion!.id);
    });
    expect(result.current.consecutiveSkips).toBe(2);

    await act(async () => {
      await result.current.handleLifeEventsChange([{ year: 2020, category: 'RELOCATION' }]);
    });
    expect(result.current.consecutiveSkips).toBe(0);
  });
});

describe('Bug 5: candidateBirthTimeComparison partial-sheet & placeholder-pillar guards', () => {
  it('refuses bundles with fewer than 12 palaces or placeholder pillar text', () => {
    const validA = computeSyntheticBundle({
      year: 1995,
      month: 6,
      day: 15,
      hour: 2,
      minute: 0,
      birthLocation: 'Hà Nội',
    });
    const validB = computeSyntheticBundle({
      year: 1995,
      month: 6,
      day: 15,
      hour: 10,
      minute: 0,
      birthLocation: 'Hà Nội',
    });

    const partialSheet = structuredClone(validA);
    partialSheet.activeSheet.palacesByBranch = partialSheet.activeSheet.palacesByBranch.slice(0, 11);
    expect(
      compareCandidateBirthTimes(
        { sampleTime: '02:00', bundle: partialSheet },
        { sampleTime: '10:00', bundle: validB },
      ),
    ).toEqual({ status: 'refused', reason: 'UNKNOWN_HOUR_BUNDLE' });

    const emptySheet = structuredClone(validA);
    emptySheet.activeSheet.palacesByBranch = [];
    expect(
      compareCandidateBirthTimes(
        { sampleTime: '02:00', bundle: emptySheet },
        { sampleTime: '10:00', bundle: validB },
      ),
    ).toEqual({ status: 'refused', reason: 'UNKNOWN_HOUR_BUNDLE' });

    const placeholderStem = structuredClone(validB);
    placeholderStem.bazi.pillars[3]!.stemVi = 'Chưa rõ';
    expect(
      compareCandidateBirthTimes(
        { sampleTime: '02:00', bundle: validA },
        { sampleTime: '10:00', bundle: placeholderStem },
      ),
    ).toEqual({ status: 'refused', reason: 'UNKNOWN_HOUR_BUNDLE' });

    const placeholderBranch = structuredClone(validB);
    placeholderBranch.bazi.pillars[3]!.branchVi = 'Chưa khóa giờ';
    expect(
      compareCandidateBirthTimes(
        { sampleTime: '02:00', bundle: validA },
        { sampleTime: '10:00', bundle: placeholderBranch },
      ),
    ).toEqual({ status: 'refused', reason: 'UNKNOWN_HOUR_BUNDLE' });
  });
});
