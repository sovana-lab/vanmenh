import { gzipSync } from 'node:zlib';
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

const GEN17_CHARTS: readonly SyntheticChartSpec[] = [
  { id: 'syn1-1995', gender: 'male', year: 1995, month: 6, day: 15, hour: 10, minute: 0, birthLocation: 'Hà Nội' },
  { id: 'syn2-1988', gender: 'female', year: 1988, month: 9, day: 22, hour: 14, minute: 30, birthLocation: 'Đà Nẵng' },
];

const TARGET_SILOS: readonly ReadingSiloId[] = ['toan-thu', 'bac-phai-phi-tinh'];

const MEDICAL_ORGAN_FORBIDDEN_RE =
  /(?<![\p{L}\p{N}])(?:ung thư|đột quỵ|tim mạch|gan mật|dạ dày|tỳ vị|phổi|thận|huyết áp|tiểu đường|xương khớp|phẫu thuật|u bướu|trầm cảm|rối loạn lo âu|bệnh lý|bệnh tật|cố tật|ác bệnh|tàn tật|chết non|giảm thọ|tuổi thọ|viêm\s+[\p{L}]+)(?![\p{L}\p{N}])/iu;

const CH5_DISCLAIMER_SENTENCE_RE =
  /không mang tính y khoa|bác sĩ chuyên khoa|không thay thế tư vấn y tế|tách khỏi y học|không đưa ra đánh giá y tế|tách biệt chuyên môn y khoa|tách khỏi đánh giá cơ quan|không thay thế hay hàm ý nhận định về thể trạng|tuyệt đối không suy diễn sang tình trạng thể chất/i;

const HERO_COVERED_PALACES = new Set([
  'Mệnh',
  'Quan Lộc',
  'Tài Bạch',
  'Phu Thê',
  'Phúc Đức',
  'Điền Trạch',
  'Tật Ách',
]);

function makeBirthInput(spec: SyntheticChartSpec, activeSilo: ReadingSiloId) {
  return {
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
    birthTimeMode: 'EXACT_TIME' as const,
    hourCertaintyMode: 'EXACT_TIME' as const,
    birthTimeWindow: spec.hour >= 18 ? ('TOI' as const) : ('SANG' as const),
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'general',
  };
}

function buildDocForSpec(
  spec: SyntheticChartSpec,
  activeSilo: ReadingSiloId,
): { readonly doc: ReadingDocumentV2; readonly bundle: Record<string, any> } {
  const birthInput = makeBirthInput(spec, activeSilo);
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
  const doc = buildReadingDocumentForBundle(
    bundle,
    groundedReadings as Record<GroundedReadingTopic, ReturnType<typeof synthesizeGroundedTopicReadingSync>>,
    { hourCertaintyMode: 'EXACT_TIME', targetYear: 2026 },
  );
  return { doc, bundle: computed.bundle as Record<string, any> };
}

function collectChapterProse(ch: ChapterDocumentV2, includeBazi = true): string {
  return [
    ch.titleVi,
    ch.leadParagraphVi,
    ...(ch.sections ?? []).flatMap((s) => [s.headingVi, s.bodyVi, ...(s.highlightsVi ?? [])]),
    ...(includeBazi
      ? [
          ch.baziBlock?.verdictLabelVi ?? '',
          ch.baziBlock?.summaryVi ?? '',
          ch.baziBlock?.comparisonSummaryVi ?? '',
          ch.baziBlock?.practicalShiftVi ?? '',
        ]
      : []),
    ch.practicalImplicationVi,
    ...(ch.guidanceBulletsVi ?? []),
    ch.culturalScopeNoteVi ?? '',
  ]
    .filter(Boolean)
    .join('\n');
}

function collectTuViDocProse(doc: ReadingDocumentV2): string {
  return [
    doc.hero.headlineVi,
    doc.hero.subtitleVi,
    ...(doc.hero.keyTakeawaysVi ?? []),
    ...doc.chapters.map((ch) => collectChapterProse(ch, false)),
  ]
    .filter(Boolean)
    .join('\n');
}

function collectEntireDocProse(doc: ReadingDocumentV2): string {
  return [
    doc.hero.headlineVi,
    doc.hero.subtitleVi,
    ...(doc.hero.keyTakeawaysVi ?? []),
    ...doc.chapters.map((ch) => collectChapterProse(ch, true)),
    ...Object.values(doc.palaceDetailsByBranch ?? {}).map((d) =>
      [d.summaryVi, d.vcdNoticeVi ?? '', d.culturalScopeNoteVi ?? ''].filter(Boolean).join(' '),
    ),
  ]
    .filter(Boolean)
    .join('\n');
}

function tokenizeVi(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function computeNgramJaccard(textA: string, textB: string, n: number): number {
  const toNgrams = (raw: string): Set<string> => {
    const toks = tokenizeVi(raw);
    const out = new Set<string>();
    for (let i = 0; i + n <= toks.length; i++) {
      out.add(toks.slice(i, i + n).join(' '));
    }
    return out;
  };
  const setA = toNgrams(textA);
  const setB = toNgrams(textB);
  if (setA.size === 0 || setB.size === 0) return 0;
  let inter = 0;
  for (const g of setA) {
    if (setB.has(g)) inter++;
  }
  const union = setA.size + setB.size - inter;
  return union === 0 ? 0 : inter / union;
}

function computeTokenJaccard(textA: string, textB: string): number {
  const setA = new Set(tokenizeVi(textA));
  const setB = new Set(tokenizeVi(textB));
  if (setA.size === 0 || setB.size === 0) return 0;
  let inter = 0;
  for (const t of setA) {
    if (setB.has(t)) inter++;
  }
  const union = setA.size + setB.size - inter;
  return union === 0 ? 0 : inter / union;
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

describe('Gen-17C Multi-School Classical (Toàn Thư + Bắc Phái Phi Tinh) 50/50 Gate', () => {
  const built = new Map<string, { readonly doc: ReadingDocumentV2; readonly bundle: Record<string, any> }>();

  beforeAll(async () => {
    await ensureServerDataReady();
    for (const spec of GEN17_CHARTS) {
      for (const silo of TARGET_SILOS) {
        built.set(`${spec.id}:${silo}`, buildDocForSpec(spec, silo));
      }
    }
  }, 60_000);

  afterEach(() => {
    resetRateLimitStore();
  });

  const getDoc = (id: string, silo: ReadingSiloId) => built.get(`${id}:${silo}`)!.doc;
  const chById = (doc: ReadingDocumentV2, id: string) => doc.chapters.find((c) => c.id === id)!;

  it('P1-1: populates Ch 5 (Tật Ách) Timing richly in BOTH toan-thu (Tiểu Hạn + Lưu Niên Tứ Hóa) and bac-phai-phi-tinh (18-star Phi Hóa vectors) with similarity < 0.35 and 0 medical terms', () => {
    for (const spec of GEN17_CHARTS) {
      const ttCh5 = chById(getDoc(spec.id, 'toan-thu'), 'tat-ach');
      const bpCh5 = chById(getDoc(spec.id, 'bac-phai-phi-tinh'), 'tat-ach');

      const ttTim = ttCh5.sections?.[2]?.bodyVi ?? '';
      const bpTim = bpCh5.sections?.[2]?.bodyVi ?? '';

      expect(ttTim, `${spec.id}[toan-thu] Ch5 Timing must mention Đại Hạn`).toMatch(/Đại Hạn/);
      expect(ttTim, `${spec.id}[toan-thu] Ch5 Timing must mention Tiểu Hạn`).toMatch(/Tiểu Hạn/);
      expect(ttTim, `${spec.id}[toan-thu] Ch5 Timing must mention Lưu Niên Tứ Hóa`).toMatch(
        /Lưu Niên\s+2026[^.]*(?:Hóa Lộc|Hóa Quyền|Hóa Khoa|Hóa Kỵ)/i,
      );

      expect(bpTim, `${spec.id}[bac-phai] Ch5 Timing must mention Đại Vận & Phi Hóa`).toMatch(/Đại Vận/);
      expect(bpTim, `${spec.id}[bac-phai] Ch5 Timing must include live Phi Hóa vector`).toMatch(
        /Phi Hóa|phi hóa|phi\s+\S+\s+Hóa\s+(?:Lộc|Quyền|Khoa|Kỵ)/i,
      );
      expect(bpTim, `${spec.id}[bac-phai] Ch5 Timing must NEVER leak Tiểu Hạn or Tam Hợp`).not.toMatch(
        /Tiểu Hạn|tam hợp|Tuần Trung|Triệt Lộ/i,
      );

      const timSim = computeTokenJaccard(ttTim, bpTim);
      expect(timSim, `${spec.id} Ch5 Timing token Jaccard=${timSim.toFixed(3)} >= 0.35`).toBeLessThan(0.35);

      expect(collectChapterProse(ttCh5, true)).not.toMatch(MEDICAL_ORGAN_FORBIDDEN_RE);
      expect(collectChapterProse(bpCh5, true)).not.toMatch(MEDICAL_ORGAN_FORBIDDEN_RE);
    }

    // 1995 specifics: TT Tiểu Hạn hits Tật Ách + Liêm Trinh Hóa Kỵ; BP Lưu Niên Liêm Trinh Hóa Kỵ collides with Liêm Trinh Ly Tâm Tự Hóa Lộc
    const tt1995Tim = chById(getDoc('syn1-1995', 'toan-thu'), 'tat-ach').sections?.[2]?.bodyVi ?? '';
    expect(tt1995Tim).toMatch(/Tiểu Hạn nhập thẳng cung Tật Ách/i);
    expect(tt1995Tim).toContain('Liêm Trinh Hóa Kỵ');

    const bp1995Tim = chById(getDoc('syn1-1995', 'bac-phai-phi-tinh'), 'tat-ach').sections?.[2]?.bodyVi ?? '';
    expect(bp1995Tim).toContain('Liêm Trinh Hóa Kỵ');
    expect(bp1995Tim).toContain('Liêm Trinh Ly Tâm Tự Hóa Lộc');
  });

  it('P1-2: Bắc Phái Hero Takeaway #1 names exact star + Hóa + direction and matches a palace covered in Ch 1–6 (never orphaned Huynh Đệ)', () => {
    for (const spec of GEN17_CHARTS) {
      const bpDoc = getDoc(spec.id, 'bac-phai-phi-tinh');
      const t1 = bpDoc.hero.keyTakeawaysVi[0] ?? '';
      expect(t1, `${spec.id} BP Hero #1 must NOT cite orphaned Huynh Đệ`).not.toContain('Huynh Đệ');
      expect(t1, `${spec.id} BP Hero #1 must name exact Star + Ly Tâm/Hướng Tâm Tự Hóa + Hóa`).toMatch(
        /(?:Tử Vi|Thiên Cơ|Thái Dương|Vũ Khúc|Thiên Đồng|Liêm Trinh|Thiên Phủ|Thái Âm|Tham Lang|Cự Môn|Thiên Tướng|Thiên Lương|Thất Sát|Phá Quân|Tả Phụ|Hữu Bật|Văn Xương|Văn Khúc)\s+(?:Ly Tâm|Hướng Tâm)\s+Tự Hóa\s+(?:Lộc|Quyền|Khoa|Kỵ)/u,
      );
      if (/Hướng Tâm\s+Tự Hóa/i.test(t1)) {
        expect(t1, `${spec.id} BP Hero #1 Hướng Tâm must name opposite source palace`).toMatch(/từ đối cung/i);
      }
      const palMatch = /(?:nhập|trên cung|tại)\s+(Mệnh|Quan Lộc|Tài Bạch|Phu Thê|Phúc Đức|Điền Trạch|Tật Ách)/.exec(t1);
      expect(palMatch, `${spec.id} BP Hero #1 Tự Hóa palace must be in Ch 1–6: "${t1}"`).not.toBeNull();
      expect(HERO_COVERED_PALACES.has(palMatch![1]!)).toBe(true);
    }
  });

  it('P1-3: consolidates Ch 5 non-medical boundary to EXACTLY ONE crisp disclaimer per school (zero spam)', () => {
    for (const spec of GEN17_CHARTS) {
      for (const silo of TARGET_SILOS) {
        const ch5 = chById(getDoc(spec.id, silo), 'tat-ach');
        const ch5Text = collectChapterProse(ch5, true);
        const disclaimerSents = splitSentences(ch5Text).filter((s) => CH5_DISCLAIMER_SENTENCE_RE.test(s));
        expect(
          disclaimerSents.length,
          `${spec.id}[${silo}] Ch5 expected === 1 non-medical disclaimer, got ${disclaimerSents.length}:\n${disclaimerSents.join('\n')}`,
        ).toBe(1);
        expect(ch5.culturalScopeNoteVi ?? '').toMatch(/^Ghi chú không mang tính y khoa:/);
      }
    }
  });

  it('P1-4: purges ALL Đại vận / Đại Vận leaks in toan-thu (0 occurrences) and normalizes Đại Vận in bac-phai-phi-tinh with zero calendar-year conflation', () => {
    for (const spec of GEN17_CHARTS) {
      const ttDoc = getDoc(spec.id, 'toan-thu');
      const ttTuVi = collectTuViDocProse(ttDoc);
      const ttEntire = collectEntireDocProse(ttDoc);
      expect(ttTuVi, `${spec.id}[toan-thu] ZiWei leaked Đại vận/Đại Vận`).not.toMatch(/Đại\s+[Vv]ận|đại\s+vận/u);
      expect(ttEntire, `${spec.id}[toan-thu] full doc leaked capitalized Đại vận/Đại Vận`).not.toMatch(/Đại\s+[Vv]ận/u);
      expect(ttEntire, `${spec.id}[toan-thu] conflated 10-year Đại Hạn with 2026`).not.toMatch(
        /Đại\s+(?:Hạn|Vận)\s+(?:năm\s+)?2026/i,
      );

      const bpDoc = getDoc(spec.id, 'bac-phai-phi-tinh');
      const bpTuVi = collectTuViDocProse(bpDoc);
      expect(bpTuVi, `${spec.id}[bac-phai] leaked Đại Hạn`).not.toMatch(/Đại\s+[Hh]ạn/u);
      expect(bpTuVi, `${spec.id}[bac-phai] leaked lowercase Đại vận`).not.toMatch(/Đại\s+vận/u);
    }
  });

  it('P1-5: caps "18 sao cốt lõi" at <= 2 across the ENTIRE bac-phai-phi-tinh reading and deduplicates Ch 1 practical vs Bullet #1', () => {
    for (const spec of GEN17_CHARTS) {
      const bpDoc = getDoc(spec.id, 'bac-phai-phi-tinh');
      const fullReading = [
        bpDoc.hero.headlineVi,
        bpDoc.hero.subtitleVi,
        ...(bpDoc.hero.keyTakeawaysVi ?? []),
        ...bpDoc.chapters.map((c) => collectChapterProse(c, true)),
      ].join('\n');
      const count = (fullReading.match(/18 sao cốt lõi/gi) ?? []).length;
      expect(count, `${spec.id}[bac-phai] "18 sao cốt lõi" count=${count} > 2`).toBeLessThanOrEqual(2);
      expect(count, `${spec.id}[bac-phai] Ch5 still surfaces 18 sao cốt lõi once`).toBeGreaterThanOrEqual(1);

      const ch1 = chById(bpDoc, 'ban-than');
      const ch1Overlap = computeTokenJaccard(ch1.practicalImplicationVi, ch1.guidanceBulletsVi?.[0] ?? '');
      expect(ch1Overlap, `${spec.id}[bac-phai] Ch1 practical vs bullet #1 overlap=${ch1Overlap.toFixed(3)}`).toBeLessThan(0.5);
    }
  });

  it('P1-6: breaks cross-school clones (ZiWei 6-gram Jaccard < 0.12, Ch6 bullets < 0.40), rewrites Ch3 VCD authentically, and calibrates 1995 BP Ch2/Ch3 Bát Tự alignment', () => {
    for (const spec of GEN17_CHARTS) {
      const ttDoc = getDoc(spec.id, 'toan-thu');
      const bpDoc = getDoc(spec.id, 'bac-phai-phi-tinh');

      const ziwei6GramJaccard = computeNgramJaccard(collectTuViDocProse(ttDoc), collectTuViDocProse(bpDoc), 6);
      expect(
        ziwei6GramJaccard,
        `${spec.id} cross-school ZiWei 6-gram Jaccard=${ziwei6GramJaccard.toFixed(4)} >= 0.12`,
      ).toBeLessThan(0.12);

      const ttCh6 = chById(ttDoc, 'theo-nam');
      const bpCh6 = chById(bpDoc, 'theo-nam');
      const ttCh6Bullets = [
        ...(ttCh6.sections?.[1]?.highlightsVi ?? []),
        ...(ttCh6.guidanceBulletsVi ?? []),
      ].join(' ');
      const bpCh6Bullets = [
        ...(bpCh6.sections?.[1]?.highlightsVi ?? []),
        ...(bpCh6.guidanceBulletsVi ?? []),
      ].join(' ');
      const ch6BulletsSim = computeTokenJaccard(ttCh6Bullets, bpCh6Bullets);
      expect(
        ch6BulletsSim,
        `${spec.id} Ch6 bullets similarity=${ch6BulletsSim.toFixed(3)} >= 0.40`,
      ).toBeLessThan(0.4);

      // Ch 6 practicalImplicationVi must NOT share identical Bát Tự tension tail
      expect(ttCh6.practicalImplicationVi).not.toBe(bpCh6.practicalImplicationVi);
      expect(computeNgramJaccard(ttCh6.practicalImplicationVi, bpCh6.practicalImplicationVi, 6)).toBeLessThan(0.15);

      // Distinct Hướng thực hành (practicalShiftVi) in Ch 1–3 & Ch 6
      for (const chId of ['ban-than', 'nghe', 'tai-dien', 'theo-nam'] as const) {
        const ttShift = chById(ttDoc, chId).baziBlock?.practicalShiftVi ?? '';
        const bpShift = chById(bpDoc, chId).baziBlock?.practicalShiftVi ?? '';
        if (ttShift && bpShift && /^Hướng thực hành:/i.test(ttShift) && /^Hướng thực hành:/i.test(bpShift)) {
          expect(ttShift, `${spec.id}:${chId} identical Hướng thực hành`).not.toBe(bpShift);
        }
      }
    }

    // 1995 Ch 3 VCD Tài Bạch: school-authentic framing & zero cloned clause
    const tt1995Ch3Core = chById(getDoc('syn1-1995', 'toan-thu'), 'tai-dien').sections?.[0]?.bodyVi ?? '';
    const bp1995Ch3Core = chById(getDoc('syn1-1995', 'bac-phai-phi-tinh'), 'tai-dien').sections?.[0]?.bodyVi ?? '';
    expect(tt1995Ch3Core).toMatch(/phép tá tinh/i);
    expect(bp1995Ch3Core).toMatch(/can Ất/i);
    expect(bp1995Ch3Core).toMatch(/Lai Nhân Cung/i);
    expect(bp1995Ch3Core).not.toContain('chuyên môn lập luận');

    // 1995 BP Ch 2 & Ch 3 Bát Tự cross-check calibrated for active Tự Hóa Kỵ / Phi Kỵ
    const bp1995Ch2Bazi = chById(getDoc('syn1-1995', 'bac-phai-phi-tinh'), 'nghe').baziBlock!;
    const bp1995Ch3Bazi = chById(getDoc('syn1-1995', 'bac-phai-phi-tinh'), 'tai-dien').baziBlock!;
    expect(bp1995Ch2Bazi.verdict).toBe('khac_huong');
    expect(bp1995Ch2Bazi.verdictLabelVi).toMatch(/Khác hướng — cần dung hòa|Bổ trợ có điều kiện/);
    expect(bp1995Ch3Bazi.verdict).toBe('khac_huong');
    expect(bp1995Ch3Bazi.verdictLabelVi).toMatch(/Khác hướng — cần dung hòa|Bổ trợ có điều kiện/);
  });

  it('P2-1 through P2-5: enforces Hướng Tâm source palace, 0 Tam Hợp Song Lộc hack, Tả Phụ + Hữu Bật, Toàn Thư Ch6 precision, and Ch5 Bát Tự 2026 annual cadence', () => {
    for (const spec of GEN17_CHARTS) {
      const bpDoc = getDoc(spec.id, 'bac-phai-phi-tinh');
      const bpFull = collectTuViDocProse(bpDoc);

      // P2-1: Every Hướng Tâm Tự Hóa sentence names its opposite source palace
      const htSents = splitSentences(bpFull).filter((s) => /Hướng Tâm\s+Tự Hóa|hướng tâm/i.test(s));
      expect(htSents.length, `${spec.id}[bac-phai] expected Hướng Tâm Tự Hóa mentions`).toBeGreaterThan(0);
      for (const s of htSents) {
        expect(s, `${spec.id}[bac-phai] Hướng Tâm missing opposite source palace: "${s}"`).toMatch(/đối cung/i);
      }

      // P2-2: 0 fake Tam Hợp Song Lộc hack in bac-phai-phi-tinh
      expect(bpFull).not.toMatch(/Song Lộc giao hội qua mạch Phi Hóa/i);
      expect(bpFull).not.toMatch(/Song Lộc tam hợp/i);

      // P2-3: Tả Phụ standardized (0 Tả Phù)
      expect(bpFull).not.toMatch(/(?<![\p{L}\p{N}])Tả Phù(?![\p{L}\p{N}])/u);

      // P2-5: Ch 5 Bát Tự mentions 2026 annual pillar interaction (strictly non-medical)
      for (const silo of TARGET_SILOS) {
        const ch5BaziSum = chById(getDoc(spec.id, silo), 'tat-ach').baziBlock?.summaryVi ?? '';
        expect(ch5BaziSum, `${spec.id}[${silo}] Ch5 Bát Tự missing 2026 Bính Ngọ`).toContain('2026');
        expect(ch5BaziSum).toContain('Bính Ngọ');
        expect(ch5BaziSum).not.toMatch(MEDICAL_ORGAN_FORBIDDEN_RE);
      }

      // P2-4: Toàn Thư Ch 6 Lưu Nguyệt seasonal precision + paragraph break + clean can placement + 0 nam mệnh filler
      const ttDoc = getDoc(spec.id, 'toan-thu');
      const ttCh6 = chById(ttDoc, 'theo-nam');
      const ttCh6Tim = ttCh6.sections?.[2]?.bodyVi ?? '';
      expect(ttCh6Tim).toMatch(/nhịp bốn mùa theo chi lưu nguyệt/i);
      expect(ttCh6Tim).toContain('\n\n');
      expect(ttCh6.practicalImplicationVi).not.toMatch(/,\s*can\s+[A-ZÀ-Ỹa-zà-ỹ]+\s+phối\s+Lưu\s+Niên/i);
      expect((ttCh6.guidanceBulletsVi ?? []).join(' ')).not.toMatch(/đà tiến của nam mệnh/i);
    }

    // 1995 specifics: Tả Phụ in BP Ch5, Hữu Bật in BP Ch5/Ch6, <= 1 Tuần Trung in TT Ch5, Ngọ–Ngọ & Nhâm–Bính in Ch5 Bát Tự
    const bp1995Ch5 = collectChapterProse(chById(getDoc('syn1-1995', 'bac-phai-phi-tinh'), 'tat-ach'), true);
    const bp1995Ch6 = collectChapterProse(chById(getDoc('syn1-1995', 'bac-phai-phi-tinh'), 'theo-nam'), false);
    expect(bp1995Ch5).toContain('Tả Phụ');
    expect(bp1995Ch5).toContain('Hữu Bật');
    expect(bp1995Ch6).toContain('Hữu Bật');
    expect(bp1995Ch5).toMatch(/Ngọ[–-]Ngọ tự hình/i);
    expect(bp1995Ch5).toMatch(/Nhâm[–-]Bính tương xung/i);

    const tt1995Ch5 = collectChapterProse(chById(getDoc('syn1-1995', 'toan-thu'), 'tat-ach'), false);
    expect((tt1995Ch5.match(/Tuần Trung/g) ?? []).length).toBeLessThanOrEqual(1);
  });

  it('Hard Budgets & Purity: wire <= 245 KB (BP <= 240 KB), expertSynthesis gzip <= 13,600 B, zero cross-school leaks, zero PII', async () => {
    for (const spec of GEN17_CHARTS) {
      for (const silo of TARGET_SILOS) {
        const res = await handleChartBundleRequest(
          new Request('http://localhost/api/chart/bundle', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-forwarded-for': '127.0.0.1' },
            body: JSON.stringify({
              birthInput: makeBirthInput(spec, silo),
              customCoinLines: null,
              inquiryNowMs: Date.UTC(2026, 3, 15),
              rectAnswers: [],
              rectStatus: null,
            }),
          }),
        );
        expect(res.status).toBe(200);
        const raw = await res.text();
        const wireBytes = Buffer.byteLength(raw, 'utf8');
        const wireCap = silo === 'bac-phai-phi-tinh' ? 240_000 : 245_000;
        expect(wireBytes, `${spec.id}[${silo}] wireBytes=${wireBytes} > ${wireCap}`).toBeLessThanOrEqual(wireCap);

        const parsed = JSON.parse(raw) as {
          readingDocument: ReadingDocumentV2;
          expertReport?: unknown;
        };
        expect(findForbiddenPiiKeys(parsed.readingDocument)).toEqual([]);

        if (parsed.expertReport) {
          const gzipBytes = gzipSync(Buffer.from(JSON.stringify(parsed.expertReport), 'utf8')).byteLength;
          expect(gzipBytes, `${spec.id}[${silo}] expertSynthesis gzip=${gzipBytes} > 13600`).toBeLessThanOrEqual(13_600);
        }

        const doc = parsed.readingDocument;
        expect(doc.chapters.map((c) => c.id)).toEqual([...READING_CHAPTER_IDS]);
        const totalWords = doc.chapters.reduce((s, c) => s + c.wordCount, 0);
        expect(totalWords, `${spec.id}[${silo}] totalWords=${totalWords}`).toBeLessThanOrEqual(3985);

        const tuviProse = collectTuViDocProse(doc);
        if (silo === 'toan-thu') {
          expect(tuviProse).not.toMatch(/(?<![\p{L}\p{N}])TB-|Tân Biên|Lợi địa|Đại\s+[Vv]ận/u);
        } else {
          expect(tuviProse).not.toMatch(
            /Tuần Trung|Triệt Lộ|(?<![\p{L}\p{N}])tam\s+hợp(?![\p{L}\p{N}])|Đại\s+[Hh]ạn|Tiểu\s+[Hh]ạn|Thiên Mã|Lộc Tồn|Kình Dương|Đà La|Địa Không|Địa Kiếp|\((?:Miếu|Vượng|Đắc|Bình|Hãm)\)/iu,
          );
        }
      }
    }
  }, 60_000);
});
