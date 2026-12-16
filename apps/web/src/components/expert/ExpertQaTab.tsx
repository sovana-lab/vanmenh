import { Component, useContext, useState, type ReactNode } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Loader2,
  MessageSquare,
  Printer,
  RotateCcw,
  Send,
} from 'lucide-react';
import {
  askExpertQuestion,
  toBirthInputPayload,
  type RectificationAnswerInput,
} from '../../lib/apiClient';
import { cn } from '../../lib/cn';
import type { ReadingModeId } from '../../lib/readingPrefs';
import type { BirthProfileState } from '../../lib/urlState';
import type {
  WebExpertQaAnswer,
  WebExpertQaTopicId,
  WebExpertReportViewModel,
  WebFullBundle,
} from '../../types/viewModels';
import { GlossaryText } from '../ui/GlossaryText';
import { AiExternalQuestionContext, AiThaySoCard } from './AiThaySoCard';
import { CitationAccordion } from './CitationAccordion';

export interface ExpertQaTabProps {
  profile: BirthProfileState;
  bundle?: WebFullBundle;
  report: WebExpertReportViewModel;
  readingMode?: ReadingModeId;
  rectAnswers?: readonly RectificationAnswerInput[];
  rectStatus?: 'IN_PROGRESS' | 'LOCKED' | 'INVARIANT_INTERSECTION' | 'HOSPITAL_VERIFIED' | null;
  onInspectPalace: (branchIndex: number) => void;
}

const AI_OFFLINE_FRIENDLY_NOTE =
  'AI mở rộng cần kết nối máy chủ AI; phần trả lời theo lá số phía trên luôn hoạt động ngay lập tức.';

/**
 * Normalizes topic hints and palace citations so orphan leading separators (`|`, `·`)
 * never render and palace references (`Cung Quan Lộc`, etc.) are cleanly capitalized.
 */
export function formatExpertPalaceCopy(raw: string): string {
  const segments = raw
    .split(/[|·•]/)
    .map((segment) => segment.trim())
    .filter(Boolean);
  if (segments.length === 0) return '';
  const joined = segments.join(' · ');
  const normalizedPalaces = joined.replace(
    /(^|(?:·|:)\s*)cung(?=\s+\S)/gu,
    '$1Cung',
  );
  return normalizedPalaces.charAt(0).toUpperCase() + normalizedPalaces.slice(1);
}

class AiCardErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): { hasError: boolean } {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <p
          role="status"
          data-testid="expert-qa-ai-fallback"
          className="m-0 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3.5 py-3 text-sm leading-relaxed text-[var(--ink-secondary)]"
        >
          {AI_OFFLINE_FRIENDLY_NOTE}
        </p>
      );
    }
    return this.props.children;
  }
}

export function ExpertQaTab({
  profile,
  bundle,
  report,
  readingMode = 'plain',
  rectAnswers = [],
  rectStatus = null,
  onInspectPalace,
}: ExpertQaTabProps) {
  const draft = useContext(AiExternalQuestionContext);
  const [showAi, setShowAi] = useState(Boolean(draft?.text.trim()));
  const isPlain = readingMode === 'plain';
  const { topics, suggestedQuestions } = report.qaPresets;
  const [selectedTopic, setSelectedTopic] = useState<WebExpertQaTopicId>('cong-danh');
  const [questionText, setQuestionText] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [progressStep, setProgressStep] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeAnswer, setActiveAnswer] = useState<WebExpertQaAnswer | null>(null);
  const [history, setHistory] = useState<WebExpertQaAnswer[]>([]);

  const activeTopicMeta = topics.find((t) => t.id === selectedTopic) ?? topics[0];
  const formattedTopicHint = activeTopicMeta ? formatExpertPalaceCopy(activeTopicMeta.hintVi) : '';
  const loadingFocusLabel = [
    activeTopicMeta?.focusPalaceName
      ? formatExpertPalaceCopy(activeTopicMeta.focusPalaceName)
      : '',
    activeTopicMeta?.focusBranchVi?.trim() ? `(${activeTopicMeta.focusBranchVi.trim()})` : '',
  ]
    .filter(Boolean)
    .join(' ');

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
        rectAnswers: [...rectAnswers],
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
    // ponytail: always pass selectedTopic so generic prompts stay grounded in the user's selected chip
    void runAsk(query, selectedTopic);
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
    <div className="mx-auto flex w-full min-w-0 max-w-[880px] flex-col gap-5">
      {/* Flat Editorial Ask Section */}
      <section
        className="vm-qa-form-card min-w-0 border-b border-[var(--border-fine)] pb-6"
        aria-labelledby="expert-qa-heading"
      >
        <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="expert-qa-heading" className="m-0 text-lg font-bold tracking-tight text-[var(--ink-deep)]">
            Hỏi Theo Lá Số
          </h2>
        </div>

        <p className="mb-4 mt-1 text-[14.5px] leading-relaxed text-[var(--ink-secondary)]">
          Chọn chủ đề rồi nhập câu hỏi của bạn.
        </p>

        {/* Clean 7 Topic Pills (No Han seals) */}
        <div className="flex flex-wrap gap-2" role="group" aria-label="Chọn chủ đề hỏi chuyên gia">
          {topics.map((topic) => {
            const isSelected = selectedTopic === topic.id;
            return (
              <button
                key={topic.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handlePickTopic(topic.id)}
                className={cn(
                  'inline-flex min-h-[44px] items-center rounded-lg border px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer',
                  isSelected
                    ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)] text-[var(--vermilion-ink)]'
                    : 'border-[var(--border-fine)] bg-[var(--bg-surface)] text-[var(--ink-deep)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)]',
                )}
              >
                <span>{topic.labelVi}</span>
              </button>
            );
          })}
        </div>

        {/* Compact Inline Chart-Aware Hint */}
        {formattedTopicHint && (
          <p
            data-testid="expert-qa-topic-hint"
            className="mt-3.5 mb-0 flex items-start gap-2 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)]/60 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-[var(--ink-secondary)]"
          >
            <BookOpen size={14} className="mt-1 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
            <span className="min-w-0 break-words">{formattedTopicHint}</span>
          </p>
        )}

        {/* Personalized Suggested Questions */}
        {suggestedQuestions.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Gợi ý theo lá số của bạn
            </div>
            <div className="flex flex-wrap gap-2">
              {suggestedQuestions.map((sq, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={loading}
                  onClick={() => handlePickSuggested(sq.topicId, sq.questionVi)}
                  className="inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3.5 py-2 text-left text-[13.5px] font-medium text-[var(--ink-deep)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)] disabled:opacity-50 cursor-pointer"
                >
                  <ArrowUpRight size={14} className="shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                  <span className="min-w-0 break-words">{formatExpertPalaceCopy(sq.labelVi)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Free-Text Question Input & Single Primary Submit */}
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
          <label htmlFor="vm-expert-question-input" className="text-sm font-semibold text-[var(--ink-deep)]">
            Câu hỏi của bạn
          </label>
          <textarea
            id="vm-expert-question-input"
            rows={3}
            maxLength={600}
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            placeholder="Nhập câu hỏi bạn muốn xem theo lá số..."
            className="w-full min-h-[88px] resize-y rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-base leading-relaxed text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)] focus:border-[var(--ink-deep)] focus:outline-none"
          />

          {errorMsg && (
            <div role="alert" className="text-sm font-semibold text-[var(--vermilion-ink)]">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--vermilion-anchor)] px-4 py-2.5 text-sm font-semibold text-[var(--vermilion-cta-text)] transition-colors hover:bg-[var(--vermilion-hover)] disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <Loader2 size={17} className="animate-spin" aria-hidden="true" />
            ) : (
              <Send size={16} aria-hidden="true" />
            )}
            <span>
              {loading ? 'Đang soi cung & đối chiếu lưu niên...' : 'Xem luận giải'}
            </span>
          </button>
        </form>
      </section>

      {bundle && report.mode === 'FULL' && (
        <details
          open={showAi}
          onToggle={(event) => setShowAi(event.currentTarget.open)}
          className="vm-print-hide rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] px-4 py-1"
        >
          <summary className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 py-2.5 text-sm font-semibold text-[var(--ink-deep)]">
            <span className="inline-flex items-center gap-2">
              <MessageSquare size={15} className="shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
              <span>Mở rộng cùng AI Thầy Số</span>
            </span>
            <span className="text-xs font-normal text-[var(--ink-secondary)]">Tùy chọn</span>
          </summary>
          {showAi && (
            <div className="space-y-3 pb-4 pt-1">
              <p
                role="note"
                data-testid="expert-qa-ai-status-note"
                className="m-0 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]"
              >
                {AI_OFFLINE_FRIENDLY_NOTE}
              </p>
              <AiCardErrorBoundary key={bundle.chartSha256}>
                <AiThaySoCard key={bundle.chartSha256} bundle={bundle} report={report} readingMode={readingMode} />
              </AiCardErrorBoundary>
            </div>
          )}
        </details>
      )}
      {/* Brief Real-Time Reading Progress Card */}
      {loading && (
        <section
          className="rounded-xl bg-[var(--bg-recessed)] p-5"
          aria-live="polite"
        >
          <div className="flex flex-col items-center text-center">
            <Loader2 size={28} className="mb-3 animate-spin text-[var(--ink-deep)]" aria-hidden="true" />
            <strong className="mb-3 text-base text-[var(--ink-deep)]">
              Đang xét {loadingFocusLabel || 'lá số'}...
            </strong>
            <div className="flex w-full max-w-[420px] flex-col gap-2 text-left text-sm text-[var(--ink-secondary)]">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={15} className="shrink-0 text-[var(--jade-ink)]" aria-hidden="true" />
                <span>Đọc câu hỏi và đối chiếu tuổi hiện tại</span>
              </div>
              <div className={cn('flex items-center gap-2', progressStep < 2 && 'opacity-45')}>
                <CheckCircle2
                  size={15}
                  className={cn('shrink-0', progressStep >= 2 ? 'text-[var(--jade-ink)]' : 'text-[var(--ink-muted)]')}
                  aria-hidden="true"
                />
                <span>Soi chính tinh, tam hợp, giáp cung và Tuần/Triệt</span>
              </div>
              <div className={cn('flex items-center gap-2', progressStep < 3 && 'opacity-45')}>
                <CheckCircle2
                  size={15}
                  className={cn('shrink-0', progressStep >= 3 ? 'text-[var(--jade-ink)]' : 'text-[var(--ink-muted)]')}
                  aria-hidden="true"
                />
                <span>Quét đại hạn &amp; lưu niên tìm mốc thuận lợi</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Structured Answer Sheet */}
      {!loading && activeAnswer && (
        <article
          className="vm-qa-answer-sheet border-b border-[var(--border-fine)] pb-6"
          aria-live="polite"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="m-0 text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              {['CHUYÊN GIA TRẢ LỜI', activeAnswer.topicLabelVi.trim().toUpperCase()]
                .filter(Boolean)
                .join(' · ')}
            </p>
            <span className="text-xs font-semibold text-[var(--jade-ink)]">Đã luận xong</span>
          </div>

          <div className="my-4 border-l-2 border-[var(--vermilion-anchor)] pl-3.5 text-[15px] leading-relaxed text-[var(--ink-deep)]">
            <strong>Câu hỏi:</strong> {activeAnswer.questionEchoVi}
          </div>

          <div className="space-y-3.5 text-[15.5px] leading-[1.78] text-[var(--ink-deep)] max-w-[65ch]">
            <p className="m-0 font-medium">
              <GlossaryText text={activeAnswer.verdictVi} enabled={isPlain} />
            </p>
            <p className="m-0">
              <GlossaryText text={activeAnswer.starAnalysisVi} enabled={isPlain} />
            </p>
            <p className="m-0">
              <GlossaryText text={activeAnswer.timingAnalysisVi} enabled={isPlain} />
            </p>
            <p className="m-0">
              <GlossaryText text={activeAnswer.cautionAndAdviceVi} enabled={isPlain} />
            </p>
          </div>

          {activeAnswer.specialNoticeVi && (
            <div className="mt-4 rounded-xl bg-[var(--bg-recessed)] p-4">
              <div className="mb-1 text-sm font-bold text-[var(--vermilion-ink)]">
                {activeAnswer.specialNoticeVi.titleVi}
              </div>
              <div className="text-sm leading-relaxed text-[var(--ink-deep)]">
                <GlossaryText text={activeAnswer.specialNoticeVi.bodyVi} enabled={isPlain} />
              </div>
            </div>
          )}

          {activeAnswer.evidence.focusPalaces.some((fp) => fp.branchIndex >= 0) && (
            <div
              className="vm-print-hide mt-4 flex flex-wrap items-center gap-2"
              role="group"
              aria-label="Mở nhanh cung trọng tâm"
            >
              {activeAnswer.evidence.focusPalaces
                .filter((fp) => fp.branchIndex >= 0)
                .map((fp) => (
                  <button
                    key={`jump-${fp.palaceName}-${fp.branchIndex}-${fp.relationVi}`}
                    type="button"
                    data-testid={`qa-inspect-palace-${fp.branchIndex}`}
                    onClick={() => onInspectPalace(fp.branchIndex)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--ink-deep)] transition-colors hover:bg-[var(--bg-recessed)] cursor-pointer"
                  >
                    <Compass size={14} aria-hidden="true" />
                    <span>
                      Soi Cung {fp.palaceName.trim()}
                      {fp.branchVi?.trim() ? ` (${fp.branchVi.trim()})` : ''}
                    </span>
                  </button>
                ))}
            </div>
          )}

          <CitationAccordion
            label={`Căn cứ sao & nguồn cổ thư (${activeAnswer.evidence.classicalCitations.length} nguồn)`}
            focusPalaces={activeAnswer.evidence.focusPalaces}
            citations={activeAnswer.evidence.classicalCitations}
            onSelectBranch={onInspectPalace}
          />

          <p className="mb-3.5 mt-4 text-[13.5px] leading-relaxed text-[var(--ink-muted)]">
            {activeAnswer.disclaimerVi}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-fine)] pt-3 text-xs text-[var(--ink-muted)]">
            <span>
              Mã bài <strong className="font-code text-[var(--ink-secondary)]">{activeAnswer.code}</strong>
            </span>
            <div className="vm-print-hide flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
              >
                <Printer size={14} aria-hidden="true" />
                <span>In bài</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuestionText('');
                  const el = document.getElementById('vm-expert-question-input');
                  el?.focus();
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--ink-deep)] hover:border-[var(--border-strong)] cursor-pointer"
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
        <section className="vm-print-hide pt-2">
          <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Các câu đã hỏi trong phiên ({history.length})
          </div>
          <div className="flex flex-col gap-2">
            {history.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => setActiveAnswer(item)}
                className={cn(
                  'flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors cursor-pointer',
                  activeAnswer?.code === item.code
                    ? 'border-[var(--vermilion-border)] bg-[var(--vermilion-soft)]'
                    : 'border-[var(--border-fine)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]',
                )}
              >
                <strong className="truncate text-[var(--ink-deep)]">
                  {[item.topicLabelVi.trim(), item.questionEchoVi.trim().slice(0, 72)]
                    .filter(Boolean)
                    .join(' · ')}
                </strong>
                <span className="shrink-0 font-code text-xs text-[var(--ink-muted)]">{item.code}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
