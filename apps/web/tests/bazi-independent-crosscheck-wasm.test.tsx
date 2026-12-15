/** @vitest-environment jsdom */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import {
  evaluateCareerCrossCheck,
  evaluateRelationshipCrossCheck,
} from '../src/components/plain-reading/baziCrossCheck';
import { buildContinuousReadingChapters } from '../src/components/plain-reading/continuousReadingChapters';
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

describe('Batch 3: Independent Bát Tự cross-check on Career & Relationships via WASM + DOM', () => {
  it('Career: proves cùng hướng (steady & friction), khác hướng (both ways), and thiếu căn cứ on real synthetic WASM charts', () => {
    const careerCases = [
      { label: 'Cùng hướng (ổn định)', date: [1991, 1, 12, 22] as const, expected: 'cung_huong', labelRe: /Cùng hướng/i, baziRe: /Chính Quan/i },
      { label: 'Cùng hướng (trắc trở)', date: [1992, 5, 5, 0] as const, expected: 'cung_huong', labelRe: /Cùng hướng/i, baziRe: /Chính Ấn.*Tài|Ấn.*Tài/i },
      { label: 'Khác hướng (Tử Vi trắc trở vs Bát Tự ổn định)', date: [1990, 1, 25, 4] as const, expected: 'khac_huong', labelRe: /Khác hướng/i, baziRe: /Chính Ấn.*Chính Quan|Quan.*Ấn/i },
      { label: 'Khác hướng (Tử Vi ổn định vs Bát Tự hình/xung tháng)', date: [1992, 7, 5, 12] as const, expected: 'khac_huong', labelRe: /Khác hướng/i, baziRe: /tự hình|hình/i },
      { label: 'Thiếu căn cứ (phản ví dụ 1994-06-04 04:00)', date: [1994, 6, 4, 4] as const, expected: 'thieu_can_cu', labelRe: /Thiếu căn cứ/i, baziRe: /Tử Bình Chân Thuyên/i },
      { label: 'Thiếu căn cứ (xung + hợp cùng chạm chi tháng)', date: [1990, 7, 5, 16] as const, expected: 'thieu_can_cu', labelRe: /Thiếu căn cứ/i, baziRe: /hội hợp|chưa đủ/i },
    ];

    for (const item of careerCases) {
      const bundle = cast(item.date[0], item.date[1], item.date[2], item.date[3]);
      const chapters = buildContinuousReadingChapters(bundle, PROFILE);
      const careerChapter = chapters.find((c) => c.id === 'nghe')!;
      const cross = evaluateCareerCrossCheck(bundle, careerChapter.reviewedCard, careerChapter.notes, true);
      expect(cross, item.label).toBeDefined();
      expect(cross!.verdict, item.label).toBe(item.expected);
      expect(cross!.verdictLabelVi, item.label).toMatch(item.labelRe);
      expect(cross!.baziSourceVi, item.label).toContain('Tử Bình Chân Thuyên');
      expect(cross!.baziSourceVi, item.label).not.toContain('Tân Biên');
      expect(cross!.baziSummaryVi, item.label).not.toContain('Tân Biên');
      expect(`${cross!.baziSummaryVi} ${cross!.comparisonSummaryVi}`, item.label).toMatch(item.baziRe);
      expect(`${cross!.baziSummaryVi} ${cross!.comparisonSummaryVi}`).not.toMatch(/lá số tốt|lá số xấu|chắc chắn thành công|chắc chắn giàu/i);

      show(bundle);
      const careerEl = screen.getByTestId('continuous-chapter-nghe');
      const box = within(careerEl).getByTestId('career-bazi-crosscheck');
      expect(box.textContent).toMatch(item.labelRe);
      expect(box.textContent).toContain('Tử Bình Chân Thuyên');
      cleanup();
    }
  }, 60000);

  it('Relationships: proves cùng hướng, khác hướng (both ways), and thiếu căn cứ on real synthetic WASM charts', () => {
    const relCases = [
      { label: 'Cùng hướng (va chạm)', date: [1990, 3, 15, 0] as const, expected: 'cung_huong', labelRe: /Cùng hướng/i, baziRe: /hình|Tý.*Mão|Mão.*Tý/i },
      { label: 'Khác hướng (Tử Vi hòa hợp vs Bát Tự xung chi ngày)', date: [1991, 9, 5, 8] as const, expected: 'khac_huong', labelRe: /Khác hướng/i, baziRe: /lục xung|Dần.*Thân|Thân.*Dần/i },
      { label: 'Khác hướng (Tử Vi va chạm vs Bát Tự cung phối ngẫu trợ dụng thần)', date: [1990, 7, 15, 8] as const, expected: 'khac_huong', labelRe: /Khác hướng/i, baziRe: /Chính Quan|Thiên Ấn/i },
      { label: 'Thiếu căn cứ (nguyệt lệnh – chi ngày chưa thuộc cặp thành/bại trực tiếp)', date: [1990, 7, 5, 4] as const, expected: 'thieu_can_cu', labelRe: /Thiếu căn cứ/i, baziRe: /Tử Bình Chân Thuyên/i },
    ];

    for (const item of relCases) {
      const bundle = cast(item.date[0], item.date[1], item.date[2], item.date[3]);
      const chapters = buildContinuousReadingChapters(bundle, PROFILE);
      const relChapter = chapters.find((c) => c.id === 'tinh-cam')!;
      const cross = evaluateRelationshipCrossCheck(bundle, relChapter.reviewedCard, relChapter.notes, true);
      expect(cross, item.label).toBeDefined();
      expect(cross!.verdict, item.label).toBe(item.expected);
      expect(cross!.verdictLabelVi, item.label).toMatch(item.labelRe);
      expect(cross!.baziSourceVi, item.label).toContain('Tử Bình Chân Thuyên');
      expect(cross!.baziSourceVi, item.label).not.toContain('Tân Biên');
      expect(cross!.baziSummaryVi, item.label).not.toContain('Tân Biên');
      expect(`${cross!.baziSummaryVi} ${cross!.comparisonSummaryVi}`, item.label).toMatch(item.baziRe);
      expect(`${cross!.baziSummaryVi} ${cross!.comparisonSummaryVi}`).not.toMatch(/chắc chắn ly hôn|số tốt|số xấu/i);

      show(bundle);
      const relEl = screen.getByTestId('continuous-chapter-tinh-cam');
      const box = within(relEl).getByTestId('relationship-bazi-crosscheck');
      expect(box.textContent).toMatch(item.labelRe);
      expect(box.textContent).toContain('Tử Bình Chân Thuyên');
      cleanup();
    }
  }, 60000);

  it('keeps Bát Tự evaluation independent of Tử Vi mutations, detects clashes without interaction catalog, and suppresses on unknown hour', () => {
    // 1. Mutating Tử Vi Quan Lộc does NOT alter Bát Tự's independent career direction/summary
    const base = cast(1991, 1, 12, 22);
    const chBase = buildContinuousReadingChapters(base, PROFILE).find((c) => c.id === 'nghe')!;
    const crossA = evaluateCareerCrossCheck(base, chBase.reviewedCard, chBase.notes, true)!;
    expect(crossA.verdict).toBe('cung_huong');

    const alteredTuVi = structuredClone(base);
    const ql = alteredTuVi.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Quan Lộc')!;
    ql.branchIndex = 3;
    ql.branchVi = 'Mão';
    ql.majorStars[0]!.brightness = 'Hãm';
    const chAlt = buildContinuousReadingChapters(alteredTuVi, PROFILE).find((c) => c.id === 'nghe')!;
    const crossB = evaluateCareerCrossCheck(alteredTuVi, chAlt.reviewedCard, chAlt.notes, true)!;
    expect(crossB.baziDirection).toBe(crossA.baziDirection);
    expect(crossB.baziSummaryVi).toBe(crossA.baziSummaryVi);
    expect(crossB.verdict).toBe('khac_huong');

    // 2. Removing interactions catalog STILL detects deterministic 4-pillar Lục Xung on day branch (1991-09-05 08:00)
    const relClash = cast(1991, 9, 5, 8);
    relClash.bazi.interactions = undefined;
    const relCh = buildContinuousReadingChapters(relClash, PROFILE).find((c) => c.id === 'tinh-cam')!;
    const relCross = evaluateRelationshipCrossCheck(relClash, relCh.reviewedCard, relCh.notes, true)!;
    expect(relCross.verdict).toBe('khac_huong');
    expect(relCross.baziSummaryVi).toMatch(/lục xung/i);

    // 3. Unknown hour suppresses cross-check completely
    const noHour = structuredClone(base);
    noHour.effectiveShichenBranch = null;
    expect(evaluateCareerCrossCheck(noHour, chBase.reviewedCard, chBase.notes, false)).toBeUndefined();
    show(noHour);
    expect(screen.queryByTestId('career-bazi-crosscheck')).toBeNull();
    expect(screen.queryByTestId('relationship-bazi-crosscheck')).toBeNull();
  });
});
