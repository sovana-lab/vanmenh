import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  READING_CHAPTER_IDS,
  type ChapterDocumentV2,
  type ReadingDocumentV2,
  type ReadingSiloId,
  type ReadingTimingContextInput,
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
  type BundleForEvidenceInput,
} from '../../api/_lib/readingEvidenceBuilder.js';
import {
  buildPalaceAuxSynthesisSentence,
  describeAuxStarRealLife,
  type TopicPalaceInput,
} from '../../shared/engine/helpers/palaceHelpers.js';
import {
  composeChapterFromPacket,
  composeTatAchChapter,
} from '../../shared/engine/composer/discourseComposer.js';
import { evaluateBaziTuanKhongImpact } from '../../shared/engine/rules/baziZbzqEvaluators.js';

interface SyntheticChartSpec {
  readonly id: string;
  readonly gender: 'male' | 'female';
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
  readonly birthLocation: string;
}

// Synthetic non-PII benchmark suite covering:
// - syn-binh-1986: Bính Dần chart (cross-layer Bính stem coincidence / Tam Hóa trùng phùng)
// - syn-canh-1990: Canh Ngọ female chart (Kỵ Thần Mộc vs Ngọ Hỏa Tuần Không + Tài Bạch cautionary guard)
// - syn-cnl-1968: Cơ Nguyệt Đồng Lương + Điền Trạch + mature stage
// - syn-spt-1990: Sát Phá Tham + Liêm Sát Mùi + Quan/Tài de-cloning
// - syn-sl-1995: Song Lộc (Lộc Tồn + Thiên Cơ Hóa Lộc at Phúc Đức Mão) + Bắc Phái Ch 5
const SYNTHETIC_CHARTS: readonly SyntheticChartSpec[] = [
  { id: 'syn-binh-1986', gender: 'male', year: 1986, month: 8, day: 15, hour: 1, minute: 45, birthLocation: 'Hà Nội' },
  { id: 'syn-canh-1990', gender: 'female', year: 1990, month: 7, day: 12, hour: 6, minute: 15, birthLocation: 'Huế' },
  { id: 'syn-cnl-1968', gender: 'female', year: 1968, month: 3, day: 12, hour: 14, minute: 0, birthLocation: 'Đà Nẵng' },
  { id: 'syn-spt-1990', gender: 'male', year: 1990, month: 11, day: 22, hour: 8, minute: 15, birthLocation: 'TP. Hồ Chí Minh' },
  { id: 'syn-sl-1995', gender: 'male', year: 1995, month: 6, day: 15, hour: 10, minute: 30, birthLocation: 'Hà Nội' },
];

const UNKNOWN_HOUR_SPEC: SyntheticChartSpec = {
  id: 'syn-unknown-1992',
  gender: 'female',
  year: 1992,
  month: 9,
  day: 10,
  hour: 12,
  minute: 0,
  birthLocation: 'Hà Nội',
};

const BRANCHES_VI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;
const PALACE_NAMES = [
  'Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc',
  'Thiên Di', 'Tật Ách', 'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ',
] as const;

function makeMinimalPalaces(overrides: Partial<Record<number, Partial<TopicPalaceInput>>>): TopicPalaceInput[] {
  return BRANCHES_VI.map((branchVi, idx) => ({
    palaceName: PALACE_NAMES[idx]!,
    branchIndex: idx,
    branchVi,
    majorStars: [],
    minorStars: [],
    borrowedMajorStars: [],
    voChinhDieu: true,
    tuanTrung: false,
    trietLo: false,
    isMenh: idx === 0,
    isThan: idx === 0,
    ...overrides[idx],
  }));
}

function countWords(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

function buildDocForSpec(
  spec: SyntheticChartSpec,
  activeSilo: ReadingSiloId,
  unknownHour = false,
): ReadingDocumentV2 {
  const hourMode = unknownHour ? ('UNKNOWN' as const) : ('EXACT_TIME' as const);
  const birthInput = {
    id: `gen17-${activeSilo}-${spec.id}`,
    fullName: `Kiểm Thử Gen17 ${spec.id}`,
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
    birthTimeMode: unknownHour ? ('UNKNOWN' as const) : ('EXACT_TIME' as const),
    hourCertaintyMode: hourMode,
    birthTimeWindow: spec.hour >= 18 ? ('TOI' as const) : ('SANG' as const),
    hospitalVerifiedHour: !unknownHour,
    lockedShichenBranch: null,
    careerCategory: 'general',
  };
  const computed = computeServerChartBundle({
    birthInput,
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 3, 15),
    rectAnswers: [],
    rectStatus: null,
  });
  if (!computed.ok) {
    throw new Error(`computeServerChartBundle failed for ${spec.id}[${activeSilo}]: ${computed.message}`);
  }
  const bundle = computed.bundle as unknown as BundleForEvidenceInput;
  const groundedReadings: Partial<Record<GroundedReadingTopic, ReturnType<typeof synthesizeGroundedTopicReadingSync>>> = {};
  for (const topic of GROUNDED_READING_TOPICS) {
    groundedReadings[topic] = synthesizeGroundedTopicReadingSync(computed.bundle, topic, {
      hourCertaintyMode: hourMode,
    });
  }
  return buildReadingDocumentForBundle(
    bundle,
    groundedReadings as Record<GroundedReadingTopic, ReturnType<typeof synthesizeGroundedTopicReadingSync>>,
    { hourCertaintyMode: hourMode, targetYear: 2026 },
  );
}

function collectChapterFullVisibleText(ch: ChapterDocumentV2): string {
  return [
    ch.titleVi,
    ch.leadParagraphVi,
    ...(ch.sections ?? []).flatMap((s) => [s.headingVi, s.bodyVi, ...(s.highlightsVi ?? [])]),
    ch.baziBlock?.summaryVi ?? '',
    ch.baziBlock?.comparisonSummaryVi ?? '',
    ch.baziBlock?.practicalShiftVi ?? '',
    ch.practicalImplicationVi,
    ...(ch.guidanceBulletsVi ?? []),
    ch.culturalScopeNoteVi ?? '',
    ch.abstentionVi ?? '',
  ]
    .filter(Boolean)
    .join('\n');
}

function collectFullVisibleDocText(doc: ReadingDocumentV2): string {
  return [
    doc.hero.titleVi,
    doc.hero.subtitleVi,
    ...(doc.hero.keyTakeawaysVi ?? []),
    ...doc.chapters.map(collectChapterFullVisibleText),
  ]
    .filter(Boolean)
    .join('\n');
}

function collectChapterBodyParagraphs(ch: ChapterDocumentV2): string[] {
  const out: string[] = [];
  const pushSplit = (s: string | undefined) => {
    if (!s) return;
    for (const p of s.split(/\n\n+/)) {
      const t = p.trim();
      if (t) out.push(t);
    }
  };
  pushSplit(ch.leadParagraphVi);
  for (const sec of ch.sections ?? []) pushSplit(sec.bodyVi);
  pushSplit(ch.baziBlock?.summaryVi);
  pushSplit(ch.practicalImplicationVi);
  return out;
}

describe('Gen-17B Classical Nam Phái Prose 50/50 & Multi-School Polish', () => {
  const npDocs = new Map<string, ReadingDocumentV2>();
  const ttDocs = new Map<string, ReadingDocumentV2>();
  const bpDocs = new Map<string, ReadingDocumentV2>();
  let unknownHourDoc: ReadingDocumentV2;

  beforeAll(async () => {
    await ensureServerDataReady();
    for (const spec of SYNTHETIC_CHARTS) {
      npDocs.set(spec.id, buildDocForSpec(spec, 'nam-phai'));
      ttDocs.set(spec.id, buildDocForSpec(spec, 'toan-thu'));
      bpDocs.set(spec.id, buildDocForSpec(spec, 'bac-phai-phi-tinh'));
    }
    unknownHourDoc = buildDocForSpec(UNKNOWN_HOUR_SPEC, 'nam-phai', true);
  }, 60_000);

  afterEach(() => {
    resetRateLimitStore();
  });

  it('P0-1: emits 0 truncated "Khi Đại Vận/Hạn ... ." or "Trước sức ép ... ." fragments across all charts & chapters', () => {
    const danglingLeadRe =
      /(?:^|\n)(?:Khi Đại (?:Vận|Hạn)[^.\n]*|Trước sức ép từ[^.\n]*)\.\s*$/gmu;
    for (const spec of SYNTHETIC_CHARTS) {
      for (const doc of [npDocs.get(spec.id)!, ttDocs.get(spec.id)!, bpDocs.get(spec.id)!]) {
        for (const ch of doc.chapters) {
          for (const bullet of ch.guidanceBulletsVi ?? []) {
            expect(bullet, `${spec.id}:${ch.id} truncated Khi bullet`).not.toMatch(
              /^Khi\s+Đại\s+(?:Vận|Hạn)\s+[^,]+(?:\([^)]*\))?\.$/iu,
            );
            expect(bullet, `${spec.id}:${ch.id} truncated Trước sức ép bullet`).not.toMatch(
              /^Trước sức ép từ[^,]+(?:\([^)]*\))?\.$/iu,
            );
          }
          const full = collectChapterFullVisibleText(ch);
          for (const match of full.matchAll(danglingLeadRe)) {
            const line = match[0].trim();
            // Any line starting with Khi Đại Vận/Hạn or Trước sức ép MUST contain a comma separating the main clause
            expect(line, `${spec.id}:${ch.id} dangling fragment: ${line}`).toContain(',');
          }
        }
      }
    }
  });

  it('P0-2: ALWAYS surfaces Tứ Hóa Đại Hạn & Tứ Hóa Lưu Niên 2026 in Ch 6 — including 3-layer Bính+Bính+Bính Tam Hóa trùng phùng', () => {
    for (const spec of SYNTHETIC_CHARTS) {
      const ch6 = npDocs.get(spec.id)!.chapters.find((c) => c.id === 'theo-nam')!;
      const ch6Tim = ch6.sections?.[2]?.bodyVi ?? '';
      expect(ch6Tim, `${spec.id} Ch 6 missing Tứ Hóa Đại Hạn`).toContain('Tứ Hóa Đại Hạn');
      expect(ch6Tim, `${spec.id} Ch 6 missing Tứ Hóa Lưu Niên 2026`).toMatch(/Tứ Hóa Lưu Niên 2026/i);
    }

    // Direct 3-layer Bính + Bính Thân + Bính Ngọ Tam Hóa trùng phùng unit verification
    const binhPalaces = makeMinimalPalaces({
      0: { palaceName: 'Mệnh', branchVi: 'Tý', voChinhDieu: false, majorStars: [{ name: 'Liêm Trinh', brightness: 'Bình', sihuaTransform: 'Hóa Kỵ' }] },
      2: { palaceName: 'Phúc Đức', branchVi: 'Dần', voChinhDieu: false, majorStars: [{ name: 'Thiên Đồng', brightness: 'Đắc', sihuaTransform: 'Hóa Lộc' }] },
      4: { palaceName: 'Quan Lộc', branchVi: 'Thìn', voChinhDieu: false, majorStars: [{ name: 'Thiên Cơ', brightness: 'Đắc', sihuaTransform: 'Hóa Quyền' }], minorStars: [{ name: 'Văn Xương', brightness: 'Đắc', sihuaTransform: 'Hóa Khoa' }] },
      8: { palaceName: 'Tài Bạch', branchVi: 'Thân', voChinhDieu: false, majorStars: [{ name: 'Tử Vi', brightness: 'Miếu', sihuaTransform: null }] },
      6: { palaceName: 'Thiên Di', branchVi: 'Ngọ', voChinhDieu: false, majorStars: [{ name: 'Thiên Phủ', brightness: 'Miếu', sihuaTransform: null }] },
    });
    const binhSihua = [
      { transformVi: 'Hóa Lộc', starName: 'Thiên Đồng', palaceName: 'Phúc Đức', branchVi: 'Dần', branchIndex: 2 },
      { transformVi: 'Hóa Quyền', starName: 'Thiên Cơ', palaceName: 'Quan Lộc', branchVi: 'Thìn', branchIndex: 4 },
      { transformVi: 'Hóa Khoa', starName: 'Văn Xương', palaceName: 'Quan Lộc', branchVi: 'Thìn', branchIndex: 4 },
      { transformVi: 'Hóa Kỵ', starName: 'Liêm Trinh', palaceName: 'Mệnh', branchVi: 'Tý', branchIndex: 0 },
    ] as const;
    const timing: ReadingTimingContextInput = {
      targetYear: 2026,
      nominalAge: 21,
      yearCanChiVi: 'Bính Ngọ',
      daiHanPalaceBranch: 8,
      daiHanPalaceName: 'Tài Bạch',
      daiHanBranchVi: 'Thân',
      daiHanStemVi: 'Bính',
      daiHanStartAge: 15,
      daiHanEndAge: 24,
      luuNienPalaceBranch: 6,
      tieuHanPalaceBranch: 6,
      banMenhSihua: binhSihua,
      daiHanSihua: binhSihua,
      luuNienSihua: binhSihua,
    };
    const ch6 = composeChapterFromPacket({
      id: 'theo-nam',
      titleVi: 'Vận trình năm 2026',
      packet: {
        schemaVersion: '1.0.0',
        topic: 'theo-nam',
        topicLabelVi: 'Vận trình năm 2026',
        silo: 'nam-phai',
        hourKnown: true,
        palaceName: 'Tài Bạch',
        facts: [],
        matchedRules: [],
        blockedOrAbstained: [],
        allowedSourceIds: [],
        allowedSourceBySystem: { 'tuvi-nam-phai': [], 'bazi-zbzq': [] },
        crossCheck: null,
        uncertainty: { hourKnown: true, hourCertaintyMode: 'EXACT_TIME', hasMatchedTuViRule: false, hasDeterminedBazi: false, missingSourceIds: [] },
      },
      supportingExcerpts: [],
      palaces: [binhPalaces[8]!],
      primaryPalaceNames: ['Tài Bạch'],
      silo: 'nam-phai',
      targetYear: 2026,
      allPalaces: binhPalaces,
      timing,
    });
    const ch6Tim = ch6.sections?.[2]?.bodyVi ?? '';
    expect(ch6Tim).toContain('Tứ Hóa Đại Hạn');
    expect(ch6Tim).toContain('Tứ Hóa Lưu Niên 2026');
    expect(ch6Tim).toMatch(/Tam Hóa trùng phùng|Điệp Hóa ba tầng/i);
    expect(ch6Tim).toContain('Thiên Đồng Hóa Lộc');
    expect(ch6Tim).toContain('Thiên Cơ Hóa Quyền');
    expect(ch6Tim).toContain('Văn Xương Hóa Khoa');
    expect(ch6Tim).toContain('Liêm Trinh Hóa Kỵ');
    // Offset |4 - 0| = 4 (tam hợp) -> Khoa giải Kỵ valid in Nam Phái!
    expect(ch6Tim).toMatch(/Khoa giải Kỵ/i);
  });

  it('P0-3: NEVER pairs "nền tích lũy thuận" with Sát/Cô/Kỵ stars and anchors Tài Bạch on resident major stars', () => {
    const satCoKyRe =
      /Đẩu Quân|Cô Thần|Quả Tú|Hóa Kỵ|Địa Không|Địa Kiếp|Kình Dương|Đà La|Hỏa Tinh|Linh Tinh/i;
    for (const spec of SYNTHETIC_CHARTS) {
      const ch3 = npDocs.get(spec.id)!.chapters.find((c) => c.id === 'tai-dien')!;
      const text = collectChapterFullVisibleText(ch3);
      for (const sent of text.split(/(?<=[.!?])\s+|\n+/)) {
        if (/nền tích lũy thuận/i.test(sent)) {
          expect(sent, `${spec.id} Ch 3 praised Sát/Cô/Kỵ as nền tích lũy thuận: ${sent}`).not.toMatch(satCoKyRe);
        }
      }
      // Never anchor Tài Bạch with an orphan minor star like (Ân Quang)
      expect(text, `${spec.id} Ch 3 orphan (Ân Quang) anchor`).not.toMatch(/cung Tài Bạch ở [^\n(]+\(Ân Quang\)/i);
    }
  });

  it('P0-4: eliminates Bát Tự Kỵ Thần element contradictions on Canh Ngọ (Ngọ = Hỏa vs Kỵ Thần Mộc)', () => {
    const canhNgoDoc = npDocs.get('syn-canh-1990')!;
    const fullText = collectFullVisibleDocText(canhNgoDoc);
    if (/Kỵ Thần:\s*Mộc\b(?!.*Hỏa)/i.test(fullText)) {
      expect(fullText).not.toMatch(/Chi năm Ngọ[^.\n]*thuộc Kỵ Thần/i);
    }

    // Direct evaluator check: Kỵ Thần = ['Mộc'], Ngọ (Hỏa, Thất Sát) in Tuần Không -> NEVER labeled Kỵ Thần!
    const tkRes = evaluateBaziTuanKhongImpact({
      dayMasterStemVi: 'Bính',
      dayMasterElement: 'Hỏa',
      strengthClass: 'THAN_NHUOC',
      phuUcDungThan: {
        dungThanElementVi: 'Thủy',
        hyThanElementVi: 'Kim',
        kyThanElementsVi: ['Mộc'],
      },
      pillars: [
        { roleVi: 'Năm', stemVi: 'Canh', branchVi: 'Ngọ', tenGodStemVi: 'Thiên Tài', hiddenStemsVi: ['Đinh', 'Kỷ'] },
        { roleVi: 'Tháng', stemVi: 'Quý', branchVi: 'Mùi', tenGodStemVi: 'Chính Quan', hiddenStemsVi: ['Kỷ', 'Đinh', 'Ất'] },
        { roleVi: 'Ngày', stemVi: 'Giáp', branchVi: 'Thân', tenGodStemVi: 'Nhật Chủ', hiddenStemsVi: ['Canh', 'Nhâm', 'Mậu'] },
        { roleVi: 'Giờ', stemVi: 'Đinh', branchVi: 'Mão', tenGodStemVi: 'Thương Quan', hiddenStemsVi: ['Ất'] },
      ],
    });
    expect(tkRes.kyThanEmptyHits.some((h) => h.branchVi === 'Ngọ')).toBe(false);
    expect(tkRes.noteVi ?? '').not.toMatch(/Ngọ[^.]*Kỵ Thần/i);
  });

  it('P1-5: separates Điền Trạch star glosses from Tài Bạch cashflow/service blurbs', () => {
    const forbiddenDienRe = /duyên tài lộc qua dịch vụ khéo léo|mở thêm nguồn giá trị|hao tiền vì quyết định nóng vội/i;
    for (const star of ['Hồng Loan', 'Nguyệt Đức', 'Văn Khúc', 'Thiên Hỷ', 'Kình Dương']) {
      const gloss = describeAuxStarRealLife(star, 'Điền Trạch') ?? '';
      expect(gloss.length, `${star} Điền Trạch gloss empty`).toBeGreaterThan(10);
      expect(gloss, `${star} Điền Trạch reused Tài Bạch blurb`).not.toMatch(forbiddenDienRe);
    }

    const dienPalace: TopicPalaceInput = {
      palaceName: 'Điền Trạch',
      branchIndex: 3,
      branchVi: 'Mão',
      majorStars: [{ name: 'Thiên Phủ', brightness: 'Đắc', sihuaTransform: null }],
      minorStars: [
        { name: 'Hồng Loan', brightness: null, sihuaTransform: null },
        { name: 'Nguyệt Đức', brightness: null, sihuaTransform: null },
        { name: 'Kình Dương', brightness: 'Hãm', sihuaTransform: null },
      ],
      borrowedMajorStars: [],
      voChinhDieu: false,
      tuanTrung: false,
      trietLo: false,
      isMenh: false,
      isThan: false,
    };
    const auxLine = buildPalaceAuxSynthesisSentence(dienPalace, [], 'nam-phai');
    expect(auxLine).not.toMatch(forbiddenDienRe);
    expect(auxLine).toMatch(/nhà cửa|gia trạch|chỗ ở|an cư|đất cát/i);

    for (const spec of SYNTHETIC_CHARTS) {
      const ch3 = npDocs.get(spec.id)!.chapters.find((c) => c.id === 'tai-dien')!;
      const interBody = ch3.sections?.[1]?.bodyVi ?? '';
      for (const sent of interBody.split(/(?<=[.!?])\s+|\n+/)) {
        if (/Ngay tại Điền Trạch/i.test(sent)) {
          expect(sent, `${spec.id} Điền Trạch reused Tài Bạch blurb: ${sent}`).not.toMatch(forbiddenDienRe);
        }
      }
    }
  });

  it('P1-6 & P2-12: enforces strict casing, zero jargon/typos, and unknown-hour 3-pillar cleanliness', () => {
    const bannedJargonRe =
      /đa phần việc|có Vô Chính Diệu|rút từ Tứ Trụ ba trụ|đầu ra tài chính|quỹ đệm|biên dự phòng|mốc đối chiếu|xung lực|trọng lực/iu;
    for (const spec of SYNTHETIC_CHARTS) {
      const text = collectFullVisibleDocText(npDocs.get(spec.id)!);
      expect(text, `${spec.id} lowercase Lưu niên/lưu niên`).not.toMatch(/(?<![\p{L}\p{N}])(?:Lưu niên|lưu niên|đại vận|đại hạn|tiểu hạn)(?![\p{L}\p{N}])/u);
      expect(text, `${spec.id} lingering jargon/typo`).not.toMatch(bannedJargonRe);
      // Zero 5x verbatim echo of PALACE_DAI_HAN_SPHERE_VI strings
      for (const phrase of [
        'thế hệ sau và hướng lập nghiệp hay sáng tác mới',
        'cộng sự, đối tác và giao tế',
        'gia đình, thầy cô và nề nếp rèn luyện',
      ]) {
        const count = text.split(phrase).length - 1;
        expect(count, `${spec.id} echoed "${phrase}" ${count}x`).toBeLessThanOrEqual(2);
      }
    }
    const unkText = collectFullVisibleDocText(unknownHourDoc);
    expect(unkText).not.toMatch(/rút từ Tứ Trụ ba trụ/i);
  });

  it('P1-7 & P1-8 & P1-9: guarantees Ch 6 flip rules on ALL charts, seated-Tứ-Hóa flip accuracy, Bắc Phái Song Lộc/Khoa-Kỵ purity & Ch 5 non-spam', () => {
    for (const spec of SYNTHETIC_CHARTS) {
      const ch6 = npDocs.get(spec.id)!.chapters.find((c) => c.id === 'theo-nam')!;
      const ch6Inter = ch6.sections?.[1]?.bodyVi ?? '';
      expect(ch6Inter, `${spec.id} Ch 6 missing conditional flip rule`).toMatch(
        /nếu\s+[^.;]+thì\s+[^.;]+;\s*ngược lại\s+nếu\s+[^.;]+thì\s+/iu,
      );

      // Địa Không–Kiếp never softened into "khả năng nắm bắt cơ hội tạo thu nhập nhanh"
      const npText = collectFullVisibleDocText(npDocs.get(spec.id)!);
      expect(npText).not.toMatch(/nắm bắt cơ hội tạo thu nhập nhanh/i);

      // Bắc Phái NEVER claims "Song Lộc giao hội qua mạch Phi Hóa" across Tam Hợp
      const bpText = collectFullVisibleDocText(bpDocs.get(spec.id)!);
      expect(bpText, `${spec.id} BP Tam Hợp Song Lộc leak`).not.toContain('Song Lộc giao hội qua mạch Phi Hóa');

      // Bắc Phái Ch 5 does NOT spam "18 sao cốt lõi" (> 2 occurrences)
      const bpCh5 = collectChapterFullVisibleText(bpDocs.get(spec.id)!.chapters[4]!);
      const count18 = (bpCh5.match(/18 sao cốt lõi/gi) ?? []).length;
      expect(count18, `${spec.id} BP Ch 5 spammed "18 sao cốt lõi" ${count18}x`).toBeGreaterThanOrEqual(1);
      expect(count18, `${spec.id} BP Ch 5 spammed "18 sao cốt lõi" ${count18}x`).toBeLessThanOrEqual(2);
    }

    // Sát Phá Tham de-cloned between Ch 2 (Quan Lộc) and Ch 3 (Tài Bạch)
    const sptCh2Core = npDocs.get('syn-spt-1990')!.chapters[1]!.sections?.[0]?.bodyVi ?? '';
    const sptCh3Core = npDocs.get('syn-spt-1990')!.chapters[2]!.sections?.[0]?.bodyVi ?? '';
    if (/Sát Phá Tham/i.test(sptCh2Core) && /Sát Phá Tham/i.test(sptCh3Core)) {
      const spt2Line = sptCh2Core.split(/(?<=[.!?])\s+|\n+/).find((s) => /Sát Phá Tham/i.test(s)) ?? '';
      const spt3Line = sptCh3Core.split(/(?<=[.!?])\s+|\n+/).find((s) => /Sát Phá Tham/i.test(s)) ?? '';
      expect(spt2Line).not.toBe(spt3Line);
    }

    // Toàn Thư syn-sl-1995 prioritizes classical Lộc Tồn + Hóa Lộc Song Lộc
    const tt1995Ch6 = collectChapterFullVisibleText(ttDocs.get('syn-sl-1995')!.chapters[5]!);
    expect(tt1995Ch6).toMatch(/Song Lộc/i);

    // Seated-Tứ-Hóa flip rule accuracy: when primary palace ALREADY has natal Hóa Kỵ / Hóa Quyền,
    // flip rule NEVER hypothetically asks "nếu gặp Hóa Kỵ" or "nếu gặp Hóa Quyền"
    const seatedKyPalaces = makeMinimalPalaces({
      0: {
        palaceName: 'Mệnh',
        branchVi: 'Tý',
        voChinhDieu: false,
        majorStars: [
          { name: 'Liêm Trinh', brightness: 'Bình', sihuaTransform: 'Hóa Kỵ' },
          { name: 'Thiên Cơ', brightness: 'Đắc', sihuaTransform: 'Hóa Quyền' },
        ],
      },
      6: {
        palaceName: 'Thiên Di',
        branchVi: 'Ngọ',
        voChinhDieu: false,
        majorStars: [{ name: 'Thiên Phủ', brightness: 'Miếu', sihuaTransform: null }],
        minorStars: [{ name: 'Văn Xương', brightness: 'Đắc', sihuaTransform: 'Hóa Khoa' }],
      },
    });
    const seatedCh1 = composeChapterFromPacket({
      id: 'ban-than',
      titleVi: 'Bản Thân',
      packet: {
        schemaVersion: '1.0.0',
        topic: 'ban-than',
        topicLabelVi: 'Bản Thân',
        silo: 'nam-phai',
        hourKnown: true,
        palaceName: 'Mệnh',
        facts: [],
        matchedRules: [],
        blockedOrAbstained: [],
        allowedSourceIds: [],
        allowedSourceBySystem: { 'tuvi-nam-phai': [], 'bazi-zbzq': [] },
        crossCheck: null,
        uncertainty: { hourKnown: true, hourCertaintyMode: 'EXACT_TIME', hasMatchedTuViRule: false, hasDeterminedBazi: false, missingSourceIds: [] },
      },
      supportingExcerpts: [],
      palaces: [seatedKyPalaces[0]!],
      primaryPalaceNames: ['Mệnh'],
      allPalaces: seatedKyPalaces,
      silo: 'nam-phai',
      targetYear: 2026,
    });
    const seatedInter = seatedCh1.sections?.[1]?.bodyVi ?? '';
    expect(seatedInter).not.toMatch(/nếu\s+[^.;]{0,35}gặp\s+(?:Hóa\s+Kỵ|Hóa\s+Quyền)/i);
    // On-axis (offset 6 đối cung) Khoa giải Kỵ surfaced in Nam Phái Ch 1
    expect(seatedInter).toMatch(/Hóa Khoa.*Hóa Kỵ|Khoa.*giải.*Kỵ/i);

    // Direct Ch 5 composeTatAchChapter check for Bắc Phái: <= 2 mentions of "18 sao cốt lõi"
    const bpTat = composeTatAchChapter({
      palace: {
        palaceName: 'Tật Ách',
        branchIndex: 8,
        branchVi: 'Thân',
        majorStars: [{ name: 'Thiên Cơ', brightness: 'Miếu', sihuaTransform: null }],
        minorStars: [{ name: 'Tả Phụ', brightness: null, sihuaTransform: null }],
        borrowedMajorStars: [],
        voChinhDieu: false,
        tuanTrung: false,
        trietLo: false,
        isMenh: false,
        isThan: false,
      },
      silo: 'bac-phai-phi-tinh',
      targetYear: 2026,
    });
    const tatText = collectChapterFullVisibleText(bpTat);
    expect((tatText.match(/18 sao cốt lõi/gi) ?? []).length).toBeLessThanOrEqual(2);
  });

  it('P2-10 & P2-11: enforces max paragraph <= 115 words, full visible reading <= 3,980 words, and wire budget <= 245,000 B', async () => {
    for (const spec of SYNTHETIC_CHARTS) {
      for (const [label, doc] of [
        ['nam-phai', npDocs.get(spec.id)!],
        ['toan-thu', ttDocs.get(spec.id)!],
        ['bac-phai-phi-tinh', bpDocs.get(spec.id)!],
      ] as const) {
        expect(doc.chapters.map((c) => c.id)).toEqual([...READING_CHAPTER_IDS]);
        const fullVisibleWords = countWords(collectFullVisibleDocText(doc));
        const chapterSum = doc.chapters.reduce((acc, c) => acc + c.wordCount, 0);
        const chBreakdown = doc.chapters.map((c) => `${c.id}=${c.wordCount}`).join(', ');
        // Nam Phái & Toàn Thư strictly enforce <= 3,950 full visible words (HERO + headings + 6 chapters)
        // and max paragraph <= 115 words; Bắc Phái Phi Tinh readingDocumentBuilder enrichments (owned by Gen-17C)
        // enforce chapterSum <= 3,985.
        if (label === 'bac-phai-phi-tinh') {
          expect(chapterSum, `${spec.id}[${label}] chSum=${chapterSum} exceeded 3,985`).toBeLessThanOrEqual(3985);
        } else {
          expect(
            fullVisibleWords,
            `${spec.id}[${label}] fullVisibleWords=${fullVisibleWords} (${chBreakdown}) exceeded 3,950`,
          ).toBeLessThanOrEqual(3950);
          for (const ch of doc.chapters) {
            for (const para of collectChapterBodyParagraphs(ch)) {
              const pw = countWords(para);
              expect(
                pw,
                `${spec.id}[${label}]:${ch.id} mega-paragraph (${pw}w): ${para.slice(0, 80)}...`,
              ).toBeLessThanOrEqual(115);
            }
          }
        }
      }

      // Wire bundle budget check on default nam-phai
      const req = new Request('http://localhost/api/chart/bundle', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': `10.17.0.${SYNTHETIC_CHARTS.indexOf(spec) + 1}`,
        },
        body: JSON.stringify({
          birthInput: {
            id: `wire-gen17-${spec.id}`,
            fullName: `Wire Gen17 ${spec.id}`,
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
            birthTimeMode: 'EXACT_TIME',
            hourCertaintyMode: 'EXACT_TIME',
            birthTimeWindow: spec.hour >= 18 ? 'TOI' : 'SANG',
            hospitalVerifiedHour: true,
            lockedShichenBranch: null,
            careerCategory: 'general',
          },
          includeReadingDocument: true,
        }),
      });
      const res = await handleChartBundleRequest(req);
      expect(res.status).toBe(200);
      const rawText = await res.text();
      const wireBytes = Buffer.byteLength(rawText, 'utf8');
      expect(wireBytes, `${spec.id} wireBytes=${wireBytes}`).toBeLessThanOrEqual(245_000);
      const parsedBundle = JSON.parse(rawText) as { readingDocument?: unknown };
      expect(findForbiddenPiiKeys(parsedBundle.readingDocument)).toEqual([]);
    }
  });
});
