/** @vitest-environment jsdom */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DayMasterStrengthGaugeSvg,
  FiveElementsPentagonSvg,
} from '../src/components/BaziVisualizations';
import { LiuyaoCoinRitual3D } from '../src/components/LiuyaoCoinRitual3D';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { TrachNhatTab } from '../src/components/TrachNhatTab';
import { ExpertOverviewTab } from '../src/components/expert/ExpertOverviewTab';
import { ExpertQaTab } from '../src/components/expert/ExpertQaTab';
import { YearCalendarPopover } from '../src/components/studio/ChartToolbar';
import { DEMO_PRESETS } from '../src/lib/urlState';
import type {
  WebExpertReportViewModel,
  WebTrachNhatDayResult,
  WebTrachNhatReport,
} from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const PLAIN_READING_CSS_PATH = resolve(__dirname, '../src/components/plain-reading/plainReading.css');

function parseViewBoxWidth(svg: SVGSVGElement): number {
  const vb = svg.getAttribute('viewBox');
  if (!vb) throw new Error('SVG missing viewBox');
  const parts = vb.trim().split(/\s+/).map(Number);
  if (parts.length !== 4 || !Number.isFinite(parts[2])) {
    throw new Error(`Invalid viewBox: ${vb}`);
  }
  return parts[2]!;
}

function parsePxValue(value: string): number | null {
  const trimmed = value.trim();
  const pxMatch = trimmed.match(/^(\d+(?:\.\d+)?)px$/);
  if (pxMatch) return Number(pxMatch[1]);
  const remMatch = trimmed.match(/^(\d+(?:\.\d+)?)rem$/);
  if (remMatch) return Number(remMatch[1]) * 16;
  return null;
}

function extractCssBlock(css: string, selector: string): string {
  const idx = css.indexOf(selector);
  if (idx < 0) return '';
  const open = css.indexOf('{', idx);
  if (open < 0) return '';
  let depth = 0;
  for (let i = open; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(open + 1, i);
    }
  }
  return '';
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
    makeTrachNhatDay('2026-09-15', 66),
  ];
  return {
    sha256: 'c'.repeat(64),
    basis: 'SOLAR_TERM_MONTH',
    calendarMode: 'VN_HISTORICAL',
    location: 'Thành phố Hà Nội',
    startDate,
    endDate,
    activity: 'tong-quat',
    personalized: true,
    totalDaysEvaluated: days.length,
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
    topDays: days.slice(0, 5),
  };
}

function createExpertReport(targetYear = 2026): WebExpertReportViewModel {
  return {
    schemaVersion: 'vanmenh.expert.v1',
    mode: 'FULL',
    targetYear,
    nominalAge: targetYear - 2006 + 1,
    headline: {
      archetypeTitleVi: 'Cơ Nguyệt Đồng Lương · Vững chuyên môn và điềm tĩnh',
      oneMinuteVerdictVi: 'Nền tảng Mệnh sáng giúp bạn giữ nhịp ổn định trong công việc dài hạn.',
      cucMenhPlainVi: 'Cục sinh Bản Mệnh.',
      activeDaiHanSummaryVi: 'Đang ở đại hạn 14–23 tuổi tại cung Phụ Mẫu.',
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
      'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
    ].map((branchVi, idx) => ({
      branchIndex: idx,
      branchVi,
      palaceName: [
        'Tật Ách', 'Tài Bạch', 'Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Phu Thê',
        'Nô Bộc', 'Thiên Di', 'Điền Trạch', 'Quan Lộc', 'Huynh Đệ', 'Tử Tức',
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
    monthlyWave: Array.from({ length: 12 }, (_, idx) => ({
      lunarMonth: idx + 1,
      branchIndex: idx,
      branchVi: 'Dần',
      palaceName: 'Mệnh',
      score: idx === 1 ? 88 : idx === 2 ? 42 : 68,
      tag: idx === 1 ? 'DINH_LOC' : idx === 2 ? 'DAY_HAN' : 'BINH',
      sihuaTags: ['L.Nguyệt Hóa Lộc'],
      headlineVi: `Tháng ${idx + 1} ÂL · Cung Mệnh (Dần)`,
      plainSummaryVi: `Tóm lược đời thường tháng ${idx + 1}.`,
      expertDetailVi: `Phân tích chuyên sâu Lưu Nguyệt tháng ${idx + 1}.`,
      nenLamVi: ['Ưu tiên việc cốt lõi.'],
      canTranhVi: ['Tránh quyết định vội vàng.'],
    })),
    annualTransitSummary: {
      targetYear,
      yearCanChiVi: 'Bính Ngọ',
      nominalAge: targetYear - 2006 + 1,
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
          focusBranchVi: 'Hợi',
          hintVi: 'Cung Quan Lộc (Hợi): Thiên Lương (Đắc).',
          defaultQuestionVi: 'Hướng sự nghiệp nào hợp với tôi?',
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
      ],
    },
  };
}

describe('Gen-6 UX, Accessibility & >= 13px Readability Polish Verification Suite', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    cleanup();
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  describe('1. BaziVisualizations >= 13px reading legend and mobile-scaled SVG labels', () => {
    it('renders reading legend >= 13px and scales Pentagon + Strength Gauge labels to >= 13px effective size at mobile widths', () => {
      const bundle = createMockBundle('saigon-1968');
      render(
        <div>
          <FiveElementsPentagonSvg bazi={bundle.bazi} isInvariantOnly={false} />
          <DayMasterStrengthGaugeSvg
            scoreBps={5420}
            strengthClass="THAN_VUONG"
            strengthLabelVi="Thân Vượng"
            dayMasterStemVi="Bính"
            dayMasterElement="Hỏa"
          />
        </div>,
      );

      // Non-monospace reading legend >= 13px
      const legend = screen.getByText('Nét liền: Tương Sinh · Nét đứt: Tương Khắc');
      const legendPx = parsePxValue(legend.style.fontSize);
      expect(legendPx).not.toBeNull();
      expect(legendPx!).toBeGreaterThanOrEqual(13);

      // Five Elements Pentagon SVG: all rendered text >= 13px at 288px mobile width
      const pentagon = screen.getByRole('img', {
        name: /Đồ thị ngũ giác Ngũ Hành/i,
      }) as unknown as SVGSVGElement;
      const pentagonVbWidth = parseViewBoxWidth(pentagon);
      const pentagonTexts = Array.from(pentagon.querySelectorAll('text'));
      expect(pentagonTexts.length).toBeGreaterThanOrEqual(15);
      for (const el of pentagonTexts) {
        const fs = Number(el.getAttribute('font-size'));
        expect(Number.isFinite(fs)).toBe(true);
        const effectiveAt288 = (fs * 288) / pentagonVbWidth;
        expect(
          effectiveAt288,
          `Pentagon text "${el.textContent}" (${fs}px in vb ${pentagonVbWidth}) must be >= 13px at 288px`,
        ).toBeGreaterThanOrEqual(13);
      }

      // Strength Gauge SVG: endpoint labels & strength label >= 13px at 240px mobile width
      const gaugeRoot = screen.getByTestId('bazi-strength-gauge');
      const gauge = gaugeRoot.querySelector('svg') as SVGSVGElement;
      expect(gauge).not.toBeNull();
      const gaugeVbWidth = parseViewBoxWidth(gauge);
      const gaugeTexts = Array.from(gauge.querySelectorAll('text'));
      expect(gaugeTexts.length).toBeGreaterThanOrEqual(4);
      for (const el of gaugeTexts) {
        const fs = Number(el.getAttribute('font-size'));
        expect(Number.isFinite(fs)).toBe(true);
        const effectiveAt240 = (fs * 240) / gaugeVbWidth;
        expect(
          effectiveAt240,
          `Gauge text "${el.textContent}" (${fs}px in vb ${gaugeVbWidth}) must be >= 13px at 240px`,
        ).toBeGreaterThanOrEqual(13);
      }
      expect(gauge.textContent).toContain('Nhược');
      expect(gauge.textContent).toContain('Trung Hòa');
      expect(gauge.textContent).toContain('Vượng');
      expect(gauge.textContent).toContain('Thân Vượng');
    });
  });

  describe('2. LiuyaoCoinRitual3D >= 13px reading copy', () => {
    it('lifts session heading, tower header, and 6-line reading meanings to text-[13px] while keeping monospace coordinates crisp', () => {
      render(
        <LiuyaoCoinRitual3D
          onCompleteLines={vi.fn()}
          onCastMaiHoa={vi.fn()}
          castMode="mai-hoa"
          activeLines={[
            { lineNumber: 1, rawVal: 7 },
            { lineNumber: 2, rawVal: 8 },
            { lineNumber: 3, rawVal: 9 },
            { lineNumber: 4, rawVal: 7 },
            { lineNumber: 5, rawVal: 6 },
            { lineNumber: 6, rawVal: 8 },
          ]}
        />,
      );

      // Session heading row >= 13px
      const sessionHeadingSpan = screen.getByText('3 đồng xu Cảnh Hưng');
      expect(sessionHeadingSpan.parentElement?.className).toContain('text-[13px]');

      // Tower header >= 13px
      const towerHeader = screen.getByTestId('coin-ritual-tower-header');
      expect(towerHeader.className).toContain('text-[13px]');
      expect(towerHeader.className).not.toContain('text-[12px]');

      // Every line row & non-monospace reading meaning uses text-[13px]
      const tower = screen.getByTestId('coin-ritual-tower');
      const lineSpans = Array.from(tower.querySelectorAll('span.truncate.text-right'));
      expect(lineSpans).toHaveLength(6);
      for (const span of lineSpans) {
        expect(span.className).toContain('text-[13px]');
        expect(span.className).not.toContain('text-[12px]');
        expect(span.parentElement?.className).toContain('text-[13px]');
      }
    });
  });

  describe('3. PalaceEditorialSheet & ChartToolbar >= 13px labels and >= 44x44px mobile controls', () => {
    it('renders mobile control strip labels (Lưới 4×4, Thẻ Cung, 105 sao, year trigger, customize) at text-[13px] with min-h-[44px] min-w-[44px]', () => {
      const bundle = createMockBundle('saigon-1968');
      render(
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <PalaceEditorialSheet
              profileName="Gen6 Mobile Strip"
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
      const buttons = within(strip).getAllByRole('button');
      expect(buttons).toHaveLength(5);

      for (const btn of buttons) {
        expect(btn.className).toContain('text-[13px]');
        expect(btn.className).not.toContain('text-[11px]');
        expect(btn.className).not.toContain('text-[12px]');
        expect(btn.className).toContain('min-h-[44px]');
        expect(btn.className).toContain('min-w-[44px]');
      }

      expect(within(strip).getByRole('button', { name: 'Lưới 4×4' }).className).toContain('text-[13px]');
      expect(within(strip).getByRole('button', { name: 'Thẻ Cung' }).className).toContain('text-[13px]');
      expect(within(strip).getByRole('button', { name: /105 sao/i }).className).toContain('text-[13px]');
    });

    it('renders YearCalendarPopover compact trigger and mobile calendar controls at >= 13px and min-h-[44px] min-w-[44px]', () => {
      render(
        <YearCalendarPopover
          targetYear={2026}
          birthYear={1990}
          compact={true}
          triggerTestId="gen6-compact-year-btn"
          onChangeTargetYear={vi.fn()}
        />,
      );

      const trigger = screen.getByTestId('gen6-compact-year-btn');
      expect(trigger.className).toContain('text-[13px]');
      expect(trigger.className).toContain('min-h-[44px]');
      expect(trigger.className).toContain('min-w-[44px]');

      fireEvent.click(trigger);
      const popover = screen.getByTestId('toolbar-year-calendar-popover');
      expect(popover).toBeTruthy();

      const prevBtn = screen.getByTestId('year-calendar-prev-cycle');
      const nextBtn = screen.getByTestId('year-calendar-next-cycle');
      const todayBtn = screen.getByTestId('year-calendar-today-btn');
      for (const ctrl of [prevBtn, nextBtn, todayBtn]) {
        expect(ctrl.className).toContain('min-h-[44px]');
        expect(ctrl.className).toContain('min-w-[44px]');
      }
      expect(todayBtn.className).toContain('text-[13px]');

      const cell2026 = screen.getByTestId('year-calendar-cell-2026');
      expect(cell2026.className).toContain('min-h-[44px]');
      expect(cell2026.className).toContain('min-w-[44px]');
      const cellTextSpans = Array.from(cell2026.querySelectorAll('span:not([aria-hidden="true"])'));
      expect(cellTextSpans).toHaveLength(2);
      expect(cellTextSpans.every((s) => s.className.includes('text-[13px]'))).toBe(true);
    });
  });

  describe('4. TrachNhatTab single custom date -> range preset anchoring & 3+2 podium preservation', () => {
    it('anchors 7 ngày, 14 ngày, and 30 ngày presets from the selected single custom date and preserves Top 5 3+2 grid', async () => {
      const fetchMock = vi.fn().mockImplementation(async (_url: string, init?: RequestInit) => {
        const body = JSON.parse((init?.body as string) || '{}') as {
          startDate?: string;
          endDate?: string;
        };
        return new Response(
          JSON.stringify(
            makeTrachNhatReport(body.startDate ?? '2026-09-10', body.endDate ?? '2026-09-16'),
          ),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      });
      globalThis.fetch = fetchMock as unknown as typeof fetch;

      render(<TrachNhatTab profile={DEMO_PRESETS[0]!.profile} />);
      await waitFor(() => {
        expect(screen.getByTestId('trach-nhat-top-section')).toBeTruthy();
      });

      // Verify Top 5 3+2 balanced grid stays intact
      const primaryRow = screen.getByTestId('trach-nhat-top-primary-row');
      const runnerUpRow = screen.getByTestId('trach-nhat-top-runnerup-row');
      expect(within(primaryRow).getAllByRole('button')).toHaveLength(3);
      expect(within(runnerUpRow).getAllByRole('button')).toHaveLength(2);

      // Case A: Single custom date 2026-09-10 -> 7 ngày preset => 2026-09-10 .. 2026-09-16
      fireEvent.click(screen.getByTestId('trach-nhat-mode-single'));
      fireEvent.change(screen.getByLabelText(/Ngày đánh giá/i), {
        target: { value: '2026-09-10' },
      });
      expect(screen.getByTestId('trach-nhat-single-display').textContent).toBe('10/09/2026');

      fireEvent.click(screen.getByTestId('trach-nhat-preset-7'));
      expect(screen.getByTestId('trach-nhat-start-display').textContent).toBe('10/09/2026');
      expect(screen.getByTestId('trach-nhat-end-display').textContent).toBe('16/09/2026');
      await waitFor(() => {
        const lastCall = fetchMock.mock.calls.at(-1) as [string, RequestInit];
        const payload = JSON.parse(lastCall[1].body as string) as {
          startDate: string;
          endDate: string;
        };
        expect(payload.startDate).toBe('2026-09-10');
        expect(payload.endDate).toBe('2026-09-16');
      });

      // Case B: Single custom date 2026-10-05 -> 14 ngày preset => 2026-10-05 .. 2026-10-18
      fireEvent.click(screen.getByTestId('trach-nhat-mode-single'));
      fireEvent.change(screen.getByLabelText(/Ngày đánh giá/i), {
        target: { value: '2026-10-05' },
      });
      fireEvent.click(screen.getByTestId('trach-nhat-preset-14'));
      expect(screen.getByTestId('trach-nhat-start-display').textContent).toBe('05/10/2026');
      expect(screen.getByTestId('trach-nhat-end-display').textContent).toBe('18/10/2026');
      await waitFor(() => {
        const lastCall = fetchMock.mock.calls.at(-1) as [string, RequestInit];
        const payload = JSON.parse(lastCall[1].body as string) as {
          startDate: string;
          endDate: string;
        };
        expect(payload.startDate).toBe('2026-10-05');
        expect(payload.endDate).toBe('2026-10-18');
      });

      // Case C: Single custom date 2026-11-01 -> 30 ngày preset => 2026-11-01 .. 2026-11-30
      fireEvent.click(screen.getByTestId('trach-nhat-mode-single'));
      fireEvent.change(screen.getByLabelText(/Ngày đánh giá/i), {
        target: { value: '2026-11-01' },
      });
      fireEvent.click(screen.getByTestId('trach-nhat-preset-30'));
      expect(screen.getByTestId('trach-nhat-start-display').textContent).toBe('01/11/2026');
      expect(screen.getByTestId('trach-nhat-end-display').textContent).toBe('30/11/2026');
      await waitFor(() => {
        const lastCall = fetchMock.mock.calls.at(-1) as [string, RequestInit];
        const payload = JSON.parse(lastCall[1].body as string) as {
          startDate: string;
          endDate: string;
        };
        expect(payload.startDate).toBe('2026-11-01');
        expect(payload.endDate).toBe('2026-11-30');
      });
    });
  });

  describe('5. ExpertOverviewTab plain Vietnamese lunar month labels', () => {
    it('renders plain Vietnamese month labels (Tháng 1 ÂL..Tháng 12 ÂL) in plain reading mode while preserving scholarly labels in expert mode', () => {
      const bundle = createMockBundle();
      const report = createExpertReport(2026);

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

      // Highlight cards in plain mode use clean "Tháng N ÂL" headings (not "· Cung Mệnh (Dần)")
      const highlightGrid = screen.getByTestId('plain-highlight-months');
      const highlightHeadings = Array.from(highlightGrid.querySelectorAll('h3'));
      expect(highlightHeadings.length).toBeGreaterThanOrEqual(2);
      for (const h3 of highlightHeadings) {
        expect(h3.textContent?.trim()).toMatch(/^Tháng \d{1,2} ÂL$/);
        expect(h3.textContent).not.toContain('Cung ');
      }

      // Expanded 12-month list in plain mode renders exact "Tháng 1 ÂL".."Tháng 12 ÂL"
      fireEvent.click(screen.getByTestId('toggle-all-months-btn'));
      const annualSection = screen.getByTestId('annual-focus-section');
      const expandedMonthHeadings = Array.from(
        annualSection.querySelectorAll('strong.text-sm'),
      ).map((el) => el.textContent?.trim());
      expect(expandedMonthHeadings).toEqual(
        Array.from({ length: 12 }, (_, idx) => `Tháng ${idx + 1} ÂL`),
      );

      // Expert mode preserves full scholarly headlineVi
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
      const expertMonthHeadings = Array.from(
        screen.getByTestId('annual-focus-section').querySelectorAll('strong.text-sm'),
      ).map((el) => el.textContent?.trim());
      expect(expertMonthHeadings[0]).toBe('Tháng 1 ÂL · Cung Mệnh (Dần)');
      expect(expertMonthHeadings[11]).toBe('Tháng 12 ÂL · Cung Mệnh (Dần)');
    });
  });

  describe('6. plainReading.css 62ch measure and unclipped focus rings on .vm-chapter-nav', () => {
    it('keeps max-width: 62ch on body prose and padding-block: 3px + scroll-padding-inline on .vm-chapter-nav & track', () => {
      const css = readFileSync(PLAIN_READING_CSS_PATH, 'utf8');

      const proseBlock = extractCssBlock(css, '.vm-plain-prose {');
      expect(proseBlock).toContain('max-width: 62ch;');

      const navBlock = extractCssBlock(css, '.vm-chapter-nav {');
      expect(navBlock).toContain('padding-block: 3px;');
      expect(navBlock).toMatch(/scroll-padding-inline:\s*[^;]+;/);

      const trackBlock = extractCssBlock(css, '.vm-chapter-nav-track {');
      expect(trackBlock).toContain('overflow-x: auto;');
      expect(trackBlock).toContain('padding-block: 3px;');
      expect(trackBlock).toMatch(/scroll-padding-inline:\s*[^;]+;/);

      expect(css).toMatch(/\.vm-chapter-jump-btn:focus-visible\s*\{[^}]*outline-offset:\s*1px;/);
    });
  });

  describe('7. ExpertQaTab deterministic local-engine framing & calm editorial hairline chrome', () => {
    it('frames instant local deterministic chart cross-checking clearly and replaces stacked bordered pill/banner chrome with calm hairlines', () => {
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

      // Subtitle frames instant deterministic local chart cross-check without cloud AI overpromising
      expect(container.textContent).toContain(
        'hệ thống đối chiếu trực tiếp cung, sao và lưu niên trên lá số của bạn để trả lời tức thì',
      );

      // Topic tabs use open underline hairlines (border-b-2, bg-transparent), NOT boxed pills
      const topicGroup = screen.getByRole('group', { name: 'Chọn chủ đề hỏi chuyên gia' });
      expect(topicGroup.className).toContain('border-b');
      const topicButtons = within(topicGroup).getAllByRole('button');
      expect(topicButtons.length).toBeGreaterThanOrEqual(2);
      for (const btn of topicButtons) {
        expect(btn.className).toContain('border-b-2');
        expect(btn.className).toContain('bg-transparent');
        expect(btn.className).toContain('min-h-[44px]');
        expect(btn.className).not.toContain('rounded-lg');
      }

      // Topic hint uses full-width quiet left-rule hairline instead of boxed recessed banner (Gen-8 Target 4: no narrow max-w-*)
      const hint = screen.getByTestId('expert-qa-topic-hint');
      expect(hint.className).toContain('border-l-2');
      expect(hint.className).toContain('w-full');
      expect(hint.className).not.toMatch(/\bmax-w-/);
      expect(hint.className).not.toContain('bg-[var(--bg-recessed)]');

      // Suggested question button uses open hairline row instead of boxed card pill
      const suggestionBtn = screen.getByRole('button', {
        name: /Cung Quan Lộc · Bước ngoặt công việc/,
      });
      expect(suggestionBtn.className).toContain('bg-transparent');
      expect(suggestionBtn.className).toContain('min-h-[44px]');
      expect(suggestionBtn.className).not.toContain('rounded-lg');

      // Expanding optional AI details shows honest offline-friendly local-engine status note with hairline rule
      const aiSummary = screen.getByText('Mở rộng cùng AI Thầy Số').closest('summary')!;
      const aiDetails = aiSummary.closest('details') as HTMLDetailsElement;
      aiDetails.open = true;
      fireEvent(aiDetails, new Event('toggle'));
      const statusNote = screen.getByTestId('expert-qa-ai-status-note');
      expect(statusNote.textContent).toContain('bộ máy đối chiếu lá số cục bộ');
      expect(statusNote.textContent).toContain('không phụ thuộc kết nối AI đám mây');
      expect(statusNote.className).toContain('border-l-2');
      expect(statusNote.className).toContain('max-w-[62ch]');
    });
  });
});
