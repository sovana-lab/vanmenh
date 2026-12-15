/** @vitest-environment jsdom */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import type { WebFullBundle } from '../src/types/viewModels';

let bundleRoute: { fetch: (req: Request) => Promise<Response> };
let ensureServerDataReady: () => Promise<void>;
let resetRateLimitStore: () => void;

beforeAll(async () => {
  const bundleRoutePath = new URL('../../../api/chart/bundle.ts', import.meta.url).pathname;
  const dataPath = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  const rateLimitPath = new URL('../../../api/_lib/rateLimit.ts', import.meta.url).pathname;
  bundleRoute = (await import(/* @vite-ignore */ bundleRoutePath)).default;
  ({ ensureServerDataReady } = await import(/* @vite-ignore */ dataPath));
  ({ resetRateLimitStore } = await import(/* @vite-ignore */ rateLimitPath));
  await ensureServerDataReady();
});

afterEach(() => {
  cleanup();
  resetRateLimitStore();
});

let reqIp = 1;
function postJson(path: string, body: Record<string, unknown>): Request {
  return new Request(`https://vanmenh.sovana.ai${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://vanmenh.sovana.ai',
      'X-Forwarded-For': `198.51.100.${(reqIp++ % 200) + 20}`,
    },
    body: JSON.stringify(body),
  });
}

function makeUnknownHourProfile(year: number, month: number, day: number): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    hasBirthDate: true,
    hasBirthTime: false,
    year,
    month,
    day,
    hour: 12,
    minute: 0,
    gender: 'male',
    birthLocation: 'Hải Phòng',
    hourCertaintyMode: 'UNKNOWN',
    hourOrigin: undefined,
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
  };
}

describe('Track A Blind E2E DOM QA — Unknown Hour Date-Only Immediate Reading', () => {
  it('reads date-only 3-pillar summary immediately in PlainReadingView from /api/chart/bundle without forcing rectification', async () => {
    const res = await bundleRoute.fetch(
      postJson('/api/chart/bundle', {
        birthInput: {
          name: 'Blind E2E Unknown',
          gender: 'male',
          year: 1984,
          month: 7,
          day: 19,
          hour: 12,
          minute: 0,
          calendarMode: 'VN_HISTORICAL',
          leapMonthPolicy: 'keep',
          lateZiPolicy: 'next-day',
          timeMode: 'civil',
          birthLocation: 'Hải Phòng',
          currentLocation: '',
          activeSilo: 'nam-phai',
          targetYear: 2026,
          birthTimeMode: 'UNKNOWN',
          birthTimeWindow: 'SANG',
          hospitalVerifiedHour: false,
          lockedShichenBranch: null,
          careerCategory: 'general',
        },
        rectAnswers: [],
        rectStatus: null,
        inquiryNowMs: Date.UTC(2026, 4, 15),
      }),
    );
    expect(res.status).toBe(200);
    const bundle = (await res.json()) as WebFullBundle;
    expect(bundle.effectiveShichenBranch).toBeNull();
    expect(bundle.activeSheet.isInvariantMasked).toBe(true);
    expect(bundle.activeSheet.palacesByBranch).toEqual([]);

    const onOpenRectification = vi.fn();
    render(
      <PlainReadingView
        profile={makeUnknownHourProfile(1984, 7, 19)}
        bundle={bundle}
        isInvariantBundle={true}
        feedbackChartContext={null}
        onOpenBoard={vi.fn()}
        onOpenBaziLiuyao={vi.fn()}
        onOpenRectification={onOpenRectification}
      />,
    );

    const view = screen.getByTestId('plain-reading-view');
    expect(view.textContent).toMatch(/Khi chưa rõ giờ sinh/i);
    const threePillars = screen.getByTestId('plain-three-pillars');
    expect(threePillars.textContent).toMatch(/Năm/i);
    expect(threePillars.textContent).toMatch(/Tháng/i);
    expect(threePillars.textContent).toMatch(/Ngày/i);
    expect(screen.queryByTestId('continuous-chapter-tinh-cam')).toBeNull();
    expect(screen.queryByTestId('continuous-chapter-nghe')).toBeNull();
    expect(onOpenRectification).not.toHaveBeenCalled();
  });
});
