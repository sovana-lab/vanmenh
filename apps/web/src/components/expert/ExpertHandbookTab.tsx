import { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Printer,
  Sparkles,
} from 'lucide-react';
import type { WebExpertReportViewModel, WebFullBundle } from '../../types/viewModels';
import { StructuredPatternsPanel } from '../StructuredPatternsPanel';
import { CitationAccordion } from './CitationAccordion';

export interface ExpertHandbookTabProps {
  bundle: WebFullBundle;
  report: WebExpertReportViewModel;
  onInspectPalace: (branchIndex: number) => void;
  onCopyDossier: () => void;
  copiedToast: boolean;
  onGoToRectification: () => void;
  onOpenXRay?: () => void;
}

export function ExpertHandbookTab({
  bundle,
  report,
  onInspectPalace,
  onCopyDossier,
  copiedToast,
  onGoToRectification,
  onOpenXRay,
}: ExpertHandbookTabProps) {
  const [expandAllSources, setExpandAllSources] = useState(false);

  if (report.mode === 'INVARIANT_ONLY' && report.invariantFallback) {
    return (
      <div className="vm-reading-column">
        <section className="vm-expert-card vm-expert-card-gold">
          <p className="vm-kicker-label">CẨM NANG CHUYÊN GIA 6 CHƯƠNG</p>
          <h2 className="vm-expert-h2">{report.invariantFallback.headlineVi}</h2>
          <p className="vm-reading-prose">{report.invariantFallback.explanationVi}</p>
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

  const scrollToChapter = (id: string) => {
    const el = document.getElementById(`chapter-${id}`);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="vm-reading-column">
      {/* Book Header & Controls */}
      <section className="vm-parchment-sheet">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.4rem' }}>
          <p className="vm-kicker-label" style={{ margin: 0 }}>
            CẨM NANG CHUYÊN GIA · 6 CHƯƠNG TRỌN ĐỜI
          </p>
          <span className="vm-expert-tab-free" style={{ fontSize: '0.8rem', padding: '0.2rem 0.65rem' }}>
            Mở khóa miễn phí 100%
          </span>
        </div>

        <h2 className="vm-expert-h2">
          Luận Giải Toàn Diện Theo Bố Cục 2 Tầng
        </h2>
        <p className="vm-reading-prose" style={{ fontSize: '0.96rem', color: 'var(--ink-secondary)' }}>
          Mỗi chương tách rõ <strong>Tầng 1 (Giải mã đời thực &amp; việc Nên/Tránh)</strong> để đọc hiểu ngay, và{' '}
          <strong>Tầng 2 (Căn cứ sao &amp; trích dẫn cổ thư)</strong> ngay bên dưới để bạn tự kiểm chứng.
        </p>

        {/* Quick-Jump Chapter Pills */}
        <nav aria-label="Mục lục 6 chương chuyên gia" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.9rem' }}>
          {report.chapters.map((ch) => (
            <button
              key={ch.id}
              type="button"
              className="vm-topic-chip"
              style={{ minHeight: '44px', padding: '0.3rem 0.72rem 0.3rem 0.42rem', fontSize: '0.88rem' }}
              onClick={() => scrollToChapter(ch.id)}
            >
              <span className="vm-topic-seal" lang="zh-Hant">{ch.hanSeal}</span>
              <span>{ch.number}. {ch.shortTitleVi}</span>
            </button>
          ))}
        </nav>

        {/* Action Bar */}
        <div className="vm-print-hide" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
          <button
            type="button"
            className="vm-btn vm-btn-sm"
            style={{ minHeight: '44px' }}
            aria-pressed={expandAllSources}
            onClick={() => setExpandAllSources((v) => !v)}
          >
            <BookOpen size={15} aria-hidden="true" />
            <span>{expandAllSources ? 'Thu gọn nguồn cổ thư' : 'Hiện sẵn nguồn cổ thư ở mọi chương'}</span>
          </button>

          <button
            type="button"
            className="vm-btn vm-btn-sm"
            style={{ minHeight: '44px' }}
            onClick={() => window.print()}
          >
            <Printer size={15} aria-hidden="true" />
            <span>In bài / Lưu PDF</span>
          </button>

          <button
            type="button"
            className="vm-btn vm-btn-sm"
            style={{ minHeight: '44px' }}
            onClick={onCopyDossier}
          >
            {copiedToast ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
            <span>{copiedToast ? 'Đã chép toàn bài!' : 'Chép bản chữ'}</span>
          </button>

          {onOpenXRay && (
            <button
              type="button"
              className="vm-btn vm-btn-sm"
              style={{ minHeight: '44px' }}
              onClick={onOpenXRay}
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
          className="vm-expert-card"
          style={{ scrollMarginTop: '122px' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.45rem' }}>
            <span className="vm-topic-seal" style={{ width: '34px', height: '34px', fontSize: '1rem' }} lang="zh-Hant">
              {ch.hanSeal}
            </span>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--astral-gold-ink)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {ch.palacesLabelVi}
              </div>
              <h3 className="vm-expert-h2" style={{ margin: 0, fontSize: '1.22rem' }}>
                {ch.titleVi}
              </h3>
            </div>
          </div>

          {/* TẦNG 1 — GIẢI MÃ ĐỜI THỰC */}
          <div style={{ marginTop: '0.75rem' }}>
            <div style={{ fontSize: '0.76rem', fontWeight: 700, letterSpacing: '0.05em', textTransform: 'uppercase', color: 'var(--vermilion-ink)', marginBottom: '0.4rem' }}>
              Tầng 1 · Luận giải đời thực &amp; hành động
            </div>

            <div className="vm-reading-lead">{ch.layer1Practical.bottomLineVi}</div>

            {ch.layer1Practical.paragraphsVi.map((para, i) => (
              <p key={i} className="vm-reading-prose">
                {para}
              </p>
            ))}

            {ch.layer1Practical.highlightsVi.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', margin: '0.75rem 0' }}>
                {ch.layer1Practical.highlightsVi.map((hl, i) => (
                  <span key={i} className="vm-badge" style={{ fontSize: '0.84rem', padding: '0.28rem 0.65rem' }}>
                    {hl}
                  </span>
                ))}
              </div>
            )}

            {/* Chapter 6: Visual 10 Đại Vận Timeline (100-Year Span) */}
            {ch.id === 'van-han' && report.daiHanRoadmap.length > 0 && (
              <div style={{ marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--ink-deep)' }}>
                  Bản đồ {report.daiHanRoadmap.length} Đại Vận (100 năm trọn đời)
                </div>
                {report.daiHanRoadmap.map((dh) => {
                  const toneColor =
                    dh.tone === 'BUT_PHA'
                      ? 'var(--jade-ink)'
                      : dh.tone === 'THU_THACH'
                        ? 'var(--vermilion-ink)'
                        : 'var(--astral-gold-ink)';
                  return (
                    <div
                      key={dh.index}
                      style={{
                        padding: '0.85rem 0.95rem',
                        borderRadius: '12px',
                        border: dh.isCurrent ? '2px solid var(--vermilion-anchor)' : '1px solid var(--border-fine)',
                        background: dh.isCurrent ? 'var(--vermilion-soft)' : 'var(--bg-recessed)',
                      }}
                    >
                      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem', marginBottom: '0.35rem' }}>
                        <strong style={{ fontSize: '0.98rem', color: 'var(--ink-deep)' }}>
                          Tuổi {dh.startAge}–{dh.endAge} ({dh.startYear}–{dh.endYear}) · Cung {dh.palaceName} ({dh.branchVi})
                          {dh.isCurrent ? ' · ĐANG ĐI QUA' : ''}
                        </strong>
                        <span style={{ fontWeight: 700, fontSize: '0.86rem', color: toneColor }}>
                          {dh.score}/100 · {dh.verdictVi}
                        </span>
                      </div>
                      <p className="vm-reading-prose" style={{ fontSize: '0.94rem', margin: 0 }}>
                        {dh.summaryVi}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Do / Don't Boxes */}
            <div className="vm-dodont-grid">
              <div className="vm-do-box">
                <div style={{ fontWeight: 700, color: 'var(--jade-ink)', fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>Nên ưu tiên</span>
                </div>
                <ul className="vm-bullet-list">
                  {ch.layer1Practical.doListVi.map((item, i) => (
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
                  {ch.layer1Practical.dontListVi.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* TẦNG 2 — CĂN CỨ TINH ĐẨU & NGUỒN CỔ THƯ */}
          <CitationAccordion
            focusPalaces={ch.layer2Evidence.focusPalaces}
            matchedPatterns={ch.layer2Evidence.matchedPatterns}
            citations={ch.layer2Evidence.classicalCitations}
            forceOpen={expandAllSources}
            onSelectBranch={onInspectPalace}
          />
        </article>
      ))}

      {/* Structured Classical Patterns & Định Tập Appendix */}
      {(bundle.activeSheet.structuredPatterns?.length || bundle.activeSheet.dinhTapReport?.allHits?.length) ? (
        <section className="vm-expert-card">
          <p className="vm-kicker-label">PHỤ LỤC KINH ĐIỂN · CÁCH CỤC &amp; ĐỊNH TẬP</p>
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
