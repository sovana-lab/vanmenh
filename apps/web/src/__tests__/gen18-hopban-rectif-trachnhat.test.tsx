/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HopBanModal } from '../components/HopBanModal';
import {
  TrachNhatTab,
  buildTrucActivityRationale,
  buildTu28ActivityRationale,
} from '../components/TrachNhatTab';
import { Result } from '../components/rectification/Result';
import type { ExtendedRectificationViewModel } from '../components/Step2Rectification';
import * as apiClient from '../lib/apiClient';
import { BRANCHES_VI } from '../lib/constants';
import { SHICHEN_TIME_RANGES } from '../lib/starMetadata';
import { createBlankBirthProfile, type BirthProfileState } from '../lib/urlState';
import type { WebCandidateChartSummary, WebTrachNhatDayResult } from '../types/viewModels';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function makeSyntheticProfile(overrides: Partial<BirthProfileState> = {}): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    id: 'gen18-ui-profile',
    fullName: 'Đỗ Gia Hưng',
    gender: 'male',
    year: 1994,
    month: 5,
    day: 18,
    hour: 9,
    minute: 15,
    birthLocation: 'Hà Nội',
    currentLocation: 'Đà Nẵng',
    hasBirthDate: true,
    hasBirthTime: true,
    hourOrigin: 'entered',
    hourCertaintyMode: 'EXACT_TIME',
    lockedShichenBranch: null,
    calendarMode: 'VN_HISTORICAL',
    activeSilo: 'nam-phai',
    targetYear: 2026,
    ...overrides,
  };
}

function makeRichHopBanReport() {
  const honNhan = {
    mode: 'HON_NHAN' as const,
    modeLabelVi: 'Hợp Hôn & Tình Duyên Gia Đạo',
    totalScore: 84,
    starRating: 5 as const,
    ratingLabelVi: 'Đại Cát Tương Hợp',
    bondType: 'SONG_LOC_GIAO_DUYEN' as const,
    bondTypeLabelVi: 'Song Lộc Giao Duyên',
    headlineVi: 'Hợp Hôn giữa Đỗ Gia Hưng & Trần Khánh Linh đạt 84/100.',
    pillars: [
      {
        id: 'doi_chieu_cung_chuyen_trach',
        titleVi: 'Phu Thê ↔ Mệnh & Nhật Nguyệt',
        score: 21,
        maxScore: 25,
        applicable: true,
        verdictVi: 'Ứng hợp sâu',
        highlightsVi: [
          'Cung Tử Tức hai lá số có nét hòa khí ấm áp, thuận tiếp nối gia phong và chăm chút tổ ấm chung.',
        ],
        cautionsVi: [],
      },
      {
        id: 'bo_khuyet_bat_tu_ngu_hanh',
        titleVi: 'Bổ Khuyết Bát Tự & Dụng Thần',
        score: 14,
        maxScore: 15,
        applicable: true,
        verdictVi: 'Bổ khuyết đắc lực',
        highlightsVi: [
          'Trụ Ngày Đinh Sửu – Nhâm Tý đắc cách Thiên Hợp Địa Hợp (Song Hợp Trụ: Đinh Nhâm hợp Mộc, chi Sửu – Tý Lục Hợp), nhân duyên gắn kết sâu và đồng nhịp cao.',
        ],
        cautionsVi: [
          'Hợp trụ hai lá số ghép đủ Tam Hình Dần–Tỵ–Thân (Vô Ân Chi Hình: Đỗ Gia Hưng góp Dần, Tỵ, Trần Khánh Linh góp Thân), nên rõ ràng ranh giới và giữ lời nhẹ nhàng.',
        ],
      },
    ],
    strengthsVi: [
      'Cung Tử Tức hai lá số có nét hòa khí ấm áp, thuận tiếp nối gia phong và chăm chút tổ ấm chung.',
    ],
    frictionPointsVi: ['Tránh nóng nảy khi công việc dồn áp lực cuối quý.'],
    actionableAdviceVi: [
      'Giữ nhịp trò chuyện minh bạch hàng tuần về kế hoạch tổ ấm và tài chính chung.',
    ],
    bestTimingHintVi: 'Năm 2026 (Bính Ngọ) thuận khởi sự và gắn kết lâu dài.',
  };

  return {
    schemaVersion: '1.0.0',
    silo: 'nam-phai' as const,
    targetYear: 2026,
    precision: 'FULL_2_CHART' as const,
    precisionNoticeVi: 'Đối chiếu đầy đủ 2 lá số Tử Vi 12 cung, Phi Tứ Hóa đa tầng và Bát Tự Tứ Trụ.',
    personA: {
      label: 'Đỗ Gia Hưng',
      gender: 'male' as const,
      lunarYearCanChiVi: 'Giáp Tuất',
      cucNameVi: 'Hỏa lục cục',
      napAmVi: 'Sơn Đầu Hỏa',
      archetypeId: 'TU_PHU_VU_TUONG',
      archetypeLabelVi: 'Tử Phủ Vũ Tướng',
      menhBranchVi: 'Dần',
      menhMajorStars: ['Tử Vi', 'Thiên Phủ'],
      phuTheMajorStars: ['Thất Sát'],
      phucDucMajorStars: ['Vũ Khúc'],
      quanLocMajorStars: ['Liêm Trinh'],
      taiBachMajorStars: ['Thái Âm'],
      phuMauMajorStars: ['Thái Dương'],
      tuTucMajorStars: ['Thiên Lương'],
      dayMasterVi: 'Đinh',
      dayMasterElementVi: 'Hỏa',
      dungThanElementVi: 'Mộc',
      hyThanElementVi: 'Hỏa',
      activeDaiHanRange: '26–35 tuổi',
      activeDaiHanPalaceName: 'Phúc Đức',
    },
    personB: {
      label: 'Trần Khánh Linh',
      gender: 'female' as const,
      lunarYearCanChiVi: 'Ất Hợi',
      cucNameVi: 'Thủy nhị cục',
      napAmVi: 'Sơn Đầu Hỏa',
      archetypeId: 'CO_NGUYET_DONG_LUONG',
      archetypeLabelVi: 'Cơ Nguyệt Đồng Lương',
      menhBranchVi: 'Hợi',
      menhMajorStars: ['Thiên Cơ', 'Thái Âm'],
      phuTheMajorStars: ['Thiên Đồng'],
      phucDucMajorStars: ['Thiên Lương'],
      quanLocMajorStars: ['Cự Môn'],
      taiBachMajorStars: ['Thiên Phủ'],
      phuMauMajorStars: ['Thái Dương'],
      tuTucMajorStars: ['Thiên Đồng'],
      dayMasterVi: 'Nhâm',
      dayMasterElementVi: 'Thủy',
      dungThanElementVi: 'Mộc',
      hyThanElementVi: 'Thủy',
      activeDaiHanRange: '24–33 tuổi',
      activeDaiHanPalaceName: 'Quan Lộc',
    },
    crossPhiHoaFlights: [],
    layeredPhiHoaFlights: { HON_NHAN: [], HOP_TAC: [], CHA_ME_CON_CAI: [], BAN_BE_DONG_NGHIEP: [] },
    palaceSuperposition: {
      aMenhInBPalace: 'Phu Thê',
      aThanInBPalace: 'Phúc Đức',
      bMenhInAPalace: 'Tử Tức',
      bThanInAPalace: 'Điền Trạch',
      menhBranchRelationVi: 'Lục Hợp tương thân',
      notesVi: ['Mệnh hai người ở thế Lục Hợp.'],
    },
    bacPhaiAnalysis: null,
    honNhan,
    hopTac: { ...honNhan, mode: 'HOP_TAC' as const, totalScore: 79 },
    chaMeConCai: { ...honNhan, mode: 'CHA_ME_CON_CAI' as const, totalScore: 76 },
    banBeDongNghiep: { ...honNhan, mode: 'BAN_BE_DONG_NGHIEP' as const, totalScore: 81 },
  };
}

function makeMockRectificationVm(
  overrides: Partial<ExtendedRectificationViewModel> = {},
): ExtendedRectificationViewModel {
  const summaries: WebCandidateChartSummary[] = BRANCHES_VI.map((branchVi, idx) => ({
    branchIndex: idx,
    branchVi: `Giờ ${branchVi}`,
    timeRangeLabel: SHICHEN_TIME_RANGES[idx] ?? '00:00–01:59',
    probPct: idx === 2 ? 44.0 : idx === 6 ? 33.0 : 2.3,
    cucNameVi: idx === 2 ? 'Thủy Nhị Cục' : 'Mộc Tam Cục',
    menhMajorsVi: idx === 2 ? 'Thiên Cơ (Miếu)' : 'Thái Dương (Vượng)',
    thanPalaceNameVi: idx === 2 ? 'Quan Lộc' : 'Tài Bạch',
    quanLocMajorsVi: 'Thiên Lương (Vượng)',
    taiBachMajorsVi: 'Thái Âm (Miếu)',
    phuTheMajorsVi: idx === 2 ? 'Thiên Đồng (Đắc)' : 'Cự Môn (Vượng)',
    hourPillarVi: `Giáp ${branchVi}`,
    hourTenGodVi: idx === 2 ? 'Thiên Ấn' : 'Chính Quan',
  }));

  return {
    status: 'IN_PROGRESS',
    hourCertaintyMode: 'UNKNOWN',
    entropyBits: 1.9,
    initialEntropyBits: 3.58,
    askedCount: 4,
    maxQuestions: 6,
    topBranchIndex: 2, // Dần
    topProbabilityPct: 44.0,
    top1ToTop2Ratio: 1.33,
    isInconclusive: true,
    posteriors: summaries.map((s) => ({
      branchIndex: s.branchIndex,
      branchVi: s.branchVi,
      timeRangeLabel: s.timeRangeLabel,
      probPct: s.probPct,
      probMicro: Math.round(s.probPct * 10000),
      isTop: s.branchIndex === 2,
      isBirthInput: s.branchIndex === 6,
    })),
    candidateSummaries: summaries,
    nextQuestion: null,
    answeredHistory: [
      {
        questionId: 'Q-CAREER',
        promptVi: 'Phong cách làm việc quen thuộc của bạn là gì?',
        answerId: 'opt-plan',
        answerLabelVi: 'Lập kế hoạch kỹ và phân tích chiều sâu',
      },
      {
        questionId: 'Q-FAMILY',
        promptVi: 'Giai đoạn tuổi trẻ bạn tự lập sớm hay ở gần gia đình?',
        answerId: 'opt-indep',
        answerLabelVi: 'Sớm tự lập xa nhà và chủ động quyết định',
      },
    ],
    evidenceTrace: [
      {
        questionId: 'Q-CAREER',
        answerLabelVi: 'Lập kế hoạch kỹ và phân tích chiều sâu',
        favoredBranches: ['Dần', 'Thân'],
        disfavoredBranches: ['Ngọ'],
        reasonVi: 'Cung Mệnh Thiên Cơ hợp lối tư duy phân tích có hệ thống',
      },
      {
        questionId: 'Q-FAMILY',
        answerLabelVi: 'Sớm tự lập xa nhà và chủ động quyết định',
        favoredBranches: ['Ngọ'],
        disfavoredBranches: [],
        reasonVi: 'Thái Dương cư Ngọ thường gắn với khuynh hướng tự lập sớm',
      },
    ],
    invariantSummaryVi: null,
    ...overrides,
  };
}

function makeTrachNhatDay(
  date: string,
  overrides: Partial<WebTrachNhatDayResult> = {},
): WebTrachNhatDayResult {
  return {
    date,
    epochDay: 20615,
    jdn: 2461203,
    lunarDate: { year: 2026, month: 4, day: 26, isLeapMonth: false, labelVi: '26/04/2026 ÂL' },
    solarTermVi: 'Mang Chủng',
    canChiYear: 'Bính Ngọ',
    canChiMonth: 'Giáp Ngọ',
    canChiDay: 'Ất Tỵ',
    dayStemIndex: 1,
    dayBranchIndex: 5,
    baziMonthBranchIndex: 6,
    truc12: {
      index: 8,
      id: 'thanh',
      nameVi: 'Thành',
      hanZi: '成',
      rating: 'CAT',
      isNguyetPha: false,
      summaryVi: 'Thuận cho khởi sự và ký kết.',
    },
    tu28: {
      index: 0,
      nameVi: 'Giác',
      hanZi: '角',
      fullNameVi: 'Giác Mộc Giao',
      elementVi: 'Mộc',
      quadrantVi: 'Thanh Long',
      rating: 'CAT',
      summaryVi: 'Cát tinh hanh thông.',
    },
    hoangDaoDay: true,
    hoangDaoGodIndex: 4,
    hoangDaoGodVi: 'Thiên Đức',
    hoangDaoHours: [
      {
        branchIndex: 1,
        branchVi: 'Sửu',
        canChiVi: 'Đinh Sửu',
        timeRange: '01:00–03:00',
        godVi: 'Ngọc Đường',
        isPersonalClash: false,
      },
      {
        branchIndex: 4,
        branchVi: 'Thìn',
        canChiVi: 'Canh Thìn',
        timeRange: '07:00–09:00',
        godVi: 'Tư Mệnh',
        isPersonalClash: false,
      },
    ],
    taboos: [],
    score: 86,
    tierVi: 'Đại Cát',
    clashReasons: [],
    auspiciousReasons: ['Ngày Hoàng Đạo (Thiên Đức)', 'Trực Thành đại cát'],
    ...overrides,
  };
}

describe('Gen-18B Frontend Mastery: Hợp Bàn Copy/Print, Khảo Giờ Explainability & Diff, Trạch Nhật Copy & 12 Trực Rationale', () => {
  it('renders Hợp Bàn copy & print buttons in results header and copies crisp summary including Thiên Hợp Địa Hợp, Tam Hình, and advice', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    vi.spyOn(apiClient, 'fetchHopBan').mockResolvedValue(makeRichHopBanReport() as never);

    const personA = makeSyntheticProfile();
    const personB = makeSyntheticProfile({
      id: 'gen18-partner',
      fullName: 'Trần Khánh Linh',
      gender: 'female',
      year: 1995,
      month: 7,
      day: 20,
      hour: 10,
      minute: 0,
      birthLocation: 'Huế',
    });

    render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <HopBanModal
            isOpen={true}
            currentProfile={personA}
            initialPartnerProfile={personB}
            savedProfiles={[]}
            onClose={vi.fn()}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    fireEvent.click(screen.getByTestId('run-hopban-btn'));
    const copyBtn = await screen.findByTestId('hopban-copy-summary-btn');
    const printBtn = screen.getByTestId('hopban-print-summary-btn');

    expect(copyBtn.textContent).toContain('Sao chép tóm tắt Hợp Bàn');
    expect(printBtn.textContent).toContain('In tóm tắt');

    fireEvent.click(copyBtn);
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));

    const copiedText = String(writeText.mock.calls[0]![0]);
    expect(copiedText).toContain('TÓM TẮT HỢP BÀN');
    expect(copiedText).toContain('Đỗ Gia Hưng');
    expect(copiedText).toContain('Trần Khánh Linh');
    expect(copiedText).toContain('84/100');
    expect(copiedText).toContain('Thiên Hợp Địa Hợp');
    expect(copiedText).toContain('Tam Hình');
    expect(copiedText).toContain('Gợi ý đồng hành');
    expect(copiedText).toContain('Giữ nhịp trò chuyện minh bạch');
    expect(copiedText.toLowerCase()).not.toContain('sha-256');
    expect(copyBtn.textContent).toContain('Đã sao chép tóm tắt');

    fireEvent.click(printBtn);
    expect(printSpy).toHaveBeenCalledOnce();
  });

  it('renders Khảo Giờ Sinh plain-Vietnamese winner-vs-runner-up synthesis card and highlights differing cells with Khác biệt badge', () => {
    const vm = makeMockRectificationVm();
    render(
      <Result
        rectification={vm}
        userAge={31}
        birthInputBranch={6}
        hourCertaintyMode="UNKNOWN"
        onAnswerQuestion={vi.fn()}
        onConfirmHospitalHour={vi.fn()}
        onManualLockBranch={vi.fn()}
        onResetRectification={vi.fn()}
        onProceedStep3={vi.fn()}
        onReadGeneral={vi.fn()}
      />,
    );

    // 1) Open "Xem chi tiết đối chiếu" -> natural-language "Vì sao giờ Dần vượt trội hơn giờ Ngọ?" card
    fireEvent.click(screen.getByRole('button', { name: 'Xem chi tiết đối chiếu' }));
    const whyCard = screen.getByTestId('rectification-why-top-card');
    expect(whyCard.textContent).toContain('Vì sao giờ Dần vượt trội hơn giờ Ngọ?');
    expect(whyCard.textContent).toContain('Lập kế hoạch kỹ và phân tích chiều sâu');
    expect(whyCard.textContent).toContain('Sớm tự lập xa nhà và chủ động quyết định');
    expect(screen.getByTestId('rectification-uncertainty-note').textContent).toContain('Chưa chốt cứng');

    // Plain-VN synthesis card surfaces winner-vs-runner-up rationale without raw branch dump inside the summary card
    expect(whyCard.textContent).not.toContain('Tăng điểm:');
    expect(whyCard.textContent).not.toContain('Giảm điểm:');
    const trace = screen.getByTestId('rectification-evidence-trace');
    expect(trace.textContent).toContain('Tăng điểm: Dần, Thân');

    // 2) Open "So sánh hai khung giờ" -> differing cells carry data-diff="true" + "Khác biệt" badge
    fireEvent.click(screen.getByRole('button', { name: 'So sánh hai khung giờ' }));
    const compGrid = screen.getByTestId('top-candidates-comparison-grid');
    expect(screen.getByTestId('top-candidates-diff-summary').textContent).toContain('Khác biệt');

    const cardTop = screen.getByTestId('top-candidate-card-2');
    const cardRunner = screen.getByTestId('top-candidate-card-6');

    const topDiffRows = Array.from(cardTop.querySelectorAll('[data-diff="true"]'));
    const runnerDiffRows = Array.from(cardRunner.querySelectorAll('[data-diff="true"]'));
    // 5 fields differ: Mệnh, Thân, Cục, Phu Thê, Trụ giờ; 2 fields match: Quan Lộc, Tài Bạch
    expect(topDiffRows).toHaveLength(5);
    expect(runnerDiffRows).toHaveLength(5);
    expect(topDiffRows.some((el) => el.textContent?.includes('Chính tinh Mệnh'))).toBe(true);
    expect(topDiffRows.some((el) => el.textContent?.includes('Thân cư Quan Lộc'))).toBe(true);
    expect(topDiffRows.some((el) => el.textContent?.includes('Thủy Nhị Cục'))).toBe(true);
    expect(topDiffRows.every((el) => el.textContent?.includes('Khác biệt'))).toBe(true);
    expect(topDiffRows.some((el) => el.textContent?.includes('Tài Bạch'))).toBe(false);
    expect(within(compGrid).getAllByText('Khác biệt').length).toBeGreaterThanOrEqual(10);
  });

  it('renders Trạch Nhật optional ceremony note, copies full Ngày Đẹp & Giờ Hoàng Đạo card, and explains 12 Trực & 28 Tú fit vs chosen activity', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    const dayGood = makeTrachNhatDay('2026-06-10');
    const dayPha = makeTrachNhatDay('2026-06-11', {
      score: 42,
      tierVi: 'Cần Lưu Tâm',
      hoangDaoDay: false,
      hoangDaoGodVi: 'Chu Tước',
      truc12: {
        index: 6,
        id: 'pha',
        nameVi: 'Phá',
        hanZi: '破',
        rating: 'HUNG',
        isNguyetPha: true,
        summaryVi: 'Ngày Nguyệt Phá, xung phá mạnh.',
      },
      tu28: {
        index: 12,
        nameVi: 'Nguy',
        hanZi: '危',
        fullNameVi: 'Nguy Nguyệt Yến',
        elementVi: 'Nguyệt',
        quadrantVi: 'Huyền Vũ',
        rating: 'HUNG',
        summaryVi: 'Sao hung cần cẩn trọng.',
      },
      taboos: ['Nguyệt Phá'],
    });

    const report = {
      sha256: 'a'.repeat(64),
      basis: 'SOLAR_TERM_MONTH' as const,
      calendarMode: 'VN_HISTORICAL' as const,
      location: 'Đà Nẵng',
      startDate: '2026-06-10',
      endDate: '2026-06-11',
      activity: 'ky-hop-dong' as const,
      personalized: true,
      totalDaysEvaluated: 2,
      days: [dayGood, dayPha],
      topDays: [dayGood, dayPha],
    };

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(report), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;

    render(<TrachNhatTab profile={makeSyntheticProfile()} />);

    await waitFor(() => {
      expect(screen.getByTestId('trach-nhat-day-2026-06-10')).toBeTruthy();
    });

    // Switch activity to "Ký hợp đồng" and type an optional ceremony note
    fireEvent.click(screen.getByRole('button', { name: 'Ký hợp đồng' }));
    const noteInput = screen.getByTestId('trach-nhat-ceremony-note-input') as HTMLInputElement;
    fireEvent.change(noteInput, { target: { value: 'Ký hợp đồng thuê mặt bằng' } });
    expect(noteInput.value).toBe('Ký hợp đồng thuê mặt bằng');

    await waitFor(() => {
      expect(screen.getByTestId('trach-nhat-truc-rationale-2026-06-10').textContent).toContain(
        'ký hợp đồng',
      );
    });

    // Plain-VN inline 12 Trực & 28 Tú rationales distinguish fit vs caution
    const goodTrucRat = screen.getByTestId('trach-nhat-truc-rationale-2026-06-10');
    const phaTrucRat = screen.getByTestId('trach-nhat-truc-rationale-2026-06-11');
    const goodTuRat = screen.getByTestId('trach-nhat-tu-rationale-2026-06-10');
    const hungTuRat = screen.getByTestId('trach-nhat-tu-rationale-2026-06-11');

    expect(goodTrucRat.textContent).toContain('Trực Thành');
    expect(goodTrucRat.textContent).toContain('Hợp cho ký hợp đồng');
    expect(phaTrucRat.textContent).toContain('Nguyệt Phá');
    expect(phaTrucRat.textContent).toContain('nên tránh ký hợp đồng');
    expect(goodTuRat.textContent).toContain('Sao Giác');
    expect(hungTuRat.textContent).toContain('Sao Nguy');

    // Click "Sao chép Ngày Đẹp & Giờ Hoàng Đạo" on recommended day card
    const copyDayBtn = screen.getByTestId('trach-nhat-copy-day-2026-06-10');
    expect(copyDayBtn.textContent).toContain('Sao chép Ngày Đẹp & Giờ Hoàng Đạo');
    fireEvent.click(copyDayBtn);

    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    const copiedCard = String(writeText.mock.calls[0]![0]);
    expect(copiedCard).toContain('NGÀY ĐẸP TRẠCH NHẬT · Ký hợp đồng');
    expect(copiedCard).toContain('Mục tiêu cụ thể: Ký hợp đồng thuê mặt bằng');
    expect(copiedCard).toContain('Địa điểm: Đà Nẵng');
    expect(copiedCard).toContain('10/06/2026');
    expect(copiedCard).toContain('26/04/2026 ÂL');
    expect(copiedCard).toContain('Ất Tỵ');
    expect(copiedCard).toContain('86/100 · Đại Cát');
    expect(copiedCard).toContain('Trực Thành');
    expect(copiedCard).toContain('Giác Mộc Giao');
    expect(copiedCard).toContain('Giờ Thìn (07:00–09:00)');
    expect(copyDayBtn.textContent).toContain('Đã sao chép Ngày Đẹp');

    // Top section still contains only card buttons (no nested buttons added)
    const topSection = screen.getByTestId('trach-nhat-top-section');
    expect(within(topSection).getAllByRole('button')).toHaveLength(2);

    // Direct unit check on pure rationale builders across Trực Định (fits ký hợp đồng, cautions xuất hành)
    const dinhFit = buildTrucActivityRationale(
      { index: 4, id: 'dinh', nameVi: 'Định', hanZi: '定', rating: 'CAT', isNguyetPha: false, summaryVi: '' },
      'ky-hop-dong',
    );
    const dinhCaution = buildTrucActivityRationale(
      { index: 4, id: 'dinh', nameVi: 'Định', hanZi: '定', rating: 'CAT', isNguyetPha: false, summaryVi: '' },
      'xuat-hanh',
    );
    expect(dinhFit.tone).toBe('fit');
    expect(dinhCaution.tone).toBe('caution');
    expect(
      buildTu28ActivityRationale(dayGood.tu28, 'khai-truong').tone,
    ).toBe('fit');
  });
});
