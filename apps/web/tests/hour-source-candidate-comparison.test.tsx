/** @vitest-environment jsdom */
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HourSourceCheck } from '../src/components/HourSourceCheck';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const loadFixture = (name: string) =>
  JSON.parse(readFileSync(resolve(process.cwd(), `tests/fixtures/candidate-time-1995-06-15-${name}.json`), 'utf8'));
const fixtures = {
  civil: {
    '02:00': loadFixture('civil-02'),
    '10:00': loadFixture('civil-10'),
    '23:30': loadFixture('civil-23-30'),
  },
  'true-solar': {
    '02:00': loadFixture('solar-02'),
    '10:00': loadFixture('solar-10'),
  },
} as const;

function confirmedProfile(patch: Partial<BirthProfileState> = {}): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    id: 'secret-profile-id',
    fullName: 'Nguyễn Văn A',
    currentLocation: 'Đà Nẵng',
    hasBirthDate: true,
    hasBirthTime: false,
    year: 1995, month: 6, day: 15,
    birthLocation: 'Hà Nội',
    calendarMode: 'VN_HISTORICAL',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'civil',
    activeSilo: 'nam-phai',
    targetYear: 2026,
    hospitalVerifiedHour: true,
    lockedShichenBranch: 3,
    hour: 23, minute: 45,
    hourCertaintyMode: 'UNKNOWN',
    birthTimeWindow: 'SANG',
    careerCategory: 'engineering_tech',
    ...patch,
  };
}

function mockTransport(mode: keyof typeof fixtures = 'civil') {
  const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
    if (url !== '/api/chart/bundle') throw new Error(`Unexpected URL ${url}`);
    const body = JSON.parse(String(init?.body ?? '{}'));
    const { hour, minute } = body.birthInput;
    const key = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    const fixture = (fixtures[mode] as Record<string, unknown>)[key];
    if (!fixture) {
      return new Response(JSON.stringify({ error: { code: 'NO_FIXTURE', message: 'Thiếu dữ liệu' } }), { status: 404 });
    }
    return new Response(JSON.stringify(fixture), { status: 200, headers: { 'Content-Type': 'application/json' } });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function openFamilyWithRange(from: string, to: string, profile = confirmedProfile()) {
  render(<HourSourceCheck profile={profile} onChange={vi.fn()} onRead={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng/i }));
  if (from) fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: from } });
  if (to) fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: to } });
}

describe('hour source check candidate comparison integration', () => {
  it('does not fetch until explicit click; sends two sanitized hypothetical requests and shows observed comparison', async () => {
    const update = vi.fn();
    const read = vi.fn();
    const fetchMock = mockTransport('civil');
    vi.spyOn(Date, 'now').mockReturnValue(1760000000123);
    render(<HourSourceCheck profile={confirmedProfile()} onChange={update} onRead={read} />);
    fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng/i }));
    fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '02:00' } });
    fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '10:00' } });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.queryByTestId('candidate-comparison-result')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'So sánh hai mốc' }));
    const result = await screen.findByTestId('candidate-comparison-result');

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const calls = fetchMock.mock.calls.map(([url, init]) => ({
      url,
      init,
      body: JSON.parse(String((init as RequestInit).body)),
    }));
    expect(calls.every(c => c.url === '/api/chart/bundle' && (c.init as RequestInit).method === 'POST')).toBe(true);
    expect(Object.keys(calls[0]!.body).sort()).toEqual(['birthInput', 'inquiryNowMs']);
    expect(calls[0]!.body.inquiryNowMs).toBe(1760000000123);
    expect(calls[1]!.body.inquiryNowMs).toBe(1760000000123);

    const inputs = calls.map(c => c.body.birthInput);
    for (const input of inputs) {
      expect(input).not.toHaveProperty('id');
      expect(input.name).toBe('');
      expect(input.currentLocation).toBe('');
      expect(input.lockedShichenBranch).toBeNull();
      expect(input.hospitalVerifiedHour).toBe(false);
      expect(input.birthTimeMode).toBe('EXACT_TIME');
      expect(input).toMatchObject({
        gender: 'male', year: 1995, month: 6, day: 15,
        birthLocation: 'Hà Nội', calendarMode: 'VN_HISTORICAL', leapMonthPolicy: 'keep',
        lateZiPolicy: 'next-day', timeMode: 'civil', activeSilo: 'nam-phai',
        targetYear: 2026, twinPosition: 'SANG', careerCategory: 'engineering_tech',
      });
    }
    expect(inputs.map(i => [i.hour, i.minute])).toEqual(expect.arrayContaining([[2, 0], [10, 0]]));
    expect(inputs).toHaveLength(2);
    const [{ hour: _h1, minute: _m1, ...otherA }, { hour: _h2, minute: _m2, ...otherB }] = inputs;
    expect(otherA).toEqual(otherB);
    const validationModule = new URL('../../../api/_lib/validation.ts', import.meta.url).pathname;
    const { validateChartBundleBody } = await import(/* @vite-ignore */ validationModule);
    for (const call of calls) {
      const checked = validateChartBundleBody(call.body);
      expect(checked.ok).toBe(true);
    }
    expect(update).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();

    const text = result.textContent ?? '';
    expect(text).toMatch(/hai mẫu.*hai đầu khoảng/i);
    expect(text).toMatch(/không đại diện.*toàn bộ khoảng/i);
    expect(text).toMatch(/không chứng minh giờ sinh thật/i);
    expect(text).toMatch(/không kết luận mốc nào đúng/i);
    expect(text).toMatch(/chỉ xét chứng cứ nguồn/i);
    expect(text).toMatch(/không phải kết luận toàn bộ cung/i);
    const quanLoc = screen.getByTestId('candidate-row-quan-loc').textContent ?? '';
    expect(quanLoc).toMatch(/Quan Lộc/);
    expect(quanLoc).toMatch(/8\.22/);
    expect(quanLoc).toMatch(/Cung Quan Lộc tại chi Tỵ.*Thiên Mã|Thiên Mã.*tại.*Tỵ/i);
    expect(quanLoc).toMatch(/công việc có tính di chuyển/);
    expect(quanLoc).toMatch(/không ấn định giới hạn nghề nghiệp|không chọn nghề thay bạn/i);
    expect(quanLoc).toMatch(/Tân Biên, phần II mục 8\.22/);
    expect(quanLoc).toMatch(/Thiếu dữ liệu/);
    expect(quanLoc).toMatch(/A \(.*cung Dậu\) không có quy tắc nguồn khớp/i);
    const phuThe = screen.getByTestId('candidate-row-phu-the').textContent ?? '';
    expect(phuThe).toMatch(/Phu Thê/);
    expect(phuThe).toMatch(/14\.3/);
    expect(phuThe).toMatch(/chậm kết hôn/);
    expect(phuThe).toMatch(/14\.25/);
    expect(phuThe).toMatch(/xích mích trong gia đình/);
    expect(phuThe).toMatch(/Khác nhau/);
    const bazi = screen.getByTestId('candidate-row-bazi').textContent ?? '';
    expect(bazi).toMatch(/Đinh Sửu/);
    expect(bazi).toMatch(/Tân Sửu/);
    expect(bazi).toMatch(/Ất Tỵ/);
    expect(screen.queryByText(/xếp hạng|khả năng cao nhất/i)).toBeNull();

    fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '04:00' } });
    expect(screen.queryByTestId('candidate-comparison-result')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(update).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();
  });

  it('shows the compare button only for a confirmed date and valid distinct same-day endpoints', () => {
    mockTransport('civil');
    render(<HourSourceCheck profile={createBlankBirthProfile()} onChange={vi.fn()} onRead={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng/i }));
    fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '02:00' } });
    fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '10:00' } });
    expect(screen.queryByRole('button', { name: 'So sánh hai mốc' })).toBeNull();
    cleanup();

    openFamilyWithRange('08:10', '06:30');
    expect(screen.queryByRole('button', { name: 'So sánh hai mốc' })).toBeNull();
    expect(screen.getByRole('alert').textContent).toMatch(/không hợp lệ.*cùng ngày/i);
    expect(screen.queryByTestId('family-range-result')).toBeNull();
    cleanup();

    openFamilyWithRange('06:30', '06:30');
    expect(screen.queryByRole('button', { name: 'So sánh hai mốc' })).toBeNull();
    expect(screen.getByRole('alert').textContent).toMatch(/hai mốc.*khác nhau/i);
    cleanup();

    openFamilyWithRange('02:00', '10:00');
    expect(screen.getByRole('button', { name: 'So sánh hai mốc' })).toBeTruthy();
  });

  it('shows only error, retry and date-only fallback when transport fails or comparison data is missing', async () => {
    const update = vi.fn();
    const read = vi.fn();
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (url !== '/api/chart/bundle') throw new Error(`Unexpected URL ${url}`);
      const body = JSON.parse(String(init?.body ?? '{}'));
      if (body.birthInput.hour === 2) return new Response(JSON.stringify(fixtures.civil['02:00']), { status: 200 });
      return new Response(JSON.stringify({ error: { code: 'SERVER', message: 'Lỗi máy chủ' } }), { status: 500 });
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<HourSourceCheck profile={confirmedProfile()} onChange={update} onRead={read} />);
    fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng/i }));
    fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '02:00' } });
    fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '10:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'So sánh hai mốc' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toMatch(/không thể so sánh/i);
    expect(screen.queryByTestId('candidate-comparison-result')).toBeNull();
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /Đọc theo ngày sinh/i })).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(update).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();
    cleanup();

    const missing = structuredClone(fixtures.civil['02:00']);
    missing.effectiveShichenBranch = null;
    const missingFetch = vi.fn(async () => new Response(JSON.stringify(missing), { status: 200 }));
    vi.stubGlobal('fetch', missingFetch);
    openFamilyWithRange('02:00', '10:00');
    fireEvent.click(screen.getByRole('button', { name: 'So sánh hai mốc' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/không thể so sánh/i);
    expect(screen.queryByTestId('candidate-comparison-result')).toBeNull();
    cleanup();

    const uncertain = structuredClone(fixtures.civil['02:00']);
    uncertain.temporal.uncertainty.isBoundaryAmbiguous = true;
    const uncertainFetch = vi.fn(async () => new Response(JSON.stringify(uncertain), { status: 200 }));
    vi.stubGlobal('fetch', uncertainFetch);
    openFamilyWithRange('02:00', '10:00');
    fireEvent.click(screen.getByRole('button', { name: 'So sánh hai mốc' }));
    expect((await screen.findByRole('alert')).textContent).toMatch(/không thể so sánh/i);
    expect(screen.queryByTestId('candidate-comparison-result')).toBeNull();
  });

  it('starts both requests in parallel via Promise.all, disables compare while loading, and renders result once both resolve', async () => {
    const update = vi.fn();
    const read = vi.fn();
    const signals: AbortSignal[] = [];
    const resolvers: Array<(response: Response) => void> = [];
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (url !== '/api/chart/bundle') throw new Error(`Unexpected URL ${url}`);
      const signal = init?.signal;
      if (signal) signals.push(signal);
      return new Promise<Response>((resolve) => { resolvers.push(resolve); });
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<HourSourceCheck profile={confirmedProfile()} onChange={update} onRead={read} />);
    fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng/i }));
    fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '02:00' } });
    fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '10:00' } });
    const compareButton = screen.getByRole('button', { name: 'So sánh hai mốc' }) as HTMLButtonElement;
    fireEvent.click(compareButton);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(compareButton.disabled).toBe(true);
    expect(signals).toHaveLength(2);
    expect(signals[0]!.aborted).toBe(false);
    expect(signals[1]!.aborted).toBe(false);
    expect(resolvers).toHaveLength(2);

    await act(async () => {
      resolvers[0]!(new Response(JSON.stringify(fixtures.civil['02:00']), { status: 200 }));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.queryByTestId('candidate-comparison-result')).toBeNull();
    expect(compareButton.disabled).toBe(true);

    await act(async () => {
      resolvers[1]!(new Response(JSON.stringify(fixtures.civil['10:00']), { status: 200 }));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(await screen.findByTestId('candidate-comparison-result')).toBeTruthy();
    expect(compareButton.disabled).toBe(false);
    expect(update).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();
  });

  it('aborts both parallel in-flight requests and discards stale responses on input change', async () => {
    const update = vi.fn();
    const read = vi.fn();
    const signals: AbortSignal[] = [];
    const resolvers: Array<(response: Response) => void> = [];
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (url !== '/api/chart/bundle') throw new Error(`Unexpected URL ${url}`);
      const signal = init?.signal;
      if (signal) signals.push(signal);
      return new Promise<Response>((resolve) => { resolvers.push(resolve); });
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<HourSourceCheck profile={confirmedProfile()} onChange={update} onRead={read} />);
    fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng/i }));
    fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '02:00' } });
    fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '10:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'So sánh hai mốc' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(resolvers).toHaveLength(2);

    fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '08:00' } });
    await waitFor(() => expect(signals.every((s) => s.aborted)).toBe(true));
    await act(async () => {
      resolvers[0]!(new Response(JSON.stringify(fixtures.civil['02:00']), { status: 200 }));
      resolvers[1]!(new Response(JSON.stringify(fixtures.civil['10:00']), { status: 200 }));
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(screen.queryByTestId('candidate-comparison-result')).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(update).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();
  });

  it('labels engine true-solar branches and keeps only one civil-guide notice', async () => {
    const update = vi.fn();
    const read = vi.fn();
    mockTransport('true-solar');
    render(<HourSourceCheck profile={confirmedProfile({ timeMode: 'true-solar' })} onChange={update} onRead={read} />);
    fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng/i }));
    expect(screen.getAllByText(/chỉ là hướng dẫn.*giờ đồng hồ/i)).toHaveLength(1);
    fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '02:00' } });
    fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '10:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'So sánh hai mốc' }));
    const result = await screen.findByTestId('candidate-comparison-result');
    const text = result.textContent ?? '';
    expect(text).toMatch(/giờ Mặt Trời thật/i);
    expect(text).toMatch(/Sửu/);
    expect(text).toMatch(/Tỵ/);
    expect(text).not.toMatch(/chỉ là hướng dẫn.*giờ đồng hồ|civil guide/i);
    expect(screen.getAllByText(/chỉ là hướng dẫn.*giờ đồng hồ/i)).toHaveLength(1);
    expect(update).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();
  });

  it('labels late Tý from the engine convention and shows the day-pillar warning', async () => {
    const update = vi.fn();
    const read = vi.fn();
    mockTransport('civil');
    render(<HourSourceCheck profile={confirmedProfile({ lateZiPolicy: 'next-day' })} onChange={update} onRead={read} />);
    fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng/i }));
    fireEvent.change(screen.getByLabelText('Từ giờ'), { target: { value: '02:00' } });
    fireEvent.change(screen.getByLabelText('Đến giờ'), { target: { value: '23:30' } });
    fireEvent.click(screen.getByRole('button', { name: 'So sánh hai mốc' }));
    const result = await screen.findByTestId('candidate-comparison-result');
    const text = result.textContent ?? '';
    expect(text).toMatch(/Tý muộn/);
    expect(text).toMatch(/tính sang ngày tiếp theo/i);
    expect(text).toMatch(/trụ ngày khác nhau/i);
    expect(text).toMatch(/Đinh Sửu/);
    expect(text).toMatch(/Mậu Dần/);
    expect(update).not.toHaveBeenCalled();
    expect(read).not.toHaveBeenCalled();
  });
});
