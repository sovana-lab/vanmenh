import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { DEMO_PRESETS, serializeProfileToUrl } from '../src/lib/urlState';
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

  it('renders centered 4-row onboarding card on uncast /app with blank inputs and casts on user submit', async () => {
    mockViewport(true);
    stubStudioFetch();

    render(<App />);

    const card = screen.getByTestId('birth-profile-onboarding-card');
    expect(card.className).toContain('max-w-[540px]');
    expect(screen.queryByTestId('try-demo-chart-btn')).toBeNull();

    fireEvent.change(document.getElementById('vm-day')!, { target: { value: '15' } });
    fireEvent.change(document.getElementById('vm-month')!, { target: { value: '5' } });
    fireEvent.change(document.getElementById('vm-year')!, { target: { value: '1992' } });
    fireEvent.change(document.getElementById('vm-hour')!, { target: { value: '9' } });
    fireEvent.change(document.getElementById('vm-minute')!, { target: { value: '30' } });

    const submitBtn = screen.getByRole('button', { name: /Lập lá số/i });
    fireEvent.click(submitBtn);

    // The first cast loads the reading chunk and waits for the bundle request.
    expect(await screen.findByTestId('plain-reading-view', {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.queryByTestId('birth-profile-onboarding-card')).toBeNull();
  });

  it('opens the reading with the converted date when submitted before lunar conversion finishes', async () => {
    mockViewport(true);
    stubStudioFetch();
    const studioFetch = globalThis.fetch;
    let finishConversion: ((response: Response) => void) | undefined;
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input) === '/api/calendar/convert' && JSON.parse(String(init?.body)).day === 15) {
        return new Promise<Response>((resolve) => { finishConversion = resolve; });
      }
      return studioFetch(input, init);
    });
    vi.stubGlobal('fetch', fetchMock);
    render(<App />);
    fireEvent.click(screen.getByText('Âm lịch', { exact: true }));
    for (const [field, value] of Object.entries({ day: '15', month: '5', year: '1992', hour: '9', minute: '30' })) {
      fireEvent.change(document.getElementById('vm-' + field)!, { target: { value } });
    }

    expect(finishConversion).toBeDefined();
    fireEvent.click(screen.getByRole('button', { name: /Lập lá số/i }));
    expect(screen.queryByTestId('plain-reading-view')).toBeNull();
    await act(async () => {
      finishConversion!(new Response(JSON.stringify({
        solar: { year: 1992, month: 6, day: 15 },
        lunar: { lunarYear: 1992, lunarMonth: 5, lunarDay: 15, isLeapMonth: false },
      })));
    });

    expect(await screen.findByTestId('plain-reading-view', {}, { timeout: 5000 })).toBeTruthy();
    const request = fetchMock.mock.calls.find(([url]) => url === '/api/chart/bundle');
    expect(JSON.parse(String(request?.[1]?.body)).birthInput).toMatchObject({ year: 1992, month: 6, day: 15 });
  });

  it('opens BirthProfileDialog inside Radix Dialog on Desktop when clicking Lập hồ sơ mới from profile menu without leaving Studio', async () => {
    mockViewport(true);
    stubStudioFetch();
    const castUrl = serializeProfileToUrl(DEMO_PRESETS[0]!.profile, 3, { realm: 'tu-vi' });
    window.history.replaceState(null, '', `/app${new URL(castUrl).hash}`);

    render(<App />);

    await screen.findByTestId('plain-reading-view', {}, { timeout: 5000 });

    fireEvent.click(screen.getByTestId('studio-profile-trigger'));
    fireEvent.click(await screen.findByTestId('studio-new-profile-btn'));

    const dialog = await screen.findByRole('dialog', {}, { timeout: 5000 });
    expect(dialog.textContent).toContain('Lập hồ sơ lá số mới');
    expect(screen.getByTestId('plain-reading-view')).toBeTruthy();
  });

  it('opens BirthProfileDialog inside Vaul Drawer on Mobile (<1024px) when clicking Lập hồ sơ mới from utility menu', async () => {
    mockViewport(false);
    stubStudioFetch();
    const castUrl = serializeProfileToUrl(DEMO_PRESETS[0]!.profile, 3, { realm: 'tu-vi' });
    window.history.replaceState(null, '', `/app${new URL(castUrl).hash}`);

    render(<App />);

    await screen.findByTestId('plain-reading-view', {}, { timeout: 5000 });

    fireEvent.click(screen.getByTestId('studio-utility-menu-btn'));
    fireEvent.click(await screen.findByTestId('studio-mobile-new-btn'));

    const drawer = await screen.findByTestId('birth-profile-vaul-drawer', {}, { timeout: 5000 });
    expect(drawer.textContent).toContain('Lập hồ sơ lá số mới');
  });
});
