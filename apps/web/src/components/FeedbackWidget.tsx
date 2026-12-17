import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, MessageSquareHeart, Send, Star, X } from 'lucide-react';
import { cn } from '../lib/cn';
import { useDialogA11y } from '../lib/useDialogA11y';

export type FeedbackCategory = 'chart_mismatch' | 'bug' | 'ux' | 'feature' | 'praise' | 'other';

export interface FeedbackChartContext {
  timeMode?: string;
  activeSilo?: string;
  calendarMode?: string;
  leapMonthPolicy?: string;
}

export interface OpenFeedbackDetail {
  rating?: number;
  category?: FeedbackCategory;
}

const FEEDBACK_EVENT = 'vm:open-feedback';

export function openFeedbackModal(detail?: OpenFeedbackDetail): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<OpenFeedbackDetail>(FEEDBACK_EVENT, { detail: detail ?? {} }));
}

const STAR_LABELS: Record<number, string> = {
  1: 'Chưa đúng lắm',
  2: 'Cần cải thiện',
  3: 'Ổn, có thể tốt hơn',
  4: 'Khá chuẩn & hữu ích',
  5: 'Rất chuẩn & hữu ích!',
};

const CATEGORIES: readonly { id: FeedbackCategory; label: string }[] = [
  { id: 'chart_mismatch', label: 'Sai lá số / giờ sinh' },
  { id: 'bug', label: 'Lỗi kỹ thuật' },
  { id: 'ux', label: 'Giao diện / Dễ dùng' },
  { id: 'feature', label: 'Đề xuất tính năng' },
  { id: 'praise', label: 'Khen ngợi / Khác' },
];

export interface InlineStarRatingBarProps {
  chartContext?: FeedbackChartContext | null;
  className?: string;
}

export function InlineStarRatingBar({ chartContext, className }: InlineStarRatingBarProps) {
  const [hovered, setHovered] = useState(0);
  const [quickSent, setQuickSent] = useState<number | null>(null);

  const handleStarClick = (star: number) => {
    setQuickSent(star);
    openFeedbackModal({
      rating: star,
      category: star <= 2 ? 'chart_mismatch' : star >= 4 ? 'praise' : 'ux',
    });
  };

  return (
    <section
      aria-label="Đánh giá độ khớp lá số và góp ý nhanh"
      data-testid="inline-star-rating-bar"
      className={cn(
        'vm-print-hide print:hidden flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)]/50 px-3 py-2 text-[13px] text-[var(--ink-secondary)]',
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-[var(--ink-deep)]">
          Lá số có khớp với thực tế của bạn không?
        </span>
        <div
          role="group"
          aria-label="Chọn số sao từ 1 đến 5"
          className="inline-flex items-center gap-0.5"
          onMouseLeave={() => setHovered(0)}
        >
          {[1, 2, 3, 4, 5].map((star) => {
            const filled = star <= (hovered || quickSent || 0);
            return (
              <button
                key={star}
                type="button"
                data-testid={`inline-star-${star}`}
                aria-label={`Đánh giá ${star} sao — ${STAR_LABELS[star]}`}
                onMouseEnter={() => setHovered(star)}
                onClick={() => handleStarClick(star)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xs transition-transform hover:scale-110 cursor-pointer"
              >
                <Star
                  size={18}
                  className={cn(
                    'transition-colors',
                    filled
                      ? 'fill-amber-500 text-amber-500'
                      : 'text-[var(--ink-muted)] hover:text-amber-500',
                  )}
                />
              </button>
            );
          })}
        </div>
        {(hovered > 0 || quickSent !== null) && (
          <span className="text-sm font-medium text-[var(--ink-muted)]">
            {STAR_LABELS[hovered || quickSent || 5]}
          </span>
        )}
      </div>

      <button
        type="button"
        data-testid="inline-report-bug-btn"
        onClick={() =>
          openFeedbackModal({
            category: chartContext ? 'chart_mismatch' : 'bug',
          })
        }
        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-transparent bg-transparent px-2 text-[13px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-deep)] cursor-pointer"
      >
        <MessageSquareHeart size={14} aria-hidden="true" />
        <span>Báo lỗi / Góp ý trực tiếp</span>
      </button>
    </section>
  );
}

export interface FeedbackWidgetProps {
  chartContext?: FeedbackChartContext | null;
  /** Override automatic floating trigger suppression when an in-page footer trigger exists. */
  showFloatingButton?: boolean;
}

export function FeedbackWidget({ chartContext, showFloatingButton }: FeedbackWidgetProps) {
  const [open, setOpen] = useState(false);
  const [hasInPageTrigger, setHasInPageTrigger] = useState<boolean>(() => {
    if (showFloatingButton !== undefined) return !showFloatingButton;
    if (typeof document === 'undefined') return false;
    return Boolean(document.querySelector('[data-testid="footer-feedback-link"]'));
  });
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [category, setCategory] = useState<FeedbackCategory>('chart_mismatch');
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [website, setWebsite] = useState('');
  const [includeChartContext, setIncludeChartContext] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const submitAbortRef = useRef<AbortController | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      submitAbortRef.current?.abort();
      submitAbortRef.current = null;
    };
  }, []);

  const handleClose = useCallback(() => {
    submitAbortRef.current?.abort();
    submitAbortRef.current = null;
    setSubmitting(false);
    setOpen(false);
  }, []);

  useDialogA11y(open, handleClose, dialogRef);

  useEffect(() => {
    if (showFloatingButton !== undefined) {
      setHasInPageTrigger(!showFloatingButton);
      return;
    }
    if (typeof document === 'undefined') return;
    const syncInPageTrigger = () => {
      const found = Boolean(document.querySelector('[data-testid="footer-feedback-link"]'));
      setHasInPageTrigger((prev) => (prev === found ? prev : found));
    };
    syncInPageTrigger();
    if (typeof MutationObserver === 'undefined') return;
    const observeRoot = document.getElementById('root') ?? document.body;
    if (!observeRoot) return;
    let debounceTimer: number | null = null;
    const hasElementMutation = (records: MutationRecord[]): boolean => {
      for (const record of records) {
        for (let i = 0; i < record.addedNodes.length; i += 1) {
          if (record.addedNodes[i]?.nodeType === 1) return true;
        }
        for (let i = 0; i < record.removedNodes.length; i += 1) {
          if (record.removedNodes[i]?.nodeType === 1) return true;
        }
      }
      return false;
    };
    const observer = new MutationObserver((records) => {
      if (!hasElementMutation(records)) return;
      if (debounceTimer !== null) {
        window.clearTimeout(debounceTimer);
      }
      debounceTimer = window.setTimeout(() => {
        debounceTimer = null;
        syncInPageTrigger();
      }, 150);
    });
    observer.observe(observeRoot, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      if (debounceTimer !== null) {
        window.clearTimeout(debounceTimer);
        debounceTimer = null;
      }
    };
  }, [showFloatingButton]);

  useEffect(() => {
    const onOpen = (ev: Event) => {
      const detail = (ev as CustomEvent<OpenFeedbackDetail>).detail ?? {};
      if (detail.rating) setRating(detail.rating);
      if (detail.category) setCategory(detail.category);
      setSubmittedRef(null);
      setErrorText(null);
      setIncludeChartContext(false);
      setOpen(true);
    };
    window.addEventListener(FEEDBACK_EVENT, onOpen);
    return () => window.removeEventListener(FEEDBACK_EVENT, onOpen);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText(null);

    if (rating === 0 && message.trim().length < 3) {
      setErrorText('Vui lòng chọn số sao hoặc nhập ngắn gọn góp ý của bạn.');
      return;
    }

    submitAbortRef.current?.abort();
    const controller = new AbortController();
    submitAbortRef.current = controller;
    setSubmitting(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          rating: rating > 0 ? rating : null,
          category,
          message: message.trim(),
          contact: contact.trim() || undefined,
          website,
          includeChartContext: Boolean(chartContext && includeChartContext),
          chartContext: chartContext && includeChartContext ? {
            timeMode: chartContext.timeMode,
            activeSilo: chartContext.activeSilo,
            calendarMode: chartContext.calendarMode,
            leapMonthPolicy: chartContext.leapMonthPolicy,
          } : undefined,
          pagePath: typeof window !== 'undefined' ? window.location.pathname : '/',
          viewport: typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        referenceId?: string;
        message?: string;
      };
      if (!isMountedRef.current || controller.signal.aborted) return;
      if (!res.ok || json.ok === false) {
        setErrorText(json.message || 'Không gửi được phản hồi lúc này, vui lòng thử lại.');
        return;
      }
      setSubmittedRef(json.referenceId ?? 'ok');
      setMessage('');
      setContact('');
      setIncludeChartContext(false);
    } catch (err) {
      if (!isMountedRef.current || controller.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
        return;
      }
      setErrorText('Mất kết nối mạng, vui lòng thử lại sau giây lát.');
    } finally {
      if (submitAbortRef.current === controller) {
        submitAbortRef.current = null;
      }
      if (isMountedRef.current && !controller.signal.aborted) {
        setSubmitting(false);
      }
    }
  };

  const shouldRenderFloatingFab = showFloatingButton ?? !hasInPageTrigger;

  return (
    <>
      {/* Fallback Desktop Floating Trigger — suppressed whenever an in-page footer trigger exists, and always hidden on mobile (<640px) */}
      {shouldRenderFloatingFab && (
        <button
          type="button"
          data-testid="floating-feedback-btn"
          onClick={() => {
            setSubmittedRef(null);
            setErrorText(null);
            setIncludeChartContext(false);
            setOpen(true);
          }}
          className="vm-print-hide print:hidden hidden sm:inline-flex fixed right-4 bottom-5 z-40 min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-[13px] font-medium text-[var(--ink-secondary)] shadow-sm transition-colors hover:border-[var(--astral-gold-border)] hover:text-[var(--ink-deep)] cursor-pointer"
          aria-label="Góp ý"
        >
          <MessageSquareHeart size={15} className="text-[var(--ink-muted)] shrink-0" aria-hidden="true" />
          <span>Góp ý</span>
        </button>
      )}

      {open && (
        <div
          ref={dialogRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-labelledby="vm-feedback-title"
          data-testid="feedback-modal"
          className="vm-print-hide print:hidden fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4 focus:outline-none"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <div className="w-full max-w-[460px] rounded-t-2xl sm:rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 text-[var(--ink-deep)] shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border-fine)] pb-3">
              <div>
                <h2 id="vm-feedback-title" className="m-0 font-display text-lg font-bold text-[var(--ink-deep)]">
                  Đánh giá &amp; Góp ý trực tiếp
                </h2>
                <p className="mt-1 mb-0 text-[13px] text-[var(--ink-secondary)]">
                  Góp ý sẽ được gửi cho nhóm phát triển. Vui lòng bỏ họ tên, ngày giờ và nơi sinh khỏi nội dung.
                </p>
              </div>
              <button
                type="button"
                aria-label="Đóng hộp thoại góp ý"
                onClick={() => setOpen(false)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-deep)] cursor-pointer"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            {submittedRef ? (
              <div data-testid="feedback-success" className="py-6 text-center flex flex-col items-center gap-3">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600/15 text-emerald-700">
                  <Check size={24} aria-hidden="true" />
                </div>
                <div className="text-sm font-bold text-[var(--ink-deep)]">
                  Cảm ơn bạn đã góp ý!
                </div>
                <p className="m-0 text-[13px] text-[var(--ink-secondary)] max-w-[340px] leading-relaxed">
                  Phản hồi mã <code className="mono font-semibold">{submittedRef}</code> đã được ghi nhận.
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--vermilion-anchor)] px-5 text-[13px] font-semibold text-[var(--vermilion-cta-text)] cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3.5">
                {/* 1-5 Star Selector */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-semibold text-[var(--ink-deep)]">
                    Mức độ hài lòng / độ khớp lá số
                  </span>
                  <div
                    role="group"
                    aria-label="Chọn mức đánh giá 1 đến 5 sao"
                    className="flex flex-wrap items-center gap-1.5"
                    onMouseLeave={() => setHoverRating(0)}
                  >
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = star <= (hoverRating || rating);
                      return (
                        <button
                          key={star}
                          type="button"
                          data-testid={`modal-star-${star}`}
                          aria-pressed={rating === star}
                          aria-label={`${star} sao — ${STAR_LABELS[star]}`}
                          onMouseEnter={() => setHoverRating(star)}
                          onClick={() => setRating(star)}
                          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/60 transition-transform hover:scale-105 cursor-pointer"
                        >
                          <Star
                            size={22}
                            className={cn(
                              active ? 'fill-amber-500 text-amber-500' : 'text-[var(--ink-muted)]',
                            )}
                          />
                        </button>
                      );
                    })}
                    {(hoverRating > 0 || rating > 0) && (
                      <span className="ml-1 text-[13px] font-medium text-[var(--ink-secondary)]">
                        {STAR_LABELS[hoverRating || rating]}
                      </span>
                    )}
                  </div>
                </div>

                {/* Category */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-semibold text-[var(--ink-deep)]">Phân loại</span>
                  <div className="flex flex-wrap gap-1.5">
                    {CATEGORIES.map((c) => {
                      const active = category === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setCategory(c.id)}
                          className={cn(
                            'min-h-[44px] rounded-sm border px-2.5 text-[13px] font-medium transition-colors cursor-pointer',
                            active
                              ? 'border-[var(--vermilion-anchor)] bg-[var(--vermilion-anchor)] text-[var(--vermilion-cta-text)]'
                              : 'border-[var(--border-fine)] bg-[var(--bg-recessed)]/60 text-[var(--ink-secondary)] hover:text-[var(--ink-deep)]',
                          )}
                        >
                          {c.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Message */}
                <div className="flex flex-col gap-1">
                  <label htmlFor="vm-feedback-msg" className="text-[13px] font-semibold text-[var(--ink-deep)]">
                    Nội dung góp ý / mô tả lỗi
                  </label>
                  <textarea
                    id="vm-feedback-msg"
                    data-testid="feedback-message-input"
                    rows={3}
                    maxLength={2000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Bạn gặp khó khăn ở bước nào?"
                    className="w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/60 px-3 py-2 text-[13px] text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)] focus:border-[var(--vermilion-anchor)] focus:bg-[var(--bg-elevated)] focus:outline-none"
                  />
                </div>

                {/* Optional Contact */}
                <div className="flex flex-col gap-1">
                  <label htmlFor="vm-feedback-contact" className="text-sm font-medium text-[var(--ink-muted)]">
                    Liên hệ (không bắt buộc — email hoặc @threads để báo lại khi sửa xong)
                  </label>
                  <input
                    id="vm-feedback-contact"
                    type="text"
                    maxLength={120}
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="@threads hoặc email..."
                    className="min-h-[44px] w-full rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/60 px-3 text-[13px] text-[var(--ink-deep)] placeholder:text-[var(--ink-muted)] focus:border-[var(--vermilion-anchor)] focus:bg-[var(--bg-elevated)] focus:outline-none"
                  />
                </div>

                {/* Honeypot */}
                <input
                  type="text"
                  name="website"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />

                {/* Technical Context Checkbox */}
                {chartContext && (
                  <label className="flex items-start gap-2 rounded-sm border border-[var(--border-fine)] bg-[var(--bg-recessed)]/45 p-2.5 text-sm text-[var(--ink-secondary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeChartContext}
                      onChange={(e) => setIncludeChartContext(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0"
                    />
                    <span className="leading-relaxed">
                      Gửi kèm cách tính giờ, trường phái, loại lịch và cách tính tháng nhuận. Không kèm dữ liệu sinh hay mã lá số.
                    </span>
                  </label>
                )}

                {errorText && (
                  <div role="alert" className="rounded-sm bg-[var(--bg-recessed)] px-3 py-2 text-[13px] font-semibold text-[var(--vermilion-ink)]">
                    {errorText}
                  </div>
                )}

                <button
                  type="submit"
                  data-testid="feedback-submit-btn"
                  disabled={submitting}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[var(--vermilion-anchor)] bg-[var(--vermilion-anchor)] px-4 text-[13px] font-semibold text-[var(--vermilion-cta-text)] hover:bg-[var(--vermilion-hover)] disabled:opacity-50 cursor-pointer"
                >
                  <Send size={14} aria-hidden="true" />
                  <span>{submitting ? 'Đang gửi...' : 'Gửi đánh giá & góp ý'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
