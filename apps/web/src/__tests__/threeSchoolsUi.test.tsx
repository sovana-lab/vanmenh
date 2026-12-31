/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildCompactChartSummary,
  buildReadingModeDirective,
  requestSharpBrief,
  streamWorkerAiChat,
} from '../lib/aiChartEvidence';
import * as apiClient from '../lib/apiClient';
import { ThreeSchoolsShowcase } from '../components/studio/ThreeSchoolsShowcase';
import { SchoolSwitcherBar } from '../components/studio/SchoolSwitcherBar';
import { SchoolComparisonModal } from '../components/studio/SchoolComparisonModal';
import { SharpBriefCard } from '../components/studio/SharpBriefCard';
import { DEMO_PRESETS } from '../lib/urlState';
import type {
  WebExpertReportViewModel,
  WebFullBundle,
  WebSchoolLensViewModel,
  WebSharpSignal,
} from '../types/viewModels';
import { createMockBundle } from '../../tests/fixtures/mockBundle';

const NAM_PHAI_LENS: WebSchoolLensViewModel = {
  school: 'nam-phai',
  labelVi: 'Nam Phái (Tân Biên)',
  shortLabelVi: 'Nam Phái',
  lineageVi: 'Vân Đằng Thái Thứ Lang · Tân Biên (1956)',
  corePrincipleVi: 'Luận tinh hệ tổng hợp theo Mệnh–Thân, Cục–Mệnh, Vòng Thái Tuế và Tuần–Triệt.',
  focusTagsVi: ['Vòng Thái Tuế', 'Tuần–Triệt', '5 bậc độ sáng'],
  excludedConceptsVi: ['Phi Hóa cung can', 'Tự Hóa →/←', 'A/B/C/D Bắc Phái'],
  tuHoaNoteVi: 'Canh: Nhật–Vũ–Âm–Đồng; Nhâm: Lương–Tử–Tả–Vũ.',
  namPhaiThaiTueGroup: {
    groupNameVi: 'Tuế – Hổ – Phù',
    menhRoleVi: 'Thái Tuế thủ Mệnh',
    plainMeaningVi: 'Trọng nguyên tắc, tự chủ và dễ đứng vai điều phối khi giữ sự mềm dẻo.',
    keyPointsVi: [
      'Tâm thế cốt lõi: Coi trọng chữ tín và chính danh.',
      'Điểm mạnh: Dễ tạo sự nể trọng ở vai trò điều phối.',
      'Bẫy & Hóa giải: Tránh tự áp đặt khi đối tác khác nhịp.',
    ],
  },
  highlights: [
    {
      labelVi: 'Vòng Thái Tuế · Tuế – Hổ – Phù',
      valueVi: 'Thái Tuế thủ Mệnh',
      detailVi: 'Card trùng lặp cần được lọc bỏ khi hiển thị.',
      tone: 'positive',
    },
    {
      labelVi: 'Tuần – Triệt',
      valueVi: 'Tuần tại Thân–Dậu',
      detailVi: 'Giảm bớt độ gắt ở tiền vận, cần kiên nhẫn xây nền.',
      tone: 'caution',
      keyPointsVi: [
        'Tác động: Tiền vận chậm nhịp để lọc rủi ro sớm.',
        'Cách dùng: Xây quy trình chắc trước khi mở rộng.',
      ],
    },
  ],
};

const TOAN_THU_LENS: WebSchoolLensViewModel = {
  school: 'toan-thu',
  labelVi: 'Tử Vi Đẩu Số Toàn Thư',
  shortLabelVi: 'Toàn Thư',
  lineageVi: 'Trần Đoàn · La Hồng Tiên (1550)',
  corePrincipleVi: 'Định Cổ Cách Cục trước, đối chiếu Phú Cổ và kiểm tra điều kiện phá cách.',
  focusTagsVi: ['Cổ Cách Cục', 'Phú Cổ', 'Sinh Niên Tứ Hóa'],
  excludedConceptsVi: ['Vòng Thái Tuế 4 nhóm Nam Phái', 'Phi Hóa Bắc Phái'],
  tuHoaNoteVi: 'Can Nhâm dùng Thiên Phủ Hóa Khoa theo nguyên bản Toàn Thư.',
  highlights: [
    {
      labelVi: 'Cổ Cách Cục',
      valueVi: 'Phủ Tướng Triều Viên',
      detailVi: 'Hợp môi trường tổ chức chuẩn mực và quản trị tài nguyên bền vững.',
      tone: 'positive',
    },
  ],
  quotes: [
    {
      titleVi: 'Định Cách Cục',
      sourceVi: 'Đẩu Số Cốt Tủy Phú',
      hanzi: '先明格局，次看眾星。',
      hanViet: 'Tiên minh cách cục, thứ khán chúng tinh.',
      meaningVi: 'Xem cấu trúc tổng thể của lá số trước khi đi vào từng sao lẻ.',
    },
  ],
};

const BAC_PHAI_LENS: WebSchoolLensViewModel = {
  school: 'bac-phai-phi-tinh',
  labelVi: 'Bắc Phái Phi Tinh Tứ Hóa',
  shortLabelVi: 'Bắc Phái',
  lineageVi: 'Khâm Thiên Môn · Lương Nhược Du',
  corePrincipleVi: 'Chỉ dùng 18 tinh diệu thuần khiết, Sinh Niên A/B/C/D, Phi Hóa và Tự Hóa →/←.',
  focusTagsVi: ['18 sao thuần', 'A/B/C/D', 'Tự Hóa →/←'],
  excludedConceptsVi: ['Miếu–Vượng–Hãm', 'Tuần–Triệt', 'Tạp tinh', 'Vòng Thái Tuế'],
  tuHoaNoteVi: 'Thuần 14 Chính tinh + Tả Phụ, Hữu Bật, Văn Xương, Văn Khúc.',
  highlights: [
    {
      labelVi: 'Lai Nhân Cung',
      valueVi: 'Cung Quan Lộc (Mậu)',
      detailVi: 'Nguồn khởi phát nhân duyên 4 hóa A/B/C/D nằm tại trục sự nghiệp.',
      tone: 'positive',
    },
  ],
  bacPhaiSinhNien: [
    {
      code: 'A',
      transform: 'Lộc',
      starName: 'Thái Dương',
      palaceNameVi: 'Quan Lộc',
      meaningVi: 'Cơ hội mở lối từ công việc và uy tín chuyên môn.',
    },
    {
      code: 'D',
      transform: 'Kỵ',
      starName: 'Thiên Đồng',
      palaceNameVi: 'Tài Bạch',
      meaningVi: 'Điểm dồn tâm tư và thu liễm dòng tiền.',
    },
  ],
  bacPhaiFlights: [
    {
      fromPalaceVi: 'Mệnh',
      fromBranch: 2,
      fromStemVi: 'Giáp',
      transform: 'Kỵ',
      code: 'D',
      starName: 'Thái Dương',
      toPalaceVi: 'Tài Bạch',
      toBranch: 10,
      targetKind: 'nga-cung',
      relationVi: 'Nhập Ngã Cung',
    },
  ],
  bacPhaiSelfTransforms: [
    {
      palaceNameVi: 'Tài Bạch',
      branchIndex: 10,
      direction: 'ly-tam',
      arrow: '→',
      transform: 'Lộc',
      code: 'A',
      starName: 'Vũ Khúc',
      meaningVi: 'Tiền bạc xoay vòng nhanh, dễ chi ra theo dự án.',
    },
    {
      palaceNameVi: 'Phu Thê',
      branchIndex: 0,
      direction: 'huong-tam',
      arrow: '←',
      transform: 'Khoa',
      code: 'C',
      starName: 'Thái Âm',
      meaningVi: 'Thu hút sự nâng đỡ ôn hòa từ đối phương.',
    },
  ],
  tamTaiNoteVi: 'Bản Mệnh (Thể) → Đại Vận (Dụng) → Lưu Niên (Ứng kỳ).',
};

const SAMPLE_SHARP_SIGNALS: WebSharpSignal[] = [
  {
    id: 'sig-1',
    titleVi: 'Mệnh có trục tự chủ rõ nét',
    evidenceVi: 'Mệnh tại Dần · Cục sinh Mệnh',
    plainHookVi: 'Bạn hợp tự cầm nhịp kế hoạch hơn là chạy theo áp lực ngắn hạn.',
    anchorTagVi: 'Mệnh Dần',
    recommendedChapterId: 'ban-than',
    tone: 'positive',
  },
  {
    id: 'sig-2',
    titleVi: 'Dòng tiền cần chốt kỷ luật',
    evidenceVi: 'Tài Bạch gặp Hóa Kỵ',
    plainHookVi: 'Kiếm được nhưng dễ phân tán nếu mở quá nhiều hướng cùng lúc.',
    anchorTagVi: 'Tài Bạch',
    recommendedChapterId: 'tai-dien',
    tone: 'caution',
  },
];

describe('3-School UI, Isolation & Sharp Brief Suite', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    globalThis.fetch = originalFetch;
  });

  it('ThreeSchoolsShowcase switches tabs cleanly with zero duplicate CTA and zero Sparkles/emojis', () => {
    const { container } = render(<ThreeSchoolsShowcase />);

    expect(screen.getByTestId('three-schools-showcase')).toBeTruthy();
    expect(screen.getByTestId('showcase-panel-nam-phai').textContent).toContain('Tuế – Hổ – Phù');

    // Switch to Toàn Thư -> Hán-tự Phú visible
    fireEvent.click(screen.getByTestId('showcase-tab-toan-thu'));
    expect(screen.getByTestId('showcase-panel-toan-thu').textContent).toContain('先明格局，次看眾星');

    // Switch to Bắc Phái -> A/B/C/D and →/← visible
    fireEvent.click(screen.getByTestId('showcase-tab-bac-phai-phi-tinh'));
    const bpText = screen.getByTestId('showcase-panel-bac-phai-phi-tinh').textContent ?? '';
    expect(bpText).toContain('Thuần 18 tinh diệu');
    expect(bpText).toContain('Tự Hóa Ly tâm');
    expect(bpText).toContain('Tự Hóa Hướng tâm');
    expect(bpText).toContain('→');
    expect(bpText).toContain('←');

    // Zero duplicate "Lập lá số" CTA buttons, zero forbidden emojis or /100 scores
    expect(screen.queryByRole('button', { name: /Lập lá số/i })).toBeNull();
    expect(container.textContent).not.toMatch(/✨|🔮|\/100/);
  });

  it('SchoolSwitcherBar renders distinct schoolLens UI for Nam Phái, Toàn Thư, and Bắc Phái Phi Tinh', () => {
    const onChangeSilo = vi.fn();
    const onOpenComparison = vi.fn();

    const { rerender } = render(
      <SchoolSwitcherBar
        activeSilo="nam-phai"
        schoolLens={NAM_PHAI_LENS}
        onChangeSilo={onChangeSilo}
        onOpenComparison={onOpenComparison}
      />,
    );

    expect(screen.getByTestId('lens-nam-phai-thai-tue').textContent).toContain('Tuế – Hổ – Phù');
    expect(screen.getByTestId('lens-nam-phai-thai-tue').textContent).toContain(
      'Tâm thế cốt lõi: Coi trọng chữ tín và chính danh.',
    );
    // Deduplication guard: Vòng Thái Tuế highlight must NOT render a second duplicate card alongside lens-nam-phai-thai-tue
    expect(screen.getAllByText(/Vòng Thái Tuế · Tuế – Hổ – Phù/)).toHaveLength(1);
    expect(screen.getByTestId('school-switcher-bar').textContent).toContain(
      'Tác động: Tiền vận chậm nhịp để lọc rủi ro sớm.',
    );

    fireEvent.click(screen.getByTestId('school-switch-toan-thu'));
    expect(onChangeSilo).toHaveBeenCalledWith('toan-thu');

    fireEvent.click(screen.getByTestId('school-compare-trigger-btn'));
    expect(onOpenComparison).toHaveBeenCalledOnce();

    // Toàn Thư lens
    rerender(
      <SchoolSwitcherBar
        activeSilo="toan-thu"
        schoolLens={TOAN_THU_LENS}
        onChangeSilo={onChangeSilo}
        onOpenComparison={onOpenComparison}
      />,
    );
    expect(screen.getByTestId('lens-toan-thu-quotes').textContent).toContain('先明格局，次看眾星');

    // Bắc Phái lens
    rerender(
      <SchoolSwitcherBar
        activeSilo="bac-phai-phi-tinh"
        schoolLens={BAC_PHAI_LENS}
        onChangeSilo={onChangeSilo}
        onOpenComparison={onOpenComparison}
      />,
    );
    expect(screen.getByTestId('bac-phai-18-stars-badge').textContent).toContain('Thuần 18 tinh diệu');
    expect(screen.getByTestId('lens-bac-phai-sinh-nien').textContent).toContain('Hóa Lộc');
    expect(screen.getByTestId('lens-bac-phai-flights').textContent).toContain('Tài Bạch');
    const selfText = screen.getByTestId('lens-bac-phai-self-transforms').textContent ?? '';
    expect(selfText).toContain('→');
    expect(selfText).toContain('←');
    expect(screen.getByTestId('lens-bac-phai-tam-tai').textContent).toContain('Đại Vận');
  });

  it('SchoolComparisonModal does NOT fetch when open=false and fetches includeAltSilos=true ONLY when open=true', async () => {
    const mockBundle = createMockBundle('saigon-1968');
    const fetchSpy = vi.spyOn(apiClient, 'fetchChartBundle').mockResolvedValue({
      ...mockBundle,
      namPhaiSheet: mockBundle.activeSheet,
      toanThuSheet: { ...mockBundle.activeSheet, silo: 'toan-thu', siloLabelVi: 'Đẩu Số Toàn Thư' },
      bacPhaiSheet: {
        ...mockBundle.activeSheet,
        silo: 'bac-phai-phi-tinh',
        siloLabelVi: 'Bắc Phái Phi Tinh',
      },
    });
    const profile = { ...DEMO_PRESETS[0]!.profile, hasBirthDate: true, hasBirthTime: true };

    const { rerender } = render(
      <SchoolComparisonModal
        open={false}
        onClose={vi.fn()}
        profile={profile}
        activeSilo="nam-phai"
      />,
    );

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(screen.queryByTestId('school-comparison-modal')).toBeNull();

    rerender(
      <SchoolComparisonModal
        open={true}
        onClose={vi.fn()}
        profile={profile}
        activeSilo="nam-phai"
      />,
    );

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });
    expect(fetchSpy.mock.calls[0]?.[0]?.includeAltSilos).toBe(true);
    await waitFor(() => {
      expect(screen.getByTestId('school-comparison-modal')).toBeTruthy();
      expect(screen.getAllByTestId('school-compare-col-nam-phai').length).toBeGreaterThan(0);
    });
  });

  it('buildReadingModeDirective & buildCompactChartSummary enforce strict 3-school isolation', () => {
    const namDir = buildReadingModeDirective('expert', 'nam-phai');
    const toanDir = buildReadingModeDirective('expert', 'toan-thu');
    const bacDir = buildReadingModeDirective('expert', 'bac-phai-phi-tinh');

    expect(namDir).toContain('nam-phai');
    expect(namDir).toContain('Vòng Thái Tuế');
    expect(namDir).toContain('KHÔNG dùng Phi Hóa');

    expect(toanDir).toContain('toan-thu');
    expect(toanDir).toContain('Cổ Cách Cục');
    expect(toanDir).toContain('KHÔNG trộn Vòng Thái Tuế');

    expect(bacDir).toContain('bac-phai-phi-tinh');
    expect(bacDir).toContain('18 tinh diệu thuần khiết');
    expect(bacDir).toContain('TUYỆT ĐỐI KHÔNG nhắc tạp tinh, Miếu/Vượng/Đắc/Hãm, Tuần Trung, Triệt Lộ');

    // Verify Bắc Phái summary strips Miếu/Hãm, Tuần/Triệt, Vòng Thái Tuế and includes schoolLens flights
    const baseBundle = createMockBundle('saigon-1968');
    const mockReport: WebExpertReportViewModel = {
      schemaVersion: 'vanmenh.expert.v1',
      mode: 'FULL',
      targetYear: 2026,
      nominalAge: 59,
      headline: {
        archetypeTitleVi: 'Tử Vi tại Dần',
        oneMinuteVerdictVi: 'Bản mệnh ổn định.',
        cucMenhPlainVi: 'Thổ Ngũ Cục.',
        activeDaiHanSummaryVi: 'Đại hạn ổn định.',
        tuHuyetAlert: {
          palaceName: 'Quan Lộc',
          branchVi: 'Ngọ',
          branchIndex: 6,
          score: 70,
          riskPercent: 20,
          headlineVi: 'Giữ nhịp',
          plainReasonVi: 'Tránh vội vàng.',
          remedyVi: 'Ưu tiên từng việc.',
          sourceVi: 'Bắc Phái Phi Tinh',
        },
      },
      sixAspects: [],
      pastYears: [],
      palaceScores: [],
      monthlyWave: [],
      chapters: [],
      daiHanRoadmap: [],
      qaPresets: { topics: [], suggestedQuestions: [] },
      schoolLens: BAC_PHAI_LENS,
    };
    const bundle: WebFullBundle = {
      ...baseBundle,
      activeSheet: {
        ...baseBundle.activeSheet,
        silo: 'bac-phai-phi-tinh',
        siloLabelVi: 'Bắc Phái Phi Tinh',
      },
      schoolLens: BAC_PHAI_LENS,
      expertReport: mockReport,
    };
    const summary = buildCompactChartSummary(bundle, mockReport, 'plain');
    expect(summary).toContain('Sinh Niên Tứ Hóa A/B/C/D');
    expect(summary).toContain('Cung Can Phi Hóa');
    expect(summary).not.toContain('Vòng=');
    expect(summary).not.toContain('/Tuần');
    expect(summary).not.toContain('/Triệt');
  });

  it('streamWorkerAiChat forwards activeSilo in the JSON body to /ai/chat', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: new Headers({ 'Content-Type': 'application/json' }),
      json: async () => ({ ok: true, replyMarkdown: 'Luận giải theo Bắc Phái Phi Tinh.' }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const res = await streamWorkerAiChat({
      chartEvidence: buildReadingModeDirective('plain', 'bac-phai-phi-tinh'),
      messages: [{ role: 'user', content: 'Cung Tài Bạch thế nào?' }],
      readingMode: 'plain',
      activeSilo: 'bac-phai-phi-tinh',
    });

    expect(res.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body ?? '{}')) as Record<
      string,
      unknown
    >;
    expect(body.activeSilo).toBe('bac-phai-phi-tinh');
  });

  it('SharpBriefCard renders deterministic hooks at 0ms, refines via requestSharpBrief, and supports jump + skip', async () => {
    const baseBundle = createMockBundle('saigon-1968');
    const bundleWithSignals: WebFullBundle = {
      ...baseBundle,
      sharpSignals: SAMPLE_SHARP_SIGNALS,
      expertReport: baseBundle.expertReport
        ? { ...baseBundle.expertReport, sharpSignals: SAMPLE_SHARP_SIGNALS }
        : undefined,
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ok: true,
        headlineVi: 'Mạch chính đã tinh chỉnh: giữ kỷ luật để bứt tốc.',
        points: [
          {
            titleVi: 'Mệnh tự chủ sắc nét',
            insightVi: 'Đi đường dài có lộ trình rõ sẽ thắng lớn hơn chạy nước rút.',
            anchorTagVi: 'Mệnh Dần',
            recommendedChapterId: 'ban-than',
          },
        ],
      }),
    }) as unknown as typeof fetch;

    const onJumpChapter = vi.fn();
    const onSkip = vi.fn();

    const { container } = render(
      <SharpBriefCard
        bundle={bundleWithSignals}
        activeSilo="nam-phai"
        scanVisualCues={['Cung Mệnh tại Dần']}
        onJumpChapter={onJumpChapter}
        onSkip={onSkip}
      />,
    );

    // 0ms deterministic signal immediately visible before async fetch settles
    expect(screen.getByTestId('sharp-brief-card').textContent).toContain(
      'Mệnh có trục tự chủ rõ nét',
    );
    expect(screen.getByTestId('sharp-brief-scan-cues').textContent).toContain('Cung Mệnh tại Dần');

    // Async refinement arrives from /ai/sharp-brief
    await waitFor(() => {
      expect(screen.getByTestId('sharp-brief-card').textContent).toContain(
        'Mạch chính đã tinh chỉnh',
      );
    });

    // Quick jump buttons & 1-tap skip
    fireEvent.click(screen.getByTestId('sharp-brief-jump-nghe'));
    expect(onJumpChapter).toHaveBeenCalledWith('nghe');
    fireEvent.click(screen.getByTestId('sharp-brief-skip-btn'));
    expect(onSkip).toHaveBeenCalledOnce();

    // Forbidden emojis / scores check
    expect(container.textContent).not.toMatch(/✨|🔮|\/100/);
  });

  it('requestSharpBrief falls back gracefully (returns null) when worker fails', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('network down')) as unknown as typeof fetch;

    const res = await requestSharpBrief({
      activeSilo: 'toan-thu',
      sharpSignals: SAMPLE_SHARP_SIGNALS,
      chartSummary: 'Phái: Toàn Thư',
    });

    expect(res).toBeNull();
  });

  it('SharpBriefCard renders keyPointsVi bullets cleanly with wrapping classes when bundle provides signals', () => {
    const baseBundle = createMockBundle('saigon-1968');
    const enrichedSignals: WebSharpSignal[] = [
      {
        id: 'than-residence',
        titleVi: 'Thân cư Quan Lộc',
        evidenceVi: 'Cung Thân tại Quan Lộc (Dần).',
        plainHookVi: 'Trung vận gắn chặt nhịp công việc và trách nhiệm thực thi.',
        keyPointsVi: [
          'Định vị trung vận: Thành tựu gắn chặt năng lực nghề nghiệp.',
          'Điểm mạnh: Bền bỉ khi theo đuổi mục tiêu chuyên môn.',
          'Bẫy & Hóa giải: Tránh đem áp lực công việc về gia đình.',
        ],
        anchorTagVi: 'Thân cư Quan Lộc',
        recommendedChapterId: 'nghe',
        tone: 'positive',
      },
    ];
    const bundleWithEnriched: WebFullBundle = {
      ...baseBundle,
      sharpSignals: enrichedSignals,
      expertReport: baseBundle.expertReport
        ? { ...baseBundle.expertReport, sharpSignals: enrichedSignals }
        : undefined,
    };

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
    }) as unknown as typeof fetch;

    render(
      <SharpBriefCard
        bundle={bundleWithEnriched}
        activeSilo="nam-phai"
        onJumpChapter={vi.fn()}
        onSkip={vi.fn()}
      />,
    );

    const card = screen.getByTestId('sharp-brief-card');
    expect(card.className).toContain('[overflow-wrap:anywhere]');
    expect(card.textContent).toContain('Định vị trung vận: Thành tựu gắn chặt năng lực nghề nghiệp.');
    expect(card.textContent).toContain('Bẫy & Hóa giải: Tránh đem áp lực công việc về gia đình.');
  });
});
