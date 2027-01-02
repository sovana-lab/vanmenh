import type { ReactNode } from 'react';
import type {
  ChapterBaziBlockV2,
  DateReadingV2,
  ReadingChapterId,
  ReadingDocumentV2,
  TanBienBirthContextV2,
} from '../../../../../shared/contracts/index.js';
import { sacredAudio } from '../../lib/sacredAudio';
import type { WebFullBundle } from '../../types/viewModels';
import { type TienSinhMood } from '../companion/tienSinhBus';
import { GlossaryText } from '../ui/GlossaryText';
import type { DeepChapterDocumentV2 } from './ReadingAudioPlayer';

export const COLUMN_CLASS =
  'mx-auto w-full max-w-[760px] space-y-4 px-4 pt-3 pb-24 sm:px-6 sm:pt-5 sm:pb-12 text-[var(--ink-deep)] [overflow-wrap:anywhere]';
export const EYEBROW_CLASS =
  'text-[13px] font-semibold uppercase tracking-[0.1em] text-[var(--astral-gold-ink)]';

export const CHAPTER_NAV_SHORT_LABELS: Readonly<Record<ReadingChapterId, string>> = {
  'ban-than': 'Bản thân',
  nghe: 'Học & Nghề',
  'tai-dien': 'Tiền & Nhà',
  'tinh-cam': 'Tình cảm',
  'tat-ach': 'Dưỡng sinh',
  'theo-nam': 'Vận năm',
};

export const CHAPTER_COMPANION_HINTS: Readonly<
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

export function playPaperTurnSafe(): void {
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

export function normalizeComparableText(value: string | undefined): string {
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

export function verdictBadgeClass(verdict: ChapterBaziBlockV2['verdict']): string {
  if (verdict === 'cung_huong') {
    return 'border-[var(--jade-border)] bg-[var(--jade-soft)] text-[var(--jade-ink)]';
  }
  if (verdict === 'khac_huong') {
    return 'border-[var(--astral-gold-border)] bg-[var(--astral-gold-soft)] text-[var(--astral-gold-ink)]';
  }
  return 'border-[var(--border-fine)] bg-[var(--bg-recessed)] text-[var(--ink-secondary)]';
}

export function estimateChapterMinutes(chapter: DeepChapterDocumentV2): number {
  if (
    typeof chapter.readingMinutes === 'number' &&
    Number.isFinite(chapter.readingMinutes) &&
    chapter.readingMinutes > 0
  ) {
    return Math.max(1, Math.round(chapter.readingMinutes));
  }
  return Math.max(1, Math.round((chapter.wordCount || 220) / 220));
}

export function splitParagraphs(text: string | undefined): string[] {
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

export function buildFallbackDateReading(bundle: WebFullBundle): DateReadingV2 {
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

export function buildFallbackDateSpeechText(dateReading: DateReadingV2): string {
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

export function TanBienBirthContextBlock({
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
