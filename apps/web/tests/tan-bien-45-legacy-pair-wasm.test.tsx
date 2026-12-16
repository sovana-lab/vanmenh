/** @vitest-environment jsdom */
import { cleanup, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { buildContinuousReadingChapters } from '../src/components/plain-reading/continuousReadingChapters';
import { createBlankBirthProfile } from '../src/lib/urlState';
import type { WebFullBundle, WebPalaceViewModel, WebStarViewModel } from '../src/types/viewModels';

let computeServerChartBundle: any;
let buildReadingEvidencePacket: any;

beforeAll(async () => {
  const bundleModule = new URL('../../../api/_lib/bundle.ts', import.meta.url).pathname;
  const dataModule = new URL('../../../api/_lib/data.ts', import.meta.url).pathname;
  const evidenceModule = new URL('../../../api/_lib/readingEvidenceBuilder.ts', import.meta.url).pathname;
  ({ computeServerChartBundle } = await import(/* @vite-ignore */ bundleModule));
  ({ buildReadingEvidencePacket } = await import(/* @vite-ignore */ evidenceModule));
  await (await import(/* @vite-ignore */ dataModule)).ensureServerDataReady();
});

afterEach(cleanup);

const PROFILE = {
  ...createBlankBirthProfile(),
  hasBirthDate: true,
  hasBirthTime: true,
  hourOrigin: 'entered' as const,
};

const UNKNOWN_PROFILE = {
  ...createBlankBirthProfile(),
  hasBirthDate: true,
  hasBirthTime: false,
  hourCertaintyMode: 'UNKNOWN' as const,
};

const BRANCH_TO_IDX: Readonly<Record<string, number>> = {
  Tý: 0, Sửu: 1, Dần: 2, Mão: 3, Thìn: 4, Tỵ: 5,
  Ngọ: 6, Mùi: 7, Thân: 8, Dậu: 9, Tuất: 10, Hợi: 11,
};

const FORBIDDEN_PROSE_RE =
  /ung thư|phẫu thuật|vô sinh|tự tử|tự sát|tử vong|mạng vong|tang tóc|chết non|đoản mệnh|hình ngục|tai nạn|tai họa|bệnh lý|bệnh tai|tù tội|ốm đau|phá sản|(?<!không\s+dự\s+báo\s+)chắc chắn|suốt đời|tử biệt|bỏ nhau|3\.2\.16|3\.2\.17|3\.2\.18|II\.11|11\.2\.|III\.4\.2/i;

function cast(year: number, month: number, day: number, hour: number, gender: 'male' | 'female' = 'male'): WebFullBundle {
  const res = computeServerChartBundle({
    birthInput: {
      id: `legacy45-${year}-${month}-${day}-${hour}-${gender}`,
      fullName: '',
      gender,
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
      careerCategory: 'general' as const,
    },
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 3, 15),
    rectAnswers: [],
    rectStatus: null,
  });
  if (!res.ok) throw new Error(res.message);
  return res.bundle as WebFullBundle;
}

let cachedBase: WebFullBundle | null = null;
function cleanBase(): WebFullBundle {
  if (!cachedBase) cachedBase = cast(1992, 7, 18, 9, 'male');
  const b = structuredClone(cachedBase);
  for (const p of b.activeSheet.palacesByBranch) {
    p.tuanTrung = false;
    p.trietLo = false;
    p.majorStars = [];
    p.minorStars = [];
    p.borrowedMajorStars = [];
    p.voChinhDieu = true;
    p.tamKhongTypes = [];
    p.luuDongTinh = [];
    p.trangSinhLabel = 'Tràng Sinh';
  }
  return b;
}

function star(
  name: string,
  isMajor: boolean,
  brightness: string | null = 'Miếu',
  sihuaTransform: WebStarViewModel['sihuaTransform'] = null,
): WebStarViewModel {
  return {
    name,
    isMajor,
    elementVi: 'Thổ',
    brightness,
    sihuaTransform,
    altSiloBrightness: null,
    altSiloSihua: null,
    isForked: false,
  };
}

function resetPalace(
  bundle: WebFullBundle,
  palaceName: string,
  branchVi: string,
  majorStars: WebStarViewModel[],
  minorStars: WebStarViewModel[] = [],
): WebPalaceViewModel {
  const target = bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === palaceName);
  if (!target) throw new Error(`Missing palace ${palaceName}`);
  const newIdx = BRANCH_TO_IDX[branchVi]!;
  const occupant = bundle.activeSheet.palacesByBranch.find((p) => p.branchIndex === newIdx);
  if (occupant && occupant !== target) {
    occupant.branchIndex = target.branchIndex;
    occupant.branchVi = target.branchVi;
  }
  target.branchIndex = newIdx;
  target.branchVi = branchVi;
  target.tuanTrung = false;
  target.trietLo = false;
  target.voChinhDieu = majorStars.length === 0;
  target.majorStars = majorStars;
  target.minorStars = minorStars;
  target.borrowedMajorStars = [];
  target.tamKhongTypes = [];
  target.trangSinhLabel = 'Tràng Sinh';
  return target;
}

function show(bundle: WebFullBundle, unknown = false) {
  return render(
    createElement(PlainReadingView, {
      profile: unknown ? UNKNOWN_PROFILE : PROFILE,
      bundle,
      isInvariantBundle: unknown,
      feedbackChartContext: null,
      onOpenBoard: vi.fn(),
      onOpenBaziLiuyao: vi.fn(),
      onOpenRectification: vi.fn(),
    }),
  );
}

interface LegacyBranchCase {
  readonly idx: number;
  readonly csvSection: string;
  readonly runtimeSection: string;
  readonly palace: 'Phúc Đức' | 'Điền Trạch' | 'Quan Lộc' | 'Tài Bạch' | 'Phu Thê';
  readonly topic: 'ban-than' | 'tai-dien' | 'nghe-nghiep' | 'phu-the';
  readonly chapterId: 'ban-than' | 'tai-dien' | 'nghe' | 'tinh-cam';
  readonly surface: 'selfSource' | 'selfFocus' | 'wealth' | 'careerNote' | 'reviewedCard';
  readonly label: string;
  readonly branch: string;
  readonly majors: ReadonlyArray<{ name: string; br?: string; sihua?: WebStarViewModel['sihuaTransform'] }>;
  readonly minors?: ReadonlyArray<{ name: string; sihua?: WebStarViewModel['sihuaTransform'] }>;
  readonly expectText: RegExp;
  readonly blocker: 'tuan' | 'triet' | 'kinh' | 'ky' | 'removeDaLa';
}

const LEGACY_45_CASES: readonly LegacyBranchCase[] = [
  // ── Phúc Đức (5) ──
  {
    idx: 1, csvSection: 'II.6.1.1', runtimeSection: '6.1.1', palace: 'Phúc Đức', topic: 'ban-than', chapterId: 'ban-than',
    surface: 'selfSource', label: 'II.6.1.1 Tử–Phủ Dần', branch: 'Dần',
    majors: [{ name: 'Tử Vi', br: 'Miếu' }, { name: 'Thiên Phủ', br: 'Miếu' }],
    expectText: /cảm giác an tâm/i, blocker: 'tuan',
  },
  {
    idx: 2, csvSection: 'II.6.1.4', runtimeSection: '6.1.4', palace: 'Phúc Đức', topic: 'ban-than', chapterId: 'ban-than',
    surface: 'selfFocus', label: 'II.6.1.4 Vũ–Phủ Tý', branch: 'Tý',
    majors: [{ name: 'Vũ Khúc', br: 'Vượng' }, { name: 'Thiên Phủ', br: 'Miếu' }],
    expectText: /Vũ Khúc.*Thiên Phủ/i, blocker: 'tuan',
  },
  {
    idx: 3, csvSection: 'II.6.1.5', runtimeSection: '6.1.5', palace: 'Phúc Đức', topic: 'ban-than', chapterId: 'ban-than',
    surface: 'selfFocus', label: 'II.6.1.5 Nhật–Nguyệt Sửu', branch: 'Sửu',
    majors: [{ name: 'Thái Dương', br: 'Đắc' }, { name: 'Thái Âm', br: 'Đắc' }],
    expectText: /Thái Dương.*Thái Âm/i, blocker: 'ky',
  },
  {
    idx: 4, csvSection: 'II.6.1.6', runtimeSection: '6.1.6', palace: 'Phúc Đức', topic: 'ban-than', chapterId: 'ban-than',
    surface: 'selfFocus', label: 'II.6.1.6 Cơ–Cự Mão', branch: 'Mão',
    majors: [{ name: 'Thiên Cơ', br: 'Miếu' }, { name: 'Cự Môn', br: 'Miếu' }],
    expectText: /Thiên Cơ.*Cự Môn/i, blocker: 'kinh',
  },
  {
    idx: 5, csvSection: 'II.6.1.9', runtimeSection: '6.1.9', palace: 'Phúc Đức', topic: 'ban-than', chapterId: 'ban-than',
    surface: 'selfFocus', label: 'II.6.1.9 Vũ–Tham Mùi', branch: 'Mùi',
    majors: [{ name: 'Vũ Khúc', br: 'Miếu' }, { name: 'Tham Lang', br: 'Miếu' }],
    expectText: /Vũ Khúc.*Tham Lang/i, blocker: 'triet',
  },

  // ── Điền Trạch (12) ──
  {
    idx: 6, csvSection: 'II.7.1', runtimeSection: '7.1', palace: 'Điền Trạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.7.1 Tử–Phá Sửu', branch: 'Sửu',
    majors: [{ name: 'Tử Vi', br: 'Đắc' }, { name: 'Phá Quân', br: 'Vượng' }],
    expectText: /Tử Vi.*Phá Quân/i, blocker: 'tuan',
  },
  {
    idx: 7, csvSection: 'II.7.2', runtimeSection: '7.2', palace: 'Điền Trạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.7.2 Liêm–Tướng Tý', branch: 'Tý',
    majors: [{ name: 'Liêm Trinh', br: 'Vượng' }, { name: 'Thiên Tướng', br: 'Miếu' }],
    expectText: /Liêm Trinh.*Thiên Tướng/i, blocker: 'tuan',
  },
  {
    idx: 8, csvSection: 'II.7.4', runtimeSection: '7.4', palace: 'Điền Trạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.7.4 Vũ–Tướng Dần', branch: 'Dần',
    majors: [{ name: 'Vũ Khúc', br: 'Đắc' }, { name: 'Thiên Tướng', br: 'Miếu' }],
    expectText: /Vũ Khúc.*Thiên Tướng/i, blocker: 'kinh',
  },
  {
    idx: 9, csvSection: 'II.7.4', runtimeSection: '7.4', palace: 'Điền Trạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.7.4 Vũ–Phủ Tý', branch: 'Tý',
    majors: [{ name: 'Vũ Khúc', br: 'Vượng' }, { name: 'Thiên Phủ', br: 'Miếu' }],
    expectText: /Vũ Khúc.*Thiên Phủ/i, blocker: 'triet',
  },
  {
    idx: 10, csvSection: 'II.7.4', runtimeSection: '7.4', palace: 'Điền Trạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.7.4 Vũ–Tham Sửu', branch: 'Sửu',
    majors: [{ name: 'Vũ Khúc', br: 'Miếu' }, { name: 'Tham Lang', br: 'Miếu' }],
    expectText: /Vũ Khúc.*Tham Lang/i, blocker: 'ky',
  },
  {
    idx: 11, csvSection: 'II.7.5', runtimeSection: '7.5', palace: 'Điền Trạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.7.5 Nhật–Nguyệt Mùi', branch: 'Mùi',
    majors: [{ name: 'Thái Dương', br: 'Đắc' }, { name: 'Thái Âm', br: 'Đắc' }],
    expectText: /Thái Dương.*Thái Âm/i, blocker: 'tuan',
  },
  {
    idx: 12, csvSection: 'II.7.6', runtimeSection: '7.6', palace: 'Điền Trạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.7.6 Cơ–Lương Thìn', branch: 'Thìn',
    majors: [{ name: 'Thiên Cơ', br: 'Miếu' }, { name: 'Thiên Lương', br: 'Vượng' }],
    expectText: /Thiên Cơ.*Thiên Lương/i, blocker: 'kinh',
  },
  {
    idx: 13, csvSection: 'II.7.7', runtimeSection: '7.7', palace: 'Điền Trạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.7.7 Tử–Phủ Dần', branch: 'Dần',
    majors: [{ name: 'Tử Vi', br: 'Miếu' }, { name: 'Thiên Phủ', br: 'Miếu' }],
    expectText: /Tử Vi.*Thiên Phủ/i, blocker: 'triet',
  },
  {
    idx: 14, csvSection: 'II.7.13', runtimeSection: '7.13', palace: 'Điền Trạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.7.13 Thất Sát solo Tý (Miếu)', branch: 'Tý',
    majors: [{ name: 'Thất Sát', br: 'Miếu' }],
    expectText: /Thất Sát/i, blocker: 'tuan',
  },
  {
    idx: 15, csvSection: 'II.7.13', runtimeSection: '7.1', palace: 'Điền Trạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.7.13/7.1 Tử–Sát Tỵ', branch: 'Tỵ',
    majors: [{ name: 'Tử Vi', br: 'Vượng' }, { name: 'Thất Sát', br: 'Đắc' }],
    expectText: /Tử Vi.*Thất Sát/i, blocker: 'kinh',
  },
  {
    idx: 16, csvSection: 'II.7.13', runtimeSection: '7.2', palace: 'Điền Trạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.7.13/7.2 Liêm–Sát Sửu', branch: 'Sửu',
    majors: [{ name: 'Liêm Trinh', br: 'Đắc' }, { name: 'Thất Sát', br: 'Đắc' }],
    expectText: /Liêm Trinh.*Thất Sát/i, blocker: 'triet',
  },
  {
    idx: 17, csvSection: 'II.7.13', runtimeSection: '7.13', palace: 'Điền Trạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.7.13 Vũ–Sát Mão', branch: 'Mão',
    majors: [{ name: 'Vũ Khúc', br: 'Đắc' }, { name: 'Thất Sát', br: 'Hãm' }],
    expectText: /Vũ Khúc.*Thất Sát/i, blocker: 'ky',
  },

  // ── Quan Lộc (8) ──
  {
    idx: 18, csvSection: 'II.8.1', runtimeSection: '8.1', palace: 'Quan Lộc', topic: 'nghe-nghiep', chapterId: 'nghe',
    surface: 'careerNote', label: 'II.8.1 Tử–Phá Sửu', branch: 'Sửu',
    majors: [{ name: 'Tử Vi', br: 'Đắc' }, { name: 'Phá Quân', br: 'Vượng' }],
    expectText: /Tử Vi.*Phá Quân/i, blocker: 'tuan',
  },
  {
    idx: 19, csvSection: 'II.8.4', runtimeSection: '8.4', palace: 'Quan Lộc', topic: 'nghe-nghiep', chapterId: 'nghe',
    surface: 'careerNote', label: 'II.8.4 Vũ–Phủ Tý', branch: 'Tý',
    majors: [{ name: 'Vũ Khúc', br: 'Vượng' }, { name: 'Thiên Phủ', br: 'Miếu' }],
    expectText: /Vũ Khúc.*Thiên Phủ/i, blocker: 'kinh',
  },
  {
    idx: 20, csvSection: 'II.8.4', runtimeSection: '8.4', palace: 'Quan Lộc', topic: 'nghe-nghiep', chapterId: 'nghe',
    surface: 'careerNote', label: 'II.8.4 Vũ–Tham Mùi', branch: 'Mùi',
    majors: [{ name: 'Vũ Khúc', br: 'Miếu' }, { name: 'Tham Lang', br: 'Miếu' }],
    expectText: /Vũ Khúc.*Tham Lang/i, blocker: 'triet',
  },
  {
    idx: 21, csvSection: 'II.8.6', runtimeSection: '8.6', palace: 'Quan Lộc', topic: 'nghe-nghiep', chapterId: 'nghe',
    surface: 'careerNote', label: 'II.8.6 Cơ–Cự Mão', branch: 'Mão',
    majors: [{ name: 'Thiên Cơ', br: 'Miếu' }, { name: 'Cự Môn', br: 'Miếu' }],
    expectText: /Thiên Cơ.*Cự Môn/i, blocker: 'ky',
  },
  {
    idx: 22, csvSection: 'II.8.6', runtimeSection: '8.6', palace: 'Quan Lộc', topic: 'nghe-nghiep', chapterId: 'nghe',
    surface: 'careerNote', label: 'II.8.6 Cơ–Lương Thìn', branch: 'Thìn',
    majors: [{ name: 'Thiên Cơ', br: 'Miếu' }, { name: 'Thiên Lương', br: 'Vượng' }],
    expectText: /Thiên Cơ.*Thiên Lương/i, blocker: 'tuan',
  },
  {
    idx: 23, csvSection: 'II.8.7', runtimeSection: '8.7', palace: 'Quan Lộc', topic: 'nghe-nghiep', chapterId: 'nghe',
    surface: 'careerNote', label: 'II.8.7 Tử–Phủ Dần', branch: 'Dần',
    majors: [{ name: 'Tử Vi', br: 'Miếu' }, { name: 'Thiên Phủ', br: 'Miếu' }],
    expectText: /Tử Vi.*Thiên Phủ/i, blocker: 'kinh',
  },
  {
    idx: 24, csvSection: 'II.8.13', runtimeSection: '8.2', palace: 'Quan Lộc', topic: 'nghe-nghiep', chapterId: 'nghe',
    surface: 'reviewedCard', label: 'II.8.13/8.2 Liêm–Sát Sửu', branch: 'Sửu',
    majors: [{ name: 'Liêm Trinh', br: 'Đắc' }, { name: 'Thất Sát', br: 'Đắc' }],
    expectText: /Liêm Trinh.*Thất Sát/i, blocker: 'tuan',
  },
  {
    idx: 25, csvSection: 'II.8.19', runtimeSection: '8.19', palace: 'Quan Lộc', topic: 'nghe-nghiep', chapterId: 'nghe',
    surface: 'careerNote', label: 'II.8.19 Hóa Kỵ + Nhật–Nguyệt Sửu', branch: 'Sửu',
    majors: [{ name: 'Thái Dương', br: 'Đắc', sihua: 'Hóa Kỵ' }, { name: 'Thái Âm', br: 'Đắc' }],
    expectText: /Hóa Kỵ/i, blocker: 'tuan',
  },

  // ── Tài Bạch (13) ──
  {
    idx: 26, csvSection: 'II.12.1', runtimeSection: '12.1', palace: 'Tài Bạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.12.1 Tử–Phủ Dần', branch: 'Dần',
    majors: [{ name: 'Tử Vi', br: 'Miếu' }, { name: 'Thiên Phủ', br: 'Miếu' }],
    expectText: /Tử Vi.*Thiên Phủ/i, blocker: 'tuan',
  },
  {
    idx: 27, csvSection: 'II.12.1', runtimeSection: '12.1', palace: 'Tài Bạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.12.1 Tử–Phá Sửu', branch: 'Sửu',
    majors: [{ name: 'Tử Vi', br: 'Đắc' }, { name: 'Phá Quân', br: 'Vượng' }],
    expectText: /Tử Vi.*Phá Quân/i, blocker: 'triet',
  },
  {
    idx: 28, csvSection: 'II.12.4', runtimeSection: '12.4', palace: 'Tài Bạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.12.4 Vũ–Tham Sửu', branch: 'Sửu',
    majors: [{ name: 'Vũ Khúc', br: 'Miếu' }, { name: 'Tham Lang', br: 'Miếu' }],
    expectText: /Vũ Khúc.*Tham Lang/i, blocker: 'kinh',
  },
  {
    idx: 29, csvSection: 'II.12.6', runtimeSection: '12.6', palace: 'Tài Bạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.12.6 Cơ–Cự Mão', branch: 'Mão',
    majors: [{ name: 'Thiên Cơ', br: 'Miếu' }, { name: 'Cự Môn', br: 'Miếu' }],
    expectText: /Thiên Cơ.*Cự Môn/i, blocker: 'ky',
  },
  {
    idx: 30, csvSection: 'II.12.6', runtimeSection: '12.6', palace: 'Tài Bạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.12.6 Cơ–Lương Thìn', branch: 'Thìn',
    majors: [{ name: 'Thiên Cơ', br: 'Miếu' }, { name: 'Thiên Lương', br: 'Vượng' }],
    expectText: /Thiên Cơ.*Thiên Lương/i, blocker: 'tuan',
  },
  {
    idx: 31, csvSection: 'II.12.11', runtimeSection: '12.11', palace: 'Tài Bạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.12.11 Tử–Tướng Thìn', branch: 'Thìn',
    majors: [{ name: 'Tử Vi', br: 'Đắc' }, { name: 'Thiên Tướng', br: 'Đắc' }],
    expectText: /Tử Vi.*Thiên Tướng/i, blocker: 'kinh',
  },
  {
    idx: 32, csvSection: 'II.12.11', runtimeSection: '12.11', palace: 'Tài Bạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.12.11 Liêm–Tướng Tý', branch: 'Tý',
    majors: [{ name: 'Liêm Trinh', br: 'Vượng' }, { name: 'Thiên Tướng', br: 'Miếu' }],
    expectText: /Liêm Trinh.*Thiên Tướng/i, blocker: 'triet',
  },
  {
    idx: 33, csvSection: 'II.12.11', runtimeSection: '12.11', palace: 'Tài Bạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.12.11 Vũ–Tướng Dần', branch: 'Dần',
    majors: [{ name: 'Vũ Khúc', br: 'Đắc' }, { name: 'Thiên Tướng', br: 'Miếu' }],
    expectText: /Vũ Khúc.*Thiên Tướng/i, blocker: 'ky',
  },
  {
    idx: 34, csvSection: 'II.12.13', runtimeSection: '12.13', palace: 'Tài Bạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.12.13 Thất Sát solo Ngọ (Miếu)', branch: 'Ngọ',
    majors: [{ name: 'Thất Sát', br: 'Miếu' }],
    expectText: /Thất Sát/i, blocker: 'tuan',
  },
  {
    idx: 35, csvSection: 'II.12.13', runtimeSection: '12.1', palace: 'Tài Bạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.12.13/12.1 Tử–Sát Tỵ', branch: 'Tỵ',
    majors: [{ name: 'Tử Vi', br: 'Vượng' }, { name: 'Thất Sát', br: 'Đắc' }],
    expectText: /Tử Vi.*Thất Sát/i, blocker: 'kinh',
  },
  {
    idx: 36, csvSection: 'II.12.13', runtimeSection: '12.2', palace: 'Tài Bạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.12.13/12.2 Liêm–Sát Sửu', branch: 'Sửu',
    majors: [{ name: 'Liêm Trinh', br: 'Đắc' }, { name: 'Thất Sát', br: 'Đắc' }],
    expectText: /Liêm Trinh.*Thất Sát/i, blocker: 'triet',
  },
  {
    idx: 37, csvSection: 'II.12.13', runtimeSection: '12.13', palace: 'Tài Bạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.12.13 Vũ–Sát Mão', branch: 'Mão',
    majors: [{ name: 'Vũ Khúc', br: 'Đắc' }, { name: 'Thất Sát', br: 'Hãm' }],
    expectText: /Vũ Khúc.*Thất Sát/i, blocker: 'ky',
  },
  {
    idx: 38, csvSection: 'II.12.50', runtimeSection: '12.23', palace: 'Tài Bạch', topic: 'tai-dien', chapterId: 'tai-dien',
    surface: 'wealth', label: 'II.12.50 Thái Tuế–Đà La–Hóa Kỵ Thìn', branch: 'Thìn',
    majors: [{ name: 'Thiên Phủ', br: 'Đắc' }],
    minors: [{ name: 'Thái Tuế' }, { name: 'Đà La' }, { name: 'Hóa Kỵ', sihua: 'Hóa Kỵ' }],
    expectText: /mục 12\.50.*tranh chấp tiền bạc/i, blocker: 'removeDaLa',
  },

  // ── Phu Thê (7) ──
  {
    idx: 39, csvSection: 'II.14.1', runtimeSection: '14.1', palace: 'Phu Thê', topic: 'phu-the', chapterId: 'tinh-cam',
    surface: 'reviewedCard', label: 'II.14.1 Tử–Phá Sửu', branch: 'Sửu',
    majors: [{ name: 'Tử Vi', br: 'Đắc' }, { name: 'Phá Quân', br: 'Vượng' }],
    expectText: /mục 14\.1/i, blocker: 'tuan',
  },
  {
    idx: 40, csvSection: 'II.14.4', runtimeSection: '14.4', palace: 'Phu Thê', topic: 'phu-the', chapterId: 'tinh-cam',
    surface: 'reviewedCard', label: 'II.14.4 Vũ–Phủ Tý', branch: 'Tý',
    majors: [{ name: 'Vũ Khúc', br: 'Vượng' }, { name: 'Thiên Phủ', br: 'Miếu' }],
    expectText: /mục 14\.4/i, blocker: 'kinh',
  },
  {
    idx: 41, csvSection: 'II.14.4', runtimeSection: '14.4', palace: 'Phu Thê', topic: 'phu-the', chapterId: 'tinh-cam',
    surface: 'reviewedCard', label: 'II.14.4 Vũ–Tham Sửu', branch: 'Sửu',
    majors: [{ name: 'Vũ Khúc', br: 'Miếu' }, { name: 'Tham Lang', br: 'Miếu' }],
    expectText: /mục 14\.4/i, blocker: 'triet',
  },
  {
    idx: 42, csvSection: 'II.14.6', runtimeSection: '14.6', palace: 'Phu Thê', topic: 'phu-the', chapterId: 'tinh-cam',
    surface: 'reviewedCard', label: 'II.14.6 Cơ–Cự Mão', branch: 'Mão',
    majors: [{ name: 'Thiên Cơ', br: 'Miếu' }, { name: 'Cự Môn', br: 'Miếu' }],
    expectText: /mục 14\.6/i, blocker: 'ky',
  },
  {
    idx: 43, csvSection: 'II.14.6', runtimeSection: '14.6', palace: 'Phu Thê', topic: 'phu-the', chapterId: 'tinh-cam',
    surface: 'reviewedCard', label: 'II.14.6 Cơ–Lương Thìn', branch: 'Thìn',
    majors: [{ name: 'Thiên Cơ', br: 'Miếu' }, { name: 'Thiên Lương', br: 'Vượng' }],
    expectText: /mục 14\.6/i, blocker: 'tuan',
  },
  {
    idx: 44, csvSection: 'II.14.11', runtimeSection: '14.1', palace: 'Phu Thê', topic: 'phu-the', chapterId: 'tinh-cam',
    surface: 'reviewedCard', label: 'II.14.11/14.1 Tử–Tướng Thìn', branch: 'Thìn',
    majors: [{ name: 'Tử Vi', br: 'Đắc' }, { name: 'Thiên Tướng', br: 'Đắc' }],
    expectText: /mục 14\.1/i, blocker: 'kinh',
  },
  {
    idx: 45, csvSection: 'II.14.13', runtimeSection: '14.2', palace: 'Phu Thê', topic: 'phu-the', chapterId: 'tinh-cam',
    surface: 'reviewedCard', label: 'II.14.13/14.2 Liêm–Sát Sửu', branch: 'Sửu',
    majors: [{ name: 'Liêm Trinh', br: 'Đắc' }, { name: 'Thất Sát', br: 'Đắc' }],
    expectText: /mục 14\.2/i, blocker: 'triet',
  },
];

function hasBranchMatch(
  bundle: WebFullBundle,
  c: LegacyBranchCase,
): { matched: boolean; text: string } {
  const chapters = buildContinuousReadingChapters(bundle, PROFILE);
  const ch = chapters.find((x) => x.id === c.chapterId);
  if (!ch) return { matched: false, text: '' };
  if (c.surface === 'selfSource') {
    const sr = ch.selfReading;
    return { matched: Boolean(sr && sr.source.includes(`mục ${c.runtimeSection}`)), text: sr ? `${sr.reading} ${sr.source}` : '' };
  }
  if (c.surface === 'selfFocus') {
    const n = ch.notes.find((x) => x.palace === c.palace && x.section === c.runtimeSection);
    return { matched: Boolean(n), text: n ? `${n.placementVi} ${n.meaning} ${n.flipConditionVi} ${n.source}` : '' };
  }
  if (c.surface === 'wealth') {
    const w = ch.wealth.find((x) => x.palace === c.palace && x.section === c.runtimeSection);
    if (c.csvSection === 'II.12.50') {
      const ok = Boolean(w && /mục 12\.50/.test(w.reading));
      return { matched: ok, text: w ? `${w.placementVi} ${w.reading} ${w.flipConditionVi} ${w.source}` : '' };
    }
    return { matched: Boolean(w), text: w ? `${w.placementVi} ${w.reading} ${w.flipConditionVi} ${w.source}` : '' };
  }
  if (c.surface === 'careerNote') {
    const n = ch.notes.find((x) => x.palace === c.palace && x.section === c.runtimeSection);
    return { matched: Boolean(n), text: n ? `${n.placementVi} ${n.meaning} ${n.flipConditionVi} ${n.source}` : '' };
  }
  const rc = ch.reviewedCard;
  const ok = Boolean(rc && rc.scholarlyBasis.sourceNoteVi?.includes(`mục ${c.runtimeSection}`));
  return {
    matched: ok,
    text: rc ? `${rc.oneLineSummaryVi} ${rc.deepParagraphsVi.join(' ')} ${rc.scholarlyBasis.sourceNoteVi ?? ''}` : '',
  };
}

describe('All 45 Legacy Integrated-But-Untested Tân Biên Branches (tich_hop=yes, kiem_thu=no -> kiem_thu=yes)', () => {
  it('covers exactly 45 distinct legacy rows (5 Phúc Đức + 12 Điền Trạch + 8 Quan Lộc + 13 Tài Bạch + 7 Phu Thê)', () => {
    expect(LEGACY_45_CASES).toHaveLength(45);
    const counts = LEGACY_45_CASES.reduce<Record<string, number>>((acc, c) => {
      acc[c.palace] = (acc[c.palace] ?? 0) + 1;
      return acc;
    }, {});
    expect(counts).toEqual({
      'Phúc Đức': 5,
      'Điền Trạch': 12,
      'Quan Lộc': 8,
      'Tài Bạch': 13,
      'Phu Thê': 7,
    });
  });

  it.each(LEGACY_45_CASES)(
    '#$idx $label — positive WASM+DOM render, Server parity, counterfactual blocker flip, VCD non-promotion & unknown-hour abstention',
    (c) => {
      // 1. Positive placement on real WASM base
      const b = cleanBase();
      resetPalace(
        b,
        c.palace,
        c.branch,
        c.majors.map((m) => star(m.name, true, m.br ?? 'Miếu', m.sihua ?? null)),
        (c.minors ?? []).map((m) => star(m.name, false, null, m.sihua ?? null)),
      );

      const pos = hasBranchMatch(b, c);
      expect(pos.matched, `${c.label} positive buildContinuousReadingChapters match`).toBe(true);
      expect(pos.text, `${c.label} expected prose`).toMatch(c.expectText);
      expect(pos.text, `${c.label} zero forbidden prose`).not.toMatch(FORBIDDEN_PROSE_RE);

      // Server 1-to-1 parity check
      const pkt = buildReadingEvidencePacket(b, c.topic);
      expect(
        pkt.matchedRules.some((r: { section: string; palace: string }) => r.palace === c.palace && r.section === `II.${c.runtimeSection}`),
        `${c.label} server matchedRules parity`,
      ).toBe(true);
      if (c.csvSection === 'II.12.50') {
        expect(pkt.allowedSourceIds).toContain('TB-II.12.50');
      }

      // DOM render check in PlainReadingView
      show(b);
      const chapterEl = screen.getByTestId(`continuous-chapter-${c.chapterId}`);
      expect(chapterEl.textContent ?? '', `${c.label} DOM text`).toMatch(c.expectText);
      if (c.surface === 'selfSource') {
        expect(within(chapterEl).getByTestId('self-source-reading')).toBeTruthy();
      } else if (c.surface === 'selfFocus') {
        expect(within(chapterEl).getByTestId(`self-focus-source-${c.runtimeSection}`)).toBeTruthy();
      } else if (c.surface === 'wealth') {
        expect(within(chapterEl).getByTestId(`wealth-source-${c.runtimeSection}`)).toBeTruthy();
      } else if (c.surface === 'careerNote') {
        expect(within(chapterEl).getByTestId(`career-relationship-source-${c.runtimeSection}`)).toBeTruthy();
      } else {
        const srcBox = within(chapterEl).getByTestId('reviewed-card-source');
        expect(srcBox).toBeTruthy();
        for (const m of c.majors) {
          expect(srcBox.textContent ?? '').toContain(m.name);
        }
      }
      cleanup();

      // 2. Single-condition counterfactual blocker flip turns branch OFF
      const blocked = structuredClone(b);
      const bp = blocked.activeSheet.palacesByBranch.find((p) => p.palaceName === c.palace)!;
      if (c.blocker === 'tuan') bp.tuanTrung = true;
      else if (c.blocker === 'triet') bp.trietLo = true;
      else if (c.blocker === 'kinh') bp.minorStars.push(star('Kình Dương', false, 'Đắc'));
      else if (c.blocker === 'ky') bp.minorStars.push(star('Hóa Kỵ', false, 'Bình', 'Hóa Kỵ'));
      else if (c.blocker === 'removeDaLa') {
        bp.minorStars = bp.minorStars.filter((s) => s.name !== 'Đà La');
      }
      expect(hasBranchMatch(blocked, c).matched, `${c.label} blocked by ${c.blocker}`).toBe(false);
      if (c.csvSection === 'II.6.1.5') {
        // Specific flip check: adding Hóa Kỵ to Nhật–Nguyệt Sửu flips 6.1.5 -> 6.1.43!
        const chFlip = buildContinuousReadingChapters(blocked, PROFILE).find((x) => x.id === 'ban-than')!;
        expect(chFlip.notes.some((n) => n.section === '6.1.43')).toBe(true);
      }
      if (c.csvSection === 'II.12.50') {
        // Removing Đà La drops 12.50 while keeping 12.23; adding Tuần blocks 12.23 + 12.50 completely
        const pktNoDaLa = buildReadingEvidencePacket(blocked, 'tai-dien');
        expect(pktNoDaLa.allowedSourceIds).not.toContain('TB-II.12.50');
        const bTuan = structuredClone(b);
        bTuan.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Tài Bạch')!.tuanTrung = true;
        expect(hasBranchMatch(bTuan, c).matched).toBe(false);
        expect(buildReadingEvidencePacket(bTuan, 'tai-dien').matchedRules.some((r: { section: string }) => r.section === 'II.12.23')).toBe(false);
      }

      // 3. VCD borrowed stars NEVER fire direct pair/solo rules (except minor-star 12.50 where Hóa Kỵ is removed)
      if (c.csvSection !== 'II.12.50') {
        const vcd = structuredClone(b);
        const vp = vcd.activeSheet.palacesByBranch.find((p) => p.palaceName === c.palace)!;
        vp.borrowedMajorStars = structuredClone(vp.majorStars);
        vp.majorStars = [];
        vp.voChinhDieu = true;
        expect(hasBranchMatch(vcd, c).matched, `${c.label} VCD borrowed non-promotion`).toBe(false);
      }

      // 4. Unknown-hour abstention (effectiveShichenBranch=null + isInvariantMasked=true)
      const unk = structuredClone(b);
      unk.effectiveShichenBranch = null;
      unk.activeSheet.isInvariantMasked = true;
      expect(hasBranchMatch(unk, c).matched, `${c.label} unknown-hour abstains`).toBe(false);
      show(unk, true);
      expect(screen.queryByTestId(`continuous-chapter-${c.chapterId}`)).toBeNull();
      expect(screen.getByTestId('plain-three-pillars')).toBeTruthy();
      cleanup();
    },
  );

  it('organically hits real WASM charts across all 5 legacy palaces without synthetic star injection', () => {
    const organicHits = new Set<string>();
    const organicPalaces = new Set<string>();
    const samples: Array<[number, number, number, number]> = [
      [1995, 9, 15, 18], // II.6.1.1 Tử–Phủ Phúc Đức
      [1995, 3, 15, 12], // II.7.2 Liêm–Tướng Điền Trạch
      [1984, 4, 5, 8],
      [1988, 7, 19, 12],
      [1990, 1, 5, 16],
      [1993, 10, 19, 20],
      [1997, 4, 5, 0],
      [1986, 8, 12, 4],
      [1991, 5, 21, 14],
      [1994, 11, 8, 6],
    ];
    for (const [y, m, d, h] of samples) {
      const b = cast(y, m, d, h, 'male');
      for (const c of LEGACY_45_CASES) {
        if (hasBranchMatch(b, c).matched) {
          organicHits.add(`${c.palace}:${c.csvSection}`);
          organicPalaces.add(c.palace);
        }
      }
    }
    expect(organicHits.size).toBeGreaterThanOrEqual(8);
    expect([...organicPalaces].sort()).toEqual(
      ['Điền Trạch', 'Phu Thê', 'Phúc Đức', 'Quan Lộc', 'Tài Bạch'].sort(),
    );
  });
});
