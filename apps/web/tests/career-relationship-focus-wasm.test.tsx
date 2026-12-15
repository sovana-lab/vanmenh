/** @vitest-environment jsdom */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { careerRelationshipSourceReadings } from '../src/components/plain-reading/careerRelationshipSourceReadings';
import { createBlankBirthProfile } from '../src/lib/urlState';
import type { WebFullBundle } from '../src/types/viewModels';

afterEach(cleanup);

let computeServerChartBundle: any;
beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  await (await import(/* @vite-ignore */ dataModule)).ensureServerDataReady();
});

function cast(year: number, month: number, day: number, hour: number): WebFullBundle {
  const birthInput = {
    id: 'synthetic',
    fullName: '',
    gender: 'male' as const,
    year,
    month,
    day,
    hour,
    minute: 0,
    birthLocation: 'Hà Nội',
    currentLocation: '',
    calendarMode: 'VN_UTC7' as const,
    leapMonthPolicy: 'keep' as const,
    lateZiPolicy: 'next-day' as const,
    timeMode: 'civil' as const,
    activeSilo: 'nam-phai' as const,
    targetYear: 2026,
    hourCertaintyMode: 'EXACT_TIME' as const,
    birthTimeWindow: 'SANG' as const,
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
    careerCategory: '',
  };
  const result = computeServerChartBundle({
    birthInput,
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 0, 1),
    rectAnswers: [],
    rectStatus: null,
  });
  if (!result.ok) throw new Error(result.message);
  return result.bundle as WebFullBundle;
}

function show(bundle: WebFullBundle) {
  render(
    createElement(PlainReadingView, {
      profile: { ...createBlankBirthProfile(), hasBirthDate: true, hasBirthTime: true, hourOrigin: 'entered' },
      bundle,
      isInvariantBundle: false,
      feedbackChartContext: null,
      onOpenBoard: vi.fn(),
      onOpenBaziLiuyao: vi.fn(),
      onOpenRectification: vi.fn(),
    }),
  );
}

describe('Batch 2: Career & Relationship focus stars (Thiên Tướng, Thất Sát, Hóa Kỵ) & condition families via WASM + DOM', () => {
  const cases = [
    // Thiên Tướng — II.8.11 & II.14.11
    { label: 'II.8.11 Thiên Tướng Hãm Mão Quan Lộc', date: [1990, 1, 25, 4] as const, palace: 'Quan Lộc', section: '8.11', star: 'Thiên Tướng', branch: 'Mão', brightness: 'Hãm', meaningRe: /khiêm tốn|lên xuống/i },
    { label: 'II.8.11 Liêm–Tướng Tý Quan Lộc', date: [1991, 7, 25, 22] as const, palace: 'Quan Lộc', section: '8.11', star: 'Liêm Trinh', branch: 'Tý', brightness: '', meaningRe: /chuyên môn|tổ chức|uy tín/i },
    { label: 'II.8.11 Vũ–Tướng Dần Quan Lộc', date: [1990, 3, 25, 10] as const, palace: 'Quan Lộc', section: '8.11', star: 'Vũ Khúc', branch: 'Dần', brightness: '', meaningRe: /tổ chức|kinh doanh/i },
    { label: 'II.14.11 Thiên Tướng Hãm Mão Phu Thê', date: [1990, 3, 15, 20] as const, palace: 'Phu Thê', section: '14.11', star: 'Thiên Tướng', branch: 'Mão', brightness: 'Hãm', meaningRe: /trở ngại|chậm nhịp/i },
    { label: 'II.14.11 Liêm–Tướng Tý Phu Thê', date: [1990, 5, 5, 6] as const, palace: 'Phu Thê', section: '14.11', star: 'Liêm Trinh', branch: 'Tý', brightness: '', meaningRe: /bất hòa|dung hòa/i },
    { label: 'II.14.11 Vũ–Tướng Dần Phu Thê', date: [1990, 3, 25, 22] as const, palace: 'Phu Thê', section: '14.11', star: 'Vũ Khúc', branch: 'Dần', brightness: '', meaningRe: /cá tính|xích mích/i },
    // Thất Sát — II.8.13 & II.14.13
    { label: 'II.8.13 Thất Sát Miếu Dần Quan Lộc', date: [1990, 5, 5, 14] as const, palace: 'Quan Lộc', section: '8.13', star: 'Thất Sát', branch: 'Dần', brightness: 'Miếu', meaningRe: /công việc khó|trở ngại/i },
    { label: 'II.8.13 Thất Sát Miếu Tý Quan Lộc', date: [1990, 3, 15, 14] as const, palace: 'Quan Lộc', section: '8.13', star: 'Thất Sát', branch: 'Tý', brightness: 'Miếu', meaningRe: /trở ngại đi kèm/i },
    { label: 'II.8.13 Thất Sát Hãm Thìn Quan Lộc', date: [1990, 5, 25, 12] as const, palace: 'Quan Lộc', section: '8.13', star: 'Thất Sát', branch: 'Thìn', brightness: 'Hãm', meaningRe: /áp lực|bền lâu|rủi ro/i },
    { label: 'II.8.13 Vũ–Sát Mão Quan Lộc', date: [1991, 1, 15, 2] as const, palace: 'Quan Lộc', section: '8.13', star: 'Vũ Khúc', branch: 'Mão', brightness: '', meaningRe: /bứt phá|lên xuống/i },
    { label: 'II.14.13 Thất Sát Miếu Thân Phu Thê', date: [1990, 3, 5, 10] as const, palace: 'Phu Thê', section: '14.13', star: 'Thất Sát', branch: 'Thân', brightness: 'Miếu', meaningRe: /kết hôn muộn|cương cường/i },
    { label: 'II.14.13 Thất Sát Miếu Tý Phu Thê', date: [1990, 5, 15, 6] as const, palace: 'Phu Thê', section: '14.13', star: 'Thất Sát', branch: 'Tý', brightness: 'Miếu', meaningRe: /bất hòa|vội vàng/i },
    { label: 'II.14.13 Thất Sát Hãm Thìn Phu Thê', date: [1990, 1, 25, 14] as const, palace: 'Phu Thê', section: '14.13', star: 'Thất Sát', branch: 'Thìn', brightness: 'Hãm', meaningRe: /thử thách|xung đột/i },
    { label: 'II.14.13 Tử–Sát Tỵ Phu Thê', date: [1990, 7, 25, 0] as const, palace: 'Phu Thê', section: '14.13', star: 'Tử Vi', branch: 'Tỵ', brightness: '', meaningRe: /trở ngại|chậm nhịp/i },
    { label: 'II.14.13 Vũ–Sát Mão Phu Thê', date: [1990, 9, 15, 6] as const, palace: 'Phu Thê', section: '14.13', star: 'Vũ Khúc', branch: 'Mão', brightness: '', meaningRe: /căng thẳng|lập trường/i },
    // Hóa Kỵ — II.8.19 & II.14.22
    { label: 'II.8.19 Hóa Kỵ cư trực tiếp Quan Lộc Tỵ', date: [1990, 3, 5, 4] as const, palace: 'Quan Lộc', section: '8.19', star: 'Hóa Kỵ', branch: 'Tỵ', brightness: '', meaningRe: /phiền lòng|trắc trở/i },
    { label: 'II.14.22 Hóa Kỵ cư trực tiếp Phu Thê Sửu', date: [1990, 3, 15, 0] as const, palace: 'Phu Thê', section: '14.22', star: 'Hóa Kỵ', branch: 'Sửu', brightness: '', meaningRe: /bất đồng/i },
    // Wired reviewed II.8 / II.14 rules & pairs
    { label: 'II.8.3 Thiên Đồng Tỵ Quan Lộc', date: [1990, 1, 15, 0] as const, palace: 'Quan Lộc', section: '8.3', star: 'Thiên Đồng', branch: 'Tỵ', brightness: '', meaningRe: /di chuyển/i },
    { label: 'II.8.15 Xương–Khúc Sửu Quan Lộc', date: [1990, 5, 25, 18] as const, palace: 'Quan Lộc', section: '8.15', star: 'Văn Xương', branch: 'Sửu', brightness: '', meaningRe: /văn chương/i },
    { label: 'II.8.18 Lộc Tồn Ngọ Quan Lộc', date: [1990, 1, 5, 22] as const, palace: 'Quan Lộc', section: '8.18', star: 'Lộc Tồn', branch: 'Ngọ', brightness: '', meaningRe: /tổ chức/i },
    { label: 'II.8.39 Bạch Hổ–Tấu Thư Sửu Quan Lộc', date: [1990, 1, 5, 8] as const, palace: 'Quan Lộc', section: '8.39', star: 'Bạch Hổ', branch: 'Sửu', brightness: '', meaningRe: /ngoại ngữ|văn chương/i },
    { label: 'II.8.1 Tử–Tướng Thìn Quan Lộc', date: [1990, 7, 15, 12] as const, palace: 'Quan Lộc', section: '8.1', star: 'Thiên Tướng', branch: 'Thìn', brightness: '', meaningRe: /tổ chức|quyết định thay/i },
    { label: 'II.8.1 Tử–Sát Tỵ Quan Lộc', date: [1990, 1, 5, 0] as const, palace: 'Quan Lộc', section: '8.1', star: 'Thất Sát', branch: 'Tỵ', brightness: '', meaningRe: /chỉ huy|quyết định/i },
    { label: 'II.14.8 Thái Âm Dậu Phu Thê', date: [1991, 5, 5, 10] as const, palace: 'Phu Thê', section: '14.8', star: 'Thái Âm', branch: 'Dậu', brightness: '', meaningRe: /hòa thuận/i },
    { label: 'II.14.16 Xương–Khúc Sửu Phu Thê', date: [1991, 1, 5, 18] as const, palace: 'Phu Thê', section: '14.16', star: 'Văn Xương', branch: 'Sửu', brightness: '', meaningRe: /học thức|hòa hợp/i },
    { label: 'II.14.23 Lộc Tồn Ngọ Phu Thê', date: [1990, 1, 5, 10] as const, palace: 'Phu Thê', section: '14.23', star: 'Lộc Tồn', branch: 'Ngọ', brightness: '', meaningRe: /thời điểm kết hôn|hòa hợp/i },
    { label: 'II.14.26 Phục Binh Dậu Phu Thê', date: [1992, 3, 5, 8] as const, palace: 'Phu Thê', section: '14.26', star: 'Phục Binh', branch: 'Dậu', brightness: '', meaningRe: /quen biết/i },
    { label: 'II.14.28 Ân Quang–Thiên Quý Sửu Phu Thê', date: [1990, 3, 25, 0] as const, palace: 'Phu Thê', section: '14.28', star: 'Ân Quang', branch: 'Sửu', brightness: '', meaningRe: /tình nghĩa/i },
  ];

  it.each(cases)('$label renders full placement, flip condition, source, and rejects near-miss alterations', ({ date, palace, section, star, branch, brightness, meaningRe }) => {
    const bundle = cast(date[0], date[1], date[2], date[3]);
    const matched = careerRelationshipSourceReadings(bundle).find((n) => n.palace === palace && n.section === section);
    expect(matched).toBeDefined();
    expect(matched!.placementVi).toContain(palace);
    expect(matched!.placementVi).toContain(branch);
    expect(matched!.placementVi).toContain(star);
    if (brightness) expect(matched!.placementVi).toContain(brightness);
    expect(matched!.flipConditionVi).toMatch(/Điều kiện làm đổi lời luận/i);
    expect(matched!.source).toContain(section);
    expect(matched!.meaning).toMatch(meaningRe);

    show(bundle);
    const chapterTestId = palace === 'Quan Lộc' ? 'continuous-chapter-nghe' : 'continuous-chapter-tinh-cam';
    const chapter = screen.getByTestId(chapterTestId);
    const block = within(chapter).getByTestId(`career-relationship-source-${section}`);
    const text = block.textContent ?? '';
    expect(text).toContain(palace);
    expect(text).toContain(branch);
    expect(text).toContain(star);
    expect(text).toMatch(/Điều kiện làm đổi lời luận/i);
    expect(text).toContain(section);
    expect(text).not.toMatch(/hai ba lần lập gia đình|tử biệt|một sống một chết|nên làm|nên tránh/i);
    cleanup();

    // Near-miss 1: borrowed star only (no direct resident) must NOT match
    const borrowed = structuredClone(bundle);
    const target = borrowed.activeSheet.palacesByBranch.find((p) => p.palaceName === palace)!;
    target.borrowedMajorStars = [...target.borrowedMajorStars, ...target.majorStars, ...target.minorStars];
    target.majorStars = [];
    target.minorStars = [];
    target.voChinhDieu = true;
    expect(careerRelationshipSourceReadings(borrowed).some((n) => n.palace === palace && n.section === section)).toBe(false);

    // Near-miss 2: Tuần/Triệt blocks the palace note
    const blocked = structuredClone(bundle);
    blocked.activeSheet.palacesByBranch.find((p) => p.palaceName === palace)!.tuanTrung = true;
    expect(careerRelationshipSourceReadings(blocked).some((n) => n.palace === palace && n.section === section)).toBe(false);

    // Near-miss 3: Missing hour suppresses all palace notes
    const noHour = structuredClone(bundle);
    noHour.effectiveShichenBranch = null;
    expect(careerRelationshipSourceReadings(noHour)).toEqual([]);
  }, 60000);

  it('reviewed Thiên Tướng Đắc card (1994-06-04 04:00) also shows explicit placement and flip conditions in DOM', () => {
    const bundle = cast(1994, 6, 4, 4);
    show(bundle);
    const career = screen.getByTestId('continuous-chapter-nghe');
    const text = career.textContent ?? '';
    expect(text).toContain('Quan Lộc');
    expect(text).toContain('Mùi');
    expect(text).toContain('Thiên Tướng');
    expect(text).toContain('Đắc');
    expect(text).toMatch(/Điều kiện làm đổi lời luận/i);
    expect(text).toContain('8.11');
    cleanup();
  });

  it('II.8.19 Hóa Kỵ distinguishes general Quan Lộc from Tuần-blocked Quan Lộc (1995-06-15 02:00) and Nhật-Nguyệt Sửu/Mùi exception', () => {
    // Tuần-blocked Hóa Kỵ at Quan Lộc Dậu must NOT fire 8.19
    const blockedReal = cast(1995, 6, 15, 2);
    expect(careerRelationshipSourceReadings(blockedReal).some((n) => n.palace === 'Quan Lộc' && n.section === '8.19')).toBe(false);

    // Altered from 1990-03-15 00:00 (real Thái Dương + Thái Âm Hóa Kỵ at Sửu) to check Nhật-Nguyệt-Kỵ exception wording vs general wording
    const base = cast(1990, 3, 5, 4);
    const general = careerRelationshipSourceReadings(base).find((n) => n.palace === 'Quan Lộc' && n.section === '8.19')!;
    expect(general.meaning).toMatch(/phiền lòng|trắc trở/i);
    expect(general.flipConditionVi).toContain('Thái Dương');
    expect(general.flipConditionVi).toContain('Thái Âm');
  });
});
