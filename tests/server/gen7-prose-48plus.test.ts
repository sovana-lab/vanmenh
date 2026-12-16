import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  READING_CHAPTER_IDS,
  READING_DOCUMENT_SCHEMA_VERSION,
  type ChapterDocumentV2,
  type ReadingDocumentV2,
  type ReadingSihuaTransformInput,
} from '../../shared/contracts/readingDocument.js';
import {
  GROUNDED_READING_TOPICS,
  type GroundedReadingTopic,
  type ReadingEvidencePacket,
} from '../../shared/contracts/groundedReadingTypes.js';
import type { TopicPalaceInput } from '../../shared/engine/helpers/palaceHelpers.js';
import {
  buildChartNarrativeSpineV2,
  composeChapterFromPacket,
  sanitizeConsumerProse,
} from '../../shared/engine/composer/discourseComposer.js';
import * as tanBienExpanded from '../../shared/engine/rules/tanBienExpandedRules.js';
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

const WIRE_PAYLOAD_BUDGET_BYTES = 250_000;

const BANNED_CROSS_CHART_CLONES: readonly string[] = [
  'giữ kỷ luật kiểm chứng trước khi quyết định',
  'tiếp lực nguồn tài nguyên và sức xoay chuyển',
  'bổ trợ phương pháp, học thuật và tính mạch lạc',
  'làm mới phương pháp và gỡ nút thắt cũ',
  'Giữ biên độ linh hoạt cho các đầu việc lớn',
  'sắp xếp lịch công việc gọn gàng',
  'giữ kỳ vọng thực tế',
];

const DQ5_INTERNAL_AND_SYNTAX_PATTERNS: ReadonlyArray<{ readonly name: string; readonly re: RegExp }> = [
  { name: 'stub-ngu-hanh-menh-chinh-dieu', re: /Quan hệ ngũ hành giữa địa chi cung Mệnh\./i },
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
  { name: 'sinh-nguoc-ve-dia-chi', re: /sinh\s+ngược\s+về\s+địa\s+chi/i },
];

const VIET_STOPWORDS = new Set([
  'và', 'của', 'cho', 'với', 'tại', 'trong', 'trên', 'khi', 'nên', 'cần', 'để',
  'không', 'một', 'các', 'những', 'này', 'đó', 'về', 'từ', 'theo', 'hay', 'hoặc',
  'là', 'có', 'được', 'đang', 'cùng', 'như', 'vẫn', 'còn', 'bằng', 'qua', 'lại',
  'thay', 'vì', 'hơn', 'tránh', 'giữ', 'ưu', 'tiên', 'trước', 'mọi', 'rõ', 'kỹ',
]);

function makeBirthInput(spec: CanonicalChartSpec) {
  const hourCertaintyMode = spec.hourCertaintyMode ?? 'EXACT_TIME';
  return {
    id: `gen7-${spec.id}`,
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

  if (doc.dateReading) {
    push(doc.dateReading.headlineVi);
    push(doc.dateReading.explanationVi);
    push(doc.dateReading.dayMasterVi);
    push(doc.dateReading.dieuHauNoteVi);
    for (const n of doc.dateReading.dayOnlyBaziNotesVi) push(n);
    push(doc.dateReading.hourRectificationHintVi);
  }

  return out;
}

function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .replace(/[“”"'()[\].,;:!?–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function contentTokens(s: string): Set<string> {
  return new Set(
    normalizeText(s)
      .split(' ')
      .filter((w) => w.length >= 2 && !VIET_STOPWORDS.has(w)),
  );
}

function jaccardSimilarity(a: string, b: string): number {
  const sa = contentTokens(a);
  const sb = contentTokens(b);
  if (sa.size === 0 || sb.size === 0) return 0;
  let inter = 0;
  for (const w of sa) {
    if (sb.has(w)) inter += 1;
  }
  const union = sa.size + sb.size - inter;
  return union === 0 ? 0 : inter / union;
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);
}

function chapterById(doc: ReadingDocumentV2, id: string): ChapterDocumentV2 {
  const ch = doc.chapters.find((c) => c.id === id);
  if (!ch) throw new Error(`Missing chapter ${id}`);
  return ch;
}

function countOccurrences(text: string, phrase: string): number {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = text.match(new RegExp(escaped, 'gi'));
  return m ? m.length : 0;
}

function makeSyntheticPalace(
  branchIndex: number,
  palaceName: string,
  opts: {
    readonly majorStars?: ReadonlyArray<{ readonly name: string; readonly brightness?: string; readonly sihua?: readonly string[] }>;
    readonly minorStars?: ReadonlyArray<{ readonly name: string }>;
  } = {},
): TopicPalaceInput {
  const branches = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  const majors = (opts.majorStars ?? []).map((s) => ({
    name: s.name,
    brightness: s.brightness ?? 'Miếu',
    sihua: s.sihua ? [...s.sihua] : [],
  }));
  return {
    branchIndex,
    branchVi: branches[branchIndex % 12]!,
    palaceName,
    voChinhDieu: majors.length === 0,
    majorStars: majors,
    borrowedMajorStars: [],
    minorStars: (opts.minorStars ?? []).map((s) => ({ name: s.name })),
    tuanTrung: false,
    trietLo: false,
  };
}

describe('Gen-7 Classical Prose 48+ Literary Masterpiece & CodeRabbit Zero-Major Gate', () => {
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
  // DELIVERABLE 1: ZERO CROSS-CHART & INTRA-CHART CLONES + ADVICE DEDUP
  // =========================================================================
  describe('Deliverable 1: Zero Clones & Consecutive Advice Deduplication', () => {
    it('eliminates all 7 banned stock clones from repeating >= 2x across Charts 1–4 or within any chart', () => {
      const exactCharts = CANONICAL_CHARTS.slice(0, 4);
      const chartTexts = exactCharts.map((spec) => ({
        id: spec.id,
        fullText: collectAllConsumerProse(built.get(spec.id)!.doc).join('\n'),
      }));

      for (const phrase of BANNED_CROSS_CHART_CLONES) {
        let totalAcrossCharts = 0;
        const hitsByChart: string[] = [];
        for (const { id, fullText } of chartTexts) {
          const n = countOccurrences(fullText, phrase);
          if (n > 0) {
            totalAcrossCharts += n;
            hitsByChart.push(`${id}:x${n}`);
          }
          expect(n, `Intra-chart clone "${phrase}" repeated in ${id} (${hitsByChart.join(', ')})`).toBeLessThan(2);
        }
        expect(
          totalAcrossCharts,
          `Cross-chart clone "${phrase}" repeated >= 2x across Charts 1–4 (${hitsByChart.join(', ')})`,
        ).toBeLessThan(2);
      }
    });

    it('varies Tật Ách non-medical cultural boundary phrasing across Charts 1–4 while keeping 100% non-medical clarity', () => {
      const exactCharts = CANONICAL_CHARTS.slice(0, 4);
      const tatAchLeads = exactCharts.map((spec) => chapterById(built.get(spec.id)!.doc, 'tat-ach').leadParagraphVi);

      // Every chart must preserve clear non-medical boundary wording in Tật Ách lead or culturalScopeNoteVi
      for (let i = 0; i < exactCharts.length; i++) {
        const ch = chapterById(built.get(exactCharts[i]!.id)!.doc, 'tat-ach');
        const combined = `${ch.leadParagraphVi} ${ch.culturalScopeNoteVi ?? ''}`;
        expect(
          /không phải|không thay thế|chẩn đoán|cơ quan|thể trạng|y khoa|y tế/i.test(combined),
          `${exactCharts[i]!.id} tat-ach missing clear non-medical boundary`,
        ).toBe(true);
      }

      // The old stock sentence must NOT clone verbatim across Charts 1–4
      const legacyCloneCount = tatAchLeads.filter((l) =>
        l.includes('Đây chỉ là vị trí và tên sao trên lá số, không phải nhận định về cơ quan hay thể trạng.'),
      ).length;
      expect(legacyCloneCount, 'Tật Ách non-medical disclaimer still cloned verbatim across charts').toBeLessThanOrEqual(1);

      // Extract trailing boundary sentence (sentence after the first period) and ensure diversity across Charts 1–4
      const disclaimerTails = tatAchLeads.map((l) => {
        const sents = splitSentences(l);
        return normalizeText(sents[sents.length - 1] ?? l);
      });
      expect(
        new Set(disclaimerTails).size,
        `Expected diverse Tật Ách boundary phrasing across Charts 1–4, got: ${JSON.stringify(disclaimerTails)}`,
      ).toBeGreaterThanOrEqual(3);
    });

    it('deduplicates consecutive advice in guidanceBulletsVi and practicalImplicationVi (eliminating C2 mua bán nhà đất & C3 dồn toàn bộ/dồn hết)', () => {
      const c2TaiDien = chapterById(built.get('chart2-1995')!.doc, 'tai-dien');
      expect(
        countOccurrences(c2TaiDien.practicalImplicationVi, 'mua bán nhà đất'),
        `C2 tai-dien.practicalImplicationVi double "mua bán nhà đất": ${c2TaiDien.practicalImplicationVi}`,
      ).toBeLessThanOrEqual(1);

      const c3TaiDien = chapterById(built.get('chart3-1968')!.doc, 'tai-dien');
      const c3DonMatches = c3TaiDien.practicalImplicationVi.match(/dồn\s+(?:toàn\s+bộ|hết)/gi) ?? [];
      expect(
        c3DonMatches.length,
        `C3 tai-dien.practicalImplicationVi double "dồn toàn bộ / dồn hết": ${c3TaiDien.practicalImplicationVi}`,
      ).toBeLessThanOrEqual(1);

      for (const spec of CANONICAL_CHARTS.slice(0, 4)) {
        const doc = built.get(spec.id)!.doc;
        for (const ch of doc.chapters) {
          const bullets = ch.guidanceBulletsVi ?? [];
          for (let i = 1; i < bullets.length; i++) {
            const sim = jaccardSimilarity(bullets[i - 1]!, bullets[i]!);
            expect(
              sim,
              `${spec.id}:${ch.id} consecutive guidanceBulletsVi[${i - 1}] & [${i}] too similar (Jaccard=${sim.toFixed(2)}): "${bullets[i - 1]}" vs "${bullets[i]}"`,
            ).toBeLessThan(0.58);
          }

          const impSents = splitSentences(ch.practicalImplicationVi);
          for (let i = 1; i < impSents.length; i++) {
            const sim = jaccardSimilarity(impSents[i - 1]!, impSents[i]!);
            expect(
              sim,
              `${spec.id}:${ch.id} consecutive practicalImplicationVi sentences too similar (Jaccard=${sim.toFixed(2)}): "${impSents[i - 1]}" vs "${impSents[i]}"`,
            ).toBeLessThan(0.6);
          }
        }
      }
    });
  });

  // =========================================================================
  // DELIVERABLE 2: DOUBLE "ĐỀU ĐỘC LẬP" ECHO & PHÙ ỨC vs ĐIỀU HẬU + THÂN NHƯỢC
  // =========================================================================
  describe('Deliverable 2: Bát Tự Synthesis — Zero Double Echo, Phù Ức vs Điều Hậu Bridge & Thân Nhược Drain', () => {
    it('never repeats "đều độc lập" more than once in any chapter baziBlock across Charts 1–4', () => {
      for (const spec of CANONICAL_CHARTS.slice(0, 4)) {
        const doc = built.get(spec.id)!.doc;
        for (const ch of doc.chapters) {
          if (!ch.baziBlock) continue;
          const baziText = [
            ch.baziBlock.summaryVi,
            ch.baziBlock.comparisonSummaryVi ?? '',
            ch.baziBlock.practicalShiftVi ?? '',
            ch.baziBlock.dieuHauNoteVi ?? '',
          ].join(' ');
          const count = countOccurrences(baziText, 'đều độc lập');
          expect(
            count,
            `${spec.id}:${ch.id} baziBlock repeats "đều độc lập" ${count}x:\n${baziText}`,
          ).toBeLessThanOrEqual(1);
        }
      }
    });

    it('names the two conflicting elements bridged by thông quan AND bridges Phù Ức vs Điều Hậu in Chart 1 Ch 1', () => {
      const c1Ch1 = chapterById(built.get('chart1-2006')!.doc, 'ban-than');
      const bazi = c1Ch1.baziBlock;
      expect(bazi, 'Chart 1 Ch 1 must have baziBlock').toBeDefined();
      const combined = `${bazi!.summaryVi} ${bazi!.dieuHauNoteVi ?? ''}`;

      // 1. Thông quan must name the two conflicting elements it bridges (for Mộc -> Thủy and Hỏa, or explicit "giữa X và Y")
      expect(
        /thông quan[^.]*(?:giữa\s+(?:Mộc|Hỏa|Thổ|Kim|Thủy)\s+(?:và|với|–|-)\s+(?:Mộc|Hỏa|Thổ|Kim|Thủy)|nối\s+(?:Mộc|Hỏa|Thổ|Kim|Thủy)\s+(?:và|với|sang)\s+(?:Mộc|Hỏa|Thổ|Kim|Thủy)|(?:Thủy\s*(?:–|-|và|với)\s*Hỏa|Hỏa\s*(?:–|-|và|với)\s*Thủy))/i.test(
          combined,
        ),
        `Chart 1 Ch 1 thông quan must name the two conflicting elements bridged:\n${combined}`,
      ).toBe(true);

      // 2. Explicit Phù Ức vs Điều Hậu bridge explaining why both hold simultaneously
      expect(
        /Phù Ức/i.test(combined) &&
          /Điều Hậu/i.test(combined) &&
          /(?:bổ trợ|song song|hai lớp|không triệt tiêu|không đối nghịch|không mâu thuẫn|cân lực[^.]*điều tiết)/i.test(combined),
        `Chart 1 Ch 1 must explicitly bridge Phù Ức vs Điều Hậu:\n${combined}`,
      ).toBe(true);

      // Also verify Chart 3 Ch 1 thông quan names its two conflicting elements when mentioning thông quan
      const c3Ch1 = chapterById(built.get('chart3-1968')!.doc, 'ban-than');
      const c3Combined = `${c3Ch1.baziBlock?.summaryVi ?? ''} ${c3Ch1.baziBlock?.dieuHauNoteVi ?? ''}`;
      if (/thông quan/i.test(c3Combined)) {
        expect(
          /thông quan[^.]*(?:giữa\s+(?:Mộc|Hỏa|Thổ|Kim|Thủy)\s+(?:và|với|–|-)\s+(?:Mộc|Hỏa|Thổ|Kim|Thủy)|(?:Mộc|Hỏa|Thổ|Kim|Thủy)\s*(?:–|-|và|với)\s*(?:Mộc|Hỏa|Thổ|Kim|Thủy))/i.test(
            c3Combined,
          ),
          `Chart 3 Ch 1 thông quan must name the two elements bridged:\n${c3Combined}`,
        ).toBe(true);
      }
    });

    it('notes the Thân Nhược drain nuance in Chart 4 Ch 6 Đại Vận Quý Mùi (Hợi–Mão–Mùi Mộc Tài + Thực Thần)', () => {
      const c4Ch6 = chapterById(built.get('chart4-1990')!.doc, 'theo-nam');
      const baziText = `${c4Ch6.baziBlock?.summaryVi ?? ''} ${c4Ch6.baziBlock?.practicalShiftVi ?? ''}`;
      expect(baziText).toMatch(/Quý Mùi/i);
      expect(baziText).toMatch(/Hợi[–-]Mão[–-]Mùi|tam hợp.*Mộc/i);
      expect(
        /(?:Thân Nhược|nhật chủ\s+(?:yếu|nhược)|tiêu hao|rút lực|hao tiết|hao lực|tiết khí)/i.test(baziText) &&
          /(?:Tỷ|Ấn|giữ nhịp|phân bổ sức|tích lũy lực|trợ lực|nương lực)/i.test(baziText),
        `Chart 4 Ch 6 Đại Vận Quý Mùi must note Thân Nhược drain nuance + paced workload / Tỷ-Ấn support:\n${baziText}`,
      ).toBe(true);
    });
  });

  // =========================================================================
  // DELIVERABLE 3: TRUE HERO SYNTHESIS, PALACE-SPECIFIC CH 6, THÂN CƯ & TERMS
  // =========================================================================
  describe('Deliverable 3: Executive Hero Synthesis, Ch 6 Palace-Specific Bullets, Ch 1 Thân Cư & Classical Terminology', () => {
    it('synthesizes Hero keyTakeawaysVi #1–3 with ZERO verbatim copy-paste from Ch 1–6 leads/implications/bodies', () => {
      for (const spec of CANONICAL_CHARTS.slice(0, 4)) {
        const doc = built.get(spec.id)!.doc;
        expect(doc.hero.keyTakeawaysVi.length, `${spec.id} hero takeaway count`).toBeGreaterThanOrEqual(2);
        expect(doc.hero.keyTakeawaysVi.length).toBeLessThanOrEqual(3);

        const chapterCorpus = doc.chapters.flatMap((c) => [
          ...splitSentences(c.leadParagraphVi),
          ...splitSentences(c.practicalImplicationVi),
          ...(c.guidanceBulletsVi ?? []),
          ...(c.sections ?? []).flatMap((s) => splitSentences(s.bodyVi)),
        ]);

        for (let i = 0; i < doc.hero.keyTakeawaysVi.length; i++) {
          const rawTakeaway = doc.hero.keyTakeawaysVi[i]!;
          const bodyOnly = rawTakeaway.replace(/^[^:]{2,55}:\s*/, '').trim();
          const normBody = normalizeText(bodyOnly);

          for (const sent of chapterCorpus) {
            const normSent = normalizeText(sent);
            if (normBody.length >= 25) {
              expect(
                normSent.includes(normBody),
                `${spec.id} hero.keyTakeawaysVi[${i}] copied verbatim from chapter sentence:\n  Hero: ${rawTakeaway}\n  Sent: ${sent}`,
              ).toBe(false);
            }
            const sim = jaccardSimilarity(bodyOnly, sent);
            expect(
              sim,
              `${spec.id} hero.keyTakeawaysVi[${i}] near-copied chapter sentence (Jaccard=${sim.toFixed(2)}):\n  Hero: ${rawTakeaway}\n  Sent: ${sent}`,
            ).toBeLessThan(0.75);
          }
        }
      }
    });

    it('replaces generic Ch 6 textbook glossary stubs (Lưu Thái Tuế, Phạm vi Đại hạn – Tiểu hạn, Phân tầng Tiểu hạn) with chart-specific readings', () => {
      const genericGlossaryPatterns: ReadonlyArray<{ readonly name: string; readonly re: RegExp }> = [
        { name: 'generic-pham-vi-dai-han-tieu-han-label', re: /^Phạm vi Đại hạn\s*[–-]\s*Tiểu hạn/i },
        { name: 'generic-phan-tang-tieu-han-label', re: /^Phân tầng Tiểu hạn/i },
        { name: 'generic-luu-thai-tue-def', re: /thường xoay quanh chủ đề của cung chứa Lưu Thái Tuế/i },
        { name: 'generic-phan-tang-def', re: /cần đọc khung Tiểu hạn cả năm trước khi xét từng tháng/i },
      ];

      for (const spec of CANONICAL_CHARTS.slice(0, 4)) {
        const ch6 = chapterById(built.get(spec.id)!.doc, 'theo-nam');
        const allCh6Items = [
          ch6.leadParagraphVi,
          ...(ch6.sections ?? []).flatMap((s) => [s.headingVi, s.bodyVi, ...(s.highlightsVi ?? [])]),
          ch6.practicalImplicationVi,
          ...(ch6.guidanceBulletsVi ?? []),
        ];

        for (const item of allCh6Items) {
          for (const pat of genericGlossaryPatterns) {
            expect(
              pat.re.test(item),
              `${spec.id}:theo-nam still contains generic glossary stub (${pat.name}): "${item}"`,
            ).toBe(false);
          }
        }
      }
    });

    it('grounds Thân cư <Palace> (<Branch>) inside Chapter 1 main body (lead or sections) across Charts 1–4, especially Chart 4 Thân cư Phu Thê', () => {
      for (const spec of CANONICAL_CHARTS.slice(0, 4)) {
        const ch1 = chapterById(built.get(spec.id)!.doc, 'ban-than');
        const ch1MainBody = [
          ch1.leadParagraphVi,
          ...(ch1.sections ?? []).map((s) => s.bodyVi),
        ].join('\n');
        expect(
          /Thân cư\s+(?:cung\s+)?[A-ZÀ-Ỹ][^\n.,;]{1,25}/i.test(ch1MainBody),
          `${spec.id}:ban-than main body (lead + sections.bodyVi) must introduce Thân cư <Palace>:\n${ch1MainBody}`,
        ).toBe(true);
      }

      const c4Ch1 = chapterById(built.get('chart4-1990')!.doc, 'ban-than');
      const c4MainBody = [c4Ch1.leadParagraphVi, ...(c4Ch1.sections ?? []).map((s) => s.bodyVi)].join('\n');
      expect(
        /Thân cư\s+(?:cung\s+)?Phu Thê/i.test(c4MainBody),
        `Chart 4 Ch 1 main body must explicitly ground "Thân cư Phu Thê":\n${c4MainBody}`,
      ).toBe(true);
    });

    it('never headline-promotes minor auxiliary star Tướng Quân ahead of major stars / Song Kỵ / Kình Dương in Ch 6 leads, headings, or Hero takeaways', () => {
      for (const spec of CANONICAL_CHARTS.slice(0, 4)) {
        const doc = built.get(spec.id)!.doc;
        const ch6 = chapterById(doc, 'theo-nam');

        expect(
          /Sắc thái chủ đạo[^.\n]*Tướng Quân|Tướng Quân nhập hạn/i.test(ch6.leadParagraphVi),
          `${spec.id}:theo-nam leadParagraphVi wrongly headline-promotes Tướng Quân:\n${ch6.leadParagraphVi}`,
        ).toBe(false);

        for (const sec of ch6.sections ?? []) {
          expect(
            /Tướng Quân/i.test(sec.headingVi),
            `${spec.id}:theo-nam section heading wrongly headline-promotes Tướng Quân: "${sec.headingVi}"`,
          ).toBe(false);
        }

        for (const takeaway of doc.hero.keyTakeawaysVi) {
          expect(
            /Tướng Quân/i.test(takeaway),
            `${spec.id} hero.keyTakeawaysVi wrongly headline-promotes Tướng Quân: "${takeaway}"`,
          ).toBe(false);
        }
      }
    });

    it('uses exact classical Five-Element terminology (zero "sinh ngược về địa chi", uses "chính tinh sinh nhập cho địa chi cung Mệnh" on Chart 1 & Chart 3)', () => {
      for (const spec of CANONICAL_CHARTS) {
        const fullText = collectAllConsumerProse(built.get(spec.id)!.doc).join('\n');
        expect(fullText, `${spec.id} contains non-classical "sinh ngược về địa chi"`).not.toMatch(
          /sinh\s+ngược\s+về\s+địa\s+chi/i,
        );
      }

      for (const id of ['chart1-2006', 'chart3-1968'] as const) {
        const ch1 = chapterById(built.get(id)!.doc, 'ban-than');
        const ch1Text = [
          ch1.leadParagraphVi,
          ...(ch1.sections ?? []).flatMap((s) => [s.bodyVi, ...(s.highlightsVi ?? [])]),
        ].join('\n');
        expect(
          /chính tinh sinh nhập cho địa chi cung Mệnh|sinh nhập cho địa chi/i.test(ch1Text),
          `${id}:ban-than should use classical "chính tinh sinh nhập cho địa chi cung Mệnh":\n${ch1Text}`,
        ).toBe(true);
      }
    });
  });

  // =========================================================================
  // DELIVERABLE 4: ALL 6 VERIFIED CODERABBIT MAJORS (CR #11/#35/#36/#39/#41/#44)
  // =========================================================================
  describe('Deliverable 4: CodeRabbit Verified Majors (CR #11, #35, #36, #39, #41, #44)', () => {
    it('[CR #11] rejects a Đại Vận cycle whose explicit startYear..endYear excludes targetYear even when nominalAge matches', () => {
      const baseBundle = structuredClone(built.get('chart2-1995')!.bundle);
      baseBundle.bazi = {
        ...(baseBundle.bazi ?? {}),
        nominalAge: 32,
        activeDaiVan: undefined,
        luuNien: {
          ...(baseBundle.bazi?.luuNien ?? {}),
          targetYear: 2026,
          activeDaiVanPillar: undefined,
        },
        daiVanList: [
          {
            labelVi: 'Mậu Dần',
            stemVi: 'Mậu',
            branchVi: 'Dần',
            startAge: 26,
            endAge: 35,
            startYear: 2015,
            endYear: 2024, // Explicitly excludes targetYear 2026!
            tenGodVi: 'Thương Quan',
          },
        ],
      };

      const pkt = buildReadingEvidencePacket(baseBundle, 'theo-nam', {
        hourCertaintyMode: 'EXACT_TIME',
        targetYear: 2026,
      });
      const allPacketText = JSON.stringify(pkt);
      expect(
        allPacketText.includes('Mậu Dần'),
        'CR #11 regression: nominalAge matched an explicit-year Đại Vận cycle (2015..2024) that excludes targetYear 2026!',
      ).toBe(false);
    });

    it('[CR #35] does NOT falsely claim clean Không–Kiếp / sát tinh when allPalaces is omitted, and reports honestly when adverse stars are present', () => {
      const basePacket: ReadingEvidencePacket = {
        schemaVersion: '1.0.0',
        topic: 'su-nghiep',
        silo: 'nam-phai',
        hourCertaintyMode: 'EXACT_TIME',
        canInterpretHourDependent: true,
        primaryPalaces: ['Quan Lộc'],
        facts: [],
        matchedRules: [
          {
            ruleId: 'TEST-CR35-1',
            system: 'tuvi-nam-phai',
            section: 'II.1',
            sourceId: 'TB-II.1',
            sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
            palace: 'Quan Lộc',
            term: 'Thiên Mã Quan Lộc',
            conditionVi: 'Quan Lộc có Thiên Mã',
            placementVi: 'Quan Lộc (Tỵ) có Thiên Mã.',
            flipConditionVi: 'Đổi khi gặp Không Kiếp.',
            practicalCueVi: 'Giữ kỷ luật kế hoạch.',
            meaningVi: 'Thế sao mở ra nhịp dịch chuyển thuận lợi khi sạch Không–Kiếp và dễ bứt phá khi sạch sát tinh.',
            direction: 'steady',
            status: 'matched',
            factIds: [],
          },
        ],
        conflictSignals: [],
        abstentions: [],
        allowedSourceIds: ['TB-II.1'],
      };

      const quanPalace = makeSyntheticPalace(5, 'Quan Lộc', {
        majorStars: [{ name: 'Thiên Lương', brightness: 'Miếu' }],
      });

      // Case 1: allPalaces omitted (undefined) -> MUST NOT assert chart-verified clean status
      const chOmitted = composeChapterFromPacket({
        id: 'nghe',
        titleVi: 'Nghề nghiệp',
        packet: basePacket,
        supportingExcerpts: [],
        palaces: [quanPalace],
        primaryPalaceNames: ['Quan Lộc'],
        silo: 'nam-phai',
        allPalaces: undefined,
      });
      const omittedText = [
        chOmitted.leadParagraphVi,
        ...(chOmitted.sections ?? []).flatMap((s) => [s.bodyVi, ...(s.highlightsVi ?? [])]),
      ].join('\n');
      expect(
        omittedText,
        'CR #35 regression: claimed clean Không–Kiếp when allPalaces was omitted',
      ).not.toMatch(/không vướng Địa Không hay Địa Kiếp/i);
      expect(
        omittedText,
        'CR #35 regression: claimed clean sát tinh when allPalaces was omitted',
      ).not.toMatch(/không bị sát tinh cản phá trực tiếp/i);

      // Case 2: allPalaces provided with Địa Kiếp on axis & Kình Dương in Quan Lộc -> MUST report honestly
      const full12WithAdverse: TopicPalaceInput[] = Array.from({ length: 12 }, (_, idx) => {
        if (idx === 5) {
          return makeSyntheticPalace(5, 'Quan Lộc', {
            majorStars: [{ name: 'Thiên Lương', brightness: 'Miếu' }],
            minorStars: [{ name: 'Kình Dương' }],
          });
        }
        if (idx === 11) {
          // Xung chiếu of Tỵ (5) is Hợi (11)
          return makeSyntheticPalace(11, 'Phu Thê', {
            majorStars: [{ name: 'Thiên Đồng', brightness: 'Đắc' }],
            minorStars: [{ name: 'Địa Kiếp' }],
          });
        }
        return makeSyntheticPalace(idx, `Cung ${idx}`);
      });

      const chAdverse = composeChapterFromPacket({
        id: 'nghe',
        titleVi: 'Nghề nghiệp',
        packet: basePacket,
        supportingExcerpts: [],
        palaces: [full12WithAdverse[5]!],
        primaryPalaceNames: ['Quan Lộc'],
        silo: 'nam-phai',
        allPalaces: full12WithAdverse,
      });
      const adverseText = [
        chAdverse.leadParagraphVi,
        ...(chAdverse.sections ?? []).flatMap((s) => [s.bodyVi, ...(s.highlightsVi ?? [])]),
      ].join('\n');
      expect(adverseText).toMatch(/Địa Kiếp/);
      expect(adverseText).toMatch(/Kình Dương/);
      expect(adverseText).not.toMatch(/không vướng Địa Không hay Địa Kiếp/i);
    });

    it('[CR #36 & #41] rejects Tam Trùng Kỵ on conflicting known branches and attributes Song Trùng Kỵ to the actual matching pair', () => {
      const palaces: TopicPalaceInput[] = Array.from({ length: 12 }, (_, idx) =>
        makeSyntheticPalace(idx, idx === 7 ? 'Mệnh' : idx === 2 ? 'Tật Ách' : `Cung ${idx}`),
      );

      // CR #36: bmKy at branch 2, dhKy branch undefined, lnKy at branch 7 -> conflicting known branches (2 vs 7)!
      const spineConflict = buildChartNarrativeSpineV2({
        allPalaces: palaces,
        menhPalace: palaces[7],
        lunarYearStemVi: 'Bính',
        targetYear: 2026,
        timing: {
          targetYear: 2026,
          daiHanStemVi: 'Bính',
          yearCanChiVi: 'Bính Ngọ',
          banMenhSihua: [
            { transformVi: 'Hóa Kỵ', starName: 'Liêm Trinh', branchIndex: 2, branchVi: 'Dần', palaceName: 'Tật Ách' },
          ],
          daiHanSihua: [
            { transformVi: 'Hóa Kỵ', starName: 'Liêm Trinh' },
          ],
          luuNienSihua: [
            { transformVi: 'Hóa Kỵ', starName: 'Liêm Trinh', branchIndex: 7, branchVi: 'Mùi', palaceName: 'Mệnh' },
          ],
        },
      });
      const dongCanConflict = spineConflict.sihuaCollisions.find((c) => c.kind === 'dong_can');
      expect(
        dongCanConflict?.summaryVi ?? '',
        `CR #36 regression: claimed Tam Trùng Kỵ despite conflicting known branches (2 vs 7): ${dongCanConflict?.summaryVi}`,
      ).not.toMatch(/Tam Trùng Kỵ/i);

      // CR #41: bmKy + lnKy match on Liêm Trinh at Mệnh (7), while dhKy is a DIFFERENT star/palace (Thái Âm at Tật Ách, 2)
      const bmKy: ReadingSihuaTransformInput = {
        transformVi: 'Hóa Kỵ',
        starName: 'Liêm Trinh',
        branchIndex: 7,
        branchVi: 'Mùi',
        palaceName: 'Mệnh',
      };
      const dhKy: ReadingSihuaTransformInput = {
        transformVi: 'Hóa Kỵ',
        starName: 'Thái Âm',
        branchIndex: 2,
        branchVi: 'Dần',
        palaceName: 'Tật Ách',
      };
      const lnKy: ReadingSihuaTransformInput = {
        transformVi: 'Hóa Kỵ',
        starName: 'Liêm Trinh',
        branchIndex: 7,
        branchVi: 'Mùi',
        palaceName: 'Mệnh',
      };
      const spinePair = buildChartNarrativeSpineV2({
        allPalaces: palaces,
        menhPalace: palaces[7],
        lunarYearStemVi: 'Bính',
        targetYear: 2026,
        timing: {
          targetYear: 2026,
          daiHanStemVi: 'Bính',
          yearCanChiVi: 'Bính Ngọ',
          banMenhSihua: [bmKy],
          daiHanSihua: [dhKy],
          luuNienSihua: [lnKy],
        },
      });
      const dongCanPair = spinePair.sihuaCollisions.find((c) => c.kind === 'dong_can');
      expect(dongCanPair, 'Expected dong_can insight').toBeDefined();
      expect(
        dongCanPair!.summaryVi,
        `CR #41 regression: Song Trùng Kỵ must attribute to matching pair (Liêm Trinh / Mệnh), not non-matching dhKy (Thái Âm / Tật Ách): ${dongCanPair!.summaryVi}`,
      ).toMatch(/Song Trùng Kỵ/i);
      expect(dongCanPair!.summaryVi).toMatch(/Liêm Trinh/);
      expect(dongCanPair!.summaryVi).toMatch(/Mệnh/);
      expect(dongCanPair!.summaryVi).not.toMatch(/Thái Âm/);
      expect(dongCanPair!.affectedBranches).toContain(7);
      expect(dongCanPair!.affectedBranches).not.toContain(2);
    });

    it('[CR #39] preserves legitimate describeSnapshotCompact parentheticals in sanitizeConsumerProse while stripping raw star-pair dumps', () => {
      const compact1 = 'Thiên Di (Ngọ: Thái Dương – Miếu, Hóa Lộc) chiếu về cung Mệnh.';
      const compact2 = 'Tài Bạch (Thìn: Vũ Khúc – Vượng, Thiên Tướng – Miếu) giữ trục tích lũy.';
      const cleaned1 = sanitizeConsumerProse(compact1);
      const cleaned2 = sanitizeConsumerProse(compact2);

      expect(cleaned1, `CR #39 stripped compact snapshot: ${cleaned1}`).toContain('Thái Dương');
      expect(cleaned1, `CR #39 stripped compact snapshot: ${cleaned1}`).toContain('Hóa Lộc');
      expect(cleaned2, `CR #39 stripped compact snapshot: ${cleaned2}`).toContain('Vũ Khúc');
      expect(cleaned2, `CR #39 stripped compact snapshot: ${cleaned2}`).toContain('Thiên Tướng');

      const rawDump = 'Cung hội sát tinh (Kình Dương–Địa Kiếp, Hỏa Tinh–Địa Kiếp, Địa Kiếp) cần thận trọng.';
      const cleanedDump = sanitizeConsumerProse(rawDump);
      expect(cleanedDump, `Raw star-pair dump should still be stripped: ${cleanedDump}`).not.toContain(
        'Kình Dương–Địa Kiếp, Hỏa Tinh–Địa Kiếp',
      );
    });

    it('[CR #44] exports PART_C_CLEAN_SOURCE_IDS and PART_C_CURATED_EXCERPTS with 1-to-1 coverage for TB-II.6.1.61, TB-II.7.32, TB-II.7.63, TB-II.12.56', () => {
      const mod = tanBienExpanded as Record<string, unknown>;
      const cleanIds = mod.PART_C_CLEAN_SOURCE_IDS as Record<string, string> | readonly string[] | undefined;
      const curated = mod.PART_C_CURATED_EXCERPTS as
        | ReadonlyArray<{ readonly sourceId?: string; readonly section?: string; readonly sourceLabelVi?: string; readonly excerptVi?: string }>
        | Record<string, { readonly sourceId?: string; readonly section?: string; readonly sourceLabelVi?: string; readonly excerptVi?: string }>
        | undefined;

      expect(cleanIds, 'PART_C_CLEAN_SOURCE_IDS must be exported from tanBienExpandedRules.ts').toBeDefined();
      expect(curated, 'PART_C_CURATED_EXCERPTS must be exported from tanBienExpandedRules.ts').toBeDefined();

      const expectedPairs: ReadonlyArray<{ readonly section: string; readonly sourceId: string }> = [
        { section: 'II.6.1.61', sourceId: 'TB-II.6.1.61' },
        { section: 'II.7.32', sourceId: 'TB-II.7.32' },
        { section: 'II.7.63', sourceId: 'TB-II.7.63' },
        { section: 'II.12.56', sourceId: 'TB-II.12.56' },
      ];

      const idValues = Array.isArray(cleanIds) ? cleanIds : Object.values(cleanIds ?? {});
      const excerptRecords = Array.isArray(curated) ? curated : Object.values(curated ?? {});

      for (const { section, sourceId } of expectedPairs) {
        expect(idValues, `PART_C_CLEAN_SOURCE_IDS missing ${sourceId}`).toContain(sourceId);
        const rec = Array.isArray(curated)
          ? excerptRecords.find((r) => r.sourceId === sourceId)
          : (curated as Record<string, any>)[sourceId] ?? excerptRecords.find((r) => r.sourceId === sourceId);
        expect(rec, `PART_C_CURATED_EXCERPTS missing record for ${sourceId}`).toBeDefined();
        expect(JSON.stringify(rec), `Curated excerpt for ${sourceId} must reference section ${section}`).toContain(section);
      }
    });
  });

  // =========================================================================
  // GATE 5: DQ1–DQ5 GUARDS, WORD BUDGETS, CHART 5 DATE_ONLY & <= 250KB WIRE
  // =========================================================================
  describe('Gate 5: DQ1–DQ5 Guards, Word Budgets, Chart 5 date_only & <= 250,000 B Payload Budget', () => {
    it('passes all DQ5 syntax/marker guards across all 5 canonical charts', () => {
      for (const spec of CANONICAL_CHARTS) {
        const doc = built.get(spec.id)!.doc;
        expect(doc.schemaVersion).toBe(READING_DOCUMENT_SCHEMA_VERSION);
        const prose = collectAllConsumerProse(doc).join('\n');
        for (const pat of DQ5_INTERNAL_AND_SYNTAX_PATTERNS) {
          expect(prose, `${spec.id} violated DQ5 pattern ${pat.name}`).not.toMatch(pat.re);
        }
      }
    });

    it('respects word-count bands (core 500–800w, Tật Ách 380–540w, total 2,900–4,100w) & Chart 5 date_only', () => {
      for (const spec of CANONICAL_CHARTS.slice(0, 4)) {
        const doc = built.get(spec.id)!.doc;
        expect(doc.mode).toBe('full_6_chapters');
        expect(doc.chapters.map((c) => c.id)).toEqual([...READING_CHAPTER_IDS]);
        let total = 0;
        for (const ch of doc.chapters) {
          total += ch.wordCount;
          if (ch.id === 'tat-ach') {
            expect(ch.wordCount, `${spec.id}:tat-ach wordCount=${ch.wordCount}`).toBeGreaterThanOrEqual(380);
            expect(ch.wordCount, `${spec.id}:tat-ach wordCount=${ch.wordCount}`).toBeLessThanOrEqual(540);
          } else {
            expect(ch.wordCount, `${spec.id}:${ch.id} wordCount=${ch.wordCount}`).toBeGreaterThanOrEqual(500);
            expect(ch.wordCount, `${spec.id}:${ch.id} wordCount=${ch.wordCount}`).toBeLessThanOrEqual(800);
          }
        }
        expect(total, `${spec.id} totalWords=${total}`).toBeGreaterThanOrEqual(2900);
        expect(total, `${spec.id} totalWords=${total}`).toBeLessThanOrEqual(4100);
      }

      const c5Doc = built.get('chart5-unknown')!.doc;
      expect(c5Doc.mode).toBe('date_only');
      expect(c5Doc.chapters).toHaveLength(0);
      expect(c5Doc.dateReading).toBeDefined();
    });

    it('keeps /api/chart/bundle JSON <= 250,000 UTF-8 bytes with zero PII leaks across all 5 canonical charts', async () => {
      for (const spec of CANONICAL_CHARTS) {
        resetRateLimitStore();
        const mode = spec.hourCertaintyMode ?? 'EXACT_TIME';
        const res = await handleChartBundleRequest(
          new Request('http://localhost/api/chart/bundle', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              name: `Kiểm Thử ${spec.id}`,
              gender: spec.gender,
              year: spec.year,
              month: spec.month,
              day: spec.day,
              hour: spec.hour,
              minute: spec.minute,
              calendarMode: 'VN_HISTORICAL',
              leapMonthPolicy: 'keep',
              lateZiPolicy: 'next-day',
              timeMode: 'civil',
              birthLocation: spec.birthLocation,
              currentLocation: spec.birthLocation,
              activeSilo: 'nam-phai',
              targetYear: 2026,
              birthTimeMode: mode,
              hourCertaintyMode: mode,
              birthTimeWindow: spec.hour >= 18 ? 'TOI' : 'SANG',
              hospitalVerifiedHour: mode === 'EXACT_TIME',
              lockedShichenBranch: null,
              careerCategory: 'general',
            }),
          }),
        );
        expect(res.status, `${spec.id} HTTP status`).toBe(200);
        const rawText = await res.text();
        const bytes = Buffer.byteLength(rawText, 'utf8');
        expect(bytes, `${spec.id} payload bytes=${bytes} > ${WIRE_PAYLOAD_BUDGET_BYTES}`).toBeLessThanOrEqual(
          WIRE_PAYLOAD_BUDGET_BYTES,
        );
        const json = JSON.parse(rawText) as Record<string, unknown>;
        expect(findForbiddenPiiKeys(json.readingDocument), `${spec.id} PII leak`).toEqual([]);
      }
    });
  });
});
