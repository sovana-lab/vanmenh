/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BaziLiuyaoPanel, preloadLiuyaoJournal } from '../src/components/BaziLiuyaoPanel';
import { ExpertQaTab } from '../src/components/expert/ExpertQaTab';
import { ExtendedToolsTab } from '../src/components/expert/ExtendedToolsTab';
import {
  createBlankBirthProfile,
  DEMO_PRESETS,
  type BirthProfileState,
  type ToolSubTabId,
} from '../src/lib/urlState';
import type { WebExpertReportViewModel, WebFullBundle, WebTrachNhatReport } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function makeExpertReport(): WebExpertReportViewModel {
  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear: 2026,
    nominalAge: 31,
    headline: {
      archetypeTitleVi: 'Cơ Nguyệt Đồng Lương · Vững chuyên môn',
      oneMinuteVerdictVi: 'Tư duy mạch lạc, tiến bền vững theo chuyên môn.',
      cucMenhPlainVi: 'Cục sinh Bản Mệnh.',
      activeDaiHanSummaryVi: 'Đại hạn 24–33 tại cung Phúc Đức.',
      tuHuyetAlert: {
        palaceName: 'Nô Bộc',
        branchVi: 'Ngọ',
        branchIndex: 6,
        score: 48,
        riskPercent: 52,
        headlineVi: 'Lưu tâm giao kết bạn bè',
        plainReasonVi: 'Tránh hùn hạp thiếu hợp đồng.',
        remedyVi: 'Giữ minh bạch giấy tờ.',
        sourceVi: 'Tử Vi Đẩu Số Toàn Thư',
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
          focusPalaceName: 'Quan Lộc',
          focusBranchVi: 'Hợi',
          hintVi: 'Xét cung Quan Lộc (Hợi).',
          defaultQuestionVi: 'Hướng công danh năm nay ra sao?',
        },
        {
          id: 'tien-bac',
          labelVi: 'Tài lộc',
          hanSeal: '財',
          focusPalaceName: 'Tài Bạch',
          focusBranchVi: 'Mùi',
          hintVi: 'Xét cung Tài Bạch (Mùi).',
          defaultQuestionVi: 'Tài chính năm nay có thuận lợi không?',
        },
      ],
      suggestedQuestions: [
        {
          topicId: 'cong-danh',
          labelVi: 'Năm 2026 có nên chuyển việc không?',
          questionVi: 'Năm 2026 có nên chuyển việc không?',
        },
      ],
    },
  };
}

function makeBundleWithReport(): WebFullBundle {
  const base = createMockBundle('saigon-1968');
  return {
    ...base,
    expertReport: makeExpertReport(),
  };
}

function makeExtendedToolsProps(
  overrides: Partial<React.ComponentProps<typeof ExtendedToolsTab>> = {},
): React.ComponentProps<typeof ExtendedToolsTab> {
  return {
    initialSubTab: 'bazi-liuyao',
    profile: DEMO_PRESETS[0]!.profile,
    bundle: makeBundleWithReport(),
    rectification: null,
    rectError: null,
    userAge: 31,
    castMode: 'mai-hoa',
    onCastMaiHoa: vi.fn(),
    onCastThreeCoins: vi.fn(),
    onAnswerQuestion: vi.fn(),
    onConfirmHospitalHour: vi.fn(),
    onManualLockBranch: vi.fn(),
    onResetRectification: vi.fn(),
    onProceedToReading: vi.fn(),
    onOpenHopBan: vi.fn(),
    onOpenSavedProfiles: vi.fn(),
    onOpenPoster: vi.fn(),
    onOpenShare: vi.fn(),
    onOpenCalibration: vi.fn(),
    savedCount: 2,
    onInspectPalace: vi.fn(),
    onCopyAiPrompt: vi.fn(),
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('BaziLiuyaoPanel — Live Tứ Trụ Bát Tự & Gieo Quẻ Lục Hào', () => {
  it('renders both Tứ Trụ Bát Tự and Gieo Quẻ Lục Hào tabs and switches cleanly in uncontrolled & controlled modes', async () => {
    const bundle = createMockBundle('saigon-1968');
    const onChangeSection = vi.fn();

    const { rerender } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <BaziLiuyaoPanel
            bazi={bundle.bazi}
            liuyao={bundle.liuyao}
            castMode="mai-hoa"
            onCastMaiHoa={vi.fn()}
            onCastThreeCoins={vi.fn()}
            hasBirthDate={true}
            mode="realm5"
            activeSection="bat-tu"
            onChangeSection={onChangeSection}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const baziTab = screen.getByRole('tab', { name: /Tứ Trụ Bát Tự/i });
    const liuyaoTab = screen.getByRole('tab', { name: /Gieo Quẻ Lục Hào/i });
    expect(baziTab.getAttribute('aria-selected')).toBe('true');
    expect(liuyaoTab.getAttribute('aria-selected')).toBe('false');

    fireEvent.click(liuyaoTab);
    expect(onChangeSection).toHaveBeenCalledWith('gieo-que');

    rerender(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <BaziLiuyaoPanel
            bazi={bundle.bazi}
            liuyao={bundle.liuyao}
            castMode="mai-hoa"
            onCastMaiHoa={vi.fn()}
            onCastThreeCoins={vi.fn()}
            hasBirthDate={true}
            mode="realm5"
            activeSection="gieo-que"
            onChangeSection={onChangeSection}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    expect(screen.getByRole('tab', { name: /Gieo Quẻ Lục Hào/i }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText(/Gieo quẻ hỏi việc theo thời khắc hiện tại/i)).toBeTruthy();
    expect(await screen.findByRole('button', { name: /Lưu quẻ vào nhật ký/i })).toBeTruthy();
  });

  it('supports standalone Gieo Quẻ Lục Hào when hasBirthDate is false and preloads LiuyaoJournal cleanly', async () => {
    preloadLiuyaoJournal();
    const bundle = createMockBundle('saigon-1968');
    const onOpenCalibration = vi.fn();

    const { container } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <BaziLiuyaoPanel
            bazi={bundle.bazi}
            liuyao={bundle.liuyao}
            castMode="coin-cast"
            onCastMaiHoa={vi.fn()}
            onCastThreeCoins={vi.fn()}
            hasBirthDate={false}
            mode="realm5"
            onOpenCalibration={onOpenCalibration}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    // Defaults to Gieo Quẻ Lục Hào when hasBirthDate is false
    expect(screen.getByRole('tab', { name: /Gieo Quẻ Lục Hào/i }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByText(/Gieo quẻ hỏi việc theo thời khắc hiện tại/i)).toBeTruthy();
    expect(container.querySelector('.vm-bazi-pillars-grid')).toBeNull();

    // Switching to Bát Tự shows missing-birth prompt rather than bogus pillars
    fireEvent.click(screen.getByRole('tab', { name: /Tứ Trụ Bát Tự/i }));
    expect(screen.getByText(/Khắc ngày giờ sinh để lập chính xác 4 Bia Đá Tứ Trụ/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Quay lại Gieo Quẻ hỏi việc/i }));
    expect(screen.getByRole('tab', { name: /Gieo Quẻ Lục Hào/i }).getAttribute('aria-selected')).toBe('true');
  });
});

describe('ExtendedToolsTab — All 5 Live Tool Subtabs & Standalone Support', () => {
  it('exposes all 5 subtabs and renders each subtab without normalizing hoi-chuyen-gia or chon-ngay', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: false, error: 'Offline test stub' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const onChangeSubTab = vi.fn();
    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <ExtendedToolsTab
            {...makeExtendedToolsProps({
              initialSubTab: 'hoi-chuyen-gia',
              section: 'bat-tu',
              onChangeSubTab,
            })}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const expectedTabs: Array<{ id: ToolSubTabId; label: RegExp }> = [
      { id: 'hoi-chuyen-gia', label: /^Hỏi Chuyên Gia$/i },
      { id: 'bazi-liuyao', label: /^Bát Tự & Gieo Quẻ$/i },
      { id: 'chon-ngay', label: /^Chọn Ngày Tốt$/i },
      { id: 'hop-ban', label: /^Hợp Bàn$/i },
      { id: 'khao-gio', label: /^Khảo Giờ Sinh$/i },
    ];

    for (const tab of expectedTabs) {
      expect(screen.getByRole('tab', { name: tab.label })).toBeTruthy();
    }

    // 1. Hỏi Chuyên Gia renders even when section="bat-tu" is passed (studioState contract)
    expect(await screen.findByText('Hỏi Theo Lá Số')).toBeTruthy();

    // 2. Bát Tự & Gieo Quẻ
    fireEvent.click(screen.getByRole('tab', { name: /^Bát Tự & Gieo Quẻ$/i }));
    expect(onChangeSubTab).toHaveBeenCalledWith('bazi-liuyao');
    expect(await screen.findByRole('tab', { name: /Gieo Quẻ Lục Hào/i })).toBeTruthy();

    // 3. Chọn Ngày Tốt
    fireEvent.click(screen.getByRole('tab', { name: /^Chọn Ngày Tốt$/i }));
    expect(onChangeSubTab).toHaveBeenCalledWith('chon-ngay');
    expect(await screen.findByText(/Chọn Ngày Tốt/i, { selector: 'h2, h3, span' })).toBeTruthy();

    // 4. Hợp Bàn (full-page inline HopBanWorkspace, zero popup wall)
    fireEvent.click(screen.getByRole('tab', { name: /^Hợp Bàn$/i }));
    expect(onChangeSubTab).toHaveBeenCalledWith('hop-ban');
    expect(await screen.findByTestId('hopban-inline-workspace')).toBeTruthy();
    expect(screen.getByRole('heading', { name: /Đối Chiếu Độ Hòa Hợp 2 Lá Số/i })).toBeTruthy();

    // 5. Khảo Giờ Sinh (notifies parent cleanly; EastStudioWorkspace owns HourSourceCheck & Step2Rectification)
    fireEvent.click(screen.getByRole('tab', { name: /^Khảo Giờ Sinh$/i }));
    expect(onChangeSubTab).toHaveBeenCalledWith('khao-gio');
  });

  it('allows standalone Chọn Ngày Tốt and Gieo Quẻ Lục Hào when hasRealBirthDate is false', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: false, error: 'Stubbed offline' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const blankProfile: BirthProfileState = {
      ...createBlankBirthProfile(),
      hasBirthDate: false,
      hasBirthTime: false,
    };

    const { rerender } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <ExtendedToolsTab
            {...makeExtendedToolsProps({
              activeSubTab: 'chon-ngay',
              profile: blankProfile,
              bundle: null,
            })}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    // Chọn Ngày Tốt renders directly without requiring birth date or bundle
    expect(screen.queryByText(/CHƯA CÓ THÔNG TIN SINH THẦN/i)).toBeNull();
    expect(await screen.findByRole('button', { name: /Khai trương/i })).toBeTruthy();

    // Gieo Quẻ Lục Hào inside bazi-liuyao renders standalone with bundle.liuyao even when !hasBirthDate
    rerender(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <ExtendedToolsTab
            {...makeExtendedToolsProps({
              activeSubTab: 'bazi-liuyao',
              section: 'gieo-que',
              profile: blankProfile,
              bundle: makeBundleWithReport(),
            })}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    expect(await screen.findByText(/Gieo quẻ hỏi việc theo thời khắc hiện tại/i)).toBeTruthy();
    expect(screen.queryByText(/CHƯA CÓ THÔNG TIN SINH THẦN/i)).toBeNull();
  });

  it('resets TrachNhatTab state cleanly when switching birth profiles so stale cross-profile results never leak', async () => {
    const profileA = DEMO_PRESETS[0]!.profile;
    const profileB: BirthProfileState = {
      ...profileA,
      id: 'profile-b',
      year: 1995,
      month: 6,
      day: 15,
    };

    const profileAReportDay = {
      date: '2026-06-01',
      epochDay: 20605,
      jdn: 2461193,
      lunarDate: { year: 2026, month: 4, day: 16, isLeapMonth: false, labelVi: '16/04/2026 ÂL' },
      solarTermVi: 'Tiểu Mãn',
      canChiYear: 'Bính Ngọ',
      canChiMonth: 'Quý Tỵ',
      canChiDay: 'Mậu Thân',
      dayStemIndex: 4,
      dayBranchIndex: 8,
      baziMonthBranchIndex: 5,
      truc12: {
        index: 1,
        id: 'tru',
        nameVi: 'Trừ',
        hanZi: '除',
        rating: 'CAT' as const,
        isNguyetPha: false,
        summaryVi: 'Tống cựu nghinh tân.',
      },
      tu28: {
        index: 4,
        nameVi: 'Phòng',
        hanZi: '房',
        fullNameVi: 'Phòng Nhật Thố',
        elementVi: 'Nhật',
        quadrantVi: 'Đông Phương Thanh Long',
        rating: 'CAT' as const,
        summaryVi: 'Cát tú.',
      },
      hoangDaoDay: true,
      hoangDaoGodIndex: 0,
      hoangDaoGodVi: 'Thanh Long',
      hoangDaoHours: [],
      taboos: [],
      score: 88,
      tierVi: 'Đại Cát' as const,
      clashReasons: [],
      auspiciousReasons: ['Kết quả riêng Hồ sơ A (1968)'],
    };
    const profileAReport: WebTrachNhatReport = {
      sha256: 'a'.repeat(64),
      basis: 'SOLAR_TERM_MONTH',
      calendarMode: 'VN_HISTORICAL',
      location: 'Thành phố Hà Nội',
      startDate: '2026-06-01',
      endDate: '2026-06-01',
      activity: 'tong-quat',
      personalized: true,
      totalDaysEvaluated: 1,
      personalProfile: {
        natalYearCanChi: 'Mậu Thân',
        natalDayCanChi: 'Giáp Tý',
        dayMasterVi: 'Giáp (Mộc)',
        dungThanElementVi: 'Thủy',
        hyThanElementVi: 'Mộc',
        kyThanElementsVi: ['Kim'],
        menhBranchVi: 'Dần',
      },
      days: [profileAReportDay],
      topDays: [profileAReportDay],
    };

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify(profileAReport), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      )
      .mockRejectedValueOnce(new Error('Network offline for profile B'));

    const { rerender } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <ExtendedToolsTab
            {...makeExtendedToolsProps({
              activeSubTab: 'chon-ngay',
              profile: profileA,
            })}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    // Wait for Profile A's report to render
    expect(await screen.findByText(/Kết quả riêng Hồ sơ A \(1968\)/i)).toBeTruthy();
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // Switch to Profile B whose request fails -> Profile A's stale result MUST be cleared!
    rerender(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <ExtendedToolsTab
            {...makeExtendedToolsProps({
              activeSubTab: 'chon-ngay',
              profile: profileB,
            })}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    await waitFor(() => {
      expect(screen.queryByText(/Kết quả riêng Hồ sơ A \(1968\)/i)).toBeNull();
    });
    expect(await screen.findByText(/Network offline for profile B/i)).toBeTruthy();
  });
});

describe('ExpertQaTab — Deterministic Localhost Q&A, Palace Jump, History & Offline AI Toggle', () => {
  it('submits suggested & custom questions with rectAnswers, renders citations & palace jump button, and switches history chips', async () => {
    const bundle = makeBundleWithReport();
    const report = bundle.expertReport!;
    const onInspectPalace = vi.fn();
    const rectAnswers = [{ questionId: 'q1', optionId: 'opt-a' }];

    let askCalls = 0;
    const qa1Payload = {
      ok: true,
      answer: {
        code: 'VM-QA-01',
        mode: 'FULL',
        topicId: 'cong-danh',
        topicLabelVi: 'Công danh',
        hanSeal: '官',
        questionEchoVi: 'Năm 2026 có nên chuyển việc không?',
        focusYear: 2026,
        stepsTraceVi: ['Xét cung Quan Lộc (Hợi)'],
        verdictVi: 'Nên giữ nền tảng trước quý 3 rồi mới dịch chuyển.',
        starAnalysisVi: 'Cung Quan Lộc có Thiên Lương đắc địa.',
        timingAnalysisVi: 'Lưu niên 2026 chiếu sáng tam hợp công việc.',
        cautionAndAdviceVi: 'Tránh ký cam kết vội trong tháng 4 âm.',
        evidence: {
          focusPalaces: [
            {
              palaceName: 'Quan Lộc',
              branchVi: 'Hợi',
              branchIndex: 11,
              relationVi: 'Chính cung',
              keyStars: ['Thiên Lương'],
              tuanTriet: [],
              sihuaTags: ['Hóa Khoa'],
            },
          ],
          classicalCitations: [
            {
              kind: 'classical_axiom',
              sourceVi: 'Tử Vi Đẩu Số Toàn Thư · Quan Lộc',
              quoteVi: 'Thiên Lương nhập Quan Lộc chủ vững chuyên môn.',
            },
          ],
        },
        disclaimerVi: 'Nội dung tham khảo theo lá số.',
      },
    };
    const qa2Payload = {
      ok: true,
      answer: {
        code: 'VM-QA-02',
        mode: 'FULL',
        topicId: 'tien-bac',
        topicLabelVi: 'Tài lộc',
        hanSeal: '財',
        questionEchoVi: 'Dòng tiền cuối năm thế nào?',
        focusYear: 2026,
        stepsTraceVi: ['Xét cung Tài Bạch (Mùi)'],
        verdictVi: 'Dòng tiền cuối năm ổn định và có khoản tích lũy.',
        starAnalysisVi: 'Tài Bạch có Thái Âm sáng.',
        timingAnalysisVi: 'Tháng 10 âm lịch thuận lợi thu hồi công nợ.',
        cautionAndAdviceVi: 'Hạn chế đầu tư ngắn hạn rủi ro cao.',
        evidence: {
          focusPalaces: [
            {
              palaceName: 'Tài Bạch',
              branchVi: 'Mùi',
              branchIndex: 7,
              relationVi: 'Chính cung',
              keyStars: ['Thái Âm'],
              tuanTriet: [],
              sihuaTags: [],
            },
          ],
          classicalCitations: [],
        },
        disclaimerVi: 'Nội dung tham khảo theo lá số.',
      },
    };

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/ai/chat')) {
        return new Response(JSON.stringify({ ok: false }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      askCalls += 1;
      return new Response(JSON.stringify(askCalls === 1 ? qa1Payload : qa2Payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    render(
      <ExpertQaTab
        profile={DEMO_PRESETS[0]!.profile}
        bundle={bundle}
        report={report}
        readingMode="plain"
        rectAnswers={rectAnswers}
        rectStatus="LOCKED"
        onInspectPalace={onInspectPalace}
      />,
    );

    // 1. Click suggested chip -> deterministic POST /api/expert/ask with rectAnswers
    fireEvent.click(screen.getByRole('button', { name: /Năm 2026 có nên chuyển việc không\?/i }));

    await waitFor(() => {
      expect(screen.getByText(/VM-QA-01/)).toBeTruthy();
    });
    const firstPayload = JSON.parse(String((fetchSpy.mock.calls[0]?.[1] as RequestInit).body));
    expect(firstPayload.rectAnswers).toEqual(rectAnswers);
    expect(firstPayload.rectStatus).toBe('LOCKED');

    // Focus palace jump button works immediately in plain mode
    fireEvent.click(screen.getByTestId('qa-inspect-palace-11'));
    expect(onInspectPalace).toHaveBeenCalledWith(11);

    // Classical citation accordion is available on demand even in plain mode
    fireEvent.click(screen.getByRole('button', { name: /Căn cứ sao & nguồn cổ thư \(1 nguồn\)/i }));
    expect(screen.getByText(/Tử Vi Đẩu Số Toàn Thư · Quan Lộc/)).toBeTruthy();

    // 2. Submit second question -> session history chips appear and allow switching back
    fireEvent.click(screen.getByRole('button', { name: 'Tài lộc' }));
    fireEvent.change(screen.getByLabelText(/Câu hỏi của bạn/i), {
      target: { value: 'Dòng tiền cuối năm thế nào?' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Xem luận giải/i }));

    await waitFor(() => {
      expect(screen.getByText(/Dòng tiền cuối năm ổn định và có khoản tích lũy/i)).toBeTruthy();
    });

    expect(screen.getByText(/Các câu đã hỏi trong phiên \(2\)/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /VM-QA-01/i }));
    expect(screen.getByText(/Nên giữ nền tảng trước quý 3/i)).toBeTruthy();
  });

  it('replaces redundant inline AI accordion with 1-click floating chat launcher without triggering network calls', () => {
    const bundle = makeBundleWithReport();
    const report = bundle.expertReport!;
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));
    const receivedEvents: Array<{ prefillQuestion?: string; topicId?: string }> = [];
    const onOpenChat = (ev: Event) => {
      receivedEvents.push((ev as CustomEvent<{ prefillQuestion?: string; topicId?: string }>).detail);
    };
    window.addEventListener('vm:open-floating-ai-chat', onOpenChat);

    try {
      render(
        <ExpertQaTab
          profile={DEMO_PRESETS[0]!.profile}
          bundle={bundle}
          report={report}
          onInspectPalace={vi.fn()}
        />,
      );

      expect(screen.queryByTestId('ai-thay-so-card')).toBeNull();
      expect(screen.queryByTestId('expert-qa-ai-details')).toBeNull();

      // Clicking 1-click floating chat CTA emits bus event with current draft/topic without fetching
      fireEvent.change(screen.getByLabelText(/Câu hỏi của bạn/i), {
        target: { value: 'Năm 2027 công việc thế nào?' },
      });
      fireEvent.click(screen.getByTestId('expert-qa-open-floating-chat'));
      expect(receivedEvents).toHaveLength(1);
      expect(receivedEvents[0]?.prefillQuestion).toBe('Năm 2027 công việc thế nào?');
      expect(receivedEvents[0]?.topicId).toBe('cong-danh');
      expect(fetchSpy).not.toHaveBeenCalled();

      // Deterministic Q&A form above remains completely intact
      expect(screen.getByText('Hỏi Theo Lá Số')).toBeTruthy();
    } finally {
      window.removeEventListener('vm:open-floating-ai-chat', onOpenChat);
    }
  });
});
