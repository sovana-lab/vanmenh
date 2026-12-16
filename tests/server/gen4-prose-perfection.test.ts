import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  READING_CHAPTER_IDS,
  READING_DOCUMENT_SCHEMA_VERSION,
  type ChapterDocumentV2,
  type ReadingDocumentV2,
  type ReadingTimingContextInput,
} from '../../shared/contracts/readingDocument.js';
import {
  GROUNDED_READING_TOPICS,
  type GroundedReadingTopic,
} from '../../shared/contracts/groundedReadingTypes.js';
import type {
  TopicPalaceInput,
  TopicStarInput,
} from '../../shared/engine/helpers/palaceHelpers.js';
import {
  evaluateBaziPhuThe,
  type ZbzqBaziInput,
  type ZbzqPillarInput,
} from '../../shared/engine/rules/baziZbzqEvaluators.js';
import {
  buildTopicEvidencePacketCore,
  type TopicChartInput,
} from '../../shared/engine/composer/topicEvidenceCore.js';
import { buildReadingDocumentV2 } from '../../shared/engine/composer/readingDocumentBuilder.js';
import { handleChartBundleRequest } from '../../api/chart/bundle.js';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import { synthesizeGroundedTopicReadingSync } from '../../api/_lib/readingAgent.js';
import {
  buildReadingDocumentForBundle,
  buildReadingEvidencePacket,
  findForbiddenPiiKeys,
} from '../../api/_lib/readingEvidenceBuilder.js';

interface CanonicalChartSpec {
  readonly id: string;
  readonly label: string;
  readonly gender: 'male' | 'female';
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
  readonly birthLocation: string;
  readonly hourCertaintyMode?: 'EXACT_TIME' | 'UNKNOWN';
  readonly expectedNominalAge?: number;
}

const CANONICAL_CHARTS: readonly CanonicalChartSpec[] = [
  {
    id: 'chart1-2006',
    label: 'Chart 1 (2006-08-31 01:45 M Thái Bình, Bính Tuất, 21 tuổi Âm)',
    gender: 'male',
    year: 2006,
    month: 8,
    day: 31,
    hour: 1,
    minute: 45,
    birthLocation: 'Thái Bình',
    expectedNominalAge: 21,
  },
  {
    id: 'chart2-1995',
    label: 'Chart 2 (1995-06-15 10:00 M Hà Nội, Ất Hợi, 32 tuổi Âm)',
    gender: 'male',
    year: 1995,
    month: 6,
    day: 15,
    hour: 10,
    minute: 0,
    birthLocation: 'Hà Nội',
    expectedNominalAge: 32,
  },
  {
    id: 'chart3-1968',
    label: 'Chart 3 (1968-03-12 00:30 M Sài Gòn UTC+8, Mậu Thân, 59 tuổi Âm)',
    gender: 'male',
    year: 1968,
    month: 3,
    day: 12,
    hour: 0,
    minute: 30,
    birthLocation: 'TP. Hồ Chí Minh',
    expectedNominalAge: 59,
  },
  {
    id: 'chart4-1990',
    label: 'Chart 4 (1990-11-22 21:30 F Sài Gòn, Canh Ngọ, 37 tuổi Âm)',
    gender: 'female',
    year: 1990,
    month: 11,
    day: 22,
    hour: 21,
    minute: 30,
    birthLocation: 'TP. Hồ Chí Minh',
    expectedNominalAge: 37,
  },
  {
    id: 'chart5-unknown',
    label: 'Chart 5 (1995-06-15 UNKNOWN hour, date_only)',
    gender: 'male',
    year: 1995,
    month: 6,
    day: 15,
    hour: 12,
    minute: 0,
    birthLocation: 'Hà Nội',
    hourCertaintyMode: 'UNKNOWN',
  },
];

const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;
const PALACE_ORDER = [
  'Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc',
  'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ',
] as const;

const STEMS = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'] as const;
const STEM_EL: Record<string, string> = {
  Giáp: 'Mộc', Ất: 'Mộc', Bính: 'Hỏa', Đinh: 'Hỏa', Mậu: 'Thổ',
  Kỷ: 'Thổ', Canh: 'Kim', Tân: 'Kim', Nhâm: 'Thủy', Quý: 'Thủy',
};
const BRANCH_EL: Record<string, string> = {
  Tý: 'Thủy', Sửu: 'Thổ', Dần: 'Mộc', Mão: 'Mộc', Thìn: 'Thổ', Tỵ: 'Hỏa',
  Ngọ: 'Hỏa', Mùi: 'Thổ', Thân: 'Kim', Dậu: 'Kim', Tuất: 'Thổ', Hợi: 'Thủy',
};
const HIDDEN: Record<string, ReadonlyArray<{ s: string; w: number }>> = {
  Tý: [{ s: 'Quý', w: 100 }],
  Sửu: [{ s: 'Kỷ', w: 60 }, { s: 'Quý', w: 30 }, { s: 'Tân', w: 10 }],
  Dần: [{ s: 'Giáp', w: 60 }, { s: 'Bính', w: 30 }, { s: 'Mậu', w: 10 }],
  Mão: [{ s: 'Ất', w: 100 }],
  Thìn: [{ s: 'Mậu', w: 60 }, { s: 'Ất', w: 30 }, { s: 'Quý', w: 10 }],
  Tỵ: [{ s: 'Bính', w: 60 }, { s: 'Canh', w: 30 }, { s: 'Mậu', w: 10 }],
  Ngọ: [{ s: 'Đinh', w: 70 }, { s: 'Kỷ', w: 30 }],
  Mùi: [{ s: 'Kỷ', w: 60 }, { s: 'Đinh', w: 30 }, { s: 'Ất', w: 10 }],
  Thân: [{ s: 'Canh', w: 60 }, { s: 'Nhâm', w: 30 }, { s: 'Mậu', w: 10 }],
  Dậu: [{ s: 'Tân', w: 100 }],
  Tuất: [{ s: 'Mậu', w: 60 }, { s: 'Tân', w: 30 }, { s: 'Đinh', w: 10 }],
  Hợi: [{ s: 'Nhâm', w: 70 }, { s: 'Giáp', w: 30 }],
};

const FIVE_ELEMENTS_CYCLE = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'] as const;

const GEN4_DQ5_PATTERNS: ReadonlyArray<{ readonly name: string; readonly re: RegExp }> = [
  { name: 'stub-ngu-hanh-menh-chinh-dieu', re: /Quan hệ ngũ hành giữa địa chi cung Mệnh\./i },
  { name: 'stub-thai-am-hoa-ky-dien-trach', re: /Khác với cách đọc ở Tài Bạch hay Quan Lộc\./i },
  { name: 'hanging-clause-vi-ca-cung', re: /vì cả cung/i },
  { name: 'garbled-preposition-voi-duong-nghe-voi', re: /với đường nghề với/i },
  { name: 'raw-placeholder-thuoc-cung-nay', re: /thuộc cung này/i },
  { name: 'unresolved-conditional-khi-sach-sat-tinh', re: /khi sạch sát tinh/i },
  { name: 'unresolved-conditional-khi-sach-khong-kiep', re: /khi sạch Không[–-]Kiếp/i },
  { name: 'unresolved-conditional-song-loc-khong-kiep', re: /nếu không bị Không[–-\s]?Kiếp phá vỡ/i },
  { name: 'truncated-stub-khong-co-tuan', re: /không có Tuần\./i },
  { name: 'truncated-stub-sach-kinh-duong-no-meaning', re: /Thái Âm Hóa Kỵ[^.\n]*sạch Kình Dương\./i },
  { name: 'unresolved-slash-branch-thin-tuat', re: /Thìn\/Tuất/i },
  { name: 'unresolved-slash-branch-hoi-ty-ngo', re: /Hợi\/Tý\/Ngọ/i },
  { name: 'nested-parens-double-open', re: /\(\(/ },
  { name: 'nested-parens-embedded', re: /\([^()]*\([^()]*\)[^()]*\)/ },
  { name: 'adjacent-parens', re: /\)\s*\(/ },
  { name: 'internal-marker-tb', re: /(?<![\p{L}\p{N}])TB-/u },
  { name: 'internal-marker-section-ii', re: /(?<![\p{L}\p{N}])II\.\d/u },
  { name: 'internal-marker-section-iii', re: /(?<![\p{L}\p{N}])III\.\d/u },
  { name: 'internal-marker-line-id', re: /\bL\d{4,}\b/ },
  { name: 'internal-marker-wave3', re: /\bWave\s*3\b/i },
  { name: 'internal-marker-vm-ct', re: /\bVM-CT-/i },
];

const SECOND_LAYER_CLICHES: ReadonlyArray<{ readonly name: string; readonly re: RegExp }> = [
  { name: 'di-qua-nhip-loc', re: /đi qua nhịp lọc chứ không dội trực diện/gi },
  { name: 'tao-khoang-lang-cung-co', re: /tạo khoảng lặng củng cố chất lượng chuyên môn/gi },
  { name: 'con-truc-tai-dien-bam-ky-luat', re: /còn trục Tài\s*[–-]\s*Điền bám kỷ luật ngân sách sẵn có/gi },
  { name: 'giu-deu-gio-ngu-cuoi-tuan', re: /giữ đều giờ ngủ và khoảng nghỉ cuối tuần/gi },
];

/**
 * Full star catalog for strict Advice-Star Grounding verification.
 * Case-sensitive matching ensures normal Vietnamese nouns (`cuối tuần`, `triệt để`)
 * never false-positive as `Tuần` / `Triệt`.
 */
const STAR_CATALOG: readonly string[] = [
  // 14 Chính tinh
  'Tử Vi', 'Thiên Cơ', 'Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Liêm Trinh',
  'Thiên Phủ', 'Thái Âm', 'Tham Lang', 'Cự Môn', 'Thiên Tướng', 'Thiên Lương',
  'Thất Sát', 'Phá Quân',
  // Sát tinh / Bại tinh / Hình Kỵ
  'Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh', 'Địa Không', 'Địa Kiếp',
  'Thiên Hình', 'Kiếp Sát', 'Hóa Kỵ', 'Thiên Không', 'Tang Môn', 'Bạch Hổ',
  'Thiên Khốc', 'Thiên Hư', 'Đại Hao', 'Tiểu Hao', 'Cô Thần', 'Quả Tú',
  'Phá Toái', 'Phục Binh', 'Quan Phủ', 'Lưu Hà', 'Thiên Riêu', 'Địa Võng',
  'Thiên La', 'Đẩu Quân', 'Tử Phù', 'Trực Phù', 'Bệnh Phù', 'Điếu Khách',
  // Cát tinh / Tứ Hóa / Trợ tinh
  'Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Lộc Tồn', 'Thiên Mã',
  'Tả Phụ', 'Hữu Bật', 'Văn Xương', 'Văn Khúc', 'Thiên Khôi', 'Thiên Việt',
  'Đào Hoa', 'Hồng Loan', 'Thiên Hỷ', 'Long Trì', 'Phượng Các', 'Tam Thai',
  'Bát Tọa', 'Ân Quang', 'Thiên Quý', 'Thai Phụ', 'Phong Cáo', 'Quốc Ấn',
  'Tướng Quân', 'Thiên Giải', 'Địa Giải', 'Giải Thần', 'Thiên Quan', 'Thiên Phúc',
  'Hóa Kỵ', 'Tuần Trung', 'Triệt Lộ', 'Tuần', 'Triệt',
];

const UNIQUE_STARS = [...new Set(STAR_CATALOG)].sort((a, b) => b.length - a.length);

const COMPOUND_STAR_GROUPS: ReadonlyArray<{
  readonly label: string;
  readonly re: RegExp;
  readonly acceptableMembers: readonly string[];
}> = [
  { label: 'Không–Kiếp', re: /(?<![\p{L}\p{N}])Không[–-]Kiếp(?![\p{L}\p{N}])/gu, acceptableMembers: ['Địa Không', 'Địa Kiếp', 'Không–Kiếp', 'Không-Kiếp'] },
  { label: 'Kình–Đà', re: /(?<![\p{L}\p{N}])Kình[–-]Đà(?![\p{L}\p{N}])/gu, acceptableMembers: ['Kình Dương', 'Đà La', 'Kình–Đà', 'Kình-Đà'] },
  { label: 'Hỏa–Linh', re: /(?<![\p{L}\p{N}])Hỏa[–-]Linh(?![\p{L}\p{N}])/gu, acceptableMembers: ['Hỏa Tinh', 'Linh Tinh', 'Hỏa–Linh', 'Hỏa-Linh'] },
  { label: 'Tuần–Triệt', re: /(?<![\p{L}\p{N}])Tuần[–-]Triệt(?![\p{L}\p{N}])/gu, acceptableMembers: ['Tuần', 'Triệt', 'Tuần Trung', 'Triệt Lộ', 'Tuần–Triệt', 'Tuần-Triệt'] },
  { label: 'Xương–Khúc', re: /(?<![\p{L}\p{N}])Xương[–-]Khúc(?![\p{L}\p{N}])/gu, acceptableMembers: ['Văn Xương', 'Văn Khúc', 'Xương–Khúc', 'Xương-Khúc'] },
  { label: 'Tả–Hữu', re: /(?<![\p{L}\p{N}])Tả[–-]Hữu(?![\p{L}\p{N}])/gu, acceptableMembers: ['Tả Phụ', 'Hữu Bật', 'Tả–Hữu', 'Tả-Hữu'] },
  { label: 'Khôi–Việt', re: /(?<![\p{L}\p{N}])Khôi[–-]Việt(?![\p{L}\p{N}])/gu, acceptableMembers: ['Thiên Khôi', 'Thiên Việt', 'Khôi–Việt', 'Khôi-Việt'] },
  { label: 'Đào–Hồng', re: /(?<![\p{L}\p{N}])Đào[–-]Hồng(?![\p{L}\p{N}])/gu, acceptableMembers: ['Đào Hoa', 'Hồng Loan', 'Đào–Hồng', 'Đào-Hồng'] },
  { label: 'Song Hao', re: /(?<![\p{L}\p{N}])Song\s+Hao(?![\p{L}\p{N}])/gu, acceptableMembers: ['Đại Hao', 'Tiểu Hao', 'Song Hao'] },
];

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function makeStarRegex(starName: string): RegExp {
  return new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(starName)}(?![\\p{L}\\p{N}])`, 'u');
}

const STAR_REGEX_MAP = new Map<string, RegExp>(UNIQUE_STARS.map((s) => [s, makeStarRegex(s)]));

function findMentionedStars(text: string): string[] {
  const found: string[] = [];
  let remaining = text;
  for (const star of UNIQUE_STARS) {
    const re = STAR_REGEX_MAP.get(star)!;
    if (re.test(remaining)) {
      found.push(star);
      // Mask longer match (e.g., `Tuần Trung` -> don't separately double-report `Tuần` if already checked)
      if (star === 'Tuần Trung' || star === 'Triệt Lộ') {
        remaining = remaining.replace(new RegExp(re.source, 'gu'), ' ');
      }
    }
  }
  return found;
}

function starIsIntroducedInText(starName: string, sectionsText: string): boolean {
  if (STAR_REGEX_MAP.get(starName)!.test(sectionsText)) return true;
  if (starName === 'Tuần Trung') return STAR_REGEX_MAP.get('Tuần')!.test(sectionsText);
  if (starName === 'Triệt Lộ') return STAR_REGEX_MAP.get('Triệt')!.test(sectionsText);
  if (starName === 'Tuần') return STAR_REGEX_MAP.get('Tuần Trung')!.test(sectionsText);
  if (starName === 'Triệt') return STAR_REGEX_MAP.get('Triệt Lộ')!.test(sectionsText);
  return false;
}

function makeBirthInput(spec: CanonicalChartSpec) {
  const hourCertaintyMode = spec.hourCertaintyMode ?? 'EXACT_TIME';
  return {
    id: `gen4-${spec.id}`,
    fullName: `Kiểm Thử ${spec.id}`,
    gender: spec.gender,
    year: spec.year,
    month: spec.month,
    day: spec.day,
    hour: spec.hour,
    minute: spec.minute,
    calendarMode: 'VN_HISTORICAL' as const,
    leapMonthPolicy: 'keep' as const,
    lateZiPolicy: 'next-day' as const,
    timeMode: 'civil' as const,
    birthLocation: spec.birthLocation,
    currentLocation: spec.birthLocation,
    activeSilo: 'nam-phai' as const,
    targetYear: 2026,
    birthTimeMode: hourCertaintyMode,
    hourCertaintyMode,
    birthTimeWindow: spec.hour >= 18 ? ('TOI' as const) : ('SANG' as const),
    hospitalVerifiedHour: hourCertaintyMode === 'EXACT_TIME',
    lockedShichenBranch: null,
    careerCategory: 'general',
  };
}

function buildChart(spec: CanonicalChartSpec): {
  readonly bundle: Record<string, any>;
  readonly doc: ReadingDocumentV2;
} {
  const birthInput = makeBirthInput(spec);
  const computed = computeServerChartBundle({
    birthInput,
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 3, 15),
    rectAnswers: [],
    rectStatus: birthInput.hourCertaintyMode === 'UNKNOWN' ? 'INVARIANT_INTERSECTION' : null,
  });
  if (!computed.ok) throw new Error(`${spec.label}: ${computed.message}`);
  const bundle = computed.bundle as Record<string, any>;
  const groundedReadings: Partial<
    Record<GroundedReadingTopic, ReturnType<typeof synthesizeGroundedTopicReadingSync>>
  > = {};
  for (const topic of GROUNDED_READING_TOPICS) {
    groundedReadings[topic] = synthesizeGroundedTopicReadingSync(bundle, topic, {
      hourCertaintyMode: birthInput.hourCertaintyMode,
    });
  }
  const doc = buildReadingDocumentForBundle(bundle, groundedReadings, {
    hourCertaintyMode: birthInput.hourCertaintyMode,
  });
  return { bundle, doc };
}

function collectAllConsumerProse(doc: ReadingDocumentV2): string[] {
  const out: string[] = [];
  const push = (s: string | undefined | null) => {
    if (typeof s === 'string' && s.trim().length > 0) out.push(s);
  };
  push(doc.hero.headlineVi);
  push(doc.hero.subtitleVi);
  push(doc.hero.chartBasisMetaVi);
  push(doc.hero.menhSummaryVi);
  push(doc.hero.thanSummaryVi);
  push(doc.hero.menhCucRelationVi);
  push(doc.hero.seasonMetaVi);
  for (const t of doc.hero.keyTakeawaysVi) push(t);
  push(doc.siloBoundaryNoteVi);
  push(doc.methodologyFooterVi);

  for (const ch of doc.chapters) {
    push(ch.titleVi);
    push(ch.leadParagraphVi);
    for (const sec of ch.sections ?? []) {
      push(sec.headingVi);
      push(sec.bodyVi);
      for (const h of sec.highlightsVi ?? []) push(h);
    }
    if (ch.baziBlock) {
      push(ch.baziBlock.verdictLabelVi);
      push(ch.baziBlock.summaryVi);
      push(ch.baziBlock.comparisonSummaryVi);
      push(ch.baziBlock.practicalShiftVi);
      push(ch.baziBlock.dieuHauNoteVi);
    }
    push(ch.practicalImplicationVi);
    for (const b of ch.guidanceBulletsVi ?? []) push(b);
    push(ch.culturalScopeNoteVi);
    push(ch.abstentionVi);
  }

  for (const detail of Object.values(doc.palaceDetailsByBranch)) {
    push(detail.summaryVi);
    push(detail.vcdNoticeVi);
    push(detail.culturalScopeNoteVi);
    for (const n of detail.notes) {
      push(n.meaningVi);
      push(n.practicalCueVi);
    }
  }

  if (doc.tanBienBirthContext) {
    for (const item of doc.tanBienBirthContext.items) {
      push(item.labelVi);
      push(item.detailVi);
    }
  }

  if (doc.dateReading) {
    push(doc.dateReading.headlineVi);
    push(doc.dateReading.explanationVi);
    push(doc.dateReading.dayMasterVi);
    push(doc.dateReading.dieuHauNoteVi);
    for (const n of doc.dateReading.dayOnlyBaziNotesVi) push(n);
    push(doc.dateReading.hourRectificationHintVi);
    for (const item of doc.dateReading.tanBienBirthContext?.items ?? []) {
      push(item.labelVi);
      push(item.detailVi);
    }
  }

  return out;
}

function chapterText(ch: ChapterDocumentV2): string {
  return [
    ch.leadParagraphVi,
    ...(ch.sections ?? []).flatMap((s) => [s.headingVi, s.bodyVi, ...(s.highlightsVi ?? [])]),
    ch.baziBlock?.summaryVi ?? '',
    ch.baziBlock?.comparisonSummaryVi ?? '',
    ch.baziBlock?.practicalShiftVi ?? '',
    ch.baziBlock?.dieuHauNoteVi ?? '',
    ch.practicalImplicationVi,
    ...(ch.guidanceBulletsVi ?? []),
    ch.culturalScopeNoteVi ?? '',
    ch.abstentionVi ?? '',
  ]
    .filter((s) => s.trim().length > 0)
    .join('\n');
}

function tenGod(dmStem: string, otherStem: string): string {
  const di = STEMS.indexOf(dmStem as (typeof STEMS)[number]);
  const oi = STEMS.indexOf(otherStem as (typeof STEMS)[number]);
  const de = Math.floor(di / 2);
  const oe = Math.floor(oi / 2);
  const samePol = di % 2 === oi % 2;
  const rel = (oe - de + 5) % 5;
  if (rel === 0) return samePol ? 'Tỷ Kiên' : 'Kiếp Tài';
  if (rel === 1) return samePol ? 'Thực Thần' : 'Thương Quan';
  if (rel === 2) return samePol ? 'Thiên Tài' : 'Chính Tài';
  if (rel === 3) return samePol ? 'Thất Sát' : 'Chính Quan';
  return samePol ? 'Thiên Ấn' : 'Chính Ấn';
}

function makeBazi(
  pillarsSpec: ReadonlyArray<readonly [string, string]>,
  strengthClass: 'THAN_VUONG' | 'THAN_NHUOC' | 'CAN_BANG',
): ZbzqBaziInput {
  const dmStem = pillarsSpec[2]![0];
  const roles = ['Năm', 'Tháng', 'Ngày', 'Giờ'] as const;
  const strengthLabelVi =
    strengthClass === 'THAN_VUONG' ? 'Thân Vượng' : strengthClass === 'THAN_NHUOC' ? 'Thân Nhược' : 'Cân Bằng';
  const pillars: ZbzqPillarInput[] = pillarsSpec.map(([stemVi, branchVi], idx) => ({
    roleVi: roles[idx]!,
    stemVi,
    branchVi,
    stemElement: STEM_EL[stemVi],
    branchElement: BRANCH_EL[branchVi],
    tenGodStemVi: idx === 2 ? 'Nhật Chủ' : tenGod(dmStem, stemVi),
    hiddenStems: (HIDDEN[branchVi] ?? []).map((h) => ({
      stemVi: h.s,
      elementVi: STEM_EL[h.s],
      tenGodVi: tenGod(dmStem, h.s),
      weightPct: h.w,
    })),
  }));
  return {
    dayMasterStemVi: dmStem,
    dayMasterElement: STEM_EL[dmStem],
    strengthClass,
    strengthLabelVi,
    pillars,
  };
}

interface PalaceOverride {
  majorStars?: TopicStarInput[];
  minorStars?: TopicStarInput[];
  borrowedMajorStars?: TopicStarInput[];
  tuanTrung?: boolean;
  trietLo?: boolean;
  isThan?: boolean;
  trangSinhLabel?: string | null;
  thaiTueLabel?: string | null;
  tamKhongTypes?: string[];
  voChinhDieu?: boolean;
}

function star(name: string, brightness?: string, sihuaTransform?: string): TopicStarInput {
  return {
    name,
    ...(brightness ? { brightness } : {}),
    ...(sihuaTransform ? { sihuaTransform } : {}),
  };
}

function makeSyntheticPalaces(
  menhBranchIndex: number,
  overridesByPalaceName: Record<string, PalaceOverride> = {},
): TopicPalaceInput[] {
  return BRANCHES.map((branchVi, idx) => {
    const rel = (idx - menhBranchIndex + 12) % 12;
    const palaceName = PALACE_ORDER[rel]!;
    const ov = overridesByPalaceName[palaceName] ?? {};
    const majors = ov.majorStars ?? [];
    return {
      branchIndex: idx,
      branchVi,
      palaceName,
      isMenh: idx === menhBranchIndex,
      isThan: ov.isThan ?? idx === menhBranchIndex,
      voChinhDieu: ov.voChinhDieu ?? majors.length === 0,
      tuanTrung: ov.tuanTrung ?? false,
      trietLo: ov.trietLo ?? false,
      majorStars: majors,
      minorStars: ov.minorStars ?? [],
      borrowedMajorStars: ov.borrowedMajorStars ?? [],
      trangSinhLabel: ov.trangSinhLabel ?? 'Tràng Sinh',
      thaiTueLabel: ov.thaiTueLabel ?? null,
      tamKhongTypes: ov.tamKhongTypes ?? [],
    };
  });
}

function makeTopicChartInput(
  palacesByBranch: readonly TopicPalaceInput[],
  overrides: Partial<TopicChartInput> = {},
): TopicChartInput {
  const menh = palacesByBranch.find((p) => p.isMenh)!;
  const than = palacesByBranch.find((p) => p.isThan) ?? menh;
  return {
    silo: 'nam-phai',
    hourKnown: true,
    hourCertaintyMode: 'EXACT_TIME',
    palacesByBranch,
    menhBranch: menh.branchIndex,
    thanBranch: than.branchIndex,
    lunarYearStemVi: 'Giáp',
    lunarSeasonVi: 'Xuân',
    shichenBranchVi: 'Tý',
    napAmElementVi: 'Mộc',
    bazi: makeBazi([['Giáp', 'Tý'], ['Bính', 'Dần'], ['Mậu', 'Thìn'], ['Nhâm', 'Tý']], 'CAN_BANG'),
    ...overrides,
  };
}

describe('Gen-4 Prose Perfection — Zero DQ5, Advice-Star Grounding, 5 CodeRabbit Fixes & 4 Final Tân Biên Rules', () => {
  const built = new Map<string, { readonly bundle: Record<string, any>; readonly doc: ReadingDocumentV2 }>();

  beforeAll(async () => {
    await ensureServerDataReady();
    for (const spec of CANONICAL_CHARTS) {
      built.set(spec.id, buildChart(spec));
    }
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  // =========================================================================
  // (a) ZERO Gen-4 DQ5 Strings across all 5 benchmark charts
  // =========================================================================
  it('(a) ZERO Gen-4 DQ5 strings, stubs, unresolved conditionals, slash-branches, nested/adjacent parens, internal markers, and age-20 Phụ Mẫu market-expansion leak', () => {
    for (const spec of CANONICAL_CHARTS) {
      const { doc } = built.get(spec.id)!;
      expect(doc.schemaVersion, spec.id).toBe(READING_DOCUMENT_SCHEMA_VERSION);
      expect(findForbiddenPiiKeys(doc), `${spec.id} zero PII keys`).toEqual([]);

      const strings = collectAllConsumerProse(doc);
      const joined = strings.join('\n');

      for (const pat of GEN4_DQ5_PATTERNS) {
        const m = joined.match(pat.re);
        expect(m, `${spec.id} failed Gen-4 DQ5 [${pat.name}]: ${m?.[0]}`).toBeNull();
      }

      // Every consumer string must have balanced parentheses
      for (const str of strings) {
        const opens = (str.match(/\(/g) ?? []).length;
        const closes = (str.match(/\)/g) ?? []).length;
        expect(opens, `${spec.id} unbalanced parens: ${str.slice(0, 140)}`).toBe(closes);
      }

      // Thiên Mã diện chiếu / hội chiếu must NEVER say "cư trực tiếp cung nhập hạn" or contradict direct residence in same palace
      expect(joined, `${spec.id} Thiên Mã diện chiếu/hội chiếu mislabeled as cư trực tiếp`).not.toMatch(
        /Thiên Mã\s*\((?:diện chiếu|hội chiếu)[^)]*\)[^.\n]*cư trực tiếp cung nhập hạn/i,
      );
      expect(joined, `${spec.id} Thiên Mã resident in Phụ Mẫu mislabeled as diện chiếu`).not.toMatch(
        /Thiên Mã\s*\(diện chiếu,\s*Phụ Mẫu\)\s*:\s*Thiên Mã tại cung Phụ Mẫu/i,
      );

      // Every "Hai hệ cho hai góc nhìn khác nhau..." comparison MUST state BOTH Tử Vi and Bát Tự (no mid-sentence comma chop)
      for (const ch of doc.chapters) {
        const comp = (ch.baziBlock?.comparisonSummaryVi ?? '').trim();
        if (/Hai hệ cho hai góc nhìn khác nhau/i.test(comp)) {
          expect(
            comp,
            `${spec.id}:${ch.id} truncated "Hai hệ cho hai góc nhìn khác nhau" missing Bát Tự half: ${comp}`,
          ).toMatch(/Bát Tự/i);
        }
      }
    }

    // Age-20 (Chart 1) Phụ Mẫu must NEVER recommend "mở rộng thị trường"
    const c1Doc = built.get('chart1-2006')!.doc;
    const c1All = collectAllConsumerProse(c1Doc).join('\n');
    expect(c1All, 'Chart 1 (age 20/21 Phụ Mẫu) must NEVER recommend "mở rộng thị trường"').not.toMatch(
      /mở rộng thị trường/i,
    );
  });

  // =========================================================================
  // (b) Strict Advice-Star Grounding Invariant
  // =========================================================================
  it('(b) Advice-Star Grounding: EVERY star cited in guidanceBulletsVi (Hàm ý thực tế) of a chapter MUST be explicitly introduced in that chapter sections text', () => {
    const violations: string[] = [];

    for (const spec of CANONICAL_CHARTS.slice(0, 4)) {
      const { doc } = built.get(spec.id)!;
      for (const ch of doc.chapters) {
        const sectionsText = (ch.sections ?? [])
          .flatMap((s) => [s.headingVi, s.bodyVi, ...(s.highlightsVi ?? [])])
          .join('\n');

        for (const bullet of ch.guidanceBulletsVi ?? []) {
          const citedStars = findMentionedStars(bullet);
          for (const st of citedStars) {
            if (!starIsIntroducedInText(st, sectionsText)) {
              violations.push(
                `${spec.id}:${ch.id} unintroduced star "${st}" in guidance bullet: "${bullet}"`,
              );
            }
          }
          for (const group of COMPOUND_STAR_GROUPS) {
            if (group.re.test(bullet)) {
              const introduced = group.acceptableMembers.some((member) =>
                makeStarRegex(member).test(sectionsText),
              );
              if (!introduced) {
                violations.push(
                  `${spec.id}:${ch.id} unintroduced compound star "${group.label}" in guidance bullet: "${bullet}"`,
                );
              }
            }
            group.re.lastIndex = 0;
          }
        }
      }
    }

    expect(violations, `Unintroduced stars in Hàm ý thực tế:\n${violations.join('\n')}`).toEqual([]);
  });

  // =========================================================================
  // (c) Zero 2nd-Layer Cliché Flooding & No Duplicate Bát Tự Echo Pairs
  // =========================================================================
  it('(c) Zero 2nd-layer cliché flooding (max <= 1 across all 4 full charts) and no duplicate Bát Tự echo pairs', () => {
    const all4Text = CANONICAL_CHARTS.slice(0, 4)
      .map((spec) => collectAllConsumerProse(built.get(spec.id)!.doc).join('\n'))
      .join('\n');

    for (const cliche of SECOND_LAYER_CLICHES) {
      const matches = all4Text.match(cliche.re) ?? [];
      expect(
        matches.length,
        `2nd-layer cliché [${cliche.name}] appeared ${matches.length}× across 4 charts (max allowed: 1)`,
      ).toBeLessThanOrEqual(1);
    }

    // No duplicate Bát Tự echo pairs ("Hai hệ cho hai góc nhìn..." immediately echoed by "Tác động tới gợi ý thực hành...")
    const echoPairs: string[] = [];
    for (const spec of CANONICAL_CHARTS.slice(0, 4)) {
      const { doc } = built.get(spec.id)!;
      for (const ch of doc.chapters) {
        const comp = (ch.baziBlock?.comparisonSummaryVi ?? '').trim();
        const shift = (ch.baziBlock?.practicalShiftVi ?? '').trim();
        if (!comp || !shift) continue;
        if (/^Hai hệ cho hai góc nhìn/i.test(comp) && /^Tác động tới gợi ý thực hành/i.test(shift)) {
          echoPairs.push(`${spec.id}:${ch.id} has redundant Bát Tự echo pair ("Hai hệ..." + "Tác động...")`);
        }
        // Also disallow verbatim or near-verbatim duplication between comparisonSummaryVi and practicalShiftVi
        const normComp = comp.toLowerCase().replace(/\s+/g, ' ');
        const normShift = shift.toLowerCase().replace(/\s+/g, ' ');
        if (normComp === normShift) {
          echoPairs.push(`${spec.id}:${ch.id} has identical comparisonSummaryVi and practicalShiftVi`);
        }
      }
    }
    expect(echoPairs, echoPairs.join('\n')).toEqual([]);
  });

  // =========================================================================
  // (d) Age Convention Consistency (tuổi Âm across hero, chartBasisMetaVi & prose)
  // =========================================================================
  it('(d) Age Convention Consistency: hero, chartBasisMetaVi, and chapter prose agree on tuổi Âm with zero solar vs lunar age contradiction', () => {
    for (const spec of CANONICAL_CHARTS.slice(0, 4)) {
      const { doc } = built.get(spec.id)!;
      const expectedAge = spec.expectedNominalAge!;
      const conflictingSolarAge = expectedAge - 1;

      const heroAndMeta = [
        doc.hero.headlineVi,
        doc.hero.subtitleVi,
        doc.hero.chartBasisMetaVi,
        doc.hero.menhSummaryVi ?? '',
        doc.hero.thanSummaryVi ?? '',
        ...doc.hero.keyTakeawaysVi,
      ].join('\n');
      const allChapterProse = doc.chapters.map((ch) => chapterText(ch)).join('\n');
      const combined = `${heroAndMeta}\n${allChapterProse}`;

      // Must NOT contradict nominal tuổi Âm with bare solar age (e.g. "20 tuổi" vs "21 tuổi Âm")
      // Allow age-range intervals like "15–24 tuổi" or "20–29 tuổi", so check standalone current-age references
      const bareConflictRe = new RegExp(
        `(?<![\\d–-])${conflictingSolarAge}\\s+tuổi(?!\\s*[–-]\\s*\\d)`,
        'gi',
      );
      const conflictMatch = combined.match(bareConflictRe);
      expect(
        conflictMatch,
        `${spec.id} age convention mismatch: found "${conflictMatch?.[0]}" contradicting ${expectedAge} tuổi Âm`,
      ).toBeNull();

      // Verify tuổi Âm appears with the expected nominal age
      const expectedAgeRe = new RegExp(`(?<![\\d–-])${expectedAge}\\s+tuổi(?:\\s+Âm)?`, 'i');
      expect(
        combined,
        `${spec.id} should reference nominal age ${expectedAge} tuổi Âm consistently`,
      ).toMatch(expectedAgeRe);
    }
  });

  // =========================================================================
  // (e) Chart 1 Phù Ức Five-Element Physics Check (and all 5 charts)
  // =========================================================================
  it('(e) Phù Ức Five-Element Physics: Fire Day Master Thân Vượng (Chart 1) NEVER claims Mộc is tiết tú, and every tiết tú claim obeys strict child-element physics', () => {
    const c1 = built.get('chart1-2006')!;
    const c1All = collectAllConsumerProse(c1.doc).join('\n');
    const c1DmEl = (c1.bundle.bazi as any)?.dayMasterElement as string | undefined;

    // Chart 1 (2006-08-31 Bính Tuất, Fire Day Master): Mộc SINH Hỏa (feeds Fire), NEVER tiết tú Hỏa!
    expect(c1All, 'Chart 1 Fire DM must NEVER claim Mộc is tiết tú').not.toMatch(
      /\bMộc\b[^.\n]{0,35}tiết\s+tú/i,
    );
    expect(c1All, 'Chart 1 Fire DM must NEVER say tiết tú ... Mộc').not.toMatch(
      /tiết\s+tú[^.\n]{0,35}\bMộc\b/i,
    );
    if (c1DmEl === 'Hỏa') {
      const ch1Text = chapterText(c1.doc.chapters.find((c) => c.id === 'ban-than')!);
      expect(ch1Text, 'Chart 1 Ch 1 should include Phù Ức').toMatch(/Phù Ức/i);
    }

    // Universal Five-Element physics check across ALL 5 charts:
    // Whenever `<El> ... tiết tú` is stated for a chart's Day Master, `<El>` MUST be `(dmIdx + 1) % 5` (Thực/Thương).
    for (const spec of CANONICAL_CHARTS) {
      const { bundle, doc } = built.get(spec.id)!;
      const dmEl = (bundle.bazi as any)?.dayMasterElement as (typeof FIVE_ELEMENTS_CYCLE)[number] | undefined;
      if (!dmEl) continue;
      const dmIdx = FIVE_ELEMENTS_CYCLE.indexOf(dmEl);
      if (dmIdx < 0) continue;
      const expectedDrainEl = FIVE_ELEMENTS_CYCLE[(dmIdx + 1) % 5]!;
      const text = collectAllConsumerProse(doc).join('\n');
      const tietTuMatches = [...text.matchAll(/\b(Mộc|Hỏa|Thổ|Kim|Thủy)\b[^.\n,;]{0,25}tiết\s+tú/gi)];
      for (const m of tietTuMatches) {
        const claimedEl = m[1]!;
        expect(
          claimedEl.toLowerCase(),
          `${spec.id} (DM=${dmEl}) invalid Phù Ức physics: "${m[0]}" — only ${expectedDrainEl} drains ${dmEl}!`,
        ).toBe(expectedDrainEl.toLowerCase());
      }
    }
  });

  // =========================================================================
  // (f) Regression Tests for ALL 5 Verified CodeRabbit Bugs (#49, #8, #38, #40, #44)
  // =========================================================================
  it('(f.1) CodeRabbit #49 (topicEvidenceCore): pendingSourceAudit / undetermined Bát Tự is NOT falsely portrayed as balanced/neutral evidence', () => {
    const palaces = makeSyntheticPalaces(2, {
      Mệnh: { majorStars: [star('Tử Vi', 'M'), star('Thiên Phủ', 'M')] },
      'Quan Lộc': { majorStars: [star('Vũ Khúc', 'M'), star('Thiên Tướng', 'M')] },
    });
    const chart = makeTopicChartInput(palaces);

    const pkt = buildTopicEvidencePacketCore(chart, 'nghe-nghiep', {
      baziEvaluatorOverrides: {
        'nghe-nghiep': () => ({
          direction: 'undetermined',
          summaryVi: 'Chờ đối chiếu nguyên văn.',
          anchorVi: 'chờ kiểm chứng',
          sourceId: '',
          sourceVi: '',
          flipVi: 'Sẽ cập nhật sau khi đối chiếu nguyên văn.',
          factIds: [],
          pendingSourceAudit: true,
        }),
      },
    });

    expect(pkt.crossCheck).not.toBeNull();
    const combined = `${pkt.crossCheck!.comparisonSummaryVi} ${pkt.crossCheck!.practicalShiftVi}`;
    // Must NOT fabricate balance/neutrality when Bát Tự is pendingSourceAudit / unavailable
    expect(
      combined,
      `CodeRabbit #49: pendingSourceAudit must NOT be called "trung hòa" / "trung tính" / "cân bằng": ${combined}`,
    ).not.toMatch(/(?:trung\s+hòa|trung\s+tính|trạng\s+thái\s+cân\s+bằng|thế\s+cân\s+bằng)/i);
    // Must explicitly communicate unavailable / pending audit state
    expect(
      combined,
      `CodeRabbit #49: should acknowledge unavailable/pending Bát Tự audit: ${combined}`,
    ).toMatch(/(?:chưa\s+(?:có|đủ|mở)|chờ\s+(?:hoàn\s+tất|đối\s+chiếu)|tạm\s+(?:giữ|chưa)|độc\s+lập)/i);
  });

  it('(f.2) CodeRabbit #8 (readingEvidenceBuilder): does NOT fall back to stale rawBazi.nominalAge or rawBazi.activeDaiVan when targetYear is uncovered', () => {
    const baseBundle = structuredClone(built.get('chart1-2006')!.bundle);
    // Case 1: Tử Vi annual covers 2035 (no nominalAge), while Bát Tự only has stale 2026 luuNien/nominalAge/activeDaiVan.
    baseBundle.activeSheet.luuNienSummary = {
      ...(baseBundle.activeSheet.luuNienSummary ?? {}),
      targetYear: 2035,
      yearCanChiVi: 'Ất Mão',
      nominalAge: undefined,
    };
    baseBundle.bazi = {
      ...(baseBundle.bazi ?? {}),
      nominalAge: 21,
      activeDaiVan: {
        labelVi: 'Canh Tý',
        stemVi: 'Canh',
        branchVi: 'Tý',
        startAge: 15,
        endAge: 24,
      },
      daiVanList: [
        {
          labelVi: 'Canh Tý',
          stemVi: 'Canh',
          branchVi: 'Tý',
          startYear: 2020,
          endYear: 2029,
          startAge: 15,
          endAge: 24,
        },
      ],
      luuNien: {
        ...(baseBundle.bazi?.luuNien ?? {}),
        targetYear: 2026,
        stemVi: 'Bính',
        branchVi: 'Ngọ',
        activeDaiVanPillar: {
          labelVi: 'Canh Tý',
          stemVi: 'Canh',
          branchVi: 'Tý',
          startAge: 15,
          endAge: 24,
        },
      },
    };

    const doc2035 = buildReadingDocumentForBundle(baseBundle, undefined, { targetYear: 2035 });
    const ch6 = doc2035.chapters.find((c) => c.id === 'theo-nam')!;
    const ch6Text = chapterText(ch6);
    const all2035Text = collectAllConsumerProse(doc2035).join('\n');

    // Stale 2026 Đại Vận `Canh Tý` (2020–2029) and stale `21 tuổi` MUST NOT leak into 2035!
    expect(ch6Text, 'CodeRabbit #8: stale Bát Tự Đại Vận Canh Tý leaked into uncovered 2035 Ch 6').not.toContain(
      'Canh Tý',
    );
    expect(all2035Text, 'CodeRabbit #8: stale Bát Tự Đại Vận Canh Tý leaked into uncovered 2035 doc').not.toContain(
      'Canh Tý',
    );
    expect(all2035Text, 'CodeRabbit #8: stale 21 tuổi leaked into uncovered 2035 doc').not.toMatch(
      /(?<![\d–-])21\s+tuổi(?!\s*[–-]\s*\d)/i,
    );

    // Also verify buildReadingEvidencePacket does not leak stale Canh Tý / 21 into 2035 packet
    const pkt2035 = buildReadingEvidencePacket(baseBundle, 'theo-nam');
    const pktText = JSON.stringify(pkt2035);
    expect(pktText, 'CodeRabbit #8: stale Canh Tý leaked into 2035 evidence packet').not.toContain('Canh Tý');
  });

  it('(f.3) CodeRabbit #38 (discourseComposer): Tam Trùng Kỵ requires 3 ACTUALLY recorded Hóa Kỵ activations across Natal + Đại Hạn + Lưu Niên', () => {
    const palaces = makeSyntheticPalaces(0, {
      Mệnh: { majorStars: [star('Liêm Trinh', 'M', 'Hóa Kỵ')] },
      'Phụ Mẫu': { majorStars: [star('Thiên Đồng', 'M')] },
      'Phúc Đức': { majorStars: [star('Vũ Khúc', 'M')] },
      'Điền Trạch': { majorStars: [star('Thái Dương', 'V')] },
      'Quan Lộc': { majorStars: [star('Thiên Phủ', 'M')] },
      'Tài Bạch': { majorStars: [star('Tử Vi', 'M')] },
      'Phu Thê': { majorStars: [star('Thất Sát', 'M')] },
      'Tật Ách': { majorStars: [star('Thiên Lương', 'M')] },
    });

    const baseTiming: ReadingTimingContextInput = {
      targetYear: 2026,
      yearCanChiVi: 'Bính Ngọ',
      nominalAge: 21,
      daiHanStartAge: 15,
      daiHanEndAge: 24,
      daiHanPalaceBranch: 1,
      daiHanPalaceName: 'Phụ Mẫu',
      daiHanBranchVi: 'Sửu',
      daiHanStemVi: 'Bính',
      luuNienPalaceBranch: 6,
      luuNienPalaceName: 'Thiên Di',
      luuNienBranchVi: 'Ngọ',
      tieuHanPalaceBranch: 1,
      tieuHanPalaceName: 'Phụ Mẫu',
      tieuHanBranchVi: 'Sửu',
      banMenhSihua: [
        { transformVi: 'Hóa Kỵ', starName: 'Liêm Trinh', branchIndex: 0, branchVi: 'Tý', palaceName: 'Mệnh' },
      ],
      daiHanSihua: [
        { transformVi: 'Hóa Kỵ', starName: 'Liêm Trinh', branchIndex: 0, branchVi: 'Tý', palaceName: 'Mệnh' },
      ],
      // MISSING luuNienSihua Hóa Kỵ! Only 2 recorded activations despite all 3 stems being Bính.
      luuNienSihua: [],
    };

    const docMissingLn = buildReadingDocumentV2({
      silo: 'nam-phai',
      hourKnown: true,
      hourCertaintyMode: 'EXACT_TIME',
      targetYear: 2026,
      palacesByBranch: palaces,
      menhBranch: 0,
      thanBranch: 0,
      lunarYearStemVi: 'Bính',
      lunarYearCanChiVi: 'Bính Tuất',
      lunarSeasonVi: 'Thu',
      timing: baseTiming,
      annual: {
        targetYear: 2026,
        yearCanChiVi: 'Bính Ngọ',
        luuNienPalaceBranch: 6,
        tieuHanPalaceBranch: 1,
        activeDaiHanPalaceBranch: 1,
      },
      bazi: makeBazi([['Bính', 'Tuất'], ['Bính', 'Thân'], ['Bính', 'Dần'], ['Kỷ', 'Sửu']], 'THAN_VUONG'),
    });

    const missingLnText = collectAllConsumerProse(docMissingLn).join('\n');
    expect(
      missingLnText,
      'CodeRabbit #38: must NOT claim Tam Trùng Kỵ when luuNienSihua Hóa Kỵ is missing',
    ).not.toMatch(/Tam\s+Trùng\s+Kỵ/i);

    // Positive control: all 3 layers have recorded Hóa Kỵ activations
    const docAll3 = buildReadingDocumentV2({
      silo: 'nam-phai',
      hourKnown: true,
      hourCertaintyMode: 'EXACT_TIME',
      targetYear: 2026,
      palacesByBranch: palaces,
      menhBranch: 0,
      thanBranch: 0,
      lunarYearStemVi: 'Bính',
      lunarYearCanChiVi: 'Bính Tuất',
      lunarSeasonVi: 'Thu',
      timing: {
        ...baseTiming,
        luuNienSihua: [
          { transformVi: 'Hóa Kỵ', starName: 'Liêm Trinh', branchIndex: 0, branchVi: 'Tý', palaceName: 'Mệnh' },
        ],
      },
      annual: {
        targetYear: 2026,
        yearCanChiVi: 'Bính Ngọ',
        luuNienPalaceBranch: 6,
        tieuHanPalaceBranch: 1,
        activeDaiHanPalaceBranch: 1,
      },
      bazi: makeBazi([['Bính', 'Tuất'], ['Bính', 'Thân'], ['Bính', 'Dần'], ['Kỷ', 'Sửu']], 'THAN_VUONG'),
    });
    const all3Text = collectAllConsumerProse(docAll3).join('\n');
    expect(
      all3Text,
      'CodeRabbit #38 positive control: 3 recorded Hóa Kỵ activations should emit Tam Trùng Kỵ',
    ).toMatch(/Tam\s+Trùng\s+Kỵ/i);
  });

  it('(f.4) CodeRabbit #40 (discourseComposer): Toàn Hãm checks EACH Tam Hợp trine individually and NEVER calls a VCD trine Hãm', () => {
    // Mệnh at Tý (0) is VCD; its Tam Hợp trines are Quan Lộc (Thìn=4) and Tài Bạch (Thân=8).
    // Trine 1 (Quan Lộc) has Hãm major star; Trine 2 (Tài Bạch) is VCD (0 resident major stars).
    const palacesOneVcdTrine = makeSyntheticPalaces(0, {
      Mệnh: { majorStars: [], voChinhDieu: true, borrowedMajorStars: [star('Thái Dương', 'V')] },
      'Thiên Di': { majorStars: [star('Thái Dương', 'V')] },
      'Quan Lộc': { majorStars: [star('Cự Môn', 'H')] },
      'Tài Bạch': { majorStars: [], voChinhDieu: true, borrowedMajorStars: [star('Thiên Phủ', 'M')] },
      'Phúc Đức': { majorStars: [star('Thiên Phủ', 'M')] },
      'Điền Trạch': { majorStars: [star('Thiên Đồng', 'M')] },
      'Phu Thê': { majorStars: [star('Thất Sát', 'M')] },
      'Tật Ách': { majorStars: [star('Thiên Lương', 'M')] },
    });

    const docOneVcd = buildReadingDocumentV2({
      silo: 'nam-phai',
      hourKnown: true,
      hourCertaintyMode: 'EXACT_TIME',
      targetYear: 2026,
      palacesByBranch: palacesOneVcdTrine,
      menhBranch: 0,
      thanBranch: 0,
      lunarYearStemVi: 'Giáp',
      lunarSeasonVi: 'Xuân',
      bazi: makeBazi([['Giáp', 'Tý'], ['Bính', 'Dần'], ['Mậu', 'Thìn'], ['Nhâm', 'Tý']], 'CAN_BANG'),
    });

    const ch1OneVcd = chapterText(docOneVcd.chapters.find((c) => c.id === 'ban-than')!);
    expect(
      ch1OneVcd,
      'CodeRabbit #40: must NOT claim "Hai cánh Tam Hợp ... đều rơi vào thế Toàn Hãm" when one trine is VCD',
    ).not.toMatch(/Toàn\s+Hãm/i);

    // Positive control: BOTH trines have resident major stars AND every resident major star in both trines is Hãm
    const palacesBothHam = makeSyntheticPalaces(0, {
      Mệnh: { majorStars: [], voChinhDieu: true, borrowedMajorStars: [star('Thái Dương', 'V')] },
      'Thiên Di': { majorStars: [star('Thái Dương', 'V')] },
      'Quan Lộc': { majorStars: [star('Cự Môn', 'H')] },
      'Tài Bạch': { majorStars: [star('Thiên Cơ', 'H')] },
      'Phúc Đức': { majorStars: [star('Thiên Phủ', 'M')] },
      'Điền Trạch': { majorStars: [star('Thiên Đồng', 'M')] },
      'Phu Thê': { majorStars: [star('Thất Sát', 'M')] },
      'Tật Ách': { majorStars: [star('Thiên Lương', 'M')] },
    });

    const docBothHam = buildReadingDocumentV2({
      silo: 'nam-phai',
      hourKnown: true,
      hourCertaintyMode: 'EXACT_TIME',
      targetYear: 2026,
      palacesByBranch: palacesBothHam,
      menhBranch: 0,
      thanBranch: 0,
      lunarYearStemVi: 'Giáp',
      lunarSeasonVi: 'Xuân',
      bazi: makeBazi([['Giáp', 'Tý'], ['Bính', 'Dần'], ['Mậu', 'Thìn'], ['Nhâm', 'Tý']], 'CAN_BANG'),
    });

    const ch1BothHam = chapterText(docBothHam.chapters.find((c) => c.id === 'ban-than')!);
    expect(
      ch1BothHam,
      'CodeRabbit #40 positive control: both trines genuinely Hãm should describe Toàn Hãm',
    ).toMatch(/Toàn\s+Hãm/i);
  });

  it('(f.5) CodeRabbit #44 (baziZbzqEvaluators): Phu Thê mentions lục phá ONLY when day branch actually participates in a verified lục phá pair', () => {
    // Negative case: Year=Thân, Month=Tý, Day=Thìn, Hour=Thìn
    // -> Full Thủy Tam Hợp (Thân–Tý–Thìn) + Self-punishment (Thìn–Thìn), ZERO lục phá (Thìn's lục phá is Sửu)!
    const baziNoLucPha = makeBazi(
      [['Giáp', 'Thân'], ['Bính', 'Tý'], ['Mậu', 'Thìn'], ['Bính', 'Thìn']],
      'CAN_BANG',
    );
    const evalNoPha = evaluateBaziPhuThe(baziNoLucPha);
    expect(
      evalNoPha.summaryVi,
      `CodeRabbit #44: Thân–Tý–Thìn–Thìn has NO lục phá, must NOT mention "lục phá": ${evalNoPha.summaryVi}`,
    ).not.toMatch(/lục\s+phá/i);

    // Positive control: Day=Thìn paired with Hour=Sửu (Thìn–Sửu IS a verified classical lục phá pair!)
    const baziWithLucPha = makeBazi(
      [['Giáp', 'Thân'], ['Bính', 'Tý'], ['Mậu', 'Thìn'], ['Quý', 'Sửu']],
      'CAN_BANG',
    );
    const evalWithPha = evaluateBaziPhuThe(baziWithLucPha);
    expect(
      evalWithPha.summaryVi,
      `CodeRabbit #44 positive control: Thìn–Sửu IS a verified lục phá pair: ${evalWithPha.summaryVi}`,
    ).toMatch(/lục\s+phá/i);
  });

  // =========================================================================
  // (g) Positive + Single-Flip Negative Test Pairs for ALL 4 New Tân Biên Rules
  // =========================================================================
  it('(g.1) II.6.1.61 (VCD Phúc Đức -> ban-than): positive + single-flip negative & strict sao mượn chiếu labeling', () => {
    // Positive: Phúc Đức is VCD with borrowed bright Thái Dương – Thái Âm from Tài Bạch
    const posPalaces = makeSyntheticPalaces(0, {
      Mệnh: { majorStars: [star('Tử Vi', 'M')] },
      'Phúc Đức': {
        majorStars: [],
        voChinhDieu: true,
        borrowedMajorStars: [star('Thái Dương', 'V'), star('Thái Âm', 'M')],
      },
      'Tài Bạch': { majorStars: [star('Thái Dương', 'V'), star('Thái Âm', 'M')] },
    });
    const posPkt = buildTopicEvidencePacketCore(makeTopicChartInput(posPalaces), 'ban-than');
    const rule61 = posPkt.matchedRules.find(
      (r) => r.section.includes('6.1.61') || r.sourceId.includes('6.1.61'),
    );
    expect(rule61, 'II.6.1.61 must fire when Phúc Đức is VCD').toBeDefined();
    const prose61 = `${rule61!.placementVi} ${rule61!.meaningVi} ${rule61!.practicalCueVi ?? ''}`;
    expect(prose61, 'II.6.1.61 must label borrowed stars as mượn chiếu').toMatch(/mượn\s+chiếu/i);
    expect(prose61, 'II.6.1.61 must NEVER label borrowed stars as sao cư').not.toMatch(/sao\s+cư/i);

    // Single-flip negative: add resident major star to Phúc Đức (no longer VCD)
    const negPalaces = makeSyntheticPalaces(0, {
      Mệnh: { majorStars: [star('Tử Vi', 'M')] },
      'Phúc Đức': {
        majorStars: [star('Thiên Đồng', 'M')],
        voChinhDieu: false,
        borrowedMajorStars: [],
      },
      'Tài Bạch': { majorStars: [star('Thái Dương', 'V'), star('Thái Âm', 'M')] },
    });
    const negPkt = buildTopicEvidencePacketCore(makeTopicChartInput(negPalaces), 'ban-than');
    const negRule61 = negPkt.matchedRules.find(
      (r) => r.section.includes('6.1.61') || r.sourceId.includes('6.1.61'),
    );
    expect(negRule61, 'II.6.1.61 must NOT fire when Phúc Đức has a resident major star').toBeUndefined();
  });

  it('(g.2) II.7.32 (Single Tuần or Triệt at Điền Trạch -> tai-dien): positive (Tuần-only & Triệt-only) + single-flip negatives (neither & both Tuần+Triệt)', () => {
    // Positive 1: Single Tuần only at Điền Trạch
    const posTuan = makeSyntheticPalaces(0, {
      'Tài Bạch': { majorStars: [star('Vũ Khúc', 'M')] },
      'Điền Trạch': { majorStars: [star('Thiên Phủ', 'M')], tuanTrung: true, trietLo: false },
    });
    const pktTuan = buildTopicEvidencePacketCore(makeTopicChartInput(posTuan), 'tai-dien');
    const r32Tuan = pktTuan.matchedRules.find(
      (r) => r.section.includes('7.32') || r.sourceId.includes('7.32'),
    );
    expect(r32Tuan, 'II.7.32 must fire for single Tuần Trung at Điền Trạch').toBeDefined();
    expect(
      pktTuan.matchedRules.find((r) => r.section.includes('7.33') || r.sourceId.includes('7.33')),
      'II.7.33 must NOT fire when only Tuần is present',
    ).toBeUndefined();

    // Positive 2: Single Triệt only at Điền Trạch
    const posTriet = makeSyntheticPalaces(0, {
      'Tài Bạch': { majorStars: [star('Vũ Khúc', 'M')] },
      'Điền Trạch': { majorStars: [star('Thiên Phủ', 'M')], tuanTrung: false, trietLo: true },
    });
    const pktTriet = buildTopicEvidencePacketCore(makeTopicChartInput(posTriet), 'tai-dien');
    const r32Triet = pktTriet.matchedRules.find(
      (r) => r.section.includes('7.32') || r.sourceId.includes('7.32'),
    );
    expect(r32Triet, 'II.7.32 must fire for single Triệt Lộ at Điền Trạch').toBeDefined();

    // Single-flip negative 1: neither Tuần nor Triệt
    const negNone = makeSyntheticPalaces(0, {
      'Tài Bạch': { majorStars: [star('Vũ Khúc', 'M')] },
      'Điền Trạch': { majorStars: [star('Thiên Phủ', 'M')], tuanTrung: false, trietLo: false },
    });
    const pktNone = buildTopicEvidencePacketCore(makeTopicChartInput(negNone), 'tai-dien');
    expect(
      pktNone.matchedRules.find((r) => r.section.includes('7.32') || r.sourceId.includes('7.32')),
      'II.7.32 must NOT fire without Tuần/Triệt',
    ).toBeUndefined();

    // Single-flip negative 2: BOTH Tuần and Triệt (belongs exclusively to II.7.33)
    const negBoth = makeSyntheticPalaces(0, {
      'Tài Bạch': { majorStars: [star('Vũ Khúc', 'M')] },
      'Điền Trạch': { majorStars: [star('Thiên Phủ', 'M')], tuanTrung: true, trietLo: true },
    });
    const pktBoth = buildTopicEvidencePacketCore(makeTopicChartInput(negBoth), 'tai-dien');
    expect(
      pktBoth.matchedRules.find((r) => r.section.includes('7.32') || r.sourceId.includes('7.32')),
      'II.7.32 must NOT fire when BOTH Tuần and Triệt occupy Điền Trạch (distinct from II.7.33)',
    ).toBeUndefined();
  });

  it('(g.3) II.7.63 (VCD Điền Trạch -> tai-dien): positive + single-flip negative & strict sao mượn chiếu labeling', () => {
    const posPalaces = makeSyntheticPalaces(0, {
      'Tài Bạch': { majorStars: [star('Vũ Khúc', 'M')] },
      'Điền Trạch': {
        majorStars: [],
        voChinhDieu: true,
        borrowedMajorStars: [star('Thái Dương', 'V'), star('Thái Âm', 'M')],
      },
      'Tử Tức': { majorStars: [star('Thái Dương', 'V'), star('Thái Âm', 'M')] },
    });
    const posPkt = buildTopicEvidencePacketCore(makeTopicChartInput(posPalaces), 'tai-dien');
    const rule63 = posPkt.matchedRules.find(
      (r) => r.section.includes('7.63') || r.sourceId.includes('7.63'),
    );
    expect(rule63, 'II.7.63 must fire when Điền Trạch is VCD').toBeDefined();
    const prose63 = `${rule63!.placementVi} ${rule63!.meaningVi} ${rule63!.practicalCueVi ?? ''}`;
    expect(prose63, 'II.7.63 must label borrowed stars as mượn chiếu').toMatch(/mượn\s+chiếu/i);
    expect(prose63, 'II.7.63 must NEVER label borrowed stars as sao cư').not.toMatch(/sao\s+cư/i);

    // Single-flip negative: resident major star in Điền Trạch
    const negPalaces = makeSyntheticPalaces(0, {
      'Tài Bạch': { majorStars: [star('Vũ Khúc', 'M')] },
      'Điền Trạch': {
        majorStars: [star('Thiên Phủ', 'M')],
        voChinhDieu: false,
        borrowedMajorStars: [],
      },
      'Tử Tức': { majorStars: [star('Thái Dương', 'V'), star('Thái Âm', 'M')] },
    });
    const negPkt = buildTopicEvidencePacketCore(makeTopicChartInput(negPalaces), 'tai-dien');
    expect(
      negPkt.matchedRules.find((r) => r.section.includes('7.63') || r.sourceId.includes('7.63')),
      'II.7.63 must NOT fire when Điền Trạch has a resident major star',
    ).toBeUndefined();
  });

  it('(g.4) II.12.56 (VCD Tài Bạch -> tai-dien): positive + single-flip negative & strict sao mượn chiếu labeling', () => {
    const posPalaces = makeSyntheticPalaces(0, {
      'Tài Bạch': {
        majorStars: [],
        voChinhDieu: true,
        tuanTrung: true,
        borrowedMajorStars: [star('Thái Dương', 'V'), star('Thái Âm', 'M')],
      },
      'Phúc Đức': { majorStars: [star('Thái Dương', 'V'), star('Thái Âm', 'M')] },
      'Điền Trạch': { majorStars: [star('Thiên Phủ', 'M')] },
    });
    const posPkt = buildTopicEvidencePacketCore(makeTopicChartInput(posPalaces), 'tai-dien');
    const rule56 = posPkt.matchedRules.find(
      (r) => r.section.includes('12.56') || r.sourceId.includes('12.56'),
    );
    expect(rule56, 'II.12.56 must fire when Tài Bạch is VCD').toBeDefined();
    const prose56 = `${rule56!.placementVi} ${rule56!.meaningVi} ${rule56!.practicalCueVi ?? ''}`;
    expect(prose56, 'II.12.56 must label borrowed stars as mượn chiếu').toMatch(/mượn\s+chiếu/i);
    expect(prose56, 'II.12.56 must NEVER label borrowed stars as sao cư').not.toMatch(/sao\s+cư/i);

    // Single-flip negative: resident major star in Tài Bạch
    const negPalaces = makeSyntheticPalaces(0, {
      'Tài Bạch': {
        majorStars: [star('Vũ Khúc', 'M')],
        voChinhDieu: false,
        tuanTrung: true,
        borrowedMajorStars: [],
      },
      'Phúc Đức': { majorStars: [star('Thái Dương', 'V'), star('Thái Âm', 'M')] },
      'Điền Trạch': { majorStars: [star('Thiên Phủ', 'M')] },
    });
    const negPkt = buildTopicEvidencePacketCore(makeTopicChartInput(negPalaces), 'tai-dien');
    expect(
      negPkt.matchedRules.find((r) => r.section.includes('12.56') || r.sourceId.includes('12.56')),
      'II.12.56 must NOT fire when Tài Bạch has a resident major star',
    ).toBeUndefined();
  });

  // =========================================================================
  // (h) Budget & Word Bands + Chart 5 date_only Guard
  // =========================================================================
  it('(h) Budget & Word Bands: payload <= 250,000 B, full charts ~2,900–4,100w (core 500–800w, Tật Ách 380–540w), Chart 5 date_only (0 chapters)', async () => {
    for (const spec of CANONICAL_CHARTS.slice(0, 4)) {
      const { doc } = built.get(spec.id)!;
      expect(doc.mode, spec.id).toBe('full_6_chapters');
      expect(doc.chapters.map((c) => c.id), spec.id).toEqual([...READING_CHAPTER_IDS]);

      let totalWords = 0;
      for (const ch of doc.chapters) {
        totalWords += ch.wordCount;
        if (ch.id === 'tat-ach') {
          expect(ch.wordCount, `${spec.id}:tat-ach wordCount=${ch.wordCount}`).toBeGreaterThanOrEqual(380);
          expect(ch.wordCount, `${spec.id}:tat-ach wordCount=${ch.wordCount}`).toBeLessThanOrEqual(540);
        } else {
          expect(ch.wordCount, `${spec.id}:${ch.id} wordCount=${ch.wordCount}`).toBeGreaterThanOrEqual(500);
          expect(ch.wordCount, `${spec.id}:${ch.id} wordCount=${ch.wordCount}`).toBeLessThanOrEqual(800);
        }
      }
      expect(totalWords, `${spec.id} totalWords=${totalWords}`).toBeGreaterThanOrEqual(2900);
      expect(totalWords, `${spec.id} totalWords=${totalWords}`).toBeLessThanOrEqual(4100);
    }

    const c5Doc = built.get('chart5-unknown')!.doc;
    expect(c5Doc.mode).toBe('date_only');
    expect(c5Doc.chapters).toEqual([]);
    expect(c5Doc.dateReading?.pillars).toHaveLength(3);

    const prevTurnstile = process.env.TURNSTILE_SECRET;
    delete process.env.TURNSTILE_SECRET;
    try {
      for (const spec of CANONICAL_CHARTS) {
        resetRateLimitStore();
        const input = makeBirthInput(spec);
        const body =
          spec.hourCertaintyMode === 'UNKNOWN'
            ? { birthInput: input, rectStatus: 'INVARIANT_INTERSECTION', rectAnswers: [] }
            : input;
        const res = await handleChartBundleRequest(
          new Request('http://localhost/api/chart/bundle', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
          }),
          { enableEnhanceToken: false },
        );
        expect(res.status, spec.id).toBe(200);
        const rawText = await res.text();
        const bytes = Buffer.byteLength(rawText, 'utf8');
        expect(bytes, `${spec.id} bundle bytes=${bytes}`).toBeLessThanOrEqual(250_000);
      }
    } finally {
      if (prevTurnstile !== undefined) process.env.TURNSTILE_SECRET = prevTurnstile;
    }
  });
});
