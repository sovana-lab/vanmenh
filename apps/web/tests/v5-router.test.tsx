import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { RootRouter } from '../src/App';
import { resolveRoute } from '../src/lib/router';
import { THEME_STORAGE_KEY } from '../src/lib/theme';
import { DEMO_PRESETS, serializeProfileToUrl } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function stubFetch() {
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
      if (url.startsWith('/api/rectification/')) {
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
              promptVi: 'Câu hỏi khảo giờ?',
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

describe('V5-02 RootRouter (/, /vi/east, /en/west, /agents), /app* -> /vi/east* Redirect & Default Hoang Giay Theme', () => {
  beforeAll(async () => {
    await Promise.all([
      import('../src/components/studio/BirthProfileForm'),
      import('../src/components/MotionProvider'),
      import('../src/east/EastApp'),
    ]);
  });

  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-scroll-theme');
    document.documentElement.style.colorScheme = '';
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(async () => {
    await act(async () => {
      await new Promise((r) => setTimeout(r, 25));
    });
    cleanup();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-scroll-theme');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('resolves /, /vi/east, /en/west, /agents and redirects /app* and legacy /#name=... into /vi/east*', () => {
    expect(resolveRoute('/', '', '')).toEqual({ route: 'landing', redirectUrl: null });
    expect(resolveRoute('/vi/east', '', '')).toEqual({ route: 'studio', redirectUrl: null });
    expect(resolveRoute('/en/west', '', '')).toEqual({ route: 'west', redirectUrl: null });
    expect(resolveRoute('/en/west/transits', '', '')).toEqual({ route: 'west', redirectUrl: null });
    expect(resolveRoute('/agents', '', '')).toEqual({ route: 'agents', redirectUrl: null });
    expect(resolveRoute('/app', '', '')).toEqual({ route: 'studio', redirectUrl: '/vi/east' });
    expect(resolveRoute('/app/chart', '?tab=la-so', '#foo=1')).toEqual({
      route: 'studio',
      redirectUrl: '/vi/east/chart?tab=la-so#foo=1',
    });
    expect(resolveRoute('/', '?tab=chon-ngay', '')).toEqual({
      route: 'studio',
      redirectUrl: '/vi/east?tab=chon-ngay',
    });
    expect(resolveRoute('/', '?step=2', '')).toEqual({
      route: 'studio',
      redirectUrl: '/vi/east?step=2',
    });
    expect(resolveRoute('/', '', '#name=Minh&y=1995&loc=H%C3%A0+N%E1%BB%99i')).toEqual({
      route: 'studio',
      redirectUrl: '/vi/east#name=Minh&y=1995&loc=H%C3%A0+N%E1%BB%99i',
    });
  });

  it('defaults /vi/east (and redirected /app) to Sơn Mài Đêm (son-mai) and persists 1-click toggle to Hoàng Giấy (hoang-giay)', async () => {
    stubFetch();
    window.history.replaceState(null, '', '/app');

    render(<RootRouter />);
    expect(window.location.pathname).toBe('/vi/east');
    expect(document.documentElement.dataset.theme).toBe('son-mai');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();

    const toggle = screen.getByTestId('global-theme-toggle');
    fireEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('hoang-giay');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('hoang-giay');

    fireEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('son-mai');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('son-mai');

    // Allow lazy BirthProfileForm & MotionProvider Suspense imports to settle inside act before teardown
    await waitFor(() => {
      expect(screen.getByTestId('birth-profile-onboarding-card')).toBeTruthy();
    });
  });

  it('auto-routes legacy /#name=... into /vi/east preserving profile state and renders /app?demo=1 redirected cleanly', async () => {
    stubFetch();
    const legacyHash = new URL(serializeProfileToUrl(DEMO_PRESETS[0]!.profile, 3, { realm: 'tu-vi' })).hash;
    window.history.replaceState(null, '', `/${legacyHash}`);

    const first = render(<RootRouter />);
    await waitFor(() => {
      expect(window.location.pathname).toBe('/vi/east');
    });
    expect(window.location.hash).toContain('silo=nam-phai');
    expect(document.documentElement.dataset.theme).toBe('son-mai');
    first.unmount();

    window.history.replaceState(null, '', '/app?demo=1');
    render(<RootRouter />);
    await waitFor(() => {
      expect(window.location.pathname).toBe('/vi/east');
    });
    expect(screen.queryByTestId('birth-profile-onboarding-card')).toBeNull();
    await waitFor(() => {
      expect(screen.getByText(/Lá Số Mẫu · Minh An/i)).toBeTruthy();
    });
  });
});
