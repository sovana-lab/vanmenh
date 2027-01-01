import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { castZiweiChart } from 'sovana-kernel';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import {
  formatLuuStarLabel,
  partitionLuuStars,
} from '../src/lib/luuNienHelpers';
import { getStarElement } from '../src/lib/starMetadata';
import type { WebZiweiSheetViewModel } from '../src/types/viewModels';

function buildRealNamPhaiSheet2027(): WebZiweiSheetViewModel {
  const temporal = normalizeBirthTemporal({
    year: 2006,
    month: 8,
    day: 31,
    hour: 1,
    minute: 45,
    second: 0,
    location: { lat: 20.446, lon: 106.337 },
    calendarMode: 'VN_UTC7',
    timeMode: 'true-solar',
  });
  const chart = castZiweiChart(temporal, 'male', 'nam-phai', 2027);
  return {
    silo: 'nam-phai',
    siloLabelVi: chart.siloNameVi,
    cucNumber: chart.cucNumber,
    cucNameVi: chart.cucNameVi,
    napAmVi: 'Ốc Thượng Thổ',
    menhBranch: chart.menhBranch,
    thanBranch: chart.thanBranch,
    menhChu: chart.menhChuStar,
    thanChu: chart.thanChuStar,
    tuanBranches: chart.tuanTrungBranches,
    trietBranches: chart.trietLoBranches,
    palacesByBranch: chart.palaces.map((p, bIdx) => ({
      branchIndex: p.branchIndex,
      branchVi: p.branchVi,
      stemIndex: p.stemIndex,
      stemVi: p.stemVi,
      palaceName: p.palaceName,
      isMenh: p.isMenh,
      isThan: p.isThan,
      tuanTrung: p.tuanTrung,
      trietLo: p.trietLo,
      daiHanStartAge: p.daiHanStartAge,
      daiHanEndAge: p.daiHanEndAge,
      trangSinhLabel: p.trangSinhStar,
      thaiTueLabel: p.thaiTueStar,
      bacSyLabel: p.bacSyStar,
      majorStars: p.majorStars.map((s) => ({
        name: s.name,
        isMajor: true,
        elementVi: getStarElement(s.name, bIdx),
        brightness: s.brightness,
        sihuaTransform: s.sihuaTransform,
      })),
      minorStars: p.minorStars.map((s) => ({
        name: s.name,
        isMajor: false,
        elementVi: getStarElement(s.name, bIdx),
        brightness: s.brightness,
        sihuaTransform: s.sihuaTransform,
      })),
      voChinhDieu: p.voChinhDieu,
      borrowedMajorStars: p.borrowedMajorStars.map((s) => ({
        name: s.name,
        isMajor: true,
        elementVi: getStarElement(s.name, (bIdx + 6) % 12),
        brightness: s.brightness,
        sihuaTransform: s.sihuaTransform,
      })),
      tamKhongTypes: [...p.tamKhongTypes],
      tuLinhPresent: [...p.tuLinhPresent],
      luuDongTinh: chart.luuNien?.luuDongTinhByBranch?.[bIdx]
        ? [...chart.luuNien.luuDongTinhByBranch[bIdx]!]
        : [],
      tieuHanBranchIndex: p.tieuHanBranchIndex,
      tieuHanBranchVi: p.tieuHanBranchVi,
    })),
    luuNienSihua: chart.luuNien?.luuNienSihua ?? [],
    nguyetHan: chart.luuNien?.nguyetHan ?? [],
    luuNienSummary: chart.luuNien
      ? {
          targetYear: chart.luuNien.targetYear,
          yearCanChiVi: chart.luuNien.yearCanChiVi,
          nominalAge: chart.luuNien.nominalAge,
          luuNienPalaceBranch: chart.luuNien.luuNienPalaceBranch,
          tieuHanPalaceBranch: chart.luuNien.tieuHanPalaceBranch,
          activeDaiHanPalaceBranch: chart.luuNien.activeDaiHanPalaceBranch,
        }
      : undefined,
  };
}

describe('Vận Hạn / Lưu Niên Nam Phái (2006-08-31 01:45 +07:00, targetYear 2027)', () => {
  afterEach(() => {
    cleanup();
  });

  const sheet = buildRealNamPhaiSheet2027();

  it('computes exact 9 Lưu Niên stars, Tiểu Hạn, and Lưu Nguyệt in sheet', () => {
    expect(sheet.silo).toBe('nam-phai');
    expect(sheet.luuNienSummary?.targetYear).toBe(2027);
    expect(sheet.luuNienSummary?.yearCanChiVi).toBe('Đinh Mùi');
    expect(sheet.luuNienSummary?.tieuHanPalaceBranch).toBe(1); // Sửu (Thiên Di)

    const byBranch = sheet.palacesByBranch;
    const formatStarsAt = (b: number) =>
      (byBranch[b]?.luuDongTinh ?? []).map(formatLuuStarLabel);

    expect(byBranch[7]?.palaceName).toBe('Mệnh');
    expect(formatStarsAt(7)).toEqual(
      expect.arrayContaining(['L. Thái Tuế', 'L. Kình Dương']),
    );
    expect(byBranch[6]?.palaceName).toBe('Huynh Đệ');
    expect(formatStarsAt(6)).toEqual(expect.arrayContaining(['L. Lộc Tồn']));
    expect(byBranch[5]?.palaceName).toBe('Phu Thê');
    expect(formatStarsAt(5)).toEqual(
      expect.arrayContaining(['L. Đà La', 'L. Thiên Mã']),
    );
    expect(byBranch[9]?.palaceName).toBe('Phúc Đức');
    expect(formatStarsAt(9)).toEqual(expect.arrayContaining(['L. Tang Môn']));
    expect(byBranch[3]?.palaceName).toBe('Tài Bạch');
    expect(formatStarsAt(3)).toEqual(expect.arrayContaining(['L. Bạch Hổ']));
    expect(byBranch[11]?.palaceName).toBe('Quan Lộc');
    expect(formatStarsAt(11)).toEqual(expect.arrayContaining(['L. Thiên Khốc']));
    expect(byBranch[1]?.palaceName).toBe('Thiên Di');
    expect(byBranch[1]?.tieuHanBranchVi).toBe('Mùi');
    expect(formatStarsAt(1)).toEqual(expect.arrayContaining(['L. Thiên Hư']));

    const nguyetMap = new Map(
      sheet.nguyetHan.map((n) => [n.branchIndex, n.lunarMonth]),
    );
    expect(nguyetMap.get(8)).toBe(1);
    expect(nguyetMap.get(1)).toBe(6);
    expect(nguyetMap.get(5)).toBe(10);
    expect(nguyetMap.get(7)).toBe(12);
  });

  it('partitions Lưu Niên stars into left (cát/động) and right (sát/bại) columns', () => {
    const part = partitionLuuStars([
      'Lưu Thái Tuế',
      'Lưu Kình Dương',
      'Lưu Lộc Tồn',
      'Lưu Thiên Mã',
      'Lưu Đà La',
      'Lưu Tang Môn',
      'Lưu Bạch Hổ',
      'Lưu Thiên Khốc',
      'Lưu Thiên Hư',
    ]);
    expect(part.catStars).toEqual(['L. Thái Tuế', 'L. Lộc Tồn', 'L. Thiên Mã']);
    expect(part.hungStars).toEqual([
      'L. Kình Dương',
      'L. Đà La',
      'L. Tang Môn',
      'L. Bạch Hổ',
      'L. Thiên Khốc',
      'L. Thiên Hư',
    ]);
  });

  it('toggles between Thiên Bàn and Lưu Niên 2027 in Lưới 4×4 and Thẻ Cung', () => {
    const onChangeTargetYear = vi.fn();
    render(
      <PalaceEditorialSheet
        profileName="Nguyễn Thế"
        gender="male"
        sheet={sheet}
        targetYear={2027}
        studioMode
        onChangeTargetYear={onChangeTargetYear}
      />,
    );

    expect(screen.queryByTestId('palace-nguyet-7')).toBeNull();
    expect(screen.queryAllByTestId('luu-star-item')).toHaveLength(0);

    fireEvent.click(screen.getByTestId('luunien-mode-btn'));

    expect(screen.getAllByTestId('luu-star-item').length).toBe(9);
    expect(screen.getByTestId('palace-tieuhan-1').textContent).toBe('Mùi');
    expect(screen.getByTestId('palace-nguyet-8').textContent).toMatch(/1/);
    expect(screen.getByTestId('palace-nguyet-1').textContent).toMatch(/6/);
    expect(screen.getByTestId('palace-nguyet-5').textContent).toMatch(/10/);
    expect(screen.getByTestId('palace-nguyet-7').textContent).toMatch(/12/);

    fireEvent.click(screen.getByRole('button', { name: 'Thẻ Cung' }));
    expect(screen.getByTestId('mobile-card-footer-3col-7').textContent).toContain('Tháng 12');

    fireEvent.click(screen.getByTestId('thienban-mode-btn'));
    expect(screen.queryByTestId('palace-nguyet-7')).toBeNull();
  });
});
