import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { BRANCHES_VI } from '../src/lib/constants';
import { DEMO_PRESETS, serializeProfileToUrl } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function mockViewport(isDesktop: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('1024px') ? isDesktop : false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }));
}

function stubStudioFetch(customBundle?: ReturnType<typeof createMockBundle>) {
  const bundle = customBundle ?? createMockBundle('saigon-1968');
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

describe('V5-06 PrintFullDossier A4, ShareChartDialog, RetinaPosterModal & ScholarlyXRayDrawer', () => {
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

  it('hides Share/Poster/public X-Ray in Studio toolbar for Web v1 and exposes Print A4', async () => {
    mockViewport(true);
    stubStudioFetch();

    render(<App />);

    await screen.findByTestId('plain-reading-view', {}, { timeout: 5000 });
    fireEvent.click(screen.getByTestId('studio-tier-board-btn'));
    await screen.findByTestId('astrolabe-grid', {}, { timeout: 5000 });

    // Web v1 prunes Share Link, Poster PNG, and public Scholarly X-Ray from default toolbar
    expect(screen.queryByTestId('toolbar-share-btn')).toBeNull();
    expect(screen.queryByTestId('toolbar-poster-btn')).toBeNull();

    fireEvent.click(screen.getByTestId('chart-customize-trigger'));
    expect(await screen.findByTestId('toolbar-print-btn', {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.queryByTestId('toolbar-xray-btn')).toBeNull();
  });

  it('unlocks ScholarlyXRayDrawer cleanly from Studio ChartToolbar when ?xray=1 dev query is present', async () => {
    mockViewport(true);
    stubStudioFetch();
    const castUrl = serializeProfileToUrl(DEMO_PRESETS[0]!.profile, 3, { realm: 'tu-vi' });
    window.history.replaceState(null, '', `/app?xray=1${new URL(castUrl).hash}`);

    render(<App />);

    await screen.findByTestId('plain-reading-view', {}, { timeout: 5000 });
    fireEvent.click(screen.getByTestId('studio-tier-board-btn'));
    await screen.findByTestId('astrolabe-grid', {}, { timeout: 5000 });

    const customizeBtn = screen.getByTestId('chart-customize-trigger');
    fireEvent.click(customizeBtn);
    const xrayBtn = await screen.findByTestId('toolbar-xray-btn', {}, { timeout: 5000 });
    fireEvent.click(xrayBtn);

    const xrayTitle = await screen.findByText(/Kiểm chứng Học thuật & Cổ thư gốc/i, {}, { timeout: 5000 });
    expect(xrayTitle).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Đóng ngăn kiểm chứng học thuật/i }));
  });

  it('renders full 12-cell A4 PrintFullDossier when unlocked, and masks .laso-grid & shichen branches when INVARIANT_ONLY', async () => {
    mockViewport(true);
    stubStudioFetch();

    const { container, unmount } = render(<App />);

    const dossier = await screen.findByTestId('print-full-dossier', {}, { timeout: 10_000 });
    expect(dossier.querySelectorAll('.vm-print-minor-grid')).toHaveLength(12);
    expect(dossier.querySelectorAll('.vm-print-sightlines path').length).toBeGreaterThanOrEqual(4);
    expect(dossier.querySelector('.laso-grid.vm-print-chart-grid')).toBeTruthy();
    unmount();

    const inv = createMockBundle('saigon-1968');
    inv.effectiveShichenBranch = null;
    inv.activeSheet = {
      ...inv.activeSheet,
      isInvariantMasked: true,
      palacesByBranch: [],
    };
    inv.temporal = {
      ...inv.temporal,
      pillars: {
        ...inv.temporal.pillars,
        hourPillar: {
          stemIndex: 0,
          branchIndex: 0,
          stemVi: 'Ẩn',
          branchVi: 'Ẩn',
          labelVi: 'Chưa khóa giờ',
        },
      },
    };
    inv.expertReport = {
      ...inv.expertReport!,
      mode: 'INVARIANT_ONLY' as unknown as 'FULL',
      monthlyWave: [],
      invariantFallback: {
        headlineVi: 'Chưa khóa giờ sinh — Chế độ bảo toàn 3 trụ',
        explanationVi: 'Tạm ẩn 12 cung khi chưa xác định canh giờ sinh.',
        baziHighlightsVi: ['Ngày Bính Thìn · Tháng Bính Ngọ'],
        ctaLabelVi: 'Bắt đầu Khảo Giờ Sinh',
      },
    };
    stubStudioFetch(inv);

    render(<App />);
    const invDossier = await screen.findByTestId('print-full-dossier', {}, { timeout: 10_000 });
    const cover = invDossier.querySelector('[data-testid="print-invariant-cover"]');
    expect(cover).toBeTruthy();
    expect(invDossier.querySelector('.laso-grid')).toBeNull();
    expect(invDossier.querySelector('.vm-print-chart-grid')).toBeNull();
    for (const branch of BRANCHES_VI) {
      expect(cover!.textContent).not.toContain(`Giờ ${branch}`);
    }
    expect(container).toBeTruthy();
  }, 15_000);
});
