// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import {
  TRACH_NHAT_ACTIVITIES,
  TRACH_NHAT_RANGE_PRESETS,
  TrachNhatTab,
  formatViDisplayDate,
} from '../src/components/TrachNhatTab';
import { DEMO_PRESETS, createBlankBirthProfile } from '../src/lib/urlState';
import type { WebTrachNhatDayResult, WebTrachNhatReport } from '../src/types/viewModels';

function makeDay(
  date: string,
  score: number,
  tierVi: WebTrachNhatDayResult['tierVi'],
  canChiDay: string,
  trucName: string,
  tuName: string,
): WebTrachNhatDayResult {
  const dayNum = Number(date.slice(-2));
  return {
    date,
    epochDay: 20600 + dayNum,
    jdn: 2461188 + dayNum,
    lunarDate: {
      year: 2026,
      month: 4,
      day: 15 + dayNum,
      isLeapMonth: false,
      labelVi: `${String(15 + dayNum).padStart(2, '0')}/04/2026 ÂL`,
    },
    solarTermVi: 'Tiểu Mãn',
    canChiYear: 'Bính Ngọ',
    canChiMonth: 'Quý Tỵ',
    canChiDay,
    dayStemIndex: dayNum % 10,
    dayBranchIndex: dayNum % 12,
    baziMonthBranchIndex: 5,
    truc12: {
      index: 1,
      id: 'khai',
      nameVi: trucName,
      hanZi: '開',
      rating: 'CAT',
      isNguyetPha: false,
      summaryVi: 'Thuận khởi sự và mở rộng công việc.',
    },
    tu28: {
      index: 3,
      nameVi: tuName,
      hanZi: '房',
      fullNameVi: `${tuName} Nhật Thố`,
      elementVi: 'Nhật',
      quadrantVi: 'Đông Phương Thanh Long',
      rating: 'CAT',
      summaryVi: 'Cát tú hỗ trợ giao dịch, khởi công.',
    },
    hoangDaoDay: score >= 70,
    hoangDaoGodIndex: 0,
    hoangDaoGodVi: score >= 70 ? 'Thanh Long' : 'Bạch Hổ',
    hoangDaoHours: [
      {
        branchIndex: 0,
        branchVi: 'Tý',
        canChiVi: 'Nhâm Tý',
        timeRange: '23:00–01:00',
        godVi: 'Kim Quỹ',
        isPersonalClash: false,
      },
      {
        branchIndex: 4,
        branchVi: 'Thìn',
        canChiVi: 'Bính Thìn',
        timeRange: '07:00–09:00',
        godVi: 'Ngọc Đường',
        isPersonalClash: false,
      },
    ],
    taboos: [],
    score,
    tierVi,
    clashReasons: score < 60 ? ['Ngày Hắc Đạo cần thận trọng'] : [],
    auspiciousReasons: [`Trực ${trucName} cát lợi`, `Sao ${tuName} thuận hành sự`],
  };
}

const MULTI_DAY_LIST: WebTrachNhatDayResult[] = [
  makeDay('2026-06-01', 92, 'Đại Cát', 'Mậu Thân', 'Khai', 'Phòng'),
  makeDay('2026-06-02', 86, 'Đại Cát', 'Kỷ Dậu', 'Thành', 'Cơ'),
  makeDay('2026-06-03', 81, 'Thuận Lợi', 'Canh Tuất', 'Mãn', 'Đẩu'),
  makeDay('2026-06-04', 76, 'Thuận Lợi', 'Tân Hợi', 'Định', 'Bích'),
  makeDay('2026-06-05', 68, 'Trung Hòa', 'Nhâm Tý', 'Bình', 'Thất'),
  makeDay('2026-06-06', 44, 'Cần Lưu Tâm', 'Quý Sửu', 'Phá', 'Tâm'),
];

const MULTI_DAY_REPORT: WebTrachNhatReport = {
  sha256: 'b'.repeat(64),
  basis: 'SOLAR_TERM_MONTH',
  calendarMode: 'VN_HISTORICAL',
  location: 'Thành phố Hà Nội',
  startDate: '2026-06-01',
  endDate: '2026-06-14',
  activity: 'tong-quat',
  personalized: true,
  totalDaysEvaluated: 14,
  personalProfile: {
    natalYearCanChi: 'Mậu Thân',
    natalDayCanChi: 'Giáp Tý',
    dayMasterVi: 'Giáp (Mộc)',
    dungThanElementVi: 'Thủy',
    hyThanElementVi: 'Mộc',
    kyThanElementsVi: ['Kim'],
    menhBranchVi: 'Dần',
  },
  days: MULTI_DAY_LIST,
  topDays: MULTI_DAY_LIST.slice(0, 5),
};

describe('Gen2 TrachNhatTab Polish — 2-Row Editorial Toolbar, dd/mm/yyyy & Top 5 Above Fold', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    cleanup();
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('consolidates all filter controls into a calm 2-row toolbar with wrapping non-clipping activity tabs, 7/14/30/90 presets, and inline personal summary', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(MULTI_DAY_REPORT), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const { container } = render(<TrachNhatTab profile={DEMO_PRESETS[0]!.profile} />);

    await waitFor(() => {
      expect(screen.getByTestId('trach-nhat-top-section')).toBeTruthy();
    });

    // Strict 2-row toolbar structure
    const toolbar = screen.getByTestId('trach-nhat-toolbar');
    const row1 = within(toolbar).getByTestId('trach-nhat-toolbar-row-1');
    const row2 = within(toolbar).getByTestId('trach-nhat-toolbar-row-2');
    expect(toolbar.children).toHaveLength(2);
    expect(toolbar.children[0]).toBe(row1);
    expect(toolbar.children[1]).toBe(row2);

    // Row 1: Wrapping activity segmented bar (no horizontal scroll clipping mid-character)
    const activityBar = within(row1).getByTestId('trach-nhat-activity-bar');
    expect(activityBar.className).toContain('flex-wrap');
    expect(activityBar.className).toContain('gap-1.5');
    expect(activityBar.className).not.toContain('overflow-x-auto');
    const activityButtons = within(activityBar).getAllByRole('button');
    expect(activityButtons).toHaveLength(TRACH_NHAT_ACTIVITIES.length);
    for (const [idx, btn] of activityButtons.entries()) {
      expect(btn.textContent).toBe(TRACH_NHAT_ACTIVITIES[idx]!.label);
      expect(btn.className).toContain('min-h-[44px]');
      expect(btn.className).toContain('whitespace-nowrap');
    }

    // Row 1: Compact range presets (1 ngày + 7/14/30/90 ngày), also wrapping without overflow clipping
    const rangeGroup = within(row1).getByTestId('trach-nhat-range-presets');
    expect(rangeGroup.className).toContain('flex-wrap');
    expect(rangeGroup.className).not.toContain('overflow-x-auto');
    expect(within(rangeGroup).getByRole('button', { name: '1 ngày' })).toBeTruthy();
    for (const days of TRACH_NHAT_RANGE_PRESETS) {
      const presetBtn = within(rangeGroup).getByRole('button', { name: `${days} ngày` });
      expect(presetBtn).toBeTruthy();
      expect(presetBtn.className).toContain('min-h-[44px]');
    }
    // Default range is 14 days
    expect(screen.getByTestId('trach-nhat-preset-14').getAttribute('aria-pressed')).toBe('true');

    // Profile info is inline calm typography, NOT stacked bubble pills
    expect(container.querySelector('.vm-tn-profile-pills')).toBeNull();
    const profileSummary = screen.getByTestId('trach-nhat-profile-summary');
    expect(profileSummary.textContent).toContain('Mậu Thân');
    expect(profileSummary.textContent).toContain('Giáp Tý');
    expect(profileSummary.textContent).toContain('Thủy');
    expect(profileSummary.textContent).toContain('Mộc');
  });

  it('displays crisp Vietnamese dd/mm/yyyy date labels and updates them on range preset and manual input changes', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => {
      return new Response(JSON.stringify(MULTI_DAY_REPORT), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(<TrachNhatTab profile={DEMO_PRESETS[0]!.profile} />);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    const startDisplay = screen.getByTestId('trach-nhat-start-display');
    const endDisplay = screen.getByTestId('trach-nhat-end-display');
    expect(startDisplay.textContent).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
    expect(endDisplay.textContent).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);

    // Manually update start & end dates -> Vietnamese dd/mm/yyyy display syncs immediately
    fireEvent.change(screen.getByLabelText(/Từ ngày/i), { target: { value: '2026-06-01' } });
    fireEvent.change(screen.getByLabelText(/Đến ngày/i), { target: { value: '2026-06-14' } });
    expect(screen.getByTestId('trach-nhat-start-display').textContent).toBe('01/06/2026');
    expect(screen.getByTestId('trach-nhat-end-display').textContent).toBe('14/06/2026');

    // Click 90 ngày preset -> updates end date to 29/08/2026 (90 days inclusive) and fetches
    fireEvent.click(screen.getByTestId('trach-nhat-preset-90'));
    expect(screen.getByTestId('trach-nhat-end-display').textContent).toBe('29/08/2026');
    expect(screen.getByTestId('trach-nhat-preset-90').getAttribute('aria-pressed')).toBe('true');

    await waitFor(() => {
      const lastCall = fetchMock.mock.calls.at(-1) as [string, RequestInit];
      const payload = JSON.parse(lastCall[1].body as string) as { startDate: string; endDate: string };
      expect(payload.startDate).toBe('2026-06-01');
      expect(payload.endDate).toBe('2026-08-29');
    });

    // Switch to 1 ngày single mode -> shows single dd/mm/yyyy display and quick day buttons
    fireEvent.click(screen.getByTestId('trach-nhat-mode-single'));
    expect(screen.getByTestId('trach-nhat-single-display').textContent).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);
    expect(screen.getByRole('button', { name: 'Hôm nay' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ngày mai' })).toBeTruthy();

    // Helper fallback
    expect(formatViDisplayDate('2026-08-31')).toBe('31/08/2026');
    expect(formatViDisplayDate('')).toBe('dd/mm/yyyy');
  });

  it('surfaces Top 5 Ngày Cát Lợi Nhất immediately after the toolbar section and highlights/scrolls on click', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(MULTI_DAY_REPORT), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const scrollSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollSpy;

    const { container } = render(<TrachNhatTab profile={DEMO_PRESETS[0]!.profile} />);
    await waitFor(() => {
      expect(screen.getByTestId('trach-nhat-top-section')).toBeTruthy();
    });

    const sections = Array.from(container.querySelectorAll('section.vm-expert-card'));
    expect(sections.length).toBeGreaterThanOrEqual(3);
    // Top 5 section is immediately the 2nd section right after the compact toolbar section
    expect(sections[1]).toBe(screen.getByTestId('trach-nhat-top-section'));
    expect(sections[1]!.textContent).toContain('Top 5 Ngày Cát Lợi Nhất (14 ngày đã chấm)');

    const topCards = within(sections[1] as HTMLElement).getAllByRole('button');
    expect(topCards).toHaveLength(5);

    // Balanced zero-orphan Top 5 podium layout: Top 3 primary row (md:grid-cols-3) + 2 wide runner-up row (sm:grid-cols-2)
    const topGrid = within(sections[1] as HTMLElement).getByTestId('trach-nhat-top-grid');
    expect(topGrid.className).not.toContain('vm-tn-top-grid');
    const primaryRow = within(topGrid).getByTestId('trach-nhat-top-primary-row');
    const runnerUpRow = within(topGrid).getByTestId('trach-nhat-top-runnerup-row');
    expect(primaryRow.className).toContain('md:grid-cols-3');
    expect(runnerUpRow.className).toContain('sm:grid-cols-2');
    const primaryCards = within(primaryRow).getAllByRole('button');
    const runnerUpCards = within(runnerUpRow).getAllByRole('button');
    expect(primaryCards).toHaveLength(3);
    expect(runnerUpCards).toHaveLength(2);
    expect(primaryCards.map((c) => c.querySelector('.vm-tn-rank')?.textContent)).toEqual(['#1', '#2', '#3']);
    expect(runnerUpCards.map((c) => c.querySelector('.vm-tn-rank')?.textContent)).toEqual(['#4', '#5']);
    for (const card of topCards) {
      expect(card.className).toContain('min-w-0');
    }

    // Filter to auspicious-only first, then click the #5 (Trung Hòa) top card -> should auto-reset filter & highlight
    fireEvent.click(screen.getByTestId('trach-nhat-filter-auspicious'));
    expect(screen.queryByTestId('trach-nhat-day-2026-06-05')).toBeNull();

    const fifthCard = screen.getByTestId('trach-nhat-top-card-2026-06-05');
    fireEvent.click(fifthCard);
    expect(fifthCard.getAttribute('aria-pressed')).toBe('true');
    expect(fifthCard.className).toContain('is-selected');
    expect(screen.getByTestId('trach-nhat-day-2026-06-05').className).toContain('is-highlighted');
    expect(scrollSpy).toHaveBeenCalled();
  });

  it('supports inline personal-chart toggle for dated vs blank profiles without sparkles or backdrop-filter', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => {
      return new Response(JSON.stringify(MULTI_DAY_REPORT), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    // 1. Dated profile can toggle personal chart matching off and on
    const { container, unmount } = render(<TrachNhatTab profile={DEMO_PRESETS[0]!.profile} />);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    const personalToggle = screen.getByTestId('trach-nhat-personal-toggle') as HTMLInputElement;
    expect(personalToggle.checked).toBe(true);
    expect(personalToggle.disabled).toBe(false);

    fireEvent.click(personalToggle);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    const secondPayload = JSON.parse(
      (fetchMock.mock.calls[1] as [string, RequestInit])[1].body as string,
    ) as { birthInput?: unknown };
    expect(secondPayload.birthInput).toBeUndefined();

    // Zero sparkles emoji or lucide Sparkles in rendered DOM or source
    expect(container.textContent ?? '').not.toContain('✨');
    expect(container.innerHTML).not.toContain('lucide-sparkles');
    expect(container.innerHTML).not.toContain('backdrop-blur');

    const source = readFileSync(
      resolve(__dirname, '../src/components/TrachNhatTab.tsx'),
      'utf8',
    );
    expect(source).not.toContain('Sparkles');
    expect(source).not.toContain('✨');
    expect(source).not.toContain('backdrop-blur');
    expect(source).not.toContain('backdropFilter');

    unmount();

    // 2. Blank profile disables personal toggle cleanly
    const blankProfile = {
      ...createBlankBirthProfile(),
      hasBirthDate: false,
      hasBirthTime: false,
    };
    render(<TrachNhatTab profile={blankProfile} />);
    const disabledToggle = screen.getByTestId('trach-nhat-personal-toggle') as HTMLInputElement;
    expect(disabledToggle.disabled).toBe(true);
    expect(disabledToggle.checked).toBe(false);
  });

  it('uses balanced zero-orphan grids for smaller topDays counts (e.g., 3 or 4 days)', async () => {
    const fourDayReport: WebTrachNhatReport = {
      ...MULTI_DAY_REPORT,
      totalDaysEvaluated: 4,
      days: MULTI_DAY_LIST.slice(0, 4),
      topDays: MULTI_DAY_LIST.slice(0, 4),
    };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(fourDayReport), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    render(<TrachNhatTab profile={DEMO_PRESETS[0]!.profile} />);
    await waitFor(() => {
      expect(screen.getByTestId('trach-nhat-top-grid')).toBeTruthy();
    });

    const topGrid = screen.getByTestId('trach-nhat-top-grid');
    expect(topGrid.className).toContain('sm:grid-cols-2');
    expect(topGrid.className).not.toContain('vm-tn-top-grid');
    expect(within(topGrid).getAllByRole('button')).toHaveLength(4);
  });
});
