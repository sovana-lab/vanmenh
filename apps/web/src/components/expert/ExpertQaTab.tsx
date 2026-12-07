import { useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  MessageSquareText,
  Printer,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  askExpertQuestion,
  toBirthInputPayload,
  type RectificationAnswerInput,
} from '../../lib/apiClient';
import type { BirthProfileState } from '../../lib/urlState';
import type {
  WebExpertQaAnswer,
  WebExpertQaTopicId,
  WebExpertReportViewModel,
} from '../../types/viewModels';
import { CitationAccordion } from './CitationAccordion';

export interface ExpertQaTabProps {
  profile: BirthProfileState;
  report: WebExpertReportViewModel;
  rectAnswers?: readonly RectificationAnswerInput[];
  rectStatus?: 'IN_PROGRESS' | 'LOCKED' | 'INVARIANT_INTERSECTION' | 'HOSPITAL_VERIFIED' | null;
  onInspectPalace: (branchIndex: number) => void;
}

export function ExpertQaTab({
  profile,
  report,
  rectAnswers = [],
  rectStatus = null,
  onInspectPalace,
}: ExpertQaTabProps) {
  const { topics, suggestedQuestions } = report.qaPresets;
  const [selectedTopic, setSelectedTopic] = useState<WebExpertQaTopicId>('cong-danh');
  const [questionText, setQuestionText] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [progressStep, setProgressStep] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeAnswer, setActiveAnswer] = useState<WebExpertQaAnswer | null>(null);
  const [history, setHistory] = useState<WebExpertQaAnswer[]>([]);

  const activeTopicMeta = topics.find((t) => t.id === selectedTopic) ?? topics[0];

  const runAsk = async (textToAsk: string, explicitTopic?: WebExpertQaTopicId) => {
    const clean = textToAsk.trim();
    if (clean.length < 2) {
      setErrorMsg('Vui lòng nhập câu hỏi hoặc chọn một câu hỏi gợi ý bên dưới.');
      return;
    }
    setErrorMsg(null);
    setLoading(true);
    setProgressStep(1);

    const t1 = window.setTimeout(() => setProgressStep(2), 180);
    const t2 = window.setTimeout(() => setProgressStep(3), 360);

    try {
      const res = await askExpertQuestion({
        birthInput: toBirthInputPayload(profile),
        rectAnswers,
        rectStatus,
        ...(explicitTopic ? { topicId: explicitTopic } : {}),
        questionText: clean,
      });
      setActiveAnswer(res.answer);
      setSelectedTopic(res.answer.topicId);
      setHistory((prev) => {
        const filtered = prev.filter((item) => item.code !== res.answer.code);
        return [res.answer, ...filtered].slice(0, 6);
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể gửi câu hỏi lúc này.');
    } finally {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      setLoading(false);
      setProgressStep(0);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = questionText.trim() || activeTopicMeta?.defaultQuestionVi || '';
    void runAsk(query, questionText.trim() ? undefined : selectedTopic);
  };

  const handlePickTopic = (topicId: WebExpertQaTopicId) => {
    setSelectedTopic(topicId);
    setErrorMsg(null);
  };

  const handlePickSuggested = (topicId: WebExpertQaTopicId, q: string) => {
    setSelectedTopic(topicId);
    setQuestionText(q);
    void runAsk(q, topicId);
  };

  return (
    <div className="vm-reading-column">
      {/* Ask Form Card (tuvivansu-inspired warm parchment UI, 100% FREE) */}
      <section className="vm-parchment-sheet vm-qa-form-card" aria-labelledby="expert-qa-heading">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.35rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            <span className="vm-topic-seal" lang="zh-Hant">問</span>
            <h2 id="expert-qa-heading" className="vm-expert-h2" style={{ margin: 0, fontSize: '1.22rem' }}>
              Hỏi Chuyên Gia Theo Lá Số
            </h2>
          </div>
          <span className="vm-expert-tab-free" style={{ fontSize: '0.8rem', padding: '0.2rem 0.65rem' }}>
            Miễn phí không giới hạn
          </span>
        </div>

        <p style={{ margin: '0.3rem 0 0.9rem', fontSize: '0.94rem', color: 'var(--ink-secondary)', lineHeight: 1.65 }}>
          Chọn chủ đề hoặc gõ trực tiếp điều bạn đang phân vân (ví dụ: <em>&ldquo;Năm bao nhiêu tuổi phù hợp nên duyên vợ chồng?&rdquo;</em> hoặc <em>&ldquo;Năm 2028 có nên mua nhà không?&rdquo;</em>). Hệ thống xét trực tiếp trên 109 sao lá số của bạn và trả lời thẳng vào trọng tâm.
        </p>

        {/* 7 Han-Seal Topic Chips */}
        <div className="vm-topic-grid" role="group" aria-label="Chọn chủ đề hỏi chuyên gia">
          {topics.map((topic) => (
            <button
              key={topic.id}
              type="button"
              className={`vm-topic-chip ${selectedTopic === topic.id ? 'active' : ''}`}
              aria-pressed={selectedTopic === topic.id}
              onClick={() => handlePickTopic(topic.id)}
            >
              <span className="vm-topic-seal" lang="zh-Hant">{topic.hanSeal}</span>
              <span>{topic.labelVi}</span>
            </button>
          ))}
        </div>

        {/* Dynamic Chart-Aware Hint Strip */}
        {activeTopicMeta && (
          <div
            style={{
              marginTop: '0.85rem',
              padding: '0.78rem 0.92rem',
              borderRadius: '10px',
              background: 'var(--bg-recessed)',
              border: '1px solid var(--border-fine)',
              fontSize: '0.92rem',
              lineHeight: 1.6,
              color: 'var(--ink-secondary)',
            }}
          >
            {activeTopicMeta.hintVi}
          </div>
        )}

        {/* Personalized Age-Aware Suggested Questions */}
        {suggestedQuestions.length > 0 && (
          <div style={{ marginTop: '0.85rem' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--ink-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.45rem' }}>
              Câu hỏi gợi ý riêng cho lá số của bạn
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
              {suggestedQuestions.map((sq, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="vm-btn vm-btn-sm"
                  style={{ minHeight: '42px', textAlign: 'left', whiteSpace: 'normal', height: 'auto', padding: '0.45rem 0.75rem' }}
                  disabled={loading}
                  onClick={() => handlePickSuggested(sq.topicId, sq.questionVi)}
                >
                  <Sparkles size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
                  <span>{sq.labelVi}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Free-Text Question Input */}
        <form onSubmit={handleSubmit} style={{ marginTop: '0.95rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          <label htmlFor="vm-expert-question-input" style={{ fontSize: '0.88rem', fontWeight: 700, color: 'var(--ink-deep)' }}>
            Câu hỏi của bạn (có thể ghi thêm năm muốn xem)
          </label>
          <textarea
            id="vm-expert-question-input"
            className="vm-input"
            rows={3}
            maxLength={600}
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            placeholder={activeTopicMeta?.defaultQuestionVi ?? 'Nhập câu hỏi bạn muốn luận giải...'}
            style={{
              width: '100%',
              resize: 'vertical',
              fontSize: '1rem',
              lineHeight: 1.6,
              padding: '0.75rem 0.85rem',
            }}
          />

          {errorMsg && (
            <div role="alert" style={{ color: 'var(--vermilion-ink)', fontSize: '0.9rem', fontWeight: 600 }}>
              {errorMsg}
            </div>
          )}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
            <button
              type="submit"
              className="vm-btn vm-btn-primary"
              disabled={loading}
              style={{ minHeight: '46px', flex: '1 1 220px', justifyContent: 'center' }}
            >
              {loading ? <Loader2 size={17} className="vm-spin" aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}
              <span>{loading ? 'Đang soi cung & đối chiếu lưu niên...' : 'Xem Chuyên Gia Luận (Miễn phí)'}</span>
            </button>
            {activeTopicMeta && (
              <button
                type="button"
                className="vm-btn"
                disabled={loading}
                style={{ minHeight: '46px' }}
                onClick={() => {
                  setQuestionText(activeTopicMeta.defaultQuestionVi);
                  void runAsk(activeTopicMeta.defaultQuestionVi, selectedTopic);
                }}
              >
                <MessageSquareText size={16} aria-hidden="true" />
                <span>Luận nhanh mục {activeTopicMeta.labelVi}</span>
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Brief Real-Time Reading Progress Card */}
      {loading && (
        <section className="vm-parchment-sheet" aria-live="polite">
          <p className="vm-kicker-label">CHUYÊN GIA ĐANG LUẬN</p>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', padding: '0.75rem 0' }}>
            <div
              style={{
                width: '84px',
                height: '84px',
                borderRadius: '999px',
                border: '6px solid var(--vermilion-soft)',
                borderTopColor: 'var(--vermilion-anchor)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '0.75rem',
              }}
            >
              <span style={{ fontFamily: 'var(--font-han, serif)', fontSize: '1.6rem', color: 'var(--astral-gold-ink)' }} lang="zh-Hant">
                {activeTopicMeta?.hanSeal ?? '命'}
              </span>
            </div>
            <strong style={{ fontSize: '1.05rem', color: 'var(--ink-deep)', marginBottom: '0.5rem' }}>
              Đang xét {activeTopicMeta?.focusPalaceName} ({activeTopicMeta?.focusBranchVi})...
            </strong>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', alignItems: 'flex-start', width: '100%', maxWidth: '420px', fontSize: '0.92rem', color: 'var(--ink-secondary)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <CheckCircle2 size={15} color="var(--jade-ink)" aria-hidden="true" />
                <span>Đọc câu hỏi và đối chiếu tuổi hiện tại</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', opacity: progressStep >= 2 ? 1 : 0.45 }}>
                <CheckCircle2 size={15} color={progressStep >= 2 ? 'var(--jade-ink)' : 'var(--ink-muted)'} aria-hidden="true" />
                <span>Soi chính tinh, tam hợp, giáp cung và Tuần/Triệt</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', opacity: progressStep >= 3 ? 1 : 0.45 }}>
                <CheckCircle2 size={15} color={progressStep >= 3 ? 'var(--jade-ink)' : 'var(--ink-muted)'} aria-hidden="true" />
                <span>Quét đại hạn &amp; lưu niên tìm mốc thuận lợi</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Structured Answer Sheet (Matching user's tuvivansu mobile readability screenshots) */}
      {!loading && activeAnswer && (
        <article className="vm-parchment-sheet vm-qa-answer-sheet" aria-live="polite">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
            <p className="vm-kicker-label" style={{ margin: 0 }}>
              CHUYÊN GIA TRẢ LỜI · {activeAnswer.topicLabelVi.toUpperCase()}
            </p>
            <span style={{ fontSize: '0.86rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
              Đã luận xong
            </span>
          </div>

          <div className="vm-qa-question-quote">
            <strong>Câu hỏi:</strong> {activeAnswer.questionEchoVi}
          </div>

          {/* 4 Crisp Natural-Vietnamese Paragraphs */}
          <p className="vm-reading-prose" style={{ fontWeight: 500 }}>
            {activeAnswer.verdictVi}
          </p>
          <p className="vm-reading-prose">{activeAnswer.starAnalysisVi}</p>
          <p className="vm-reading-prose">{activeAnswer.timingAnalysisVi}</p>
          <p className="vm-reading-prose">{activeAnswer.cautionAndAdviceVi}</p>

          {/* Special Finance / Health Notice Box */}
          {activeAnswer.specialNoticeVi && (
            <div className="vm-qa-notice">
              <span className="vm-topic-seal" lang="zh-Hant" style={{ background: 'var(--bg-surface)' }}>
                {activeAnswer.specialNoticeVi.hanSeal}
              </span>
              <div>
                <div style={{ fontWeight: 700, color: 'var(--vermilion-ink)', fontSize: '0.94rem', marginBottom: '0.2rem' }}>
                  {activeAnswer.specialNoticeVi.titleVi}
                </div>
                <div style={{ fontSize: '0.92rem', lineHeight: 1.6, color: 'var(--ink-deep)' }}>
                  {activeAnswer.specialNoticeVi.bodyVi}
                </div>
              </div>
            </div>
          )}

          {/* Layer 2 Evidence & Classical Sources */}
          <CitationAccordion
            label={`Căn cứ sao & nguồn cổ thư (${activeAnswer.evidence.classicalCitations.length} nguồn)`}
            focusPalaces={activeAnswer.evidence.focusPalaces}
            citations={activeAnswer.evidence.classicalCitations}
            onSelectBranch={onInspectPalace}
          />

          {/* Grounded Disclaimer */}
          <p style={{ margin: '1rem 0 0.85rem', fontSize: '0.88rem', lineHeight: 1.65, color: 'var(--ink-muted)' }}>
            {activeAnswer.disclaimerVi}
          </p>

          {/* Footer Reference Code & Print */}
          <div
            style={{
              borderTop: '1px solid var(--border-fine)',
              paddingTop: '0.75rem',
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.5rem',
              fontSize: '0.86rem',
              color: 'var(--ink-muted)',
            }}
          >
            <span>
              Mã bài <strong>{activeAnswer.code}</strong>
            </span>
            <div className="vm-print-hide" style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                className="vm-btn vm-btn-sm"
                style={{ minHeight: '40px' }}
                onClick={() => window.print()}
              >
                <Printer size={14} aria-hidden="true" />
                <span>In bài</span>
              </button>
              <button
                type="button"
                className="vm-btn vm-btn-sm"
                style={{ minHeight: '40px' }}
                onClick={() => {
                  setQuestionText('');
                  const el = document.getElementById('vm-expert-question-input');
                  el?.focus();
                }}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Hỏi câu khác</span>
              </button>
            </div>
          </div>
        </article>
      )}

      {/* Session Q&A History */}
      {history.length > 1 && (
        <section className="vm-expert-card vm-print-hide">
          <div style={{ fontSize: '0.82rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--ink-muted)', marginBottom: '0.5rem' }}>
            Các câu đã hỏi trong phiên ({history.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {history.map((item) => (
              <button
                key={item.code}
                type="button"
                className="vm-score-row"
                style={{
                  borderColor: activeAnswer?.code === item.code ? 'var(--vermilion-anchor)' : 'var(--border-fine)',
                }}
                onClick={() => setActiveAnswer(item)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', width: '100%', fontSize: '0.88rem' }}>
                  <strong style={{ color: 'var(--ink-deep)' }}>{item.topicLabelVi} · {item.questionEchoVi.slice(0, 72)}</strong>
                  <span style={{ color: 'var(--ink-muted)', flexShrink: 0 }}>{item.code}</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
