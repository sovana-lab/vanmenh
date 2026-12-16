import { BookOpen, Compass, Grid2X2, Layers } from 'lucide-react';
import type {
  ChapterBaziBlockV2,
  ChapterDocumentV2,
  DateReadingV2,
  GroundedTopicReading,
  ReadingDocumentV2,
  TanBienBirthContextV2,
} from '../../../../../shared/contracts/index.js';
import { describeBirthHour } from '../../lib/textDossier';
import type { BirthProfileState } from '../../lib/urlState';
import type { WebFullBundle } from '../../types/viewModels';
import { InlineStarRatingBar, type FeedbackChartContext } from '../FeedbackWidget';
import { ChapterAiEnhancementPanel } from './ChapterAiEnhancementPanel';
import './plainReading.css';

export interface PlainReadingViewProps {
  profile: BirthProfileState;
  bundle: WebFullBundle;
  isInvariantBundle: boolean;
  feedbackChartContext: FeedbackChartContext | null;
  onOpenBoard: (branchIndex?: number) => void;
  onOpenBaziLiuyao: () => void;
  onOpenRectification: () => void;
}

const COLUMN_CLASS =
  'mx-auto w-full max-w-[760px] space-y-6 px-4 pt-5 pb-10 sm:px-6 sm:py-8 text-[var(--ink-deep)] [overflow-wrap:anywhere]';
const EYEBROW_CLASS =
  'text-[13px] font-semibold uppercase tracking-[0.1em] text-[var(--astral-gold-ink)]';

function verdictBadgeClass(verdict: ChapterBaziBlockV2['verdict']): string {
  if (verdict === 'cung_huong') {
    return 'border-[var(--jade-border)] bg-[var(--jade-soft)] text-[var(--jade-ink)]';
  }
  if (verdict === 'khac_huong') {
    return 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]';
  }
  return 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]';
}

function buildFallbackDateReading(bundle: WebFullBundle): DateReadingV2 {
  const pillars = (bundle.bazi?.pillars ?? [])
    .slice(0, 3)
    .filter((p) => p.stemVi && p.branchVi)
    .map((p) => ({
      roleVi: p.roleVi,
      stemVi: p.stemVi,
      branchVi: p.branchVi,
      labelVi: `${p.stemVi} ${p.branchVi}`,
      napAmVi: p.napAmVi || undefined,
    }));

  return {
    headlineVi: 'Bạn có thể đọc gì từ ngày sinh?',
    explanationVi:
      'Giờ sinh chưa được xác nhận nên hệ thống dùng 12 giờ làm mốc tính tham khảo, không coi đó là giờ sinh của bạn; chỉ hiển thị 3 trụ Năm – Tháng – Ngày và quan sát từ ngày sinh, không suy diễn 12 cung Tử Vi hay tự chọn giờ sinh. Nếu sinh gần thời điểm chuyển tiết khí hoặc gần 23 giờ, trụ tháng hoặc trụ ngày có thể thay đổi.',
    pillars,
    dayMasterVi: bundle.bazi?.dayMasterStemVi
      ? `${bundle.bazi.dayMasterStemVi} (${bundle.bazi.dayMasterElement})`
      : undefined,
    dayOnlyBaziNotesVi: [],
    dieuHauNoteVi: bundle.bazi?.dieuHauSummaryVi || undefined,
    hourRectificationHintVi:
      'Nếu bạn có giấy khai sinh, sổ khám hoặc khoảng giờ người nhà nhớ, bạn có thể mở mục Kiểm tra giờ sinh để đối chiếu.',
  };
}

function TanBienBirthContextBlock({
  context,
  testId,
}: {
  context: TanBienBirthContextV2;
  testId: string;
}) {
  if (!context.items.length && !context.seasonVi && !context.napAmVi) return null;
  return (
    <section
      data-testid={testId}
      className="space-y-2.5 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4"
    >
      <h3 className="m-0 font-display text-base font-bold text-[var(--ink-deep)]">
        Bối cảnh Bản Mệnh và Mùa sinh (Tử Vi Đẩu Số Tân Biên)
      </h3>
      {(context.seasonVi || context.napAmVi) && (
        <p className="m-0 text-sm text-[var(--ink-secondary)]">
          {[context.seasonVi, context.napAmVi].filter(Boolean).join(' · ')}
        </p>
      )}
      {context.items.length > 0 && (
        <ul className="m-0 list-disc space-y-1.5 pl-5">
          {context.items.map((item) => (
            <li
              key={`${item.section}-${item.labelVi}`}
              className="vm-plain-prose text-[var(--ink-secondary)]"
            >
              <span className="font-semibold text-[var(--ink-deep)]">{item.labelVi}: </span>
              {item.detailVi}{' '}
              <span className="text-[13px] text-[var(--ink-muted)]">({item.sourceVi})</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function DateReading({
  bundle,
  doc,
  onOpenRectification,
  onOpenBaziLiuyao,
}: {
  bundle: WebFullBundle;
  doc?: ReadingDocumentV2;
  onOpenRectification: () => void;
  onOpenBaziLiuyao: () => void;
}) {
  const dateReading = doc?.dateReading ?? buildFallbackDateReading(bundle);

  return (
    <article data-testid="plain-reading-view" aria-label="Đọc theo ngày sinh" className={COLUMN_CLASS}>
      <header data-testid="date-reading-hero" className="space-y-3">
        <span className={EYEBROW_CLASS}>Khi chưa rõ giờ sinh</span>
        <h1 className="vm-plain-heading">{dateReading.headlineVi}</h1>
        <p className="vm-plain-prose text-[var(--ink-secondary)]">{dateReading.explanationVi}</p>
      </header>

      <section data-testid="plain-three-pillars" className="vm-plain-action space-y-2">
        {dateReading.pillars.length > 0 ? (
          <dl className="vm-plain-prose m-0">
            {dateReading.pillars.map((pillar) => (
              <div key={pillar.roleVi} className="flex flex-wrap gap-x-4 gap-y-1 py-1">
                <dt className="w-16 shrink-0 font-semibold text-[var(--ink-deep)]">
                  {pillar.roleVi}
                </dt>
                <dd className="m-0 text-[var(--ink-secondary)]">
                  <span className="font-semibold text-[var(--ink-deep)]">{pillar.labelVi}</span>
                  {pillar.napAmVi ? ` · ${pillar.napAmVi}` : ''}
                </dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="vm-plain-prose m-0">
            Chưa đủ dữ liệu để đọc cả ba mốc. Bạn có thể kiểm tra lại ngày sinh trong hồ sơ.
          </p>
        )}
        {!dateReading.explanationVi.includes('12 giờ làm mốc tính tham khảo') && (
          <p className="m-0 text-[13px] leading-relaxed text-[var(--ink-muted)]">
            Giờ sinh chưa được xác nhận nên 3 trụ trên dùng 12 giờ làm mốc tính tham khảo; nếu sinh
            sát thời điểm chuyển tiết khí hoặc gần 23 giờ, trụ tháng hoặc trụ ngày có thể khác.
          </p>
        )}
      </section>

      {(dateReading.dayOnlyBaziNotesVi.length > 0 || dateReading.dieuHauNoteVi) && (
        <section
          data-testid="date-only-bazi-observations"
          className="space-y-3 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4"
        >
          <h2 className="m-0 font-display text-base font-bold text-[var(--ink-deep)]">
            Quan sát Bát Tự từ 3 trụ đã biết
          </h2>
          {dateReading.dayOnlyBaziNotesVi.length > 0 && (
            <ul className="m-0 list-disc space-y-2 pl-5">
              {dateReading.dayOnlyBaziNotesVi.map((note, idx) => (
                <li key={`day-bazi-${idx}`} className="vm-plain-prose text-[var(--ink-secondary)]">
                  {note}
                </li>
              ))}
            </ul>
          )}
          {dateReading.dieuHauNoteVi && (
            <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">
              <span className="font-semibold text-[var(--ink-deep)]">
                Cân bằng khí hậu ngũ hành:{' '}
              </span>
              {dateReading.dieuHauNoteVi}
            </p>
          )}
          {dateReading.dayMasterVi && (
            <details className="vm-provenance-drawer">
              <summary className="vm-plain-link">
                <BookOpen size={15} aria-hidden="true" className="shrink-0" />
                <span>Cơ sở học thuật Bát Tự (3 trụ)</span>
              </summary>
              <div className="space-y-1 pt-2 pb-1 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                <p className="m-0">
                  <strong className="text-[var(--ink-deep)]">Nhật Chủ:</strong> {dateReading.dayMasterVi}
                </p>
                <p className="m-0 text-[var(--ink-muted)]">
                  Nguồn tham chiếu: Tử Bình Chân Thuyên · Cùng Thông Bảo Giám (chế độ 3 trụ chưa khóa giờ).
                </p>
              </div>
            </details>
          )}
        </section>
      )}

      {dateReading.tanBienBirthContext && (
        <TanBienBirthContextBlock
          context={dateReading.tanBienBirthContext}
          testId="date-only-tan-bien-context"
        />
      )}

      <p className="vm-plain-prose text-[var(--ink-secondary)]">
        {dateReading.hourRectificationHintVi}
      </p>

      <div className="flex flex-wrap gap-4">
        <button type="button" onClick={onOpenRectification} className="vm-plain-link">
          <Compass size={17} aria-hidden="true" />
          <span>Kiểm tra giờ sinh</span>
        </button>
        <button type="button" onClick={onOpenBaziLiuyao} className="vm-plain-link">
          <Layers size={16} aria-hidden="true" />
          <span>Xem Bát Tự theo ngày sinh</span>
        </button>
      </div>

      {doc?.methodologyFooterVi && (
        <footer
          data-testid="plain-methodology-footer"
          className="border-t border-[var(--border-fine)] pt-4 text-[13px] leading-relaxed text-[var(--ink-muted)]"
        >
          {doc.methodologyFooterVi}
        </footer>
      )}
    </article>
  );
}

function ChapterSection({
  chapter,
  index,
  tanBienBirthContext,
  groundedReading,
  enhanceToken,
  aiEnhancementAvailable,
}: {
  chapter: ChapterDocumentV2;
  index: number;
  tanBienBirthContext?: TanBienBirthContextV2;
  groundedReading?: GroundedTopicReading;
  enhanceToken?: string;
  aiEnhancementAvailable?: boolean;
}) {
  const headingId = `continuous-chapter-heading-${chapter.id}`;
  const { provenance } = chapter;

  return (
    <section
      id={`chapter-${chapter.id}`}
      data-testid={`continuous-chapter-${chapter.id}`}
      aria-labelledby={headingId}
      className="min-w-0 scroll-mt-20 space-y-3.5 border-t border-[var(--border-fine)] pt-6"
    >
      <div className="flex items-baseline gap-2.5">
        <span
          aria-hidden="true"
          className="mono text-[13px] font-semibold text-[var(--astral-gold-ink)]"
        >
          0{index + 1}
        </span>
        <h2 id={headingId} className="m-0 font-display text-xl font-bold text-[var(--ink-deep)]">
          {chapter.titleVi}
        </h2>
      </div>

      {chapter.leadParagraphVi && (
        <p className="m-0 vm-plain-prose text-[var(--ink-deep)]">{chapter.leadParagraphVi}</p>
      )}

      {chapter.practicalImplicationVi && (
        <div className="vm-plain-action">
          <p className="m-0 text-[13px] font-semibold uppercase tracking-wider text-[var(--astral-gold-ink)] mb-1">
            Hàm ý thực tế
          </p>
          <p className="m-0 vm-plain-prose text-[var(--ink-deep)]">
            {chapter.practicalImplicationVi}
          </p>
        </div>
      )}

      {chapter.culturalScopeNoteVi && (
        <p
          data-testid={`chapter-cultural-scope-${chapter.id}`}
          className="m-0 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-recessed)]/70 px-3.5 py-2.5 text-sm leading-relaxed text-[var(--ink-secondary)]"
        >
          {chapter.culturalScopeNoteVi}
        </p>
      )}

      {chapter.baziBlock && (
        <div
          data-testid={`chapter-bazi-${chapter.id}`}
          className="space-y-2 rounded-xl border border-[var(--border-fine)] bg-[var(--bg-surface)] p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Đối chiếu Bát Tự độc lập
            </span>
            <span
              data-testid={`chapter-bazi-verdict-${chapter.id}`}
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[13px] font-semibold ${verdictBadgeClass(chapter.baziBlock.verdict)}`}
            >
              {chapter.baziBlock.verdictLabelVi}
            </span>
          </div>
          <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">
            {chapter.baziBlock.summaryVi}
          </p>
          {chapter.baziBlock.comparisonSummaryVi && (
            <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">
              {chapter.baziBlock.comparisonSummaryVi}
            </p>
          )}
          <p className="m-0 vm-plain-prose text-[var(--ink-deep)]">
            {chapter.baziBlock.practicalShiftVi}
          </p>
          {chapter.baziBlock.dieuHauNoteVi && (
            <p
              data-testid={`chapter-dieu-hau-${chapter.id}`}
              className="m-0 vm-plain-prose text-[var(--ink-secondary)]"
            >
              <span className="font-semibold text-[var(--ink-deep)]">
                Cân bằng khí hậu ngũ hành:{' '}
              </span>
              {chapter.baziBlock.dieuHauNoteVi}
            </p>
          )}
        </div>
      )}

      {chapter.abstentionVi && (
        <p
          data-testid={`chapter-abstention-${chapter.id}`}
          className="m-0 vm-plain-prose text-[var(--ink-secondary)]"
        >
          {chapter.abstentionVi}
        </p>
      )}

      {chapter.id === 'ban-than' && tanBienBirthContext && (
        <TanBienBirthContextBlock
          context={tanBienBirthContext}
          testId="ban-than-tan-bien-birth-context"
        />
      )}

      <details
        data-testid={`chapter-provenance-${chapter.id}`}
        className="vm-provenance-drawer"
      >
        <summary className="vm-plain-link">
          <BookOpen size={15} aria-hidden="true" className="shrink-0" />
          <span>Cơ sở &amp; Nguồn ({provenance.ruleCount} quy tắc)</span>
        </summary>
        <div className="space-y-3 pt-2 pb-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {provenance.rules.length > 0 && (
            <ul className="m-0 list-none space-y-2.5 p-0">
              {provenance.rules.map((rule) => (
                <li
                  key={rule.ruleId}
                  data-rule-id={rule.ruleId}
                  className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] p-3 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-semibold text-[var(--ink-deep)]">
                      {rule.term}
                      {rule.isBorrowed ? ' (mượn đối cung)' : ''}
                    </span>
                    <span className="mono text-[13px] text-[var(--ink-muted)]">
                      {rule.section} · {rule.sourceLabelVi}
                    </span>
                  </div>
                  <p className="m-0 text-[13px] font-medium text-[var(--ink-secondary)]">
                    {rule.placementVi}
                  </p>
                  <p className="m-0 text-sm text-[var(--ink-deep)]">{rule.meaningVi}</p>
                  {rule.practicalCueVi && (
                    <p className="m-0 text-[13px] text-[var(--ink-secondary)]">{rule.practicalCueVi}</p>
                  )}
                  <p className="m-0 text-[13px] text-[var(--ink-muted)]">{rule.flipConditionVi}</p>
                  {rule.toanThuNoteVi && (
                    <p className="m-0 rounded border border-[var(--border-fine)] bg-[var(--bg-recessed)] px-2 py-1 text-[13px] text-[var(--ink-secondary)]">
                      {rule.toanThuNoteVi}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}

          {provenance.baziBasis && (
            <div className="rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] p-3 space-y-1">
              <p className="m-0 text-[13px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Cơ sở Bát Tự ({provenance.baziBasis.sourceVi})
              </p>
              <p className="m-0 text-sm text-[var(--ink-deep)]">{provenance.baziBasis.summaryVi}</p>
              <p className="m-0 text-[13px] text-[var(--ink-muted)]">
                {provenance.baziBasis.flipConditionVi}
              </p>
              {provenance.baziBasis.dieuHauSourceVi && (
                <p className="m-0 text-[13px] text-[var(--ink-muted)]">
                  Điều Hậu: {provenance.baziBasis.dieuHauSourceVi}
                </p>
              )}
            </div>
          )}

          {provenance.supportingExcerpts.length > 0 && (
            <div className="space-y-1.5">
              <p className="m-0 text-[13px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Trích đoạn cổ thư tham khảo ({provenance.supportingExcerpts.length})
              </p>
              {provenance.supportingExcerpts.map((ex) => (
                <div
                  key={ex.excerptId}
                  className="rounded-lg border border-dashed border-[var(--border-fine)] bg-[var(--bg-recessed)]/60 p-2.5 space-y-0.5"
                >
                  <p className="m-0 text-[13px] font-semibold text-[var(--ink-deep)]">
                    {ex.sourceLabelVi} — {ex.locatorVi}
                  </p>
                  <p className="m-0 text-[13px] text-[var(--ink-secondary)]">{ex.excerptVi}</p>
                </div>
              ))}
            </div>
          )}

          {provenance.rules.length === 0 &&
            !provenance.baziBasis &&
            provenance.supportingExcerpts.length === 0 && (
              <p className="m-0 text-[13px] text-[var(--ink-muted)]">
                Chưa có quy tắc chi tiết khớp trong bộ nguồn hiện tại cho chương này.
              </p>
            )}
        </div>
      </details>

      {aiEnhancementAvailable && chapter.topic && groundedReading && (
        <ChapterAiEnhancementPanel
          key={`${chapter.topic}:${enhanceToken ?? ''}`}
          topic={chapter.topic}
          chapterLabelVi={chapter.titleVi}
          reading={groundedReading}
          enhanceToken={enhanceToken}
          aiEnhancementAvailable={aiEnhancementAvailable}
        />
      )}
    </section>
  );
}

export function PlainReadingView(props: PlainReadingViewProps) {
  const {
    profile,
    bundle,
    isInvariantBundle,
    feedbackChartContext,
    onOpenBoard,
    onOpenBaziLiuyao,
    onOpenRectification,
  } = props;

  const doc = bundle.readingDocument;
  const isDateOnly =
    isInvariantBundle ||
    bundle.activeSheet.isInvariantMasked ||
    bundle.effectiveShichenBranch === null ||
    bundle.activeSheet.palacesByBranch.length < 12 ||
    (!profile.hasBirthTime && profile.lockedShichenBranch === null) ||
    (profile.hourCertaintyMode === 'UNKNOWN' && profile.lockedShichenBranch === null) ||
    doc?.mode === 'date_only';

  if (isDateOnly) {
    return (
      <DateReading
        bundle={bundle}
        doc={doc}
        onOpenRectification={onOpenRectification}
        onOpenBaziLiuyao={onOpenBaziLiuyao}
      />
    );
  }

  if (!doc) {
    return (
      <article data-testid="plain-reading-view" aria-label="Luận giải" className={COLUMN_CLASS}>
        <header data-testid="plain-hero-verdict" className="space-y-3">
          <p className={EYEBROW_CLASS}>Luận lá số</p>
          <h1 className="vm-plain-heading">Lá số {bundle.activeSheet.cucNameVi}</h1>
          <p className="vm-plain-prose text-[var(--ink-secondary)]">
            Bài luận giải 6 chương đang chờ dữ liệu từ máy chủ. Bạn vẫn có thể xem Toàn bàn 12 cung
            hoặc bảng Tứ Trụ Bát Tự ngay bên dưới.
          </p>
        </header>
        {bundle.activeSheet.silo !== 'nam-phai' && (
          <section
            data-testid="plain-silo-scope-note"
            aria-label="Phạm vi nguồn theo hệ phái"
            className="space-y-2 rounded-xl border border-[var(--astral-gold-border)] bg-[var(--bg-surface)] p-4"
          >
            <p className="m-0 text-sm font-semibold text-[var(--ink-deep)]">
              Đang xem hệ phái {bundle.activeSheet.siloLabelVi}
            </p>
            <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">
              Bài luận 6 chương sâu hiện đối chiếu trực tiếp từ Tử Vi Đẩu Số Tân Biên (Nam Phái) và
              không trộn quy tắc chéo sang hệ phái khác. Bạn có thể xem chi tiết 12 cung trên Toàn
              bàn hoặc mở phần Bát Tự độc lập.
            </p>
          </section>
        )}
        <div className="flex flex-wrap gap-4">
          <button type="button" onClick={() => onOpenBoard()} className="vm-plain-link">
            <Grid2X2 size={16} aria-hidden="true" />
            <span>Mở Toàn bàn 12 cung</span>
          </button>
          <button type="button" onClick={onOpenBaziLiuyao} className="vm-plain-link">
            <Layers size={16} aria-hidden="true" />
            <span>Xem Bát Tự</span>
          </button>
        </div>
      </article>
    );
  }

  const birthHour = describeBirthHour(profile);
  const takeaways = doc.hero.keyTakeawaysVi.slice(0, 3);

  return (
    <article data-testid="plain-reading-view" aria-label="Luận giải" className={COLUMN_CLASS}>
      <div data-testid="plain-quick-read" className="space-y-5">
        <header data-testid="plain-hero-verdict" className="space-y-3">
          <p className={EYEBROW_CLASS}>Luận lá số</p>
          {!birthHour.showClock && (
            <p className="m-0 text-sm text-[var(--ink-secondary)]">{birthHour.label}</p>
          )}
          <h1 className="vm-plain-heading">{doc.hero.headlineVi}</h1>
          {doc.hero.subtitleVi && (
            <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">{doc.hero.subtitleVi}</p>
          )}
          {doc.hero.chartBasisMetaVi && (
            <p
              data-testid="plain-hero-basis-meta"
              className="m-0 rounded-lg border border-[var(--border-fine)] bg-[var(--bg-surface)] px-3.5 py-2 text-[13px] font-medium text-[var(--ink-secondary)]"
            >
              {doc.hero.chartBasisMetaVi}
            </p>
          )}
        </header>

        {takeaways.length > 0 && (
          <ol
            aria-label="Điểm nổi bật"
            data-testid="plain-hero-takeaways"
            className="m-0 list-none space-y-2.5 p-0"
          >
            {takeaways.map((point, index) => (
              <li key={`${index}-${point}`} className="flex items-baseline gap-3">
                <span
                  aria-hidden="true"
                  className="mono shrink-0 whitespace-nowrap text-[13px] font-semibold text-[var(--astral-gold-ink)]"
                >
                  0{index + 1}
                </span>
                <span className="vm-plain-prose text-[var(--ink-secondary)]">{point}</span>
              </li>
            ))}
          </ol>
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <button type="button" onClick={() => onOpenBoard()} className="vm-plain-link">
            <Grid2X2 size={16} aria-hidden="true" />
            <span>Mở Toàn bàn 12 cung</span>
          </button>
          <button type="button" onClick={onOpenBaziLiuyao} className="vm-plain-link">
            <Layers size={16} aria-hidden="true" />
            <span>Xem Bát Tự</span>
          </button>
        </div>
      </div>

      {(doc.siloBoundaryNoteVi || doc.silo !== 'nam-phai') && (
        <section
          data-testid="plain-silo-scope-note"
          aria-label="Phạm vi nguồn theo hệ phái"
          className="space-y-2 rounded-xl border border-[var(--astral-gold-border)] bg-[var(--bg-surface)] p-4"
        >
          <p className="m-0 text-sm font-semibold text-[var(--ink-deep)]">
            Đang xem hệ phái {bundle.activeSheet.siloLabelVi}
          </p>
          <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">
            {doc.siloBoundaryNoteVi ??
              'Bài luận 6 chương sâu hiện đối chiếu trực tiếp từ Tử Vi Đẩu Số Tân Biên (Nam Phái) và không trộn quy tắc chéo sang hệ phái khác. Bạn có thể xem chi tiết 12 cung trên Toàn bàn hoặc mở phần Bát Tự độc lập.'}
          </p>
        </section>
      )}

      {doc.chapters.length > 0 && (
        <nav
          data-testid="plain-chapter-nav"
          aria-label="Mục lục 6 chương"
          className="vm-chapter-nav"
        >
          {doc.chapters.map((chapter, idx) => (
            <a
              key={chapter.id}
              href={`#chapter-${chapter.id}`}
              className="vm-chapter-jump-link"
            >
              <span className="mono text-[12px] text-[var(--astral-gold-ink)]">0{idx + 1}</span>
              <span>{chapter.titleVi}</span>
            </a>
          ))}
        </nav>
      )}

      <div data-testid="plain-life-cards-grid" className="space-y-8">
        {doc.chapters.map((chapter, index) => (
          <ChapterSection
            key={chapter.id}
            chapter={chapter}
            index={index}
            tanBienBirthContext={chapter.id === 'ban-than' ? doc.tanBienBirthContext : undefined}
            groundedReading={chapter.topic ? bundle.groundedReadings?.[chapter.topic] : undefined}
            enhanceToken={bundle.enhanceToken}
            aiEnhancementAvailable={bundle.aiEnhancementAvailable}
          />
        ))}
      </div>

      {doc.methodologyFooterVi && (
        <footer
          data-testid="plain-methodology-footer"
          className="border-t border-[var(--border-fine)] pt-5 text-[13px] leading-relaxed text-[var(--ink-muted)]"
        >
          {doc.methodologyFooterVi}
        </footer>
      )}

      <InlineStarRatingBar chartContext={feedbackChartContext} />
    </article>
  );
}
