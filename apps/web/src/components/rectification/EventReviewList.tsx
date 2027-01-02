import { AlertTriangle, ExternalLink, Trash2 } from 'lucide-react';

export type ReviewLifeEventDomain =
  | 'Career'
  | 'Wealth'
  | 'Marriage'
  | 'Health'
  | 'Family'
  | 'Travel';

export type ReviewEventPolarity = 'Positive' | 'Negative' | 'TurningPoint';

export interface ReviewedEventItem {
  year: number;
  domain: ReviewLifeEventDomain;
  polarity: ReviewEventPolarity;
  weight: number;
  summary_vi: string;
  quote: string;
  implicit?: boolean;
  needsYearConfirm?: boolean;
  causeIndex?: number;
  sourceUrl?: string;
  sourceLabel?: string;
}

const DOMAIN_LABELS: Readonly<Record<ReviewLifeEventDomain, string>> = {
  Career: 'Công danh / Học vấn',
  Wealth: 'Tài chính / Nhà đất',
  Marriage: 'Tình duyên / Hôn nhân',
  Health: 'Sức khỏe',
  Family: 'Gia đạo / Người thân',
  Travel: 'Di chuyển / Chuyển chỗ',
};

const POLARITY_LABELS: Readonly<Record<ReviewEventPolarity, string>> = {
  Positive: 'Thuận lợi',
  Negative: 'Thử thách / Biến cố',
  TurningPoint: 'Bước ngoặt',
};

export interface EventReviewListProps {
  extractor: 'gemini' | 'magpie' | 'offline' | 'wikidata';
  events: ReviewedEventItem[];
  disabled?: boolean;
  onUpdateEvent: (index: number, patch: Partial<ReviewedEventItem>) => void;
  onRemoveEvent: (index: number) => void;
}

export function EventReviewList({
  extractor,
  events,
  disabled,
  onUpdateEvent,
  onRemoveEvent,
}: EventReviewListProps) {
  const extractorBadge =
    extractor === 'gemini'
      ? 'AI Gemini'
      : extractor === 'magpie'
        ? 'AI Local (Magpie)'
        : extractor === 'wikidata'
          ? 'Wikidata'
          : 'Bộ lọc Offline';

  return (
    <div className="grid gap-3" data-testid="event-review-list">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-[var(--ink-deep)]">
          Xác nhận các mốc đã trích xuất ({events.length})
        </h3>
        <span className="vm-rect-clue-chip" data-testid="extractor-mode-badge">
          {extractorBadge}
        </span>
      </div>

      {events.length === 0 ? (
        <p className="text-sm text-[var(--ink-secondary)]">
          Không còn mốc nào. Hãy bổ sung thêm câu có năm hoặc nội dung sự kiện rõ hơn.
        </p>
      ) : (
        <div className="grid gap-2.5">
          {events.map((ev, idx) => (
            <article
              key={`${idx}-${ev.year}-${ev.domain}`}
              className="vm-rect-why-card grid gap-2"
              data-testid={`review-event-${idx}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <p className="m-0 text-xs italic text-[var(--ink-secondary)]">
                    “{ev.quote || ev.summary_vi}”
                  </p>
                  {ev.sourceUrl && (
                    <a
                      href={ev.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-testid={`review-source-${idx}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--astral-gold-ink)] underline"
                    >
                      <span>{ev.sourceLabel ?? 'Nguồn'}</span>
                      <ExternalLink size={11} aria-hidden="true" />
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`Xóa mốc ${idx + 1}`}
                  data-testid={`review-remove-${idx}`}
                  className="vm-btn vm-btn-sm min-h-[36px] min-w-[36px]"
                  onClick={() => onRemoveEvent(idx)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                </button>
              </div>

              {(ev.implicit || ev.needsYearConfirm) && (
                <p
                  className="m-0 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--vermilion-ink)]"
                  data-testid={`review-implicit-warn-${idx}`}
                >
                  <AlertTriangle size={13} aria-hidden="true" />
                  <span>
                    {ev.needsYearConfirm
                      ? 'Năm được tính từ tuổi (cần xác nhận Dương lịch hay tuổi mụ).'
                      : 'Mốc suy diễn từ ngữ cảnh ngầm ý — vui lòng kiểm tra lại.'}
                  </span>
                </p>
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <label className="grid gap-1 text-xs">
                  <span className="text-[var(--ink-secondary)]">Năm</span>
                  <input
                    type="number"
                    min={1900}
                    max={2100}
                    disabled={disabled}
                    value={ev.year}
                    data-testid={`review-year-${idx}`}
                    className="vm-input min-h-[38px]"
                    onChange={(e) => {
                      const nextYear = Number(e.target.value);
                      if (Number.isInteger(nextYear)) {
                        onUpdateEvent(idx, { year: nextYear, needsYearConfirm: false });
                      }
                    }}
                  />
                </label>

                <label className="grid gap-1 text-xs">
                  <span className="text-[var(--ink-secondary)]">Lĩnh vực</span>
                  <select
                    disabled={disabled}
                    value={ev.domain}
                    data-testid={`review-domain-${idx}`}
                    className="vm-select min-h-[38px]"
                    onChange={(e) =>
                      onUpdateEvent(idx, { domain: e.target.value as ReviewLifeEventDomain })
                    }
                  >
                    {(Object.keys(DOMAIN_LABELS) as ReviewLifeEventDomain[]).map((d) => (
                      <option key={d} value={d}>
                        {DOMAIN_LABELS[d]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="grid gap-1 text-xs">
                  <span className="text-[var(--ink-secondary)]">Tính chất</span>
                  <select
                    disabled={disabled}
                    value={ev.polarity}
                    data-testid={`review-polarity-${idx}`}
                    className="vm-select min-h-[38px]"
                    onChange={(e) =>
                      onUpdateEvent(idx, { polarity: e.target.value as ReviewEventPolarity })
                    }
                  >
                    {(Object.keys(POLARITY_LABELS) as ReviewEventPolarity[]).map((p) => (
                      <option key={p} value={p}>
                        {POLARITY_LABELS[p]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
