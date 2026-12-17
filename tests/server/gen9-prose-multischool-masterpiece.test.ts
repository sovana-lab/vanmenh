import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  READING_CHAPTER_IDS,
  READING_DOCUMENT_SCHEMA_VERSION,
  type ChapterDocumentV2,
  type ReadingDocumentV2,
  type ReadingSiloId,
} from '../../shared/contracts/readingDocument.js';
import {
  GROUNDED_READING_TOPICS,
  type GroundedReadingTopic,
} from '../../shared/contracts/groundedReadingTypes.js';
import { handleChartBundleRequest } from '../../api/chart/bundle.js';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import { synthesizeGroundedTopicReadingSync } from '../../api/_lib/readingAgent.js';
import {
  buildReadingDocumentForBundle,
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
    label: 'Chart 3 (1968-03-12 00:30 M Sài Gòn, Mậu Thân, 59 tuổi Âm)',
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

const EXACT_CHARTS = CANONICAL_CHARTS.slice(0, 4);
const MULTISCHOOL_CHARTS: readonly CanonicalChartSpec[] = [
  CANONICAL_CHARTS[1]!, // chart2-1995 (primary multi-school benchmark)
  CANONICAL_CHARTS[0]!, // chart1-2006
  CANONICAL_CHARTS[3]!, // chart4-1990
];
const ALL_SILOS: readonly ReadingSiloId[] = ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'];

const DEFAULT_WIRE_BUDGET_BYTES = 245_000;

const BRANCH_RE_PART = '(?:Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)';
const PALACE_RE_PART =
  '(?:Mệnh|Phụ Mẫu|Phúc Đức|Điền Trạch|Quan Lộc|Nô Bộc|Thiên Di|Tật Ách|Tài Bạch|Tử Tức|Phu Thê|Huynh Đệ)';

const BANNED_OFFICE_IDIOMS: ReadonlyArray<{ readonly name: string; readonly re: RegExp }> = [
  { name: 'cong-viec-theo-du-an', re: /công việc theo dự án/i },
  { name: 'ky-luat-quy-trinh', re: /kỷ luật quy trình/i },
  { name: 'dieu-phoi-nhan-su', re: /điều phối nhân sự/i },
  { name: 'kiem-soat-chat-luong', re: /kiểm soát chất lượng/i },
  { name: 'du-an-sang-tao-moi', re: /dự án sáng tạo mới/i },
];

const MEDICAL_ORGAN_FORBIDDEN_RE =
  /(?<![\p{L}\p{N}])(?:ung thư|đột quỵ|tim mạch|gan mật|dạ dày|tỳ vị|phổi|thận|huyết áp|tiểu đường|xương khớp|phẫu thuật|u bướu|trầm cảm|rối loạn lo âu|bệnh lý|bệnh tật|cố tật|ác bệnh|tàn tật|chết non|giảm thọ|tuổi thọ|viêm\s+[\p{L}]+)(?![\p{L}\p{N}])/iu;

const HARD_LEAK_PATTERNS: ReadonlyArray<{ readonly name: string; readonly re: RegExp }> = [
  { name: 'rule-id-tb', re: /(?<![\p{L}\p{N}])TB-/u },
  { name: 'rule-id-kbr', re: /\bKBR-(?:TT|TH|BP)-/i },
  { name: 'rule-id-bp-phi', re: /\bBP-PHI-/i },
  { name: 'rule-id-vm', re: /\bVM-[A-Z]{2,4}-/i },
  { name: 'section-id-ii', re: /(?<![\p{L}\p{N}])II\.\d/u },
  { name: 'section-id-iii', re: /(?<![\p{L}\p{N}])III\.\d/u },
  { name: 'line-ref-L', re: /\bL\d{4,6}\b/ },
  { name: 'markdown-line-ref', re: /\b[a-z0-9_-]+\.md:\d+\b/i },
  { name: 'wave3-marker', re: /\bWave\s*3\b/i },
  { name: 'raw-enum-bat', re: /\(\s*Bất\s*\)|\bBất\s*\/|\/\s*Bất\b|[–-]\s*Bất(?!\s+đắc)(?![\p{L}\p{N}])/u },
  { name: 'raw-enum-loi', re: /\(\s*Lợi\s*\)|\bLợi\s*\/|\/\s*Lợi\b|[–-]\s*Lợi(?!\s+địa)(?![\p{L}\p{N}])/u },
  { name: 'nested-parens-open', re: /\(\(/ },
  { name: 'adjacent-parens', re: /\)\s*\(/ },
  { name: 'ch6-semicolon-tuple', re: new RegExp(`\\(\\s*${BRANCH_RE_PART}\\s*;[^)]+\\)`) },
];

const BAC_PHAI_BRIGHTNESS_BLEED_PATTERNS: ReadonlyArray<{ readonly name: string; readonly re: RegExp }> = [
  { name: 'dac-binh-tier', re: /Đắc\s*[–\/-]\s*Bình/u },
  { name: 'mieu-vuong-tier', re: /Miếu\s*[–\/-]\s*Vượng/u },
  { name: 'bat-dac-dia', re: /Bất\s+đắc\s+địa/iu },
  { name: 'loi-dia', re: /Lợi\s+địa/iu },
  { name: 'dac-ham-dia', re: /(?:Miếu|Vượng|Đắc|Bình|Hãm)\s+địa/u },
  { name: 'o-muc-tier', re: /ở\s+(?:mức|thế|vị thế)\s+(?:Miếu|Vượng|Đắc|Bình|Hãm)(?![\p{L}\p{N}])/u },
  { name: 'paren-tier', re: /\(\s*(?:Miếu|Vượng|Đắc|Bình|Hãm)(?:\s*[,)\/–-])/u },
  { name: 'dash-tier', re: /[–-]\s*(?:Miếu|Vượng|Đắc|Bình|Hãm)(?=\s*[,)•·.]|$)/u },
];

function makeBirthInput(spec: CanonicalChartSpec, activeSilo: ReadingSiloId) {
  const hourCertaintyMode = spec.hourCertaintyMode ?? 'EXACT_TIME';
  return {
    id: `gen9-${activeSilo}-${spec.id}`,
    fullName: `Kiểm Thử Gen9 ${spec.id}`,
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
    activeSilo,
    targetYear: 2026,
    birthTimeMode: hourCertaintyMode,
    hourCertaintyMode,
    birthTimeWindow: spec.hour >= 18 ? ('TOI' as const) : ('SANG' as const),
    hospitalVerifiedHour: hourCertaintyMode === 'EXACT_TIME',
    lockedShichenBranch: null,
    careerCategory: 'general',
  };
}

function buildChart(
  spec: CanonicalChartSpec,
  activeSilo: ReadingSiloId,
): { readonly bundle: Record<string, any>; readonly doc: ReadingDocumentV2 } {
  const birthInput = makeBirthInput(spec, activeSilo);
  const computed = computeServerChartBundle({
    birthInput,
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 3, 15),
    rectAnswers: [],
    rectStatus: birthInput.hourCertaintyMode === 'UNKNOWN' ? 'INVARIANT_INTERSECTION' : null,
  });
  if (!computed.ok) throw new Error(`${spec.label} [${activeSilo}]: ${computed.message}`);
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
    targetYear: 2026,
  });
  return { bundle, doc };
}

async function fetchWireBundle(
  spec: CanonicalChartSpec,
  activeSilo: ReadingSiloId,
): Promise<{ readonly bytes: number; readonly json: Record<string, any>; readonly doc: ReadingDocumentV2 }> {
  resetRateLimitStore();
  const mode = spec.hourCertaintyMode ?? 'EXACT_TIME';
  const payload = {
    name: `Kiểm Thử Gen9 ${spec.id}`,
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
    activeSilo,
    targetYear: 2026,
    birthTimeMode: mode,
    hourCertaintyMode: mode,
    birthTimeWindow: spec.hour >= 18 ? 'TOI' : 'SANG',
    hospitalVerifiedHour: mode === 'EXACT_TIME',
    lockedShichenBranch: null,
    careerCategory: 'general',
  };
  const body =
    mode === 'UNKNOWN'
      ? { birthInput: payload, rectStatus: 'INVARIANT_INTERSECTION', rectAnswers: [] }
      : payload;

  const res = await handleChartBundleRequest(
    new Request('http://localhost/api/chart/bundle', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
  expect(res.status, `${spec.id}[${activeSilo}] HTTP status`).toBe(200);
  const rawText = await res.text();
  const bytes = Buffer.byteLength(rawText, 'utf8');
  const json = JSON.parse(rawText) as Record<string, any>;
  expect(json.siloMatchedRules, `${spec.id}[${activeSilo}] siloMatchedRules must not leak`).toBeUndefined();
  expect(json.readingDocument, `${spec.id}[${activeSilo}] readingDocument missing`).toBeDefined();
  return { bytes, json, doc: json.readingDocument as ReadingDocumentV2 };
}

function chapterById(doc: ReadingDocumentV2, id: string): ChapterDocumentV2 {
  const ch = doc.chapters.find((c) => c.id === id);
  if (!ch) throw new Error(`Missing chapter ${id}`);
  return ch;
}

function collectChapterProse(ch: ChapterDocumentV2, opts: { includeBazi?: boolean } = {}): string[] {
  const includeBazi = opts.includeBazi ?? true;
  const out: string[] = [];
  const push = (s: string | undefined | null) => {
    if (typeof s === 'string' && s.trim().length > 0) out.push(s);
  };
  push(ch.titleVi);
  push(ch.leadParagraphVi);
  for (const sec of ch.sections ?? []) {
    push(sec.headingVi);
    push(sec.bodyVi);
    for (const h of sec.highlightsVi ?? []) push(h);
  }
  if (includeBazi && ch.baziBlock) {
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
  return out;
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
    out.push(...collectChapterProse(ch, { includeBazi: true }));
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

function collectTuViOnlyProse(doc: ReadingDocumentV2): string[] {
  const out: string[] = [];
  const push = (s: string | undefined | null) => {
    if (typeof s === 'string' && s.trim().length > 0) out.push(s);
  };
  push(doc.hero.headlineVi);
  push(doc.hero.menhSummaryVi);
  push(doc.hero.thanSummaryVi);
  for (const t of doc.hero.keyTakeawaysVi) push(t);
  for (const ch of doc.chapters) {
    out.push(...collectChapterProse(ch, { includeBazi: false }));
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

function tokenSet(s: string): Set<string> {
  return new Set(
    normalizeText(s)
      .split(' ')
      .filter((t) => t.length >= 2),
  );
}

function jaccardSimilarity(a: string, b: string): number {
  const sa = tokenSet(a);
  const sb = tokenSet(b);
  if (sa.size === 0 && sb.size === 0) return 1;
  let inter = 0;
  for (const t of sa) if (sb.has(t)) inter++;
  const union = sa.size + sb.size - inter;
  return union === 0 ? 0 : inter / union;
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function stripParentheticals(text: string): string {
  let prev = text;
  let next = prev.replace(/\([^()]*\)/g, ' ');
  while (next !== prev) {
    prev = next;
    next = prev.replace(/\([^()]*\)/g, ' ');
  }
  return next;
}

function countOccurrences(text: string, phrase: string): number {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = text.match(new RegExp(escaped, 'gi'));
  return m ? m.length : 0;
}

function openingWords(text: string, count = 3): string {
  return normalizeText(text).split(' ').slice(0, count).join(' ');
}

describe('Gen-9 Final Masterpiece: Nam Phái (49+/50) + Multi-School (48+/50)', () => {
  const built = new Map<string, { readonly bundle: Record<string, any>; readonly doc: ReadingDocumentV2 }>();

  beforeAll(async () => {
    await ensureServerDataReady();
    for (const spec of CANONICAL_CHARTS) {
      for (const silo of ALL_SILOS) {
        built.set(`${spec.id}:${silo}`, buildChart(spec, silo));
      }
    }
  }, 60_000);

  afterEach(() => {
    resetRateLimitStore();
  });

  const getDoc = (chartId: string, silo: ReadingSiloId): ReadingDocumentV2 => {
    const entry = built.get(`${chartId}:${silo}`);
    if (!entry) throw new Error(`Missing built entry ${chartId}:${silo}`);
    return entry.doc;
  };

  // =========================================================================
  // PART A — NAM PHÁI PROSE (44.3 -> 49.0+ / 50)
  // =========================================================================
  describe('Part A — Nam Phái Literary Mastery (49+/50)', () => {
    it('A1: ZERO double-preposition "tại <Star> tại <Chi>" slot splices across all 5 charts × all 3 schools', () => {
      const doubleTaiRe = new RegExp(
        `tại\\s+[^.,;()\\n]{2,30}\\s+tại\\s+${BRANCH_RE_PART}(?![\\p{L}\\p{N}])`,
        'iu',
      );
      const violations: string[] = [];

      for (const spec of CANONICAL_CHARTS) {
        for (const silo of ALL_SILOS) {
          const prose = collectAllConsumerProse(getDoc(spec.id, silo));
          for (const block of prose) {
            const m = block.match(doubleTaiRe);
            if (m) {
              violations.push(`${spec.id}[${silo}]: "${m[0]}" in "${block.slice(0, 140)}"`);
            }
          }
        }
      }

      expect(violations, `A1 double-preposition "tại <Star> tại <Chi>" splices:\n${violations.join('\n')}`).toEqual([]);
    });

    it('A2: Fixes all 4 localized grammar & redundancy defects (mở ra nét, Chart 1 tag dump, Hình–Riêu–Y em-dash, Ch6 meta callout)', () => {
      const violations: string[] = [];

      for (const spec of CANONICAL_CHARTS) {
        for (const silo of ALL_SILOS) {
          const fullText = collectAllConsumerProse(getDoc(spec.id, silo)).join('\n');

          // 1. ZERO "mở ra nét dù có..." (or "mở ra nét thế sao..." / subordinate conjunction splice)
          const moRaNetMatch = fullText.match(/mở ra nét\s+(?:dù|tuy|nếu|khi|bởi|vì|nhưng|thế sao)(?![\p{L}\p{N}])/iu);
          if (moRaNetMatch) {
            violations.push(`${spec.id}[${silo}] awkward "mở ra nét" splice: "${moRaNetMatch[0]}"`);
          }

          // 2. ZERO meta-internal "đã phân tích nền tĩnh ở chương ..."
          const metaMatch = fullText.match(/đã phân tích nền tĩnh ở chương/i);
          if (metaMatch) {
            violations.push(`${spec.id}[${silo}] meta-internal phrase leaked: "${metaMatch[0]}"`);
          }

          // 3. ZERO redundant em-dash double clause on Thiên Riêu – Thiên Y / Hình – Riêu – Y
          const doubleEmDash = fullText.match(/Thiên Riêu\s*[–-]\s*Thiên Y[^.\n]*[—][^.\n]*Thiên Riêu\s*[–-]\s*Thiên Y/i);
          if (doubleEmDash) {
            violations.push(`${spec.id}[${silo}] redundant em-dash double clause on Hình–Riêu–Y: "${doubleEmDash[0]}"`);
          }
        }
      }

      // 4. Chart 1 Ch1 BaZi comparisonSummaryVi: ZERO duplicate Vô Chính Diệu / Phúc Đức tag dump
      const c1Ch1 = chapterById(getDoc('chart1-2006', 'nam-phai'), 'ban-than');
      const c1Compare = c1Ch1.baziBlock?.comparisonSummaryVi ?? '';
      expect(
        c1Compare,
        `A2 Chart 1 Ch1 still has duplicate Vô Chính Diệu / Phúc Đức tag dump:\n${c1Compare}`,
      ).not.toMatch(/Vô Chính Diệu[^.\n]*Phúc Đức[^.\n]*Vô Chính Diệu/i);
      for (const sent of splitSentences(c1Compare)) {
        expect(
          countOccurrences(sent, 'Vô Chính Diệu'),
          `A2 Chart 1 Ch1 repeats "Vô Chính Diệu" in same sentence: "${sent}"`,
        ).toBeLessThanOrEqual(1);
      }

      // Verify Chart 2 Ch2 Hình – Riêu – Y still preserves accurate tam hợp scope (DQ2 intact) without em-dash duplication
      const c2Ch2 = chapterById(getDoc('chart2-1995', 'nam-phai'), 'nghe');
      const c2Ch2Highlights = (c2Ch2.sections ?? []).flatMap((s) => s.highlightsVi ?? []).join('\n');
      expect(
        c2Ch2Highlights,
        `A2 Chart 2 Ch2 Hình–Riêu–Y should not duplicate clause across em-dash:\n${c2Ch2Highlights}`,
      ).not.toMatch(/tọa thủ\s+Quan Lộc[^.\n]*—[^.\n]*tọa thủ\s+Quan Lộc/i);

      expect(violations, `A2 localized grammar/redundancy defects:\n${violations.join('\n')}`).toEqual([]);
    });

    it('A3: Reconciles Chart 3 BaZi Đinh (Thất Sát) with Dụng Thần Hỏa via Quan–Sát hỗn tạp nuance (never bland "thuộc nhánh kỵ khí")', () => {
      for (const silo of ALL_SILOS) {
        const c3Ch6 = chapterById(getDoc('chart3-1968', silo), 'theo-nam');
        expect(c3Ch6.baziBlock, `chart3[${silo}] Ch6 baziBlock missing`).toBeDefined();
        const baziText = `${c3Ch6.baziBlock!.summaryVi} ${c3Ch6.baziBlock!.comparisonSummaryVi ?? ''} ${c3Ch6.baziBlock!.practicalShiftVi ?? ''}`;

        expect(
          baziText,
          `A3 chart3[${silo}] must NEVER blandly label Đinh (Thất Sát) as "thuộc nhánh kỵ khí":\n${baziText}`,
        ).not.toMatch(/Đinh\s*\(\s*Thất Sát\s*\)\s*thuộc\s+nhánh\s+kỵ\s+khí/i);

        expect(
          baziText,
          `A3 chart3[${silo}] must reconcile Dụng Thần Hỏa / thông quan:\n${baziText}`,
        ).toMatch(/(?:Dụng Thần|thông quan)[^.\n]*Hỏa|Hỏa[^.\n]*(?:Dụng Thần|thông quan)/i);

        expect(
          baziText,
          `A3 chart3[${silo}] must articulate Quan – Sát hỗn tạp nuance between Bính & Đinh:\n${baziText}`,
        ).toMatch(/Quan\s*[–-]\s*Sát\s+hỗn\s+tạp/i);
      }
    });

    it('A4: ZERO of the 5 banned office idioms and smooth repeated "với ... với ..." prepositions', () => {
      const idiomViolations: string[] = [];
      const voiVoiViolations: string[] = [];
      const repeatedVoiRe = /(?<![\p{L}\p{N}])với\s+[^.,;:!?()]{2,32}\s+với(?![\p{L}\p{N}])/iu;

      for (const spec of CANONICAL_CHARTS) {
        for (const silo of ALL_SILOS) {
          const prose = collectAllConsumerProse(getDoc(spec.id, silo));
          for (const block of prose) {
            for (const idiom of BANNED_OFFICE_IDIOMS) {
              const m = block.match(idiom.re);
              if (m) {
                idiomViolations.push(`${spec.id}[${silo}] matched ${idiom.name}: "${m[0]}"`);
              }
            }
            const stripped = stripParentheticals(block);
            const vm = stripped.match(repeatedVoiRe);
            if (vm) {
              voiVoiViolations.push(`${spec.id}[${silo}] repeated "với ... với": "${vm[0]}" in "${block.slice(0, 140)}"`);
            }
          }
        }
      }

      expect(idiomViolations, `A4 banned office idioms:\n${idiomViolations.join('\n')}`).toEqual([]);
      expect(voiVoiViolations, `A4 awkward repeated "với ... với":\n${voiVoiViolations.join('\n')}`).toEqual([]);
    });

    it('A5: Diversifies secondary closing bullets, Ch5 opener, and HERO bullets 1–2 across Charts 1–4 (nam-phai)', () => {
      const exactDocs = EXACT_CHARTS.map((spec) => ({
        spec,
        doc: getDoc(spec.id, 'nam-phai'),
      }));

      // 1. Old 5 repetitive secondary closing-bullet stems must NEVER repeat across >= 2 charts
      const oldClosingStems: ReadonlyArray<{ readonly name: string; readonly re: RegExp }> = [
        { name: 'van-dung-the', re: /^Vận dụng thế\b/i },
        { name: 'dieu-tiet-cuong-nhu', re: /^Điều tiết cương\s*[–-]\s*nhu\b/i },
        { name: 'chu-dong-dieu-tiet-sac-thai', re: /^Chủ động điều tiết sắc thái\b/i },
        { name: 'dat-truc-ket-noi-luu-nien', re: /^Đặt trục\b[^.\n]*kết nối Lưu niên/i },
        { name: 'doi-chieu-song-hanh-nhip-sao', re: /^Đối chiếu song hành nhịp sao\b/i },
      ];
      for (const stem of oldClosingStems) {
        const hits: string[] = [];
        for (const { spec, doc } of exactDocs) {
          for (const ch of doc.chapters) {
            for (const b of ch.guidanceBulletsVi ?? []) {
              if (stem.re.test(b.trim())) {
                hits.push(`${spec.id}:${ch.id} -> "${b}"`);
              }
            }
          }
        }
        expect(
          hits.length,
          `A5 old repetitive closing stem "${stem.name}" still repeated ${hits.length}x across Charts 1–4:\n${hits.join('\n')}`,
        ).toBeLessThanOrEqual(1);
      }

      // 2. Across Charts 1–4, per chapter, no 3-word bullet opening stem may appear on >= 3 of 4 charts
      const stemCloneViolations: string[] = [];
      for (const chId of READING_CHAPTER_IDS) {
        const stemToCharts = new Map<string, Set<string>>();
        for (const { spec, doc } of exactDocs) {
          const ch = chapterById(doc, chId);
          for (const b of ch.guidanceBulletsVi ?? []) {
            const stem = openingWords(b, 3);
            if (!stem) continue;
            const set = stemToCharts.get(stem) ?? new Set<string>();
            set.add(spec.id);
            stemToCharts.set(stem, set);
          }
        }
        for (const [stem, charts] of stemToCharts.entries()) {
          if (charts.size >= 3) {
            stemCloneViolations.push(`chapter=${chId} opening stem "${stem}" shared across ${charts.size}/4 charts (${[...charts].join(', ')})`);
          }
        }
      }
      expect(
        stemCloneViolations,
        `A5 cloned bullet opening stems across Charts 1–4:\n${stemCloneViolations.join('\n')}`,
      ).toEqual([]);

      // 3. Ch5 opener (cultural disclaimer sentence(s) after the first star-position sentence) must be diversified
      const ch5DisclaimerNorms = exactDocs.map(({ spec, doc }) => {
        const lead = chapterById(doc, 'tat-ach').leadParagraphVi;
        const sents = splitSentences(lead);
        const disclaimer = sents.slice(1).join(' ');
        expect(disclaimer.length, `A5 ${spec.id} Ch5 cultural disclaimer missing in leadParagraphVi`).toBeGreaterThan(25);
        return normalizeText(disclaimer);
      });
      expect(
        new Set(ch5DisclaimerNorms).size,
        `A5 Ch5 cultural opener must have >= 3 distinct variations across Charts 1–4 (got ${new Set(ch5DisclaimerNorms).size}):\n${ch5DisclaimerNorms.join('\n')}`,
      ).toBeGreaterThanOrEqual(3);

      // 4. HERO bullets 1 & 2 must be genuinely diversified across Charts 1–4
      const hero1List = exactDocs.map(({ spec, doc }) => ({ id: spec.id, text: doc.hero.keyTakeawaysVi[0] ?? '' }));
      const hero2List = exactDocs.map(({ spec, doc }) => ({ id: spec.id, text: doc.hero.keyTakeawaysVi[1] ?? '' }));

      // Old verbatim cloned tails must not repeat across >= 2 charts
      const oldHero1TailCount = hero1List.filter((h) =>
        /định hình phong cách lập thân riêng biệt qua từng giai đoạn/i.test(h.text),
      ).length;
      expect(
        oldHero1TailCount,
        `A5 HERO bullet 1 still clones old tail ${oldHero1TailCount}x across Charts 1–4`,
      ).toBeLessThanOrEqual(1);

      const oldHero2MidCount = hero2List.filter((h) =>
        /cần phân tầng rạch ròi giữa tích sản lõi và dòng tiền xoay vòng/i.test(h.text),
      ).length;
      expect(
        oldHero2MidCount,
        `A5 HERO bullet 2 still clones old template ${oldHero2MidCount}x across Charts 1–4`,
      ).toBeLessThanOrEqual(1);

      // Pairwise diversity: at least 4 of 6 pairs for HERO 1 and HERO 2 must have token Jaccard < 0.65
      const countDistinctPairs = (items: ReadonlyArray<{ id: string; text: string }>) => {
        let distinctPairs = 0;
        const sims: string[] = [];
        for (let i = 0; i < items.length; i++) {
          for (let j = i + 1; j < items.length; j++) {
            const sim = jaccardSimilarity(items[i]!.text, items[j]!.text);
            sims.push(`${items[i]!.id} vs ${items[j]!.id}: ${(sim * 100).toFixed(0)}%`);
            if (sim < 0.65) distinctPairs++;
          }
        }
        return { distinctPairs, sims };
      };

      const h1Pairs = countDistinctPairs(hero1List);
      expect(
        h1Pairs.distinctPairs,
        `A5 HERO bullet 1 lacks structural diversity across Charts 1–4 (${h1Pairs.sims.join('; ')}):\n${hero1List.map((h) => `${h.id}: ${h.text}`).join('\n')}`,
      ).toBeGreaterThanOrEqual(4);

      const h2Pairs = countDistinctPairs(hero2List);
      expect(
        h2Pairs.distinctPairs,
        `A5 HERO bullet 2 lacks structural diversity across Charts 1–4 (${h2Pairs.sims.join('; ')}):\n${hero2List.map((h) => `${h.id}: ${h.text}`).join('\n')}`,
      ).toBeGreaterThanOrEqual(4);
    });
  });

  // =========================================================================
  // PART B — MULTI-SCHOOL (TOÀN THƯ & BẮC PHÁI PHI TINH: 35.0 -> 48.0+ / 50)
  // =========================================================================
  describe('Part B — Multi-School Authenticity & Anti-Clone (48+/50)', () => {
    it('B1: ZERO Ch4 -> Ch6 practicalImplicationVi clones across nam-phai, toan-thu, and bac-phai-phi-tinh', () => {
      for (const spec of MULTISCHOOL_CHARTS) {
        for (const silo of ALL_SILOS) {
          const doc = getDoc(spec.id, silo);
          const ch4Imp = chapterById(doc, 'tinh-cam').practicalImplicationVi ?? '';
          const ch6Imp = chapterById(doc, 'theo-nam').practicalImplicationVi ?? '';

          expect(ch6Imp.trim().length, `B1 ${spec.id}[${silo}] Ch6 practicalImplicationVi must be non-empty`).toBeGreaterThanOrEqual(35);
          expect(
            normalizeText(ch6Imp),
            `B1 ${spec.id}[${silo}] Ch6 practicalImplicationVi verbatim cloned from Ch4:\n"${ch6Imp}"`,
          ).not.toBe(normalizeText(ch4Imp));

          const sim = jaccardSimilarity(ch4Imp, ch6Imp);
          expect(
            sim,
            `B1 ${spec.id}[${silo}] Ch6 practicalImplicationVi too similar (${(sim * 100).toFixed(0)}%) to Ch4:\nCh4: ${ch4Imp}\nCh6: ${ch6Imp}`,
          ).toBeLessThan(0.5);
        }

        // Chart-level distinctness between toan-thu and bac-phai-phi-tinh Ch6 practicalImplicationVi
        const ttCh6Imp = chapterById(getDoc(spec.id, 'toan-thu'), 'theo-nam').practicalImplicationVi ?? '';
        const bpCh6Imp = chapterById(getDoc(spec.id, 'bac-phai-phi-tinh'), 'theo-nam').practicalImplicationVi ?? '';
        expect(
          normalizeText(ttCh6Imp),
          `B1 ${spec.id} Ch6 practicalImplicationVi must differ between toan-thu and bac-phai-phi-tinh`,
        ).not.toBe(normalizeText(bpCh6Imp));
      }

      // Chart 2 specific annual/Đại-Vận grounding check
      const c2TtCh6Imp = chapterById(getDoc('chart2-1995', 'toan-thu'), 'theo-nam').practicalImplicationVi ?? '';
      const c2BpCh6Imp = chapterById(getDoc('chart2-1995', 'bac-phai-phi-tinh'), 'theo-nam').practicalImplicationVi ?? '';
      expect(c2TtCh6Imp, 'B1 Chart 2 toan-thu Ch6 implication must anchor annual/Đại Hạn/Đại Vận timing').toMatch(
        /2026|Đại\s+[Hh]ạn|Đại\s+[Vv]ận|Lưu\s+[Nn]iên|chu kỳ|năm/i,
      );
      expect(c2BpCh6Imp, 'B1 Chart 2 bac-phai Ch6 implication must anchor Đại Vận / Lưu Niên / Phi Hóa').toMatch(
        /2026|Đại\s+[Vv]ận|Lưu\s+[Nn]iên|Phi|Tứ Hóa|Tự Hóa/i,
      );
    });

    it('B2: ZERO Ch4 -> Ch6 Phu Thê static paragraph paste in toan-thu and bac-phai-phi-tinh; Ch6 frames dynamic activation', () => {
      // Explicit Chart 2 checks from Judge #2
      const c2TtCh6 = collectChapterProse(chapterById(getDoc('chart2-1995', 'toan-thu'), 'theo-nam'), {
        includeBazi: false,
      }).join('\n');
      expect(
        c2TtCh6,
        `B2 Chart 2 toan-thu Ch6 still pastes Ch4 static Phu Thê sentence:\n${c2TtCh6}`,
      ).not.toMatch(/Thiên Đồng tại Phu Thê chủ đời sống vợ chồng/i);

      const c2BpCh6 = collectChapterProse(chapterById(getDoc('chart2-1995', 'bac-phai-phi-tinh'), 'theo-nam'), {
        includeBazi: false,
      }).join('\n');
      expect(
        c2BpCh6,
        `B2 Chart 2 bac-phai Ch6 still pastes Ch4 static Phu Thê Phi-Hóa sentence:\n${c2BpCh6}`,
      ).not.toMatch(/Cung Phu Thê phi Hóa Lộc nhập cung Mệnh/i);
      expect(
        c2BpCh6,
        `B2 Chart 2 bac-phai Ch6 still pastes Ch4 static Quan Lộc->Phu Thê sentence:\n${c2BpCh6}`,
      ).not.toMatch(/Cung Quan Lộc phi Hóa Kỵ xung chiếu cung Phu Thê/i);
      expect(
        c2BpCh6,
        `B2 Chart 2 bac-phai Ch6 must frame dynamic Đại Vận / Lưu Niên Phi Hóa activation:\n${c2BpCh6}`,
      ).toMatch(/Tứ Hóa Đại Vận|Tứ Hóa Lưu Niên|Đại Vận.*(?:Hóa Lộc|Hóa Kỵ|phi Hóa)/i);

      // General anti-clone check across Charts 1, 2, 4 in both toan-thu and bac-phai-phi-tinh
      const clones: string[] = [];
      for (const spec of MULTISCHOOL_CHARTS) {
        for (const silo of ['toan-thu', 'bac-phai-phi-tinh'] as const) {
          const doc = getDoc(spec.id, silo);
          const ch4 = chapterById(doc, 'tinh-cam');
          const ch6 = chapterById(doc, 'theo-nam');

          const ch4StaticSents = splitSentences(
            [ch4.leadParagraphVi, ...(ch4.sections ?? []).slice(0, 2).map((s) => s.bodyVi)].join('\n'),
          ).filter((s) => s.length >= 45 && !/(?:2026|Đại\s+[Vv]ận|Đại\s+[Hh]ạn|Lưu\s+[Nn]iên)/i.test(s));

          const ch6BodyNorm = normalizeText(
            [ch6.leadParagraphVi, ...(ch6.sections ?? []).map((s) => s.bodyVi)].join('\n'),
          );

          for (const sent of ch4StaticSents) {
            const norm = normalizeText(sent);
            if (norm.length >= 40 && ch6BodyNorm.includes(norm)) {
              clones.push(`${spec.id}[${silo}] Ch4 static sentence pasted in Ch6: "${sent}"`);
            }
          }
        }
      }
      expect(clones, `B2 Ch4 -> Ch6 static body clones:\n${clones.join('\n')}`).toEqual([]);
    });

    it('B3: ZERO intra-chapter duplicate Tự Hóa (or verbatim repeated) sentences in bac-phai-phi-tinh Ch2, Ch3, and all chapters', () => {
      const duplicates: string[] = [];

      for (const spec of MULTISCHOOL_CHARTS) {
        const doc = getDoc(spec.id, 'bac-phai-phi-tinh');
        for (const ch of doc.chapters) {
          const blocks = [
            ch.leadParagraphVi,
            ...(ch.sections ?? []).map((s) => s.bodyVi),
            ch.practicalImplicationVi ?? '',
          ];
          const sents = blocks.flatMap((b) => splitSentences(b)).filter((s) => s.length >= 30);

          for (let i = 0; i < sents.length; i++) {
            for (let j = i + 1; j < sents.length; j++) {
              const normA = normalizeText(sents[i]!);
              const normB = normalizeText(sents[j]!);
              if (normA === normB) {
                duplicates.push(`${spec.id}:${ch.id} exact duplicate sentence: "${sents[i]}"`);
              } else if (
                /(?:Ly Tâm|Hướng Tâm)\s+Tự Hóa/i.test(sents[i]!) &&
                /(?:Ly Tâm|Hướng Tâm)\s+Tự Hóa/i.test(sents[j]!) &&
                jaccardSimilarity(sents[i]!, sents[j]!) >= 0.7
              ) {
                duplicates.push(
                  `${spec.id}:${ch.id} near-duplicate Tự Hóa sentences:\n  A: "${sents[i]}"\n  B: "${sents[j]}"`,
                );
              }
            }
          }
        }
      }

      // Specific Chart 2 checks for Judge #2 L42/L45 (Ch2) and L67/L73 (Ch3)
      const c2Bp = getDoc('chart2-1995', 'bac-phai-phi-tinh');
      const ch2Prose = [
        chapterById(c2Bp, 'nghe').leadParagraphVi,
        ...(chapterById(c2Bp, 'nghe').sections ?? []).map((s) => s.bodyVi),
      ].join('\n');
      expect(
        countOccurrences(ch2Prose, 'năng lượng dễ chuyển pha nhanh'),
        `B3 Chart 2 bac-phai Ch2 repeats Văn Xương Tự Hóa clause:\n${ch2Prose}`,
      ).toBeLessThanOrEqual(1);

      const ch3Prose = [
        chapterById(c2Bp, 'tai-dien').leadParagraphVi,
        ...(chapterById(c2Bp, 'tai-dien').sections ?? []).map((s) => s.bodyVi),
      ].join('\n');
      expect(
        countOccurrences(ch3Prose, 'tạo xu hướng thu nạp và tập trung biến động'),
        `B3 Chart 2 bac-phai Ch3 repeats Văn Khúc Tự Hóa clause:\n${ch3Prose}`,
      ).toBeLessThanOrEqual(1);

      expect(duplicates, `B3 intra-chapter duplicate sentences in bac-phai-phi-tinh:\n${duplicates.join('\n')}`).toEqual([]);
    });

    it('B4: Varies toan-thu Ch1–Ch3 BaZi alignment comparisonSummaryVi across domains (bản mệnh, quan lộc, tài–điền)', () => {
      const c2Tt = getDoc('chart2-1995', 'toan-thu');
      const ch1Summary = chapterById(c2Tt, 'ban-than').baziBlock?.comparisonSummaryVi ?? '';
      const ch2Summary = chapterById(c2Tt, 'nghe').baziBlock?.comparisonSummaryVi ?? '';
      const ch3Summary = chapterById(c2Tt, 'tai-dien').baziBlock?.comparisonSummaryVi ?? '';

      expect(ch1Summary.length, 'B4 toan-thu Ch1 comparisonSummaryVi non-empty').toBeGreaterThan(20);
      expect(ch2Summary.length, 'B4 toan-thu Ch2 comparisonSummaryVi non-empty').toBeGreaterThan(20);
      expect(ch3Summary.length, 'B4 toan-thu Ch3 comparisonSummaryVi non-empty').toBeGreaterThan(20);

      const uniqueCount = new Set([ch1Summary, ch2Summary, ch3Summary].map(normalizeText)).size;
      expect(
        uniqueCount,
        `B4 toan-thu Ch1–Ch3 comparisonSummaryVi must all be distinct (got ${uniqueCount}/3):\nCh1: ${ch1Summary}\nCh2: ${ch2Summary}\nCh3: ${ch3Summary}`,
      ).toBe(3);

      expect(ch1Summary, `B4 Ch1 summary should reference bản mệnh / cốt cách:\n${ch1Summary}`).toMatch(
        /bản mệnh|Mệnh|cốt cách|nội lực/i,
      );
      expect(ch2Summary, `B4 Ch2 summary should reference quan lộc / nghề / sự nghiệp:\n${ch2Summary}`).toMatch(
        /Quan Lộc|nghề|sự nghiệp|công danh/i,
      );
      expect(ch3Summary, `B4 Ch3 summary should reference tài / điền / tích lũy:\n${ch3Summary}`).toMatch(
        /Tài|Điền|tích lũy|dòng tiền|tài sản/i,
      );
    });

    it('B5: Restores cultural-only practicalImplicationVi on bac-phai-phi-tinh Ch5 with 0 medical terms', () => {
      for (const spec of MULTISCHOOL_CHARTS) {
        const ch5 = chapterById(getDoc(spec.id, 'bac-phai-phi-tinh'), 'tat-ach');
        expect(ch5.hasTuViRules, `B5 ${spec.id} bac-phai Ch5 hasTuViRules`).toBe(false);
        expect(ch5.provenance.rules, `B5 ${spec.id} bac-phai Ch5 provenance.rules`).toEqual([]);
        expect(
          (ch5.practicalImplicationVi ?? '').trim().length,
          `B5 ${spec.id} bac-phai Ch5 practicalImplicationVi must be restored and substantive`,
        ).toBeGreaterThanOrEqual(40);

        const ch5All = collectChapterProse(ch5).join('\n');
        const med = ch5All.match(MEDICAL_ORGAN_FORBIDDEN_RE);
        expect(med, `B5 ${spec.id} bac-phai Ch5 leaked medical term "${med?.[0]}"`).toBeNull();
      }
    });

    it('B6: Fixes bac-phai Hướng Tâm direction, eliminates ALL brightness-tier bleed, and reconciles Văn Xương on Phu Thê', () => {
      const directionViolations: string[] = [];
      const brightnessViolations: string[] = [];

      for (const spec of CANONICAL_CHARTS) {
        const doc = getDoc(spec.id, 'bac-phai-phi-tinh');
        const fullText = collectAllConsumerProse(doc).join('\n');
        const tuviProse = collectTuViOnlyProse(doc).join('\n');

        // 1. ZERO "phi hóa nhập đối cung" on Hướng Tâm Tự Hóa
        if (/phi\s+hóa\s+nhập\s+đối\s+cung/i.test(fullText)) {
          const m = fullText.match(/[^.\n]*phi\s+hóa\s+nhập\s+đối\s+cung[^.\n]*/i);
          directionViolations.push(`${spec.id}: "${m?.[0]?.trim()}"`);
        }

        // 2. ZERO brightness-tier bleed in Bắc Phái TuVi prose
        for (const pat of BAC_PHAI_BRIGHTNESS_BLEED_PATTERNS) {
          const m = tuviProse.match(pat.re);
          if (m) {
            brightnessViolations.push(`${spec.id} leaked ${pat.name}: "${m[0]}"`);
          }
        }
      }

      expect(directionViolations, `B6 Hướng Tâm wrong direction:\n${directionViolations.join('\n')}`).toEqual([]);
      expect(brightnessViolations, `B6 Bắc Phái brightness bleed:\n${brightnessViolations.join('\n')}`).toEqual([]);

      // Chart 2 specific Hướng Tâm exact formula: "từ đối cung Thiên Di ... phi Hóa Khoa nhập ... Mệnh"
      const c2BpCh1 = collectChapterProse(chapterById(getDoc('chart2-1995', 'bac-phai-phi-tinh'), 'ban-than'), {
        includeBazi: false,
      }).join('\n');
      expect(
        c2BpCh1,
        `B6 Chart 2 bac-phai Ch1 must express Hướng Tâm as "từ đối cung Thiên Di ... phi Hóa Khoa nhập ... Mệnh":\n${c2BpCh1}`,
      ).toMatch(/từ đối cung\s+Thiên Di[^.\n]{0,35}phi\s+Hóa\s+Khoa\s+nhập\s+(?:cung\s+)?Mệnh/i);

      // Chart 2 specific Văn Xương reconciliation on Phu Thê (Ch4)
      const c2BpCh4 = collectChapterProse(chapterById(getDoc('chart2-1995', 'bac-phai-phi-tinh'), 'tinh-cam'), {
        includeBazi: false,
      }).join('\n');
      expect(
        c2BpCh4,
        `B6 Chart 2 bac-phai Ch4 must NOT praise Văn Xương as unmitigated pure trợ lực:\n${c2BpCh4}`,
      ).not.toMatch(/nghiêng hẳn về chiều trợ lực nhờ Văn Xương/i);
      if (/Văn Xương/i.test(c2BpCh4)) {
        expect(
          c2BpCh4,
          `B6 Chart 2 bac-phai Ch4 mentions Văn Xương without reconciling Ly Tâm Tự Hóa Kỵ tension:\n${c2BpCh4}`,
        ).toMatch(/Văn Xương[^.\n]*(?:Tự Hóa Kỵ|Hóa Kỵ|xung chiếu|Quan Lộc|hai chiều|lời ăn tiếng nói)/i);
      }
    });

    it('B7: Decouples bac-phai guidanceBulletsVi (< 40% shared with toan-thu), restores BaZi verdicts, and uses "Đại Vận" in Ch6', () => {
      const bacPhaiTermRe =
        /Lai Nhân Cung|Lục Nội|Lục Ngoại|Tự Hóa|Ly Tâm|Hướng Tâm|Phi Tứ Hóa|Phi Cung|phi Hóa|Thể\s*[–-]\s*Dụng|Đại Vận/i;

      for (const spec of MULTISCHOOL_CHARTS) {
        const ttDoc = getDoc(spec.id, 'toan-thu');
        const bpDoc = getDoc(spec.id, 'bac-phai-phi-tinh');

        const ttBullets = ttDoc.chapters.flatMap((c) => c.guidanceBulletsVi ?? []);
        const bpBullets = bpDoc.chapters.flatMap((c) => c.guidanceBulletsVi ?? []);
        expect(bpBullets.length, `B7 ${spec.id} bac-phai should have guidanceBulletsVi`).toBeGreaterThanOrEqual(12);

        const ttNormSet = new Set(ttBullets.map(normalizeText));
        let exactShared = 0;
        let nearShared = 0;
        for (const b of bpBullets) {
          const nb = normalizeText(b);
          if (ttNormSet.has(nb)) {
            exactShared++;
            nearShared++;
          } else if (ttBullets.some((tb) => jaccardSimilarity(b, tb) >= 0.7)) {
            nearShared++;
          }
        }

        const exactRatio = exactShared / bpBullets.length;
        const nearRatio = nearShared / bpBullets.length;
        expect(
          exactRatio,
          `B7 ${spec.id} exact shared bullets between toan-thu & bac-phai = ${exactShared}/${bpBullets.length} (${(exactRatio * 100).toFixed(1)}%) >= 40%`,
        ).toBeLessThan(0.4);
        expect(
          nearRatio,
          `B7 ${spec.id} near-shared (Jaccard>=0.70) bullets between toan-thu & bac-phai = ${nearShared}/${bpBullets.length} (${(nearRatio * 100).toFixed(1)}%) >= 40%`,
        ).toBeLessThan(0.4);

        // Authentic Bắc Phái terminology present in Ch1–Ch4 & Ch6 bullets
        const bpCoreChapters = ['ban-than', 'nghe', 'tai-dien', 'tinh-cam', 'theo-nam'];
        const chaptersWithBpTerms = bpCoreChapters.filter((cid) =>
          (chapterById(bpDoc, cid).guidanceBulletsVi ?? []).some((b) => bacPhaiTermRe.test(b)),
        );
        expect(
          chaptersWithBpTerms.length,
          `B7 ${spec.id} bac-phai guidanceBulletsVi must carry authentic Bắc Phái terminology in >= 4/5 core chapters (got ${chaptersWithBpTerms.length}: ${chaptersWithBpTerms.join(', ')})`,
        ).toBeGreaterThanOrEqual(4);

        // Ch6 uses "Đại Vận" and ZERO "Đại Hạn"
        const bpCh6 = chapterById(bpDoc, 'theo-nam');
        const bpCh6Text = collectChapterProse(bpCh6, { includeBazi: true }).join('\n');
        expect(
          bpCh6Text,
          `B7 ${spec.id} bac-phai Ch6 still leaks "Đại Hạn":\n${bpCh6Text.match(/[^.\n]*Đại\s+[Hh]ạn[^.\n]*/u)?.[0]}`,
        ).not.toMatch(/Đại\s+[Hh]ạn/u);
        expect(bpCh6Text, `B7 ${spec.id} bac-phai Ch6 must use "Đại Vận"`).toMatch(/Đại\s+[Vv]ận/u);
      }

      // Chart 2 specific BaZi alignment verdict restoration in bac-phai Ch2, Ch3, and Ch6 (Khác hướng!)
      const c2Bp = getDoc('chart2-1995', 'bac-phai-phi-tinh');
      const ch2Verdict = chapterById(c2Bp, 'nghe').baziBlock?.verdictLabelVi ?? '';
      const ch3Verdict = chapterById(c2Bp, 'tai-dien').baziBlock?.verdictLabelVi ?? '';
      const ch6Block = chapterById(c2Bp, 'theo-nam').baziBlock;
      const ch6Verdict = ch6Block?.verdictLabelVi ?? '';

      expect(ch2Verdict, `B7 Chart 2 bac-phai Ch2 verdict must be explicit Cùng hướng/Khác hướng (got "${ch2Verdict}")`).toMatch(
        /Cùng hướng|Khác hướng/i,
      );
      expect(ch3Verdict, `B7 Chart 2 bac-phai Ch3 verdict must be explicit Cùng hướng/Khác hướng (got "${ch3Verdict}")`).toMatch(
        /Cùng hướng|Khác hướng/i,
      );
      expect(ch6Block?.verdict, 'B7 Chart 2 bac-phai Ch6 verdict must be khac_huong').toBe('khac_huong');
      expect(ch6Verdict, `B7 Chart 2 bac-phai Ch6 verdict must be explicit Khác hướng (got "${ch6Verdict}")`).toMatch(
        /Khác hướng/i,
      );
    });

    it('B8: Syntax micro-fixes — VCD mượn chiếu clarity, unified Thái Dương Bất đắc địa, and zero double "và ... và"', () => {
      const bareVcdChieuRe = new RegExp(
        `Vô Chính Diệu\\s+chiếu\\s+[^()\\n]{3,35}\\s+tại\\s+${BRANCH_RE_PART}(?![\\p{L}\\p{N}])`,
        'iu',
      );
      const vcdViolations: string[] = [];

      for (const spec of CANONICAL_CHARTS) {
        for (const silo of ALL_SILOS) {
          const fullText = collectAllConsumerProse(getDoc(spec.id, silo)).join('\n');
          if (/chiếu\s+Cự Môn\s*[–-]\s*Thiên Cơ\s+tại\s+Dậu/i.test(fullText)) {
            vcdViolations.push(`${spec.id}[${silo}] bare "chiếu Cự Môn – Thiên Cơ tại Dậu"`);
          }
          const bm = fullText.match(bareVcdChieuRe);
          if (bm) {
            vcdViolations.push(`${spec.id}[${silo}] ambiguous VCD chiếu phrasing: "${bm[0]}"`);
          }
        }
      }
      expect(vcdViolations, `B8 VCD borrowed-star phrasing issues:\n${vcdViolations.join('\n')}`).toEqual([]);

      // Unified Thái Dương Bất đắc địa on Chart 2 toan-thu Ch1 (no Thái Dương Hãm contradiction)
      const c2TtCh1 = collectChapterProse(chapterById(getDoc('chart2-1995', 'toan-thu'), 'ban-than'), {
        includeBazi: false,
      }).join('\n');
      expect(
        c2TtCh1,
        `B8 Chart 2 toan-thu Ch1 contradicts Bất đắc địa with "Thái Dương Hãm":\n${c2TtCh1}`,
      ).not.toMatch(/Thái Dương\s+Hãm/i);
      expect(c2TtCh1, 'B8 Chart 2 toan-thu Ch1 should use Thái Dương Bất đắc địa').toMatch(
        /Thái Dương[^.\n]{0,12}Bất đắc địa/i,
      );

      // Zero double "và ... và" glitch on Chart 2 toan-thu Ch3 practicalImplicationVi
      const c2TtCh3Imp = chapterById(getDoc('chart2-1995', 'toan-thu'), 'tai-dien').practicalImplicationVi ?? '';
      expect(
        c2TtCh3Imp,
        `B8 Chart 2 toan-thu Ch3 practicalImplicationVi still has double "và":\n${c2TtCh3Imp}`,
      ).not.toMatch(/\bvà\b[^.;!?]{1,75}\bvà\b/i);
    });
  });

  // =========================================================================
  // PART C — HARD INVARIANTS (DQ1–DQ5 & <= 245,000 B ACROSS ALL 3 SCHOOLS)
  // =========================================================================
  describe('Part C — Hard Invariants (DQ1–DQ5, Chart 5 date_only, Wire Bundle <= 245,000 B)', () => {
    it('C1: Preserves DQ1 (Phá Toái §8.29), DQ2 (tam hợp scope), DQ3 (cultural-only Ch5), DQ4 (0 leaks), and Chart 5 date_only across all 3 schools', () => {
      // DQ1: Chart 2 nam-phai Quan Lộc never fires Phá Toái
      const c2NpCh2 = collectChapterProse(chapterById(getDoc('chart2-1995', 'nam-phai'), 'nghe')).join('\n');
      expect(c2NpCh2, 'DQ1 Phá Toái regression').not.toMatch(/Phá Toái/i);

      // DQ2: Chart 2 nam-phai Hình–Riêu–Y never tagged (tọa thủ, Quan Lộc)
      expect(c2NpCh2, 'DQ2 Hình–Riêu–Y scope regression').not.toMatch(/Hình\s*[–-]\s*Riêu\s*[–-]\s*Y\s*\(\s*tọa thủ\s*,\s*Quan Lộc\s*\)/i);

      // DQ3 & DQ4 across ALL 5 charts × ALL 3 schools
      const leaks: string[] = [];
      for (const spec of CANONICAL_CHARTS) {
        for (const silo of ALL_SILOS) {
          const doc = getDoc(spec.id, silo);
          expect(doc.schemaVersion).toBe(READING_DOCUMENT_SCHEMA_VERSION);
          expect(findForbiddenPiiKeys(doc), `${spec.id}[${silo}] zero PII`).toEqual([]);

          if (spec.hourCertaintyMode === 'UNKNOWN') {
            expect(doc.mode, `${spec.id}[${silo}] date_only`).toBe('date_only');
            expect(doc.chapters, `${spec.id}[${silo}] 0 chapters`).toEqual([]);
            expect(Object.keys(doc.palaceDetailsByBranch), `${spec.id}[${silo}] 0 palaces`).toHaveLength(0);
            expect(doc.dateReading?.pillars.map((p) => p.roleVi)).toEqual(['Năm', 'Tháng', 'Ngày']);
          } else {
            const ch5 = chapterById(doc, 'tat-ach');
            expect(ch5.hasTuViRules, `DQ3 ${spec.id}[${silo}] Ch5 hasTuViRules`).toBe(false);
            expect(ch5.provenance.rules, `DQ3 ${spec.id}[${silo}] Ch5 provenance.rules`).toEqual([]);
            const ch5Text = collectChapterProse(ch5).join('\n');
            const med = ch5Text.match(MEDICAL_ORGAN_FORBIDDEN_RE);
            if (med) leaks.push(`DQ3 ${spec.id}[${silo}] Ch5 medical term: "${med[0]}"`);
          }

          const allProse = collectAllConsumerProse(doc).join('\n');
          for (const pat of HARD_LEAK_PATTERNS) {
            const m = allProse.match(pat.re);
            if (m) leaks.push(`DQ4 ${spec.id}[${silo}] leaked ${pat.name}: "${m[0]}"`);
          }

          // Guard against duplicate "<Palace> (<SamePalace>)"
          const dupPalace = allProse.match(new RegExp(`(${PALACE_RE_PART})\\s*\\(\\s*\\1\\s*\\)`, 'i'));
          if (dupPalace) leaks.push(`DQ4 ${spec.id}[${silo}] duplicate palace paren: "${dupPalace[0]}"`);
        }
      }

      expect(leaks, `C1 DQ3/DQ4 hard invariant failures:\n${leaks.join('\n')}`).toEqual([]);
    });

    it('C2: Keeps default /api/chart/bundle wire JSON <= 245,000 B across ALL 3 schools with zero PII leaks', async () => {
      const failures: string[] = [];

      // Nam Phái: all 5 canonical charts <= 245,000 B
      for (const spec of CANONICAL_CHARTS) {
        const { bytes, doc } = await fetchWireBundle(spec, 'nam-phai');
        expect(findForbiddenPiiKeys(doc), `nam-phai:${spec.id} PII`).toEqual([]);
        if (bytes > DEFAULT_WIRE_BUDGET_BYTES) {
          failures.push(`nam-phai:${spec.id} = ${bytes} B > ${DEFAULT_WIRE_BUDGET_BYTES} B`);
        }
      }

      // Toàn Thư & Bắc Phái Phi Tinh: Charts 1, 2, 4 <= 245,000 B
      for (const silo of ['toan-thu', 'bac-phai-phi-tinh'] as const) {
        for (const spec of MULTISCHOOL_CHARTS) {
          const { bytes, doc } = await fetchWireBundle(spec, silo);
          expect(findForbiddenPiiKeys(doc), `${silo}:${spec.id} PII`).toEqual([]);
          if (bytes > DEFAULT_WIRE_BUDGET_BYTES) {
            failures.push(`${silo}:${spec.id} = ${bytes} B > ${DEFAULT_WIRE_BUDGET_BYTES} B`);
          }
        }
      }

      expect(failures, `C2 Wire payload budget (> ${DEFAULT_WIRE_BUDGET_BYTES} B):\n${failures.join('\n')}`).toEqual([]);
    }, 60_000);
  });
});
