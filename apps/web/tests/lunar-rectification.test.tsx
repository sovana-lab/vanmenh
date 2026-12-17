import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Step1Calibration } from '../src/components/Step1Calibration';
import { Step2Rectification } from '../src/components/Step2Rectification';
import {
  createBlankBirthProfile,
  DEMO_PRESETS,
  loadSavedProfiles,
  parseProfileFromUrl,
  serializeProfileToUrl,
  type BirthProfileState,
} from '../src/lib/urlState';
import { createMockRectification, createMockTemporal } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let mountedRoot: Root | null = null;
let mountedContainer: HTMLDivElement | null = null;

function mountElement(ui: React.ReactElement): HTMLDivElement {
  const container = document.createElement('div');
  document.body.appendChild(container);
  mountedContainer = container;
  mountedRoot = createRoot(container);
  act(() => {
    mountedRoot!.render(ui);
  });
  return container;
}

function setNativeInputValue(input: HTMLInputElement, value: string): void {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  if (setter) {
    setter.call(input, value);
  } else {
    input.value = value;
  }
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function setNativeCheckboxChecked(input: HTMLInputElement, checked: boolean): void {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'checked')?.set;
  if (setter) {
    setter.call(input, checked);
  } else {
    input.checked = checked;
  }
  input.dispatchEvent(new Event('click', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

async function flushAsync(ms = 20): Promise<void> {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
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
  window.localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const LEAP_INFO_1985 = {
  lunarYear: 1985,
  calendarMode: 'VN_UTC7',
  offsetSeconds: 25_200,
  leapMonth: 2,
  months: [
    { lunarMonth: 1, isLeapMonth: false, lengthDays: 30, startIsoDate: '1985-01-21', endIsoDate: '1985-02-19' },
    { lunarMonth: 2, isLeapMonth: false, lengthDays: 29, startIsoDate: '1985-02-20', endIsoDate: '1985-03-20' },
    { lunarMonth: 2, isLeapMonth: true, lengthDays: 30, startIsoDate: '1985-03-21', endIsoDate: '1985-04-19' },
    { lunarMonth: 3, isLeapMonth: false, lengthDays: 29, startIsoDate: '1985-04-20', endIsoDate: '1985-05-18' },
  ],
};

describe('Bidirectional Lunar-Solar UI, Date Validation, Hour Certainty & Step 2 Rectification UI', () => {
  it('round-trips Lunar inputs and 3 Birth-Time Certainty Modes through URL & normalizes legacy localStorage', () => {
    const lunarWindowProfile: BirthProfileState = {
      ...DEMO_PRESETS[1]!.profile,
      inputCalendarType: 'lunar',
      lunarYear: 1985,
      lunarMonth: 2,
      lunarDay: 27,
      lunarIsLeapMonth: true,
      hourCertaintyMode: 'TIME_WINDOW',
      birthTimeWindow: 'CHIEU',
      hospitalVerifiedHour: false,
    };

    const url = serializeProfileToUrl(lunarWindowProfile, 2);
    expect(url).toContain('#');
    const parsed = parseProfileFromUrl(new URL(url).hash);
    expect(parsed).not.toBeNull();
    expect(parsed!.step).toBe(2);
    expect(parsed!.profile.inputCalendarType).toBe('lunar');
    expect(parsed!.profile.lunarYear).toBe(1985);
    expect(parsed!.profile.lunarMonth).toBe(2);
    expect(parsed!.profile.lunarDay).toBe(27);
    expect(parsed!.profile.lunarIsLeapMonth).toBe(true);
    expect(parsed!.profile.hourCertaintyMode).toBe('TIME_WINDOW');
    expect(parsed!.profile.birthTimeWindow).toBe('CHIEU');
    expect(parsed!.profile.hospitalVerifiedHour).toBe(false);

    const legacyParsed = parseProfileFromUrl('?y=1990&m=5&d=15&h=9&min=0&loc=H%C3%A0+N%E1%BB%99i&step=1');
    expect(legacyParsed?.profile.inputCalendarType).toBe('solar');
    expect(legacyParsed?.profile.hourCertaintyMode).toBe('EXACT_TIME');
    expect(legacyParsed?.profile.birthTimeWindow).toBe('SANG');

    window.localStorage.setItem(
      'vanmenh.savedProfiles.v1',
      JSON.stringify([
        {
          id: 'legacy-1',
          fullName: 'Hồ Sơ Cũ',
          gender: 'female',
          year: 1992,
          month: 8,
          day: 10,
          hour: 14,
          minute: 30,
          birthLocation: 'Đà Nẵng',
          currentLocation: '',
        },
      ]),
    );
    const loaded = loadSavedProfiles();
    expect(loaded).toHaveLength(1);
    expect(loaded[0]!.inputCalendarType).toBe('solar');
    expect(loaded[0]!.hourCertaintyMode).toBe('EXACT_TIME');
    expect(loaded[0]!.birthTimeWindow).toBe('SANG');
    expect(loaded[0]!.lunarYear).toBe(1992);
  });

  it('supports 4-digit year entry, rejects invalid Solar dates (30/02, 31/04), and handles async /api/calendar/convert Lunar leap-month + 29-day validation', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.startsWith('/api/locations')) {
          return new Response(JSON.stringify({ items: [], resolved: null }), { status: 200 });
        }
        if (url === '/api/calendar/convert') {
          const body = JSON.parse(String(init?.body ?? '{}')) as {
            mode: string;
            year: number;
            month: number;
            day: number;
            isLeapMonth?: boolean;
          };
          if (body.mode === 'solar-to-lunar') {
            return new Response(
              JSON.stringify({
                solar: { year: body.year, month: body.month, day: body.day, isoDate: `${body.year}-${body.month}-${body.day}` },
                lunar: { lunarYear: body.year, lunarMonth: 4, lunarDay: 19, isLeapMonth: false, calendarMode: 'VN_UTC7' },
                leapInfo: LEAP_INFO_1985,
                monthDays: 30,
              }),
              { status: 200 },
            );
          }
          if (body.year === 1985 && body.month === 3 && body.day === 30) {
            return new Response(
              JSON.stringify({
                error: {
                  code: 'INVALID_LUNAR_DAY',
                  message: 'Ngày 30 tháng 3 năm 1985 Âm lịch không hợp lệ (tháng này chỉ có 29 ngày).',
                },
              }),
              { status: 400 },
            );
          }
          const is1985Leap27 = body.year === 1985 && body.month === 2 && body.day === 27 && body.isLeapMonth;
          return new Response(
            JSON.stringify({
              solar: is1985Leap27
                ? { year: 1985, month: 4, day: 16, isoDate: '1985-04-16' }
                : { year: body.year, month: body.month, day: body.day, isoDate: `${body.year}-${body.month}-${body.day}` },
              lunar: {
                lunarYear: body.year,
                lunarMonth: body.month,
                lunarDay: body.day,
                isLeapMonth: Boolean(body.isLeapMonth),
                calendarMode: 'VN_UTC7',
              },
              leapInfo: LEAP_INFO_1985,
              monthDays: 29,
            }),
            { status: 200 },
          );
        }
        return new Response('{}', { status: 404 });
      }),
    );

    let latestProfile: BirthProfileState = { ...DEMO_PRESETS[0]!.profile };
    let proceedCount = 0;
    let readingCount = 0;

    function Step1Harness() {
      const [prof, setProf] = useState<BirthProfileState>(latestProfile);
      const temporal = createMockTemporal('saigon-1968');
      return (
        <Step1Calibration
          profile={prof}
          temporal={temporal}
          isLunarDivergentVnCn={false}
          onUpdateProfile={(patch) => {
            setProf((prev) => {
              const next = { ...prev, ...patch };
              latestProfile = next;
              return next;
            });
          }}
          onSelectPreset={(preset) => {
            latestProfile = preset;
            setProf(preset);
          }}
          onProceedStep2={() => {
            proceedCount++;
          }}
          onSkipToStep3={() => { readingCount++; }}
        />
      );
    }

    const container = mountElement(<Step1Harness />);

    const dayInput = container.querySelector('#vm-day') as HTMLInputElement;
    const monthInput = container.querySelector('#vm-month') as HTMLInputElement;
    const yearInput = container.querySelector('#vm-year') as HTMLInputElement;

    act(() => {
      setNativeInputValue(yearInput, '199');
    });
    expect(yearInput.value).toBe('199');
    expect(latestProfile.year).toBe(1968);

    act(() => {
      setNativeInputValue(yearInput, '');
    });
    expect(yearInput.value).toBe('');

    act(() => {
      setNativeInputValue(yearInput, '2024');
    });
    expect(yearInput.value).toBe('2024');
    expect(latestProfile.year).toBe(2024);

    act(() => {
      setNativeInputValue(monthInput, '2');
    });
    act(() => {
      setNativeInputValue(dayInput, '30');
    });
    expect(dayInput.value).toBe('30');
    expect(latestProfile.day).not.toBe(30);
    expect(container.querySelector('#vm-date-error')?.textContent).toContain('30/2/2024');

    act(() => {
      setNativeInputValue(yearInput, '2025');
      setNativeInputValue(monthInput, '4');
      setNativeInputValue(dayInput, '31');
    });
    expect(container.querySelector('#vm-date-error')?.textContent).toContain('31/4/2025');

    act(() => {
      setNativeInputValue(dayInput, '28');
    });
    await flushAsync();
    expect(container.querySelector('#vm-date-error')).toBeNull();
    expect(latestProfile.year).toBe(2025);
    expect(latestProfile.month).toBe(4);
    expect(latestProfile.day).toBe(28);

    const lunarBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Âm lịch',
    )!;
    act(() => {
      lunarBtn.click();
    });
    await flushAsync();
    expect(latestProfile.inputCalendarType).toBe('lunar');

    act(() => {
      setNativeInputValue(container.querySelector('#vm-year') as HTMLInputElement, '1985');
    });
    act(() => {
      setNativeInputValue(container.querySelector('#vm-month') as HTMLInputElement, '2');
    });
    act(() => {
      setNativeInputValue(container.querySelector('#vm-day') as HTMLInputElement, '27');
    });
    await flushAsync();

    const leapCheckbox = container.querySelector('#vm-lunar-leap') as HTMLInputElement;
    expect(leapCheckbox.disabled).toBe(false);

    act(() => {
      setNativeCheckboxChecked(leapCheckbox, true);
    });
    await flushAsync();
    expect(latestProfile.lunarIsLeapMonth).toBe(true);
    expect(latestProfile.year).toBe(1985);
    expect(latestProfile.month).toBe(4);
    expect(latestProfile.day).toBe(16);
    expect(container.textContent).toContain('Quy đổi Dương lịch: 16/04/1985');

    act(() => {
      setNativeInputValue(container.querySelector('#vm-month') as HTMLInputElement, '3');
    });
    await flushAsync();
    const leapAfterMonth3 = container.querySelector('#vm-lunar-leap') as HTMLInputElement;
    expect(leapAfterMonth3.disabled).toBe(true);
    expect(latestProfile.lunarIsLeapMonth).toBe(false);

    act(() => {
      setNativeInputValue(container.querySelector('#vm-day') as HTMLInputElement, '30');
    });
    await flushAsync();
    expect(container.querySelector('#vm-date-error')?.textContent).toContain('29 ngày');

    act(() => {
      setNativeInputValue(container.querySelector('#vm-day') as HTMLInputElement, '15');
    });
    await flushAsync();
    expect(container.querySelector('#vm-date-error')).toBeNull();

    const windowBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Khoảng buổi'),
    )!;
    act(() => {
      windowBtn.click();
    });
    expect(latestProfile.hourCertaintyMode).toBe('TIME_WINDOW');
    expect(container.querySelector('#vm-hour')).toBeNull();

    const chieuChip = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Chiều (13h–18h)'),
    )!;
    act(() => {
      chieuChip.click();
    });
    expect(latestProfile.birthTimeWindow).toBe('CHIEU');
    expect(latestProfile.hour).toBe(15);
    const timeWindowButton = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.trim() === 'Xem kết quả theo ngày sinh',
    );
    expect(timeWindowButton).toBeDefined();
    act(() => timeWindowButton!.click());
    expect(readingCount).toBe(1);
    expect(proceedCount).toBe(0);

    const unknownBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Hoàn toàn không nhớ giờ sinh'),
    )!;
    act(() => {
      unknownBtn.click();
    });
    expect(latestProfile.hourCertaintyMode).toBe('UNKNOWN');
    expect(container.querySelector('#vm-hour')).toBeNull();
    expect(container.textContent).not.toContain('Tìm giờ sinh phù hợp');
    const readButton = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.trim() === 'Xem kết quả theo ngày sinh',
    );
    expect(readButton).toBeDefined();
    act(() => readButton!.click());
    expect(readingCount).toBe(2);
    expect(proceedCount).toBe(0);
  });

  it('hides hospital skip and technical jargon in UNKNOWN mode on Step2Rectification', () => {
    const unknownVm = createMockRectification('IN_PROGRESS', 'UNKNOWN');
    const unknownDom = mountElement(
      <Step2Rectification
        rectification={unknownVm}
        userAge={32}
        birthInputBranch={0}
        hourCertaintyMode="UNKNOWN"
        onAnswerQuestion={() => {}}
        onConfirmHospitalHour={() => {}}
        onManualLockBranch={() => {}}
        onResetRectification={() => {}}
        onProceedStep3={() => {}}
      />,
    );
    expect(unknownDom.textContent).not.toContain('Xác nhận giờ sinh đã nhập');
    expect(unknownDom.textContent).not.toContain('SHANNON');
    expect(unknownDom.textContent).not.toContain('bits');

    const exactDom = mountElement(
      <Step2Rectification
        rectification={{ ...unknownVm, hourCertaintyMode: 'EXACT_TIME' }}
        userAge={32}
        birthInputBranch={8}
        hourCertaintyMode="EXACT_TIME"
        onAnswerQuestion={() => {}}
        onConfirmHospitalHour={() => {}}
        onManualLockBranch={() => {}}
        onResetRectification={() => {}}
        onProceedStep3={() => {}}
      />,
    );
    expect(exactDom.textContent).toContain('Xác nhận giờ sinh đã nhập');
  });

  it('prevents lunar month/year draft snapback, stale leap enablement, blank-day wipe, and out-of-order/aborted convert races', async () => {
    type PendingConvert = {
      body: {
        mode: 'lunar-to-solar' | 'solar-to-lunar';
        year: number;
        month: number;
        day: number;
        isLeapMonth?: boolean;
      };
      signal: AbortSignal | null | undefined;
      resolve: (res: Response) => void;
      reject: (err: unknown) => void;
    };

    const pendingConverts: PendingConvert[] = [];
    const LEAP_INFO_1986 = {
      lunarYear: 1986,
      calendarMode: 'VN_UTC7',
      offsetSeconds: 25_200,
      leapMonth: null,
      months: [
        { lunarMonth: 1, isLeapMonth: false, lengthDays: 30, startIsoDate: '1986-02-09', endIsoDate: '1986-03-09' },
        { lunarMonth: 2, isLeapMonth: false, lengthDays: 29, startIsoDate: '1986-03-10', endIsoDate: '1986-04-08' },
      ],
    };

    function makeConvertResponse(body: PendingConvert['body']): Response {
      if (body.mode === 'solar-to-lunar') {
        return new Response(
          JSON.stringify({
            solar: { year: body.year, month: body.month, day: body.day, isoDate: `${body.year}-${body.month}-${body.day}` },
            lunar: { lunarYear: 1985, lunarMonth: 2, lunarDay: 27, isLeapMonth: true, calendarMode: 'VN_UTC7' },
            leapInfo: LEAP_INFO_1985,
            monthDays: 30,
          }),
          { status: 200 },
        );
      }
      const is1985Leap27 = body.year === 1985 && body.month === 2 && body.day === 27 && body.isLeapMonth;
      return new Response(
        JSON.stringify({
          solar: is1985Leap27
            ? { year: 1985, month: 4, day: 16, isoDate: '1985-04-16' }
            : { year: body.year, month: body.month, day: body.day, isoDate: `${body.year}-${body.month}-${body.day}` },
          lunar: {
            lunarYear: body.year,
            lunarMonth: body.month,
            lunarDay: body.day,
            isLeapMonth: Boolean(body.isLeapMonth),
            calendarMode: 'VN_UTC7',
          },
          leapInfo: body.year === 1986 ? LEAP_INFO_1986 : LEAP_INFO_1985,
          monthDays: 29,
        }),
        { status: 200 },
      );
    }

    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        if (url.startsWith('/api/locations')) {
          return Promise.resolve(new Response(JSON.stringify({ items: [], resolved: null }), { status: 200 }));
        }
        if (url === '/api/calendar/convert') {
          const body = JSON.parse(String(init?.body ?? '{}')) as PendingConvert['body'];
          return new Promise<Response>((resolve, reject) => {
            const entry: PendingConvert = {
              body,
              signal: init?.signal,
              resolve,
              reject,
            };
            init?.signal?.addEventListener('abort', () => {
              reject(new DOMException('Aborted', 'AbortError'));
            });
            pendingConverts.push(entry);
          });
        }
        return Promise.resolve(new Response('{}', { status: 404 }));
      }),
    );

    let latestProfile: BirthProfileState = {
      ...createBlankBirthProfile(),
      inputCalendarType: 'lunar',
    };

    function DeferredHarness() {
      const [prof, setProf] = useState<BirthProfileState>(latestProfile);
      return (
        <Step1Calibration
          profile={prof}
          temporal={prof.hasBirthDate ? createMockTemporal('saigon-1968') : null}
          isLunarDivergentVnCn={false}
          onUpdateProfile={(patch) => {
            setProf((prev) => {
              const next = { ...prev, ...patch };
              latestProfile = next;
              return next;
            });
          }}
          onSelectPreset={(preset) => {
            latestProfile = preset;
            setProf(preset);
          }}
          onProceedStep2={() => {}}
          onSkipToStep3={() => {}}
        />
      );
    }

    const container = mountElement(<DeferredHarness />);
    const dayInput = container.querySelector('#vm-day') as HTMLInputElement;
    const monthInput = container.querySelector('#vm-month') as HTMLInputElement;
    const yearInput = container.querySelector('#vm-year') as HTMLInputElement;

    // 1) Toggle #vm-lunar-leap when #vm-day is empty (!hasBirthDate): must NOT wipe year/month drafts
    act(() => {
      setNativeInputValue(yearInput, '1985');
      setNativeInputValue(monthInput, '2');
    });
    await act(async () => {
      while (pendingConverts.length > 0) {
        const req = pendingConverts.shift()!;
        if (!req.signal?.aborted) req.resolve(makeConvertResponse(req.body));
      }
      await Promise.resolve();
    });
    const leapCheckbox = container.querySelector('#vm-lunar-leap') as HTMLInputElement;
    expect(leapCheckbox.disabled).toBe(false);

    act(() => {
      setNativeCheckboxChecked(leapCheckbox, true);
    });
    expect(yearInput.value).toBe('1985');
    expect(monthInput.value).toBe('2');
    expect(leapCheckbox.checked).toBe(true);

    // Fill day=27 and settle 27/02/1985 Nhuận -> 16/04/1985
    act(() => {
      setNativeInputValue(dayInput, '27');
    });
    await act(async () => {
      while (pendingConverts.length > 0) {
        const req = pendingConverts.shift()!;
        if (!req.signal?.aborted) req.resolve(makeConvertResponse(req.body));
      }
      await Promise.resolve();
    });
    expect(latestProfile.hasBirthDate).toBe(true);
    expect(latestProfile.lunarMonth).toBe(2);
    expect(latestProfile.lunarIsLeapMonth).toBe(true);
    expect(container.textContent).toContain('Quy đổi Dương lịch: 16/04/1985');

    // 2) Change #vm-month to '3' while /api/calendar/convert is pending:
    //    must immediately stay '3' with leap disabled+unchecked (no snapback to '2')
    act(() => {
      setNativeInputValue(monthInput, '3');
    });
    expect(monthInput.value).toBe('3');
    expect(leapCheckbox.disabled).toBe(true);
    expect(leapCheckbox.checked).toBe(false);

    const month3Pending = pendingConverts.filter((p) => !p.signal?.aborted && p.body.month === 3);
    expect(month3Pending.length).toBeGreaterThanOrEqual(1);

    await act(async () => {
      while (pendingConverts.length > 0) {
        const req = pendingConverts.shift()!;
        if (!req.signal?.aborted) req.resolve(makeConvertResponse(req.body));
      }
      await Promise.resolve();
    });
    expect(monthInput.value).toBe('3');
    expect(leapCheckbox.disabled).toBe(true);
    expect(leapCheckbox.checked).toBe(false);
    expect(latestProfile.lunarMonth).toBe(3);
    expect(latestProfile.lunarIsLeapMonth).toBe(false);

    // Return to settled 27/02/1985 Nhuận before testing year changes
    act(() => {
      setNativeInputValue(monthInput, '2');
    });
    await act(async () => {
      while (pendingConverts.length > 0) {
        const req = pendingConverts.shift()!;
        if (!req.signal?.aborted) req.resolve(makeConvertResponse(req.body));
      }
      await Promise.resolve();
    });
    act(() => {
      setNativeCheckboxChecked(leapCheckbox, true);
    });
    await act(async () => {
      while (pendingConverts.length > 0) {
        const req = pendingConverts.shift()!;
        if (!req.signal?.aborted) req.resolve(makeConvertResponse(req.body));
      }
      await Promise.resolve();
    });
    expect(latestProfile.lunarIsLeapMonth).toBe(true);

    // 3) Change #vm-year from '1985' (Nhuận checked) to '198' and '1986' while pending:
    //    yearInput never snaps back and #vm-lunar-leap.disabled is true immediately
    act(() => {
      setNativeInputValue(yearInput, '198');
    });
    expect(yearInput.value).toBe('198');
    expect(leapCheckbox.disabled).toBe(true);
    expect(leapCheckbox.checked).toBe(false);

    act(() => {
      setNativeInputValue(yearInput, '1986');
    });
    expect(yearInput.value).toBe('1986');
    expect(leapCheckbox.disabled).toBe(true);
    expect(leapCheckbox.checked).toBe(false);

    await act(async () => {
      while (pendingConverts.length > 0) {
        const req = pendingConverts.shift()!;
        if (!req.signal?.aborted) req.resolve(makeConvertResponse(req.body));
      }
      await Promise.resolve();
    });
    expect(yearInput.value).toBe('1986');
    expect(latestProfile.lunarYear).toBe(1986);
    expect(latestProfile.lunarIsLeapMonth).toBe(false);

    // 4) Abort cancellation on invalid/cleared day + out-of-order response protection
    act(() => {
      setNativeInputValue(monthInput, '3');
    });
    const reqMonth3 = pendingConverts.find((p) => p.body.day === 27 && p.body.month === 3)!;
    expect(reqMonth3).toBeDefined();
    expect(reqMonth3.signal?.aborted).toBe(false);

    // Out-of-order: quickly edit to month 4; month 3 request must abort
    act(() => {
      setNativeInputValue(monthInput, '4');
    });
    const reqMonth4 = pendingConverts.find((p) => p.body.day === 27 && p.body.month === 4)!;
    expect(reqMonth3.signal?.aborted).toBe(true);
    expect(reqMonth4.signal?.aborted).toBe(false);

    // Even if reqMonth3 resolves first (though aborted), reqMonth4 settles state to month 4
    await act(async () => {
      reqMonth3.resolve(makeConvertResponse(reqMonth3.body));
      reqMonth4.resolve(makeConvertResponse(reqMonth4.body));
      while (pendingConverts.length > 0) {
        const req = pendingConverts.shift()!;
        if (!req.signal?.aborted) req.resolve(makeConvertResponse(req.body));
      }
      await Promise.resolve();
    });
    expect(latestProfile.lunarMonth).toBe(4);
    expect(monthInput.value).toBe('4');

    // Clearing day to '' aborts pending lunar conversion
    act(() => {
      setNativeInputValue(monthInput, '5');
    });
    const reqMonth5 = pendingConverts.find((p) => p.body.day === 27 && p.body.month === 5)!;
    expect(reqMonth5.signal?.aborted).toBe(false);
    act(() => {
      setNativeInputValue(dayInput, '');
    });
    expect(reqMonth5.signal?.aborted).toBe(true);
    expect(dayInput.value).toBe('');

    // Restore day and test lunar -> solar switch aborting pending lunar conversion
    act(() => {
      setNativeInputValue(dayInput, '15');
    });
    const reqDay15 = pendingConverts.find((p) => p.body.day === 15 && p.body.month === 5)!;
    expect(reqDay15.signal?.aborted).toBe(false);
    const solarBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Dương lịch',
    )!;
    act(() => {
      solarBtn.click();
    });
    expect(reqDay15.signal?.aborted).toBe(true);
    expect(latestProfile.inputCalendarType).toBe('solar');
  });
});
