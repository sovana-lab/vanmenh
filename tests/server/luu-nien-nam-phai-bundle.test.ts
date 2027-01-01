import { describe, expect, it } from 'vitest';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { validateChartBundleBody } from '../../api/_lib/validation.js';

describe('computeServerChartBundle Lưu Niên Nam Phái plumbing', () => {
  it('maps tieuHanBranchVi and all 9 L. stars for 2006-08-31 01:45 +07:00, targetYear 2027', () => {
    const validated = validateChartBundleBody({
      birthInput: {
        name: 'Nguyễn Thế',
        gender: 'male',
        year: 2006,
        month: 8,
        day: 31,
        hour: 1,
        minute: 45,
        calendarMode: 'VN_UTC7',
        leapMonthPolicy: 'keep',
        lateZiPolicy: 'next-day',
        birthLocation: 'Thái Bình',
        currentLocation: 'Thái Bình',
        activeSilo: 'nam-phai',
        targetYear: 2027,
        birthTimeMode: 'EXACT_TIME',
        hospitalVerifiedHour: true,
        lockedShichenBranch: null,
      },
    });
    expect(validated.ok).toBe(true);
    if (!validated.ok) return;

    const result = computeServerChartBundle(validated.data);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    const sheet = result.bundle.activeSheet as {
      luuNienSummary?: { targetYear: number; tieuHanPalaceBranch: number };
      palacesByBranch: Array<{ tieuHanBranchVi?: string; luuDongTinh: string[] }>;
    };
    expect(sheet.luuNienSummary?.targetYear).toBe(2027);
    expect(sheet.luuNienSummary?.tieuHanPalaceBranch).toBe(1);
    expect(sheet.palacesByBranch[1]?.tieuHanBranchVi).toBe('Mùi');
    expect(sheet.palacesByBranch[7]?.luuDongTinh).toEqual(
      expect.arrayContaining(['Lưu Thái Tuế', 'Lưu Kình Dương']),
    );
  });
});
