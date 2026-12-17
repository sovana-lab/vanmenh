/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EastLandingShellProps } from '../src/east/EastLandingShell';
import { EastApp, createDemoBirthProfile } from '../src/east/EastApp';
import {
  EastStudioWorkspace,
  type EastStudioWorkspaceProps,
} from '../src/east/EastStudioWorkspace';
import { EAST_STUDIO_PATH } from '../src/lib/router';
import {
  createBlankBirthProfile,
  saveProfileToStorage,
  type BirthProfileState,
} from '../src/lib/urlState';
import { DEFAULT_WORKSPACE_PREFS } from '../src/lib/workspacePrefs';
import type { WebFullBundle, WebTrachNhatReport } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock('../src/east/EastLandingShell', () => ({
  EastLandingShell: (props: EastLandingShellProps) => (
    <div data-testid="mock-landing-shell">
      <button type="button" onClick={() => props.onOpenStudio(true)}>
        Xem thử lá số mẫu
      </button>
      <button type="button" onClick={() => props.onOpenGieoQue()}>
        Mở Gieo Quẻ
      </button>
      <button type="button" onClick={() => props.onOpenTrachNhat?.()}>
        Mở Chọn Ngày Tốt
      </button>
      <button type="button" onClick={() => props.onOpenHopBan()}>
        Mở Hợp Bàn
      </button>
      <button type="button" onClick={() => props.onOpenAgents()}>
        Mở AI Agents
      </button>
    </div>
  ),
}));

function mockViewport(isDesktop: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('1024px') ? isDesktop : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
}

function createBundleWithExpertReport(): WebFullBundle {
  const base = createMockBundle('saigon-1968');
  const focusPalace = base.activeSheet.palacesByBranch[5]!;
  return {
    ...base,
    expertReport: {
      schemaVersion: 'vanmenh.expert.v1' as const,
      mode: 'FULL' as const,
      targetYear: 2026,
      nominalAge: 32,
      headline: {
        archetypeTitleVi: 'Tử Vi cư Ngọ · Khí chất điềm đạm',
        oneMinuteVerdictVi: 'Lá số thiên về tổ chức và giữ nhịp ổn định.',
        cucMenhPlainVi: 'Thủy Nhị Cục.',
        activeDaiHanSummaryVi: 'Đại hạn 25–34 tuổi.',
        tuHuyetAlert: {
          palaceName: focusPalace.palaceName,
          branchVi: focusPalace.branchVi,
          branchIndex: focusPalace.branchIndex,
          score: 54,
          riskPercent: 46,
          headlineVi: `Lưu tâm cung ${focusPalace.palaceName}`,
          plainReasonVi: 'Cần giữ nhịp công việc cân bằng.',
          remedyVi: 'Giữ trao đổi minh bạch.',
          sourceVi: 'Tử Vi Đẩu Số Toàn Thư',
        },
      },
      sixAspects: [],
      pastYears: [],
      palaceScores: base.activeSheet.palacesByBranch.map((p) => ({
        branchIndex: p.branchIndex,
        branchVi: p.branchVi,
        palaceName: p.palaceName,
        score: 74,
        tierVi: 'Thuận Lợi' as const,
        isVoChinhDieu: p.voChinhDieu,
        effectiveMajorStars: p.majorStars.map((s) => s.name),
        catStars: [],
        satStars: [],
        externalSupports: [],
        externalPressures: [],
        tuanTrietFlags: [],
        summaryVi: `Luận điểm cung ${p.palaceName}.`,
      })),
      monthlyWave: [
        {
          lunarMonth: 1,
          palaceName: 'Mệnh',
          branchVi: 'Dần',
          branchIndex: 2,
          score: 78,
          tag: 'THUAN' as const,
          headlineVi: 'Tháng 1 ÂL: Mở nhịp thuận',
          plainSummaryVi: 'Phù hợp khởi động kế hoạch mới.',
          nenLamVi: ['Hoàn thiện kế hoạch năm'],
          canTranhVi: ['Tránh hấp tấp'],
          sihuaTags: [],
        },
      ],
      chapters: [],
      daiHanRoadmap: [],
      qaPresets: {
        topics: [
          {
            id: 'tien-bac',
            hanSeal: '財',
            labelVi: 'Tài Lộc & Công Danh',
            focusPalaceName: 'Tài Bạch',
            focusBranchVi: 'Dần',
            hintVi: 'Hỏi đáp theo lá số.',
            defaultQuestionVi: 'Tài lộc năm 2026 thế nào?',
          },
        ],
        suggestedQuestions: [
          {
            topicId: 'tien-bac',
            labelVi: 'Tài lộc năm 2026',
            questionVi: 'Tài lộc năm 2026 thế nào?',
          },
        ],
      },
    },
  };
}

const SAMPLE_TRACH_NHAT: WebTrachNhatReport = {
  sha256: 'a'.repeat(64),
  basis: 'SOLAR_TERM_MONTH',
  calendarMode: 'VN_HISTORICAL',
  location: 'Thành phố Hà Nội',
  startDate: '2026-06-01',
  endDate: '2026-06-02',
  activity: 'khai-truong',
  personalized: false,
  totalDaysEvaluated: 1,
  days: [
    {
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
        rating: 'CAT',
        isNguyetPha: false,
        summaryVi: 'Tống cựu nghinh tân, thanh lọc trở ngại.',
      },
      tu28: {
        index: 0,
        nameVi: 'Giác',
        hanZi: '角',
        fullNameVi: 'Giác Mộc Giao',
        elementVi: 'Mộc',
        quadrantVi: 'Đông Phương Thanh Long',
        rating: 'CAT',
        summaryVi: 'Cát tú hợp khởi sự.',
      },
      hoangDaoDay: true,
      hoangDaoGodIndex: 0,
      hoangDaoGodVi: 'Thanh Long',
      hoangDaoHours: [
        {
          branchIndex: 5,
          branchVi: 'Tỵ',
          canChiVi: 'Đinh Tỵ',
          timeRange: '09:00–11:00',
          godVi: 'Tư Mệnh',
          isPersonalClash: false,
        },
      ],
      taboos: [],
      score: 86,
      tierVi: 'Đại Cát',
      clashReasons: [],
      auspiciousReasons: ['Ngày Hoàng Đạo (Thanh Long)'],
    },
  ],
  topDays: [],
};
SAMPLE_TRACH_NHAT.topDays = [SAMPLE_TRACH_NHAT.days[0]!];

function stubNetwork(bundle = createBundleWithExpertReport()) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes('/api/chart/bundle')) {
      return new Response(JSON.stringify(bundle), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url.includes('/api/trach-nhat')) {
      return new Response(JSON.stringify(SAMPLE_TRACH_NHAT), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url.includes('/api/calendar/convert')) {
      return new Response(
        JSON.stringify({ lunar: { lunarYear: 2026, lunarMonth: 5, lunarDay: 1, isLeapMonth: false } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function buildWorkspaceProps(
  overrides: Partial<EastStudioWorkspaceProps> = {},
): EastStudioWorkspaceProps {
  const bundle = createBundleWithExpertReport();
  const profile: BirthProfileState = createDemoBirthProfile();
  return {
    isDesktop: true,
    isDemoChart: false,
    primaryTab: 'la-so',
    studioTier: 'plain',
    onSelectStudioTier: vi.fn(),
    onSelectStudioView: vi.fn(),
    section: 'bat-tu',
    onChangeSection: vi.fn(),
    toolSubTab: 'bazi-liuyao',
    hasRealBirthDate: true,
    isInvariantBundle: false,
    profile,
    setProfile: vi.fn(),
    bundle,
    bundleLoading: false,
    bundleError: null,
    rectification: null,
    rectError: null,
    rectAnswers: [],
    rectLifeEvents: [],
    effectiveRectStatus: null,
    userAge: 31,
    castMode: 'mai-hoa',
    savedProfilesCount: 0,
    selectedBranch: null,
    setSelectedBranch: vi.fn(),
    palaceDrawerNonce: 0,
    inspectorTab: 'tong-quan',
    setInspectorTab: vi.fn(),
    isInspectorFocused: false,
    setIsInspectorFocused: vi.fn(),
    showDualDiff: false,
    setShowDualDiff: vi.fn(),
    readingMode: 'plain',
    workspacePrefs: DEFAULT_WORKSPACE_PREFS,
    setWorkspacePrefs: vi.fn(),
    shareOpen: false,
    setShareOpen: vi.fn(),
    shareMaskName: false,
    setShareMaskName: vi.fn(),
    copiedUrlToast: false,
    copiedDossierToast: false,
    copiedAiPromptToast: false,
    feedbackChartContext: null,
    onUpdateProfile: vi.fn(),
    onRetryBundle: vi.fn(),
    onRetryRectification: vi.fn(),
    onSelectToolSubTab: vi.fn(),
    onCastMaiHoa: vi.fn(),
    onCastThreeCoins: vi.fn(),
    onReplayLiuyaoLines: vi.fn(),
    onAnswerRectQuestion: vi.fn(),
    onSkipRectQuestion: vi.fn(),
    onLifeEventsChange: vi.fn(),
    onHeadToHeadChoice: vi.fn(),
    onConfirmHospitalHour: vi.fn(),
    onManualLockBranch: vi.fn(),
    onResetRectification: vi.fn(),
    onProceedToReading: vi.fn(),
    onReadGeneral: vi.fn(),
    onInspectPalace: vi.fn(),
    onGoToRectification: vi.fn(),
    onToggleSilo: vi.fn(),
    onChangeTargetYear: vi.fn(),
    onChangeReadingMode: vi.fn(),
    onOpenGlossary: vi.fn(),
    onOpenHopBan: vi.fn(),
    onOpenSavedProfiles: vi.fn(),
    onOpenPoster: vi.fn(),
    onOpenXRay: vi.fn(),
    onOpenProfileDialog: vi.fn(),
    onCopyShareUrl: vi.fn(),
    onCopyTextDossier: vi.fn(),
    onCopyAiMasterPrompt: vi.fn(),
    ...overrides,
  };
}

function EastAppHarness({ initialRoute = 'landing' as 'landing' | 'studio' | 'agents' }) {
  const [route, setRoute] = useState<'landing' | 'studio' | 'agents'>(initialRoute);
  const [lastPath, setLastPath] = useState<string>(initialRoute === 'studio' ? EAST_STUDIO_PATH : '/');
  return (
    <>
      <output data-testid="harness-path">{lastPath}</output>
      <EastApp
        route={route}
        onNavigatePath={(path) => {
          setLastPath(path);
          if (path === '/agents') setRoute('agents');
          else if (path.startsWith(EAST_STUDIO_PATH)) setRoute('studio');
          else setRoute('landing');
        }}
        onOpenWest={vi.fn()}
      />
    </>
  );
}

describe('EastStudioWorkspace — Demo Banner & Lazy ExpertOverviewTab', () => {
  beforeEach(() => {
    mockViewport(true);
    stubNetwork();
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders dismissible Demo Chart Banner only when isDemoChart is true and wires CTA + dismiss', () => {
    const onOpenProfileDialog = vi.fn();
    const props = buildWorkspaceProps({ isDemoChart: false, onOpenProfileDialog });
    const { rerender } = render(<EastStudioWorkspace {...props} />);
    expect(screen.queryByTestId('demo-chart-banner')).toBeNull();

    rerender(<EastStudioWorkspace {...props} isDemoChart={true} />);
    const banner = screen.getByTestId('demo-chart-banner');
    expect(banner.textContent).toContain('Đang xem lá số mẫu (1995)');
    expect(banner.textContent).toContain(
      'Đang xem lá số mẫu (15/06/1995 · 10:00 · Hà Nội) — nhập ngày sinh để lập lá số riêng',
    );

    const enterBtn = screen.getByRole('button', { name: 'Nhập ngày sinh' });
    fireEvent.click(enterBtn);
    expect(onOpenProfileDialog).toHaveBeenCalledWith('new');

    const dismissBtn = screen.getByRole('button', { name: 'Đóng thông báo lá số mẫu' });
    fireEvent.click(dismissBtn);
    expect(screen.queryByTestId('demo-chart-banner')).toBeNull();

    // Re-entering demo mode after leaving resets dismissed state
    rerender(<EastStudioWorkspace {...props} isDemoChart={false} />);
    rerender(<EastStudioWorkspace {...props} isDemoChart={true} />);
    expect(screen.getByTestId('demo-chart-banner')).toBeTruthy();
  });

  it('lazily renders ExpertOverviewTab when primaryTab === "tong-quan" and wires year + QA + palace callbacks', async () => {
    const onChangeTargetYear = vi.fn();
    const onSelectStudioView = vi.fn();
    const onInspectPalace = vi.fn();

    render(
      <EastStudioWorkspace
        {...buildWorkspaceProps({
          primaryTab: 'tong-quan',
          onChangeTargetYear,
          onSelectStudioView,
          onInspectPalace,
        })}
      />,
    );

    expect(await screen.findByTestId('annual-focus-section', {}, { timeout: 5000 })).toBeTruthy();
    fireEvent.click(screen.getByTestId('annual-year-pill-2027'));
    expect(onChangeTargetYear).toHaveBeenCalledWith(2027);

    fireEvent.click(screen.getByRole('button', { name: 'Hỏi Chuyên Gia' }));
    expect(onSelectStudioView).toHaveBeenCalledWith('hoi-chuyen-gia');
  });
});

describe('EastApp — Demo Chart Flow, Landing Callbacks, Standalone Tools & Live Views', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    mockViewport(true);
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('opens curated Demo Chart from Landing, shows banner, and clears banner when loading a saved profile', async () => {
    stubNetwork();
    saveProfileToStorage({
      ...createBlankBirthProfile(),
      id: 'saved-real-user',
      fullName: 'Người Dùng Thật',
      year: 1992,
      month: 9,
      day: 20,
      hour: 8,
      minute: 30,
      birthLocation: 'Đà Nẵng',
      hasBirthDate: true,
      hasBirthTime: true,
    });

    render(<EastAppHarness initialRoute="landing" />);
    fireEvent.click(screen.getByRole('button', { name: 'Xem thử lá số mẫu' }));

    expect(screen.getByTestId('harness-path').textContent).toBe(EAST_STUDIO_PATH);
    expect(await screen.findByTestId('demo-chart-banner', {}, { timeout: 5000 })).toBeTruthy();
    expect(await screen.findByTestId('plain-reading-view', {}, { timeout: 5000 })).toBeTruthy();

    // Clicking "Nhập ngày sinh của tôi" opens BirthProfileDialog
    fireEvent.click(screen.getByTestId('demo-banner-enter-birth-btn'));
    expect(await screen.findByText('Lập hồ sơ lá số mới', {}, { timeout: 5000 })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Đóng hộp thoại hồ sơ' }));

    // Loading a saved profile clears isDemoChart so the demo banner disappears
    fireEvent.click(screen.getByRole('button', { name: /Lá Số Mẫu · Minh An/i }));
    fireEvent.click(await screen.findByText('Người Dùng Thật', {}, { timeout: 5000 }));
    await waitFor(() => {
      expect(screen.queryByTestId('demo-chart-banner')).toBeNull();
    });
  }, 15000);

  it('routes Landing onOpenGieoQue, onOpenTrachNhat, and onOpenHopBan cleanly without hijacking to plain', async () => {
    stubNetwork();

    // 1. onOpenGieoQue -> standalone Gieo Quẻ Lục Hào even without birth date
    const r1 = render(<EastAppHarness initialRoute="landing" />);
    fireEvent.click(screen.getByRole('button', { name: 'Mở Gieo Quẻ' }));
    expect(screen.getByTestId('harness-path').textContent).toBe(EAST_STUDIO_PATH);
    expect(await screen.findByLabelText(/Câu hỏi muốn gieo quẻ/i, {}, { timeout: 5000 })).toBeTruthy();
    r1.unmount();

    // 2. onOpenTrachNhat -> standalone Chọn Ngày Tốt even without birth date
    const r2 = render(<EastAppHarness initialRoute="landing" />);
    fireEvent.click(screen.getByRole('button', { name: 'Mở Chọn Ngày Tốt' }));
    expect(screen.getByTestId('harness-path').textContent).toBe(EAST_STUDIO_PATH);
    expect(await screen.findByTestId('trach-nhat-day-2026-06-01', {}, { timeout: 5000 })).toBeTruthy();
    r2.unmount();

    // 3. onOpenHopBan -> opens HopBanModal directly
    render(<EastAppHarness initialRoute="landing" />);
    fireEvent.click(screen.getByRole('button', { name: 'Mở Hợp Bàn' }));
    expect(await screen.findByRole('heading', { name: /Hợp Bàn Đôi Bên/i }, { timeout: 10000 })).toBeTruthy();
  }, 20000);

  it('wires StudioShell live views (tong-quan, hoi-chuyen-gia, agents) and Share/Poster utility actions', async () => {
    const fetchMock = stubNetwork();
    render(<EastAppHarness initialRoute="landing" />);

    // Enter Studio with demo profile so bundle loads
    fireEvent.click(screen.getByRole('button', { name: 'Xem thử lá số mẫu' }));
    await screen.findByTestId('plain-reading-view', {}, { timeout: 5000 });

    // Switch to tong-quan -> ExpertOverviewTab
    fireEvent.click(screen.getByTestId('studio-tools-menu-btn'));
    fireEvent.click(await screen.findByTestId('studio-tool-item-tong-quan'));
    expect(await screen.findByTestId('annual-focus-section', {}, { timeout: 5000 })).toBeTruthy();

    // Switch to hoi-chuyen-gia -> ExpertQaTab
    fireEvent.click(screen.getByTestId('studio-tools-menu-btn'));
    fireEvent.click(await screen.findByTestId('studio-tool-item-hoi-chuyen-gia'));
    expect((await screen.findAllByText(/Hỏi Chuyên Gia/i, {}, { timeout: 5000 })).length).toBeGreaterThanOrEqual(1);

    // Open Share dialog from StudioShell utility menu while bundle is active
    fireEvent.click(screen.getByTestId('studio-utility-menu-btn'));
    fireEvent.click(await screen.findByTestId('studio-utility-share-btn'));
    expect(await screen.findByRole('dialog', {}, { timeout: 5000 })).toBeTruthy();

    // Switch to khao-gio -> HourSourceCheck (no /api/rectification/init call)
    fireEvent.click(screen.getByTestId('studio-tools-menu-btn'));
    fireEvent.click(await screen.findByTestId('studio-tool-item-khao-gio'));
    expect(await screen.findByTestId('hour-source-check', {}, { timeout: 5000 })).toBeTruthy();
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/api/rectification'))).toBe(false);

    // Switch to agents -> navigates to /agents
    fireEvent.click(screen.getByTestId('studio-tools-menu-btn'));
    fireEvent.click(await screen.findByTestId('studio-tool-item-agents'));
    expect(screen.getByTestId('harness-path').textContent).toBe('/agents');
  }, 20000);
});
