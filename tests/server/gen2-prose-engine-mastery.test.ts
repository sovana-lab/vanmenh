import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  READING_CHAPTER_IDS,
  READING_DOCUMENT_SCHEMA_VERSION,
  type ReadingDocumentV2,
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
  buildReadingEvidencePacket,
  findForbiddenPiiKeys,
} from '../../api/_lib/readingEvidenceBuilder.js';
import { buildReadingDocumentV2 } from '../../shared/engine/composer/readingDocumentBuilder.js';

const FOURTEEN_MAJOR_STARS = [
  'Tử Vi',
  'Thiên Cơ',
  'Thái Dương',
  'Vũ Khúc',
  'Thiên Đồng',
  'Liêm Trinh',
  'Thiên Phủ',
  'Thái Âm',
  'Tham Lang',
  'Cự Môn',
  'Thiên Tướng',
  'Thiên Lương',
  'Thất Sát',
  'Phá Quân',
] as const;

const DQ5_LEAK_PATTERNS: ReadonlyArray<{ readonly name: string; readonly re: RegExp }> = [
  { name: 'section-number-muc', re: /\bmục\s+(?:\d+(?:\.\d+)+|[IVX]+\.\d+(?:\.\d+)*)/i },
  { name: 'corpus-line-id', re: /\bL\d{3,}\b/ },
  { name: 'corpus-tb-id', re: /\bTB-(?:II|III)\./i },
  { name: 'bracket-citation', re: /\[\[S\d+\]\]/ },
  { name: 'literal-undefined', re: /\bundefined\b/ },
  { name: 'literal-null', re: /\bnull\b/ },
  { name: 'safety-block-raw', re: /chặn an toàn nội dung/i },
  { name: 'internal-branch-policy', re: /không dùng nhánh Tý\/Ngọ/i },
  { name: 'broken-citation-paren', re: /\(\s*:/ },
  { name: 'doubled-cultural-scope', re: /Phạm vi văn hóa\s*:\s*Phạm vi văn hóa/i },
  { name: 'meta-tach-biet-quy-tac', re: /tách biệt với quy tắc dẫn nguồn/i },
  { name: 'meta-quy-tac-don-tuyen', re: /quy tắc đơn tuyến/i },
  { name: 'meta-chua-co-quy-tac', re: /chưa có quy tắc nguồn đã rà/i },
  { name: 'meta-nguon-khop', re: /_?Nguồn khớp\s*:/i },
  { name: 'meta-nguon-ghi-nhan', re: /\bNguồn ghi nhận\b/i },
  { name: 'meta-nguon-danh-gia', re: /\bNguồn đánh giá\b/i },
  { name: 'meta-nguon-mo-ta', re: /\bNguồn mô tả\b/i },
  { name: 'dump-cu-truc-tiep-cho-thay', re: /cư trực tiếp tại [^.\n]{1,60} cho thấy/i },
  { name: 'inline-source-clutter', re: /\((?:Tân Biên|Toàn Thư|Tử Bình Chân Thuyên)[^)]*\)/i },
];

const RETIRED_BARNUM_PHRASES: readonly string[] = [
  'rèn sở trường cốt lõi',
  'kiểm soát biên độ rủi ro',
  'dung hòa kỳ vọng và tôn trọng không gian riêng',
  'ưu tiên nhịp chắc từng chặng',
  'Rà soát tiến độ từng quý',
];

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
}

const CANONICAL_CHARTS: readonly CanonicalChartSpec[] = [
  {
    id: 'chart1-2006',
    label: 'Chart 1 (2006-08-31 01:45 M Thái Bình, age 20/21)',
    gender: 'male',
    year: 2006,
    month: 8,
    day: 31,
    hour: 1,
    minute: 45,
    birthLocation: 'Thái Bình',
  },
  {
    id: 'chart2-1995',
    label: 'Chart 2 (1995-06-15 10:00 M Hà Nội, age 31/32)',
    gender: 'male',
    year: 1995,
    month: 6,
    day: 15,
    hour: 10,
    minute: 0,
    birthLocation: 'Hà Nội',
  },
  {
    id: 'chart3-1968',
    label: 'Chart 3 (1968-03-12 00:30 M Sài Gòn UTC+8, age 59)',
    gender: 'male',
    year: 1968,
    month: 3,
    day: 12,
    hour: 0,
    minute: 30,
    birthLocation: 'TP. Hồ Chí Minh',
  },
  {
    id: 'chart4-1990',
    label: 'Chart 4 (1990-11-22 21:30 F Sài Gòn, age 36/37)',
    gender: 'female',
    year: 1990,
    month: 11,
    day: 22,
    hour: 21,
    minute: 30,
    birthLocation: 'TP. Hồ Chí Minh',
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

function makeBirthInput(spec: CanonicalChartSpec) {
  const hourCertaintyMode = spec.hourCertaintyMode ?? 'EXACT_TIME';
  return {
    id: `gen2-${spec.id}`,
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

function collectConsumerProseStrings(doc: ReadingDocumentV2): string[] {
  const out: string[] = [];
  const push = (s: string | undefined | null) => {
    if (typeof s === 'string' && s.trim().length > 0) out.push(s);
  };
  push(doc.hero.headlineVi);
  push(doc.hero.subtitleVi);
  push(doc.hero.chartBasisMetaVi);
  push(doc.hero.thanSummaryVi);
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
      push(ch.baziBlock.summaryVi);
      push(ch.baziBlock.practicalShiftVi);
      push(ch.baziBlock.dieuHauNoteVi);
    }
    push(ch.practicalImplicationVi);
    for (const b of ch.guidanceBulletsVi ?? []) push(b);
    push(ch.culturalScopeNoteVi);
    push(ch.abstentionVi);
  }

  for (const detail of Object.values(doc.palaceDetailsByBranch)) {
    push(detail.vcdNoticeVi);
    push(detail.culturalScopeNoteVi);
    for (const n of detail.notes) {
      push(n.meaningVi);
      push(n.practicalCueVi);
    }
  }

  if (doc.dateReading) {
    push(doc.dateReading.dayMasterVi);
    for (const n of doc.dateReading.dayOnlyBaziNotesVi) push(n);
    push(doc.dateReading.hourRectificationHintVi);
    for (const item of doc.dateReading.tanBienBirthContext?.items ?? []) {
      push(item.meaningVi);
    }
  }

  return out;
}

function chapterFullText(ch: ReadingDocumentV2['chapters'][number]): string {
  return [
    ch.leadParagraphVi,
    ...(ch.sections ?? []).flatMap((s) => [s.headingVi, s.bodyVi, ...(s.highlightsVi ?? [])]),
    ch.baziBlock?.summaryVi ?? '',
    ch.baziBlock?.practicalShiftVi ?? '',
    ch.baziBlock?.dieuHauNoteVi ?? '',
    ch.practicalImplicationVi,
    ...(ch.guidanceBulletsVi ?? []),
    ch.culturalScopeNoteVi ?? '',
    ch.abstentionVi ?? '',
  ].join('\n');
}

describe('Gen-2 Prose Engine Mastery — 8 Mandatory Classical, Structural & Literary Fixes', () => {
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
  // Fix 1 [P0 / DQ1]: Multi-layer Tứ Hóa separation + resident Hạn sát tinh
  // =========================================================================
  it('Fix 1 (DQ1): Đại Hạn Tứ Hóa strictly follows active Đại Hạn palace stem, separates Bản Mệnh/Đại Hạn/Lưu Niên, detects multi-layer collisions, and surfaces resident Hạn sát tinh', () => {
    // 1a. Charts 2, 3, 4 have Đại Hạn stems strictly DIFFERENT from both birth year & 2026 Lưu Niên Bính:
    // Assert layer + stem + transform + host star + palace together so swapping ĐH & LN fails immediately!
    // Chart 2: ĐH Phu Thê (Đinh Hợi) -> Thái Âm Hóa Lộc @ Mệnh, Cự Môn Hóa Kỵ @ Phúc Đức; LN 2026 (Bính Ngọ) -> Thiên Đồng Hóa Lộc @ Phu Thê, Liêm Trinh Hóa Kỵ @ Tật Ách
    const c2Annual = chapterFullText(built.get('chart2-1995')!.doc.chapters.find((c) => c.id === 'theo-nam')!);
    expect(c2Annual, 'Chart 2 ĐH Đinh Hợi transforms in Đại Hạn layer').toMatch(
      /Tứ Hóa Đại Hạn\s*\(can Đinh[^)]*\)[^.\n]*Thái Âm Hóa Lộc tại Mệnh[^.\n]*Cự Môn Hóa Kỵ tại Phúc Đức/,
    );
    expect(c2Annual, 'Chart 2 LN Bính Ngọ transforms in Lưu Niên layer').toMatch(
      /Tứ Hóa Lưu Niên 2026\s*\(Bính Ngọ\)[^.\n]*Thiên Đồng Hóa Lộc tại Phu Thê[^.\n]*Liêm Trinh Hóa Kỵ tại Tật Ách/,
    );

    // Chart 3: ĐH Nô Bộc (Canh Thân) -> Thái Dương Hóa Lộc @ Phúc Đức, Thái Âm Hóa Kỵ @ Thiên Di; LN 2026 (Bính Ngọ) -> Thiên Đồng Hóa Lộc @ Mệnh, Liêm Trinh Hóa Kỵ @ Tử Tức
    const c3Annual = chapterFullText(built.get('chart3-1968')!.doc.chapters.find((c) => c.id === 'theo-nam')!);
    expect(c3Annual, 'Chart 3 ĐH Canh Thân transforms in Đại Hạn layer').toMatch(
      /Tứ Hóa Đại Hạn\s*\(can Canh[^)]*\)[^.\n]*Thái Dương Hóa Lộc tại Phúc Đức[^.\n]*Thái Âm Hóa Kỵ tại Thiên Di/,
    );
    expect(c3Annual, 'Chart 3 LN Bính Ngọ transforms in Lưu Niên layer').toMatch(
      /Tứ Hóa Lưu Niên 2026\s*\(Bính Ngọ\)[^.\n]*Thiên Đồng Hóa Lộc tại Mệnh[^.\n]*Liêm Trinh Hóa Kỵ tại Tử Tức/,
    );

    // Chart 4: ĐH Tử Tức (Ất Dậu) + resident Kình Dương (Hãm), LN Bính Ngọ Liêm Trinh Hóa Kỵ at Thiên Di Ngọ
    const c4Annual = chapterFullText(built.get('chart4-1990')!.doc.chapters.find((c) => c.id === 'theo-nam')!);
    expect(c4Annual, 'Chart 4 resident Kình Dương at Đại Hạn Tử Tức Dậu').toContain('Kình Dương');
    expect(c4Annual, 'Chart 4 ĐH Ất Dậu transforms in Đại Hạn layer').toMatch(
      /Tứ Hóa Đại Hạn\s*\(can Ất[^)]*\)[^.\n]*Thiên Cơ Hóa Lộc tại Phụ Mẫu[^.\n]*Thái Âm Hóa Kỵ tại Điền Trạch/,
    );
    expect(c4Annual, 'Chart 4 LN Bính Ngọ transforms in Lưu Niên layer').toMatch(
      /Tứ Hóa Lưu Niên 2026\s*\(Bính Ngọ\)[^.\n]*Thiên Đồng Hóa Lộc tại Tử Tức[^.\n]*Liêm Trinh Hóa Kỵ tại Thiên Di/,
    );

    // 1b. Chart 1 (2006-08-31 Bính Tuất): Ngũ Hổ Độn for Bính -> Thân = Bính (genuinely coincides with Bản Mệnh & LN 2026 Bính)
    // Must report Liêm Trinh Hóa Kỵ and recognize multi-layer collision / coincidence on Liêm Trinh at Mệnh Mùi!
    const c1Annual = chapterFullText(built.get('chart1-2006')!.doc.chapters.find((c) => c.id === 'theo-nam')!);
    expect(c1Annual, 'Chart 1 Liêm Trinh Hóa Kỵ').toMatch(/Liêm Trinh/);
    expect(c1Annual, 'Chart 1 multi-layer collision or coincidence').toMatch(/Song Kỵ|Trùng Kỵ|chồng|trùng|cộng hưởng|kép/i);

    // 1c. Counterfactual proof: if active Đại Hạn palace stem is Giáp (Liêm Lộc · Phá Quyền · Vũ Khoa · Dương Kỵ),
    // Đại Hạn Tứ Hóa MUST reflect Giáp (Thái Dương Hóa Kỵ) and NEVER substitute Lưu Niên Bính (Thiên Cơ Hóa Quyền) as Đại Hạn!
    const c1Bundle = built.get('chart1-2006')!.bundle;
    const sheet = c1Bundle.activeSheet;
    const dhBranch = sheet.luuNienSummary.activeDaiHanPalaceBranch as number;
    const syntheticDoc = buildReadingDocumentV2({
      silo: 'nam-phai',
      hourKnown: true,
      hourCertaintyMode: 'EXACT_TIME',
      targetYear: 2026,
      palacesByBranch: sheet.palacesByBranch,
      menhBranch: sheet.menhBranch,
      thanBranch: sheet.thanBranch,
      lunarMonth: 7,
      annual: { ...sheet.luuNienSummary, targetYear: 2026 },
      timing: {
        nominalAge: 21,
        daiHanPalaceBranch: dhBranch,
        daiHanPalaceName: 'Phụ Mẫu',
        daiHanBranchVi: 'Thân',
        daiHanStemVi: 'Giáp',
        daiHanStartAge: 14,
        daiHanEndAge: 23,
        banMenhSihua: [
          { transformVi: 'Hóa Lộc', starName: 'Thiên Đồng', branchIndex: 10, branchVi: 'Tuất', palaceName: 'Điền Trạch' },
          { transformVi: 'Hóa Quyền', starName: 'Thiên Cơ', branchIndex: 2, branchVi: 'Dần', palaceName: 'Tật Ách' },
          { transformVi: 'Hóa Khoa', starName: 'Văn Xương', branchIndex: 9, branchVi: 'Dậu', palaceName: 'Phúc Đức' },
          { transformVi: 'Hóa Kỵ', starName: 'Liêm Trinh', branchIndex: 7, branchVi: 'Mùi', palaceName: 'Mệnh' },
        ],
        daiHanSihua: [
          { transformVi: 'Hóa Lộc', starName: 'Liêm Trinh', branchIndex: 7, branchVi: 'Mùi', palaceName: 'Mệnh' },
          { transformVi: 'Hóa Quyền', starName: 'Phá Quân', branchIndex: 11, branchVi: 'Hợi', palaceName: 'Quan Lộc' },
          { transformVi: 'Hóa Khoa', starName: 'Vũ Khúc', branchIndex: 11, branchVi: 'Hợi', palaceName: 'Quan Lộc' },
          { transformVi: 'Hóa Kỵ', starName: 'Thái Dương', branchIndex: 0, branchVi: 'Tý', palaceName: 'Nô Bộc' },
        ],
        luuNienSihua: [
          { transformVi: 'Hóa Lộc', starName: 'Thiên Đồng', branchIndex: 10, branchVi: 'Tuất', palaceName: 'Điền Trạch' },
          { transformVi: 'Hóa Quyền', starName: 'Thiên Cơ', branchIndex: 2, branchVi: 'Dần', palaceName: 'Tật Ách' },
          { transformVi: 'Hóa Khoa', starName: 'Văn Xương', branchIndex: 9, branchVi: 'Dậu', palaceName: 'Phúc Đức' },
          { transformVi: 'Hóa Kỵ', starName: 'Liêm Trinh', branchIndex: 7, branchVi: 'Mùi', palaceName: 'Mệnh' },
        ],
      },
      bazi: c1Bundle.bazi,
    });
    const synAnnual = chapterFullText(syntheticDoc.chapters.find((c) => c.id === 'theo-nam')!);
    expect(synAnnual, 'Counterfactual Giáp Đại Hạn must name Thái Dương Hóa Kỵ').toMatch(/Thái Dương[\s\S]{0,40}Hóa Kỵ|Hóa Kỵ[\s\S]{0,40}Thái Dương/);
    expect(synAnnual, 'Counterfactual Giáp Đại Hạn must NOT mislabel Thiên Cơ Hóa Quyền as Đại Hạn Tứ Hóa').not.toMatch(/Tứ Hóa Đại Hạn[^.\n]*Thiên Cơ/);
  });

  // =========================================================================
  // Fix 2 [P0 / DQ1]: Strict 14 Chính tinh taxonomy & preserve (Hóa Kỵ)
  // =========================================================================
  it('Fix 2 (DQ1): 0 Chính tinh inside Phụ tinh / Cát tinh / Sát-bại tinh lists, (Hóa Kỵ) never stripped to blame benign host stars, and Chart 3 Thiên Phủ never falsely claims clean Tam Phương', () => {
    const majorPattern = FOURTEEN_MAJOR_STARS.join('|');
    // Match list items after `:` separator as well (catches `Phụ tinh: Vũ Khúc`), while allowing valid Tứ Hóa host notation
    const majorInAuxListRe = new RegExp(
      `(?:Phụ tinh(?:\\s+(?:nâng đỡ|trợ lực[^:.\\n]{0,30}|sát\\/bại[^:.\\n]{0,30}|cát tinh))?|Cát tinh|Sát\\/bại tinh|Sát–bại tinh)\\s*:?[^.\\n;]{0,120}\\b(?:${majorPattern})\\b(?!\\s*(?:\\()?Hóa\\s+(?:Lộc|Quyền|Khoa|Kỵ))`,
      'i',
    );
    // Positive & negative self-controls for taxonomy regex
    expect('Phụ tinh nâng đỡ: Vũ Khúc, Văn Xương.').toMatch(majorInAuxListRe);
    expect('Tứ Hóa bản mệnh trục Quan Lộc: Vũ Khúc (Hóa Quyền).').not.toMatch(majorInAuxListRe);
    const strippedHostBlameRe = new RegExp(
      `(?:áp lực từ|ma sát từ|sát tinh|cản trở từ)[^.\\n]{0,40}\\b(?:Thiên Cơ|Thái Âm|Thái Dương|Thiên Đồng|Thiên Lương|Vũ Khúc)\\b(?!\\s*(?:\\()?Hóa\\s+Kỵ)`,
      'i',
    );

    for (const spec of CANONICAL_CHARTS.slice(0, 4)) {
      const { doc } = built.get(spec.id)!;
      for (const ch of doc.chapters) {
        const text = chapterFullText(ch);
        const auxMatch = text.match(majorInAuxListRe);
        expect(auxMatch, `${spec.id}:${ch.id} major star leaked into Phụ/Cát/Sát list: ${auxMatch?.[0]}`).toBeNull();

        for (const bullet of ch.guidanceBulletsVi ?? []) {
          const blameMatch = bullet.match(strippedHostBlameRe);
          expect(blameMatch, `${spec.id}:${ch.id} stripped Hóa Kỵ blaming host star: ${bullet}`).toBeNull();
        }
      }
    }

    // Chart 3 Nô Bộc Thân (Thiên Phủ): Tam Phương has Tuần (Dần), Triệt (Tý), Hỏa Tinh (Dần), Đà La (Thìn)
    const c3Strings = collectConsumerProseStrings(built.get('chart3-1968')!.doc).join('\n');
    expect(c3Strings, 'Chart 3 Thiên Phủ must NOT falsely claim clean Tam Phương').not.toMatch(
      /Thiên Phủ[^.\n]{0,120}sạch Tam Không và sát tinh/i,
    );

    // Chart 4 Phu Thê Tuất has Vũ Khúc (Miếu, Hóa Quyền) + Tuần Trung — bright Miếu star, NOT Hãm/Sát/Kỵ!
    const c4Love = chapterFullText(built.get('chart4-1990')!.doc.chapters.find((c) => c.id === 'tinh-cam')!);
    expect(c4Love, 'Chart 4 Phu Thê Vũ Khúc (Miếu) must NOT describe Tuần Trung as checking Hãm/Sát/Kỵ').not.toMatch(
      /Hãm\/Sát\/Kỵ/i,
    );
  });

  // =========================================================================
  // Fix 3 [P0 / DQ5]: Zero corpus, safety, citation & meta leaks on ALL 5 charts
  // =========================================================================
  it('Fix 3 (DQ5): 0 internal corpus, safety, citation, meta, or PII leaks across ALL 5 canonical charts', () => {
    for (const spec of CANONICAL_CHARTS) {
      const { doc } = built.get(spec.id)!;
      expect(doc.schemaVersion, spec.id).toBe(READING_DOCUMENT_SCHEMA_VERSION);
      expect(findForbiddenPiiKeys(doc), `${spec.id} PII keys`).toEqual([]);

      const serialized = JSON.stringify(doc);
      expect(serialized, `${spec.id} name leak`).not.toContain(`Kiểm Thử ${spec.id}`);

      const strings = collectConsumerProseStrings(doc);
      const joined = strings.join('\n');
      for (const pat of DQ5_LEAK_PATTERNS) {
        const m = joined.match(pat.re);
        expect(m, `${spec.id} leaked [${pat.name}]: ${m?.[0]}`).toBeNull();
      }

      for (const str of strings) {
        const opens = (str.match(/\(/g) ?? []).length;
        const closes = (str.match(/\)/g) ?? []).length;
        expect(opens, `${spec.id} unbalanced parens in: ${str.slice(0, 120)}`).toBe(closes);
      }
    }
  });

  // =========================================================================
  // Fix 4 [P0 / Bát Tự]: Chart 2 consistency, Chart 3 Tỵ vs Mão, activeDaiVan
  // =========================================================================
  it('Fix 4 (Bát Tự): Chart 2 consistent across Ch 1–6, Chart 3 Tỵ vs Ất Mão never called clashing/interacting, and activeDaiVan wired on Charts 1, 3, 4', () => {
    // 4a. Chart 2 (1995-06-15): Bát Tự Kiến Lộc thấu Chính Quan consistent across Ch 1/2/3 (steady) and Ch 6 (friction)
    const { bundle: c2Bundle, doc: c2Doc } = built.get('chart2-1995')!;
    const c2BanThanPkt = buildReadingEvidencePacket(c2Bundle, 'ban-than');
    const c2NghePkt = buildReadingEvidencePacket(c2Bundle, 'nghe-nghiep');
    const c2TaiDienPkt = buildReadingEvidencePacket(c2Bundle, 'tai-dien');
    expect(c2BanThanPkt.crossCheck?.baziDirection, 'Chart 2 Ch 1 Bát Tự must be steady').toBe('steady');
    expect(c2NghePkt.crossCheck?.baziDirection, 'Chart 2 Ch 2 Bát Tự must be steady').toBe('steady');
    expect(c2TaiDienPkt.crossCheck?.baziDirection, 'Chart 2 Ch 3 Bát Tự must be steady').toBe('steady');

    const c2OtherBazi = c2Doc.chapters
      .filter((c) => ['nghe', 'tai-dien', 'theo-nam'].includes(c.id))
      .map((c) => `${c.id}: ${c.baziBlock?.summaryVi ?? ''}`);
    for (const text of c2OtherBazi) {
      expect(text, `Chart 2 contradiction in ${text}`).not.toMatch(/chưa đủ điều kiện thành cách/i);
    }
    // Also Chart 2 Bát Tự across Ch 1/2/3/6 should NOT repeat identical abstention boilerplate
    const c2BaziSummaries = c2Doc.chapters
      .filter((c) => c.id !== 'tat-ach')
      .map((c) => c.baziBlock?.summaryVi ?? '');
    expect(new Set(c2BaziSummaries).size, 'Chart 2 Bát Tự chapter summaries must be distinct').toBeGreaterThanOrEqual(4);

    // 4b. Chart 3 (1968-03-12, Day Tân Tỵ, Month Ất Mão): Tỵ and Mão have ZERO classical branch relation!
    const c3Love = built.get('chart3-1968')!.doc.chapters.find((c) => c.id === 'tinh-cam')!;
    const c3LoveText = chapterFullText(c3Love);
    expect(c3LoveText, 'Chart 3 Ch 4 must NOT claim Tỵ interacts with Ất Mão').not.toMatch(
      /chi ngày Tỵ[^.\n]{0,60}(?:Ất Mão|Mão)[^.\n]{0,60}(?:tương tác phức hợp|xung|hợp|hình|hại|phá)/i,
    );
    expect(c3LoveText, 'Chart 3 Ch 4 must NOT claim Mão-Tỵ pair-first clash').not.toMatch(
      /(?:Mão[–-]Tỵ|Tỵ[–-]Mão)[^.\n]{0,40}(?:xung|hợp|hình|hại|phá)/i,
    );
    expect(c3LoveText, 'Chart 3 Ch 4 must NOT claim relation-first Mão-Tỵ clash').not.toMatch(
      /(?:xung|hợp|hình|hại|phá)[^.\n]{0,25}(?:Mão[–-]Tỵ|Tỵ[–-]Mão)/i,
    );
    // Legitimate Tý–Mão (month–hour) and Tỵ–Thân (day–year) relations remain present in the same block
    expect(c3LoveText, 'Chart 3 Ch 4 retains legitimate Tỵ–Thân & Tý–Mão relations').toMatch(/Tỵ–Thân[\s\S]*Tý–Mão/);

    // 4c. activeDaiVan wired into Bát Tự / Annual reading on Charts 1, 3, 4
    const c1Full = collectConsumerProseStrings(built.get('chart1-2006')!.doc).join('\n');
    expect(c1Full, 'Chart 1 Bát Tự Đại Vận Mậu Tuất').toContain('Mậu Tuất');

    const c3Full = collectConsumerProseStrings(built.get('chart3-1968')!.doc).join('\n');
    expect(c3Full, 'Chart 3 Bát Tự Đại Vận Tân Dậu').toContain('Tân Dậu');

    const c4Full = collectConsumerProseStrings(built.get('chart4-1990')!.doc).join('\n');
    expect(c4Full, 'Chart 4 Bát Tự Đại Vận Quý Mùi').toContain('Quý Mùi');
  });

  // =========================================================================
  // Fix 5 & 7 [P1]: Age calibration (20 vs 59), zero verbatim echoes, zero Barnum bullets
  // =========================================================================
  it('Fix 5 & 7 (Unity & Craft): age 20 vs age 59 guidance genuinely distinct, 0 verbatim 3x/4x/5x paragraph or rule echoes, 0 retired Barnum bullets', () => {
    const c1Doc = built.get('chart1-2006')!.doc;
    const c3Doc = built.get('chart3-1968')!.doc;

    // Age 59 (Chart 3) NEVER gets youth guidance clichés
    const c3All = collectConsumerProseStrings(c3Doc).join('\n');
    expect(c3All, 'Age 59 must NOT get youth career cliché').not.toMatch(/giai đoạn đầu tích lũy kỹ năng/i);
    expect(c3All, 'Age 59 must NOT get youth marriage cliché').not.toMatch(/tránh đốt cháy giai đoạn/i);
    expect(c3All, 'Age 59 must NOT get học nghề youth framing').not.toMatch(/nền tảng học nghề/i);

    // Age 20 vs Age 59 guidance bullets must have high divergence
    const c1Bullets = new Set(c1Doc.chapters.flatMap((c) => c.guidanceBulletsVi ?? []));
    const c3Bullets = new Set(c3Doc.chapters.flatMap((c) => c.guidanceBulletsVi ?? []));
    const sharedBullets = [...c1Bullets].filter((b) => c3Bullets.has(b));
    expect(sharedBullets.length, `Age 20 vs Age 59 shared verbatim bullets: ${sharedBullets.join(' | ')}`).toBeLessThanOrEqual(2);

    // Controlled paired age-calibration proof: identical chart evidence, only nominalAge 21 vs 59 changes!
    const c1Bundle = built.get('chart1-2006')!.bundle;
    const c1Sheet = c1Bundle.activeSheet;
    const baseTiming = {
      daiHanPalaceBranch: c1Sheet.luuNienSummary.activeDaiHanPalaceBranch,
      daiHanPalaceName: 'Phụ Mẫu',
      daiHanBranchVi: 'Thân',
      daiHanStemVi: 'Bính',
      daiHanStartAge: 14,
      daiHanEndAge: 23,
    };
    const youthSameChart = buildReadingDocumentV2({
      silo: 'nam-phai',
      hourKnown: true,
      hourCertaintyMode: 'EXACT_TIME',
      targetYear: 2026,
      palacesByBranch: c1Sheet.palacesByBranch,
      menhBranch: c1Sheet.menhBranch,
      thanBranch: c1Sheet.thanBranch,
      lunarMonth: 7,
      annual: { ...c1Sheet.luuNienSummary, nominalAge: 21 },
      timing: { ...baseTiming, nominalAge: 21 },
      bazi: c1Bundle.bazi,
    });
    const matureSameChart = buildReadingDocumentV2({
      silo: 'nam-phai',
      hourKnown: true,
      hourCertaintyMode: 'EXACT_TIME',
      targetYear: 2026,
      palacesByBranch: c1Sheet.palacesByBranch,
      menhBranch: c1Sheet.menhBranch,
      thanBranch: c1Sheet.thanBranch,
      lunarMonth: 7,
      annual: { ...c1Sheet.luuNienSummary, nominalAge: 59 },
      timing: { ...baseTiming, nominalAge: 59 },
      bazi: c1Bundle.bazi,
    });
    const youthBanThanBullets = youthSameChart.chapters.find((c) => c.id === 'ban-than')!.guidanceBulletsVi!;
    const matureBanThanBullets = matureSameChart.chapters.find((c) => c.id === 'ban-than')!.guidanceBulletsVi!;
    expect(youthBanThanBullets[0]).not.toBe(matureBanThanBullets[0]);
    expect(matureSameChart.chapters.flatMap((c) => c.guidanceBulletsVi ?? []).join('\n')).not.toMatch(
      /trước tuổi 25|học nghề/i,
    );

    for (const spec of CANONICAL_CHARTS.slice(0, 4)) {
      const { doc } = built.get(spec.id)!;
      const allText = collectConsumerProseStrings(doc).join('\n');

      // Zero broken Vietnamese syntax from rule-stitching or truncated Tam Hợp wings
      expect(allText, `${spec.id} broken rule-stitching`).not.toMatch(
        /(?:mang đến|tạo nên)\s+(?:bố cục này lưu ý|cấu trúc sao (?:cho thấy|nêu rõ)|về quản lý tiền bạc)/i,
      );
      expect(allText, `${spec.id} truncated Tam Hợp clause`).not.toMatch(
        /trong khi hai cánh tam hợp [^.,\n]+ Vô Chính Diệu\./i,
      );

      // Zero retired Barnum bullets
      for (const barnum of RETIRED_BARNUM_PHRASES) {
        expect(allText, `${spec.id} contains retired Barnum phrase "${barnum}"`).not.toContain(barnum);
      }

      // "Nền cục chung ghi nhận" must NOT repeat across multiple chapters
      const menhCucRepeats = (allText.match(/Nền cục chung ghi nhận/gi) ?? []).length;
      expect(menhCucRepeats, `${spec.id} repeated "Nền cục chung ghi nhận" ${menhCucRepeats}x`).toBeLessThanOrEqual(1);

      // Timing sections across chapters must NOT be verbatim copies of each other
      const timingBodies = doc.chapters
        .map((c) => c.sections?.find((s) => s.kind === 'timing')?.bodyVi.trim() ?? '')
        .filter((s) => s.length > 0);
      expect(new Set(timingBodies).size, `${spec.id} timing section bodies must be distinct across chapters`).toBe(
        timingBodies.length,
      );

      // No identical >= 70-char sentence echoed >= 3 times across all chapters
      const sentenceCounts = new Map<string, number>();
      for (const ch of doc.chapters) {
        const sentences = chapterFullText(ch)
          .split(/(?<=[.!?])\s+|\n+/)
          .map((s) => s.replace(/\s+/g, ' ').trim())
          .filter((s) => s.length >= 70);
        for (const s of sentences) {
          sentenceCounts.set(s, (sentenceCounts.get(s) ?? 0) + 1);
        }
      }
      const echoed = [...sentenceCounts.entries()].filter(([, count]) => count >= 3);
      expect(echoed, `${spec.id} verbatim >=3x echoed sentences: ${JSON.stringify(echoed)}`).toEqual([]);
    }
  });

  // =========================================================================
  // Fix 6 & 8: VCD discipline, Unknown-hour guard, Word count & <= 250 KB payload budget
  // =========================================================================
  it('Fix 6 & 8: VCD discipline, strict date_only unknown-hour guard, high-signal word counts, and /api/chart/bundle <= 250,000 B across all 5 canonical charts', async () => {
    // Word counts on 4 full charts: high-signal, zero padding
    for (const spec of CANONICAL_CHARTS.slice(0, 4)) {
      const { doc } = built.get(spec.id)!;
      expect(doc.mode, spec.id).toBe('full_6_chapters');
      expect(doc.chapters.map((c) => c.id), spec.id).toEqual([...READING_CHAPTER_IDS]);
      const totalWords = doc.chapters.reduce((sum, ch) => sum + ch.wordCount, 0);
      expect(totalWords, `${spec.id} totalWords=${totalWords}`).toBeGreaterThanOrEqual(2500);
      expect(totalWords, `${spec.id} totalWords=${totalWords}`).toBeLessThanOrEqual(4200);
    }

    // VCD borrowed-star discipline on Chart 1 (Phúc Đức Dậu & Phụ Mẫu Thân are Vô Chính Diệu)
    const c1Doc = built.get('chart1-2006')!.doc;
    const c1BanThan = c1Doc.chapters.find((c) => c.id === 'ban-than')!;
    const c1Annual = c1Doc.chapters.find((c) => c.id === 'theo-nam')!;
    expect(c1BanThan.leadParagraphVi).toContain('Vô Chính Diệu');
    expect(c1BanThan.leadParagraphVi).toMatch(/mượn chiếu[\s\S]*không tính như chính tinh cư trực tiếp/i);
    expect(c1Annual.leadParagraphVi).toMatch(/Phụ Mẫu[^.]*Vô Chính Diệu/i);
    expect(c1Annual.leadParagraphVi).toMatch(/mượn chiếu[\s\S]*không tính như chính tinh cư trực tiếp/i);
    expect(c1Annual.leadParagraphVi).not.toMatch(/Phụ Mẫu[^.]*có\s+Thiên Cơ/i);

    // Unknown hour Chart 5 strict date_only
    const c5Doc = built.get('chart5-unknown')!.doc;
    expect(c5Doc.mode).toBe('date_only');
    expect(c5Doc.chapters).toEqual([]);
    expect(c5Doc.dateReading?.pillars).toHaveLength(3);

    // Payload budget <= 250,000 B via /api/chart/bundle across all 5 canonical charts
    // Pin default slim profile (enableEnhanceToken: false) and clear TURNSTILE_SECRET cleanly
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
