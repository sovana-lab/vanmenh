import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExpertHandbookTab } from '../src/components/expert/ExpertHandbookTab';
import { ExpertOverviewTab } from '../src/components/expert/ExpertOverviewTab';
import { AiExternalQuestionContext } from '../src/components/expert/AiThaySoCard';
import { ExpertQaTab } from '../src/components/expert/ExpertQaTab';
import { ExtendedToolsTab } from '../src/components/expert/ExtendedToolsTab';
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
      plainSummaryVi: `Tóm lược đời thường kỳ ${idx + 1}.`,
      expertDetailVi: `Phân tích chuyên sâu Lưu Nguyệt kỳ ${idx + 1}.`,
      nenLamVi: ['Ưu tiên việc cốt lõi.', 'Chốt kế hoạch quan trọng.'],
      canTranhVi: ['Tránh nóng vội.', 'Không vay đầu cơ.'],
    })),
    annualTransitSummary: {
      targetYear: 2026,
      yearCanChiVi: 'Bính Ngọ',
      nominalAge: 21,
      luuNienPalaceName: 'Quan Lộc',
      luuNienBranchIndex: 9,
      luuNienBranchVi: 'Dậu',
      tieuHanPalaceName: 'Mệnh',
      tieuHanBranchIndex: 2,
      tieuHanBranchVi: 'Dần',
      luuNienSihua: [
        {
          transform: 'Hóa Lộc',
          starName: 'Thiên Đồng',
          palaceName: 'Tài Bạch',
          branchIndex: 1,
          branchVi: 'Sửu',
        },
      ],
      brightestMonths: [
        {
          lunarMonth: 2,
          palaceName: 'Mệnh',
          branchVi: 'Dần',
          score: 88,
          reasonVi: 'Đỉnh Lộc hội cát hóa.',
        },
      ],
      defensiveMonths: [
        {
          lunarMonth: 3,
          palaceName: 'Phụ Mẫu',
          branchVi: 'Mão',
          score: 42,
          reasonVi: 'Đáy Hạn cần giữ nhịp.',
        },
      ],
      plainSummaryVi: 'Năm 2026 mở hướng rõ ở công việc, nên tận dụng tháng 2 ÂL và giữ nhịp ở tháng 3 ÂL.',
      expertSummaryVi: 'Lưu Niên Bính Ngọ nhập cung Quan Lộc (Dậu), Lưu Hóa Lộc chiếu Tài Bạch.',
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
        readingMode="expert"
        onInspectPalace={onInspect}
        onGoToHandbook={vi.fn()}
        onGoToQa={vi.fn()}
        onGoToRectification={vi.fn()}
      />,
    );

    expect(screen.getByText(/Cơ Nguyệt Đồng Lương/)).toBeTruthy();
    expect(screen.getByText(/Mức rủi ro 56%/)).toBeTruthy();
    expect(screen.getByText(/Đối Chiếu 3 Năm Gần Nhất/)).toBeTruthy();
    expect(screen.getByText(/12 Lưu Nguyệt năm 2026/)).toBeTruthy();
    expect(screen.queryByText(/Mở miễn phí đủ 12\/12 tháng/)).toBeNull();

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
        readingMode="expert"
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

    // Gen-8 strict topic scoping: Công danh tab never leaks Hôn nhân prompt; switch to Tình duyên first
    expect(screen.queryByRole('button', { name: /Tuổi 21 · Hôn nhân/i })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Tình duyên/i }));
    fireEvent.click(screen.getByRole('button', { name: /Tuổi 21 · Hôn nhân/i }));

    await waitFor(() => {
      expect(screen.getByText(/CHUYÊN GIA TRẢ LỜI · TÌNH DUYÊN/)).toBeTruthy();
    });
    expect(screen.getByText(/VM-TEST2031/)).toBeTruthy();
    expect(screen.getByText(/chưa nên vội lập gia đình ở tuổi 21/)).toBeTruthy();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it('preserves explicit selectedTopic tinh-duyen when submitting custom question "vợ tôi cung nào"', async () => {
    const report = createMockExpertReport('FULL');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          ok: true,
          answer: {
            code: 'VM-VO2026',
            mode: 'FULL',
            topicId: 'tinh-duyen',
            topicLabelVi: 'Tình duyên',
            hanSeal: '夫',
            questionEchoVi: 'vợ tôi cung nào',
            focusYear: 2026,
            stepsTraceVi: ['Xét cung Phu Thê'],
            verdictVi: 'Chủ đề Tình duyên được giữ nguyên.',
            starAnalysisVi: 'Phu Thê tại Tỵ.',
            timingAnalysisVi: 'Năm 2026.',
            cautionAndAdviceVi: 'Giữ giao tiếp rõ ràng.',
            evidence: {
              focusPalaces: [],
              classicalCitations: [],
            },
            disclaimerVi: 'Tham khảo.',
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

    fireEvent.click(screen.getByRole('button', { name: 'Tình duyên' }));
    const textarea = screen.getByLabelText(/Câu hỏi của bạn/i);
    fireEvent.change(textarea, { target: { value: 'vợ tôi cung nào' } });
    fireEvent.click(screen.getByRole('button', { name: /Xem luận giải/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });
    const init = fetchSpy.mock.calls[0]?.[1] as RequestInit;
    const payload = JSON.parse(String(init.body));
    expect(payload.topicId).toBe('tinh-duyen');
    expect(payload.questionText).toBe('vợ tôi cung nào');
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

  it('T6a: keeps ExtendedToolsTab and EastStudioWorkspace khao-gio free of fixed question counts (48/96 câu)', () => {
    const bundle = createMockBundle();
    const { container } = render(
      <ExtendedToolsTab
        initialSubTab="hop-ban"
        profile={DEMO_PRESETS[0]!.profile}
        bundle={bundle}
        rectification={null}
        rectError={null}
        userAge={21}
        castMode="mai-hoa"
        onCastMaiHoa={vi.fn()}
        onCastThreeCoins={vi.fn()}
        onAnswerQuestion={vi.fn()}
        onConfirmHospitalHour={vi.fn()}
        onManualLockBranch={vi.fn()}
        onResetRectification={vi.fn()}
        onProceedToReading={vi.fn()}
        onStartRectificationFromUnknown={vi.fn()}
        onOpenHopBan={vi.fn()}
        onOpenSavedProfiles={vi.fn()}
        onOpenPoster={vi.fn()}
        onOpenShare={vi.fn()}
        savedCount={0}
      />,
    );

    expect(container.textContent).not.toMatch(/96\s*câu/i);
    expect(container.textContent).not.toMatch(/48\s*câu/i);
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const workspaceSrc = fs.readFileSync(
      path.resolve(testDir, '../src/east/EastStudioWorkspace.tsx'),
      'utf8',
    );
    expect(workspaceSrc).toContain('Đang chuẩn bị câu hỏi');
    expect(workspaceSrc).not.toMatch(/96\s*câu/i);
    expect(workspaceSrc).not.toMatch(/48\s*câu/i);
  });

  it('T6b: uses WCAG-safe CSS theme tokens (zero unwrapped light-only hex colors) in expert components and palace drawer', () => {
    const bundle = createMockBundle();
    const baseReport = createMockExpertReport('FULL');
    const richReport: WebExpertReportViewModel = {
      ...baseReport,
      daiHanRoadmap: [
        { ...baseReport.daiHanRoadmap[0]!, index: 1, tone: 'BUT_PHA', isCurrent: true },
        { ...baseReport.daiHanRoadmap[0]!, index: 2, startAge: 26, endAge: 35, tone: 'THU_THACH', isCurrent: false },
        { ...baseReport.daiHanRoadmap[0]!, index: 3, startAge: 36, endAge: 45, tone: 'TICH_LUY', isCurrent: false },
      ],
      palaceScores: [
        { ...baseReport.palaceScores[0]!, branchIndex: 0, palaceName: 'Mệnh', score: 85, tierVi: 'Đại Cát' },
        { ...baseReport.palaceScores[1]!, branchIndex: 1, palaceName: 'Quan Lộc', score: 74, tierVi: 'Thuận Lợi' },
        { ...baseReport.palaceScores[2]!, branchIndex: 2, palaceName: 'Tài Bạch', score: 62, tierVi: 'Trung Hòa' },
        { ...baseReport.palaceScores[3]!, branchIndex: 3, palaceName: 'Phu Thê', score: 52, tierVi: 'Cần Lưu Tâm' },
        { ...baseReport.palaceScores[0]!, branchIndex: 4, palaceName: 'Tật Ách', score: 38, tierVi: 'Báo Động' },
      ],
    };

    const { container: hbContainer } = render(
      <ExpertHandbookTab
        bundle={bundle}
        report={richReport}
        onInspectPalace={vi.fn()}
        onCopyDossier={vi.fn()}
        copiedToast={false}
        onGoToRectification={vi.fn()}
      />,
    );
    const daiVanBtn = screen.queryByRole('button', { name: /Đại Vận/i });
    if (daiVanBtn) fireEvent.click(daiVanBtn);
    expect(hbContainer.innerHTML).not.toMatch(/rgb\(22,\s*101,\s*52\)|rgb\(153,\s*27,\s*27\)|#166534|#991B1B/i);

    const { container: ovContainer } = render(
      <ExpertOverviewTab
        bundle={bundle}
        report={richReport}
        onInspectPalace={vi.fn()}
        onGoToHandbook={vi.fn()}
        onGoToQa={vi.fn()}
        onGoToRectification={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Xem toàn bộ danh sách 12 tháng/i }));
    expect(ovContainer.innerHTML).not.toMatch(
      /rgb\(22,\s*101,\s*52\)|rgb\(153,\s*27,\s*27\)|rgb\(154,\s*111,\s*34\)|#166534|#991B1B|#9A6F22|#0F766E|#B45309/i,
    );

    // Static source-guard preventing any regression to unwrapped light-only hex literals or stale 48 Câu copy
    const testDir = path.dirname(fileURLToPath(import.meta.url));
    const componentsDir = path.resolve(testDir, '../src/components');
    const checkedFiles = [
      'expert/ExpertHandbookTab.tsx',
      'expert/ExpertOverviewTab.tsx',
      'expert/ExpertQaTab.tsx',
      'expert/ExtendedToolsTab.tsx',
      'SelectedPalaceDrawer.tsx',
    ];
    const UNWRAPPED_LEGACY_HEX_RE = /(?<!var\([^)]*,\s*)#(166534|991b1b|9a6f22|0f766e|b45309)\b/gi;
    for (const rel of checkedFiles) {
      const src = fs.readFileSync(path.join(componentsDir, rel), 'utf8');
      const hexMatches = src.match(UNWRAPPED_LEGACY_HEX_RE) ?? [];
      expect(hexMatches, `Unwrapped legacy light hex found in ${rel}`).toEqual([]);
      expect(src, `Stale 48 câu copy found in ${rel}`).not.toMatch(/48\s*câu/i);
    }
  });

  it('separates readingMode="plain" vs readingMode="expert" structurally and elevates Annual/Monthly transit', () => {
    const bundle = createMockBundle();
    const report = createMockExpertReport('FULL');

    const { rerender } = render(
      <ExpertOverviewTab
        bundle={bundle}
        report={report}
        readingMode="plain"
        onInspectPalace={vi.fn()}
        onGoToHandbook={vi.fn()}
        onGoToQa={vi.fn()}
        onGoToRectification={vi.fn()}
      />,
    );

    // Plain mode: annual focus, 3 highlight months, hidden 12-palace score table by default, HonestCheckCard in plain mode
    expect(screen.queryByTestId('plain-30s-summary')).toBeNull();
    expect(screen.queryByText(/Chốt Mệnh 30 giây/i)).toBeNull();
    expect(screen.getByTestId('plain-highlight-months')).toBeTruthy();
    expect(screen.queryByTestId('expert-cuc-menh-strip')).toBeNull();
    expect(screen.queryByTestId('palace-scores-section')).toBeNull();
    expect(screen.queryByTestId('aspect-3layer-meta')).toBeNull();
    expect(screen.getByTestId('honest-check-card').getAttribute('data-reading-mode')).toBe('plain');

    // Annual content leads, no AI card in either reading mode
    const honestEl = screen.getByTestId('honest-check-card');
    const annualEl = screen.getByTestId('annual-monthly-elevated-section');
    expect(screen.queryByTestId('ai-thay-so-card')).toBeNull();
    expect(annualEl.compareDocumentPosition(honestEl) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();


    // Expandable 12-palace score table in Plain mode
    fireEvent.click(screen.getByRole('button', { name: /Xem bảng điểm 12 cung/i }));
    expect(screen.getByTestId('palace-scores-section')).toBeTruthy();

    // Switch to Expert mode: full Cục–Mệnh–Thân–Lai Nhân, 3-layer aspects, 12-palace scores, expert HonestCheckCard
    rerender(
      <ExpertOverviewTab
        bundle={bundle}
        report={report}
        readingMode="expert"
        onInspectPalace={vi.fn()}
        onGoToHandbook={vi.fn()}
        onGoToQa={vi.fn()}
        onGoToRectification={vi.fn()}
      />,
    );

    expect(screen.queryByTestId('plain-30s-summary')).toBeNull();
    expect(screen.queryByTestId('ai-thay-so-card')).toBeNull();
    expect(screen.getByTestId('expert-cuc-menh-strip')).toBeTruthy();
    expect(screen.getByTestId('palace-scores-section')).toBeTruthy();
    expect(screen.getAllByTestId('aspect-3layer-meta').length).toBeGreaterThan(0);
    expect(screen.getByTestId('honest-check-card').getAttribute('data-reading-mode')).toBe('expert');
    expect(screen.getByText(/Lưu Niên Bính Ngọ nhập cung Quan Lộc/)).toBeTruthy();
  });

  it('offers AI only after disclosure in Q&A and only sends after explicit confirmation', async () => {
    const bundle = createMockBundle();
    const report = createMockExpertReport();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true, readingMarkdown: 'Đã nhận' }), { status: 200 }),
    );
    render(<ExpertQaTab profile={DEMO_PRESETS[0]!.profile} report={report} bundle={bundle} onInspectPalace={vi.fn()} />);
    expect(screen.queryByTestId('ai-thay-so-card')).toBeNull();
    fireEvent.click(screen.getByText('Mở rộng cùng AI Thầy Số'));
    const topic = await screen.findByRole('button', { name: 'Hạn năm & Hạn tháng' });
    fireEvent.click(topic);
    expect(topic.getAttribute('aria-pressed')).toBe('true');
    fireEvent.change(screen.getByTestId('ai-custom-question-input'), { target: { value: 'Năm tới ra sao?' } });
    expect(fetchSpy).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Gửi cho AI' }));
    await waitFor(() => expect(fetchSpy).toHaveBeenCalledOnce());
    const [url, init] = fetchSpy.mock.calls[0]!;
    expect(String(url)).toContain('/ai/synthesize');
    expect(JSON.parse(String(init?.body)).question).toBe('Năm tới ra sao?');
  });

  it('lets a palace question open as a draft without sending it', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const text = 'Công việc có gì đáng chú ý?';
    render(
      <AiExternalQuestionContext.Provider value={{ text, nonce: 1 }}>
        <ExpertQaTab profile={DEMO_PRESETS[0]!.profile} report={createMockExpertReport()} bundle={createMockBundle()} onInspectPalace={vi.fn()} />
      </AiExternalQuestionContext.Provider>,
    );
    const input = screen.getByTestId('ai-custom-question-input') as HTMLInputElement;
    expect(input.closest('details')?.open).toBe(true);
    expect(input.value).toBe(text);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it('submits Zero-PII reading_calibration in HonestCheckCard', async () => {
    window.sessionStorage.clear();
    const bundle = createMockBundle();
    const report = createMockExpertReport('FULL');
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ ok: true, referenceId: 'CAL-001' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    render(
      <ExpertOverviewTab
        bundle={bundle}
        report={report}
        readingMode="plain"
        onInspectPalace={vi.fn()}
        onGoToHandbook={vi.fn()}
        onGoToQa={vi.fn()}
        onGoToRectification={vi.fn()}
      />,
    );

    // Calibration bar in HonestCheckCard
    expect(screen.getByTestId('honest-calibration-bar')).toBeTruthy();
    expect(screen.getByText(/Nhận định này khớp với thực tế của bạn không\?/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Hạn năm' }));
    fireEvent.click(screen.getByTestId('calibration-match-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('calibration-confirmation')).toBeTruthy();
    });
    const feedbackCalls = fetchSpy.mock.calls.filter(([url]) => String(url) === '/api/feedback');
    expect(feedbackCalls).toHaveLength(1);
    const [, init] = feedbackCalls[0]!;
    const body = JSON.parse(String((init as RequestInit).body));
    expect(body.category).toBe('reading_calibration');
    expect(body.includeChartContext).toBe(false);
    expect(body.calibrationData).toMatchObject({
      chartSha256: bundle.chartSha256,
      readingMode: 'plain',
      topic: 'annual_monthly',
      isMatch: true,
    });

    // Duplicate submission prevented for same chartSha256 + topic
    expect((screen.getByTestId('calibration-match-btn') as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByTestId('calibration-mismatch-btn') as HTMLButtonElement).disabled).toBe(true);
  });
});
