/** @vitest-environment jsdom */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import { createElement } from 'react';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { annualFocusReadings } from '../src/components/plain-reading/annualFocusReadings';
import { annualScopeReading } from '../src/components/plain-reading/annualScopeReading';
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

function cast(year: number, month: number, day: number, hour: number, targetYear = 2026): WebFullBundle {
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
    targetYear,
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

const FORBIDDEN_MEDICAL_RE = /bệnh tim|ung thư|điều trị|phẫu thuật|tự tử|vô sinh|dạ dày|bệnh trĩ|đau bụng|bệnh mắt|sẹo|vết thương|nên ăn|nên tránh|nên làm|uống thuốc|khám bệnh/i;

describe('Slice C: Tật Ách cultural-only boundary (zero disease/organ/medical claims)', () => {
  it('surfaces factual Tật Ách branch + direct resident stars + cultural boundary + abstention without any medical claims', () => {
    // 1995-06-15 02:00: Tật Ách at Tý with Liêm Trinh & Thiên Tướng (II.11.2.9 must stay strictly abstained)
    const ttHealth = cast(1995, 6, 15, 2);
    const chapters = buildContinuousReadingChapters(ttHealth, PROFILE);
    const healthCh = chapters.find((c) => c.id === 'suc-khoe')!;
    expect(healthCh.supported).toBe(false);
    expect(healthCh.healthBranchVi).toBe('Tý');
    expect(healthCh.healthFactualVi).toContain('Tý');
    expect(healthCh.healthFactualVi).toContain('Liêm Trinh');
    expect(healthCh.healthFactualVi).toContain('Thiên Tướng');
    expect(healthCh.abstentionVi).toMatch(/^Chưa có quy tắc nguồn đã rà cho Tật Ách/);

    show(ttHealth);
    const section = screen.getByTestId('continuous-chapter-suc-khoe');
    const facts = within(section).getByTestId('health-cultural-facts');
    expect(facts.textContent).toContain('Tý');
    expect(facts.textContent).toContain('Liêm Trinh');
    expect(facts.textContent).toContain('Thiên Tướng');
    expect(within(section).getByTestId('chapter-abstention-suc-khoe').textContent).toMatch(/Chưa có quy tắc nguồn đã rà/i);
    expect(section.textContent).toMatch(/không dùng để chẩn đoán/i);
    expect(section.textContent).toContain('phần II mục 11');
    expect(section.textContent).not.toMatch(FORBIDDEN_MEDICAL_RE);
    cleanup();

    // Mutated with Thất Sát + Hóa Kỵ or Vô Chính Diệu: MUST still abstain cleanly with zero medical text
    const satKy = structuredClone(ttHealth);
    const tatAch = satKy.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Tật Ách')!;
    tatAch.majorStars = [{ name: 'Thất Sát', isMajor: true, elementVi: 'Kim', brightness: 'Miếu', sihuaTransform: null }];
    tatAch.minorStars = [{ name: 'Hóa Kỵ', isMajor: false, elementVi: 'Thủy', brightness: null, sihuaTransform: null }];
    show(satKy);
    const satSection = screen.getByTestId('continuous-chapter-suc-khoe');
    expect(within(satSection).getByTestId('health-cultural-facts').textContent).toContain('Thất Sát');
    expect(within(satSection).getByTestId('chapter-abstention-suc-khoe')).toBeTruthy();
    expect(satSection.textContent).not.toMatch(FORBIDDEN_MEDICAL_RE);
    cleanup();

    const vcd = structuredClone(ttHealth);
    const tatVcd = vcd.activeSheet.palacesByBranch.find((p) => p.palaceName === 'Tật Ách')!;
    tatVcd.borrowedMajorStars = [...tatVcd.majorStars];
    tatVcd.majorStars = [];
    tatVcd.voChinhDieu = true;
    show(vcd);
    const vcdFacts = screen.getByTestId('health-cultural-facts').textContent ?? '';
    expect(vcdFacts).toContain('Vô Chính Diệu');
    expect(vcdFacts).toContain('sao mượn');
    expect(screen.getByTestId('continuous-chapter-suc-khoe').textContent).not.toMatch(FORBIDDEN_MEDICAL_RE);
    cleanup();
  });
});

describe('Slice C: Theo năm Part III sibling focus-star notes (III.3.2.11 & III.3.2.13) via WASM + DOM', () => {
  const annualCases = [
    { label: 'III.3.2.11 Thiên Tướng Miếu Đại hạn Dần', date: [1990, 3, 25, 8] as const, section: 'III.3.2.11', star: 'Thiên Tướng', branch: 'Dần', meaningRe: /thuận nhịp|mưu sự|nửa sau/i },
    { label: 'III.3.2.11 Thiên Tướng Vượng Tiểu hạn Thìn', date: [1990, 3, 5, 16] as const, section: 'III.3.2.11', star: 'Thiên Tướng', branch: 'Thìn', meaningRe: /thuận nhịp|mưu sự|nửa sau/i },
    { label: 'III.3.2.11 Thiên Tướng Hãm Đại hạn Mão (sạch sát tinh)', date: [1990, 11, 15, 20] as const, section: 'III.3.2.11', star: 'Thiên Tướng', branch: 'Mão', meaningRe: /không đáng lo ngại/i },
    { label: 'III.3.2.13 Thất Sát Miếu Đại hạn Tý', date: [1990, 3, 15, 12] as const, section: 'III.3.2.13', star: 'Thất Sát', branch: 'Tý', meaningRe: /hòa khí|việc trọng tâm/i },
    { label: 'III.3.2.13 Thất Sát Miếu Tiểu hạn Tý', date: [1994, 7, 5, 4] as const, section: 'III.3.2.13', star: 'Thất Sát', branch: 'Tý', meaningRe: /hòa khí|việc trọng tâm/i },
  ];

  it.each(annualCases)('$label preserves byte-identical annualScopeReading and renders Part III focus note with placement & flip conditions', ({ date, section, star, branch, meaningRe }) => {
    const bundle = cast(date[0], date[1], date[2], date[3]);
    const baselineScope = annualScopeReading(bundle)!;
    expect(baselineScope).toBeDefined();

    const notes = annualFocusReadings(bundle);
    const matched = notes.find((n) => n.section === section);
    expect(matched).toBeDefined();
    expect(matched!.placementVi).toContain(star);
    expect(matched!.placementVi).toContain(branch);
    expect(matched!.flipConditionVi).toMatch(/Điều kiện làm đổi lời luận/i);
    expect(matched!.source).toContain('phần III mục');
    expect(matched!.source).not.toMatch(/3\.2\.1[678]/);
    expect(matched!.meaning).toMatch(meaningRe);
    expect(matched!.meaning).not.toMatch(/mạnh hơn|chắc chắn|tốt|xấu|tai nạn|chết|bệnh/i);

    show(bundle);
    const chapter = screen.getByTestId('continuous-chapter-theo-nam');
    // annual-scope-reading stays byte-identical
    expect(within(chapter).getByTestId('annual-scope-reading').textContent).toBe(baselineScope.reading);
    const block = within(chapter).getByTestId(`annual-focus-source-${section}`);
    expect(block.textContent).toContain(star);
    expect(block.textContent).toContain(branch);
    expect(block.textContent).toMatch(/Điều kiện làm đổi lời luận/i);
    expect(block.textContent).not.toMatch(/3\.2\.1[678]/);
    cleanup();

    // Near-miss 1: Tuần Trung on the matched palace blocks the focus note while annualScopeReading stays intact
    const blockedTuan = structuredClone(bundle);
    const targetPalace = blockedTuan.activeSheet.palacesByBranch.find((p) => p.palaceName === matched!.palace)!;
    targetPalace.tuanTrung = true;
    expect(annualFocusReadings(blockedTuan).some((n) => n.section === section && n.palace === matched!.palace)).toBe(false);
    expect(annualScopeReading(blockedTuan)?.reading).toBe(baselineScope.reading);

    // Near-miss 2: Kình Dương blocks
    const blockedKinh = structuredClone(bundle);
    blockedKinh.activeSheet.palacesByBranch.find((p) => p.palaceName === matched!.palace)!.minorStars.push({
      name: 'Kình Dương', isMajor: false, elementVi: 'Kim', brightness: null, sihuaTransform: null,
    });
    expect(annualFocusReadings(blockedKinh).some((n) => n.section === section && n.palace === matched!.palace)).toBe(false);

    // Near-miss 3: Missing hour suppresses all
    const noHour = structuredClone(bundle);
    noHour.effectiveShichenBranch = null;
    expect(annualFocusReadings(noHour)).toEqual([]);
  }, 60000);

  it('strictly blocks Thất Sát Hãm nhập hạn (III.3.2.13), blocks Khôi–Hình on III.3.2.11 & Song Hao/Thiên Hình on III.3.2.13, and never cites missing III.3.2.16–18', () => {
    // Real WASM charts with Thất Sát Hãm in active Đại hạn (1991-07-05 00:00) and Tiểu hạn (1990-03-25 00:00)
    const hamDaiHan = cast(1991, 7, 5, 0);
    expect(annualFocusReadings(hamDaiHan).some((n) => n.section === 'III.3.2.13')).toBe(false);
    const hamTieuHan = cast(1990, 3, 25, 0);
    expect(annualFocusReadings(hamTieuHan).some((n) => n.section === 'III.3.2.13')).toBe(false);

    // Khôi + Hình together blocks III.3.2.11
    const ttChart = cast(1990, 3, 25, 8);
    const ttPalaceName = annualFocusReadings(ttChart).find((n) => n.section === 'III.3.2.11')!.palace;
    const withKhoiHinh = structuredClone(ttChart);
    const pTt = withKhoiHinh.activeSheet.palacesByBranch.find((p) => p.palaceName === ttPalaceName)!;
    pTt.minorStars.push(
      { name: 'Thiên Khôi', isMajor: false, elementVi: 'Hỏa', brightness: null, sihuaTransform: null },
      { name: 'Thiên Hình', isMajor: false, elementVi: 'Hỏa', brightness: null, sihuaTransform: null },
    );
    expect(annualFocusReadings(withKhoiHinh).some((n) => n.section === 'III.3.2.11' && n.palace === ttPalaceName)).toBe(false);

    // Đại Hao or Thiên Hình blocks III.3.2.13
    const tsChart = cast(1990, 3, 15, 12);
    const tsPalaceName = annualFocusReadings(tsChart).find((n) => n.section === 'III.3.2.13')!.palace;
    for (const blocker of ['Đại Hao', 'Tiểu Hao', 'Thiên Hình'] as const) {
      const blocked = structuredClone(tsChart);
      blocked.activeSheet.palacesByBranch.find((p) => p.palaceName === tsPalaceName)!.minorStars.push({
        name: blocker, isMajor: false, elementVi: 'Hỏa', brightness: null, sihuaTransform: null,
      });
      expect(annualFocusReadings(blocked).some((n) => n.section === 'III.3.2.13' && n.palace === tsPalaceName)).toBe(false);
    }

    // Missing luuNienSummary suppresses annualFocusReadings completely
    const noAnnual = structuredClone(tsChart);
    delete noAnnual.activeSheet.luuNienSummary;
    expect(annualFocusReadings(noAnnual)).toEqual([]);
  });
});
