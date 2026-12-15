/** @vitest-environment jsdom */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { selfFocusReadings } from '../src/components/plain-reading/selfFocusReadings';
import { wealthSourceReadings } from '../src/components/plain-reading/wealthSourceReadings';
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

const PROFILE = { ...createBlankBirthProfile(), hasBirthDate: true, hasBirthTime: true, hourOrigin: 'entered' as const };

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
      profile: PROFILE,
      bundle,
      isInvariantBundle: false,
      feedbackChartContext: null,
      onOpenBoard: vi.fn(),
      onOpenBaziLiuyao: vi.fn(),
      onOpenRectification: vi.fn(),
    }),
  );
}

describe('Slice B: Bản thân (Mệnh–Thân–Phúc Đức) focus stars & guarded pairs via WASM + DOM', () => {
  const selfCases = [
    { label: 'II.4.2.11 Thiên Tướng Đắc Mệnh Tỵ', date: [1990, 5, 5, 0] as const, palace: 'Mệnh', section: '4.2.11', star: 'Thiên Tướng', branch: 'Tỵ', meaningRe: /đôn hậu|thẳng thắn/i },
    { label: 'II.4.2.11 Thiên Tướng Hãm Mệnh Mão', date: [1990, 1, 25, 20] as const, palace: 'Mệnh', section: '4.2.11', star: 'Thiên Tướng', branch: 'Mão', meaningRe: /đam mê|đường dài/i },
    { label: 'II.4.2.13 Thất Sát Vượng Mệnh Tỵ', date: [1990, 3, 15, 20] as const, palace: 'Mệnh', section: '4.2.13', star: 'Thất Sát', branch: 'Tỵ', meaningRe: /can đảm|cương nghị/i },
    { label: 'II.4.2.13 Thất Sát Hãm Mệnh Thìn (Canh)', date: [1990, 7, 15, 4] as const, palace: 'Mệnh', section: '4.2.13', star: 'Thất Sát', branch: 'Thìn', meaningRe: /vất vả|tự xoay xở/i },
    { label: 'II.4.2.13 Thất Sát Hãm Mệnh Mão tuổi Tân (ứng hợp)', date: [1991, 3, 25, 0] as const, palace: 'Mệnh', section: '4.2.13', star: 'Thất Sát', branch: 'Mão', meaningRe: /Ất hoặc Tân|giảm bớt phần bất lợi/i },
    { label: 'II.6.1.11 Thiên Tướng Đắc Phúc Đức Tỵ', date: [1991, 1, 25, 20] as const, palace: 'Phúc Đức', section: '6.1.11', star: 'Thiên Tướng', branch: 'Tỵ', meaningRe: /yên ổn|bình tâm/i },
    { label: 'II.6.1.11 Thiên Tướng Hãm Phúc Đức Mão', date: [1990, 1, 5, 0] as const, palace: 'Phúc Đức', section: '6.1.11', star: 'Thiên Tướng', branch: 'Mão', meaningRe: /trắc trở|thuận ổn/i },
    { label: 'II.6.1.11 Tử–Tướng Thìn Phúc Đức', date: [1990, 9, 15, 12] as const, palace: 'Phúc Đức', section: '6.1.11', star: 'Thiên Tướng', branch: 'Thìn', meaningRe: /họ hàng|động viên/i },
    { label: 'II.6.1.11 Liêm–Tướng Tý Phúc Đức', date: [1990, 7, 15, 16] as const, palace: 'Phúc Đức', section: '6.1.11', star: 'Liêm Trinh', branch: 'Tý', meaningRe: /lo toan|nhàn tĩnh/i },
    { label: 'II.6.1.11 Vũ–Tướng Dần Phúc Đức', date: [1990, 5, 25, 12] as const, palace: 'Phúc Đức', section: '6.1.11', star: 'Vũ Khúc', branch: 'Dần', meaningRe: /chỗ dựa thực tế|ngăn nắp/i },
    { label: 'II.6.1.13 Thất Sát Miếu Phúc Đức Thân', date: [1992, 11, 25, 12] as const, palace: 'Phúc Đức', section: '6.1.13', star: 'Thất Sát', branch: 'Thân', meaningRe: /tự lập|xa quê/i },
    { label: 'II.6.1.13 Thất Sát Miếu Phúc Đức Tý', date: [1991, 3, 5, 8] as const, palace: 'Phúc Đức', section: '6.1.13', star: 'Thất Sát', branch: 'Tý', meaningRe: /đan xen|tự lập xa nhà/i },
    { label: 'II.6.1.13 Thất Sát Hãm Phúc Đức Thìn', date: [1990, 7, 5, 8] as const, palace: 'Phúc Đức', section: '6.1.13', star: 'Thất Sát', branch: 'Thìn', meaningRe: /thử thách|áp lực lo toan/i },
    { label: 'II.6.1.2 Liêm–Sát Mùi Phúc Đức', date: [1991, 7, 15, 4] as const, palace: 'Phúc Đức', section: '6.1.2', star: 'Thất Sát', branch: 'Mùi', meaningRe: /xa quê|chỗ dựa/i },
    { label: 'II.6.1.13 Vũ–Sát Mão Phúc Đức', date: [1991, 9, 25, 16] as const, palace: 'Phúc Đức', section: '6.1.13', star: 'Vũ Khúc', branch: 'Mão', meaningRe: /căng thẳng|lo toan/i },
    { label: 'II.6.1.6 Cơ–Lương Thìn Phúc Đức', date: [1991, 1, 5, 20] as const, palace: 'Phúc Đức', section: '6.1.6', star: 'Thiên Cơ', branch: 'Thìn', meaningRe: /họ hàng|an tâm/i },
    { label: 'II.6.1.43 Nhật–Nguyệt–Kỵ Sửu Phúc Đức (ngoại lệ thuận)', date: [1990, 3, 15, 8] as const, palace: 'Phúc Đức', section: '6.1.43', star: 'Hóa Kỵ', branch: 'Sửu', meaningRe: /Ngoại lệ thuận|xa quê/i },
    { label: 'II.6.1.25 Hóa Kỵ Phúc Đức Mão', date: [1990, 5, 5, 8] as const, palace: 'Phúc Đức', section: '6.1.25', star: 'Hóa Kỵ', branch: 'Mão', meaningRe: /bận lòng|bất hòa/i },
  ];

  it.each(selfCases)('$label renders placement, flip condition, source in continuous-chapter-ban-than and rejects near-misses', ({ date, palace, section, star, branch, meaningRe }) => {
    const bundle = cast(date[0], date[1], date[2], date[3]);
    const matched = selfFocusReadings(bundle).find((n) => n.palace === palace && n.section === section);
    expect(matched).toBeDefined();
    expect(matched!.placementVi).toContain(palace);
    expect(matched!.placementVi).toContain(branch);
    expect(matched!.placementVi).toContain(star);
    expect(matched!.flipConditionVi).toMatch(/Điều kiện làm đổi lời luận/i);
    expect(matched!.source).toContain(section);
    expect(matched!.meaning).toMatch(meaningRe);

    show(bundle);
    const chapter = screen.getByTestId('continuous-chapter-ban-than');
    const block = within(chapter).getByTestId(`self-focus-source-${section}`);
    const text = block.textContent ?? '';
    expect(text).toContain(palace);
    expect(text).toContain(branch);
    expect(text).toContain(section);
    expect(text).toMatch(/Điều kiện làm đổi lời luận/i);
    expect(text).not.toMatch(/chết non|đao thương|hình ngục|giảm thọ|lá số tốt|lá số xấu|nên làm|nên tránh/i);
    cleanup();

    // Near-miss 1: borrowed only must not match
    const borrowed = structuredClone(bundle);
    const pBorrowed = borrowed.activeSheet.palacesByBranch.find((p) => p.palaceName === palace)!;
    pBorrowed.borrowedMajorStars = [...pBorrowed.borrowedMajorStars, ...pBorrowed.majorStars, ...pBorrowed.minorStars];
    pBorrowed.majorStars = [];
    pBorrowed.minorStars = [];
    pBorrowed.voChinhDieu = true;
    expect(selfFocusReadings(borrowed).some((n) => n.palace === palace && n.section === section)).toBe(false);

    // Near-miss 2: Tuần Trung blocks
    const blocked = structuredClone(bundle);
    blocked.activeSheet.palacesByBranch.find((p) => p.palaceName === palace)!.tuanTrung = true;
    expect(selfFocusReadings(blocked).some((n) => n.palace === palace && n.section === section)).toBe(false);

    // Near-miss 3: Missing hour suppresses all
    const noHour = structuredClone(bundle);
    noHour.effectiveShichenBranch = null;
    expect(selfFocusReadings(noHour)).toEqual([]);
  }, 60000);

  it('guards Mệnh Thiên Tướng/Thất Sát against Thiên Hình đồng cung and flips Thất Sát Mão/Dậu on year stem change', () => {
    const atTan = cast(1991, 3, 25, 0); // Tân, Mệnh Mão Thất Sát Hãm
    const noteAtTan = selfFocusReadings(atTan).find((n) => n.palace === 'Mệnh' && n.section === '4.2.13')!;
    expect(noteAtTan.meaning).toMatch(/Ất hoặc Tân/);

    // Changing lunar year stem from Tân to Giáp flips off the Ất/Tân exception
    const giap = structuredClone(atTan);
    giap.temporal!.pillars.lunarYearPillar.stemVi = 'Giáp';
    const noteGiap = selfFocusReadings(giap).find((n) => n.palace === 'Mệnh' && n.section === '4.2.13')!;
    expect(noteGiap.meaning).not.toMatch(/ứng hợp giúp giảm bớt/);

    // Adding Thiên Hình đồng cung blocks Mệnh Thất Sát and Thiên Tướng
    const withHinh = structuredClone(atTan);
    withHinh.activeSheet.palacesByBranch.find((p) => p.isMenh)!.minorStars.push({
      name: 'Thiên Hình', isMajor: false, elementVi: 'Hỏa', brightness: null, sihuaTransform: null,
    });
    expect(selfFocusReadings(withHinh).some((n) => n.palace === 'Mệnh' && n.section === '4.2.13')).toBe(false);
  });
});

describe('Slice B: Tài–Điền focus stars (Đẩu Quân 12.29, Thiên Tướng, Thất Sát, Hóa Kỵ, pairs) & strict blockers via WASM + DOM', () => {
  const wealthCases = [
    { label: 'II.12.29 Đẩu Quân Tài Bạch Dần', date: [1990, 5, 25, 0] as const, palace: 'Tài Bạch', section: '12.29', star: 'Đẩu Quân', branch: 'Dần', readingRe: /giữ của|giữ tiền/i },
    { label: 'II.12.11 Thiên Tướng Đắc Tài Bạch Tỵ', date: [1990, 3, 25, 12] as const, palace: 'Tài Bạch', section: '12.11', star: 'Thiên Tướng', branch: 'Tỵ', readingRe: /thu nhập|nền tảng|tích lũy/i },
    { label: 'II.12.11 Thiên Tướng Hãm Tài Bạch Mão', date: [1990, 7, 25, 0] as const, palace: 'Tài Bạch', section: '12.11', star: 'Thiên Tướng', branch: 'Mão', readingRe: /kỹ thuật|công nghệ/i },
    { label: 'II.12.13 Thất Sát Miếu Tài Bạch Dần', date: [1990, 7, 5, 0] as const, palace: 'Tài Bạch', section: '12.13', star: 'Thất Sát', branch: 'Dần', readingRe: /trước ít|sau tăng|dần vững/i },
    { label: 'II.12.13 Thất Sát Hãm Tài Bạch Tuất', date: [1996, 11, 5, 16] as const, palace: 'Tài Bạch', section: '12.13', star: 'Thất Sát', branch: 'Tuất', readingRe: /áp lực|thiếu hụt/i },
    { label: 'II.12.23 Hóa Kỵ Tài Bạch Tý', date: [1990, 11, 5, 12] as const, palace: 'Tài Bạch', section: '12.23', star: 'Hóa Kỵ', branch: 'Tý', readingRe: /hao tán|tán tài|thất thoát/i },
    { label: 'II.12.4 Vũ–Phủ Tý Tài Bạch', date: [1990, 5, 25, 4] as const, palace: 'Tài Bạch', section: '12.4', star: 'Vũ Khúc', branch: 'Tý', readingRe: /giữ lại/i },
    { label: 'II.7.10 Thiên Tướng Đắc Điền Trạch Sửu', date: [1991, 1, 15, 4] as const, palace: 'Điền Trạch', section: '7.10', star: 'Thiên Tướng', branch: 'Sửu', readingRe: /nhà đất|nơi ở|ổn định/i },
    { label: 'II.7.10 Thiên Tướng Hãm Điền Trạch Mão', date: [1990, 11, 15, 20] as const, palace: 'Điền Trạch', section: '7.10', star: 'Thiên Tướng', branch: 'Mão', readingRe: /tự gây dựng|khó giữ/i },
    { label: 'II.7.10 Tử–Tướng Thìn Điền Trạch', date: [1990, 7, 25, 12] as const, palace: 'Điền Trạch', section: '7.10', star: 'Thiên Tướng', branch: 'Thìn', readingRe: /mở rộng|tự gây dựng/i },
    { label: 'II.7.13 Thất Sát Miếu Điền Trạch Dần', date: [1990, 5, 5, 12] as const, palace: 'Điền Trạch', section: '7.13', star: 'Thất Sát', branch: 'Dần', readingRe: /tự gây dựng/i },
    { label: 'II.7.13 Thất Sát Hãm Điền Trạch Thìn', date: [1993, 3, 15, 4] as const, palace: 'Điền Trạch', section: '7.13', star: 'Thất Sát', branch: 'Thìn', readingRe: /khó giữ|biến động/i },
    { label: 'II.7.25 Hóa Kỵ Điền Trạch Thìn (bền vững)', date: [1990, 1, 5, 0] as const, palace: 'Điền Trạch', section: '7.25', star: 'Hóa Kỵ', branch: 'Thìn', readingRe: /bền vững/i },
  ];

  it.each(wealthCases)('$label renders placement, flip condition, source in continuous-chapter-tai-dien and rejects near-misses', ({ date, palace, section, star, branch, readingRe }) => {
    const bundle = cast(date[0], date[1], date[2], date[3]);
    const matched = wealthSourceReadings(bundle).find((n) => n.palace === palace && n.section === section);
    expect(matched).toBeDefined();
    expect(matched!.placementVi).toContain(palace);
    expect(matched!.placementVi).toContain(branch);
    expect(matched!.placementVi).toContain(star);
    expect(matched!.flipConditionVi).toMatch(/Điều kiện làm đổi lời luận/i);
    expect(matched!.source).toContain(section);
    expect(matched!.reading).toMatch(readingRe);

    show(bundle);
    const chapter = screen.getByTestId('continuous-chapter-tai-dien');
    const block = within(chapter).getByTestId(`wealth-source-${section}`);
    const text = block.textContent ?? '';
    expect(text).toContain(palace);
    expect(text).toContain(branch);
    expect(text).toContain(section);
    expect(text).toMatch(/Điều kiện làm đổi lời luận/i);
    expect(text).not.toMatch(/suốt đời|tai họa|giảm thọ|lá số tốt|lá số xấu|nên làm|nên tránh/i);
    cleanup();

    // Near-miss 1: borrowed only must not match
    const borrowed = structuredClone(bundle);
    const pBorrowed = borrowed.activeSheet.palacesByBranch.find((p) => p.palaceName === palace)!;
    pBorrowed.borrowedMajorStars = [...pBorrowed.borrowedMajorStars, ...pBorrowed.majorStars, ...pBorrowed.minorStars];
    pBorrowed.majorStars = [];
    pBorrowed.minorStars = [];
    pBorrowed.voChinhDieu = true;
    expect(wealthSourceReadings(borrowed).some((n) => n.palace === palace && n.section === section)).toBe(false);

    // Near-miss 2: Tuần Trung blocks (note: 7.33 requires BOTH Tuần+Triệt; single Tuần blocks all regular rules)
    const blocked = structuredClone(bundle);
    blocked.activeSheet.palacesByBranch.find((p) => p.palaceName === palace)!.tuanTrung = true;
    expect(wealthSourceReadings(blocked).some((n) => n.palace === palace && n.section === section)).toBe(false);

    // Near-miss 3: Missing hour suppresses all
    const noHour = structuredClone(bundle);
    noHour.effectiveShichenBranch = null;
    expect(wealthSourceReadings(noHour)).toEqual([]);
  }, 60000);

  it('keeps II.7.31 Đẩu Quân Điền Trạch strictly blocked and cites 7.2/7.4 (never 7.10) for Liêm–Tướng / Vũ–Tướng Điền Trạch', () => {
    // 1995-03-15 12:00 has Liêm Trinh – Thiên Tướng at Điền Trạch Tý -> must cite 7.2, never 7.10
    const liemTuongDt = cast(1995, 3, 15, 12);
    const dtNotes = wealthSourceReadings(liemTuongDt).filter((n) => n.palace === 'Điền Trạch');
    expect(dtNotes.some((n) => n.section === '7.2')).toBe(true);
    expect(dtNotes.some((n) => n.section === '7.10')).toBe(false);

    // Placing Đẩu Quân directly in a clean Điền Trạch must NEVER trigger 7.31
    const withDauQuanDt = structuredClone(cast(1995, 6, 15, 2));
    const dt = withDauQuanDt.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Điền Trạch')!;
    dt.tuanTrung = false;
    dt.trietLo = false;
    dt.majorStars = [];
    dt.minorStars = [{ name: 'Đẩu Quân', isMajor: false, elementVi: 'Hỏa', brightness: null, sihuaTransform: null }];
    expect(wealthSourceReadings(withDauQuanDt).some((n) => n.section === '7.31')).toBe(false);
  });
});
