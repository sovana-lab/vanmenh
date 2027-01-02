import { useMemo } from 'react';
import { BookOpen, ChevronDown, Clock } from 'lucide-react';
import type {
  GroundedTopicReading,
  TanBienBirthContextV2,
} from '../../../../../shared/contracts/index.js';
import { READING_CHAPTER_QA_TOPIC_IDS } from '../../../../../shared/contracts/index.js';
import type { ReadingModeId } from '../../lib/readingPrefs';
import type { WebExpertReportViewModel, WebFullBundle } from '../../types/viewModels';
import { openFloatingAiChat } from '../expert/floatingChatBus';
import { ChapterAiEnhancementPanel } from './ChapterAiEnhancementPanel';
import {
  ReadingAudioPlayer,
  buildChapterSpeechText,
  type DeepChapterDocumentV2,
} from './ReadingAudioPlayer';
import {
  TanBienBirthContextBlock,
  estimateChapterMinutes,
  formatCulturalScopeNote,
  renderInlineBold,
  splitParagraphs,
  verdictBadgeClass,
} from './plainReadingHelpers';

export function ChapterSection({
  chapter,
  index,
  tanBienBirthContext,
  groundedReading,
  enhanceToken,
  aiEnhancementAvailable,
  activeAudioId,
  onActiveAudioChange,
  audioResetKey,
  bundle,
  report,
  readingMode,
}: {
  chapter: DeepChapterDocumentV2;
  index: number;
  tanBienBirthContext?: TanBienBirthContextV2;
  groundedReading?: GroundedTopicReading;
  enhanceToken?: string;
  aiEnhancementAvailable?: boolean;
  activeAudioId: string | null;
  onActiveAudioChange: (id: string | null) => void;
  audioResetKey: string;
  bundle: WebFullBundle;
  report?: WebExpertReportViewModel;
  readingMode: ReadingModeId;
}) {
  const headingId = `continuous-chapter-heading-${chapter.id}`;
  const { provenance } = chapter;
  const chapterMinutes = estimateChapterMinutes(chapter);
  const chapterSpeechText = useMemo(() => buildChapterSpeechText(chapter), [chapter]);
  const leadParagraphs = useMemo(
    () =>
      splitParagraphs(
        readingMode === 'plain'
          ? (chapter.storyLeadVi ?? chapter.leadParagraphVi)
          : chapter.leadParagraphVi,
      ),
    [chapter.storyLeadVi, chapter.leadParagraphVi, readingMode],
  );
  const deepSections = useMemo(
    () =>
      (chapter.sections ?? []).filter(
        (sub) =>
          Boolean(sub.headingVi?.trim()) ||
          Boolean(sub.bodyVi?.trim()) ||
          Boolean(sub.highlightsVi && sub.highlightsVi.some((h) => h.trim().length > 0)),
      ),
    [chapter.sections],
  );
  const guidanceBullets = useMemo(
    () => (chapter.guidanceBulletsVi ?? []).map((item) => item.trim()).filter(Boolean),
    [chapter.guidanceBulletsVi],
  );

  const culturalScopeText = useMemo(
    () => (chapter.culturalScopeNoteVi ? formatCulturalScopeNote(chapter.culturalScopeNoteVi) : ''),
    [chapter.culturalScopeNoteVi],
  );

  return (
    <section
      id={`chapter-${chapter.id}`}
      data-chapter-id={chapter.id}
      data-testid={`continuous-chapter-${chapter.id}`}
      aria-labelledby={headingId}
      className="vm-chapter-section min-w-0 border-t border-[var(--border-fine)] pt-7"
    >
      <header className="vm-chapter-header">
        <div className="vm-chapter-header-main">
          <div className="vm-chapter-kicker">
            <span aria-hidden="true" className="vm-chapter-index mono">
              0{index + 1}
            </span>
            <span aria-hidden="true" className="vm-chapter-rule" />
            <span
              data-testid={`chapter-reading-time-${chapter.id}`}
              className="vm-chapter-time-pill"
            >
              <Clock size={12} aria-hidden="true" className="shrink-0" />
              <span>~{chapterMinutes} phút đọc</span>
            </span>
          </div>
          <h2 id={headingId} tabIndex={-1} className="vm-chapter-heading">
            {chapter.titleVi}
          </h2>
          {chapter.themeTitleVi && (
            <p className="vm-chapter-theme-title">{renderInlineBold(chapter.themeTitleVi)}</p>
          )}
        </div>

        <ReadingAudioPlayer
          id={`chapter-${chapter.id}`}
          label="Nghe chương này"
          text={chapterSpeechText}
          variant="compact"
          activeAudioId={activeAudioId}
          onActiveAudioChange={onActiveAudioChange}
          resetKey={audioResetKey}
          testId={`reading-audio-chapter-${chapter.id}`}
        />
      </header>

      {leadParagraphs.length > 0 && (
        <div className="vm-chapter-lead">
          {leadParagraphs.map((paragraph, pIdx) => (
            <p key={`lead-${chapter.id}-${pIdx}`} className="vm-plain-prose text-[var(--ink-deep)]">
              {renderInlineBold(paragraph)}
            </p>
          ))}
        </div>
      )}

      {deepSections.length > 0 && (
        <details
          open={readingMode === 'expert'}
          data-testid={`chapter-scholarly-details-${chapter.id}`}
          className="vm-chapter-scholarly-details"
        >
          <summary className="vm-plain-link vm-scholarly-fold-summary">
            <span>Xem lý giải chi tiết theo từng cung &amp; Bát Tự</span>
            <ChevronDown size={16} aria-hidden="true" className="vm-scholarly-fold-chevron shrink-0" />
          </summary>
          <div data-testid={`chapter-sections-${chapter.id}`} className="vm-chapter-subsections">
          {deepSections.map((sub) => {
            const paragraphs = splitParagraphs(sub.bodyVi);
            const highlights = (sub.highlightsVi ?? []).map((item) => item.trim()).filter(Boolean);
            return (
              <div
                key={sub.id}
                data-testid={`chapter-subsection-${chapter.id}-${sub.id}`}
                data-subsection-kind={sub.kind}
                className="vm-chapter-subsection"
              >
                {sub.headingVi && (
                  <h3 className="vm-chapter-subheading">{sub.headingVi}</h3>
                )}
                {paragraphs.length > 0 && (
                  <div className="vm-chapter-subsection-body">
                    {paragraphs.map((paragraph, pIdx) => (
                      <p
                        key={`${sub.id}-p-${pIdx}`}
                        className="vm-plain-prose text-[var(--ink-deep)]"
                      >
                        {renderInlineBold(paragraph)}
                      </p>
                    ))}
                  </div>
                )}
                {highlights.length > 0 && (
                  <ul
                    data-testid={`chapter-subsection-highlights-${chapter.id}-${sub.id}`}
                    className="vm-subsection-highlights"
                  >
                    {highlights.map((item, hIdx) => (
                      <li
                        key={`${sub.id}-h-${hIdx}`}
                        className="vm-plain-prose text-[var(--ink-secondary)]"
                      >
                        {renderInlineBold(item)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
          </div>
        </details>
      )}

      {culturalScopeText && (
        <p
          data-testid={`chapter-cultural-scope-${chapter.id}`}
          className="vm-cultural-scope-note m-0"
        >
          {culturalScopeText}
        </p>
      )}

      {chapter.baziBlock && (
        <div
          data-testid={`chapter-bazi-${chapter.id}`}
          className="vm-bazi-crosscheck-card"
          hidden={readingMode === 'plain'}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[13px] font-semibold uppercase tracking-wider text-[var(--astral-gold-ink)]">
              Đối chiếu Bát Tự độc lập
            </span>
            <span
              data-testid={`chapter-bazi-verdict-${chapter.id}`}
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[13px] font-semibold ${verdictBadgeClass(chapter.baziBlock.verdict)}`}
            >
              {chapter.baziBlock.verdictLabelVi}
            </span>
          </div>
          <div className="vm-bazi-body">
            <p className="vm-plain-prose text-[var(--ink-secondary)]">
              {chapter.baziBlock.summaryVi}
            </p>
            {chapter.baziBlock.comparisonSummaryVi && (
              <p className="vm-plain-prose text-[var(--ink-secondary)]">
                {chapter.baziBlock.comparisonSummaryVi}
              </p>
            )}
            <p className="vm-plain-prose text-[var(--ink-deep)]">
              {chapter.baziBlock.practicalShiftVi}
            </p>
            {chapter.baziBlock.dieuHauNoteVi && (
              <p
                data-testid={`chapter-dieu-hau-${chapter.id}`}
                className="vm-plain-prose text-[var(--ink-secondary)]"
              >
                <span className="font-semibold text-[var(--ink-deep)]">
                  Cân bằng khí hậu ngũ hành:{' '}
                </span>
                {chapter.baziBlock.dieuHauNoteVi}
              </p>
            )}
          </div>
        </div>
      )}

      {(chapter.practicalImplicationVi || guidanceBullets.length > 0) && (
        <div
          data-testid={`chapter-guidance-${chapter.id}`}
          className="vm-plain-action"
        >
          <p className="m-0 text-[13px] font-semibold uppercase tracking-wider text-[var(--vermilion-ink)]">
            Hàm ý thực tế
          </p>
          {chapter.practicalImplicationVi && (
            <p
              className="vm-plain-prose text-[var(--ink-deep)]"
              hidden={readingMode === 'plain'}
            >
              {chapter.practicalImplicationVi}
            </p>
          )}
          {guidanceBullets.length > 0 && (
            <ul
              data-testid={`chapter-guidance-bullets-${chapter.id}`}
              className="vm-guidance-list"
            >
              {guidanceBullets.map((bullet, bIdx) => (
                <li
                  key={`guidance-${chapter.id}-${bIdx}`}
                  className="vm-plain-prose text-[var(--ink-deep)]"
                >
                  {renderInlineBold(bullet)}
                </li>
              ))}
            </ul>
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
          <span>
            Cơ sở &amp; Nguồn{provenance.ruleCount > 0 ? ` (${provenance.ruleCount} quy tắc)` : ''}
          </span>
        </summary>
        <div className="space-y-3 pt-2 pb-1 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {provenance.rules.length > 0 && (
            <ul className="vm-provenance-rule-list m-0 list-none p-0">
              {provenance.rules.map((rule) => (
                <li
                  key={rule.ruleId}
                  data-rule-id={rule.ruleId}
                  className="vm-provenance-rule-item"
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
                    <p className="vm-provenance-inline-note m-0 text-[13px] text-[var(--ink-secondary)]">
                      {rule.toanThuNoteVi}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}

          {provenance.baziBasis && (
            <div className="vm-provenance-bazi-note">
              <p className="m-0 text-[13px] font-semibold uppercase tracking-wider text-[var(--astral-gold-ink)]">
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
            <div className="space-y-2">
              <p className="m-0 text-[13px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Trích đoạn cổ thư tham khảo ({provenance.supportingExcerpts.length})
              </p>
              {provenance.supportingExcerpts.map((ex) => (
                <div
                  key={ex.excerptId}
                  className="vm-provenance-excerpt"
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

      {chapter.topic &&
        ((bundle && report) || (aiEnhancementAvailable && groundedReading)) && (
        <ChapterAiEnhancementPanel
          key={`${chapter.topic}:${enhanceToken ?? ''}`}
          topic={chapter.topic}
          chapterLabelVi={chapter.titleVi}
          reading={groundedReading}
          enhanceToken={enhanceToken}
          aiEnhancementAvailable={aiEnhancementAvailable}
          bundle={bundle}
          report={report}
          chapterId={chapter.id}
          readingMode={readingMode}
        />
      )}

      {(chapter.followUpQuestionsVi ?? []).slice(0, 3).length > 0 && (
        <section
          data-testid={`chapter-follow-ups-${chapter.id}`}
          className="vm-chapter-follow-ups"
          aria-label="Câu hỏi gợi ý về chương này"
        >
          <h3>Câu hỏi gợi ý về chương này:</h3>
          <div className="vm-follow-up-chip-list">
            {(chapter.followUpQuestionsVi ?? []).slice(0, 3).map((question) => (
              <button
                type="button"
                key={question}
                className="vm-follow-up-chip min-h-[44px]"
                onClick={() =>
                  openFloatingAiChat({
                    prefillQuestion: question,
                    topicId: READING_CHAPTER_QA_TOPIC_IDS[chapter.id],
                    chapterTitleVi: chapter.themeTitleVi ?? chapter.titleVi,
                    autoSend: true,
                  })
                }
              >
                {question.replace(/\*\*/g, '')}
              </button>
            ))}
          </div>
        </section>
      )}
    </section>
  );
}
