import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BookOpen, ChevronDown, Clock, Compass, Grid2X2, Layers } from 'lucide-react';
import type {
  ChapterBaziBlockV2,
  DateReadingV2,
  GroundedTopicReading,
  ReadingChapterId,
  ReadingDocumentV2,
  TanBienBirthContextV2,
} from '../../../../../shared/contracts/index.js';
import { READING_CHAPTER_QA_TOPIC_IDS } from '../../../../../shared/contracts/index.js';
import { describeBirthHour } from '../../lib/textDossier';
import { sacredAudio } from '../../lib/sacredAudio';
import type { ActiveSiloMode, BirthProfileState } from '../../lib/urlState';
import type { ReadingModeId } from '../../lib/readingPrefs';
import type { WebExpertReportViewModel, WebFullBundle } from '../../types/viewModels';
import { emitTienSinhMood, type TienSinhMood } from '../companion/tienSinhBus';
import { InlineStarRatingBar, type FeedbackChartContext } from '../FeedbackWidget';
import { SchoolSwitcherBar } from '../studio/SchoolSwitcherBar';
import { GlossaryText } from '../ui/GlossaryText';
import { openFloatingAiChat } from '../expert/floatingChatBus';
import { ChapterAiEnhancementPanel } from './ChapterAiEnhancementPanel';
import {
  ReadingAudioPlayer,
  buildChapterSpeechText,
  buildDateReadingSpeechText,
  buildFullReadingSpeechText,
  type DeepChapterDocumentV2,
} from './ReadingAudioPlayer';
import './plainReading.css';

export interface PlainReadingViewProps {
  profile: BirthProfileState;
  bundle: WebFullBundle;
  isInvariantBundle: boolean;
  feedbackChartContext: FeedbackChartContext | null;
  onOpenBoard: (branchIndex?: number) => void;
  onOpenBaziLiuyao: () => void;
  onOpenRectification: () => void;
  report?: WebExpertReportViewModel;
  readingMode?: ReadingModeId;
  onReadingModeChange?: (mode: ReadingModeId) => void;
  onChangeSilo?: (silo: ActiveSiloMode) => void;
  onOpenSchoolCompare?: () => void;
  initialChapterId?: ReadingChapterId | null;
  onConsumeInitialChapter?: () => void;
}

const COLUMN_CLASS =
  'mx-auto w-full max-w-[760px] space-y-4 px-4 pt-3 pb-24 sm:px-6 sm:pt-5 sm:pb-12 text-[var(--ink-deep)] [overflow-wrap:anywhere]';
const EYEBROW_CLASS =
  'text-[13px] font-semibold uppercase tracking-[0.1em] text-[var(--astral-gold-ink)]';

const CHAPTER_NAV_SHORT_LABELS: Readonly<Record<ReadingChapterId, string>> = {
  'ban-than': 'Bản thân',
  nghe: 'Học & Nghề',
  'tai-dien': 'Tiền & Nhà',
  'tinh-cam': 'Tình cảm',
  'tat-ach': 'Dưỡng sinh',
  'theo-nam': 'Vận năm',
};

const CHAPTER_COMPANION_HINTS: Readonly<
  Record<ReadingChapterId, { mood: TienSinhMood; message: string }>
> = {
  'ban-than': {
    mood: 'explaining',
    message: 'Bản thân: nắm rõ thế mạnh tự nhiên trước khi chọn nhịp đi.',
  },
  nghe: {
    mood: 'auspicious',
    message: 'Học & Nghề: chọn môi trường hợp khí chất giúp bạn đi đường dài vững hơn.',
  },
  'tai-dien': {
    mood: 'explaining',
    message: 'Tiền & Nhà: giữ nhịp tích lũy đều tay quan trọng hơn những cú bứt tốc vội.',
  },
  'tinh-cam': {
    mood: 'explaining',
    message: 'Tình cảm: lắng nghe nhịp đối thoại giúp hai người dễ đồng hành lâu bền.',
  },
  'tat-ach': {
    mood: 'caution',
    message: 'Dưỡng sinh: chú ý giấc ngủ và nhịp nghỉ sớm để giữ nền năng lượng bền.',
  },
  'theo-nam': {
    mood: 'auspicious',
    message: 'Vận năm: xem như dự báo thời tiết để chủ động chuẩn bị trước mỗi chặng.',
  },
};

function playPaperTurnSafe(): void {
  sacredAudio.playPaperTurn();
}

const FNV1A_OFFSET_BASIS = 0x811c9dc5;
const FNV1A_PRIME = 0x01000193;

function fnv1aUpdate(hash: number, value: string | number | undefined | null): number {
  let h = hash;
  const text = value == null ? '' : String(value);
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    h ^= code & 0xff;
    h = Math.imul(h, FNV1A_PRIME);
    if (code > 0xff) {
      h ^= (code >>> 8) & 0xff;
      h = Math.imul(h, FNV1A_PRIME);
    }
  }
  // Field delimiter prevents boundary collisions (e.g. ["ab","c"] vs ["a","bc"]).
  h ^= 0x1f;
  return Math.imul(h, FNV1A_PRIME);
}

function fnv1aUpdateList(hash: number, items: readonly string[] | undefined): number {
  let h = fnv1aUpdate(hash, items ? items.length : 0);
  if (!items) return h;
  for (let i = 0; i < items.length; i += 1) {
    h = fnv1aUpdate(h, items[i]);
  }
  return h;
}

export function computeReadingContentFingerprint(
  doc: ReadingDocumentV2 | undefined,
  bundle: WebFullBundle,
  isDateOnly: boolean,
): string {
  let h = FNV1A_OFFSET_BASIS;

  if (isDateOnly) {
    const dateReading = doc?.dateReading ?? buildFallbackDateReading(bundle);
    h = fnv1aUpdate(h, 'date_only');
    h = fnv1aUpdate(h, doc?.silo ?? bundle.activeSheet.silo);
    h = fnv1aUpdate(h, doc?.targetYear);
    h = fnv1aUpdate(h, dateReading.headlineVi);
    h = fnv1aUpdate(h, dateReading.explanationVi);
    h = fnv1aUpdate(h, dateReading.dayMasterVi);
    h = fnv1aUpdateList(h, dateReading.dayOnlyBaziNotesVi);
    h = fnv1aUpdate(h, dateReading.dieuHauNoteVi);
    h = fnv1aUpdate(h, dateReading.hourRectificationHintVi);
    h = fnv1aUpdate(h, dateReading.pillars.length);
    for (let i = 0; i < dateReading.pillars.length; i += 1) {
      const pillar = dateReading.pillars[i]!;
      h = fnv1aUpdate(h, pillar.roleVi);
      h = fnv1aUpdate(h, pillar.labelVi);
      h = fnv1aUpdate(h, pillar.napAmVi);
    }
    if (dateReading.tanBienBirthContext) {
      h = fnv1aUpdate(h, dateReading.tanBienBirthContext.seasonVi);
      h = fnv1aUpdate(h, dateReading.tanBienBirthContext.napAmVi);
      h = fnv1aUpdate(h, dateReading.tanBienBirthContext.items.length);
      for (let i = 0; i < dateReading.tanBienBirthContext.items.length; i += 1) {
        const item = dateReading.tanBienBirthContext.items[i]!;
        h = fnv1aUpdate(h, item.section);
        h = fnv1aUpdate(h, item.labelVi);
        h = fnv1aUpdate(h, item.detailVi);
      }
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  if (!doc) {
    h = fnv1aUpdate(h, 'pending');
    h = fnv1aUpdate(h, bundle.activeSheet.silo);
    h = fnv1aUpdate(h, bundle.activeSheet.cucNameVi);
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  h = fnv1aUpdate(h, doc.mode);
  h = fnv1aUpdate(h, doc.silo);
  h = fnv1aUpdate(h, doc.targetYear);
  h = fnv1aUpdate(h, doc.ruleVersion);
  h = fnv1aUpdate(h, doc.hero.headlineVi);
  h = fnv1aUpdate(h, doc.hero.subtitleVi);
  h = fnv1aUpdate(h, doc.hero.chartBasisMetaVi);
  h = fnv1aUpdate(h, doc.hero.verdictHeadlineVi);
  h = fnv1aUpdateList(h, doc.hero.keyTakeawaysVi);
  if (doc.hero.quickFacts) {
    h = fnv1aUpdate(h, doc.hero.quickFacts.length);
    for (const fact of doc.hero.quickFacts) {
      h = fnv1aUpdate(h, fact.labelVi);
      h = fnv1aUpdate(h, fact.valueVi);
    }
  }
  h = fnv1aUpdate(h, doc.chapters.length);

  for (let i = 0; i < doc.chapters.length; i += 1) {
    const chapter = doc.chapters[i] as DeepChapterDocumentV2;
    h = fnv1aUpdate(h, chapter.id);
    h = fnv1aUpdate(h, chapter.titleVi);
    h = fnv1aUpdate(h, chapter.wordCount);
    h = fnv1aUpdate(h, chapter.packetHash);
    h = fnv1aUpdate(h, chapter.leadParagraphVi);
    h = fnv1aUpdate(h, chapter.themeTitleVi);
    h = fnv1aUpdate(h, chapter.storyLeadVi);
    h = fnv1aUpdateList(h, chapter.followUpQuestionsVi);
    h = fnv1aUpdate(h, chapter.abstentionVi);
    h = fnv1aUpdate(h, chapter.practicalImplicationVi);
    h = fnv1aUpdateList(h, chapter.guidanceBulletsVi);
    h = fnv1aUpdate(h, chapter.culturalScopeNoteVi);

    const sections = chapter.sections;
    h = fnv1aUpdate(h, sections ? sections.length : 0);
    if (sections) {
      for (let j = 0; j < sections.length; j += 1) {
        const sec = sections[j]!;
        h = fnv1aUpdate(h, sec.id);
        h = fnv1aUpdate(h, sec.kind);
        h = fnv1aUpdate(h, sec.headingVi);
        h = fnv1aUpdate(h, sec.bodyVi);
        h = fnv1aUpdateList(h, sec.highlightsVi);
      }
    }

    if (chapter.baziBlock) {
      h = fnv1aUpdate(h, chapter.baziBlock.verdict);
      h = fnv1aUpdate(h, chapter.baziBlock.verdictLabelVi);
      h = fnv1aUpdate(h, chapter.baziBlock.summaryVi);
      h = fnv1aUpdate(h, chapter.baziBlock.comparisonSummaryVi);
      h = fnv1aUpdate(h, chapter.baziBlock.practicalShiftVi);
      h = fnv1aUpdate(h, chapter.baziBlock.dieuHauNoteVi);
    } else {
      h = fnv1aUpdate(h, '');
    }
  }

  return (h >>> 0).toString(16).padStart(8, '0');
}

function normalizeComparableText(value: string | undefined): string {
  return (value ?? '').trim().replace(/\s+/g, ' ').toLowerCase();
}

export function formatHeroCalendarBasis(
  temporal: WebFullBundle['temporal'] | undefined,
  showClock: boolean,
): string | null {
  const iso = temporal?.inputEcho?.isoWallClock;
  const lunar = temporal?.lunarActive;
  if (!iso || !lunar) return null;

  const [datePart = '', timePart = ''] = iso.split('T');
  const [yearPart, monthPart, dayPart] = datePart.split('-');
  if (!yearPart || !monthPart || !dayPart) return null;

  const solarDate = `DL ${dayPart.padStart(2, '0')}/${monthPart.padStart(2, '0')}/${yearPart}`;
  const [hourPart = '', minutePart = ''] = timePart.split(':');
  const hasWallClock = /^\d{1,2}$/.test(hourPart) && /^\d{1,2}$/.test(minutePart);
  const clockLabel =
    showClock && hasWallClock
      ? `${hourPart.padStart(2, '0')}:${minutePart.padStart(2, '0')}`
      : null;

  const lunarDay = String(lunar.lunarDay).padStart(2, '0');
  const lunarMonth = String(lunar.lunarMonth).padStart(2, '0');
  const lunarLeap = lunar.isLeapMonth ? ' Nhuận' : '';
  const lunarDate = `ÂL ${lunarDay}/${lunarMonth}${lunarLeap}/${lunar.lunarYear}`;

  const timeMode = temporal.timeMode ?? temporal.inputEcho.timeMode ?? 'civil';
  const civilFormatted = temporal.civilTime?.formattedTime ?? '';
  const isWallLateZi =
    timePart.startsWith('23:') ||
    (hasWallClock && Number(hourPart) === 23) ||
    civilFormatted.startsWith('23:');
  const isLateZiNextDayShift =
    showClock &&
    temporal.inputEcho.lateZiPolicy === 'next-day' &&
    (timeMode === 'true-solar' ? Boolean(temporal.trueSolarTime?.isLateZi) : isWallLateZi);

  const metaParts: string[] = [];
  if (isLateZiNextDayShift) {
    metaParts.push('Tý muộn');
  }
  const utcOffsetLabel = temporal.timezone?.utcOffsetLabel?.trim();
  if (utcOffsetLabel) {
    metaParts.push(utcOffsetLabel);
  }
  const metaSuffix = metaParts.length > 0 ? ` (${metaParts.join(' · ')})` : '';

  return `${solarDate}${clockLabel ? ` · ${clockLabel}` : ''} · ${lunarDate}${metaSuffix}`;
}

export function formatCulturalScopeNote(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const deduped = trimmed.replace(/^(?:phạm\s+vi\s+văn\s+hóa\s*:\s*){2,}/i, 'Phạm vi văn hóa: ');
  if (/^(?:ghi\s+chú\s+)?phạm\s+vi\s+văn\s+hóa\b/i.test(deduped)) {
    return deduped;
  }
  return `Phạm vi văn hóa: ${deduped}`;
}

function verdictBadgeClass(verdict: ChapterBaziBlockV2['verdict']): string {
  if (verdict === 'cung_huong') {
    return 'border-[var(--jade-border)] bg-[var(--jade-soft)] text-[var(--jade-ink)]';
  }
  if (verdict === 'khac_huong') {
    return 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]';
  }
  return 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]';
}

function estimateChapterMinutes(chapter: DeepChapterDocumentV2): number {
  if (
    typeof chapter.readingMinutes === 'number' &&
    Number.isFinite(chapter.readingMinutes) &&
    chapter.readingMinutes > 0
  ) {
    return Math.max(1, Math.round(chapter.readingMinutes));
  }
  return Math.max(1, Math.round((chapter.wordCount || 220) / 220));
}

function splitParagraphs(text: string | undefined): string[] {
  if (!text) return [];
  return text
    .split(/\n+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function renderInlineBold(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={index} className="font-semibold text-[var(--ink-deep)]">
          <GlossaryText text={part.slice(2, -2)} enabled />
        </strong>
      );
    }
    return <GlossaryText key={index} text={part} enabled />;
  });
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

function buildFallbackDateSpeechText(dateReading: DateReadingV2): string {
  const parts: string[] = [
    dateReading.headlineVi,
    dateReading.explanationVi,
    ...dateReading.dayOnlyBaziNotesVi,
  ];
  if (dateReading.dieuHauNoteVi) {
    parts.push(dateReading.dieuHauNoteVi);
  }
  if (dateReading.hourRectificationHintVi) {
    parts.push(dateReading.hourRectificationHintVi);
  }
  return parts
    .map((part) => part.trim())
    .filter(Boolean)
    .join('. ');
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
    <section data-testid={testId} className="vm-tan-bien-context">
      <h3 className="m-0 font-display text-base font-bold leading-[1.38] text-[var(--ink-deep)]">
        Bối cảnh Bản Mệnh và Mùa sinh (Tử Vi Đẩu Số Tân Biên)
      </h3>
      {(context.seasonVi || context.napAmVi) && (
        <p className="m-0 text-sm text-[var(--ink-secondary)]">
          {[context.seasonVi, context.napAmVi].filter(Boolean).join(' · ')}
        </p>
      )}
      {context.items.length > 0 && (
        <ul className="m-0 list-disc space-y-2 pl-5">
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
  activeAudioId,
  onActiveAudioChange,
  audioResetKey,
  onOpenRectification,
  onOpenBaziLiuyao,
}: {
  bundle: WebFullBundle;
  doc?: ReadingDocumentV2;
  activeAudioId: string | null;
  onActiveAudioChange: (id: string | null) => void;
  audioResetKey: string;
  onOpenRectification: () => void;
  onOpenBaziLiuyao: () => void;
}) {
  const dateReading = doc?.dateReading ?? buildFallbackDateReading(bundle);
  const calendarBasis = useMemo(
    () => formatHeroCalendarBasis(bundle.temporal, false),
    [bundle.temporal],
  );
  const dateSpeechText = useMemo(() => {
    if (doc?.dateReading) {
      return buildDateReadingSpeechText(doc);
    }
    return buildFallbackDateSpeechText(dateReading);
  }, [doc, dateReading]);

  return (
    <article data-testid="plain-reading-view" aria-label="Đọc theo ngày sinh" className={COLUMN_CLASS}>
      <header data-testid="date-reading-hero" className="space-y-3">
        <span className={EYEBROW_CLASS}>Khi chưa rõ giờ sinh</span>
        {calendarBasis && (
          <p
            data-testid="plain-hero-calendar-basis"
            className="mono m-0 text-[13px] font-medium leading-snug text-[var(--ink-secondary)]"
          >
            {calendarBasis}
          </p>
        )}
        <h1 className="vm-plain-heading">{dateReading.headlineVi}</h1>
        <p className="vm-plain-prose text-[var(--ink-secondary)]">{dateReading.explanationVi}</p>
      </header>

      <ReadingAudioPlayer
        id="date-reading"
        label="Nghe bài đọc theo ngày sinh"
        text={dateSpeechText}
        variant="bar"
        activeAudioId={activeAudioId}
        onActiveAudioChange={onActiveAudioChange}
        resetKey={audioResetKey}
        testId="reading-audio-date"
      />

      <section data-testid="plain-three-pillars" className="vm-plain-action space-y-2">
        {dateReading.pillars.length > 0 ? (
          <dl className="vm-date-pillar-grid vm-plain-prose m-0">
            {dateReading.pillars.map((pillar) => (
              <div key={pillar.roleVi} className="vm-date-pillar-card">
                <dt className="font-semibold text-[var(--ink-deep)]">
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
          className="vm-bazi-crosscheck-card"
        >
          <h2 className="m-0 font-display text-base font-bold leading-[1.38] text-[var(--ink-deep)]">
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
          {dateReading.dieuHauNoteVi &&
            !dateReading.dayOnlyBaziNotesVi.some((n) =>
              n.includes(dateReading.dieuHauNoteVi!),
            ) && (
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
        <button type="button" onClick={onOpenRectification} className="vm-plain-link min-h-[44px] min-w-[44px]">
          <Compass size={17} aria-hidden="true" />
          <span>Đối chiếu giờ sinh</span>
        </button>
        <button
          type="button"
          onClick={() => {
            playPaperTurnSafe();
            emitTienSinhMood(
              'explaining',
              'Đối chiếu thêm Bát Tự 3 trụ từ ngày sinh để xem ngũ hành cân bằng.',
              6000,
            );
            onOpenBaziLiuyao();
          }}
          className="vm-plain-link"
        >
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

export function PlainReadingView(props: PlainReadingViewProps) {
  const {
    profile,
    bundle,
    isInvariantBundle,
    feedbackChartContext,
    onOpenBoard,
    onOpenBaziLiuyao,
    onOpenRectification,
    report,
    readingMode: readingModeProp,
    onReadingModeChange,
    onChangeSilo,
    onOpenSchoolCompare,
    initialChapterId,
    onConsumeInitialChapter,
  } = props;
  const [readingMode, setReadingMode] = useState<ReadingModeId>(readingModeProp ?? 'plain');
  const [viewMode, setViewMode] = useState<'focused' | 'continuous'>('focused');

  useEffect(() => {
    if (readingModeProp) setReadingMode(readingModeProp);
  }, [readingModeProp]);

  const doc = bundle.readingDocument;
  const activeSchoolLens = report?.schoolLens ?? bundle.schoolLens ?? null;
  const isDateOnly =
    isInvariantBundle ||
    bundle.activeSheet.isInvariantMasked ||
    bundle.effectiveShichenBranch === null ||
    bundle.activeSheet.palacesByBranch.length < 12 ||
    (!profile.hasBirthTime && profile.lockedShichenBranch === null) ||
    (profile.hourCertaintyMode === 'UNKNOWN' && profile.lockedShichenBranch === null) ||
    doc?.mode === 'date_only';

  const contentFingerprint = useMemo(
    () => computeReadingContentFingerprint(doc, bundle, isDateOnly),
    [doc, bundle, isDateOnly],
  );

  const audioResetKey = doc
    ? isDateOnly
      ? `date_only:${doc.silo}:${doc.targetYear}:${doc.dateReading?.headlineVi ?? ''}:${profile.year}-${profile.month}-${profile.day}:${profile.gender}:${contentFingerprint}`
      : `${doc.mode}:${doc.silo}:${doc.targetYear}:${doc.hero.chartBasisMetaVi}:${doc.hero.headlineVi}:${contentFingerprint}`
    : `${isDateOnly ? 'date_only' : 'pending'}:${bundle.activeSheet.silo}:${profile.year}-${profile.month}-${profile.day}:${profile.hour}:${profile.minute}:${profile.gender}:${contentFingerprint}`;

  const [activeAudioId, setActiveAudioId] = useState<string | null>(null);

  useEffect(() => {
    setActiveAudioId(null);
  }, [audioResetKey]);

  const firstChapterId: ReadingChapterId | null =
    !isDateOnly && doc && doc.chapters.length > 0 ? doc.chapters[0]!.id : null;
  const chapterCount = !isDateOnly && doc ? doc.chapters.length : 0;
  const hasChapters = chapterCount > 0;
  const readingArticleRef = useRef<HTMLElement | null>(null);
  const readingProgressRef = useRef<HTMLDivElement | null>(null);
  const syncProgressRef = useRef<
    ((options?: { jumpedChapterIndex?: number; settle?: boolean }) => void) | null
  >(null);
  const [activeChapterId, setActiveChapterId] = useState<ReadingChapterId | null>(firstChapterId);

  useEffect(() => {
    setActiveChapterId(firstChapterId);
  }, [firstChapterId, audioResetKey]);

  useEffect(() => {
    if (!hasChapters || typeof window === 'undefined') return;
    const progressEl = readingProgressRef.current;
    if (!progressEl) return;

    let rafId: number | null = null;
    let scrollRafId: number | null = null;
    const settleTimers = new Set<number>();
    let lastProgress = '';
    let lastOpacity = '';

    const applyProgress = (jumpedChapterIndex?: number) => {
      const docEl = document.documentElement;
      const scrollTop = Math.max(0, window.scrollY || docEl?.scrollTop || 0);
      const viewportHeight = window.innerHeight || docEl?.clientHeight || 0;
      const docScrollHeight = Math.max(docEl?.scrollHeight ?? 0, document.body?.scrollHeight ?? 0);
      const docMaxScroll = Math.max(0, docScrollHeight - viewportHeight);

      const articleEl = readingArticleRef.current;
      const articleRect =
        articleEl && typeof articleEl.getBoundingClientRect === 'function'
          ? articleEl.getBoundingClientRect()
          : null;

      let rawPct = 0;
      if (articleRect && articleRect.height > viewportHeight && viewportHeight > 0) {
        const articleTop = articleRect.top + scrollTop;
        const articleScrollable = articleRect.height - viewportHeight;
        if (articleScrollable > 0) {
          rawPct = ((scrollTop - articleTop) / articleScrollable) * 100;
        }
        if (docMaxScroll > 0 && scrollTop >= docMaxScroll - 2) {
          rawPct = 100;
        }
      } else if (docMaxScroll > 0) {
        rawPct = (scrollTop / docMaxScroll) * 100;
      }

      const clampedRaw = Number.isFinite(rawPct) ? Math.min(100, Math.max(0, rawPct)) : 0;

      const firstChapterEl = firstChapterId
        ? document.getElementById(`chapter-${firstChapterId}`)
        : null;
      const firstChapterRect =
        firstChapterEl && typeof firstChapterEl.getBoundingClientRect === 'function'
          ? firstChapterEl.getBoundingClientRect()
          : null;
      const scrolledIntoFirstChapter = Boolean(
        firstChapterRect &&
          firstChapterRect.height > 0 &&
          scrollTop > 0 &&
          firstChapterRect.top <= 160,
      );

      const isJumped = typeof jumpedChapterIndex === 'number' && jumpedChapterIndex >= 0;
      const visible = scrollTop > 40 || scrolledIntoFirstChapter || isJumped;

      let pct = 0;
      if (visible) {
        pct = Math.min(100, Math.max(clampedRaw, 14));
        if (isJumped && scrollTop <= 40 && chapterCount > 0) {
          const chapterFloor = Math.round(((jumpedChapterIndex + 1) / (chapterCount + 1)) * 100);
          pct = Math.min(100, Math.max(pct, chapterFloor));
        }
        pct = Math.round(pct * 10) / 10;
      }

      const formatted = `${pct}%`;
      const opacity = visible ? '1' : '0';

      if (formatted === lastProgress && opacity === lastOpacity) return;
      lastProgress = formatted;
      lastOpacity = opacity;
      progressEl.style.width = formatted;
      progressEl.style.setProperty('--vm-read-progress', formatted);
      progressEl.style.opacity = opacity;
    };

    const cancelScrollRaf = () => {
      if (scrollRafId !== null && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(scrollRafId);
        scrollRafId = null;
      }
    };

    const handleScrollOrResize = () => {
      if (typeof window.requestAnimationFrame !== 'function') {
        applyProgress();
        return;
      }
      if (scrollRafId !== null) return;
      scrollRafId = window.requestAnimationFrame(() => {
        scrollRafId = null;
        applyProgress();
      });
    };

    const clearSettleTimers = () => {
      for (const timerId of settleTimers) {
        window.clearTimeout(timerId);
      }
      settleTimers.clear();
      if (rafId !== null && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    syncProgressRef.current = (options) => {
      applyProgress(options?.jumpedChapterIndex);
      if (!options?.settle) return;
      clearSettleTimers();
      if (typeof window.requestAnimationFrame === 'function') {
        rafId = window.requestAnimationFrame(() => {
          rafId = null;
          applyProgress();
        });
      }
      for (const delayMs of [220, 480]) {
        const timerId = window.setTimeout(() => {
          settleTimers.delete(timerId);
          applyProgress();
        }, delayMs);
        settleTimers.add(timerId);
      }
    };

    progressEl.setAttribute('data-progress-driven', 'js');

    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    const syncReducedMotion = () => {
      if (mediaQuery?.matches) {
        progressEl.setAttribute('data-reduced-motion', 'true');
      } else {
        progressEl.removeAttribute('data-reduced-motion');
      }
    };

    syncReducedMotion();
    applyProgress();

    window.addEventListener('scroll', handleScrollOrResize, { passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });
    if (mediaQuery && typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', syncReducedMotion);
    }

    return () => {
      syncProgressRef.current = null;
      cancelScrollRaf();
      clearSettleTimers();
      window.removeEventListener('scroll', handleScrollOrResize);
      window.removeEventListener('resize', handleScrollOrResize);
      if (mediaQuery && typeof mediaQuery.removeEventListener === 'function') {
        mediaQuery.removeEventListener('change', syncReducedMotion);
      }
    };
  }, [hasChapters, audioResetKey, firstChapterId, chapterCount]);

  useEffect(() => {
    if (isDateOnly || !doc || doc.chapters.length === 0) return;
    if (viewMode !== 'continuous') return;
    if (typeof IntersectionObserver === 'undefined') return;

    const chapterIds = doc.chapters.map((chapter) => chapter.id);
    const visibleRatios = new Map<ReadingChapterId, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.getAttribute('data-chapter-id') as ReadingChapterId | null;
          if (!id) continue;
          visibleRatios.set(id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
        let bestId: ReadingChapterId | null = null;
        let bestRatio = 0;
        for (const id of chapterIds) {
          const ratio = visibleRatios.get(id) ?? 0;
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        }
        if (bestId) {
          setActiveChapterId(bestId);
        }
        syncProgressRef.current?.();
      },
      {
        rootMargin: '-12% 0px -65% 0px',
        threshold: [0, 0.1, 0.25, 0.5, 0.75, 1],
      },
    );

    for (const id of chapterIds) {
      const el = document.getElementById(`chapter-${id}`);
      if (el) observer.observe(el);
    }

    return () => {
      observer.disconnect();
    };
  }, [isDateOnly, doc, viewMode]);

  const fullReadingSpeechText = useMemo(
    () => (!isDateOnly && doc ? buildFullReadingSpeechText(doc) : ''),
    [isDateOnly, doc],
  );

  const totalReadingMinutes = useMemo(() => {
    if (isDateOnly || !doc) return 0;
    return doc.chapters.reduce(
      (sum, chapter) => sum + estimateChapterMinutes(chapter as DeepChapterDocumentV2),
      0,
    );
  }, [isDateOnly, doc]);

  useEffect(() => {
    if (!initialChapterId || isDateOnly || !doc || doc.chapters.length === 0) return;
    const exists = doc.chapters.some((c) => c.id === initialChapterId);
    if (exists) {
      setActiveChapterId(initialChapterId);
    }
    onConsumeInitialChapter?.();
  }, [initialChapterId, isDateOnly, doc, onConsumeInitialChapter]);

  const handleJumpToChapter = (chapterId: ReadingChapterId, chapterIndex: number) => {
    setActiveChapterId(chapterId);
    playPaperTurnSafe();
    const hint = CHAPTER_COMPANION_HINTS[chapterId];
    if (hint) {
      emitTienSinhMood(hint.mood, hint.message, 6000);
    }
    const scrollToChapter = () => {
      const sectionEl = document.getElementById(`chapter-${chapterId}`);
      if (!sectionEl) return;
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      sectionEl.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
      const headingEl =
        document.getElementById(`continuous-chapter-heading-${chapterId}`) ??
        sectionEl.querySelector<HTMLElement>('h2');
      headingEl?.focus({ preventScroll: true });
    };
    if (typeof globalThis.requestAnimationFrame === 'function') {
      globalThis.requestAnimationFrame(scrollToChapter);
    } else {
      globalThis.setTimeout(scrollToChapter, 0);
    }
    syncProgressRef.current?.({ jumpedChapterIndex: chapterIndex, settle: true });
  };

  if (isDateOnly) {
    return (
      <DateReading
        bundle={bundle}
        doc={doc}
        activeAudioId={activeAudioId}
        onActiveAudioChange={setActiveAudioId}
        audioResetKey={audioResetKey}
        onOpenRectification={onOpenRectification}
        onOpenBaziLiuyao={onOpenBaziLiuyao}
      />
    );
  }

  const birthHour = describeBirthHour(profile);
  const calendarBasis = formatHeroCalendarBasis(bundle.temporal, birthHour.showClock);

  if (!doc) {
    return (
      <article data-testid="plain-reading-view" aria-label="Luận giải" className={COLUMN_CLASS}>
        <header data-testid="plain-hero-verdict" className="space-y-3">
          <p className={EYEBROW_CLASS}>Luận lá số</p>
          {calendarBasis && (
            <p
              data-testid="plain-hero-calendar-basis"
              className="mono m-0 text-[13px] font-medium leading-snug text-[var(--ink-secondary)]"
            >
              {calendarBasis}
            </p>
          )}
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
            className="vm-silo-scope-note"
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
          <button
            type="button"
            onClick={() => {
              playPaperTurnSafe();
              emitTienSinhMood(
                'explaining',
                'Chạm vào từng cung trên bàn 12 cung để xem ý nghĩa đời thường.',
                6000,
              );
              onOpenBoard();
            }}
            className="vm-plain-link"
          >
            <Grid2X2 size={16} aria-hidden="true" />
            <span>Mở Toàn bàn 12 cung</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playPaperTurnSafe();
              emitTienSinhMood(
                'explaining',
                'Đối chiếu thêm bốn trụ Bát Tự để xem ngũ hành cân bằng.',
                6000,
              );
              onOpenBaziLiuyao();
            }}
            className="vm-plain-link"
          >
            <Layers size={16} aria-hidden="true" />
            <span>Xem Bát Tự</span>
          </button>
        </div>
      </article>
    );
  }

  const takeaways = doc.hero.keyTakeawaysVi.slice(0, 3);
  const showBasisMeta =
    Boolean(doc.hero.chartBasisMetaVi?.trim()) &&
    normalizeComparableText(doc.hero.chartBasisMetaVi) !==
      normalizeComparableText(doc.hero.subtitleVi);

  return (
    <article
      id="reading-document"
      ref={readingArticleRef}
      data-testid="plain-reading-view"
      aria-label="Luận giải"
      className={COLUMN_CLASS}
    >
      <div data-testid="plain-quick-read" className="space-y-4">
        <header data-testid="plain-hero-verdict" className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className={`m-0 ${EYEBROW_CLASS}`}>LUẬN LÁ SỐ</p>
            <div
              role="group"
              className="vm-reading-mode-toggle"
              aria-label="Chế độ giọng đọc"
            >
              <button
                type="button"
                aria-pressed={readingMode === 'plain'}
                className={`min-h-[44px] ${readingMode === 'plain' ? 'is-active' : ''}`}
                onClick={() => {
                  playPaperTurnSafe();
                  setReadingMode('plain');
                  onReadingModeChange?.('plain');
                }}
              >
                Dễ hiểu
              </button>
              <button
                type="button"
                aria-pressed={readingMode === 'expert'}
                className={`min-h-[44px] ${readingMode === 'expert' ? 'is-active' : ''}`}
                onClick={() => {
                  playPaperTurnSafe();
                  setReadingMode('expert');
                  onReadingModeChange?.('expert');
                }}
              >
                Chuyên sâu
              </button>
            </div>
            {doc.chapters.length > 0 && (
              <span
                data-testid="plain-reading-time-badge"
                className="vm-reading-time-badge"
              >
                <Clock size={13} aria-hidden="true" className="shrink-0" />
                <span>
                  ~{totalReadingMinutes} phút đọc · {doc.chapters.length} chương sâu
                </span>
              </span>
            )}
          </div>
          {calendarBasis && (
            <p
              data-testid="plain-hero-calendar-basis"
              className="mono m-0 text-[13px] font-medium leading-snug text-[var(--ink-secondary)]"
            >
              {calendarBasis}
            </p>
          )}
          {!birthHour.showClock && (
            <p className="m-0 text-sm text-[var(--ink-secondary)]">{birthHour.label}</p>
          )}
          <h1 className="vm-plain-heading">
            {renderInlineBold(doc.hero.verdictHeadlineVi ?? doc.hero.headlineVi)}
          </h1>
          {doc.hero.subtitleVi &&
            (readingMode === 'expert' ||
              !(doc.hero.quickFacts && doc.hero.quickFacts.length > 0)) && (
              <p className="m-0 vm-plain-prose text-[var(--ink-secondary)]">
                {doc.hero.subtitleVi}
              </p>
            )}
          {showBasisMeta && (
            <p data-testid="plain-hero-basis-meta" className="vm-hero-basis-meta">
              {doc.hero.chartBasisMetaVi}
            </p>
          )}
        </header>

        <ReadingAudioPlayer
          id="full-reading"
          label="Nghe toàn bộ bài luận"
          text={fullReadingSpeechText}
          variant="bar"
          activeAudioId={activeAudioId}
          onActiveAudioChange={setActiveAudioId}
          resetKey={audioResetKey}
          testId="reading-audio-full"
        />

        <div
          role="group"
          data-testid="reading-view-mode-toggle"
          className="vm-view-mode-toggle"
          aria-label="Chế độ xem chương"
        >
          <button
            type="button"
            aria-pressed={viewMode === 'focused'}
            className={`min-h-[44px] ${viewMode === 'focused' ? 'is-active' : ''}`}
            onClick={() => {
              playPaperTurnSafe();
              setViewMode('focused');
            }}
          >
            Từng chương
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'continuous'}
            className={`min-h-[44px] ${viewMode === 'continuous' ? 'is-active' : ''}`}
            onClick={() => {
              playPaperTurnSafe();
              setViewMode('continuous');
            }}
          >
            Cuộn liền mạch
          </button>
        </div>

        {doc.hero.quickFacts && doc.hero.quickFacts.length > 0 ? (
          <section
            data-testid="plain-summary-card"
            aria-label="Điểm nổi bật"
            className="vm-quick-facts"
          >
            <div data-testid="plain-hero-takeaways" className="contents">
              {doc.hero.quickFacts.slice(0, 4).map((fact) => (
                <div key={`${fact.labelVi}-${fact.valueVi}`} className="vm-quick-fact-chip">
                  <span>{fact.labelVi}</span>
                  <strong>{fact.valueVi}</strong>
                </div>
              ))}
            </div>
          </section>
        ) : takeaways.length > 0 ? (
          <section
            data-testid="plain-summary-card"
            className="vm-summary-card border-l-2 border-l-[var(--vermilion-anchor)]"
          >
            <p data-testid="plain-hero-takeaways" className="m-0 text-[13px] leading-relaxed text-[var(--ink-secondary)]">
              {takeaways.join(' · ')}
            </p>
          </section>
        ) : null}

        <div
          data-testid="plain-summary-actions"
          className="vm-summary-actions mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 pr-16 sm:pr-0"
        >
          <button
            type="button"
            onClick={() => {
              playPaperTurnSafe();
              emitTienSinhMood(
                'explaining',
                'Chạm vào từng cung trên bàn 12 cung để xem ý nghĩa đời thường.',
                6000,
              );
              onOpenBoard();
            }}
            className="vm-plain-link min-h-[44px] min-w-[44px]"
          >
            <Grid2X2 size={16} aria-hidden="true" />
            <span>Mở Toàn bàn 12 cung</span>
          </button>
          <button
            type="button"
            onClick={() => {
              playPaperTurnSafe();
              emitTienSinhMood(
                'explaining',
                'Đối chiếu thêm bốn trụ Bát Tự để xem ngũ hành cân bằng.',
                6000,
              );
              onOpenBaziLiuyao();
            }}
            className="vm-plain-link min-h-[44px] min-w-[44px]"
          >
            <Layers size={16} aria-hidden="true" />
            <span>Xem Bát Tự</span>
          </button>
        </div>

        {onChangeSilo && (
          <SchoolSwitcherBar
            activeSilo={bundle.activeSheet.silo}
            schoolLens={activeSchoolLens}
            onChangeSilo={onChangeSilo}
            onOpenComparison={onOpenSchoolCompare}
            defaultLensOpen={Boolean(activeSchoolLens)}
          />
        )}
      </div>

      {(doc.siloBoundaryNoteVi || doc.silo !== 'nam-phai') && (
        <section
          data-testid="plain-silo-scope-note"
          aria-label="Phạm vi nguồn theo hệ phái"
          className="vm-silo-scope-note"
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
          <div
            className="vm-chapter-nav-track"
            role={viewMode === 'focused' ? 'tablist' : undefined}
            aria-label={viewMode === 'focused' ? 'Chọn chương luận giải' : undefined}
          >
            {doc.chapters.map((chapter, idx) => {
              const isActive = activeChapterId === chapter.id;
              const shortLabel = CHAPTER_NAV_SHORT_LABELS[chapter.id] ?? chapter.titleVi;
              return (
                <button
                  key={chapter.id}
                  type="button"
                  data-testid={`chapter-jump-${chapter.id}`}
                  aria-current={viewMode === 'continuous' && isActive ? 'location' : undefined}
                  role={viewMode === 'focused' ? 'tab' : undefined}
                  aria-selected={viewMode === 'focused' ? isActive : undefined}
                  aria-controls={viewMode === 'focused' ? `chapter-${chapter.id}` : undefined}
                  tabIndex={viewMode === 'focused' ? (isActive ? 0 : -1) : undefined}
                  title={chapter.titleVi}
                  className={`vm-chapter-jump-btn${isActive ? ' is-active' : ''}`}
                  onClick={() => handleJumpToChapter(chapter.id, idx)}
                  onKeyDown={(e) => {
                    if (viewMode !== 'focused') return;
                    const count = doc.chapters.length;
                    let nextIdx: number | null = null;
                    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % count;
                    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + count) % count;
                    else if (e.key === 'Home') nextIdx = 0;
                    else if (e.key === 'End') nextIdx = count - 1;
                    if (nextIdx !== null) {
                      e.preventDefault();
                      const nextChapter = doc.chapters[nextIdx]!;
                      handleJumpToChapter(nextChapter.id, nextIdx);
                      document
                        .querySelector<HTMLButtonElement>(`[data-testid="chapter-jump-${nextChapter.id}"]`)
                        ?.focus();
                    }
                  }}
                >
                  <span aria-hidden="true" className="vm-chapter-jump-index mono">
                    0{idx + 1}
                  </span>
                  <span className="vm-chapter-jump-title">{shortLabel}</span>
                </button>
              );
            })}
          </div>
          <div
            ref={readingProgressRef}
            aria-hidden="true"
            data-testid="reading-scroll-progress"
            className="vm-reading-progress-bar"
            style={{
              width: '0%',
              opacity: 0,
              visibility: viewMode === 'continuous' ? 'visible' : 'hidden',
            }}
          />
        </nav>
      )}

      <div data-testid="plain-life-cards-grid" className="space-y-9">
        {(viewMode === 'continuous'
          ? doc.chapters
          : doc.chapters.filter((chapter) => chapter.id === (activeChapterId ?? doc.chapters[0]?.id))
        ).map((chapter) => {
          const index = doc.chapters.findIndex((item) => item.id === chapter.id);
          return (
            <ChapterSection
              key={chapter.id}
              chapter={chapter as DeepChapterDocumentV2}
              index={index}
              tanBienBirthContext={chapter.id === 'ban-than' ? doc.tanBienBirthContext : undefined}
              groundedReading={chapter.topic ? bundle.groundedReadings?.[chapter.topic] : undefined}
              enhanceToken={bundle.enhanceToken}
              aiEnhancementAvailable={bundle.aiEnhancementAvailable}
              activeAudioId={activeAudioId}
              onActiveAudioChange={setActiveAudioId}
              audioResetKey={audioResetKey}
              bundle={bundle}
              report={report}
              readingMode={readingMode}
            />
          );
        })}
      </div>

      {viewMode === 'focused' && activeChapterId && (
        <footer className="vm-chapter-footer" aria-label="Điều hướng chương">
          {(() => {
            const index = doc.chapters.findIndex((chapter) => chapter.id === activeChapterId);
            const previous = index > 0 ? doc.chapters[index - 1] : null;
            const next = index >= 0 && index < doc.chapters.length - 1 ? doc.chapters[index + 1] : null;
            return (
              <>
                <button
                  type="button"
                  className="vm-chapter-footer-btn min-h-[44px]"
                  disabled={!previous}
                  onClick={() => previous && handleJumpToChapter(previous.id, index - 1)}
                >
                  ← Chương trước
                </button>
                <button
                  type="button"
                  className="vm-chapter-footer-btn min-h-[44px]"
                  disabled={!next}
                  onClick={() => next && handleJumpToChapter(next.id, index + 1)}
                >
                  Chương tiếp →
                </button>
              </>
            );
          })()}
        </footer>
      )}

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
