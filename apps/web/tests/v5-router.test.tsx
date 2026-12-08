import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

describe('V5-02 RootRouter (/, /app, /agents), Legacy Deep-Links & Default Jellykit Hoang Giay Theme', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-scroll-theme');
    document.documentElement.style.colorScheme = '';
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.removeAttribute('data-scroll-theme');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('resolves /, /app, /agents and auto-redirects legacy /#name=..., /?tab=..., /?step=2 into /app', () => {
    expect(resolveRoute('/', '', '')).toEqual({ route: 'landing', redirectUrl: null });
    expect(resolveRoute('/app', '', '')).toEqual({ route: 'studio', redirectUrl: null });
    expect(resolveRoute('/agents', '', '')).toEqual({ route: 'agents', redirectUrl: null });
    expect(resolveRoute('/', '?tab=chon-ngay', '')).toEqual({
      route: 'studio',
      redirectUrl: '/app?tab=chon-ngay',
    });
    expect(resolveRoute('/', '?step=2', '')).toEqual({
      route: 'studio',
      redirectUrl: '/app?step=2',
    });
    expect(resolveRoute('/', '', '#name=Minh&y=1995&loc=H%C3%A0+N%E1%BB%99i')).toEqual({
      route: 'studio',
      redirectUrl: '/app#name=Minh&y=1995&loc=H%C3%A0+N%E1%BB%99i',
    });
  });

  it('defaults /app to Jellykit Warm Neo-Analog (hoang-giay) when no stored preference exists and persists 1-click toggle to son-mai', () => {
    stubFetch();
    window.history.replaceState(null, '', '/app');

    render(<RootRouter />);
    expect(document.documentElement.dataset.theme).toBe('hoang-giay');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();

    const toggle = screen.getByTestId('global-theme-toggle');
    fireEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('son-mai');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('son-mai');

    fireEvent.click(toggle);
    expect(document.documentElement.dataset.theme).toBe('hoang-giay');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('hoang-giay');
  });

  it('auto-routes legacy /#name=... into /app preserving profile state and renders /app?demo=1 cleanly', async () => {
    stubFetch();
    const legacyHash = new URL(serializeProfileToUrl(DEMO_PRESETS[0]!.profile, 3, { realm: 'tu-vi' })).hash;
    window.history.replaceState(null, '', `/${legacyHash}`);

    const first = render(<RootRouter />);
    await waitFor(() => {
      expect(window.location.pathname).toBe('/app');
    });
    expect(window.location.hash).toContain('silo=nam-phai');
    expect(document.documentElement.dataset.theme).toBe('hoang-giay');
    first.unmount();

    window.history.replaceState(null, '', '/app?demo=1');
    render(<RootRouter />);
    await waitFor(() => {
      expect(window.location.pathname).toBe('/app');
    });
    expect(screen.getByTestId('birth-profile-onboarding-card')).toBeTruthy();
    expect(window.location.hash).toBe('');
  });
});
