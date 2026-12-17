import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  READING_CHAPTER_IDS,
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
  type BundleForEvidenceInput,
} from '../../api/_lib/readingEvidenceBuilder.js';
import {
  buildPalaceAuxSynthesisSentence,
  describeHealthCulturalFacts,
  lowerFirstVi,
  type TopicPalaceInput,
} from '../../shared/engine/helpers/palaceHelpers.js';
import {
  composeChapterFromPacket,
  type ReadingTimingContextInput,
  type TopicEvidencePacketV2,
} from '../../shared/engine/composer/discourseComposer.js';
import {
  evaluateToanThuQ1Patterns,
  selectToanThuPatternsForChapter,
} from '../../shared/engine/rules/toanThuCachCucDetector.js';

// ---------------------------------------------------------------------------
// Synthetic Non-PII Test Fixtures (Gen-15D Classical Nam Phái + Multi-School 50/50)
// ---------------------------------------------------------------------------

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

const SYNTHETIC_CHARTS: readonly SyntheticChartSpec[] = [
  { id: 'syn1-1995', gender: 'male', year: 1995, month: 6, day: 15, hour: 10, minute: 30, birthLocation: 'Hà Nội' },
  { id: 'syn2-1968', gender: 'female', year: 1968, month: 3, day: 12, hour: 14, minute: 0, birthLocation: 'Đà Nẵng' },
  { id: 'syn3-1990', gender: 'male', year: 1990, month: 11, day: 22, hour: 8, minute: 15, birthLocation: 'TP. Hồ Chí Minh' },
  { id: 'syn4-1985', gender: 'female', year: 1985, month: 4, day: 5, hour: 20, minute: 0, birthLocation: 'Huế' },
  { id: 'syn5-1993', gender: 'male', year: 1993, month: 11, day: 22, hour: 2, minute: 0, birthLocation: 'Hà Nội' },
];

const YOUTH_SYNTHETIC_CHART: SyntheticChartSpec = {
  id: 'syn6-2004-youth',
  gender: 'male',
  year: 2004,
  month: 5,
  day: 10,
  hour: 9,
  minute: 30,
  birthLocation: 'Đà Nẵng',
};

const ALL_SILOS: readonly ReadingSiloId[] = ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'];

const DEFAULT_WIRE_BUDGET_BYTES = 245_000;
const BAC_PHAI_WIRE_BUDGET_BYTES = 240_000;
const DOCUMENT_WORD_CAP = 3985;

const AI_ANALYST_BUZZWORD_RE =
  /(?<![\p{L}\p{N}])(?:cấu trúc|tín hiệu|kiểm chứng|thanh khoản|biên độ|ngưỡng|dữ kiện|đầu việc|tách bạch|biến số|quy ước|từng quý|thực chứng|phân kỳ)(?![\p{L}\p{N}])/giu;

const MID_SENTENCE_NET_CAP_RE =
  /nét\s+[A-ZĐÀÁẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬÈÉẺẼẸÊẾỀỂỄỆÌÍỈĨỊÒÓỎÕỌÔỐỒỔỖỘƠỚỜỞỠỢÙÚỦŨỤƯỨỪỬỮỰỲÝỶỸỴ]/gu;

function buildDocForSpec(spec: SyntheticChartSpec, activeSilo: ReadingSiloId): ReadingDocumentV2 {
  const birthInput = {
    id: `gen15-${activeSilo}-${spec.id}`,
    fullName: `Kiểm Thử Gen15 ${spec.id}`,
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
    birthTimeMode: 'EXACT_TIME' as const,
    hourCertaintyMode: 'EXACT_TIME' as const,
    birthTimeWindow: spec.hour >= 18 ? ('TOI' as const) : ('SANG' as const),
    hospitalVerifiedHour: true,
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
  if (!computed.ok) throw new Error(`computeServerChartBundle failed for ${spec.id}[${activeSilo}]: ${computed.message}`);
  const bundle = computed.bundle as unknown as BundleForEvidenceInput;
  const groundedReadings: Partial<Record<GroundedReadingTopic, ReturnType<typeof synthesizeGroundedTopicReadingSync>>> = {};
  for (const topic of GROUNDED_READING_TOPICS) {
    groundedReadings[topic] = synthesizeGroundedTopicReadingSync(computed.bundle, topic, {
      hourCertaintyMode: 'EXACT_TIME',
    });
  }
  return buildReadingDocumentForBundle(
    bundle,
    groundedReadings as Record<GroundedReadingTopic, ReturnType<typeof synthesizeGroundedTopicReadingSync>>,
    { hourCertaintyMode: 'EXACT_TIME', targetYear: 2026 },
  );
}

function collectChapterProse(ch: ChapterDocumentV2): string {
  return [
    ch.leadParagraphVi,
    ...(ch.sections ?? []).flatMap((s) => [s.headingVi, s.bodyVi, ...(s.highlightsVi ?? [])]),
    ch.baziBlock?.summaryVi ?? '',
    ch.baziBlock?.comparisonSummaryVi ?? '',
    ch.baziBlock?.practicalShiftVi ?? '',
    ch.practicalImplicationVi,
    ...(ch.guidanceBulletsVi ?? []),
    ch.culturalScopeNoteVi ?? '',
  ]
    .filter(Boolean)
    .join('\n');
}

function collectDocProse(doc: ReadingDocumentV2): string {
  return [
    doc.hero.subtitleVi,
    ...(doc.hero.keyTakeawaysVi ?? []),
    ...doc.chapters.map(collectChapterProse),
  ]
    .filter(Boolean)
    .join('\n');
}

function collectChapterTuviOnlyProse(doc: ReadingDocumentV2): string {
  return doc.chapters
    .map((ch) =>
      [
        ch.leadParagraphVi,
        ...(ch.sections ?? []).flatMap((s) => [s.bodyVi, ...(s.highlightsVi ?? [])]),
        ch.practicalImplicationVi,
        ...(ch.guidanceBulletsVi ?? []),
      ]
        .filter(Boolean)
        .join(' '),
    )
    .join(' ');
}

function computeNgramOverlapPct(textA: string, textB: string, n: number): number {
  const toSet = (raw: string): Set<string> => {
    const tokens = raw
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
      .split(/\s+/)
      .filter(Boolean);
    const out = new Set<string>();
    for (let i = 0; i + n <= tokens.length; i++) {
      out.add(tokens.slice(i, i + n).join(' '));
    }
    return out;
  };
  const setA = toSet(textA);
  const setB = toSet(textB);
  if (setA.size === 0 || setB.size === 0) return 0;
  let shared = 0;
  for (const g of setB) {
    if (setA.has(g)) shared++;
  }
  return (shared / Math.min(setA.size, setB.size)) * 100;
}

function makeMinimalPalaces(overrides: Partial<Record<number, Partial<TopicPalaceInput>>>): TopicPalaceInput[] {
  const branches = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  const names = [
    'Phúc Đức', 'Điền Trạch', 'Quan Lộc', 'Nô Bộc', 'Thiên Di', 'Tật Ách',
    'Tài Bạch', 'Tử Tức', 'Phu Thê', 'Huynh Đệ', 'Mệnh', 'Phụ Mẫu',
  ];
  return branches.map((branchVi, idx) => ({
    palaceName: names[idx]!,
    branchIndex: idx,
    branchVi,
    majorStars: [],
    minorStars: [],
    borrowedMajorStars: [],
    voChinhDieu: true,
    tuanTrung: false,
    trietLo: false,
    isMenh: idx === 10,
    isThan: idx === 0,
    ...(overrides[idx] ?? {}),
  }));
}

async function fetchWireBundle(spec: SyntheticChartSpec, activeSilo: ReadingSiloId) {
  resetRateLimitStore();
  const payload = {
    name: `Kiểm Thử Gen15 ${spec.id}`,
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
    birthTimeMode: 'EXACT_TIME',
    hourCertaintyMode: 'EXACT_TIME',
    birthTimeWindow: spec.hour >= 18 ? 'TOI' : 'SANG',
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'general',
  };
  const res = await handleChartBundleRequest(
    new Request('http://localhost/api/chart/bundle', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    }),
  );
  expect(res.status, `${spec.id}[${activeSilo}] HTTP 200`).toBe(200);
  const rawText = await res.text();
  const bytes = Buffer.byteLength(rawText, 'utf8');
  const json = JSON.parse(rawText) as { readingDocument?: ReadingDocumentV2 };
  expect(json.readingDocument, `${spec.id}[${activeSilo}] readingDocument`).toBeDefined();
  return { bytes, doc: json.readingDocument! };
}

describe('Gen-15D Classical Nam Phái & Multi-School (Toàn Thư + Bắc Phái Phi Tinh) 50/50 Gate', () => {
  const docsByChartAndSilo = new Map<string, ReadingDocumentV2>();
  let youthNamPhaiDoc: ReadingDocumentV2;

  beforeAll(async () => {
    await ensureServerDataReady();
    for (const spec of SYNTHETIC_CHARTS) {
      for (const silo of ALL_SILOS) {
        docsByChartAndSilo.set(`${spec.id}:${silo}`, buildDocForSpec(spec, silo));
      }
    }
    youthNamPhaiDoc = buildDocForSpec(YOUTH_SYNTHETIC_CHART, 'nam-phai');
  }, 60_000);

  afterEach(() => {
    resetRateLimitStore();
  });

  // =========================================================================
  // PART A — Classical Nam Phái Prose 50/50
  // =========================================================================

  describe('Part A — Nam Phái Classical Prose Mastery', () => {
    it('A1: restores BOTH Tam Hợp wings + Đối cung in Ch 1–4 Interactions across all 5 synthetic charts (nam-phai & toan-thu)', () => {
      for (const spec of SYNTHETIC_CHARTS) {
        for (const silo of ['nam-phai', 'toan-thu'] as const) {
          const doc = docsByChartAndSilo.get(`${spec.id}:${silo}`)!;
          for (const ch of doc.chapters.slice(0, 4)) {
            const interBody = ch.sections?.[1]?.bodyVi ?? '';
            expect(interBody, `${spec.id}[${silo}]:${ch.id} missing Tam Hợp`).toMatch(/tam hợp/i);
            expect(interBody, `${spec.id}[${silo}]:${ch.id} missing Đối cung`).toMatch(/đối cung|đối chiếu/i);
            // Both Tam Hợp wings joined by " và " must appear inside the Tam Hợp clause
            expect(interBody, `${spec.id}[${silo}]:${ch.id} missing paired wings`).toMatch(
              /(?:hai cánh tam hợp|cặp tam hợp)[^.]+\s+và\s+[^.]+/i,
            );
          }
        }
      }
    });

    it('A2: stops positive-washing Sát/Cô/Dâm stars and eliminates 100% of "bổ trợ/góp thêm sắc thái thực tế"', () => {
      for (const spec of SYNTHETIC_CHARTS) {
        for (const silo of ALL_SILOS) {
          const doc = docsByChartAndSilo.get(`${spec.id}:${silo}`)!;
          const text = collectDocProse(doc);
          expect(text, `${spec.id}[${silo}] leaked sắc thái thực tế`).not.toMatch(
            /(?:bổ trợ|góp)\s+thêm\s+sắc\s+thái\s+thực\s+tế/iu,
          );
          expect(text, `${spec.id}[${silo}] positive-washed Sát/Cô/Dâm`).not.toMatch(
            /(?:Quả Tú|Cô Thần|Thiên Riêu|Kiếp Sát|Thiên Hình|Tang Môn|Đẩu Quân|Địa Không|Địa Kiếp|Kình Dương|Linh Tinh|Hỏa Tinh|Thiên Hư)[^.;\n]{0,40}(?:giữ tâm thế hiền hòa|tăng khí chất ngay ngắn|được cấp trên tin cậy|kích hoạt dòng vốn)/iu,
          );
        }
      }

      // Direct palaceHelpers unit check: Đào Hoa + Quả Tú + Thiên Riêu NEVER lumped under "Cát phụ tinh ... trợ lực"
      const synthPalace: TopicPalaceInput = {
        palaceName: 'Mệnh',
        branchIndex: 7,
        branchVi: 'Mùi',
        majorStars: [{ name: 'Liêm Trinh', brightness: 'Đắc', sihuaTransform: 'Hóa Kỵ' }],
        minorStars: [
          { name: 'Thanh Long', brightness: null, sihuaTransform: null },
          { name: 'Quả Tú', brightness: null, sihuaTransform: null },
          { name: 'Thiên Riêu', brightness: 'Hãm', sihuaTransform: null },
          { name: 'Đào Hoa', brightness: null, sihuaTransform: null },
        ],
        borrowedMajorStars: [],
        voChinhDieu: false,
        tuanTrung: false,
        trietLo: false,
        isMenh: true,
        isThan: false,
      };
      const auxSynth = buildPalaceAuxSynthesisSentence(synthPalace, 'nam-phai');
      expect(auxSynth).toContain('Thanh Long');
      expect(auxSynth).not.toMatch(/Cát phụ tinh[^.;]*(?:Quả Tú|Thiên Riêu|Đào Hoa)/i);
      expect(auxSynth).toMatch(/;\s*còn\s+[^.]*(?:Đào Hoa|Quả Tú|Thiên Riêu)[^.]*khiến/i);
    });

    it('A3: surfaces Ch 6 Lưu Động Tinh + natal collisions + 2026 seasonal Lưu Nguyệt branch windows across all 5 charts', () => {
      for (const spec of SYNTHETIC_CHARTS) {
        const doc = docsByChartAndSilo.get(`${spec.id}:nam-phai`)!;
        const ch6Timing = doc.chapters.find((c) => c.id === 'theo-nam')?.sections?.[2]?.bodyVi ?? '';
        expect(ch6Timing, `${spec.id} missing Lưu Lộc Tồn`).toContain('Lưu Lộc Tồn');
        expect(ch6Timing, `${spec.id} missing Lưu Thiên Mã`).toContain('Lưu Thiên Mã');
        expect(ch6Timing, `${spec.id} missing Lưu Kình Dương`).toContain('Lưu Kình Dương');
        expect(ch6Timing, `${spec.id} missing Lưu Đà La`).toContain('Lưu Đà La');
        expect(ch6Timing, `${spec.id} missing Lưu Tang Môn`).toContain('Lưu Tang Môn');
        expect(ch6Timing, `${spec.id} missing Lưu Bạch Hổ`).toContain('Lưu Bạch Hổ');
        expect(ch6Timing, `${spec.id} missing Lưu Nguyệt seasonal window`).toMatch(
          /Lưu Nguyệt\s+2026.*(?:Xuân\s*\(Dần–Mão–Thìn\)|Hạ\s*\(Tỵ–Ngọ–Mùi\)|Thu\s*\(Thân–Dậu–Tuất\)|Đông\s*\(Hợi–Tý–Sửu\))/i,
        );
      }

      // Specific natal collision checks on verified synthetic charts:
      const doc1995Ch6 = docsByChartAndSilo.get('syn1-1995:nam-phai')!.chapters.find((c) => c.id === 'theo-nam')!.sections![2]!.bodyVi;
      expect(doc1995Ch6, 'syn1-1995 should detect Triệt Lộ on Lưu Niên Nô Bộc (Ngọ)').toMatch(
        /Triệt Lộ án ngữ cung Lưu Niên Nô Bộc \(Ngọ\)/i,
      );
      const doc1968Ch6 = docsByChartAndSilo.get('syn2-1968:nam-phai')!.chapters.find((c) => c.id === 'theo-nam')!.sections![2]!.bodyVi;
      expect(doc1968Ch6, 'syn2-1968 should detect Kình trùng Kình (Phu Thê – Ngọ)').toMatch(
        /Kình trùng Kình \(Phu Thê – Ngọ\)/i,
      );
    });

    it('A4: emits concrete conditional flip rules (Nếu ... thì ...; ngược lại nếu ... thì ...) & named Nam Phái Cách cục', () => {
      for (const spec of SYNTHETIC_CHARTS) {
        const doc = docsByChartAndSilo.get(`${spec.id}:nam-phai`)!;
        for (const ch of doc.chapters.slice(0, 4)) {
          const interBody = ch.sections?.[1]?.bodyVi ?? '';
          expect(interBody, `${spec.id}:${ch.id} missing conditional flip`).toMatch(
            /nếu\s+[^.;]+thì\s+[^.;]+;\s*ngược lại\s+nếu\s+[^.;]+thì\s+/iu,
          );
        }
      }

      // Named Nam Phái classical Cách cục surfaced cleanly:
      const c1995Ch1 = docsByChartAndSilo.get('syn1-1995:nam-phai')!.chapters[0]!.sections![0]!.bodyVi;
      expect(c1995Ch1).toMatch(/Nhật Nguyệt đồng cung/i);
      const c1990Ch1 = docsByChartAndSilo.get('syn3-1990:nam-phai')!.chapters[0]!.sections![0]!.bodyVi;
      expect(c1990Ch1).toMatch(/Liêm Sát Mùi/i);
      const c1968Ch2 = docsByChartAndSilo.get('syn2-1968:nam-phai')!.chapters[1]!.sections![0]!.bodyVi;
      expect(c1968Ch2).toMatch(/Cơ Nguyệt Đồng Lương/i);
    });

    it('A5: enforces strict {0, 4, 6, 8} Khoa giải Kỵ geometry — NEVER claims off-axis Văn Xương Hóa Khoa (Dậu) mitigates Liêm Trinh Hóa Kỵ (Mùi)', () => {
      const palaces = makeMinimalPalaces({
        7: {
          palaceName: 'Mệnh',
          branchVi: 'Mùi',
          voChinhDieu: false,
          isMenh: true,
          majorStars: [
            { name: 'Liêm Trinh', brightness: 'Đắc', sihuaTransform: 'Hóa Kỵ' },
            { name: 'Thất Sát', brightness: 'Đắc', sihuaTransform: null },
          ],
        },
        9: {
          palaceName: 'Phúc Đức',
          branchVi: 'Dậu',
          voChinhDieu: true,
          isThan: true,
          minorStars: [{ name: 'Văn Xương', brightness: 'Bình', sihuaTransform: 'Hóa Khoa' }],
        },
        8: {
          palaceName: 'Phụ Mẫu',
          branchVi: 'Thân',
          voChinhDieu: false,
          majorStars: [{ name: 'Thiên Đồng', brightness: 'Đắc', sihuaTransform: null }],
        },
      });
      const offAxisTiming: ReadingTimingContextInput = {
        targetYear: 2026,
        nominalAge: 21,
        yearCanChiVi: 'Bính Ngọ',
        daiHanPalaceBranch: 8,
        daiHanPalaceName: 'Phụ Mẫu',
        daiHanBranchVi: 'Thân',
        daiHanStemVi: 'Bính',
        daiHanStartAge: 14,
        daiHanEndAge: 23,
        luuNienPalaceBranch: 6,
        luuNienPalaceName: 'Huynh Đệ',
        luuNienBranchVi: 'Ngọ',
        tieuHanPalaceBranch: 0,
        tieuHanPalaceName: 'Nô Bộc',
        tieuHanBranchVi: 'Tý',
        banMenhSihua: [
          { starName: 'Liêm Trinh', transformVi: 'Hóa Kỵ', branchIndex: 7, branchVi: 'Mùi', palaceName: 'Mệnh' },
          { starName: 'Văn Xương', transformVi: 'Hóa Khoa', branchIndex: 9, branchVi: 'Dậu', palaceName: 'Phúc Đức' },
        ],
        daiHanSihua: [
          { starName: 'Thiên Đồng', transformVi: 'Hóa Lộc', branchIndex: 8, branchVi: 'Thân', palaceName: 'Phụ Mẫu' },
          { starName: 'Văn Xương', transformVi: 'Hóa Khoa', branchIndex: 9, branchVi: 'Dậu', palaceName: 'Phúc Đức' },
          { starName: 'Liêm Trinh', transformVi: 'Hóa Kỵ', branchIndex: 7, branchVi: 'Mùi', palaceName: 'Mệnh' },
        ],
        luuNienSihua: [
          { starName: 'Thiên Đồng', transformVi: 'Hóa Lộc', branchIndex: 8, branchVi: 'Thân', palaceName: 'Phụ Mẫu' },
          { starName: 'Văn Xương', transformVi: 'Hóa Khoa', branchIndex: 9, branchVi: 'Dậu', palaceName: 'Phúc Đức' },
          { starName: 'Liêm Trinh', transformVi: 'Hóa Kỵ', branchIndex: 7, branchVi: 'Mùi', palaceName: 'Mệnh' },
        ],
      };
      const packet: TopicEvidencePacketV2 = {
        topic: 'tuvi_annual',
        palaces: [palaces[8]!, palaces[0]!],
        matchedRules: [],
        supportingExcerpts: [],
        uncertainty: { hourCertaintyMode: 'EXACT_TIME' },
      };
      const ch6 = composeChapterFromPacket({
        id: 'theo-nam',
        titleVi: 'Vận trình năm 2026',
        packet,
        palaces: [palaces[8]!, palaces[0]!],
        allPalaces: palaces,
        thanPalace: palaces[9],
        supportingExcerpts: [],
        timing: offAxisTiming,
        targetYear: 2026,
        lunarYearStemVi: 'Bính',
        silo: 'nam-phai',
      });
      const ch6Text = collectChapterProse(ch6);
      // Offset |9 - 7| = 2 NOT in {0, 4, 6, 8} -> MUST NOT claim Khoa giải Kỵ!
      expect(ch6Text).not.toMatch(/Khoa giải/i);
      expect(ch6Text).not.toMatch(/Văn Xương Hóa Khoa[^.\n]*(?:hòa giải|giải Kỵ|tiết chế Liêm Trinh)/i);
    });

    it('A6 & A7: purges AI-analyst buzzwords, meta-talk, capitalization errors, duplicate labels, and respects female & youth calibration', () => {
      // Unit check lowerFirstVi
      expect(lowerFirstVi('Biết cách nói chuyện nhẹ nhàng')).toBe('biết cách nói chuyện nhẹ nhàng');
      expect(lowerFirstVi('Thái Dương tỏa sáng')).toBe('Thái Dương tỏa sáng');

      for (const spec of SYNTHETIC_CHARTS) {
        for (const silo of ALL_SILOS) {
          const doc = docsByChartAndSilo.get(`${spec.id}:${silo}`)!;
          const text = collectDocProse(doc);
          expect(text.match(AI_ANALYST_BUZZWORD_RE) ?? [], `${spec.id}[${silo}] buzzwords`).toEqual([]);
          expect(text.match(MID_SENTENCE_NET_CAP_RE) ?? [], `${spec.id}[${silo}] mid-sentence cap`).toEqual([]);
          expect(text, `${spec.id}[${silo}] chỉ xét chiếu`).not.toMatch(/chỉ xét chiếu/i);
          expect(text, `${spec.id}[${silo}] Hai hệ cho hai góc nhìn`).not.toMatch(/Hai hệ cho hai góc nhìn/i);
          expect(text, `${spec.id}[${silo}] Tứ thế duplicate`).not.toMatch(/Tứ thế cung Mệnh\s*\(cung Mệnh\)/i);
          expect(text, `${spec.id}[${silo}] lowercase Lưu niên cung`).not.toMatch(/Lưu niên cung /u);
          expect(text, `${spec.id}[${silo}] độ mở hướng ngoại on Phúc/Tài`).not.toMatch(
            /(?:Phúc Đức|Tài Bạch)[^.\n]*tạo độ mở hướng ngoại/i,
          );
        }
      }

      // Female charts (1968 & 1985) carry authentic Nam Phái female-chart perspective
      for (const femaleId of ['syn2-1968', 'syn4-1985']) {
        const doc = docsByChartAndSilo.get(`${femaleId}:nam-phai`)!;
        const ch1And4 = `${collectChapterProse(doc.chapters[0]!)} ${collectChapterProse(doc.chapters[3]!)}`;
        expect(ch1And4, `${femaleId} female Nam Phái framing`).toMatch(/nữ mệnh/i);
      }

      // Youth chart (age <= 24) stays grounded without CFO/corporate jargon in Ch 1–4 guidance
      const youthGuidance = youthNamPhaiDoc.chapters
        .slice(0, 4)
        .flatMap((c) => c.guidanceBulletsVi ?? [])
        .join('\n');
      expect(youthGuidance).not.toMatch(/tỷ lệ vay|tích sản lõi|bạn đời/i);
    });
  });

  // =========================================================================
  // PART B — Multi-School Authenticity (Toàn Thư + Bắc Phái Phi Tinh) 50/50
  // =========================================================================

  describe('Part B — Multi-School Authenticity & Anti-Clone Mastery', () => {
    it('B1: kills MS-DQ4 cross-school copy-paste (< 40% 5-gram total & < 40% Ch 1–4 Timing 4-gram) and emits live BP Phi Hóa vectors', () => {
      for (const spec of SYNTHETIC_CHARTS) {
        const ttDoc = docsByChartAndSilo.get(`${spec.id}:toan-thu`)!;
        const bpDoc = docsByChartAndSilo.get(`${spec.id}:bac-phai-phi-tinh`)!;

        const total5Gram = computeNgramOverlapPct(
          collectChapterTuviOnlyProse(ttDoc),
          collectChapterTuviOnlyProse(bpDoc),
          5,
        );
        expect(total5Gram, `${spec.id} TT-vs-BP 5-gram=${total5Gram.toFixed(1)}%`).toBeLessThan(40);

        for (let idx = 0; idx < 4; idx++) {
          const ttTim = ttDoc.chapters[idx]?.sections?.[2]?.bodyVi ?? '';
          const bpTim = bpDoc.chapters[idx]?.sections?.[2]?.bodyVi ?? '';
          expect(bpTim.trim().length, `${spec.id} BP Ch${idx + 1} timing must be non-empty`).toBeGreaterThan(40);
          expect(bpTim, `${spec.id} BP Ch${idx + 1} timing must mention Phi Hóa / Thể vận / Đại Vận`).toMatch(
            /Đại Vận|Lưu Niên|Phi Tứ Hóa|Hóa Lộc|Hóa Quyền|Hóa Khoa|Hóa Kỵ/i,
          );
          const tim4Gram = computeNgramOverlapPct(ttTim, bpTim, 4);
          expect(tim4Gram, `${spec.id} Ch${idx + 1} timing 4-gram=${tim4Gram.toFixed(0)}%`).toBeLessThan(40);
        }
      }

      // BP Ch 5 uses "18 sao cốt lõi" and includes seated core auxiliary Tả Phù / Tả Phụ on syn1-1995 (never omitted!)
      const bp1995Ch5 = collectChapterProse(docsByChartAndSilo.get('syn1-1995:bac-phai-phi-tinh')!.chapters[4]!);
      const tt1995Ch5 = collectChapterProse(docsByChartAndSilo.get('syn1-1995:toan-thu')!.chapters[4]!);
      expect(bp1995Ch5).toMatch(/18 sao cốt lõi/i);
      expect(bp1995Ch5).toMatch(/Tả Phù|Tả Phụ/i);
      expect(computeNgramOverlapPct(bp1995Ch5, tt1995Ch5, 5)).toBeLessThan(35);

      // BP Ch 3 Văn Khúc at Tài Bạch uses finance/accounting gloss, NEVER cloning Văn Xương speech template
      const bp1995Ch3 = collectChapterProse(docsByChartAndSilo.get('syn1-1995:bac-phai-phi-tinh')!.chapters[2]!);
      expect(bp1995Ch3).toMatch(/Văn Khúc[^.\n]*(?:dòng tiền|sổ sách|khế ước|thương lượng)/i);
      expect(bp1995Ch3).not.toMatch(/Văn Khúc[^.\n]*diễn đạt mạch lạc về văn thư/i);

      // Unit check describeHealthCulturalFacts for BP includes Tả Phụ/Tả Phù and strips brightness & Tuần/Triệt
      const tatPalace: TopicPalaceInput = {
        palaceName: 'Tật Ách',
        branchIndex: 8,
        branchVi: 'Thân',
        majorStars: [{ name: 'Liêm Trinh', brightness: 'Vượng', sihuaTransform: null }],
        minorStars: [
          { name: 'Tả Phụ', brightness: null, sihuaTransform: null },
          { name: 'Thiên Hình', brightness: 'Hãm', sihuaTransform: null },
        ],
        borrowedMajorStars: [],
        voChinhDieu: false,
        tuanTrung: true,
        trietLo: false,
        isMenh: false,
        isThan: false,
      };
      const bpHealth = describeHealthCulturalFacts(tatPalace, 'bac-phai-phi-tinh') ?? '';
      expect(bpHealth).toContain('18 sao cốt lõi');
      expect(bpHealth).toContain('Tả Phụ');
      expect(bpHealth).not.toContain('Thiên Hình');
      expect(bpHealth).not.toContain('Tuần Trung');
      expect(bpHealth).not.toContain('Vượng');
    });

    it('B2: enforces Toàn Thư purity (0 Lợi địa, 0 Phủ Tướng triều viên on Tật Ách in detector/composer, 0 colon splice, 0 stubs, Thân cư restored across 15/15)', () => {
      for (const spec of SYNTHETIC_CHARTS) {
        const ttDoc = docsByChartAndSilo.get(`${spec.id}:toan-thu`)!;
        const ttText = collectDocProse(ttDoc);
        expect(ttText, `${spec.id}[toan-thu] leaked Lợi địa`).not.toContain('Lợi địa');
        expect(ttText, `${spec.id}[toan-thu] Ch 1 broken colon splice`).not.toMatch(/:\s*Theo Tử Vi Đẩu Số Toàn Thư/);
        expect(ttText, `${spec.id}[toan-thu] thin stub`).not.toMatch(/Theo bản Can hóa Toàn Thư/i);

        // Thân cư restored in Ch 1 Core across ALL 3 schools!
        for (const silo of ALL_SILOS) {
          const doc = docsByChartAndSilo.get(`${spec.id}:${silo}`)!;
          const ch1Core = doc.chapters[0]?.sections?.[0]?.bodyVi ?? '';
          expect(ch1Core, `${spec.id}[${silo}] Ch 1 Core missing Thân cư`).toMatch(/Thân cư|Cung Thân/i);
        }
      }

      // syn1-1995 Toàn Thư specifics:
      const tt1995 = docsByChartAndSilo.get('syn1-1995:toan-thu')!;
      // Ch 1 preserves Thiên Cơ Hóa Lộc (Phúc Đức) in Tứ Hóa bullets
      const ch1Highlights = (tt1995.chapters[0]?.sections?.[1]?.highlightsVi ?? []).join('\n');
      expect(ch1Highlights).toContain('Thiên Cơ Hóa Lộc (Phúc Đức)');
      // Ch 3 has ZERO double "Tử Tướng đồng cung" repetition
      const ch3Core = tt1995.chapters[2]?.sections?.[0]?.bodyVi ?? '';
      expect((ch3Core.match(/Tử Tướng đồng cung/gi) ?? []).length).toBeLessThanOrEqual(1);
      // Ch 6 preserves Lưu Niên Nô Bộc (Ngọ) + Địa Không & Đại Hao
      const ch6Tim = tt1995.chapters[5]?.sections?.[2]?.bodyVi ?? '';
      expect(ch6Tim).toMatch(/Lưu Niên nhập cung Nô Bộc \(Ngọ\)[^.]*Địa Không[^.]*Đại Hao/i);
      // Ch 5 medical disclaimer stays concise (<= 2 occurrences of "không mang tính y khoa" / "bác sĩ")
      const tt1995Ch5 = collectChapterProse(tt1995.chapters[4]!);
      expect((tt1995Ch5.match(/không mang tính y khoa|bác sĩ chuyên khoa/gi) ?? []).length).toBeLessThanOrEqual(2);

      // Detector + Composer directly NEVER emit "Phủ Tướng triều viên" on Tật Ách!
      const ttPalaces = makeMinimalPalaces({
        8: {
          palaceName: 'Tật Ách',
          branchVi: 'Thân',
          voChinhDieu: false,
          majorStars: [{ name: 'Liêm Trinh', brightness: 'Miếu', sihuaTransform: null }],
        },
        0: {
          palaceName: 'Điền Trạch',
          branchVi: 'Tý',
          voChinhDieu: false,
          majorStars: [{ name: 'Thiên Phủ', brightness: 'Miếu', sihuaTransform: null }],
        },
        4: {
          palaceName: 'Phụ Mẫu',
          branchVi: 'Thìn',
          voChinhDieu: false,
          majorStars: [{ name: 'Thiên Tướng', brightness: 'Đắc', sihuaTransform: null }],
        },
      });
      const q1Report = evaluateToanThuQ1Patterns(ttPalaces, { activeDaiHanBranch: 8, lunarYearStemVi: 'Ất' });
      const ch6Hits = selectToanThuPatternsForChapter('theo-nam', q1Report);
      for (const h of ch6Hits) {
        expect(h.nameVi).not.toMatch(/Phủ Tướng/i);
      }
      const directCh6 = composeChapterFromPacket({
        id: 'theo-nam',
        titleVi: 'Vận trình năm 2026',
        packet: {
          topic: 'tuvi_annual',
          palaces: [ttPalaces[8]!],
          matchedRules: [],
          supportingExcerpts: [],
          uncertainty: { hourCertaintyMode: 'EXACT_TIME' },
        },
        palaces: [ttPalaces[8]!],
        allPalaces: ttPalaces,
        supportingExcerpts: [],
        targetYear: 2026,
        lunarYearStemVi: 'Ất',
        silo: 'toan-thu',
      });
      expect(collectChapterProse(directCh6)).not.toMatch(/Phủ Tướng triều viên/i);
    });
  });

  // =========================================================================
  // PART C — Hard Word Budgets, Wire Payload Budgets & Zero PII
  // =========================================================================

  describe('Part C — Canonical Word Ceiling & Wire Payload Budgets', () => {
    it('C1: enforces totalWordCount <= 3,985, core chapters in [480, 850], and tat-ach in [380, 540] across all 15 chart × silo runs', () => {
      for (const spec of SYNTHETIC_CHARTS) {
        for (const silo of ALL_SILOS) {
          const doc = docsByChartAndSilo.get(`${spec.id}:${silo}`)!;
          expect(doc.chapters.map((c) => c.id)).toEqual([...READING_CHAPTER_IDS]);
          const totalWords = doc.chapters.reduce((sum, ch) => sum + ch.wordCount, 0);
          expect(totalWords, `${spec.id}[${silo}] totalWords=${totalWords}`).toBeLessThanOrEqual(DOCUMENT_WORD_CAP);
          for (const ch of doc.chapters) {
            if (ch.id === 'tat-ach') {
              expect(ch.wordCount, `${spec.id}[${silo}]:tat-ach=${ch.wordCount}`).toBeGreaterThanOrEqual(380);
              expect(ch.wordCount, `${spec.id}[${silo}]:tat-ach=${ch.wordCount}`).toBeLessThanOrEqual(540);
            } else {
              expect(ch.wordCount, `${spec.id}[${silo}]:${ch.id}=${ch.wordCount}`).toBeGreaterThanOrEqual(480);
              expect(ch.wordCount, `${spec.id}[${silo}]:${ch.id}=${ch.wordCount}`).toBeLessThanOrEqual(850);
            }
          }
        }
      }
    });

    it('C2: enforces /api/chart/bundle wire JSON <= 245,000 B (<= 240,000 B for bac-phai) and 0 PII keys across all 5 synthetic charts × 3 schools', async () => {
      for (const spec of SYNTHETIC_CHARTS) {
        for (const silo of ALL_SILOS) {
          const { bytes, doc } = await fetchWireBundle(spec, silo);
          expect(findForbiddenPiiKeys(doc), `${spec.id}[${silo}] PII`).toEqual([]);
          const cap = silo === 'bac-phai-phi-tinh' ? BAC_PHAI_WIRE_BUDGET_BYTES : DEFAULT_WIRE_BUDGET_BYTES;
          expect(bytes, `${spec.id}[${silo}] wireBytes=${bytes} > ${cap}`).toBeLessThanOrEqual(cap);
        }
      }
    }, 90_000);
  });
});
