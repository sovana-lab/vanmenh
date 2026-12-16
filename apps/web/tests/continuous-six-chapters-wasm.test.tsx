/** @vitest-environment jsdom */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { createBlankBirthProfile } from '../src/lib/urlState';
import type { WebFullBundle } from '../src/types/viewModels';

let computeServerChartBundle: any;
beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  await (await import(/* @vite-ignore */ dataModule)).ensureServerDataReady();
});

function chart(year: number, month: number, day: number, hour: number): WebFullBundle {
  const birthInput = { id: 'synthetic', fullName: '', gender: 'male' as const, year, month, day, hour, minute: 0,
    birthLocation: 'Hà Nội', currentLocation: '', calendarMode: 'VN_UTC7' as const, leapMonthPolicy: 'keep' as const,
    lateZiPolicy: 'next-day' as const, timeMode: 'civil' as const, activeSilo: 'nam-phai' as const, targetYear: 2026,
    hourCertaintyMode: 'EXACT_TIME' as const, birthTimeWindow: 'SANG' as const, hospitalVerifiedHour: true,
    lockedShichenBranch: null, careerCategory: 'engineering_tech' as const };
  const result = computeServerChartBundle({ birthInput, customCoinLines: null, inquiryNowMs: Date.UTC(2026, 0, 1), rectAnswers: [], rectStatus: null });
  if (!result.ok) throw new Error(result.message);
  return result.bundle as WebFullBundle;
}

function show(bundle: WebFullBundle) {
  render(createElement(PlainReadingView, {
    profile: { ...createBlankBirthProfile(), hasBirthDate: true, hasBirthTime: true },
    bundle, isInvariantBundle: false, feedbackChartContext: null,
    onOpenBoard: vi.fn(), onOpenBaziLiuyao: vi.fn(), onOpenRectification: vi.fn(),
  }));
}

describe('continuous six-chapter default reading from synthetic WASM charts', () => {
  afterEach(cleanup);

  it('renders six ordered chapters with grounded rules and explicit abstentions', () => {
    const bundle = chart(1995, 3, 15, 12);
    show(bundle);
    const headings = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
    expect(headings).toEqual(['Bản thân', 'Nghề', 'Tài–Điền', 'Tình cảm', 'Sức khỏe/Tật Ách', 'Theo năm']);
    expect(screen.queryByText('Đọc theo chủ đề')).toBeNull();
    expect(screen.queryByText(/Bạn muốn dành khoảng thời gian nào/)).toBeNull();
    expect(screen.queryByText(/Chọn một việc có thể để sang hôm sau/)).toBeNull();

    // Phúc Đức at Hợi has solo Cự Môn (Đắc) -> II.6.1.10 grounds Bản thân alongside II.16.1/II.22 birth context
    const banThan = screen.getByTestId('continuous-chapter-ban-than');
    expect(within(banThan).getByTestId('self-focus-source-6.1.10').textContent).toContain('Cự Môn');
    expect(within(banThan).getByTestId('self-focus-source-6.1.10').textContent).toContain('6.1.10');
    expect(within(banThan).getByTestId('ban-than-tan-bien-birth-context')).toBeTruthy();

    const career = screen.getByTestId('continuous-chapter-nghe');
    expect(within(career).getByTestId('career-relationship-source-8.12').textContent).toContain('y dược');
    expect(within(career).getByTestId('career-relationship-source-8.12').textContent).toContain('Tân Biên');
    expect(within(career).getByTestId('career-source-comparison').textContent).toMatch(/chưa đủ để luận nghề/i);
    expect(career.textContent).toContain('Bát Tự');

    const wealth = screen.getByTestId('continuous-chapter-tai-dien');
    expect(within(wealth).getByTestId('wealth-source-12.24').textContent).toContain('phương xa');
    expect(within(wealth).getByTestId('wealth-source-12.24').textContent).toContain('12.24');
    expect(screen.getByTestId('continuous-chapter-tinh-cam').textContent).toMatch(/Chưa có quy tắc nguồn đã rà/i);

    const health = screen.getByTestId('continuous-chapter-suc-khoe');
    const healthPalace = bundle.activeSheet.palacesByBranch.find((palace) => palace.palaceName === 'Tật Ách')!;
    expect(health.textContent).toMatch(new RegExp(`Tật Ách.*${healthPalace.branchVi}`));
    expect(health.textContent).toMatch(/không dùng để chẩn đoán|không phải chẩn đoán/i);
    expect(health.textContent).not.toMatch(/bệnh tim|ung thư|điều trị|nên ăn|nên tránh/i);
    expect(screen.getByTestId('annual-scope-reading')).toBeTruthy();
    cleanup();

    // Blocking Phúc Đức with Tuần Trung restores explicit Bản thân abstention on 1995-03-15 12:00
    const blockedPhuc = structuredClone(bundle);
    blockedPhuc.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Phúc Đức')!.tuanTrung = true;
    show(blockedPhuc);
    expect(screen.getByTestId('continuous-chapter-ban-than').textContent).toMatch(/Chưa có quy tắc nguồn đã rà/i);
    cleanup();
  });

  it('puts Bát Tự observations beside the matching Tử Vi topic and leaves unsupported chapters as abstentions', () => {
    const bundle = chart(1995, 6, 15, 2);
    show(bundle);
    const relationship = screen.getByTestId('continuous-chapter-tinh-cam');
    expect(within(relationship).getByTestId('career-relationship-source-14.3').textContent).toContain('chậm kết hôn');
    expect(within(relationship).getByTestId('relationship-source-comparison').textContent).toContain('chi ngày Sửu');
    expect(within(relationship).getByTestId('relationship-source-comparison').textContent).toContain('chưa đủ');
    expect(relationship.textContent).toContain('Bát Tự');

    const selfSection = screen.getByTestId('continuous-chapter-ban-than');
    expect(within(selfSection).getByTestId('self-focus-source-4.2.5').textContent).toContain('Thái Dương');
    expect(screen.getByTestId('continuous-chapter-nghe').textContent).toMatch(/Chưa có quy tắc nguồn đã rà/i);
    const wealthSection = screen.getByTestId('continuous-chapter-tai-dien');
    expect(within(wealthSection).getByTestId('wealth-source-12.12').textContent).toContain('Thiên Lương');
    expect(screen.queryByTestId('wealth-source-12.24')).toBeNull();
    expect(screen.queryByTestId('career-source-comparison')).toBeNull();
    cleanup();

    // Blocking Mệnh & Tài Bạch with Tuần Trung: Mệnh has resident Thiên Mã so II.19.3.8 (Mã Lạc Không Vong) fires while Tài–Điền abstains
    const blocked = structuredClone(bundle);
    blocked.activeSheet.palacesByBranch.find((p) => p.isMenh)!.tuanTrung = true;
    blocked.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Tài Bạch')!.tuanTrung = true;
    show(blocked);
    const selfBlocked1938 = within(screen.getByTestId('continuous-chapter-ban-than')).getByTestId('self-focus-source-19.3.8').textContent ?? '';
    expect(selfBlocked1938).toContain('Thiên Mã');
    expect(selfBlocked1938).toContain('19.3.8');
    expect(screen.getByTestId('continuous-chapter-tai-dien').textContent).toMatch(/Chưa có quy tắc nguồn đã rà/i);
    cleanup();

    // Removing Thiên Mã from Tuần-blocked Mệnh restores explicit abstentions on BOTH Bản thân & Tài–Điền
    const blockedNoMa = structuredClone(blocked);
    const menhNoMa = blockedNoMa.activeSheet.palacesByBranch.find((p) => p.isMenh)!;
    menhNoMa.minorStars = menhNoMa.minorStars.filter((s) => s.name !== 'Thiên Mã');
    show(blockedNoMa);
    expect(screen.getByTestId('continuous-chapter-ban-than').textContent).toMatch(/Chưa có quy tắc nguồn đã rà/i);
    expect(screen.getByTestId('continuous-chapter-tai-dien').textContent).toMatch(/Chưa có quy tắc nguồn đã rà/i);
    cleanup();
  });

  it('keeps the sixth Theo năm heading with an explicit abstention when annual data is absent', () => {
    const bundle = chart(1995, 3, 15, 12);
    delete bundle.activeSheet.luuNienSummary;
    show(bundle);
    const headings = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent);
    expect(headings).toEqual(['Bản thân', 'Nghề', 'Tài–Điền', 'Tình cảm', 'Sức khỏe/Tật Ách', 'Theo năm']);
    const annual = screen.getByTestId('continuous-chapter-theo-nam');
    expect(annual.textContent).toMatch(/Chưa có quy tắc nguồn hoặc dữ liệu lưu niên/i);
    expect(within(annual).getByTestId('chapter-abstention-theo-nam')).toBeTruthy();
    expect(within(annual).queryByTestId('annual-scope-reading')).toBeNull();
    cleanup();
  });
});
