/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DayMasterStrengthGaugeSvg,
  FiveElementsPentagonSvg,
} from '../src/components/BaziVisualizations';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { TrachNhatTab } from '../src/components/TrachNhatTab';
import { BaziStrengthSection } from '../src/components/bazi-liuyao/BaziStrengthSection';
import { LiuyaoDivinationSection } from '../src/components/bazi-liuyao/LiuyaoDivinationSection';
import {
  buildPlainLiuyaoVerdict,
  normalizeLiuyaoPunctuation,
} from '../src/components/bazi-liuyao/baziLiuyaoLabels';
import { ExpertQaTab } from '../src/components/expert/ExpertQaTab';
import {
  MOBILE_MIN_GRID_WIDTH,
  getCellBridgeAnchor,
} from '../src/components/palace-editorial/palaceGeometry';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { ReadingAudioPlayer } from '../src/components/plain-reading/ReadingAudioPlayer';
import { LandingPage, type LandingPageProps } from '../src/components/studio/LandingPage';
import { StudioShell } from '../src/components/studio/StudioShell';
import { EastLandingShell, type EastLandingShellProps } from '../src/east/EastLandingShell';
import { DEFAULT_READING_PREFS } from '../src/lib/readingPrefs';
import {
  DEMO_PRESETS,
  createBlankBirthProfile,
  type BirthProfileState,
} from '../src/lib/urlState';
import { DEFAULT_WORKSPACE_PREFS } from '../src/lib/workspacePrefs';
import type {
  WebExpertReportViewModel,
  WebTrachNhatDayResult,
  WebTrachNhatReport,
} from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function mockViewportWidth(width: number) {
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: width,
  });
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => {
      let matches = false;
      const maxMatch = query.match(/max-width:\s*(\d+)px/);
      const minMatch = query.match(/min-width:\s*(\d+)px/);
      if (maxMatch) matches = width <= Number(maxMatch[1]);
      else if (minMatch) matches = width >= Number(minMatch[1]);
      return {
        matches,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      };
    }),
  );
}

function makeLandingProps(overrides: Partial<LandingPageProps> = {}): LandingPageProps {
  return {
    profile: { ...createBlankBirthProfile(), fullName: 'Minh An' },
    temporal: null,
    isLunarDivergentVnCn: false,
    hasCast: false,
    onUpdateProfile: vi.fn(),
    onSelectPreset: vi.fn(),
    onResetBlank: vi.fn(),
    onProceedStep2: vi.fn(),
    onSkipToStep3: vi.fn(),
    onOpenStudio: vi.fn(),
    onOpenAgents: vi.fn(),
    ...overrides,
  };
}

function makeLandingShellProps(
  overrides: Partial<EastLandingShellProps> = {},
): EastLandingShellProps {
  return {
    isAgentsRoute: false,
    theme: 'son-mai',
    audioPlaying: false,
    audioUserElement: null,
    readingPrefs: { ...DEFAULT_READING_PREFS },
    savedProfilesCount: 1,
    hasCast: false,
    hasRealBirthDate: false,
    bundle: null,
    profile: { ...createBlankBirthProfile(), fullName: 'Minh An' },
    isLunarDivergentVnCn: false,
    onChangeReadingPrefs: vi.fn(),
    onToggleTheme: vi.fn(),
    onToggleAudio: vi.fn(),
    onNavigateHome: vi.fn(),
    onOpenWest: vi.fn(),
    onOpenAgents: vi.fn(),
    onOpenStudio: vi.fn(),
    onOpenSavedProfiles: vi.fn(),
    onOpenHopBan: vi.fn(),
    onOpenMethodology: vi.fn(),
    onOpenGieoQue: vi.fn(),
    onOpenTrachNhat: vi.fn(),
    onOpenAskExpert: vi.fn(),
    onStartNewChart: vi.fn(),
    onUpdateProfile: vi.fn(),
    onSelectPreset: vi.fn(),
    onResetBlank: vi.fn(),
    onProceedStep2: vi.fn(),
    onSkipToStep3: vi.fn(),
    ...overrides,
  };
}

function createExpertReport(targetYear = 2026): WebExpertReportViewModel {
  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear,
    nominalAge: 28,
    headline: {
      archetypeTitleVi: 'Cơ Nguyệt Đồng Lương · Vững chuyên môn và điềm tĩnh',
      oneMinuteVerdictVi: 'Nền tảng Mệnh sáng giúp bạn giữ nhịp ổn định trong công việc dài hạn.',
      cucMenhPlainVi: 'Cục sinh Bản Mệnh.',
      activeDaiHanSummaryVi: 'Đang ở đại hạn 24–33 tuổi tại cung Phúc Đức.',
      tuHuyetAlert: {
        palaceName: 'Nô Bộc',
        branchVi: 'Ngọ',
        branchIndex: 6,
        score: 44,
        riskPercent: 56,
        headlineVi: 'Điểm cần lưu tâm nhất: Cung Nô Bộc (Ngọ)',
        plainReasonVi: 'Cần rõ ràng giới hạn khi hợp tác.',
        remedyVi: 'Giữ thỏa thuận bằng văn bản.',
        sourceVi: 'Tử Vi Đẩu Số Toàn Thư',
      },
    },
    sixAspects: [],
    pastYears: [],
    palaceScores: [
      'Tý',
      'Sửu',
      'Dần',
      'Mão',
      'Thìn',
      'Tỵ',
      'Ngọ',
      'Mùi',
      'Thân',
      'Dậu',
      'Tuất',
      'Hợi',
    ].map((branchVi, idx) => ({
      branchIndex: idx,
      branchVi,
      palaceName: [
        'Tật Ách',
        'Tài Bạch',
        'Mệnh',
        'Phụ Mẫu',
        'Phúc Đức',
        'Phu Thê',
        'Nô Bộc',
        'Thiên Di',
        'Điền Trạch',
        'Quan Lộc',
        'Huynh Đệ',
        'Tử Tức',
      ][idx]!,
      score: 74,
      tierVi: 'Thuận Lợi',
      annualDelta: 0,
      isVoChinhDieu: false,
      effectiveMajorStars: ['Thiên Cơ (Miếu)'],
      catStars: ['Văn Xương'],
      satStars: [],
      externalSupports: [],
      externalPressures: [],
      tuanTrietFlags: [],
      summaryVi: 'Tóm tắt cung rõ ràng.',
    })),
    monthlyWave: [],
    annualTransitSummary: {
      targetYear,
      yearCanChiVi: 'Bính Ngọ',
      nominalAge: 28,
      luuNienPalaceName: 'Quan Lộc',
      luuNienBranchIndex: 9,
      luuNienBranchVi: 'Dậu',
      tieuHanPalaceName: 'Mệnh',
      tieuHanBranchIndex: 2,
      tieuHanBranchVi: 'Dần',
      luuNienSihua: [],
      brightestMonths: [],
      defensiveMonths: [],
      plainSummaryVi: `Năm ${targetYear} mở hướng rõ ở công việc.`,
      expertSummaryVi: 'Lưu Niên nhập cung Quan Lộc (Dậu).',
    },
    chapters: [],
    daiHanRoadmap: [],
    qaPresets: {
      topics: [
        {
          id: 'cong-danh',
          labelVi: 'Công danh',
          hanSeal: '官',
          focusPalaceName: 'Quan Lộc',
          focusBranchVi: 'Tỵ',
          hintVi:
            'Cung Quan Lộc (Tỵ): Thiên Đồng (Miếu), Thái Âm (Hãm) · chiếu tam hợp Mệnh–Tài–Quan.',
          defaultQuestionVi: 'Hướng sự nghiệp nào hợp với tôi?',
        },
        {
          id: 'tinh-duyen',
          labelVi: 'Tình duyên',
          hanSeal: '夫',
          focusPalaceName: 'Phu Thê',
          focusBranchVi: 'Mão',
          hintVi: 'Cung Phu Thê (Mão): Thiên Cơ (Vượng).',
          defaultQuestionVi: 'Đường tình duyên và hôn nhân có gì cần lưu ý?',
        },
        {
          id: 'tien-bac',
          labelVi: 'Tiền bạc',
          hanSeal: '財',
          focusPalaceName: 'Tài Bạch',
          focusBranchVi: 'Sửu',
          hintVi: 'Cung Tài Bạch (Sửu): Vũ Khúc (Miếu).',
          defaultQuestionVi: 'Cách quản trị dòng tiền an toàn?',
        },
      ],
      suggestedQuestions: [
        {
          topicId: 'cong-danh',
          labelVi: 'Cung Quan Lộc · Bước ngoặt công việc',
          questionVi: 'Năm nay nên chuyển hướng công việc hay giữ ổn định?',
        },
        // Intentional off-topic leak tagged as cong-danh to verify OFF_TOPIC_LEAK_GUARD
        {
          topicId: 'cong-danh',
          labelVi: 'Tuổi 28 · Hôn nhân có hợp không?',
          questionVi: 'Tuổi 28 có nên kết hôn ngay không?',
        },
        {
          topicId: 'tinh-duyen',
          labelVi: 'Cung Phu Thê · Thời điểm kết hôn thuận lợi',
          questionVi: 'Giai đoạn nào thuận lợi cho chuyện hôn nhân của tôi?',
        },
      ],
    },
  };
}

function makeTrachNhatDay(date: string, score: number): WebTrachNhatDayResult {
  const dayNum = Number(date.slice(-2));
  return {
    date,
    epochDay: 20700 + dayNum,
    jdn: 2461288 + dayNum,
    lunarDate: {
      year: 2026,
      month: 7,
      day: dayNum,
      isLeapMonth: false,
      labelVi: `${String(dayNum).padStart(2, '0')}/07/2026 ÂL`,
    },
    solarTermVi: 'Bạch Lộ',
    canChiYear: 'Bính Ngọ',
    canChiMonth: 'Đinh Dậu',
    canChiDay: 'Giáp Thân',
    dayStemIndex: 0,
    dayBranchIndex: 8,
    baziMonthBranchIndex: 9,
    truc12: {
      index: 1,
      id: 'khai',
      nameVi: 'Khai',
      hanZi: '開',
      rating: 'CAT',
      isNguyetPha: false,
      summaryVi: 'Thuận khởi sự.',
    },
    tu28: {
      index: 3,
      nameVi: 'Phòng',
      hanZi: '房',
      fullNameVi: 'Phòng Nhật Thố',
      elementVi: 'Nhật',
      quadrantVi: 'Đông Phương Thanh Long',
      rating: 'CAT',
      summaryVi: 'Cát tú hỗ trợ giao dịch.',
    },
    hoangDaoDay: score >= 70,
    hoangDaoGodIndex: 0,
    hoangDaoGodVi: score >= 70 ? 'Thanh Long' : 'Bạch Hổ',
    hoangDaoHours: [
      {
        branchIndex: 4,
        branchVi: 'Thìn',
        canChiVi: 'Bính Thìn',
        timeRange: '07:00–09:00',
        godVi: 'Ngọc Đường',
        isPersonalClash: false,
      },
    ],
    taboos: [],
    score,
    tierVi: score >= 85 ? 'Đại Cát' : score >= 70 ? 'Thuận Lợi' : 'Trung Hòa',
    clashReasons: [],
    auspiciousReasons: ['Trực Khai cát lợi'],
  };
}

function makeTrachNhatReport(startDate: string, endDate: string): WebTrachNhatReport {
  const days = [
    makeTrachNhatDay('2026-09-10', 91),
    makeTrachNhatDay('2026-09-11', 86),
    makeTrachNhatDay('2026-09-12', 81),
    makeTrachNhatDay('2026-09-13', 77),
    makeTrachNhatDay('2026-09-14', 73),
  ];
  return {
    sha256: 'd'.repeat(64),
    basis: 'SOLAR_TERM_MONTH',
    calendarMode: 'VN_HISTORICAL',
    location: 'Thành phố Hà Nội',
    startDate,
    endDate,
    activity: 'tong-quat',
    personalized: true,
    totalDaysEvaluated: 14,
    personalProfile: {
      natalYearCanChi: 'Mậu Thân',
      natalDayCanChi: 'Giáp Tý',
      dayMasterVi: 'Giáp (Mộc)',
      dungThanElementVi: 'Thủy',
      hyThanElementVi: 'Mộc',
      kyThanElementsVi: ['Kim'],
      menhBranchVi: 'Dần',
    },
    days,
    topDays: days,
  };
}

describe('Gen-8 Visual & Mobile Ergonomics Perfection Verification Suite', () => {
  const originalFetch = globalThis.fetch;
  const originalInnerWidth = window.innerWidth;

  afterEach(() => {
    cleanup();
    globalThis.fetch = originalFetch;
    Object.defineProperty(window, 'innerWidth', {
      configurable: true,
      writable: true,
      value: originalInnerWidth,
    });
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  describe('Target 1: Mobile Audio 2-Row >= 44x44px Targets & Uniform Header Utility Icon Chrome', () => {
    it('splits ReadingAudioPlayer voice and speed strips onto 2 mobile rows with min-h-[44px] min-w-[44px] on all controls including Nghe/Dừng', () => {
      class MockUtterance {
        text: string;
        lang = '';
        rate = 1;
        pitch = 1;
        voice: SpeechSynthesisVoice | null = null;
        constructor(text: string) {
          this.text = text;
        }
      }
      vi.stubGlobal('SpeechSynthesisUtterance', MockUtterance);
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        writable: true,
        value: {
          speaking: false,
          paused: false,
          speak: vi.fn(),
          cancel: vi.fn(),
          pause: vi.fn(),
          resume: vi.fn(),
          getVoices: vi.fn(() => [
            { name: 'Microsoft NamMinh Local', lang: 'vi-VN', localService: true },
            { name: 'Microsoft HoaiMy Local', lang: 'vi-VN', localService: true },
          ]),
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        },
      });

      const { container } = render(
        <ReadingAudioPlayer
          id="gen8-audio-bar"
          variant="bar"
          label="Nghe toàn bộ bài luận"
          text="Bản mệnh vững vàng, giữ nhịp ổn định."
          activeAudioId={null}
          onActiveAudioChange={vi.fn()}
          testId="gen8-audio"
        />,
      );

      const controls = container.querySelector('.vm-audio-controls') as HTMLElement;
      expect(controls).not.toBeNull();
      expect(controls.className).toContain('flex-col');
      expect(controls.className).toContain('sm:flex-row');

      const voiceGroup = screen.getByRole('group', { name: 'Chọn giọng đọc' });
      const speedGroup = screen.getByRole('group', { name: 'Chọn tốc độ đọc' });
      expect(voiceGroup.className).toContain('basis-full');
      expect(voiceGroup.className).toContain('sm:basis-auto');
      expect(speedGroup.className).toContain('basis-full');
      expect(speedGroup.className).toContain('sm:basis-auto');

      const divider = container.querySelector('.vm-audio-divider') as HTMLElement;
      expect(divider.className).toContain('hidden!');
      expect(divider.className).toContain('sm:inline-block!');

      const allButtons = [
        screen.getByTestId('gen8-audio-toggle'),
        screen.getByTestId('gen8-audio-stop'),
        ...within(voiceGroup).getAllByRole('button'),
        ...within(speedGroup).getAllByRole('button'),
      ];
      expect(allButtons.length).toBe(8);
      for (const btn of allButtons) {
        expect(btn.className).toContain('min-h-[44px]');
        expect(btn.className).toContain('min-w-[44px]');
      }
    });

    it('unifies top-right header utility icon chrome with >= 44x44px hit boxes and preserves SacredAudioPopover in both Landing and Studio headers', () => {
      mockViewportWidth(390);
      const { unmount } = render(<EastLandingShell {...makeLandingShellProps()} />);

      const landingHeader = screen.getByRole('banner');
      const landingAudio = within(landingHeader).getByTestId('global-audio-toggle');
      const landingFontPrefs = within(landingHeader).getByTestId('reading-prefs-trigger');
      const landingTheme = within(landingHeader).getByTestId('global-theme-toggle');

      expect(landingAudio.className).toContain('min-h-[44px]');
      expect(landingAudio.className).toContain('min-w-[44px]');
      expect(landingAudio.className).toContain('border-transparent');
      expect(landingFontPrefs.className).toContain('min-h-[44px]');
      expect(landingFontPrefs.className).toContain('min-w-[44px]');
      expect(landingFontPrefs.className).toContain('vm-header-action-btn');
      expect(landingTheme.className).toContain('vm-header-action-btn');
      expect(landingTheme.style.minWidth).toBe('44px');
      expect(landingTheme.style.minHeight).toBe('44px');
      unmount();

      render(
        <StudioShell
          theme="hoang-giay"
          audioPlaying={false}
          userElement={null}
          readingPrefs={DEFAULT_READING_PREFS}
          onChangeReadingPrefs={vi.fn()}
          workspacePrefs={DEFAULT_WORKSPACE_PREFS}
          onChangeWorkspacePrefs={vi.fn()}
          studioTier="plain"
          onSelectStudioTier={vi.fn()}
          activeView="la-so"
          mobileActiveTab="luan-giai"
          profile={{ ...DEMO_PRESETS[0]!.profile, fullName: 'Minh An' }}
          hasCast={true}
          savedProfiles={[]}
          onToggleTheme={vi.fn()}
          onToggleAudio={vi.fn()}
          onNavigateHome={vi.fn()}
          onOpenGlossary={vi.fn()}
          onSelectView={vi.fn()}
          onSelectMobileTab={vi.fn()}
          onNewProfile={vi.fn()}
          onEditProfile={vi.fn()}
          onOpenSavedModal={vi.fn()}
          onLoadSavedProfile={vi.fn()}
        >
          <div>Studio Body</div>
        </StudioShell>,
      );

      const studioAudio = screen.getByTestId('global-audio-toggle');
      const studioTheme = screen.getByTestId('global-theme-toggle');
      const studioUtility = screen.getByTestId('studio-utility-menu-btn');

      for (const btn of [studioAudio, studioTheme, studioUtility]) {
        expect(btn.className).toContain('min-h-[44px]');
        expect(btn.className).toContain('min-w-[44px]');
        expect(btn.className).toContain('border-transparent');
        expect(btn.className).toContain('hover:border-[var(--border-fine)]');
      }
      // Studio utility button must NOT have a filled resting tan background box while siblings sit bare
      expect(studioUtility.className).toContain('bg-transparent');
      expect(studioUtility.className).not.toContain('bg-[var(--bg-surface)]');
    });
  });

  describe('Target 2: PlainReadingView (03) Hero Verdict Left Rule', () => {
    it('places Mở Toàn bàn 12 cung and Xem Bát Tự CTA buttons OUTSIDE the border-l-2 TÓM LƯỢC 3 Ý CHÍNH wrapper', () => {
      const profile: BirthProfileState = {
        ...createBlankBirthProfile(),
        hasBirthDate: true,
        hasBirthTime: true,
        hourCertaintyMode: 'EXACT_TIME',
        year: 1968,
        month: 5,
        day: 15,
        hour: 1,
        minute: 15,
      };

      render(
        <PlainReadingView
          profile={profile}
          bundle={createMockBundle('saigon-1968')}
          isInvariantBundle={false}
          feedbackChartContext={null}
          onOpenBoard={vi.fn()}
          onOpenBaziLiuyao={vi.fn()}
          onOpenRectification={vi.fn()}
        />,
      );

      const summaryCard = screen.getByTestId('plain-summary-card');
      const actionsWrap = screen.getByTestId('plain-summary-actions');

      expect(summaryCard.className).toContain('border-l-2');
      expect(summaryCard.contains(actionsWrap)).toBe(false);

      const openBoardBtn = within(actionsWrap).getByRole('button', {
        name: /Mở Toàn bàn 12 cung/i,
      });
      const openBaziBtn = within(actionsWrap).getByRole('button', {
        name: /Xem Bát Tự/i,
      });

      expect(summaryCard.contains(openBoardBtn)).toBe(false);
      expect(summaryCard.contains(openBaziBtn)).toBe(false);
      expect(openBoardBtn.className).toContain('min-h-[44px]');
      expect(openBaziBtn.className).toContain('min-h-[44px]');
    });
  });

  describe('Target 3: LandingPage (01) 3-Column CẤU TRÚC BẢN LUẬN Baseline Alignment', () => {
    it('applies flex flex-col h-full on all 3 preview cards and mt-auto with matched desktop height on preview boxes', () => {
      const { container } = render(<LandingPage {...makeLandingProps()} />);

      const grid = container.querySelector('.vm-sanctuary-preview-grid') as HTMLElement;
      expect(grid).not.toBeNull();
      expect(grid.className).toContain('items-stretch');

      const cards = Array.from(
        grid.querySelectorAll<HTMLElement>('article.vm-sanctuary-preview-card'),
      );
      expect(cards).toHaveLength(3);

      for (const card of cards) {
        expect(card.className).toContain('flex');
        expect(card.className).toContain('flex-col');
        expect(card.className).toContain('h-full');

        const excerptBox = card.querySelector('.vm-sanctuary-excerpt-box') as HTMLElement;
        expect(excerptBox).not.toBeNull();
        expect(excerptBox.className).toContain('mt-auto');
        expect(excerptBox.className).toContain('lg:min-h-[144px]');
        expect(excerptBox.className).toContain('justify-between');
      }
    });
  });

  describe('Target 4: ExpertQaTab (07) Full-Width Callout, Single Divider & Strict Topic-Scoped Prompts', () => {
    it('renders full-width context callout, single divider before AI expansion, and strict topic-scoped suggested prompts', () => {
      const bundle = createMockBundle();
      const report = createExpertReport(2026);

      const { container } = render(
        <ExpertQaTab
          profile={DEMO_PRESETS[0]!.profile}
          bundle={bundle}
          report={report}
          onInspectPalace={vi.fn()}
        />,
      );

      // 1. Full-width active context callout (no artificial narrow max-w-*)
      const hint = screen.getByTestId('expert-qa-topic-hint');
      expect(hint.className).toContain('w-full');
      expect(hint.className).not.toMatch(/\bmax-w-/);

      // 2. Single divider between [Xem luận giải] and Mở rộng cùng AI Thầy Số
      const formSection = container.querySelector('section.vm-qa-form-card') as HTMLElement;
      const aiDetails = screen.getByTestId('expert-qa-ai-details');
      expect(formSection.className).not.toContain('border-b');
      expect(aiDetails.className).toContain('border-y');

      // 3. Strict topic-scoped suggested prompts: Công danh NEVER leaks Hôn nhân / Phu Thê
      const suggestedList = screen.getByTestId('expert-qa-suggested-list');
      expect(suggestedList.getAttribute('data-topic-id')).toBe('cong-danh');
      expect(suggestedList.textContent).toContain('Cung Quan Lộc · Bước ngoặt công việc');
      expect(suggestedList.textContent).not.toMatch(/hôn nhân|kết hôn|phu thê/i);

      // Switching to Tình duyên shows marriage/relationship prompts and hides Quan Lộc career prompt
      fireEvent.click(screen.getByRole('button', { name: 'Tình duyên' }));
      const loveList = screen.getByTestId('expert-qa-suggested-list');
      expect(loveList.getAttribute('data-topic-id')).toBe('tinh-duyen');
      expect(loveList.textContent).toContain('Cung Phu Thê · Thời điểm kết hôn thuận lợi');
      expect(loveList.textContent).not.toContain('Cung Quan Lộc · Bước ngoặt công việc');

      // Switching to Tiền bạc shows finance prompts and never leaks Hôn nhân
      fireEvent.click(screen.getByRole('button', { name: 'Tiền bạc' }));
      const financeList = screen.getByTestId('expert-qa-suggested-list');
      expect(financeList.getAttribute('data-topic-id')).toBe('tien-bac');
      expect(financeList.textContent).not.toMatch(/hôn nhân|kết hôn|phu thê/i);
    });
  });

  describe('Target 5A: PalaceEditorialSheet TRIỆT/TUẦN Offsets, >= 13px Courtyard, <= 0.35 Sightlines & Mobile 12b Ergonomics', () => {
    it('anchors vertical TRIỆT/TUẦN seams at outer edges clear of Thiên Bàn and horizontal seams with palace padding clearance', () => {
      const topSeam = getCellBridgeAnchor(6); // Ngọ / Mùi above Thiên Bàn
      expect(topSeam.orientation).toBe('vertical');
      expect(topSeam.style.top).toBe('8px');
      expect(topSeam.style.transform).toBe('translate(50%, 0)');

      const bottomSeam = getCellBridgeAnchor(0); // Sửu / Tý below Thiên Bàn
      expect(bottomSeam.orientation).toBe('vertical');
      expect(bottomSeam.style.bottom).toBe('8px');
      expect(bottomSeam.style.transform).toBe('translate(50%, 0)');

      for (const pairStart of [2, 4, 8, 10]) {
        const hSeam = getCellBridgeAnchor(pairStart);
        expect(hSeam.orientation).toBe('horizontal');
        expect(hSeam.style.left).toBe('50%');
        expect(hSeam.style.bottom).toBe(0);
        expect(hSeam.style.transform).toBe('translate(-50%, 50%)');
      }
      expect(MOBILE_MIN_GRID_WIDTH).toBe(680);
    });

    it('renders >= 13px Thiên Bàn courtyard metadata and <= 0.35 sightline opacity on desktop', () => {
      mockViewportWidth(1440);
      const bundle = createMockBundle('saigon-1968');

      const { container } = render(
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <PalaceEditorialSheet
              profileName="Gen8 Desktop"
              gender="male"
              sheet={bundle.activeSheet}
              temporal={bundle.temporal}
              readingDocument={bundle.readingDocument}
              activeSilo="nam-phai"
              targetYear={2026}
              studioMode={true}
              onToggleSilo={vi.fn()}
              onChangeTargetYear={vi.fn()}
              onEditProfile={vi.fn()}
              onPrint={vi.fn()}
            />
          </MotionConfig>
        </LazyMotion>,
      );

      // Courtyard metadata lines >= 13px
      const desktopFoot = container.querySelector('.laso-center-desktop-foot') as HTMLElement;
      expect(desktopFoot).not.toBeNull();
      expect(desktopFoot.className).toContain('text-[13px]');
      const footSpans = Array.from(desktopFoot.querySelectorAll('span'));
      expect(footSpans.length).toBeGreaterThanOrEqual(2);
      for (const span of footSpans) {
        expect(span.style.fontSize).toBe('13px');
      }

      const desktopDl = container.querySelector('.laso-center-desktop-dl') as HTMLElement;
      expect(desktopDl.className).toContain('text-[13px]');
      const solarTimeLabel = within(desktopDl).getByText(/Giờ MT thật:|Giờ sinh:/i);
      expect(solarTimeLabel.style.fontSize).toBe('13px');

      // Tam Phương Tứ Chính sightline layer opacity <= 0.35
      const sightlines = screen.getByTestId('laso-sightlines');
      const layerOpacity = Number(
        sightlines.getAttribute('data-sightline-opacity') ?? sightlines.style.opacity,
      );
      expect(Number.isFinite(layerOpacity)).toBe(true);
      expect(layerOpacity).toBeLessThanOrEqual(0.35);
      expect(Number(sightlines.style.opacity)).toBeLessThanOrEqual(0.35);

      // Horizontal seam top-adjacent palace gets explicit clearance so TUẦN/TRIỆT never crowd header
      const topSeamPalace = container.querySelector('.laso-palace.has-seam-top') as HTMLElement | null;
      if (topSeamPalace) {
        expect(topSeamPalace.style.paddingTop).toBe('22px');
      }
    });

    it('defaults mobile 12b to Thẻ Cung and wraps Lưới 4×4 in overflow-x-auto max-w-full with unscaled min-w-[680px] grid', () => {
      mockViewportWidth(390);
      const bundle = createMockBundle('saigon-1968');

      const { container } = render(
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <PalaceEditorialSheet
              profileName="Gen8 Mobile 12b"
              gender="male"
              sheet={bundle.activeSheet}
              temporal={bundle.temporal}
              readingDocument={bundle.readingDocument}
              activeSilo="nam-phai"
              targetYear={2026}
              studioMode={true}
              onToggleSilo={vi.fn()}
              onChangeTargetYear={vi.fn()}
              onEditProfile={vi.fn()}
              onPrint={vi.fn()}
            />
          </MotionConfig>
        </LazyMotion>,
      );

      const strip = screen.getByTestId('laso-mobile-control-strip');
      const cardsBtn = within(strip).getByRole('button', { name: 'Thẻ Cung' });
      const gridBtn = within(strip).getByRole('button', { name: 'Lưới 4×4' });

      // Mobile defaults to Thẻ Cung
      expect(cardsBtn.getAttribute('aria-pressed')).toBe('true');
      expect(gridBtn.getAttribute('aria-pressed')).toBe('false');
      expect(container.querySelector('.vm-mobile-deck-visible')).not.toBeNull();
      expect(screen.getByTestId('laso-grid-scroll-container').className).toContain('vm-hide-grid');

      // Switch to Lưới 4×4 -> horizontal scroll wrapper with unscaled >= 680px inner grid
      fireEvent.click(gridBtn);
      const scrollWrap = screen.getByTestId('laso-grid-scroll-container');
      const grid = screen.getByTestId('astrolabe-grid');

      expect(scrollWrap.className).toContain('overflow-x-auto');
      expect(scrollWrap.className).toContain('max-w-full');
      expect(scrollWrap.className).not.toContain('vm-hide-grid');
      expect(grid.className).toContain('min-w-[680px]');
      expect(grid.style.minWidth).toBe('680px');
      expect(grid.style.transform).toBe('');
    });
  });

  describe('Target 5B: TrachNhatTab (10), BaziVisualizations/BaziStrengthSection (08b) >= 13px & Liuyao (09) Clean Punctuation', () => {
    it('renders >= 13px Từ ngày / Đến ngày labels and aligns 14 ngày span readout inside the date-range bar', async () => {
      globalThis.fetch = vi.fn().mockResolvedValue(
        new Response(JSON.stringify(makeTrachNhatReport('2026-09-10', '2026-09-23')), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ) as unknown as typeof fetch;

      render(<TrachNhatTab profile={DEMO_PRESETS[0]!.profile} />);
      await waitFor(() => {
        expect(screen.getByTestId('trach-nhat-top-section')).toBeTruthy();
      });

      const startLabelText = screen.getByText('Từ ngày');
      const endLabelText = screen.getByText('Đến ngày');
      expect(startLabelText.className).toContain('text-[13px]');
      expect(endLabelText.className).toContain('text-[13px]');

      const spanReadout = screen.getByTestId('trach-nhat-span-summary');
      expect(spanReadout.textContent).toContain('14 ngày');
      expect(spanReadout.className).toContain('text-[13px]');
      // Aligned inside the same date-range row container as Từ ngày & Đến ngày
      const rangeContainer = spanReadout.parentElement as HTMLElement;
      expect(rangeContainer.contains(startLabelText)).toBe(true);
      expect(rangeContainer.contains(endLabelText)).toBe(true);
      expect(rangeContainer.className).toContain('sm:items-stretch');
    });

    it('renders >= 13px Bát Tự scale endpoints and chart headings in BaziStrengthSection & BaziVisualizations', () => {
      const bundle = createMockBundle('saigon-1968');
      render(
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <div>
              <BaziStrengthSection
                bazi={bundle.bazi}
                effectiveScoreBps={5420}
                scorePct="54.2"
                strengthRatio={0.542}
                isBorderlineStrength={false}
                shouldReduceMotion={true}
              />
              <FiveElementsPentagonSvg bazi={bundle.bazi} isInvariantOnly={false} />
              <DayMasterStrengthGaugeSvg
                scoreBps={5420}
                strengthClass="THAN_VUONG"
                strengthLabelVi="Thân Vượng"
                dayMasterStemVi="Bính"
                dayMasterElement="Hỏa"
              />
            </div>
          </MotionConfig>
        </LazyMotion>,
      );

      const endpoints = screen.getByTestId('bazi-strength-scale-endpoints');
      expect(endpoints.className).toContain('text-[13px]');
      expect(endpoints.style.fontSize).toBe('0.8125rem');
      for (const span of Array.from(endpoints.querySelectorAll('span'))) {
        expect(span.className).toContain('text-[13px]');
        expect(span.style.fontSize).toBe('0.8125rem');
      }
    });

    it('eliminates the "). —" punctuation artifact in Liuyao verdict builder, normalizer, and rendered hexagram summary card', () => {
      expect(
        normalizeLiuyaoPunctuation(
          'Quẻ Hỏa Thủy Vị Tế (họ Ly). — Thận trọng từng bước nhỏ..',
        ),
      ).toBe('Quẻ Hỏa Thủy Vị Tế (họ Ly) — Thận trọng từng bước nhỏ.');

      const bundle = createMockBundle('saigon-1968');
      const liuyaoWithTheme = {
        ...bundle.liuyao!,
        zhouyiClassic: {
          primary: {
            kingWenNumber: 64,
            nameVi: 'Hỏa Thủy Vị Tế',
            nameZh: '火水未濟',
            hanViet: 'Vị Tế',
            polarity: 'TRUNG' as const,
            quaiTuVi: 'Vị Tế: Hanh. Tiểu hồ ngật tế.',
            quaiTuZh: '未濟：亨，小狐汔濟。',
            daiTuongVi: 'Hỏa tại thủy thượng, Vị Tế.',
            daiTuongZh: '火在水上，未濟。',
            coreThemeVi: 'Thận trọng từng bước nhỏ.',
            modernInterpretationVi: 'Mọi việc đang ở ngưỡng hoàn tất (cần giữ nhịp). — Tránh nóng vội.',
            everydaySymbolsVi: ['Đèn nhỏ qua sông'],
            actionableAdviceVi: 'Kiểm tra kỹ bước cuối trước khi chốt.',
          },
          transformed: null,
          movingLineTexts: [],
          allLines: [],
          classicalSource: 'Chu Dịch Quốc Văn Diễn Giải',
        },
      };

      const verdict = buildPlainLiuyaoVerdict(liuyaoWithTheme, '');
      expect(verdict.titleLine).toContain(') — Thận trọng từng bước nhỏ.');
      expect(verdict.titleLine).not.toContain('). —');
      expect(verdict.titleLine).not.toContain('..');

      const { container } = render(
        <LiuyaoDivinationSection
          liuyao={liuyaoWithTheme}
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
          onReplayLiuyaoLines={vi.fn()}
          JournalComponent={() => <div data-testid="stub-journal" />}
        />,
      );

      expect(container.textContent).toContain(') — Thận trọng từng bước nhỏ.');
      expect(container.textContent).not.toContain('). —');
    });
  });
});
