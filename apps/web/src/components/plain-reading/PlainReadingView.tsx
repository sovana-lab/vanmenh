import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CalendarCheck,
  ChevronDown,
  ChevronUp,
  Compass,
  Grid2X2,
  Heart,
  HeartHandshake,
  HeartPulse,
  Layers,
  MessageSquareText,
  Share2,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import type { BirthProfileState } from '../../lib/urlState';
import type { WebFullBundle } from '../../types/viewModels';
import { InlineStarRatingBar, type FeedbackChartContext } from '../FeedbackWidget';
import { LifeCardSheet } from './LifeCardSheet';
import {
  buildPlainReadingModel,
  type PlainCardTone,
  type PlainLifeCardId,
} from './plainVietnameseTranslator';

export interface PlainReadingViewProps {
  profile: BirthProfileState;
  bundle: WebFullBundle;
  isInvariantBundle: boolean;
  feedbackChartContext: FeedbackChartContext | null;
  onOpenBoard: (branchIndex?: number) => void;
  onOpenQa: () => void;
  onOpenHandbook: () => void;
  onOpenBaziLiuyao: () => void;
  onOpenHopBan: () => void;
  onOpenTrachNhat: () => void;
  onOpenRectification: () => void;
  onOpenShare: () => void;
}

const CARD_ICONS: Record<PlainLifeCardId, typeof Briefcase> = {
  'su-nghiep': Briefcase,
  'tien-bac': Wallet,
  'tinh-cam': Heart,
  'suc-khoe': HeartPulse,
};

function toneChipStyle(tone: PlainCardTone): string {
  if (tone === 'good') {
    return 'border-[var(--jade-border)] bg-[var(--jade-soft)] text-[var(--jade-ink)]';
  }
  if (tone === 'mindful') {
    return 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]';
  }
  return 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]';
}

export function PlainReadingView({
  profile,
  bundle,
  isInvariantBundle,
  feedbackChartContext,
  onOpenBoard,
  onOpenQa,
  onOpenHandbook,
  onOpenBaziLiuyao,
  onOpenHopBan,
  onOpenTrachNhat,
  onOpenRectification,
  onOpenShare,
}: PlainReadingViewProps) {
  const [selectedCardId, setSelectedCardId] = useState<PlainLifeCardId | null>(null);
  const [showBasis, setShowBasis] = useState(false);

  const model = useMemo(
    () => (isInvariantBundle ? null : buildPlainReadingModel(bundle, profile)),
    [bundle, profile, isInvariantBundle],
  );
  const selectedCard = useMemo(
    () => (selectedCardId && model ? model.lifeCards.find((c) => c.id === selectedCardId) ?? null : null),
    [model, selectedCardId],
  );

  if (isInvariantBundle || !model) {
    return (
      <div
        data-testid="plain-reading-view"
        className="mx-auto w-full max-w-[760px] px-4 sm:px-6 py-8 sm:py-12"
      >
        <section className="rounded-2xl border border-[var(--astral-gold-border)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-[var(--shadow-card)] space-y-5">
          <p className="m-0 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--astral-gold-ink)]">
            Cần xác nhận giờ sinh
          </p>
          <h1 className="m-0 font-display text-[1.65rem] sm:text-[2rem] font-bold leading-[1.24] tracking-[-0.015em] text-[var(--ink-deep)]">
            Để đọc đúng lá số, chúng ta cần tìm lại khung giờ sinh gần nhất
          </h1>
          <p className="m-0 text-[17px] leading-[1.78] text-[var(--ink-secondary)] max-w-[62ch]">
            Mỗi khung 2 tiếng tạo nên một bản đồ khác hẳn nhau, nên Vận Mệnh không đoán bừa khi bạn chưa chắc giờ sinh. Chỉ mất khoảng 2 phút trả lời vài câu hỏi ngắn về thói quen và cột mốc đã qua.
          </p>
          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onOpenRectification}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[var(--vermilion-anchor)] px-5 py-2.5 text-sm font-semibold text-[var(--vermilion-cta-text)] transition-opacity hover:opacity-95 cursor-pointer"
            >
              <Compass size={17} aria-hidden="true" />
              <span>Bắt đầu tìm giờ sinh</span>
            </button>
            <button
              type="button"
              onClick={onOpenBaziLiuyao}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-semibold text-[var(--ink-deep)] hover:bg-[var(--bg-recessed)] cursor-pointer"
            >
              <Layers size={16} aria-hidden="true" />
              <span>Xem Bát Tự theo ngày sinh</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <article
      data-testid="plain-reading-view"
      aria-label="Chế độ Đọc Dễ Hiểu"
      className="mx-auto w-full max-w-[760px] px-4 sm:px-6 pt-6 pb-10 sm:py-10 space-y-8 sm:space-y-10"
    >
      {/* BLOCK 1 — HERO KẾT LUẬN (1 câu chốt bản chất) */}
      <header
        data-testid="plain-hero-verdict"
        className="space-y-4 border-b border-[var(--border-fine)] pb-8"
      >
        <div className="flex flex-wrap items-center gap-2 text-[13px] font-medium text-[var(--ink-muted)]">
          <span className="text-[var(--astral-gold-ink)] font-semibold">{model.profileLabelVi}</span>
          <span aria-hidden="true">·</span>
          <span>{model.contextMetaVi}</span>
        </div>

        <h1 className="m-0 font-display text-[1.6rem] sm:text-[2.05rem] font-bold leading-[1.28] tracking-[-0.015em] text-[var(--ink-deep)]">
          {model.heroVerdictVi}
        </h1>

        <p className="m-0 text-[17px] sm:text-[18px] leading-[1.78] text-[var(--ink-secondary)] max-w-[62ch]">
          {model.heroSubtitleVi}
        </p>
      </header>

      {/* BLOCK 2 — 3 ĐIỂM CỐT LÕI + 1 VIỆC CẦN TẬP TRUNG NHẤT */}
      <section aria-labelledby="plain-core-heading" className="space-y-6">
        <div className="space-y-4">
          <h2
            id="plain-core-heading"
            className="m-0 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]"
          >
            3 điểm cốt lõi về bạn
          </h2>

          <ol className="m-0 list-none space-y-3.5 p-0">
            {model.keyTakeawaysVi.map((point, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3.5 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] px-4 py-4 sm:px-5"
              >
                <span
                  aria-hidden="true"
                  className="mono mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-xs font-semibold text-[var(--astral-gold-ink)]"
                >
                  {idx + 1}
                </span>
                <p className="m-0 text-[1.03rem] sm:text-[1.06rem] leading-[var(--vm-reading-leading,1.75)] text-[var(--ink-deep)] max-w-[62ch]">
                  {point}
                </p>
              </li>
            ))}
          </ol>
        </div>

        {/* 1 Primary Focus Card */}
        <div
          data-testid="plain-primary-focus"
          className="vm-imperial-card rounded-2xl border border-[var(--vermilion-border)] bg-[var(--bg-surface)] p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-2.5"
        >
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[var(--vermilion-ink)]">
            <Sparkles size={14} aria-hidden="true" />
            <span>{model.primaryFocus.kickerVi}</span>
          </div>
          <h3 className="m-0 font-display text-[1.25rem] sm:text-[1.4rem] font-bold leading-[1.35] text-[var(--ink-deep)]">
            {model.primaryFocus.titleVi}
          </h3>
          <p className="m-0 text-[1.03rem] sm:text-[1.06rem] leading-[var(--vm-reading-leading,1.78)] text-[var(--ink-secondary)] max-w-[62ch]">
            {model.primaryFocus.bodyVi}
          </p>
          <p className="m-0 pt-1 text-[0.9rem] leading-relaxed text-[var(--astral-gold-ink)]">
            {model.primaryFocus.timingHintVi}
          </p>
        </div>
      </section>

      {/* BLOCK 3 — 4 THẺ ĐỜI SỐNG (2×2 PC / 1 cột Mobile, bấm mới mở Sheet đọc sâu) */}
      <section aria-labelledby="plain-life-cards-heading" className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2
            id="plain-life-cards-heading"
            className="m-0 text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]"
          >
            4 mảng đời sống
          </h2>
          <span className="text-xs text-[var(--ink-muted)]">Chạm vào thẻ để đọc chi tiết</span>
        </div>

        <div
          data-testid="plain-life-cards-grid"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          {model.lifeCards.map((card) => {
            const Icon = CARD_ICONS[card.id];
            return (
              <button
                key={card.id}
                type="button"
                data-testid={`plain-life-card-${card.id}`}
                onClick={() => setSelectedCardId(card.id)}
                className="group flex min-h-[144px] w-full flex-col justify-between gap-4 rounded-2xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-5 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--vermilion-anchor)] cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2.5">
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--astral-gold-ink)]">
                        <Icon size={17} aria-hidden="true" />
                      </span>
                      <span className="font-display text-[1.15rem] font-bold text-[var(--ink-deep)]">
                        {card.titleVi}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'inline-flex shrink-0 items-center rounded-full border px-2.5 py-0.5 text-[12px] font-medium',
                        toneChipStyle(card.tone),
                      )}
                    >
                      {card.toneLabelVi}
                    </span>
                  </div>

                  <p className="m-0 text-[0.97rem] leading-[var(--vm-reading-leading,1.68)] text-[var(--ink-secondary)]">
                    {card.oneLineSummaryVi}
                  </p>
                </div>

                <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--astral-gold-ink)] group-hover:text-[var(--vermilion-ink)]">
                  <span>Đọc kỹ hơn</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* BLOCK 4 — CƠ SỞ TỬ VI (ẨN MẶC ĐỊNH) & KHÁM PHÁ SÂU HƠN */}
      <section aria-label="Cơ sở học thuật và công cụ mở rộng" className="space-y-6 pt-2">
        <div className="rounded-2xl border border-[var(--border-fine)] bg-[var(--bg-surface)]/70 p-4 sm:p-5">
          <button
            type="button"
            data-testid="plain-scholarly-disclosure"
            aria-expanded={showBasis}
            onClick={() => setShowBasis((v) => !v)}
            className="flex min-h-[44px] w-full items-center justify-between gap-3 text-left text-[15px] font-semibold text-[var(--ink-deep)] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5">
              <BookOpen size={16} aria-hidden="true" className="shrink-0 text-[var(--astral-gold-ink)]" />
              <span>Xem cơ sở Tử Vi</span>
            </span>
            {showBasis ? <ChevronUp size={17} aria-hidden="true" /> : <ChevronDown size={17} aria-hidden="true" />}
          </button>

          {showBasis && (
            <div
              data-testid="plain-scholarly-content"
              className="mt-4 space-y-3 border-t border-[var(--border-fine)] pt-4 text-[14.5px] leading-relaxed text-[var(--ink-secondary)]"
            >
              <p className="m-0">
                <span className="text-[var(--ink-muted)]">Hệ phái: </span>
                <span className="font-medium text-[var(--ink-deep)]">
                  {model.overallScholarlyBasis.siloLabelVi}
                </span>
              </p>
              <p className="m-0">
                <span className="text-[var(--ink-muted)]">Cục – Mệnh: </span>
                <span className="text-[var(--ink-deep)]">{model.overallScholarlyBasis.cucMenhRawVi}</span>
              </p>
              <p className="m-0">
                <span className="text-[var(--ink-muted)]">Bản mệnh: </span>
                <span className="text-[var(--ink-deep)]">{model.overallScholarlyBasis.menhPalaceRawVi}</span>
              </p>
              <p className="m-0">
                <span className="text-[var(--ink-muted)]">Vận trình: </span>
                <span className="text-[var(--ink-deep)]">
                  {model.overallScholarlyBasis.daiHanRawVi} · {model.overallScholarlyBasis.luuNienRawVi}
                </span>
              </p>
              {model.overallScholarlyBasis.rawHeadlineVi && (
                <p className="m-0 text-[13.5px] text-[var(--ink-muted)]">
                  {model.overallScholarlyBasis.rawHeadlineVi}
                </p>
              )}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onOpenBoard()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-semibold text-[var(--ink-deep)] hover:border-[var(--vermilion-border)] hover:text-[var(--vermilion-ink)] cursor-pointer"
                >
                  <Grid2X2 size={15} aria-hidden="true" />
                  <span>Mở Toàn bàn 12 cung</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Calm Secondary Discovery Strip */}
        <div className="space-y-3 border-t border-[var(--border-fine)] pt-6">
          <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink-muted)]">
            Khám phá sâu hơn
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onOpenQa}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3.5 py-2 text-[14px] font-medium text-[var(--ink-deep)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)] cursor-pointer"
            >
              <MessageSquareText size={15} aria-hidden="true" className="text-[var(--astral-gold-ink)]" />
              <span>Hỏi Chuyên Gia</span>
            </button>
            <button
              type="button"
              onClick={onOpenHandbook}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3.5 py-2 text-[14px] font-medium text-[var(--ink-deep)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)] cursor-pointer"
            >
              <BookOpen size={15} aria-hidden="true" className="text-[var(--astral-gold-ink)]" />
              <span>Đọc 6 Chương Sâu</span>
            </button>
            <button
              type="button"
              onClick={onOpenBaziLiuyao}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3.5 py-2 text-[14px] font-medium text-[var(--ink-deep)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)] cursor-pointer"
            >
              <Layers size={15} aria-hidden="true" className="text-[var(--ink-muted)]" />
              <span>Bát Tự &amp; Lục Hào</span>
            </button>
            <button
              type="button"
              onClick={onOpenHopBan}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3.5 py-2 text-[14px] font-medium text-[var(--ink-deep)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)] cursor-pointer"
            >
              <HeartHandshake size={15} aria-hidden="true" className="text-[var(--ink-muted)]" />
              <span>Hợp Bàn</span>
            </button>
            <button
              type="button"
              onClick={onOpenTrachNhat}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3.5 py-2 text-[14px] font-medium text-[var(--ink-deep)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)] cursor-pointer"
            >
              <CalendarCheck size={15} aria-hidden="true" className="text-[var(--ink-muted)]" />
              <span>Trạch Nhật</span>
            </button>
            <button
              type="button"
              onClick={onOpenShare}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3.5 py-2 text-[14px] font-medium text-[var(--ink-deep)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-recessed)] cursor-pointer"
            >
              <Share2 size={15} aria-hidden="true" className="text-[var(--ink-muted)]" />
              <span>Chia sẻ</span>
            </button>
          </div>
        </div>

        <InlineStarRatingBar className="pt-2" chartContext={feedbackChartContext} />
      </section>

      <LifeCardSheet
        card={selectedCard}
        onClose={() => setSelectedCardId(null)}
        onOpenBoardPalace={(branchIndex) => onOpenBoard(branchIndex)}
      />
    </article>
  );
}
