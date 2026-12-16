import { useMemo, useState } from 'react';
import { buildDayOnlyBaziObservations } from '../../../../../shared/baziZbzqEvaluators';
import { buildTanBienBirthContext } from '../../../../../shared/tanBienExpandedRules';
import type { GroundedTopicReading } from '../../../../../shared/groundedReadingTypes';
import { describeBirthHour } from '../../lib/textDossier';
import {
  BookOpen,
  ChevronDown,
  Compass,
  Grid2X2,
  Layers,
} from 'lucide-react';
import './plainReading.css';
import type { BirthProfileState } from '../../lib/urlState';
import type { WebFullBundle } from '../../types/viewModels';
import { InlineStarRatingBar, type FeedbackChartContext } from '../FeedbackWidget';
import { ChapterAiEnhancementPanel } from './ChapterAiEnhancementPanel';
import { LifeCardSheetBody } from './LifeCardSheet';
import { buildContinuousReadingChapters } from './continuousReadingChapters';
import { describeReviewedCardContext } from './groundedNote';
import {
  buildPlainReadingModel,
  dateOnlySymbols,
  needsDateOnlyReading,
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

function DateReading({
  bundle, onOpenRectification, onOpenBaziLiuyao,
}: Pick<PlainReadingViewProps, 'bundle' | 'onOpenRectification' | 'onOpenBaziLiuyao'>) {
  const symbols = dateOnlySymbols(bundle);
  const dayOnlyBazi = useMemo(
    () => buildDayOnlyBaziObservations(bundle.bazi, bundle.activeSheet.luuNienSummary?.targetYear),
    [bundle.bazi, bundle.activeSheet.luuNienSummary?.targetYear],
  );
  const tanBienContext = useMemo(
    () =>
      buildTanBienBirthContext({
        napAmVi: bundle.activeSheet.napAmVi,
        lunarMonth: bundle.temporal?.lunarActive?.effectiveLunarMonth ?? bundle.temporal?.lunarActive?.lunarMonth,
        calendarLunarMonth: bundle.temporal?.lunarActive?.lunarMonth,
        isLeapMonth: bundle.temporal?.lunarActive?.isLeapMonth,
        lunarYearCanChiVi: bundle.temporal?.pillars?.lunarYearPillar?.labelVi,
        silo: bundle.activeSheet.silo,
      }),
    [
      bundle.activeSheet.napAmVi,
      bundle.activeSheet.silo,
      bundle.temporal?.lunarActive?.effectiveLunarMonth,
      bundle.temporal?.lunarActive?.isLeapMonth,
      bundle.temporal?.lunarActive?.lunarMonth,
      bundle.temporal?.pillars?.lunarYearPillar?.labelVi,
    ],
  );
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
      {dayOnlyBazi && dayOnlyBazi.observations.length > 0 && (
        <section
          data-testid="date-only-bazi-observations"
          className="space-y-3 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4"
        >
          <h2 className="m-0 font-display text-base font-bold text-[var(--ink-deep)]">
            Quan sát Bát Tự từ 3 trụ đã biết (Tử Bình Chân Thuyên)
          </h2>
          <ul className="m-0 list-disc space-y-2 pl-5">
            {dayOnlyBazi.observations.map((obs) => (
              <li key={obs.observationId} data-testid={`day-only-obs-${obs.observationId}`} className="vm-plain-prose text-[var(--ink-secondary)]">
                <span className="font-semibold text-[var(--ink-deep)]">{obs.titleVi}: </span>
                {obs.textVi}
              </li>
            ))}
          </ul>
          <details data-testid="date-only-bazi-caveats">
            <summary className="vm-plain-link">Giới hạn và ranh giới khi thiếu trụ Giờ</summary>
            <div className="space-y-1.5 pt-1.5">
              {dayOnlyBazi.caveats.map((cav) => (
                <p key={cav.caveatId} className="m-0 vm-plain-prose text-[var(--ink-secondary)]">
                  <span className="font-semibold text-[var(--ink-deep)]">{cav.titleVi}: </span>
                  {cav.textVi}
                </p>
              ))}
              <p className="m-0 vm-plain-prose text-xs text-[var(--ink-secondary)]">
                {dayOnlyBazi.sourceSummaryVi}
              </p>
            </div>
          </details>
        </section>
      )}
      {tanBienContext && (tanBienContext.seasonNote || tanBienContext.napAmNote) && (
        <section
          data-testid="date-only-tan-bien-context"
          className="space-y-3 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4"
        >
          <h2 className="m-0 font-display text-base font-bold text-[var(--ink-deep)]">
            Bối cảnh Bản Mệnh và Mùa sinh (Tử Vi Đẩu Số Tân Biên)
          </h2>
          <ul className="m-0 list-disc space-y-2 pl-5">
            {tanBienContext.seasonNote && (
              <li data-testid="date-only-tb-II.16.1" className="vm-plain-prose text-[var(--ink-secondary)]">
                <span className="font-semibold text-[var(--ink-deep)]">{tanBienContext.seasonNote.titleVi}: </span>
                {tanBienContext.seasonNote.summaryVi} {tanBienContext.seasonNote.detailVi}
              </li>
            )}
            {tanBienContext.napAmNote && (
              <li data-testid="date-only-tb-II.22" className="vm-plain-prose text-[var(--ink-secondary)]">
                <span className="font-semibold text-[var(--ink-deep)]">{tanBienContext.napAmNote.titleVi}: </span>
                {tanBienContext.napAmNote.summaryVi} {tanBienContext.napAmNote.detailVi}
              </li>
            )}
          </ul>
          <details data-testid="date-only-tan-bien-sources">
            <summary className="vm-plain-link">Xem cơ sở Tử Vi Tân Biên (mục II.16.1 &amp; II.22)</summary>
            <div className="space-y-1.5 pt-1.5">
              {tanBienContext.seasonNote && (
                <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">{tanBienContext.seasonNote.flipConditionVi}</p>
              )}
              {tanBienContext.napAmNote && (
                <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">{tanBienContext.napAmNote.flipConditionVi}</p>
              )}
              <p className="m-0 vm-plain-prose text-xs text-[var(--ink-secondary)]">
                {tanBienContext.sourceSummaryVi}
              </p>
            </div>
          </details>
        </section>
      )}
      <p className="vm-plain-prose text-[var(--ink-secondary)]">
        Gần thời điểm chuyển tiết khí, mốc năm hoặc tháng có thể đổi theo giờ sinh; gần 23 giờ, mốc ngày cũng có thể đổi tùy quy ước tính.
      </p>
      <p className="vm-plain-prose text-[var(--ink-secondary)]">
        Chưa có giờ sinh nên bài đọc này chưa hiển thị 12 cung Tử Vi và phần luận chi tiết công việc, tình cảm hay diễn biến từng năm.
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
  const chapters = useMemo(
    () => model ? buildContinuousReadingChapters(bundle, profile) : [],
    [bundle, profile, model],
  );
  const tanBienBirthContext = useMemo(
    () =>
      model
        ? buildTanBienBirthContext({
            napAmVi: bundle.activeSheet.napAmVi,
            lunarMonth: bundle.temporal?.lunarActive?.effectiveLunarMonth ?? bundle.temporal?.lunarActive?.lunarMonth,
            calendarLunarMonth: bundle.temporal?.lunarActive?.lunarMonth,
            isLeapMonth: bundle.temporal?.lunarActive?.isLeapMonth,
            lunarYearCanChiVi: bundle.temporal?.pillars?.lunarYearPillar?.labelVi,
            silo: bundle.activeSheet.silo,
          })
        : null,
    [
      model,
      bundle.activeSheet.napAmVi,
      bundle.activeSheet.silo,
      bundle.temporal?.lunarActive?.effectiveLunarMonth,
      bundle.temporal?.lunarActive?.isLeapMonth,
      bundle.temporal?.lunarActive?.lunarMonth,
      bundle.temporal?.pillars?.lunarYearPillar?.labelVi,
    ],
  );
  if (!model) return <DateReading {...props} />;

  const basis = model.overallScholarlyBasis;
  const birthHour = describeBirthHour(profile);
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

      {bundle.activeSheet.silo !== 'nam-phai' && (
        <section
          data-testid="plain-silo-scope-note"
          aria-label="Phạm vi nguồn theo hệ phái"
          className="space-y-2 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4"
        >
          <p className="m-0 text-sm font-semibold text-[var(--ink-deep)]">
            Đang xem hệ phái {bundle.activeSheet.siloLabelVi}
          </p>
          <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">
            Bài luận 6 chương sâu hiện đối chiếu trực tiếp từ Tử Vi Đẩu Số Tân Biên (Nam Phái) và không trộn quy tắc chéo sang hệ phái khác. Bạn có thể xem chi tiết 12 cung của hệ phái này trên Toàn bàn hoặc mở phần Bát Tự độc lập.
          </p>
          <div className="flex flex-wrap gap-4 pt-1">
            <button type="button" onClick={() => onOpenBoard()} className="vm-plain-link">
              <Grid2X2 size={16} aria-hidden="true" />Mở Toàn bàn 12 cung
            </button>
            <button type="button" onClick={onOpenBaziLiuyao} className="vm-plain-link">
              <Layers size={16} aria-hidden="true" />Xem Bát Tự
            </button>
          </div>
        </section>
      )}

      <div data-testid="plain-life-cards-grid" className="space-y-8">
        {chapters.map((chapter) => {
          const chapterHeadingId = `continuous-chapter-heading-${chapter.id}`;
          const chapterClass = "min-w-0 space-y-3 border-t border-[var(--border-fine)] pt-5";
          const heading = <h2 id={chapterHeadingId} className="font-display text-xl font-bold">{chapter.titleVi}</h2>;
          const renderNotes = (notes: typeof chapter.notes) => notes.map((note) => (
            <div key={`${note.palace}-${note.section}-${note.term}`} data-testid={`career-relationship-source-${note.section}`} className="space-y-2">
              <p className="text-sm font-medium text-[var(--ink-secondary)]">{note.placementVi}</p>
              <p className="vm-plain-prose">{note.meaning}</p>
              {note.practicalCueVi && <p className="vm-plain-prose text-[var(--ink-secondary)]">{note.practicalCueVi}</p>}
              <details>
                <summary className="vm-plain-link">Xem cơ sở {note.palace}</summary>
                <div className="space-y-1 pt-1">
                  <p className="vm-plain-prose">{note.condition}. {note.source} Đây là diễn ý.</p>
                  <p className="vm-plain-prose text-[var(--ink-secondary)]">{note.flipConditionVi}</p>
                </div>
              </details>
            </div>
          ));
          const renderReviewedCardContext = (cardId: 'su-nghiep' | 'tinh-cam', palaceName: string, sourceNoteVi?: string) => {
            const palace = bundle.activeSheet.palacesByBranch.find((p) => p.palaceName === palaceName);
            if (!palace) return null;
            const ctx = describeReviewedCardContext(palace, cardId);
            return (
              <div data-testid="reviewed-card-source" className="space-y-1.5 text-sm text-[var(--ink-secondary)]">
                <p className="m-0 font-medium">{ctx.placementVi}</p>
                <details>
                  <summary className="vm-plain-link">Điều kiện và nguồn {palaceName}</summary>
                  <div className="space-y-1 pt-1">
                    {sourceNoteVi && <p className="vm-plain-prose">{sourceNoteVi}</p>}
                    <p className="vm-plain-prose text-[var(--ink-secondary)]">{ctx.flipConditionVi}</p>
                  </div>
                </details>
              </div>
            );
          };
          const renderVerifiedAgentReading = (
            reading: GroundedTopicReading,
            abstentionTestId: string,
            baziBasisLabel: string,
          ) => {
            const { draft, packet, supportingExcerpts } = reading;
            const ruleById = new Map(packet.matchedRules.map((r) => [r.ruleId, r]));
            const excerptById = new Map(supportingExcerpts.map((e) => [e.excerptId, e]));
            const selectedExcerpts =
              draft.supportingExcerptIds.length > 0
                ? draft.supportingExcerptIds
                    .map((id) => excerptById.get(id))
                    .filter((item): item is NonNullable<typeof item> => Boolean(item))
                : supportingExcerpts;
            return (
              <div data-testid={`verified-agent-reading-${reading.topic}`} className="space-y-3">
                {draft.claims.map((claim) => {
                  const sourceLabels = Array.from(
                    new Set(
                      claim.citedRuleIds
                        .map((rid) => ruleById.get(rid)?.sourceLabelVi)
                        .filter((label): label is string => Boolean(label)),
                    ),
                  );
                  return (
                    <div key={claim.claimId} data-testid={`verified-agent-claim-${claim.claimId}`} className="space-y-2">
                      <p className="text-sm font-medium text-[var(--ink-secondary)]">{claim.summaryVi}</p>
                      <p className="vm-plain-prose">{claim.explanationVi}</p>
                      <details>
                        <summary className="vm-plain-link">Điều kiện và nguồn đối chiếu</summary>
                        <div className="space-y-1 pt-1">
                          {sourceLabels.length > 0 && (
                            <p className="vm-plain-prose">{sourceLabels.join('; ')}.</p>
                          )}
                          <p className="vm-plain-prose text-[var(--ink-secondary)]">{claim.flipConditionVi}</p>
                        </div>
                      </details>
                    </div>
                  );
                })}
                {draft.claims.length === 0 && draft.abstentionVi && (
                  <p data-testid={abstentionTestId} className="vm-plain-prose text-[var(--ink-secondary)]">
                    {draft.abstentionVi}
                  </p>
                )}
                {(draft.crossCheckSummaryVi || draft.practicalImplicationVi) && (
                  <div
                    data-testid={`verified-agent-crosscheck-${reading.topic}`}
                    className="space-y-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] p-3"
                  >
                    {packet.crossCheck && (
                      <p className="m-0 text-sm font-semibold text-[var(--ink-deep)]">
                        {packet.crossCheck.verdictLabelVi}
                      </p>
                    )}
                    {draft.crossCheckSummaryVi && (
                      <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">
                        {draft.crossCheckSummaryVi}
                      </p>
                    )}
                    {draft.practicalImplicationVi && (
                      <p
                        data-testid={`verified-agent-practical-${reading.topic}`}
                        className="m-0 vm-plain-prose text-[var(--ink-deep)]"
                      >
                        {draft.practicalImplicationVi}
                      </p>
                    )}
                    {packet.crossCheck?.dieuHauNoteVi && (
                      <p
                        data-testid={`verified-agent-dieu-hau-${reading.topic}`}
                        className="m-0 vm-plain-prose text-[var(--ink-secondary)]"
                      >
                        <span className="font-semibold text-[var(--ink-deep)]">
                          Điều Hậu (Cùng Thông Bảo Giám):{' '}
                        </span>
                        {packet.crossCheck.dieuHauNoteVi}
                      </p>
                    )}
                    {packet.crossCheck && (
                      <details>
                        <summary className="vm-plain-link">{baziBasisLabel}</summary>
                        <div className="space-y-1 pt-1">
                          <p className="vm-plain-prose">{packet.crossCheck.baziSourceVi}</p>
                          {packet.crossCheck.dieuHauSourceVi && (
                            <p className="vm-plain-prose">{packet.crossCheck.dieuHauSourceVi}</p>
                          )}
                          <p className="vm-plain-prose text-[var(--ink-secondary)]">
                            {packet.crossCheck.flipConditionVi}
                          </p>
                        </div>
                      </details>
                    )}
                  </div>
                )}
                {selectedExcerpts.length > 0 && (
                  <details data-testid={`verified-agent-excerpts-${reading.topic}`}>
                    <summary className="vm-plain-link">
                      Tham khảo bổ sung từ nguồn cổ điển ({selectedExcerpts.length})
                    </summary>
                    <div className="space-y-2 pt-1">
                      <p className="m-0 text-xs text-[var(--ink-secondary)]">
                        Phần tham khảo bổ sung giúp đối chiếu ngữ cảnh nguồn; không tạo thêm quy tắc ngoài phần đã khớp.
                      </p>
                      {selectedExcerpts.map((ex) => (
                        <div key={ex.excerptId} className="space-y-0.5 text-sm">
                          <p className="m-0 font-medium text-[var(--ink-deep)]">
                            {ex.sourceLabelVi} — {ex.locatorVi}
                          </p>
                          <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">{ex.excerptVi}</p>
                        </div>
                      ))}
                    </div>
                  </details>
                )}
              </div>
            );
          };
          const renderExpandedBaziCrossCheck = (
            cc: NonNullable<typeof chapter.baziCrossCheck>,
            headingLabel: string,
            testIdPrefix: string,
            basisLabel: string,
          ) => (
            <div className="space-y-2">
              <p className="text-sm font-semibold">{headingLabel}</p>
              <div
                data-testid={`${testIdPrefix}-bazi-crosscheck`}
                className="space-y-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] p-3"
              >
                <p className="m-0 text-sm font-semibold text-[var(--ink-deep)]">{cc.verdictLabelVi}</p>
                <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">{cc.baziSummaryVi}</p>
                <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">{cc.comparisonSummaryVi}</p>
                <p data-testid={`${testIdPrefix}-bazi-practical-shift`} className="m-0 vm-plain-prose text-[var(--ink-deep)]">
                  {cc.practicalShiftVi}
                </p>
                {cc.dieuHauNoteVi && (
                  <p data-testid={`${testIdPrefix}-bazi-dieu-hau`} className="m-0 vm-plain-prose text-[var(--ink-secondary)]">
                    <span className="font-semibold text-[var(--ink-deep)]">Điều Hậu (Cùng Thông Bảo Giám): </span>
                    {cc.dieuHauNoteVi}
                  </p>
                )}
                <details>
                  <summary className="vm-plain-link">{basisLabel}</summary>
                  <div className="space-y-1 pt-1">
                    <p className="vm-plain-prose">{cc.baziSourceVi}</p>
                    {cc.dieuHauSourceVi && (
                      <p className="vm-plain-prose">{cc.dieuHauSourceVi}</p>
                    )}
                    <p className="vm-plain-prose text-[var(--ink-secondary)]">{cc.flipConditionVi}</p>
                  </div>
                </details>
              </div>
            </div>
          );
          const aiEnhancementPanel = chapter.groundedReading ? (
            <ChapterAiEnhancementPanel
              key={`${chapter.groundedReading.topic}:${bundle.enhanceToken ?? ''}`}
              topic={chapter.groundedReading.topic}
              chapterLabelVi={chapter.titleVi}
              reading={chapter.groundedReading}
              enhanceToken={bundle.enhanceToken}
              aiEnhancementAvailable={bundle.aiEnhancementAvailable}
            />
          ) : null;
          if (chapter.id === 'ban-than') {
            const verifiedSelfAgent =
              chapter.groundedReading?.mode === 'agent_verified' && chapter.groundedReading.verified
                ? chapter.groundedReading
                : undefined;
            return (
            <section key={chapter.id} data-testid="continuous-chapter-ban-than" aria-labelledby={chapterHeadingId} className={chapterClass}>
              {heading}
              {verifiedSelfAgent ? (
                renderVerifiedAgentReading(
                  verifiedSelfAgent,
                  'chapter-abstention-ban-than',
                  'Xem cơ sở đối chiếu Bát Tự (bản thân)',
                )
              ) : (
                <>
                  {chapter.menhThan && <div data-testid="menh-than-reading" className="space-y-3"><p className="vm-plain-prose">{chapter.menhThan.meaning}</p><p className="vm-plain-prose">{chapter.menhThan.thanText}</p><details><summary className="vm-plain-link">Xem cơ sở Mệnh và Thân</summary><p className="vm-plain-prose">{chapter.menhThan.source}</p></details></div>}
                  {chapter.selfReading && <div data-testid="self-source-reading" className="space-y-3"><p className="vm-plain-prose">{chapter.selfReading.reading}</p><details><summary className="vm-plain-link">Xem cơ sở Phúc Đức</summary><p className="vm-plain-prose">{chapter.selfReading.source}</p></details></div>}
                  {chapter.notes.map((note) => (
                    <div key={`${note.palace}-${note.section}-${note.term}`} data-testid={`self-focus-source-${note.section}`} className="space-y-2">
                      <p className="text-sm font-medium text-[var(--ink-secondary)]">{note.placementVi}</p>
                      <p className="vm-plain-prose">{note.meaning}</p>
                      {note.practicalCueVi && <p className="vm-plain-prose text-[var(--ink-secondary)]">{note.practicalCueVi}</p>}
                      <details>
                        <summary className="vm-plain-link">Xem cơ sở {note.palace}</summary>
                        <div className="space-y-1 pt-1">
                          <p className="vm-plain-prose">{note.condition}. {note.source} Đây là diễn ý.</p>
                          <p className="vm-plain-prose text-[var(--ink-secondary)]">{note.flipConditionVi}</p>
                        </div>
                      </details>
                    </div>
                  ))}
                  {chapter.baziCrossCheck && renderExpandedBaziCrossCheck(
                    chapter.baziCrossCheck,
                    'Bát Tự — quan sát cùng chủ đề bản thân',
                    'self',
                    'Xem cơ sở đối chiếu Bát Tự (bản thân)',
                  )}
                  {!chapter.supported && <p data-testid="chapter-abstention-ban-than" className="vm-plain-prose text-[var(--ink-secondary)]">{chapter.abstentionVi}</p>}
                </>
              )}
              {tanBienBirthContext && (tanBienBirthContext.seasonNote || tanBienBirthContext.napAmNote) && (
                <div data-testid="ban-than-tan-bien-birth-context" className="space-y-2 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] p-3">
                  <p className="m-0 text-sm font-semibold text-[var(--ink-deep)]">
                    Bối cảnh Bản Mệnh và Mùa sinh (Tử Vi Đẩu Số Tân Biên)
                  </p>
                  {tanBienBirthContext.seasonNote && (
                    <p data-testid="self-focus-source-16.1" className="m-0 vm-plain-prose text-[var(--ink-secondary)]">
                      <span className="font-semibold text-[var(--ink-deep)]">{tanBienBirthContext.seasonNote.titleVi}: </span>
                      {tanBienBirthContext.seasonNote.summaryVi} {tanBienBirthContext.seasonNote.detailVi}
                    </p>
                  )}
                  {tanBienBirthContext.napAmNote && (
                    <p data-testid="self-focus-source-22" className="m-0 vm-plain-prose text-[var(--ink-secondary)]">
                      <span className="font-semibold text-[var(--ink-deep)]">{tanBienBirthContext.napAmNote.titleVi}: </span>
                      {tanBienBirthContext.napAmNote.summaryVi} {tanBienBirthContext.napAmNote.detailVi}
                    </p>
                  )}
                  <details>
                    <summary className="vm-plain-link">Xem cơ sở Bản Mệnh và Mùa sinh (mục II.16.1 &amp; II.22)</summary>
                    <div className="space-y-1 pt-1">
                      {tanBienBirthContext.seasonNote && (
                        <p className="vm-plain-prose text-[var(--ink-secondary)]">{tanBienBirthContext.seasonNote.flipConditionVi}</p>
                      )}
                      {tanBienBirthContext.napAmNote && (
                        <p className="vm-plain-prose text-[var(--ink-secondary)]">{tanBienBirthContext.napAmNote.flipConditionVi}</p>
                      )}
                      <p className="vm-plain-prose text-xs text-[var(--ink-secondary)]">{tanBienBirthContext.sourceSummaryVi}</p>
                    </div>
                  </details>
                </div>
              )}
              {aiEnhancementPanel}
            </section>
            );
          }
          if (chapter.id === 'nghe') {
            const verifiedCareerAgent =
              chapter.groundedReading?.mode === 'agent_verified' && chapter.groundedReading.verified
                ? chapter.groundedReading
                : undefined;
            return (
            <section key={chapter.id} data-testid="continuous-chapter-nghe" aria-labelledby={chapterHeadingId} className={chapterClass}>
              {heading}
              <section data-testid="plain-life-card-su-nghiep" className="min-w-0 space-y-3">
                {verifiedCareerAgent ? (
                  renderVerifiedAgentReading(
                    verifiedCareerAgent,
                    'chapter-abstention-nghe',
                    'Xem cơ sở đối chiếu Bát Tự (nghề)',
                  )
                ) : (
                  <>
                    {chapter.reviewedCard && <>{chapter.reviewedCard.titleVi.trim() !== chapter.titleVi.trim() && <h3 className="font-display text-lg font-bold">{chapter.reviewedCard.titleVi}</h3>}{renderReviewedCardContext('su-nghiep', 'Quan Lộc', chapter.reviewedCard.scholarlyBasis.sourceNoteVi)}<LifeCardSheetBody card={chapter.reviewedCard} onOpenBoardPalace={onOpenBoard} /></>}
                    {renderNotes(chapter.notes)}
                    {(chapter.baziComparison || chapter.baziCrossCheck) && <div className="space-y-2">
                      <p className="text-sm font-semibold">Bát Tự — quan sát cùng chủ đề nghề</p>
                      {chapter.baziComparison && (
                        <p data-testid="career-source-comparison" className="vm-plain-prose text-[var(--ink-secondary)]">{chapter.baziComparison}</p>
                      )}
                      {chapter.baziCrossCheck && (
                        <div data-testid="career-bazi-crosscheck" className="space-y-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] p-3">
                          <p className="m-0 text-sm font-semibold text-[var(--ink-deep)]">{chapter.baziCrossCheck.verdictLabelVi}</p>
                          <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">{chapter.baziCrossCheck.baziSummaryVi}</p>
                          <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">{chapter.baziCrossCheck.comparisonSummaryVi}</p>
                          <p data-testid="career-bazi-practical-shift" className="m-0 vm-plain-prose text-[var(--ink-deep)]">{chapter.baziCrossCheck.practicalShiftVi}</p>
                          <details>
                            <summary className="vm-plain-link">Xem cơ sở đối chiếu Bát Tự (nghề)</summary>
                            <div className="space-y-1 pt-1">
                              <p className="vm-plain-prose">{chapter.baziCrossCheck.baziSourceVi}</p>
                              <p className="vm-plain-prose text-[var(--ink-secondary)]">{chapter.baziCrossCheck.flipConditionVi}</p>
                            </div>
                          </details>
                        </div>
                      )}
                    </div>}
                    {!chapter.supported && <p data-testid="chapter-abstention-nghe" className="vm-plain-prose text-[var(--ink-secondary)]">{chapter.abstentionVi}</p>}
                  </>
                )}
              </section>
              {aiEnhancementPanel}
            </section>
            );
          }
          if (chapter.id === 'tai-dien') {
            const verifiedWealthAgent =
              chapter.groundedReading?.mode === 'agent_verified' && chapter.groundedReading.verified
                ? chapter.groundedReading
                : undefined;
            return (
            <section key={chapter.id} data-testid="continuous-chapter-tai-dien" aria-labelledby={chapterHeadingId} className={chapterClass}>
              {heading}
              <section data-testid="plain-life-card-tien-bac" className="min-w-0 space-y-3">
                {verifiedWealthAgent ? (
                  renderVerifiedAgentReading(
                    verifiedWealthAgent,
                    'chapter-abstention-tai-dien',
                    'Xem cơ sở đối chiếu Bát Tự (Tài–Điền)',
                  )
                ) : (
                  <>
                    {chapter.wealth.map(note => (
                      <div key={`${note.palace}-${note.section}-${note.star}`} data-testid={`wealth-source-${note.section}`} className="space-y-2">
                        <p className="text-sm font-medium text-[var(--ink-secondary)]">{note.placementVi}</p>
                        <p className="vm-plain-prose">{note.reading}</p>
                        <details>
                          <summary className="vm-plain-link">Xem cơ sở {note.palace}</summary>
                          <div className="space-y-1 pt-1">
                            <p className="vm-plain-prose">{note.source}</p>
                            <p className="vm-plain-prose text-[var(--ink-secondary)]">{note.flipConditionVi}</p>
                          </div>
                        </details>
                      </div>
                    ))}
                    {chapter.baziCrossCheck && renderExpandedBaziCrossCheck(
                      chapter.baziCrossCheck,
                      'Bát Tự — quan sát cùng chủ đề Tài–Điền',
                      'wealth',
                      'Xem cơ sở đối chiếu Bát Tự (Tài–Điền)',
                    )}
                    {!chapter.supported && <p data-testid="chapter-abstention-tai-dien" className="vm-plain-prose text-[var(--ink-secondary)]">{chapter.abstentionVi}</p>}
                  </>
                )}
              </section>
              {aiEnhancementPanel}
            </section>
            );
          }
          if (chapter.id === 'tinh-cam') {
            const verifiedLoveAgent =
              chapter.groundedReading?.mode === 'agent_verified' && chapter.groundedReading.verified
                ? chapter.groundedReading
                : undefined;
            return (
            <section key={chapter.id} data-testid="continuous-chapter-tinh-cam" aria-labelledby={chapterHeadingId} className={chapterClass}>
              {heading}
              <section data-testid="plain-life-card-tinh-cam" className="min-w-0 space-y-3">
                {verifiedLoveAgent ? (
                  renderVerifiedAgentReading(
                    verifiedLoveAgent,
                    'chapter-abstention-tinh-cam',
                    'Xem cơ sở đối chiếu Bát Tự (tình cảm)',
                  )
                ) : (
                  <>
                    {chapter.reviewedCard && <>{chapter.reviewedCard.titleVi.trim() !== chapter.titleVi.trim() && <h3 className="font-display text-lg font-bold">{chapter.reviewedCard.titleVi}</h3>}{renderReviewedCardContext('tinh-cam', 'Phu Thê', chapter.reviewedCard.scholarlyBasis.sourceNoteVi)}<LifeCardSheetBody card={chapter.reviewedCard} onOpenBoardPalace={onOpenBoard} /></>}
                    {renderNotes(chapter.notes)}
                    {(chapter.baziComparison || chapter.baziCrossCheck) && <div className="space-y-2">
                      <p className="text-sm font-semibold">Bát Tự — quan sát cùng chủ đề tình cảm</p>
                      {chapter.baziComparison && (
                        <p data-testid="relationship-source-comparison" className="vm-plain-prose text-[var(--ink-secondary)]">{chapter.baziComparison}</p>
                      )}
                      {chapter.baziCrossCheck && (
                        <div data-testid="relationship-bazi-crosscheck" className="space-y-1.5 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] p-3">
                          <p className="m-0 text-sm font-semibold text-[var(--ink-deep)]">{chapter.baziCrossCheck.verdictLabelVi}</p>
                          <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">{chapter.baziCrossCheck.baziSummaryVi}</p>
                          <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">{chapter.baziCrossCheck.comparisonSummaryVi}</p>
                          <p data-testid="relationship-bazi-practical-shift" className="m-0 vm-plain-prose text-[var(--ink-deep)]">{chapter.baziCrossCheck.practicalShiftVi}</p>
                          <details>
                            <summary className="vm-plain-link">Xem cơ sở đối chiếu Bát Tự (tình cảm)</summary>
                            <div className="space-y-1 pt-1">
                              <p className="vm-plain-prose">{chapter.baziCrossCheck.baziSourceVi}</p>
                              <p className="vm-plain-prose text-[var(--ink-secondary)]">{chapter.baziCrossCheck.flipConditionVi}</p>
                            </div>
                          </details>
                        </div>
                      )}
                    </div>}
                    {!chapter.supported && <p data-testid="chapter-abstention-tinh-cam" className="vm-plain-prose text-[var(--ink-secondary)]">{chapter.abstentionVi}</p>}
                  </>
                )}
              </section>
              {aiEnhancementPanel}
            </section>
            );
          }
          if (chapter.id === 'suc-khoe') return (
            <section key={chapter.id} data-testid="continuous-chapter-suc-khoe" aria-labelledby={chapterHeadingId} className={chapterClass}>
              {heading}
              <section data-testid="plain-life-card-suc-khoe" className="min-w-0 space-y-2">
                <p className="vm-plain-prose">Đây là khung tham chiếu văn hóa truyền thống; không dùng để chẩn đoán hay xác định bệnh.</p>
                {chapter.healthFactualVi
                  ? <p data-testid="health-cultural-facts" className="vm-plain-prose text-[var(--ink-secondary)]">{chapter.healthFactualVi}</p>
                  : chapter.healthBranchVi
                    ? <p data-testid="health-cultural-facts" className="vm-plain-prose text-[var(--ink-secondary)]">Cung Tật Ách nằm tại chi {chapter.healthBranchVi} trên lá số; đây chỉ là vị trí dữ kiện.</p>
                    : null}
                {chapter.abstentionVi && <p data-testid="chapter-abstention-suc-khoe" className="vm-plain-prose text-[var(--ink-secondary)]">{chapter.abstentionVi}</p>}
              </section>
            </section>
          );
          if (chapter.id === 'theo-nam') {
            const verifiedAnnualAgent =
              chapter.groundedReading?.mode === 'agent_verified' && chapter.groundedReading.verified
                ? chapter.groundedReading
                : undefined;
            return (
            <section key={chapter.id} data-testid="continuous-chapter-theo-nam" aria-labelledby={chapterHeadingId} className={chapterClass}>
              {heading}
              {verifiedAnnualAgent ? (
                <>
                  {verifiedAnnualAgent.draft.claims.length === 0 && chapter.annual?.positionText && (
                    <p data-testid="verified-annual-position" className="vm-plain-prose text-[var(--ink-secondary)]">
                      {chapter.annual.positionText}
                    </p>
                  )}
                  {renderVerifiedAgentReading(
                    verifiedAnnualAgent,
                    'chapter-abstention-theo-nam',
                    'Xem cơ sở đối chiếu Bát Tự (theo năm)',
                  )}
                </>
              ) : (
                <>
                  {chapter.annual?.reading ? <>
                    <p data-testid="annual-scope-reading" className="vm-plain-prose text-[var(--ink-secondary)]">{chapter.annual.reading}</p>
                    <details><summary className="vm-plain-link">Xem cơ sở vận hạn</summary><p className="vm-plain-prose">{chapter.annual.source}</p></details>
                  </> : chapter.annual?.positionText ? <p className="vm-plain-prose text-[var(--ink-secondary)]">{chapter.annual.positionText}</p> : null}
                  {chapter.annualFocus?.map((note) => (
                    <div key={`${note.scopeLabelVi}-${note.section}-${note.palace}`} data-testid={`annual-focus-source-${note.section}`} className="space-y-2">
                      <p className="text-sm font-medium text-[var(--ink-secondary)]">{note.placementVi}</p>
                      <p className="vm-plain-prose">{note.meaning}</p>
                      <details>
                        <summary className="vm-plain-link">Xem cơ sở {note.term} nhập hạn ({note.palace})</summary>
                        <div className="space-y-1 pt-1">
                          <p className="vm-plain-prose">{note.condition}. {note.source} Đây là diễn ý.</p>
                          <p className="vm-plain-prose text-[var(--ink-secondary)]">{note.flipConditionVi}</p>
                        </div>
                      </details>
                    </div>
                  ))}
                  {chapter.baziCrossCheck && renderExpandedBaziCrossCheck(
                    chapter.baziCrossCheck,
                    'Bát Tự — quan sát cùng chủ đề theo năm',
                    'annual',
                    'Xem cơ sở đối chiếu Bát Tự (theo năm)',
                  )}
                  {!chapter.supported && chapter.abstentionVi && <p data-testid="chapter-abstention-theo-nam" className="vm-plain-prose text-[var(--ink-secondary)]">{chapter.abstentionVi}</p>}
                </>
              )}
              {aiEnhancementPanel}
            </section>
            );
          }
          return null;
        })}
      </div>

      <div className="flex flex-wrap gap-4 border-t border-[var(--border-fine)] pt-4">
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
