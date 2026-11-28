import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExpertHandbookTab } from '../src/components/expert/ExpertHandbookTab';
import { ExpertOverviewTab } from '../src/components/expert/ExpertOverviewTab';
import { ExpertQaTab } from '../src/components/expert/ExpertQaTab';
import { MobilePalaceDeck } from '../src/components/MobilePalaceDeck';
import { DEMO_PRESETS } from '../src/lib/urlState';
import type { WebExpertReportViewModel } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

function createMockExpertReport(mode: 'FULL' | 'INVARIANT_ONLY' = 'FULL'): WebExpertReportViewModel {
  if (mode === 'INVARIANT_ONLY') {
    return {
      schemaVersion: 'vanmenh.expert.v1',
      mode: 'INVARIANT_ONLY',
      targetYear: 2026,
      nominalAge: 21,
      headline: {
        archetypeTitleVi: 'Nhật Chủ Nhâm Thủy · Chế độ bất biến',
        oneMinuteVerdictVi: 'Đang tạm ẩn 12 cung Tử Vi vì chưa khóa giờ sinh.',
        cucMenhPlainVi: 'Dụng Thần ưu tiên hành Kim.',
        activeDaiHanSummaryVi: 'Đang chờ xác nhận giờ sinh.',
        tuHuyetAlert: {
          palaceName: 'Chưa khóa giờ sinh',
          branchVi: '—',
          branchIndex: -1,
          score: 0,
          riskPercent: 0,
          headlineVi: 'Cần xác nhận giờ sinh',
          plainReasonVi: 'Sai lệch giờ sinh làm dịch 12 cung.',
          remedyVi: 'Chạy Khảo Giờ Sinh để mở đủ 12 cung.',
          sourceVi: 'Định Bàn Tử Vi',
        },
      },
      sixAspects: [],
      pastYears: [],
      palaceScores: [],
      monthlyWave: [],
      chapters: [],
      daiHanRoadmap: [],
      qaPresets: {
        topics: [
          {
            id: 'cong-danh',
            labelVi: 'Công danh',
            hanSeal: '官',
            focusPalaceName: 'Bát Tự 3 Trụ',
            focusBranchVi: 'Chưa khóa giờ',
            hintVi: 'Chỉ luận theo Bát Tự bất biến.',
            defaultQuestionVi: 'Môi trường nào hợp Dụng Thần của tôi?',
          },
        ],
        suggestedQuestions: [],
      },
      invariantFallback: {
        headlineVi: 'Đang ở chế độ Bất Biến (chưa rõ giờ sinh)',
        explanationVi: 'Tạm ẩn 12 cung cho tới khi bạn khóa giờ sinh.',
        baziHighlightsVi: [
          'Nhật Chủ Nhâm Thủy — Thân Vượng.',
          'Dụng Thần ưu tiên hành Mộc – Hỏa.',
        ],
        ctaLabelVi: 'Khảo giờ sinh ngay (2 phút) để mở đủ Luận Giải Chuyên Gia',
      },
    };
  }

  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear: 2026,
    nominalAge: 21,
    headline: {
      archetypeTitleVi: 'Cơ Nguyệt Đồng Lương · Khéo mưu lược và vững chuyên môn',
      oneMinuteVerdictVi: 'Cung Mệnh sáng giúp bạn có tư duy mạch lạc, hậu vận chuyển mạnh về cung Thân sau tuổi 30.',
      cucMenhPlainVi: 'Cục sinh Bản Mệnh — hoàn cảnh thuận lợi nâng đỡ.',
      activeDaiHanSummaryVi: 'Đang ở đại hạn 14–23 tuổi tại cung Phụ Mẫu.',
      tuHuyetAlert: {
        palaceName: 'Nô Bộc',
        branchVi: 'Ngọ',
        branchIndex: 6,
        score: 44,
        riskPercent: 56,
        headlineVi: 'Điểm cần lưu tâm nhất: Cung Nô Bộc (Ngọ)',
        plainReasonVi: 'Tụ sát tinh nên cần cẩn trọng khi cho vay mượn hoặc hùn hạp.',
        remedyVi: 'Minh bạch giấy tờ và không đứng tên bảo lãnh.',
        sourceVi: 'Tử Vi Đẩu Số Toàn Thư',
      },
    },
    sixAspects: Array.from({ length: 6 }, (_, i) => ({
      id: `asp-${i}`,
      titleVi: `Khía cạnh ${i + 1}`,
      subtitleVi: 'Mệnh (Dần)',
      plainProseVi: `Diễn giải đời thường dễ hiểu cho khía cạnh ${i + 1}.`,
      keyTakeawayVi: `Điểm chốt ${i + 1}.`,
      palacesUsed: ['Mệnh'],
      starsUsed: ['Thiên Cơ'],
      citations: [
        {
          kind: 'classical_axiom',
          sourceVi: 'Tử Vi Đẩu Số Toàn Thư',
          quoteVi: 'Trích nguồn kiểm chứng rõ ràng.',
        },
      ],
    })),
    pastYears: [2023, 2024, 2025].map((y) => ({
      year: y,
      yearCanChiVi: `${y}`,
      nominalAge: y - 2006 + 1,
      luuNienPalaceName: 'Quan Lộc',
      luuNienBranchVi: 'Hợi',
      tieuHanPalaceName: 'Mệnh',
      activeDaiHanPalaceName: 'Phụ Mẫu',
      transitTags: ['Lưu Niên: Quan Lộc'],
      headlineVi: `Năm ${y} · Chuyển nhịp công việc`,
      summaryVi: `Trọng tâm năm ${y} xoay quanh học tập và định hướng.`,
      checkPromptVi: `Đối chiếu năm ${y}: có đúng là mốc đáng nhớ không?`,
      tone: 'TRUNG',
    })),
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
      summaryVi: 'Tóm tắt cung rõ ràng.',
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
      nenLamVi: ['Ưu tiên việc cốt lõi.', 'Chốt kế hoạch quan trọng.'],
      canTranhVi: ['Tránh nóng vội.', 'Không vay đầu cơ.'],
    })),
    chapters: (['ban-menh', 'su-nghiep', 'tai-san', 'tinh-duyen', 'suc-khoe', 'van-han'] as const).map(
      (id, idx) => ({
        id,
        number: idx + 1,
        shortTitleVi: `Chương ${idx + 1}`,
        titleVi: `Chương ${idx + 1} · Nội dung chuyên sâu`,
        hanSeal: ['命', '官', '財', '夫', '疾', '運'][idx]!,
        palacesLabelVi: 'Mệnh · Thân',
        layer1Practical: {
          bottomLineVi: `Kết luận thẳng vào trọng tâm chương ${idx + 1}.`,
          paragraphsVi: [`Đoạn phân tích đời thực dễ hiểu chương ${idx + 1}.`],
          highlightsVi: ['Điểm nhấn 1'],
          doListVi: ['Việc nên ưu tiên'],
          dontListVi: ['Việc cần tránh'],
        },
        layer2Evidence: {
          focusPalaces: [
            {
              palaceName: 'Mệnh',
              branchVi: 'Dần',
              branchIndex: 2,
              relationVi: 'Bản cung',
              keyStars: ['Thiên Cơ'],
              tuanTriet: [],
              sihuaTags: [],
            },
          ],
          matchedPatterns: [],
          classicalCitations: [
            {
              kind: 'classical_axiom',
              sourceVi: `Tử Vi Đẩu Số Toàn Thư · Nguồn chương ${idx + 1}`,
              quoteVi: `Nguyên lý cổ thư kiểm chứng chương ${idx + 1}.`,
            },
          ],
        },
      }),
    ),
    daiHanRoadmap: Array.from({ length: 8 }, (_, idx) => ({
      index: idx + 1,
      startAge: 4 + idx * 10,
      endAge: 13 + idx * 10,
      startYear: 2009 + idx * 10,
      endYear: 2018 + idx * 10,
      palaceName: 'Quan Lộc',
      branchVi: 'Hợi',
      branchIndex: 11,
      score: 74,
      verdictVi: 'Vận bứt phá & mở rộng',
      tone: 'BUT_PHA',
      isCurrent: idx === 1,
      summaryVi: 'Tóm lược đại vận 10 năm.',
    })),
    qaPresets: {
      topics: [
        {
          id: 'cong-danh',
          labelVi: 'Công danh',
          hanSeal: '官',
          focusPalaceName: 'Quan Lộc',
          focusBranchVi: 'Hợi',
          hintVi: 'Gợi ý về công danh: xét cung Quan Lộc (Hợi).',
          defaultQuestionVi: 'Hướng sự nghiệp nào hợp với tôi?',
        },
        {
          id: 'tinh-duyen',
          labelVi: 'Tình duyên',
          hanSeal: '夫',
          focusPalaceName: 'Phu Thê',
          focusBranchVi: 'Tỵ',
          hintVi: 'Gợi ý về tình duyên: xét cung Phu Thê (Tỵ).',
          defaultQuestionVi: 'Năm bao nhiêu tuổi phù hợp nên duyên vợ chồng?',
        },
      ],
      suggestedQuestions: [
        {
          topicId: 'tinh-duyen',
          labelVi: 'Tuổi 21 · Hôn nhân & năm thuận duyên',
          questionVi: 'Năm bao nhiêu tuổi phù hợp nên duyên vợ chồng?',
        },
      ],
    },
  };
}

describe('Mobile-First Expert Reading UI Suite', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders ExpertOverviewTab with Tâm Điểm, Tử Huyệt, 6 aspects, 3 past years, 5+7 scores, and full 12-month wave', () => {
    const bundle = createMockBundle();
    const report = createMockExpertReport('FULL');
    const onInspect = vi.fn();

    render(
      <ExpertOverviewTab
        bundle={bundle}
        report={report}
        onInspectPalace={onInspect}
        onGoToHandbook={vi.fn()}
        onGoToQa={vi.fn()}
        onGoToRectification={vi.fn()}
      />,
    );

    expect(screen.getByText(/Cơ Nguyệt Đồng Lương/)).toBeTruthy();
    expect(screen.getByText(/Mức rủi ro 56%/)).toBeTruthy();
    expect(screen.getByText(/Đối Chiếu 3 Năm Gần Nhất/)).toBeTruthy();
    expect(screen.getByText(/Mở miễn phí đủ 12\/12 tháng/)).toBeTruthy();

    // Progressive disclosure for remaining 7 scores
    fireEvent.click(screen.getByRole('button', { name: /Xem tiếp chỉ số 7 cung còn lại/i }));
    expect(screen.getByText(/Thu gọn còn các cung trọng tâm/i)).toBeTruthy();

    // Full 12-month list toggle
    fireEvent.click(screen.getByRole('button', { name: /Xem toàn bộ danh sách 12 tháng ÂL/i }));
    expect(screen.getByText(/Tháng 12 ÂL/i)).toBeTruthy();
  });

  it('renders ExpertOverviewTab INVARIANT_ONLY safely with CTA to Khảo Giờ Sinh', () => {
    const bundle = createMockBundle();
    const report = createMockExpertReport('INVARIANT_ONLY');
    const onRect = vi.fn();

    render(
      <ExpertOverviewTab
        bundle={bundle}
        report={report}
        onInspectPalace={vi.fn()}
        onGoToHandbook={vi.fn()}
        onGoToQa={vi.fn()}
        onGoToRectification={onRect}
      />,
    );

    expect(screen.getByText(/Đang ở chế độ Bất Biến/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Khảo giờ sinh ngay/i }));
    expect(onRect).toHaveBeenCalledTimes(1);
  });

  it('renders ExpertHandbookTab with 6 chapters, 2-layer citation toggle, and 8 Đại Vận roadmap', () => {
    const bundle = createMockBundle();
    const report = createMockExpertReport('FULL');

    render(
      <ExpertHandbookTab
        bundle={bundle}
        report={report}
        onInspectPalace={vi.fn()}
        onCopyDossier={vi.fn()}
        copiedToast={false}
        onGoToRectification={vi.fn()}
      />,
    );

    expect(screen.getByText(/Chương 1 · Nội dung chuyên sâu/)).toBeTruthy();
    expect(screen.getByText(/Chương 6 · Nội dung chuyên sâu/)).toBeTruthy();
    expect(screen.getByText(/ĐANG ĐI QUA/)).toBeTruthy();

    // Global source expand toggle reveals Layer 2 classical sources
    expect(screen.queryByText(/Nguồn chương 1/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Hiện sẵn nguồn cổ thư ở mọi chương/i }));
    expect(screen.getByText(/Nguồn chương 1/)).toBeTruthy();
    expect(screen.getByText(/Nguồn chương 6/)).toBeTruthy();
  });

  it('submits a free-text question in ExpertQaTab and renders the 4-paragraph master answer & citations', async () => {
    const report = createMockExpertReport('FULL');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          answer: {
            code: 'VM-TEST2031',
            mode: 'FULL',
            topicId: 'tinh-duyen',
            topicLabelVi: 'Tình duyên',
            hanSeal: '夫',
            questionEchoVi: 'năm bao nhiêu tuổi phù hợp nên duyên vợ chồng',
            focusYear: 2026,
            stepsTraceVi: ['Đọc câu hỏi', 'Xét cung Phu Thê (Tỵ)'],
            verdictVi: 'Với lá số này, anh chưa nên vội lập gia đình ở tuổi 21.',
            starAnalysisVi: 'Cung Phu Thê có Thiên Tướng sáng đẹp.',
            timingAnalysisVi: 'Mốc nổi bật là năm 2031, tuổi âm 26.',
            cautionAndAdviceVi: 'Nên tìm hiểu kỹ trước khi kết hôn.',
            evidence: {
              focusPalaces: [
                {
                  palaceName: 'Phu Thê',
                  branchVi: 'Tỵ',
                  branchIndex: 5,
                  relationVi: 'Chính cung',
                  keyStars: ['Thiên Tướng'],
                  tuanTriet: ['Triệt Lộ'],
                  sihuaTags: [],
                },
              ],
              classicalCitations: [
                {
                  kind: 'classical_axiom',
                  sourceVi: 'Tử Vi Đẩu Số Toàn Thư · Cung Phu Thê',
                  quoteVi: 'Phu Thê gặp Triệt nên kết hôn muộn để bền vững.',
                },
              ],
            },
            disclaimerVi: 'Lời luận chỉ mang tính tham khảo.',
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    );

    render(
      <ExpertQaTab
        profile={DEMO_PRESETS[0]!.profile}
        report={report}
        onInspectPalace={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Tuổi 21 · Hôn nhân/i }));

    await waitFor(() => {
      expect(screen.getByText(/CHUYÊN GIA TRẢ LỜI · TÌNH DUYÊN/)).toBeTruthy();
    });
    expect(screen.getByText(/VM-TEST2031/)).toBeTruthy();
    expect(screen.getByText(/chưa nên vội lập gia đình ở tuổi 21/)).toBeTruthy();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('renders MobilePalaceDeck with 4 core palaces first and reveals remaining 8 on demand', () => {
    const bundle = createMockBundle();
    render(
      <MobilePalaceDeck
        sheet={bundle.activeSheet}
        selectedBranch={bundle.activeSheet.menhBranch}
        onSelectBranch={vi.fn()}
        onOpenDrawer={vi.fn()}
      />,
    );

    expect(screen.getAllByText(/Cung Mệnh/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Cung Quan Lộc/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Cung Tài Bạch/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Cung Phu Thê/).length).toBeGreaterThanOrEqual(1);

    const expandBtn = screen.getByRole('button', { name: /Xem thêm 8 cung còn lại/i });
    fireEvent.click(expandBtn);
    expect(screen.getByText(/Thu gọn 8 cung phụ/i)).toBeTruthy();
  });
});
