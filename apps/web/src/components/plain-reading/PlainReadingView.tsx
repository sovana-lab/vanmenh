import { useMemo, useState } from 'react';
import { describeBirthHour } from '../../lib/textDossier';
import {
  BookOpen,
  Briefcase,
  ChevronDown,
  Compass,
  Grid2X2,
  Heart,
  HeartPulse,
  Layers,
  Wallet,
} from 'lucide-react';
import './plainReading.css';
import type { BirthProfileState } from '../../lib/urlState';
import type { WebFullBundle } from '../../types/viewModels';
import { InlineStarRatingBar, type FeedbackChartContext } from '../FeedbackWidget';
import { LifeCardSheetBody } from './LifeCardSheet';
import { careerMonthFacts, careerSourceComparison } from './careerSourceComparison';
import { selfSourceReading } from './selfSourceReading';
import { menhThanReading } from './menhThanReading';
import { wealthSourceReadings } from './wealthSourceReadings';
import { careerRelationshipSourceReadings } from './careerRelationshipSourceReadings';
import { relationshipSourceComparison } from './relationshipSourceComparison';
import { annualScopeReading } from './annualScopeReading';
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
  onOpenBaziLiuyao: () => void;
  onOpenRectification: () => void;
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
          Mỗi mốc năm, tháng và ngày gồm một cặp can–chi; hai hình ảnh đi kèm biểu thị hành của từng phần trong cặp.
          Khi chưa rõ giờ sinh, hệ thống dùng 12 giờ làm mốc tính tham khảo, không coi đó là giờ sinh của bạn.
        </p>
      </header>
      <section data-testid="plain-three-pillars" className="vm-plain-action">
        {symbols.length > 0 && (
          <dl className="vm-plain-prose">
            {symbols.map(({ role, label, image }) => (
              <div key={role} className="flex gap-4 py-1">
                <dt className="w-16 shrink-0 font-semibold">{role}</dt>
                <dd className="text-[var(--ink-secondary)]">{label && <><span>{label}</span>{' · '}</>}{image}</dd>
              </div>
            ))}
          </dl>
        )}
        {symbols.length < 3 && (
          <p className="vm-plain-prose">Chưa đủ dữ liệu để đọc cả ba mốc. Bạn có thể kiểm tra lại ngày sinh trong hồ sơ.</p>
        )}
      </section>
      <p className="vm-plain-prose text-[var(--ink-secondary)]">
        Gần thời điểm chuyển tiết khí, mốc năm hoặc tháng có thể đổi theo giờ sinh; gần 23 giờ, mốc ngày cũng có thể đổi tùy quy ước tính.
      </p>
      <p className="vm-plain-prose text-[var(--ink-secondary)]">
        Chưa có giờ sinh nên bài đọc này chưa hiển thị 12 cung và phần luận công việc, tình cảm hay từng năm.
      </p>
      <div className="flex flex-wrap gap-4">
        <button type="button" onClick={onOpenRectification} className="vm-plain-link">
          <Compass size={17} aria-hidden="true" />Kiểm tra giờ sinh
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
  const { profile, bundle, isInvariantBundle, feedbackChartContext, onOpenBoard, onOpenBaziLiuyao } = props;
  const [showDetails, setShowDetails] = useState(false);
  const [showBasis, setShowBasis] = useState(false);
  const model = useMemo(
    () => isInvariantBundle || needsDateOnlyReading(bundle) ? null : buildPlainReadingModel(bundle, profile),
    [bundle, profile, isInvariantBundle],
  );
  if (!model) return <DateReading {...props} />;

  const selfReading = selfSourceReading(bundle);
  const menhThan = menhThanReading(bundle);
  const wealthReadings = wealthSourceReadings(bundle);
  const careerRelationshipReadings = careerRelationshipSourceReadings(bundle);
  const basis = model.overallScholarlyBasis;
  const birthHour = describeBirthHour(profile);
  const year = bundle.activeSheet.luuNienSummary;
  const annualPalace = year && bundle.activeSheet.palacesByBranch.find(p => p.branchIndex === year.luuNienPalaceBranch);
  const minorPalace = year && bundle.activeSheet.palacesByBranch.find(p => p.branchIndex === year.tieuHanPalaceBranch);
  const annualScope = annualScopeReading(bundle);
  return (
    <article data-testid="plain-reading-view" aria-label="Luận giải" className={column}>
      <div data-testid="plain-quick-read" className="space-y-6">
        <header data-testid="plain-hero-verdict" className="space-y-3">
          <p className={eyebrow}>Luận lá số</p>
          {!birthHour.showClock && (
            <p className="m-0 flex flex-wrap items-center gap-x-3 text-sm text-[var(--ink-secondary)]">
              <span>{birthHour.label}</span>
            </p>
          )}
          <h1 className="vm-plain-heading">{model.heroVerdictVi}</h1>
          <h2 className="font-display text-xl font-bold">Bản thân</h2>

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

      </div>

      {model.heroSubtitleVi && <p className="vm-plain-prose">{model.heroSubtitleVi}</p>}
      {(menhThan || selfReading) && <section aria-label="Mệnh, Thân và Phúc Đức" className="space-y-6">
        {menhThan && <div data-testid="menh-than-reading" className="space-y-3"><p className="vm-plain-prose">{menhThan.meaning}</p><p className="vm-plain-prose">{menhThan.thanText}</p><details><summary className="vm-plain-link">Xem cơ sở Mệnh và Thân</summary><p className="vm-plain-prose">{menhThan.source}</p></details></div>}
        {selfReading && <div data-testid="self-source-reading" className="space-y-3"><p className="vm-plain-prose">{selfReading.reading}</p><details><summary className="vm-plain-link">Xem cơ sở Phúc Đức</summary><p className="vm-plain-prose">{selfReading.source}</p></details></div>}
      </section>}
      <div className="space-y-3 border-b border-[var(--border-fine)] pb-3">
        <div className="flex flex-wrap justify-between gap-x-4">
          <button type="button" className="vm-plain-link" data-testid="plain-details-toggle" aria-expanded={showDetails}
            onClick={() => { setShowDetails(!showDetails); setShowBasis(false); }}>
            {showDetails ? 'Thu gọn' : 'Xem chi tiết'}
            <ChevronDown size={16} aria-hidden="true" className={showDetails ? 'rotate-180' : ''} />
          </button>
        </div>
        {showDetails && (
          <div data-testid="plain-details" className="space-y-3 pb-3">
            <p className="text-sm font-semibold">{model.profileLabelVi} · {model.contextMetaVi}</p>
            <button type="button" data-testid="plain-scholarly-disclosure" className="vm-plain-link"
              aria-expanded={showBasis} onClick={() => setShowBasis(!showBasis)}>
              <BookOpen size={16} aria-hidden="true" />Xem cơ sở Tử Vi
              <ChevronDown size={16} aria-hidden="true" className={showBasis ? 'rotate-180' : ''} />
            </button>
            {showBasis && (
              <div data-testid="plain-scholarly-content" className="space-y-3 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4 text-[var(--ink-secondary)]">
                {[basis.siloLabelVi, basis.cucMenhRawVi, basis.menhPalaceRawVi, basis.rawHeadlineVi]
                  .filter(Boolean).map((line) => <p key={line} className="vm-plain-prose">{line}</p>)}
                <button type="button" onClick={() => onOpenBoard()} className="vm-plain-link">
                  <Grid2X2 size={16} aria-hidden="true" />Mở Toàn bàn 12 cung
                </button>
              </div>
            )}
            <InlineStarRatingBar chartContext={feedbackChartContext} />
          </div>
        )}
      </div>

      <section aria-labelledby="plain-life-cards-heading" className="space-y-4">
        <h2 id="plain-life-cards-heading" className={eyebrow}>Đọc theo chủ đề</h2>
        <div data-testid="plain-life-cards-grid" className="space-y-8">
          {model.lifeCards.map((card) => {
            const Icon = CARD_ICONS[card.id];
            const reviewedCareer = Boolean(card.scholarlyBasis.sourceNoteVi) || careerRelationshipReadings.some(note => note.palace === 'Quan Lộc');
            const comparison = card.id === 'su-nghiep'
              ? careerSourceComparison(bundle.bazi, reviewedCareer, bundle.effectiveShichenBranch != null) ??
                careerMonthFacts(bundle.bazi, reviewedCareer, bundle.effectiveShichenBranch != null)
              : undefined;
            const reviewedRelationship = Boolean(card.scholarlyBasis.sourceNoteVi) || careerRelationshipReadings.some(note => note.palace === 'Phu Thê');
            const relationshipComparison = card.id === 'tinh-cam'
              ? relationshipSourceComparison(bundle.bazi, reviewedRelationship, bundle.effectiveShichenBranch != null)
              : undefined;
            return (
              <section key={card.id} data-testid={`plain-life-card-${card.id}`} aria-labelledby={`topic-${card.id}`}
                className="min-w-0 border-t border-[var(--border-fine)] pt-5">
                <h3 id={`topic-${card.id}`} className="flex items-center gap-2.5 font-display text-xl font-bold">
                  <Icon size={18} aria-hidden="true" className="text-[var(--astral-gold-ink)]" />{card.titleVi}
                </h3>
                <LifeCardSheetBody card={card} onOpenBoardPalace={onOpenBoard} />
                {card.id === 'tien-bac' && wealthReadings.map(note => (
                  <div key={note.section} data-testid={`wealth-source-${note.section}`} className="space-y-3 pt-4">
                    <p className="vm-plain-prose">{note.reading}</p>
                    <details><summary className="vm-plain-link">Xem cơ sở {note.palace}</summary><p className="vm-plain-prose">{note.source}</p></details>
                  </div>
                ))}
                {careerRelationshipReadings.filter(note =>
                  (card.id === 'su-nghiep' && note.palace === 'Quan Lộc') ||
                  (card.id === 'tinh-cam' && note.palace === 'Phu Thê')).map(note => (
                  <div key={note.section} data-testid={`career-relationship-source-${note.section}`} className="space-y-3 pt-4">
                    <p className="vm-plain-prose">{note.meaning}</p>
                    <details><summary className="vm-plain-link">Xem cơ sở {note.palace}</summary><p className="vm-plain-prose">{note.condition}. {note.source} Đây là diễn ý.</p></details>
                  </div>
                ))}
                {relationshipComparison && (
                  <p data-testid="relationship-source-comparison" className="vm-plain-prose text-[var(--ink-secondary)]">
                    {relationshipComparison}
                  </p>
                )}
                {comparison && (
                  <p data-testid="career-source-comparison" className="vm-plain-prose text-[var(--ink-secondary)]">
                    {comparison}
                  </p>
                )}
              </section>
            );
          })}
        </div>
      </section>

      {year && ((annualPalace && minorPalace) || annualScope) && (
        <section aria-labelledby="plain-year-heading" className="space-y-3 border-t border-[var(--border-fine)] pt-5">
          <h2 id="plain-year-heading" className="font-display text-xl font-bold">Theo năm</h2>
          {annualScope ? <><p data-testid="annual-scope-reading" className="vm-plain-prose text-[var(--ink-secondary)]">{annualScope.reading}</p><details><summary className="vm-plain-link">Xem cơ sở vận hạn</summary><p className="vm-plain-prose">{annualScope.source}</p></details></> : annualPalace && minorPalace && (
          <p className="vm-plain-prose text-[var(--ink-secondary)]">
            Năm {year.targetYear} ({year.yearCanChiVi}), lưu niên ở cung {annualPalace.palaceName} ({annualPalace.branchVi});
            {' '}tiểu hạn ở cung {minorPalace.palaceName} ({minorPalace.branchVi}). Đây là vị trí trên lá số, chưa đủ để kết luận diễn biến của năm.
          </p>
          )}
        </section>
      )}

      <div className="border-t border-[var(--border-fine)] pt-4">
        <button type="button" className="vm-plain-link" onClick={props.onOpenRectification}>
          <Compass size={16} aria-hidden="true" />Kiểm tra giờ sinh
        </button>
        <button type="button" className="vm-plain-link" onClick={onOpenBaziLiuyao}>
          <Layers size={16} aria-hidden="true" />Đọc Bát Tự
        </button>
      </div>

    </article>
  );
}
