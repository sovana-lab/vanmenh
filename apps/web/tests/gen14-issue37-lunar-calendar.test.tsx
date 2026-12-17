/** @vitest-environment jsdom */
import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CenterThienBan } from '../src/components/palace-editorial/CenterThienBan';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { SavedProfilesModal } from '../src/components/SavedProfilesModal';
import { Step1Calibration } from '../src/components/Step1Calibration';
import { BirthProfileDialog } from '../src/components/studio/BirthProfileDialog';
import {
  createBlankBirthProfile,
  DEMO_PRESETS,
  parseProfileFromUrl,
  serializeProfileToUrl,
  type BirthProfileState,
} from '../src/lib/urlState';
import { createMockBundle, createMockTemporal } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

interface ConvertReqBody {
  mode: 'lunar-to-solar' | 'solar-to-lunar';
  year: number;
  month: number;
  day: number;
  isLeapMonth?: boolean;
  calendarMode?: string;
  leapMonthPolicy?: string;
  location?: string;
}

const LEAP_INFO_1968 = {
  lunarYear: 1968,
  calendarMode: 'VN_HISTORICAL' as const,
  offsetSeconds: 25_200,
  leapMonth: 7,
  months: [
    { lunarMonth: 1, isLeapMonth: false, lengthDays: 29, startIsoDate: '1968-01-29', endIsoDate: '1968-02-26' },
  ],
};

const LEAP_INFO_1992 = {
  lunarYear: 1992,
  calendarMode: 'VN_HISTORICAL' as const,
  offsetSeconds: 25_200,
  leapMonth: null,
  months: [
    { lunarMonth: 5, isLeapMonth: false, lengthDays: 29, startIsoDate: '1992-06-01', endIsoDate: '1992-06-29' },
  ],
};

const LEAP_INFO_2006 = {
  lunarYear: 2006,
  calendarMode: 'VN_HISTORICAL' as const,
  offsetSeconds: 25_200,
  leapMonth: 7,
  months: [
    { lunarMonth: 7, isLeapMonth: false, lengthDays: 30, startIsoDate: '2006-07-25', endIsoDate: '2006-08-23' },
    { lunarMonth: 7, isLeapMonth: true, lengthDays: 29, startIsoDate: '2006-08-24', endIsoDate: '2006-09-21' },
    { lunarMonth: 8, isLeapMonth: false, lengthDays: 30, startIsoDate: '2006-09-22', endIsoDate: '2006-10-21' },
  ],
};

const LEAP_INFO_1900 = {
  lunarYear: 1900,
  calendarMode: 'VN_HISTORICAL' as const,
  offsetSeconds: 25_200,
  leapMonth: 8,
  months: [
    { lunarMonth: 5, isLeapMonth: false, lengthDays: 29, startIsoDate: '1900-05-28', endIsoDate: '1900-06-25' },
  ],
};

function makeLunarToSolarJson(
  solar: { year: number; month: number; day: number },
  body: ConvertReqBody,
  leapInfo: typeof LEAP_INFO_1992 | typeof LEAP_INFO_2006 | typeof LEAP_INFO_1968 | typeof LEAP_INFO_1900,
  monthDays = 29,
) {
  const mm = String(solar.month).padStart(2, '0');
  const dd = String(solar.day).padStart(2, '0');
  return {
    solar: { ...solar, isoDate: `${solar.year}-${mm}-${dd}` },
    lunar: {
      lunarYear: body.year,
      lunarMonth: body.month,
      lunarDay: body.day,
      isLeapMonth: Boolean(body.isLeapMonth),
      calendarMode: body.calendarMode ?? 'VN_HISTORICAL',
      leapMonthPolicy: body.leapMonthPolicy ?? 'keep',
    },
    leapInfo,
    monthDays,
  };
}

function renderStep1Harness(
  initialProfile: BirthProfileState,
  options?: {
    temporal?: ReturnType<typeof createMockTemporal> | null;
    onProceedStep2?: () => void;
    onSkipToStep3?: () => void;
  },
) {
  let latestProfile = initialProfile;
  const onProceedStep2 = options?.onProceedStep2 ?? vi.fn();
  const onSkipToStep3 = options?.onSkipToStep3 ?? vi.fn();

  function Harness() {
    const [profile, setProfile] = useState<BirthProfileState>(initialProfile);
    return (
      <Step1Calibration
        profile={profile}
        temporal={options?.temporal === undefined ? null : options.temporal}
        isLunarDivergentVnCn={false}
        onUpdateProfile={(patch) => {
          setProfile((prev) => {
            const next = { ...prev, ...patch };
            latestProfile = next;
            return next;
          });
        }}
        onSelectPreset={(preset) => {
          latestProfile = preset;
          setProfile(preset);
        }}
        onProceedStep2={onProceedStep2}
        onSkipToStep3={onSkipToStep3}
      />
    );
  }

  const rendered = render(<Harness />);
  return {
    ...rendered,
    getLatestProfile: () => latestProfile,
    onProceedStep2,
    onSkipToStep3,
  };
}

describe('Gen14 Issue #37: Lunar calendar input, conversion safety & cross-view transparency', () => {
  it('P0-1a: blocks stale submit when date draft is incomplete/cleared in solar and lunar modes, sets #vm-date-error, and focuses incomplete field', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.startsWith('/api/locations')) {
          return new Response(JSON.stringify({ items: [], resolved: null }), { status: 200 });
        }
        if (url === '/api/calendar/convert') {
          const body = JSON.parse(String(init?.body ?? '{}')) as ConvertReqBody;
          if (body.mode === 'solar-to-lunar') {
            return new Response(
              JSON.stringify(makeLunarToSolarJson({ year: body.year, month: body.month, day: body.day }, { ...body, year: 1992, month: 5, day: 15 }, LEAP_INFO_1992)),
              { status: 200 },
            );
          }
          return new Response(
            JSON.stringify(makeLunarToSolarJson({ year: 1968, month: 1, day: 29 }, body, LEAP_INFO_1968)),
            { status: 200 },
          );
        }
        return new Response('{}', { status: 404 });
      }),
    );

    const solarProfile: BirthProfileState = {
      ...createBlankBirthProfile(),
      fullName: 'Trần Bảo An',
      year: 1992,
      month: 6,
      day: 15,
      hour: 9,
      minute: 30,
      birthLocation: 'Hà Nội',
      inputCalendarType: 'solar',
      hasBirthDate: true,
      hasBirthTime: true,
      hourOrigin: 'entered',
    };

    const solarHarness = renderStep1Harness(solarProfile);
    const dayInput = document.getElementById('vm-day') as HTMLInputElement;
    const yearInput = document.getElementById('vm-year') as HTMLInputElement;

    fireEvent.change(dayInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /Lập lá số/i }));

    expect(document.getElementById('vm-date-error')?.textContent).toMatch(/nhập đầy đủ ngày/i);
    expect(document.activeElement).toBe(dayInput);
    expect(solarHarness.onSkipToStep3).not.toHaveBeenCalled();

    fireEvent.change(dayInput, { target: { value: '15' } });
    fireEvent.change(yearInput, { target: { value: '199' } });
    fireEvent.click(screen.getByRole('button', { name: /Lập lá số/i }));

    expect(document.getElementById('vm-date-error')?.textContent).toMatch(/nhập đầy đủ ngày/i);
    expect(document.activeElement).toBe(yearInput);
    expect(solarHarness.onSkipToStep3).not.toHaveBeenCalled();

    cleanup();

    const lunarProfile: BirthProfileState = {
      ...createBlankBirthProfile(),
      fullName: 'Lê Minh Châu',
      year: 1968,
      month: 1,
      day: 29,
      lunarYear: 1968,
      lunarMonth: 1,
      lunarDay: 1,
      lunarIsLeapMonth: false,
      hour: 8,
      minute: 30,
      birthLocation: 'Hà Nội',
      inputCalendarType: 'lunar',
      hasBirthDate: true,
      hasBirthTime: true,
      hourOrigin: 'entered',
    };

    const lunarHarness = renderStep1Harness(lunarProfile);
    const lunarDayInput = document.getElementById('vm-day') as HTMLInputElement;
    const lunarMonthInput = document.getElementById('vm-month') as HTMLInputElement;
    const lunarYearInput = document.getElementById('vm-year') as HTMLInputElement;

    fireEvent.change(lunarDayInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /Lập lá số/i }));
    expect(document.getElementById('vm-date-error')).toBeTruthy();
    expect(document.activeElement).toBe(lunarDayInput);
    expect(lunarHarness.onSkipToStep3).not.toHaveBeenCalled();

    fireEvent.change(lunarDayInput, { target: { value: '1' } });
    fireEvent.change(lunarMonthInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: /Lập lá số/i }));
    expect(document.getElementById('vm-date-error')).toBeTruthy();
    expect(document.activeElement).toBe(lunarMonthInput);
    expect(lunarHarness.onSkipToStep3).not.toHaveBeenCalled();

    fireEvent.change(lunarMonthInput, { target: { value: '1' } });
    fireEvent.change(lunarYearInput, { target: { value: '199' } });
    fireEvent.click(screen.getByRole('button', { name: /Lập lá số/i }));
    expect(document.getElementById('vm-date-error')).toBeTruthy();
    expect(document.activeElement).toBe(lunarYearInput);
    expect(lunarHarness.onSkipToStep3).not.toHaveBeenCalled();
  });

  it('P0-1b: onBlur on cleared empty fields keeps them empty and never aborts an in-flight conversion or wipes pendingSubmitTargetRef', async () => {
    type Deferred = {
      body: ConvertReqBody;
      signal: AbortSignal | null | undefined;
      resolve: (res: Response) => void;
    };
    const deferredDay15: Deferred[] = [];

    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.startsWith('/api/locations')) {
          return Promise.resolve(new Response(JSON.stringify({ items: [], resolved: null }), { status: 200 }));
        }
        if (url === '/api/calendar/convert') {
          const body = JSON.parse(String(init?.body ?? '{}')) as ConvertReqBody;
          if (body.day === 15 && body.month === 5 && body.year === 1992) {
            return new Promise<Response>((resolve, reject) => {
              init?.signal?.addEventListener('abort', () => {
                reject(new DOMException('Aborted', 'AbortError'));
              });
              deferredDay15.push({ body, signal: init?.signal, resolve });
            });
          }
          return Promise.resolve(
            new Response(
              JSON.stringify(makeLunarToSolarJson({ year: 1992, month: 6, day: 1 }, body, LEAP_INFO_1992)),
              { status: 200 },
            ),
          );
        }
        return Promise.resolve(new Response('{}', { status: 404 }));
      }),
    );

    const initialProfile: BirthProfileState = {
      ...createBlankBirthProfile(),
      fullName: 'Trần Bảo An',
      year: 1992,
      month: 6,
      day: 1,
      lunarYear: 1992,
      lunarMonth: 5,
      lunarDay: 1,
      lunarIsLeapMonth: false,
      hour: 9,
      minute: 30,
      birthLocation: 'Hà Nội',
      inputCalendarType: 'lunar',
      hasBirthDate: true,
      hasBirthTime: true,
      hourOrigin: 'entered',
    };

    const { getLatestProfile, onSkipToStep3 } = renderStep1Harness(initialProfile);
    const dayInput = document.getElementById('vm-day') as HTMLInputElement;
    const monthInput = document.getElementById('vm-month') as HTMLInputElement;
    const yearInput = document.getElementById('vm-year') as HTMLInputElement;

    // Wait for any initial mount leap probe to settle cleanly
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });

    // 1) Clearing fields and blurring MUST keep them '' (never restore stale profile.lunar*)
    fireEvent.change(dayInput, { target: { value: '' } });
    fireEvent.blur(dayInput);
    expect(dayInput.value).toBe('');

    fireEvent.change(monthInput, { target: { value: '' } });
    fireEvent.blur(monthInput);
    expect(monthInput.value).toBe('');

    fireEvent.change(yearInput, { target: { value: '' } });
    fireEvent.blur(yearInput);
    expect(yearInput.value).toBe('');

    // Restore month & year so only day=15 triggers the deferred conversion
    fireEvent.change(monthInput, { target: { value: '5' } });
    fireEvent.change(yearInput, { target: { value: '1992' } });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });

    // 2) Type 15 -> /api/calendar/convert in-flight -> blur -> click submit -> blur -> resolve
    fireEvent.change(dayInput, { target: { value: '15' } });
    expect(deferredDay15).toHaveLength(1);
    const inflight = deferredDay15[0]!;
    expect(inflight.signal?.aborted).toBe(false);

    fireEvent.blur(dayInput);
    expect(inflight.signal?.aborted).toBe(false);
    expect(deferredDay15).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: /Lập lá số/i }));
    expect(onSkipToStep3).not.toHaveBeenCalled();

    // Even if blur happens after clicking submit while still in-flight, it must NOT wipe pendingSubmitTargetRef
    fireEvent.blur(dayInput);
    expect(inflight.signal?.aborted).toBe(false);

    await act(async () => {
      inflight.resolve(
        new Response(
          JSON.stringify(makeLunarToSolarJson({ year: 1992, month: 6, day: 15 }, inflight.body, LEAP_INFO_1992)),
          { status: 200 },
        ),
      );
    });

    await waitFor(() => {
      expect(onSkipToStep3).toHaveBeenCalledOnce();
    });
    expect(getLatestProfile()).toMatchObject({
      year: 1992,
      month: 6,
      day: 15,
      lunarYear: 1992,
      lunarMonth: 5,
      lunarDay: 15,
    });
  });

  it('P0-1c: blocks stale submit if conversion failed or draft changed without committed conversion', async () => {
    let shouldFailNext = false;
    let resolveDeferred: ((res: Response) => void) | null = null;
    let deferDay2 = false;

    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.startsWith('/api/locations')) {
          return Promise.resolve(new Response(JSON.stringify({ items: [], resolved: null }), { status: 200 }));
        }
        if (url === '/api/calendar/convert') {
          const body = JSON.parse(String(init?.body ?? '{}')) as ConvertReqBody;
          if (shouldFailNext && body.day === 30) {
            return Promise.resolve(
              new Response(
                JSON.stringify({
                  error: {
                    code: 'INVALID_LUNAR_DAY',
                    message: 'Ngày 30 tháng 1 năm 1968 Âm lịch không hợp lệ (tháng này chỉ có 29 ngày).',
                  },
                }),
                { status: 400 },
              ),
            );
          }
          if (deferDay2 && body.day === 2) {
            return new Promise<Response>((resolve) => {
              resolveDeferred = resolve;
            });
          }
          return Promise.resolve(
            new Response(
              JSON.stringify(makeLunarToSolarJson({ year: 1968, month: 1, day: 29 }, body, LEAP_INFO_1968)),
              { status: 200 },
            ),
          );
        }
        return Promise.resolve(new Response('{}', { status: 404 }));
      }),
    );

    const settledProfile: BirthProfileState = {
      ...createBlankBirthProfile(),
      fullName: 'Lê Minh Châu',
      year: 1968,
      month: 1,
      day: 29,
      lunarYear: 1968,
      lunarMonth: 1,
      lunarDay: 1,
      hour: 8,
      minute: 30,
      birthLocation: 'Hà Nội',
      inputCalendarType: 'lunar',
      hasBirthDate: true,
      hasBirthTime: true,
      hourOrigin: 'entered',
    };

    const { container, onSkipToStep3 } = renderStep1Harness(settledProfile);
    const dayInput = document.getElementById('vm-day') as HTMLInputElement;

    // 1) 400 validation failure blocks submit even though previous profile had a valid solar date
    shouldFailNext = true;
    fireEvent.change(dayInput, { target: { value: '30' } });
    await waitFor(() => {
      expect(document.getElementById('vm-date-error')?.textContent).toContain('29 ngày');
    });
    fireEvent.click(screen.getByRole('button', { name: /Lập lá số/i }));
    fireEvent.submit(container.querySelector('form')!);
    expect(onSkipToStep3).not.toHaveBeenCalled();

    // 2) Pending submit queued on changed draft is cancelled if conversion fails with 500
    shouldFailNext = false;
    deferDay2 = true;
    fireEvent.change(dayInput, { target: { value: '2' } });
    expect(resolveDeferred).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Lập lá số/i }));
    expect(onSkipToStep3).not.toHaveBeenCalled();

    await act(async () => {
      resolveDeferred!(
        new Response(
          JSON.stringify({ error: { code: 'CONVERT_ERROR', message: 'Không thể quy đổi lúc này.' } }),
          { status: 500 },
        ),
      );
    });
    await waitFor(() => {
      expect(document.getElementById('vm-date-error')).toBeTruthy();
    });
    expect(onSkipToStep3).not.toHaveBeenCalled();
  });

  it('P0-2a: preserves Tháng Nhuận checkbox across year typo (2006 -> 200 -> 2006) and month typo (7 -> "" -> 7), and clears only when valid year+month proves non-leap (month 8)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.startsWith('/api/locations')) {
          return new Response(JSON.stringify({ items: [], resolved: null }), { status: 200 });
        }
        if (url === '/api/calendar/convert') {
          const body = JSON.parse(String(init?.body ?? '{}')) as ConvertReqBody;
          const isLeap7 = body.year === 2006 && body.month === 7 && Boolean(body.isLeapMonth);
          const solar = isLeap7
            ? { year: 2006, month: 9, day: 1 }
            : body.month === 8
              ? { year: 2006, month: 9, day: 30 }
              : { year: 2006, month: 8, day: 2 };
          return new Response(
            JSON.stringify(makeLunarToSolarJson(solar, body, LEAP_INFO_2006, body.month === 7 && body.isLeapMonth ? 29 : 30)),
            { status: 200 },
          );
        }
        return new Response('{}', { status: 404 });
      }),
    );

    const blankLunar: BirthProfileState = {
      ...createBlankBirthProfile(),
      fullName: 'Phạm Gia Huy',
      inputCalendarType: 'lunar',
    };

    const { container, getLatestProfile } = renderStep1Harness(blankLunar);
    const dayInput = document.getElementById('vm-day') as HTMLInputElement;
    const monthInput = document.getElementById('vm-month') as HTMLInputElement;
    const yearInput = document.getElementById('vm-year') as HTMLInputElement;

    fireEvent.change(dayInput, { target: { value: '9' } });
    fireEvent.change(monthInput, { target: { value: '7' } });
    fireEvent.change(yearInput, { target: { value: '2006' } });

    const leapCheckbox = document.getElementById('vm-lunar-leap') as HTMLInputElement;
    await waitFor(() => {
      expect(leapCheckbox.disabled).toBe(false);
    });

    fireEvent.click(leapCheckbox);
    await waitFor(() => {
      expect(container.textContent).toContain('Quy đổi Dương lịch: 01/09/2006');
    });
    expect(leapCheckbox.checked).toBe(true);
    expect(getLatestProfile().lunarIsLeapMonth).toBe(true);

    // Year typo: 2006 -> 200 -> 2006
    fireEvent.change(yearInput, { target: { value: '200' } });
    expect(leapCheckbox.disabled).toBe(true);

    fireEvent.change(yearInput, { target: { value: '2006' } });
    await waitFor(() => {
      expect(leapCheckbox.disabled).toBe(false);
      expect(container.textContent).toContain('Quy đổi Dương lịch: 01/09/2006');
    });
    expect(leapCheckbox.checked).toBe(true);
    expect(getLatestProfile().lunarIsLeapMonth).toBe(true);

    // Month typo: 7 -> '' -> 7
    fireEvent.change(monthInput, { target: { value: '' } });
    expect(leapCheckbox.disabled).toBe(true);

    fireEvent.change(monthInput, { target: { value: '7' } });
    await waitFor(() => {
      expect(leapCheckbox.disabled).toBe(false);
      expect(container.textContent).toContain('Quy đổi Dương lịch: 01/09/2006');
    });
    expect(leapCheckbox.checked).toBe(true);
    expect(getLatestProfile().lunarIsLeapMonth).toBe(true);

    // Month 8 in 2006 proves leapInfo.leapMonth (7) !== 8 -> clears Tháng Nhuận
    fireEvent.change(monthInput, { target: { value: '8' } });
    await waitFor(() => {
      expect(leapCheckbox.disabled).toBe(true);
      expect(leapCheckbox.checked).toBe(false);
      expect(container.textContent).toContain('Quy đổi Dương lịch: 30/09/2006');
    });
    expect(getLatestProfile().lunarIsLeapMonth).toBe(false);

    // Returning to month 7 keeps it cleared (user must explicitly re-check)
    fireEvent.change(monthInput, { target: { value: '7' } });
    await waitFor(() => {
      expect(leapCheckbox.disabled).toBe(false);
    });
    expect(leapCheckbox.checked).toBe(false);
  });

  it('P0-2b: makes zero duplicate day:1 probes when typing complete 15/05/1992 ÂL and auto-reconverts on leapMonthPolicy or calendarMode change', async () => {
    const convertCalls: ConvertReqBody[] = [];

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.startsWith('/api/locations')) {
          return new Response(JSON.stringify({ items: [], resolved: null }), { status: 200 });
        }
        if (url === '/api/calendar/convert') {
          const body = JSON.parse(String(init?.body ?? '{}')) as ConvertReqBody;
          convertCalls.push(body);
          const solar =
            body.calendarMode === 'CN_UTC8'
              ? { year: 1992, month: 6, day: 16 }
              : { year: 1992, month: 6, day: 15 };
          return new Response(JSON.stringify(makeLunarToSolarJson(solar, body, LEAP_INFO_1992)), { status: 200 });
        }
        return new Response('{}', { status: 404 });
      }),
    );

    const blankLunar: BirthProfileState = {
      ...createBlankBirthProfile(),
      fullName: 'Trần Bảo An',
      inputCalendarType: 'lunar',
      birthLocation: 'Hà Nội',
    };

    const { container, getLatestProfile } = renderStep1Harness(blankLunar);
    const dayInput = document.getElementById('vm-day') as HTMLInputElement;
    const monthInput = document.getElementById('vm-month') as HTMLInputElement;
    const yearInput = document.getElementById('vm-year') as HTMLInputElement;

    fireEvent.change(dayInput, { target: { value: '15' } });
    fireEvent.change(monthInput, { target: { value: '5' } });
    fireEvent.change(yearInput, { target: { value: '1992' } });

    await waitFor(() => {
      expect(container.textContent).toContain('Quy đổi Dương lịch: 15/06/1992');
    });

    // Wait a tick to ensure no delayed duplicate leap probe fires
    await act(async () => {
      await new Promise((r) => setTimeout(r, 25));
    });

    expect(convertCalls).toHaveLength(1);
    expect(convertCalls[0]).toMatchObject({ mode: 'lunar-to-solar', day: 15, month: 5, year: 1992 });
    expect(convertCalls.some((c) => c.day === 1)).toBe(false);

    // Open advanced options and change leapMonthPolicy + calendarMode
    fireEvent.click(screen.getByRole('button', { name: /Tùy chọn nâng cao/i }));

    const leapPolicySelect = document.getElementById('vm-leap-policy') as HTMLSelectElement;
    fireEvent.change(leapPolicySelect, { target: { value: 'split-15' } });

    await waitFor(() => {
      expect(convertCalls.some((c) => c.leapMonthPolicy === 'split-15')).toBe(true);
    });
    expect(convertCalls.at(-1)).toMatchObject({ day: 15, month: 5, year: 1992, leapMonthPolicy: 'split-15' });

    const calModeSelect = document.getElementById('vm-cal-mode') as HTMLSelectElement;
    fireEvent.change(calModeSelect, { target: { value: 'CN_UTC8' } });

    await waitFor(() => {
      expect(container.textContent).toContain('Quy đổi Dương lịch: 16/06/1992');
    });
    expect(getLatestProfile()).toMatchObject({ calendarMode: 'CN_UTC8', year: 1992, month: 6, day: 16 });
  });

  it('P0-3: clicking TP.HCM quick city pill updates birthLocation, calls /api/calendar/convert with TP. Hồ Chí Minh, and updates 01/01/1968 ÂL from 29/01/1968 to 30/01/1968', async () => {
    const convertCalls: ConvertReqBody[] = [];

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.startsWith('/api/locations')) {
          return new Response(JSON.stringify({ items: [], resolved: null }), { status: 200 });
        }
        if (url === '/api/calendar/convert') {
          const body = JSON.parse(String(init?.body ?? '{}')) as ConvertReqBody;
          convertCalls.push(body);
          const isHcmc = body.location === 'TP. Hồ Chí Minh';
          const solar = isHcmc ? { year: 1968, month: 1, day: 30 } : { year: 1968, month: 1, day: 29 };
          return new Response(JSON.stringify(makeLunarToSolarJson(solar, body, LEAP_INFO_1968)), { status: 200 });
        }
        return new Response('{}', { status: 404 });
      }),
    );

    const hanoi1968: BirthProfileState = {
      ...createBlankBirthProfile(),
      fullName: 'Lê Minh Châu',
      year: 1968,
      month: 1,
      day: 29,
      lunarYear: 1968,
      lunarMonth: 1,
      lunarDay: 1,
      lunarIsLeapMonth: false,
      birthLocation: 'Hà Nội',
      calendarMode: 'VN_HISTORICAL',
      inputCalendarType: 'lunar',
      hasBirthDate: true,
      hasBirthTime: true,
      hour: 8,
      minute: 30,
    };

    const { container, getLatestProfile } = renderStep1Harness(hanoi1968);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 15));
    });
    expect(container.textContent).toContain('Quy đổi Dương lịch: 29/01/1968');

    fireEvent.click(screen.getByRole('button', { name: 'TP.HCM' }));

    await waitFor(() => {
      expect(container.textContent).toContain('Quy đổi Dương lịch: 30/01/1968');
    });
    expect(getLatestProfile()).toMatchObject({
      birthLocation: 'TP. Hồ Chí Minh',
      year: 1968,
      month: 1,
      day: 30,
    });
    expect(
      convertCalls.some(
        (c) => c.location === 'TP. Hồ Chí Minh' && c.year === 1968 && c.month === 1 && c.day === 1,
      ),
    ).toBe(true);
  });

  it('P1-1: shows accurate Quy đổi Dương lịch states, keeps leading zeros ("08"/"05"), and suppresses stale temporal in edit BirthProfileDialog on date edit', async () => {
    let resolveDeferred: ((res: Response) => void) | null = null;
    let shouldFailDay30 = false;

    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.startsWith('/api/locations')) {
          return Promise.resolve(new Response(JSON.stringify({ items: [], resolved: null }), { status: 200 }));
        }
        if (url === '/api/calendar/convert') {
          const body = JSON.parse(String(init?.body ?? '{}')) as ConvertReqBody;
          if (shouldFailDay30 && body.day === 30) {
            return Promise.resolve(
              new Response(
                JSON.stringify({ error: { code: 'INVALID_LUNAR_DAY', message: 'Ngày 30 không tồn tại.' } }),
                { status: 400 },
              ),
            );
          }
          return new Promise<Response>((resolve) => {
            resolveDeferred = resolve;
          });
        }
        return Promise.resolve(new Response('{}', { status: 404 }));
      }),
    );

    const blankLunar: BirthProfileState = {
      ...createBlankBirthProfile(),
      fullName: 'Trần Bảo An',
      inputCalendarType: 'lunar',
    };

    const { container } = renderStep1Harness(blankLunar);
    const dayInput = document.getElementById('vm-day') as HTMLInputElement;
    const monthInput = document.getElementById('vm-month') as HTMLInputElement;
    const yearInput = document.getElementById('vm-year') as HTMLInputElement;

    // Blank -> omitted
    expect(container.textContent).not.toContain('Quy đổi Dương lịch');

    // Focus and type '08', '05', incomplete '199' -> omitted
    fireEvent.focus(dayInput);
    fireEvent.change(dayInput, { target: { value: '08' } });
    fireEvent.focus(monthInput);
    fireEvent.change(monthInput, { target: { value: '05' } });
    fireEvent.focus(yearInput);
    fireEvent.change(yearInput, { target: { value: '199' } });
    expect(container.textContent).not.toContain('Quy đổi Dương lịch');

    // Complete '1992' -> converting indicator shown, no stale DD/MM/YYYY
    fireEvent.change(yearInput, { target: { value: '1992' } });
    expect(container.textContent).toContain('Đang quy đổi Dương lịch...');
    expect(container.textContent).not.toContain('Quy đổi Dương lịch:');
    expect(resolveDeferred).not.toBeNull();

    // Resolve -> settled date shown AND '08'/'05' NOT clobbered to '8'/'5'
    await act(async () => {
      resolveDeferred!(
        new Response(
          JSON.stringify(
            makeLunarToSolarJson(
              { year: 1992, month: 6, day: 8 },
              { mode: 'lunar-to-solar', year: 1992, month: 5, day: 8 },
              LEAP_INFO_1992,
            ),
          ),
          { status: 200 },
        ),
      );
    });
    await waitFor(() => {
      expect(container.textContent).toContain('Quy đổi Dương lịch: 08/06/1992');
    });
    expect(dayInput.value).toBe('08');
    expect(monthInput.value).toBe('05');

    // Error -> Quy đổi Dương lịch omitted
    shouldFailDay30 = true;
    fireEvent.change(dayInput, { target: { value: '30' } });
    await waitFor(() => {
      expect(document.getElementById('vm-date-error')).toBeTruthy();
    });
    expect(container.textContent).not.toContain('Quy đổi Dương lịch');

    cleanup();

    // BirthProfileDialog mode="edit" suppresses stale temporal immediately when draft date changes
    const baseTemporal = createMockTemporal('saigon-1968'); // 1968-05-15, Lập Hạ
    const matchingTemporal = {
      ...baseTemporal,
      lunarCn: { ...baseTemporal.lunarCn, lunarDay: 20 },
    };
    const matchingProfile: BirthProfileState = {
      ...DEMO_PRESETS[0]!.profile,
      year: 1968,
      month: 5,
      day: 15,
      hour: 1,
      minute: 15,
      hasBirthDate: true,
      hasBirthTime: true,
      hourOrigin: 'entered',
    };

    render(
      <BirthProfileDialog
        open={true}
        mode="edit"
        profile={matchingProfile}
        temporal={matchingTemporal}
        isLunarDivergentVnCn={true}
        onOpenChange={() => {}}
        onCommitProfile={() => {}}
      />,
    );

    expect(screen.getByTestId('solar-term-tooltip-btn').textContent).toContain('Lập Hạ');
    expect(screen.getByTestId('vn-cn-divergence-tooltip-btn')).toBeTruthy();

    fireEvent.change(document.getElementById('vm-day')!, { target: { value: '20' } });

    expect(screen.queryByTestId('solar-term-tooltip-btn')).toBeNull();
    expect(screen.queryByTestId('vn-cn-divergence-tooltip-btn')).toBeNull();
    expect(screen.queryByText(/Tiết\s+Lập Hạ/)).toBeNull();
  });

  it('P1-2: shows DL + ÂL transparency in PlainReadingView, SavedProfilesModal, and CenterThienBan (including Tý muộn shift notice)', () => {
    // 1) PlainReadingView exact-clock & date-only
    const exactBundle = createMockBundle('saigon-1968');
    exactBundle.temporal = {
      ...exactBundle.temporal,
      inputEcho: {
        ...exactBundle.temporal.inputEcho,
        isoWallClock: '1968-01-30T08:30:00',
        lateZiPolicy: 'next-day',
      },
      lunarActive: {
        lunarYear: 1968,
        lunarMonth: 1,
        lunarDay: 1,
        isLeapMonth: false,
        calendarMode: 'VN_HISTORICAL',
      },
      timezone: {
        ...exactBundle.temporal.timezone,
        utcOffsetLabel: 'UTC+8',
      },
    };
    const exactProfile: BirthProfileState = {
      ...createBlankBirthProfile(),
      fullName: 'Lê Minh Châu',
      year: 1968,
      month: 1,
      day: 30,
      hour: 8,
      minute: 30,
      hasBirthDate: true,
      hasBirthTime: true,
      hourCertaintyMode: 'EXACT_TIME',
      hourOrigin: 'entered',
    };

    const { rerender } = render(
      <PlainReadingView
        profile={exactProfile}
        bundle={exactBundle}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );

    const exactBasis = screen.getByTestId('plain-hero-calendar-basis');
    expect(exactBasis.textContent).toContain('DL 30/01/1968');
    expect(exactBasis.textContent).toContain('08:30');
    expect(exactBasis.textContent).toContain('ÂL 01/01/1968');

    // Date-only PlainReadingView
    const dateOnlyBundle = createMockBundle('saigon-1968', { invariantIntersection: true });
    dateOnlyBundle.temporal = exactBundle.temporal;
    const dateOnlyProfile: BirthProfileState = {
      ...exactProfile,
      hourCertaintyMode: 'UNKNOWN',
      hasBirthTime: false,
    };

    rerender(
      <PlainReadingView
        profile={dateOnlyProfile}
        bundle={dateOnlyBundle}
        isInvariantBundle={true}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );

    const dateOnlyBasis = screen.getByTestId('plain-hero-calendar-basis');
    expect(dateOnlyBasis.textContent).toContain('DL 30/01/1968');
    expect(dateOnlyBasis.textContent).toContain('ÂL 01/01/1968');
    expect(dateOnlyBasis.textContent).not.toContain('08:30');

    // Late-Tý exact-clock PlainReadingView shows (Tý muộn) when lateZiPolicy === 'next-day'
    const lateZiPlainBundle = createMockBundle('hanoi-hcmc-1996');
    lateZiPlainBundle.temporal = {
      ...lateZiPlainBundle.temporal,
      inputEcho: {
        ...lateZiPlainBundle.temporal.inputEcho,
        isoWallClock: '1995-05-10T23:30:00',
        lateZiPolicy: 'next-day',
        timeMode: 'civil',
      },
      timeMode: 'civil',
      civilTime: {
        formattedTime: '23:30',
        shichenBranch: 0,
        shichenBranchVi: 'Tý',
        isDivergentFromSolar: false,
      },
      lunarActive: {
        lunarYear: 1995,
        lunarMonth: 4,
        lunarDay: 12,
        isLeapMonth: false,
        calendarMode: 'VN_HISTORICAL',
      },
    };
    const lateZiPlainProfile: BirthProfileState = {
      ...exactProfile,
      year: 1995,
      month: 5,
      day: 10,
      hour: 23,
      minute: 30,
      lateZiPolicy: 'next-day',
    };
    rerender(
      <PlainReadingView
        profile={lateZiPlainProfile}
        bundle={lateZiPlainBundle}
        isInvariantBundle={false}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={vi.fn()}
      />,
    );
    const lateZiPlainBasis = screen.getByTestId('plain-hero-calendar-basis');
    expect(lateZiPlainBasis.textContent).toContain('DL 10/05/1995 · 23:30 · ÂL 12/04/1995');
    expect(lateZiPlainBasis.textContent).toContain('Tý muộn');

    cleanup();

    // 2) SavedProfilesModal labels Solar dates with DL and appends · ÂL ... for lunar-input profiles
    const currentLunarLeap: BirthProfileState = {
      ...DEMO_PRESETS[1]!.profile,
      id: 'cur-leap',
      fullName: 'Trần Bảo An',
      inputCalendarType: 'lunar',
      year: 1985,
      month: 4,
      day: 16,
      lunarYear: 1985,
      lunarMonth: 2,
      lunarDay: 27,
      lunarIsLeapMonth: true,
      hasBirthDate: true,
      hasBirthTime: true,
    };
    const savedSolar: BirthProfileState = {
      ...createBlankBirthProfile(),
      id: 'saved-solar',
      fullName: 'Lê Minh Châu',
      inputCalendarType: 'solar',
      year: 1992,
      month: 6,
      day: 15,
      hour: 9,
      minute: 30,
      birthLocation: 'Hà Nội',
      hasBirthDate: true,
      hasBirthTime: true,
    };
    const savedLunar: BirthProfileState = {
      ...createBlankBirthProfile(),
      id: 'saved-lunar',
      fullName: 'Phạm Gia Huy',
      inputCalendarType: 'lunar',
      year: 2006,
      month: 9,
      day: 1,
      lunarYear: 2006,
      lunarMonth: 7,
      lunarDay: 9,
      lunarIsLeapMonth: true,
      hour: 10,
      minute: 15,
      birthLocation: 'Đà Nẵng',
      hasBirthDate: true,
      hasBirthTime: true,
    };

    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <SavedProfilesModal
            isOpen={true}
            currentProfile={currentLunarLeap}
            savedProfiles={[savedSolar, savedLunar]}
            onSaveCurrent={vi.fn()}
            onLoadProfile={vi.fn()}
            onDeleteProfile={vi.fn()}
            onClose={vi.fn()}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const modalText = screen.getByRole('dialog').textContent ?? '';
    expect(modalText).toContain('DL 16/4/1985 · ÂL 27/2N/1985');
    expect(modalText).toContain('DL 15/6/1992');
    expect(modalText).not.toContain('DL 15/6/1992 · ÂL');
    expect(modalText).toContain('DL 1/9/2006 · ÂL 9/7N/2006');

    cleanup();

    // 3) CenterThienBan mobile summary renders DL ... · ÂL ... and (Tý muộn) only when lateZiPolicy === 'next-day'
    const lateZiBundle = createMockBundle('hanoi-hcmc-1996');
    const lateZiNextDayTemporal = {
      ...lateZiBundle.temporal,
      inputEcho: {
        ...lateZiBundle.temporal.inputEcho,
        isoWallClock: '1995-05-10T23:30:00',
        lateZiPolicy: 'next-day' as const,
        timeMode: 'civil' as const,
      },
      timeMode: 'civil' as const,
      civilTime: {
        formattedTime: '23:30',
        shichenBranch: 0,
        shichenBranchVi: 'Tý',
        isDivergentFromSolar: false,
      },
      trueSolarTime: {
        ...lateZiBundle.temporal.trueSolarTime,
        formattedTime: '23:18',
        shichenBranch: 0,
        shichenBranchVi: 'Tý',
        isLateZi: true,
      },
      lunarActive: {
        lunarYear: 1995,
        lunarMonth: 4,
        lunarDay: 12,
        isLeapMonth: false,
        calendarMode: 'VN_HISTORICAL' as const,
      },
    };

    const { container: thienBanNextDay } = render(
      <CenterThienBan
        profileName="Trần Bảo An"
        gender="male"
        sheet={lateZiBundle.activeSheet}
        temporal={lateZiNextDayTemporal}
        birthHour={{ showClock: true, label: 'Giờ do bạn nhập' }}
        effectiveSilo="nam-phai"
        isPhiTinh={false}
        showScholarlyXRay={false}
        effectiveTargetYear={2026}
        focusedPalace={lateZiBundle.activeSheet.palacesByBranch[2]!}
        focusedLocKyFlows={[]}
      />,
    );

    const mobileNextDay = thienBanNextDay.querySelector('.laso-center-mobile-summary')!;
    expect(mobileNextDay.textContent).toContain('DL 10/05/1995 · ÂL 12/4/1995 (Tý muộn)');
    const desktopNextDay = thienBanNextDay.querySelector('.laso-center-desktop-wrap')!;
    expect(desktopNextDay.textContent).toContain('(Tý muộn)');

    cleanup();

    const lateZiCurrentDayTemporal = {
      ...lateZiNextDayTemporal,
      inputEcho: {
        ...lateZiNextDayTemporal.inputEcho,
        lateZiPolicy: 'current-day' as const,
      },
    };

    const { container: thienBanCurrentDay } = render(
      <CenterThienBan
        profileName="Trần Bảo An"
        gender="male"
        sheet={lateZiBundle.activeSheet}
        temporal={lateZiCurrentDayTemporal}
        birthHour={{ showClock: true, label: 'Giờ do bạn nhập' }}
        effectiveSilo="nam-phai"
        isPhiTinh={false}
        showScholarlyXRay={false}
        effectiveTargetYear={2026}
        focusedPalace={lateZiBundle.activeSheet.palacesByBranch[2]!}
        focusedLocKyFlows={[]}
      />,
    );

    const mobileCurrentDay = thienBanCurrentDay.querySelector('.laso-center-mobile-summary')!;
    expect(mobileCurrentDay.textContent).toContain('DL 10/05/1995 · ÂL 12/4/1995');
    expect(mobileCurrentDay.textContent).not.toContain('(Tý muộn)');
    const desktopCurrentDay = thienBanCurrentDay.querySelector('.laso-center-desktop-wrap')!;
    expect(desktopCurrentDay.textContent).not.toContain('(Tý muộn)');
  });

  it('P2-1 / P2-2 / P2-3: clamps lunar year 1850 to 1900 on blur, preserves prev-month leapMonthPolicy in URL round-trip, and handles form submit event', async () => {
    // P2-2: URL round-trip with leapMonthPolicy: 'prev-month'
    const prevMonthProfile: BirthProfileState = {
      ...DEMO_PRESETS[1]!.profile,
      fullName: 'Trần Bảo An',
      leapMonthPolicy: 'prev-month',
    };
    const serialized = serializeProfileToUrl(prevMonthProfile, 3);
    const parsed = parseProfileFromUrl(new URL(serialized, 'https://vanmenh.local').hash);
    expect(parsed).not.toBeNull();
    expect(parsed!.profile.leapMonthPolicy).toBe('prev-month');

    // P2-1 & P2-3: Lunar year blur clamp 1850 -> 1900 & <form> submit event
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.startsWith('/api/locations')) {
          return new Response(JSON.stringify({ items: [], resolved: null }), { status: 200 });
        }
        if (url === '/api/calendar/convert') {
          const body = JSON.parse(String(init?.body ?? '{}')) as ConvertReqBody;
          return new Response(
            JSON.stringify(makeLunarToSolarJson({ year: 1900, month: 6, day: 11 }, body, LEAP_INFO_1900)),
            { status: 200 },
          );
        }
        return new Response('{}', { status: 404 });
      }),
    );

    const profileForForm: BirthProfileState = {
      ...createBlankBirthProfile(),
      fullName: 'Lê Minh Châu',
      inputCalendarType: 'lunar',
      hour: 9,
      minute: 30,
      hasBirthTime: true,
      hourOrigin: 'entered',
    };

    const { container, onSkipToStep3 } = renderStep1Harness(profileForForm);
    const dayInput = document.getElementById('vm-day') as HTMLInputElement;
    const monthInput = document.getElementById('vm-month') as HTMLInputElement;
    const yearInput = document.getElementById('vm-year') as HTMLInputElement;

    fireEvent.change(dayInput, { target: { value: '15' } });
    fireEvent.change(monthInput, { target: { value: '5' } });
    fireEvent.change(yearInput, { target: { value: '1850' } });
    fireEvent.blur(yearInput);

    expect(yearInput.value).toBe('1900');

    await waitFor(() => {
      expect(container.textContent).toContain('Quy đổi Dương lịch: 11/06/1900');
    });

    fireEvent.submit(container.querySelector('form')!);
    expect(onSkipToStep3).toHaveBeenCalledOnce();
  });
});
