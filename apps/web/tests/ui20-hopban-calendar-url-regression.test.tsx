/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HopBanModal } from '../src/components/HopBanModal';
import { Step1Calibration } from '../src/components/Step1Calibration';
import { BirthProfileDialog } from '../src/components/studio/BirthProfileDialog';
import { getInitialEastState } from '../src/east/eastInitialState';
import {
  createBlankBirthProfile,
  DEMO_PRESETS,
  serializeProfileToUrl,
  type BirthProfileState,
} from '../src/lib/urlState';
import { createMockTemporal } from './fixtures/mockBundle';
import { useState } from 'react';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.history.replaceState(null, '', '/');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Batch 1 regressions: Hợp bàn, Đổi lịch và Khôi phục URL', () => {
  it('Đổi lịch: surfaces date error and reverts to solar when solar-to-lunar conversion fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input) === '/api/calendar/convert') {
          return new Response(
            JSON.stringify({ error: { code: 'CONVERT_FAIL', message: 'Không thể quy đổi lịch lúc này.' } }),
            { status: 500 },
          );
        }
        return new Response(JSON.stringify({ items: [], resolved: null }), { status: 200 });
      }),
    );

    let latest: BirthProfileState = {
      ...DEMO_PRESETS[0]!.profile,
      hasBirthDate: true,
      hasBirthTime: true,
      hourOrigin: 'entered',
    };

    function Harness() {
      const [profile, setProfile] = useState<BirthProfileState>(latest);
      return (
        <Step1Calibration
          profile={profile}
          temporal={createMockTemporal('saigon-1968')}
          isLunarDivergentVnCn={false}
          onUpdateProfile={(patch) => {
            setProfile((prev) => {
              const next = { ...prev, ...patch };
              latest = next;
              return next;
            });
          }}
          onSelectPreset={() => {}}
          onProceedStep2={() => {}}
          onSkipToStep3={() => {}}
        />
      );
    }

    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Âm lịch' }));

    await waitFor(() => {
      expect(document.getElementById('vm-date-error')?.textContent).toMatch(/không thể quy đổi/i);
    });
    expect(latest.inputCalendarType).toBe('solar');
  });

  it('Đổi lịch (Dialog): commits converted lunar-to-solar date when submitted mid-conversion and clears stale locked branch on date edit', async () => {
    let resolveConvert!: (res: Response) => void;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        if (String(input) === '/api/calendar/convert') {
          const body = JSON.parse(String(init?.body ?? '{}')) as { mode: string };
          if (body.mode === 'solar-to-lunar') {
            return new Response(
              JSON.stringify({
                solar: { year: 1995, month: 3, day: 15, isoDate: '1995-03-15' },
                lunar: { lunarYear: 1995, lunarMonth: 2, lunarDay: 15, isLeapMonth: false, calendarMode: 'VN_UTC7' },
                leapInfo: { lunarYear: 1995, calendarMode: 'VN_UTC7', offsetSeconds: 25200, leapMonth: 8, months: [] },
                monthDays: 30,
              }),
              { status: 200 },
            );
          }
          return await new Promise<Response>((resolve) => {
            resolveConvert = resolve;
          });
        }
        return new Response(JSON.stringify({ items: [], resolved: null }), { status: 200 });
      }),
    );

    const committed: BirthProfileState[] = [];
    const baseProfile: BirthProfileState = {
      ...createBlankBirthProfile(),
      id: 'syn-1',
      fullName: 'Minh Quân',
      year: 1995,
      month: 3,
      day: 15,
      hour: 9,
      minute: 30,
      birthLocation: 'Hà Nội',
      hasBirthDate: true,
      hasBirthTime: true,
      hourOrigin: 'entered',
      lockedShichenBranch: 4,
    };

    render(
      <BirthProfileDialog
        open={true}
        mode="edit"
        profile={baseProfile}
        temporal={createMockTemporal('saigon-1968')}
        isLunarDivergentVnCn={false}
        onOpenChange={() => {}}
        onCommitProfile={(next) => committed.push(next)}
      />,
    );

    // Editing day inside edit dialog must clear lockedShichenBranch via mergeBirthProfileUpdate
    fireEvent.change(document.getElementById('vm-day')!, { target: { value: '16' } });
    fireEvent.click(screen.getByRole('button', { name: /Xem kết quả theo ngày sinh/i }));
    expect(committed).toHaveLength(1);
    expect(committed[0]!.day).toBe(16);
    expect(committed[0]!.lockedShichenBranch).toBeNull();
    expect(committed[0]!.hourCertaintyMode).toBe('UNKNOWN');
    cleanup();

    // Now test submitting while lunar-to-solar conversion is still in flight
    const committedLunar: BirthProfileState[] = [];
    const exactProfile: BirthProfileState = {
      ...baseProfile,
      lockedShichenBranch: null,
    };
    render(
      <BirthProfileDialog
        open={true}
        mode="edit"
        profile={exactProfile}
        temporal={createMockTemporal('saigon-1968')}
        isLunarDivergentVnCn={false}
        onOpenChange={() => {}}
        onCommitProfile={(next) => committedLunar.push(next)}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Âm lịch' }));
    await waitFor(() => {
      expect((document.getElementById('vm-day') as HTMLInputElement).value).toBe('15');
    });

    fireEvent.change(document.getElementById('vm-day')!, { target: { value: '20' } });
    fireEvent.click(screen.getByRole('button', { name: /Lập lá số/i }));
    expect(committedLunar).toHaveLength(0);

    resolveConvert(
      new Response(
        JSON.stringify({
          solar: { year: 1995, month: 3, day: 20, isoDate: '1995-03-20' },
          lunar: { lunarYear: 1995, lunarMonth: 2, lunarDay: 20, isLeapMonth: false, calendarMode: 'VN_UTC7' },
          leapInfo: { lunarYear: 1995, calendarMode: 'VN_UTC7', offsetSeconds: 25200, leapMonth: 8, months: [] },
          monthDays: 30,
        }),
        { status: 200 },
      ),
    );

    await waitFor(() => {
      expect(committedLunar).toHaveLength(1);
    });
    expect(committedLunar[0]!.year).toBe(1995);
    expect(committedLunar[0]!.month).toBe(3);
    expect(committedLunar[0]!.day).toBe(20);
    expect(committedLunar[0]!.lunarDay).toBe(20);
  });

  it('Khôi phục URL: never serializes hosp=1 and restores standalone ?tab=hop-ban with no saved profiles', () => {
    const withOldFlag: BirthProfileState = {
      ...DEMO_PRESETS[0]!.profile,
      hasBirthDate: true,
      hasBirthTime: true,
      hourOrigin: 'entered',
      hospitalVerifiedHour: true,
    };
    const serialized = serializeProfileToUrl(withOldFlag, 3, { realm: 'tu-vi' });
    expect(serialized).not.toContain('hosp=1');

    window.history.replaceState(null, '', '/vi/east?tab=hop-ban');
    const initial = getInitialEastState();
    expect(initial.primaryTab).toBe('cong-cu');
    expect(initial.toolSubTab).toBe('hop-ban');
    expect(initial.hasCast).toBe(true);
  });

  it('Hợp bàn: does not show unconfirmed legacy/estimated warning on a blank Partner B form, while still requiring Partner B time before submit', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const personA: BirthProfileState = {
      ...createBlankBirthProfile(),
      fullName: 'Minh Quân',
      year: 1994,
      month: 6,
      day: 18,
      hour: 9,
      minute: 30,
      birthLocation: 'Hà Nội',
      hasBirthDate: true,
      hasBirthTime: true,
      hourOrigin: 'entered',
    };

    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <HopBanModal
            isOpen={true}
            currentProfile={personA}
            savedProfiles={[]}
            initialPartnerProfile={null}
            onClose={() => {}}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    expect(screen.queryByText(/Giờ cũ hoặc ước tính chưa được xác nhận/i)).toBeNull();
    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
