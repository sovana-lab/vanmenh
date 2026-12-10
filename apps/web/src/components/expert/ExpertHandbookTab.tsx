import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarRange,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Printer,
  Sparkles,
} from 'lucide-react';
import type { ReadingModeId } from '../../lib/readingPrefs';
import type { WebExpertReportViewModel, WebFullBundle } from '../../types/viewModels';
import { GlossaryText } from '../ui/GlossaryText';
import { StructuredPatternsPanel } from '../StructuredPatternsPanel';
import { CitationAccordion } from './CitationAccordion';

export interface ExpertHandbookTabProps {
  bundle: WebFullBundle;
  report: WebExpertReportViewModel;
  readingMode?: ReadingModeId;
  onSwitchToExpert?: () => void;
  onInspectPalace: (branchIndex: number) => void;
  onCopyDossier: () => void;
  copiedToast: boolean;
  onGoToRectification: () => void;
  onOpenXRay?: () => void;
}

export function ExpertHandbookTab({
  bundle,
  report,
  readingMode = 'plain',
  onSwitchToExpert,
  onInspectPalace,
  onCopyDossier,
  copiedToast,
  onGoToRectification,
  onOpenXRay,
}: ExpertHandbookTabProps) {
  const isPlain = readingMode === 'plain';
  const [expandAllSources, setExpandAllSources] = useState(false);

  if (report.mode === 'INVARIANT_ONLY' && report.invariantFallback) {
    return (
      <div className="vm-reading-column">
        <section className="border-b border-[var(--border-fine)] pb-6">
          <p className="vm-kicker-label">CẨM NANG CHUYÊN GIA 6 CHƯƠNG</p>
          <h2 className="vm-expert-h2">{report.invariantFallback.headlineVi}</h2>
          <p className="vm-reading-prose">{report.invariantFallback.explanationVi}</p>
          <button
            type="button"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[var(--vermilion-anchor)] px-4 py-2.5 text-sm font-semibold text-[var(--vermilion-cta-text)] transition-colors hover:bg-[var(--vermilion-hover)] cursor-pointer"
            onClick={onGoToRectification}
          >
            <Compass size={17} aria-hidden="true" />
            <span>{report.invariantFallback.ctaLabelVi}</span>
          </button>
        </section>
      </div>
    );
  }

  const scrollToChapter = (id: string) => {
    const el = document.getElementById(`chapter-${id}`);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="vm-reading-column flex flex-col gap-6">
      {/* Book Header & Controls */}
      <section className="border-b border-[var(--border-fine)] pb-6">
        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
          CẨM NANG CHUYÊN GIA · 6 CHƯƠNG TRỌN ĐỜI
        </p>

        <h2 className="vm-expert-h2">
          {isPlain ? 'Cẩm Nang Đời Thực 6 Chương' : 'Luận Giải Toàn Diện Theo Bố Cục 2 Tầng'}
        </h2>
        <p className="vm-reading-prose text-[var(--ink-secondary)]">
          {isPlain ? (
            <>
              Tập trung vào <strong>giải mã đời thường và việc Nên/Tránh</strong> cho từng mảng cuộc sống. Chạm vào các thuật ngữ gạch chân để xem giải nghĩa nhanh.
            </>
          ) : (
            <>
              Mỗi chương tách rõ <strong>Tầng 1 (Giải mã đời thực &amp; việc Nên/Tránh)</strong> để đọc hiểu ngay, và{' '}
              <strong>Tầng 2 (Căn cứ sao &amp; trích dẫn cổ thư)</strong> ngay bên dưới để bạn tự kiểm chứng.
            </>
          )}
        </p>

        {/* Quick-Jump Chapter Pills */}
        <nav aria-label="Mục lục 6 chương chuyên gia" className="mb-4 flex flex-wrap gap-2">
          {report.chapters.map((ch) => (
            <button
              key={ch.id}
              type="button"
              onClick={() => scrollToChapter(ch.id)}
              className="inline-flex min-h-[44px] items-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-semibold text-[var(--ink-deep)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)] cursor-pointer"
            >
              <span>{ch.number}. {ch.shortTitleVi}</span>
            </button>
          ))}
        </nav>

        {/* Action Bar */}
        <div className="vm-print-hide flex flex-wrap items-center gap-2">
          {isPlain ? (
            onSwitchToExpert && (
              <button
                type="button"
                onClick={onSwitchToExpert}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-recessed)] cursor-pointer"
              >
                <BookOpen size={15} aria-hidden="true" />
                <span>Xem nguồn cổ thư &amp; cách cục (Chuyên sâu)</span>
              </button>
            )
          ) : (
            <button
              type="button"
              aria-pressed={expandAllSources}
              onClick={() => setExpandAllSources((v) => !v)}
              className={
                expandAllSources
                  ? 'inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] px-3 py-2 text-xs font-semibold text-[var(--vermilion-ink)] transition-colors cursor-pointer'
                  : 'inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-recessed)] cursor-pointer'
              }
            >
              <BookOpen size={15} aria-hidden="true" />
              <span>{expandAllSources ? 'Thu gọn nguồn cổ thư' : 'Hiện sẵn nguồn cổ thư ở mọi chương'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-recessed)] cursor-pointer"
          >
            <Printer size={15} aria-hidden="true" />
            <span>In bài / Lưu PDF</span>
          </button>

          <button
            type="button"
            onClick={onCopyDossier}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-recessed)] cursor-pointer"
          >
            {copiedToast ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            <span>{copiedToast ? 'Đã chép toàn bài!' : 'Chép bản chữ'}</span>
          </button>

          {!isPlain && onOpenXRay && (
            <button
              type="button"
              onClick={onOpenXRay}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-recessed)] cursor-pointer"
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>Xem đủ {bundle.totalKbRulesLoaded} quy tắc cổ thư</span>
            </button>
          )}
        </div>
      </section>

      {/* 6 Chapters */}
      {report.chapters.map((ch) => (
        <article
          key={ch.id}
          id={`chapter-${ch.id}`}
          className="border-b border-[var(--border-fine)] pb-6"
          style={{ scrollMarginTop: '122px' }}
        >
          <div className="mb-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Chương {ch.number} · {ch.palacesLabelVi}
            </div>
            <h3 className="m-0 mt-0.5 text-lg font-bold text-[var(--ink-deep)]">
              {ch.titleVi}
            </h3>
          </div>

          {/* Chapter 6: Selected-Year Specific Focus Card (alongside decadal Đại Vận roadmap) */}
          {(ch.number === 6 || ch.id === 'van-han') && report.annualTransitSummary && (() => {
            const annual = report.annualTransitSummary;
            const standoutMonths = Array.from(
              new Map(
                [
                  ...annual.brightestMonths.slice(0, 2).map((m) => ({
                    ...m,
                    tone: 'jade' as const,
                    labelVi: 'Tháng sáng',
                  })),
                  ...annual.defensiveMonths.slice(0, 1).map((m) => ({
                    ...m,
                    tone: 'vermilion' as const,
                    labelVi: 'Cần giữ nhịp',
                  })),
                  ...(annual.brightestMonths.length === 0 && annual.defensiveMonths.length === 0
                    ? report.monthlyWave.slice(0, 3).map((m) => ({
                        lunarMonth: m.lunarMonth,
                        palaceName: m.palaceName,
                        branchVi: m.branchVi,
                        score: m.score,
                        reasonVi: m.plainSummaryVi || m.headlineVi,
                        tone: m.tag === 'DINH_LOC' ? ('jade' as const) : m.tag === 'DAY_HAN' ? ('vermilion' as const) : ('neutral' as const),
                        labelVi: m.tag === 'DINH_LOC' ? 'Tháng sáng' : m.tag === 'DAY_HAN' ? 'Cần giữ nhịp' : 'Bình ổn',
                      }))
                    : []),
                ].map((m) => [m.lunarMonth, m]),
              ).values(),
            ).slice(0, 3);

            return (
              <div
                data-testid="chapter6-annual-card"
                className="mb-4 rounded-xl border border-[var(--vermilion-border)] bg-[var(--vermilion-soft)]/55 p-4"
              >
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--vermilion-ink)]">
                    <CalendarRange size={14} aria-hidden="true" />
                    <span>Tiêu điểm Riêng Năm {report.targetYear}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectPalace(annual.luuNienBranchIndex)}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)] cursor-pointer"
                  >
                    <span>
                      Lưu Niên: {annual.luuNienPalaceName} ({annual.luuNienBranchVi})
                    </span>
                    <ArrowRight size={12} aria-hidden="true" />
                  </button>
                </div>

                <p className="m-0 mb-1.5 text-sm font-semibold text-[var(--ink-deep)]">
                  Năm {annual.yearCanChiVi} · {annual.nominalAge} tuổi Âm · Cung Lưu Niên: {annual.luuNienPalaceName} ({annual.luuNienBranchVi})
                </p>

                <p className="vm-reading-prose m-0 text-[14px]">
                  <GlossaryText
                    text={isPlain ? annual.plainSummaryVi : annual.expertSummaryVi}
                    enabled={isPlain}
                  />
                </p>

                {!isPlain && annual.luuNienSihua.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {annual.luuNienSihua.map((sh) => (
                      <span
                        key={`ch6-ln-${sh.transform}-${sh.starName}`}
                        className="rounded-md border border-[var(--border-fine)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-medium text-[var(--ink-deep)]"
                      >
                        Lưu {sh.transform}: {sh.starName} ({sh.palaceName})
                      </span>
                    ))}
                  </div>
                )}

                {standoutMonths.length > 0 && (
                  <div className="mt-3 grid grid-cols-1 gap-2 @md:grid-cols-3">
                    {standoutMonths.map((m) => (
                      <div
                        key={`ch6-m-${m.lunarMonth}`}
                        className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] p-2.5 text-xs"
                      >
                        <div className="mb-0.5 flex items-center justify-between gap-1">
                          <strong className="text-[var(--ink-deep)]">
                            Tháng {m.lunarMonth} ÂL · {m.palaceName}
                          </strong>
                          <span
                            className="font-bold"
                            style={{
                              color:
                                m.tone === 'jade'
                                  ? 'var(--jade-ink)'
                                  : m.tone === 'vermilion'
                                    ? 'var(--vermilion-ink)'
                                    : 'var(--ink-secondary)',
                            }}
                          >
                            {m.labelVi}
                          </span>
                        </div>
                        <p className="m-0 text-[var(--ink-secondary)] leading-relaxed">{m.reasonVi}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* TẦNG 1 — GIẢI MÃ ĐỜI THỰC */}
          <div className="mt-3">
            <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Tầng 1 · Luận giải đời thực &amp; hành động
            </div>

            <div className="vm-reading-lead">
              <GlossaryText text={ch.layer1Practical.bottomLineVi} enabled={isPlain} />
            </div>

            {ch.layer1Practical.paragraphsVi.map((para, i) => (
              <p key={i} className="vm-reading-prose">
                <GlossaryText text={para} enabled={isPlain} />
              </p>
            ))}

            {ch.layer1Practical.highlightsVi.length > 0 && (
              <div className="my-3 flex flex-wrap gap-1.5">
                {ch.layer1Practical.highlightsVi.map((hl, i) => (
                  <span
                    key={i}
                    className="rounded-md bg-[var(--bg-recessed)] px-2.5 py-1 text-xs font-medium text-[var(--ink-secondary)]"
                  >
                    {hl}
                  </span>
                ))}
              </div>
            )}

            {/* Chapter 6: Visual 10 Đại Vận Timeline (100-Year Span) */}
            {ch.id === 'van-han' && report.daiHanRoadmap.length > 0 && (
              <div className="mt-4 flex flex-col gap-2.5">
                <div className="text-sm font-bold text-[var(--ink-deep)]">
                  Bản đồ {report.daiHanRoadmap.length} Đại Vận (100 năm trọn đời)
                </div>
                {report.daiHanRoadmap.map((dh) => {
                  const toneColor =
                    dh.tone === 'BUT_PHA'
                      ? 'var(--jade-ink)'
                      : dh.tone === 'THU_THACH'
                        ? 'var(--vermilion-ink)'
                        : 'var(--ink-secondary)';
                  return (
                    <div
                      key={dh.index}
                      className={
                        dh.isCurrent
                          ? 'rounded-xl border border-[var(--ink-deep)] bg-[var(--bg-recessed)] p-4'
                          : 'rounded-xl bg-[var(--bg-recessed)] p-4'
                      }
                    >
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-[15px] text-[var(--ink-deep)]">
                          Tuổi {dh.startAge}–{dh.endAge} ({dh.startYear}–{dh.endYear}) · Cung {dh.palaceName} ({dh.branchVi})
                          {dh.isCurrent ? ' · ĐANG ĐI QUA' : ''}
                        </strong>
                        <span className="text-xs font-bold" style={{ color: toneColor }}>
                          {dh.score}/100 · {dh.verdictVi}
                        </span>
                      </div>
                      <p className="vm-reading-prose m-0">
                        <GlossaryText text={dh.summaryVi} enabled={isPlain} />
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Do / Don't Flat Surface */}
            <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl bg-[var(--bg-recessed)] p-4 @md:grid-cols-2">
              <div>
                <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--jade-ink)]">
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>Nên ưu tiên</span>
                </div>
                <ul className="vm-bullet-list">
                  {ch.layer1Practical.doListVi.map((item, i) => (
                    <li key={i}>
                      <GlossaryText text={item} enabled={isPlain} />
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--vermilion-ink)]">
                  <AlertTriangle size={15} aria-hidden="true" />
                  <span>Cần tránh</span>
                </div>
                <ul className="vm-bullet-list">
                  {ch.layer1Practical.dontListVi.map((item, i) => (
                    <li key={i}>
                      <GlossaryText text={item} enabled={isPlain} />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* TẦNG 2 — CĂN CỨ TINH ĐẨU & NGUỒN CỔ THƯ (Expert Mode Only) */}
          {!isPlain && (
            <CitationAccordion
              focusPalaces={ch.layer2Evidence.focusPalaces}
              matchedPatterns={ch.layer2Evidence.matchedPatterns}
              citations={ch.layer2Evidence.classicalCitations}
              forceOpen={expandAllSources}
              onSelectBranch={onInspectPalace}
            />
          )}
        </article>
      ))}

      {/* Structured Classical Patterns & Định Tập Appendix (Expert Mode Only) */}
      {!isPlain && (bundle.activeSheet.structuredPatterns?.length || bundle.activeSheet.dinhTapReport?.allHits?.length) ? (
        <section className="pt-1">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            PHỤ LỤC KINH ĐIỂN · CÁCH CỤC &amp; ĐỊNH TẬP
          </p>
          <StructuredPatternsPanel
            patterns={bundle.activeSheet.structuredPatterns}
            dinhTapReport={bundle.activeSheet.dinhTapReport}
            onSelectBranch={onInspectPalace}
          />
        </section>
      ) : null}
    </div>
  );
}
