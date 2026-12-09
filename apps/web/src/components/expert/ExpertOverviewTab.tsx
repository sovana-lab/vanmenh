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
import type { ReadingModeId } from '../../lib/readingPrefs';
import { GlossaryText } from '../ui/GlossaryText';
import { CitationAccordion } from './CitationAccordion';
import { AiThaySoCard } from './AiThaySoCard';
import { DailyBriefingCard } from './DailyBriefingCard';
import { HonestCheckCard } from './HonestCheckCard';
import { NumerologyConvergenceCard } from '../NumerologyConvergenceCard';

export interface ExpertOverviewTabProps {
  bundle: WebFullBundle;
  report: WebExpertReportViewModel;
  readingMode?: ReadingModeId;
  onSwitchToExpert?: () => void;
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
      return 'Ưu tiên ngủ đúng giờ, ăn uống điều độ và đi khám định kỳ sớm thay vì đợi mệt mới chỉnh.';
    case 'Điền Trạch':
      return 'Giữ nếp sống ngăn nắp từ góc nhà, kiểm tra kỹ giấy tờ pháp lý trước khi giao dịch đất đai, nhà cửa.';
    case 'Thiên Di':
      return 'Điềm đạm khi bước vào môi trường mới, chọn lọc bạn đồng hành tin cậy thay vì chạy theo số đông.';
    default:
      return 'Chọn một thói quen tốt nhỏ nhất ở phương diện này và giữ đều mỗi ngày trong 30 ngày tới.';
  }
}

export function ExpertOverviewTab({
  bundle,
  report,
  readingMode = 'plain',
  onSwitchToExpert,
  onInspectPalace,
  onGoToHandbook,
  onGoToQa,
  onGoToRectification,
}: ExpertOverviewTabProps) {
  const isPlain = readingMode === 'plain';
  const [showAllScores, setShowAllScores] = useState(false);
  const [showAllMonths, setShowAllMonths] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<number>(() => {
    const peak = (report.monthlyWave ?? []).find((m) => m.tag === 'DINH_LOC');
    return peak?.lunarMonth ?? 1;
  });

  if (report.mode === 'INVARIANT_ONLY' && report.invariantFallback) {
    return (
      <div className="vm-reading-column">
        <section className="border-b border-[var(--border-fine)] pb-6">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            CHẾ ĐỘ BẢO TOÀN · CHƯA KHÓA GIỜ SINH
          </p>
          <h2 className="vm-expert-h2">{report.invariantFallback.headlineVi}</h2>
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
    <div className="vm-workspace-column flex flex-col gap-6">
      {/* Compact True Solar Time & Astronomy Transparency Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-fine)] pb-4 text-[13px] text-[var(--ink-secondary)]">
        <span>
          <strong className="text-[var(--ink-deep)]">Giờ Mặt Trời thật:</strong> {tst.formattedTime} (giờ {tst.shichenBranchVi}) ·{' '}
          <strong className="text-[var(--ink-deep)]">Âm lịch:</strong> {lunar.lunarDay}/{lunar.lunarMonth}/{lunar.lunarYear}
          {lunar.isLeapMonth ? ' (nhuận)' : ''}
        </span>
        <span className="rounded-md bg-[var(--bg-recessed)] px-2 py-0.5 text-xs font-medium text-[var(--ink-secondary)]">
          {bundle.activeSheet.siloLabelVi}
        </span>
      </div>

      {/* Daily Personal Briefing — Hôm Nay Của Bạn */}
      <DailyBriefingCard bundle={bundle} onInspectPalace={onInspectPalace} />

      {/* 1. TỔNG QUAN LÁ SỐ & Điểm cần lưu tâm (Flat Editorial — ZERO nested boxes) */}
      <section className="border-b border-[var(--border-fine)] pb-6" aria-labelledby="tam-diem-heading">
        <div className="vm-overview-hero-grid">
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              TỔNG QUAN LÁ SỐ
            </p>
            <h2 id="tam-diem-heading" className="vm-expert-h2">
              {headline.archetypeTitleVi}
            </h2>
            <p className="vm-reading-lead">
              <GlossaryText text={headline.oneMinuteVerdictVi} enabled={isPlain} />
            </p>
            <p className="vm-reading-prose text-[15px] text-[var(--ink-secondary)]">
              <strong className="text-[var(--ink-deep)]">Cục &amp; Bản Mệnh:</strong>{' '}
              <GlossaryText text={headline.cucMenhPlainVi} enabled={isPlain} />
            </p>
            {/* Quick Jump CTAs */}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[var(--vermilion-anchor)] px-4 py-2 text-sm font-semibold text-[var(--vermilion-cta-text)] transition-colors hover:bg-[var(--vermilion-hover)] cursor-pointer"
                onClick={onGoToHandbook}
              >
                <Sparkles size={15} aria-hidden="true" />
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
                <span className="shrink-0 text-xs font-semibold text-[var(--vermilion-ink)]">
                  Mức rủi ro {headline.tuHuyetAlert.riskPercent}%
                </span>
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
                Nguồn: {headline.tuHuyetAlert.sourceVi}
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
          <p className="m-0 mb-1 text-[11px] font-bold uppercase tracking-wider text-[var(--jade-ink)]">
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

      {/* 1.2. Anti-Barnum Honest Check Card (Plain Mode) */}
      {isPlain && (
        <HonestCheckCard
          bundle={bundle}
          report={report}
          onInspectPalace={onInspectPalace}
        />
      )}

      {/* 1.5. Thầy Số AI (Cloudflare Workers AI) + Giọng đọc tiếng Việt */}
      <AiThaySoCard bundle={bundle} report={report} readingMode={readingMode} />

      {(bundle.numerology || bundle.convergence) && (
        <NumerologyConvergenceCard
          numerology={bundle.numerology}
          convergence={bundle.convergence}
        />
      )}

      {/* 2. BẮT MẠCH BẢN MỆNH & CUNG THÂN (6 KHÍA CẠNH) */}
      <section className="border-b border-[var(--border-fine)] pb-6" aria-labelledby="six-aspects-heading">
        <div className="mb-4">
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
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
                {card.subtitleVi}
              </div>
              <p className="vm-reading-prose flex-1 text-[14.5px]">
                <GlossaryText text={card.plainProseVi} enabled={isPlain} />
              </p>
              <div className="border-l-2 border-[var(--border-strong)] pl-3 text-[13.5px] font-semibold text-[var(--ink-deep)]">
                <GlossaryText text={card.keyTakeawayVi} enabled={isPlain} />
              </div>
              {!isPlain && (
                <CitationAccordion
                  label={`Xem căn cứ sao & nguồn (${card.citations.length})`}
                  citations={card.citations}
                />
              )}
            </article>
          ))}
        </div>
      </section>

      {/* 3. KIỂM CHỨNG 3 NĂM QUÁ KHỨ */}
      {pastYears.length > 0 && (
        <section className="border-b border-[var(--border-fine)] pb-6" aria-labelledby="past-years-heading">
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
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
                <div className="mb-2 text-[13.5px] font-medium text-[var(--ink-deep)]">
                  ▸ <GlossaryText text={py.checkPromptVi} enabled={isPlain} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {py.transitTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md bg-[var(--bg-surface)] px-2 py-0.5 text-xs text-[var(--ink-secondary)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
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

      {/* 4. CHỈ SỐ VẬN KHÍ 12 CUNG (/100) — Expert Mode Only; Plain Mode shows compact switch CTA */}
      {isPlain ? (
        onSwitchToExpert && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-recessed)]/65 px-4 py-3.5">
            <div className="text-[13.5px] text-[var(--ink-secondary)]">
              <strong className="text-[var(--ink-deep)]">Muốn xem sâu hơn?</strong> Mở bảng chấm điểm 12 cung (/100) và toàn bộ trích dẫn cổ thư.
            </div>
            <button
              type="button"
              onClick={onSwitchToExpert}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-canvas)] cursor-pointer"
            >
              <span>Chuyển sang Chuyên sâu</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        )
      ) : (
        <section className="border-b border-[var(--border-fine)] pb-6" aria-labelledby="scores-heading">
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            PHẦN 3 · CHỈ SỐ VẬN KHÍ 12 CUNG
          </p>
          <h2 id="scores-heading" className="vm-expert-h2">
            Bức Tranh Mạnh – Yếu Từng Mảng Cuộc Đời (/100)
          </h2>
          <p className="mb-4 mt-0 text-sm text-[var(--ink-muted)]">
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
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-[15px] font-bold text-[var(--ink-deep)]">
                      {s.palaceName} <span className="font-medium text-[var(--ink-muted)]">({s.branchVi})</span>
                    </span>
                    <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
                      <span className="text-sm font-bold" style={{ color }}>
                        {s.score}/100 · {s.tierVi}
                      </span>
                      {typeof s.annualDelta === 'number' && s.annualDelta !== 0 && s.annualYear ? (
                        <span
                          title={`Biến động Lưu Niên Tứ Hóa năm ${s.annualYear} (điểm năm: ${s.annualScore ?? s.score}/100)`}
                          className="rounded px-1.5 py-0.5 text-xs font-semibold bg-[var(--bg-recessed)]"
                          style={{
                            color: s.annualDelta > 0 ? 'var(--elem-moc)' : 'var(--elem-hoa)',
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
                  <div className="text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                    {s.summaryVi}
                  </div>
                </button>
              );
            })}
          </div>

          {remainingScores.length > 0 && (
            <button
              type="button"
              className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-recessed)] cursor-pointer"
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
      )}

      {/* 5. SÓNG VẬN HẠN 12 THÁNG */}
      <section className="pb-2" aria-labelledby="wave-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              PHẦN 4 · SÓNG VẬN HẠN 12 THÁNG ({report.targetYear})
            </p>
            <h2 id="wave-heading" className="vm-expert-h2 mb-1">
              Nhịp Lên Xuống &amp; Việc Nên / Tránh Đủ 12 Tháng
            </h2>
          </div>
          <span className="rounded-md bg-[var(--bg-recessed)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)]">
            Mở miễn phí đủ 12/12 tháng
          </span>
        </div>

        {/* SVG Wave Chart */}
        <div className="my-3 overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            role="img"
            aria-label={`Biểu đồ sóng vận hạn 12 tháng âm lịch năm ${report.targetYear}`}
            style={{ width: '100%', minWidth: '320px', height: 'auto', display: 'block' }}
          >
            <defs>
              <linearGradient id="vmWaveGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--ink-deep)" stopOpacity="0.12" />
                <stop offset="100%" stopColor="var(--ink-deep)" stopOpacity="0.01" />
              </linearGradient>
            </defs>
            {/* Midline */}
            <line x1={padX} y1={svgH / 2} x2={svgW - padX} y2={svgH / 2} stroke="var(--border-fine)" strokeDasharray="4 4" />
            {areaPath && <path d={areaPath} fill="url(#vmWaveGrad)" />}
            <polyline fill="none" stroke="var(--ink-deep)" strokeWidth="2" points={polylinePts} />
            {wavePoints.map(({ x, y, entry }) => {
              const isSelected = entry.lunarMonth === selectedMonth;
              const dotFill =
                entry.tag === 'DINH_LOC'
                  ? 'var(--jade-ink)'
                  : entry.tag === 'DAY_HAN'
                    ? 'var(--vermilion-ink)'
                    : 'var(--ink-deep)';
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
        <div className="mb-4 flex flex-wrap gap-1.5">
          {monthlyWave.map((m) => {
            const active = m.lunarMonth === selectedMonth;
            return (
              <button
                key={m.lunarMonth}
                type="button"
                className={
                  active
                    ? 'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--ink-deep)] bg-[var(--ink-deep)] px-3 text-xs font-semibold text-[var(--bg-surface)] cursor-pointer'
                    : 'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-deep)] cursor-pointer'
                }
                onClick={() => setSelectedMonth(m.lunarMonth)}
              >
                T{m.lunarMonth}
                {m.tag === 'DINH_LOC' ? ' ★' : m.tag === 'DAY_HAN' ? ' !' : ''}
              </button>
            );
          })}
        </div>

        {/* Active Month Detail — standalone flat surface */}
        {activeMonthEntry && (
          <div className="rounded-xl bg-[var(--bg-recessed)] p-4 sm:p-5">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <strong className="inline-flex items-center gap-1.5 text-base text-[var(--ink-deep)]">
                <CalendarRange size={16} aria-hidden="true" />
                <span>{activeMonthEntry.headlineVi}</span>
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
              <div className="mb-3 flex flex-wrap gap-1.5">
                {activeMonthEntry.sihuaTags.map((t) => (
                  <span
                    key={t}
                    className="rounded-md bg-[var(--bg-surface)] px-2 py-0.5 text-xs text-[var(--ink-secondary)]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-3 grid grid-cols-1 gap-4 border-t border-[var(--border-fine)] pt-3 sm:grid-cols-2">
              <div>
                <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--jade-ink)]">
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>Nên làm</span>
                </div>
                <ul className="vm-bullet-list">
                  {activeMonthEntry.nenLamVi.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--vermilion-ink)]">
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
          className="mt-3 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-recessed)] cursor-pointer"
          onClick={() => setShowAllMonths((v) => !v)}
        >
          <TrendingUp size={15} aria-hidden="true" />
          <span>{showAllMonths ? 'Thu gọn danh sách 12 tháng' : 'Xem toàn bộ danh sách 12 tháng ÂL'}</span>
        </button>

        {showAllMonths && (
          <div className="mt-3 divide-y divide-[var(--border-fine)] border-t border-[var(--border-fine)]">
            {monthlyWave.map((m) => (
              <div key={m.lunarMonth} className="py-3">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <strong className="text-sm text-[var(--ink-deep)]">{m.headlineVi}</strong>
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
                    {m.score}/100
                  </span>
                </div>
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
      </section>
    </div>
  );
}
