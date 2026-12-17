import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Calendar,
  Clock,
  Compass,
  MapPin,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { ApiClientError, fetchQimenChart } from '../lib/apiClient';
import type { CalendarMode } from '../types/viewModels';
import type {
  WebQimenIntent,
  WebQimenPalaceAnalysis,
  WebQimenPolarity,
  WebQimenWasmPalace,
  WebThienThoiWithQimenResponse,
} from '../types/qimen';

export interface QimenPanelProps {
  defaultLocation?: string;
  defaultCalendarMode?: CalendarMode;
}

export const QIMEN_INTENT_OPTIONS: ReadonlyArray<{
  id: WebQimenIntent;
  label: string;
}> = [
  { id: 'tong-quan', label: 'Tổng quan' },
  { id: 'dam-phan', label: 'Đàm phán' },
  { id: 'xuat-hanh', label: 'Xuất hành' },
  { id: 'ky-ket', label: 'Ký kết' },
  { id: 'cau-tai', label: 'Cầu tài' },
  { id: 'thi-cu', label: 'Thi cử' },
];

export const QIMEN_QUICK_CITIES: readonly string[] = [
  'Hà Nội',
  'Đà Nẵng',
  'TP. Hồ Chí Minh',
  'Huế',
  'Hải Phòng',
  'Cần Thơ',
];

/** Classical Cửu Cung Lạc Thư 3×3 layout: 4-9-2 / 3-5-7 / 8-1-6 */
export const LO_SHU_GRID_ORDER: readonly number[] = [4, 9, 2, 3, 5, 7, 8, 1, 6];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getCurrentVietnamDateTime(): { date: string; time: string } {
  const vnNow = new Date(Date.now() + 7 * 3600_000);
  const year = Math.min(2100, Math.max(1900, vnNow.getUTCFullYear()));
  return {
    date: `${year}-${pad2(vnNow.getUTCMonth() + 1)}-${pad2(vnNow.getUTCDate())}`,
    time: `${pad2(vnNow.getUTCHours())}:${pad2(vnNow.getUTCMinutes())}`,
  };
}

function polarityToneClasses(polarity: WebQimenPolarity): string {
  if (polarity === 'cat') {
    return 'border-gold-border bg-gold-soft/50 text-gold-ink';
  }
  if (polarity === 'hung') {
    return 'border-vermilion-border bg-vermilion-soft/60 text-vermilion-ink';
  }
  return 'border-hairline bg-surface text-ink-secondary';
}

export function isQimenAbortError(err: unknown): boolean {
  return (
    (typeof DOMException !== 'undefined' &&
      err instanceof DOMException &&
      err.name === 'AbortError') ||
    (err instanceof Error && err.name === 'AbortError')
  );
}

export function QimenPanel({
  defaultLocation = 'Hà Nội',
  defaultCalendarMode = 'VN_HISTORICAL',
}: QimenPanelProps) {
  const [initialClock] = useState(() => getCurrentVietnamDateTime());
  const [date, setDate] = useState<string>(() => initialClock.date);
  const [time, setTime] = useState<string>(() => initialClock.time);
  const [location, setLocation] = useState<string>(() => defaultLocation.trim() || 'Hà Nội');
  const [intent, setIntent] = useState<WebQimenIntent>('tong-quan');

  const [data, setData] = useState<WebThienThoiWithQimenResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPalace, setSelectedPalace] = useState<number | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef<number>(0);

  const runFetch = useCallback(
    async (params: {
      date: string;
      time: string;
      location: string;
      intent: WebQimenIntent;
      calendarMode: CalendarMode;
    }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const reqId = ++requestSeqRef.current;

      setLoading(true);
      setError(null);

      try {
        const result = await fetchQimenChart(
          {
            date: params.date,
            time: params.time,
            location: params.location.trim() || 'Hà Nội',
            calendarMode: params.calendarMode,
            intent: params.intent,
          },
          controller.signal,
        );
        if (controller.signal.aborted || reqId !== requestSeqRef.current) return;
        setData(result);
        const topPalace = result.qimenAnalysis.bestDirections[0]?.palace ?? 4;
        setSelectedPalace(topPalace);
      } catch (err: unknown) {
        if (controller.signal.aborted || isQimenAbortError(err) || reqId !== requestSeqRef.current) {
          return;
        }
        const message =
          err instanceof ApiClientError
            ? err.message
            : 'Không thể lập bàn Kỳ Môn lúc này. Vui lòng kiểm tra thông số và thử lại.';
        setError(message);
      } finally {
        if (!controller.signal.aborted && reqId === requestSeqRef.current) {
          setLoading(false);
        }
        if (abortRef.current === controller) {
          abortRef.current = null;
        }
      }
    },
    [],
  );

  // Auto-load once on mount with clean AbortController teardown on unmount
  useEffect(() => {
    void runFetch({
      date: initialClock.date,
      time: initialClock.time,
      location: defaultLocation.trim() || 'Hà Nội',
      intent: 'tong-quan',
      calendarMode: defaultCalendarMode,
    });
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, [defaultCalendarMode, defaultLocation, initialClock.date, initialClock.time, runFetch]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void runFetch({
      date,
      time,
      location,
      intent,
      calendarMode: defaultCalendarMode,
    });
  };

  const handleResetNow = () => {
    const now = getCurrentVietnamDateTime();
    setDate(now.date);
    setTime(now.time);
    void runFetch({
      date: now.date,
      time: now.time,
      location,
      intent,
      calendarMode: defaultCalendarMode,
    });
  };

  const rawPalaceMap = new Map<number, WebQimenWasmPalace>();
  const analysisPalaceMap = new Map<number, WebQimenPalaceAnalysis>();
  if (data) {
    for (const p of data.qimen.palaces) rawPalaceMap.set(p.palace, p);
    for (const p of data.qimenAnalysis.palaces) analysisPalaceMap.set(p.palace, p);
  }

  const activePalaceDetail =
    selectedPalace !== null && selectedPalace !== 5
      ? analysisPalaceMap.get(selectedPalace) ?? null
      : null;

  const structural = data?.qimenAnalysis.structuralPatterns ?? null;

  return (
    <section
      aria-labelledby="qimen-panel-heading"
      data-testid="qimen-panel"
      className="flex flex-col gap-3 min-w-0 max-w-full overflow-x-clip"
    >
      {/* Header & Controls Card */}
      <div className="vm-expert-card min-w-0 max-w-full">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="min-w-0">
            <p className="vm-kicker-label" style={{ marginBottom: '0.15rem' }}>
              KỲ MÔN ĐỘN GIÁP · CHAI BỔ · KÝ KHÔN 2
            </p>
            <h2 id="qimen-panel-heading" className="vm-expert-h2" style={{ margin: 0 }}>
              An Bàn Kỳ Môn Cửu Cung Lạc Thư
            </h2>
          </div>
          <button
            type="button"
            className="vm-btn vm-btn-sm min-h-[44px]"
            onClick={handleResetNow}
            disabled={loading}
          >
            <RefreshCw size={14} aria-hidden="true" className={loading ? 'animate-spin' : ''} />
            <span>Giờ hiện tại</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-2.5 min-w-0">
          {/* Row 1: Date, Time, Location */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 min-w-0">
            <div className="flex flex-col gap-1 min-w-0">
              <label
                htmlFor="qimen-date-input"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-secondary"
              >
                <Calendar size={14} aria-hidden="true" />
                <span>Ngày dương lịch</span>
              </label>
              <input
                id="qimen-date-input"
                type="date"
                min="1900-01-01"
                max="2100-12-31"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="min-h-[44px] w-full min-w-0 rounded-lg border border-hairline bg-canvas px-3 py-2 text-[14px] text-ink focus:border-hairline-strong focus:outline-none focus:ring-2 focus:ring-gold-border"
              />
            </div>

            <div className="flex flex-col gap-1 min-w-0">
              <label
                htmlFor="qimen-time-input"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-secondary"
              >
                <Clock size={14} aria-hidden="true" />
                <span>Giờ lập bàn</span>
              </label>
              <input
                id="qimen-time-input"
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="min-h-[44px] w-full min-w-0 rounded-lg border border-hairline bg-canvas px-3 py-2 text-[14px] text-ink focus:border-hairline-strong focus:outline-none focus:ring-2 focus:ring-gold-border"
              />
            </div>

            <div className="flex flex-col gap-1 min-w-0">
              <label
                htmlFor="qimen-location-input"
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-secondary"
              >
                <MapPin size={14} aria-hidden="true" />
                <span>Địa điểm (Giờ Mặt Trời Thật)</span>
              </label>
              <input
                id="qimen-location-input"
                type="text"
                maxLength={120}
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="VD: Hà Nội, Đà Nẵng, TP. Hồ Chí Minh"
                className="min-h-[44px] w-full min-w-0 rounded-lg border border-hairline bg-canvas px-3 py-2 text-[14px] text-ink focus:border-hairline-strong focus:outline-none focus:ring-2 focus:ring-gold-border"
              />
            </div>
          </div>

          {/* Quick VN City Selector */}
          <div
            className="flex flex-wrap items-center gap-1.5 min-w-0"
            role="group"
            aria-label="Chọn nhanh tỉnh thành Việt Nam"
            data-testid="qimen-city-selector"
          >
            <span className="text-[12px] font-medium text-ink-muted mr-1">Chọn nhanh:</span>
            {QIMEN_QUICK_CITIES.map((city) => {
              const isSelected = location.trim().toLowerCase() === city.toLowerCase();
              return (
                <button
                  key={city}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setLocation(city)}
                  className={`min-h-[44px] rounded-md px-2.5 py-1 text-[12.5px] font-medium border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-gold-soft text-gold-ink border-gold-border'
                      : 'bg-canvas text-ink-secondary border-hairline hover:bg-recessed hover:text-ink'
                  }`}
                >
                  {city}
                </button>
              );
            })}
          </div>

          {/* Intent Selector + Submit CTA */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline min-w-0">
            <div
              className="flex flex-wrap items-center gap-1.5 min-w-0"
              role="group"
              aria-label="Chọn mục đích luận Kỳ Môn"
              data-testid="qimen-intent-bar"
            >
              <Compass size={15} aria-hidden="true" className="shrink-0 text-ink-muted mr-0.5" />
              {QIMEN_INTENT_OPTIONS.map((opt) => {
                const isActive = intent === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setIntent(opt.id)}
                    className={`min-h-[44px] rounded-md px-3 py-1.5 text-[13px] font-semibold border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-vermilion-soft text-vermilion-ink border-vermilion-border'
                        : 'bg-transparent text-ink-secondary border-hairline hover:bg-recessed hover:text-ink'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              data-testid="qimen-submit-btn"
              aria-busy={loading}
              className="vm-btn vm-btn-primary min-h-[44px] shrink-0"
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>{loading ? 'Đang an bàn...' : 'Lập Bàn Kỳ Môn'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          data-testid="qimen-error-alert"
          className="vm-expert-card vm-expert-card-accent flex flex-col gap-2"
        >
          <div className="flex items-center gap-2 text-vermilion-ink font-semibold text-[14px]">
            <AlertTriangle size={16} aria-hidden="true" />
            <span>Không thể lập bàn Kỳ Môn</span>
          </div>
          <p className="m-0 text-[13.5px] text-ink-secondary">{error}</p>
        </div>
      )}

      {/* Initial Loading State */}
      {loading && !data && (
        <div
          role="status"
          aria-live="polite"
          className="vm-expert-card text-center py-6 text-[14px] text-ink-secondary"
        >
          Đang tính Giờ Mặt Trời Thật và an bàn Cửu Cung Kỳ Môn Độn Giáp...
        </div>
      )}

      {/* Results */}
      {data && (
        <>
          {/* Top Summary Banner */}
          <div
            data-testid="qimen-summary-banner"
            className="vm-expert-card min-w-0 max-w-full flex flex-col gap-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span
                  data-testid="qimen-ju-badge"
                  className="inline-flex items-center rounded-full border border-gold-border bg-gold-soft px-3 py-1 text-[13px] font-bold text-gold-ink"
                >
                  {data.qimen.juLabelVi}
                </span>
                <span className="inline-flex items-center rounded-full border border-hairline bg-canvas px-2.5 py-1 text-[12.5px] font-medium text-ink">
                  {data.qimen.solarTermVi} · {data.qimen.yuanVi}
                </span>
                <span className="inline-flex items-center rounded-full border border-hairline bg-canvas px-2.5 py-1 text-[12px] text-ink-secondary">
                  {data.qimenAnalysis.centerPalaceConventionVi}
                </span>
              </div>
              <div className="text-[12.5px] text-ink-secondary tabular-nums">
                Tuần Thủ: <strong className="text-ink">{data.qimen.xunHead.xunNameVi}</strong> (
                {data.qimen.xunHead.hiddenStemVi})
              </div>
            </div>

            {/* Synchronized Four Pillars + Trực Phù / Trực Sử */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 min-w-0">
              {[
                { label: 'Trụ Năm', value: data.canChiYear },
                { label: 'Trụ Tháng', value: data.canChiMonth },
                { label: 'Trụ Ngày', value: data.canChiDay },
                { label: 'Trụ Giờ', value: data.canChiHour },
              ].map((pillar) => (
                <div
                  key={pillar.label}
                  className="rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 min-w-0"
                >
                  <div className="text-[11px] uppercase tracking-wider text-ink-muted">
                    {pillar.label}
                  </div>
                  <div className="text-[13.5px] font-bold text-ink truncate">{pillar.value}</div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-secondary">
              <span>
                Trực Phù:{' '}
                <strong className="text-ink">
                  {data.qimen.trucPhu.starVi} (Cung {data.qimen.trucPhu.originPalace} →{' '}
                  {data.qimen.trucPhu.targetPalace})
                </strong>
              </span>
              <span>
                Trực Sử:{' '}
                <strong className="text-ink">
                  {data.qimen.trucSu.gateVi} (Cung {data.qimen.trucSu.originPalace} →{' '}
                  {data.qimen.trucSu.targetPalace})
                </strong>
              </span>
              <span>
                Tuần Không:{' '}
                <strong className="text-ink">{data.qimen.tuanKhong.branchesVi.join(', ')}</strong>
              </span>
              <span>
                Dịch Mã: <strong className="text-ink">{data.qimen.maTinh.branchVi}</strong>
              </span>
            </div>

            {/* Ngũ Bất Ngộ Thời High-Visibility Alert */}
            {structural?.isNguBatNgoThoi && (
              <div
                role="alert"
                data-testid="qimen-ngu-bat-ngo-thoi-alert"
                className="rounded-xl border-2 border-vermilion-border bg-vermilion-soft px-3.5 py-3 flex items-start gap-2.5 text-vermilion-ink"
              >
                <ShieldAlert size={20} aria-hidden="true" className="shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="m-0 text-[13.5px] font-bold">
                    Cảnh Báo Ngũ Bất Ngộ Thời (五不遇時)
                  </p>
                  <p className="m-0 mt-0.5 text-[13px] leading-relaxed">
                    {structural.nguBatNgoThoi.warningVi}
                  </p>
                </div>
              </div>
            )}

            {/* Structural Pattern Badges & Summary */}
            {structural && (
              <div className="flex flex-col gap-1.5 pt-1 border-t border-hairline">
                {structural.labelsVi.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {structural.labelsVi.map((label) => (
                      <span
                        key={label}
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold ${
                          /Ngũ Bất Ngộ|Phục Ngâm|Phản Ngâm|Nhập Mộ/.test(label)
                            ? 'border-vermilion-border bg-vermilion-soft text-vermilion-ink'
                            : 'border-gold-border bg-gold-soft text-gold-ink'
                        }`}
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                )}
                <p className="m-0 text-[13px] leading-relaxed text-ink-secondary">
                  {structural.summaryVi}
                </p>
              </div>
            )}
          </div>

          {/* 3×3 Cửu Cung Lạc Thư Grid (4-9-2 / 3-5-7 / 8-1-6) */}
          <div className="vm-expert-card min-w-0 max-w-full">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
              <h3 className="m-0 text-[15px] font-bold text-ink">
                Cửu Cung Lạc Thư (4-9-2 / 3-5-7 / 8-1-6)
              </h3>
              <span className="text-[12px] text-ink-muted">
                Chạm từng cung để xem chi tiết Khắc Ứng &amp; Cách Cục
              </span>
            </div>

            <div
              data-testid="qimen-loshu-grid"
              role="group"
              aria-label="Bàn Cửu Cung Lạc Thư Kỳ Môn Độn Giáp"
              className="grid grid-cols-3 gap-1.5 sm:gap-2.5 w-full min-w-0"
            >
              {LO_SHU_GRID_ORDER.map((palaceNum) => {
                const raw = rawPalaceMap.get(palaceNum);
                if (palaceNum === 5) {
                  const center = data.qimenAnalysis.centerPalace;
                  return (
                    <div
                      key={5}
                      data-testid="qimen-palace-5"
                      className="min-w-0 overflow-hidden rounded-xl border border-dashed border-gold-border bg-canvas/80 p-2 sm:p-3 flex flex-col justify-between gap-1 text-center"
                    >
                      <div className="text-[11px] sm:text-[12px] font-bold text-gold-ink truncate">
                        Trung Cung 5
                      </div>
                      <div className="text-[11px] sm:text-[12.5px] font-semibold text-ink">
                        Địa: {center.earthStemVi ?? raw?.earthStemVi ?? '—'}
                      </div>
                      <div className="text-[10px] sm:text-[11px] text-ink-secondary leading-snug">
                        {center.conventionVi}
                        {center.carrierTrigramVi && center.carrierPalace !== null
                          ? ` → ${center.carrierTrigramVi} ${center.carrierPalace}`
                          : ''}
                      </div>
                    </div>
                  );
                }

                const analysis = analysisPalaceMap.get(palaceNum);
                const isSelected = selectedPalace === palaceNum;
                const heavenLabel = analysis?.heavenStemVi ?? raw?.heavenStemVi ?? '—';
                const carriedLabel = analysis?.carriedHeavenStemVi ?? raw?.carriedHeavenStemVi;
                const earthLabel = analysis?.earthStemVi ?? raw?.earthStemVi ?? '—';
                const polarity = analysis?.polarity ?? 'trung';

                return (
                  <button
                    key={palaceNum}
                    type="button"
                    data-testid={`qimen-palace-${palaceNum}`}
                    aria-pressed={isSelected}
                    aria-label={`Cung ${raw?.trigramVi ?? palaceNum} ${palaceNum}, hướng ${raw?.directionVi ?? ''}, ${raw?.gateVi ?? ''}, ${raw?.starVi ?? ''}, ${raw?.deityVi ?? ''}, điểm ${analysis?.score ?? ''}`}
                    onClick={() => setSelectedPalace(palaceNum)}
                    className={`min-w-0 min-h-[124px] sm:min-h-[146px] overflow-hidden rounded-xl border p-1.5 sm:p-2.5 text-left flex flex-col justify-between gap-1 transition-all cursor-pointer focus:outline-none focus:ring-2 focus:ring-gold-border ${
                      isSelected
                        ? 'ring-2 ring-gold-border border-gold-border bg-surface shadow-sm'
                        : polarityToneClasses(polarity)
                    }`}
                  >
                    {/* Header: Trigram + Direction + Score */}
                    <div className="flex items-center justify-between gap-1 min-w-0 w-full">
                      <span className="text-[10.5px] sm:text-[12px] font-bold text-ink truncate">
                        {raw?.trigramVi ?? ''} {palaceNum}
                      </span>
                      {analysis && (
                        <span className="shrink-0 text-[10px] sm:text-[11px] font-bold tabular-nums px-1 py-0.5 rounded bg-canvas/80 text-ink">
                          {analysis.score}đ
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] sm:text-[11px] text-ink-muted truncate">
                      {raw?.directionVi ?? ''}
                    </div>

                    {/* Core Triad: Deity / Star / Gate */}
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <div className="text-[10.5px] sm:text-[12px] font-semibold text-ink-secondary truncate">
                        {raw?.deityVi ?? '—'}
                      </div>
                      <div className="text-[10.5px] sm:text-[12px] font-medium text-ink truncate">
                        {raw?.starVi ?? '—'}
                        {raw?.carriedStarVi ? (
                          <span className="ml-1 inline-block rounded bg-gold-soft px-1 text-[9.5px] font-semibold text-gold-ink">
                            +{raw.carriedStarVi}
                          </span>
                        ) : null}
                      </div>
                      <div className="text-[11px] sm:text-[12.5px] font-bold text-ink truncate">
                        {raw?.gateVi ?? '—'}
                      </div>
                    </div>

                    {/* Heaven / Earth Stems */}
                    <div className="flex items-center justify-between gap-1 text-[10.5px] sm:text-[11.5px] font-semibold border-t border-hairline/70 pt-1 min-w-0">
                      <span className="truncate text-ink">
                        T:{heavenLabel}
                        {carriedLabel ? `+${carriedLabel}` : ''}
                      </span>
                      <span className="truncate text-ink-secondary">Đ:{earthLabel}</span>
                    </div>

                    {/* Compact Classical Badges */}
                    <div className="flex flex-wrap gap-0.5 sm:gap-1 min-w-0">
                      {raw?.isTrucPhu && (
                        <span className="rounded bg-gold-soft px-1 py-0.5 text-[9.5px] font-bold text-gold-ink">
                          Trực Phù
                        </span>
                      )}
                      {raw?.isTrucSu && (
                        <span className="rounded bg-gold-soft px-1 py-0.5 text-[9.5px] font-bold text-gold-ink">
                          Trực Sử
                        </span>
                      )}
                      {analysis?.isMaXungKhong ? (
                        <span className="rounded bg-gold-soft px-1 py-0.5 text-[9.5px] font-bold text-gold-ink">
                          Mã Xung Không
                        </span>
                      ) : (
                        <>
                          {raw?.isTuanKhong && (
                            <span className="rounded bg-recessed px-1 py-0.5 text-[9.5px] font-semibold text-ink-secondary">
                              Tuần Không
                            </span>
                          )}
                          {raw?.isMaTinh && (
                            <span className="rounded bg-gold-soft px-1 py-0.5 text-[9.5px] font-semibold text-gold-ink">
                              Mã Tinh
                            </span>
                          )}
                        </>
                      )}
                      {analysis?.isLucNghiKichHinh && (
                        <span className="rounded bg-vermilion-soft px-1 py-0.5 text-[9.5px] font-bold text-vermilion-ink">
                          Kích Hình
                        </span>
                      )}
                      {analysis?.cuuDon.map((don) => (
                        <span
                          key={don.id}
                          className="rounded bg-gold-soft px-1 py-0.5 text-[9.5px] font-bold text-gold-ink"
                        >
                          {don.nameVi}
                        </span>
                      ))}
                      {(analysis?.isTamKyNhapMo || analysis?.isThoiCanNhapMo) && (
                        <span className="rounded bg-vermilion-soft px-1 py-0.5 text-[9.5px] font-semibold text-vermilion-ink">
                          Nhập Mộ
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Palace Detail Box */}
            {activePalaceDetail && (
              <div
                data-testid="qimen-palace-detail"
                className="mt-3 rounded-xl border border-hairline bg-canvas p-3 flex flex-col gap-2 min-w-0"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="m-0 text-[14px] font-bold text-ink">
                    Chi tiết cung {activePalaceDetail.trigramVi} {activePalaceDetail.palace} · Hướng{' '}
                    {activePalaceDetail.directionVi} ({activePalaceDetail.tierVi} ·{' '}
                    {activePalaceDetail.score} điểm)
                  </h4>
                  {activePalaceDetail.gateRelation && (
                    <span className="text-[12px] font-semibold text-ink-secondary">
                      Môn–Cung: {activePalaceDetail.gateRelation.labelVi}
                    </span>
                  )}
                </div>

                {activePalaceDetail.khacUngEntries.length > 0 && (
                  <div className="flex flex-col gap-1">
                    {activePalaceDetail.khacUngEntries.map((ku) => (
                      <p
                        key={`${ku.source}-${ku.pair}`}
                        className="m-0 text-[13px] leading-relaxed text-ink-secondary"
                      >
                        <strong className="text-ink">
                          {ku.nameVi} ({ku.pair}
                          {ku.source === 'carried' ? ' · Ký cung' : ''}):
                        </strong>{' '}
                        {ku.meaningVi}
                      </p>
                    ))}
                  </div>
                )}

                {activePalaceDetail.cuuDon.length > 0 && (
                  <div className="flex flex-col gap-1">
                    {activePalaceDetail.cuuDon.map((don) => (
                      <p key={don.id} className="m-0 text-[13px] leading-relaxed text-gold-ink">
                        <strong>
                          {don.nameVi} ({don.basisVi}):
                        </strong>{' '}
                        {don.meaningVi}
                      </p>
                    ))}
                  </div>
                )}

                {activePalaceDetail.lucNghiKichHinh.map((kh) => (
                  <p
                    key={`${kh.source}-${kh.stemVi}`}
                    className="m-0 text-[13px] leading-relaxed text-vermilion-ink"
                  >
                    <strong>Kích Hình ({kh.stemVi}):</strong> {kh.warningVi}
                  </p>
                ))}

                {activePalaceDetail.nhapMo.map((nm) => (
                  <p
                    key={`${nm.kind}-${nm.stemVi}-${nm.source}`}
                    className="m-0 text-[13px] leading-relaxed text-vermilion-ink"
                  >
                    {nm.warningVi}
                  </p>
                ))}

                {activePalaceDetail.gateRelation && (
                  <p className="m-0 text-[12.5px] text-ink-muted">
                    {activePalaceDetail.gateRelation.descriptionVi}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Top 3 Recommended Directions + Avoid Directions */}
          <div
            data-testid="qimen-best-directions"
            className="vm-expert-card min-w-0 max-w-full flex flex-col gap-2.5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="m-0 text-[15px] font-bold text-ink">
                Phương Vị Cát Lợi Ưu Tiên ({data.qimenAnalysis.intentLabelVi})
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 min-w-0">
              {data.qimenAnalysis.bestDirections.slice(0, 3).map((dir, index) => (
                <article
                  key={dir.palace}
                  className="rounded-xl border border-gold-border bg-canvas p-3 flex flex-col gap-1.5 min-w-0"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-bold text-ink">
                      #{index + 1} · Hướng {dir.directionVi} ({dir.trigramVi})
                    </span>
                    <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[11.5px] font-bold text-gold-ink tabular-nums">
                      {dir.score}đ · {dir.tierVi}
                    </span>
                  </div>
                  <div className="text-[12.5px] font-medium text-ink-secondary">
                    {[dir.gateVi, dir.starVi, dir.deityVi].filter(Boolean).join(' · ')}
                  </div>
                  {(dir.cuuDonNamesVi.length > 0 || dir.khacUngNamesVi.length > 0) && (
                    <div className="flex flex-wrap gap-1">
                      {dir.cuuDonNamesVi.map((name) => (
                        <span
                          key={name}
                          className="rounded bg-gold-soft px-1.5 py-0.5 text-[11px] font-semibold text-gold-ink"
                        >
                          {name}
                        </span>
                      ))}
                      {dir.khacUngNamesVi.slice(0, 2).map((name) => (
                        <span
                          key={name}
                          className="rounded bg-surface border border-hairline px-1.5 py-0.5 text-[11px] text-ink-secondary"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="m-0 text-[12.5px] leading-relaxed text-ink-secondary">
                    {dir.summaryVi}
                  </p>
                </article>
              ))}
            </div>

            {data.qimenAnalysis.avoidDirections.length > 0 && (
              <div className="rounded-lg border border-vermilion-border/70 bg-vermilion-soft/30 px-3 py-2 text-[12.5px] text-ink-secondary">
                <strong className="text-vermilion-ink">Phương nên tránh: </strong>
                {data.qimenAnalysis.avoidDirections
                  .slice(0, 3)
                  .map(
                    (d) =>
                      `${d.directionVi} (${d.gateVi ?? d.trigramVi} · ${d.score}đ${d.isLucNghiKichHinh ? ', Kích Hình' : ''})`,
                  )
                  .join('; ')}
                .
              </div>
            )}

            <p className="m-0 text-[13px] leading-relaxed text-ink-secondary">
              {data.qimenAnalysis.directionalAdviceVi}
            </p>
          </div>
        </>
      )}
    </section>
  );
}
