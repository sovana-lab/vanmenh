import { useCallback, useEffect, useRef, useState } from 'react';
import './west.css';
import { handleRovingTabKeyDown } from '../lib/useDialogA11y';
import { BODY_GLYPHS, BODY_LABELS, NatalWheelSvg } from './NatalWheelSvg';
import {
  fetchWestNatal,
  fetchWestSynastry,
  fetchWestTransits,
  fetchWestVedic,
  WEST_CITY_PRESETS,
} from './westApi';
import {
  formatWestSignLabel,
  type JyotishAyanamsa,
  type JyotishChartResponse,
  type WestHouseSystem,
  type WestNatalRequest,
  type WestNatalResponse,
  type WestSynastryResponse,
  type WestTransitsResponse,
  type WestZodiacMode,
} from './westTypes';

type WestMode = 'natal' | 'transits' | 'synastry' | 'vedic';
type WestTableTab = 'planets' | 'houses' | 'aspects' | 'dignities' | 'hellenistic';

const WEST_MODE_ITEMS: ReadonlyArray<{ id: WestMode; label: string }> = [
  { id: 'natal', label: 'Natal Chart' },
  { id: 'transits', label: 'Transits' },
  { id: 'synastry', label: 'Synastry & Composite' },
  { id: 'vedic', label: 'Vedic · Jyotish' },
];

const WEST_TABLE_TABS: ReadonlyArray<{ id: WestTableTab; label: string }> = [
  { id: 'planets', label: 'Planets' },
  { id: 'houses', label: '12 Houses' },
  { id: 'aspects', label: 'Aspects' },
  { id: 'dignities', label: 'Essential Dignities' },
  { id: 'hellenistic', label: 'Hellenistic' },
];

const JYOTISH_AYANAMSA_OPTIONS: ReadonlyArray<{ id: JyotishAyanamsa; label: string }> = [
  { id: 'sidereal_lahiri', label: 'Lahiri (Chitra Paksha)' },
  { id: 'sidereal_raman', label: 'B.V. Raman' },
  { id: 'sidereal_krishnamurti', label: 'Krishnamurti (KP)' },
  { id: 'sidereal_fagan_bradley', label: 'Fagan–Bradley' },
  { id: 'sidereal_true_citra', label: 'True Citra' },
];

const SIGN_DISPLAY_NAMES: readonly string[] = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
];

const HOUSE_SYSTEM_OPTIONS: ReadonlyArray<{ id: WestHouseSystem; label: string }> = [
  { id: 'placidus', label: 'Placidus' },
  { id: 'whole_sign', label: 'Whole Sign' },
  { id: 'equal', label: 'Equal House' },
  { id: 'porphyry', label: 'Porphyry' },
  { id: 'koch', label: 'Koch' },
  { id: 'regiomontanus', label: 'Regiomontanus' },
  { id: 'campanus', label: 'Campanus' },
  { id: 'alcabitius', label: 'Alcabitius' },
  { id: 'topocentric', label: 'Topocentric' },
];

const DEFAULT_PERSON_A: WestNatalRequest = {
  name: 'London Observatory Reference',
  date: '1990-06-15',
  time: '14:30',
  tzOffsetMinutes: 0,
  latitudeDeg: 51.5074,
  longitudeDeg: -0.1278,
  houseSystem: 'placidus',
  zodiac: 'tropical',
  profectionYear: 2026,
};

const DEFAULT_PERSON_B: WestNatalRequest = {
  name: 'Partner Chart B',
  date: '1993-11-08',
  time: '09:15',
  tzOffsetMinutes: 420,
  latitudeDeg: 21.0278,
  longitudeDeg: 105.8342,
  houseSystem: 'placidus',
  zodiac: 'tropical',
  profectionYear: 2026,
};

function formatDms(degInSign: number): string {
  const whole = Math.floor(degInSign);
  const minFloat = (degInSign - whole) * 60;
  const mins = Math.floor(minFloat);
  return `${String(whole).padStart(2, '0')}°${String(mins).padStart(2, '0')}'`;
}

function formatSignDegree(absLon: number): string {
  const norm = ((absLon % 360) + 360) % 360;
  const idx = Math.floor(norm / 30) % 12;
  const deg = norm - idx * 30;
  return `${formatDms(deg)} ${SIGN_DISPLAY_NAMES[idx]!}`;
}

function parseNumericDraft(
  raw: string,
  min: number,
  max: number,
  integer = false,
): number | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed === '-' || trimmed === '+' || trimmed === '.' || trimmed === '-.') {
    return null;
  }
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  if (integer && !Number.isInteger(n)) return null;
  return n;
}

export interface WestAppProps {
  onSwitchToEast: () => void;
}

export function WestApp({ onSwitchToEast }: WestAppProps) {
  const [westTheme, setWestTheme] = useState<'observatory' | 'almanac'>('observatory');
  const [mode, setMode] = useState<WestMode>('natal');
  const [tableTab, setTableTab] = useState<WestTableTab>('planets');
  const [selectedBodyId, setSelectedBodyId] = useState<string | null>(null);

  const [personA, setPersonA] = useState<WestNatalRequest>(DEFAULT_PERSON_A);
  const [personB, setPersonB] = useState<WestNatalRequest>(DEFAULT_PERSON_B);
  const [draftsA, setDraftsA] = useState({
    tzOffsetMinutes: String(DEFAULT_PERSON_A.tzOffsetMinutes ?? 0),
    latitudeDeg: String(DEFAULT_PERSON_A.latitudeDeg),
    longitudeDeg: String(DEFAULT_PERSON_A.longitudeDeg),
    profectionYear: String(DEFAULT_PERSON_A.profectionYear ?? 2026),
  });
  const [draftsB, setDraftsB] = useState({
    tzOffsetMinutes: String(DEFAULT_PERSON_B.tzOffsetMinutes ?? 0),
    latitudeDeg: String(DEFAULT_PERSON_B.latitudeDeg),
    longitudeDeg: String(DEFAULT_PERSON_B.longitudeDeg),
  });
  const [transitDate, setTransitDate] = useState<string>('2026-12-08');
  const [transitTime, setTransitTime] = useState<string>('12:00');

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const prevTitle = document.title;
    document.title = 'SOVANA · WEST — Celestial Astrolabe & Hellenistic Studio';
    return () => {
      document.title = prevTitle;
    };
  }, []);

  const [natalData, setNatalData] = useState<WestNatalResponse | null>(null);
  const [transitsData, setTransitsData] = useState<WestTransitsResponse | null>(null);
  const [synastryData, setSynastryData] = useState<WestSynastryResponse | null>(null);
  const [vedicData, setVedicData] = useState<JyotishChartResponse | null>(null);
  const [vedicAyanamsa, setVedicAyanamsa] = useState<JyotishAyanamsa>('sidereal_lahiri');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [initialVedicTargetUtcIso] = useState<string>(() => new Date().toISOString());
  const vedicTargetUtcIsoRef = useRef<string>(initialVedicTargetUtcIso);

  const runCompute = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        if (mode === 'natal') {
          const res = await fetchWestNatal(personA, signal);
          if (!signal?.aborted) setNatalData(res);
        } else if (mode === 'transits') {
          const [natalRes, transitRes] = await Promise.all([
            fetchWestNatal(personA, signal),
            fetchWestTransits({ natal: personA, transitDate, transitTime }, signal),
          ]);
          if (!signal?.aborted) {
            setNatalData(natalRes);
            setTransitsData(transitRes);
          }
        } else if (mode === 'vedic') {
          const vedicRes = await fetchWestVedic(
            { ...personA, ayanamsa: vedicAyanamsa, targetUtcIso: vedicTargetUtcIsoRef.current },
            signal,
          );
          if (!signal?.aborted) {
            setVedicData(vedicRes);
          }
        } else {
          const synRes = await fetchWestSynastry({ personA, personB }, signal);
          if (!signal?.aborted) {
            setSynastryData(synRes);
            setNatalData(synRes.chartA);
          }
        }
      } catch (err) {
        if (!signal?.aborted) {
          setError(err instanceof Error ? err.message : 'Unable to compute Western chart.');
        }
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [mode, personA, personB, transitDate, transitTime, vedicAyanamsa],
  );

  useEffect(() => {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => {
      void runCompute(ctrl.signal);
    }, 120);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [runCompute]);

  const handleExplicitRecast = () => {
    if (mode === 'vedic') {
      vedicTargetUtcIsoRef.current = new Date().toISOString();
    }
    void runCompute();
  };

  const activeChart = mode === 'synastry' ? (synastryData?.chartA ?? natalData) : natalData;
  const activeSource =
    mode === 'vedic'
      ? (vedicData?.ephemerisSource ?? activeChart?.ephemerisSource)
      : mode === 'transits'
        ? (transitsData?.ephemerisSource ?? activeChart?.ephemerisSource)
        : mode === 'synastry'
          ? (synastryData?.ephemerisSource ?? activeChart?.ephemerisSource)
          : activeChart?.ephemerisSource;
  const activeEngine =
    mode === 'vedic'
      ? ((vedicData as (JyotishChartResponse & { engine?: string }) | null)?.engine ?? 'sovana-jyotish/v1')
      : mode === 'transits'
        ? (transitsData?.engine ?? activeChart?.engine ?? 'sovana-west/0.7.0')
        : mode === 'synastry'
          ? (synastryData?.engine ?? activeChart?.engine ?? 'sovana-west/0.7.0')
          : (activeChart?.engine ?? 'sovana-west/0.7.0');
  const isStubPreview = activeSource === 'STUB_PREVIEW';
  const selectedBody = activeChart?.bodies.find((b) => b.id === selectedBodyId) ?? null;

  const updatePersonA = (patch: Partial<WestNatalRequest>) => {
    setPersonA((prev) => ({ ...prev, ...patch }));
  };

  const updatePersonB = (patch: Partial<WestNatalRequest>) => {
    setPersonB((prev) => ({ ...prev, ...patch }));
  };

  return (
    <div
      className="west-app"
      data-world="west"
      data-west-theme={westTheme}
      data-testid="west-app-root"
      lang="en"
    >
      {/* Celestial Editorial Header */}
      <header className="west-header">
        <div className="west-header-inner">
          <div className="west-brand">
            <span className="west-astrolabe-mark" aria-hidden="true">
              ☉
            </span>
            <div>
              <h1 className="west-brand-title">SOVANA · WEST</h1>
              <div className="west-brand-sub">Celestial Astrolabe &amp; Hellenistic Studio</div>
            </div>
          </div>

          <div className="west-header-controls">
            {isStubPreview ? (
              <span
                className="west-preview-pill"
                data-testid="west-preview-ephemeris-badge"
                title="Preview ephemeris fallback."
              >
                <span aria-hidden="true">◉</span>
                <span>Preview Ephemeris</span>
              </span>
            ) : activeSource === 'SVNEPH02_JPL_DE440S' ? (
              <span
                className="west-preview-pill"
                data-testid="west-jpl-ephemeris-badge"
                title="Computed deterministically via Rust WASM SVNEPH02 (NASA JPL DE440s, < 1 arcsec)."
              >
                <span aria-hidden="true">✦</span>
                <span>JPL DE440s · SVNEPH02</span>
              </span>
            ) : null}

            <nav
              className="west-world-switcher"
              aria-label="Switch between East Vietnamese and West English workspaces"
              data-testid="world-switcher"
            >
              <a
                href="/"
                data-testid="world-switch-east"
                className="west-world-link"
                onClick={(e) => {
                  e.preventDefault();
                  onSwitchToEast();
                }}
              >
                East · VI
              </a>
              <a
                href="/en/west"
                data-testid="world-switch-west"
                aria-current="page"
                className="west-world-link active"
                onClick={(e) => e.preventDefault()}
              >
                West · EN
              </a>
            </nav>

            <button
              type="button"
              className="west-btn"
              data-testid="west-theme-toggle"
              onClick={() =>
                setWestTheme((t) => (t === 'observatory' ? 'almanac' : 'observatory'))
              }
            >
              {westTheme === 'observatory' ? 'Almanac Light' : 'Observatory Dark'}
            </button>
          </div>
        </div>
      </header>

      <main className="west-main">
        {/* Mode Switcher Bar */}
        <div className="west-mode-bar">
          <div className="west-tabs" role="tablist" aria-label="Western astrology modes">
            {WEST_MODE_ITEMS.map((item, idx) => (
              <button
                key={item.id}
                id={`west-mode-tab-${item.id}`}
                type="button"
                role="tab"
                data-testid={`west-mode-${item.id}`}
                aria-selected={mode === item.id}
                aria-controls="west-mode-tabpanel"
                tabIndex={mode === item.id ? 0 : -1}
                className={`west-tab ${mode === item.id ? 'active' : ''}`}
                onClick={() => setMode(item.id)}
                onKeyDown={(e) =>
                  handleRovingTabKeyDown(e, idx, WEST_MODE_ITEMS.length, (nextIdx) =>
                    setMode(WEST_MODE_ITEMS[nextIdx]!.id),
                  )
                }
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="west-btn west-btn-primary"
            data-testid="west-recompute-btn"
            onClick={handleExplicitRecast}
            disabled={loading}
          >
            {loading ? 'Computing…' : 'Recalculate Chart'}
          </button>
        </div>

        {/* Birth & Astronomical Input Panel */}
        <section className="west-card" aria-label="Chart parameters">
          <p className="west-kicker">
            {mode === 'synastry' ? 'Chart A · Primary Natal Coordinates' : 'Natal Coordinates & System'}
          </p>
          <div className="west-form-grid">
            <label className="west-field">
              <span className="west-label">Chart Name</span>
              <input
                type="text"
                className="west-input"
                data-testid="west-input-name"
                value={personA.name ?? ''}
                onChange={(e) => updatePersonA({ name: e.target.value })}
              />
            </label>
            <label className="west-field">
              <span className="west-label">Date (YYYY-MM-DD)</span>
              <input
                type="date"
                className="west-input west-mono"
                data-testid="west-input-date"
                value={personA.date}
                onChange={(e) => updatePersonA({ date: e.target.value })}
              />
            </label>
            <label className="west-field">
              <span className="west-label">Local Time (24h)</span>
              <input
                type="time"
                className="west-input west-mono"
                data-testid="west-input-time"
                value={personA.time}
                onChange={(e) => updatePersonA({ time: e.target.value })}
              />
            </label>
            <label className="west-field">
              <span className="west-label">UTC Offset (min)</span>
              <input
                type="number"
                className="west-input west-mono"
                data-testid="west-input-tz"
                min={-720}
                max={840}
                step={15}
                value={draftsA.tzOffsetMinutes}
                onChange={(e) => {
                  const raw = e.target.value;
                  setDraftsA((d) => ({ ...d, tzOffsetMinutes: raw }));
                  const parsed = parseNumericDraft(raw, -720, 840);
                  if (parsed !== null) updatePersonA({ tzOffsetMinutes: parsed });
                }}
                onBlur={() => {
                  if (parseNumericDraft(draftsA.tzOffsetMinutes, -720, 840) === null) {
                    setDraftsA((d) => ({ ...d, tzOffsetMinutes: String(personA.tzOffsetMinutes ?? 0) }));
                  }
                }}
              />
            </label>
            <label className="west-field">
              <span className="west-label">Latitude (°)</span>
              <input
                type="number"
                className="west-input west-mono"
                data-testid="west-input-lat"
                min={-89.99}
                max={89.99}
                step={0.01}
                value={draftsA.latitudeDeg}
                onChange={(e) => {
                  const raw = e.target.value;
                  setDraftsA((d) => ({ ...d, latitudeDeg: raw }));
                  const parsed = parseNumericDraft(raw, -89.99, 89.99);
                  if (parsed !== null) updatePersonA({ latitudeDeg: parsed });
                }}
                onBlur={() => {
                  if (parseNumericDraft(draftsA.latitudeDeg, -89.99, 89.99) === null) {
                    setDraftsA((d) => ({ ...d, latitudeDeg: String(personA.latitudeDeg) }));
                  }
                }}
              />
            </label>
            <label className="west-field">
              <span className="west-label">Longitude (°)</span>
              <input
                type="number"
                className="west-input west-mono"
                data-testid="west-input-lon"
                min={-180}
                max={180}
                step={0.01}
                value={draftsA.longitudeDeg}
                onChange={(e) => {
                  const raw = e.target.value;
                  setDraftsA((d) => ({ ...d, longitudeDeg: raw }));
                  const parsed = parseNumericDraft(raw, -180, 180);
                  if (parsed !== null) updatePersonA({ longitudeDeg: parsed });
                }}
                onBlur={() => {
                  if (parseNumericDraft(draftsA.longitudeDeg, -180, 180) === null) {
                    setDraftsA((d) => ({ ...d, longitudeDeg: String(personA.longitudeDeg) }));
                  }
                }}
              />
            </label>
            <label className="west-field">
              <span className="west-label">House System</span>
              <select
                className="west-select"
                data-testid="west-input-houses"
                value={personA.houseSystem ?? 'placidus'}
                onChange={(e) => updatePersonA({ houseSystem: e.target.value as WestHouseSystem })}
              >
                {HOUSE_SYSTEM_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="west-field">
              <span className="west-label">Zodiac</span>
              <select
                className="west-select"
                data-testid="west-input-zodiac"
                value={personA.zodiac ?? 'tropical'}
                onChange={(e) => updatePersonA({ zodiac: e.target.value as WestZodiacMode })}
              >
                <option value="tropical">Tropical</option>
                <option value="sidereal">Sidereal (Lahiri)</option>
              </select>
            </label>
            <label className="west-field">
              <span className="west-label">Profection Year</span>
              <input
                type="number"
                className="west-input west-mono"
                data-testid="west-input-profection-year"
                min={1800}
                max={2200}
                value={draftsA.profectionYear}
                onChange={(e) => {
                  const raw = e.target.value;
                  setDraftsA((d) => ({ ...d, profectionYear: raw }));
                  const parsed = parseNumericDraft(raw, 1800, 2200, true);
                  if (parsed !== null) updatePersonA({ profectionYear: parsed });
                }}
                onBlur={() => {
                  if (parseNumericDraft(draftsA.profectionYear, 1800, 2200, true) === null) {
                    setDraftsA((d) => ({ ...d, profectionYear: String(personA.profectionYear ?? 2026) }));
                  }
                }}
              />
            </label>
          </div>

          {/* City Quick Presets including Polar Latitude */}
          <div className="west-preset-row" aria-label="Quick city presets">
            {WEST_CITY_PRESETS.map((city) => {
              const active =
                Math.abs(personA.latitudeDeg - city.latitudeDeg) < 0.05 &&
                Math.abs(personA.longitudeDeg - city.longitudeDeg) < 0.05;
              return (
                <button
                  key={city.id}
                  type="button"
                  data-testid={`west-preset-${city.id}`}
                  className={`west-chip ${active ? 'active' : ''}`}
                  onClick={() => {
                    updatePersonA({
                      name: city.label,
                      latitudeDeg: city.latitudeDeg,
                      longitudeDeg: city.longitudeDeg,
                      tzOffsetMinutes: city.tzOffsetMinutes,
                    });
                    setDraftsA((d) => ({
                      ...d,
                      latitudeDeg: String(city.latitudeDeg),
                      longitudeDeg: String(city.longitudeDeg),
                      tzOffsetMinutes: String(city.tzOffsetMinutes),
                    }));
                  }}
                >
                  <span>{city.label}</span>
                  {city.note && <span className="west-badge west-badge-gold">{city.note}</span>}
                </button>
              );
            })}
          </div>

          {/* Transit Date/Time Controls */}
          {mode === 'transits' && (
            <div style={{ marginTop: '0.9rem', paddingTop: '0.85rem', borderTop: '1px solid var(--west-border)' }}>
              <p className="west-kicker">Transit Epoch (UTC)</p>
              <div className="west-form-grid">
                <label className="west-field">
                  <span className="west-label">Transit Date (UTC)</span>
                  <input
                    type="date"
                    className="west-input west-mono"
                    data-testid="west-transit-date"
                    value={transitDate}
                    onChange={(e) => setTransitDate(e.target.value)}
                  />
                </label>
                <label className="west-field">
                  <span className="west-label">Transit Time (UTC)</span>
                  <input
                    type="time"
                    className="west-input west-mono"
                    data-testid="west-transit-time"
                    value={transitTime}
                    onChange={(e) => setTransitTime(e.target.value)}
                  />
                </label>
              </div>
            </div>
          )}

          {/* Synastry Partner B Controls */}
          {mode === 'synastry' && (
            <div style={{ marginTop: '0.9rem', paddingTop: '0.85rem', borderTop: '1px solid var(--west-border)' }}>
              <p className="west-kicker">Chart B · Partner Coordinates</p>
              <div className="west-form-grid">
                <label className="west-field">
                  <span className="west-label">Partner Name</span>
                  <input
                    type="text"
                    className="west-input"
                    value={personB.name ?? ''}
                    onChange={(e) => updatePersonB({ name: e.target.value })}
                  />
                </label>
                <label className="west-field">
                  <span className="west-label">Date</span>
                  <input
                    type="date"
                    className="west-input west-mono"
                    data-testid="west-personb-date"
                    value={personB.date}
                    onChange={(e) => updatePersonB({ date: e.target.value })}
                  />
                </label>
                <label className="west-field">
                  <span className="west-label">Local Time</span>
                  <input
                    type="time"
                    className="west-input west-mono"
                    value={personB.time}
                    onChange={(e) => updatePersonB({ time: e.target.value })}
                  />
                </label>
                <label className="west-field">
                  <span className="west-label">UTC Offset (min)</span>
                  <input
                    type="number"
                    className="west-input west-mono"
                    value={draftsB.tzOffsetMinutes}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setDraftsB((d) => ({ ...d, tzOffsetMinutes: raw }));
                      const parsed = parseNumericDraft(raw, -720, 840);
                      if (parsed !== null) updatePersonB({ tzOffsetMinutes: parsed });
                    }}
                    onBlur={() => {
                      if (parseNumericDraft(draftsB.tzOffsetMinutes, -720, 840) === null) {
                        setDraftsB((d) => ({ ...d, tzOffsetMinutes: String(personB.tzOffsetMinutes ?? 0) }));
                      }
                    }}
                  />
                </label>
                <label className="west-field">
                  <span className="west-label">Latitude (°)</span>
                  <input
                    type="number"
                    className="west-input west-mono"
                    step={0.01}
                    value={draftsB.latitudeDeg}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setDraftsB((d) => ({ ...d, latitudeDeg: raw }));
                      const parsed = parseNumericDraft(raw, -89.99, 89.99);
                      if (parsed !== null) updatePersonB({ latitudeDeg: parsed });
                    }}
                    onBlur={() => {
                      if (parseNumericDraft(draftsB.latitudeDeg, -89.99, 89.99) === null) {
                        setDraftsB((d) => ({ ...d, latitudeDeg: String(personB.latitudeDeg) }));
                      }
                    }}
                  />
                </label>
                <label className="west-field">
                  <span className="west-label">Longitude (°)</span>
                  <input
                    type="number"
                    className="west-input west-mono"
                    step={0.01}
                    value={draftsB.longitudeDeg}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setDraftsB((d) => ({ ...d, longitudeDeg: raw }));
                      const parsed = parseNumericDraft(raw, -180, 180);
                      if (parsed !== null) updatePersonB({ longitudeDeg: parsed });
                    }}
                    onBlur={() => {
                      if (parseNumericDraft(draftsB.longitudeDeg, -180, 180) === null) {
                        setDraftsB((d) => ({ ...d, longitudeDeg: String(personB.longitudeDeg) }));
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          )}
        </section>

        {error && (
          <div className="west-error" role="alert" data-testid="west-error-banner">
            <strong>Calculation Error:</strong> {error}
          </div>
        )}

        {/* Polar Latitude Automatic House Fallback Banner */}
        {activeChart?.houses.houseFallbackApplied && (
          <div
            className="west-polar-banner"
            role="status"
            data-testid="west-polar-fallback-banner"
          >
            <div>
              <strong>Polar Latitude Fallback Active (|lat| ≥ 66.55°):</strong> Requested{' '}
              <code className="west-mono">{activeChart.houses.requestedSystem}</code> automatically
              fell back to <code className="west-mono">{activeChart.houses.effectiveSystem}</code>.
            </div>
            <span className="west-badge west-badge-gold">
              {activeChart.houses.fallbackReason ?? 'POLAR_LATITUDE_QUADRANT_UNDEFINED'}
            </span>
          </div>
        )}

        <div
          id="west-mode-tabpanel"
          role="tabpanel"
          aria-labelledby={`west-mode-tab-${mode}`}
          className="west-mode-tabpanel"
        >
          {mode !== 'vedic' && !activeChart && (
            <section
              className="west-card west-empty-state"
              data-testid="west-chart-state"
              aria-live="polite"
              aria-busy={loading}
            >
              {loading ? (
                <>
                  <strong>Computing Western Ephemeris…</strong>
                  <span>Calculating planetary longitudes, house cusps, aspects, and Hellenistic lots.</span>
                </>
              ) : (
                <>
                  <strong>No chart computed yet</strong>
                  <span>
                    Adjust birth coordinates above or select Recalculate Chart to render the wheel and tables.
                  </span>
                </>
              )}
            </section>
          )}

        {/* Astronomical Telemetry Bar */}
        {activeChart && mode !== 'vedic' && (
          <section className="west-telemetry-grid" aria-label="Astronomical telemetry">
            <div className="west-telemetry-item">
              <div className="west-telemetry-label">JD (UT / TT)</div>
              <div className="west-telemetry-value" data-testid="west-telemetry-jd">
                {activeChart.julianDayUt.toFixed(4)}
              </div>
            </div>
            <div className="west-telemetry-item">
              <div className="west-telemetry-label">ΔT / Obliquity</div>
              <div className="west-telemetry-value">
                {activeChart.deltaTSeconds.toFixed(1)}s · {activeChart.obliquityTrueDeg.toFixed(3)}°
              </div>
            </div>
            <div className="west-telemetry-item">
              <div className="west-telemetry-label">GMST / LST</div>
              <div className="west-telemetry-value">
                {activeChart.gmstDeg.toFixed(2)}° / {activeChart.lstDeg.toFixed(2)}°
              </div>
            </div>
            <div className="west-telemetry-item">
              <div className="west-telemetry-label">Ascendant / MC</div>
              <div className="west-telemetry-value" data-testid="west-telemetry-angles">
                {formatSignDegree(activeChart.angles.ascDeg)} · {formatSignDegree(activeChart.angles.mcDeg)}
              </div>
            </div>
            <div className="west-telemetry-item">
              <div className="west-telemetry-label">Sect · Zodiac</div>
              <div className="west-telemetry-value">
                {activeChart.sect === 'day' ? 'Diurnal (Day)' : 'Nocturnal (Night)'} ·{' '}
                {activeChart.zodiac === 'sidereal'
                  ? `Sidereal (${activeChart.ayanamsaDeg.toFixed(2)}°)`
                  : 'Tropical'}
              </div>
            </div>
            <div className="west-telemetry-item">
              <div className="west-telemetry-label">RFC 8785 SHA-256</div>
              <div className="west-telemetry-value" data-testid="west-telemetry-sha256">
                {activeChart.sha256.slice(0, 14)}…
              </div>
            </div>
          </section>
        )}

        {/* Main Workspace: Interactive Wheel + Structured Tables */}
        {activeChart && mode !== 'vedic' && (
          <div className="west-workspace-grid">
            {/* Left Column: Interactive SVG Wheel */}
            <section className="west-card west-wheel-wrap" aria-label="Interactive natal wheel">
              <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <div>
                  <p className="west-kicker">Interactive Astrolabe Wheel</p>
                  <h2 className="west-section-title" style={{ marginBottom: 0 }}>
                    {personA.name || 'Natal Chart'}
                  </h2>
                </div>
                {selectedBody && (
                  <button
                    type="button"
                    className="west-chip active"
                    onClick={() => setSelectedBodyId(null)}
                  >
                    Clear {BODY_LABELS[selectedBody.id] ?? selectedBody.id} filter ×
                  </button>
                )}
              </div>

              <NatalWheelSvg
                chart={activeChart}
                outerBodies={
                  mode === 'transits'
                    ? transitsData?.transitBodies
                    : mode === 'synastry'
                      ? synastryData?.chartB.bodies
                      : undefined
                }
                outerLabel={mode === 'transits' ? 'Transit' : 'Chart B'}
                selectedBodyId={selectedBodyId}
                onSelectBody={setSelectedBodyId}
              />

              {/* Selected Body Inspector Strip */}
              {selectedBody ? (
                <div
                  style={{
                    width: '100%',
                    borderRadius: '10px',
                    border: '1px solid var(--west-border-strong)',
                    background: 'var(--west-bg-recessed)',
                    padding: '0.75rem 0.9rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <strong>
                      {BODY_GLYPHS[selectedBody.id]} {BODY_LABELS[selectedBody.id] ?? selectedBody.id} —{' '}
                      {formatDms(selectedBody.degreeInSign)} {formatWestSignLabel(selectedBody.sign)} (House {selectedBody.house})
                    </strong>
                    <span className="west-mono" style={{ color: 'var(--west-gold-ink)', fontSize: '0.82rem' }}>
                      Dignity {selectedBody.dignities.essentialScore >= 0 ? '+' : ''}
                      {selectedBody.dignities.essentialScore}
                    </span>
                  </div>
                  <div className="west-badge-row" style={{ marginTop: '0.4rem' }}>
                    <span className="west-badge">Speed {selectedBody.speedLonDegPerDay.toFixed(3)}°/d</span>
                    <span className="west-badge">Decl {selectedBody.declinationDeg.toFixed(2)}°</span>
                    {selectedBody.isRetrograde && <span className="west-badge west-badge-rose">Retrograde</span>}
                    {selectedBody.isStationary && <span className="west-badge west-badge-gold">Stationary</span>}
                    {selectedBody.isOutOfBounds && <span className="west-badge west-badge-azure">Out of Bounds</span>}
                    {selectedBody.dignities.tags.map((tag) => (
                      <span key={tag} className="west-badge west-badge-emerald">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--west-ink-muted)', textAlign: 'center' }}>
                  Click any planet glyph on the wheel to isolate its aspect chords and inspect dignity telemetry.
                </p>
              )}
            </section>

            {/* Right Column: Mode-Specific Analysis Tables */}
            <section className="west-card" aria-label="Astrological data tables">
              {mode === 'natal' && (
                <>
                  <div className="west-tabs" role="tablist" aria-label="Natal analysis panels" style={{ marginBottom: '0.9rem' }}>
                    {WEST_TABLE_TABS.map((t, idx) => (
                      <button
                        key={t.id}
                        id={`west-natal-tab-${t.id}`}
                        type="button"
                        role="tab"
                        data-testid={`west-tab-${t.id}`}
                        aria-selected={tableTab === t.id}
                        aria-controls="west-natal-tabpanel"
                        tabIndex={tableTab === t.id ? 0 : -1}
                        className={`west-tab ${tableTab === t.id ? 'active' : ''}`}
                        onClick={() => setTableTab(t.id)}
                        onKeyDown={(e) =>
                          handleRovingTabKeyDown(e, idx, WEST_TABLE_TABS.length, (nextIdx) =>
                            setTableTab(WEST_TABLE_TABS[nextIdx]!.id),
                          )
                        }
                      >
                        {t.id === 'aspects' ? `${t.label} (${activeChart.aspects.length})` : t.label}
                      </button>
                    ))}
                  </div>

                  <div
                    id="west-natal-tabpanel"
                    role="tabpanel"
                    aria-labelledby={`west-natal-tab-${tableTab}`}
                  >
                  {tableTab === 'planets' && (
                    <div className="west-table-wrap" data-testid="west-planets-table">
                      <table className="west-table">
                        <thead>
                          <tr>
                            <th>Body</th>
                            <th>Position</th>
                            <th>House</th>
                            <th>Speed</th>
                            <th>Decl.</th>
                            <th>Flags</th>
                          </tr>
                        </thead>
                        <tbody>
                          {activeChart.bodies.map((b) => {
                            const isSelected = selectedBodyId === b.id;
                            const toggleBody = () => setSelectedBodyId(isSelected ? null : b.id);
                            return (
                              <tr
                                key={b.id}
                                tabIndex={0}
                                className={`west-planet-row ${isSelected ? 'is-selected' : ''}`}
                                data-selected={isSelected ? 'true' : 'false'}
                                aria-label={`Select ${BODY_LABELS[b.id] ?? b.id} in ${formatWestSignLabel(b.sign)}, House ${b.house}`}
                                onClick={toggleBody}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    toggleBody();
                                  }
                                }}
                                style={{ cursor: 'pointer' }}
                              >
                                <td>
                                  <strong>
                                    {BODY_GLYPHS[b.id]} {BODY_LABELS[b.id] ?? b.id}
                                  </strong>
                                </td>
                                <td className="west-mono">
                                  {formatDms(b.degreeInSign)} {formatWestSignLabel(b.sign)}
                                </td>
                                <td className="west-mono">H{b.house}</td>
                                <td className="west-mono">{b.speedLonDegPerDay.toFixed(3)}°</td>
                                <td className="west-mono">{b.declinationDeg.toFixed(2)}°</td>
                                <td>
                                  <div className="west-badge-row">
                                    {b.isRetrograde && <span className="west-badge west-badge-rose">Rx</span>}
                                    {b.isStationary && <span className="west-badge west-badge-gold">Stat</span>}
                                    {b.isOutOfBounds && <span className="west-badge west-badge-azure">OOB</span>}
                                    {!b.isRetrograde && !b.isStationary && !b.isOutOfBounds && (
                                      <span className="west-badge">Direct</span>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {tableTab === 'houses' && (
                    <div className="west-table-wrap" data-testid="west-houses-table">
                      <p style={{ marginTop: 0, fontSize: '0.82rem', color: 'var(--west-ink-secondary)' }}>
                        Requested: <strong className="west-mono">{activeChart.houses.requestedSystem}</strong> · Effective:{' '}
                        <strong className="west-mono">{activeChart.houses.effectiveSystem}</strong>
                        {activeChart.houses.houseFallbackApplied ? ' (Polar Fallback)' : ''}
                      </p>
                      <table className="west-table">
                        <thead>
                          <tr>
                            <th>House</th>
                            <th>Cusp Sign</th>
                            <th>Absolute °</th>
                            <th>Occupants</th>
                          </tr>
                        </thead>
                        <tbody>
                          {activeChart.houses.cuspsDeg.map((cusp, idx) => {
                            const hNum = idx + 1;
                            const occupants = activeChart.bodies.filter((b) => b.house === hNum);
                            return (
                              <tr key={hNum}>
                                <td className="west-mono">
                                  <strong>House {hNum}</strong>
                                  {hNum === 1 ? ' (ASC)' : hNum === 4 ? ' (IC)' : hNum === 7 ? ' (DSC)' : hNum === 10 ? ' (MC)' : ''}
                                </td>
                                <td className="west-mono">{formatSignDegree(cusp)}</td>
                                <td className="west-mono">{cusp.toFixed(2)}°</td>
                                <td>
                                  <div className="west-badge-row">
                                    {occupants.length > 0 ? (
                                      occupants.map((occ) => (
                                        <span key={occ.id} className="west-badge west-badge-gold">
                                          {BODY_GLYPHS[occ.id]} {BODY_LABELS[occ.id] ?? occ.id}
                                        </span>
                                      ))
                                    ) : (
                                      <span style={{ color: 'var(--west-ink-muted)' }}>—</span>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {tableTab === 'aspects' && (
                    <div className="west-table-wrap" data-testid="west-aspects-table">
                      <table className="west-table">
                        <thead>
                          <tr>
                            <th>Pair</th>
                            <th>Aspect</th>
                            <th>Orb</th>
                            <th>Motion</th>
                            <th>Sign</th>
                          </tr>
                        </thead>
                        <tbody>
                          {activeChart.aspects.length === 0 ? (
                            <tr data-testid="west-aspects-empty">
                              <td colSpan={5} className="west-empty-cell">
                                No major natal aspects detected within configured orbs.
                              </td>
                            </tr>
                          ) : (
                            activeChart.aspects.map((asp, idx) => (
                              <tr key={`${asp.bodyA}-${asp.bodyB}-${idx}`}>
                                <td>
                                  {BODY_GLYPHS[asp.bodyA]} {BODY_LABELS[asp.bodyA] ?? asp.bodyA} —{' '}
                                  {BODY_GLYPHS[asp.bodyB]} {BODY_LABELS[asp.bodyB] ?? asp.bodyB}
                                </td>
                                <td>
                                  <span
                                    className={`west-badge ${
                                      asp.aspect === 'trine' || asp.aspect === 'sextile'
                                        ? 'west-badge-emerald'
                                        : asp.aspect === 'square' || asp.aspect === 'opposition'
                                          ? 'west-badge-rose'
                                          : 'west-badge-gold'
                                    }`}
                                  >
                                    {asp.aspect} ({asp.exactAngleDeg}°)
                                  </span>
                                </td>
                                <td className="west-mono">{asp.orbDeg.toFixed(2)}°</td>
                                <td>
                                  <span className={`west-badge ${asp.applying ? 'west-badge-azure' : ''}`}>
                                    {asp.applying ? 'Applying' : 'Separating'}
                                  </span>
                                </td>
                                <td>
                                  {asp.outOfSign ? (
                                    <span className="west-badge west-badge-rose">Out of Sign</span>
                                  ) : (
                                    <span className="west-badge">In Sign</span>
                                  )}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {tableTab === 'dignities' && (
                    <div className="west-table-wrap" data-testid="west-dignities-table">
                      <table className="west-table">
                        <thead>
                          <tr>
                            <th>Body</th>
                            <th>Placement</th>
                            <th>Score</th>
                            <th>Essential Tags</th>
                          </tr>
                        </thead>
                        <tbody>
                          {activeChart.bodies.map((b) => (
                            <tr key={b.id}>
                              <td>
                                <strong>
                                  {BODY_GLYPHS[b.id]} {BODY_LABELS[b.id] ?? b.id}
                                </strong>
                              </td>
                              <td className="west-mono">
                                {formatDms(b.degreeInSign)} {formatWestSignLabel(b.sign)}
                              </td>
                              <td className="west-mono">
                                <span
                                  className={`west-badge ${
                                    b.dignities.essentialScore > 0
                                      ? 'west-badge-emerald'
                                      : b.dignities.essentialScore < 0
                                        ? 'west-badge-rose'
                                        : ''
                                  }`}
                                >
                                  {b.dignities.essentialScore > 0 ? '+' : ''}
                                  {b.dignities.essentialScore}
                                </span>
                              </td>
                              <td>
                                <div className="west-badge-row">
                                  {b.dignities.tags.map((tag) => (
                                    <span key={tag} className="west-badge west-badge-gold">
                                      {tag}
                                    </span>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {tableTab === 'hellenistic' && (
                    <div data-testid="west-hellenistic-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div className="west-profection-box">
                        <p className="west-kicker">Annual Profection ({personA.profectionYear ?? 2026})</p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'baseline' }}>
                          <div>
                            <div className="west-telemetry-label">Age</div>
                            <div className="west-telemetry-value">{activeChart.hellenistic.annualProfection.age} yrs</div>
                          </div>
                          <div>
                            <div className="west-telemetry-label">Profected House</div>
                            <div className="west-telemetry-value">
                              House {activeChart.hellenistic.annualProfection.profectedHouse}
                            </div>
                          </div>
                          <div>
                            <div className="west-telemetry-label">Profected Sign</div>
                            <div className="west-telemetry-value">
                              {formatWestSignLabel(activeChart.hellenistic.annualProfection.profectedSign)}
                            </div>
                          </div>
                          <div>
                            <div className="west-telemetry-label">Lord of the Year</div>
                            <div className="west-telemetry-value" style={{ color: 'var(--west-gold-ink)' }}>
                              {BODY_GLYPHS[activeChart.hellenistic.annualProfection.lordOfTheYear]}{' '}
                              {BODY_LABELS[activeChart.hellenistic.annualProfection.lordOfTheYear] ??
                                activeChart.hellenistic.annualProfection.lordOfTheYear}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="west-table-wrap">
                        <table className="west-table">
                          <thead>
                            <tr>
                              <th>Arabic / Hellenistic Lot</th>
                              <th>Position</th>
                              <th>House</th>
                              <th>Sect Formula ({activeChart.sect})</th>
                            </tr>
                          </thead>
                          <tbody>
                            {activeChart.hellenistic.lots.map((lot) => (
                              <tr key={lot.id}>
                                <td><strong>{lot.name}</strong></td>
                                <td className="west-mono">
                                  {formatDms(lot.degreeInSign)} {formatWestSignLabel(lot.sign)}
                                </td>
                                <td className="west-mono">H{lot.house}</td>
                                <td className="west-mono" style={{ color: 'var(--west-ink-secondary)' }}>
                                  {lot.formula ?? '—'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                  </div>
                </>
              )}

              {mode === 'transits' && (
                transitsData ? (
                  <div data-testid="west-transits-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                      <p className="west-kicker">Transit Snapshot · {transitsData.transitUtcIso}</p>
                      <h2 className="west-section-title">Natal-to-Transit Aspects ({transitsData.natalToTransitAspects.length})</h2>
                    </div>

                    <div className="west-table-wrap">
                      <table className="west-table">
                        <thead>
                          <tr>
                            <th>Transit Body</th>
                            <th>Aspect</th>
                            <th>Natal Body</th>
                            <th>Orb</th>
                            <th>Motion</th>
                          </tr>
                        </thead>
                        <tbody>
                          {transitsData.natalToTransitAspects.length === 0 ? (
                            <tr data-testid="west-transits-aspects-empty">
                              <td colSpan={5} className="west-empty-cell">
                                No natal-to-transit aspects detected for this epoch.
                              </td>
                            </tr>
                          ) : (
                            transitsData.natalToTransitAspects.slice(0, 24).map((asp, idx) => (
                              <tr key={`tr-${asp.bodyA}-${asp.bodyB}-${idx}`}>
                                <td>
                                  {BODY_GLYPHS[asp.bodyA]} {BODY_LABELS[asp.bodyA] ?? asp.bodyA}
                                </td>
                                <td>
                                  <span className="west-badge west-badge-azure">{asp.aspect}</span>
                                </td>
                                <td>
                                  {BODY_GLYPHS[asp.bodyB]} {BODY_LABELS[asp.bodyB] ?? asp.bodyB}
                                </td>
                                <td className="west-mono">{asp.orbDeg.toFixed(2)}°</td>
                                <td>
                                  <span className="west-badge">{asp.applying ? 'Applying' : 'Separating'}</span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div>
                      <p className="west-kicker">Transit Positions in Natal Houses</p>
                      <div className="west-table-wrap">
                        <table className="west-table">
                          <thead>
                            <tr>
                              <th>Transit Body</th>
                              <th>Position</th>
                              <th>Natal House</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {transitsData.transitBodies.map((tb) => (
                              <tr key={tb.id}>
                                <td>
                                  {BODY_GLYPHS[tb.id]} {BODY_LABELS[tb.id] ?? tb.id}
                                </td>
                                <td className="west-mono">
                                  {formatDms(tb.degreeInSign)} {formatWestSignLabel(tb.sign)}
                                </td>
                                <td className="west-mono">H{tb.house}</td>
                                <td>
                                  {tb.isRetrograde ? (
                                    <span className="west-badge west-badge-rose">Rx</span>
                                  ) : (
                                    <span className="west-badge">Direct</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    className="west-empty-state"
                    data-testid="west-transits-state"
                    aria-live="polite"
                    aria-busy={loading}
                  >
                    {loading ? (
                      <>
                        <strong>Computing Transit Overlay…</strong>
                        <span>Calculating transit positions and natal-to-transit aspect chords.</span>
                      </>
                    ) : (
                      <>
                        <strong>Transit overlay not yet computed</strong>
                        <span>Adjust the transit epoch or select Recalculate Chart to load transits.</span>
                      </>
                    )}
                  </div>
                )
              )}

              {mode === 'synastry' && (
                synastryData ? (
                  <div data-testid="west-synastry-panel" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div>
                      <p className="west-kicker">Bi-Wheel Comparison</p>
                      <h2 className="west-section-title">
                        Inter-Chart Aspects ({synastryData.interAspects.length})
                      </h2>
                    </div>

                    <div className="west-table-wrap">
                      <table className="west-table">
                        <thead>
                          <tr>
                            <th>Chart A</th>
                            <th>Aspect</th>
                            <th>Chart B</th>
                            <th>Orb</th>
                          </tr>
                        </thead>
                        <tbody>
                          {synastryData.interAspects.length === 0 ? (
                            <tr data-testid="west-synastry-aspects-empty">
                              <td colSpan={4} className="west-empty-cell">
                                No inter-chart aspects detected between Chart A and Chart B.
                              </td>
                            </tr>
                          ) : (
                            synastryData.interAspects.slice(0, 24).map((asp, idx) => (
                              <tr key={`syn-${asp.bodyA}-${asp.bodyB}-${idx}`}>
                                <td>
                                  {BODY_GLYPHS[asp.bodyA]} {BODY_LABELS[asp.bodyA] ?? asp.bodyA}
                                </td>
                                <td>
                                  <span className="west-badge west-badge-gold">{asp.aspect}</span>
                                </td>
                                <td>
                                  {BODY_GLYPHS[asp.bodyB]} {BODY_LABELS[asp.bodyB] ?? asp.bodyB}
                                </td>
                                <td className="west-mono">{asp.orbDeg.toFixed(2)}°</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div>
                      <p className="west-kicker">Composite Midpoints</p>
                      <div className="west-table-wrap">
                        <table className="west-table">
                          <thead>
                            <tr>
                              <th>Body</th>
                              <th>Composite Position</th>
                              <th>Composite House</th>
                            </tr>
                          </thead>
                          <tbody>
                            {synastryData.compositeMidpoints.map((mp) => (
                              <tr key={mp.id}>
                                <td>
                                  {BODY_GLYPHS[mp.id]} {BODY_LABELS[mp.id] ?? mp.id}
                                </td>
                                <td className="west-mono">
                                  {formatDms(mp.degreeInSign)} {formatWestSignLabel(mp.sign)}
                                </td>
                                <td className="west-mono">{mp.house ? `H${mp.house}` : '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    className="west-empty-state"
                    data-testid="west-synastry-state"
                    aria-live="polite"
                    aria-busy={loading}
                  >
                    {loading ? (
                      <>
                        <strong>Computing Synastry &amp; Composite…</strong>
                        <span>Calculating bi-wheel inter-chart aspects and composite midpoints.</span>
                      </>
                    ) : (
                      <>
                        <strong>Synastry comparison not yet computed</strong>
                        <span>Verify Chart B coordinates or select Recalculate Chart to compare charts.</span>
                      </>
                    )}
                  </div>
                )
              )}
            </section>
          </div>
        )}

        {/* Vedic / Jyotish View (D1 Rashi · 27 Nakshatras · D9 Navamsa · D10 Dasamsa · Vimshottari Dasha) */}
        {mode === 'vedic' && (
          <section className="west-card" data-testid="west-vedic-panel" aria-label="Jyotish Vedic Astrology Chart">
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '0.9rem' }}>
              <div>
                <p className="west-kicker" style={{ marginBottom: '0.2rem' }}>
                  JYOTISH · SIDEREAL VEDIC ASTROLOGY (D1 · D9 · D10 · VIMSHOTTARI DASHA)
                </p>
                {vedicData && (
                  <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--west-ink-secondary)' }}>
                    Lagna: <strong style={{ color: 'var(--west-ink)' }}>{vedicData.lagna.rashiName}</strong> (
                    {formatWestSignLabel(vedicData.lagna.signEn)} {formatDms(vedicData.lagna.degreeInSign)}) ·{' '}
                    {vedicData.lagna.nakshatraName} Pada {vedicData.lagna.pada} · Ayanamsa{' '}
                    <span className="west-mono">{vedicData.ayanamsaDeg.toFixed(4)}°</span>
                  </p>
                )}
              </div>
              <label className="west-field" style={{ minWidth: '200px' }}>
                <span className="west-label">Sidereal Ayanamsa</span>
                <select
                  className="west-select"
                  data-testid="west-vedic-ayanamsa"
                  value={vedicAyanamsa}
                  onChange={(e) => setVedicAyanamsa(e.target.value as JyotishAyanamsa)}
                >
                  {JYOTISH_AYANAMSA_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {vedicData ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                {/* Active Vimshottari Dasha Highlight */}
                <div
                  style={{
                    borderRadius: '10px',
                    border: '1px solid var(--west-border-strong)',
                    background: 'var(--west-bg-recessed)',
                    padding: '0.8rem 0.95rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    gap: '0.6rem',
                  }}
                >
                  <div>
                    <p className="west-kicker" style={{ marginBottom: '0.15rem' }}>
                      Active Vimshottari Dasha
                    </p>
                    <strong style={{ fontSize: '0.95rem' }}>
                      {vedicData.vimshottariDasha.activeAtTarget.mahadashaLord} Mahadasha /{' '}
                      {vedicData.vimshottariDasha.activeAtTarget.antardashaLord} Antardasha
                    </strong>
                    <div className="west-mono" style={{ fontSize: '0.76rem', color: 'var(--west-ink-secondary)', marginTop: '0.15rem' }}>
                      Antardasha: {vedicData.vimshottariDasha.activeAtTarget.antardashaStartUtcIso.slice(0, 10)} →{' '}
                      {vedicData.vimshottariDasha.activeAtTarget.antardashaEndUtcIso.slice(0, 10)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', fontSize: '0.78rem', color: 'var(--west-ink-secondary)' }}>
                    <div>
                      Birth Janma Nakshatra:{' '}
                      <strong style={{ color: 'var(--west-ink)' }}>
                        {vedicData.vimshottariDasha.birthNakshatra}
                      </strong>{' '}
                      ({vedicData.vimshottariDasha.birthNakshatraLord})
                    </div>
                    <div className="west-mono">
                      Balance at birth: {vedicData.vimshottariDasha.birthBalanceYears.toFixed(2)} yrs
                    </div>
                  </div>
                </div>

                {/* 9 Navagrahas + Lagna Table */}
                <div className="west-table-wrap">
                  <table className="west-table">
                    <thead>
                      <tr>
                        <th>Graha</th>
                        <th>D1 Rashi</th>
                        <th>Deg</th>
                        <th>House</th>
                        <th>Dignity</th>
                        <th>Nakshatra · Pada</th>
                        <th>D9 Navamsa</th>
                        <th>D10 Dasamsa</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[vedicData.lagna, ...vedicData.grahas].map((g) => (
                        <tr key={`vedic-${g.id}`}>
                          <td>
                            <strong>{g.sanskritName}</strong>{' '}
                            <span style={{ fontSize: '0.75rem', color: 'var(--west-ink-secondary)' }}>
                              ({g.id}
                              {g.isRetrograde ? ' ℞' : ''})
                            </span>
                          </td>
                          <td>
                            {g.rashiName}{' '}
                            <span style={{ fontSize: '0.75rem', color: 'var(--west-ink-secondary)' }}>
                              ({formatWestSignLabel(g.signEn)})
                            </span>
                          </td>
                          <td className="west-mono">{formatDms(g.degreeInSign)}</td>
                          <td className="west-mono">H{g.house}</td>
                          <td>
                            <span
                              className={`west-badge ${
                                g.dignity === 'exalted' || g.dignity === 'own'
                                  ? 'west-badge-gold'
                                  : g.dignity === 'debilitated'
                                    ? 'west-badge-azure'
                                    : ''
                              }`}
                            >
                              {g.dignity}
                            </span>
                          </td>
                          <td>
                            {g.nakshatraName} P{g.pada}{' '}
                            <span style={{ fontSize: '0.74rem', color: 'var(--west-ink-secondary)' }}>
                              ({g.nakshatraLord})
                            </span>
                          </td>
                          <td>
                            {g.d9RashiName} <span className="west-mono">(H{g.d9House})</span>
                          </td>
                          <td>
                            {g.d10RashiName} <span className="west-mono">(H{g.d10House})</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* 120-Year Vimshottari Mahadasha Timeline */}
                <div>
                  <p className="west-kicker" style={{ marginBottom: '0.45rem' }}>
                    120-Year Vimshottari Mahadasha Cycle
                  </p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '0.5rem' }}>
                    {vedicData.vimshottariDasha.mahadashas.map((md, idx) => {
                      const isActive = md.lord === vedicData.vimshottariDasha.activeAtTarget.mahadashaLord;
                      return (
                        <div
                          key={`md-${md.lord}-${idx}`}
                          style={{
                            borderRadius: '8px',
                            border: `1px solid ${isActive ? 'var(--west-gold-ink)' : 'var(--west-border)'}`,
                            background: isActive ? 'var(--west-bg-recessed)' : 'transparent',
                            padding: '0.55rem 0.7rem',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong>{md.lord}</strong>
                            <span className="west-mono" style={{ fontSize: '0.74rem', color: 'var(--west-gold-ink)' }}>
                              {md.durationYears.toFixed(1)}y
                            </span>
                          </div>
                          <div className="west-mono" style={{ fontSize: '0.72rem', color: 'var(--west-ink-secondary)', marginTop: '0.2rem' }}>
                            {md.startUtcIso.slice(0, 10)} → {md.endUtcIso.slice(0, 10)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div
                data-testid="west-vedic-state"
                className="west-empty-state"
                aria-live="polite"
                aria-busy={loading}
              >
                {loading ? (
                  <>
                    <strong>Computing Sidereal Jyotish D1 / D9 / D10 &amp; Vimshottari Dasha…</strong>
                    <span>Calculating planetary rashis, 27 nakshatras, divisional charts, and dasha timeline.</span>
                  </>
                ) : (
                  <>
                    <strong>Sidereal Jyotish chart not yet computed</strong>
                    <span>Adjust coordinates or select Recalculate Chart to calculate Jyotish D1 / D9 / D10 &amp; Dasha.</span>
                  </>
                )}
              </div>
            )}
          </section>
        )}
        </div>

        <footer className="west-footer">
          <div>
            <strong>SOVANA · WEST</strong> · Contract{' '}
            <code className="west-mono">
              {mode === 'vedic' ? (vedicData?.contractVersion ?? 'jyotish-v1') : (activeChart?.contractVersion ?? 'west-v1')}
            </code>{' '}
            · Engine <code className="west-mono" data-testid="west-footer-engine">{activeEngine}</code> · Source{' '}
            <code className="west-mono">{activeSource ?? 'SVNEPH02_JPL_DE440S'}</code>
          </div>
        </footer>
      </main>
    </div>
  );
}

export default WestApp;
