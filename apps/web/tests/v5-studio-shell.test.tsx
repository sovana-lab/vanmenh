import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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

function stubStudioFetch() {
  const bundle = createMockBundle('saigon-1968');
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
}

describe('V5-03 Studio v2 App Shell (Single-Row Top Bar + Mobile 4-Tab Bottom Nav)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/app?demo=1');
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders single-row Desktop Top Bar with 2-mode switch, zero left sidebar rail, tools/utility menus, and no mobile nav', () => {
    mockViewport(true);
    stubStudioFetch();

    render(<App />);

    expect(screen.queryByTestId('studio-left-rail')).toBeNull();
    expect(screen.queryByTestId('studio-mobile-nav')).toBeNull();
    expect(screen.getByTestId('studio-topbar')).toBeTruthy();
    expect(screen.getByTestId('studio-tier-switch')).toBeTruthy();
    expect(screen.getByTestId('studio-tier-plain-btn').getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByTestId('studio-tools-menu-btn')).toBeTruthy();
    expect(screen.getByTestId('studio-utility-menu-btn')).toBeTruthy();
    expect(screen.getAllByTestId('global-theme-toggle')).toHaveLength(1);
  });

  it('renders Mobile top bar and 4-item native Bottom Nav (Dễ hiểu, 12 Cung, Công cụ, Hồ sơ) under <1024px', () => {
    mockViewport(false);
    stubStudioFetch();

    render(<App />);

    expect(screen.queryByTestId('studio-left-rail')).toBeNull();
    expect(screen.getByTestId('studio-topbar')).toBeTruthy();
    const bottomNav = screen.getByTestId('studio-mobile-nav');
    const tabs = Array.from(bottomNav.querySelectorAll('[role="tab"]'));
    expect(tabs.map((t) => t.textContent?.trim())).toEqual([
      'Luận giải',
      '12 Cung',
      'Công cụ',
      'Hồ sơ',
    ]);
    expect(screen.getAllByTestId('global-theme-toggle')).toHaveLength(1);
  });

  it('opens the two-chart comparison from the secondary tools menu', async () => {
    mockViewport(true);
    stubStudioFetch();
    window.history.replaceState(null, '', '/vi/east#g=male&y=1995&m=1&d=24&loc=Ha+Noi&h=8&min=0&hmode=EXACT_TIME&hs=entered&step=3');
    render(<App />);
    fireEvent.click(screen.getByTestId('studio-tools-menu-btn'));
    fireEvent.click(await screen.findByRole('button', { name: /Hợp bàn.*Đối chiếu hai lá số/i }));
    fireEvent.click(await screen.findByRole('button', { name: /Hợp Bàn Vợ Chồng|Nhập thông tin/i }, { timeout: 10000 }));
    expect(await screen.findByRole('heading', { name: /Hợp Bàn Đôi Bên/i }, { timeout: 15000 })).toBeTruthy();
  }, 30000);

  it('opens source checking after the date reading without loading a questionnaire', async () => {
    mockViewport(true); stubStudioFetch();
    window.history.replaceState(null, '', '/vi/east#g=male&y=1995&m=1&d=24&loc=Ha+Noi&step=3&hmode=UNKNOWN');
    render(<App />);
    fireEvent.click(await screen.findByRole('button', { name: /Kiểm tra giờ sinh/i }, { timeout: 15000 }));
    expect(await screen.findByTestId('hour-source-check')).toBeTruthy();
    expect(screen.queryByText(/Thêm mốc nhớ rõ|Bỏ qua câu hỏi/i)).toBeNull();
    expect(screen.queryByText(/Bước 2 sẽ hỏi/i)).toBeNull();
    expect(vi.mocked(fetch).mock.calls.some(([input]) => String(input).includes('/api/rectification'))).toBe(false);
  }, 30000);
});
