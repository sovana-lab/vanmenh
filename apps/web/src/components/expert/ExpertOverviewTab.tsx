import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarRange,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import type {
  WebExpertPalaceScore,
  WebExpertReportViewModel,
  WebFullBundle,
} from '../../types/viewModels';
import { CitationAccordion } from './CitationAccordion';

export interface ExpertOverviewTabProps {
  bundle: WebFullBundle;
  report: WebExpertReportViewModel;
  onInspectPalace: (branchIndex: number) => void;
  onGoToHandbook: () => void;
  onGoToQa: () => void;
  onGoToRectification: () => void;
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

export function ExpertOverviewTab({
  bundle,
  report,
  onInspectPalace,
  onGoToHandbook,
  onGoToQa,
  onGoToRectification,
}: ExpertOverviewTabProps) {
  const [showAllScores, setShowAllScores] = useState(false);
  const [showAllMonths, setShowAllMonths] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<number>(() => {
    const peak = report.monthlyWave.find((m) => m.tag === 'DINH_LOC');
    return peak?.lunarMonth ?? 1;
  });

  if (report.mode === 'INVARIANT_ONLY' && report.invariantFallback) {
    return (
      <div className="vm-reading-column">
        <section className="vm-expert-card vm-expert-card-gold">
          <p className="vm-kicker-label">CHẾ ĐỘ BẢO TOÀN · CHƯA KHÓA GIỜ SINH</p>
          <h2 className="vm-expert-h2">{report.invariantFallback.headlineVi}</h2>
          <p className="vm-reading-prose">{report.invariantFallback.explanationVi}</p>
          <ul className="vm-bullet-list" style={{ marginBottom: '1rem' }}>
            {report.invariantFallback.baziHighlightsVi.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
          <button
            type="button"
            className="vm-btn vm-btn-primary"
            style={{ minHeight: '46px' }}
            onClick={onGoToRectification}
          >
            <Compass size={17} aria-hidden="true" />
            <span>{report.invariantFallback.ctaLabelVi}</span>
          </button>
        </section>
      </div>
    );
  }

  const { headline, sixAspects, pastYears, palaceScores, monthlyWave } = report;
  const activeMonthEntry =
    monthlyWave.find((m) => m.lunarMonth === selectedMonth) ?? monthlyWave[0];

  // Mobile-friendly 5+7 split: 4 core palaces + lowest-risk warning palace first
  const lowestBranch = headline.tuHuyetAlert.branchIndex;
  const prioritizedScores = [
    ...palaceScores.filter(
      (s) => CORE_PALACE_ORDER.includes(s.palaceName) || s.branchIndex === lowestBranch,
    ),
  ].sort((a, b) => {
    const ia = CORE_PALACE_ORDER.indexOf(a.palaceName);
    const ib = CORE_PALACE_ORDER.indexOf(b.palaceName);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.score - b.score;
  });
  const remainingScores = palaceScores.filter(
    (s) => !prioritizedScores.some((p) => p.branchIndex === s.branchIndex),
  );
  const visibleScores = showAllScores ? [...prioritizedScores, ...remainingScores] : prioritizedScores;

  // Responsive SVG wave points (12 months)
  const svgW = 640;
  const svgH = 170;
  const padX = 28;
  const padY = 24;
  const wavePoints = monthlyWave.map((m, idx) => {
    const x = padX + (idx / 11) * (svgW - padX * 2);
    const y = svgH - padY - ((m.score - 25) / 75) * (svgH - padY * 2);
    return { x, y, entry: m };
  });
  const polylinePts = wavePoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath =
    wavePoints.length > 0
      ? `M ${wavePoints[0]!.x.toFixed(1)},${svgH - padY} L ${wavePoints
          .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
          .join(' L ')} L ${wavePoints[wavePoints.length - 1]!.x.toFixed(1)},${svgH - padY} Z`
      : '';

  const lunar = bundle.temporal.lunarActive;
  const tst = bundle.temporal.trueSolarTime;

  return (
    <div className="vm-workspace-column">
      {/* Compact True Solar Time & Astronomy Transparency Strip */}
      <div
        className="vm-expert-card"
        style={{
          padding: '0.75rem 0.95rem',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          fontSize: '0.86rem',
          color: 'var(--ink-secondary)',
        }}
      >
        <span>
          <strong>Giờ Mặt Trời thật:</strong> {tst.formattedTime} (giờ {tst.shichenBranchVi}) ·{' '}
          <strong>Âm lịch:</strong> {lunar.lunarDay}/{lunar.lunarMonth}/{lunar.lunarYear}
          {lunar.isLeapMonth ? ' (nhuận)' : ''}
        </span>
        <span className="vm-badge" style={{ fontSize: '0.78rem' }}>
          {bundle.activeSheet.siloLabelVi} · Miễn phí 100%
        </span>
      </div>

      {/* 1. TÂM ĐIỂM LÁ SỐ — 30s Executive Summary + Tử Huyệt */}
      <section className="vm-expert-card vm-expert-card-accent" aria-labelledby="tam-diem-heading">
        <div className="vm-overview-hero-grid">
          <div>
            <p className="vm-kicker-label">TÂM ĐIỂM LÁ SỐ · ĐỌC HIỂU TRONG 30 GIÂY</p>
            <h2 id="tam-diem-heading" className="vm-expert-h2">
              {headline.archetypeTitleVi}
            </h2>
            <p className="vm-reading-lead">{headline.oneMinuteVerdictVi}</p>
            <p className="vm-reading-prose" style={{ fontSize: '0.97rem', color: 'var(--ink-secondary)' }}>
              <strong>Cục &amp; Bản Mệnh:</strong> {headline.cucMenhPlainVi}
            </p>
            {/* Quick Jump CTAs */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', marginTop: '0.9rem' }}>
              <button type="button" className="vm-btn vm-btn-primary" style={{ minHeight: '44px' }} onClick={onGoToHandbook}>
                <Sparkles size={16} aria-hidden="true" />
                <span>Đọc Luận Giải Chuyên Gia (6 Chương)</span>
              </button>
              <button type="button" className="vm-btn" style={{ minHeight: '44px' }} onClick={onGoToQa}>
                <span>Hỏi Chuyên Gia một câu</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Tử Huyệt Alert */}
          <div className="vm-risk-box" style={{ marginTop: 0, alignSelf: 'stretch', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.4rem' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 700, color: 'var(--vermilion-ink)', fontSize: '0.96rem' }}>
                  <ShieldAlert size={18} aria-hidden="true" />
                  <span>{headline.tuHuyetAlert.headlineVi}</span>
                </span>
                <span
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    padding: '0.18rem 0.55rem',
                    borderRadius: '999px',
                    background: 'var(--vermilion-anchor)',
                    color: 'var(--vermilion-cta-text)',
                  }}
                >
                  Mức rủi ro {headline.tuHuyetAlert.riskPercent}%
                </span>
              </div>
              <p className="vm-reading-prose" style={{ fontSize: '0.95rem', marginBottom: '0.45rem' }}>
                {headline.tuHuyetAlert.plainReasonVi}
              </p>
              <p className="vm-reading-prose" style={{ fontSize: '0.93rem', marginBottom: '0.65rem', color: 'var(--ink-secondary)' }}>
                <strong>Cách hóa giải thực tế:</strong> {headline.tuHuyetAlert.remedyVi}
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                Nguồn: {headline.tuHuyetAlert.sourceVi}
              </span>
              <button
                type="button"
                className="vm-btn vm-btn-sm"
                style={{ minHeight: '44px' }}
                onClick={() => onInspectPalace(headline.tuHuyetAlert.branchIndex)}
              >
                <span>Soi cung {headline.tuHuyetAlert.palaceName}</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. BẮT MẠCH BẢN MỆNH & CUNG THÂN (6 KHÍA CẠNH) */}
      <section aria-labelledby="six-aspects-heading">
        <div style={{ marginBottom: '0.65rem', padding: '0 0.15rem' }}>
          <p className="vm-kicker-label">PHẦN 1 · BẮT MẠCH ĐỜI NGƯỜI</p>
          <h2 id="six-aspects-heading" className="vm-expert-h2" style={{ marginBottom: '0.2rem' }}>
            6 Khía Cạnh Cốt Lõi Về Con Người Bạn
          </h2>
          <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--ink-muted)' }}>
            Diễn giải bằng tiếng Việt đời thường — bấm vào cuối mỗi thẻ để xem căn cứ sao &amp; nguồn cổ thư.
          </p>
        </div>

        <div className="vm-expert-grid-3">
          {sixAspects.map((card, idx) => (
            <article key={card.id} className="vm-expert-card" style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.3rem' }}>
                <span
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '999px',
                    background: 'var(--astral-gold-soft)',
                    border: '1px solid var(--astral-gold-border)',
                    color: 'var(--astral-gold-ink)',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  0{idx + 1}
                </span>
                <h3 className="vm-expert-h3" style={{ margin: 0 }}>{card.titleVi}</h3>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--astral-gold-ink)', fontWeight: 600, marginBottom: '0.55rem' }}>
                {card.subtitleVi}
              </div>
              <p className="vm-reading-prose" style={{ fontSize: '0.97rem', flex: 1 }}>
                {card.plainProseVi}
              </p>
              <div
                style={{
                  fontSize: '0.88rem',
                  fontWeight: 600,
                  color: 'var(--ink-deep)',
                  background: 'var(--bg-recessed)',
                  padding: '0.5rem 0.7rem',
                  borderRadius: '8px',
                }}
              >
                {card.keyTakeawayVi}
              </div>
              <CitationAccordion
                label={`Xem căn cứ sao & nguồn (${card.citations.length})`}
                citations={card.citations}
              />
            </article>
          ))}
        </div>
      </section>

      {/* 3. KIỂM CHỨNG 3 NĂM QUÁ KHỨ */}
      {pastYears.length > 0 && (
        <section className="vm-expert-card vm-expert-card-gold" aria-labelledby="past-years-heading">
          <p className="vm-kicker-label">PHẦN 2 · KIỂM CHỨNG ĐỘ CHÍNH XÁC LÁ SỐ</p>
          <h2 id="past-years-heading" className="vm-expert-h2">
            Đối Chiếu {pastYears.length} Năm Gần Nhất Trong Quá Khứ
          </h2>
          <p style={{ margin: '0 0 0.85rem', fontSize: '0.94rem', color: 'var(--ink-secondary)', lineHeight: 1.65 }}>
            Thử đối chiếu lại trải nghiệm thực tế của bạn trong các năm vừa qua. Nếu khớp nhịp thì giờ sinh đã rất chuẩn; nếu lệch hẳn, bạn nên thử công cụ Khảo Giờ Sinh.
          </p>

          <div className="vm-expert-grid-3">
            {pastYears.map((py) => (
              <div
                key={py.year}
                style={{
                  padding: '0.9rem',
                  borderRadius: '12px',
                  background: 'var(--bg-recessed)',
                  border: '1px solid var(--border-fine)',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem', marginBottom: '0.4rem' }}>
                  <strong style={{ fontSize: '1rem', color: 'var(--ink-deep)' }}>{py.headlineVi}</strong>
                  <span
                    className="vm-badge"
                    style={{
                      fontSize: '0.76rem',
                      color:
                        py.tone === 'THU_THACH'
                          ? 'var(--vermilion-ink)'
                          : py.tone === 'CAT'
                            ? 'var(--jade-ink, #166534)'
                            : 'var(--astral-gold-ink)',
                    }}
                  >
                    {py.tone === 'THU_THACH' ? 'Nhịp thử thách' : py.tone === 'CAT' ? 'Nhịp thuận' : 'Đan xen'}
                  </span>
                </div>
                <p className="vm-reading-prose" style={{ fontSize: '0.96rem', marginBottom: '0.5rem' }}>
                  {py.summaryVi}
                </p>
                <div style={{ fontSize: '0.88rem', color: 'var(--vermilion-ink)', fontWeight: 500, marginBottom: '0.45rem' }}>
                  ▸ {py.checkPromptVi}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {py.transitTags.map((tag) => (
                    <span key={tag} className="vm-badge" style={{ fontSize: '0.76rem' }}>
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
              Cảm thấy các mốc trên chưa khớp với đời thực?
            </span>
            <button type="button" className="vm-btn vm-btn-sm" style={{ minHeight: '44px' }} onClick={onGoToRectification}>
              <Compass size={15} aria-hidden="true" />
              <span>Kiểm tra lại giờ sinh (Định bàn)</span>
            </button>
          </div>
        </section>
      )}

      {/* 4. CHỈ SỐ VẬN KHÍ 12 CUNG (/100) */}
      <section className="vm-expert-card" aria-labelledby="scores-heading">
        <p className="vm-kicker-label">PHẦN 3 · CHỈ SỐ VẬN KHÍ 12 CUNG</p>
        <h2 id="scores-heading" className="vm-expert-h2">
          Bức Tranh Mạnh – Yếu Từng Mảng Cuộc Đời (/100)
        </h2>
        <p style={{ margin: '0 0 0.85rem', fontSize: '0.92rem', color: 'var(--ink-muted)' }}>
          Điểm gốc phản ánh nền tảng bản mệnh cả đời (bất biến theo năm); biến động Lưu Niên năm {report.targetYear} được tách riêng. Chạm từng cung để xem chi tiết sao.
        </p>

        <div className="vm-expert-grid-2">
          {visibleScores.map((s) => {
            const color = tierColor(s.tierVi);
            return (
              <button
                key={s.branchIndex}
                type="button"
                className="vm-score-row"
                onClick={() => onInspectPalace(s.branchIndex)}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', width: '100%' }}>
                  <span style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--ink-deep)' }}>
                    {s.palaceName} <span style={{ fontWeight: 500, color: 'var(--ink-muted)' }}>({s.branchVi})</span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.9rem', color }}>
                      {s.score}/100 · {s.tierVi}
                    </span>
                    {typeof s.annualDelta === 'number' && s.annualDelta !== 0 && s.annualYear ? (
                      <span
                        title={`Biến động Lưu Niên Tứ Hóa năm ${s.annualYear} (điểm năm: ${s.annualScore ?? s.score}/100)`}
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          padding: '1px 6px',
                          borderRadius: '3px',
                          border: '1px solid var(--border-fine)',
                          color: s.annualDelta > 0 ? 'var(--elem-moc)' : 'var(--elem-hoa)',
                          backgroundColor: s.annualDelta > 0 ? 'var(--elem-moc-bg)' : 'var(--elem-hoa-bg)',
                        }}
                      >
                        {s.annualDelta > 0 ? `+${s.annualDelta}` : s.annualDelta} ({s.annualYear})
                      </span>
                    ) : null}
                  </span>
                </div>
                <div className="vm-score-track">
                  <div className="vm-score-fill" style={{ width: `${s.score}%`, backgroundColor: color }} />
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                  {s.summaryVi}
                </div>
              </button>
            );
          })}
        </div>

        {remainingScores.length > 0 && (
          <button
            type="button"
            className="vm-btn"
            style={{ width: '100%', marginTop: '0.75rem', minHeight: '44px', justifyContent: 'center' }}
            onClick={() => setShowAllScores((v) => !v)}
          >
            {showAllScores ? (
              <>
                <ChevronUp size={16} aria-hidden="true" />
                <span>Thu gọn còn các cung trọng tâm</span>
              </>
            ) : (
              <>
                <ChevronDown size={16} aria-hidden="true" />
                <span>Xem tiếp chỉ số {remainingScores.length} cung còn lại</span>
              </>
            )}
          </button>
        )}
      </section>

      {/* 5. SÓNG VẬN HẠN 12 THÁNG — MỞ 100% MIỄN PHÍ */}
      <section className="vm-expert-card" aria-labelledby="wave-heading">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
          <div>
            <p className="vm-kicker-label">PHẦN 4 · SÓNG VẬN HẠN 12 THÁNG ({report.targetYear})</p>
            <h2 id="wave-heading" className="vm-expert-h2" style={{ marginBottom: '0.25rem' }}>
              Nhịp Lên Xuống &amp; Việc Nên / Tránh Đủ 12 Tháng
            </h2>
          </div>
          <span className="vm-expert-tab-free" style={{ fontSize: '0.8rem', padding: '0.25rem 0.65rem' }}>
            Mở miễn phí đủ 12/12 tháng
          </span>
        </div>

        {/* SVG Wave Chart */}
        <div style={{ margin: '0.75rem 0', overflowX: 'auto' }}>
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            role="img"
            aria-label={`Biểu đồ sóng vận hạn 12 tháng âm lịch năm ${report.targetYear}`}
            style={{ width: '100%', minWidth: '320px', height: 'auto', display: 'block' }}
          >
            <defs>
              <linearGradient id="vmWaveGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--astral-gold)" stopOpacity="0.28" />
                <stop offset="100%" stopColor="var(--astral-gold)" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            {/* Midline */}
            <line x1={padX} y1={svgH / 2} x2={svgW - padX} y2={svgH / 2} stroke="var(--border-fine)" strokeDasharray="4 4" />
            {areaPath && <path d={areaPath} fill="url(#vmWaveGrad)" />}
            <polyline fill="none" stroke="var(--astral-gold-ink)" strokeWidth="2.5" points={polylinePts} />
            {wavePoints.map(({ x, y, entry }) => {
              const isSelected = entry.lunarMonth === selectedMonth;
              const dotFill =
                entry.tag === 'DINH_LOC'
                  ? 'var(--jade-ink)'
                  : entry.tag === 'DAY_HAN'
                    ? 'var(--vermilion-ink)'
                    : 'var(--astral-gold-ink)';
              return (
                <g
                  key={entry.lunarMonth}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedMonth(entry.lunarMonth)}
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
                    y={svgH - 6}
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
                      fontSize="10.5"
                      fontWeight="700"
                      fill={dotFill}
                    >
                      {entry.score}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Month Picker Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.38rem', marginBottom: '0.85rem' }}>
          {monthlyWave.map((m) => {
            const active = m.lunarMonth === selectedMonth;
            return (
              <button
                key={m.lunarMonth}
                type="button"
                className={`vm-quick-city-pill ${active ? 'active' : ''}`}
                style={{ minHeight: '44px', minWidth: '44px', padding: '0.25rem 0.65rem' }}
                onClick={() => setSelectedMonth(m.lunarMonth)}
              >
                T{m.lunarMonth}
                {m.tag === 'DINH_LOC' ? ' ★' : m.tag === 'DAY_HAN' ? ' !' : ''}
              </button>
            );
          })}
        </div>

        {/* Active Month Detail Card */}
        {activeMonthEntry && (
          <div
            style={{
              padding: '0.95rem',
              borderRadius: '12px',
              background: 'var(--bg-recessed)',
              border: '1px solid var(--border-fine)',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.45rem', marginBottom: '0.45rem' }}>
              <strong style={{ fontSize: '1.02rem', color: 'var(--ink-deep)', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <CalendarRange size={16} aria-hidden="true" />
                <span>{activeMonthEntry.headlineVi}</span>
              </strong>
              <span
                className="vm-badge"
                style={{
                  fontWeight: 700,
                  color:
                    activeMonthEntry.tag === 'DINH_LOC'
                      ? 'var(--jade-ink)'
                      : activeMonthEntry.tag === 'DAY_HAN'
                        ? 'var(--vermilion-ink)'
                        : 'var(--astral-gold-ink)',
                }}
              >
                {activeMonthEntry.score}/100 ·{' '}
                {activeMonthEntry.tag === 'DINH_LOC'
                  ? 'Đỉnh Lộc'
                  : activeMonthEntry.tag === 'DAY_HAN'
                    ? 'Đáy Hạn (Cần thủ)'
                    : activeMonthEntry.tag === 'THUAN'
                      ? 'Thuận lợi'
                      : 'Bình ổn'}
              </span>
            </div>

            {activeMonthEntry.sihuaTags.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', marginBottom: '0.6rem' }}>
                {activeMonthEntry.sihuaTags.map((t) => (
                  <span key={t} className="vm-badge" style={{ fontSize: '0.76rem' }}>{t}</span>
                ))}
              </div>
            )}

            <div className="vm-dodont-grid" style={{ marginTop: '0.4rem' }}>
              <div className="vm-do-box">
                <div style={{ fontWeight: 700, color: 'var(--jade-ink)', fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>Nên làm</span>
                </div>
                <ul className="vm-bullet-list">
                  {activeMonthEntry.nenLamVi.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="vm-dont-box">
                <div style={{ fontWeight: 700, color: 'var(--vermilion-ink)', fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <AlertTriangle size={15} aria-hidden="true" />
                  <span>Cần tránh</span>
                </div>
                <ul className="vm-bullet-list">
                  {activeMonthEntry.canTranhVi.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Expand all 12 months list */}
        <button
          type="button"
          className="vm-btn"
          style={{ width: '100%', marginTop: '0.75rem', minHeight: '44px', justifyContent: 'center' }}
          onClick={() => setShowAllMonths((v) => !v)}
        >
          <TrendingUp size={15} aria-hidden="true" />
          <span>{showAllMonths ? 'Thu gọn danh sách 12 tháng' : 'Xem toàn bộ danh sách 12 tháng ÂL'}</span>
        </button>

        {showAllMonths && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.75rem' }}>
            {monthlyWave.map((m) => (
              <div
                key={m.lunarMonth}
                style={{
                  padding: '0.8rem',
                  borderRadius: '10px',
                  border: '1px solid var(--border-fine)',
                  background: 'var(--bg-elevated)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                  <strong>{m.headlineVi}</strong>
                  <span style={{ fontWeight: 700, fontSize: '0.85rem', color: m.tag === 'DINH_LOC' ? 'var(--jade-ink)' : m.tag === 'DAY_HAN' ? 'var(--vermilion-ink)' : 'var(--astral-gold-ink)' }}>
                    {m.score}/100
                  </span>
                </div>
                <div style={{ fontSize: '0.88rem', lineHeight: 1.6, color: 'var(--ink-secondary)' }}>
                  <div><strong style={{ color: 'var(--jade-ink)' }}>Nên:</strong> {m.nenLamVi[0]}</div>
                  <div><strong style={{ color: 'var(--vermilion-ink)' }}>Tránh:</strong> {m.canTranhVi[0]}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
