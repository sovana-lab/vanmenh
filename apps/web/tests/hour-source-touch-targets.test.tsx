/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HopBanModal } from '../src/components/HopBanModal';
import { HourSourceCheck } from '../src/components/HourSourceCheck';
import { MethodologyPage } from '../src/components/MethodologyPage';
import * as apiClient from '../src/lib/apiClient';
import { createBlankBirthProfile, DEMO_PRESETS } from '../src/lib/urlState';
import type { WebHopBanReport } from '../src/types/viewModels';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function parsePx(val: string | undefined): number | null {
  if (!val) return null;
  const m = /^(\d+(?:\.\d+)?)px$/i.exec(val.trim());
  return m ? Number(m[1]) : null;
}

function maxTwPx(cls: string, prefix: 'h' | 'min-h' | 'w' | 'min-w'): number | null {
  let best: number | null = null;
  const re = new RegExp(`(?:^|\\s)${prefix}-(?:\\[(\\d+(?:\\.\\d+)?)px\\]|(\\d+))(?=\\s|$)`, 'g');
  for (const m of cls.matchAll(re)) {
    const px = m[1] ? Number(m[1]) : Number(m[2]) * 4;
    if (best === null || px > best) best = px;
  }
  return best;
}

function minTwCapPx(cls: string, prefix: 'max-h' | 'max-w' | 'h' | 'w'): number | null {
  let cap: number | null = null;
  const re = new RegExp(`(?:^|\\s)${prefix}-(?:\\[(\\d+(?:\\.\\d+)?)px\\]|(\\d+))(?=\\s|$)`, 'g');
  for (const m of cls.matchAll(re)) {
    const px = m[1] ? Number(m[1]) : Number(m[2]) * 4;
    if (cap === null || px < cap) cap = px;
  }
  return cap;
}

// Note: JSDOM does not compute real CSS layout; true computed bounding boxes belong in browser/E2E tests.
// Here we verify BOTH minimum height (>=44px) and width constraints (>=44px, rejecting narrow controls).
function hasMin44TouchTarget(el: Element): boolean {
  const cls = el.getAttribute('class') ?? '';
  const style = (el as HTMLElement).style;

  // 1. Height check
  const styleMinH = parsePx(style?.minHeight);
  const styleH = parsePx(style?.height);
  const styleMaxH = parsePx(style?.maxHeight);
  const twMinH = maxTwPx(cls, 'min-h');
  const twH = maxTwPx(cls, 'h');
  const twMaxH = minTwCapPx(cls, 'max-h');
  if (styleMaxH !== null && styleMaxH < 44) return false;
  if (twMaxH !== null && twMaxH < 44) return false;
  if (styleH !== null && styleH < 44 && (styleMinH === null || styleMinH < 44)) return false;
  const hasMinHeight =
    (styleMinH !== null && styleMinH >= 44) ||
    (styleH !== null && styleH >= 44) ||
    (twMinH !== null && twMinH >= 44) ||
    (twH !== null && twH >= 44);
  if (!hasMinHeight) return false;

  // 2. Width check: reject any explicit narrow width/maxWidth (<44px)
  const styleMinW = parsePx(style?.minWidth);
  const styleW = parsePx(style?.width);
  const styleMaxW = parsePx(style?.maxWidth);
  const twMinW = maxTwPx(cls, 'min-w');
  const twW = maxTwPx(cls, 'w');
  const twCapW = minTwCapPx(cls, 'w');
  const twMaxW = minTwCapPx(cls, 'max-w');

  if (styleMaxW !== null && styleMaxW < 44) return false;
  if (twMaxW !== null && twMaxW < 44) return false;
  const effectiveMinW = styleMinW !== null ? styleMinW : (twMinW ?? 0);
  if (styleW !== null && styleW < 44 && effectiveMinW < 44) return false;
  if (twCapW !== null && twCapW < 44 && effectiveMinW < 44) return false;

  const hasExplicitWidth =
    effectiveMinW >= 44 ||
    (styleW !== null && styleW >= 44) ||
    (twW !== null && twW >= 44) ||
    /(?:^|\s)w-full(?:\s|$)/.test(cls);

  if (hasExplicitWidth) return true;

  // Text-labeled buttons and selects derive horizontal touch width from their visible label text
  // (inputs and icon-only buttons must declare an explicit >=44px width/min-width).
  const tag = el.tagName.toLowerCase();
  if (tag === 'button') {
    const labelLen = (el.textContent ?? '').trim().length;
    return labelLen >= 4;
  }
  if (tag === 'select') {
    const opts = Array.from(el.querySelectorAll('option'));
    return opts.some((o) => (o.textContent ?? '').trim().length >= 4);
  }
  return false;
}

function assertAllInteractiveControls44(container: HTMLElement): void {
  const controls = Array.from(container.querySelectorAll('button, input, select'));
  expect(controls.length).toBeGreaterThan(0);
  for (const el of controls) {
    expect(
      hasMin44TouchTarget(el),
      `Expected >=44px touch target on <${el.tagName.toLowerCase()}> (${el.getAttribute('aria-label') || el.textContent?.trim() || 'unnamed'}), class="${el.getAttribute('class') ?? ''}"`,
    ).toBe(true);
  }
}

describe('Mobile UI fixes: HourSourceCheck touch targets, MethodologyPage copy, HopBanModal UX', () => {
  it('enforces min-h-[44px] on every visible button, input, and select in HourSourceCheck (record + 23h lateZi + family views) and uses clean Vietnamese copy', () => {
    const profile = {
      ...createBlankBirthProfile(),
      hasBirthDate: true,
      year: 1995,
      month: 6,
      day: 15,
      timeMode: 'true-solar' as const,
    };
    const { container } = render(
      <HourSourceCheck profile={profile} onChange={vi.fn()} onRead={vi.fn()} />,
    );

    // Initial landing buttons
    assertAllInteractiveControls44(container);

    // Record view + hour=23 so Quy ước giờ Tý muộn <select> renders
    fireEvent.click(screen.getByRole('button', { name: /Giờ ghi trong hồ sơ/i }));
    const hourInput = screen.getByLabelText('Giờ');
    const minuteInput = screen.getByLabelText('Phút');
    expect(hasMin44TouchTarget(hourInput)).toBe(true);
    expect(hasMin44TouchTarget(minuteInput)).toBe(true);
    expect(hourInput.closest('div')?.className ?? '').toMatch(/\bflex-wrap\b/);

    fireEvent.change(hourInput, { target: { value: '23' } });
    const lateZiSelect = screen.getByLabelText('Quy ước giờ Tý muộn');
    expect(hasMin44TouchTarget(lateZiSelect)).toBe(true);

    // Trigger validation error and check alert styling
    fireEvent.click(screen.getByRole('button', { name: /Dùng giờ đã nhập/i }));
    const alert = screen.getByRole('alert');
    expect(alert.className).toMatch(/vm-callout/);
    assertAllInteractiveControls44(container);

    // Family range view + true-solar Vietnamese notice (zero English "civil guide")
    fireEvent.click(screen.getByRole('button', { name: /Người nhà nhớ khoảng giờ/i }));
    const fromInput = screen.getByLabelText('Từ giờ');
    const toInput = screen.getByLabelText('Đến giờ');
    expect(hasMin44TouchTarget(fromInput)).toBe(true);
    expect(hasMin44TouchTarget(toInput)).toBe(true);
    expect(container.textContent ?? '').not.toMatch(/civil guide/i);
    expect(container.textContent ?? '').toMatch(/chỉ là hướng dẫn.*giờ đồng hồ/i);

    fireEvent.change(fromInput, { target: { value: '06:30' } });
    fireEvent.change(toInput, { target: { value: '08:30' } });
    assertAllInteractiveControls44(container);

    // [20] Negative narrow-control checks: min-height: 44px with width < 44px MUST fail
    const narrowStyleBtn = document.createElement('button');
    narrowStyleBtn.textContent = 'Giờ ghi trong hồ sơ';
    narrowStyleBtn.style.minHeight = '44px';
    narrowStyleBtn.style.width = '1px';
    expect(hasMin44TouchTarget(narrowStyleBtn)).toBe(false);

    const narrowClassBtn = document.createElement('button');
    narrowClassBtn.textContent = 'Giờ ghi trong hồ sơ';
    narrowClassBtn.className = 'min-h-[44px] w-[12px]';
    expect(hasMin44TouchTarget(narrowClassBtn)).toBe(false);

    const narrowInput = document.createElement('input');
    narrowInput.className = 'min-h-[44px]';
    expect(hasMin44TouchTarget(narrowInput)).toBe(false);
  });

  it('fixes the duplicated copy typo in MethodologyPage subtitle', () => {
    const { container } = render(<MethodologyPage />);
    const text = container.textContent ?? '';
    expect(text).toContain('và cách xử lý khi nguồn giờ sinh chưa rõ.');
    expect(text).not.toContain('thuật toán cách xử lý');
  });

  it('uses short non-clipping Năm DL placeholder in HopBanModal and scrolls alert or report into view on submit', async () => {
    const scrollSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollSpy;

    const personA = {
      ...DEMO_PRESETS[0]!.profile,
      hasBirthDate: true,
      hasBirthTime: true,
      hourOrigin: 'entered' as const,
      lockedShichenBranch: null,
      hospitalVerifiedHour: false,
    };

    // 1. Short placeholder + empty Person B validation alert scrolls into view
    const { unmount } = render(
      <HopBanModal isOpen currentProfile={personA} onClose={vi.fn()} />,
    );
    const yearA = document.getElementById('hopban-a-year') as HTMLInputElement;
    const yearB = document.getElementById('hopban-b-year') as HTMLInputElement;
    expect(yearA.placeholder).not.toContain('1900');
    expect(yearA.placeholder.length).toBeLessThanOrEqual(8);
    expect(yearB.placeholder).toBe(yearA.placeholder);

    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    expect(screen.getByRole('alert')).toBeTruthy();
    await waitFor(() => expect(scrollSpy).toHaveBeenCalledTimes(1));

    // Clicking submit again with same validation error still scrolls alert into view
    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    await waitFor(() => expect(scrollSpy).toHaveBeenCalledTimes(2));
    unmount();

    // 2. Valid submit scrolls generated hopban-report-view into view
    scrollSpy.mockClear();
    const mockEval = {
      mode: 'HON_NHAN' as const,
      modeLabelVi: 'Hợp Hôn & Gia Đạo',
      totalScore: 78,
      starRating: 4 as const,
      ratingLabelVi: 'Khá hòa hợp',
      bondType: 'SONG_LOC_GIAO_DUYEN' as const,
      bondTypeLabelVi: 'Tương trợ',
      headlineVi: 'Tổng quan đối chiếu hai lá số.',
      pillars: [],
      strengthsVi: [],
      frictionPointsVi: [],
      actionableAdviceVi: [],
      bestTimingHintVi: '2026',
    };
    const fakeReport: WebHopBanReport = {
      schemaVersion: '1.0.0',
      silo: 'nam-phai',
      targetYear: 2026,
      personA: {
        label: 'A',
        gender: 'male',
        lunarYearCanChiVi: 'Giáp Tuất',
        cucNameVi: 'Hỏa lục cục',
        napAmVi: 'Sơn Đầu Hỏa',
        archetypeId: 'TU_PHU_VU_TUONG',
        archetypeLabelVi: 'Tử Phủ Vũ Tướng',
        menhBranchVi: 'Tý',
        menhMajorStars: ['Tử Vi'],
        phuTheMajorStars: ['Thất Sát'],
        phucDucMajorStars: ['Vũ Khúc'],
        quanLocMajorStars: ['Liêm Trinh'],
        taiBachMajorStars: ['Vũ Khúc'],
        phuMauMajorStars: ['Thái Dương'],
        tuTucMajorStars: ['Thiên Cơ'],
        dayMasterVi: 'Giáp',
        dayMasterElementVi: 'Mộc',
        dungThanElementVi: 'Hỏa',
        hyThanElementVi: 'Mộc',
        activeDaiHanRange: '26–35 tuổi',
        activeDaiHanPalaceName: 'Phúc Đức',
      },
      personB: {
        label: 'B',
        gender: 'female',
        lunarYearCanChiVi: 'Đinh Sửu',
        cucNameVi: 'Thủy nhị cục',
        napAmVi: 'Giản Hạ Thủy',
        archetypeId: 'CO_NGUYET_DONG_LUONG',
        archetypeLabelVi: 'Cơ Nguyệt Đồng Lương',
        menhBranchVi: 'Ngọ',
        menhMajorStars: ['Thiên Phủ'],
        phuTheMajorStars: ['Thái Dương'],
        phucDucMajorStars: ['Thiên Đồng'],
        quanLocMajorStars: ['Thái Âm'],
        taiBachMajorStars: ['Thiên Đồng'],
        phuMauMajorStars: ['Tử Vi'],
        tuTucMajorStars: ['Thiên Phủ'],
        dayMasterVi: 'Ất',
        dayMasterElementVi: 'Mộc',
        dungThanElementVi: 'Thủy',
        hyThanElementVi: 'Mộc',
        activeDaiHanRange: '22–31 tuổi',
        activeDaiHanPalaceName: 'Phu Thê',
      },
      crossPhiHoaFlights: [],
      honNhan: mockEval,
      hopTac: { ...mockEval, mode: 'HOP_TAC', modeLabelVi: 'Hợp Tác' },
      chaMeConCai: { ...mockEval, mode: 'CHA_ME_CON_CAI', modeLabelVi: 'Cha mẹ – Con cái' },
    };

    vi.spyOn(apiClient, 'fetchHopBan').mockResolvedValue(fakeReport);
    const personB = {
      ...DEMO_PRESETS[1]!.profile,
      hasBirthDate: true,
      hasBirthTime: true,
      hourOrigin: 'entered' as const,
      lockedShichenBranch: null,
      hospitalVerifiedHour: false,
    };

    render(
      <HopBanModal
        isOpen
        currentProfile={personA}
        initialPartnerProfile={personB}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    expect(await screen.findByTestId('hopban-report-view')).toBeTruthy();
    await waitFor(() => expect(scrollSpy).toHaveBeenCalledTimes(1));
  });

  it('[05][06] invalidates in-flight HopBan requests and clears displayed reports on profile, targetYear, or silo change', async () => {
    const scrollSpy = vi.fn();
    Element.prototype.scrollIntoView = scrollSpy;

    const personA1 = {
      ...DEMO_PRESETS[0]!.profile,
      id: 'profile-a1',
      fullName: 'Người A1',
      hasBirthDate: true,
      hasBirthTime: true,
      hourOrigin: 'entered' as const,
      lockedShichenBranch: null,
      hospitalVerifiedHour: false,
      targetYear: 2026,
      activeSilo: 'nam-phai' as const,
    };
    const personA2 = {
      ...personA1,
      id: 'profile-a2',
      fullName: 'Người A2',
      year: 1995,
    };
    const personB = {
      ...DEMO_PRESETS[1]!.profile,
      id: 'profile-b1',
      hasBirthDate: true,
      hasBirthTime: true,
      hourOrigin: 'entered' as const,
      lockedShichenBranch: null,
      hospitalVerifiedHour: false,
    };

    const mockEval = {
      mode: 'HON_NHAN' as const,
      modeLabelVi: 'Hợp Hôn & Gia Đạo',
      totalScore: 80,
      starRating: 4 as const,
      ratingLabelVi: 'Khá hòa hợp',
      bondType: 'SONG_LOC_GIAO_DUYEN' as const,
      bondTypeLabelVi: 'Tương trợ',
      headlineVi: 'Báo cáo cũ từ yêu cầu trước.',
      pillars: [],
      strengthsVi: [],
      frictionPointsVi: [],
      actionableAdviceVi: [],
      bestTimingHintVi: '2026',
    };
    const staleReport: WebHopBanReport = {
      schemaVersion: '1.0.0',
      silo: 'nam-phai',
      targetYear: 2026,
      personA: {
        label: 'A1',
        gender: 'male',
        lunarYearCanChiVi: 'Giáp Tuất',
        cucNameVi: 'Hỏa lục cục',
        napAmVi: 'Sơn Đầu Hỏa',
        archetypeId: 'TU_PHU_VU_TUONG',
        archetypeLabelVi: 'Tử Phủ Vũ Tướng',
        menhBranchVi: 'Tý',
        menhMajorStars: ['Tử Vi'],
        phuTheMajorStars: ['Thất Sát'],
        phucDucMajorStars: ['Vũ Khúc'],
        quanLocMajorStars: ['Liêm Trinh'],
        taiBachMajorStars: ['Vũ Khúc'],
        phuMauMajorStars: ['Thái Dương'],
        tuTucMajorStars: ['Thiên Cơ'],
        dayMasterVi: 'Giáp',
        dayMasterElementVi: 'Mộc',
        dungThanElementVi: 'Hỏa',
        hyThanElementVi: 'Mộc',
        activeDaiHanRange: '26–35 tuổi',
        activeDaiHanPalaceName: 'Phúc Đức',
      },
      personB: {
        label: 'B1',
        gender: 'female',
        lunarYearCanChiVi: 'Đinh Sửu',
        cucNameVi: 'Thủy nhị cục',
        napAmVi: 'Giản Hạ Thủy',
        archetypeId: 'CO_NGUYET_DONG_LUONG',
        archetypeLabelVi: 'Cơ Nguyệt Đồng Lương',
        menhBranchVi: 'Ngọ',
        menhMajorStars: ['Thiên Phủ'],
        phuTheMajorStars: ['Thái Dương'],
        phucDucMajorStars: ['Thiên Đồng'],
        quanLocMajorStars: ['Thái Âm'],
        taiBachMajorStars: ['Thiên Đồng'],
        phuMauMajorStars: ['Tử Vi'],
        tuTucMajorStars: ['Thiên Phủ'],
        dayMasterVi: 'Ất',
        dayMasterElementVi: 'Mộc',
        dungThanElementVi: 'Thủy',
        hyThanElementVi: 'Mộc',
        activeDaiHanRange: '22–31 tuổi',
        activeDaiHanPalaceName: 'Phu Thê',
      },
      crossPhiHoaFlights: [],
      honNhan: mockEval,
      hopTac: { ...mockEval, mode: 'HOP_TAC', modeLabelVi: 'Hợp Tác' },
      chaMeConCai: { ...mockEval, mode: 'CHA_ME_CON_CAI', modeLabelVi: 'Cha mẹ – Con cái' },
    };

    // 1. [06] Profile change while modal stays open invalidates in-flight request
    let resolveStaleProfile!: (val: WebHopBanReport) => void;
    let firstSignal: AbortSignal | undefined;
    const fetchSpy = vi.spyOn(apiClient, 'fetchHopBan').mockImplementationOnce((_payload, signal) => {
      firstSignal = signal;
      return new Promise<WebHopBanReport>((resolve) => {
        resolveStaleProfile = resolve;
      });
    });

    const { rerender } = render(
      <HopBanModal
        isOpen
        currentProfile={personA1}
        initialPartnerProfile={personB}
        onClose={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Change currentProfile while isOpen remains true
    rerender(
      <HopBanModal
        isOpen
        currentProfile={personA2}
        initialPartnerProfile={personB}
        onClose={vi.fn()}
      />,
    );
    expect(firstSignal?.aborted).toBe(true);

    // Even if the stale promise resolves, it must NEVER render or trigger auto-scroll
    resolveStaleProfile(staleReport);
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByTestId('hopban-report-view')).toBeNull();
    expect(scrollSpy).not.toHaveBeenCalled();

    // 2. [05] Changing targetYear while in-flight invalidates stale response & prevents scroll
    let resolveStaleYear!: (val: WebHopBanReport) => void;
    let yearSignal: AbortSignal | undefined;
    fetchSpy.mockImplementationOnce((_payload, signal) => {
      yearSignal = signal;
      return new Promise<WebHopBanReport>((resolve) => {
        resolveStaleYear = resolve;
      });
    });
    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    const yearInput = document.getElementById('hopban-year') as HTMLInputElement;
    fireEvent.change(yearInput, { target: { value: '2027' } });
    expect(yearSignal?.aborted).toBe(true);
    resolveStaleYear(staleReport);
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByTestId('hopban-report-view')).toBeNull();
    expect(scrollSpy).not.toHaveBeenCalled();

    // 3. [05] Changing silo while in-flight OR after report rendered clears report & invalidates request
    let resolveStaleSilo!: (val: WebHopBanReport) => void;
    let siloSignal: AbortSignal | undefined;
    fetchSpy.mockImplementationOnce((_payload, signal) => {
      siloSignal = signal;
      return new Promise<WebHopBanReport>((resolve) => {
        resolveStaleSilo = resolve;
      });
    });
    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    const siloSelect = document.getElementById('hopban-silo') as HTMLSelectElement;
    fireEvent.change(siloSelect, { target: { value: 'toan-thu' } });
    expect(siloSignal?.aborted).toBe(true);
    resolveStaleSilo(staleReport);
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByTestId('hopban-report-view')).toBeNull();
    expect(scrollSpy).not.toHaveBeenCalled();

    // 4. [05] Displayed report is immediately cleared when year or silo changes
    fetchSpy.mockResolvedValueOnce(staleReport);
    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    expect(await screen.findByTestId('hopban-report-view')).toBeTruthy();
    fireEvent.change(yearInput, { target: { value: '2028' } });
    expect(screen.queryByTestId('hopban-report-view')).toBeNull();

    fetchSpy.mockResolvedValueOnce(staleReport);
    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    expect(await screen.findByTestId('hopban-report-view')).toBeTruthy();
    fireEvent.change(siloSelect, { target: { value: 'nam-phai' } });
    expect(screen.queryByTestId('hopban-report-view')).toBeNull();

    // [20]: Inline min-width overrides Tailwind min-w-[44px] class
    const overriddenBtn = document.createElement('button');
    overriddenBtn.className = 'min-h-[44px] min-w-[44px]';
    overriddenBtn.style.cssText = 'height:44px;width:1px;min-width:1px;';
    overriddenBtn.textContent = 'X';
    expect(hasMin44TouchTarget(overriddenBtn)).toBe(false);

    const validInlineMinBtn = document.createElement('button');
    validInlineMinBtn.className = 'min-h-[44px]';
    validInlineMinBtn.style.cssText = 'height:44px;width:1px;min-width:44px;';
    validInlineMinBtn.textContent = 'X';
    expect(hasMin44TouchTarget(validInlineMinBtn)).toBe(true);
  });
});
