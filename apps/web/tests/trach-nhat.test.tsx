// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { App } from '../src/App';
import { AgentsGuidePage } from '../src/components/AgentsGuidePage';
import { TrachNhatTab } from '../src/components/TrachNhatTab';
import {
  DEMO_PRESETS,
  parseProfileFromUrl,
  parseTabOverrideFromUrl,
  serializeProfileToUrl,
} from '../src/lib/urlState';
import type { WebTrachNhatReport } from '../src/types/viewModels';

const SAMPLE_REPORT: WebTrachNhatReport = {
  sha256: 'a'.repeat(64),
  basis: 'SOLAR_TERM_MONTH',
  calendarMode: 'VN_HISTORICAL',
  location: 'Thành phố Hà Nội',
  startDate: '2026-06-01',
  endDate: '2026-06-02',
  activity: 'khai-truong',
  personalized: true,
  totalDaysEvaluated: 2,
  personalProfile: {
    natalYearCanChi: 'Mậu Thân',
    natalDayCanChi: 'Giáp Tý',
    dayMasterVi: 'Giáp (Mộc)',
    dungThanElementVi: 'Thủy',
    hyThanElementVi: 'Mộc',
    kyThanElementsVi: ['Kim'],
    menhBranchVi: 'Dần',
  },
  days: [
    {
      date: '2026-06-01',
      epochDay: 20605,
      jdn: 2461193,
      lunarDate: { year: 2026, month: 4, day: 16, isLeapMonth: false, labelVi: '16/04/2026 ÂL' },
      solarTermVi: 'Tiểu Mãn',
      canChiYear: 'Bính Ngọ',
      canChiMonth: 'Quý Tỵ',
      canChiDay: 'Mậu Thân',
      dayStemIndex: 4,
      dayBranchIndex: 8,
      baziMonthBranchIndex: 5,
      truc12: {
        index: 1,
        id: 'tru',
        nameVi: 'Trừ',
        hanZi: '除',
        rating: 'CAT',
        isNguyetPha: false,
        summaryVi: 'Tống cựu nghinh tân, thanh lọc trở ngại.',
      },
      tu28: {
        index: 4,
        nameVi: 'Tâm',
        hanZi: '心',
        fullNameVi: 'Tâm Nguyệt Hồ',
        elementVi: 'Nguyệt',
        quadrantVi: 'Đông Phương Thanh Long',
        rating: 'HUNG',
        summaryVi: 'Hung tú, hạn chế khởi công lớn.',
      },
      hoangDaoDay: true,
      hoangDaoGodIndex: 0,
      hoangDaoGodVi: 'Thanh Long',
      hoangDaoHours: [
        { branchIndex: 0, branchVi: 'Tý', canChiVi: 'Nhâm Tý', timeRange: '23:00–01:00', godVi: 'Kim Quỹ', isPersonalClash: false },
        { branchIndex: 1, branchVi: 'Sửu', canChiVi: 'Quý Sửu', timeRange: '01:00–03:00', godVi: 'Bảo Quang', isPersonalClash: false },
        { branchIndex: 4, branchVi: 'Thìn', canChiVi: 'Bính Thìn', timeRange: '07:00–09:00', godVi: 'Ngọc Đường', isPersonalClash: false },
        { branchIndex: 5, branchVi: 'Tỵ', canChiVi: 'Đinh Tỵ', timeRange: '09:00–11:00', godVi: 'Tư Mệnh', isPersonalClash: false },
        { branchIndex: 7, branchVi: 'Mùi', canChiVi: 'Kỷ Mùi', timeRange: '13:00–15:00', godVi: 'Thanh Long', isPersonalClash: true },
        { branchIndex: 10, branchVi: 'Tuất', canChiVi: 'Nhâm Tuất', timeRange: '19:00–21:00', godVi: 'Minh Đường', isPersonalClash: false },
      ],
      taboos: [],
      score: 79,
      tierVi: 'Thuận Lợi',
      clashReasons: ['Sao Tâm Nguyệt Hồ thuộc hung tú'],
      auspiciousReasons: ['Ngày Hoàng Đạo (Thanh Long)', 'Trực Trừ thuộc cát trực'],
    },
  ],
  topDays: [],
};
SAMPLE_REPORT.topDays = [SAMPLE_REPORT.days[0]!];

describe('TrachNhatTab (Chọn Ngày Tốt UI)', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    cleanup();
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('auto-fetches /api/trach-nhat, renders 12 Trực, 28 Tú, Hoàng Đạo, 6 Giờ Hoàng Đạo & digest without forbidden jargon', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => {
      return new Response(JSON.stringify(SAMPLE_REPORT), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const { container } = render(<TrachNhatTab profile={DEMO_PRESETS[0]!.profile} />);

    await waitFor(() => {
      expect(screen.getByTestId('trach-nhat-day-2026-06-01')).toBeTruthy();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/trach-nhat');
    expect(init.method).toBe('POST');

    const text = container.textContent ?? '';
    expect(text).toContain('Chọn Ngày Tốt Theo Bản Mệnh');
    expect(text).toContain('12 Trực');
    expect(text).toContain('28 Tú');
    expect(text).toContain('Ngày Hoàng Đạo (Thanh Long)');
    expect(text).toContain('Trực Trừ');
    expect(text).toContain('Sao Tâm Nguyệt Hồ');
    expect(text).toContain('6 Giờ Hoàng Đạo trong ngày');
    expect(text).toContain('Giờ Mùi');
    expect(text).toContain('Xung bản mệnh');
    expect(text).toContain('79/100 · Thuận Lợi');
    expect(screen.getByTestId('trach-nhat-digest').textContent).toContain('aaaaaaaaaaaaaaaa');
    expect(text.toLowerCase()).not.toContain('sha-256');
  });

  it('re-fetches with selected activity and rejects reversed date range client-side', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => {
      return new Response(JSON.stringify(SAMPLE_REPORT), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(<TrachNhatTab profile={DEMO_PRESETS[0]!.profile} />);

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Khai trương' }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    const secondBody = JSON.parse((fetchMock.mock.calls[1] as [string, RequestInit])[1].body as string) as {
      activity: string;
    };
    expect(secondBody.activity).toBe('khai-truong');

    // Reversed range triggers client validation alert without additional fetch
    fireEvent.change(screen.getByLabelText(/Từ ngày/i), { target: { value: '2026-06-20' } });
    fireEvent.change(screen.getByLabelText(/Đến ngày/i), { target: { value: '2026-06-10' } });
    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu');
    });
  });

  it('clears loading state immediately if a reversed range interrupts an in-flight request', async () => {
    let fetchCount = 0;
    const fetchMock = vi.fn().mockImplementation((_url: string, init?: RequestInit) => {
      fetchCount += 1;
      if (fetchCount === 1) {
        return new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        });
      }
      return Promise.resolve(
        new Response(JSON.stringify(SAMPLE_REPORT), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(<TrachNhatTab profile={DEMO_PRESETS[0]!.profile} />);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    fireEvent.change(screen.getByLabelText(/Từ ngày/i), { target: { value: '2026-06-20' } });
    fireEvent.change(screen.getByLabelText(/Đến ngày/i), { target: { value: '2026-06-10' } });

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu');
    });
    const submitBtn = screen.getByRole('button', { name: /Xem ngày tốt/i }) as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(false);
  });
});

describe('AgentsGuidePage Mobile A11y & Touch Targets (V2-M3b)', () => {
  afterEach(() => {
    cleanup();
  });

  it('marks all scrollable code/table regions keyboard-focusable with ARIA region labels, enforces 44px touch targets, and removes stale v0.2.2 badge', () => {
    const { container } = render(<AgentsGuidePage onBack={() => {}} />);

    const codeBlocks = Array.from(container.querySelectorAll('pre.vm-code-block'));
    expect(codeBlocks).toHaveLength(2);
    for (const block of codeBlocks) {
      expect(block.getAttribute('tabindex')).toBe('0');
      expect(block.getAttribute('role')).toBe('region');
      expect((block.getAttribute('aria-label') ?? '').trim().length).toBeGreaterThan(10);
    }

    const tableWrap = container.querySelector('div.vm-agents-table-wrap');
    expect(tableWrap).not.toBeNull();
    expect(tableWrap?.getAttribute('tabindex')).toBe('0');
    expect(tableWrap?.getAttribute('role')).toBe('region');
    expect((tableWrap?.getAttribute('aria-label') ?? '').trim().length).toBeGreaterThan(10);

    // All 12 interactive buttons & quicklinks must specify minHeight: 44px
    const interactiveBtns = Array.from(container.querySelectorAll('button, .vm-agents-quicklinks a'));
    expect(interactiveBtns).toHaveLength(12);
    for (const el of interactiveBtns) {
      expect((el as HTMLElement).style.minHeight).toBe('44px');
    }

    // No stale v0.2.2 tool scope badge
    const pageText = container.textContent ?? '';
    expect(pageText).toContain('Tứ Trụ Bát Tự');
    expect(pageText).not.toContain('Tứ Trụ v0.2.2');
  });
});

describe('Trạch Nhật Deep-Link Routing (?tab=chon-ngay & #hash&tab=chon-ngay)', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    cleanup();
    globalThis.fetch = originalFetch;
    window.history.replaceState(null, '', '/');
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('parses ?tab=chon-ngay, /?tab=chon-ngay#<hash>, /#<hash>&tab=chon-ngay, and preserves #hash&step=3&realm=chon-ngay', () => {
    const baseHash = new URL(
      serializeProfileToUrl(DEMO_PRESETS[0]!.profile, 3, { realm: 'tu-vi' }),
      'http://localhost/',
    ).hash;

    expect(parseTabOverrideFromUrl('?tab=chon-ngay', '')).toBe('chon-ngay');
    expect(parseTabOverrideFromUrl('?tab=chon-ngay', baseHash)).toBe('chon-ngay');
    expect(parseTabOverrideFromUrl('', `${baseHash}&tab=chon-ngay`)).toBe('chon-ngay');
    expect(parseTabOverrideFromUrl('', '')).toBeNull();

    const fromQueryPlusHash = parseProfileFromUrl(`/?tab=chon-ngay${baseHash}`);
    expect(fromQueryPlusHash?.realm).toBe('chon-ngay');
    expect(fromQueryPlusHash?.profile.year).toBe(DEMO_PRESETS[0]!.profile.year);

    const fromHashTab = parseProfileFromUrl(`${baseHash}&tab=chon-ngay`);
    expect(fromHashTab?.realm).toBe('chon-ngay');

    const fromHashRealm = parseProfileFromUrl(
      new URL(
        serializeProfileToUrl(DEMO_PRESETS[0]!.profile, 3, { realm: 'chon-ngay' }),
        'http://localhost/',
      ).hash,
    );
    expect(fromHashRealm?.realm).toBe('chon-ngay');
  });

  it('lands directly on Step 3 Chọn Ngày Tốt for /?tab=chon-ngay while keeping plain / on Step 1', async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => {
      if (String(url).includes('/api/trach-nhat')) {
        return new Response(JSON.stringify(SAMPLE_REPORT), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify({ ok: false }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    // 1. Plain / stays on Step 1 blank form
    window.history.replaceState(null, '', '/');
    const plainRender = render(<App />);
    expect(screen.getByText(/Lập Lá Số & Luận Giải Tử Vi Chuẩn Thiên Văn/i)).toBeTruthy();
    plainRender.unmount();

    // 2. /?tab=chon-ngay lands directly on Step 3 with Chọn Ngày Tốt selected & TrachNhatTab mounted
    window.history.replaceState(null, '', '/?tab=chon-ngay');
    render(<App />);
    const tnTab = screen.getByRole('tab', { name: /Chọn Ngày Tốt/i });
    expect(tnTab.getAttribute('aria-selected')).toBe('true');

    await waitFor(() => {
      expect(screen.getByTestId('trach-nhat-day-2026-06-01')).toBeTruthy();
    });
    expect(window.location.search).toBe('');
    expect(window.location.hash).toContain('realm=chon-ngay');
  });
});
