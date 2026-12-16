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
  type ChapterBaziBlockV2,
  type ChapterDocumentV2,
  type DateReadingPillarV2,
  type DateReadingV2,
  type HeroSummaryV2,
  type PalaceReadingDetailV2,
  type PalaceReadingNoteV2,
  type ReadingDocumentV2,
  type ReadingSiloId,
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
  composeChapterFromPacket,
  countWordsVi,
  stripInternalCorpusMarkers,
  stripRepeatedDisclaimers,
} from './discourseComposer.js';

export const READING_DOCUMENT_RULE_VERSION = '2026.12.16-v2' as const;

export const CULTURAL_TAT_ACH_SCOPE_NOTE_VI =
  'Phạm vi văn hóa, không mang tính y khoa: Vận Mệnh chủ động khóa toàn bộ mục II.11 liên quan tới bệnh lý. Mục Tật Ách chỉ ghi nhận vị trí sao trên lá số và gợi ý nhịp sinh hoạt điều tiết theo khí hậu ngũ hành để tham khảo văn hóa, tuyệt đối không nhận định thể trạng cơ quan hay thay thế tư vấn chuyên môn y tế.';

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
      labelVi: raw.napAmNote.titleVi,
      detailVi: stripInternalCorpusMarkers(`${raw.napAmNote.summaryVi} ${raw.napAmNote.detailVi}`),
      sourceVi: stripInternalCorpusMarkers(raw.napAmNote.sourceVi),
    });
  }
  if (raw.seasonNote) {
    items.push({
      section: raw.seasonNote.section,
      labelVi: raw.seasonNote.titleVi,
      detailVi: stripInternalCorpusMarkers(`${raw.seasonNote.summaryVi} ${raw.seasonNote.detailVi}`),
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
    ? dayOnlyReport.observations.map((obs) => stripInternalCorpusMarkers(`${obs.titleVi}: ${obs.textVi}`))
    : [
        'Chưa có đủ dữ kiện ba trụ Năm–Tháng–Ngày hợp lệ để tổng hợp quan sát Bát Tự.',
      ];

  const dieuHau = evaluateCungThongDieuHau(input.bazi, { hourKnown: false });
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
    ...(dieuHau ? { dieuHauNoteVi: dieuHau.summaryVi } : {}),
    ...(tanBienBirthContext ? { tanBienBirthContext } : {}),
    hourRectificationHintVi:
      'Nếu bạn có khoảng giờ ước lượng hoặc ký ức các mốc sự kiện lớn, có thể mở công cụ Khảo giờ sinh để đối chiếu ứng viên; hệ thống chỉ mở đủ 6 chương 12 cung sau khi bạn tự xác nhận khung giờ.',
  };
}

function buildDateOnlyHero(
  input: ReadingDocumentBuilderInput,
  dateReading: DateReadingV2,
): HeroSummaryV2 {
  const takeaways: string[] = [];
  if (dateReading.dayMasterVi) {
    takeaways.push(`Nhật chủ theo trụ Ngày là ${dateReading.dayMasterVi}; độ mạnh yếu cuối cùng chỉ chốt khi có đủ trụ Giờ.`);
  }
  if (dateReading.dieuHauNoteVi) {
    takeaways.push(dateReading.dieuHauNoteVi);
  } else if (dateReading.dayOnlyBaziNotesVi[1]) {
    takeaways.push(dateReading.dayOnlyBaziNotesVi[1]);
  }
  if (dateReading.tanBienBirthContext?.items[0]) {
    takeaways.push(dateReading.tanBienBirthContext.items[0].detailVi.split('.')[0] + '.');
  }
  if (takeaways.length < 2) {
    takeaways.push('Chế độ bảo toàn giữ nguyên ranh giới: không an 12 cung Tử Vi và không suy diễn giờ sinh.');
  }

  return {
    headlineVi: dateReading.headlineVi,
    subtitleVi:
      'Hiển thị dữ kiện bền vững không phụ thuộc giờ sinh: 3 trụ Năm–Tháng–Ngày, quan sát Bát Tự 3 trụ và bối cảnh Bản Mệnh – Mùa sinh.',
    keyTakeawaysVi: takeaways.slice(0, 3),
    chartBasisMetaVi: `Chế độ 3 trụ (chưa rõ giờ sinh) · Năm xem ${input.targetYear}`,
    ...(input.lunarSeasonVi ? { seasonMetaVi: `Mùa sinh Âm lịch: ${input.lunarSeasonVi}` } : {}),
  };
}

function buildTatAchChapter(
  palace: TopicPalaceInput | undefined,
  bazi: TopicBaziInput | undefined,
  silo: ReadingSiloId,
): ChapterDocumentV2 {
  const factual = describeHealthCulturalFacts(palace) ??
    'Cung Tật Ách được ghi nhận theo đúng vị trí trên lá số; hệ thống không áp dụng quy tắc quy nạp bệnh lý.';

  const dieuHau = evaluateCungThongDieuHau(bazi, { hourKnown: true });
  const marks = palace
    ? [palace.tuanTrung ? 'Tuần Trung' : '', palace.trietLo ? 'Triệt Lộ' : ''].filter(Boolean)
    : [];
  const markDetail = marks.length > 0
    ? ` Cung hiện có ${marks.join(' và ')} án ngữ trên bàn số.`
    : '';
  const siloNote = silo !== 'nam-phai'
    ? ` Các sao ghi nhận ở đây lấy theo đúng phép an sao của hệ phái ${silo === 'toan-thu' ? 'Toàn Thư' : 'Bắc Phái Phi Tinh'}.`
    : '';

  const climateBridge = dieuHau
    ? ' Ở khía cạnh điều tiết sinh hoạt hằng ngày, có thể đối chiếu thêm gợi ý Điều Hậu theo mùa sinh từ Cùng Thông Bảo Giám ở mục bên dưới.'
    : ' Để giữ cân bằng sinh hoạt hằng ngày, có thể quan sát nhịp nghỉ ngơi, giấc ngủ và mức chịu tải công việc thực tế thay vì suy đoán theo tên sao.';

  const leadParagraphVi =
    `${factual}${markDetail}${siloNote}${climateBridge}`.replace(/\s+/g, ' ').trim();

  const practicalImplicationVi =
    'Ưu tiên duy trì lịch sinh hoạt điều độ, cân bằng giữa cường độ làm việc và thời gian hồi phục; mọi vấn đề thể chất cần trao đổi trực tiếp với cơ sở y tế chuyên môn thay vì tra cứu qua lá số.';

  const cleanDieuHauSummary = dieuHau ? stripInternalCorpusMarkers(dieuHau.summaryVi) : undefined;
  const cleanDieuHauSource = dieuHau ? stripInternalCorpusMarkers(dieuHau.sourceVi) : undefined;
  const baziBlock: ChapterBaziBlockV2 | undefined = dieuHau && cleanDieuHauSummary && cleanDieuHauSource
    ? {
        verdict: 'thieu_can_cu',
        verdictLabelVi: 'Góc nhìn Điều Hậu Bát Tự (tham khảo nhịp sinh hoạt)',
        tuviDirection: 'undetermined',
        baziDirection: 'undetermined',
        summaryVi: cleanDieuHauSummary,
        practicalShiftVi:
          'Chỉ dùng gợi ý Điều Hậu ngũ hành để tham khảo sự cân bằng môi trường sống và nhịp nghỉ ngơi, không suy diễn tình trạng sức khỏe.',
        baziSourceId: dieuHau.sourceId,
        baziSourceVi: cleanDieuHauSource,
        flipConditionVi:
          'Điều kiện thay đổi: bảng Điều Hậu phụ thuộc vào can Nhật chủ và chi tháng tiết khí.',
        dieuHauNoteVi: cleanDieuHauSummary,
        dieuHauSourceVi: cleanDieuHauSource,
      }
    : undefined;

  const wordCount =
    countWordsVi(leadParagraphVi) +
    countWordsVi(practicalImplicationVi) +
    countWordsVi(CULTURAL_TAT_ACH_SCOPE_NOTE_VI) +
    (baziBlock ? countWordsVi(baziBlock.summaryVi) + countWordsVi(baziBlock.practicalShiftVi) : 0);

  return {
    id: 'tat-ach',
    titleVi: 'Tật Ách · Phạm vi văn hóa',
    hasTuViRules: false,
    hasBaziCrossCheck: Boolean(baziBlock),
    leadParagraphVi,
    practicalImplicationVi,
    culturalScopeNoteVi: CULTURAL_TAT_ACH_SCOPE_NOTE_VI,
    ...(baziBlock ? { baziBlock } : {}),
    provenance: {
      ruleCount: 0,
      rules: [],
      ...(baziBlock
        ? {
            baziBasis: {
              sourceId: baziBlock.baziSourceId,
              sourceVi: baziBlock.baziSourceVi,
              summaryVi: baziBlock.summaryVi,
              flipConditionVi: baziBlock.flipConditionVi,
              dieuHauSourceVi: baziBlock.baziSourceVi,
            },
          }
        : {}),
      supportingExcerpts: [],
    },
    wordCount,
  };
}

function buildChartGroundedHero(
  input: ReadingDocumentBuilderInput,
  chapters: readonly ChapterDocumentV2[],
  tanBienBirthContext: TanBienBirthContextV2 | undefined,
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
      menhSummaryVi = `Mệnh tại ${menh.branchVi} có ${stars} cư trực tiếp${menhMarkTag}`;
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
  if (input.napAmVi) subtitleParts.push(`Bản Mệnh ${input.napAmVi}`);
  if (input.cucNameVi) subtitleParts.push(input.cucNameVi);
  if (input.menhCucRelationVi) subtitleParts.push(input.menhCucRelationVi);
  if (tanBienBirthContext?.seasonVi) subtitleParts.push(`Mùa sinh ${tanBienBirthContext.seasonVi}`);
  if (input.bazi?.dayMasterStemVi) {
    subtitleParts.push(
      `Bát Tự Nhật chủ ${input.bazi.dayMasterStemVi}${input.bazi.strengthLabelVi ? ` (${input.bazi.strengthLabelVi})` : ''}`,
    );
  }
  const subtitleVi = subtitleParts.length > 0
    ? `${subtitleParts.join(' · ')}.`
    : 'Tổng hợp trục lá số trực tiếp từ cấu trúc 12 cung và Tứ Trụ Bát Tự.';

  // Extract 2–3 synced takeaways directly from strongest chapters
  const scoredChapters = chapters
    .filter((ch) => ch.id !== 'tat-ach')
    .map((ch) => {
      let score = 0;
      if (ch.hasTuViRules) score += 20;
      if (ch.baziBlock?.verdict === 'cung_huong') score += 18;
      else if (ch.baziBlock?.verdict === 'khac_huong') score += 15;
      else if (ch.hasBaziCrossCheck) score += 8;
      if (ch.id === 'ban-than') score += 6;
      if (ch.id === 'nghe') score += 5;
      if (ch.id === 'theo-nam') score += 4;
      return { ch, score };
    })
    .sort((a, b) => b.score - a.score);

  const keyTakeawaysVi: string[] = [];
  for (const { ch } of scoredChapters.slice(0, 3)) {
    const shortTitle = ch.titleVi.split(' · ')[0] ?? ch.titleVi;
    if (ch.hasTuViRules && ch.provenance.rules[0]) {
      const topRule = ch.provenance.rules[0];
      const verdictTag =
        ch.baziBlock?.verdict === 'cung_huong'
          ? ' (cùng hướng với Bát Tự)'
          : ch.baziBlock?.verdict === 'khac_huong'
            ? ' (khác hướng với Bát Tự, cần đọc song song)'
            : '';
      const cleanMeaning = stripRepeatedDisclaimers(topRule.meaningVi);
      const firstSentence = cleanMeaning.split(/(?<=[.!?])\s+/)[0] ?? cleanMeaning;
      keyTakeawaysVi.push(`${shortTitle}${verdictTag}: ${firstSentence}`);
    } else if (ch.baziBlock) {
      const firstSentence = ch.baziBlock.summaryVi.split(/(?<=[.!?])\s+/)[0] ?? ch.baziBlock.summaryVi;
      keyTakeawaysVi.push(`${shortTitle} (Bát Tự độc lập): ${firstSentence}`);
    }
  }
  if (keyTakeawaysVi.length < 2) {
    keyTakeawaysVi.push(
      `Toàn bộ 6 chương đối chiếu trực tiếp trên cùng một bản dữ kiện server năm ${input.targetYear}, tách bạch rõ phần Tử Vi và Bát Tự.`,
    );
  }

  const siloLabel =
    input.silo === 'nam-phai'
      ? 'Nam Phái'
      : input.silo === 'toan-thu'
        ? 'Toàn Thư'
        : 'Bắc Phái Phi Tinh';
  const metaParts = [
    siloLabel,
    menh ? `Mệnh ${menh.branchVi}` : '',
    thanSummaryVi ?? '',
    input.cucNameVi ?? '',
    `Năm hạn ${input.targetYear}`,
  ].filter(Boolean);

  return {
    headlineVi,
    subtitleVi,
    keyTakeawaysVi: keyTakeawaysVi.slice(0, 3),
    chartBasisMetaVi: metaParts.join(' · '),
    menhSummaryVi,
    ...(thanSummaryVi ? { thanSummaryVi } : {}),
    ...(input.menhCucRelationVi ? { menhCucRelationVi: input.menhCucRelationVi } : {}),
    ...(tanBienBirthContext?.seasonVi ? { seasonMetaVi: `Mùa sinh ${tanBienBirthContext.seasonVi}` } : {}),
  };
}

function compactFlipCondition(raw: string): string {
  const cleaned = stripInternalCorpusMarkers(raw);
  const idx = cleaned.indexOf('; ngoài ra,');
  if (idx > 20) return `${cleaned.slice(0, idx)}.`;
  return cleaned;
}

function mapRuleToPalaceNote(rule: EvidenceMatchedRule): PalaceReadingNoteV2 {
  const cleanMeaning = stripRepeatedDisclaimers(rule.meaningVi);
  const cleanCue = rule.practicalCueVi
    ? stripRepeatedDisclaimers(rule.practicalCueVi)
    : cleanMeaning;
  return {
    id: rule.ruleId,
    palace: rule.palace,
    section: rule.section,
    term: rule.term,
    placementVi: stripInternalCorpusMarkers(rule.placementVi),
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
      summaryVi: stripInternalCorpusMarkers(v.summaryVi),
      notes: v.notes.map((n) => ({
        id: n.id,
        palace: n.palace,
        section: n.section,
        term: n.term,
        placementVi: stripInternalCorpusMarkers(n.placementVi),
        meaningVi: stripRepeatedDisclaimers(n.meaningVi),
        practicalCueVi: stripRepeatedDisclaimers(n.practicalCueVi),
        flipConditionVi: compactFlipCondition(n.flipConditionVi),
        sourceVi: stripInternalCorpusMarkers(n.sourceVi),
        ...(n.direction ? { direction: n.direction } : {}),
        ...(n.toanThuNoteVi ? { toanThuNoteVi: stripInternalCorpusMarkers(n.toanThuNoteVi) } : {}),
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
      ? palace.borrowedMajorStars.length > 0
        ? `Cung ${palace.palaceName} (${palace.branchVi}) là Vô Chính Diệu; sao mượn từ cung đối chiếu (${palace.borrowedMajorStars.map(formatStarLabel).join(', ')}) chỉ dùng tham khảo chiếu, không tính như sao cư trực tiếp.`
        : `Cung ${palace.palaceName} (${palace.branchVi}) là Vô Chính Diệu (không có chính tinh cư trực tiếp).`
      : null;

    if (palace.palaceName === 'Tật Ách') {
      details[palace.branchIndex] = {
        branchIndex: palace.branchIndex,
        branchVi: palace.branchVi,
        palaceName: palace.palaceName,
        isFivePalaceSource: false,
        supported: true,
        summaryVi:
          describeHealthCulturalFacts(palace) ??
          `Cung Tật Ách tại chi ${palace.branchVi}: chỉ ghi nhận dữ kiện vị trí sao, không quy nạp bệnh lý.`,
        notes: [],
        abstentionVi: null,
        vcdNoticeVi,
        culturalScopeNoteVi: CULTURAL_TAT_ACH_SCOPE_NOTE_VI,
      };
      continue;
    }

    const palaceRules = input.silo === 'nam-phai' ? (rulesByPalace.get(palace.palaceName) ?? []) : [];
    const notes: PalaceReadingNoteV2[] = palaceRules.map(mapRuleToPalaceNote);

    let summaryVi: string;
    let abstentionVi: string | null = null;

    if (notes.length > 0) {
      summaryVi = notes
        .slice(0, 2)
        .map((n) => `${n.term}: ${stripRepeatedDisclaimers(n.meaningVi)}`)
        .join(' ');
    } else if (input.silo !== 'nam-phai') {
      const siloName = input.silo === 'toan-thu' ? 'Toàn Thư' : 'Bắc Phái Phi Tinh';
      summaryVi = `Cung ${palace.palaceName} tại chi ${palace.branchVi} (${palace.majorStars.length > 0 ? palace.majorStars.map(formatStarLabel).join(', ') : 'Vô Chính Diệu'}) theo phép an sao ${siloName}.`;
      abstentionVi = `Tập quy tắc nguồn Tử Vi Đẩu Số Tân Biên hiện chỉ áp dụng cho hệ Nam Phái; không trộn sang hệ ${siloName}.`;
    } else {
      abstentionVi = describePalaceAbstention(palace, `cung ${palace.palaceName}`);
      summaryVi = abstentionVi;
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
          ...(input.annual ? { annual: input.annual } : {}),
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
  const phucDucPalace = findPalace('Phúc Đức');
  const quanLocPalace = findPalace('Quan Lộc');
  const taiBachPalace = findPalace('Tài Bạch');
  const dienTrachPalace = findPalace('Điền Trạch');
  const phuThePalace = findPalace('Phu Thê');
  const tatAchPalace = findPalace('Tật Ách');

  const annualPalaces: TopicPalaceInput[] = [];
  if (input.annual?.activeDaiHanPalaceBranch != null) {
    const dh = input.palacesByBranch.find((p) => p.branchIndex === input.annual!.activeDaiHanPalaceBranch);
    if (dh) annualPalaces.push(dh);
  }
  if (input.annual?.tieuHanPalaceBranch != null) {
    const th = input.palacesByBranch.find((p) => p.branchIndex === input.annual!.tieuHanPalaceBranch);
    if (th && !annualPalaces.some((x) => x.branchIndex === th.branchIndex)) annualPalaces.push(th);
  }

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
    }),
    buildTatAchChapter(tatAchPalace, input.bazi, input.silo),
    composeChapterFromPacket({
      id: 'theo-nam',
      titleVi: `Vận trình năm ${input.targetYear} · Đại hạn – Tiểu hạn`,
      packet: packetsByTopic['theo-nam'],
      supportingExcerpts: excerptsByTopic['theo-nam'],
      palaces: annualPalaces,
      primaryPalaceNames: annualPalaces.map((p) => p.palaceName),
      silo: input.silo,
      targetYear: input.targetYear,
    }),
  ];

  const hero = buildChartGroundedHero(input, chapters, tanBienBirthContext);
  const palaceDetailsByBranch = buildPalaceDetailsByBranch(input, packetsByTopic);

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
