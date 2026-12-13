import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { DEMO_PRESETS, serializeProfileToUrl } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function createExpertBundle() {
  const base = createMockBundle('saigon-1968');
  const focusPalace = base.activeSheet.palacesByBranch[5]!;
  return {
    ...base,
    expertReport: {
      schemaVersion: 'vanmenh.expert.v1' as const,
      mode: 'FULL' as const,
      targetYear: 2026,
      nominalAge: 59,
      headline: {
        archetypeTitleVi: 'Tử Vi cư Ngọ · Cốt cách lãnh đạo',
        oneMinuteVerdictVi: 'Lá số thiên về tổ chức và điều phối.',
        cucMenhPlainVi: 'Thủy Nhị Cục.',
        activeDaiHanSummaryVi: 'Đại hạn 52–61 tuổi.',
        tuHuyetAlert: {
          palaceName: focusPalace.palaceName,
          branchVi: focusPalace.branchVi,
          branchIndex: focusPalace.branchIndex,
          score: 52,
          riskPercent: 48,
          headlineVi: `Lưu tâm cung ${focusPalace.palaceName}`,
          plainReasonVi: 'Cần cân bằng tiến độ công việc.',
          remedyVi: 'Giữ nhịp trao đổi minh bạch.',
          sourceVi: 'Tử Vi Đẩu Số Toàn Thư',
        },
      },
      sixAspects: [],
      pastYears: [],
      palaceScores: base.activeSheet.palacesByBranch.map((p) => ({
        branchIndex: p.branchIndex,
        branchVi: p.branchVi,
        palaceName: p.palaceName,
        score: 76,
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
      monthlyWave: [],
      chapters: [
        {
          id: 'ban-menh',
          hanSeal: '命',
          palacesLabelVi: 'MỆNH · THÂN',
          titleVi: 'Bản Mệnh & Khí Chất Cốt Lõi',
          layer1Practical: {
            bottomLineVi: 'Tổng quan khí chất bản mệnh.',
            paragraphsVi: ['Nội dung chương 1 cho kiểm thử Split Studio.'],
            highlightsVi: ['Tử Vi Miếu Địa'],
            doListVi: ['Giữ sự điềm tĩnh.'],
            dontListVi: ['Tránh quyết định vội vàng.'],
          },
          layer2Evidence: {
            focusPalaces: [],
            matchedPatterns: [],
            classicalCitations: [],
          },
        },
      ],
      daiHanRoadmap: [],
      qaPresets: {
        topics: [
          {
            id: 'tai-loc',
            hanSeal: '財',
            labelVi: 'Tài Lộc & Công Danh',
            hintVi: 'Hỏi đáp nhanh về tài chính.',
          },
        ],
        suggestedQuestions: [
          {
            topicId: 'tai-loc',
            labelVi: 'Định hướng tài lộc năm 2026',
            questionVi: 'Năm 2026 nên tập trung hướng nào?',
          },
        ],
      },
    },
  };
}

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

function stubStudioFetch(customBundle?: ReturnType<typeof createExpertBundle>) {
  const bundle = customBundle ?? createExpertBundle();
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/thien-thoi') {
        return new Response(JSON.stringify({ solarDate: '2026-12-08', shichenBranch: 5 }), { status: 200 });
      }
      if (url === '/api/chart/bundle') {
        return new Response(JSON.stringify(bundle), { status: 200 });
      }
      return new Response('{}', { status: 200 });
    }),
  );
  return bundle;
}

function activateRadixTab(tabEl: HTMLElement) {
  fireEvent.mouseDown(tabEl, { button: 0 });
  fireEvent.click(tabEl);
}

describe('V5-05 Split Studio Core: 58/42 Astrolabe + Synced Live Reading Inspector + Mobile Vaul Drawer', () => {
  beforeEach(() => {
    window.localStorage.clear();
    const castUrl = serializeProfileToUrl(DEMO_PRESETS[0]!.profile, 3, { realm: 'tu-vi' });
    window.history.replaceState(null, '', `/app${new URL(castUrl).hash}`);
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('Desktop defaults to Tier 1 PlainReadingView, switches to Tier 2 12-palace board with dual-layer sheet on click, and opens deep views cleanly', async () => {
    mockViewport(true);
    const bundle = stubStudioFetch();

    render(<App />);

    // Defaults to Tier 1 Plain-Vietnamese Focus Mode (zero left sidebar, zero split clutter)
    expect(await screen.findByTestId('plain-reading-view', {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.queryByTestId('astrolabe-grid')).toBeNull();

    // Switch to Tier 2: Toàn bàn 12 cung
    fireEvent.click(screen.getByTestId('studio-tier-board-btn'));
    const grid = await screen.findByTestId('astrolabe-grid', {}, { timeout: 5000 });
    const toolbar = screen.getByTestId('studio-chart-toolbar');

    expect(grid).toBeTruthy();
    expect(toolbar).toBeTruthy();
    expect(grid.className).toContain('vm-studio-laso-grid');
    expect(grid.className).toContain('is-clean-stars');
    expect(screen.queryByRole('navigation', { name: 'Điều hướng luận giải lá số' })).toBeNull();

    // Click a palace cell -> opens dual-layer Sheet (plain top + scholarly collapsible bottom)
    const targetBranch = 5;
    const targetPalace = bundle.activeSheet.palacesByBranch[targetBranch]!;
    const palaceCells = Array.from(grid.querySelectorAll<HTMLElement>('.laso-palace[role="button"]'));
    expect(palaceCells).toHaveLength(12);
    const targetCell = palaceCells.find((el) => el.textContent?.includes(targetPalace.palaceName));
    expect(targetCell).toBeTruthy();

    fireEvent.click(targetCell!);
    const sheet = await screen.findByTestId('palace-dual-sheet', {}, { timeout: 3000 });
    expect(sheet.textContent).toContain(`Cung ${targetPalace.palaceName}`);
    expect(screen.getByTestId('palace-plain-layer')).toBeTruthy();
    expect(screen.queryByTestId('palace-scholarly-layer')).toBeNull();

    fireEvent.click(screen.getByTestId('palace-scholarly-toggle'));
    expect(screen.getByTestId('palace-scholarly-layer')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Đóng ngăn giải nghĩa cung/i }));

    // Open 6 Chương Sâu & Hỏi Chuyên Gia via deep reading actions
    window.history.pushState(null, '', location.pathname + location.hash.replace(/&view=[^&]+/, '') + '&view=sau-chuong');
    fireEvent(window, new PopStateEvent('popstate'));
    await waitFor(() => {
      expect(screen.getByTestId('reading-inspector').textContent).toContain('Bản Mệnh & Khí Chất Cốt Lõi');
    });

    activateRadixTab(screen.getByRole('tab', { name: /Hỏi Chuyên Gia/i }));
    await waitFor(() => {
      expect(screen.getByTestId('reading-inspector').textContent).toContain('Định hướng tài lộc năm 2026');
    });
  });

  it('Mobile renders Tier 1 by default, switches to Tier 2 12-palace board and opens Vaul bottom drawer on palace tap', async () => {
    mockViewport(false);
    const bundle = stubStudioFetch();

    render(<App />);

    expect(await screen.findByTestId('plain-reading-view', {}, { timeout: 5000 })).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: /12 Cung/i }));

    const grid = await screen.findByTestId('astrolabe-grid', {}, { timeout: 5000 });
    expect(screen.queryByTestId('studio-split-workspace')).toBeNull();
    expect(screen.queryByTestId('reading-inspector')).toBeNull();

    const targetPalace = bundle.activeSheet.palacesByBranch[0]!;
    const palaceCell = Array.from(grid.querySelectorAll<HTMLElement>('.laso-palace[role="button"]')).find((el) =>
      el.textContent?.includes(targetPalace.palaceName),
    );
    expect(palaceCell).toBeTruthy();
    fireEvent.click(palaceCell!);

    const vaulDrawer = await screen.findByTestId('mobile-palace-vaul-drawer', {}, { timeout: 3000 });
    expect(vaulDrawer.textContent).toContain(`Cung ${targetPalace.palaceName}`);

    fireEvent.click(screen.getByRole('button', { name: /Đóng ngăn giải nghĩa cung/i }));
    await waitFor(() => {
      expect(screen.queryByTestId('mobile-palace-vaul-drawer')).toBeNull();
    });
  });

  it('INVARIANT_ONLY masked bundle keeps astrolabe-grid completely hidden in both Studio tiers', async () => {
    mockViewport(true);
    const inv = createExpertBundle();
    inv.effectiveShichenBranch = null;
    inv.activeSheet = {
      ...inv.activeSheet,
      isInvariantMasked: true,
      palacesByBranch: [],
    };
    inv.expertReport = {
      ...inv.expertReport,
      mode: 'INVARIANT_ONLY' as unknown as 'FULL',
    };
    stubStudioFetch(inv);

    render(<App />);

    expect(await screen.findByText(/giờ sinh chưa được xác nhận/i, {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.queryByTestId('astrolabe-grid')).toBeNull();

    fireEvent.click(screen.getByTestId('studio-tier-board-btn'));
    const matches = await screen.findAllByText(
      /CHẾ ĐỘ BẢO TOÀN · CHƯA KHÓA GIỜ SINH/i,
      {},
      { timeout: 5000 },
    );
    expect(matches.length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByTestId('astrolabe-grid')).toBeNull();
  });
});
