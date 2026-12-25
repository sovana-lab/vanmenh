/** @vitest-environment jsdom */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { ExpertOverviewTab } from '../src/components/expert/ExpertOverviewTab';
import { CenterThienBan } from '../src/components/palace-editorial/CenterThienBan';
import { PalaceSightlineOverlay } from '../src/components/palace-editorial/PalaceSightlineOverlay';
import { computeSightlineData } from '../src/components/palace-editorial/palaceGeometry';
import { PlainReadingView } from '../src/components/plain-reading/PlainReadingView';
import { createBlankBirthProfile, type BirthProfileState } from '../src/lib/urlState';
import type { WebExpertReportViewModel } from '../src/types/viewModels';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const APP_CSS_PATH = resolve(__dirname, '../src/styles/app.css');
const PLAIN_READING_CSS_PATH = resolve(__dirname, '../src/components/plain-reading/plainReading.css');
const STUDIO_SHELL_PATH = resolve(__dirname, '../src/components/studio/StudioShell.tsx');
const LANDING_SHELL_PATH = resolve(__dirname, '../src/east/EastLandingShell.tsx');

const BASE_PROFILE: BirthProfileState = {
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

function extractBlock(css: string, anchor: string): string {
  const start = css.indexOf(anchor);
  if (start < 0) return '';
  const openBrace = css.indexOf('{', start);
  if (openBrace < 0) return '';
  let depth = 0;
  for (let i = openBrace; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    else if (css[i] === '}') {
      depth -= 1;
      if (depth === 0) return css.slice(openBrace + 1, i);
    }
  }
  return '';
}

function readCssToken(block: string, name: string): string | null {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = block.match(new RegExp(`${escaped}:\\s*([^;]+);`));
  return match ? match[1]!.trim() : null;
}

function parsePxFontSize(value: string): number | null {
  const pxMatch = value.match(/(\d+(?:\.\d+)?)px/);
  if (pxMatch) return Number(pxMatch[1]);
  const remMatch = value.match(/(\d+(?:\.\d+)?)rem/);
  if (remMatch) return Number(remMatch[1]) * 16;
  return null;
}

function createAnnualReport(targetYear: number): WebExpertReportViewModel {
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
        plainReasonVi: 'Cần rõ ràng giới hạn khi hợp tác hoặc đứng tên giúp người khác.',
        remedyVi: 'Giữ thỏa thuận bằng văn bản và phân định trách nhiệm rành mạch.',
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
      yearCanChiVi: targetYear === 2028 ? 'Mậu Thân' : 'Bính Ngọ',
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
      expertSummaryVi: `Lưu Niên nhập cung Quan Lộc (Dậu).`,
    },
    chapters: [],
    daiHanRoadmap: [],
    qaPresets: { topics: [], suggestedQuestions: [] },
  };
}

describe('Gen-4 Visual 48+ Micro-Polish Verification Suite', () => {
  const appCss = readFileSync(APP_CSS_PATH, 'utf8');
  const plainReadingCss = readFileSync(PLAIN_READING_CSS_PATH, 'utf8');

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  describe('Deliverable 1: 2px Scroll-Progress Hairline on sticky .vm-chapter-nav', () => {
    it('renders reading-scroll-progress inside .vm-chapter-nav, stays 0% at Hero (scrollY<=40), advances >=14% in Chapter 1, reaches 100% at bottom, and keeps 01..06 buttons hash-free', () => {
      let scrollYValue = 0;
      const innerHeightValue = 1000;
      const scrollHeightValue = 2000;

      const origScrollY = Object.getOwnPropertyDescriptor(window, 'scrollY');
      const origInnerHeight = Object.getOwnPropertyDescriptor(window, 'innerHeight');
      const origScrollHeight = Object.getOwnPropertyDescriptor(
        document.documentElement,
        'scrollHeight',
      );
      const origHash = window.location.hash;

      Object.defineProperty(window, 'scrollY', {
        configurable: true,
        get: () => scrollYValue,
      });
      Object.defineProperty(window, 'innerHeight', {
        configurable: true,
        get: () => innerHeightValue,
      });
      Object.defineProperty(document.documentElement, 'scrollHeight', {
        configurable: true,
        get: () => scrollHeightValue,
      });

      const rafQueue = new Map<number, FrameRequestCallback>();
      let nextRafId = 1;
      vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb: FrameRequestCallback) => {
        const id = nextRafId++;
        rafQueue.set(id, cb);
        return id;
      });
      vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id: number) => {
        rafQueue.delete(id);
      });
      const flushRaf = () => {
        const entries = Array.from(rafQueue.entries());
        rafQueue.clear();
        for (const [, cb] of entries) {
          cb(16);
        }
      };

      try {
        render(
          <PlainReadingView
            profile={BASE_PROFILE}
            bundle={createMockBundle('saigon-1968')}
            isInvariantBundle={false}
            feedbackChartContext={null}
            onOpenBoard={vi.fn()}
            onOpenBaziLiuyao={vi.fn()}
            onOpenRectification={vi.fn()}
          />,
        );
        fireEvent.click(screen.getByTestId('reading-view-mode-toggle').querySelectorAll('button')[1]!);

        const nav = screen.getByTestId('plain-chapter-nav');
        const progress = screen.getByTestId('reading-scroll-progress');

        // Anchored directly inside sticky .vm-chapter-nav
        expect(nav.className).toContain('vm-chapter-nav');
        expect(nav.contains(progress)).toBe(true);
        expect(progress.getAttribute('aria-hidden')).toBe('true');

        // ScrollY = 0 -> 0% width, opacity 0 (Hero pristine)
        expect(progress.style.width).toBe('0%');
        expect(progress.style.opacity).toBe('0');

        // ScrollY = 40 -> still <= 40 threshold -> 0% width, opacity 0
        scrollYValue = 40;
        fireEvent(window, new Event('scroll'));
        flushRaf();
        expect(progress.style.width).toBe('0%');
        expect(progress.style.opacity).toBe('0');

        // Scrolled into Chapter 1 (scrollY = 80 -> raw 8%, clamped to visible >= 14%)
        scrollYValue = 80;
        fireEvent(window, new Event('scroll'));
        flushRaf();
        const ch1Width = Number.parseFloat(progress.style.width);
        expect(ch1Width).toBeGreaterThanOrEqual(14);
        expect(ch1Width).toBeLessThan(100);
        expect(progress.style.opacity).toBe('1');

        // Scrolled partway down (scrollY = 600 -> 60%)
        scrollYValue = 600;
        fireEvent(window, new Event('scroll'));
        flushRaf();
        expect(progress.style.width).toBe('60%');
        expect(progress.style.opacity).toBe('1');

        // Scrolled to bottom (scrollY = 1000 -> 100%)
        scrollYValue = 1000;
        fireEvent(window, new Event('scroll'));
        flushRaf();
        expect(progress.style.width).toBe('100%');
        expect(progress.style.opacity).toBe('1');

        // 01..06 chapter controls stay <button type="button"> with zero window.location.hash mutation
        const chapterButtons = within(nav).getAllByRole('button');
        expect(chapterButtons).toHaveLength(6);
        for (const btn of chapterButtons) {
          expect(btn.getAttribute('type')).toBe('button');
        }
        expect(nav.querySelectorAll('a[href^="#"]')).toHaveLength(0);

        const ch1Target = document.getElementById('chapter-tong-quan');
        if (ch1Target) {
          ch1Target.scrollIntoView = vi.fn();
        }
        fireEvent.click(chapterButtons[0]!);
        expect(window.location.hash).toBe(origHash);
      } finally {
        if (origScrollY) Object.defineProperty(window, 'scrollY', origScrollY);
        if (origInnerHeight) Object.defineProperty(window, 'innerHeight', origInnerHeight);
        if (origScrollHeight) {
          Object.defineProperty(document.documentElement, 'scrollHeight', origScrollHeight);
        }
      }
    });

    it('enforces exact Gen-4 light/dark hairline gradients, dark glow, absolute bottom:-1px geometry, and zero animation-timeline: scroll() in plainReading.css', () => {
      expect(plainReadingCss).not.toContain('animation-timeline');

      const navBlock = extractBlock(plainReadingCss, '.vm-chapter-nav {');
      expect(navBlock).toContain('position: sticky');
      expect(navBlock).toContain('overflow: visible');

      const barBlock = extractBlock(plainReadingCss, '.vm-reading-progress-bar {');
      expect(barBlock).toContain('position: absolute');
      expect(barBlock).toContain('bottom: -1px');
      expect(barBlock).toContain('left: 0');
      expect(barBlock).toContain('height: 2px');
      expect(barBlock).toContain('z-index: 2');
      expect(barBlock).toContain('pointer-events: none');
      expect(barBlock).toContain(
        'linear-gradient(90deg, #9B2C20 0%, #C2410C 60%, #B4782C 100%)',
      );

      const darkBarBlock = extractBlock(
        plainReadingCss,
        ':root[data-theme="son-mai"] .vm-reading-progress-bar,',
      );
      expect(plainReadingCss).toContain('[data-theme="son-mai"] .vm-reading-progress-bar');
      expect(plainReadingCss).toContain('[data-theme="dark"] .vm-reading-progress-bar');
      expect(plainReadingCss).toContain('.dark .vm-reading-progress-bar');
      expect(darkBarBlock).toContain('linear-gradient(90deg, #E5735E 0%, #F0A875 100%)');
      expect(darkBarBlock).toContain('box-shadow: 0 0 6px rgba(240, 168, 117, 0.45)');
    });
  });

  describe('Deliverable 2: Dark-Mode Astrolabe Sightline Luminance & Vertex Anchors', () => {
    it('defines exact dark-mode sightline tokens for both son-mai and [data-theme="dark"]/.dark while preserving calm Hoàng Giấy light mode', () => {
      const sonMaiBlock = extractBlock(appCss, ':root[data-theme="son-mai"],');
      const darkAliasBlock = extractBlock(appCss, ':root[data-theme="dark"],');
      const lightBlock = extractBlock(appCss, '[data-theme="hoang-giay"],');

      for (const block of [sonMaiBlock, darkAliasBlock]) {
        expect(readCssToken(block, '--sightline-tamhop-stroke')).toBe('#E5735E');
        expect(readCssToken(block, '--sightline-tamhop-opacity')).toBe('0.62');
        expect(readCssToken(block, '--sightline-tamhop-phi-opacity')).toBe('0.24');
        expect(readCssToken(block, '--sightline-xung-stroke')).toBe('#F0A875');
        expect(readCssToken(block, '--sightline-xung-opacity')).toBe('0.78');
        expect(readCssToken(block, '--sightline-anchor-fill')).toBe('#F0A875');
        expect(readCssToken(block, '--sightline-anchor-halo-stroke')).toBe('#171412');
        expect(readCssToken(block, '--sightline-anchor-halo')).toContain('#171412');
      }

      // Light mode remains crisp & calm
      expect(readCssToken(lightBlock, '--sightline-tamhop-stroke')).toBe('var(--vermilion-anchor)');
      expect(readCssToken(lightBlock, '--sightline-tamhop-opacity')).toBe('0.48');
      expect(readCssToken(lightBlock, '--sightline-xung-stroke')).toBe('var(--jade-ink)');
      expect(readCssToken(lightBlock, '--sightline-xung-opacity')).toBe('0.66');
    });

    it('renders SVG sightlines with strokeWidth 1.6 (Tam Hợp) / 1.5 & dash 5 4 (Xung Chiếu), vertex radius 3.6, and Phi Tinh dimming to 0.24 token', () => {
      const sightlineData = computeSightlineData(2);

      const { container, rerender } = render(
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <PalaceSightlineOverlay
              activeBranch={2}
              isPhiTinh={false}
              shouldReduceMotion={true}
              sightlineData={sightlineData}
              phiArrowPaths={[]}
              gridSize={{ w: 400, h: 400 }}
            />
          </MotionConfig>
        </LazyMotion>,
      );

      const svg = container.querySelector('[data-testid="laso-sightlines"]')!;
      const th1 = svg.querySelector<SVGPathElement>('[data-sightline="tam-hop-1"]')!;
      const th2 = svg.querySelector<SVGPathElement>('[data-sightline="tam-hop-2"]')!;
      const xc = svg.querySelector<SVGPathElement>('[data-sightline="xung-chieu"]')!;

      expect(th1.getAttribute('stroke')).toBe('var(--sightline-tamhop-stroke)');
      expect(th1.getAttribute('stroke-width')).toBe('1.6');
      expect(th2.getAttribute('stroke-width')).toBe('1.6');
      expect(th1.style.strokeOpacity).toBe('var(--sightline-tamhop-opacity)');

      expect(xc.getAttribute('stroke')).toBe('var(--sightline-xung-stroke)');
      expect(xc.getAttribute('stroke-width')).toBe('1.5');
      expect(xc.getAttribute('stroke-dasharray')).toBe('5 4');
      expect(xc.style.strokeOpacity).toBe('var(--sightline-xung-opacity)');

      const anchors = Array.from(container.querySelectorAll<HTMLElement>('.laso-vertex-anchor'));
      expect(anchors).toHaveLength(5);
      for (const dot of anchors) {
        expect(dot.getAttribute('data-anchor-radius')).toBe('3.6');
        expect(dot.style.width).toBe('7.2px');
        expect(dot.style.height).toBe('7.2px');
        expect(dot.style.background).toContain('var(--sightline-anchor-fill');
        expect(dot.style.boxShadow).toBe('var(--sightline-anchor-halo)');
      }

      // Phi Tinh mode uses dedicated phi-opacity tokens (0.24 for Tam Hợp in dark mode)
      rerender(
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <PalaceSightlineOverlay
              activeBranch={2}
              isPhiTinh={true}
              shouldReduceMotion={true}
              sightlineData={sightlineData}
              phiArrowPaths={[]}
              gridSize={{ w: 400, h: 400 }}
            />
          </MotionConfig>
        </LazyMotion>,
      );

      expect(svg.getAttribute('data-phi-tinh')).toBe('true');
      expect(
        svg.querySelector<SVGPathElement>('[data-sightline="tam-hop-1"]')?.style.strokeOpacity,
      ).toBe('var(--sightline-tamhop-phi-opacity)');
      expect(
        svg.querySelector<SVGPathElement>('[data-sightline="xung-chieu"]')?.style.strokeOpacity,
      ).toBe('var(--sightline-xung-phi-opacity)');
    });
  });

  describe('Deliverable 3: Mobile 12-Palace Legend Card & Thiên Bàn Floor Readability', () => {
    it('places Ngũ Hành and 10 Đại Vận on the SAME top row (flex justify-between) with >=44px toggle target and 5 chips on compact row 2', () => {
      const bundle = createMockBundle('saigon-1968');

      render(
        <LazyMotion features={domAnimation} strict>
          <MotionConfig reducedMotion="always">
            <PalaceEditorialSheet
              profileName="Mobile Legend Gen-4"
              gender="male"
              sheet={bundle.activeSheet}
              temporal={bundle.temporal}
              readingDocument={bundle.readingDocument}
              activeSilo="nam-phai"
              targetYear={2026}
              studioMode={true}
            />
          </MotionConfig>
        </LazyMotion>,
      );

      const legend = screen.getByTestId('ngu-hanh-legend');
      expect(legend.className).toContain('flex-col');
      expect(legend.className).toContain('sm:flex-row');

      const headerRow = within(legend).getByTestId('ngu-hanh-legend-header');
      expect(headerRow.className).toContain('flex');
      expect(headerRow.className).toContain('justify-between');
      expect(headerRow.className).toContain('items-center');

      // Both Ngũ Hành label and 10 Đại Vận button live inside the SAME top row container
      const label = within(headerRow).getByText(/Ngũ Hành/i);
      const daiVanToggle = within(headerRow).getByTestId('daivan-footer-toggle');
      expect(label).toBeTruthy();
      expect(daiVanToggle.textContent).toContain('10 Đại Vận');
      expect(daiVanToggle.className).toContain('min-h-[44px]');
      expect(daiVanToggle.className).toContain('min-w-[44px]');

      // Row 2 holds the 5 element chips in a single non-wrapping compact row on mobile
      const chipsRow = within(legend).getByTestId('ngu-hanh-legend-chips');
      expect(chipsRow.className).toContain('flex-nowrap');
      expect(headerRow.contains(chipsRow)).toBe(false);

      const chips = chipsRow.querySelectorAll('.vm-ngu-hanh-chip');
      expect(chips).toHaveLength(5);
      expect(Array.from(chips).map((el) => el.textContent?.trim())).toEqual([
        'Kim',
        'Mộc',
        'Thủy',
        'Hỏa',
        'Thổ',
      ]);

      // CSS mobile media query confirms 2-row column layout with flex justify-between header & nowrap chips
      const mobileLegendMedia = extractBlock(appCss, '@media (max-width: 639px) {');
      expect(mobileLegendMedia).toContain('.vm-ngu-hanh-legend');
      expect(mobileLegendMedia).toContain('flex-direction: column');
      expect(mobileLegendMedia).toContain('.vm-ngu-hanh-legend-header');
      expect(mobileLegendMedia).toContain('justify-content: space-between');
      expect(mobileLegendMedia).toContain('.vm-ngu-hanh-items');
      expect(mobileLegendMedia).toContain('flex-wrap: nowrap');
    });

    it('keeps mobile Thiên Bàn identity text >= 9px in both CenterThienBan markup and app.css', () => {
      const bundle = createMockBundle('saigon-1968');

      const { container } = render(
        <CenterThienBan
          profileName="Trần Minh Quân"
          gender="male"
          sheet={bundle.activeSheet}
          temporal={bundle.temporal}
          effectiveSilo="nam-phai"
          isPhiTinh={false}
          showScholarlyXRay={false}
          effectiveTargetYear={2026}
          focusedPalace={bundle.activeSheet.palacesByBranch[2]!}
          focusedLocKyFlows={[]}
        />,
      );

      const mobileSummary = container.querySelector<HTMLElement>('.laso-center-mobile-summary')!;
      expect(mobileSummary).toBeTruthy();

      const textEls = mobileSummary.querySelectorAll<HTMLElement>('span, strong, div');
      expect(textEls.length).toBeGreaterThan(0);
      for (const el of textEls) {
        if (el.style.fontSize) {
          const px = parsePxFontSize(el.style.fontSize);
          if (px !== null) {
            expect(px).toBeGreaterThanOrEqual(9);
          }
        }
        const twSizeMatch = el.className.match(/text-\[(\d+(?:\.\d+)?)px\]/);
        if (twSizeMatch) {
          expect(Number(twSizeMatch[1])).toBeGreaterThanOrEqual(9);
        }
      }

      // Check CSS mobile summary font sizes are all >= 9px
      const mobileSummaryRules = appCss.match(
        /\.laso-grid\.is-mobile-overview:not\(\.is-mobile-autofit\)\s+\.laso-center-mobile-[^{]+\{[^}]+\}/g,
      );
      expect(mobileSummaryRules && mobileSummaryRules.length).toBeGreaterThan(0);
      for (const rule of mobileSummaryRules ?? []) {
        const fsMatch = rule.match(/font-size:\s*([^;!]+)/);
        if (fsMatch) {
          const px = parsePxFontSize(fsMatch[1]!.trim());
          expect(px).not.toBeNull();
          expect(px!).toBeGreaterThanOrEqual(9);
        }
      }

      // Check auto-fit pre-scale Thiên Bàn identity sizes stay >= 9px at 390px (~0.485x scale -> >= 18.5px)
      expect(appCss).toMatch(/\.laso-grid\.is-mobile-autofit\s+\.laso-center-title[\s\S]*?font-size:\s*22px/);
      expect(appCss).toMatch(/\.laso-grid\.is-mobile-autofit\s+\.laso-center-desktop-wrap\s+\.laso-center-subtitle[\s\S]*?font-size:\s*18\.5px/);
    });
  });

  describe('Deliverable 4: Annual Timeline Header De-duplication & Guardrails', () => {
    it('does NOT duplicate "12 Lưu Nguyệt năm {year}" across top-right annual-editorial-meta and mid-page hairline in expert or plain mode', () => {
      const bundle = createMockBundle();

      for (const { mode, year, expectedMeta } of [
        { mode: 'expert' as const, year: 2028, expectedMeta: 'Mậu Thân · 23 tuổi Âm' },
        { mode: 'plain' as const, year: 2026, expectedMeta: 'Bính Ngọ · 21 tuổi Âm' },
      ]) {
        cleanup();
        render(
          <ExpertOverviewTab
            bundle={bundle}
            report={createAnnualReport(year)}
            readingMode={mode}
            onInspectPalace={vi.fn()}
            onGoToHandbook={vi.fn()}
            onGoToQa={vi.fn()}
            onGoToRectification={vi.fn()}
            onChangeTargetYear={vi.fn()}
          />,
        );

        const annualSection = screen.getByTestId('annual-focus-section');
        const editorialMeta = screen.getByTestId('annual-editorial-meta');
        const toggleHeader = screen.getByTestId('annual-months-toggle-header');

        // Top-right header meta shows Can Chi + lunar age, never repeats 12 Lưu Nguyệt năm
        expect(editorialMeta.textContent).toContain(expectedMeta);
        expect(editorialMeta.textContent).not.toMatch(/12 lưu nguyệt năm/i);

        // Mid-page hairline renders the single authoritative 12 Lưu Nguyệt năm {year} anchor
        expect(toggleHeader.textContent).toContain(`12 Lưu Nguyệt năm ${year}`);
        expect(toggleHeader.querySelector('span')?.className).toContain('uppercase');

        // Strictly ONE occurrence in the entire annual section
        const occurrences =
          annualSection.textContent?.match(new RegExp(`12 lưu nguyệt năm ${year}`, 'gi')) ?? [];
        expect(occurrences).toHaveLength(1);
      }
    });

    it('preserves SacredAudioPopover in both Studio and Landing headers', () => {
      const studioSrc = readFileSync(STUDIO_SHELL_PATH, 'utf8');
      const landingSrc = readFileSync(LANDING_SHELL_PATH, 'utf8');
      expect(studioSrc).toContain('<SacredAudioPopover');
      expect(landingSrc).toContain('<SacredAudioPopover');
    });
  });
});
