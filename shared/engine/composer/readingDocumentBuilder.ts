/**
 * Tier 3 Shared Engine Composer — ReadingDocumentV2 Builder.
 *
 * Strict DAG Invariant: imports ONLY Tier 0 (`shared/contracts/`),
 * Tier 1 (`shared/engine/helpers/`), Tier 2 (`shared/engine/rules/`),
 * and Tier 3 siblings (`topicEvidenceCore`, `discourseComposer`).
 * Zero external/Node/DOM deps, zero PII.
 *
 * Single server-side source of truth feeding all 4 Web reading surfaces:
 * 1. PlainReadingView (Hero + 6 Style A chapters)
 * 2. DateReading (Unknown hour: 3 pillars + dayOnlyBazi + tanBienBirthContext)
 * 3. PalaceEditorialSheet / PalaceDetailContent (all 12 palaces incl. 5 non-default)
 * 4. PrintFullDossier (clean A4 print view)
 */
import {
  GROUNDED_READING_TOPICS,
  type EvidenceMatchedRule,
  type GroundedReadingTopic,
  type GroundedReadingsBundleMap,
  type HourCertaintyMode,
  type ReadingEvidencePacket,
  type SourceExcerpt,
} from '../../contracts/groundedReadingTypes.js';
import {
  READING_DOCUMENT_SCHEMA_VERSION,
  type ChapterChartEvidenceInput,
  type ChapterDocumentV2,
  type DateReadingPillarV2,
  type DateReadingV2,
  type HeroSummaryV2,
  type PalaceReadingDetailV2,
  type PalaceReadingNoteV2,
  type ReadingChapterId,
  type ReadingChartMetaInput,
  type ReadingDocumentV2,
  type ReadingPalaceAgeMeta,
  type ReadingSiloId,
  type ReadingTimingContextInput,
  type TanBienBirthContextItemV2,
  type TanBienBirthContextV2,
} from '../../contracts/readingDocument.js';
import {
  describeHealthCulturalFacts,
  describePalaceAbstention,
  formatStarLabel,
  type FiveElementVi,
  type LunarSeasonVi,
  type TopicAnnualInput,
  type TopicPalaceInput,
} from '../helpers/palaceHelpers.js';
import type { TopicBaziInput } from '../helpers/baziHelpers.js';
import {
  buildDayOnlyBaziObservations,
  evaluateCungThongDieuHau,
} from '../rules/baziZbzqEvaluators.js';
import { evaluateAllFivePalacesDetailV2 } from '../rules/fivePalacesRules.js';
import {
  buildTanBienBirthContext,
  lookupTanBienNapAm,
} from '../rules/tanBienExpandedRules.js';
import { buildTopicEvidencePacketCore } from './topicEvidenceCore.js';
import {
  DEFAULT_CULTURAL_TAT_ACH_SCOPE_NOTE_VI,
  buildChartNarrativeSpineV2,
  calibratePalaceAndAgeCue,
  composeChapterFromPacket,
  composeTatAchChapter,
  countWordsVi,
  isBareLeadInStub,
  sanitizeConsumerProse,
  stripInternalCorpusMarkers,
  stripRepeatedDisclaimers,
} from './discourseComposer.js';

export const READING_DOCUMENT_RULE_VERSION = '2026.12.17-v2.2' as const;

export const CULTURAL_TAT_ACH_SCOPE_NOTE_VI = DEFAULT_CULTURAL_TAT_ACH_SCOPE_NOTE_VI;

export const METHODOLOGY_FOOTER_VI =
  'Ghi chú phương pháp: Phần Tử Vi đối chiếu riêng hệ Nam Phái theo Tử Vi Đẩu Số Tân Biên (Vân Đằng Thái Thứ Lang), tách biệt hoàn toàn với phần Bát Tự đối chiếu theo Tử Bình Chân Thuyên và Cùng Thông Bảo Giám. Mọi nhận định đều phụ thuộc vào độ chính xác của giờ sinh, học phái, độ sáng miếu–hãm và Tuần–Triệt; chỉ mang tính tham khảo tự đối chiếu, không phải dự báo định mệnh hay kết luận y khoa.';

export interface ReadingDocumentPillarMeta {
  readonly roleVi: string;
  readonly stemVi: string;
  readonly branchVi: string;
  readonly napAmVi?: string | undefined;
}

export interface ReadingDocumentBuilderInput {
  readonly silo: ReadingSiloId;
  readonly hourKnown: boolean;
  readonly hourCertaintyMode: HourCertaintyMode;
  readonly targetYear: number;
  readonly palacesByBranch: readonly TopicPalaceInput[];
  readonly menhBranch?: number | undefined;
  readonly thanBranch?: number | undefined;
  readonly cucNameVi?: string | undefined;
  readonly menhCucRelationVi?: string | undefined;
  readonly amDuongLyVi?: string | undefined;
  readonly yinYangLabelVi?: string | undefined;
  readonly napAmVi?: string | undefined;
  readonly lunarYearStemVi?: string | undefined;
  readonly lunarYearCanChiVi?: string | undefined;
  readonly lunarMonth?: number | undefined;
  readonly calendarLunarMonth?: number | undefined;
  readonly isLeapMonth?: boolean | undefined;
  readonly lunarSeasonVi?: LunarSeasonVi | undefined;
  readonly shichenBranchVi?: string | undefined;
  readonly annual?: TopicAnnualInput | undefined;
  readonly timing?: ReadingTimingContextInput | undefined;
  readonly chartMeta?: ReadingChartMetaInput | undefined;
  readonly palaceAgeByBranch?: Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined;
  readonly chapterEvidenceById?:
    | Readonly<Partial<Record<ReadingChapterId, ChapterChartEvidenceInput>>>
    | undefined;
  readonly bazi?: TopicBaziInput | undefined;
  readonly baziPillarsMeta?: readonly ReadingDocumentPillarMeta[] | undefined;
  readonly precomputedReadings?: GroundedReadingsBundleMap | undefined;
}

function deriveLunarSeasonFromMonth(month?: number): LunarSeasonVi | undefined {
  if (typeof month !== 'number' || !Number.isInteger(month) || month < 1 || month > 12) {
    return undefined;
  }
  if (month <= 3) return 'Xuân';
  if (month <= 6) return 'Hạ';
  if (month <= 9) return 'Thu';
  return 'Đông';
}

function buildSiloBoundaryNote(silo: ReadingSiloId): string | undefined {
  if (silo === 'nam-phai') return undefined;
  if (silo === 'toan-thu') {
    return 'Đang xem theo hệ phái Tử Vi Đẩu Số Toàn Thư: hệ thống giữ nguyên an sao 12 cung theo Toàn Thư và đối chiếu Bát Tự độc lập (Tử Bình Chân Thuyên), tuyệt đối không trộn quy tắc Tử Vi Đẩu Số Tân Biên (Nam Phái) sang hệ phái này.';
  }
  return 'Đang xem theo hệ phái Bắc Phái Phi Tinh Tứ Hóa: hệ thống giữ nguyên an sao 12 cung, ma trận Phi Tinh và đối chiếu Bát Tự độc lập (Tử Bình Chân Thuyên), tuyệt đối không trộn quy tắc Tử Vi Đẩu Số Tân Biên (Nam Phái) sang hệ phái này.';
}

function mapTanBienBirthContextV2(input: ReadingDocumentBuilderInput): TanBienBirthContextV2 | undefined {
  const raw = buildTanBienBirthContext({
    napAmVi: input.napAmVi,
    lunarMonth: input.lunarMonth,
    calendarLunarMonth: input.calendarLunarMonth,
    isLeapMonth: input.isLeapMonth,
    lunarYearCanChiVi: input.lunarYearCanChiVi,
    silo: input.silo,
  });
  if (!raw) return undefined;
  const items: TanBienBirthContextItemV2[] = [];
  if (raw.napAmNote) {
    items.push({
      section: raw.napAmNote.section,
      labelVi: sanitizeConsumerProse(raw.napAmNote.titleVi),
      detailVi: sanitizeConsumerProse(`${raw.napAmNote.summaryVi} ${raw.napAmNote.detailVi}`),
      sourceVi: stripInternalCorpusMarkers(raw.napAmNote.sourceVi),
    });
  }
  if (raw.seasonNote) {
    items.push({
      section: raw.seasonNote.section,
      labelVi: sanitizeConsumerProse(raw.seasonNote.titleVi),
      detailVi: sanitizeConsumerProse(`${raw.seasonNote.summaryVi} ${raw.seasonNote.detailVi}`),
      sourceVi: stripInternalCorpusMarkers(raw.seasonNote.sourceVi),
    });
  }
  if (items.length === 0) return undefined;
  const seasonVi = input.lunarSeasonVi ?? deriveLunarSeasonFromMonth(input.lunarMonth);
  const napAmVi = raw.napAmNote?.napAm?.canonicalVi ?? input.napAmVi;
  return {
    ...(seasonVi ? { seasonVi } : {}),
    ...(napAmVi ? { napAmVi } : {}),
    items,
  };
}

function buildDateReadingV2(
  input: ReadingDocumentBuilderInput,
  tanBienBirthContext: TanBienBirthContextV2 | undefined,
): DateReadingV2 {
  const rawPillars = input.baziPillarsMeta ?? input.bazi?.pillars ?? [];
  const threePillars: DateReadingPillarV2[] = rawPillars.slice(0, 3).map((p) => {
    const metaNapAm = 'napAmVi' in p && typeof p.napAmVi === 'string' ? p.napAmVi : undefined;
    return {
      roleVi: p.roleVi,
      stemVi: p.stemVi,
      branchVi: p.branchVi,
      labelVi: `${p.stemVi} ${p.branchVi}`,
      ...(metaNapAm ? { napAmVi: metaNapAm } : {}),
    };
  });

  const dayOnlyReport = buildDayOnlyBaziObservations(input.bazi, input.targetYear);
  const dayOnlyBaziNotesVi: string[] = dayOnlyReport
    ? dayOnlyReport.observations.map((obs) => sanitizeConsumerProse(`${obs.titleVi}: ${obs.textVi}`))
    : [
        'Chưa có đủ dữ kiện ba trụ Năm–Tháng–Ngày hợp lệ để tổng hợp quan sát Bát Tự.',
      ];

  const dieuHau = evaluateCungThongDieuHau(input.bazi, { hourKnown: false });
  const cleanDieuHauNoteVi = dieuHau
    ? sanitizeConsumerProse(dieuHau.summaryVi)
    : undefined;
  const dayMasterVi =
    input.bazi?.dayMasterStemVi && input.bazi?.dayMasterElement
      ? `${input.bazi.dayMasterStemVi} (${input.bazi.dayMasterElement})`
      : input.bazi?.dayMasterStemVi;

  const pillarChain = threePillars.map((p) => `${p.roleVi} ${p.labelVi}`).join(' · ');

  return {
    headlineVi: dayMasterVi
      ? `Đọc theo ngày sinh (3 trụ) · Nhật chủ ${dayMasterVi}`
      : 'Đọc theo ngày sinh (chế độ bảo toàn 3 trụ)',
    explanationVi:
      `Chưa có giờ sinh xác thực nên hệ thống dừng ở ba trụ đã biết (${pillarChain || 'Năm – Tháng – Ngày'}) và không an 12 cung hay suy đoán giờ sinh. Toàn bộ quan sát bên dưới rút từ Tứ Trụ ba trụ (Tử Bình Chân Thuyên, Cùng Thông Bảo Giám) và bối cảnh năm/mùa sinh không phụ thuộc giờ.`,
    pillars: threePillars,
    ...(dayMasterVi ? { dayMasterVi } : {}),
    dayOnlyBaziNotesVi,
    ...(cleanDieuHauNoteVi ? { dieuHauNoteVi: cleanDieuHauNoteVi } : {}),
    ...(tanBienBirthContext ? { tanBienBirthContext } : {}),
    hourRectificationHintVi:
      'Nếu bạn có khoảng giờ ước lượng hoặc ký ức các mốc sự kiện lớn, có thể mở công cụ Khảo giờ sinh để đối chiếu ứng viên; hệ thống chỉ mở đủ 6 chương 12 cung sau khi bạn tự xác nhận khung giờ.',
  };
}

function hasBalancedParens(text: string): boolean {
  let depth = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '(') depth += 1;
    else if (ch === ')') {
      depth -= 1;
      if (depth < 0) return false;
    }
  }
  return depth === 0;
}

function splitTopLevel(text: string, delimiterRe: RegExp): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ch === '(') {
      depth += 1;
      continue;
    }
    if (ch === ')') {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (depth === 0) {
      const slice = text.slice(i);
      const match = delimiterRe.exec(slice);
      if (match && match.index === 0) {
        const segment = text.slice(start, i).trim();
        if (segment) parts.push(segment);
        i += match[0].length - 1;
        start = i + 1;
      }
    }
  }
  const tail = text.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

function finalizeBalancedSentence(text: string): string {
  let out = text.replace(/\s+/g, ' ').trim();
  if (!hasBalancedParens(out)) {
    const lastOpen = out.lastIndexOf('(');
    if (lastOpen > 0) {
      out = out.slice(0, lastOpen).trim();
    }
  }
  out = out.replace(/[,;:\-–—]+$/, '').trim();
  if (!out) return '';
  return /[.!?]$/.test(out) ? out : `${out}.`;
}

const CONTRAST_OPEN_RE =
  /(?<![\p{L}\p{N}])(?:dù|tuy|mặc dù|dẫu|nếu)(?![\p{L}\p{N}])/iu;
const CONTRAST_RESOLVE_RE =
  /(?<![\p{L}\p{N}])(?:nhưng|song|vẫn|lại|thì|sẽ)(?![\p{L}\p{N}])/iu;

function hasIncompleteClauseVi(text: string): boolean {
  if (isBareLeadInStub(text)) return true;
  return CONTRAST_OPEN_RE.test(text) && !CONTRAST_RESOLVE_RE.test(text);
}

function firstCleanSentence(raw: string, maxWords = 34): string {
  const cleaned = sanitizeConsumerProse(raw)
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';
  const first = cleaned.split(/(?<=[.!?])\s+/)[0] ?? cleaned;
  if (countWordsVi(first) <= maxWords && hasBalancedParens(first) && !isBareLeadInStub(first)) {
    return finalizeBalancedSentence(first);
  }
  const withoutParens = first
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  if (
    withoutParens.length >= 16 &&
    countWordsVi(withoutParens) <= maxWords &&
    hasBalancedParens(withoutParens) &&
    !isBareLeadInStub(withoutParens)
  ) {
    return finalizeBalancedSentence(withoutParens);
  }
  const candidate = withoutParens.length >= 16 ? withoutParens : first;
  const clauses = splitTopLevel(candidate, /^(?:;\s*|\s+—\s+)/);
  if (clauses.length > 1) {
    const kept: string[] = [];
    let words = 0;
    for (const c of clauses) {
      const w = countWordsVi(c);
      if (kept.length > 0 && words + w > maxWords) break;
      kept.push(c);
      words += w;
    }
    const joined = kept.join('; ').trim();
    if (joined && hasBalancedParens(joined) && !hasIncompleteClauseVi(joined)) {
      return finalizeBalancedSentence(joined);
    }
  }
  const commaParts = splitTopLevel(candidate, /^,\s+/);
  if (commaParts.length > 1) {
    const kept: string[] = [];
    let words = 0;
    for (const p of commaParts) {
      const w = countWordsVi(p);
      if (kept.length > 0 && words + w > maxWords && words >= 14) {
        const preview = kept.join(', ').trim();
        if (!hasIncompleteClauseVi(preview)) break;
      }
      kept.push(p);
      words += w;
    }
    if (kept.length < commaParts.length) {
      const joined = kept.join(', ').trim();
      if (joined && hasBalancedParens(joined) && !hasIncompleteClauseVi(joined)) {
        return finalizeBalancedSentence(joined);
      }
    }
  }
  return finalizeBalancedSentence(candidate);
}

function buildDateOnlyHero(
  input: ReadingDocumentBuilderInput,
  dateReading: DateReadingV2,
): HeroSummaryV2 {
  const seasonVi =
    input.chartMeta?.lunarSeasonVi ??
    input.lunarSeasonVi ??
    dateReading.tanBienBirthContext?.seasonVi;
  const napAmVi = dateReading.tanBienBirthContext?.napAmVi ?? input.napAmVi;
  const pillarChain = dateReading.pillars.map((p) => `${p.roleVi} ${p.labelVi}`).join(' · ');

  const subtitleParts: string[] = [];
  if (pillarChain) subtitleParts.push(`Ba trụ: ${pillarChain}`);
  if (napAmVi) subtitleParts.push(`Bản Mệnh ${napAmVi}`);
  if (seasonVi) subtitleParts.push(`Mùa sinh ${seasonVi}`);
  const subtitleVi = subtitleParts.length > 0
    ? `${subtitleParts.join(' · ')} — chỉ tổng hợp dữ kiện không phụ thuộc giờ sinh.`
    : 'Hiển thị dữ kiện bền vững không phụ thuộc giờ sinh: 3 trụ Năm–Tháng–Ngày, quan sát Bát Tự 3 trụ và bối cảnh Bản Mệnh – Mùa sinh.';

  const takeaways: string[] = [];
  if (dateReading.dayMasterVi) {
    takeaways.push(
      `Nhật chủ theo trụ Ngày là ${dateReading.dayMasterVi}; mức mạnh yếu cuối cùng chỉ chốt khi xác nhận đủ trụ Giờ.`,
    );
  }
  if (dateReading.dieuHauNoteVi) {
    takeaways.push(firstCleanSentence(dateReading.dieuHauNoteVi, 34));
  } else if (dateReading.dayOnlyBaziNotesVi[1]) {
    takeaways.push(firstCleanSentence(dateReading.dayOnlyBaziNotesVi[1], 34));
  }
  if (dateReading.tanBienBirthContext?.items[0]) {
    takeaways.push(firstCleanSentence(dateReading.tanBienBirthContext.items[0].detailVi, 34));
  } else if (dateReading.dayOnlyBaziNotesVi[2]) {
    takeaways.push(firstCleanSentence(dateReading.dayOnlyBaziNotesVi[2], 34));
  }
  if (takeaways.length < 3 && dateReading.tanBienBirthContext?.items[1]) {
    takeaways.push(firstCleanSentence(dateReading.tanBienBirthContext.items[1].detailVi, 34));
  }
  if (takeaways.length < 2) {
    takeaways.push('Chế độ bảo toàn giữ nguyên ranh giới: không an 12 cung Tử Vi và không suy diễn giờ sinh.');
  }

  return {
    headlineVi: sanitizeConsumerProse(dateReading.headlineVi),
    subtitleVi: sanitizeConsumerProse(subtitleVi),
    keyTakeawaysVi: takeaways.map(sanitizeConsumerProse).filter(Boolean).slice(0, 3),
    chartBasisMetaVi: `Chế độ 3 trụ (chưa rõ giờ sinh) · Năm xem ${input.targetYear}`,
    ...(seasonVi ? { seasonMetaVi: `Mùa sinh Âm lịch: ${seasonVi}` } : {}),
  };
}

function scoreChapterForHero(ch: ChapterDocumentV2): number {
  let score = 0;
  if (ch.hasTuViRules) score += 20 + Math.min(10, ch.provenance.ruleCount * 2);
  if (ch.baziBlock?.verdict === 'cung_huong') score += 18;
  else if (ch.baziBlock?.verdict === 'khac_huong') score += 15;
  else if (ch.hasBaziCrossCheck) score += 8;
  if (ch.id === 'ban-than') score += 6;
  if (ch.id === 'nghe') score += 5;
  if (ch.id === 'theo-nam') score += 4;
  return score;
}

const GENERIC_HERO_CUE_RE =
  /Giữ nhịp phát triển đều đặn|Chủ động nhận trách nhiệm|Lập kế hoạch năm dựa trên bức tranh tổng thể|Giờ sinh[–-]cung Mệnh|cần đối chiếu thêm chính tinh/i;

function pickSubstantiveHeroRule(ch: ChapterDocumentV2): ChapterDocumentV2['provenance']['rules'][number] | undefined {
  for (const rule of ch.provenance.rules) {
    if (/Giờ sinh[–-]cung Mệnh/i.test(rule.term)) continue;
    const candidate = rule.practicalCueVi ?? rule.meaningVi;
    if (GENERIC_HERO_CUE_RE.test(candidate)) continue;
    return rule;
  }
  return undefined;
}

function formatChapterTakeaway(
  ch: ChapterDocumentV2,
  timing: ReadingTimingContextInput | undefined,
  targetYear: number,
): string | undefined {
  const shortTitle = ch.titleVi.split(' · ')[0] ?? ch.titleVi;
  const verdictTag =
    ch.baziBlock?.verdict === 'cung_huong'
      ? ' (Cùng hướng với Bát Tự)'
      : ch.baziBlock?.verdict === 'khac_huong'
        ? ' (Khác hướng với Bát Tự, cần đọc song song)'
        : '';

  const substantiveRule = ch.hasTuViRules ? pickSubstantiveHeroRule(ch) : undefined;
  const primaryGuidance = ch.guidanceBulletsVi?.[0];

  if (ch.id === 'theo-nam') {
    const dhAnchor =
      timing?.daiHanPalaceName && timing.daiHanStartAge !== undefined && timing.daiHanEndAge !== undefined
        ? `Đại vận ${timing.daiHanStartAge}–${timing.daiHanEndAge} tuổi Âm tại ${timing.daiHanPalaceName}${timing.daiHanBranchVi ? ` (${timing.daiHanBranchVi})` : ''}`
        : timing?.daiHanPalaceName
          ? `Đại vận tại ${timing.daiHanPalaceName}${timing.daiHanBranchVi ? ` (${timing.daiHanBranchVi})` : ''}`
          : '';
    if (substantiveRule) {
      const ruleText = calibratePalaceAndAgeCue(
        stripRepeatedDisclaimers(substantiveRule.practicalCueVi ?? substantiveRule.meaningVi),
        substantiveRule.palace || timing?.daiHanPalaceName,
        timing?.nominalAge,
      );
      const topSentence = firstCleanSentence(ruleText, 28);
      return dhAnchor
        ? `Vận trình ${targetYear}${verdictTag}: ${dhAnchor}. ${topSentence}`
        : `Vận trình ${targetYear}${verdictTag}: ${topSentence}`;
    }
    if (ch.hasTuViRules && primaryGuidance) {
      const topSentence = firstCleanSentence(primaryGuidance, 28);
      return dhAnchor
        ? `Vận trình ${targetYear}${verdictTag}: ${dhAnchor}. ${topSentence}`
        : `Vận trình ${targetYear}${verdictTag}: ${topSentence}`;
    }
    if (ch.baziBlock) {
      const baziSentence = firstCleanSentence(ch.baziBlock.summaryVi, 28);
      return dhAnchor
        ? `Vận trình ${targetYear} (Bát Tự độc lập): ${dhAnchor}. ${baziSentence}`
        : `Vận trình ${targetYear} (Bát Tự độc lập): ${baziSentence}`;
    }
    if (primaryGuidance) {
      const topSentence = firstCleanSentence(primaryGuidance, 28);
      return dhAnchor
        ? `Vận trình ${targetYear}${verdictTag}: ${dhAnchor}. ${topSentence}`
        : `Vận trình ${targetYear}${verdictTag}: ${topSentence}`;
    }
    if (dhAnchor) {
      return `Vận trình ${targetYear}: ${dhAnchor}, trọng tâm điều tiết nguồn lực theo trục vận đang hành.`;
    }
  }

  if (substantiveRule) {
    const cleanText = calibratePalaceAndAgeCue(
      stripRepeatedDisclaimers(substantiveRule.practicalCueVi ?? substantiveRule.meaningVi),
      substantiveRule.palace,
      timing?.nominalAge,
    );
    return `${shortTitle}${verdictTag}: ${firstCleanSentence(cleanText, 30)}`;
  }
  if (ch.hasTuViRules && primaryGuidance) {
    return `${shortTitle}${verdictTag}: ${firstCleanSentence(primaryGuidance, 30)}`;
  }
  if (ch.baziBlock) {
    return `${shortTitle} (Bát Tự độc lập): ${firstCleanSentence(ch.baziBlock.summaryVi, 30)}`;
  }
  if (primaryGuidance) {
    return `${shortTitle}${verdictTag}: ${firstCleanSentence(primaryGuidance, 30)}`;
  }
  const pracFirst = firstCleanSentence(ch.practicalImplicationVi, 30);
  if (pracFirst) return `${shortTitle}: ${pracFirst}`;
  const leadFirst = firstCleanSentence(ch.leadParagraphVi, 30);
  return leadFirst ? `${shortTitle}: ${leadFirst}` : undefined;
}

function buildChartGroundedHero(
  input: ReadingDocumentBuilderInput,
  chapters: readonly ChapterDocumentV2[],
  tanBienBirthContext: TanBienBirthContextV2 | undefined,
  chartMeta: ReadingChartMetaInput,
  timing: ReadingTimingContextInput | undefined,
): HeroSummaryV2 {
  const menh =
    input.palacesByBranch.find((p) => p.isMenh && p.palaceName === 'Mệnh') ??
    (input.menhBranch !== undefined
      ? input.palacesByBranch.find((p) => p.branchIndex === input.menhBranch)
      : undefined) ??
    input.palacesByBranch.find((p) => p.palaceName === 'Mệnh');

  const than =
    input.palacesByBranch.find((p) => p.isThan) ??
    (input.thanBranch !== undefined
      ? input.palacesByBranch.find((p) => p.branchIndex === input.thanBranch)
      : undefined);

  const menhMarks = menh
    ? [menh.tuanTrung ? 'Tuần Trung' : '', menh.trietLo ? 'Triệt Lộ' : ''].filter(Boolean)
    : [];
  const menhMarkTag = menhMarks.length > 0 ? ` (${menhMarks.join(' & ')} án ngữ)` : '';

  let menhSummaryVi = 'Cung Mệnh đang được đối chiếu trực tiếp từ lá số';
  if (menh) {
    if (!menh.voChinhDieu && menh.majorStars.length > 0) {
      const stars = menh.majorStars.map(formatStarLabel).join(' – ');
      menhSummaryVi = `Mệnh tại ${menh.branchVi} có ${stars} tọa thủ${menhMarkTag}`;
    } else if (menh.borrowedMajorStars.length > 0) {
      const borrowed = menh.borrowedMajorStars.map(formatStarLabel).join(' – ');
      menhSummaryVi = `Mệnh Vô Chính Diệu tại ${menh.branchVi}${menhMarkTag}, mượn đối cung ${borrowed} (tham khảo chiếu)`;
    } else {
      menhSummaryVi = `Mệnh Vô Chính Diệu tại ${menh.branchVi}${menhMarkTag}`;
    }
  }

  const thanSummaryVi = than
    ? than.palaceName === 'Mệnh'
      ? `Thân đồng cung Mệnh tại ${than.branchVi}`
      : `Thân cư ${than.palaceName} tại ${than.branchVi}`
    : undefined;

  const headlineVi = thanSummaryVi
    ? `${menhSummaryVi}; ${thanSummaryVi}.`
    : `${menhSummaryVi}.`;

  const subtitleParts: string[] = [];
  if (chartMeta.napAmVi) subtitleParts.push(`Bản Mệnh ${chartMeta.napAmVi}`);
  if (chartMeta.cucNameVi) subtitleParts.push(chartMeta.cucNameVi);
  if (chartMeta.menhCucRelationVi) subtitleParts.push(chartMeta.menhCucRelationVi);
  if (chartMeta.amDuongLyVi) subtitleParts.push(chartMeta.amDuongLyVi);
  const seasonVi = chartMeta.lunarSeasonVi ?? tanBienBirthContext?.seasonVi;
  if (seasonVi) subtitleParts.push(`Mùa sinh ${seasonVi}`);
  if (input.bazi?.dayMasterStemVi) {
    subtitleParts.push(
      `Bát Tự Nhật chủ ${input.bazi.dayMasterStemVi}${input.bazi.strengthLabelVi ? ` (${input.bazi.strengthLabelVi})` : ''}`,
    );
  }
  if (
    timing?.daiHanPalaceName &&
    timing.daiHanStartAge !== undefined &&
    timing.daiHanEndAge !== undefined
  ) {
    subtitleParts.push(
      `Đại vận ${timing.daiHanStartAge}–${timing.daiHanEndAge} tuổi Âm tại ${timing.daiHanPalaceName}`,
    );
  }
  const subtitleVi = subtitleParts.length > 0
    ? sanitizeConsumerProse(`${subtitleParts.join(' · ')}.`)
    : 'Tổng hợp trục lá số trực tiếp từ cấu trúc 12 cung và Tứ Trụ Bát Tự.';

  // Build 3 balanced, chart-specific takeaways spanning (1) Bản thân/Nghề, (2) Tài/Tình cảm or runner-up, (3) Vận trình năm
  const byId = new Map<ReadingChapterId, ChapterDocumentV2>(chapters.map((ch) => [ch.id, ch]));
  const pickedChapters: ChapterDocumentV2[] = [];
  const pushUniqueChapter = (ch: ChapterDocumentV2 | undefined) => {
    if (ch && ch.id !== 'tat-ach' && !pickedChapters.some((x) => x.id === ch.id)) {
      pickedChapters.push(ch);
    }
  };

  const identityCandidates = [byId.get('ban-than'), byId.get('nghe')]
    .filter((ch): ch is ChapterDocumentV2 => Boolean(ch))
    .sort((a, b) => scoreChapterForHero(b) - scoreChapterForHero(a));
  pushUniqueChapter(identityCandidates[0]);

  const domainCandidates = [byId.get('tai-dien'), byId.get('tinh-cam'), identityCandidates[1]]
    .filter((ch): ch is ChapterDocumentV2 => Boolean(ch))
    .sort((a, b) => scoreChapterForHero(b) - scoreChapterForHero(a));
  pushUniqueChapter(domainCandidates[0]);

  pushUniqueChapter(byId.get('theo-nam'));

  // Fill any remaining slot up to 3 from highest-scoring remaining non-tat-ach chapters
  if (pickedChapters.length < 3) {
    const remaining = chapters
      .filter((ch) => ch.id !== 'tat-ach' && !pickedChapters.some((x) => x.id === ch.id))
      .sort((a, b) => scoreChapterForHero(b) - scoreChapterForHero(a));
    for (const ch of remaining) {
      pushUniqueChapter(ch);
      if (pickedChapters.length >= 3) break;
    }
  }

  const keyTakeawaysVi: string[] = [];
  for (const ch of pickedChapters) {
    const line = formatChapterTakeaway(ch, timing, input.targetYear);
    if (line && !keyTakeawaysVi.includes(line)) {
      keyTakeawaysVi.push(sanitizeConsumerProse(line));
    }
    if (keyTakeawaysVi.length >= 3) break;
  }
  if (keyTakeawaysVi.length < 2) {
    keyTakeawaysVi.push(
      `Toàn bộ 6 chương đối chiếu trực tiếp trên cùng một bản lá số năm ${input.targetYear}, tách bạch rõ phần Tử Vi và Bát Tự.`,
    );
  }

  const siloLabel =
    input.silo === 'nam-phai'
      ? 'Nam Phái'
      : input.silo === 'toan-thu'
        ? 'Toàn Thư'
        : 'Bắc Phái Phi Tinh';
  const yearMeta =
    typeof timing?.nominalAge === 'number'
      ? `Năm hạn ${input.targetYear} (${timing.nominalAge} tuổi Âm)`
      : `Năm hạn ${input.targetYear}`;
  const metaParts = [
    siloLabel,
    menh ? `Mệnh ${menh.branchVi}` : '',
    thanSummaryVi ?? '',
    chartMeta.cucNameVi ?? '',
    yearMeta,
  ].filter(Boolean);

  return {
    headlineVi: sanitizeConsumerProse(headlineVi),
    subtitleVi,
    keyTakeawaysVi: keyTakeawaysVi.slice(0, 3),
    chartBasisMetaVi: sanitizeConsumerProse(metaParts.join(' · ')),
    menhSummaryVi: sanitizeConsumerProse(menhSummaryVi),
    ...(thanSummaryVi ? { thanSummaryVi: sanitizeConsumerProse(thanSummaryVi) } : {}),
    ...(chartMeta.menhCucRelationVi ? { menhCucRelationVi: sanitizeConsumerProse(chartMeta.menhCucRelationVi) } : {}),
    ...(seasonVi ? { seasonMetaVi: `Mùa sinh ${seasonVi}` } : {}),
  };
}

function compactFlipCondition(raw: string): string {
  const cleaned = sanitizeConsumerProse(raw);
  const idx = cleaned.indexOf('; ngoài ra,');
  if (idx > 20) return `${cleaned.slice(0, idx)}.`;
  return cleaned;
}

function mapRuleToPalaceNote(rule: EvidenceMatchedRule, nominalAge?: number): PalaceReadingNoteV2 {
  const cleanMeaning = sanitizeConsumerProse(
    calibratePalaceAndAgeCue(stripRepeatedDisclaimers(rule.meaningVi), rule.palace, nominalAge),
  );
  const cleanCue = rule.practicalCueVi
    ? sanitizeConsumerProse(
        calibratePalaceAndAgeCue(stripRepeatedDisclaimers(rule.practicalCueVi), rule.palace, nominalAge),
      )
    : cleanMeaning;
  return {
    id: rule.ruleId,
    palace: rule.palace,
    section: rule.section,
    term: rule.term,
    placementVi: sanitizeConsumerProse(rule.placementVi),
    meaningVi: cleanMeaning,
    practicalCueVi: cleanCue,
    flipConditionVi: compactFlipCondition(rule.flipConditionVi),
    sourceVi: stripInternalCorpusMarkers(rule.sourceLabelVi),
    direction: rule.direction,
  };
}

function buildPalaceDetailsByBranch(
  input: ReadingDocumentBuilderInput,
  packetsByTopic: Readonly<Record<GroundedReadingTopic, ReadingEvidencePacket>>,
  nominalAge?: number,
): Readonly<Record<number, PalaceReadingDetailV2>> {
  const details: Record<number, PalaceReadingDetailV2> = {};

  // 1. Evaluate all 5 non-default palaces via Tier 2 fivePalacesRules.ts (clean internal line markers)
  const fivePalacesMap = evaluateAllFivePalacesDetailV2({
    silo: input.silo,
    isInvariantMasked: !input.hourKnown,
    palacesByBranch: input.palacesByBranch,
  });
  for (const [k, v] of Object.entries(fivePalacesMap)) {
    details[Number(k)] = {
      ...v,
      summaryVi: sanitizeConsumerProse(calibratePalaceAndAgeCue(v.summaryVi, v.palaceName, nominalAge)),
      ...(v.abstentionVi ? { abstentionVi: sanitizeConsumerProse(v.abstentionVi) } : {}),
      notes: v.notes.map((n) => ({
        id: n.id,
        palace: n.palace,
        section: n.section,
        term: n.term,
        placementVi: sanitizeConsumerProse(n.placementVi),
        meaningVi: sanitizeConsumerProse(
          calibratePalaceAndAgeCue(stripRepeatedDisclaimers(n.meaningVi), n.palace, nominalAge),
        ),
        practicalCueVi: sanitizeConsumerProse(
          calibratePalaceAndAgeCue(stripRepeatedDisclaimers(n.practicalCueVi), n.palace, nominalAge),
        ),
        flipConditionVi: compactFlipCondition(n.flipConditionVi),
        sourceVi: stripInternalCorpusMarkers(n.sourceVi),
        ...(n.direction ? { direction: n.direction } : {}),
        ...(n.toanThuNoteVi ? { toanThuNoteVi: sanitizeConsumerProse(n.toanThuNoteVi) } : {}),
      })),
    };
  }

  // 2. Gather matched Tử Vi rules by palace name from the 5 grounded topic packets
  const rulesByPalace = new Map<string, EvidenceMatchedRule[]>();
  const seenRuleId = new Set<string>();
  for (const topic of GROUNDED_READING_TOPICS) {
    const packet = packetsByTopic[topic];
    for (const rule of packet.matchedRules) {
      if (rule.system !== 'tuvi-nam-phai') continue;
      if (seenRuleId.has(rule.ruleId)) continue;
      seenRuleId.add(rule.ruleId);
      const list = rulesByPalace.get(rule.palace) ?? [];
      list.push(rule);
      rulesByPalace.set(rule.palace, list);
    }
  }

  // 3. Populate remaining 7 palaces (Tật Ách + 6 core reading palaces)
  for (const palace of input.palacesByBranch) {
    if (details[palace.branchIndex]) continue;

    const vcdNoticeVi = palace.voChinhDieu || palace.majorStars.length === 0
      ? sanitizeConsumerProse(
          palace.borrowedMajorStars.length > 0
            ? `Cung ${palace.palaceName} (${palace.branchVi}) là Vô Chính Diệu; sao mượn từ cung đối chiếu (${palace.borrowedMajorStars.map(formatStarLabel).join(', ')}) chỉ dùng tham khảo chiếu, không tính như sao cư trực tiếp.`
            : `Cung ${palace.palaceName} (${palace.branchVi}) là Vô Chính Diệu (không có chính tinh cư trực tiếp).`,
        )
      : null;

    if (palace.palaceName === 'Tật Ách') {
      details[palace.branchIndex] = {
        branchIndex: palace.branchIndex,
        branchVi: palace.branchVi,
        palaceName: palace.palaceName,
        isFivePalaceSource: false,
        supported: true,
        summaryVi: sanitizeConsumerProse(
          describeHealthCulturalFacts(palace) ??
            `Cung Tật Ách tại chi ${palace.branchVi}: chỉ ghi nhận dữ kiện vị trí sao, không quy nạp bệnh lý.`,
        ),
        notes: [],
        abstentionVi: null,
        vcdNoticeVi,
        culturalScopeNoteVi: CULTURAL_TAT_ACH_SCOPE_NOTE_VI,
      };
      continue;
    }

    const palaceRules = input.silo === 'nam-phai' ? (rulesByPalace.get(palace.palaceName) ?? []) : [];
    const notes: PalaceReadingNoteV2[] = palaceRules.map((r) => mapRuleToPalaceNote(r, nominalAge));

    let summaryVi: string;
    let abstentionVi: string | null = null;

    if (notes.length > 0) {
      summaryVi = sanitizeConsumerProse(
        notes
          .slice(0, 2)
          .map((n) => `${n.term}: ${stripRepeatedDisclaimers(n.meaningVi)}`)
          .join(' '),
      );
    } else if (input.silo !== 'nam-phai') {
      const siloName = input.silo === 'toan-thu' ? 'Toàn Thư' : 'Bắc Phái Phi Tinh';
      summaryVi = `Cung ${palace.palaceName} tại chi ${palace.branchVi} (${palace.majorStars.length > 0 ? palace.majorStars.map(formatStarLabel).join(', ') : 'Vô Chính Diệu'}) theo phép an sao ${siloName}.`;
      abstentionVi = `Tập quy tắc nguồn Tử Vi Đẩu Số Tân Biên hiện chỉ áp dụng cho hệ Nam Phái; không trộn sang hệ ${siloName}.`;
    } else {
      const cleanAbs = sanitizeConsumerProse(
        describePalaceAbstention(palace, `cung ${palace.palaceName}`),
      );
      summaryVi =
        cleanAbs ||
        `Cung ${palace.palaceName} tại chi ${palace.branchVi} (${palace.majorStars.length > 0 ? palace.majorStars.map(formatStarLabel).join(', ') : 'Vô Chính Diệu'}) cần đọc tổng hòa từ thế sao tọa thủ, độ sáng và hội chiếu tam phương.`;
      abstentionVi = null;
    }

    details[palace.branchIndex] = {
      branchIndex: palace.branchIndex,
      branchVi: palace.branchVi,
      palaceName: palace.palaceName,
      isFivePalaceSource: false,
      supported: true,
      summaryVi,
      notes,
      abstentionVi,
      vcdNoticeVi,
    };
  }

  return details;
}

export function buildReadingDocumentV2(input: ReadingDocumentBuilderInput): ReadingDocumentV2 {
  const hourKnown = Boolean(input.hourKnown && input.palacesByBranch.length === 12);
  const siloBoundaryNoteVi = buildSiloBoundaryNote(input.silo);
  const tanBienBirthContext = mapTanBienBirthContextV2(input);

  // Unknown-hour path: strict date_only mode with 0 12-palace claims or inferred hours
  if (!hourKnown) {
    const dateReading = buildDateReadingV2(input, tanBienBirthContext);
    const hero = buildDateOnlyHero(input, dateReading);
    return {
      schemaVersion: READING_DOCUMENT_SCHEMA_VERSION,
      ruleVersion: READING_DOCUMENT_RULE_VERSION,
      mode: 'date_only',
      silo: input.silo,
      ...(siloBoundaryNoteVi ? { siloBoundaryNoteVi } : {}),
      targetYear: input.targetYear,
      hero,
      chapters: [],
      dateReading,
      palaceDetailsByBranch: {},
      ...(tanBienBirthContext ? { tanBienBirthContext } : {}),
      methodologyFooterVi: METHODOLOGY_FOOTER_VI,
    };
  }

  // Known-hour path: resolve or build all 5 grounded topic packets
  const napAmElementVi: FiveElementVi | undefined = lookupTanBienNapAm(input.napAmVi)?.elementVi;
  const lunarSeasonVi = input.lunarSeasonVi ?? deriveLunarSeasonFromMonth(input.lunarMonth);
  const matchingAnnual =
    input.annual && input.annual.targetYear === input.targetYear ? input.annual : undefined;

  const packetsByTopic = {} as Record<GroundedReadingTopic, ReadingEvidencePacket>;
  const excerptsByTopic = {} as Record<GroundedReadingTopic, readonly SourceExcerpt[]>;

  for (const topic of GROUNDED_READING_TOPICS) {
    const existing = input.precomputedReadings?.[topic];
    if (existing) {
      packetsByTopic[topic] = existing.packet;
      excerptsByTopic[topic] = existing.supportingExcerpts;
    } else {
      packetsByTopic[topic] = buildTopicEvidencePacketCore(
        {
          silo: input.silo,
          hourKnown: true,
          hourCertaintyMode: input.hourCertaintyMode,
          palacesByBranch: input.palacesByBranch,
          ...(input.menhBranch !== undefined ? { menhBranch: input.menhBranch } : {}),
          ...(input.thanBranch !== undefined ? { thanBranch: input.thanBranch } : {}),
          ...(input.lunarYearStemVi ? { lunarYearStemVi: input.lunarYearStemVi } : {}),
          ...(lunarSeasonVi ? { lunarSeasonVi } : {}),
          ...(input.shichenBranchVi ? { shichenBranchVi: input.shichenBranchVi } : {}),
          ...(napAmElementVi ? { napAmElementVi } : {}),
          ...(matchingAnnual ? { annual: matchingAnnual } : {}),
          ...(input.bazi ? { bazi: input.bazi } : {}),
        },
        topic,
      );
      excerptsByTopic[topic] = [];
    }
  }

  const findPalace = (name: string) => input.palacesByBranch.find((p) => p.palaceName === name);
  const menhPalace =
    input.palacesByBranch.find((p) => p.isMenh && p.palaceName === 'Mệnh') ?? findPalace('Mệnh');
  const thanPalace =
    input.palacesByBranch.find((p) => p.isThan) ??
    (input.thanBranch !== undefined
      ? input.palacesByBranch.find((p) => p.branchIndex === input.thanBranch)
      : undefined);
  const phucDucPalace = findPalace('Phúc Đức');
  const quanLocPalace = findPalace('Quan Lộc');
  const taiBachPalace = findPalace('Tài Bạch');
  const dienTrachPalace = findPalace('Điền Trạch');
  const phuThePalace = findPalace('Phu Thê');
  const tatAchPalace = findPalace('Tật Ách');

  const resolvedChartMeta: ReadingChartMetaInput = {
    ...(input.cucNameVi ? { cucNameVi: input.cucNameVi } : {}),
    ...(input.menhCucRelationVi ? { menhCucRelationVi: input.menhCucRelationVi } : {}),
    ...(input.amDuongLyVi ? { amDuongLyVi: input.amDuongLyVi } : {}),
    ...(input.yinYangLabelVi ? { yinYangLabelVi: input.yinYangLabelVi } : {}),
    ...(input.napAmVi ? { napAmVi: input.napAmVi } : {}),
    ...(lunarSeasonVi ? { lunarSeasonVi } : {}),
    ...(input.chartMeta ?? {}),
  };

  const isValidBranchIndex = (v: number | null | undefined): v is number =>
    typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 12;

  const resolvedTiming: ReadingTimingContextInput | undefined =
    input.timing || matchingAnnual
      ? (() => {
          const t = input.timing;
          const a = matchingAnnual;
          const resolvedYear = t?.targetYear ?? input.targetYear;
          const annualMatchesYear = Boolean(a && a.targetYear === resolvedYear);

          const rawDhBranch =
            t?.daiHanPalaceBranch !== undefined
              ? t.daiHanPalaceBranch
              : annualMatchesYear
                ? (a?.activeDaiHanPalaceBranch ?? null)
                : null;
          const dhBranch = isValidBranchIndex(rawDhBranch) ? rawDhBranch : null;
          const dhPalace =
            dhBranch !== null
              ? input.palacesByBranch.find((p) => p.branchIndex === dhBranch)
              : undefined;
          const dhAge = dhBranch !== null ? input.palaceAgeByBranch?.[dhBranch] : undefined;

          const rawLnBranch =
            t?.luuNienPalaceBranch !== undefined
              ? t.luuNienPalaceBranch
              : annualMatchesYear
                ? (a?.luuNienPalaceBranch ?? null)
                : null;
          const lnBranch = isValidBranchIndex(rawLnBranch) ? rawLnBranch : null;

          const rawThBranch =
            t?.tieuHanPalaceBranch !== undefined
              ? t.tieuHanPalaceBranch
              : annualMatchesYear
                ? (a?.tieuHanPalaceBranch ?? null)
                : null;
          const thBranch = isValidBranchIndex(rawThBranch) ? rawThBranch : null;

          const lnPalace =
            lnBranch !== null
              ? input.palacesByBranch.find((p) => p.branchIndex === lnBranch)
              : undefined;
          const thPalace =
            thBranch !== null
              ? input.palacesByBranch.find((p) => p.branchIndex === thBranch)
              : undefined;

          const yearCanChiVi =
            t?.yearCanChiVi ?? (annualMatchesYear ? a?.yearCanChiVi : undefined);
          const daiHanPalaceName = t?.daiHanPalaceName ?? dhPalace?.palaceName;
          const daiHanBranchVi = t?.daiHanBranchVi ?? dhPalace?.branchVi;
          const daiHanStemVi = t?.daiHanStemVi ?? dhAge?.stemVi;
          const daiHanStartAge = t?.daiHanStartAge ?? dhAge?.daiHanStartAge;
          const daiHanEndAge = t?.daiHanEndAge ?? dhAge?.daiHanEndAge;
          const luuNienPalaceName = t?.luuNienPalaceName ?? lnPalace?.palaceName;
          const luuNienBranchVi = t?.luuNienBranchVi ?? lnPalace?.branchVi;
          const tieuHanPalaceName = t?.tieuHanPalaceName ?? thPalace?.palaceName;
          const tieuHanBranchVi = t?.tieuHanBranchVi ?? thPalace?.branchVi;

          return {
            targetYear: resolvedYear,
            ...(yearCanChiVi ? { yearCanChiVi } : {}),
            ...(t?.nominalAge !== undefined ? { nominalAge: t.nominalAge } : {}),
            ...(t?.banMenhSihua ? { banMenhSihua: t.banMenhSihua } : {}),
            daiHanPalaceBranch: dhBranch,
            ...(daiHanPalaceName ? { daiHanPalaceName } : {}),
            ...(daiHanBranchVi ? { daiHanBranchVi } : {}),
            ...(daiHanStemVi ? { daiHanStemVi } : {}),
            ...(daiHanStartAge !== undefined ? { daiHanStartAge } : {}),
            ...(daiHanEndAge !== undefined ? { daiHanEndAge } : {}),
            ...(t?.daiHanSihua ? { daiHanSihua: t.daiHanSihua } : {}),
            luuNienPalaceBranch: lnBranch,
            ...(luuNienPalaceName ? { luuNienPalaceName } : {}),
            ...(luuNienBranchVi ? { luuNienBranchVi } : {}),
            tieuHanPalaceBranch: thBranch,
            ...(tieuHanPalaceName ? { tieuHanPalaceName } : {}),
            ...(tieuHanBranchVi ? { tieuHanBranchVi } : {}),
            ...(t?.luuNienSihua ? { luuNienSihua: t.luuNienSihua } : {}),
            ...(t?.activeBaziDaiVanVi ? { activeBaziDaiVanVi: t.activeBaziDaiVanVi } : {}),
            ...(t?.activeBaziDaiVan ? { activeBaziDaiVan: t.activeBaziDaiVan } : {}),
            ...(t?.baziPhuUcDungThanVi ? { baziPhuUcDungThanVi: t.baziPhuUcDungThanVi } : {}),
          };
        })()
      : undefined;

  // Pre-compute zero-PII ChartNarrativeSpineV2 in-memory BEFORE composing Chapters 1–6
  const narrativeSpine = buildChartNarrativeSpineV2({
    allPalaces: input.palacesByBranch,
    menhPalace,
    thanPalace,
    chartMeta: resolvedChartMeta,
    timing: resolvedTiming,
    annual: matchingAnnual,
    lunarYearStemVi: input.lunarYearStemVi,
    targetYear: input.targetYear,
  });

  const annualPalaces: TopicPalaceInput[] = [];
  if (resolvedTiming?.daiHanPalaceBranch != null) {
    const dh = input.palacesByBranch.find((p) => p.branchIndex === resolvedTiming.daiHanPalaceBranch);
    if (dh) annualPalaces.push(dh);
  }
  if (resolvedTiming?.tieuHanPalaceBranch != null) {
    const th = input.palacesByBranch.find((p) => p.branchIndex === resolvedTiming.tieuHanPalaceBranch);
    if (th && !annualPalaces.some((x) => x.branchIndex === th.branchIndex)) annualPalaces.push(th);
  }
  if (annualPalaces.length === 0 && resolvedTiming?.luuNienPalaceBranch != null) {
    const ln = input.palacesByBranch.find((p) => p.branchIndex === resolvedTiming.luuNienPalaceBranch);
    if (ln) annualPalaces.push(ln);
  }

  const sharedComposerContext = {
    allPalaces: input.palacesByBranch,
    ...(thanPalace ? { thanPalace } : {}),
    chartMeta: resolvedChartMeta,
    ...(matchingAnnual ? { annual: matchingAnnual } : {}),
    ...(resolvedTiming ? { timing: resolvedTiming } : {}),
    ...(input.palaceAgeByBranch ? { palaceAgeByBranch: input.palaceAgeByBranch } : {}),
    ...(input.bazi ? { bazi: input.bazi } : {}),
    ...(tanBienBirthContext ? { tanBienBirthContext } : {}),
    spine: narrativeSpine,
  };

  const tatAchDieuHau = evaluateCungThongDieuHau(input.bazi, { hourKnown: true });

  const chapters: readonly ChapterDocumentV2[] = [
    composeChapterFromPacket({
      id: 'ban-than',
      titleVi: 'Bản thân · Mệnh – Thân – Phúc Đức',
      packet: packetsByTopic['ban-than'],
      supportingExcerpts: excerptsByTopic['ban-than'],
      palaces: [menhPalace, phucDucPalace].filter((p): p is TopicPalaceInput => Boolean(p)),
      primaryPalaceNames: ['Mệnh', 'Phúc Đức'],
      silo: input.silo,
      targetYear: input.targetYear,
      ...sharedComposerContext,
      ...(input.chapterEvidenceById?.['ban-than']
        ? { chapterEvidence: input.chapterEvidenceById['ban-than'] }
        : {}),
    }),
    composeChapterFromPacket({
      id: 'nghe',
      titleVi: 'Nghề nghiệp · Cung Quan Lộc',
      packet: packetsByTopic['nghe-nghiep'],
      supportingExcerpts: excerptsByTopic['nghe-nghiep'],
      palaces: quanLocPalace ? [quanLocPalace] : [],
      primaryPalaceNames: ['Quan Lộc'],
      silo: input.silo,
      targetYear: input.targetYear,
      ...sharedComposerContext,
      ...(input.chapterEvidenceById?.nghe
        ? { chapterEvidence: input.chapterEvidenceById.nghe }
        : {}),
    }),
    composeChapterFromPacket({
      id: 'tai-dien',
      titleVi: 'Tài chính & Nhà cửa · Tài Bạch – Điền Trạch',
      packet: packetsByTopic['tai-dien'],
      supportingExcerpts: excerptsByTopic['tai-dien'],
      palaces: [taiBachPalace, dienTrachPalace].filter((p): p is TopicPalaceInput => Boolean(p)),
      primaryPalaceNames: ['Tài Bạch', 'Điền Trạch'],
      silo: input.silo,
      targetYear: input.targetYear,
      ...sharedComposerContext,
      ...(input.chapterEvidenceById?.['tai-dien']
        ? { chapterEvidence: input.chapterEvidenceById['tai-dien'] }
        : {}),
    }),
    composeChapterFromPacket({
      id: 'tinh-cam',
      titleVi: 'Tình cảm & Gia đạo · Cung Phu Thê',
      packet: packetsByTopic['phu-the'],
      supportingExcerpts: excerptsByTopic['phu-the'],
      palaces: phuThePalace ? [phuThePalace] : [],
      primaryPalaceNames: ['Phu Thê'],
      silo: input.silo,
      targetYear: input.targetYear,
      ...sharedComposerContext,
      ...(input.chapterEvidenceById?.['tinh-cam']
        ? { chapterEvidence: input.chapterEvidenceById['tinh-cam'] }
        : {}),
    }),
    composeTatAchChapter({
      palace: tatAchPalace,
      allPalaces: input.palacesByBranch,
      silo: input.silo,
      targetYear: input.targetYear,
      chartMeta: resolvedChartMeta,
      ...(matchingAnnual ? { annual: matchingAnnual } : {}),
      ...(resolvedTiming ? { timing: resolvedTiming } : {}),
      ...(input.chapterEvidenceById?.['tat-ach']
        ? { chapterEvidence: input.chapterEvidenceById['tat-ach'] }
        : {}),
      ...(input.palaceAgeByBranch ? { palaceAgeByBranch: input.palaceAgeByBranch } : {}),
      ...(tatAchDieuHau ? { dieuHau: tatAchDieuHau } : {}),
      culturalScopeNoteVi: CULTURAL_TAT_ACH_SCOPE_NOTE_VI,
      spine: narrativeSpine,
    }),
    composeChapterFromPacket({
      id: 'theo-nam',
      titleVi: `Vận trình năm ${input.targetYear} · Đại hạn – Tiểu hạn`,
      packet: packetsByTopic['theo-nam'],
      supportingExcerpts: excerptsByTopic['theo-nam'],
      palaces: annualPalaces,
      primaryPalaceNames: [
        ...new Set([
          ...annualPalaces.map((p) => p.palaceName),
          ...(resolvedTiming?.luuNienPalaceName ? [resolvedTiming.luuNienPalaceName] : []),
        ]),
      ],
      silo: input.silo,
      targetYear: input.targetYear,
      ...sharedComposerContext,
      ...(input.chapterEvidenceById?.['theo-nam']
        ? { chapterEvidence: input.chapterEvidenceById['theo-nam'] }
        : {}),
    }),
  ];

  const hero = buildChartGroundedHero(
    input,
    chapters,
    tanBienBirthContext,
    resolvedChartMeta,
    resolvedTiming,
  );
  const palaceDetailsByBranch = buildPalaceDetailsByBranch(
    input,
    packetsByTopic,
    resolvedTiming?.nominalAge,
  );

  return {
    schemaVersion: READING_DOCUMENT_SCHEMA_VERSION,
    ruleVersion: READING_DOCUMENT_RULE_VERSION,
    mode: 'full_6_chapters',
    silo: input.silo,
    ...(siloBoundaryNoteVi ? { siloBoundaryNoteVi } : {}),
    targetYear: input.targetYear,
    hero,
    chapters,
    palaceDetailsByBranch,
    ...(tanBienBirthContext ? { tanBienBirthContext } : {}),
    methodologyFooterVi: METHODOLOGY_FOOTER_VI,
  };
}
