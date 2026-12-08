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

describe('V5-03 Pro Split Studio App Shell (Desktop Left Rail + Mobile 4-Tab Bottom Nav)', () => {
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

  it('renders collapsible Desktop Left Rail (224px / 60px) with 6 workspace links, theme/audio toggles, and no mobile nav', () => {
    mockViewport(true);
    stubStudioFetch();

    render(<App />);

    const rail = screen.getByTestId('studio-left-rail');
    expect(rail).toBeTruthy();
    expect(rail.className).toContain('w-[224px]');
    expect(screen.queryByTestId('studio-mobile-nav')).toBeNull();
    expect(screen.getAllByTestId('global-theme-toggle')).toHaveLength(1);
    expect(screen.getAllByTestId('global-audio-toggle')).toHaveLength(1);

    // 6 workspace views
    expect(screen.getByRole('button', { name: 'Tinh Bàn & Luận Giải' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Bát Tự & Lục Hào' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Hợp Bàn 2 Lá Số' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Trạch Nhật' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Khảo Giờ Sinh' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'AI Agents / MCP' })).toBeTruthy();

    const collapseBtn = screen.getByTestId('studio-rail-collapse-btn');
    fireEvent.click(collapseBtn);
    expect(screen.getByTestId('studio-left-rail').className).toContain('w-[60px]');
    expect(window.localStorage.getItem('vanmenh.railCollapsed.v1')).toBe('1');

    fireEvent.click(collapseBtn);
    expect(screen.getByTestId('studio-left-rail').className).toContain('w-[224px]');
    expect(window.localStorage.getItem('vanmenh.railCollapsed.v1')).toBe('0');
  });

  it('renders Mobile top mini-bar and 4-item native Bottom Nav (Lá Số, Luận Giải, Công Cụ, Hồ Sơ) under <1024px', () => {
    mockViewport(false);
    stubStudioFetch();

    render(<App />);

    expect(screen.queryByTestId('studio-left-rail')).toBeNull();
    expect(screen.getByTestId('studio-topbar')).toBeTruthy();
    const bottomNav = screen.getByTestId('studio-mobile-nav');
    const tabs = Array.from(bottomNav.querySelectorAll('[role="tab"]'));
    expect(tabs.map((t) => t.textContent?.trim())).toEqual([
      'Lá Số',
      'Luận Giải',
      'Công Cụ',
      'Hồ Sơ',
    ]);
    expect(screen.getAllByTestId('global-theme-toggle')).toHaveLength(1);
    expect(screen.getAllByTestId('global-audio-toggle')).toHaveLength(1);
  });
});
