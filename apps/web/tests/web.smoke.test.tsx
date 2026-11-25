import { createHash } from 'node:crypto';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { AppErrorBoundary } from '../src/components/AppErrorBoundary';
import { buildPosterSvgMarkup } from '../src/components/RetinaPosterModal';
import {
  ApiClientError,
  convertCalendar,
  fetchChartBundle,
  fetchHealth,
  fetchLiveThienThoi,
  fetchLocations,
  initRectification,
  stepRectification,
  toBirthInputPayload,
} from '../src/lib/apiClient';
import { sha256Utf8Hex } from '../src/lib/sha256';
import { buildPlainTextDossier } from '../src/lib/textDossier';
import {
  applySacredThemeToDocument,
  readStoredTheme,
  THEME_STORAGE_KEY,
} from '../src/lib/theme';
import { DEMO_PRESETS, parseProfileFromUrl, serializeProfileToUrl } from '../src/lib/urlState';
import { createMockBundle, createMockRectification } from './fixtures/mockBundle';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let mountedRoot: Root | null = null;
let mountedContainer: HTMLDivElement | null = null;

describe('VẬN MỆNH Web Client Smoke, API Client & Decoupled UI Suite', () => {
  afterEach(() => {
    if (mountedRoot) {
      act(() => {
        mountedRoot!.unmount();
      });
      mountedRoot = null;
    }
    if (mountedContainer) {
      mountedContainer.remove();
      mountedContainer = null;
    }
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
      document.documentElement.removeAttribute('data-theme');
      document.documentElement.removeAttribute('data-scroll-theme');
      document.documentElement.style.colorScheme = '';
    }
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('computes bit-exact pure-TS SHA-256 matching Node crypto on UTF-8 Vietnamese strings', () => {
    const samples = [
      '',
      'abc',
      'VẬN MỆNH — Đường vân của Thời gian & Tọa độ · Lịch pháp Thiên văn',
      '{"cucNameVi":"Thổ ngũ cục","silo":"nam-phai","star":"Thái Âm"}',
    ];
    for (const text of samples) {
      const expected = createHash('sha256').update(text, 'utf8').digest('hex');
      expect(sha256Utf8Hex(text)).toBe(expected);
    }
  });

  it('calls all 7 /api/* endpoints cleanly via apiClient and surfaces typed ApiClientError on 400/429', async () => {
    const mockBundle = createMockBundle('saigon-1968');
    const mockRect = createMockRectification('IN_PROGRESS', 'UNKNOWN');
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === '/api/health') {
        return new Response(
          JSON.stringify({ ok: true, version: '0.1.0', timestamp: '2026-11-25T12:00:00Z' }),
          { status: 200 },
        );
      }
      if (url === '/api/thien-thoi') {
        return new Response(JSON.stringify({ solarDate: '2026-11-25', shichenBranch: 5 }), {
          status: 200,
        });
      }
      if (url.startsWith('/api/locations')) {
        return new Response(JSON.stringify({ items: [], resolved: null }), { status: 200 });
      }
      if (url === '/api/calendar/convert') {
        return new Response(JSON.stringify({ solar: { year: 1985, month: 4, day: 16 } }), {
          status: 200,
        });
      }
      if (url === '/api/chart/bundle') {
        return new Response(JSON.stringify(mockBundle), { status: 200 });
      }
      if (url === '/api/rectification/init' || url === '/api/rectification/step') {
        return new Response(JSON.stringify(mockRect), { status: 200 });
      }
      return new Response(
        JSON.stringify({ error: { code: 'RATE_LIMITED', message: 'Quá tải' } }),
        { status: 429, headers: { 'Retry-After': '3' } },
      );
    });
    vi.stubGlobal('fetch', fetchMock);

    const health = await fetchHealth();
    expect(health.ok).toBe(true);

    await fetchLiveThienThoi();
    await fetchLocations('Hà Nội', 5);
    await convertCalendar({ mode: 'solar-to-lunar', year: 2006, month: 8, day: 31 });

    const birthInput = toBirthInputPayload(DEMO_PRESETS[0]!.profile);
    const bundle = await fetchChartBundle({ birthInput });
    expect(bundle.activeSheet.palacesByBranch).toHaveLength(12);

    const rect0 = await initRectification(birthInput);
    expect(rect0.status).toBe('IN_PROGRESS');
    const rect1 = await stepRectification(birthInput, [{ questionId: 'Q1', optionId: 'A' }]);
    expect(rect1.nextQuestion).not.toBeNull();

    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: { code: 'RATE_LIMITED', message: 'Thử lại sau' } }), {
        status: 429,
        headers: { 'Retry-After': '4' },
      }),
    );
    await expect(fetchHealth()).rejects.toMatchObject({
      name: 'ApiClientError',
      status: 429,
      code: 'RATE_LIMITED',
      retryAfterSec: 4,
    } satisfies Partial<ApiClientError>);
  });

  it('generates Traditional/Topographic Poster SVGs, Plain-Text Dossier, and URL round-trip from fixture bundle', () => {
    const profile = DEMO_PRESETS[0]!.profile;
    const bundle = createMockBundle('saigon-1968');
    const vm0 = createMockRectification('IN_PROGRESS', 'EXACT_TIME');

    const posterSvg = buildPosterSvgMarkup(profile, bundle, '', {
      layout: 'traditional',
      maskIdentity: false,
    });
    expect(posterSvg).toContain('VẬN MỆNH — LÁ SỐ TỬ VI &amp; TỨ TRỤ CÁ NHÂN');
    expect(posterSvg).toContain('LÁ SỐ TỬ VI 12 CUNG');
    expect(posterSvg).toContain(profile.fullName);

    const maskedTopographicSvg = buildPosterSvgMarkup(profile, bundle, '', {
      layout: 'topographic',
      maskIdentity: true,
    });
    expect(maskedTopographicSvg).toContain('BIỂU ĐỒ 12 CUNG &amp; TỨ TRỤ');
    expect(maskedTopographicSvg).toContain('Hồ Sơ Ẩn Danh');
    expect(maskedTopographicSvg).toContain('Đã ẩn theo chế độ riêng tư');
    expect(maskedTopographicSvg).not.toContain(profile.fullName);

    const dossier = buildPlainTextDossier(profile, bundle, vm0);
    expect(dossier).toContain(bundle.chartSha256);
    expect(dossier).toContain(profile.fullName);

    const maskedDossier = buildPlainTextDossier(profile, bundle, vm0, { maskIdentity: true });
    expect(maskedDossier.toLowerCase()).toContain('ẩn danh');
    expect(maskedDossier).not.toContain(profile.fullName);

    const url = serializeProfileToUrl(profile, 3, { realm: 'tu-vi' });
    expect(url).toContain('#');
    expect(url).not.toContain('ly=1968');
    const parsed = parseProfileFromUrl(new URL(url).hash);
    expect(parsed?.step).toBe(3);
    expect(parsed?.realm).toBe('tu-vi');
    expect(parsed?.profile.birthLocation).toBe('Sài Gòn');
  });

  it('renders full <App /> cleanly on zero-form Sảnh Thiên Thời 3D threshold without runtime errors', () => {
    const html = renderToStaticMarkup(<App />);
    expect(html).toContain('VẬN MỆNH');
    expect(html).toContain('Tĩnh Thất Quan Tượng');
    expect(html).toContain('Khai Mở Mệnh Bàn');
    expect(html).not.toContain('DE440s');
    expect(html).toContain('Sài Gòn 1968');
  });

  it('renders archival <AppErrorBoundary /> fallback cleanly on initialization or runtime failure', () => {
    const html = renderToStaticMarkup(
      <AppErrorBoundary initialError={new Error('Simulated ephemeris failure')}>
        <div>Hidden content</div>
      </AppErrorBoundary>,
    );
    expect(html).toContain('Không thể hiển thị lá số tại phiên này');
    expect(html).toContain('Khôi phục phiên làm việc');
    expect(html).toContain('Tải lại toàn trang');
    expect(html).toContain('Simulated ephemeris failure');
    expect(html).not.toContain('Hidden content');
  });

  it('mounts <App />, toggles global Light/Dark mode via header control, and persists theme in localStorage across reload', async () => {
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
      vi.fn(async () =>
        new Response(JSON.stringify({ solarDate: '2026-11-25', shichenBranch: 5 }), {
          status: 200,
        }),
      ),
    );

    const mountApp = async () => {
      const container = document.createElement('div');
      document.body.appendChild(container);
      mountedContainer = container;
      mountedRoot = createRoot(container);
      await act(async () => {
        mountedRoot!.render(<App />);
      });
      return container;
    };

    const dom1 = await mountApp();
    expect(document.documentElement.dataset.theme).toBe('son-mai');
    expect(document.documentElement.dataset.scrollTheme).toBe('son-mai');

    const toggle1 = dom1.querySelector('[data-testid="global-theme-toggle"]') as HTMLButtonElement | null;
    expect(toggle1).not.toBeNull();
    expect(toggle1!.getAttribute('aria-pressed')).toBe('false');
    expect(toggle1!.getAttribute('aria-label')).toContain('Hoàng Giấy');

    await act(async () => {
      toggle1!.click();
    });

    expect(document.documentElement.dataset.theme).toBe('hoang-giay');
    expect(document.documentElement.dataset.scrollTheme).toBe('hoang-giay');
    expect(document.documentElement.style.colorScheme).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('hoang-giay');
    expect(toggle1!.getAttribute('aria-pressed')).toBe('true');
    expect(toggle1!.getAttribute('aria-label')).toContain('Sơn Mài');
    expect(dom1.querySelector('[data-testid="donate-trigger"]')).not.toBeNull();

    // Simulate reload: unmount, synchronously hydrate via readStoredTheme(), and remount
    act(() => {
      mountedRoot!.unmount();
    });
    mountedRoot = null;
    mountedContainer!.remove();
    mountedContainer = null;

    document.documentElement.dataset.theme = 'son-mai';
    document.documentElement.dataset.scrollTheme = 'son-mai';
    applySacredThemeToDocument(readStoredTheme(), false);
    expect(document.documentElement.dataset.theme).toBe('hoang-giay');

    const dom2 = await mountApp();
    const toggle2 = dom2.querySelector('[data-testid="global-theme-toggle"]') as HTMLButtonElement | null;
    expect(toggle2).not.toBeNull();
    expect(toggle2!.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.dataset.theme).toBe('hoang-giay');
    expect(document.documentElement.dataset.scrollTheme).toBe('hoang-giay');
  });
});
