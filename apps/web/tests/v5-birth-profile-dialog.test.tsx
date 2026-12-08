import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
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

describe('V5-04 Sleek 4-Row Onboarding Card & BirthProfileDialog (Radix Dialog / Vaul Sheet)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/app');
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders centered 4-row onboarding card on uncast /app and casts demo via Xem thử lá số mẫu trước', async () => {
    mockViewport(true);
    stubStudioFetch();

    render(<App />);

    const card = screen.getByTestId('birth-profile-onboarding-card');
    expect(card.className).toContain('max-w-[540px]');

    const tryDemoBtn = screen.getByTestId('try-demo-chart-btn');
    fireEvent.click(tryDemoBtn);

    await waitFor(() => {
      expect(screen.queryByTestId('birth-profile-onboarding-card')).toBeNull();
      expect(document.querySelector('.laso-grid')).not.toBeNull();
    });
  });

  it('opens BirthProfileDialog inside Radix Dialog on Desktop when clicking + Hồ sơ mới without leaving Studio', async () => {
    mockViewport(true);
    stubStudioFetch();
    window.history.replaceState(null, '', '/app?demo=1');

    render(<App />);

    await waitFor(() => {
      expect(document.querySelector('.laso-grid')).not.toBeNull();
    });

    fireEvent.click(screen.getByTestId('studio-new-profile-btn'));

    const dialog = await screen.findByRole('dialog', {}, { timeout: 5000 });
    expect(dialog.textContent).toContain('Lập hồ sơ lá số mới');
    expect(document.querySelector('.laso-grid')).not.toBeNull();
  });

  it('opens BirthProfileDialog inside Vaul Drawer on Mobile (<1024px) when clicking + New button', async () => {
    mockViewport(false);
    stubStudioFetch();
    window.history.replaceState(null, '', '/app?demo=1');

    render(<App />);

    await waitFor(() => {
      expect(document.querySelector('.laso-grid')).not.toBeNull();
    });

    fireEvent.click(screen.getByTestId('studio-mobile-new-btn'));

    const drawer = await screen.findByTestId('birth-profile-vaul-drawer', {}, { timeout: 5000 });
    expect(drawer.textContent).toContain('Lập hồ sơ lá số mới');
  });
});
