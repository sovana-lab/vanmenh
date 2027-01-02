import { useCallback, useEffect, useRef, useState } from 'react';
import './west.css';
import { applyRouteHead } from '../lib/routeHead';
import { EAST_STUDIO_PATH, navigateApp } from '../lib/router';
import { readStoredTheme } from '../lib/theme';
import { loadSavedProfiles, type BirthProfileState } from '../lib/urlState';
import { handleRovingTabKeyDown } from '../lib/useDialogA11y';
import {
  BODY_GLYPHS,
  BODY_LABELS,
  NatalWheelSvg,
  getWestBodyLabel,
  getWestHouseSystemLabel,
  getWestSignLabel,
} from './NatalWheelSvg';
import {
  fetchWestNatal,
  fetchWestSynastry,
  fetchWestTransits,
  fetchWestVedic,
  resolveIanaOffsetMinutes,
  WEST_CITY_PRESETS,
} from './westApi';
import {
  clampVedicTargetUtcIso,
  DEFAULT_PERSON_A,
  DEFAULT_PERSON_B,
  formatDms,
  formatFallbackReason,
  formatSignDegree,
  getDefaultProfectionYear,
  getDignityTagLabel,
  HOUSE_SYSTEM_OPTIONS,
  pad2Num,
  parseNumericDraft,
  PRESET_NOTES_VI,
  resolveEastProfileCoords,
  WEST_MODE_ITEMS,
} from './westHelpers';
import { WestNatalView } from './WestNatalView';
import { WestSynastryView } from './WestSynastryView';
import { WestTransitsView } from './WestTransitsView';
import type {
  JyotishAyanamsa,
  JyotishChartResponse,
  WestHouseSystem,
  WestLang,
  WestMode,
  WestNatalRequest,
  WestNatalResponse,
  WestSynastryResponse,
  WestTransitsResponse,
  WestZodiacMode,
} from './westTypes';
import { WestVedicView } from './WestVedicView';

export { computeVimshottariAntardashas, VIMSHOTTARI_ORDER } from './westHelpers';
export type { VimshottariAntardashaSlot } from './westTypes';

export interface WestAppProps {
  onSwitchToEast: () => void;
}

export function WestApp({ onSwitchToEast }: WestAppProps) {
  const [lang, setLang] = useState<WestLang>('en');
  const [westTheme, setWestTheme] = useState<'observatory' | 'almanac'>(() =>
    readStoredTheme() === 'hoang-giay' ? 'almanac' : 'observatory',
  );
  const [savedEastProfiles] = useState<BirthProfileState[]>(() =>
    loadSavedProfiles().filter(
      (p) => p.hasBirthDate !== false && Number.isFinite(p.year) && p.year >= 1800 && p.month >= 1 && p.day >= 1,
    ),
  );
  const [selectedEastProfileId, setSelectedEastProfileId] = useState<string>(
    () => savedEastProfiles[0]?.id ?? '',
  );
  const [importedEastNote, setImportedEastNote] = useState<string | null>(null);
  const [mode, setMode] = useState<WestMode>('natal');
  const [selectedBodyId, setSelectedBodyId] = useState<string | null>(null);

  const [personA, setPersonA] = useState<WestNatalRequest>(() => ({
    ...DEFAULT_PERSON_A,
    profectionYear: getDefaultProfectionYear(),
  }));
  const [personB, setPersonB] = useState<WestNatalRequest>(() => ({
    ...DEFAULT_PERSON_B,
    profectionYear: getDefaultProfectionYear(),
  }));
  const [draftsA, setDraftsA] = useState(() => ({
    tzOffsetMinutes: String(
      resolveIanaOffsetMinutes(DEFAULT_PERSON_A.date, DEFAULT_PERSON_A.time, 'Europe/London') ?? 0,
    ),
    latitudeDeg: String(DEFAULT_PERSON_A.latitudeDeg),
    longitudeDeg: String(DEFAULT_PERSON_A.longitudeDeg),
    profectionYear: String(getDefaultProfectionYear()),
  }));
  const [draftsB, setDraftsB] = useState(() => ({
    tzOffsetMinutes: String(
      resolveIanaOffsetMinutes(DEFAULT_PERSON_B.date, DEFAULT_PERSON_B.time, 'Asia/Ho_Chi_Minh') ?? 420,
    ),
    latitudeDeg: String(DEFAULT_PERSON_B.latitudeDeg),
    longitudeDeg: String(DEFAULT_PERSON_B.longitudeDeg),
  }));
  const [transitDate, setTransitDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [transitTime, setTransitTime] = useState<string>('12:00');

  useEffect(() => {
    applyRouteHead('west', lang);
  }, [lang]);

  const [natalData, setNatalData] = useState<WestNatalResponse | null>(null);
  const [transitsData, setTransitsData] = useState<WestTransitsResponse | null>(null);
  const [synastryData, setSynastryData] = useState<WestSynastryResponse | null>(null);
  const [vedicData, setVedicData] = useState<JyotishChartResponse | null>(null);
  const [vedicAyanamsa, setVedicAyanamsa] = useState<JyotishAyanamsa>('sidereal_lahiri');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [initialVedicTargetUtcIso] = useState<string>(() => new Date().toISOString());
  const vedicTargetUtcIsoRef = useRef<string>(initialVedicTargetUtcIso);
  const [vedicTargetDate, setVedicTargetDate] = useState<string>(() =>
    initialVedicTargetUtcIso.slice(0, 10),
  );
  const vedicTargetManualRef = useRef<boolean>(false);

  const isMountedRef = useRef(true);
  const recastCtrlRef = useRef<AbortController | null>(null);
  const effectCtrlRef = useRef<AbortController | null>(null);
  const effectTimerRef = useRef<number | null>(null);
  const langRef = useRef<WestLang>(lang);
  langRef.current = lang;

  const vedicClampState = clampVedicTargetUtcIso(vedicTargetUtcIsoRef.current, personA);

  const runCompute = useCallback(
    async (signal?: AbortSignal) => {
      const clearMatchingRef = () => {
        if (!signal) return;
        if (recastCtrlRef.current?.signal === signal) {
          recastCtrlRef.current = null;
        }
        if (effectCtrlRef.current?.signal === signal) {
          effectCtrlRef.current = null;
        }
      };

      if (!isMountedRef.current || Boolean(signal?.aborted)) {
        clearMatchingRef();
        return;
      }

      setLoading(true);
      setError(null);
      try {
        if (mode === 'natal') {
          const res = await fetchWestNatal(personA, signal);
          if (!isMountedRef.current || Boolean(signal?.aborted)) return;
          setNatalData(res);
        } else if (mode === 'transits') {
          const [natalRes, transitRes] = await Promise.all([
            fetchWestNatal(personA, signal),
            fetchWestTransits({ natal: personA, transitDate, transitTime }, signal),
          ]);
          if (!isMountedRef.current || Boolean(signal?.aborted)) return;
          setNatalData(natalRes);
          setTransitsData(transitRes);
        } else if (mode === 'vedic') {
          const clamped = clampVedicTargetUtcIso(vedicTargetUtcIsoRef.current, personA);
          const vedicRes = await fetchWestVedic(
            { ...personA, ayanamsa: vedicAyanamsa, targetUtcIso: clamped.targetUtcIso },
            signal,
          );
          if (!isMountedRef.current || Boolean(signal?.aborted)) return;
          setVedicData(vedicRes);
        } else {
          const synRes = await fetchWestSynastry({ personA, personB }, signal);
          if (!isMountedRef.current || Boolean(signal?.aborted)) return;
          setSynastryData(synRes);
          setNatalData(synRes.chartA);
        }
      } catch (err) {
        if (!isMountedRef.current || Boolean(signal?.aborted)) return;
        setError(
          err instanceof Error
            ? err.message
            : langRef.current === 'vi'
              ? 'Không thể tính toán bản đồ sao.'
              : 'Unable to compute Western chart.',
        );
      } finally {
        clearMatchingRef();
        if (isMountedRef.current && !signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [mode, personA, personB, transitDate, transitTime, vedicAyanamsa, vedicTargetDate],
  );

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (effectTimerRef.current !== null) {
        window.clearTimeout(effectTimerRef.current);
        effectTimerRef.current = null;
      }
      recastCtrlRef.current?.abort();
      recastCtrlRef.current = null;
      effectCtrlRef.current?.abort();
      effectCtrlRef.current = null;
    };
  }, []);

  useEffect(() => {
    recastCtrlRef.current?.abort();
    recastCtrlRef.current = null;

    const ctrl = new AbortController();
    effectCtrlRef.current = ctrl;
    const timer = window.setTimeout(() => {
      if (effectTimerRef.current === timer) {
        effectTimerRef.current = null;
      }
      if (!isMountedRef.current || ctrl.signal.aborted) return;
      recastCtrlRef.current?.abort();
      recastCtrlRef.current = null;
      void runCompute(ctrl.signal);
    }, 120);
    effectTimerRef.current = timer;
    return () => {
      window.clearTimeout(timer);
      if (effectTimerRef.current === timer) {
        effectTimerRef.current = null;
      }
      recastCtrlRef.current?.abort();
      recastCtrlRef.current = null;
      ctrl.abort();
      if (effectCtrlRef.current === ctrl) {
        effectCtrlRef.current = null;
      }
    };
  }, [runCompute]);

  const handleExplicitRecast = () => {
    if (effectTimerRef.current !== null) {
      window.clearTimeout(effectTimerRef.current);
      effectTimerRef.current = null;
    }
    effectCtrlRef.current?.abort();
    effectCtrlRef.current = null;
    recastCtrlRef.current?.abort();
    recastCtrlRef.current = null;
    const ctrl = new AbortController();
    recastCtrlRef.current = ctrl;

    if (mode === 'vedic' && !vedicTargetManualRef.current) {
      const nowIso = new Date().toISOString();
      const clampedNow = clampVedicTargetUtcIso(nowIso, personA).targetUtcIso;
      vedicTargetUtcIsoRef.current = clampedNow;
      const nextTargetDate = clampedNow.slice(0, 10);
      if (nextTargetDate !== vedicTargetDate) {
        setVedicTargetDate(nextTargetDate);
      }
    }
    void runCompute(ctrl.signal);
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
        ? (transitsData?.engine ?? activeChart?.engine ?? 'sovana-west/0.9.0')
        : mode === 'synastry'
          ? (synastryData?.engine ?? activeChart?.engine ?? 'sovana-west/0.9.0')
          : (activeChart?.engine ?? 'sovana-west/0.9.0');
  const isStubPreview = activeSource === 'STUB_PREVIEW';
  const selectedBody = activeChart?.bodies.find((b) => b.id === selectedBodyId) ?? null;

  const updatePersonA = (patch: Partial<WestNatalRequest>) => {
    setPersonA((prev) => ({ ...prev, ...patch }));
  };

  const updatePersonB = (patch: Partial<WestNatalRequest>) => {
    setPersonB((prev) => ({ ...prev, ...patch }));
  };

  const handleVedicTargetDateChange = (nextDate: string) => {
    vedicTargetManualRef.current = true;
    setVedicTargetDate(nextDate);
    if (/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
      vedicTargetUtcIsoRef.current = `${nextDate}T12:00:00.000Z`;
    }
  };

  return (
    <div
      className="west-app"
      data-world="west"
      data-west-theme={westTheme}
      data-testid="west-app-root"
      lang={lang}
    >
      <header className="west-header">
        <div className="west-header-inner">
          <div className="west-brand">
            <span className="west-astrolabe-mark" aria-hidden="true">
              ☉
            </span>
            <div>
              <h1 className="west-brand-title">
                {lang === 'vi' ? 'SOVANA · TÂY PHƯƠNG' : 'SOVANA · WEST'}
              </h1>
              <div className="west-brand-sub">
                {lang === 'vi'
                  ? 'Bản Đồ Sao & Chiêm Tinh Cổ Điển'
                  : 'Celestial Astrolabe & Hellenistic Studio'}
              </div>
            </div>
          </div>

          <div className="west-header-controls">
            {isStubPreview ? (
              <span
                className="west-preview-pill"
                data-testid="west-preview-ephemeris-badge"
                title={
                  lang === 'vi'
                    ? 'Đang dùng lịch tinh xem trước dự phòng.'
                    : 'Preview ephemeris fallback.'
                }
              >
                <span aria-hidden="true">◉</span>
                <span>{lang === 'vi' ? 'Lịch Tinh Xem Trước' : 'Preview Ephemeris'}</span>
              </span>
            ) : activeSource === 'SVNEPH02_JPL_DE440S' ? (
              <span
                className="west-preview-pill"
                data-testid="west-jpl-ephemeris-badge"
                title={
                  lang === 'vi'
                    ? 'Tính toán chuẩn xác qua Rust WASM SVNEPH02 (NASA JPL DE440s, sai số < 1 giây cung).'
                    : 'Computed deterministically via Rust WASM SVNEPH02 (NASA JPL DE440s, < 1 arcsec).'
                }
              >
                <span aria-hidden="true">✦</span>
                <span>JPL DE440s · SVNEPH02</span>
              </span>
            ) : null}

            <div
              className="west-world-switcher"
              role="group"
              aria-label={lang === 'vi' ? 'Chọn ngôn ngữ giao diện' : 'Select interface language'}
              data-testid="west-lang-toggle"
            >
              <button
                type="button"
                data-testid="west-lang-vi"
                aria-pressed={lang === 'vi'}
                className={`west-world-link ${lang === 'vi' ? 'active' : ''}`}
                onClick={() => setLang('vi')}
              >
                VI
              </button>
              <button
                type="button"
                data-testid="west-lang-en"
                aria-pressed={lang === 'en'}
                className={`west-world-link ${lang === 'en' ? 'active' : ''}`}
                onClick={() => setLang('en')}
              >
                EN
              </button>
            </div>

            <nav
              className="west-world-switcher"
              aria-label={
                lang === 'vi'
                  ? 'Chuyển giữa không gian Đông phương và Tây phương'
                  : 'Switch between East Vietnamese and West English workspaces'
              }
              data-testid="world-switcher"
            >
              <a
                href={EAST_STUDIO_PATH}
                data-testid="world-switch-east"
                aria-label={
                  lang === 'vi'
                    ? 'Quay lại Tử Vi & Bát Tự Phương Đông'
                    : 'Return to East Tử Vi & BaZi Studio'
                }
                className="west-world-link"
                onClick={(e) => {
                  e.preventDefault();
                  onSwitchToEast();
                  navigateApp(EAST_STUDIO_PATH, true);
                }}
              >
                {lang === 'vi' ? '← Tử Vi & Bát Tự Phương Đông' : '← East · Tử Vi & BaZi'}
              </a>
              <a
                href="/en/west"
                data-testid="world-switch-west"
                aria-current="page"
                className="west-world-link active"
                onClick={(e) => e.preventDefault()}
              >
                {lang === 'vi' ? 'Tây · VI' : 'West · EN'}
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
              {westTheme === 'observatory'
                ? lang === 'vi'
                  ? 'Nền Sáng Lịch Thư'
                  : 'Almanac Light'
                : lang === 'vi'
                  ? 'Nền Tối Thiên Văn'
                  : 'Observatory Dark'}
            </button>
          </div>
        </div>
      </header>

      <main className="west-main">
        <div className="west-mode-bar">
          <div
            className="west-tabs"
            role="tablist"
            aria-label={lang === 'vi' ? 'Chế độ chiêm tinh Tây phương' : 'Western astrology modes'}
          >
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
                {lang === 'vi' ? item.vi : item.en}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="west-btn west-btn-primary"
            data-testid="west-recompute-btn"
            aria-busy={loading}
            onClick={handleExplicitRecast}
          >
            {loading
              ? lang === 'vi'
                ? 'Đang tính…'
                : 'Computing…'
              : lang === 'vi'
                ? 'Tính Lại Lá Số'
                : 'Recalculate Chart'}
          </button>
        </div>

        <section
          className="west-card"
          aria-label={lang === 'vi' ? 'Tham số bản đồ sao' : 'Chart parameters'}
        >
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.6rem',
              marginBottom: '0.65rem',
            }}
          >
            <p className="west-kicker" style={{ margin: 0 }}>
              {mode === 'synastry'
                ? lang === 'vi'
                  ? 'Lá Số A · Tọa Độ Chính'
                  : 'Chart A · Primary Natal Coordinates'
                : lang === 'vi'
                  ? 'Tọa Độ Sinh & Hệ Thống Nhà'
                  : 'Natal Coordinates & System'}
            </p>
            {savedEastProfiles.length > 0 && (
              <div
                data-testid="west-import-east-profile-bar"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                {savedEastProfiles.length > 1 && (
                  <select
                    aria-label={lang === 'vi' ? 'Chọn hồ sơ Tử Vi đã lưu' : 'Select saved Tử Vi profile'}
                    data-testid="west-east-profile-select"
                    className="west-select"
                    style={{ minHeight: '44px', maxWidth: '220px' }}
                    value={selectedEastProfileId}
                    onChange={(e) => setSelectedEastProfileId(e.target.value)}
                  >
                    {savedEastProfiles.map((p) => (
                      <option key={p.id} value={p.id}>
                        {(p.fullName?.trim() || 'Hồ sơ Tử Vi')} ({pad2Num(p.day)}/{pad2Num(p.month)}/{p.year})
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  className="west-btn"
                  data-testid="west-import-east-profile-btn"
                  style={{ minHeight: '44px' }}
                  onClick={() => {
                    const target =
                      savedEastProfiles.find((p) => p.id === selectedEastProfileId) ??
                      savedEastProfiles[0];
                    if (!target) return;
                    const dateStr = `${target.year}-${pad2Num(target.month)}-${pad2Num(target.day)}`;
                    const timeStr =
                      target.hasBirthTime !== false
                        ? `${pad2Num(target.hour)}:${pad2Num(target.minute)}`
                        : '12:00';
                    const coords = resolveEastProfileCoords(target.birthLocation);
                    const resolvedOffset =
                      resolveIanaOffsetMinutes(dateStr, timeStr, coords.timezone) ??
                      coords.tzOffsetMinutes;
                    const nextProfectionYear =
                      target.targetYear >= 1800 && target.targetYear <= 2200
                        ? target.targetYear
                        : getDefaultProfectionYear();
                    const profileLabel = target.fullName?.trim() || target.birthLocation || 'Hồ sơ Tử Vi';
                    updatePersonA({
                      name: profileLabel,
                      date: dateStr,
                      time: timeStr,
                      latitudeDeg: coords.latitudeDeg,
                      longitudeDeg: coords.longitudeDeg,
                      timezone: coords.timezone,
                      tzOffsetMinutes: undefined,
                      profectionYear: nextProfectionYear,
                    });
                    setDraftsA({
                      tzOffsetMinutes: String(resolvedOffset),
                      latitudeDeg: String(coords.latitudeDeg),
                      longitudeDeg: String(coords.longitudeDeg),
                      profectionYear: String(nextProfectionYear),
                    });
                    setImportedEastNote(
                      lang === 'vi'
                        ? `Đã nạp từ Tử Vi: ${profileLabel} (${dateStr} ${timeStr})`
                        : `Loaded from Tử Vi: ${profileLabel} (${dateStr} ${timeStr})`,
                    );
                  }}
                >
                  {lang === 'vi' ? 'Nạp hồ sơ từ Tử Vi' : 'Nạp hồ sơ từ Tử Vi (Load East Profile)'}
                </button>
              </div>
            )}
          </div>
          {importedEastNote && (
            <p
              role="status"
              data-testid="west-import-east-profile-status"
              style={{
                margin: '0 0 0.65rem',
                fontSize: '0.8rem',
                color: 'var(--west-emerald)',
              }}
            >
              {importedEastNote}
            </p>
          )}
          <div className="west-form-grid">
            <label className="west-field">
              <span className="west-label">{lang === 'vi' ? 'Tên lá số' : 'Chart Name'}</span>
              <input
                type="text"
                className="west-input"
                data-testid="west-input-name"
                value={personA.name ?? ''}
                onChange={(e) => updatePersonA({ name: e.target.value })}
              />
            </label>
            <label className="west-field">
              <span className="west-label">
                {lang === 'vi' ? 'Ngày sinh (YYYY-MM-DD)' : 'Date (YYYY-MM-DD)'}
              </span>
              <input
                type="date"
                className="west-input west-mono"
                data-testid="west-input-date"
                value={personA.date}
                onChange={(e) => {
                  const nextDate = e.target.value;
                  updatePersonA({ date: nextDate });
                  if (personA.timezone) {
                    const resolved = resolveIanaOffsetMinutes(
                      nextDate,
                      personA.time,
                      personA.timezone,
                    );
                    if (resolved !== null) {
                      setDraftsA((d) => ({ ...d, tzOffsetMinutes: String(resolved) }));
                    }
                  }
                }}
              />
            </label>
            <label className="west-field">
              <span className="west-label">
                {lang === 'vi' ? 'Giờ địa phương (24h)' : 'Local Time (24h)'}
              </span>
              <input
                type="time"
                className="west-input west-mono"
                data-testid="west-input-time"
                value={personA.time}
                onChange={(e) => {
                  const nextTime = e.target.value;
                  updatePersonA({ time: nextTime });
                  if (personA.timezone) {
                    const resolved = resolveIanaOffsetMinutes(
                      personA.date,
                      nextTime,
                      personA.timezone,
                    );
                    if (resolved !== null) {
                      setDraftsA((d) => ({ ...d, tzOffsetMinutes: String(resolved) }));
                    }
                  }
                }}
              />
            </label>
            <label className="west-field">
              <span className="west-label">
                {lang === 'vi' ? 'Lệch UTC (phút)' : 'UTC Offset (min)'}
              </span>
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
                  if (parsed !== null) {
                    updatePersonA({ timezone: undefined, tzOffsetMinutes: parsed });
                  }
                }}
                onBlur={() => {
                  if (parseNumericDraft(draftsA.tzOffsetMinutes, -720, 840) === null) {
                    const fallback = personA.timezone
                      ? (resolveIanaOffsetMinutes(personA.date, personA.time, personA.timezone) ?? 0)
                      : (personA.tzOffsetMinutes ?? 0);
                    setDraftsA((d) => ({ ...d, tzOffsetMinutes: String(fallback) }));
                  }
                }}
              />
            </label>
            <label className="west-field">
              <span className="west-label">{lang === 'vi' ? 'Vĩ độ (°)' : 'Latitude (°)'}</span>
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
              <span className="west-label">{lang === 'vi' ? 'Kinh độ (°)' : 'Longitude (°)'}</span>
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
              <span className="west-label">{lang === 'vi' ? 'Hệ thống Nhà' : 'House System'}</span>
              <select
                className="west-select"
                data-testid="west-input-houses"
                value={personA.houseSystem ?? 'placidus'}
                onChange={(e) => updatePersonA({ houseSystem: e.target.value as WestHouseSystem })}
              >
                {HOUSE_SYSTEM_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {lang === 'vi' ? opt.vi : opt.en}
                  </option>
                ))}
              </select>
            </label>
            <label className="west-field">
              <span className="west-label">{lang === 'vi' ? 'Hoàng Đạo' : 'Zodiac'}</span>
              <select
                className="west-select"
                data-testid="west-input-zodiac"
                value={personA.zodiac ?? 'tropical'}
                onChange={(e) => updatePersonA({ zodiac: e.target.value as WestZodiacMode })}
              >
                <option value="tropical">
                  {lang === 'vi' ? 'Chí tuyến (Tropical)' : 'Tropical'}
                </option>
                <option value="sidereal">
                  {lang === 'vi' ? 'Hằng tinh (Sidereal · Lahiri)' : 'Sidereal (Lahiri)'}
                </option>
              </select>
            </label>
            <label className="west-field">
              <span className="west-label">
                {lang === 'vi' ? 'Năm Tiểu Hạn' : 'Profection Year'}
              </span>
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
                    setDraftsA((d) => ({
                      ...d,
                      profectionYear: String(personA.profectionYear ?? getDefaultProfectionYear()),
                    }));
                  }
                }}
              />
            </label>
          </div>

          <div
            className="west-preset-row"
            aria-label={lang === 'vi' ? 'Địa điểm mẫu nhanh' : 'Quick city presets'}
          >
            {WEST_CITY_PRESETS.map((city) => {
              const active =
                Math.abs(personA.latitudeDeg - city.latitudeDeg) < 0.05 &&
                Math.abs(personA.longitudeDeg - city.longitudeDeg) < 0.05;
              const noteText = city.note
                ? lang === 'vi'
                  ? (PRESET_NOTES_VI[city.note] ?? city.note)
                  : city.note
                : null;
              return (
                <button
                  key={city.id}
                  type="button"
                  data-testid={`west-preset-${city.id}`}
                  className={`west-chip ${active ? 'active' : ''}`}
                  onClick={() => {
                    const resolved =
                      resolveIanaOffsetMinutes(personA.date, personA.time, city.timezone) ??
                      city.tzOffsetMinutes;
                    updatePersonA({
                      name: city.label,
                      latitudeDeg: city.latitudeDeg,
                      longitudeDeg: city.longitudeDeg,
                      timezone: city.timezone,
                      tzOffsetMinutes: undefined,
                    });
                    setDraftsA((d) => ({
                      ...d,
                      latitudeDeg: String(city.latitudeDeg),
                      longitudeDeg: String(city.longitudeDeg),
                      tzOffsetMinutes: String(resolved),
                    }));
                  }}
                >
                  <span>{city.label}</span>
                  {noteText && <span className="west-badge west-badge-gold">{noteText}</span>}
                </button>
              );
            })}
          </div>

          {mode === 'transits' && (
            <div style={{ marginTop: '0.9rem', paddingTop: '0.85rem', borderTop: '1px solid var(--west-border)' }}>
              <p className="west-kicker">
                {lang === 'vi' ? 'Thời Điểm Quá Cảnh (UTC)' : 'Transit Epoch (UTC)'}
              </p>
              <div className="west-form-grid">
                <label className="west-field">
                  <span className="west-label">
                    {lang === 'vi' ? 'Ngày quá cảnh (UTC)' : 'Transit Date (UTC)'}
                  </span>
                  <input
                    type="date"
                    className="west-input west-mono"
                    data-testid="west-transit-date"
                    value={transitDate}
                    onChange={(e) => setTransitDate(e.target.value)}
                  />
                </label>
                <label className="west-field">
                  <span className="west-label">
                    {lang === 'vi' ? 'Giờ quá cảnh (UTC)' : 'Transit Time (UTC)'}
                  </span>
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

          {mode === 'synastry' && (
            <div style={{ marginTop: '0.9rem', paddingTop: '0.85rem', borderTop: '1px solid var(--west-border)' }}>
              <p className="west-kicker">
                {lang === 'vi' ? 'Lá Số B · Tọa Độ Đối Tác' : 'Chart B · Partner Coordinates'}
              </p>
              <div className="west-form-grid">
                <label className="west-field">
                  <span className="west-label">
                    {lang === 'vi' ? 'Tên đối tác' : 'Partner Name'}
                  </span>
                  <input
                    type="text"
                    className="west-input"
                    value={personB.name ?? ''}
                    onChange={(e) => updatePersonB({ name: e.target.value })}
                  />
                </label>
                <label className="west-field">
                  <span className="west-label">{lang === 'vi' ? 'Ngày sinh' : 'Date'}</span>
                  <input
                    type="date"
                    className="west-input west-mono"
                    data-testid="west-personb-date"
                    value={personB.date}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      updatePersonB({ date: nextDate });
                      if (personB.timezone) {
                        const resolved = resolveIanaOffsetMinutes(
                          nextDate,
                          personB.time,
                          personB.timezone,
                        );
                        if (resolved !== null) {
                          setDraftsB((d) => ({ ...d, tzOffsetMinutes: String(resolved) }));
                        }
                      }
                    }}
                  />
                </label>
                <label className="west-field">
                  <span className="west-label">
                    {lang === 'vi' ? 'Giờ địa phương' : 'Local Time'}
                  </span>
                  <input
                    type="time"
                    className="west-input west-mono"
                    value={personB.time}
                    onChange={(e) => {
                      const nextTime = e.target.value;
                      updatePersonB({ time: nextTime });
                      if (personB.timezone) {
                        const resolved = resolveIanaOffsetMinutes(
                          personB.date,
                          nextTime,
                          personB.timezone,
                        );
                        if (resolved !== null) {
                          setDraftsB((d) => ({ ...d, tzOffsetMinutes: String(resolved) }));
                        }
                      }
                    }}
                  />
                </label>
                <label className="west-field">
                  <span className="west-label">
                    {lang === 'vi' ? 'Lệch UTC (phút)' : 'UTC Offset (min)'}
                  </span>
                  <input
                    type="number"
                    className="west-input west-mono"
                    value={draftsB.tzOffsetMinutes}
                    onChange={(e) => {
                      const raw = e.target.value;
                      setDraftsB((d) => ({ ...d, tzOffsetMinutes: raw }));
                      const parsed = parseNumericDraft(raw, -720, 840);
                      if (parsed !== null) {
                        updatePersonB({ timezone: undefined, tzOffsetMinutes: parsed });
                      }
                    }}
                    onBlur={() => {
                      if (parseNumericDraft(draftsB.tzOffsetMinutes, -720, 840) === null) {
                        const fallback = personB.timezone
                          ? (resolveIanaOffsetMinutes(personB.date, personB.time, personB.timezone) ?? 0)
                          : (personB.tzOffsetMinutes ?? 0);
                        setDraftsB((d) => ({ ...d, tzOffsetMinutes: String(fallback) }));
                      }
                    }}
                  />
                </label>
                <label className="west-field">
                  <span className="west-label">{lang === 'vi' ? 'Vĩ độ (°)' : 'Latitude (°)'}</span>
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
                  <span className="west-label">
                    {lang === 'vi' ? 'Kinh độ (°)' : 'Longitude (°)'}
                  </span>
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
            <strong>{lang === 'vi' ? 'Lỗi tính toán:' : 'Calculation Error:'}</strong> {error}
          </div>
        )}

        {activeChart?.houses.houseFallbackApplied && (
          <div
            className="west-polar-banner"
            role="status"
            data-testid="west-polar-fallback-banner"
          >
            <div>
              {lang === 'vi' ? (
                <>
                  <strong>Chuyển hệ nhà vùng cực (|vĩ độ| ≥ 66.55°):</strong> Hệ nhà{' '}
                  <code className="west-mono">
                    {getWestHouseSystemLabel(activeChart.houses.requestedSystem, 'vi')}
                  </code>{' '}
                  tự động chuyển sang{' '}
                  <code className="west-mono">
                    {getWestHouseSystemLabel(activeChart.houses.effectiveSystem, 'vi')}
                  </code>
                  .
                </>
              ) : (
                <>
                  <strong>Polar Latitude Fallback Active (|lat| ≥ 66.55°):</strong> Requested{' '}
                  <code className="west-mono">{activeChart.houses.requestedSystem}</code> automatically
                  fell back to <code className="west-mono">{activeChart.houses.effectiveSystem}</code>.
                </>
              )}
            </div>
            <span className="west-badge west-badge-gold">
              {formatFallbackReason(activeChart.houses.fallbackReason, lang)}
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
                  <strong>
                    {lang === 'vi'
                      ? 'Đang tính Lịch Tinh Tây Phương…'
                      : 'Computing Western Ephemeris…'}
                  </strong>
                  <span>
                    {lang === 'vi'
                      ? 'Đang xác định kinh độ hành tinh, đỉnh cung nhà, góc chiếu và điểm Hy Lạp cổ.'
                      : 'Calculating planetary longitudes, house cusps, aspects, and Hellenistic lots.'}
                  </span>
                </>
              ) : (
                <>
                  <strong>
                    {lang === 'vi' ? 'Chưa có bản đồ sao được tính' : 'No chart computed yet'}
                  </strong>
                  <span>
                    {lang === 'vi'
                      ? 'Điều chỉnh tọa độ sinh phía trên hoặc chọn Tính Lại Lá Số để dựng vòng tròn và bảng tra.'
                      : 'Adjust birth coordinates above or select Recalculate Chart to render the wheel and tables.'}
                  </span>
                </>
              )}
            </section>
          )}

          {activeChart && mode !== 'vedic' && (
            <section
              className="west-telemetry-grid"
              aria-label={lang === 'vi' ? 'Thông số thiên văn' : 'Astronomical telemetry'}
            >
              <div className="west-telemetry-item">
                <div className="west-telemetry-label">JD (UT / TT)</div>
                <div className="west-telemetry-value" data-testid="west-telemetry-jd">
                  {activeChart.julianDayUt.toFixed(4)}
                </div>
              </div>
              <div className="west-telemetry-item">
                <div className="west-telemetry-label">
                  {lang === 'vi' ? 'ΔT / Độ nghiêng trục' : 'ΔT / Obliquity'}
                </div>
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
                <div className="west-telemetry-label">
                  {lang === 'vi' ? 'Cung Mọc / Thiên Đỉnh' : 'Ascendant / MC'}
                </div>
                <div className="west-telemetry-value" data-testid="west-telemetry-angles">
                  {formatSignDegree(activeChart.angles.ascDeg, lang)} ·{' '}
                  {formatSignDegree(activeChart.angles.mcDeg, lang)}
                </div>
              </div>
              <div className="west-telemetry-item">
                <div className="west-telemetry-label">
                  {lang === 'vi' ? 'Nhật Dạ · Hoàng Đạo' : 'Sect · Zodiac'}
                </div>
                <div className="west-telemetry-value">
                  {activeChart.sect === 'day'
                    ? lang === 'vi'
                      ? 'Nhật sinh (Ngày)'
                      : 'Diurnal (Day)'
                    : lang === 'vi'
                      ? 'Dạ sinh (Đêm)'
                      : 'Nocturnal (Night)'}{' '}
                  ·{' '}
                  {activeChart.zodiac === 'sidereal'
                    ? lang === 'vi'
                      ? `Hằng tinh (${activeChart.ayanamsaDeg.toFixed(2)}°)`
                      : `Sidereal (${activeChart.ayanamsaDeg.toFixed(2)}°)`
                    : lang === 'vi'
                      ? 'Chí tuyến'
                      : 'Tropical'}
                </div>
              </div>
              <div className="west-telemetry-item">
                <div className="west-telemetry-label">
                  {lang === 'vi' ? 'Mã băm RFC 8785 SHA-256' : 'RFC 8785 SHA-256'}
                </div>
                <div className="west-telemetry-value" data-testid="west-telemetry-sha256">
                  {activeChart.sha256.slice(0, 14)}…
                </div>
              </div>
            </section>
          )}

          {activeChart && mode !== 'vedic' && (
            <div className="west-workspace-grid">
              <section
                className="west-card west-wheel-wrap"
                aria-label={lang === 'vi' ? 'Bản đồ sao tương tác' : 'Interactive natal wheel'}
              >
                <div
                  style={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <p className="west-kicker">
                      {lang === 'vi' ? 'Vòng Tròn Tinh Bàn Tương Tác' : 'Interactive Astrolabe Wheel'}
                    </p>
                    <h2 className="west-section-title" style={{ marginBottom: 0 }}>
                      {personA.name || (lang === 'vi' ? 'Bản Đồ Gốc' : 'Natal Chart')}
                    </h2>
                  </div>
                  {selectedBody && (
                    <button
                      type="button"
                      className="west-chip active"
                      onClick={() => setSelectedBodyId(null)}
                    >
                      {lang === 'vi'
                        ? `Bỏ lọc ${getWestBodyLabel(selectedBody.id, 'vi')} ×`
                        : `Clear ${BODY_LABELS[selectedBody.id] ?? selectedBody.id} filter ×`}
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
                  outerLabel={
                    mode === 'transits'
                      ? lang === 'vi'
                        ? 'Quá cảnh'
                        : 'Transit'
                      : lang === 'vi'
                        ? 'Lá số B'
                        : 'Chart B'
                  }
                  selectedBodyId={selectedBodyId}
                  onSelectBody={setSelectedBodyId}
                  lang={lang}
                />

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
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '0.4rem',
                      }}
                    >
                      <strong>
                        {BODY_GLYPHS[selectedBody.id]} {getWestBodyLabel(selectedBody.id, lang)} —{' '}
                        {formatDms(selectedBody.degreeInSign)}{' '}
                        {getWestSignLabel(selectedBody.sign, lang)} (
                        {lang === 'vi' ? `Nhà ${selectedBody.house}` : `House ${selectedBody.house}`})
                      </strong>
                      <span className="west-mono" style={{ color: 'var(--west-gold-ink)', fontSize: '0.82rem' }}>
                        {lang === 'vi' ? 'Phẩm chất' : 'Dignity'}{' '}
                        {selectedBody.dignities.essentialScore >= 0 ? '+' : ''}
                        {selectedBody.dignities.essentialScore}
                      </span>
                    </div>
                    <div className="west-badge-row" style={{ marginTop: '0.4rem' }}>
                      <span className="west-badge">
                        {lang === 'vi' ? 'Tốc độ' : 'Speed'}{' '}
                        {selectedBody.speedLonDegPerDay.toFixed(3)}°/d
                      </span>
                      <span className="west-badge">
                        {lang === 'vi' ? 'Xích vĩ' : 'Decl'}{' '}
                        {selectedBody.declinationDeg.toFixed(2)}°
                      </span>
                      {selectedBody.isRetrograde && (
                        <span className="west-badge west-badge-rose">
                          {lang === 'vi' ? 'Nghịch hành' : 'Retrograde'}
                        </span>
                      )}
                      {selectedBody.isStationary && (
                        <span className="west-badge west-badge-gold">
                          {lang === 'vi' ? 'Lưu trú' : 'Stationary'}
                        </span>
                      )}
                      {selectedBody.isOutOfBounds && (
                        <span className="west-badge west-badge-azure">
                          {lang === 'vi' ? 'Ngoài giới hạn' : 'Out of Bounds'}
                        </span>
                      )}
                      {selectedBody.dignities.tags.map((tag) => (
                        <span key={tag} className="west-badge west-badge-emerald">
                          {getDignityTagLabel(tag, lang)}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--west-ink-muted)', textAlign: 'center' }}>
                    {lang === 'vi'
                      ? 'Chạm vào biểu tượng hành tinh trên vòng tròn để lọc góc chiếu và xem phẩm chất.'
                      : 'Click any planet glyph on the wheel to isolate its aspect chords and inspect dignity telemetry.'}
                  </p>
                )}
              </section>

              <section
                className="west-card"
                aria-label={lang === 'vi' ? 'Bảng dữ liệu chiêm tinh' : 'Astrological data tables'}
              >
                {mode === 'natal' && (
                  <WestNatalView
                    chart={activeChart}
                    lang={lang}
                    profectionYear={personA.profectionYear}
                    selectedBodyId={selectedBodyId}
                    onSelectBody={setSelectedBodyId}
                  />
                )}

                {mode === 'transits' && (
                  <WestTransitsView
                    transitsData={transitsData}
                    natalData={natalData}
                    loading={loading}
                    lang={lang}
                  />
                )}

                {mode === 'synastry' && (
                  <WestSynastryView
                    synastryData={synastryData}
                    loading={loading}
                    lang={lang}
                  />
                )}
              </section>
            </div>
          )}

          {mode === 'vedic' && (
            <WestVedicView
              vedicData={vedicData}
              vedicAyanamsa={vedicAyanamsa}
              onChangeAyanamsa={setVedicAyanamsa}
              vedicTargetDate={vedicTargetDate}
              onChangeTargetDate={handleVedicTargetDateChange}
              vedicClampState={vedicClampState}
              loading={loading}
              lang={lang}
            />
          )}
        </div>

        <footer className="west-footer">
          <div>
            <strong>{lang === 'vi' ? 'SOVANA · TÂY PHƯƠNG' : 'SOVANA · WEST'}</strong> ·{' '}
            {lang === 'vi' ? 'Chuẩn' : 'Contract'}{' '}
            <code className="west-mono">
              {mode === 'vedic'
                ? (vedicData?.contractVersion ?? 'jyotish-v1')
                : (activeChart?.contractVersion ?? 'west-v1')}
            </code>{' '}
            · {lang === 'vi' ? 'Động cơ' : 'Engine'}{' '}
            <code className="west-mono" data-testid="west-footer-engine">
              {activeEngine}
            </code>{' '}
            · {lang === 'vi' ? 'Nguồn' : 'Source'}{' '}
            <code className="west-mono">{activeSource ?? 'SVNEPH02_JPL_DE440S'}</code>
          </div>
        </footer>
      </main>
    </div>
  );
}

export default WestApp;
