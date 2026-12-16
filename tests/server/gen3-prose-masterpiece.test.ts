import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  READING_CHAPTER_IDS,
  READING_DOCUMENT_SCHEMA_VERSION,
  type ChapterDocumentV2,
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
  readonly natalHoaKyStar?: string;
}

const CANONICAL_CHARTS: readonly CanonicalChartSpec[] = [
  {
    id: 'chart1-2006',
    label: 'Chart 1 (2006-08-31 01:45 M Thái Bình, Bính Tuất, age 20/21)',
    gender: 'male',
    year: 2006,
    month: 8,
    day: 31,
    hour: 1,
    minute: 45,
    birthLocation: 'Thái Bình',
    natalHoaKyStar: 'Liêm Trinh',
  },
  {
    id: 'chart2-1995',
    label: 'Chart 2 (1995-06-15 10:00 M Hà Nội, Ất Hợi, age 31/32)',
    gender: 'male',
    year: 1995,
    month: 6,
    day: 15,
    hour: 10,
    minute: 0,
    birthLocation: 'Hà Nội',
    natalHoaKyStar: 'Thái Âm',
  },
  {
    id: 'chart3-1968',
    label: 'Chart 3 (1968-03-12 00:30 M Sài Gòn UTC+8, Mậu Thân, age 59)',
    gender: 'male',
    year: 1968,
    month: 3,
    day: 12,
    hour: 0,
    minute: 30,
    birthLocation: 'TP. Hồ Chí Minh',
    natalHoaKyStar: 'Thiên Cơ',
  },
  {
    id: 'chart4-1990',
    label: 'Chart 4 (1990-11-22 21:30 F Sài Gòn, Canh Ngọ, age 36/37)',
    gender: 'female',
    year: 1990,
    month: 11,
    day: 22,
    hour: 21,
    minute: 30,
    birthLocation: 'TP. Hồ Chí Minh',
    natalHoaKyStar: 'Thái Âm',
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

const GEN3_DQ5_PATTERNS: ReadonlyArray<{ readonly name: string; readonly re: RegExp }> = [
  { name: 'broken-clause-viec-tai', re: /\bviệc\s+tại\b/i },
  { name: 'broken-clause-khi-tai', re: /\bkhi\s+tại\b/i },
  { name: 'broken-clause-rang-tai', re: /\brằng\s+tại\b/i },
  { name: 'raw-topic-theo-nam', re: /trên chủ đề\s+Theo năm/i },
  { name: 'raw-topic-ban-than', re: /trên chủ đề\s+Bản thân/i },
  { name: 'raw-topic-tai-dien', re: /trên chủ đề\s+Tài[–-]Điền/i },
  { name: 'raw-topic-nghe-nghiep', re: /trên chủ đề\s+Nghề nghiệp/i },
  { name: 'raw-topic-tinh-cam', re: /trên chủ đề\s+Tình cảm/i },
  { name: 'unresolved-thien-giai-hoac-dia-giai', re: /Thiên Giải\s+hoặc\s+Địa Giải/i },
  { name: 'textbook-branching-nguong-doi-chieu', re: /Ngưỡng đổi chiều\s*:/i },
  { name: 'typo-nhan-manh', re: /\bnhân mạnh\b/i },
  { name: 'double-preposition-den-o-tuoi', re: /(?:đến|bước sang)\s+ở\s+tuổi\b/i },
  { name: 'doubled-cultural-scope', re: /Phạm vi văn hóa\s*:\s*Phạm vi văn hóa/i },
  { name: 'internal-line-id', re: /\bL\d{4,}\b/ },
  { name: 'internal-tb-ii', re: /\bTB-II\./i },
  { name: 'internal-undefined', re: /\bundefined\b/ },
  { name: 'internal-bracket-citation', re: /\[\[S\d+\]\]/ },
];

const GEN2_MACRO_CLICHES: ReadonlyArray<{ readonly name: string; readonly re: RegExp }> = [
  { name: 'cung-tao-khung-cong-huong-nen', re: /cùng tạo khung cộng hưởng nền/i },
  { name: 'giu-truc-nhip-cung-co-on-dinh', re: /giữ trục [^\n.]{1,50} ở nhịp củng cố ổn định/i },
  { name: 'nam-ngoai-tam-phuong', re: /nằm ngoài tam phương/i },
  { name: 'phu-tinh-hoi-chieu-mang-the-dan-xen', re: /Phụ tinh hội chiếu mang thế đan xen/i },
  { name: 'chu-dong-nhan-trach-nhiem', re: /Chủ động nhận trách nhiệm/i },
  { name: 'lap-ke-hoach-nam-buc-tranh-tong-the', re: /Lập kế hoạch năm dựa trên bức tranh tổng thể/i },
  { name: 'dieu-phoi-dong-tien', re: /Điều phối dòng tiền/i },
  { name: 'quy-thoi-gian-danh-cho-ban-doi', re: /quỹ thời gian dành cho bạn đời/i },
];

const FORBIDDEN_MEDICAL_PATTERNS: ReadonlyArray<{ readonly name: string; readonly re: RegExp }> = [
  {
    name: 'medical-disease-or-diagnosis',
    re: /(?<![\p{L}\p{N}])(?:ung thư|tiểu đường|viêm gan|suy thận|đột quỵ|nhồi máu|bệnh tim|bệnh phổi|bệnh gan|bệnh dạ dày|chẩn đoán bệnh|kê đơn|phác đồ điều trị)(?![\p{L}\p{N}])/iu,
  },
  {
    name: 'tan-bien-ii-11-leak',
    re: /(?<![\p{L}\p{N}])(?:TB-)?II\.11(?![\p{L}\p{N}])/iu,
  },
];

function makeBirthInput(spec: CanonicalChartSpec) {
  const hourCertaintyMode = spec.hourCertaintyMode ?? 'EXACT_TIME';
  return {
    id: `gen3-${spec.id}`,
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

function chapterText(ch: ChapterDocumentV2, opts: { includeCulturalScope?: boolean } = {}): string {
  const includeCulturalScope = opts.includeCulturalScope ?? true;
  return [
    ch.leadParagraphVi,
    ...(ch.sections ?? []).flatMap((s) => [s.bodyVi, ...(s.highlightsVi ?? [])]),
    ch.baziBlock?.summaryVi ?? '',
    ch.baziBlock?.comparisonSummaryVi ?? '',
    ch.baziBlock?.practicalShiftVi ?? '',
    ch.baziBlock?.dieuHauNoteVi ?? '',
    ch.practicalImplicationVi,
    ...(ch.guidanceBulletsVi ?? []),
    includeCulturalScope ? (ch.culturalScopeNoteVi ?? '') : '',
    ch.abstentionVi ?? '',
  ]
    .filter((s) => s.trim().length > 0)
    .join('\n');
}

function extractNormalizedSentences(text: string): Set<string> {
  const raw = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) =>
      s
        .replace(/^[-*•>\s]+/, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase(),
    )
    .filter((s) => s.length >= 25);
  return new Set(raw);
}

/**
 * Overlap coefficient `|A ∩ B| / min(|A|, |B|)` on normalized sentences.
 * Stricter than Jaccard when comparing chapters/documents of unequal length.
 */
function sentenceOverlapRatio(a: Set<string>, b: Set<string>): {
  readonly ratio: number;
  readonly shared: readonly string[];
} {
  if (a.size === 0 || b.size === 0) return { ratio: 0, shared: [] };
  const shared: string[] = [];
  for (const s of a) {
    if (b.has(s)) shared.push(s);
  }
  const denom = Math.min(a.size, b.size);
  return { ratio: shared.length / denom, shared };
}

describe('Gen-3 Prose Masterpiece — Zero DQ1, Zero DQ5, Zero Cloned Templates & Cross-Chart Uniqueness', () => {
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
  // 1. [P0 / DQ1] Bát Tự Tân Phantom Stem, Kỵ Thần Contradiction & Element Physics
  // =========================================================================
  it('P0/DQ1 Bát Tự: Chart 1 Ch 6 has ZERO Tân stem hợp khứ/hợp trói or can dụng thần Tân contradiction, and all charts obey strict 5-element physics', () => {
    const c1Doc = built.get('chart1-2006')!.doc;
    const c1Ch6 = c1Doc.chapters.find((c) => c.id === 'theo-nam')!;
    const c1Ch6Text = chapterText(c1Ch6);
    const c1AllText = collectAllConsumerProse(c1Doc).join('\n');

    expect(c1Ch6Text, 'Chart 1 Ch 6 must NOT claim Bính hợp trói/hợp khứ hidden Tân').not.toMatch(
      /(?:hợp\s+(?:khứ|trói)|hợp\s+can)[^.\n]{0,40}\bTân\b/i,
    );
    expect(c1Ch6Text, 'Chart 1 Ch 6 must NOT label Tân as can dụng thần').not.toMatch(
      /can\s+dụng\s+thần[^.\n]{0,40}\bTân\b/i,
    );
    expect(c1AllText, 'Chart 1 must NOT reference phantom exposed Tân (Chính Ấn)').not.toMatch(
      /\bTân\s*\(Chính\s+Ấn\)/i,
    );

    // Element physics across ALL 5 charts
    for (const spec of CANONICAL_CHARTS) {
      const text = collectAllConsumerProse(built.get(spec.id)!.doc).join('\n');
      expect(text, `${spec.id} must NEVER write "Bính khắc Nhâm"`).not.toMatch(
        /\bBính\b[^.\n]{0,55}\bkhắc(?:\s+chiến)?\b[^.\n]{0,45}\bNhâm\b/i,
      );
    }

    // Fire Day Master (Charts 2 & 5 — Đinh Fire): Water moderates/controls Fire, NEVER "Thủy tiết tú"
    for (const fireId of ['chart2-1995', 'chart5-unknown'] as const) {
      const fireText = collectAllConsumerProse(built.get(fireId)!.doc).join('\n');
      expect(fireText, `${fireId} (Đinh Hỏa) must NEVER say "Thủy tiết tú"`).not.toMatch(
        /\bThủy\b[^.\n]{0,25}tiết\s+tú/i,
      );
    }
  });

  // =========================================================================
  // 2. [P0 / DQ1] Strict Tứ Hóa Layer Scoping in Ch 1–4 & Polarity Hygiene
  // =========================================================================
  it('P0/DQ1 Tứ Hóa & Polarity: Ch 1–4 friction cues & advice bullets are strictly natal, and Giờ sinh–cung Mệnh never collides with Hero Âm Dương Thuận Lý', () => {
    const hoaKyRe =
      /(?<![\p{L}\p{N}])(Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân|Văn Xương|Văn Khúc|Tả Phụ|Hữu Bật)\s+Hóa\s+Kỵ(?![\p{L}\p{N}])/gu;
    const layerQualifierRe = /(?:Đại\s+Hạn|Lưu\s+Niên|Lưu\s+Kỵ|Hạn\s+10\s+năm|năm\s+2026)/i;

    // Self-controls: ensure Unicode-aware boundaries match Vietnamese terms followed by punctuation
    expect([...('Tránh ma sát từ Thiên Cơ Hóa Kỵ.'.matchAll(hoaKyRe))].map((m) => m[1])).toEqual(['Thiên Cơ']);
    expect([...('Kiềm bớt độ gắt của Liêm Trinh Hóa Kỵ,'.matchAll(hoaKyRe))].map((m) => m[1])).toEqual(['Liêm Trinh']);

    for (const spec of CANONICAL_CHARTS.slice(0, 4)) {
      const { doc } = built.get(spec.id)!;
      const coreChapters = doc.chapters.filter((c) =>
        ['ban-than', 'nghe', 'tai-dien', 'tinh-cam'].includes(c.id),
      );

      for (const ch of coreChapters) {
        // Guidance bullets in Ch 1–4 must strictly cite natal Hóa Kỵ only (never Đại Hạn or Lưu Niên Hóa Kỵ)
        for (const bullet of ch.guidanceBulletsVi ?? []) {
          for (const m of bullet.matchAll(hoaKyRe)) {
            const star = m[1]!.trim();
            expect(
              star,
              `${spec.id}:${ch.id} Ch 1–4 advice bullet leaked non-natal "${star} Hóa Kỵ" (natal is ${spec.natalHoaKyStar}): ${bullet}`,
            ).toBe(spec.natalHoaKyStar);
          }
        }

        // Non-timing sections in Ch 1–4 must NEVER mention non-natal Hóa Kỵ without an explicit layer qualifier
        const nonTimingText = [
          ch.leadParagraphVi,
          ...(ch.sections ?? [])
            .filter((s) => s.kind !== 'timing')
            .flatMap((s) => [s.bodyVi, ...(s.highlightsVi ?? [])]),
          ch.practicalImplicationVi,
        ].join('\n');
        for (const sentence of nonTimingText.split(/(?<=[.!?])\s+|\n+/)) {
          for (const m of sentence.matchAll(hoaKyRe)) {
            const star = m[1]!.trim();
            if (star !== spec.natalHoaKyStar) {
              expect(
                sentence,
                `${spec.id}:${ch.id} unqualified non-natal "${star} Hóa Kỵ" in Ch 1–4 prose: ${sentence}`,
              ).toMatch(layerQualifierRe);
            }
          }
        }
      }

      // Polarity hygiene: never emit colliding "Giờ sinh–cung Mệnh ... (nghịch lý)" alongside Hero Âm Dương Thuận Lý
      const allText = collectAllConsumerProse(doc).join('\n');
      expect(allText, `${spec.id} colliding Giờ sinh–cung Mệnh (nghịch lý)`).not.toMatch(
        /Giờ sinh[–-]cung Mệnh[^.\n]*\(nghịch lý\)/i,
      );
      if (/Âm Dương Thuận Lý/i.test(doc.hero.subtitleVi)) {
        const banThan = doc.chapters.find((c) => c.id === 'ban-than')!;
        const interactionSec = banThan.sections?.find((s) => s.kind === 'interactions');
        const interactionText = [
          interactionSec?.bodyVi ?? '',
          ...(interactionSec?.highlightsVi ?? []),
        ].join('\n');
        expect(
          interactionText,
          `${spec.id} Hội chiếu Tam Phương must not contradict Hero Âm Dương Thuận Lý with (nghịch lý)`,
        ).not.toMatch(/\(nghịch lý\)/i);
      }
    }
  });

  // =========================================================================
  // 3. [P0 / DQ5] Zero Grammar Stubs, Raw Topic Labels, Unresolved Templates & Leaks
  // =========================================================================
  it('P0/DQ5 Hygiene: ZERO broken clauses, raw topic labels, unresolved A-hoặc-B templates, textbook branching, nested parens headings, typos, or internal IDs across ALL 5 charts', () => {
    for (const spec of CANONICAL_CHARTS) {
      const { doc } = built.get(spec.id)!;
      expect(doc.schemaVersion, spec.id).toBe(READING_DOCUMENT_SCHEMA_VERSION);
      expect(findForbiddenPiiKeys(doc), `${spec.id} zero PII keys`).toEqual([]);

      const strings = collectAllConsumerProse(doc);
      const joined = strings.join('\n');

      for (const pat of GEN3_DQ5_PATTERNS) {
        const m = joined.match(pat.re);
        expect(m, `${spec.id} failed DQ5 [${pat.name}]: ${m?.[0]}`).toBeNull();
      }

      // Check headings & baziBlock.verdictLabelVi have ZERO nested ((...)) parens
      for (const ch of doc.chapters) {
        const headingCandidates = [
          ch.titleVi,
          ...(ch.sections ?? []).map((s) => s.headingVi),
          ch.baziBlock?.verdictLabelVi ? `Đối chiếu Bát Tự (${ch.baziBlock.verdictLabelVi})` : '',
        ].filter(Boolean);
        for (const h of headingCandidates) {
          expect(h, `${spec.id}:${ch.id} nested parens in heading: ${h}`).not.toMatch(
            /\([^()]*\([^()]*\)[^()]*\)/,
          );
        }
      }

      // Balanced parens across all consumer strings
      for (const str of strings) {
        const opens = (str.match(/\(/g) ?? []).length;
        const closes = (str.match(/\)/g) ?? []).length;
        expect(opens, `${spec.id} unbalanced parens: ${str.slice(0, 120)}`).toBe(closes);
      }
    }
  });

  // =========================================================================
  // 4. [P1 / Literary Mastery] Zero Gen-2 Macro-Clichés & Strict Age Guard
  // =========================================================================
  it('P1/Literary & Age Guard: ZERO Gen-2 macro-clichés across all 5 charts, ZERO redundant Phụ tinh echo bullets, and ZERO "bạn đời" on age-20 Chart 1', () => {
    for (const spec of CANONICAL_CHARTS) {
      const { doc } = built.get(spec.id)!;
      const joined = collectAllConsumerProse(doc).join('\n');

      for (const cliche of GEN2_MACRO_CLICHES) {
        const m = joined.match(cliche.re);
        expect(m, `${spec.id} still contains Gen-2 cliché [${cliche.name}]: ${m?.[0]}`).toBeNull();
      }

      // Zero double-parenthetical Bát Tự tuple recaps like (nhật chủ X (...), trụ tháng Y (...))
      expect(joined, `${spec.id} double-parenthetical Bát Tự tuple recap`).not.toMatch(
        /\(nhật chủ [^)\n]+\([^)\n]+\)[^)\n]*trụ tháng [^)\n]+\([^)\n]+\)/i,
      );

      // Zero redundant "- Phụ tinh nâng đỡ / trợ lực / sát/bại" bullets echoing stars already discussed in bodyVi
      for (const ch of doc.chapters) {
        for (const sec of ch.sections ?? []) {
          for (const h of sec.highlightsVi ?? []) {
            const auxBullet = h.match(/^Phụ tinh\s+(?:nâng đỡ|trợ lực|sát\/bại)[^:]*:\s*(.+)$/i);
            if (!auxBullet) continue;
            const stars = auxBullet[1]!
              .replace(/\([^)]*\)/g, '')
              .replace(/\.$/, '')
              .split(/\s*(?:,|và|cùng)\s*/i)
              .map((s) => s.trim())
              .filter((s) => s.length >= 2);
            if (stars.length > 0) {
              const allAlreadyInBody = stars.every((star) => sec.bodyVi.includes(star));
              expect(
                allAlreadyInBody,
                `${spec.id}:${ch.id} redundant Phụ tinh highlight echoes bodyVi stars (${stars.join(', ')}): ${h}`,
              ).toBe(false);
            }
          }
        }
      }
    }

    // Age guard: ZERO "bạn đời" anywhere in Chart 1 (age 20/21)
    const c1All = collectAllConsumerProse(built.get('chart1-2006')!.doc).join('\n');
    expect(c1All, 'Chart 1 (age 20) must NEVER use "bạn đời"').not.toMatch(/\bbạn đời\b/i);
  });

  // =========================================================================
  // 5. [P1 / P2] Chart 2 Ch 4 vs Ch 6 Anti-Copy, Kỷ Mão in Ch 6, & Phù Ức Parity (Charts 1–4)
  // =========================================================================
  it('P1/P2 Bát Tự Parity & Anti-Copy: Chart 2 Ch 4 vs Ch 6 overlap < 15%, Chart 2 Ch 6 Bát Tự prose discusses Kỷ Mão, and Charts 1–4 ALL show Phù Ức in Ch 1', () => {
    // Chart 2 Ch 4 vs Ch 6 sentence overlap < 15%
    const c2Doc = built.get('chart2-1995')!.doc;
    const c2Ch4 = c2Doc.chapters.find((c) => c.id === 'tinh-cam')!;
    const c2Ch6 = c2Doc.chapters.find((c) => c.id === 'theo-nam')!;
    const c2Overlap = sentenceOverlapRatio(
      extractNormalizedSentences(chapterText(c2Ch4)),
      extractNormalizedSentences(chapterText(c2Ch6)),
    );
    expect(
      c2Overlap.ratio,
      `Chart 2 Ch 4 vs Ch 6 overlap ${(c2Overlap.ratio * 100).toFixed(1)}% >= 15%; shared: ${JSON.stringify(c2Overlap.shared)}`,
    ).toBeLessThan(0.15);

    // Chart 2 Ch 6 Đối chiếu Bát Tự prose discusses Kỷ Mão (not merely a bullet)
    const c2Ch6BaziProse = [
      c2Ch6.baziBlock?.summaryVi ?? '',
      c2Ch6.baziBlock?.comparisonSummaryVi ?? '',
      c2Ch6.baziBlock?.practicalShiftVi ?? '',
      c2Ch6.baziBlock?.dieuHauNoteVi ?? '',
    ].join('\n');
    expect(c2Ch6BaziProse, 'Chart 2 Ch 6 Đối chiếu Bát Tự prose must discuss Đại Vận Kỷ Mão').toContain('Kỷ Mão');

    // Charts 1, 2, 3, 4 ALL include Phù Ức (Dụng Thần, Hỷ Thần, Kỵ Thần) in Ch 1
    for (const spec of CANONICAL_CHARTS.slice(0, 4)) {
      const ch1 = built.get(spec.id)!.doc.chapters.find((c) => c.id === 'ban-than')!;
      const ch1Text = chapterText(ch1);
      expect(ch1Text, `${spec.id} Ch 1 must include Phù Ức`).toMatch(/Phù Ức/i);
      expect(ch1Text, `${spec.id} Ch 1 must include Dụng Thần`).toMatch(/Dụng Thần/i);
      expect(ch1Text, `${spec.id} Ch 1 must include Hỷ Thần`).toMatch(/Hỷ Thần/i);
      expect(ch1Text, `${spec.id} Ch 1 must include Kỵ Thần`).toMatch(/Kỵ Thần/i);
    }
  });

  // =========================================================================
  // 6. [P1 / Uniqueness & Non-Medical Ch 5] Cross-Chart Uniqueness (<10% core, <25% Ch 5)
  // =========================================================================
  it('P1/Uniqueness: pairwise sentence overlap across Charts 1–4 is < 10% for Ch 1–4 & Ch 6, and < 25% for Ch 5 (Tật Ách) with strict non-medical boundaries', () => {
    // Self-controls: ensure Unicode-aware boundaries detect Vietnamese medical terms before punctuation
    expect('Nguy cơ ung thư.').toMatch(FORBIDDEN_MEDICAL_PATTERNS[0]!.re);
    expect('Cần phác đồ điều trị.').toMatch(FORBIDDEN_MEDICAL_PATTERNS[0]!.re);

    const fullSpecs = CANONICAL_CHARTS.slice(0, 4);
    const coreSets = new Map<string, Set<string>>();
    const tatAchSets = new Map<string, Set<string>>();

    for (const spec of fullSpecs) {
      const { doc } = built.get(spec.id)!;
      const coreText = doc.chapters
        .filter((c) => c.id !== 'tat-ach')
        .map((c) => chapterText(c))
        .join('\n');
      coreSets.set(spec.id, extractNormalizedSentences(coreText));

      const ch5 = doc.chapters.find((c) => c.id === 'tat-ach')!;
      // Strict non-medical boundaries on Ch 5
      expect(ch5.culturalScopeNoteVi, `${spec.id} Ch 5 culturalScopeNoteVi present`).toBeTruthy();
      const ch5Full = chapterText(ch5, { includeCulturalScope: true });
      for (const med of FORBIDDEN_MEDICAL_PATTERNS) {
        const m = ch5Full.match(med.re);
        expect(m, `${spec.id} Ch 5 violated non-medical guard [${med.name}]: ${m?.[0]}`).toBeNull();
      }
      // Exclude only the static legal disclaimer culturalScopeNoteVi when measuring Ch 5 narrative uniqueness
      tatAchSets.set(spec.id, extractNormalizedSentences(chapterText(ch5, { includeCulturalScope: false })));
    }

    for (let i = 0; i < fullSpecs.length; i++) {
      for (let j = i + 1; j < fullSpecs.length; j++) {
        const a = fullSpecs[i]!;
        const b = fullSpecs[j]!;

        const coreOverlap = sentenceOverlapRatio(coreSets.get(a.id)!, coreSets.get(b.id)!);
        expect(
          coreOverlap.ratio,
          `Core chapters overlap ${a.id} vs ${b.id} = ${(coreOverlap.ratio * 100).toFixed(1)}% (>= 10%); shared: ${JSON.stringify(coreOverlap.shared)}`,
        ).toBeLessThan(0.1);

        const ch5Overlap = sentenceOverlapRatio(tatAchSets.get(a.id)!, tatAchSets.get(b.id)!);
        expect(
          ch5Overlap.ratio,
          `Ch 5 (Tật Ách) overlap ${a.id} vs ${b.id} = ${(ch5Overlap.ratio * 100).toFixed(1)}% (>= 25%); shared: ${JSON.stringify(ch5Overlap.shared)}`,
        ).toBeLessThan(0.25);
      }
    }
  });

  // =========================================================================
  // 7. Word Count Sanity, Strict Unknown-Hour Guard & <= 250 KB Payload Budget
  // =========================================================================
  it('Budget & Word Count: full charts stay high-signal (~2,500–4,000 words), Chart 5 stays date_only, and /api/chart/bundle <= 250,000 B', async () => {
    for (const spec of CANONICAL_CHARTS.slice(0, 4)) {
      const { doc } = built.get(spec.id)!;
      expect(doc.mode, spec.id).toBe('full_6_chapters');
      expect(doc.chapters.map((c) => c.id), spec.id).toEqual([...READING_CHAPTER_IDS]);
      const totalWords = doc.chapters.reduce((sum, ch) => sum + ch.wordCount, 0);
      expect(totalWords, `${spec.id} totalWords=${totalWords}`).toBeGreaterThanOrEqual(2500);
      expect(totalWords, `${spec.id} totalWords=${totalWords}`).toBeLessThanOrEqual(4000);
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
