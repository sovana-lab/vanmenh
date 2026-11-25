import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { getLunarYearLeapInfo } from '@sovana/geo-time';
import { evalChartPredicate } from '@sovana/solver';
import { Step1Calibration } from '../src/components/Step1Calibration';
import { Step2Rectification } from '../src/components/Step2Rectification';
import {
  buildRectificationViewModel,
  compile12CandidateCharts,
  ensureSovanaBrowserData,
  initWebRectificationSession,
  normalizeTemporalSafe,
  preloadRectificationBank,
  preloadVanmenhKb,
  stepWebRectificationAnswer,
} from '../src/lib/engineBridge';
import {
  DEMO_PRESETS,
  loadSavedProfiles,
  parseProfileFromUrl,
  serializeProfileToUrl,
  type BirthProfileState,
} from '../src/lib/urlState';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const CHI_LEAK_REGEX =
  /(?<![\p{L}\p{N}_])(Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi|Dương chi|Âm chi)(?![\p{L}\p{N}_])/u;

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
});

describe('Bidirectional Lunar-Solar Input, Date Validation, Hour Certainty & 12-Chart Rectification', () => {
  beforeAll(async () => {
    await ensureSovanaBrowserData();
    await Promise.all([preloadVanmenhKb(), preloadRectificationBank()]);
  });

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

    // Legacy URL without extended params falls back safely
    const legacyParsed = parseProfileFromUrl('?y=1990&m=5&d=15&h=9&min=0&loc=H%C3%A0+N%E1%BB%99i&step=1');
    expect(legacyParsed?.profile.inputCalendarType).toBe('solar');
    expect(legacyParsed?.profile.hourCertaintyMode).toBe('EXACT_TIME');
    expect(legacyParsed?.profile.birthTimeWindow).toBe('SANG');

    // Legacy localStorage entry missing extended fields normalizes cleanly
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

  it('supports smooth 4-digit year entry, rejects invalid Solar dates (30/02, 31/04), and handles Lunar leap-month + 29-day validation', () => {
    let latestProfile: BirthProfileState = { ...DEMO_PRESETS[0]!.profile };
    let proceedCount = 0;

    function Step1Harness() {
      const [prof, setProf] = useState<BirthProfileState>(latestProfile);
      const temporal = normalizeTemporalSafe(prof);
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
          onSkipToStep3={() => {}}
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
    const alertAfterFeb30 = container.querySelector('#vm-date-error');
    expect(alertAfterFeb30?.textContent).toContain('30/2/2024');

    act(() => {
      setNativeInputValue(yearInput, '2025');
      setNativeInputValue(monthInput, '4');
      setNativeInputValue(dayInput, '31');
    });
    expect(container.querySelector('#vm-date-error')?.textContent).toContain('31/4/2025');

    act(() => {
      setNativeInputValue(dayInput, '28');
    });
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

    const leapCheckbox = container.querySelector('#vm-lunar-leap') as HTMLInputElement;
    expect(leapCheckbox.disabled).toBe(false);

    act(() => {
      setNativeCheckboxChecked(leapCheckbox, true);
    });
    expect(latestProfile.lunarIsLeapMonth).toBe(true);
    expect(latestProfile.year).toBe(1985);
    expect(latestProfile.month).toBe(4);
    expect(latestProfile.day).toBe(16);
    expect(container.textContent).toContain('Quy đổi Dương lịch: 16/04/1985');

    act(() => {
      setNativeInputValue(container.querySelector('#vm-month') as HTMLInputElement, '3');
    });
    const leapAfterMonth3 = container.querySelector('#vm-lunar-leap') as HTMLInputElement;
    expect(leapAfterMonth3.disabled).toBe(true);
    expect(latestProfile.lunarIsLeapMonth).toBe(false);

    const leapInfo1985 = getLunarYearLeapInfo(1985, 'VN_UTC7');
    const shortMonth = leapInfo1985.months.find((m) => !m.isLeapMonth && m.lengthDays === 29)!;
    act(() => {
      setNativeInputValue(
        container.querySelector('#vm-month') as HTMLInputElement,
        String(shortMonth.lunarMonth),
      );
    });
    act(() => {
      setNativeInputValue(container.querySelector('#vm-day') as HTMLInputElement, '30');
    });
    expect(container.querySelector('#vm-date-error')?.textContent).toContain('29 ngày');

    act(() => {
      setNativeInputValue(container.querySelector('#vm-day') as HTMLInputElement, '15');
    });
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

    const unknownBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Hoàn toàn không nhớ giờ sinh'),
    )!;
    act(() => {
      unknownBtn.click();
    });
    expect(latestProfile.hourCertaintyMode).toBe('UNKNOWN');
    expect(container.querySelector('#vm-hour')).toBeNull();
    const step2Btn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Tìm giờ sinh phù hợp'),
    )!;
    expect(step2Btn).toBeDefined();
    act(() => {
      step2Btn.click();
    });
    expect(proceedCount).toBe(1);
  });

  it('compiles 12 real ChartIR candidates, converges to LOCKED across all 3 certainty modes, leaks 0 Địa Chi in Step 2, and hides hospital skip when hour is uncertain', () => {
    const baseProfile: BirthProfileState = {
      ...DEMO_PRESETS[2]!.profile,
      year: 1994,
      month: 7,
      day: 19,
      hour: 15,
      minute: 20,
      hospitalVerifiedHour: false,
      lockedShichenBranch: null,
    };

    const candidateCharts = compile12CandidateCharts(baseProfile);
    expect(candidateCharts).toHaveLength(12);
    expect(candidateCharts.map((c) => c.temporal.trueSolarTime.shichenBranch)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]);

    const modes: Array<{
      mode: 'EXACT_TIME' | 'TIME_WINDOW' | 'UNKNOWN';
      maxSteps: number;
      targetBranch: number;
    }> = [
      { mode: 'EXACT_TIME', maxSteps: 5, targetBranch: 8 },
      { mode: 'TIME_WINDOW', maxSteps: 5, targetBranch: 8 },
      { mode: 'UNKNOWN', maxSteps: 6, targetBranch: 5 },
    ];

    for (const tc of modes) {
      const prof: BirthProfileState = {
        ...baseProfile,
        hourCertaintyMode: tc.mode,
        birthTimeWindow: 'CHIEU',
      };
      const targetChart = candidateCharts[tc.targetBranch]!;
      const session = initWebRectificationSession(prof, candidateCharts, 32);
      let state = session.state;

      let guard = 0;
      while (state.status === 'ACTIVE' && guard < tc.maxSteps) {
        const vm = buildRectificationViewModel(
          state,
          session.state.entropyMillibits,
          false,
          null,
          targetChart.temporal.trueSolarTime.shichenBranch,
          session.compiledBank,
          tc.mode,
        );
        const nextQ = vm.nextQuestion;
        expect(nextQ).not.toBeNull();

        expect(CHI_LEAK_REGEX.test(nextQ!.promptVi)).toBe(false);
        for (const opt of nextQ!.options) {
          expect(CHI_LEAK_REGEX.test(opt.labelVi)).toBe(false);
        }

        const compiledQ = session.compiledBank.find((q) => q.id === nextQ!.id)!;
        const preds = compiledQ.chartPredicates ?? {};
        let chosenOptId = nextQ!.options.find((o) => !o.id.endsWith('_NA'))?.id ?? nextQ!.options[0]!.id;
        let matchedNonOther = false;
        for (const opt of nextQ!.options) {
          const pred = preds[opt.id];
          if (pred && pred.op !== 'otherwise' && evalChartPredicate(pred, targetChart)) {
            chosenOptId = opt.id;
            matchedNonOther = true;
            break;
          }
        }
        if (!matchedNonOther) {
          const otherwiseOpt = nextQ!.options.find((o) => preds[o.id]?.op === 'otherwise');
          if (otherwiseOpt) chosenOptId = otherwiseOpt.id;
        }

        state = stepWebRectificationAnswer(state, nextQ!.id, chosenOptId, session.compiledBank);
        guard++;
      }

      expect(state.status).toBe('LOCKED');
      expect(state.lockedShichenBranch).toBe(tc.targetBranch);
      expect(state.answers.length).toBeLessThanOrEqual(tc.maxSteps);
    }

    const unknownSession = initWebRectificationSession(
      { ...baseProfile, hourCertaintyMode: 'UNKNOWN' },
      candidateCharts,
      32,
    );
    const unknownVm = buildRectificationViewModel(
      unknownSession.state,
      unknownSession.state.entropyMillibits,
      false,
      null,
      0,
      unknownSession.compiledBank,
      'UNKNOWN',
    );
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
    expect(unknownDom.textContent).not.toContain('đã chắc chắn giờ sinh');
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
    expect(exactDom.textContent).toContain('đã chắc chắn giờ sinh');
  });
});
