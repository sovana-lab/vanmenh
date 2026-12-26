import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { domAnimation, LazyMotion, MotionConfig } from 'motion/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { MobilePalaceDeck } from '../src/components/MobilePalaceDeck';
import { MonthlyTransitTimeline } from '../src/components/MonthlyTransitTimeline';
import { PalaceEditorialSheet } from '../src/components/PalaceEditorialSheet';
import { SelectedPalaceDrawer } from '../src/components/SelectedPalaceDrawer';
import { Step1Calibration } from '../src/components/Step1Calibration';
import { DEMO_PRESETS, parsePrimaryTabAndSubView } from '../src/lib/urlState';
import {
  getSolarTermNote,
  getVietnameseLunarFestivalNote,
  getVnCnCalendarDivergenceNote,
} from '../src/lib/vietnameseCalendarNotes';
import { createMockBundle, createMockTemporal } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function stubDefaultAppGlobals(mockBundle = createMockBundle('saigon-1968')) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );

  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/thien-thoi') {
        return new Response(JSON.stringify({ solarDate: '2026-12-07', shichenBranch: 5 }), { status: 200 });
      }
      if (url === '/api/chart/bundle') {
        return new Response(JSON.stringify(mockBundle), { status: 200 });
      }
      if (url === '/api/rectification/init') {
        return new Response(
          JSON.stringify({
            status: 'IN_PROGRESS',
            entropyBits: 3.58,
            initialEntropyBits: 3.58,
            askedCount: 0,
            maxQuestions: 7,
            topBranchIndex: 0,
            topProbabilityPct: 10,
            top1ToTop2Ratio: 1,
            posteriors: [],
            nextQuestion: {
              id: 'Q1',
              promptVi: 'Câu hỏi khảo giờ mẫu?',
              options: [{ id: 'A', labelVi: 'Phương án A' }],
            },
            answeredHistory: [],
            invariantSummaryVi: null,
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 200 });
    }),
  );
}

describe('Vận Mệnh v3 Mobile-First UX, School Purity, Ngũ Hành & Vietnamese Calendar Tooltips', () => {
  // Preload lazy Studio chunks used by /?tab=chon-ngay so no React.lazy Suspense promise
  // settles during Vitest worker teardown (prevents EnvironmentTeardownError on onUserConsoleLog).
  beforeAll(async () => {
    await Promise.all([
      import('../src/components/TrachNhatTab'),
      import('../src/components/PrintFullDossier'),
      import('../src/components/FeedbackWidget'),
    ]);
  });

  afterEach(async () => {
    cleanup();
    await act(async () => {
      await new Promise((resolveTimer) => setTimeout(resolveTimer, 0));
    });
    window.history.replaceState(null, '', '/');
    window.localStorage.clear();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('resolves live URL deep links (?tab=..., #realm=..., step=2) cleanly into 3-tab structure', () => {
    expect(parsePrimaryTabAndSubView('?tab=chon-ngay')).toEqual({
      primaryTab: 'cong-cu',
      toolSubTab: 'chon-ngay',
    });
    expect(parsePrimaryTabAndSubView('?tab=chuyen-gia')).toEqual({
      primaryTab: 'tong-quan',
      overviewSubView: 'chuyen-gia',
    });
    expect(parsePrimaryTabAndSubView('?tab=la-so')).toEqual({
      primaryTab: 'la-so',
    });
    expect(parsePrimaryTabAndSubView('?tab=hoi-chuyen-gia')).toEqual({
      primaryTab: 'cong-cu',
      toolSubTab: 'hoi-chuyen-gia',
    });
    expect(parsePrimaryTabAndSubView('', '#realm=khao-gio')).toEqual({
      primaryTab: 'cong-cu',
      toolSubTab: 'khao-gio',
    });
    expect(parsePrimaryTabAndSubView('?tab=bat-tu')).toEqual({
      primaryTab: 'cong-cu',
      toolSubTab: 'bazi-liuyao',
    });
    expect(parsePrimaryTabAndSubView('?tab=hop-ban')).toEqual({
      primaryTab: 'cong-cu',
      toolSubTab: 'hop-ban',
    });
    expect(parsePrimaryTabAndSubView('?step=2')).toEqual({
      primaryTab: 'cong-cu',
      toolSubTab: 'khao-gio',
    });
  });

  it('renders Studio v5 4-tab mobile bottom nav (Luận giải, 12 Cung, Công cụ, Hồ sơ), honors ?tab=bat-tu deep link, and exposes 44px footer feedback link', async () => {
    stubDefaultAppGlobals();
    window.history.replaceState(null, '', '/?tab=bat-tu');
    render(<App />);

    const mobileTabs = await waitFor(() => {
      const nav = document.querySelector('[data-testid="studio-mobile-nav"][role="tablist"]');
      expect(nav).not.toBeNull();
      return Array.from(nav!.querySelectorAll('[role="tab"]'));
    });

    expect(mobileTabs).toHaveLength(4);
    expect(mobileTabs.map((t) => t.textContent?.trim())).toEqual([
      'Luận giải',
      '12 Cung',
      'Công cụ',
      'Hồ sơ',
    ]);
    expect(mobileTabs[2]!.getAttribute('aria-selected')).toBe('true');

    expect(new URLSearchParams(location.hash.slice(1)).get('view')).toBe('bat-tu');

    // Footer feedback button opens in-app feedback modal (no external GitHub redirect)
    const feedbackBtn = screen.getByTestId('footer-feedback-link') as HTMLButtonElement;
    expect(feedbackBtn.textContent).toContain('Góp ý / Báo lỗi');
    expect(feedbackBtn.style.minHeight).toBe('44px');
    fireEvent.click(feedbackBtn);
    await waitFor(() => {
      expect(screen.getByTestId('feedback-modal')).toBeTruthy();
    });
  });

  it('keeps pure Nam Phái default free of ĐV.*/LN.*/Tự Hóa/Lai Nhân clutter until opted in via Tùy chỉnh ▾', () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = createMockBundle('saigon-1968');
    // Inject Phi Tinh fields onto mock sheet to verify Nam Phái strictly suppresses them
    const sheetWithMixedFields = {
      ...bundle.activeSheet,
      laiNhanCung: {
        stemIndex: 2,
        stemVi: 'Bính',
        primaryBranchIndex: 8,
        primaryBranchVi: 'Thân',
        primaryPalaceName: 'Thiên Di',
        allMatchingBranches: [8],
      },
      daiHanSihua: {
        sourceKind: 'DAI_HAN' as const,
        palaceBranchIndex: 8,
        palaceBranchVi: 'Thân',
        palaceName: 'Thiên Di',
        stemIndex: 6,
        stemVi: 'Canh',
        startAge: 55,
        endAge: 64,
        transforms: [
          { transform: 'Hóa Lộc' as const, starName: 'Thái Dương', branchIndex: 8, branchVi: 'Thân', palaceName: 'Thiên Di' },
        ],
      },
      palacesByBranch: bundle.activeSheet.palacesByBranch.map((p) =>
        p.branchIndex === 2
          ? {
              ...p,
              selfTransforms: [
                {
                  transform: 'Hóa Lộc' as const,
                  starName: 'Tử Vi',
                  kind: 'TU_HOA_BAN_CUNG' as const,
                  targetBranchIndex: 2,
                  targetBranchVi: 'Dần',
                  targetPalaceName: 'Mệnh',
                },
              ],
              tuHoaClass: 'LY_TAM' as const,
            }
          : p,
      ),
    };

    const { container } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceEditorialSheet
            profileName={profile.fullName}
            gender={profile.gender}
            sheet={sheetWithMixedFields}
            temporal={bundle.temporal}
            activeSilo="nam-phai"
            targetYear={2026}
            onEditProfile={() => {}}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    // Default mobile board mode is auto-fit 4×4 grid, with Thẻ Cung vertical card deck toggle ready
    const grid = container.querySelector('.laso-grid')!;
    expect(container.querySelector('.vm-mobile-deck-hidden')).not.toBeNull();
    expect(container.querySelector('.vm-hide-grid')).toBeNull();
    expect(container.querySelector('[data-testid="laso-sightlines"]')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Thẻ Cung' }));
    expect(container.querySelector('.vm-mobile-deck-visible')).not.toBeNull();
    expect(container.querySelector('.vm-hide-grid')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Lưới 4×4' }));
    expect(container.querySelector('.vm-mobile-deck-hidden')).not.toBeNull();

    // Pure Nam Phái default: zero ĐV.*, L.*, LN.*, Tự Lộc, or Lai Nhân clutter
    const gridText = grid.textContent ?? '';
    expect(gridText).not.toContain('ĐV.Lộc');
    expect(gridText).not.toContain('ĐV.Mệnh');
    expect(gridText).not.toContain('L.Lộc');
    expect(gridText).not.toContain('LN.Mệnh');
    expect(gridText).not.toContain('Tự Lộc');
    expect(gridText).not.toContain('Lai Nhân');
    // Natal Tứ Hóa still rendered
    expect(gridText).toContain('Khoa');
    expect(gridText).toContain('Kỵ');

    // Open Tùy chỉnh ▾ and opt into ĐV.Mệnh, ĐV.Tứ Hóa, and LN.Tứ Hóa
    fireEvent.click(screen.getByTestId('chart-customize-trigger'));
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Hiện ĐV\.Mệnh/i }));
    fireEvent.click(screen.getByRole('button', { name: /Hiện ĐV\.Tứ Hóa/i }));
    fireEvent.click(screen.getByRole('button', { name: /Hiện LN\.Tứ Hóa/i }));
    fireEvent.click(screen.getByRole('button', { name: /Đóng bảng tùy chỉnh/i }));

    const optedInText = container.querySelector('.laso-grid')!.textContent ?? '';
    expect(optedInText).toContain('ĐV.Mệnh');
    expect(optedInText).toContain('ĐV.Lộc');
    expect(optedInText).toContain('L.Lộc');
    expect(optedInText).toContain('LN.Mệnh');
    // Nam Phái still NEVER leaks Bắc Phái Tự Hóa or Lai Nhân
    expect(optedInText).not.toContain('Tự Lộc');
    expect(optedInText).not.toContain('Lai Nhân');
  });

  it('isolates Bắc Phái Phi Tinh mode: hides Nam Phái auxiliary clutter and surfaces Lai Nhân, Tự Hóa, and Tả/Hữu/Xương/Khúc', () => {
    const bundle = createMockBundle('saigon-1968');
    const phiSheet = {
      ...bundle.activeSheet,
      silo: 'bac-phai-phi-tinh' as const,
      siloLabelVi: 'Tử Vi Bắc Phái Phi Tinh',
      laiNhanCung: {
        stemIndex: 2,
        stemVi: 'Bính',
        primaryBranchIndex: 8,
        primaryBranchVi: 'Thân',
        primaryPalaceName: 'Thiên Di',
        allMatchingBranches: [8],
      },
      palacesByBranch: bundle.activeSheet.palacesByBranch.map((p) => {
        if (p.branchIndex === 2) {
          return {
            ...p,
            minorStars: [
              ...p.minorStars,
              { name: 'Tả Phụ', isMajor: false, elementVi: 'Thổ' as const, brightness: 'Đắc', sihuaTransform: null },
              { name: 'Văn Khúc', isMajor: false, elementVi: 'Thủy' as const, brightness: 'Đắc', sihuaTransform: null },
              { name: 'Đào Hoa', isMajor: false, elementVi: 'Mộc' as const, brightness: null, sihuaTransform: null },
              { name: 'Thanh Long', isMajor: false, elementVi: 'Thủy' as const, brightness: null, sihuaTransform: null },
            ],
            selfTransforms: [
              {
                transform: 'Hóa Lộc' as const,
                starName: 'Tử Vi',
                kind: 'TU_HOA_BAN_CUNG' as const,
                targetBranchIndex: 2,
                targetBranchVi: 'Dần',
                targetPalaceName: 'Mệnh',
              },
            ],
            oppositeOutwardTransforms: [
              {
                transform: 'Hóa Kỵ' as const,
                starName: 'Thái Dương',
                kind: 'HOA_XUAT_DOI_CUNG' as const,
                targetBranchIndex: 8,
                targetBranchVi: 'Thân',
                targetPalaceName: 'Thiên Di',
              },
            ],
            incomingPhiTinh: [
              {
                fromBranchIndex: 6,
                fromBranchVi: 'Ngọ',
                fromStemIndex: 4,
                fromStemVi: 'Mậu',
                fromPalaceName: 'Quan Lộc',
                transform: 'Hóa Lộc' as const,
                starName: 'Tham Lang',
                relation: 'NHAP_CUNG' as const,
              },
              {
                fromBranchIndex: 10,
                fromBranchVi: 'Tuất',
                fromStemIndex: 8,
                fromStemVi: 'Nhâm',
                fromPalaceName: 'Tài Bạch',
                transform: 'Hóa Kỵ' as const,
                starName: 'Vũ Khúc',
                relation: 'XUNG_CHIEU' as const,
              },
            ],
            tuHoaClass: 'LY_TAM' as const,
          };
        }
        return p;
      }),
    };

    const { container } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceEditorialSheet
            profileName="Khảo Bắc Phái"
            gender="male"
            sheet={phiSheet}
            temporal={bundle.temporal}
            activeSilo="bac-phai-phi-tinh"
            targetYear={2026}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const gridText = container.querySelector('.laso-grid')!.textContent ?? '';
    expect(gridText).toContain('Lai Nhân Cung');
    expect(gridText).toContain('Tự Lộc ↑');
    expect(gridText).toContain('Ly Tâm ↑');
    expect(gridText).toContain('Tả Phụ');
    expect(gridText).toContain('Văn Khúc');
    expect(gridText).toContain('Văn Xương');
    // Nam Phái auxiliary clutter MUST be hidden in pure Phi Tinh mode
    expect(gridText).not.toContain('Thái Tuế');
    expect(gridText).not.toContain('Tràng Sinh');
    expect(gridText).not.toContain('Đế Vượng');
    expect(gridText).not.toContain('Đào Hoa');
    expect(gridText).not.toContain('Thanh Long');
    expect(gridText).not.toContain('Kình Dương');

    // Directional Phi Tinh arrows SVG renders in bac-phai-phi-tinh
    const phiSvg = container.querySelector('[data-testid="laso-phi-tinh-arrows"]');
    expect(phiSvg).not.toBeNull();
    expect(phiSvg!.querySelector('#vm-phi-arrow-loc')).not.toBeNull();
    expect(phiSvg!.querySelector('#vm-phi-arrow-ky')).not.toBeNull();
    expect(phiSvg!.querySelectorAll('g path').length).toBeGreaterThanOrEqual(2);
  });

  it('applies high-contrast Ngũ Hành classes to major, borrowed Vô Chính Diệu, and minor stars, renders legend, and keeps center z-index unbroken', () => {
    const bundle = createMockBundle('saigon-1968');
    const { container } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceEditorialSheet
            profileName="Ngũ Hành Test"
            gender="male"
            sheet={bundle.activeSheet}
            temporal={bundle.temporal}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    // Legend present with all 5 Ngũ Hành chips
    const legend = screen.getByTestId('ngu-hanh-legend');
    expect(legend.textContent).toContain('Ngũ Hành:');
    for (const elem of ['Kim', 'Mộc', 'Thủy', 'Hỏa', 'Thổ']) {
      expect(legend.textContent).toContain(elem);
      expect(legend.querySelector(`.elem-pill-${elem}`)).not.toBeNull();
    }

    // Major star element class
    const tuViSpan = Array.from(container.querySelectorAll('.laso-major-star-name')).find((el) =>
      el.textContent?.includes('Tử Vi'),
    );
    expect(tuViSpan?.className).toContain('elem-Thổ');

    // Vô Chính Diệu keeps clean label by default without "Mượn:" borrowed major stars clutter
    expect(container.querySelector('.laso-vcd-label')?.textContent).toContain('Vô Chính Diệu');
    expect(container.querySelector('.laso-borrowed-row')).toBeNull();

    // Minor stars (Tả Phụ -> Thổ, Kình Dương -> Kim) have elem-* classes
    const kinhDuong = Array.from(container.querySelectorAll('.laso-minor-star-item')).find((el) =>
      el.textContent?.includes('Kình Dương'),
    );
    expect(kinhDuong?.className).toContain('elem-Kim');

    // Center content sits inside .laso-center-content over SVG sightlines (Tam Phương Tứ Chính + Nhị Hợp) & true circular anchor dots
    expect(container.querySelector('.laso-center .laso-center-content')).not.toBeNull();
    expect(container.querySelectorAll('[data-testid="laso-sightlines"] path')).toHaveLength(5);
    expect(container.querySelectorAll('.laso-vertex-anchors span')).toHaveLength(5);
    expect(container.querySelector('[data-testid="laso-phi-tinh-arrows"]')).toBeNull();

    // CSS contract check in app.css (both themes + sightline z-index)
    const cssText = readFileSync(resolve(process.cwd(), 'src/styles/app.css'), 'utf8');
    expect(cssText).toContain('--elem-kim: #4F5866;');
    expect(cssText).toContain('--elem-moc: #1A663B;');
    expect(cssText).toContain('--elem-thuy: #15294A;');
    expect(cssText).toContain('--elem-hoa: #9B1E10;');
    expect(cssText).toContain('--elem-tho: #704500;');
    expect(cssText).toContain('--elem-kim: #E2E7F0;');
    expect(cssText).toContain('--elem-moc: #74E8AA;');
    expect(cssText).toMatch(/\.laso-center\s*\{[^}]*z-index:\s*auto;/);
    expect(cssText).toMatch(/\.laso-center-content\s*\{[^}]*z-index:\s*4;/);
  });

  it('renders Classical 2-Axis assessment + separated annual pulse in SelectedPalaceDrawer (zero /100) and enforces Địa Bàn terminology', () => {
    const bundle = createMockBundle('saigon-1968');
    const menhPalace = bundle.activeSheet.palacesByBranch[bundle.activeSheet.menhBranch]!;

    const { unmount } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <SelectedPalaceDrawer
            palace={menhPalace}
            sheet={bundle.activeSheet}
            readingMode="expert"
            palaceScore={{
              branchIndex: menhPalace.branchIndex,
              branchVi: menhPalace.branchVi,
              palaceName: menhPalace.palaceName,
              score: 78,
              tierVi: 'Thuận Lợi',
              annualDelta: 6,
              annualYear: 2026,
              isVoChinhDieu: false,
              effectiveMajorStars: ['Tử Vi'],
              catStars: ['Tả Phụ'],
              satStars: ['Kình Dương'],
              externalSupports: [],
              externalPressures: [],
              tuanTrietFlags: [],
              summaryVi: 'Cung Mệnh vững vàng, vận năm tăng nhẹ.',
            }}
            onSelectBranch={() => {}}
            onClose={() => {}}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const drawer = screen.getByRole('dialog');
    expect(drawer.textContent).not.toMatch(/\/100/);
    expect(drawer.textContent).toContain('Thuận Lợi');
    expect(drawer.textContent).toContain('Nội lực');
    expect(drawer.textContent).toContain('Áp lực');
    expect(drawer.textContent).toContain('Nhịp năm 2026');
    expect(drawer.textContent).toContain('Vượng khí');
    expect(drawer.textContent).toContain('Cung Mệnh vững vàng, vận năm tăng nhẹ.');
    expect(drawer.textContent).toContain('Địa Bàn');
    unmount();

    // Strict Địa Bàn vs Thiên Bàn in MonthlyTransitTimeline & MobilePalaceDeck
    const timelineDom = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <MonthlyTransitTimeline sheet={bundle.activeSheet} onSelectBranch={() => {}} />
        </MotionConfig>
      </LazyMotion>,
    );
    expect(timelineDom.container.textContent).toContain('trên Địa Bàn');
    expect(timelineDom.container.textContent).not.toContain('trên Thiên Bàn');
    timelineDom.unmount();

    const deckDom = render(
      <MobilePalaceDeck
        sheet={bundle.activeSheet}
        selectedBranch={2}
        onSelectBranch={() => {}}
        onOpenDrawer={() => {}}
      />,
    );
    expect(deckDom.container.textContent).toContain('Địa Bàn · Cung');
    expect(deckDom.container.textContent).toContain('trên Địa Bàn');
    expect(deckDom.container.textContent).not.toContain('trên Thiên Bàn');
  });

  it('provides full Vietnamese lunar festivals, all 24 Tiết Khí, Quyết định 121-CP divergence notes, and accessible Step1 tooltips', () => {
    // 1. Fixed lunar festivals + Sóc/Vọng + Tất Niên + leap month
    expect(getVietnameseLunarFestivalNote(1, 1, false)?.titleVi).toContain('Tết Nguyên Đán');
    expect(getVietnameseLunarFestivalNote(1, 2, false)?.id).toBe('tet-nguyen-dan-2');
    expect(getVietnameseLunarFestivalNote(1, 3, false)?.id).toBe('tet-nguyen-dan-3');
    expect(getVietnameseLunarFestivalNote(1, 15, false)?.titleVi).toContain('Rằm Tháng Giêng');
    expect(getVietnameseLunarFestivalNote(3, 3, false)?.titleVi).toContain('Hàn Thực');
    expect(getVietnameseLunarFestivalNote(3, 10, false)?.titleVi).toContain('Giỗ Tổ Hùng Vương');
    expect(getVietnameseLunarFestivalNote(4, 15, false)?.titleVi).toContain('Phật Đản');
    expect(getVietnameseLunarFestivalNote(5, 5, false)?.titleVi).toContain('Đoan Ngọ');
    expect(getVietnameseLunarFestivalNote(7, 15, false)?.titleVi).toContain('Vu Lan');
    expect(getVietnameseLunarFestivalNote(8, 15, false)?.titleVi).toContain('Trung Thu');
    expect(getVietnameseLunarFestivalNote(9, 9, false)?.titleVi).toContain('Trùng Cửu');
    expect(getVietnameseLunarFestivalNote(10, 10, false)?.titleVi).toContain('Cơm Mới');
    expect(getVietnameseLunarFestivalNote(12, 23, false)?.titleVi).toContain('Ông Công, Ông Táo');
    expect(getVietnameseLunarFestivalNote(12, 29, false, 29)?.titleVi).toContain('Tất Niên');
    expect(getVietnameseLunarFestivalNote(12, 29, false, 30)).toBeNull();
    expect(getVietnameseLunarFestivalNote(12, 30, false, 30)?.titleVi).toContain('Tất Niên');
    expect(getVietnameseLunarFestivalNote(6, 1, false)?.id).toBe('lunar-soc');
    expect(getVietnameseLunarFestivalNote(6, 15, false)?.id).toBe('lunar-vong');
    expect(getVietnameseLunarFestivalNote(2, 27, true)?.titleVi).toContain('Tháng 2 Nhuận');

    // 2. All 24 Tiết Khí
    const all24Terms = [
      ['Lập Xuân', 315], ['Vũ Thủy', 330], ['Kinh Trập', 345], ['Xuân Phân', 0],
      ['Thanh Minh', 15], ['Cốc Vũ', 30], ['Lập Hạ', 45], ['Tiểu Mãn', 60],
      ['Mang Chủng', 75], ['Hạ Chí', 90], ['Tiểu Thử', 105], ['Đại Thử', 120],
      ['Lập Thu', 135], ['Xử Thử', 150], ['Bạch Lộ', 165], ['Thu Phân', 180],
      ['Hàn Lộ', 195], ['Sương Giáng', 210], ['Lập Đông', 225], ['Tiểu Tuyết', 240],
      ['Đại Tuyết', 255], ['Đông Chí', 270], ['Tiểu Hàn', 285], ['Đại Hàn', 300],
    ] as const;
    for (const [name, deg] of all24Terms) {
      const note = getSolarTermNote(name);
      expect(note, `Missing solar term note for ${name}`).not.toBeNull();
      expect(note!.longitudeDeg).toBe(deg);
    }
    expect(getSolarTermNote('Vũ Thuỷ')?.longitudeDeg).toBe(330);

    // 3. Quyết định 121-CP divergence (identical -> null; leap-only diff 1985-04-16 -> note)
    expect(
      getVnCnCalendarDivergenceNote(
        { lunarYear: 1996, lunarMonth: 1, lunarDay: 1, isLeapMonth: false, calendarMode: 'VN_UTC7' },
        { lunarYear: 1996, lunarMonth: 1, lunarDay: 1, isLeapMonth: false, calendarMode: 'CN_UTC8' },
      ),
    ).toBeNull();
    const div1985 = getVnCnCalendarDivergenceNote(
      { lunarYear: 1985, lunarMonth: 2, lunarDay: 27, isLeapMonth: true, calendarMode: 'VN_UTC7' },
      { lunarYear: 1985, lunarMonth: 2, lunarDay: 27, isLeapMonth: false, calendarMode: 'CN_UTC8' },
    );
    expect(div1985).toContain('Quyết định 121-CP');
    expect(div1985).toContain('UTC+7');
    expect(div1985).toContain('UTC+8');

    // 4. Interactive tooltips in Step1Calibration (Tết 1996 + VN/CN 1985 + Escape dismiss + reset)
    const baseTemporal = createMockTemporal('hanoi-hcmc-1996');
    const tetTemporal = {
      ...baseTemporal,
      lunarActive: { lunarYear: 1996, lunarMonth: 1, lunarDay: 1, isLeapMonth: false, calendarMode: 'VN_UTC7' as const },
      lunarVn: { lunarYear: 1996, lunarMonth: 1, lunarDay: 1, isLeapMonth: false, calendarMode: 'VN_UTC7' as const },
      lunarCn: { lunarYear: 1996, lunarMonth: 1, lunarDay: 1, isLeapMonth: false, calendarMode: 'CN_UTC8' as const },
      solarTerm: { ...baseTemporal.solarTerm, termNameVi: 'Vũ Thủy' },
    };
    const tetProfile = {
      ...DEMO_PRESETS[2]!.profile,
      year: 1996,
      month: 2,
      day: 19,
      hasBirthDate: true,
      hasBirthTime: true,
    };

    const { rerender } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <Step1Calibration
            profile={tetProfile}
            temporal={tetTemporal}
            isLunarDivergentVnCn={false}
            onUpdateProfile={() => {}}
            onSelectPreset={() => {}}
            onProceedStep2={() => {}}
            onSkipToStep3={() => {}}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const festBtn = screen.getByTestId('lunar-festival-tooltip-btn');
    expect(festBtn.textContent).toContain('Tết Nguyên Đán');
    fireEvent.click(festBtn);
    const festPanel = screen.getByTestId('lunar-festival-tooltip-panel');
    expect(festPanel.getAttribute('role')).toBe('region');
    expect(festPanel.textContent).toContain('Mùng 1 Tết');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByTestId('lunar-festival-tooltip-panel')).toBeNull();

    // Solar term tooltip opens
    fireEvent.click(screen.getByTestId('solar-term-tooltip-btn'));
    expect(screen.getByTestId('solar-term-tooltip-panel').textContent).toContain('330°');

    // Rerender to 1985-04-16 (VN-CN leap divergence) -> previous tooltip auto-resets, divergence button appears
    const divTemporal = {
      ...baseTemporal,
      lunarActive: { lunarYear: 1985, lunarMonth: 2, lunarDay: 27, isLeapMonth: true, calendarMode: 'VN_UTC7' as const },
      lunarVn: { lunarYear: 1985, lunarMonth: 2, lunarDay: 27, isLeapMonth: true, calendarMode: 'VN_UTC7' as const },
      lunarCn: { lunarYear: 1985, lunarMonth: 2, lunarDay: 27, isLeapMonth: false, calendarMode: 'CN_UTC8' as const },
      solarTerm: { ...baseTemporal.solarTerm, termNameVi: 'Thanh Minh' },
    };
    rerender(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <Step1Calibration
            profile={{ ...tetProfile, year: 1985, month: 4, day: 16 }}
            temporal={divTemporal}
            isLunarDivergentVnCn={true}
            onUpdateProfile={() => {}}
            onSelectPreset={() => {}}
            onProceedStep2={() => {}}
            onSkipToStep3={() => {}}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    expect(screen.queryByTestId('solar-term-tooltip-panel')).toBeNull();
    const divBtn = screen.getByTestId('vn-cn-divergence-tooltip-btn');
    fireEvent.click(divBtn);
    const divPanel = screen.getByTestId('vn-cn-divergence-tooltip-panel');
    expect(divPanel.textContent).toContain('Quyết định 121-CP');
    expect(divPanel.textContent).toContain('UTC+7');
    expect(divPanel.textContent).toContain('UTC+8');
  });

  it('keeps public/{llms.txt,skill.md,robots.txt} free of legacy Pure MIT or 3D strings and aligned with 3-tab UI', () => {
    const publicDir = resolve(process.cwd(), 'public');
    const llms = readFileSync(resolve(publicDir, 'llms.txt'), 'utf8');
    const skill = readFileSync(resolve(publicDir, 'skill.md'), 'utf8');
    const robots = readFileSync(resolve(publicDir, 'robots.txt'), 'utf8');

    for (const [fileName, content] of [
      ['llms.txt', llms],
      ['skill.md', skill],
      ['robots.txt', robots],
    ] as const) {
      expect(content, `${fileName} must not contain Pure MIT`).not.toMatch(/Pure\s*MIT/i);
      expect(content, `${fileName} must not contain 3D`).not.toMatch(/\b3D\b/i);
      expect(content, `${fileName} must not contain WebGL`).not.toMatch(/WebGL/i);
    }

    for (const tabLabel of ['Tổng Quan', 'Lá Số 12 Cung', 'Công Cụ']) {
      expect(llms).toContain(tabLabel);
      expect(skill).toContain(tabLabel);
    }
  });

  it('never duplicates Tuần, Triệt, Địa Không, or Thiên Không inside .laso-tamkhong-row on Vô Chính Diệu palaces', () => {
    const bundle = createMockBundle('saigon-1968');
    const vcdBranch = bundle.activeSheet.palacesByBranch.find((p) => p.voChinhDieu)?.branchIndex ?? 0;
    const sheetWithDupTamKhong = {
      ...bundle.activeSheet,
      palacesByBranch: bundle.activeSheet.palacesByBranch.map((p) =>
        p.branchIndex === vcdBranch
          ? {
              ...p,
              majorStars: [],
              voChinhDieu: true,
              tuanTrung: true,
              trietLo: true,
              tamKhongTypes: ['Tuần', 'Triệt', 'Địa Không', 'Thiên Không'],
              minorStars: [
                ...p.minorStars.filter((s) => s.name !== 'Địa Không' && s.name !== 'Thiên Không'),
                { name: 'Địa Không', isMajor: false, elementVi: 'Hỏa' as const, brightness: 'Hãm', sihuaTransform: null },
                { name: 'Thiên Không', isMajor: false, elementVi: 'Hỏa' as const, brightness: 'Đắc', sihuaTransform: null },
              ],
            }
          : {
              ...p,
              tamKhongTypes: [],
            },
      ),
    };

    const { container, rerender } = render(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceEditorialSheet
            profileName="VCD Dedup Test"
            gender="male"
            sheet={sheetWithDupTamKhong}
            temporal={bundle.temporal}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    // All 4 Tam Không members are already rendered (Tuần/Triệt on border bridge, Địa Không/Thiên Không in minor stars),
    // so .laso-tamkhong-row must NOT render at all.
    expect(container.querySelector('.laso-tamkhong-row')).toBeNull();

    // If a non-Tuần/Triệt Tam Không member is NOT in minorStars, only that residual badge appears (never Tuần/Triệt).
    const sheetWithPartialTamKhong = {
      ...sheetWithDupTamKhong,
      palacesByBranch: sheetWithDupTamKhong.palacesByBranch.map((p) =>
        p.branchIndex === vcdBranch
          ? {
              ...p,
              tamKhongTypes: ['Tuần', 'Triệt', 'Thiên Không'],
              minorStars: p.minorStars.filter((s) => s.name !== 'Thiên Không'),
            }
          : p,
      ),
    };

    rerender(
      <LazyMotion features={domAnimation} strict>
        <MotionConfig reducedMotion="always">
          <PalaceEditorialSheet
            profileName="VCD Dedup Test"
            gender="male"
            sheet={sheetWithPartialTamKhong}
            temporal={bundle.temporal}
          />
        </MotionConfig>
      </LazyMotion>,
    );

    const tamKhongBadges = Array.from(container.querySelectorAll('.laso-tamkhong-row .vm-badge')).map((el) =>
      (el.textContent ?? '').trim(),
    );
    expect(tamKhongBadges).toEqual(['Thiên Không']);
    expect(tamKhongBadges).not.toContain('Tuần');
    expect(tamKhongBadges).not.toContain('Triệt');
  });
});
