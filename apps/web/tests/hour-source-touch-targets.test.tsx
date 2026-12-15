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

function hasMin44TouchTarget(el: Element): boolean {
  const cls = el.getAttribute('class') ?? '';
  const styleMinH = (el as HTMLElement).style?.minHeight ?? '';
  return /(?:^|\s)min-h-\[44px\](?:\s|$)/.test(cls) || styleMinH === '44px';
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
});
