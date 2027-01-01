import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExpertHandbookTab } from '../src/components/expert/ExpertHandbookTab';
import { ExpertOverviewTab } from '../src/components/expert/ExpertOverviewTab';
import type { WebExpertReportViewModel } from '../src/types/viewModels';
import * as api from '../src/lib/apiClient';
import { createMockBundle } from './fixtures/mockBundle';

function createAnnualFocusReport(targetYear: number): WebExpertReportViewModel {
  const yearCanChiVi = targetYear === 2027 ? 'Đinh Mùi' : targetYear === 2028 ? 'Mậu Thân' : 'Bính Ngọ';
  const nominalAge = targetYear - 2006 + 1;

  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear,
    nominalAge,
    headline: {
      archetypeTitleVi: 'Cơ Nguyệt Đồng Lương · Khéo mưu lược và vững chuyên môn',
      oneMinuteVerdictVi: 'Cung Mệnh sáng giúp bạn có tư duy mạch lạc.',
      cucMenhPlainVi: 'Cục sinh Bản Mệnh.',
      activeDaiHanSummaryVi: 'Đang ở đại hạn 14–23 tuổi tại cung Phụ Mẫu.',
      tuHuyetAlert: {
        palaceName: 'Nô Bộc',
        branchVi: 'Ngọ',
        branchIndex: 6,
        score: 44,
        riskPercent: 56,
        headlineVi: 'Điểm cần lưu tâm nhất: Cung Nô Bộc (Ngọ)',
        plainReasonVi: 'Tụ sát tinh nên cần cẩn trọng khi hùn hạp.',
        remedyVi: 'Minh bạch giấy tờ và không đứng tên bảo lãnh.',
        sourceVi: 'Tử Vi Đẩu Số Toàn Thư',
      },
    },
    sixAspects: [],
    pastYears: [],
    palaceScores: [
      'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
    ].map((branchVi, idx) => ({
      branchIndex: idx,
      branchVi,
      palaceName: [
        'Tật Ách', 'Tài Bạch', 'Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Phu Thê',
        'Nô Bộc', 'Thiên Di', 'Điền Trạch', 'Quan Lộc', 'Huynh Đệ', 'Tử Tức',
      ][idx]!,
      score: idx === 6 ? 44 : 72,
      tierVi: idx === 6 ? 'Báo Động' : 'Thuận Lợi',
      isVoChinhDieu: false,
      effectiveMajorStars: ['Thiên Cơ (Miếu)'],
      catStars: ['Văn Xương'],
      satStars: idx === 6 ? ['Kình Dương'] : [],
      externalSupports: [],
      externalPressures: [],
      tuanTrietFlags: [],
      summaryVi: 'Tóm tắt cung.',
    })),
    monthlyWave: Array.from({ length: 12 }, (_, idx) => ({
      lunarMonth: idx + 1,
      branchIndex: idx,
      branchVi: 'Dần',
      palaceName: 'Mệnh',
      score: idx === 1 ? 88 : idx === 2 ? 42 : 66,
      tag: idx === 1 ? 'DINH_LOC' : idx === 2 ? 'DAY_HAN' : 'BINH',
      sihuaTags: ['L.Nguyệt Hóa Lộc'],
      headlineVi: `Tháng ${idx + 1} ÂL · Cung Mệnh (Dần)`,
      plainSummaryVi: `Tóm lược đời thường kỳ ${idx + 1}.`,
      expertDetailVi: `Phân tích chuyên sâu Lưu Nguyệt kỳ ${idx + 1}.`,
      nenLamVi: ['Ưu tiên việc cốt lõi.'],
      canTranhVi: ['Tránh nóng vội.'],
    })),
    annualTransitSummary: {
      targetYear,
      yearCanChiVi,
      nominalAge,
      luuNienPalaceName: 'Tài Bạch',
      luuNienBranchIndex: 1,
      luuNienBranchVi: 'Sửu',
      tieuHanPalaceName: 'Quan Lộc',
      tieuHanBranchIndex: 9,
      tieuHanBranchVi: 'Dậu',
      luuNienSihua: [
        {
          transform: 'Hóa Lộc',
          starName: 'Thái Âm',
          palaceName: 'Điền Trạch',
          branchIndex: 8,
          branchVi: 'Thân',
        },
        {
          transform: 'Hóa Kỵ',
          starName: 'Cự Môn',
          palaceName: 'Nô Bộc',
          branchIndex: 6,
          branchVi: 'Ngọ',
        },
      ],
      brightestMonths: [
        {
          lunarMonth: 2,
          palaceName: 'Mệnh',
          branchVi: 'Dần',
          score: 88,
          reasonVi: 'Đỉnh Lộc hội cát hóa, thuận lợi bứt phá tài chính.',
        },
        {
          lunarMonth: 8,
          palaceName: 'Điền Trạch',
          branchVi: 'Thân',
          score: 81,
          reasonVi: 'Tháng thuận tích lũy tài sản và ổn định nguồn thu.',
        },
      ],
      defensiveMonths: [
        {
          lunarMonth: 3,
          palaceName: 'Phụ Mẫu',
          branchVi: 'Mão',
          score: 42,
          reasonVi: 'Đáy Hạn cần giữ nhịp, tránh đầu tư mạo hiểm.',
        },
      ],
      plainSummaryVi: `Năm ${targetYear} trọng tâm xoay quanh dòng tiền và tích lũy bền vững.`,
      expertSummaryVi: `Lưu Niên ${yearCanChiVi} nhập cung Tài Bạch (Sửu), Lưu Hóa Lộc chiếu Điền Trạch.`,
    },
    chapters: (['ban-menh', 'su-nghiep', 'tai-san', 'tinh-duyen', 'suc-khoe', 'van-han'] as const).map(
      (id, idx) => ({
        id,
        number: idx + 1,
        shortTitleVi: `Chương ${idx + 1}`,
        titleVi: `Chương ${idx + 1} · Nội dung chuyên sâu`,
        hanSeal: ['命', '官', '財', '夫', '疾', '運'][idx]!,
        palacesLabelVi: 'Mệnh · Thân',
        layer1Practical: {
          bottomLineVi: `Kết luận chương ${idx + 1}.`,
          paragraphsVi: [`Đoạn phân tích chương ${idx + 1}.`],
          highlightsVi: ['Điểm nhấn 1'],
          doListVi: ['Việc nên ưu tiên'],
          dontListVi: ['Việc cần tránh'],
        },
        layer2Evidence: {
          focusPalaces: [
            {
              palaceName: 'Mệnh',
              branchIndex: 2,
              branchVi: 'Dần',
              relationVi: 'Bản Cung',
              keyStars: ['Thiên Cơ (Miếu)'],
              tuanTriet: [],
              sihuaTags: [],
            },
          ],
          matchedPatterns: [],
          classicalCitations: [],
        },
      }),
    ),
    daiHanRoadmap: [
      {
        index: 1,
        startAge: 14,
        endAge: 23,
        startYear: 2019,
        endYear: 2028,
        palaceName: 'Phụ Mẫu',
        branchIndex: 3,
        branchVi: 'Mão',
        score: 74,
        tone: 'TICH_LUY',
        verdictVi: 'Tích lũy',
        summaryVi: 'Đại vận 10 năm nền tảng.',
        isCurrent: true,
      },
    ],
    qaPresets: {
      topics: [],
      suggestedQuestions: [],
    },
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('Issue #21 — Dedicated Single-Year Focus (2027)', () => {
  it('does not show generic do and avoid blocks in the annual overview', () => {
    render(<ExpertOverviewTab bundle={createMockBundle()} report={createAnnualFocusReport(2027)} readingMode="expert"
      onInspectPalace={vi.fn()} onGoToHandbook={vi.fn()} onGoToQa={vi.fn()}
      onGoToRectification={vi.fn()} onChangeTargetYear={vi.fn()} />);
    expect(screen.queryByText(/^Nên làm(?: hôm nay)?$/)).toBeNull();
    expect(screen.queryByText(/^Cần tránh$/)).toBeNull();
    expect(screen.queryByTestId('daily-briefing-story-btn')).toBeNull();
  });
  it('promotes annual-focus-section above daily-briefing-card for non-current targetYear and wires quick switcher', () => {
    const currentYear = new Date().getFullYear();
    const nonCurrentYear = currentYear + 1;
    const altYear = currentYear + 2;
    const bundle = createMockBundle();
    const reportNext = createAnnualFocusReport(nonCurrentYear);
    const onChangeTargetYear = vi.fn();

    render(
      <ExpertOverviewTab
        bundle={bundle}
        report={reportNext}
        readingMode="plain"
        onInspectPalace={vi.fn()}
        onGoToHandbook={vi.fn()}
        onGoToQa={vi.fn()}
        onGoToRectification={vi.fn()}
        onChangeTargetYear={onChangeTargetYear}
      />,
    );

    const annualSection = screen.getByTestId('annual-focus-section');
    const dailyBriefing = screen.getByTestId('daily-briefing-card');

    // annual-focus-section MUST appear BEFORE daily-briefing-card in DOM order
    expect(
      annualSection.compareDocumentPosition(dailyBriefing) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // Custom year badge & reset button
    expect(screen.getByText(new RegExp(`Đang xem riêng năm ${nonCurrentYear}`, 'i'))).toBeTruthy();
    const resetBtn = screen.getByRole('button', { name: new RegExp(`Về năm ${currentYear}`, 'i') });
    expect(resetBtn).toBeTruthy();

    // Clicking a quick year pill calls onChangeTargetYear
    const pillAlt = screen.getByTestId(`annual-year-pill-${altYear}`);
    fireEvent.click(pillAlt);
    expect(onChangeTargetYear).toHaveBeenCalledWith(altYear);

    // Clicking reset button returns to current calendar year
    fireEvent.click(resetBtn);
    expect(onChangeTargetYear).toHaveBeenCalledWith(currentYear);
  });

  it('also leads with annual-focus-section when targetYear is the current calendar year', () => {
    const currentYear = new Date().getFullYear();
    const bundle = createMockBundle();
    const reportCurrent = createAnnualFocusReport(currentYear);

    render(
      <ExpertOverviewTab
        bundle={bundle}
        report={reportCurrent}
        readingMode="plain"
        onInspectPalace={vi.fn()}
        onGoToHandbook={vi.fn()}
        onGoToQa={vi.fn()}
        onGoToRectification={vi.fn()}
        onChangeTargetYear={vi.fn()}
      />,
    );

    const annualSection = screen.getByTestId('annual-focus-section');
    const dailyBriefing = screen.getByTestId('daily-briefing-card');

    // The year selector is always in the same place.
    expect(
      annualSection.compareDocumentPosition(dailyBriefing) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.queryByTestId('custom-year-badge')).toBeNull();
  });

  it('ranks T3 above T1 and displays Vietnam lunar month only for the current year', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-13T18:00:00Z'));
    const convert = vi.spyOn(api, 'convertCalendar').mockResolvedValue({
      lunar: { lunarYear: 2026, lunarMonth: 11 },
    } as Awaited<ReturnType<typeof api.convertCalendar>>);
    const report = createAnnualFocusReport(2026);
    report.monthlyWave[0]!.score = 84;
    report.monthlyWave[0]!.tag = 'DINH_LOC';
    report.monthlyWave[2]!.score = 89;
    report.monthlyWave[2]!.tag = 'DINH_LOC';
    report.annualTransitSummary!.brightestMonths = [
      { lunarMonth: 1, palaceName: 'Mệnh', branchVi: 'Dần', score: 84, reasonVi: 'Tháng 1' },
      { lunarMonth: 3, palaceName: 'Mệnh', branchVi: 'Dần', score: 89, reasonVi: 'Tháng 3' },
    ];
    report.annualTransitSummary!.defensiveMonths = [
      { lunarMonth: 4, palaceName: 'Mệnh', branchVi: 'Dần', score: 38, reasonVi: 'Tháng 4' },
    ];
    const props = {
      bundle: createMockBundle(), report, onInspectPalace: vi.fn(), onGoToHandbook: vi.fn(),
      onGoToQa: vi.fn(), onGoToRectification: vi.fn(),
    };
    const { rerender } = render(<ExpertOverviewTab {...props} />);
    const highlights = () => within(screen.getByTestId('plain-highlight-months'));
    const brightest = () => highlights().getByText(/Tháng sáng nhất/i).closest('article')!;
    expect(within(brightest()).getByRole('heading').textContent).toMatch(/Tháng 3 ÂL/);
    await waitFor(() => expect(highlights().getByText(/Tháng hiện tại.*Tháng 11 ÂL/i)).toBeTruthy());
    expect(convert).toHaveBeenCalledWith(expect.objectContaining({
      mode: 'solar-to-lunar', year: 2026, month: 12, day: 14, calendarMode: 'VN_UTC7',
    }), expect.any(AbortSignal));

    const reversed = {
      ...report,
      monthlyWave: [...report.monthlyWave].reverse(),
      annualTransitSummary: {
        ...report.annualTransitSummary!,
        brightestMonths: [...report.annualTransitSummary!.brightestMonths].reverse(),
      },
    };
    rerender(<ExpertOverviewTab {...props} report={reversed} />);
    expect(within(brightest()).getByRole('heading').textContent).toMatch(/Tháng 3 ÂL/);
    rerender(<ExpertOverviewTab {...props} report={createAnnualFocusReport(2027)} />);
    expect(highlights().queryByText(/Tháng hiện tại/)).toBeNull();
  });

  it('renders chapter6-annual-card with 2027 details inside Chapter 6 of ExpertHandbookTab', () => {
    const bundle = createMockBundle();
    const report2027 = createAnnualFocusReport(2027);
    const onInspectPalace = vi.fn();

    render(
      <ExpertHandbookTab
        bundle={bundle}
        report={report2027}
        readingMode="expert"
        onInspectPalace={onInspectPalace}
        onCopyDossier={vi.fn()}
        copiedToast={false}
        onGoToRectification={vi.fn()}
      />,
    );

    const chapter6 = document.getElementById('chapter-van-han');
    expect(chapter6).toBeTruthy();

    const annualCard = within(chapter6!).getByTestId('chapter6-annual-card');
    expect(annualCard).toBeTruthy();
    expect(within(annualCard).getByText(/Tiêu điểm Riêng Năm 2027/i)).toBeTruthy();
    expect(within(annualCard).getByText(/Năm Đinh Mùi/i)).toBeTruthy();
    expect(within(annualCard).getByText(/22 tuổi Âm/i)).toBeTruthy();
    expect(within(annualCard).getByText(/Cung Lưu Niên: Tài Bạch/i)).toBeTruthy();
    expect(within(annualCard).getByText(/Lưu Hóa Lộc: Thái Âm/i)).toBeTruthy();
    expect(within(annualCard).getByText(/Tháng 2 ÂL/i)).toBeTruthy();
    expect(within(annualCard).getByText(/Tháng 8 ÂL/i)).toBeTruthy();
    expect(within(annualCard).getByText(/Tháng 3 ÂL/i)).toBeTruthy();
  });
});
