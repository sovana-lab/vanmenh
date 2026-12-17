import { createElement, useState } from 'react';
import { MessageSquareHeart, Star } from 'lucide-react';
import { cn } from '../lib/cn';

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

export interface InlineStarRatingBarProps {
  chartContext?: FeedbackChartContext | null;
  className?: string;
}

export const FEEDBACK_EVENT = 'vm:open-feedback';

export const FEEDBACK_STAR_LABELS: Record<number, string> = {
  1: 'Chưa đúng lắm',
  2: 'Cần cải thiện',
  3: 'Ổn, có thể tốt hơn',
  4: 'Khá chuẩn & hữu ích',
  5: 'Rất chuẩn & hữu ích!',
};

let activeFeedbackListeners = 0;
let pendingFeedbackDetail: OpenFeedbackDetail | null = null;
let activeFooterFeedbackTriggers = 0;
const footerFeedbackListeners = new Set<() => void>();

function notifyFooterFeedbackListeners(): void {
  for (const listener of [...footerFeedbackListeners]) {
    listener();
  }
}

export function registerFooterFeedbackTrigger(): () => void {
  activeFooterFeedbackTriggers += 1;
  if (activeFooterFeedbackTriggers === 1) {
    notifyFooterFeedbackListeners();
  }
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    activeFooterFeedbackTriggers = Math.max(0, activeFooterFeedbackTriggers - 1);
    if (activeFooterFeedbackTriggers === 0) {
      notifyFooterFeedbackListeners();
    }
  };
}

export function hasFooterFeedbackTrigger(): boolean {
  return activeFooterFeedbackTriggers > 0;
}

export function subscribeFooterFeedbackTrigger(listener: () => void): () => void {
  footerFeedbackListeners.add(listener);
  return () => {
    footerFeedbackListeners.delete(listener);
  };
}

export function registerFeedbackListener(): () => void {
  activeFeedbackListeners += 1;
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    activeFeedbackListeners = Math.max(0, activeFeedbackListeners - 1);
  };
}

export function hasPendingFeedbackDetail(): boolean {
  return pendingFeedbackDetail !== null;
}

export function consumePendingFeedbackDetail(): OpenFeedbackDetail | null {
  const pending = pendingFeedbackDetail;
  pendingFeedbackDetail = null;
  return pending;
}

export function clearPendingFeedbackDetail(): void {
  pendingFeedbackDetail = null;
}

export function openFeedbackModal(detail?: OpenFeedbackDetail): void {
  if (typeof window === 'undefined') return;
  const payload: OpenFeedbackDetail = detail ? { ...detail } : {};
  if (activeFeedbackListeners === 0) {
    pendingFeedbackDetail = payload;
  }
  window.dispatchEvent(new CustomEvent<OpenFeedbackDetail>(FEEDBACK_EVENT, { detail: payload }));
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

  return createElement(
    'section',
    {
      'aria-label': 'Đánh giá độ khớp lá số và góp ý nhanh',
      'data-testid': 'inline-star-rating-bar',
      className: cn(
        'vm-print-hide print:hidden flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-fine)] bg-[var(--bg-recessed)]/50 px-3 py-2 text-[13px] text-[var(--ink-secondary)]',
        className,
      ),
    },
    createElement(
      'div',
      { className: 'flex flex-wrap items-center gap-2' },
      createElement(
        'span',
        { className: 'font-medium text-[var(--ink-deep)]' },
        'Lá số có khớp với thực tế của bạn không?',
      ),
      createElement(
        'div',
        {
          role: 'group',
          'aria-label': 'Chọn số sao từ 1 đến 5',
          className: 'inline-flex items-center gap-0.5',
          onMouseLeave: () => setHovered(0),
        },
        [1, 2, 3, 4, 5].map((star) => {
          const filled = star <= (hovered || quickSent || 0);
          return createElement(
            'button',
            {
              key: star,
              type: 'button',
              'data-testid': `inline-star-${star}`,
              'aria-label': `Đánh giá ${star} sao — ${FEEDBACK_STAR_LABELS[star]}`,
              onMouseEnter: () => setHovered(star),
              onClick: () => handleStarClick(star),
              className:
                'inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xs transition-transform hover:scale-110 cursor-pointer',
            },
            createElement(Star, {
              size: 18,
              className: cn(
                'transition-colors',
                filled
                  ? 'fill-amber-500 text-amber-500'
                  : 'text-[var(--ink-muted)] hover:text-amber-500',
              ),
            }),
          );
        }),
      ),
      hovered > 0 || quickSent !== null
        ? createElement(
            'span',
            { className: 'text-sm font-medium text-[var(--ink-muted)]' },
            FEEDBACK_STAR_LABELS[hovered || quickSent || 5],
          )
        : null,
    ),
    createElement(
      'button',
      {
        type: 'button',
        'data-testid': 'inline-report-bug-btn',
        onClick: () =>
          openFeedbackModal({
            category: chartContext ? 'chart_mismatch' : 'bug',
          }),
        className:
          'inline-flex min-h-[44px] items-center gap-1.5 rounded-sm border border-transparent bg-transparent px-2 text-[13px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--ink-deep)] cursor-pointer',
      },
      createElement(MessageSquareHeart, { size: 14, 'aria-hidden': 'true' }),
      createElement('span', null, 'Báo lỗi / Góp ý trực tiếp'),
    ),
  );
}
