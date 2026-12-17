/** @vitest-environment jsdom */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  computeWestNatal,
  computeWestSynastry,
  computeWestTransits,
  computeWestVedic,
} from '../../../api/_lib/westEngine';
import { LiuyaoJournalPanel, type LiuyaoJournalPanelProps } from '../src/components/LiuyaoJournalPanel';
import { TrachNhatTab } from '../src/components/TrachNhatTab';
import { LiuyaoDivinationSection } from '../src/components/bazi-liuyao/LiuyaoDivinationSection';
import { LiuyaoScholarlyLinesTable } from '../src/components/bazi-liuyao/LiuyaoScholarlyLinesTable';
import {
  LIUYAO_JOURNAL_STORAGE_KEY,
  createJournalEntryFromCast,
  mergeJournalEntries,
  parseAndValidateJournalImport,
  resolveJournalEntryCreatedAtMs,
  saveLiuyaoJournal,
} from '../src/lib/liuyaoJournal';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import type {
  WebLiuyaoLineViewModel,
  WebLiuyaoViewModel,
  WebTrachNhatDayResult,
  WebTrachNhatReport,
} from '../src/types/viewModels';
import { WestApp } from '../src/west/WestApp';
import { fetchWestNatal } from '../src/west/westApi';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function makeSyntheticProfile(overrides: Partial<BirthProfileState> = {}): BirthProfileState {
  return {
    ...createBlankBirthProfile(),
    id: 'synthetic-gen14',
    fullName: 'Phạm Minh Tuấn',
    gender: 'male',
    year: 1992,
    month: 4,
    day: 12,
    hour: 9,
    minute: 30,
    birthLocation: 'Đà Nẵng',
    currentLocation: 'Hà Nội',
    hasBirthDate: true,
    hasBirthTime: true,
    hourCertaintyMode: 'EXACT_TIME',
    hourOrigin: 'entered',
    calendarMode: 'VN_HISTORICAL',
    ...overrides,
  };
}

interface ExtendedTestDay extends WebTrachNhatDayResult {
  scoreBreakdown?: Array<{ key: string; labelVi: string; delta: number }>;
  hoangDaoGodNoteVi?: string;
  earlyLateZiNoteVi?: string;
}

interface ExtendedTestReport extends Omit<WebTrachNhatReport, 'days' | 'topDays' | 'personalProfile'> {
  days: ExtendedTestDay[];
  topDays: ExtendedTestDay[];
  topDaysWarningVi?: string;
  personalProfile?: {
    natalYearCanChi: string;
    natalDayCanChi: string;
    dayMasterVi: string;
    dungThanElementVi: string | null;
    hyThanElementVi: string | null;
    kyThanElementsVi: string[];
    menhBranchVi: string;
    hourUnknown?: boolean;
    caveatVi?: string;
  };
}

function makeRichTrachNhatDay(date: string, overrides: Partial<ExtendedTestDay> = {}): ExtendedTestDay {
  return {
    date,
    epochDay: 20610,
    jdn: 2461198,
    lunarDate: { year: 2026, month: 4, day: 21, isLeapMonth: false, labelVi: '21/04/2026 ÂL' },
    solarTermVi: 'Mang Chủng',
    canChiYear: 'Bính Ngọ',
    canChiMonth: 'Giáp Ngọ',
    canChiDay: 'Canh Tý',
    dayStemIndex: 6,
    dayBranchIndex: 0,
    baziMonthBranchIndex: 6,
    truc12: {
      index: 8,
      id: 'thanh',
      nameVi: 'Thành',
      hanZi: '成',
      rating: 'CAT',
      isNguyetPha: false,
      summaryVi: 'Thuận cho việc khởi sự.',
    },
    tu28: {
      index: 0,
      nameVi: 'Giác',
      hanZi: '角',
      fullNameVi: 'Giác Mộc Giao',
      elementVi: 'Mộc',
      quadrantVi: 'Thanh Long',
      rating: 'CAT',
      summaryVi: 'Hanh thông.',
    },
    hoangDaoDay: true,
    hoangDaoGodIndex: 4,
    hoangDaoGodVi: 'Thiên Đức',
    hoangDaoGodNoteVi: 'Thiên Đức (Kim Đường)',
    hoangDaoHours: [
      {
        branchIndex: 0,
        branchVi: 'Tý',
        canChiVi: 'Bính Tý',
        timeRange: '00:00–01:00 (Tý sớm) · 23:00–24:00 (Tý muộn)',
        godVi: 'Thiên Đức (Kim Đường)',
        isPersonalClash: false,
      },
      {
        branchIndex: 4,
        branchVi: 'Thìn',
        canChiVi: 'Canh Thìn',
        timeRange: '07:00–09:00',
        godVi: 'Ngọc Đường',
        isPersonalClash: false,
      },
    ],
    earlyLateZiNoteVi:
      'Giờ Tý gồm Tý sớm (00:00–01:00 đầu ngày) và Tý muộn (23:00–24:00 cuối ngày, theo lịch cổ sang Can Chi ngày kế tiếp).',
    taboos: [],
    score: 76,
    tierVi: 'Thuận Lợi',
    clashReasons: [],
    auspiciousReasons: ['Ngày Hoàng Đạo (Thiên Đức · Kim Đường)'],
    scoreBreakdown: [
      { key: 'base', labelVi: 'Điểm cơ sở Trạch Nhật', delta: 58 },
      { key: 'wasm_classical', labelVi: 'Tổng hợp 12 Trực · 28 Tú · Hoàng Đạo · Bản mệnh', delta: 18 },
    ],
    ...overrides,
  };
}

function makeRichTrachNhatReport(overrides: Partial<ExtendedTestReport> = {}): ExtendedTestReport {
  const days: ExtendedTestDay[] = [
    makeRichTrachNhatDay('2026-06-01', {
      score: 47,
      tierVi: 'Cần Lưu Tâm',
      taboos: ['Sát Chủ Dương (kỵ việc dương)', 'Tam Nương'],
      scoreBreakdown: [
        { key: 'base', labelVi: 'Điểm cơ sở Trạch Nhật', delta: 58 },
        { key: 'sat_chu_duong', labelVi: 'Đại kỵ Sát Chủ Dương (Ngọc Hạp Chánh Tông)', delta: -28 },
        { key: 'wasm_classical', labelVi: 'Tổng hợp 12 Trực · 28 Tú · Hoàng Đạo · Bản mệnh', delta: 17 },
      ],
    }),
    makeRichTrachNhatDay('2026-06-02', {
      score: 64,
      tierVi: 'Trung Hòa',
      taboos: ['Tam Nương', 'Sát Chủ Âm (kỵ mai táng)'],
      hoangDaoGodNoteVi: undefined,
      hoangDaoGodVi: 'Thanh Long',
    }),
    makeRichTrachNhatDay('2026-06-03', { score: 45, tierVi: 'Cần Lưu Tâm', taboos: ['Nguyệt Phá'] }),
    makeRichTrachNhatDay('2026-06-04', { score: 44, tierVi: 'Cần Lưu Tâm', taboos: ['Thọ Tử'] }),
    makeRichTrachNhatDay('2026-06-05', { score: 41, tierVi: 'Cần Lưu Tâm', taboos: ['Dương Công Kỵ Nhật'] }),
  ];

  return {
    sha256: 'c'.repeat(64),
    basis: 'SOLAR_TERM_MONTH',
    calendarMode: 'VN_HISTORICAL',
    location: 'Hà Nội',
    startDate: '2026-06-01',
    endDate: '2026-06-05',
    activity: 'khai-truong',
    personalized: true,
    totalDaysEvaluated: 5,
    personalProfile: {
      natalYearCanChi: 'Nhâm Thân',
      natalDayCanChi: 'Giáp Tý',
      dayMasterVi: 'Giáp (Mộc)',
      dungThanElementVi: 'Thủy',
      hyThanElementVi: 'Kim',
      kyThanElementsVi: ['Thổ'],
      menhBranchVi: 'Ngọ',
    },
    days,
    topDays: days,
    ...overrides,
  };
}

function makeRichLiuyao(overrides: Partial<WebLiuyaoViewModel> = {}): WebLiuyaoViewModel {
  const linesBottomToTop: WebLiuyaoLineViewModel[] = [
    {
      lineNumber: 1,
      rawVal: 7,
      isYang: true,
      isMoving: false,
      isThe: false,
      isUng: false,
      branchVi: 'Tý',
      stemVi: 'Giáp',
      elementVi: 'Thủy',
      relativeVi: 'Thê Tài',
      sixBeastVi: 'Thanh Long',
      seasonStrength: 'Hưu',
      monthStage4Vi: 'Tù',
      dayStage4Vi: 'Khắc',
      tuanKhongKind: 'CHAN_KHONG',
      nguyetPhaStatus: 'NGUYET_PHA_BROKEN',
    },
    {
      lineNumber: 2,
      rawVal: 7,
      isYang: true,
      isMoving: false,
      isThe: false,
      isUng: false,
      branchVi: 'Dần',
      stemVi: 'Giáp',
      elementVi: 'Mộc',
      relativeVi: 'Quan Quỷ',
      sixBeastVi: 'Chu Tước',
      seasonStrength: 'Tướng',
      monthStage4Vi: 'Hợp',
      dayStage4Vi: 'Sinh',
      tuanKhongKind: 'GIA_KHONG',
      nguyetPhaStatus: 'NGUYET_PHA_RESCUED',
      isAmDong: true,
    },
    {
      lineNumber: 3,
      rawVal: 9,
      isYang: true,
      isMoving: true,
      isThe: true,
      isUng: false,
      branchVi: 'Thìn',
      stemVi: 'Giáp',
      elementVi: 'Thổ',
      relativeVi: 'Huynh Đệ',
      sixBeastVi: 'Câu Trần',
      seasonStrength: 'Vượng',
      monthStage4Vi: 'Sinh',
      dayStage4Vi: 'Vượng',
      isNhatPha: true,
      isDongTan: true,
      transformedRelativeVi: 'Phụ Mẫu',
      transformedBranchVi: 'Tỵ',
      transformationTags: ['Hóa Tiến Thần'],
      phucThanVi: 'Tử Tôn Dậu (Kim)',
    },
    {
      lineNumber: 4,
      rawVal: 6,
      isYang: false,
      isMoving: true,
      isThe: false,
      isUng: false,
      branchVi: 'Sửu',
      stemVi: 'Quý',
      elementVi: 'Thổ',
      relativeVi: 'Huynh Đệ',
      sixBeastVi: 'Đằng Xà',
      seasonStrength: 'Vượng (Nguyệt Kiến)',
      transformedRelativeVi: 'Tử Tôn',
      transformedBranchVi: 'Ngọ',
      transformationTags: ['Hóa Hồi Đầu Sinh'],
    },
    {
      lineNumber: 5,
      rawVal: 8,
      isYang: false,
      isMoving: false,
      isThe: false,
      isUng: false,
      branchVi: 'Hợi',
      stemVi: 'Quý',
      elementVi: 'Thủy',
      relativeVi: 'Thê Tài',
      sixBeastVi: 'Bạch Hổ',
      seasonStrength: 'Vượng',
      monthStage4Vi: 'Vượng',
      dayStage4Vi: 'Sinh',
    },
    {
      lineNumber: 6,
      rawVal: 8,
      isYang: false,
      isMoving: false,
      isThe: false,
      isUng: true,
      branchVi: 'Dậu',
      stemVi: 'Quý',
      elementVi: 'Kim',
      relativeVi: 'Tử Tôn',
      sixBeastVi: 'Huyền Vũ',
      seasonStrength: 'Tù',
    },
  ];

  return {
    primaryNameVi: 'Địa Thiên Thái',
    primaryHouseVi: 'Khôn (Thổ)',
    transformedNameVi: 'Trạch Thiên Quải',
    tuanKhongVi: 'Tý · Sửu',
    nguyetPhaBranchVi: 'Tý',
    nhatThanBranchVi: 'Ngọ',
    movingLines: [3, 4],
    inquiryTimeLabelVi: '09:30 · 12/04/2026 (Giờ Tỵ)',
    castMethod: 'manual-lines',
    dungThan: {
      relativeVi: 'Thê Tài',
      elementVi: 'Thủy',
      effectiveTargetVi: 'Thê Tài',
      source: 'PRIMARY',
      primaryLine: 5,
      lineNumbers: [5, 1],
      isLuongHien: true,
    },
    nguyenThan: { relativeVi: 'Tử Tôn', elementVi: 'Kim' },
    kyThan: { relativeVi: 'Huynh Đệ', elementVi: 'Thổ' },
    cuuThan: { relativeVi: 'Phụ Mẫu', elementVi: 'Hỏa' },
    hexagramDiagnostics: {
      primaryStructuralMode: 'QUE_LUC_HOP',
      transformedStructuralMode: null,
      isPhanNgam: false,
      isPhucNgam: false,
      isDuHon: false,
      isQuyHon: false,
      summaryTags: ['QUE_LUC_HOP'],
    },
    zhouyiClassic: {
      primary: {
        kingWenNumber: 11,
        nameZh: '泰',
        nameVi: 'Địa Thiên Thái',
        hanViet: 'Thái',
        polarity: 'CAT',
        coreThemeVi: 'Âm dương giao hòa, vận thế hanh thông',
        quaiTuZh: '泰，小往大來，吉亨。',
        quaiTuVi: 'Tiểu vãng đại lai, cát hanh.',
        daiTuongZh: '天地交，泰。',
        daiTuongVi: 'Trời đất giao hòa thành quẻ Thái.',
        modernInterpretationVi: 'CHU_DYCH_MODERN_REF: Quẻ gốc biểu thị thế đất trời giao cảm thuận chiều.',
        everydaySymbolsVi: ['Hòa hợp'],
        actionableAdviceVi: 'CHU_DYCH_ADVICE_REF: Giữ tâm chính trực và điều phối nhịp nhàng.',
      },
      transformed: null,
      movingLineTexts: [],
      allLines: [],
      classicalSource: 'Chu Dịch Bản Nghĩa',
    },
    linesBottomToTop,
    ...overrides,
  };
}

function StubJournalPanel(_props: LiuyaoJournalPanelProps) {
  return <div data-testid="stub-journal-panel">Journal Stub</div>;
}

describe('Gen-14D Frontend Suites: Trạch Nhật, Lục Hào, West & Vedic', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    globalThis.fetch = originalFetch;
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  // =========================================================================
  // Part 1: TrachNhatTab
  // =========================================================================
  it('suppresses Dụng/Hỷ Thần blanks on hourUnknown, defaults location to currentLocation over birthLocation, and toggles CalendarMode pill', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => {
      return new Response(
        JSON.stringify(
          makeRichTrachNhatReport({
            personalProfile: {
              natalYearCanChi: 'Nhâm Thân',
              natalDayCanChi: 'Giáp Tý',
              dayMasterVi: 'Giáp (Mộc)',
              dungThanElementVi: null,
              hyThanElementVi: null,
              kyThanElementsVi: [],
              menhBranchVi: '',
              hourUnknown: true,
              caveatVi:
                'Chưa có giờ sinh xác thực nên không luận Thân Vượng/Nhược hay Dụng Thần (thiếu trụ Giờ); chỉ đối chiếu xung/hợp theo Niên chi và Nhật trụ.',
            },
          }),
        ),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const { unmount } = render(
      <TrachNhatTab
        profile={makeSyntheticProfile({
          hourCertaintyMode: 'UNKNOWN',
          hasBirthTime: false,
          birthLocation: 'Đà Nẵng',
          currentLocation: 'Hà Nội',
        })}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId('trach-nhat-hour-unknown-caveat')).toBeTruthy();
    });

    const summary = screen.getByTestId('trach-nhat-profile-summary');
    expect(summary.textContent).toContain('Nhâm Thân');
    expect(summary.textContent).toContain('Giáp Tý');
    expect(summary.textContent).toContain('Chưa có giờ sinh xác thực');
    expect(summary.textContent).not.toContain('Hỷ Thần');
    expect(summary.textContent).not.toContain('Cung Mệnh');
    expect(summary.textContent).not.toMatch(/Dụng Thần\s*·/);

    const firstPayload = JSON.parse(
      (fetchMock.mock.calls[0] as [string, RequestInit])[1].body as string,
    ) as { location: string; calendarMode: string };
    expect(firstPayload.location).toBe('Hà Nội');
    expect(firstPayload.calendarMode).toBe('VN_HISTORICAL');

    // Toggle inline CalendarMode pill -> Chuẩn +7 (VN_UTC7) and back to VN Lịch sử (VN_HISTORICAL)
    const utc7Btn = screen.getByTestId('trach-nhat-cal-utc7');
    const histBtn = screen.getByTestId('trach-nhat-cal-historical');
    expect(histBtn.getAttribute('aria-pressed')).toBe('true');
    expect(utc7Btn.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(utc7Btn);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    expect(utc7Btn.getAttribute('aria-pressed')).toBe('true');
    const secondPayload = JSON.parse(
      (fetchMock.mock.calls[1] as [string, RequestInit])[1].body as string,
    ) as { calendarMode: string };
    expect(secondPayload.calendarMode).toBe('VN_UTC7');

    fireEvent.click(histBtn);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(3);
    });
    const thirdPayload = JSON.parse(
      (fetchMock.mock.calls[2] as [string, RequestInit])[1].body as string,
    ) as { calendarMode: string };
    expect(thirdPayload.calendarMode).toBe('VN_HISTORICAL');
    unmount();

    // When currentLocation is empty, falls back to birthLocation
    fetchMock.mockClear();
    render(
      <TrachNhatTab
        profile={makeSyntheticProfile({
          birthLocation: 'Đà Nẵng',
          currentLocation: '',
        })}
      />,
    );
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    const fallbackPayload = JSON.parse(
      (fetchMock.mock.calls[0] as [string, RequestInit])[1].body as string,
    ) as { location: string };
    expect(fallbackPayload.location).toBe('Đà Nẵng');
  });

  it('renders red/amber taboo pills on Top-5 cards (preserving exactly 5 buttons) & Day headers, topDaysWarningVi, Thiên Đức (Kim Đường), Tý sớm/muộn, and expandable scoreBreakdown chips', async () => {
    const report = makeRichTrachNhatReport({
      topDaysWarningVi:
        'Khoảng ngày đã chọn chưa có ngày sạch đại kỵ; tạm xếp hạng các ngày ít xung nhất để tham khảo.',
    });
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(report), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    ) as unknown as typeof fetch;

    render(<TrachNhatTab profile={makeSyntheticProfile()} />);

    await waitFor(() => {
      expect(screen.getByTestId('trach-nhat-top-section')).toBeTruthy();
    });

    // Top-5 section preserves exact 5 <button> elements even with taboo pills inside cards
    const topSection = screen.getByTestId('trach-nhat-top-section');
    expect(within(topSection).getAllByRole('button')).toHaveLength(5);

    // topDaysWarningVi banner
    const warningBanner = screen.getByTestId('trach-nhat-top-warning');
    expect(warningBanner.textContent).toContain('chưa có ngày sạch đại kỵ');

    // Red (danger) & Amber (warning) taboo pills on Top-5 card & Day card header
    const topTaboos = screen.getByTestId('trach-nhat-top-taboos-2026-06-01');
    const topPills = Array.from(topTaboos.querySelectorAll('span'));
    expect(topPills.map((s) => s.getAttribute('data-severity'))).toEqual(['danger', 'warning']);
    expect(topTaboos.textContent).toContain('Sát Chủ Dương (kỵ việc dương)');
    expect(topTaboos.textContent).toContain('Tam Nương');

    const dayTaboos = screen.getByTestId('trach-nhat-day-taboos-2026-06-01');
    expect(Array.from(dayTaboos.querySelectorAll('span')).map((s) => s.getAttribute('data-severity'))).toEqual([
      'danger',
      'warning',
    ]);

    // Day card: Thiên Đức (Kim Đường) + Tý sớm/Tý muộn note
    const dayCard = screen.getByTestId('trach-nhat-day-2026-06-01');
    expect(dayCard.textContent).toContain('Thiên Đức (Kim Đường)');
    expect(dayCard.textContent).toContain('00:00–01:00 (Tý sớm) · 23:00–24:00 (Tý muộn)');
    const ziNote = screen.getByTestId('trach-nhat-zi-note-2026-06-01');
    expect(ziNote.textContent).toContain('Tý sớm (00:00–01:00');
    expect(ziNote.textContent).toContain('Tý muộn (23:00–24:00');

    // Expandable Chi tiết chấm điểm (±)
    const bdToggle = screen.getByTestId('trach-nhat-breakdown-toggle-2026-06-01');
    expect(bdToggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByTestId('trach-nhat-breakdown-list-2026-06-01')).toBeNull();

    fireEvent.click(bdToggle);
    expect(bdToggle.getAttribute('aria-expanded')).toBe('true');
    const bdList = screen.getByTestId('trach-nhat-breakdown-list-2026-06-01');
    expect(bdList.textContent).toContain('Điểm cơ sở Trạch Nhật');
    expect(bdList.textContent).toContain('+58');
    expect(bdList.textContent).toContain('Đại kỵ Sát Chủ Dương');
    expect(bdList.textContent).toContain('-28');
  });

  // =========================================================================
  // Part 2: Lục Hào (Divination Section, Scholarly Lines Table, Journal)
  // =========================================================================
  it('renders dynamic Lục Hào verdict + Dụng Thần synthesis alongside separate Zhouyi reference without overwriting verdict', () => {
    const liuyao = makeRichLiuyao();
    const { rerender } = render(
      <LiuyaoDivinationSection
        liuyao={liuyao}
        castMode="coin-cast"
        mode="realm5"
        hasBirthDate={true}
        inquiryTopic="Mở rộng xưởng tại Đà Nẵng"
        onChangeInquiryTopic={vi.fn()}
        detailTableOpen={false}
        onToggleDetailTable={vi.fn()}
        onOpenDetailTable={vi.fn()}
        onCastMaiHoa={vi.fn()}
        onCastThreeCoins={vi.fn()}
        JournalComponent={StubJournalPanel}
      />,
    );

    const dynamicVerdict = screen.getByTestId('liuyao-dynamic-verdict');
    expect(dynamicVerdict.textContent).toContain('Luận động Lục Hào:');
    expect(dynamicVerdict.textContent).toContain('Gợi ý hành động (Lục Hào):');
    expect(dynamicVerdict.textContent).toContain('Mở rộng xưởng tại Đà Nẵng');
    expect(dynamicVerdict.textContent).not.toContain('CHU_DYCH_MODERN_REF');
    expect(dynamicVerdict.textContent).not.toContain('CHU_DYCH_ADVICE_REF');

    const synthesis = screen.getByTestId('liuyao-dungthan-synthesis');
    expect(synthesis.textContent).toContain('Thê Tài (Thủy) tại Hào 5');
    expect(synthesis.textContent).toContain('lưỡng hiện tại Hào 5, 1');
    expect(synthesis.textContent).toContain('Chân Không');
    expect(synthesis.textContent).toContain('Nguyệt Phá');

    const zhouyiRef = screen.getByTestId('liuyao-zhouyi-ref');
    expect(zhouyiRef.textContent).toContain('Tham chiếu Chu Dịch (Quẻ gốc):');
    expect(zhouyiRef.textContent).toContain('CHU_DYCH_MODERN_REF');
    expect(zhouyiRef.textContent).toContain('CHU_DYCH_ADVICE_REF');

    // Phục Thần fallback synthesis when Dụng Thần is hidden under host line
    const phucLiuyao = makeRichLiuyao({
      dungThan: {
        relativeVi: 'Tử Tôn',
        elementVi: 'Kim',
        effectiveTargetVi: 'Tử Tôn',
        source: 'PHUC_THAN',
        primaryLine: 3,
        lineNumbers: [],
        isLuongHien: false,
      },
    });
    rerender(
      <LiuyaoDivinationSection
        liuyao={phucLiuyao}
        castMode="mai-hoa"
        mode="realm5"
        hasBirthDate={true}
        inquiryTopic=""
        onChangeInquiryTopic={vi.fn()}
        detailTableOpen={false}
        onToggleDetailTable={vi.fn()}
        onOpenDetailTable={vi.fn()}
        onCastMaiHoa={vi.fn()}
        onCastThreeCoins={vi.fn()}
        JournalComponent={StubJournalPanel}
      />,
    );
    expect(screen.getByTestId('liuyao-dungthan-synthesis').textContent).toContain('ẩn phục');
    expect(screen.getByTestId('liuyao-dungthan-synthesis').textContent).toContain('Tử Tôn Dậu (Kim)');
  });

  it('renders Chân Không/Giả Không, Nguyệt Phá, Ám Động, Nhật Phá, Động Tán, and Nguyệt/Nhật stage badges in BOTH mobile cards and desktop table', () => {
    const liuyao = makeRichLiuyao();
    render(<LiuyaoScholarlyLinesTable liuyao={liuyao} castMode="coin-cast" />);

    const mobLine1 = screen.getByTestId('liuyao-line-badges-mob-1').textContent ?? '';
    const deskLine1 = screen.getByTestId('liuyao-line-badges-desk-1').textContent ?? '';
    for (const txt of [mobLine1, deskLine1]) {
      expect(txt).toContain('Chân Không');
      expect(txt).toContain('Nguyệt Phá');
      expect(txt).toContain('Nguyệt: Tù');
      expect(txt).toContain('Nhật: Khắc');
    }

    const mobLine2 = screen.getByTestId('liuyao-line-badges-mob-2').textContent ?? '';
    const deskLine2 = screen.getByTestId('liuyao-line-badges-desk-2').textContent ?? '';
    for (const txt of [mobLine2, deskLine2]) {
      expect(txt).toContain('Giả Không');
      expect(txt).toContain('Nguyệt Phá (Hữu Cứu)');
      expect(txt).toContain('Ám Động');
    }

    const mobLine3 = screen.getByTestId('liuyao-line-badges-mob-3').textContent ?? '';
    const deskLine3 = screen.getByTestId('liuyao-line-badges-desk-3').textContent ?? '';
    for (const txt of [mobLine3, deskLine3]) {
      expect(txt).toContain('Nhật Phá');
      expect(txt).toContain('Động Tán');
      expect(txt).toContain('Nguyệt: Sinh');
      expect(txt).toContain('Nhật: Vượng');
    }
  });

  it('preserves createdAtMs & focusRelative in liuyaoJournal, supports legacy entries without createdAtMs, rejects unsafe focusRelative/invalid createdAtMs, and passes meta on replay', () => {
    const liuyao = makeRichLiuyao();
    const fixedCastMs = Date.UTC(2026, 3, 12, 2, 30, 0);

    const withExplicit = createJournalEntryFromCast(liuyao, 'coin-cast', 'Hỏi tài lộc', {
      createdAtMs: fixedCastMs,
      focusRelative: 'Quan Quỷ',
    });
    expect(withExplicit.createdAtMs).toBe(fixedCastMs);
    expect(withExplicit.createdAt).toBe(new Date(fixedCastMs).toISOString());
    expect(withExplicit.focusRelative).toBe('Quan Quỷ');

    const withFallbackFocus = createJournalEntryFromCast(liuyao, 'mai-hoa', 'Hỏi tổng quát');
    expect(withFallbackFocus.focusRelative).toBe('Thê Tài');
    expect(typeof withFallbackFocus.createdAtMs).toBe('number');

    // Legacy entry without createdAtMs resolves timestamp from createdAt ISO and merges cleanly
    const legacyEntry = {
      id: 'legacy-no-ms',
      createdAt: '2025-08-15T10:20:00.000Z',
      updatedAt: '2025-08-15T10:20:00.000Z',
      question: 'Quẻ lưu đời cũ',
      castMethod: 'manual-lines' as const,
      lines: [7, 8, 9, 7, 8, 7] as const,
      primaryNameVi: 'Địa Thiên Thái',
      transformedNameVi: null,
      primaryHouseVi: 'Khôn (Thổ)',
      inquiryTimeLabelVi: '17:20 · 15/08/2025',
      movingLines: [3],
      outcomeStatus: 'PENDING' as const,
      outcomeNote: '',
    };
    expect(resolveJournalEntryCreatedAtMs(legacyEntry)).toBe(Date.parse('2025-08-15T10:20:00.000Z'));

    const merged = mergeJournalEntries([legacyEntry], [withExplicit]);
    expect(merged.map((e) => e.id)).toEqual([withExplicit.id, 'legacy-no-ms']);

    // Reject XSS/control chars in focusRelative & invalid createdAtMs on import
    for (const badFocus of ['<script>alert(1)</script>', 'onerror=1', 'Thê\u0007Tài']) {
      const res = parseAndValidateJournalImport(
        JSON.stringify([{ id: 'bad-focus', question: 'ok', focusRelative: badFocus, lines: [7, 7, 7, 7, 7, 7] }]),
      );
      expect(res.ok, badFocus).toBe(false);
    }
    for (const badMs of [0, -5, 123.45, 4_102_444_800_001, '1700000000000']) {
      const res = parseAndValidateJournalImport(
        JSON.stringify([{ id: 'bad-ms', question: 'ok', createdAtMs: badMs, lines: [7, 7, 7, 7, 7, 7] }]),
      );
      expect(res.ok, String(badMs)).toBe(false);
    }

    // Seed mixed entries into localStorage & render LiuyaoJournalPanel
    expect(saveLiuyaoJournal([withExplicit, legacyEntry])).toBe(true);
    expect(window.localStorage.getItem(LIUYAO_JOURNAL_STORAGE_KEY)).toBeTruthy();

    const onReplayEntry = vi.fn();
    render(
      <LiuyaoJournalPanel
        liuyao={liuyao}
        castMode="coin-cast"
        inquiryTopic="Hỏi tài lộc"
        onReplayEntry={onReplayEntry}
      />,
    );

    expect(screen.getByTestId(`journal-cast-time-${withExplicit.id}`).textContent).toContain('Gieo lúc');
    expect(screen.getByTestId(`journal-cast-time-${legacyEntry.id}`).textContent).toContain('15/08/2025');
    expect(screen.getByTestId(`journal-focus-relative-${withExplicit.id}`).textContent).toContain(
      'Dụng Thần: Quan Quỷ',
    );
    expect(screen.queryByTestId(`journal-focus-relative-${legacyEntry.id}`)).toBeNull();

    const replayBtns = screen.getAllByRole('button', { name: /Xem lại quẻ/i });
    fireEvent.click(replayBtns[0]!);
    expect(onReplayEntry).toHaveBeenCalledWith(withExplicit.lines, withExplicit.question, {
      createdAtMs: fixedCastMs,
      focusRelative: 'Quan Quỷ',
    });
  });

  // =========================================================================
  // Part 4: West & Vedic (westApi.ts + WestApp.tsx + west.css)
  // =========================================================================
  it('westApi late-body-abort guard distinguishes 15s timeout vs caller AbortController abort while res.json() is pending', async () => {
    vi.useFakeTimers();
    const synthReq = {
      date: '1992-04-12',
      time: '09:30',
      tzOffsetMinutes: 420,
      latitudeDeg: 21.0278,
      longitudeDeg: 105.8342,
    };

    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, init?: RequestInit) => {
        const fakeResponse = {
          ok: true,
          status: 200,
          json: () =>
            new Promise((_resolve, reject) => {
              init?.signal?.addEventListener(
                'abort',
                () => reject(new DOMException('The body read was aborted.', 'AbortError')),
                { once: true },
              );
            }),
        } as unknown as Response;
        return Promise.resolve(fakeResponse);
      }),
    );

    // Case 1: 15s timeout fires while res.json() is pending -> Vietnamese 15s timeout Error
    const timeoutPromise = fetchWestNatal(synthReq).catch((err: unknown) => err);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    const timeoutErr = await timeoutPromise;
    expect(timeoutErr).toBeInstanceOf(Error);
    expect((timeoutErr as Error).message).toBe(
      'Kết nối máy chủ Chiêm Tinh quá thời gian chờ (15 giây). Vui lòng kiểm tra mạng và thử lại.',
    );

    // Case 2: Caller AbortController fires while res.json() is pending -> AbortError
    const callerCtrl = new AbortController();
    const callerPromise = fetchWestNatal(synthReq, callerCtrl.signal).catch((err: unknown) => err);
    await act(async () => {
      await Promise.resolve();
    });
    callerCtrl.abort();
    const callerErr = await callerPromise;
    expect(callerErr).toBeInstanceOf(DOMException);
    expect((callerErr as DOMException).name).toBe('AbortError');
  });

  it('supports VI|EN toggle across headings/tables/summary cards (0 raw neutral leaks in VI Vedic), Vedic clamping, IANA DST presets, today default transitDate, AbortSignal on recast, Show All aspects >24, and mobile cards + west.css', async () => {
    const capturedSignals: AbortSignal[] = [];
    const vedicPayloads: Array<Record<string, unknown>> = [];
    const natalPayloads: Array<Record<string, unknown>> = [];
    let holdNatalNextCall = false;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const body = JSON.parse(String(init?.body ?? '{}'));
        if (init?.signal) capturedSignals.push(init.signal);

        if (url === '/api/west/natal') {
          natalPayloads.push(body);
          if (holdNatalNextCall) {
            return await new Promise<Response>((_resolve, reject) => {
              init?.signal?.addEventListener(
                'abort',
                () => reject(new DOMException('Aborted', 'AbortError')),
                { once: true },
              );
            });
          }
          return new Response(JSON.stringify(computeWestNatal(body)), { status: 200 });
        }
        if (url === '/api/west/transits') {
          const computed = computeWestTransits(body);
          // Ensure >24 aspects when testing Show All Aspects toggle deterministically
          const baseAspects = computed.natalToTransitAspects;
          const expandedAspects =
            baseAspects.length > 24
              ? baseAspects
              : Array.from({ length: 28 }, (_, idx) => ({
                  ...(baseAspects[idx % Math.max(1, baseAspects.length)] ?? {
                    bodyA: 'sun',
                    bodyB: 'moon',
                    aspect: 'trine',
                    exactAngleDeg: 120,
                    orbDeg: 0.5,
                    applying: true,
                    outOfSign: false,
                  }),
                  orbDeg: Number((0.1 + idx * 0.1).toFixed(2)),
                }));
          return new Response(
            JSON.stringify({ ...computed, natalToTransitAspects: expandedAspects }),
            { status: 200 },
          );
        }
        if (url === '/api/west/synastry') {
          return new Response(JSON.stringify(computeWestSynastry(body)), { status: 200 });
        }
        if (url === '/api/west/vedic') {
          vedicPayloads.push(body);
          return new Response(JSON.stringify(computeWestVedic(body)), { status: 200 });
        }
        return new Response('{}', { status: 200 });
      }),
    );

    render(<WestApp onSwitchToEast={vi.fn()} />);
    await screen.findByTestId('west-natal-wheel-svg', {}, { timeout: 5000 });

    // 1. Default language is 'en', summary card + mobile cards present
    const root = screen.getByTestId('west-app-root');
    expect(root.getAttribute('lang')).toBe('en');
    expect(screen.getByTestId('west-natal-summary-card').textContent).toContain('Natal Synthesis');
    expect(screen.getByTestId('west-planets-mobile-cards').children.length).toBeGreaterThanOrEqual(10);

    fireEvent.click(screen.getByTestId('west-tab-aspects'));
    expect(screen.getByTestId('west-aspects-mobile-cards')).toBeTruthy();

    // 2. Toggle VI -> headings, summary card, tabs switch to Vietnamese
    fireEvent.click(screen.getByTestId('west-lang-vi'));
    expect(root.getAttribute('lang')).toBe('vi');
    expect(root.textContent).toContain('SOVANA · TÂY PHƯƠNG');
    expect(screen.getByTestId('west-natal-summary-card').textContent).toContain('Tổng Hợp Bản Đồ Gốc');

    // 3. IANA DST presets: London June -> +60 (BST), HCMC -> Asia/Ho_Chi_Minh (+420), New York summer (-240) & winter (-300)
    const tzInput = screen.getByTestId('west-input-tz') as HTMLInputElement;
    const dateInput = screen.getByTestId('west-input-date') as HTMLInputElement;
    fireEvent.change(dateInput, { target: { value: '1990-06-15' } });
    fireEvent.click(screen.getByTestId('west-preset-london'));
    expect(tzInput.value).toBe('60');

    fireEvent.click(screen.getByTestId('west-preset-new-york'));
    expect(tzInput.value).toBe('-240');

    fireEvent.change(dateInput, { target: { value: '1990-12-15' } });
    expect(tzInput.value).toBe('-300');

    fireEvent.click(screen.getByTestId('west-preset-hcmc'));
    expect(tzInput.value).toBe('420');
    await waitFor(() => {
      expect(natalPayloads.at(-1)?.timezone).toBe('Asia/Ho_Chi_Minh');
    });

    // 4. Transits mode: default transitDate === today's ISO date & Show All Aspects > 24
    fireEvent.click(screen.getByTestId('west-mode-transits'));
    const transitsPanel = await screen.findByTestId('west-transits-panel', {}, { timeout: 5000 });
    const transitDateInput = screen.getByTestId('west-transit-date') as HTMLInputElement;
    expect(transitDateInput.value).toBe(new Date().toISOString().slice(0, 10));
    expect(transitDateInput.value).not.toBe('2026-12-08');
    expect(screen.getByTestId('west-transits-summary-card').textContent).toContain(
      '3 Góc Chiếu Quá Cảnh Sát Nhất',
    );

    const transitTableBody = transitsPanel.querySelector('table.west-table tbody')!;
    expect(transitTableBody.querySelectorAll('tr').length).toBe(24);
    fireEvent.click(screen.getByTestId('west-transits-toggle-all-aspects'));
    expect(transitTableBody.querySelectorAll('tr').length).toBeGreaterThan(24);

    // 5. Vedic mode: 0 raw 'neutral' leaks in VI mode + mobile cards + target date clamping for future birth 2030-05-01
    fireEvent.change(dateInput, { target: { value: '2030-05-01' } });
    fireEvent.click(screen.getByTestId('west-mode-vedic'));
    const vedicSummaryCard = await screen.findByTestId('west-vedic-summary-card', {}, { timeout: 5000 });
    const vedicPanel = screen.getByTestId('west-vedic-panel');
    expect(vedicSummaryCard.textContent).toContain('Tổng Hợp Jyotish Cốt Lõi');
    expect(screen.getByTestId('west-vedic-mobile-cards').children.length).toBeGreaterThanOrEqual(9);
    expect(vedicPanel.textContent).toContain('Trung Hòa');
    expect(vedicPanel.textContent).not.toMatch(/\bneutral\b/i);

    const vedicTargetDate = screen.getByTestId('west-vedic-target-date') as HTMLInputElement;
    fireEvent.change(vedicTargetDate, { target: { value: '2032-08-15' } });
    await waitFor(() => {
      expect(screen.queryByTestId('west-vedic-clamped-note')).toBeNull();
      expect(vedicPayloads.at(-1)?.targetUtcIso).toBe('2032-08-15T12:00:00.000Z');
    });

    fireEvent.change(vedicTargetDate, { target: { value: '2026-01-01' } });
    const clampedNote = await screen.findByTestId('west-vedic-clamped-note');
    expect(clampedNote.textContent).toContain('2030-05-01');
    await waitFor(() => {
      expect(String(vedicPayloads.at(-1)?.targetUtcIso ?? '') >= '2030-05-01').toBe(true);
    });

    // 6. handleExplicitRecast passes AbortSignal to fetch & aborts prior pending recast
    fireEvent.click(screen.getByTestId('west-mode-natal'));
    await screen.findByTestId('west-natal-wheel-svg', {}, { timeout: 5000 });
    holdNatalNextCall = true;
    const beforeRecastCount = capturedSignals.length;
    fireEvent.click(screen.getByTestId('west-recompute-btn'));
    expect(capturedSignals.length).toBe(beforeRecastCount + 1);
    const firstRecastSignal = capturedSignals.at(-1)!;
    expect(firstRecastSignal).toBeInstanceOf(AbortSignal);
    expect(firstRecastSignal.aborted).toBe(false);

    fireEvent.click(screen.getByTestId('west-recompute-btn'));
    expect(firstRecastSignal.aborted).toBe(true);

    // 7. west.css keeps .west-preview-pill visible (display: inline-flex) under @media (max-width: 639px)
    const westCss = readFileSync(resolve(__dirname, '../src/west/west.css'), 'utf8');
    const mediaIdx = westCss.indexOf('@media (max-width: 639px)');
    expect(mediaIdx).toBeGreaterThan(-1);
    const mediaBody = westCss.slice(mediaIdx);
    const pillMatch = /\.west-preview-pill\s*\{([^}]*)\}/.exec(mediaBody);
    expect(pillMatch).not.toBeNull();
    expect(pillMatch![1]).toContain('display: inline-flex');
    expect(pillMatch![1]).not.toContain('display: none');
  });
});
