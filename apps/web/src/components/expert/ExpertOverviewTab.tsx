import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarRange,
  ChevronDown,
  ChevronUp,
  Compass,
  ShieldAlert,
} from 'lucide-react';
import type {
  WebExpertPalaceScore,
  WebExpertReportViewModel,
  WebFullBundle,
} from '../../types/viewModels';
import { convertCalendar } from '../../lib/apiClient';
import {
  formatMonthlyPulseVi,
  formatMonthlyWaveDotLabelVi,
  formatPalaceTwoAxisSummary,
  pulseFromDelta,
  sanitizeLegacyTuViScoreText,
  tierFromScore,
} from '../../lib/classicalPulseLabels';
import { describeTemporalBirth, type BirthHourDescription } from '../../lib/textDossier';
import type { ReadingModeId } from '../../lib/readingPrefs';
import { scrollWithReducedMotion } from '../../lib/scroll';
import { GlossaryText } from '../ui/GlossaryText';
import { CitationAccordion } from './CitationAccordion';
import { DailyBriefingCard } from './DailyBriefingCard';
import { HonestCheckCard } from './HonestCheckCard';
import { MonthlyTransitTimeline } from '../MonthlyTransitTimeline';
import { NumerologyConvergenceCard } from '../NumerologyConvergenceCard';

export interface ExpertOverviewTabProps {
  bundle: WebFullBundle;
  birthHour?: BirthHourDescription;
  report: WebExpertReportViewModel;
  readingMode?: ReadingModeId;
  onSwitchToExpert?: () => void;
  onInspectPalace: (branchIndex: number) => void;
  onGoToHandbook: () => void;
  onGoToQa: () => void;
  onGoToRectification: () => void;
  onChangeTargetYear?: (year: number) => void;
}

function tierColor(tier: WebExpertPalaceScore['tierVi']): string {
  switch (tier) {
    case 'Đại Cát':
      return 'var(--jade-ink)';
    case 'Thuận Lợi':
      return 'var(--elem-thuy)';
    case 'Trung Hòa':
      return 'var(--elem-kim)';
    case 'Cần Lưu Tâm':
      return 'var(--astral-gold-ink)';
    case 'Báo Động':
      return 'var(--vermilion-ink)';
  }
}

const CORE_PALACE_ORDER = ['Mệnh', 'Quan Lộc', 'Tài Bạch', 'Phu Thê'];

function formatPlainLunarMonthLabel(lunarMonth: number): string {
  return `Tháng ${lunarMonth} ÂL`;
}

function buildSelfCultivationCueVi(palaceName: string): string {
  switch (palaceName) {
    case 'Mệnh':
      return 'Giữ tâm thế điềm tĩnh trước lời khen chê, tập lắng nghe trọn vẹn trước khi phản ứng.';
    case 'Tài Bạch':
      return 'Ghi chép thu chi rành mạch và chừa khoảng dừng 24 giờ trước mọi quyết định chi tiêu hoặc đầu tư lớn.';
    case 'Quan Lộc':
      return 'Lấy chữ tín và sự đúng hẹn làm gốc, hoàn thành dứt điểm từng việc nhỏ thay vì ôm đồm nhiều hướng.';
    case 'Phu Thê':
      return 'Thực tập nói điều khó nghe bằng giọng điềm đạm và giữ lời hứa nhỏ trong sinh hoạt hằng ngày.';
    case 'Phúc Đức':
      return 'Dành 15 phút tĩnh lặng mỗi ngày buông bớt lo âu vặt, giữ lòng biết ơn với gia đình và người nâng đỡ.';
    case 'Tật Ách':
      return 'Ưu tiên ngủ đúng giờ, giữ nhịp sinh hoạt điều độ và cân bằng nghỉ ngơi sớm thay vì đợi kiệt sức mới chỉnh.';
    case 'Điền Trạch':
      return 'Giữ nếp sống ngăn nắp từ góc nhà, kiểm tra kỹ giấy tờ pháp lý trước khi giao dịch đất đai, nhà cửa.';
    case 'Thiên Di':
      return 'Điềm đạm khi bước vào môi trường mới, chọn lọc bạn đồng hành tin cậy thay vì chạy theo số đông.';
    default:
      return 'Chọn một thói quen tốt nhỏ nhất ở phương diện này và giữ đều mỗi ngày trong 30 ngày tới.';
  }
}

const WAVE_SVG_W = 640;
const WAVE_SVG_H = 170;
const WAVE_PAD_X = 28;
const WAVE_PAD_Y = 24;

export function ExpertOverviewTab({
  bundle,
  birthHour = { showClock: false, label: 'Chưa rõ giờ sinh' },
  report,
  readingMode = 'plain',
  onSwitchToExpert,
  onInspectPalace,
  onGoToHandbook,
  onGoToQa,
  onGoToRectification,
  onChangeTargetYear,
}: ExpertOverviewTabProps) {
  const isPlain = readingMode === 'plain';
  const [showAllScores, setShowAllScores] = useState(false);
  const [showPlainScores, setShowPlainScores] = useState(false);
  const [showAllMonths, setShowAllMonths] = useState(false);
  const [monthSelection, setMonthSelection] = useState<{ year: number; month: number } | null>(null);
  const [currentLunar, setCurrentLunar] = useState<{ dayKey: string; year: number; month: number } | null>(null);

  // Interpret today in Vietnam, independent of the viewer's browser timezone.
  const vnDate = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const currentCalendarYear = vnDate.getUTCFullYear();
  const civilMonth = vnDate.getUTCMonth() + 1;
  const civilDay = vnDate.getUTCDate();
  const dayKey = [currentCalendarYear, civilMonth, civilDay].join('-');
  const isCustomTargetYear = report.targetYear !== currentCalendarYear;
  const needsCurrentMonth = isPlain && report.mode === 'FULL' && !isCustomTargetYear;

  useEffect(() => {
    if (!needsCurrentMonth) return;
    const controller = new AbortController();
    void convertCalendar({
      mode: 'solar-to-lunar', calendarMode: 'VN_UTC7',
      year: currentCalendarYear, month: civilMonth, day: civilDay,
    }, controller.signal).then(({ lunar }) => {
      if (!controller.signal.aborted && lunar.lunarMonth >= 1 && lunar.lunarMonth <= 12) {
        setCurrentLunar({ dayKey, year: lunar.lunarYear, month: lunar.lunarMonth });
      }
    }).catch(() => {
      // Hide the label when the civil-to-lunar conversion is unavailable.
    });
    return () => controller.abort();
  }, [needsCurrentMonth, dayKey, currentCalendarYear, civilMonth, civilDay]);

  const prevTargetYearRef = useRef<number>(report.targetYear);
  useEffect(() => {
    if (prevTargetYearRef.current !== report.targetYear) {
      prevTargetYearRef.current = report.targetYear;
      const el = document.getElementById('vm-annual-focus-section');
      scrollWithReducedMotion(el, { block: 'start' });
    }
  }, [report.targetYear]);

  const lowestBranch = report.headline?.tuHuyetAlert?.branchIndex ?? -1;

  const monthlyWave = useMemo(
    () => [...(report.monthlyWave ?? [])].sort((a, b) => a.lunarMonth - b.lunarMonth),
    [report.monthlyWave],
  );

  const byMonth = useMemo(
    () => new Map(monthlyWave.map((entry) => [entry.lunarMonth, entry])),
    [monthlyWave],
  );

  const prioritizedScores = useMemo(
    () =>
      [
        ...(report.palaceScores ?? []).filter(
          (s) => CORE_PALACE_ORDER.includes(s.palaceName) || s.branchIndex === lowestBranch,
        ),
      ].sort((a, b) => {
        const ia = CORE_PALACE_ORDER.indexOf(a.palaceName);
        const ib = CORE_PALACE_ORDER.indexOf(b.palaceName);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return a.score - b.score;
      }),
    [report.palaceScores, lowestBranch],
  );

  const remainingScores = useMemo(() => {
    const prioritizedBranches = new Set(prioritizedScores.map((p) => p.branchIndex));
    return (report.palaceScores ?? []).filter((s) => !prioritizedBranches.has(s.branchIndex));
  }, [report.palaceScores, prioritizedScores]);

  const wavePoints = useMemo(
    () =>
      monthlyWave.map((m, idx) => {
        const x = WAVE_PAD_X + (idx / 11) * (WAVE_SVG_W - WAVE_PAD_X * 2);
        const y = WAVE_SVG_H - WAVE_PAD_Y - ((m.score - 25) / 75) * (WAVE_SVG_H - WAVE_PAD_Y * 2);
        return { x, y, entry: m };
      }),
    [monthlyWave],
  );

  const polylinePts = useMemo(
    () => wavePoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    [wavePoints],
  );

  const areaPath = useMemo(
    () =>
      wavePoints.length > 0
        ? `M ${wavePoints[0]!.x.toFixed(1)},${WAVE_SVG_H - WAVE_PAD_Y} L ${wavePoints
            .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
            .join(' L ')} L ${wavePoints[wavePoints.length - 1]!.x.toFixed(1)},${WAVE_SVG_H - WAVE_PAD_Y} Z`
        : '',
    [wavePoints],
  );

  const quickYears = useMemo(
    () =>
      Array.from(
        new Set([
          report.targetYear - 1,
          report.targetYear,
          report.targetYear + 1,
          report.targetYear + 2,
          report.targetYear + 3,
        ]),
      ).sort((a, b) => a - b),
    [report.targetYear],
  );

  if (report.mode === 'INVARIANT_ONLY' && report.invariantFallback) {
    return (
      <div className="vm-reading-column">
        <section className="border-b border-[var(--border-fine)] pb-6">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            CHẾ ĐỘ BẢO TOÀN · CHƯA KHÓA GIỜ SINH
          </p>
          <h1 className="vm-expert-h2">{report.invariantFallback.headlineVi}</h1>
          <p className="vm-reading-prose">{report.invariantFallback.explanationVi}</p>
          <ul className="vm-bullet-list mb-4">
            {report.invariantFallback.baziHighlightsVi.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
          <button
            type="button"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[var(--vermilion-anchor)] px-4 py-2.5 text-sm font-semibold text-[var(--vermilion-cta-text)] transition-colors hover:bg-[var(--vermilion-hover)] cursor-pointer"
            onClick={onGoToRectification}
          >
            <Compass size={17} aria-hidden="true" />
            <span>{report.invariantFallback.ctaLabelVi}</span>
          </button>
        </section>
        {(bundle.numerology || bundle.convergence) && (
          <div className="mt-5">
            <NumerologyConvergenceCard
              numerology={bundle.numerology}
              convergence={bundle.convergence}
            />
          </div>
        )}
      </div>
    );
  }

  const { headline, sixAspects, pastYears, annualTransitSummary } = report;
  const rankMonth = (ranked: ReadonlyArray<{ lunarMonth: number; score: number }> | undefined, peak: boolean) => {
    const compare = (a: { lunarMonth: number; score: number }, b: { lunarMonth: number; score: number }) =>
      (peak ? b.score - a.score : a.score - b.score) || a.lunarMonth - b.lunarMonth;
    const first = [...(ranked ?? [])].filter(item => byMonth.has(item.lunarMonth)).sort(compare)[0];
    return first ? byMonth.get(first.lunarMonth) : [...monthlyWave].sort(compare)[0];
  };

  const peakMonth = rankMonth(annualTransitSummary?.brightestMonths, true);
  const lowMonth = rankMonth(annualTransitSummary?.defensiveMonths, false);
  const selectedMonth = monthSelection?.year === report.targetYear ? monthSelection.month : peakMonth?.lunarMonth;
  const setSelectedMonth = (month: number) => setMonthSelection({ year: report.targetYear, month });
  const activeMonthEntry = monthlyWave.find((m) => m.lunarMonth === selectedMonth) ?? monthlyWave[0];
  const currentEntry = needsCurrentMonth && currentLunar?.dayKey === dayKey && currentLunar.year === report.targetYear
    ? byMonth.get(currentLunar.month) : undefined;
  const plainHighlightMonths = [];
  if (peakMonth) plainHighlightMonths.push({ roleVi: 'Tháng sáng nhất', tone: 'jade', entry: peakMonth });
  if (lowMonth && lowMonth !== peakMonth) plainHighlightMonths.push({ roleVi: 'Tháng cần giữ nhịp', tone: 'vermilion', entry: lowMonth });
  if (currentEntry && currentEntry !== peakMonth && currentEntry !== lowMonth) {
    plainHighlightMonths.push({ roleVi: null, tone: 'neutral', entry: currentEntry });
  }

  const sheet = bundle.activeSheet;
  const menhPalace = sheet.palacesByBranch[sheet.menhBranch];
  const thanPalace = sheet.palacesByBranch[sheet.thanBranch];

  const visibleScores = showAllScores ? [...prioritizedScores, ...remainingScores] : prioritizedScores;

  const lunar = bundle.temporal.lunarActive;
  const { solarClock } = describeTemporalBirth(bundle.temporal, birthHour);

  const annualYearCanChi =
    annualTransitSummary?.yearCanChiVi?.trim() ||
    (sheet.luuNienSummary?.targetYear === report.targetYear
      ? sheet.luuNienSummary.yearCanChiVi?.trim()
      : undefined);
  const annualNominalAge = annualTransitSummary?.nominalAge ?? report.nominalAge;
  const hasNominalAge = Number.isFinite(annualNominalAge) && annualNominalAge > 0;
  const annualHeaderMeta = annualYearCanChi && hasNominalAge
    ? `${annualYearCanChi} · ${annualNominalAge} tuổi Âm`
    : annualYearCanChi || (hasNominalAge ? `${annualNominalAge} tuổi Âm` : null);

  const monthlyWaveChartNode =
    monthlyWave.length > 0 ? (
      <div
        data-testid="annual-monthly-wave-chart"
        className="my-4 min-w-0 max-w-full rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-3.5 sm:p-4"
      >
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
          <p className="m-0 text-xs font-semibold uppercase tracking-wider text-[var(--astral-gold-ink)]">
            Biểu đồ sóng vận khí 12 tháng âm lịch ({report.targetYear})
          </p>
          <span className="text-xs text-[var(--ink-muted)]">
            Chạm từng tháng để xem chi tiết
          </span>
        </div>

        <div className="my-2 w-full min-w-0 max-w-full overflow-x-clip">
          <svg
            viewBox={`0 0 ${WAVE_SVG_W} ${WAVE_SVG_H}`}
            role="group"
            aria-label={`Biểu đồ sóng vận hạn 12 tháng âm lịch năm ${report.targetYear}`}
            style={{ width: '100%', maxWidth: '100%', height: 'auto', display: 'block' }}
          >
            <defs>
              <linearGradient id="vmWaveGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--ink-deep)" stopOpacity="0.12" />
                <stop offset="100%" stopColor="var(--ink-deep)" stopOpacity="0.01" />
              </linearGradient>
            </defs>
            <line
              x1={WAVE_PAD_X}
              y1={WAVE_SVG_H / 2}
              x2={WAVE_SVG_W - WAVE_PAD_X}
              y2={WAVE_SVG_H / 2}
              stroke="var(--border-fine)"
              strokeDasharray="4 4"
            />
            {areaPath && <path d={areaPath} fill="url(#vmWaveGrad)" />}
            <polyline fill="none" stroke="var(--ink-deep)" strokeWidth="2" points={polylinePts} />
            {wavePoints.map(({ x, y, entry }, idx) => {
              const isSelected = entry.lunarMonth === activeMonthEntry?.lunarMonth;
              const pulseVi = formatMonthlyPulseVi(entry);
              const dotFill =
                entry.tag === 'DINH_LOC'
                  ? 'var(--jade-ink)'
                  : entry.tag === 'DAY_HAN'
                    ? 'var(--vermilion-ink)'
                    : 'var(--ink-deep)';
              return (
                <g
                  key={entry.lunarMonth}
                  role="button"
                  tabIndex={isSelected ? 0 : -1}
                  aria-pressed={isSelected}
                  aria-label={`Tháng ${entry.lunarMonth} Âm lịch: ${pulseVi}`}
                  className="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring-ink)]"
                  onClick={() => setSelectedMonth(entry.lunarMonth)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedMonth(entry.lunarMonth);
                      return;
                    }
                    if (wavePoints.length <= 1) return;
                    let nextIdx: number | null = null;
                    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % wavePoints.length;
                    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + wavePoints.length) % wavePoints.length;
                    else if (e.key === 'Home') nextIdx = 0;
                    else if (e.key === 'End') nextIdx = wavePoints.length - 1;
                    if (nextIdx === null) return;
                    e.preventDefault();
                    const nextEntry = wavePoints[nextIdx]?.entry;
                    if (!nextEntry) return;
                    setSelectedMonth(nextEntry.lunarMonth);
                    const dots = e.currentTarget
                      .closest('svg')
                      ?.querySelectorAll<SVGGElement>('[role="button"]');
                    dots?.[nextIdx]?.focus({ preventScroll: false });
                  }}
                >
                  <circle
                    cx={x}
                    cy={y}
                    r={isSelected ? 7.5 : 5}
                    fill={dotFill}
                    stroke="var(--bg-surface)"
                    strokeWidth="2"
                  />
                  <text
                    x={x}
                    y={WAVE_SVG_H - 6}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight={isSelected ? '700' : '500'}
                    fill="var(--ink-secondary)"
                  >
                    T{entry.lunarMonth}
                  </text>
                  {(entry.tag === 'DINH_LOC' || entry.tag === 'DAY_HAN' || isSelected) && (
                    <text
                      x={x}
                      y={Math.max(13, y - 10)}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill={dotFill}
                    >
                      {formatMonthlyWaveDotLabelVi(entry)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label={`Chọn nhanh tháng âm lịch năm ${report.targetYear}`}>
          {monthlyWave.map((m) => {
            const active = m.lunarMonth === selectedMonth;
            return (
              <button
                key={m.lunarMonth}
                type="button"
                aria-pressed={active}
                className={
                  active
                    ? 'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--ink-deep)] bg-[var(--ink-deep)] px-2.5 text-xs font-semibold text-[var(--bg-surface)] cursor-pointer'
                    : 'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] cursor-pointer'
                }
                onClick={() => setSelectedMonth(m.lunarMonth)}
              >
                T{m.lunarMonth}
                {m.tag === 'DINH_LOC' ? ' ★' : m.tag === 'DAY_HAN' ? ' !' : ''}
              </button>
            );
          })}
        </div>

        {activeMonthEntry && (
          <div className="rounded-xl bg-[var(--bg-recessed)] p-3.5 sm:p-4">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <strong className="inline-flex items-center gap-1.5 text-[15px] text-[var(--ink-deep)]">
                <CalendarRange size={16} aria-hidden="true" className="shrink-0" />
                <span>
                  {isPlain ? formatPlainLunarMonthLabel(activeMonthEntry.lunarMonth) : activeMonthEntry.headlineVi}
                </span>
              </strong>
              <span
                className="text-xs font-bold"
                style={{
                  color:
                    activeMonthEntry.tag === 'DINH_LOC'
                      ? 'var(--jade-ink)'
                      : activeMonthEntry.tag === 'DAY_HAN'
                        ? 'var(--vermilion-ink)'
                        : 'var(--ink-secondary)',
                }}
              >
                {formatMonthlyPulseVi(activeMonthEntry)} ·{' '}
                {activeMonthEntry.tag === 'DINH_LOC'
                  ? 'Đỉnh Lộc'
                  : activeMonthEntry.tag === 'DAY_HAN'
                    ? 'Đáy Hạn (Cần thủ)'
                    : activeMonthEntry.tag === 'THUAN'
                      ? 'Thuận lợi'
                      : 'Bình ổn'}
              </span>
            </div>

            {isPlain ? (
              <>
                {(activeMonthEntry.plainSummaryVi || activeMonthEntry.nenLamVi[0]) && (
                  <p className="vm-reading-prose mb-2 text-[14px]">
                    <GlossaryText
                      text={activeMonthEntry.plainSummaryVi || activeMonthEntry.nenLamVi[0] || ''}
                      enabled
                    />
                  </p>
                )}
                <div className="space-y-0.5 border-t border-[var(--border-fine)] pt-2 text-xs text-[var(--ink-secondary)]">
                  {activeMonthEntry.nenLamVi[0] && (
                    <div>
                      <strong className="text-[var(--jade-ink)]">Nên:</strong> {activeMonthEntry.nenLamVi[0]}
                    </div>
                  )}
                  {activeMonthEntry.canTranhVi[0] && (
                    <div>
                      <strong className="text-[var(--vermilion-ink)]">Tránh:</strong> {activeMonthEntry.canTranhVi[0]}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                {activeMonthEntry.expertDetailVi && (
                  <p className="vm-reading-prose mb-2.5 text-[14px]">
                    {activeMonthEntry.expertDetailVi}
                  </p>
                )}
                {activeMonthEntry.sihuaTags.length > 0 && (
                  <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[var(--border-fine)] pt-2 text-xs text-[var(--ink-secondary)]">
                    {activeMonthEntry.sihuaTags.map((t, idx) => (
                      <span key={t} className="inline-flex items-center gap-2">
                        {idx > 0 && <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>}
                        <span>{t}</span>
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    ) : null;

  const annualSectionNode = (
    <section
      id="vm-annual-focus-section"
      data-testid="annual-focus-section"
      className="min-w-0 max-w-full border-b border-[var(--border-fine)] pb-6"
      aria-labelledby="wave-heading"
      style={{ scrollMarginTop: '112px' }}
    >
      <div data-testid="annual-monthly-elevated-section" className="min-w-0 max-w-full">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <div className="min-w-0">
            <p
              data-testid="annual-editorial-kicker"
              className="m-0 mb-1 text-[12.5px] font-semibold uppercase tracking-[0.1em] text-[var(--astral-gold-ink)]"
            >
              VẬN HẠN THEO NĂM &amp; 12 LƯU NGUYỆT
            </p>
            <h1 id="wave-heading" className="vm-plain-heading m-0 mb-1">
              {isPlain
                ? `Năm ${report.targetYear} có gì đáng chú ý?`
                : `Nhịp Lên Xuống & Việc Nên / Tránh Đủ 12 Tháng (${report.targetYear})`}
            </h1>
          </div>
          {(annualHeaderMeta || isCustomTargetYear) && (
            <div
              data-testid="annual-editorial-meta"
              className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--ink-secondary)]"
            >
              {annualHeaderMeta && (
                <span className="font-medium text-[var(--ink-secondary)]">
                  {annualHeaderMeta}
                </span>
              )}
              {isCustomTargetYear && (
                <>
                  {annualHeaderMeta && (
                    <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
                  )}
                  <span
                    data-testid="custom-year-badge"
                    className="font-semibold text-[var(--vermilion-ink)]"
                  >
                    Đang xem riêng năm {report.targetYear}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Single-year quick switcher */}
        {onChangeTargetYear && (
          <div
            aria-label="Chọn nhanh từng năm xem vận hạn"
            data-testid="annual-year-quick-switcher"
            className="mb-4 flex flex-wrap items-center gap-1.5 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-recessed)]/65 px-3 py-2"
          >
            <span className="mr-1 text-xs font-semibold text-[var(--ink-secondary)]">Xem từng năm:</span>
            {quickYears.map((yr) => {
              const isSelected = yr === report.targetYear;
              return (
                <button
                  key={yr}
                  type="button"
                  aria-pressed={isSelected}
                  data-testid={`annual-year-pill-${yr}`}
                  onClick={() => onChangeTargetYear(yr)}
                  className={
                    isSelected
                      ? 'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[var(--vermilion-anchor)] bg-[var(--vermilion-anchor)] px-3 text-xs font-semibold text-[var(--vermilion-cta-text)] cursor-pointer'
                      : 'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] cursor-pointer'
                  }
                >
                  {yr}
                </button>
              );
            })}
            {isCustomTargetYear && (
              <button
                type="button"
                data-testid="annual-reset-current-year-btn"
                onClick={() => onChangeTargetYear(currentCalendarYear)}
                className="inline-flex min-h-[44px] items-center rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-canvas)] cursor-pointer"
              >
                Về năm {currentCalendarYear}
              </button>
            )}
          </div>
        )}

        {/* Annual Transit Overview Card */}
        {annualTransitSummary && (
          <div
            data-testid="overview-annual-summary"
            className="mb-4 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-recessed)]/80 p-4"
          >
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <strong className="text-[15px] text-[var(--ink-deep)]">
                Tổng quan năm {annualTransitSummary.targetYear} ({annualTransitSummary.yearCanChiVi} · {annualTransitSummary.nominalAge} tuổi Âm)
              </strong>
              <button
                type="button"
                onClick={() => onInspectPalace(annualTransitSummary.luuNienBranchIndex)}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--ink-deep)] hover:bg-[var(--bg-canvas)] cursor-pointer"
              >
                <span>
                  Soi cung Lưu Niên: {annualTransitSummary.luuNienPalaceName} ({annualTransitSummary.luuNienBranchVi})
                </span>
                <ArrowRight size={13} aria-hidden="true" />
              </button>
            </div>
            <p className="vm-reading-prose m-0 text-[14.5px]">
              <GlossaryText
                text={isPlain ? annualTransitSummary.plainSummaryVi : annualTransitSummary.expertSummaryVi}
                enabled={isPlain}
              />
            </p>
            {!isPlain && annualTransitSummary.luuNienSihua.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[var(--border-fine)] pt-2.5 text-xs text-[var(--ink-secondary)]">
                {annualTransitSummary.luuNienSihua.map((sh, idx) => (
                  <span key={`ln-${sh.transform}-${sh.starName}`} className="inline-flex items-center gap-2">
                    {idx > 0 && <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>}
                    <span>
                      <strong className="font-medium text-[var(--ink-deep)]">Lưu {sh.transform}:</strong>{' '}
                      {sh.starName} ({sh.palaceName})
                    </span>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {isPlain ? (
          <>
            {/* Plain Mode: 3 Highlight Months (Peak Lộc, Bottom Hạn, Current Month) */}
            <div className="vm-expert-grid-3 mb-3" data-testid="plain-highlight-months">
              {plainHighlightMonths.map(({ roleVi, tone, entry }) => (
                <article
                  key={entry.lunarMonth}
                  className="flex flex-col justify-between rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4"
                >
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-2">
                      {roleVi && (
                        <span className="text-xs font-bold uppercase tracking-wide"
                          style={{ color: tone === 'jade' ? 'var(--jade-ink)' : 'var(--vermilion-ink)' }}>
                          {roleVi}
                        </span>
                      )}
                      {entry === currentEntry && (
                        <span className="text-xs font-semibold text-[var(--ink-muted)]">
                          Tháng hiện tại ({formatPlainLunarMonthLabel(entry.lunarMonth)})
                        </span>
                      )}
                    </div>
                    <h3 className="m-0 mb-1.5 text-[15px] font-bold text-[var(--ink-deep)]">
                      {formatPlainLunarMonthLabel(entry.lunarMonth)}
                    </h3>
                    <p className="m-0 mb-2 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
                      <GlossaryText
                        text={entry.plainSummaryVi || entry.nenLamVi[0] || ''}
                        enabled
                      />
                    </p>
                  </div>
                  <div className="border-t border-[var(--border-fine)] pt-2 text-xs text-[var(--ink-secondary)]">
                    <div>
                      <strong className="text-[var(--jade-ink)]">Nên:</strong> {entry.nenLamVi[0]}
                    </div>
                    <div>
                      <strong className="text-[var(--vermilion-ink)]">Tránh:</strong> {entry.canTranhVi[0]}
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {/* Interactive 12-Month Wave Chart — also visible in Plain mode */}
            {monthlyWaveChartNode}
          </>
        ) : (
          <>
            {/* Expert Mode: SVG 12-Month Wave + Interactive Month Picker + Active Month Detail */}
            {monthlyWaveChartNode}

            {/* Full Lưu Niên × 12 Lưu Nguyệt Interactive Matrix (Expert Mode) */}
            <div className="mt-4">
              <MonthlyTransitTimeline
                sheet={bundle.activeSheet}
                readingMode="expert"
                monthlyWave={monthlyWave}
                onSelectBranch={onInspectPalace}
              />
            </div>
          </>
        )}

        {/* Editorial section header paired with compact right-aligned toggle for all 12 lunar months */}
        <div
          data-testid="annual-months-toggle-bar"
          className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-[var(--border-fine)] pt-3"
        >
          <p
            data-testid="annual-months-toggle-header"
            className="m-0 min-w-0 text-xs leading-snug text-[var(--ink-secondary)]"
          >
            <span className="font-semibold uppercase tracking-wider text-[var(--ink-deep)]">
              12 Lưu Nguyệt năm {report.targetYear}
            </span>{' '}
            <span aria-hidden="true" className="text-[var(--ink-muted)]">
              ·
            </span>{' '}
            <span className="font-medium text-[var(--ink-secondary)]">
              Điểm nhấn theo tháng
            </span>
          </p>
          <button
            type="button"
            data-testid="toggle-all-months-btn"
            aria-expanded={showAllMonths}
            className="ml-auto inline-flex min-h-[44px] w-auto max-w-[100%] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-fine)] bg-transparent px-3.5 py-2 text-[13px] font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)] cursor-pointer"
            onClick={() => setShowAllMonths((v) => !v)}
          >
            <span>{showAllMonths ? 'Thu gọn danh sách 12 tháng' : 'Xem toàn bộ danh sách 12 tháng ÂL'}</span>
            {showAllMonths ? (
              <ChevronUp size={15} className="shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
            ) : (
              <ChevronDown size={15} className="shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
            )}
          </button>
        </div>

        {showAllMonths && (
          <div className="mt-3 divide-y divide-[var(--border-fine)] border-t border-[var(--border-fine)]">
            {monthlyWave.map((m) => (
              <div key={m.lunarMonth} className="py-3">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <strong className="text-sm text-[var(--ink-deep)]">
                    {isPlain ? formatPlainLunarMonthLabel(m.lunarMonth) : m.headlineVi}
                  </strong>
                  <span
                    className="text-xs font-bold"
                    style={{
                      color:
                        m.tag === 'DINH_LOC'
                          ? 'var(--jade-ink)'
                          : m.tag === 'DAY_HAN'
                            ? 'var(--vermilion-ink)'
                            : 'var(--ink-secondary)',
                    }}
                  >
                    {isPlain
                      ? m.tag === 'DINH_LOC'
                        ? `Đỉnh Lộc · ${formatMonthlyPulseVi(m)}`
                        : m.tag === 'DAY_HAN'
                          ? `Cần thận trọng · ${formatMonthlyPulseVi(m)}`
                          : formatMonthlyPulseVi(m)
                      : formatMonthlyPulseVi(m)}
                  </span>
                </div>
                {(isPlain ? m.plainSummaryVi : m.expertDetailVi) && (
                  <p className="m-0 mb-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {isPlain ? m.plainSummaryVi : m.expertDetailVi}
                  </p>
                )}
                <div className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                  <div>
                    <strong className="text-[var(--jade-ink)]">Nên:</strong> {m.nenLamVi[0]}
                  </div>
                  <div>
                    <strong className="text-[var(--vermilion-ink)]">Tránh:</strong> {m.canTranhVi[0]}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );

  return (
    <div className="vm-workspace-column flex w-full min-w-0 max-w-full flex-col gap-6 overflow-x-clip">
      {annualSectionNode}

      {/* Compact True Solar Time & Astronomy Transparency Strip — hairline inline metadata */}
      <div
        data-testid="overview-astronomy-strip"
        className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-[var(--border-fine)] pb-3.5 text-[13px] text-[var(--ink-secondary)]"
      >
        <span>
          <strong className="font-semibold text-[var(--ink-deep)]">{solarClock ? 'Giờ Mặt Trời thật:' : 'Giờ sinh:'}</strong>{' '}
          {solarClock ?? birthHour.label}
        </span>
        <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
        <span>
          <strong className="font-semibold text-[var(--ink-deep)]">Âm lịch:</strong> {lunar.lunarDay}/{lunar.lunarMonth}/{lunar.lunarYear}
          {lunar.isLeapMonth ? ' (nhuận)' : ''}
        </span>
        {bundle.activeSheet.siloLabelVi && (
          <>
            <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
            <span className="font-medium text-[var(--ink-muted)]">
              {bundle.activeSheet.siloLabelVi}
            </span>
          </>
        )}
      </div>

      {/* Daily Personal Briefing — Hôm Nay Của Bạn */}
      <DailyBriefingCard
        bundle={bundle}
        readingMode={readingMode}
        onInspectPalace={onInspectPalace}
      />

      {/* 1. TỔNG QUAN LÁ SỐ & Điểm cần lưu tâm (2-Tier Plain vs Expert) */}
      <section
        className="border-b border-[var(--border-fine)] pb-6"
        aria-labelledby="tam-diem-heading"
        data-testid="overview-hero-section"
        data-reading-mode={readingMode}
      >
        <div className="vm-overview-hero-grid">
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              {isPlain ? 'ĐIỂM CẦN LƯU Ý' : 'TỔNG QUAN HỌC THUẬT · CỤC – MỆNH – THÂN – LAI NHÂN'}
            </p>
            <h2 id="tam-diem-heading" className="vm-expert-h2">
              {headline.archetypeTitleVi}
            </h2>

            {!isPlain && (
              <>
                <p className="vm-reading-lead">
                  <GlossaryText text={headline.oneMinuteVerdictVi} enabled={false} />
                </p>
                <div
                  data-testid="expert-cuc-menh-strip"
                  className="mb-3 grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-recessed)]/75 p-3.5 text-[13.5px] @md:grid-cols-2"
                >
                  <div>
                    <span className="text-xs font-semibold uppercase text-[var(--ink-muted)]">Cục – Bản Mệnh: </span>
                    <strong className="text-[var(--ink-deep)]">
                      {sheet.cucNameVi} · {sheet.napAmVi}
                    </strong>
                    {sheet.menhCucRelationVi ? (
                      <span className="text-[var(--ink-secondary)]"> ({sheet.menhCucRelationVi})</span>
                    ) : null}
                  </div>
                  <div>
                    <span className="text-xs font-semibold uppercase text-[var(--ink-muted)]">Mệnh / Thân: </span>
                    <strong className="text-[var(--ink-deep)]">
                      Mệnh ({menhPalace?.branchVi ?? '—'}) · Thân cư {thanPalace?.palaceName ?? '—'} ({thanPalace?.branchVi ?? '—'})
                    </strong>
                  </div>
                  <div>
                    <span className="text-xs font-semibold uppercase text-[var(--ink-muted)]">Đại Hạn hiện tại: </span>
                    <span className="text-[var(--ink-deep)]">{sanitizeLegacyTuViScoreText(headline.activeDaiHanSummaryVi)}</span>
                  </div>
                  <div>
                    <span className="text-xs font-semibold uppercase text-[var(--ink-muted)]">Lai Nhân Cung: </span>
                    <strong className="text-[var(--ink-deep)]">
                      {sheet.laiNhanCung
                        ? `${sheet.laiNhanCung.primaryPalaceName} (${sheet.laiNhanCung.stemVi} ${sheet.laiNhanCung.primaryBranchVi})`
                        : headline.cucMenhPlainVi}
                    </strong>
                  </div>
                </div>
              </>
            )}

            {/* Quick Jump CTAs */}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[var(--vermilion-anchor)] px-4 py-2 text-sm font-semibold text-[var(--vermilion-cta-text)] transition-colors hover:bg-[var(--vermilion-hover)] cursor-pointer"
                onClick={onGoToHandbook}
              >
                <BookOpen size={15} aria-hidden="true" />
                <span>Đọc Luận Giải (6 Chương)</span>
              </button>
              <button
                type="button"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-recessed)] cursor-pointer"
                onClick={onGoToQa}
              >
                <span>Hỏi Chuyên Gia</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Tử Huyệt Alert — soft cinnabar archival tint */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] p-4 sm:p-5">
            <div>
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[15px] font-bold text-[var(--vermilion-ink)]">
                  <ShieldAlert size={17} aria-hidden="true" className="shrink-0" />
                  <span>{headline.tuHuyetAlert.headlineVi}</span>
                </span>
                {!isPlain && (
                  <span className="shrink-0 text-xs font-semibold text-[var(--vermilion-ink)]">
                    Mức rủi ro {headline.tuHuyetAlert.riskPercent}%
                  </span>
                )}
              </div>
              <p className="vm-reading-prose mb-2 text-[14.5px]">
                <GlossaryText text={headline.tuHuyetAlert.plainReasonVi} enabled={isPlain} />
              </p>
              <p className="vm-reading-prose mb-0 text-[14px] text-[var(--ink-secondary)]">
                <strong className="text-[var(--ink-deep)]">Cách hóa giải thực tế:</strong>{' '}
                <GlossaryText text={headline.tuHuyetAlert.remedyVi} enabled={isPlain} />
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-fine)]">
              <span className="text-xs text-[var(--ink-muted)]">
                {isPlain ? 'Điểm cần lưu tâm nhất trên lá số' : `Nguồn: ${headline.tuHuyetAlert.sourceVi}`}
              </span>
              <button
                type="button"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-canvas)] cursor-pointer"
                onClick={() => onInspectPalace(headline.tuHuyetAlert.branchIndex)}
              >
                <span>Soi cung {headline.tuHuyetAlert.palaceName}</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Pillar 3 Touchpoint 2: Personalized "Một việc sửa mình" reflection */}
        <div
          data-testid="self-cultivation-card"
          className="mt-4 rounded-lg border border-[var(--jade-border)] border-l-[3px] border-l-[var(--jade-ink)] bg-[var(--jade-soft)] px-4 py-3.5"
        >
          <p className="m-0 mb-1 text-xs font-bold uppercase tracking-wider text-[var(--jade-ink)]">
            MỘT VIỆC SỬA MÌNH · CUNG {headline.tuHuyetAlert.palaceName.toUpperCase()}
          </p>
          <p className="vm-reading-prose mb-1.5 text-[14.5px]">
            {buildSelfCultivationCueVi(headline.tuHuyetAlert.palaceName)} {headline.tuHuyetAlert.remedyVi}
          </p>
          <p className="m-0 font-classical text-[13.5px] text-[var(--ink-secondary)]">
            Biết mệnh để tu tâm · Hiểu thời để giữ mình — lá số chỉ là bản đồ khí chất, một thói quen tốt rèn bền bỉ sẽ xoay chuyển cục diện.
          </p>
        </div>
      </section>

      {/* 1.2. Anti-Barnum Honest Check Card + Calibration Bar (BOTH Modes, adapted to readingMode) */}
      <HonestCheckCard
        bundle={bundle}
        report={report}
        readingMode={readingMode}
        onInspectPalace={onInspectPalace}
      />

      {(bundle.numerology || bundle.convergence) && (
        <NumerologyConvergenceCard
          numerology={bundle.numerology}
          convergence={bundle.convergence}
        />
      )}

      {/* 2. BẮT MẠCH BẢN MỆNH & CUNG THÂN (6 KHÍA CẠNH) */}
      <section className="border-b border-[var(--border-fine)] pb-6" aria-labelledby="six-aspects-heading">
        <div className="mb-4">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            PHẦN 1 · BẮT MẠCH ĐỜI NGƯỜI
          </p>
          <h2 id="six-aspects-heading" className="vm-expert-h2 mb-1">
            6 Khía Cạnh Cốt Lõi Về Con Người Bạn
          </h2>
          <p className="m-0 text-sm text-[var(--ink-muted)]">
            {isPlain
              ? 'Diễn giải bằng tiếng Việt đời thường — chạm vào thuật ngữ gạch chân để xem giải nghĩa nhanh.'
              : 'Diễn giải bằng tiếng Việt đời thường — mở cuối mỗi mục để xem căn cứ sao & nguồn cổ thư.'}
          </p>
        </div>

        <div className="vm-expert-grid-3">
          {sixAspects.map((card, idx) => (
            <article
              key={card.id}
              className="flex flex-col rounded-xl border border-[var(--border-fine)] bg-[var(--bg-recessed)]/65 p-4"
            >
              <div className="mb-1 flex items-center gap-2">
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--vermilion-ink)]">
                  0{idx + 1}
                </span>
                <h3 className="vm-expert-h3 m-0">{card.titleVi}</h3>
              </div>
              <div className="mb-2 text-xs font-medium text-[var(--ink-muted)]">
                {sanitizeLegacyTuViScoreText(card.subtitleVi)}
              </div>
              {isPlain ? (
                <>
                  <div className="mb-2 border-l-2 border-[var(--border-strong)] pl-3 text-[14px] font-semibold text-[var(--ink-deep)]">
                    <GlossaryText text={sanitizeLegacyTuViScoreText(card.keyTakeawayVi)} enabled />
                  </div>
                  <p className="vm-reading-prose m-0 flex-1 text-[13.5px] text-[var(--ink-secondary)]">
                    <GlossaryText
                      text={sanitizeLegacyTuViScoreText(
                        card.plainProseVi.split(/(?<=[.!?])\s+/)[0] ?? card.plainProseVi,
                      )}
                      enabled
                    />
                  </p>
                </>
              ) : (
                <>
                  {(card.palacesUsed.length > 0 || card.starsUsed.length > 0) && (
                    <div
                      data-testid="aspect-3layer-meta"
                      className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-[var(--border-fine)] pb-2 text-xs text-[var(--ink-secondary)]"
                    >
                      <span className="font-semibold text-[var(--ink-deep)]">
                        Bản cung + Tam Hợp + Đối Cung: {card.palacesUsed.join(' · ')}
                      </span>
                      {card.starsUsed.length > 0 && (
                        <>
                          <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
                          <span>Sao: {card.starsUsed.slice(0, 4).join(', ')}</span>
                        </>
                      )}
                    </div>
                  )}
                  <p className="vm-reading-prose flex-1 text-[14.5px]">
                    <GlossaryText text={sanitizeLegacyTuViScoreText(card.plainProseVi)} enabled={false} />
                  </p>
                  <div className="border-l-2 border-[var(--border-strong)] pl-3 text-[13.5px] font-semibold text-[var(--ink-deep)]">
                    <GlossaryText text={sanitizeLegacyTuViScoreText(card.keyTakeawayVi)} enabled={false} />
                  </div>
                  <CitationAccordion
                    label={`Xem căn cứ sao & nguồn (${card.citations.length})`}
                    citations={card.citations}
                  />
                </>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* 3. KIỂM CHỨNG 3 NĂM QUÁ KHỨ */}
      {pastYears.length > 0 && (
        <section className="border-b border-[var(--border-fine)] pb-6" aria-labelledby="past-years-heading">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            PHẦN 2 · KIỂM CHỨNG ĐỘ CHÍNH XÁC LÁ SỐ
          </p>
          <h2 id="past-years-heading" className="vm-expert-h2">
            Đối Chiếu {pastYears.length} Năm Gần Nhất Trong Quá Khứ
          </h2>
          <p className="mb-4 mt-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
            Thử đối chiếu lại trải nghiệm thực tế của bạn trong các năm vừa qua. Nếu khớp nhịp thì giờ sinh đã rất chuẩn; nếu lệch hẳn, bạn nên thử công cụ Khảo Giờ Sinh.
          </p>

          <div className="vm-expert-grid-3">
            {pastYears.map((py) => (
              <div
                key={py.year}
                className="rounded-xl border border-[var(--border-fine)] bg-[var(--bg-recessed)]/65 p-4"
              >
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-1.5">
                  <strong className="text-[15px] text-[var(--ink-deep)]">{py.headlineVi}</strong>
                  <span
                    className="text-xs font-semibold"
                    style={{
                      color:
                        py.tone === 'THU_THACH'
                          ? 'var(--vermilion-ink)'
                          : py.tone === 'CAT'
                            ? 'var(--jade-ink)'
                            : 'var(--ink-secondary)',
                    }}
                  >
                    {py.tone === 'THU_THACH' ? 'Nhịp thử thách' : py.tone === 'CAT' ? 'Nhịp thuận' : 'Đan xen'}
                  </span>
                </div>
                <p className="vm-reading-prose mb-2 text-[14.5px]">
                  <GlossaryText text={py.summaryVi} enabled={isPlain} />
                </p>
                {!isPlain && py.natalScore != null && py.annualDelta != null && (
                  <p className="mb-2 text-sm text-[var(--ink-secondary)]">
                    {py.luuNienPalaceName} · Nền {tierFromScore(py.natalScore)} · Nhịp năm {pulseFromDelta(py.annualDelta)}
                  </p>
                )}
                <div className="mb-2 text-[13.5px] font-medium text-[var(--ink-deep)]">
                  ▸ <GlossaryText text={py.checkPromptVi} enabled={isPlain} />
                </div>
                {py.transitTags.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[var(--border-fine)] pt-2 text-xs text-[var(--ink-muted)]">
                    {py.transitTags.map((tag, idx) => (
                      <span key={tag} className="inline-flex items-center gap-2">
                        {idx > 0 && <span aria-hidden="true">·</span>}
                        <span>{tag}</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-[var(--ink-muted)]">
              Cảm thấy các mốc trên chưa khớp với đời thực?
            </span>
            <button
              type="button"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-recessed)] cursor-pointer"
              onClick={onGoToRectification}
            >
              <Compass size={15} aria-hidden="true" />
              <span>Tìm lại giờ sinh (Khảo giờ sinh)</span>
            </button>
          </div>
        </section>
      )}

      {/* 4. BỨC TRANH VẬN KHÍ 12 CUNG (2 TRỤC CỔ ĐIỂN) — Expert default open; Plain hidden by default, expandable on click */}
      {isPlain && !showPlainScores ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-recessed)]/65 px-4 py-3.5">
          <div className="text-[13.5px] text-[var(--ink-secondary)]">
            <strong className="text-[var(--ink-deep)]">Muốn xem sâu hơn?</strong> Nhãn bậc tổng hợp theo trục Nội lực – Áp lực cổ điển, không phải xác suất. Mở bức tranh 12 cung hoặc chuyển sang chế độ Chuyên sâu để xem đủ cổ thư.
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPlainScores(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-canvas)] cursor-pointer"
            >
              <ChevronDown size={14} aria-hidden="true" />
              <span>Xem bức tranh 12 cung</span>
            </button>
            {onSwitchToExpert && (
              <button
                type="button"
                onClick={onSwitchToExpert}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-canvas)] cursor-pointer"
              >
                <span>Chuyển sang Chuyên sâu</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <section className="pb-2" aria-labelledby="scores-heading" data-testid="palace-scores-section">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            PHẦN 3 · BỨC TRANH VẬN KHÍ 12 CUNG
          </p>
          <h2 id="scores-heading" className="vm-expert-h2">
            Bức Tranh Mạnh – Yếu Từng Mảng Cuộc Đời
          </h2>
          <p className="mb-4 mt-0 text-sm text-[var(--ink-muted)]">
            Bậc nền phản ánh trục Nội lực – Áp lực bản mệnh cả đời (bất biến theo năm); nhịp Lưu Niên năm {report.targetYear} được tách riêng. Chạm từng cung để xem chi tiết sao.
          </p>

          <div className="vm-expert-grid-2">
            {visibleScores.map((s) => {
              const color = tierColor(s.tierVi);
              const twoAxis = formatPalaceTwoAxisSummary(s);
              return (
                <button
                  key={s.branchIndex}
                  type="button"
                  className="vm-score-row"
                  onClick={() => onInspectPalace(s.branchIndex)}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-[15px] font-bold text-[var(--ink-deep)]">
                      {s.palaceName} <span className="font-medium text-[var(--ink-muted)]">({s.branchVi})</span>
                    </span>
                    <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
                      <span className="text-sm font-bold" style={{ color }}>
                        {s.tierVi}
                      </span>
                      {typeof s.annualDelta === 'number' && s.annualDelta !== 0 && s.annualYear ? (
                        <span
                          title={`Nhịp Lưu Niên Tứ Hóa năm ${s.annualYear}: ${twoAxis.annualPulseVi}`}
                          className="text-xs font-semibold"
                          style={{
                            color: s.annualDelta > 0 ? 'var(--elem-moc)' : 'var(--elem-hoa)',
                          }}
                        >
                          · Nhịp năm {s.annualYear}: {twoAxis.annualPulseVi}
                        </span>
                      ) : null}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-[var(--ink-secondary)]">
                    <span>Nội lực {twoAxis.strengthVi}</span>
                    <span aria-hidden="true" className="text-[var(--ink-muted)]">·</span>
                    <span>Áp lực {twoAxis.pressureVi}</span>
                  </div>
                  <div
                    className="vm-score-track"
                    role="progressbar"
                    aria-valuenow={s.score}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`Vận khí cung ${s.palaceName}: ${s.tierVi} · Nội lực ${twoAxis.strengthVi} · Áp lực ${twoAxis.pressureVi}`}
                  >
                    <div className="vm-score-fill" style={{ width: `${s.score}%`, backgroundColor: color }} />
                  </div>
                  <div className="text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                    {sanitizeLegacyTuViScoreText(s.summaryVi)}
                  </div>
                </button>
              );
            })}
          </div>

          {remainingScores.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center justify-end border-t border-[var(--border-fine)] pt-3">
              <button
                type="button"
                aria-expanded={showAllScores}
                className="inline-flex min-h-[44px] w-auto items-center justify-center gap-1.5 rounded-lg border border-[var(--border-fine)] bg-transparent px-3.5 py-2 text-[13px] font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)] cursor-pointer"
                onClick={() => setShowAllScores((v) => !v)}
              >
                {showAllScores ? (
                  <>
                    <span>Thu gọn còn các cung trọng tâm</span>
                    <ChevronUp size={15} className="shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    <span>Xem tiếp {remainingScores.length} cung còn lại</span>
                    <ChevronDown size={15} className="shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
