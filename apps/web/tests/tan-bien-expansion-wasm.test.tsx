/** @vitest-environment jsdom */
import { cleanup, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { careerRelationshipSourceReadings } from '../src/components/plain-reading/careerRelationshipSourceReadings';
import { createBlankBirthProfile } from '../src/lib/urlState';
import type { WebFullBundle, WebPalaceViewModel } from '../src/types/viewModels';

let computeServerChartBundle: any;
beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  await (await import(/* @vite-ignore */ dataModule)).ensureServerDataReady();
});

afterEach(cleanup);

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
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'engineering_tech' as const,
  };
  const res = computeServerChartBundle({
    birthInput,
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 0, 1),
    rectAnswers: [],
    rectStatus: null,
  });
  if (!res.ok) throw new Error(res.message);
  return res.bundle as WebFullBundle;
}

function show(bundle: WebFullBundle) {
  render(
    createElement(PlainReadingView, {
      profile: { ...createBlankBirthProfile(), hasBirthDate: true, hasBirthTime: true },
      bundle,
      isInvariantBundle: false,
      feedbackChartContext: null,
      onOpenBoard: vi.fn(),
      onOpenBaziLiuyao: vi.fn(),
      onOpenRectification: vi.fn(),
    }),
  );
}

function getPalace(bundle: WebFullBundle, name: 'Quan Lộc' | 'Phu Thê'): WebPalaceViewModel {
  const p = bundle.activeSheet.palacesByBranch.find((x) => x.palaceName === name);
  if (!p) throw new Error(`Missing palace ${name}`);
  return p;
}

const BANNED_PROSE_RE =
  /nên làm|nên tránh|chắc chắn|100%|nhất định sẽ|tham quan ô lại|hay gặp tai ương|bỏ nhau|hai hay ba lần lập gia đình|chồng nên là con trưởng|suốt đời hậm hực|bệnh tim|ung thư/i;

type NearMissKind =
  | 'tuan'
  | 'triet'
  | 'kinh'
  | 'ky'
  | 'borrowed'
  | 'co_star'
  | 'wrong_branch'
  | 'wrong_brightness';

function applyNearMiss(
  base: WebFullBundle,
  palaceName: 'Quan Lộc' | 'Phu Thê',
  kind: NearMissKind,
  wrongBranch: string,
  wrongBrightness: string,
): WebFullBundle {
  const clone = structuredClone(base);
  const p = getPalace(clone, palaceName);
  switch (kind) {
    case 'tuan':
      p.tuanTrung = true;
      break;
    case 'triet':
      p.trietLo = true;
      break;
    case 'kinh':
      p.minorStars.push({
        name: 'Kình Dương',
        isMajor: false,
        elementVi: 'Kim',
        brightness: 'Đắc',
        sihuaTransform: null,
      });
      break;
    case 'ky':
      p.minorStars.push({
        name: 'Hóa Kỵ',
        isMajor: false,
        elementVi: 'Thủy',
        brightness: 'Bình',
        sihuaTransform: null,
      });
      break;
    case 'borrowed':
      p.borrowedMajorStars = structuredClone(p.majorStars);
      p.majorStars = [];
      p.voChinhDieu = true;
      break;
    case 'co_star':
      p.majorStars.push({
        name: p.majorStars[0]?.name === 'Tử Vi' ? 'Thiên Phủ' : 'Tử Vi',
        isMajor: true,
        elementVi: 'Thổ',
        brightness: 'Miếu',
        sihuaTransform: null,
      });
      break;
    case 'wrong_branch':
      p.branchVi = wrongBranch;
      break;
    case 'wrong_brightness':
      p.majorStars[0]!.brightness = wrongBrightness;
      break;
  }
  return clone;
}

describe('Tân Biên Expansion (II.8.45 VCD + 21 II.8 + 11 II.14) — Real WASM + DOM + Near-Miss Suite', () => {
  describe('1) II.8.45 Quan Lộc Vô Chính Diệu — 3 deterministic exceptions + plain VCD abstention', () => {
    it('Branch 1: VCD + bright Nhật–Nguyệt + Tuần/Triệt (1990-01-05 16:00 Dậu Triệt) matches, renders in DOM, never promotes borrowed stars, and flips cleanly on near-misses', () => {
      const bundle = cast(1990, 1, 5, 16);
      const notes = careerRelationshipSourceReadings(bundle).filter(
        (n) => n.palace === 'Quan Lộc' && n.section === '8.45',
      );
      expect(notes).toHaveLength(1);
      const note = notes[0]!;
      expect(note.term).toContain('Nhật – Nguyệt');
      expect(note.term).toContain('Tuần/Triệt');
      expect(note.placementVi).toContain('Dậu');
      expect(note.placementVi).toContain('chỉ tham khảo chiếu, không tính như sao cư trực tiếp');
      expect(note.placementVi).toContain('Thái Dương');
      expect(note.placementVi).toContain('Thái Âm');
      expect(note.placementVi).toContain('Triệt Lộ');
      expect(note.source).toContain('mục 8.45');
      expect(note.practicalCueVi).toContain('Dậu');
      expect(note.flipConditionVi).toContain('Vô Chính Diệu thường');
      expect(BANNED_PROSE_RE.test(`${note.meaning} ${note.practicalCueVi} ${note.flipConditionVi}`)).toBe(false);

      show(bundle);
      const career = screen.getByTestId('continuous-chapter-nghe');
      const card = within(career).getByTestId('career-relationship-source-8.45');
      expect(card.textContent).toContain('ngoại lệ thuận nổi bật nhất mục 8.45');
      expect(card.textContent).toContain('chỉ tham khảo chiếu, không tính như sao cư trực tiếp');
      cleanup();

      // Near-miss 1a: direct Kình Dương blocks 8.45
      const withKinh = structuredClone(bundle);
      getPalace(withKinh, 'Quan Lộc').minorStars.push({
        name: 'Kình Dương',
        isMajor: false,
        elementVi: 'Kim',
        brightness: 'Đắc',
        sihuaTransform: null,
      });
      expect(
        careerRelationshipSourceReadings(withKinh).filter((n) => n.section === '8.45'),
      ).toEqual([]);

      // Near-miss 1b: removing Triệt downgrades cleanly to Branch 2 (Nhật–Nguyệt only)
      const noTriet = structuredClone(bundle);
      getPalace(noTriet, 'Quan Lộc').trietLo = false;
      const downgradedNN = careerRelationshipSourceReadings(noTriet).find((n) => n.section === '8.45');
      expect(downgradedNN?.term).toBe('Vô Chính Diệu (Nhật – Nguyệt sáng chiếu)');

      // Near-miss 1c: dimming Thái Dương to Hãm downgrades cleanly to Branch 3 (Triệt only)
      const dimSun = structuredClone(bundle);
      for (const p of dimSun.activeSheet.palacesByBranch) {
        for (const s of p.majorStars) {
          if (s.name === 'Thái Dương') s.brightness = 'H';
        }
      }
      const downgradedTT = careerRelationshipSourceReadings(dimSun).find((n) => n.section === '8.45');
      expect(downgradedTT?.term).toBe('Vô Chính Diệu (Tuần/Triệt án ngữ)');
    });

    it('Branch 2: VCD + bright Nhật–Nguyệt without Tuần/Triệt (1990-03-15 12:00 Sửu) matches & rejects borrowed-only illuminators', () => {
      const bundle = cast(1990, 3, 15, 12);
      const notes = careerRelationshipSourceReadings(bundle).filter(
        (n) => n.palace === 'Quan Lộc' && n.section === '8.45',
      );
      expect(notes).toHaveLength(1);
      const note = notes[0]!;
      expect(note.term).toBe('Vô Chính Diệu (Nhật – Nguyệt sáng chiếu)');
      expect(note.placementVi).toContain('Sửu');
      expect(note.placementVi).toContain('chỉ tham khảo chiếu, không tính như sao cư trực tiếp');
      expect(note.placementVi).toContain('Thái Dương');
      expect(note.placementVi).toContain('Thái Âm');
      expect(note.meaning).toContain('ngoại lệ thuận');
      expect(BANNED_PROSE_RE.test(`${note.meaning} ${note.practicalCueVi}`)).toBe(false);

      show(bundle);
      expect(
        within(screen.getByTestId('continuous-chapter-nghe')).getByTestId('career-relationship-source-8.45')
          .textContent,
      ).toContain('quản trị, chính sách hoặc kinh tế');
      cleanup();

      // Near-miss: moving illuminating Thái Dương + Thái Âm to borrowedMajorStars must NEVER count as direct illuminators!
      const borrowedOnlyIllum = structuredClone(bundle);
      const mui = borrowedOnlyIllum.activeSheet.palacesByBranch.find((p) => p.branchVi === 'Mùi')!;
      mui.borrowedMajorStars = structuredClone(mui.majorStars);
      mui.majorStars = [];
      mui.voChinhDieu = true;
      expect(
        careerRelationshipSourceReadings(borrowedOnlyIllum).filter((n) => n.section === '8.45'),
      ).toEqual([]);

      // Also strip non-VCD minor triggers and confirm plain VCD stays abstained in DOM
      getPalace(borrowedOnlyIllum, 'Quan Lộc').minorStars = [];
      show(borrowedOnlyIllum);
      const abs = screen.getByTestId('chapter-abstention-nghe').textContent ?? '';
      expect(abs).toMatch(/^Chưa có quy tắc nguồn đã rà/);
      expect(abs).toMatch(/Vô Chính Diệu/);
      cleanup();
    });

    it('Branch 3: VCD + Tuần/Triệt without bright Nhật–Nguyệt (1991-09-25 16:00 Tỵ Triệt) matches & reverts to plain VCD abstention when Triệt removed', () => {
      const bundle = cast(1991, 9, 25, 16);
      const notes = careerRelationshipSourceReadings(bundle).filter(
        (n) => n.palace === 'Quan Lộc' && n.section === '8.45',
      );
      expect(notes).toHaveLength(1);
      const note = notes[0]!;
      expect(note.term).toBe('Vô Chính Diệu (Tuần/Triệt án ngữ)');
      expect(note.placementVi).toContain('Tỵ');
      expect(note.placementVi).toContain('chỉ tham khảo chiếu, không tính như sao cư trực tiếp');
      expect(note.placementVi).toContain('Triệt Lộ');
      expect(note.meaning).toContain('ngoại lệ đặc biệt');
      expect(BANNED_PROSE_RE.test(`${note.meaning} ${note.practicalCueVi}`)).toBe(false);

      show(bundle);
      expect(
        within(screen.getByTestId('continuous-chapter-nghe')).getByTestId('career-relationship-source-8.45')
          .textContent,
      ).toContain('dễ lên xuống nhanh');
      cleanup();

      // Near-miss: removing Triệt reverts to plain damped VCD -> MUST stay abstained!
      const plainVcd = structuredClone(bundle);
      const ql = getPalace(plainVcd, 'Quan Lộc');
      ql.trietLo = false;
      ql.tuanTrung = false;
      ql.minorStars = [];
      expect(careerRelationshipSourceReadings(plainVcd).filter((n) => n.section === '8.45')).toEqual([]);
      show(plainVcd);
      const abs = screen.getByTestId('chapter-abstention-nghe').textContent ?? '';
      expect(abs).toMatch(/^Chưa có quy tắc nguồn đã rà/);
      expect(abs).toMatch(/Vô Chính Diệu/);
      expect(abs).toMatch(/sao mượn/);
      cleanup();
    });
  });

  describe('2) Quan Lộc (II.8) — 21 verified single-star rules (real WASM match + DOM + near-miss non-match)', () => {
    const QUAN_LOC_CASES: Array<{
      label: string;
      date: [number, number, number, number];
      star: string;
      section: string;
      branch: string;
      meaningSnippet: string;
      nearMiss: NearMissKind;
      wrongBranch: string;
      wrongBrightness: string;
    }> = [
      { label: '8.1 Tử Vi Ngọ (Miếu)', date: [1994, 9, 5, 12], star: 'Tử Vi', section: '8.1', branch: 'Ngọ', meaningSnippet: 'vị thế và uy tín vững', nearMiss: 'tuan', wrongBranch: 'Dần', wrongBrightness: 'B' },
      { label: '8.1 Tử Vi Tý (Bình)', date: [1990, 7, 15, 20], star: 'Tử Vi', section: '8.1', branch: 'Tý', meaningSnippet: 'mức bình thường', nearMiss: 'wrong_brightness', wrongBranch: 'Ngọ', wrongBrightness: 'M' },
      { label: '8.4 Vũ Khúc Thìn (Miếu)', date: [1993, 8, 5, 14], star: 'Vũ Khúc', section: '8.4', branch: 'Thìn', meaningSnippet: 'kỷ luật cao', nearMiss: 'triet', wrongBranch: 'Mão', wrongBrightness: 'H' },
      { label: '8.5 Thái Dương Thìn (Vượng)', date: [1994, 1, 5, 0], star: 'Thái Dương', section: '8.5', branch: 'Thìn', meaningSnippet: 'bộc lộ đa diện', nearMiss: 'wrong_branch', wrongBranch: 'Tý', wrongBrightness: 'H' },
      { label: '8.5 Thái Dương Hợi (Hãm)', date: [1995, 6, 2, 22], star: 'Thái Dương', section: '8.5', branch: 'Hợi', meaningSnippet: 'uy tín chuyên môn và văn chương', nearMiss: 'kinh', wrongBranch: 'Ngọ', wrongBrightness: 'M' },
      { label: '8.6 Thiên Cơ Mùi (Đắc)', date: [1992, 1, 25, 20], star: 'Thiên Cơ', section: '8.6', branch: 'Mùi', meaningSnippet: 'kỹ thuật, công nghệ', nearMiss: 'borrowed', wrongBranch: 'Dậu', wrongBrightness: 'H' },
      { label: '8.6 Thiên Cơ Sửu (Đắc)', date: [1992, 1, 15, 8], star: 'Thiên Cơ', section: '8.6', branch: 'Sửu', meaningSnippet: 'chậm và vất vả hơn', nearMiss: 'co_star', wrongBranch: 'Dậu', wrongBrightness: 'B' },
      { label: '8.7 Thiên Phủ Tỵ (Đắc)', date: [1992, 3, 25, 4], star: 'Thiên Phủ', section: '8.7', branch: 'Tỵ', meaningSnippet: 'độ bền và tính ổn định', nearMiss: 'ky', wrongBranch: 'Dần', wrongBrightness: 'B' },
      { label: '8.7 Thiên Phủ Sửu (Bình)', date: [1990, 3, 25, 12], star: 'Thiên Phủ', section: '8.7', branch: 'Sửu', meaningSnippet: 'kinh doanh và thương mại thực tế', nearMiss: 'tuan', wrongBranch: 'Tý', wrongBrightness: 'H' },
      { label: '8.8 Thái Âm Dậu (Miếu)', date: [1991, 7, 25, 4], star: 'Thái Âm', section: '8.8', branch: 'Dậu', meaningSnippet: 'tạo nền tảng công việc sớm', nearMiss: 'triet', wrongBranch: 'Ngọ', wrongBrightness: 'H' },
      { label: '8.8 Thái Âm Tuất (Miếu)', date: [1994, 9, 5, 4], star: 'Thái Âm', section: '8.8', branch: 'Tuất', meaningSnippet: 'sớm được ghi nhận', nearMiss: 'kinh', wrongBranch: 'Ngọ', wrongBrightness: 'H' },
      { label: '8.8 Thái Âm Mão (Hãm)', date: [1993, 6, 21, 14], star: 'Thái Âm', section: '8.8', branch: 'Mão', meaningSnippet: 'diễn đạt, văn chương', nearMiss: 'wrong_brightness', wrongBranch: 'Dậu', wrongBrightness: 'M' },
      { label: '8.8 Thái Âm Thìn (Hãm)', date: [1992, 11, 25, 0], star: 'Thái Âm', section: '8.8', branch: 'Thìn', meaningSnippet: 'bền uy tín cá nhân', nearMiss: 'borrowed', wrongBranch: 'Ngọ', wrongBrightness: 'M' },
      { label: '8.9 Tham Lang Thìn (Vượng)', date: [1994, 7, 5, 12], star: 'Tham Lang', section: '8.9', branch: 'Thìn', meaningSnippet: 'thực chiến, cạnh tranh', nearMiss: 'wrong_branch', wrongBranch: 'Tý', wrongBrightness: 'V' },
      { label: '8.9 Tham Lang Dần (Đắc)', date: [1990, 9, 15, 20], star: 'Tham Lang', section: '8.9', branch: 'Dần', meaningSnippet: 'kinh doanh hoặc giao dịch thực tế', nearMiss: 'co_star', wrongBranch: 'Ngọ', wrongBrightness: 'H' },
      { label: '8.10 Cự Môn Tý (Vượng)', date: [1990, 7, 5, 20], star: 'Cự Môn', section: '8.10', branch: 'Tý', meaningSnippet: 'trình bày, giảng dạy', nearMiss: 'tuan', wrongBranch: 'Tỵ', wrongBrightness: 'H' },
      { label: '8.10 Cự Môn Hợi (Đắc)', date: [1994, 11, 25, 8], star: 'Cự Môn', section: '8.10', branch: 'Hợi', meaningSnippet: 'tạo dấu ấn sớm', nearMiss: 'ky', wrongBranch: 'Tỵ', wrongBrightness: 'H' },
      { label: '8.10 Cự Môn Thìn (Hãm)', date: [1990, 9, 5, 16], star: 'Cự Môn', section: '8.10', branch: 'Thìn', meaningSnippet: 'thị phi hoặc gièm pha', nearMiss: 'wrong_branch', wrongBranch: 'Tỵ', wrongBrightness: 'H' },
      { label: '8.14 Phá Quân Tý (Miếu)', date: [1990, 5, 25, 20], star: 'Phá Quân', section: '8.14', branch: 'Tý', meaningSnippet: 'bài toán khó trong môi trường biến động', nearMiss: 'triet', wrongBranch: 'Mão', wrongBrightness: 'H' },
      { label: '8.14 Phá Quân Tuất (Đắc)', date: [1994, 7, 5, 0], star: 'Phá Quân', section: '8.14', branch: 'Tuất', meaningSnippet: 'va chạm với cấp trên', nearMiss: 'kinh', wrongBranch: 'Mão', wrongBrightness: 'H' },
      { label: '8.14 Phá Quân Thân (Hãm)', date: [1990, 7, 15, 4], star: 'Phá Quân', section: '8.14', branch: 'Thân', meaningSnippet: 'chuyên môn kỹ thuật hoặc kinh doanh thực tế', nearMiss: 'borrowed', wrongBranch: 'Mão', wrongBrightness: 'M' },
    ];

    it.each(QUAN_LOC_CASES)(
      '$label matches in WASM + DOM and turns off on near-miss ($nearMiss)',
      ({ date, star, section, branch, meaningSnippet, nearMiss, wrongBranch, wrongBrightness }) => {
        const bundle = cast(...date);
        const matched = careerRelationshipSourceReadings(bundle).filter(
          (n) => n.palace === 'Quan Lộc' && n.section === section && n.term === star,
        );
        expect(matched).toHaveLength(1);
        const note = matched[0]!;
        expect(note.placementVi).toContain(`Quan Lộc tại chi ${branch}`);
        expect(note.placementVi).toContain(star);
        expect(note.meaning).toContain(meaningSnippet);
        expect(note.source).toContain(`mục ${section}`);
        expect(note.flipConditionVi).toContain('Điều kiện làm đổi lời luận');
        expect(note.practicalCueVi).toBeTruthy();
        expect(note.practicalCueVi).toContain(branch);
        expect(
          BANNED_PROSE_RE.test(`${note.meaning} ${note.practicalCueVi} ${note.flipConditionVi}`),
        ).toBe(false);

        show(bundle);
        const career = screen.getByTestId('continuous-chapter-nghe');
        const rendered = within(career).getByTestId(`career-relationship-source-${section}`);
        expect(rendered.textContent).toContain(meaningSnippet);
        expect(rendered.textContent).toContain('Tân Biên');
        cleanup();

        const nearMissBundle = applyNearMiss(bundle, 'Quan Lộc', nearMiss, wrongBranch, wrongBrightness);
        const nearMissMatches = careerRelationshipSourceReadings(nearMissBundle).filter(
          (n) => n.palace === 'Quan Lộc' && n.section === section && n.term === star,
        );
        expect(nearMissMatches).toEqual([]);
      },
    );

    it('never emits rejected Quan Lộc branches (8.5 Tý/Ngọ print corruption, 8.9 Tý/Ngọ defamatory, 8.10 Tỵ calamity)', () => {
      const base = cast(1994, 1, 5, 0);
      const rejectedCases: Array<{ star: string; branch: string; brightness: string; section: string }> = [
        { star: 'Thái Dương', branch: 'Tý', brightness: 'H', section: '8.5' },
        { star: 'Thái Dương', branch: 'Ngọ', brightness: 'M', section: '8.5' },
        { star: 'Tham Lang', branch: 'Tý', brightness: 'V', section: '8.9' },
        { star: 'Tham Lang', branch: 'Ngọ', brightness: 'V', section: '8.9' },
        { star: 'Cự Môn', branch: 'Tỵ', brightness: 'H', section: '8.10' },
      ];
      for (const tc of rejectedCases) {
        const clone = structuredClone(base);
        const ql = getPalace(clone, 'Quan Lộc');
        ql.branchVi = tc.branch;
        ql.tuanTrung = false;
        ql.trietLo = false;
        ql.voChinhDieu = false;
        ql.minorStars = [];
        ql.majorStars = [
          { name: tc.star, isMajor: true, elementVi: 'Hỏa', brightness: tc.brightness, sihuaTransform: null },
        ];
        expect(
          careerRelationshipSourceReadings(clone).filter((n) => n.section === tc.section),
        ).toEqual([]);
      }
    });
  });

  describe('3) Phu Thê (II.14) — 11 verified single-star rules (real WASM match + DOM + near-miss non-match)', () => {
    const PHU_THE_CASES: Array<{
      label: string;
      date: [number, number, number, number];
      star: string;
      section: string;
      branch: string;
      meaningSnippet: string;
      nearMiss: NearMissKind;
      wrongBranch: string;
      wrongBrightness: string;
    }> = [
      { label: '14.1 Tử Vi Ngọ (Miếu)', date: [1991, 12, 5, 6], star: 'Tử Vi', section: '14.1', branch: 'Ngọ', meaningSnippet: 'hòa hợp và nền tảng chung ổn định', nearMiss: 'tuan', wrongBranch: 'Dần', wrongBrightness: 'B' },
      { label: '14.1 Tử Vi Tý (Bình)', date: [1991, 8, 5, 10], star: 'Tử Vi', section: '14.1', branch: 'Tý', meaningSnippet: 'mức bình thường', nearMiss: 'wrong_brightness', wrongBranch: 'Ngọ', wrongBrightness: 'M' },
      { label: '14.4 Vũ Khúc Thìn (Miếu)', date: [1990, 7, 5, 0], star: 'Vũ Khúc', section: '14.4', branch: 'Thìn', meaningSnippet: 'chậm nhịp tiến tới hôn nhân', nearMiss: 'triet', wrongBranch: 'Mão', wrongBrightness: 'H' },
      { label: '14.5 Thái Dương Tỵ (Miếu)', date: [1990, 5, 15, 20], star: 'Thái Dương', section: '14.5', branch: 'Tỵ', meaningSnippet: 'hòa hợp và đồng hành lâu dài', nearMiss: 'kinh', wrongBranch: 'Mão', wrongBrightness: 'H' },
      { label: '14.5 Thái Dương Tý (Hãm)', date: [1990, 2, 5, 0], star: 'Thái Dương', section: '14.5', branch: 'Tý', meaningSnippet: 'chậm nhịp tìm hiểu', nearMiss: 'borrowed', wrongBranch: 'Dậu', wrongBrightness: 'M' },
      { label: '14.6 Thiên Cơ Tỵ (Vượng)', date: [1990, 1, 25, 12], star: 'Thiên Cơ', section: '14.6', branch: 'Tỵ', meaningSnippet: 'cá tính vững và năng lực riêng', nearMiss: 'co_star', wrongBranch: 'Dậu', wrongBrightness: 'H' },
      { label: '14.6 Thiên Cơ Sửu (Đắc)', date: [1990, 3, 5, 0], star: 'Thiên Cơ', section: '14.6', branch: 'Sửu', meaningSnippet: 'dễ khác tính', nearMiss: 'ky', wrongBranch: 'Dậu', wrongBrightness: 'B' },
      { label: '14.7 Thiên Phủ Tỵ (Đắc)', date: [1992, 11, 15, 8], star: 'Thiên Phủ', section: '14.7', branch: 'Tỵ', meaningSnippet: 'hòa thuận và ổn định lâu dài', nearMiss: 'tuan', wrongBranch: 'Dần', wrongBrightness: 'H' },
      { label: '14.7 Thiên Phủ Mão (Bình)', date: [1990, 3, 5, 20], star: 'Thiên Phủ', section: '14.7', branch: 'Mão', meaningSnippet: 'tranh cãi vặt trong sinh hoạt hằng ngày', nearMiss: 'triet', wrongBranch: 'Dần', wrongBrightness: 'H' },
      { label: '14.10 Cự Môn Tý (Vượng)', date: [1991, 1, 15, 20], star: 'Cự Môn', section: '14.10', branch: 'Tý', meaningSnippet: 'tương xứng về nền tảng', nearMiss: 'wrong_branch', wrongBranch: 'Thìn', wrongBrightness: 'H' },
      { label: '14.14 Phá Quân Tý (Miếu)', date: [1990, 9, 5, 12], star: 'Phá Quân', section: '14.14', branch: 'Tý', meaningSnippet: 'chậm nhịp cam kết', nearMiss: 'wrong_branch', wrongBranch: 'Dần', wrongBrightness: 'H' },
    ];

    it.each(PHU_THE_CASES)(
      '$label matches in WASM + DOM and turns off on near-miss ($nearMiss)',
      ({ date, star, section, branch, meaningSnippet, nearMiss, wrongBranch, wrongBrightness }) => {
        const bundle = cast(...date);
        const matched = careerRelationshipSourceReadings(bundle).filter(
          (n) => n.palace === 'Phu Thê' && n.section === section && n.term === star,
        );
        expect(matched).toHaveLength(1);
        const note = matched[0]!;
        expect(note.placementVi).toContain(`Phu Thê tại chi ${branch}`);
        expect(note.placementVi).toContain(star);
        expect(note.meaning).toContain(meaningSnippet);
        expect(note.source).toContain(`mục ${section}`);
        expect(note.flipConditionVi).toContain('Điều kiện làm đổi lời luận');
        expect(note.practicalCueVi).toBeTruthy();
        expect(note.practicalCueVi).toContain(branch);
        expect(
          BANNED_PROSE_RE.test(`${note.meaning} ${note.practicalCueVi} ${note.flipConditionVi}`),
        ).toBe(false);

        show(bundle);
        const relationship = screen.getByTestId('continuous-chapter-tinh-cam');
        const rendered = within(relationship).getByTestId(`career-relationship-source-${section}`);
        expect(rendered.textContent).toContain(meaningSnippet);
        expect(rendered.textContent).toContain('Tân Biên');
        cleanup();

        const nearMissBundle = applyNearMiss(bundle, 'Phu Thê', nearMiss, wrongBranch, wrongBrightness);
        const nearMissMatches = careerRelationshipSourceReadings(nearMissBundle).filter(
          (n) => n.palace === 'Phu Thê' && n.section === section && n.term === star,
        );
        expect(nearMissMatches).toEqual([]);
      },
    );

    it('never emits rejected Phu Thê clauses (14.9 Tham Lang, 14.10 Thìn/Tuất/Tỵ, 14.12 Thiên Lương, 14.14 Dần/Thân/Thìn/Tuất)', () => {
      const base = cast(1991, 12, 5, 6);
      const rejectedCases: Array<{ star: string; branch: string; brightness: string }> = [
        { star: 'Tham Lang', branch: 'Thìn', brightness: 'V' },
        { star: 'Tham Lang', branch: 'Dần', brightness: 'D' },
        { star: 'Cự Môn', branch: 'Thìn', brightness: 'H' },
        { star: 'Cự Môn', branch: 'Tuất', brightness: 'H' },
        { star: 'Cự Môn', branch: 'Tỵ', brightness: 'H' },
        { star: 'Thiên Lương', branch: 'Tỵ', brightness: 'H' },
        { star: 'Thiên Lương', branch: 'Ngọ', brightness: 'M' },
        { star: 'Thiên Lương', branch: 'Sửu', brightness: 'D' },
        { star: 'Phá Quân', branch: 'Dần', brightness: 'H' },
        { star: 'Phá Quân', branch: 'Thân', brightness: 'H' },
        { star: 'Phá Quân', branch: 'Thìn', brightness: 'D' },
        { star: 'Phá Quân', branch: 'Tuất', brightness: 'D' },
      ];
      for (const tc of rejectedCases) {
        const clone = structuredClone(base);
        const pt = getPalace(clone, 'Phu Thê');
        pt.branchVi = tc.branch;
        pt.tuanTrung = false;
        pt.trietLo = false;
        pt.voChinhDieu = false;
        pt.minorStars = [];
        pt.majorStars = [
          { name: tc.star, isMajor: true, elementVi: 'Thủy', brightness: tc.brightness, sihuaTransform: null },
        ];
        expect(
          careerRelationshipSourceReadings(clone).filter(
            (n) => n.palace === 'Phu Thê' && n.term === tc.star,
          ),
        ).toEqual([]);
      }
    });
  });
});
