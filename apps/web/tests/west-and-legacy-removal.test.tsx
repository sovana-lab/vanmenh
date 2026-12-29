import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/App';
import { DEMO_PRESETS, serializeProfileToUrl } from '../src/lib/urlState';
import { createMockBundle } from './fixtures/mockBundle';
import {
  computeWestNatal,
  computeWestSynastry,
  computeWestTransits,
} from '../../../api/_lib/westEngine';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function stubFullApi() {
  const bundle = createMockBundle('saigon-1968');
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === '/api/thien-thoi') {
        return new Response(JSON.stringify({ solarDate: '2026-12-08', shichenBranch: 5 }), { status: 200 });
      }
      if (url === '/api/chart/bundle') {
        return new Response(JSON.stringify(bundle), { status: 200 });
      }
      if (url === '/api/west/natal') {
        const body = JSON.parse(String(init?.body ?? '{}'));
        return new Response(JSON.stringify(computeWestNatal(body)), { status: 200 });
      }
      if (url === '/api/west/transits') {
        const body = JSON.parse(String(init?.body ?? '{}'));
        return new Response(JSON.stringify(computeWestTransits(body)), { status: 200 });
      }
      if (url === '/api/west/synastry') {
        const body = JSON.parse(String(init?.body ?? '{}'));
        return new Response(JSON.stringify(computeWestSynastry(body)), { status: 200 });
      }
      return new Response('{}', { status: 200 });
    }),
  );
}

describe('Milestone B: Legacy Layout Removal, Back/Return Flow & Lazy WestApp', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    cleanup();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('never falls back to legacy Tổng Quan / Lá Số 12 Cung / Công Cụ layout when navigating from Studio -> / -> Quay lại lá số', async () => {
    stubFullApi();
    const castHash = new URL(serializeProfileToUrl(DEMO_PRESETS[0]!.profile, 3, { realm: 'tu-vi' })).hash;
    window.history.replaceState(null, '', `/vi/east${castHash}`);

    render(<App />);
    await screen.findByTestId('plain-reading-view', {}, { timeout: 5000 });

    // Navigate back to `/` via brand link (simulating screen recording path)
    const homeLink = screen.getByRole('link', { name: /VẬN MỆNH/i });
    fireEvent.click(homeLink);

    await waitFor(() => {
      expect(window.location.pathname).toBe('/');
    });
    const returnBtn = await screen.findByTestId('landing-continue-chart-btn');
    expect(returnBtn.textContent).toContain('Tiếp tục xem lá số hiện tại');
    expect(screen.queryByRole('navigation', { name: 'Điều hướng luận giải lá số' })).toBeNull();

    // Clicking "Tiếp tục xem lá số hiện tại" must return cleanly into StudioShell at /vi/east (NEVER legacy tabs!)
    fireEvent.click(returnBtn);
    await waitFor(() => {
      expect(window.location.pathname).toBe('/vi/east');
    });
    await screen.findByTestId('plain-reading-view', {}, { timeout: 5000 });
    expect(screen.queryByRole('navigation', { name: 'Điều hướng luận giải lá số' })).toBeNull();
  });

  it('switches from East Landing to /en/west, renders Preview Ephemeris, Natal Wheel, polar fallback, Transits & Synastry', async () => {
    stubFullApi();
    // UI-17 removed world-switch-west from primary East nav while preserving the /en/west route
    window.history.replaceState(null, '', '/en/west');

    render(<App />);
    expect(window.location.pathname).toBe('/en/west');

    await screen.findByTestId('west-app-root', {}, { timeout: 5000 });
    await screen.findByTestId('west-natal-wheel-svg', {}, { timeout: 5000 });

    // Real SVNEPH02 NASA JPL DE440s ephemeris badge must be displayed (never STUB_PREVIEW)
    expect(screen.queryByTestId('west-preview-ephemeris-badge')).toBeNull();
    expect(screen.getByTestId('west-jpl-ephemeris-badge').textContent).toContain('JPL DE440s');

    // Switch through Planets, 12 Houses, Aspects, Essential Dignities, Hellenistic tables
    const planetsTable = screen.getByTestId('west-planets-table');
    expect(planetsTable).toBeTruthy();
    // Wire JSON uses lowercase signs, but UI renders capitalized display sign labels
    const planetPosCells = Array.from(planetsTable.querySelectorAll('tbody tr td:nth-child(2)')).map(
      (td) => td.textContent?.trim() ?? '',
    );
    expect(planetPosCells.length).toBeGreaterThanOrEqual(10);
    for (const cell of planetPosCells) {
      expect(cell).toMatch(/\b(Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)$/);
    }
    fireEvent.click(screen.getByTestId('west-tab-houses'));
    expect(screen.getByTestId('west-houses-table')).toBeTruthy();
    fireEvent.click(screen.getByTestId('west-tab-aspects'));
    expect(screen.getByTestId('west-aspects-table')).toBeTruthy();
    fireEvent.click(screen.getByTestId('west-tab-dignities'));
    expect(screen.getByTestId('west-dignities-table')).toBeTruthy();
    fireEvent.click(screen.getByTestId('west-tab-hellenistic'));
    const hellenisticPanel = screen.getByTestId('west-hellenistic-panel');
    expect(hellenisticPanel).toBeTruthy();
    const lotPosCells = Array.from(hellenisticPanel.querySelectorAll('tbody tr td:nth-child(2)')).map(
      (td) => td.textContent?.trim() ?? '',
    );
    expect(lotPosCells.length).toBeGreaterThanOrEqual(2);
    for (const cell of lotPosCells) {
      expect(cell).toMatch(/\b(Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)$/);
    }

    // Clicking Tromsø (69.65°N) preset automatically triggers polar house fallback banner
    const shaBefore = screen.getByTestId('west-telemetry-sha256').textContent;
    fireEvent.click(screen.getByTestId('west-preset-tromso'));
    await screen.findByTestId('west-polar-fallback-banner', {}, { timeout: 5000 });
    expect(screen.getByTestId('west-polar-fallback-banner').textContent).toContain('whole_sign');
    expect(screen.getByTestId('west-telemetry-sha256').textContent).not.toBe(shaBefore);

    // Clearing latitude input keeps draft empty while editing instead of snapping to "0"
    const latInput = screen.getByTestId('west-input-lat') as HTMLInputElement;
    fireEvent.change(latInput, { target: { value: '' } });
    expect(latInput.value).toBe('');
    fireEvent.change(latInput, { target: { value: '-33.87' } });
    expect(latInput.value).toBe('-33.87');

    // Switch to Transits mode
    fireEvent.click(screen.getByTestId('west-mode-transits'));
    await screen.findByTestId('west-transits-panel', {}, { timeout: 5000 });

    // Switch to Synastry mode
    fireEvent.click(screen.getByTestId('west-mode-synastry'));
    await screen.findByTestId('west-synastry-panel', {}, { timeout: 5000 });

    // Switch back to East VI studio (/vi/east)
    fireEvent.click(screen.getByTestId('world-switch-east'));
    await waitFor(() => {
      expect(window.location.pathname).toBe('/vi/east');
    });
  });

  it('renders Rust west-v1 natal payload with lowercase signs and omitted optional lot formula cleanly', async () => {
    const baseNatal = computeWestNatal({
      name: 'Rust Wire Check',
      date: '1990-06-15',
      time: '14:30',
      tzOffsetMinutes: 0,
      latitudeDeg: 51.5074,
      longitudeDeg: -0.1278,
      houseSystem: 'placidus',
      zodiac: 'tropical',
      profectionYear: 2026,
    });
    const rustStyleNatal = {
      ...baseNatal,
      hellenistic: {
        ...baseNatal.hellenistic,
        lots: baseNatal.hellenistic.lots.map(({ formula: _omitted, ...rest }) => rest),
      },
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url === '/api/west/natal') {
          return new Response(JSON.stringify(rustStyleNatal), { status: 200 });
        }
        return new Response('{}', { status: 200 });
      }),
    );

    window.history.replaceState(null, '', '/en/west');
    render(<App />);
    await screen.findByTestId('west-natal-wheel-svg', {}, { timeout: 5000 });
    fireEvent.click(screen.getByTestId('west-tab-hellenistic'));
    const hellenisticPanel = await screen.findByTestId('west-hellenistic-panel');
    const formulaCells = Array.from(hellenisticPanel.querySelectorAll('tbody tr td:nth-child(4)')).map(
      (td) => td.textContent?.trim() ?? '',
    );
    expect(formulaCells.length).toBeGreaterThanOrEqual(2);
    expect(formulaCells.every((c) => c === '—')).toBe(true);
    const lotPosCells = Array.from(hellenisticPanel.querySelectorAll('tbody tr td:nth-child(2)')).map(
      (td) => td.textContent?.trim() ?? '',
    );
    for (const cell of lotPosCells) {
      expect(cell).toMatch(/\b(Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)$/);
    }
  });

  it('re-hydrates East Studio profile & realm on browser popstate without clobbering history URLs', async () => {
    stubFullApi();
    const hashA = new URL(serializeProfileToUrl(DEMO_PRESETS[0]!.profile, 3, { realm: 'tu-vi' })).hash;
    const hashB = new URL(serializeProfileToUrl(DEMO_PRESETS[1]!.profile, 3, { realm: 'bat-tu' })).hash;
    window.history.replaceState(null, '', `/vi/east${hashA}`);

    render(<App />);
    await screen.findByTestId('plain-reading-view', {}, { timeout: 5000 });
    expect(window.location.hash).toContain('y=1968');

    // Simulate browser Back/Forward landing on another /vi/east#... history entry
    act(() => {
      window.history.replaceState(null, '', `/vi/east${hashB}`);
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    await waitFor(() => {
      expect(window.location.hash).toContain(`y=${DEMO_PRESETS[1]!.profile.year}`);
      expect(window.location.hash).toContain('realm=bat-tu');
    });

    // Simulate popping back to Chart A (#...&realm=tu-vi)
    act(() => {
      window.history.replaceState(null, '', `/vi/east${hashA}`);
      window.dispatchEvent(new PopStateEvent('popstate'));
    });

    await screen.findByTestId('plain-reading-view', {}, { timeout: 5000 });
    expect(window.location.hash).toContain('y=1968');
    expect(window.location.hash).toContain('realm=tu-vi');
  });

  it('keeps NatalWheelSvg ASC/DSC/MC/IC labels inside 640x640 viewBox and clear of outer transit ring', async () => {
    stubFullApi();
    window.history.replaceState(null, '', '/en/west');
    render(<App />);

    const svg = await screen.findByTestId('west-natal-wheel-svg', {}, { timeout: 5000 });
    const assertLabelsClear = (expectOuterRing: boolean) => {
      const texts = Array.from(svg.querySelectorAll('text'));
      const angleLabels = texts.filter((t) => ['ASC', 'DSC', 'MC', 'IC'].includes(t.textContent?.trim() ?? ''));
      expect(angleLabels).toHaveLength(4);
      for (const lbl of angleLabels) {
        const x = Number(lbl.getAttribute('x'));
        const y = Number(lbl.getAttribute('y'));
        // Must have >= 12px margin inside 0..640 viewBox so 3-letter labels never clip
        expect(x).toBeGreaterThanOrEqual(12);
        expect(x).toBeLessThanOrEqual(628);
        expect(y).toBeGreaterThanOrEqual(12);
        expect(y).toBeLessThanOrEqual(628);
        if (expectOuterRing) {
          const distFromCenter = Math.hypot(x - 320, y - 320);
          // Outer ring sits at r=270 (circles r=11 -> outer edge 281), labels must clear it
          expect(distFromCenter).toBeGreaterThan(295);
        }
      }
    };

    assertLabelsClear(false);

    fireEvent.click(screen.getByTestId('west-mode-transits'));
    await screen.findByTestId('west-transits-panel', {}, { timeout: 5000 });
    assertLabelsClear(true);
  });
});
