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
const BAC_PHAI_WIRE_BUDGET_BYTES = 250_000;

const PALACE_NAMES_RE_PART =
  '(?:Mệnh|Phụ Mẫu|Phúc Đức|Điền Trạch|Quan Lộc|Nô Bộc|Thiên Di|Tật Ách|Tài Bạch|Tử Tức|Phu Thê|Huynh Đệ)';
const BRANCH_NAMES_RE_PART =
  '(?:Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)';

const EIGHTEEN_CORE_STARS: readonly string[] = [
  'Tử Vi', 'Thiên Cơ', 'Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Liêm Trinh',
  'Thiên Phủ', 'Thái Âm', 'Tham Lang', 'Cự Môn', 'Thiên Tướng', 'Thiên Lương',
  'Thất Sát', 'Phá Quân', 'Tả Phù', 'Hữu Bật', 'Văn Xương', 'Văn Khúc',
];

const BANNED_VERBATIM_ADVICE_CLONES: readonly string[] = [
  'Rà soát lại danh sách đầu việc cốt lõi mỗi tháng, mạnh dạn lược bỏ việc phụ gây phân tán nguồn lực.',
  'Chừa sẵn khoảng thời gian dự phòng cho các mốc chuyển nhịp giữa năm 2026 để giữ thế chủ động.',
  'Ưu tiên hoàn tất dứt điểm hai đầu việc trọng tâm thay vì mở rộng quá nhiều nhánh cùng lúc trong năm 2026.',
  'Giữ tách bạch lớp tài sản phòng vệ với dòng vốn luân chuyển, kiểm tra thanh khoản trước mọi cam kết lớn.',
];

const PMO_JARGON_PATTERNS: ReadonlyArray<{ readonly name: string; readonly re: RegExp }> = [
  { name: 'dau-moi-ban-giao', re: /đầu mối bàn giao/i },
  { name: 'tieu-chi-nghiem-thu', re: /tiêu chí nghiệm thu/i },
  { name: 'do-tien-do-san-pham', re: /đo tiến độ bằng sản phẩm thực tế/i },
  { name: 'khoa-tran-giai-ngan', re: /khóa trần giải ngân/i },
  { name: 'ty-le-tiet-kiem-quy', re: /tỷ lệ tiết kiệm theo quý/i },
  { name: 'kpi', re: /\bKPI\b/i },
  { name: 'checklist', re: /\bchecklist\b/i },
  { name: 'roadmap', re: /\broadmap\b/i },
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
];

const STAR_ABBREV_TO_CANONICAL: Readonly<Record<string, readonly string[]>> = {
  'hình': ['Thiên Hình'],
  'riêu': ['Thiên Riêu'],
  'y': ['Thiên Y'],
  'không': ['Địa Không', 'Thiên Không'],
  'kiếp': ['Địa Kiếp'],
  'kình': ['Kình Dương'],
  'đà': ['Đà La'],
  'hỏa': ['Hỏa Tinh'],
  'linh': ['Linh Tinh'],
  'xương': ['Văn Xương'],
  'khúc': ['Văn Khúc'],
  'khôi': ['Thiên Khôi'],
  'việt': ['Thiên Việt'],
  'tả': ['Tả Phù'],
  'hữu': ['Hữu Bật'],
  'lộc': ['Lộc Tồn', 'Hóa Lộc'],
  'mã': ['Thiên Mã'],
  'tử': ['Tử Vi'],
  'phủ': ['Thiên Phủ'],
  'vũ': ['Vũ Khúc'],
  'tướng': ['Thiên Tướng'],
  'liêm': ['Liêm Trinh'],
  'sát': ['Thất Sát'],
  'phá': ['Phá Quân'],
  'tham': ['Tham Lang'],
  'cơ': ['Thiên Cơ'],
  'nguyệt': ['Thái Âm'],
  'nhật': ['Thái Dương'],
  'đồng': ['Thiên Đồng'],
  'lương': ['Thiên Lương'],
  'cự': ['Cự Môn'],
  'khoa': ['Hóa Khoa'],
  'quyền': ['Hóa Quyền'],
  'kỵ': ['Hóa Kỵ'],
  'cô': ['Cô Thần'],
  'quả': ['Quả Tú'],
  'quang': ['Ân Quang'],
  'quý': ['Thiên Quý'],
  'long': ['Long Trì'],
  'phượng': ['Phượng Các'],
  'khốc': ['Thiên Khốc'],
  'hư': ['Thiên Hư'],
  'đào': ['Đào Hoa'],
  'hồng': ['Hồng Loan'],
  'hỷ': ['Thiên Hỷ'],
};

function makeBirthInput(spec: CanonicalChartSpec, activeSilo: ReadingSiloId) {
  const hourCertaintyMode = spec.hourCertaintyMode ?? 'EXACT_TIME';
  return {
    id: `gen8-${activeSilo}-${spec.id}`,
    fullName: `Kiểm Thử Gen8 ${spec.id}`,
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
  activeSilo: ReadingSiloId = 'nam-phai',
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
    name: `Kiểm Thử Gen8 ${spec.id}`,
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

function countOccurrences(text: string, phrase: string): number {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = text.match(new RegExp(escaped, 'gi'));
  return m ? m.length : 0;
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

function getSeatedStarNames(bundle: Record<string, any>, palaceName: string): Set<string> {
  const palaces = (bundle.activeSheet?.palacesByBranch ?? []) as Array<{
    palaceName: string;
    majorStars: Array<{ name: string; sihuaTransform?: string | null }>;
    minorStars: Array<{ name: string; sihuaTransform?: string | null }>;
  }>;
  const palace = palaces.find((p) => p.palaceName === palaceName);
  const names = new Set<string>();
  if (!palace) return names;
  for (const s of [...(palace.majorStars ?? []), ...(palace.minorStars ?? [])]) {
    names.add(s.name.toLowerCase());
    if (s.sihuaTransform) names.add(s.sihuaTransform.toLowerCase());
  }
  return names;
}

function resolveCandidateStarNames(token: string): string[] | null {
  const trimmed = token.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (STAR_ABBREV_TO_CANONICAL[lower]) {
    return [...STAR_ABBREV_TO_CANONICAL[lower]!];
  }
  // Ignore non-star meta labels like "Âm Dương thuận–nghịch", "Ngũ hành Mệnh–Chính diệu", "Tứ thế cung Mệnh"
  if (/^(?:âm dương|ngũ hành|bản cung|tam hợp|cách cục|tứ hóa|tứ thế|tuần|triệt|vô chính diệu)/i.test(trimmed)) {
    return null;
  }
  return [trimmed];
}

describe('Gen-8 Master Verification: Nam Phái Literary Mastery (Part A) + Authentic Multi-School Purity (Part B)', () => {
  const namPhaiBuilt = new Map<string, { readonly bundle: Record<string, any>; readonly doc: ReadingDocumentV2 }>();
  const multiBuilt = new Map<string, { readonly bundle: Record<string, any>; readonly doc: ReadingDocumentV2 }>();

  beforeAll(async () => {
    await ensureServerDataReady();
    for (const spec of CANONICAL_CHARTS) {
      namPhaiBuilt.set(spec.id, buildChart(spec, 'nam-phai'));
    }
    for (const spec of MULTISCHOOL_CHARTS) {
      for (const silo of ALL_SILOS) {
        if (silo === 'nam-phai') {
          multiBuilt.set(`${spec.id}:${silo}`, namPhaiBuilt.get(spec.id)!);
        } else {
          multiBuilt.set(`${spec.id}:${silo}`, buildChart(spec, silo));
        }
      }
    }
  }, 60_000);

  afterEach(() => {
    resetRateLimitStore();
  });

  // =========================================================================
  // PART A — ALL 7 SURGICAL FIXES FROM BLIND CLASSICAL PROSE JUDGE #5
  // =========================================================================
  describe('Part A — Nam Phái Literary Mastery (7 Surgical Fixes)', () => {
    it('A1 [DQ1 FIX]: Nam Phái Phá Toái follows Tân Biên §8.29 year-branch formula — Thiên Lương–Phá Toái NEVER fires at Quan Lộc (Tỵ) on Chart 2 (Ất Hợi)', () => {
      const { doc } = namPhaiBuilt.get('chart2-1995')!;
      const ch2 = chapterById(doc, 'nghe');
      const ch2Text = collectChapterProse(ch2).join('\n');

      expect(
        ch2Text,
        `DQ1 regression: Chart 2 (Ất Hợi, Quan Lộc=Tỵ) still fires Phá Toái at Quan Lộc:\n${ch2Text}`,
      ).not.toMatch(/Phá Toái/i);

      for (const r of ch2.provenance.rules) {
        expect(
          `${r.ruleId} ${r.term} ${r.placementVi} ${r.meaningVi}`,
          `DQ1 regression: Chart 2 Quan Lộc provenance still includes Phá Toái rule (${r.ruleId})`,
        ).not.toMatch(/phá toái|pha-toai/i);
      }

      const fullChart2 = collectAllConsumerProse(doc).join('\n');
      expect(
        fullChart2,
        'DQ1 regression: Chart 2 prose still associates Phá Toái with Quan Lộc or chi Tỵ',
      ).not.toMatch(/Phá Toái[^.\n]{0,30}(?:Quan Lộc|chi Tỵ|\(Tỵ\))|(?:Quan Lộc|chi Tỵ)[^.\n]{0,30}Phá Toái/i);
    });

    it('A2 [DQ2 FIX]: Never emits (tọa thủ, <Palace>) on tam hợp / hội chiếu combos (incl. Chart 2 Hình–Riêu–Y) — every star in a (tọa thủ) combo actually sits in that palace', () => {
      // Specific Chart 2 check: Thiên Hình sits at Sửu (Mệnh), NOT Tỵ (Quan Lộc)
      const c2 = namPhaiBuilt.get('chart2-1995')!;
      const c2QuanSeated = getSeatedStarNames(c2.bundle, 'Quan Lộc');
      expect(c2QuanSeated.has('thiên hình'), 'Sanity check: Thiên Hình is NOT seated in Chart 2 Quan Lộc').toBe(false);

      const c2Ch2Text = collectChapterProse(chapterById(c2.doc, 'nghe')).join('\n');
      expect(
        c2Ch2Text,
        `DQ2 regression: Chart 2 Quan Lộc still tags Hình–Riêu–Y as (tọa thủ, Quan Lộc):\n${c2Ch2Text}`,
      ).not.toMatch(/Hình\s*[–-]\s*Riêu\s*[–-]\s*Y\s*\(\s*tọa thủ\s*,\s*Quan Lộc\s*\)/i);

      // General invariant across Charts 1–4 and all chapters
      const toaThuRegex = new RegExp(
        `^([^(\\n:]{2,60})\\(\\s*tọa thủ\\s*,\\s*(${PALACE_NAMES_RE_PART})\\s*\\)\\s*:(.*)$`,
        'i',
      );
      const violations: string[] = [];

      for (const spec of EXACT_CHARTS) {
        const { bundle, doc } = namPhaiBuilt.get(spec.id)!;
        for (const ch of doc.chapters) {
          const items = [
            ...(ch.sections ?? []).flatMap((s) => s.highlightsVi ?? []),
            ...(ch.guidanceBulletsVi ?? []),
          ];
          for (const item of items) {
            const m = item.trim().match(toaThuRegex);
            if (!m) continue;
            const rawLabel = m[1]!.trim();
            const palaceName = m[2]!.trim();
            const body = m[3]!.trim();

            if (/hội tam hợp|tam hợp tại|xung chiếu từ|hội chiếu từ/i.test(body)) {
              violations.push(`${spec.id}:${ch.id} contradictory (tọa thủ, ${palaceName}) on converging body: "${item}"`);
              continue;
            }

            const seated = getSeatedStarNames(bundle, palaceName);
            const parts = rawLabel.split(/\s*[–—-]\s*|\s*,\s*|\s+và\s+/i).map((p) => p.trim()).filter(Boolean);
            for (const part of parts) {
              const candidates = resolveCandidateStarNames(part);
              if (!candidates) continue;
              const isSeated = candidates.some((c) => seated.has(c.toLowerCase()));
              if (!isSeated) {
                violations.push(
                  `${spec.id}:${ch.id} false (tọa thủ, ${palaceName}): star "${part}" (candidates=${candidates.join('/')}) is NOT seated in ${palaceName}! Item: "${item}"`,
                );
              }
            }
          }
        }
      }

      expect(violations, `DQ2 (tọa thủ) scope mismatches:\n${violations.join('\n')}`).toEqual([]);
    });

    it('A3 [AXIS 2 FIX]: Zero banned verbatim advice clones, zero identical closing bullets across Charts 1–4, zero age-mismatch leaks, and diversified Tràng Sinh descriptions', () => {
      // 1. All 4 banned verbatim advice clones must occur 0 times across Charts 1–4
      for (const spec of EXACT_CHARTS) {
        const fullText = collectAllConsumerProse(namPhaiBuilt.get(spec.id)!.doc).join('\n');
        for (const clone of BANNED_VERBATIM_ADVICE_CLONES) {
          expect(
            countOccurrences(fullText, clone),
            `AXIS 2 regression: banned cloned bullet found in ${spec.id}: "${clone}"`,
          ).toBe(0);
        }
      }

      // 2. No two distinct charts among Charts 1–4 may share an identical guidanceBulletsVi bullet
      const bulletOwners = new Map<string, string[]>();
      for (const spec of EXACT_CHARTS) {
        const doc = namPhaiBuilt.get(spec.id)!.doc;
        const seenInThisChart = new Set<string>();
        for (const ch of doc.chapters) {
          for (const b of ch.guidanceBulletsVi ?? []) {
            const norm = normalizeText(b);
            if (seenInThisChart.has(norm)) continue;
            seenInThisChart.add(norm);
            const list = bulletOwners.get(norm) ?? [];
            list.push(`${spec.id}:${ch.id} -> "${b}"`);
            bulletOwners.set(norm, list);
          }
        }
      }
      const duplicateBullets = [...bulletOwners.entries()]
        .filter(([, owners]) => owners.length >= 2)
        .map(([, owners]) => owners.join(' || '));
      expect(
        duplicateBullets,
        `AXIS 2 regression: identical guidanceBulletsVi shared across Charts 1–4:\n${duplicateBullets.join('\n')}`,
      ).toEqual([]);

      // 3. Age-mismatch gate
      const c1Full = collectAllConsumerProse(namPhaiBuilt.get('chart1-2006')!.doc).join('\n');
      expect(
        c1Full,
        'AXIS 2 age-mismatch regression: Chart 1 (21yo) leaks "chặng 26–35 tuổi" or mid/late-life stage phrasing',
      ).not.toMatch(/chặng\s+26[–-]35\s+tuổi|trung vận nhiều trọng trách|hậu vận khoan thai/i);

      const c3Full = collectAllConsumerProse(namPhaiBuilt.get('chart3-1968')!.doc).join('\n');
      expect(
        c3Full,
        'AXIS 2 age-mismatch regression: Chart 3 (59yo) leaks youth stage phrasing',
      ).not.toMatch(/chặng\s+26[–-]35\s+tuổi|trước tuổi 25|giai đoạn tuổi trẻ năng động/i);

      const c4Full = collectAllConsumerProse(namPhaiBuilt.get('chart4-1990')!.doc).join('\n');
      expect(
        c4Full,
        'AXIS 2 age-mismatch regression: Chart 4 (37yo) leaks youth or 26–35 stage phrasing',
      ).not.toMatch(/chặng\s+26[–-]35\s+tuổi|trước tuổi 25|giai đoạn tuổi trẻ năng động/i);

      // 4. Vòng Tràng Sinh stage copy-paste check ("Bệnh" on Chart 1 Quan Lộc vs Chart 4 Tài Bạch)
      const benhClonePhrase = 'nhịp nhắc giảm dàn trải và chú trọng phục hồi sức bền';
      let benhCloneHits = 0;
      for (const spec of EXACT_CHARTS) {
        benhCloneHits += countOccurrences(collectAllConsumerProse(namPhaiBuilt.get(spec.id)!.doc).join('\n'), benhClonePhrase);
      }
      expect(
        benhCloneHits,
        `AXIS 2 regression: Vòng Tràng Sinh Bệnh description copy-pasted ${benhCloneHits}x across Charts 1–4`,
      ).toBeLessThanOrEqual(1);

      // 5. Cross-chapter opening clone check ("Đi qua bề mặt vào lớp cốt" must not repeat >= 2x within same chart)
      for (const spec of EXACT_CHARTS) {
        const full = collectAllConsumerProse(namPhaiBuilt.get(spec.id)!.doc).join('\n');
        expect(
          countOccurrences(full, 'Đi qua bề mặt vào lớp cốt'),
          `AXIS 2 regression: "Đi qua bề mặt vào lớp cốt" repeated >=2x in ${spec.id}`,
        ).toBeLessThanOrEqual(1);
      }
    });

    it('A4 [AXIS 5 / DQ4 POLISH]: Zero Ch6 (Chi; Cung) tuple leaks, hyphen chains, duplicate tag dumps, duplicate xung chiếu mentions, or Ch6 self-repetitions', () => {
      const ch6TupleRe = new RegExp(`\\(\\s*${BRANCH_NAMES_RE_PART}\\s*;[^)]+\\)`);
      const hyphenChainRe = new RegExp(
        `(?!Mệnh\\s*[–-]\\s*Thân\\s*[–-]\\s*Phúc Đức)${PALACE_NAMES_RE_PART}\\s*[–-]\\s*${BRANCH_NAMES_RE_PART}\\s*[–-]\\s*${PALACE_NAMES_RE_PART}`,
      );
      const dupXungChieuRe = /(xung chiếu từ\s+[A-ZÀ-Ỹa-zà-ỹ\s]{2,20})\b[^.\n]*\1/i;

      for (const spec of EXACT_CHARTS) {
        const doc = namPhaiBuilt.get(spec.id)!.doc;
        const ch6 = chapterById(doc, 'theo-nam');
        const ch6Text = collectChapterProse(ch6).join('\n');

        // 1. Ch6 semicolon tuples like (Ngọ; Huynh Đệ), (Thân; Tật Ách), (Ngọ; Phụ Mẫu – Nô Bộc)
        expect(
          ch6Text,
          `A4 regression: Ch6 tuple leak in ${spec.id}:\n${ch6Text.match(ch6TupleRe)?.[0]}`,
        ).not.toMatch(ch6TupleRe);

        // 2. Back-to-back "đã phân tích nền tĩnh ở chương" clones in Ch6
        expect(
          countOccurrences(ch6Text, 'đã phân tích nền tĩnh ở chương'),
          `A4 regression: repeated "đã phân tích nền tĩnh ở chương" in ${spec.id}:theo-nam`,
        ).toBeLessThanOrEqual(1);

        // 3. All-chapter checks
        const fullText = collectAllConsumerProse(doc).join('\n');
        expect(
          fullText,
          `A4 regression: awkward hyphen chain in ${spec.id}: ${fullText.match(hyphenChainRe)?.[0]}`,
        ).not.toMatch(hyphenChainRe);

        expect(
          fullText,
          `A4 regression: duplicate "xung chiếu từ <Palace>" in same sentence in ${spec.id}: ${fullText.match(dupXungChieuRe)?.[0]}`,
        ).not.toMatch(dupXungChieuRe);

        expect(
          fullText,
          `A4 regression: awkward "nằm ở chỗ thế sao này lưu ý" in ${spec.id}`,
        ).not.toMatch(/nằm ở chỗ thế sao này lưu ý/i);

        // 4. Deduplicate inline star/tag lists inside parentheticals (e.g. Vô Chính Diệu x2, Thiên Mã x2, Lộc Tồn x2)
        const parenMatches = fullText.matchAll(/\(([^()]{10,220})\)/g);
        const dupTagViolations: string[] = [];
        for (const pm of parenMatches) {
          const inner = pm[1]!;
          if (!inner.includes(',')) continue;
          const watchedTags = [
            'Vô Chính Diệu', 'Thiên Mã', 'Lộc Tồn', 'Đẩu Quân', 'Thất Sát',
            'Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ',
          ];
          for (const tag of watchedTags) {
            if (countOccurrences(inner, tag) >= 2) {
              dupTagViolations.push(`${spec.id} duplicate "${tag}" in "(${inner})"`);
            }
          }
        }
        expect(dupTagViolations, `A4 duplicate parenthetical tags:\n${dupTagViolations.join('\n')}`).toEqual([]);
      }
    });

    it('A5 [AXIS 5 FIX]: Zero "tại cung X tại chi Y" syntax and zero double-colon splices across all chapters', () => {
      const taiCungTaiChiRe = new RegExp(
        `tại\\s+cung\\s+[^\\n.,;:()]{2,22}\\s+tại\\s+(?:chi\\s+)?${BRANCH_NAMES_RE_PART}(?![\\p{L}\\p{N}])`,
        'iu',
      );
      const chieuNangDoColonRe = /(?:Ở chiều nâng đỡ|Chiều nâng đỡ|Về chiều nâng đỡ),\s+[^.:\n]{3,60}:/i;

      const violations: string[] = [];

      for (const spec of EXACT_CHARTS) {
        const doc = namPhaiBuilt.get(spec.id)!.doc;
        for (const ch of doc.chapters) {
          const texts = [
            ch.leadParagraphVi,
            ...(ch.sections ?? []).map((s) => s.bodyVi),
            ch.practicalImplicationVi,
            ...(ch.guidanceBulletsVi ?? []),
            ch.baziBlock?.summaryVi ?? '',
            ch.baziBlock?.comparisonSummaryVi ?? '',
            ch.baziBlock?.practicalShiftVi ?? '',
          ];
          for (const block of texts) {
            if (!block) continue;
            const tcMatch = block.match(taiCungTaiChiRe);
            if (tcMatch) {
              violations.push(`${spec.id}:${ch.id} "tại cung ... tại chi": "${tcMatch[0]}"`);
            }
            const cnMatch = block.match(chieuNangDoColonRe);
            if (cnMatch) {
              violations.push(`${spec.id}:${ch.id} splice after "Ở chiều nâng đỡ": "${cnMatch[0]}"`);
            }
            // Check double-colon splices outside parentheses within any single sentence
            const stripped = stripParentheticals(block);
            const sentences = stripped.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
            for (const sent of sentences) {
              const colons = sent.match(/:/g) ?? [];
              if (colons.length >= 2) {
                violations.push(`${spec.id}:${ch.id} double-colon splice: "${sent}"`);
              }
            }
          }
        }
      }

      expect(violations, `A5 syntax violations:\n${violations.join('\n')}`).toEqual([]);
    });

    it('A6 [AXIS 4 FIX]: Exact BaZi Phù Ức & Lưu Niên 2026 causal precision on Charts 1, 3, and 4', () => {
      // Chart 1 (2006-08-31): Kỵ Thần Hỏa + Lưu Niên Bính Ngọ (pure Fire + Ngọ–Tuất bán hợp Hỏa)
      const c1Ch6Bazi = chapterById(namPhaiBuilt.get('chart1-2006')!.doc, 'theo-nam').baziBlock;
      expect(c1Ch6Bazi, 'Chart 1 Ch6 baziBlock').toBeDefined();
      const c1Ch6Text = `${c1Ch6Bazi!.summaryVi} ${c1Ch6Bazi!.comparisonSummaryVi ?? ''} ${c1Ch6Bazi!.practicalShiftVi ?? ''}`;
      expect(
        c1Ch6Text,
        `A6 Chart 1 regression: must NEVER call Bính Ngọ (pure Kỵ Thần Hỏa) "nhịp năm bình ổn":\n${c1Ch6Text}`,
      ).not.toMatch(/nhịp năm bình ổn|giữ thế trung hòa với nguyệt lệnh/i);
      expect(
        c1Ch6Text,
        `A6 Chart 1 regression: Ch6 must evaluate Kỵ Thần Hỏa / Hỏa khí AND Ngọ–Tuất bán hợp Hỏa:\n${c1Ch6Text}`,
      ).toMatch(/(?:Kỵ Thần|kỵ khí|kỵ hỏa|Hỏa vượng|Hỏa khí)/i);
      expect(
        c1Ch6Text,
        `A6 Chart 1 regression: Ch6 must mention Ngọ–Tuất / Tuất–Ngọ bán hợp Hỏa:\n${c1Ch6Text}`,
      ).toMatch(/(?:Ngọ[–-]Tuất|Tuất[–-]Ngọ)/i);

      // Chart 1 Ch1 thông quan reconciliation
      const c1Ch1Bazi = chapterById(namPhaiBuilt.get('chart1-2006')!.doc, 'ban-than').baziBlock;
      expect(c1Ch1Bazi, 'Chart 1 Ch1 baziBlock').toBeDefined();
      const c1Ch1Text = `${c1Ch1Bazi!.summaryVi} ${c1Ch1Bazi!.dieuHauNoteVi ?? ''}`;
      expect(c1Ch1Text, `A6 Chart 1 Ch1 thông quan must name Mộc bridging Thủy–Hỏa:\n${c1Ch1Text}`).toMatch(
        /thông quan[^.]*(?:Thủy|Hỏa)[^.]*(?:Thủy|Hỏa)/i,
      );
      expect(
        c1Ch1Text,
        `A6 Chart 1 Ch1 must reconcile Mộc thông quan with Hỏa as Kỵ Thần (phản khắc/xung lực/tiết chế Hỏa):\n${c1Ch1Text}`,
      ).toMatch(/(?:phản khắc|xung lực|tiết chế|dẫn truyền|hóa giải|điều tiết)/i);

      // Chart 3 (1968-03-12 00:30): exact Ngọ xung Tý (trụ Giờ) & Ngọ phá Mão (trụ Tháng)
      const c3Ch6Bazi = chapterById(namPhaiBuilt.get('chart3-1968')!.doc, 'theo-nam').baziBlock;
      expect(c3Ch6Bazi, 'Chart 3 Ch6 baziBlock').toBeDefined();
      const c3Ch6Text = `${c3Ch6Bazi!.summaryVi} ${c3Ch6Bazi!.comparisonSummaryVi ?? ''} ${c3Ch6Bazi!.practicalShiftVi ?? ''}`;
      expect(
        c3Ch6Text,
        `A6 Chart 3 regression: vague "chạm xung hoặc kỵ khí" must be replaced:\n${c3Ch6Text}`,
      ).not.toMatch(/chạm xung hoặc kỵ khí/i);
      expect(
        c3Ch6Text,
        `A6 Chart 3 regression: must name exact Tý–Ngọ / Ngọ–Tý xung:\n${c3Ch6Text}`,
      ).toMatch(/(?:xung[^.,;]*Tý|Tý[–-]Ngọ|Ngọ[–-]Tý)/i);
      expect(
        c3Ch6Text,
        `A6 Chart 3 regression: must name exact Mão–Ngọ / Ngọ–Mão phá:\n${c3Ch6Text}`,
      ).toMatch(/(?:phá[^.,;]*Mão|Mão[–-]Ngọ|Ngọ[–-]Mão)/i);

      // Chart 4 (1990-11-22 21:30): Ngọ–Ngọ tự hình, Ngọ–Mão lục phá, Bính–Đinh Quan–Sát hỗn tạp, plus Quý Mùi drain
      const c4Ch6Bazi = chapterById(namPhaiBuilt.get('chart4-1990')!.doc, 'theo-nam').baziBlock;
      expect(c4Ch6Bazi, 'Chart 4 Ch6 baziBlock').toBeDefined();
      const c4Ch6Text = `${c4Ch6Bazi!.summaryVi} ${c4Ch6Bazi!.comparisonSummaryVi ?? ''} ${c4Ch6Bazi!.practicalShiftVi ?? ''}`;
      expect(
        c4Ch6Text,
        `A6 Chart 4 regression: must name Ngọ–Ngọ tự hình:\n${c4Ch6Text}`,
      ).toMatch(/tự hình[^.,;]*Ngọ[–-]Ngọ|Ngọ[–-]Ngọ[^.,;]*tự hình/i);
      expect(
        c4Ch6Text,
        `A6 Chart 4 regression: must name Ngọ–Mão / Mão–Ngọ lục phá:\n${c4Ch6Text}`,
      ).toMatch(/(?:lục phá|phá)[^.,;]*(?:Ngọ[–-]Mão|Mão[–-]Ngọ)|(?:Ngọ[–-]Mão|Mão[–-]Ngọ)[^.,;]*(?:lục phá|phá)/i);
      expect(
        c4Ch6Text,
        `A6 Chart 4 regression: must mention Bính–Đinh Quan–Sát hỗn tạp:\n${c4Ch6Text}`,
      ).toMatch(/Quan[–-\s]+Sát\s+hỗn\s+tạp|Bính[–-]Đinh/i);
      expect(c4Ch6Text, 'A6 Chart 4 must preserve Quý Mùi Thân Nhược drain nuance').toMatch(/Quý Mùi/i);
    });

    it('A7 [AXIS 5 REGISTER UPGRADE]: Zero corporate/Agile PMO jargon across all charts and all 3 schools', () => {
      const violations: string[] = [];

      for (const spec of CANONICAL_CHARTS) {
        const prose = collectAllConsumerProse(namPhaiBuilt.get(spec.id)!.doc).join('\n');
        for (const pat of PMO_JARGON_PATTERNS) {
          const m = prose.match(pat.re);
          if (m) violations.push(`nam-phai:${spec.id} matched ${pat.name}: "${m[0]}"`);
        }
      }

      for (const spec of MULTISCHOOL_CHARTS) {
        for (const silo of ['toan-thu', 'bac-phai-phi-tinh'] as const) {
          const prose = collectAllConsumerProse(multiBuilt.get(`${spec.id}:${silo}`)!.doc).join('\n');
          for (const pat of PMO_JARGON_PATTERNS) {
            const m = prose.match(pat.re);
            if (m) violations.push(`${silo}:${spec.id} matched ${pat.name}: "${m[0]}"`);
          }
        }
      }

      expect(violations, `A7 PMO jargon leaks:\n${violations.join('\n')}`).toEqual([]);
    });
  });

  // =========================================================================
  // PART B — MULTI-SCHOOL DOCTRINE PURITY (TOÀN THƯ & BẮC PHÁI PHI TINH)
  // =========================================================================
  describe('Part B — Authentic Multi-School Doctrine Purity', () => {
    it('B1 [BAC PHAI ISOLATION]: Zero Tuần/Triệt, Tiểu Hạn, Vòng Tràng Sinh, Bác Sĩ 12 sao, or non-18-star Tam Hợp phụ tinh across Charts 1, 2, 4', () => {
      const forbiddenBacPhaiPatterns: ReadonlyArray<{ readonly name: string; readonly re: RegExp }> = [
        { name: 'tuan-trung', re: /Tuần Trung|Tuần[–\/-]Triệt|·\s*Tuần\b/u },
        { name: 'triet-lo', re: /Triệt Lộ|·\s*Triệt\b/u },
        { name: 'tieu-han', re: /Tiểu\s+[Hh]ạn/u },
        { name: 'vong-trang-sinh', re: /vòng\s+Tràng\s+Sinh|khí\s+vòng\s+Tràng\s+Sinh/iu },
        {
          name: 'trang-sinh-stage-clause',
          re: /(?:đóng|nhận thế)\s+(?:Tràng Sinh|Mộc Dục|Quan Đới|Lâm Quan|Đế Vượng|Suy|Bệnh|Tử|Mộ|Tuyệt|Thai|Dưỡng)(?![\p{L}\p{N}])/u,
        },
        {
          name: 'bac-si-12-sao',
          re: /(?<![\p{L}\p{N}])(?:Đại Hao|Tiểu Hao|Lực Sĩ|Thanh Long|Tướng Quân|Tấu Thư|Phi Liêm|Bệnh Phù|Phục Binh|Quan Phủ)(?![\p{L}\p{N}])/u,
        },
        {
          name: 'non-18-star-tam-hop-phu-tinh',
          re: /(?<![\p{L}\p{N}])(?:Thiên Mã|Thiên Hình|Địa Không|Địa Kiếp|Lộc Tồn|Linh Tinh|Hỏa Tinh|Kình Dương|Đà La|Đẩu Quân|Cô Thần|Quả Tú|Long Trì|Phượng Các|Ân Quang|Thiên Quý|Hồng Loan|Thiên Hỷ|Thiên Riêu|Thiên Y|Phá Toái)(?![\p{L}\p{N}])/u,
        },
      ];

      const violations: string[] = [];
      for (const spec of MULTISCHOOL_CHARTS) {
        const { doc } = multiBuilt.get(`${spec.id}:bac-phai-phi-tinh`)!;
        const tuviProse = collectTuViOnlyProse(doc).join('\n');

        for (const pat of forbiddenBacPhaiPatterns) {
          const m = tuviProse.match(pat.re);
          if (m) {
            violations.push(`${spec.id} bac-phai leaked ${pat.name}: "${m[0]}"`);
          }
        }

        // Strict zero Tân Biên & Toàn Thư bleed
        const serialized = JSON.stringify(doc);
        expect(serialized, `bac-phai:${spec.id} zero Tân Biên bleed`).not.toMatch(/Tân Biên|\bTB-/i);
        expect(serialized, `bac-phai:${spec.id} zero Toàn Thư bleed`).not.toMatch(/Toàn Thư|\bKBR-(?:TT|TH)-/i);
      }

      expect(violations, `B1 Bắc Phái doctrine bleed:\n${violations.join('\n')}`).toEqual([]);
    });

    it('B1b [BAC PHAI AUTHENTICITY]: Anchors Lai Nhân Cung, names exact Star + Hóa on EVERY Tự Hóa, and renders Phi Tứ Hóa + Điền Trạch directly in Ch3', () => {
      const coreStarRe = new RegExp(EIGHTEEN_CORE_STARS.join('|'));
      const hoaRe = /(?:Hóa\s+|Tự\s+Hóa\s+)(?:Lộc|Quyền|Khoa|Kỵ)/i;

      for (const spec of MULTISCHOOL_CHARTS) {
        const { doc } = multiBuilt.get(`${spec.id}:bac-phai-phi-tinh`)!;

        // 1. Ch1 anchors Lai Nhân Cung + Lục Nội/Lục Ngoại + Sinh Niên Tứ Hóa
        const ch1 = chapterById(doc, 'ban-than');
        const ch1Body = [ch1.leadParagraphVi, ...(ch1.sections ?? []).map((s) => s.bodyVi)].join('\n');
        expect(ch1Body, `bac-phai:${spec.id}:ban-than must anchor Lai Nhân Cung`).toMatch(/Lai Nhân Cung/i);
        expect(ch1Body, `bac-phai:${spec.id}:ban-than must specify Lục Nội or Lục Ngoại`).toMatch(/Lục Nội|Lục Ngoại/i);

        // 2. Named Tự Hóa invariant: NEVER vague "cung X có Ly Tâm Tự Hóa:" without star + Hóa
        const tuviProse = collectTuViOnlyProse(doc).join('\n');
        expect(
          tuviProse,
          `bac-phai:${spec.id} emitted vague unnamed Tự Hóa`,
        ).not.toMatch(/cung\s+[^\n.:,;]{2,25}\s+có\s+(?:Ly Tâm|Hướng Tâm)\s+Tự Hóa\s*:/i);

        const sentences = tuviProse.split(/(?<=[.!?])\s+|\n+/);
        const unnamedTuHoa: string[] = [];
        for (const sent of sentences) {
          if (/(?:Ly Tâm|Hướng Tâm)\s+Tự Hóa/i.test(sent)) {
            if (!coreStarRe.test(sent) || !hoaRe.test(sent)) {
              unnamedTuHoa.push(`${spec.id}: "${sent.trim()}"`);
            }
          }
        }
        expect(
          unnamedTuHoa,
          `B1b: every Ly Tâm / Hướng Tâm Tự Hóa sentence must name exact 18-core star + exact Hóa:\n${unnamedTuHoa.join('\n')}`,
        ).toEqual([]);

        // 3. Ch3 (Tài Bạch – Điền Trạch) MUST NOT omit Phi Tinh prose when rules exist AND must analyze Điền Trạch
        const ch3 = chapterById(doc, 'tai-dien');
        const ch3Body = [
          ch3.leadParagraphVi,
          ...(ch3.sections ?? []).flatMap((s) => [s.bodyVi, ...(s.highlightsVi ?? [])]),
        ].join('\n');

        expect(
          ch3Body,
          `B1b DQ5 regression: bac-phai:${spec.id} Ch3 missing Phi Tứ Hóa / Lai Nhân Cung / Tự Hóa prose:\n${ch3Body}`,
        ).toMatch(/phi\s+Hóa|Phi\s+Tứ\s+Hóa|Lai Nhân Cung|Tự Hóa|Lộc\s*[–-]\s*Kỵ|Song\s+(?:Lộc|Kỵ)/i);

        const ch3SectionsText = (ch3.sections ?? []).map((s) => `${s.bodyVi} ${(s.highlightsVi ?? []).join(' ')}`).join('\n');
        expect(
          ch3SectionsText,
          `B1b: bac-phai:${spec.id} Ch3 sections must include substantive dedicated Điền Trạch analysis:\n${ch3SectionsText}`,
        ).toMatch(/Điền Trạch/i);
      }
    });

    it('B2 [TOAN THU PURITY]: Localizes (Bất)/(Lợi), bans Địa Không/Lộc Tồn (Miếu), fixes "Phúc Đức (Phúc Đức)", gates brightness on Thái Dương/Thiên Lương, surfaces Cách Cục, and covers Mệnh Tứ Hóa + Điền Trạch in Ch3', () => {
      const dupPalaceParenRe = new RegExp(`(${PALACE_NAMES_RE_PART})\\s*\\(\\s*\\1\\s*\\)`, 'i');

      for (const spec of MULTISCHOOL_CHARTS) {
        const { doc } = multiBuilt.get(`${spec.id}:toan-thu`)!;
        const fullText = collectAllConsumerProse(doc).join('\n');
        const serialized = JSON.stringify(doc);

        // 1. Strict school isolation
        expect(serialized, `toan-thu:${spec.id} zero Tân Biên bleed`).not.toMatch(/Tân Biên|\bTB-/i);
        expect(serialized, `toan-thu:${spec.id} zero Bắc Phái bleed`).not.toMatch(/\bKBR-BP-|\bBP-PHI-/i);

        // 2. Zero raw iztro brightness tokens (Bất), (Lợi) & zero Địa Không/Địa Kiếp/Lộc Tồn (Miếu)
        expect(fullText, `toan-thu:${spec.id} raw (Bất) leak`).not.toMatch(
          /\(\s*Bất\s*\)|\bBất\s*\/|\/\s*Bất\b|[–-]\s*Bất(?!\s+đắc)(?![\p{L}\p{N}])/u,
        );
        expect(fullText, `toan-thu:${spec.id} raw (Lợi) leak`).not.toMatch(
          /\(\s*Lợi\s*\)|\bLợi\s*\/|\/\s*Lợi\b|[–-]\s*Lợi(?!\s+địa)(?![\p{L}\p{N}])/u,
        );
        expect(fullText, `toan-thu:${spec.id} invalid (Miếu) on Địa Không/Địa Kiếp/Lộc Tồn`).not.toMatch(
          /(?:Địa Không|Địa Kiếp|Lộc Tồn)\s*\(\s*Miếu\s*\)/i,
        );

        // 3. Zero duplicate "<Palace> (<SamePalace>)" (e.g. "Phúc Đức (Phúc Đức)")
        expect(
          fullText,
          `toan-thu:${spec.id} duplicate palace parenthetical: ${fullText.match(dupPalaceParenRe)?.[0]}`,
        ).not.toMatch(dupPalaceParenRe);

        // 4. Dedicated Điền Trạch analysis in Ch3 sections
        const ch3 = chapterById(doc, 'tai-dien');
        const ch3SectionsText = (ch3.sections ?? []).map((s) => `${s.bodyVi} ${(s.highlightsVi ?? []).join(' ')}`).join('\n');
        expect(
          ch3SectionsText,
          `toan-thu:${spec.id} Ch3 sections missing dedicated Điền Trạch analysis`,
        ).toMatch(/Điền Trạch/i);
      }

      // 5. Chart 2 (1995-06-15) specific Toàn Thư brightness, Cách Cục, and Tài Bạch Tam Hợp checks
      const { doc: c2Tt } = multiBuilt.get('chart2-1995:toan-thu')!;
      const c2Ch1Text = collectChapterProse(chapterById(c2Tt, 'ban-than')).join('\n');
      const c2Ch2Text = collectChapterProse(chapterById(c2Tt, 'nghe')).join('\n');
      const c2Ch3Text = collectChapterProse(chapterById(c2Tt, 'tai-dien')).join('\n');

      // Thái Dương (Bất đắc địa) at Sửu + Thái Âm Hóa Kỵ MUST NOT be praised as "quang minh, hào phóng"
      expect(
        c2Ch1Text,
        `B2 DQ1 regression: Chart 2 Thái Dương (Bất đắc địa) + Thái Âm Hóa Kỵ still called "quang minh, hào phóng":\n${c2Ch1Text}`,
      ).not.toMatch(/quang minh,\s*hào phóng/i);

      // Thiên Lương (Hãm) at Tỵ MUST NOT be called "tỏa sáng"
      expect(
        c2Ch2Text,
        `B2 DQ1 regression: Chart 2 Thiên Lương (Hãm) at Tỵ still called "tỏa sáng":\n${c2Ch2Text}`,
      ).not.toMatch(/Thiên Lương[^.\n]{0,40}tỏa sáng/i);

      // Authentic Toàn Thư Cách Cục surfaced (Nhật Nguyệt đồng cung Sửu/Mùi, Cơ Cự đồng cung, Tử Tướng, etc.)
      const c2AllText = collectAllConsumerProse(c2Tt).join('\n');
      expect(
        c2Ch1Text,
        `B2: Chart 2 Toàn Thư Ch1 should surface Nhật Nguyệt đồng cung (Sửu/Mùi) Cách Cục:\n${c2Ch1Text}`,
      ).toMatch(/Nhật Nguyệt\s+(?:đồng cung|Sửu[–\/-]Mùi|tại Sửu)/i);
      expect(
        c2AllText,
        'B2: Chart 2 Toàn Thư should surface authentic Cách Cục names',
      ).toMatch(/Nhật Nguyệt đồng cung|Cơ Cự đồng cung|Tử Tướng|Xương Khúc/i);

      // Tài Bạch Tam Hợp Tứ Hóa MUST include Thái Âm Hóa Kỵ (Mệnh) AND Văn Khúc/Văn Xương
      expect(
        c2Ch3Text,
        `B2: Chart 2 Toàn Thư Ch3 Tài Bạch Tam Hợp must include Thái Âm Hóa Kỵ (Mệnh):\n${c2Ch3Text}`,
      ).toMatch(/Thái Âm\s+Hóa Kỵ/i);
      expect(
        c2Ch3Text,
        `B2: Chart 2 Toàn Thư Ch3 Tài Bạch Tam Hợp must include Văn Khúc:\n${c2Ch3Text}`,
      ).toMatch(/Văn Khúc/i);

      // Also verify Nam Phái Ch3 on Chart 2 covers Điền Trạch & Thái Âm Hóa Kỵ on Tài Bạch Tam Hợp
      const c2NpCh3 = chapterById(namPhaiBuilt.get('chart2-1995')!.doc, 'tai-dien');
      const c2NpCh3Sections = (c2NpCh3.sections ?? []).map((s) => `${s.bodyVi} ${(s.highlightsVi ?? []).join(' ')}`).join('\n');
      expect(
        c2NpCh3Sections,
        'B2: Chart 2 Nam Phái Ch3 sections must include dedicated Điền Trạch analysis',
      ).toMatch(/Điền Trạch/i);
      expect(
        c2NpCh3Sections,
        'B2: Chart 2 Nam Phái Ch3 Tài Bạch Tam Hợp must include Thái Âm Hóa Kỵ (Mệnh)',
      ).toMatch(/Thái Âm\s+Hóa Kỵ/i);
    });

    it('B3 [CH5 CULTURAL-ONLY & SCHOOL DIFFERENTIATION]: Zero medical/organ claims + hasTuViRules=false across all 3 schools, with distinct gentle school framing', () => {
      for (const spec of MULTISCHOOL_CHARTS) {
        const ch5BodiesBySilo = new Map<ReadingSiloId, string>();
        for (const silo of ALL_SILOS) {
          const { doc } = multiBuilt.get(`${spec.id}:${silo}`)!;
          const ch5 = chapterById(doc, 'tat-ach');
          expect(ch5.hasTuViRules, `${spec.id}:${silo}:tat-ach hasTuViRules`).toBe(false);
          expect(ch5.provenance.rules, `${spec.id}:${silo}:tat-ach provenance.rules`).toEqual([]);
          expect(ch5.culturalScopeNoteVi, `${spec.id}:${silo}:tat-ach culturalScopeNoteVi`).toBeTruthy();

          const ch5Text = collectChapterProse(ch5).join('\n');
          const medMatch = ch5Text.match(MEDICAL_ORGAN_FORBIDDEN_RE);
          expect(
            medMatch,
            `${spec.id}:${silo}:tat-ach leaked forbidden medical/organ term "${medMatch?.[0]}"`,
          ).toBeNull();

          ch5BodiesBySilo.set(silo, normalizeText(`${ch5.leadParagraphVi} ${(ch5.sections ?? []).map((s) => s.bodyVi).join(' ')}`));
        }

        // All 3 schools must produce distinct cultural-only framing for the same chart
        expect(
          new Set(ch5BodiesBySilo.values()).size,
          `${spec.id}: Ch5 cultural-only framing should gently differentiate across nam-phai, toan-thu, and bac-phai-phi-tinh`,
        ).toBe(3);
      }
    });
  });

  // =========================================================================
  // HARD INVARIANTS — CHART 5 DATE_ONLY, ZERO LEAKS, WIRE BUNDLE BUDGETS
  // =========================================================================
  describe('Hard Invariants: Chart 5 date_only, Zero Rule-ID/Enum Leaks & Wire Payload Budgets', () => {
    it('preserves Chart 5 (UNKNOWN hour) date_only 3-pillar guardrails across all 3 silos', () => {
      const c5 = CANONICAL_CHARTS[4]!;
      for (const silo of ALL_SILOS) {
        const { doc } = silo === 'nam-phai' ? namPhaiBuilt.get(c5.id)! : buildChart(c5, silo);
        expect(doc.schemaVersion).toBe(READING_DOCUMENT_SCHEMA_VERSION);
        expect(doc.mode, `chart5:${silo} mode`).toBe('date_only');
        expect(doc.chapters, `chart5:${silo} 0 chapters`).toEqual([]);
        expect(Object.keys(doc.palaceDetailsByBranch), `chart5:${silo} 0 palaceDetails`).toHaveLength(0);
        expect(doc.dateReading, `chart5:${silo} dateReading`).toBeDefined();
        expect(doc.dateReading!.pillars.map((p) => p.roleVi)).toEqual(['Năm', 'Tháng', 'Ngày']);
        expect(findForbiddenPiiKeys(doc), `chart5:${silo} zero PII`).toEqual([]);

        const serialized = JSON.stringify(doc);
        expect(serialized, `chart5:${silo} zero 12-palace claims`).not.toMatch(
          /cung\s+(?:Mệnh|Quan Lộc|Phu Thê|Tài Bạch|Điền Trạch|Phúc Đức)\s+(?:tại|ở|đóng)\s+(?:chi\s+)?(?:Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)/i,
        );
      }
    });

    it('guarantees zero rule-ID, line-number, raw-enum, or nested-paren leaks across all 5 charts × 3 silos', () => {
      const violations: string[] = [];

      for (const spec of CANONICAL_CHARTS) {
        const prose = collectAllConsumerProse(namPhaiBuilt.get(spec.id)!.doc).join('\n');
        for (const pat of HARD_LEAK_PATTERNS) {
          const m = prose.match(pat.re);
          if (m) violations.push(`nam-phai:${spec.id} leaked ${pat.name}: "${m[0]}"`);
        }
      }

      for (const spec of MULTISCHOOL_CHARTS) {
        for (const silo of ['toan-thu', 'bac-phai-phi-tinh'] as const) {
          const prose = collectAllConsumerProse(multiBuilt.get(`${spec.id}:${silo}`)!.doc).join('\n');
          for (const pat of HARD_LEAK_PATTERNS) {
            const m = prose.match(pat.re);
            if (m) violations.push(`${silo}:${spec.id} leaked ${pat.name}: "${m[0]}"`);
          }
        }
      }

      expect(violations, `Hard invariant leaks:\n${violations.join('\n')}`).toEqual([]);
    });

    it('keeps /api/chart/bundle wire JSON <= 245,000 B for Nam Phái & Toàn Thư (and <= 250,000 B for Bắc Phái) with zero PII leaks', async () => {
      const failures: string[] = [];

      // Nam Phái: all 5 canonical charts <= 245,000 B
      for (const spec of CANONICAL_CHARTS) {
        const { bytes, doc } = await fetchWireBundle(spec, 'nam-phai');
        expect(findForbiddenPiiKeys(doc), `nam-phai:${spec.id} PII`).toEqual([]);
        if (bytes > DEFAULT_WIRE_BUDGET_BYTES) {
          failures.push(`nam-phai:${spec.id} = ${bytes} B > ${DEFAULT_WIRE_BUDGET_BYTES} B`);
        }
      }

      // Toàn Thư: Charts 1, 2, 4 <= 245,000 B
      for (const spec of MULTISCHOOL_CHARTS) {
        const { bytes, doc } = await fetchWireBundle(spec, 'toan-thu');
        expect(findForbiddenPiiKeys(doc), `toan-thu:${spec.id} PII`).toEqual([]);
        if (bytes > DEFAULT_WIRE_BUDGET_BYTES) {
          failures.push(`toan-thu:${spec.id} = ${bytes} B > ${DEFAULT_WIRE_BUDGET_BYTES} B`);
        }
      }

      // Bắc Phái Phi Tinh: Charts 1, 2, 4 <= 250,000 B
      for (const spec of MULTISCHOOL_CHARTS) {
        const { bytes, doc } = await fetchWireBundle(spec, 'bac-phai-phi-tinh');
        expect(findForbiddenPiiKeys(doc), `bac-phai:${spec.id} PII`).toEqual([]);
        if (bytes > BAC_PHAI_WIRE_BUDGET_BYTES) {
          failures.push(`bac-phai:${spec.id} = ${bytes} B > ${BAC_PHAI_WIRE_BUDGET_BYTES} B`);
        }
      }

      expect(failures, `Wire payload budget exceeded:\n${failures.join('\n')}`).toEqual([]);
    }, 60_000);
  });
});
