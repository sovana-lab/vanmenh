import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CalendarCheck,
  Check,
  Clock,
  Copy,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  fetchTrachNhat,
  toBirthInputPayload,
} from '../lib/apiClient';
import { copyTextWithFallback } from '../lib/clipboard';
import { formatCalendarModeVi, type BirthProfileState } from '../lib/urlState';
import { TermHelpPopover } from './ui/term-help-popover';
import type {
  WebTrachNhatActivity,
  WebTrachNhatDayResult,
  WebTrachNhatReport,
  WebTrachNhatTierVi,
} from '../types/viewModels';

export interface TrachNhatTabProps {
  profile: BirthProfileState;
}

interface ActivityOption {
  slug: WebTrachNhatActivity;
  label: string;
}

export const TRACH_NHAT_ACTIVITIES: readonly ActivityOption[] = [
  { slug: 'tong-quat', label: 'Tổng quát' },
  { slug: 'khai-truong', label: 'Khai trương' },
  { slug: 'ky-hop-dong', label: 'Ký hợp đồng' },
  { slug: 'cuoi-hoi', label: 'Cưới hỏi' },
  { slug: 'dong-tho', label: 'Động thổ' },
  { slug: 'nhap-trach', label: 'Nhập trạch' },
  { slug: 'xuat-hanh', label: 'Xuất hành' },
  { slug: 'giao-dich', label: 'Giao dịch' },
] as const;

const MAX_SPAN_DAYS = 93;
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatIsoUtc(ms: number): string {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

function getDefaultVietnamDateRange(): { startDate: string; endDate: string } {
  const vnNow = new Date(Date.now() + 7 * 3600_000);
  const year = Math.min(2100, Math.max(1900, vnNow.getUTCFullYear()));
  const startMs = Date.UTC(year, vnNow.getUTCMonth(), vnNow.getUTCDate());
  const maxMs = Date.UTC(2100, 11, 31);
  const endMs = Math.min(maxMs, startMs + 13 * 86_400_000);
  return {
    startDate: formatIsoUtc(startMs),
    endDate: formatIsoUtc(endMs),
  };
}

function addDaysToIso(isoDate: string, deltaDays: number): string {
  const m = ISO_DATE_RE.exec(isoDate);
  if (!m) return isoDate;
  const startMs = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const minMs = Date.UTC(1900, 0, 1);
  const maxMs = Date.UTC(2100, 11, 31);
  const targetMs = Math.min(maxMs, Math.max(minMs, startMs + deltaDays * 86_400_000));
  return formatIsoUtc(targetMs);
}

function computeSpanDays(startDate: string, endDate: string): number | null {
  const sm = ISO_DATE_RE.exec(startDate);
  const em = ISO_DATE_RE.exec(endDate);
  if (!sm || !em) return null;
  const sMs = Date.UTC(Number(sm[1]), Number(sm[2]) - 1, Number(sm[3]));
  const eMs = Date.UTC(Number(em[1]), Number(em[2]) - 1, Number(em[3]));
  return Math.round((eMs - sMs) / 86_400_000) + 1;
}

function formatViDisplayDate(isoDate: string): string {
  const m = ISO_DATE_RE.exec(isoDate);
  if (!m) return isoDate;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

function tierToneClass(tier: WebTrachNhatTierVi): string {
  if (tier === 'Đại Cát' || tier === 'Thuận Lợi') return 'is-cat';
  if (tier === 'Trung Hòa') return 'is-trung';
  return 'is-hung';
}

export type TrachNhatQueryMode = 'range' | 'single';
export type TrachNhatTierFilter = 'all' | 'auspicious' | 'neutral_plus';

export function TrachNhatTab({ profile }: TrachNhatTabProps) {
  const [initialRange] = useState(() => getDefaultVietnamDateRange());
  const hasValidBirthDate = Boolean(profile.hasBirthDate);
  const [queryMode, setQueryMode] = useState<TrachNhatQueryMode>('range');
  const [singleDate, setSingleDate] = useState<string>(() => initialRange.startDate);
  const [usePersonalProfile, setUsePersonalProfile] = useState<boolean>(hasValidBirthDate);
  const [tierFilter, setTierFilter] = useState<TrachNhatTierFilter>('all');
  const [activity, setActivity] = useState<WebTrachNhatActivity>('tong-quat');
  const [startDate, setStartDate] = useState<string>(() => initialRange.startDate);
  const [endDate, setEndDate] = useState<string>(() => initialRange.endDate);
  const [queryNonce, setQueryNonce] = useState<number>(0);

  const [report, setReport] = useState<WebTrachNhatReport | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedDayIso, setSelectedDayIso] = useState<string | null>(null);
  const [copiedDigest, setCopiedDigest] = useState<boolean>(false);

  const validateDates = useCallback((sDate: string, eDate: string): string | null => {
    const span = computeSpanDays(sDate, eDate);
    if (span === null) {
      return 'Vui lòng chọn ngày bắt đầu và ngày kết thúc hợp lệ.';
    }
    if (span < 1) {
      return 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.';
    }
    if (span > MAX_SPAN_DAYS) {
      return `Khoảng tra cứu tối đa là ${MAX_SPAN_DAYS} ngày (hiện chọn ${span} ngày).`;
    }
    return null;
  }, []);

  const effectiveStartDate = queryMode === 'single' ? singleDate : startDate;
  const effectiveEndDate = queryMode === 'single' ? singleDate : endDate;

  useEffect(() => {
    const validationErr = validateDates(effectiveStartDate, effectiveEndDate);
    if (validationErr) {
      setLoading(false);
      setError(validationErr);
      return;
    }

    const ctrl = new AbortController();
    setLoading(true);
    setError(null);

    const shouldAttachBirth = usePersonalProfile && hasValidBirthDate;

    fetchTrachNhat(
      {
        ...(shouldAttachBirth ? { birthInput: toBirthInputPayload(profile) } : {}),
        startDate: effectiveStartDate,
        endDate: effectiveEndDate,
        activity,
        location: profile.birthLocation.trim() || 'Hà Nội',
        calendarMode: profile.calendarMode,
        topN: 5,
      },
      ctrl.signal,
    )
      .then((res) => {
        if (!ctrl.signal.aborted) {
          setReport(res);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!ctrl.signal.aborted) {
          setError(
            err instanceof Error ? err.message : 'Không thể tính toán lịch Chọn Ngày Tốt lúc này.',
          );
          setLoading(false);
        }
      });

    return () => {
      ctrl.abort();
    };
  }, [
    profile,
    hasValidBirthDate,
    usePersonalProfile,
    activity,
    effectiveStartDate,
    effectiveEndDate,
    queryNonce,
    validateDates,
  ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateDates(effectiveStartDate, effectiveEndDate);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    setQueryNonce((n) => n + 1);
  };

  const applyQuickSpan = (days: number) => {
    const base = ISO_DATE_RE.test(startDate) ? startDate : getDefaultVietnamDateRange().startDate;
    setStartDate(base);
    setEndDate(addDaysToIso(base, days - 1));
  };

  const handleCopyDigest = async () => {
    if (!report) return;
    const ok = await copyTextWithFallback(report.sha256);
    if (ok) {
      setCopiedDigest(true);
      window.setTimeout(() => setCopiedDigest(false), 2200);
    }
  };

  const handleFocusDay = (dayIso: string) => {
    setSelectedDayIso(dayIso);
    const el = document.getElementById(`vm-tn-day-${dayIso}`);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const activeActivityLabel =
    TRACH_NHAT_ACTIVITIES.find((item) => item.slug === activity)?.label ?? 'Tổng quát';

  return (
    <div
      className="vm-workspace-column vm-tn-root"
      role="tabpanel"
      aria-labelledby="trach-nhat-heading"
    >
      {/* Header & Controls Card */}
      <section className="vm-expert-card">
        <p className="vm-kicker-label">TRẠCH NHẬT CÁ NHÂN HÓA · HIỆP KỶ BIỆN PHƯƠNG THƯ</p>
        <h2 id="trach-nhat-heading" className="vm-expert-h2">
          Chọn Ngày Tốt Theo Bản Mệnh
        </h2>
        <p className="vm-reading-prose" style={{ fontSize: '0.96rem', color: 'var(--ink-secondary)' }}>
          Đánh giá từng ngày theo <strong>12 Trực</strong> (Kiến Trừ), <strong>28 Tú</strong> (Nhị Thập Bát Tú),{' '}
          <strong>Hoàng Đạo – Hắc Đạo</strong>, <strong>6 Giờ Hoàng Đạo</strong> và tự động lọc xung khắc Thái Tuế,
          Nhật Chi, Kỵ Thần theo lá số của bạn.
        </p>

        {report?.personalProfile && (
          <div className="vm-tn-profile-pills" aria-label="Thông số bản mệnh đang đối chiếu">
            <span className="vm-tn-meta-pill">
              Tuổi: <strong>{report.personalProfile.natalYearCanChi}</strong>
            </span>
            <span className="vm-tn-meta-pill">
              Nhật trụ: <strong>{report.personalProfile.natalDayCanChi}</strong>
            </span>
            <span className="vm-tn-meta-pill">
              Dụng Thần: <strong>{report.personalProfile.dungThanElementVi}</strong>
            </span>
            <span className="vm-tn-meta-pill">
              Hỷ Thần: <strong>{report.personalProfile.hyThanElementVi}</strong>
            </span>
            {report.personalProfile.menhBranchVi && (
              <span className="vm-tn-meta-pill">
                Cung Mệnh: <strong>{report.personalProfile.menhBranchVi}</strong>
              </span>
            )}
          </div>
        )}

        <form className="vm-tn-form" onSubmit={handleSubmit}>
          <div className="vm-tn-field-group">
            <span className="vm-tn-field-label" id="vm-tn-mode-label">
              Chế độ tra cứu
            </span>
            <div
              className="vm-tn-quick-ranges"
              role="group"
              aria-labelledby="vm-tn-mode-label"
            >
              <button
                type="button"
                aria-pressed={queryMode === 'range'}
                className={`vm-btn vm-btn-sm ${queryMode === 'range' ? 'vm-btn-primary' : 'vm-tn-range-btn'}`}
                onClick={() => setQueryMode('range')}
                data-testid="trach-nhat-mode-range"
              >
                Tìm trong khoảng ngày
              </button>
              <button
                type="button"
                aria-pressed={queryMode === 'single'}
                className={`vm-btn vm-btn-sm ${queryMode === 'single' ? 'vm-btn-primary' : 'vm-tn-range-btn'}`}
                onClick={() => setQueryMode('single')}
                data-testid="trach-nhat-mode-single"
              >
                Đánh giá 1 ngày cụ thể
              </button>
            </div>
          </div>

          <div className="vm-tn-field-group">
            <span className="vm-tn-field-label" id="vm-tn-activity-label">
              1. Chọn mục đích sự việc
            </span>
            <div
              className="vm-tn-activity-grid"
              role="group"
              aria-labelledby="vm-tn-activity-label"
            >
              {TRACH_NHAT_ACTIVITIES.map((opt) => (
                <button
                  key={opt.slug}
                  type="button"
                  aria-pressed={activity === opt.slug}
                  className={`vm-tn-activity-chip ${activity === opt.slug ? 'active' : ''}`}
                  onClick={() => setActivity(opt.slug)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {queryMode === 'single' ? (
            <>
              <div className="vm-tn-date-row">
                <label className="vm-tn-date-field" htmlFor="vm-trach-nhat-single">
                  <span className="vm-tn-field-label">Chọn ngày cần đánh giá</span>
                  <input
                    id="vm-trach-nhat-single"
                    type="date"
                    className="vm-input vm-tn-date-input"
                    min="1900-01-01"
                    max="2100-12-31"
                    value={singleDate}
                    onChange={(e) => setSingleDate(e.target.value)}
                    required
                  />
                </label>

                <div className="vm-tn-submit-wrap">
                  <button
                    type="submit"
                    className="vm-btn vm-btn-primary vm-tn-submit-btn"
                    disabled={loading}
                  >
                    {loading ? (
                      <RefreshCw size={16} aria-hidden="true" />
                    ) : (
                      <CalendarCheck size={16} aria-hidden="true" />
                    )}
                    <span>{loading ? 'Đang chấm điểm...' : 'Đánh Giá Ngày Này'}</span>
                  </button>
                </div>
              </div>

              <div className="vm-tn-quick-ranges" role="group" aria-label="Chọn nhanh ngày">
                <button
                  type="button"
                  className="vm-btn vm-btn-sm vm-tn-range-btn"
                  onClick={() => setSingleDate(getDefaultVietnamDateRange().startDate)}
                >
                  Hôm nay
                </button>
                <button
                  type="button"
                  className="vm-btn vm-btn-sm vm-tn-range-btn"
                  onClick={() => setSingleDate(addDaysToIso(getDefaultVietnamDateRange().startDate, 1))}
                >
                  Ngày mai
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="vm-tn-date-row">
                <label className="vm-tn-date-field" htmlFor="vm-trach-nhat-start">
                  <span className="vm-tn-field-label">Từ ngày</span>
                  <input
                    id="vm-trach-nhat-start"
                    type="date"
                    className="vm-input vm-tn-date-input"
                    min="1900-01-01"
                    max="2100-12-31"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                  />
                </label>

                <label className="vm-tn-date-field" htmlFor="vm-trach-nhat-end">
                  <span className="vm-tn-field-label">Đến ngày (tối đa {MAX_SPAN_DAYS} ngày)</span>
                  <input
                    id="vm-trach-nhat-end"
                    type="date"
                    className="vm-input vm-tn-date-input"
                    min="1900-01-01"
                    max="2100-12-31"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    required
                  />
                </label>

                <div className="vm-tn-submit-wrap">
                  <button
                    type="submit"
                    className="vm-btn vm-btn-primary vm-tn-submit-btn"
                    disabled={loading}
                  >
                    {loading ? (
                      <RefreshCw size={16} aria-hidden="true" />
                    ) : (
                      <CalendarCheck size={16} aria-hidden="true" />
                    )}
                    <span>{loading ? 'Đang tính lịch...' : 'Xem Ngày Tốt'}</span>
                  </button>
                </div>
              </div>

              <div className="vm-tn-quick-ranges" role="group" aria-label="Chọn nhanh khoảng ngày">
                <button
                  type="button"
                  className="vm-btn vm-btn-sm vm-tn-range-btn"
                  onClick={() => applyQuickSpan(7)}
                >
                  7 ngày
                </button>
                <button
                  type="button"
                  className="vm-btn vm-btn-sm vm-tn-range-btn"
                  onClick={() => applyQuickSpan(14)}
                >
                  14 ngày
                </button>
                <button
                  type="button"
                  className="vm-btn vm-btn-sm vm-tn-range-btn"
                  onClick={() => applyQuickSpan(30)}
                >
                  30 ngày
                </button>
              </div>
            </>
          )}

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontSize: '0.9rem',
              color: 'var(--ink-secondary)',
              cursor: hasValidBirthDate ? 'pointer' : 'not-allowed',
              marginTop: '0.25rem',
            }}
          >
            <input
              type="checkbox"
              checked={usePersonalProfile && hasValidBirthDate}
              disabled={!hasValidBirthDate}
              onChange={(e) => setUsePersonalProfile(e.target.checked)}
              data-testid="trach-nhat-personal-toggle"
            />
            <span>
              {hasValidBirthDate
                ? 'Đối chiếu theo bản mệnh (Dụng/Hỷ/Kỵ Thần & xung tuổi)'
                : 'Đang xem chế độ tổng quát (nhập ngày sinh để đối chiếu bản mệnh)'}
            </span>
          </label>
        </form>

        {error && (
          <div className="vm-callout vm-callout-vermilion" role="alert" style={{ marginTop: '0.85rem' }}>
            {error}
          </div>
        )}
      </section>

      {/* Loading Skeleton */}
      {loading && !report && (
        <section className="vm-expert-card" aria-live="polite">
          <p className="vm-kicker-label">ĐANG LẬP BẢNG TRẠCH NHẬT</p>
          <p className="vm-reading-prose" style={{ fontSize: '0.95rem' }}>
            Đang tính 12 Trực, 28 Tú, giờ Hoàng Đạo và đối chiếu xung khắc bản mệnh cho việc{' '}
            <strong>{activeActivityLabel}</strong>...
          </p>
        </section>
      )}

      {/* Top Auspicious Days (shown for multi-day ranges) */}
      {report && Array.isArray(report.topDays) && report.topDays.length > 0 && report.days.length > 1 && (
        <section className="vm-expert-card" aria-labelledby="trach-nhat-top-heading">
          <div className="vm-tn-section-head">
            <div>
              <p className="vm-kicker-label">ĐỀ XUẤT ƯU TIÊN · {activeActivityLabel.toUpperCase()}</p>
              <h3 id="trach-nhat-top-heading" className="vm-expert-h3" style={{ margin: 0 }}>
                Top {report.topDays.length} Ngày Cát Lợi Nhất ({report.totalDaysEvaluated} ngày đã chấm)
              </h3>
            </div>
            <span className="vm-tn-meta-pill">
              {report.location} · {formatCalendarModeVi(report.calendarMode)}
            </span>
          </div>

          <div className="vm-tn-top-grid">
            {report.topDays.map((day, idx) => (
              <button
                key={day.date}
                type="button"
                className={`vm-tn-top-card ${selectedDayIso === day.date ? 'is-selected' : ''}`}
                onClick={() => handleFocusDay(day.date)}
              >
                <div className="vm-tn-top-card-head">
                  <span className="vm-tn-rank">#{idx + 1}</span>
                  <span className={`vm-tn-tier-badge ${tierToneClass(day.tierVi)}`}>
                    {day.score}/100 · {day.tierVi}
                  </span>
                </div>
                <strong className="vm-tn-top-date">{formatViDisplayDate(day.date)}</strong>
                <span className="vm-tn-top-sub">
                  {day.lunarDate.labelVi} · Ngày {day.canChiDay}
                </span>
                <span className="vm-tn-top-tags">
                  Trực {day.truc12.nameVi} · Sao {day.tu28.nameVi} ·{' '}
                  {day.hoangDaoDay ? 'Hoàng Đạo' : 'Hắc Đạo'}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Detailed Day-by-Day Cards */}
      {report && Array.isArray(report.days) && report.days.length > 0 && (() => {
        const auspiciousDays = report.days.filter(
          (d) => d.tierVi === 'Đại Cát' || d.tierVi === 'Thuận Lợi',
        );
        const neutralPlusDays = report.days.filter((d) => tierToneClass(d.tierVi) !== 'is-hung');
        const filteredDays =
          tierFilter === 'auspicious'
            ? auspiciousDays
            : tierFilter === 'neutral_plus'
              ? neutralPlusDays
              : report.days;

        return (
        <section className="vm-expert-card" aria-labelledby="trach-nhat-days-heading">
          <div className="vm-tn-section-head">
            <div>
              <p className="vm-kicker-label">BẢNG CHẤM ĐIỂM CHI TIẾT</p>
              <h3 id="trach-nhat-days-heading" className="vm-expert-h3" style={{ margin: 0 }}>
                Chi Tiết 12 Trực, 28 Tú &amp; 6 Giờ Hoàng Đạo Từng Ngày
              </h3>
            </div>
            {report.days.length > 1 && (
              <div className="vm-tn-quick-ranges" role="group" aria-label="Lọc theo mức độ ngày">
                <button
                  type="button"
                  aria-pressed={tierFilter === 'all'}
                  className={`vm-btn vm-btn-sm ${tierFilter === 'all' ? 'vm-btn-primary' : 'vm-tn-range-btn'}`}
                  onClick={() => setTierFilter('all')}
                >
                  Tất cả ({report.days.length})
                </button>
                <button
                  type="button"
                  aria-pressed={tierFilter === 'auspicious'}
                  className={`vm-btn vm-btn-sm ${tierFilter === 'auspicious' ? 'vm-btn-primary' : 'vm-tn-range-btn'}`}
                  onClick={() => setTierFilter('auspicious')}
                  data-testid="trach-nhat-filter-auspicious"
                >
                  Chỉ ngày đẹp ({auspiciousDays.length})
                </button>
                <button
                  type="button"
                  aria-pressed={tierFilter === 'neutral_plus'}
                  className={`vm-btn vm-btn-sm ${tierFilter === 'neutral_plus' ? 'vm-btn-primary' : 'vm-tn-range-btn'}`}
                  onClick={() => setTierFilter('neutral_plus')}
                >
                  Trung Hòa trở lên ({neutralPlusDays.length})
                </button>
              </div>
            )}
          </div>

          {filteredDays.length === 0 ? (
            <div className="vm-callout" style={{ marginTop: '0.85rem' }}>
              <p style={{ margin: 0 }}>
                Không có ngày nào đạt mức lọc này trong khoảng đã chọn.{' '}
                <button
                  type="button"
                  className="vm-btn vm-btn-sm vm-tn-range-btn"
                  onClick={() => setTierFilter('all')}
                  style={{ marginLeft: '0.5rem' }}
                >
                  Xem tất cả ngày
                </button>
              </p>
            </div>
          ) : (
            <div className="vm-tn-days-list">
              {filteredDays.map((day) => (
                <TrachNhatDayCard
                  key={day.date}
                  day={day}
                  highlighted={selectedDayIso === day.date}
                />
              ))}
            </div>
          )}

          <div className="vm-tn-audit-bar">
            <div className="vm-tn-audit-info">
              <ShieldCheck size={16} aria-hidden="true" />
              <span>
                Mã kiểm chứng tất định:{' '}
                <code
                  className="vm-tn-digest-code"
                  data-testid="trach-nhat-digest"
                  title={report.sha256}
                >
                  {report.sha256.slice(0, 16)}…
                </code>
              </span>
            </div>
            <button
              type="button"
              className="vm-btn vm-btn-sm vm-tn-copy-btn"
              onClick={() => void handleCopyDigest()}
            >
              {copiedDigest ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              <span>{copiedDigest ? 'Đã sao chép mã' : 'Sao chép mã kiểm chứng'}</span>
            </button>
          </div>
        </section>
        );
      })()}
    </div>
  );
}

function TrachNhatDayCard({
  day,
  highlighted,
}: {
  day: WebTrachNhatDayResult;
  highlighted: boolean;
}) {
  return (
    <article
      id={`vm-tn-day-${day.date}`}
      className={`vm-tn-day-card ${highlighted ? 'is-highlighted' : ''}`}
      data-testid={`trach-nhat-day-${day.date}`}
    >
      <div className="vm-tn-day-head">
        <div className="vm-tn-day-title-col">
          <div className="vm-tn-day-dates">
            <strong className="vm-tn-solar-date">{formatViDisplayDate(day.date)}</strong>
            <span className="vm-tn-lunar-date">{day.lunarDate.labelVi}</span>
          </div>
          <div className="vm-tn-day-canchi">
            Ngày <strong>{day.canChiDay}</strong> · Tháng {day.canChiMonth} · Năm {day.canChiYear} · Tiết{' '}
            <strong>{day.solarTermVi}</strong>
          </div>
        </div>

        <div className="vm-tn-score-col">
          <span className={`vm-tn-tier-badge ${tierToneClass(day.tierVi)}`}>
            {day.score}/100 · {day.tierVi}
          </span>
          <span className={`vm-tn-hd-pill ${day.hoangDaoDay ? 'is-cat' : 'is-hung'}`}>
            {day.hoangDaoDay ? 'Ngày Hoàng Đạo' : 'Ngày Hắc Đạo'} ({day.hoangDaoGodVi})
          </span>
        </div>
      </div>

      {/* 12 Trực & 28 Tú Summary */}
      <div className="vm-tn-pillars-grid">
        <div className="vm-tn-pillar-box">
          <div className="flex items-center gap-1.5">
            <span className="vm-tn-pillar-kicker">12 Trực (Kiến Trừ)</span>
            <TermHelpPopover term="12 Trực (Kiến Trừ)">
              Chu kỳ 12 trạng thái luân phiên mỗi ngày (Kiến, Trừ, Mãn, Bình, Định, Chấp, Phá, Nguy, Thành, Thu, Khai, Bế). Ví dụ trực Khai, Thành hợp khởi sự; Phá, Nguy nên tránh việc lớn.
            </TermHelpPopover>
          </div>
          <strong className="vm-tn-pillar-val">
            Trực {day.truc12.nameVi} ({day.truc12.hanZi})
            {day.truc12.isNguyetPha ? ' · Nguyệt Phá' : ''}
          </strong>
          <p className="vm-tn-pillar-desc">{day.truc12.summaryVi}</p>
        </div>

        <div className="vm-tn-pillar-box">
          <div className="flex items-center gap-1.5">
            <span className="vm-tn-pillar-kicker">28 Tú (Nhị Thập Bát Tú)</span>
            <TermHelpPopover term="28 Tú (Nhị Thập Bát Tú)">
              28 chòm sao cổ luân phiên trực ngày, giúp lọc ngày thuận cho cưới hỏi, ký kết hay nên giữ ổn định.
            </TermHelpPopover>
          </div>
          <strong className="vm-tn-pillar-val">
            Sao {day.tu28.fullNameVi} ({day.tu28.hanZi})
          </strong>
          <p className="vm-tn-pillar-desc">
            {day.tu28.quadrantVi} · {day.tu28.summaryVi}
          </p>
        </div>
      </div>

      {/* 6 Hoàng Đạo Hours */}
      <div className="vm-tn-hours-block">
        <div className="vm-tn-hours-label">
          <Clock size={14} aria-hidden="true" />
          <span>6 Giờ Hoàng Đạo trong ngày</span>
          <TermHelpPopover term="6 Giờ Hoàng Đạo trong ngày">
            Các khung giờ cát lợi nhất trong ngày. Nếu có nhãn &ldquo;Xung bản mệnh&rdquo;, bạn nên ưu tiên chọn khung giờ Hoàng Đạo khác để an tâm hơn.
          </TermHelpPopover>
        </div>
        <div className="vm-tn-hours-grid">
          {day.hoangDaoHours.map((slot) => (
            <div
              key={`${day.date}-${slot.branchIndex}`}
              className={`vm-tn-hour-chip ${slot.isPersonalClash ? 'is-clash' : ''}`}
            >
              <div className="vm-tn-hour-top">
                <strong>Giờ {slot.branchVi}</strong>
                <span>{slot.timeRange}</span>
              </div>
              <div className="vm-tn-hour-sub">
                <span>
                  {slot.canChiVi} · {slot.godVi}
                </span>
                {slot.isPersonalClash && <span className="vm-tn-clash-tag">Xung bản mệnh</span>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Auspicious & Clash Reasons */}
      {(day.auspiciousReasons.length > 0 || day.clashReasons.length > 0) && (
        <div className="vm-tn-reasons-grid">
          {day.auspiciousReasons.length > 0 && (
            <div className="vm-tn-reason-col is-cat">
              <div className="vm-tn-reason-head">
                <Sparkles size={14} aria-hidden="true" />
                <span>Điểm cát lợi ({day.auspiciousReasons.length})</span>
              </div>
              <ul className="vm-tn-reason-list">
                {day.auspiciousReasons.map((reason, i) => (
                  <li key={`${day.date}-cat-${i}`}>{reason}</li>
                ))}
              </ul>
            </div>
          )}

          {day.clashReasons.length > 0 && (
            <div className="vm-tn-reason-col is-hung">
              <div className="vm-tn-reason-head">
                <AlertTriangle size={14} aria-hidden="true" />
                <span>Lưu ý &amp; xung khắc ({day.clashReasons.length})</span>
              </div>
              <ul className="vm-tn-reason-list">
                {day.clashReasons.map((reason, i) => (
                  <li key={`${day.date}-hung-${i}`}>{reason}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
