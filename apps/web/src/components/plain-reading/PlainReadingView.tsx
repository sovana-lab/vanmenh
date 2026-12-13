import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CalendarCheck,
  ChevronDown,
  Compass,
  Grid2X2,
  Heart,
  HeartHandshake,
  HeartPulse,
  Layers,
  MessageSquareText,
  Share2,
  Wallet,
} from 'lucide-react';
import './plainReading.css';
import type { BirthProfileState } from '../../lib/urlState';
import type { WebFullBundle } from '../../types/viewModels';
import { InlineStarRatingBar, type FeedbackChartContext } from '../FeedbackWidget';
import { LifeCardSheet } from './LifeCardSheet';
import {
  buildPlainReadingModel,
  dateOnlySymbols,
  needsDateOnlyReading,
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
  onOpenAnnual?: () => void;
  onOpenShare: () => void;
}

const CARD_ICONS: Record<PlainLifeCardId, typeof Briefcase> = {
  'su-nghiep': Briefcase,
  'tien-bac': Wallet,
  'tinh-cam': Heart,
  'suc-khoe': HeartPulse,
};

function DateReading({
  bundle, onOpenRectification, onOpenBaziLiuyao,
}: Pick<PlainReadingViewProps, 'bundle' | 'onOpenRectification' | 'onOpenBaziLiuyao'>) {
  const symbols = dateOnlySymbols(bundle);
  return (
    <article data-testid="plain-reading-view" className={column}>
      <header className="space-y-3">
        <span className={eyebrow}>Khi chưa rõ giờ sinh</span>
        <h1 className="vm-plain-heading">Bạn có thể đọc gì từ ngày sinh?</h1>
        <p className="vm-plain-prose text-[var(--ink-secondary)]">
          Mỗi mốc năm, tháng và ngày sinh có hai hình ảnh tượng trưng theo lịch cổ.
          Đây là phần có thể xem mà chưa cần giờ sinh.
        </p>
      </header>
      <section data-testid="plain-three-pillars" className="vm-plain-action">
        {symbols.length > 0 && (
          <dl className="vm-plain-prose">
            {symbols.map(({ role, image }) => (
              <div key={role} className="flex gap-4 py-1">
                <dt className="w-16 shrink-0 font-semibold">{role}</dt>
                <dd className="text-[var(--ink-secondary)]">{image}</dd>
              </div>
            ))}
          </dl>
        )}
        {symbols.length < 3 && (
          <p className="vm-plain-prose">Chưa đủ dữ liệu để đọc cả ba mốc. Bạn có thể kiểm tra lại ngày sinh trong hồ sơ.</p>
        )}
      </section>
      <p className="vm-plain-prose text-[var(--ink-secondary)]">
        Vị trí 12 cung thay đổi theo giờ sinh. Để đọc về công việc, tình cảm hay từng năm, hãy thử khoanh vùng giờ sinh trước.
      </p>
      <div className="flex flex-wrap gap-4">
        <button type="button" onClick={onOpenRectification} className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--vermilion-anchor)] px-5 text-sm font-semibold text-[var(--vermilion-cta-text)]">
          <Compass size={17} aria-hidden="true" />Bắt đầu tìm giờ sinh
        </button>
        <button type="button" onClick={onOpenBaziLiuyao} className="vm-plain-link">
          <Layers size={16} aria-hidden="true" />Xem Bát Tự theo ngày sinh
        </button>
      </div>
    </article>
  );
}

const column = 'mx-auto w-full max-w-[760px] space-y-6 px-4 pt-5 pb-10 sm:px-6 sm:py-8 text-[var(--ink-deep)] [overflow-wrap:anywhere]';
const eyebrow = 'text-[13px] font-semibold uppercase tracking-[0.1em] text-[var(--astral-gold-ink)]';

export function PlainReadingView(props: PlainReadingViewProps) {
  const { profile, bundle, isInvariantBundle, feedbackChartContext, onOpenBoard, onOpenQa,
    onOpenHandbook, onOpenBaziLiuyao, onOpenHopBan, onOpenTrachNhat, onOpenShare, onOpenAnnual } = props;
  const [selectedCardId, setSelectedCardId] = useState<PlainLifeCardId | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  const [showBasis, setShowBasis] = useState(false);
  const model = useMemo(
    () => isInvariantBundle || needsDateOnlyReading(bundle) ? null : buildPlainReadingModel(bundle, profile),
    [bundle, profile, isInvariantBundle],
  );
  if (!model) return <DateReading {...props} />;

  const selectedCard = model.lifeCards.find((card) => card.id === selectedCardId) ?? null;
  const basis = model.overallScholarlyBasis;
  const tools = [
    [MessageSquareText, 'Hỏi Chuyên Gia', onOpenQa],
    [BookOpen, 'Đọc 6 Chương Sâu', onOpenHandbook],
    [Layers, 'Bát Tự & Lục Hào', onOpenBaziLiuyao],
    [HeartHandshake, 'Hợp Bàn', onOpenHopBan],
    [CalendarCheck, 'Trạch Nhật', onOpenTrachNhat],
    [Share2, 'Chia sẻ', onOpenShare],
  ] as const;

  return (
    <article data-testid="plain-reading-view" aria-label="Chế độ Đọc Dễ Hiểu" className={column}>
      <div data-testid="plain-quick-read" className="space-y-6">
        <header data-testid="plain-hero-verdict" className="space-y-3">
          <p className={eyebrow}>Đọc trong 30 giây</p>
          <h1 className="vm-plain-heading">{model.heroVerdictVi}</h1>

        </header>

        {model.keyTakeawaysVi.length > 0 && (
          <ol aria-label="Điểm nổi bật" className="space-y-2">
            {model.keyTakeawaysVi.map((point, index) => (
              <li key={point} className="flex items-baseline gap-3">
                <span aria-hidden="true" className="mono shrink-0 whitespace-nowrap text-[13px] text-[var(--astral-gold-ink)]">0{index + 1}</span>
                <span className="vm-plain-prose text-[var(--ink-secondary)]">{point}</span>
              </li>
            ))}
          </ol>
        )}

        <section data-testid="plain-primary-focus" className="vm-plain-action space-y-1">
          <h2 className={eyebrow}>{model.primaryFocus.kickerVi}</h2>
          <p className="vm-plain-prose font-medium">{model.primaryFocus.titleVi}</p>
        </section>
      </div>

      {model.heroSubtitleVi && <p className="vm-plain-prose">{model.heroSubtitleVi}</p>}
      <div className="space-y-3 border-b border-[var(--border-fine)] pb-3">
        <div className="flex flex-wrap justify-between gap-x-4">
          <button type="button" className="vm-plain-link" data-testid="plain-details-toggle" aria-expanded={showDetails}
            onClick={() => { setShowDetails(!showDetails); setShowBasis(false); }}>
            {showDetails ? 'Thu gọn' : 'Xem chi tiết'}
            <ChevronDown size={16} aria-hidden="true" className={showDetails ? 'rotate-180' : ''} />
          </button>
          {onOpenAnnual && (
            <button type="button" className="vm-plain-link" onClick={onOpenAnnual}>
              Xem theo năm <ArrowRight size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        {showDetails && (
          <div data-testid="plain-details" className="space-y-3 pb-3">
            <p className="text-sm font-semibold">{model.profileLabelVi} · {model.contextMetaVi}</p>
            <p className="vm-plain-prose text-[var(--ink-secondary)]">
              Hãy thử đối chiếu từng gợi ý với trải nghiệm của bạn.
              Các nét tính cách ở trên được đọc theo ngày giờ sinh và không dự báo một năm cụ thể.
            </p>
            <button type="button" data-testid="plain-scholarly-disclosure" className="vm-plain-link"
              aria-expanded={showBasis} onClick={() => setShowBasis(!showBasis)}>
              <BookOpen size={16} aria-hidden="true" />Xem cơ sở Tử Vi
              <ChevronDown size={16} aria-hidden="true" className={showBasis ? 'rotate-180' : ''} />
            </button>
            {showBasis && (
              <div data-testid="plain-scholarly-content" className="space-y-3 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4 text-[var(--ink-secondary)]">
                {[basis.siloLabelVi, basis.cucMenhRawVi, basis.menhPalaceRawVi, basis.daiHanRawVi, basis.luuNienRawVi, basis.rawHeadlineVi]
                  .filter(Boolean).map((line) => <p key={line} className="vm-plain-prose">{line}</p>)}
                <button type="button" onClick={() => onOpenBoard()} className="vm-plain-link">
                  <Grid2X2 size={16} aria-hidden="true" />Mở Toàn bàn 12 cung
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <section aria-labelledby="plain-life-cards-heading" className="space-y-4">
        <h2 id="plain-life-cards-heading" className={eyebrow}>Gợi ý theo từng mặt đời sống</h2>
        <div data-testid="plain-life-cards-grid" className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {model.lifeCards.map((card) => {
            const Icon = CARD_ICONS[card.id];
            return (
              <button key={card.id} type="button" aria-haspopup="dialog" data-testid={`plain-life-card-${card.id}`}
                onClick={() => setSelectedCardId(card.id)}
                className="flex min-w-0 cursor-pointer flex-col items-start gap-2 rounded-2xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]">
                <span className="flex w-full items-center gap-2.5">
                  <Icon size={18} aria-hidden="true" className="text-[var(--astral-gold-ink)]" />
                  <span className="font-display text-xl font-bold">{card.titleVi}</span>
                  <ArrowRight size={16} aria-hidden="true" className="ml-auto text-[var(--ink-muted)]" />
                </span>
                <span className="vm-plain-prose text-[var(--ink-secondary)]">{card.oneLineSummaryVi}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-label="Khám phá sâu hơn" className="space-y-4 border-t border-[var(--border-fine)] pt-4">
        <div className="flex flex-wrap gap-x-6">
          {tools.map(([Icon, label, callback]) => (
            <button key={label} type="button" className="vm-plain-link" onClick={callback}>
              <Icon size={16} aria-hidden="true" />{label}
            </button>
          ))}
        </div>
        <InlineStarRatingBar chartContext={feedbackChartContext} />
      </section>

      <LifeCardSheet card={selectedCard} onClose={() => setSelectedCardId(null)} onOpenBoardPalace={onOpenBoard} />
    </article>
  );
}
