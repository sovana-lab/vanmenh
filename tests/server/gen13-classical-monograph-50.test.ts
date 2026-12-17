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
  extractBacPhaiContext,
  findForbiddenPiiKeys,
  type BundleForEvidenceInput,
  type BundlePalaceForEvidence,
} from '../../api/_lib/readingEvidenceBuilder.js';
import {
  BRANCHES_VI,
  CAT_PHU_TINH_105_SET,
  SAT_BIEN_DONG_105_SET,
  STAR_REAL_LIFE_PROFILE_VI,
  buildPalaceAuxSynthesisSentence,
  buildThayBoiPalaceSummaryVi,
  describeAuxStarRealLife,
  matchAuxiliaryRulesForPalace,
  palaceHasTanBienPhaToai,
  translateTuanTrietNaturalVi,
  type TopicPalaceInput,
} from '../../shared/engine/helpers/palaceHelpers.js';
import {
  evaluateAllFivePalacesDetailV2,
  evaluateFivePalaceDetailV2,
} from '../../shared/engine/rules/fivePalacesRules.js';
import {
  analyzeBacPhaiLienHoan,
  type BacPhaiContextInput,
  type BacPhaiPalaceTuHoaEntryInput,
  type BacPhaiPhiCungPalaceEntryInput,
  type BacPhaiPhiTinhFlightInput,
} from '../../shared/engine/composer/discourseComposer.js';
import { buildReadingDocumentV2 } from '../../shared/engine/composer/readingDocumentBuilder.js';
import {
  TOAN_THU_DINH_TAP_PATTERNS,
  TOAN_THU_KEY_VERSES,
  TOAN_THU_Q1_PATTERNS,
  TOAN_THU_TOTAL_VERIFIED_COUNT,
  TOAN_THU_VERIFIED_DINH_TAP_COUNT,
  TOAN_THU_VERIFIED_NATAL_COUNT,
  evaluateToanThuQ1Patterns,
  selectToanThuPatternsForChapter,
} from '../../shared/engine/rules/toanThuCachCucDetector.js';
import {
  BRANCH_ELEMENT,
  HIDDEN_STEMS_BY_BRANCH,
  STEM_ELEMENT,
  TAM_HOI_GROUPS,
  analyzeTamHoi,
  analyzeTuanKhong,
  computeTenGod,
  computeTuanKhongBranches,
  type ZbzqBaziInput,
  type ZbzqPillarInput,
} from '../../shared/engine/helpers/baziHelpers.js';
import {
  evaluateBaziAnnual,
  evaluateBaziCareer,
  evaluateBaziPhuThe,
  evaluateBaziSelf,
  evaluateBaziTamHoiImpact,
  evaluateBaziTuanKhongImpact,
  evaluateBaziWealth,
  evaluateZbzqClassicalNuance,
} from '../../shared/engine/rules/baziZbzqEvaluators.js';

interface SyntheticChartSpec {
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

// Purely synthetic, non-PII charts covering distinct decades, genders, regions, and unknown hour.
const SYNTHETIC_CHARTS: readonly SyntheticChartSpec[] = [
  {
    id: 'syn1-1988',
    label: 'Syn1 (1988-03-14 09:30 M Hà Nội)',
    gender: 'male',
    year: 1988,
    month: 3,
    day: 14,
    hour: 9,
    minute: 30,
    birthLocation: 'Hà Nội',
  },
  {
    id: 'syn2-1992',
    label: 'Syn2 (1992-07-22 15:15 F Đà Nẵng)',
    gender: 'female',
    year: 1992,
    month: 7,
    day: 22,
    hour: 15,
    minute: 15,
    birthLocation: 'Đà Nẵng',
  },
  {
    id: 'syn3-1995',
    label: 'Syn3 (1995-10-18 21:10 M TP. Hồ Chí Minh)',
    gender: 'male',
    year: 1995,
    month: 10,
    day: 18,
    hour: 21,
    minute: 10,
    birthLocation: 'TP. Hồ Chí Minh',
  },
  {
    id: 'syn4-1979',
    label: 'Syn4 (1979-01-25 05:40 F Huế)',
    gender: 'female',
    year: 1979,
    month: 1,
    day: 25,
    hour: 5,
    minute: 40,
    birthLocation: 'Huế',
  },
  {
    id: 'syn5-unknown',
    label: 'Syn5 (1991-06-11 UNKNOWN hour, date_only)',
    gender: 'male',
    year: 1991,
    month: 6,
    day: 11,
    hour: 12,
    minute: 0,
    birthLocation: 'Hà Nội',
    hourCertaintyMode: 'UNKNOWN',
  },
];

const EXACT_SYNTHETIC_CHARTS = SYNTHETIC_CHARTS.slice(0, 4);
const ALL_SILOS: readonly ReadingSiloId[] = ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'];

const DEFAULT_WIRE_BUDGET_BYTES = 245_000;
const BAC_PHAI_WIRE_BUDGET_BYTES = 240_000;
const DOCUMENT_WORD_CAP = 3985;
const CORE_CHAPTER_WORD_MIN = 480;
const CORE_CHAPTER_WORD_MAX = 850;
const TAT_ACH_WORD_MIN = 350;
const TAT_ACH_WORD_MAX = 550;

const ROBOTIC_ABSTENTION_RE =
  /bị chặn không áp dụng|quy tắc đơn thủ\/đồng cung yêu cầu|quy tắc đơn thủ|quy tắc đồng cung yêu cầu/i;

const MEDICAL_ORGAN_FORBIDDEN_RE =
  /(?<![\p{L}\p{N}])(?:ung thư|đột quỵ|tim mạch|gan mật|dạ dày|tỳ vị|phổi|thận(?!\s+trọng)|huyết áp|tiểu đường|xương khớp|phẫu thuật|u bướu|trầm cảm|rối loạn lo âu|bệnh lý|bệnh tật|cố tật|ác bệnh|tàn tật|chết non|giảm thọ|mai thi|tác trủng|yểu chiết|viêm\s+[\p{L}]+)(?![\p{L}\p{N}])/iu;

const TAT_ACH_FATALISTIC_FORBIDDEN_RE =
  /(?<![\p{L}\p{N}])(?:ung thư|đột quỵ|tim mạch|gan mật|dạ dày|tỳ vị|phổi|thận(?!\s+trọng)|huyết áp|tiểu đường|xương khớp|phẫu thuật|u bướu|trầm cảm|rối loạn lo âu|bệnh lý|bệnh tật|cố tật|ác bệnh|tàn tật|chết non|giảm thọ|tuổi thọ|mai thi|tác trủng|yểu chiết|viêm\s+[\p{L}]+)(?![\p{L}\p{N}])/iu;

const II11_FORBIDDEN_RE = /(?:(?<![\p{L}\p{N}])II\.11(?![\p{L}\p{N}])|\b11\.[12](?:\.\d+)?\b)/iu;

const HARD_LEAK_PATTERNS: ReadonlyArray<{ readonly name: string; readonly re: RegExp }> = [
  { name: 'rule-id-tb', re: /(?<![\p{L}\p{N}])TB-/u },
  { name: 'rule-id-kbr', re: /\bKBR-(?:TT|TH|BP)-/i },
  { name: 'rule-id-bp-phi', re: /\bBP-PHI-/i },
  { name: 'rule-id-vm', re: /\bVM-[A-Z]{2,4}-/i },
  { name: 'section-id-ii', re: /(?<![\p{L}\p{N}])II\.\d/u },
  { name: 'section-id-iii', re: /(?<![\p{L}\p{N}])III\.\d/u },
  { name: 'line-ref-L', re: /\bL\d{4,6}\b/ },
  { name: 'markdown-line-ref', re: /\b[a-z0-9_-]+\.md:\d+\b/i },
  { name: 'nested-parens-open', re: /\(\(/ },
  { name: 'adjacent-parens', re: /\)\s*\(/ },
];

const BAC_PHAI_BRIGHTNESS_RE =
  /\(\s*(?:Miếu|Vượng|Đắc|Bình|Hãm|Bất đắc địa|Lợi địa)(?:\s*[,)\/–-])|(?:Miếu|Vượng|Đắc|Bình|Hãm)\s+địa/iu;

const BAC_PHAI_TAM_HOP_RE =
  /(?<![\p{L}\p{N}])tam\s+hợp(?![\p{L}\p{N}])|Tam\s+Phương\s+Tứ\s+Chính|mượn\s+chiếu/iu;

const KNOWN_105_NAMED_STARS: readonly string[] = [
  'Tử Vi', 'Thiên Cơ', 'Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Liêm Trinh',
  'Thiên Phủ', 'Thái Âm', 'Tham Lang', 'Cự Môn', 'Thiên Tướng', 'Thiên Lương',
  'Thất Sát', 'Phá Quân',
  ...new Set([...CAT_PHU_TINH_105_SET, ...SAT_BIEN_DONG_105_SET]),
];

const STAR_ALIAS_GROUPS: ReadonlyArray<readonly string[]> = [
  ['Tả Phù', 'Tả Phụ'],
  ['Thiên Hỷ', 'Thiên Hỉ'],
  ['Thiên Riêu', 'Thiên Diêu'],
];

function makeBirthInput(spec: SyntheticChartSpec, activeSilo: ReadingSiloId) {
  const hourCertaintyMode = spec.hourCertaintyMode ?? 'EXACT_TIME';
  return {
    id: `gen13-${activeSilo}-${spec.id}`,
    fullName: `Kiểm Thử Gen13 ${spec.id}`,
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
  spec: SyntheticChartSpec,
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
  spec: SyntheticChartSpec,
  activeSilo: ReadingSiloId,
  opts: { readonly includeXray?: boolean } = {},
): Promise<{
  readonly bytes: number;
  readonly rawText: string;
  readonly json: Record<string, any>;
  readonly doc: ReadingDocumentV2;
}> {
  resetRateLimitStore();
  const mode = spec.hourCertaintyMode ?? 'EXACT_TIME';
  const payload = {
    name: `Kiểm Thử Gen13 ${spec.id}`,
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
      ? {
          birthInput: payload,
          rectStatus: 'INVARIANT_INTERSECTION',
          rectAnswers: [],
          ...(opts.includeXray ? { includeXray: true } : {}),
        }
      : {
          ...payload,
          ...(opts.includeXray ? { includeXray: true } : {}),
        };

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
  return { bytes, rawText, json, doc: json.readingDocument as ReadingDocumentV2 };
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

function collectHeroProse(doc: ReadingDocumentV2): string[] {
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
  return out;
}

function collectPalaceDetailsProse(doc: ReadingDocumentV2, opts: { includeAbstention?: boolean } = {}): string[] {
  const includeAbstention = opts.includeAbstention ?? true;
  const out: string[] = [];
  const push = (s: string | undefined | null) => {
    if (typeof s === 'string' && s.trim().length > 0) out.push(s);
  };
  for (const detail of Object.values(doc.palaceDetailsByBranch)) {
    push(detail.summaryVi);
    push(detail.vcdNoticeVi);
    push(detail.culturalScopeNoteVi);
    if (includeAbstention) push(detail.abstentionVi);
    for (const n of detail.notes) {
      push(n.placementVi);
      push(n.meaningVi);
      push(n.practicalCueVi);
    }
  }
  return out;
}

function collectTuViOnlyProse(doc: ReadingDocumentV2): string[] {
  const out: string[] = [];
  const push = (s: string | undefined | null) => {
    if (typeof s === 'string' && s.trim().length > 0) out.push(s);
  };
  out.push(...collectHeroProse(doc));
  push(doc.siloBoundaryNoteVi);
  push(doc.methodologyFooterVi);
  for (const ch of doc.chapters) {
    out.push(...collectChapterProse(ch, { includeBazi: false }));
  }
  out.push(...collectPalaceDetailsProse(doc));
  return out;
}

function collectAllConsumerProse(doc: ReadingDocumentV2): string[] {
  const out: string[] = [];
  const push = (s: string | undefined | null) => {
    if (typeof s === 'string' && s.trim().length > 0) out.push(s);
  };
  out.push(...collectHeroProse(doc));
  push(doc.siloBoundaryNoteVi);
  push(doc.methodologyFooterVi);
  for (const ch of doc.chapters) {
    out.push(...collectChapterProse(ch, { includeBazi: true }));
  }
  out.push(...collectPalaceDetailsProse(doc));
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

const STANDARD_12_PALACE_NAMES = [
  'Mệnh',
  'Phụ Mẫu',
  'Phúc Đức',
  'Điền Trạch',
  'Quan Lộc',
  'Nô Bộc',
  'Thiên Di',
  'Tật Ách',
  'Tài Bạch',
  'Tử Tức',
  'Phu Thê',
  'Huynh Đệ',
] as const;

type StarInput = { readonly name: string; readonly brightness?: string | null; readonly sihuaTransform?: string | null };

interface SyntheticPalaceOverrides {
  readonly palaceName?: string;
  readonly isMenh?: boolean;
  readonly isThan?: boolean;
  readonly voChinhDieu?: boolean;
  readonly tuanTrung?: boolean;
  readonly trietLo?: boolean;
  readonly majorStars?: readonly StarInput[];
  readonly minorStars?: readonly StarInput[];
  readonly borrowedMajorStars?: readonly StarInput[];
  readonly stemVi?: string;
}

function make12Palaces(
  byBranchOverrides: Readonly<Record<number, SyntheticPalaceOverrides>> = {},
  menhStartBranch = 0,
): (TopicPalaceInput & { readonly stemVi?: string })[] {
  return BRANCHES_VI.map((branchVi, idx) => {
    const defaultPalaceName = STANDARD_12_PALACE_NAMES[(idx - menhStartBranch + 12) % 12]!;
    const ov = byBranchOverrides[idx] ?? {};
    const majorStars = ov.majorStars ?? [];
    const palaceName = ov.palaceName ?? defaultPalaceName;
    return {
      branchIndex: idx,
      branchVi,
      palaceName,
      isMenh: ov.isMenh ?? palaceName === 'Mệnh',
      isThan: ov.isThan ?? palaceName === 'Mệnh',
      voChinhDieu: ov.voChinhDieu ?? majorStars.length === 0,
      tuanTrung: ov.tuanTrung ?? false,
      trietLo: ov.trietLo ?? false,
      majorStars,
      minorStars: ov.minorStars ?? [],
      borrowedMajorStars: ov.borrowedMajorStars ?? [],
      ...(ov.stemVi ? { stemVi: ov.stemVi } : {}),
    };
  });
}

function make12PalacesByName(
  byPalaceName: Readonly<Record<string, SyntheticPalaceOverrides>>,
  menhBranch = 0,
): (TopicPalaceInput & { readonly stemVi?: string })[] {
  const byBranch: Record<number, SyntheticPalaceOverrides> = {};
  for (let i = 0; i < 12; i++) {
    const pName = STANDARD_12_PALACE_NAMES[(i - menhBranch + 12) % 12]!;
    if (byPalaceName[pName]) {
      byBranch[i] = { ...byPalaceName[pName], palaceName: pName };
    }
  }
  return make12Palaces(byBranch, menhBranch);
}

function makeBaziInput(
  pillarsSpec: ReadonlyArray<readonly [string, string]>,
  opts: {
    readonly strengthClass?: 'THAN_VUONG' | 'THAN_NHUOC' | 'CAN_BANG';
    readonly luuNien?: { targetYear: number; stemVi: string; branchVi: string };
    readonly phuUc?: {
      readonly method?: string;
      readonly dungThanElementVi?: string;
      readonly hyThanElementVi?: string;
      readonly kyThanElementsVi?: readonly string[];
    };
  } = {},
): ZbzqBaziInput {
  const dmStem = pillarsSpec[2]![0];
  const roles = ['Năm', 'Tháng', 'Ngày', 'Giờ'] as const;
  const sc = opts.strengthClass ?? 'CAN_BANG';
  const strengthLabelVi =
    sc === 'THAN_VUONG' ? 'Thân Vượng' : sc === 'THAN_NHUOC' ? 'Thân Nhược' : 'Cân Bằng';
  const pillars: ZbzqPillarInput[] = pillarsSpec.map(([stemVi, branchVi], idx) => ({
    roleVi: roles[idx]!,
    stemVi,
    branchVi,
    stemElement: STEM_ELEMENT[stemVi],
    branchElement: BRANCH_ELEMENT[branchVi],
    tenGodStemVi: idx === 2 ? 'Nhật Chủ' : computeTenGod(dmStem, stemVi),
    hiddenStems: (HIDDEN_STEMS_BY_BRANCH[branchVi] ?? []).map((h) => ({
      stemVi: h.stemVi,
      elementVi: STEM_ELEMENT[h.stemVi],
      tenGodVi: computeTenGod(dmStem, h.stemVi),
      weightPct: h.weightPct,
    })),
  }));
  return {
    dayMasterStemVi: dmStem,
    dayMasterElement: STEM_ELEMENT[dmStem],
    strengthClass: sc,
    strengthLabelVi,
    pillars,
    ...(opts.luuNien
      ? {
          luuNien: {
            targetYear: opts.luuNien.targetYear,
            stemVi: opts.luuNien.stemVi,
            branchVi: opts.luuNien.branchVi,
            stemTenGod: computeTenGod(dmStem, opts.luuNien.stemVi),
            hiddenStems: (HIDDEN_STEMS_BY_BRANCH[opts.luuNien.branchVi] ?? []).map((h) => ({
              stemVi: h.stemVi,
              elementVi: STEM_ELEMENT[h.stemVi],
              tenGodVi: computeTenGod(dmStem, h.stemVi),
              weightPct: h.weightPct,
            })),
          },
        }
      : {}),
    ...(opts.phuUc ? { phuUcDungThan: opts.phuUc } : {}),
  };
}

function starVariantsForName(name: string): readonly string[] {
  const group = STAR_ALIAS_GROUPS.find((g) => g.includes(name));
  return group ?? [name];
}

function palaceHasStarName(palace: TopicPalaceInput, starName: string): boolean {
  const variants = starVariantsForName(starName);
  const pool = [
    ...palace.majorStars.map((s) => s.name),
    ...palace.minorStars.map((s) => s.name),
    ...palace.borrowedMajorStars.map((s) => s.name),
    palace.trangSinhLabel ?? '',
    palace.thaiTueLabel ?? '',
    palace.bacSyLabel ?? '',
  ];
  return variants.some((v) => pool.includes(v));
}

function extractCited105Stars(text: string): string[] {
  const found: string[] = [];
  for (const star of KNOWN_105_NAMED_STARS) {
    const escaped = star.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'u');
    if (re.test(text)) found.push(star);
  }
  return found;
}

describe('Gen-13 Classical Monograph (50/50 Gate): 105-Star Thầy Bói, 4-Layer Bắc Phái, 35 Toàn Thư Q.1 & Bát Tự Depth', () => {
  const built = new Map<string, { readonly bundle: Record<string, any>; readonly doc: ReadingDocumentV2 }>();

  beforeAll(async () => {
    await ensureServerDataReady();
    for (const spec of SYNTHETIC_CHARTS) {
      for (const silo of ALL_SILOS) {
        built.set(`${spec.id}:${silo}`, buildChart(spec, silo));
      }
    }
  }, 90_000);

  afterEach(() => {
    resetRateLimitStore();
  });

  const getEntry = (chartId: string, silo: ReadingSiloId) => {
    const entry = built.get(`${chartId}:${silo}`);
    if (!entry) throw new Error(`Missing built entry ${chartId}:${silo}`);
    return entry;
  };

  // =========================================================================
  // PART 1 — "THẦY BÓI ĐỌC VANH VÁCH" 105-STAR REAL-LIFE ENGINE
  // =========================================================================
  describe('Part 1 — 105-Star Real-Life Engine & Zero Robotic Abstention', () => {
    it('1.1 covers all 32 Cát/Phụ + 24 Sát/Biến động stars with real-life non-medical profiles and safe Tật Ách guard', () => {
      expect(CAT_PHU_TINH_105_SET.size).toBe(32);
      expect(SAT_BIEN_DONG_105_SET.size).toBe(24);
      for (const star of [...CAT_PHU_TINH_105_SET, ...SAT_BIEN_DONG_105_SET]) {
        expect(STAR_REAL_LIFE_PROFILE_VI[star], `Missing profile for ${star}`).toBeDefined();
        const phuTheDesc = describeAuxStarRealLife(star, 'Phu Thê');
        expect(phuTheDesc, `Missing Phu Thê real-life desc for ${star}`).toBeTruthy();
        expect(phuTheDesc!).not.toMatch(MEDICAL_ORGAN_FORBIDDEN_RE);
        expect(describeAuxStarRealLife(star, 'Tật Ách')).toBeNull();
      }
      expect(describeAuxStarRealLife('Đẩu Quân', 'Phu Thê')).toContain('giữ kẽ');
    });

    it('1.2 targeted Phu Thê (Tỵ) fixture: Thiên Tướng (Đắc) + trietLo + Đẩu Quân, Hồng Loan, Lộc Tồn, Văn Khúc (Đắc) naturally explains Triệt Lộ (age-aware) & all 4 aux stars in palaceDetailsByBranch[5].summaryVi while keeping technical abstention in abstentionVi', () => {
      // Menh at Ty(0) => Phu The at Ty(5)? Wait: STANDARD_12_PALACE_NAMES[10] is Phu The!
      // Put Menh at Mui(7) so (5 - 7 + 12) % 12 = 10 => Phu The lands on branchIndex 5 (Ty)!
      const palaces = make12Palaces(
        {
          5: {
            palaceName: 'Phu Thê',
            trietLo: true,
            majorStars: [{ name: 'Thiên Tướng', brightness: 'Đắc' }],
            minorStars: [
              { name: 'Đẩu Quân' },
              { name: 'Hồng Loan' },
              { name: 'Lộc Tồn' },
              { name: 'Văn Khúc', brightness: 'Đắc' },
            ],
          },
        },
        7,
      );

      const youthDoc = buildReadingDocumentV2({
        silo: 'nam-phai',
        hourKnown: true,
        hourCertaintyMode: 'EXACT_TIME',
        targetYear: 2026,
        palacesByBranch: palaces,
        menhBranch: 7,
        thanBranch: 7,
        timing: { targetYear: 2026, nominalAge: 24 },
      });
      const matureDoc = buildReadingDocumentV2({
        silo: 'nam-phai',
        hourKnown: true,
        hourCertaintyMode: 'EXACT_TIME',
        targetYear: 2026,
        palacesByBranch: palaces,
        menhBranch: 7,
        thanBranch: 7,
        timing: { targetYear: 2026, nominalAge: 42 },
      });

      const youthP5 = youthDoc.palaceDetailsByBranch[5]!;
      const matureP5 = matureDoc.palaceDetailsByBranch[5]!;
      expect(youthP5).toBeDefined();
      expect(youthP5.palaceName).toBe('Phu Thê');
      expect(youthP5.branchVi).toBe('Tỵ');

      // Zero robotic abstention in summaryVi, technical abstention preserved in abstentionVi
      expect(youthP5.summaryVi).not.toMatch(ROBOTIC_ABSTENTION_RE);
      expect(matureP5.summaryVi).not.toMatch(ROBOTIC_ABSTENTION_RE);
      expect(youthP5.abstentionVi).toBeTruthy();
      expect(youthP5.abstentionVi!).toMatch(/Triệt/i);

      // Must naturally explain Triệt Lộ with nominalAge awareness (youth vs midlife)
      expect(youthP5.summaryVi).toMatch(/Triệt\s*Lộ/i);
      expect(youthP5.summaryVi).toMatch(/trước tuổi 30|đầu đời/i);
      expect(matureP5.summaryVi).toMatch(/Triệt\s*Lộ/i);
      expect(matureP5.summaryVi).toMatch(/trung vận|tiền vận/i);
      expect(youthP5.summaryVi).not.toBe(matureP5.summaryVi);

      // Must cite Đẩu Quân, Hồng Loan, Lộc Tồn, Văn Khúc with real-life Phu Thê synthesis
      for (const star of ['Thiên Tướng', 'Đẩu Quân', 'Hồng Loan', 'Lộc Tồn', 'Văn Khúc']) {
        expect(youthP5.summaryVi, `summaryVi missing ${star}: "${youthP5.summaryVi}"`).toContain(star);
      }
      expect(youthP5.summaryVi).toMatch(/bạn đời|gia đạo|ăn nói|tài chính/i);

      // Also verify FivePalace V2 detail keeps robotic abstention out of summaryVi and preserves abstentionVi on 0-note blocked palaces
      const fiveSheetPalaces = make12Palaces({
        1: {
          palaceName: 'Phụ Mẫu',
          trietLo: true,
          majorStars: [{ name: 'Thiên Cơ', brightness: 'Đắc' }],
          minorStars: [{ name: 'Thiên Khôi' }, { name: 'Đẩu Quân' }],
        },
        9: {
          palaceName: 'Tử Tức',
          trietLo: true,
          majorStars: [{ name: 'Thiên Cơ', brightness: 'Đắc' }],
          minorStars: [{ name: 'Thiên Khôi' }, { name: 'Đẩu Quân' }],
        },
      });
      const fiveMatchedDetail = evaluateFivePalaceDetailV2(fiveSheetPalaces[1]!, {
        silo: 'nam-phai',
        palacesByBranch: fiveSheetPalaces,
      });
      expect(fiveMatchedDetail.notes.length).toBeGreaterThanOrEqual(1);
      expect(fiveMatchedDetail.summaryVi).not.toMatch(ROBOTIC_ABSTENTION_RE);
      expect(fiveMatchedDetail.summaryVi).toContain('Thiên Cơ');
      expect(fiveMatchedDetail.summaryVi).toContain('Thiên Khôi');
      expect(fiveMatchedDetail.summaryVi).toContain('Đẩu Quân');
      expect(fiveMatchedDetail.abstentionVi).toBeNull();

      const fiveZeroNoteDetail = evaluateFivePalaceDetailV2(fiveSheetPalaces[9]!, {
        silo: 'nam-phai',
        palacesByBranch: fiveSheetPalaces,
      });
      expect(fiveZeroNoteDetail.notes).toEqual([]);
      expect(fiveZeroNoteDetail.summaryVi).not.toMatch(ROBOTIC_ABSTENTION_RE);
      expect(fiveZeroNoteDetail.summaryVi).toContain('Thiên Cơ');
      expect(fiveZeroNoteDetail.summaryVi).toContain('Thiên Khôi');
      expect(fiveZeroNoteDetail.summaryVi).toContain('Đẩu Quân');
      expect(fiveZeroNoteDetail.summaryVi).toMatch(/Triệt\s*Lộ/i);
      expect(fiveZeroNoteDetail.abstentionVi).toBeTruthy();

      // Age-aware translateTuanTrietNaturalVi & Tật Ách guard
      const youthTT = translateTuanTrietNaturalVi(palaces[5]!, 24);
      const midTT = translateTuanTrietNaturalVi(palaces[5]!, 40);
      expect(youthTT).toContain('trước tuổi 30');
      expect(midTT).toContain('trung vận');
      expect(translateTuanTrietNaturalVi({ ...palaces[5]!, palaceName: 'Tật Ách' }, 24)).toBeNull();
    });

    it('1.3 across ALL 4 known-hour synthetic WASM charts × ALL 3 schools: all 12 palaces exist, ZERO robotic abstention in summaryVi, ZERO hallucinated stars in summaryVi, and Ch 1–4 + Ch 6 weave concrete Cát/Phụ/Sát tinh', () => {
      const targetNotableStars = [
        'Đẩu Quân', 'Hồng Loan', 'Đào Hoa', 'Thiên Khôi', 'Thiên Việt',
        'Lộc Tồn', 'Thiên Mã', 'Cô Thần', 'Quả Tú', 'Phá Toái', 'Thiên Hình',
        'Văn Xương', 'Văn Khúc', 'Tả Phù', 'Tả Phụ', 'Hữu Bật',
      ];
      let wovenChapterStarMatches = 0;

      for (const spec of EXACT_SYNTHETIC_CHARTS) {
        for (const silo of ALL_SILOS) {
          const { bundle, doc } = getEntry(spec.id, silo);
          const palaces = (bundle.activeSheet?.palacesByBranch ?? []) as readonly TopicPalaceInput[];
          expect(palaces).toHaveLength(12);
          expect(Object.keys(doc.palaceDetailsByBranch)).toHaveLength(12);

          for (const palace of palaces) {
            const detail = doc.palaceDetailsByBranch[palace.branchIndex];
            expect(detail, `${spec.id}[${silo}] missing palaceDetailsByBranch[${palace.branchIndex}]`).toBeDefined();
            expect(detail!.summaryVi.trim().length, `${spec.id}[${silo}] empty summaryVi`).toBeGreaterThan(15);

            if (palace.palaceName !== 'Tật Ách') {
              expect(
                detail!.summaryVi,
                `${spec.id}[${silo}] ${palace.palaceName} robotic abstention in summaryVi`,
              ).not.toMatch(ROBOTIC_ABSTENTION_RE);

              // Check direct buildThayBoiPalaceSummaryVi never hallucinates stars outside palace
              const directSummary = buildThayBoiPalaceSummaryVi(palace, palaces, { silo });
              for (const cited of extractCited105Stars(directSummary)) {
                expect(
                  palaceHasStarName(palace, cited),
                  `${spec.id}[${silo}] ${palace.palaceName} buildThayBoiPalaceSummaryVi hallucinated star "${cited}"`,
                ).toBe(true);
              }

              // For nam-phai / bac-phai-phi-tinh palaceDetailsByBranch[*].summaryVi: every cited star must exist
              // in that palace OR (when a matched note references tam_phuong/đối cung) in its Tam Phương / notes.
              const tpIndices = new Set([
                palace.branchIndex,
                (palace.branchIndex + 4) % 12,
                (palace.branchIndex + 8) % 12,
                (palace.branchIndex + 6) % 12,
              ]);
              const noteText = detail!.notes.map((n) => `${n.term} ${n.meaningVi}`).join(' ');
              const lunarYearBranchVi = bundle.temporal?.pillars?.lunarYearPillar?.branchVi as string | undefined;
              for (const cited of extractCited105Stars(detail!.summaryVi)) {
                const inSelf =
                  palaceHasStarName(palace, cited) ||
                  (silo === 'nam-phai' &&
                    cited === 'Phá Toái' &&
                    palaceHasTanBienPhaToai(palaces, palace, lunarYearBranchVi));
                const inNoteAndTp =
                  noteText.includes(cited) &&
                  palaces.some((p) => tpIndices.has(p.branchIndex) && palaceHasStarName(p, cited));
                const inToanThuTp =
                  silo === 'toan-thu' &&
                  palaces.some((p) => tpIndices.has(p.branchIndex) && palaceHasStarName(p, cited));
                expect(
                  inSelf || inNoteAndTp || inToanThuTp,
                  `${spec.id}[${silo}] ${palace.palaceName} summaryVi hallucinated star "${cited}": "${detail!.summaryVi}"`,
                ).toBe(true);
              }
            }
          }

          // Check Ch 1-4 & Ch 6 weave concrete Cát/Phụ/Sát stars in Nam Phái & Toàn Thư
          if (silo !== 'bac-phai-phi-tinh') {
            const chapterMappings: ReadonlyArray<[string, readonly string[]]> = [
              ['ban-than', ['Mệnh', 'Phúc Đức']],
              ['nghe', ['Quan Lộc']],
              ['tai-dien', ['Tài Bạch', 'Điền Trạch']],
              ['tinh-cam', ['Phu Thê']],
            ];
            for (const [chId, pNames] of chapterMappings) {
              const chText = collectChapterProse(chapterById(doc, chId), { includeBazi: false }).join('\n');
              const focusPalaces = palaces.filter((p) => pNames.includes(p.palaceName));
              const presentNotable = targetNotableStars.filter((s) =>
                focusPalaces.some((p) => p.minorStars.some((m) => starVariantsForName(s).includes(m.name))),
              );
              if (presentNotable.length > 0) {
                const hit = presentNotable.some((s) => starVariantsForName(s).some((v) => chText.includes(v)));
                if (hit) wovenChapterStarMatches += 1;
                expect(hit, `${spec.id}[${silo}] ${chId} failed to weave any resident notable star from ${presentNotable.join(', ')}`).toBe(true);
              }
            }
            const ch6Text = collectChapterProse(chapterById(doc, 'theo-nam'), { includeBazi: false }).join('\n');
            const dhBranch = bundle.activeSheet?.luuNienSummary?.activeDaiHanPalaceBranch;
            const lnBranch = bundle.activeSheet?.luuNienSummary?.luuNienPalaceBranch;
            const annualPalaces = palaces.filter((p) => p.branchIndex === dhBranch || p.branchIndex === lnBranch);
            const annualNotable = targetNotableStars.filter((s) =>
              annualPalaces.some((p) => p.minorStars.some((m) => starVariantsForName(s).includes(m.name))),
            );
            if (annualNotable.length > 0 && annualNotable.some((s) => starVariantsForName(s).some((v) => ch6Text.includes(v)))) {
              wovenChapterStarMatches += 1;
            }
          }
        }
      }

      expect(wovenChapterStarMatches).toBeGreaterThanOrEqual(12);
    });

    it('1.4 enforces strict cultural/placement-only Tật Ách across ALL 3 schools (0 clinical/disease/fatalistic words, 0 II.11/11.1/11.2, notes: [])', () => {
      for (const spec of EXACT_SYNTHETIC_CHARTS) {
        for (const silo of ALL_SILOS) {
          const { bundle, doc } = getEntry(spec.id, silo);
          const palaces = (bundle.activeSheet?.palacesByBranch ?? []) as readonly TopicPalaceInput[];
          const tatAch = palaces.find((p) => p.palaceName === 'Tật Ách')!;
          const detail = doc.palaceDetailsByBranch[tatAch.branchIndex]!;
          expect(detail.notes).toEqual([]);
          expect(detail.summaryVi).not.toMatch(TAT_ACH_FATALISTIC_FORBIDDEN_RE);
          expect(detail.summaryVi).not.toMatch(II11_FORBIDDEN_RE);
          expect(detail.culturalScopeNoteVi).toBeTruthy();

          const ch5 = chapterById(doc, 'tat-ach');
          expect(ch5.hasTuViRules).toBe(false);
          expect(ch5.provenance.rules).toEqual([]);
          const ch5Text = collectChapterProse(ch5, { includeBazi: true }).join('\n');
          expect(ch5Text, `${spec.id}[${silo}] Ch5 medical leak`).not.toMatch(TAT_ACH_FATALISTIC_FORBIDDEN_RE);
          expect(ch5Text, `${spec.id}[${silo}] Ch5 II.11 leak`).not.toMatch(II11_FORBIDDEN_RE);

          expect(matchAuxiliaryRulesForPalace(tatAch, palaces)).toEqual([]);
          expect(buildPalaceAuxSynthesisSentence(tatAch, palaces, silo)).toBe('');
        }
      }
    });
  });

  // =========================================================================
  // PART 2 — 4-LAYER BẮC PHÁI PHI TINH LIÊN HOÀN
  // =========================================================================
  describe('Part 2 — 4-Layer Bắc Phái Phi Tinh Liên Hoàn & Purity', () => {
    it('2.1 extractBacPhaiContext forwards 12-palace phiCungMatrix (even when includeXray=false), daiHanSihua, luuNienSihua, laiNhanCung.theDung & tuHoaByBranch', async () => {
      for (const spec of EXACT_SYNTHETIC_CHARTS) {
        const { json } = await fetchWireBundle(spec, 'bac-phai-phi-tinh', { includeXray: false });
        const sheet = json.activeSheet as NonNullable<BundleForEvidenceInput['activeSheet']>;
        expect(sheet.phiCungMatrix).toBeUndefined();
        expect(sheet.outboundPhiTinhByBranch).toBeUndefined();

        const palaces = sheet.palacesByBranch as readonly BundlePalaceForEvidence[];
        const ctx = extractBacPhaiContext(sheet, palaces, true);
        expect(ctx, `${spec.id} extractBacPhaiContext returned undefined`).toBeDefined();

        // 12-palace phiCungMatrix reconstructed deterministically even when includeXray=false
        expect(ctx!.phiCungMatrix).toHaveLength(12);
        const totalFlights = ctx!.phiCungMatrix!.reduce((sum, row) => sum + row.flights.length, 0);
        expect(totalFlights).toBeGreaterThanOrEqual(40);

        // daiHanSihua + luuNienSihua + banMenhSihua
        expect(ctx!.daiHanSihua).toBeDefined();
        expect(ctx!.daiHanSihua!.transforms.length).toBeGreaterThanOrEqual(4);
        expect(ctx!.luuNienSihua?.length).toBeGreaterThanOrEqual(4);
        expect(ctx!.banMenhSihua?.length).toBeGreaterThanOrEqual(4);

        // laiNhanCung.theDung
        expect(ctx!.laiNhanCung).toBeDefined();
        expect(ctx!.laiNhanCung!.theDung).toBeDefined();
        expect(ctx!.laiNhanCung!.theDung!.thePalaceName).toBe(ctx!.laiNhanCung!.primaryPalaceName);
        expect(ctx!.laiNhanCung!.theDung!.dungTargets.length).toBeGreaterThanOrEqual(4);
        expect(
          ctx!.laiNhanCung!.theDung!.noiCungFlightCount + ctx!.laiNhanCung!.theDung!.ngoaiCungFlightCount,
        ).toBe(4);

        // tuHoaByBranch (12 entries with oppositeOutwardTransforms & hasSongTuHoa boolean)
        expect(ctx!.tuHoaByBranch).toHaveLength(12);
        for (const entry of ctx!.tuHoaByBranch!) {
          expect(Array.isArray(entry.selfTransforms)).toBe(true);
          expect(Array.isArray(entry.centripetalTransforms)).toBe(true);
          expect(Array.isArray(entry.oppositeOutwardTransforms)).toBe(true);
          expect(typeof entry.hasSongTuHoa).toBe('boolean');
        }
      }
    });

    it('2.2 analyzeBacPhaiLienHoan & buildReadingDocumentV2 detect Điệp Lộc/Điệp Kỵ, Phản Cung Kỵ (A ⇄ B), Hồi Đầu Kỵ, Chuyển Kỵ (A → B → C), Tự Hóa Phá/Tụ, and Ngã/Tha Cung Thể–Dụng with 100% Bắc Phái purity', () => {
      // Build a deterministic 12-palace fixture exercising all 4 Bắc Phái Liên Hoàn mechanics:
      // Branch 0 (Tý): Mệnh — Vũ Khúc
      // Branch 2 (Dần): Quan Lộc — Thiên Cơ (Hóa Lộc Sinh Niên) + Ly Tâm Tự Hóa Lộc (Tự Hóa Phá Lộc!) + Song Tự Hóa (hasSongTuHoa: true)
      // Branch 4 (Thìn): Tài Bạch — Thái Âm (Hóa Kỵ Sinh Niên)
      // Branch 5 (Tỵ): Tử Tức — Thiên Lương
      // Branch 6 (Ngọ): Thiên Di — Liêm Trinh
      // Branch 8 (Thân): Tật Ách — Cự Môn (used as C target in a non-medical Chuyển Kỵ check)
      // Branch 10 (Tuất): Phu Thê — Thái Dương
      const palaces = make12Palaces({
        0: { palaceName: 'Mệnh', isMenh: true, isThan: true, majorStars: [{ name: 'Vũ Khúc' }] },
        1: { palaceName: 'Huynh Đệ', majorStars: [{ name: 'Thiên Phủ' }] },
        2: { palaceName: 'Phu Thê', majorStars: [{ name: 'Thiên Cơ', sihuaTransform: 'Hóa Lộc' }] },
        3: { palaceName: 'Tử Tức', majorStars: [{ name: 'Thiên Tướng' }] },
        4: { palaceName: 'Tài Bạch', majorStars: [{ name: 'Thái Âm', sihuaTransform: 'Hóa Kỵ' }] },
        5: { palaceName: 'Tật Ách', majorStars: [{ name: 'Cự Môn' }] },
        6: { palaceName: 'Thiên Di', majorStars: [{ name: 'Liêm Trinh' }] },
        7: { palaceName: 'Nô Bộc', majorStars: [{ name: 'Thiên Đồng' }] },
        8: { palaceName: 'Quan Lộc', majorStars: [{ name: 'Thiên Lương' }] },
        9: { palaceName: 'Điền Trạch', majorStars: [{ name: 'Tử Vi' }] },
        10: { palaceName: 'Phúc Đức', majorStars: [{ name: 'Thái Dương' }] },
        11: { palaceName: 'Phụ Mẫu', majorStars: [{ name: 'Tham Lang' }] },
      });

      const makeFlight = (
        fromBranch: number,
        transform: string,
        starName: string,
        targetBranch: number,
      ): BacPhaiPhiTinhFlightInput => {
        const fromP = palaces[fromBranch]!;
        const targetP = palaces[targetBranch]!;
        const oppP = palaces[(targetBranch + 6) % 12]!;
        return {
          fromBranchIndex: fromBranch,
          fromPalaceName: fromP.palaceName,
          fromStemVi: 'Giáp',
          transform,
          starName,
          targetBranchIndex: targetBranch,
          targetBranchVi: targetP.branchVi,
          targetPalaceName: targetP.palaceName,
          oppositePalaceName: oppP.palaceName,
          isSelfTransform: fromBranch === targetBranch,
          isXungMenh: transform === 'Hóa Kỵ' && (targetBranch + 6) % 12 === 0,
        };
      };

      // Phản Cung Kỵ: Mệnh(0) -> Hóa Kỵ -> Tài Bạch(4) AND Tài Bạch(4) -> Hóa Kỵ -> Mệnh(0)
      // Hồi Đầu Kỵ: Quan Lộc(8) -> Hóa Kỵ -> Phu Thê(2) AND Phu Thê(2) -> Hóa Kỵ -> Mệnh(0) ... wait opp(8)=2, so let's make:
      // Quan Lộc(8) -> Hóa Kỵ -> Điền Trạch(9), Điền Trạch(9) -> Hóa Kỵ -> Phu Thê(2) [opp of Quan Lộc(8)!] => Hồi Đầu Kỵ!
      // Chuyển Kỵ A(3 Tử Tức) -> B(5 Tật Ách) -> C(10 Phúc Đức), AND A(6 Thiên Di) -> B(5 Tật Ách) -> C(5)? No:
      // Let's also check Tử Tức(3) -> Tài Bạch(4) -> Mệnh(0) for non-Tật-Ách Chuyển Kỵ, AND Phúc Đức(10) -> Tài Bạch(4)...
      // Actually: Tài Bạch(4) -> Mệnh(0) -> Tài Bạch(4) is Phản Cung Kỵ;
      // Điền Trạch(9) -> Phu Thê(2) [opp of Quan Lộc(8)] gives Quan Lộc(8) -> Điền Trạch(9) -> Phu Thê(2) = Hồi Đầu Kỵ AND Chuyển Kỵ (8 -> 9 -> 2)!
      // Also test Tật Ách target in Chuyển Kỵ: Phụ Mẫu(11) -> Nô Bộc(7) -> Tật Ách(5)
      const matrixRows: BacPhaiPhiCungPalaceEntryInput[] = palaces.map((p) => {
        const flights: BacPhaiPhiTinhFlightInput[] = [];
        if (p.branchIndex === 0) {
          flights.push(makeFlight(0, 'Hóa Lộc', 'Vũ Khúc', 4));
          flights.push(makeFlight(0, 'Hóa Kỵ', 'Thái Âm', 4));
        } else if (p.branchIndex === 4) {
          flights.push(makeFlight(4, 'Hóa Lộc', 'Thiên Cơ', 2));
          flights.push(makeFlight(4, 'Hóa Kỵ', 'Vũ Khúc', 0)); // Phản Cung Kỵ 0 <-> 4
        } else if (p.branchIndex === 8) {
          flights.push(makeFlight(8, 'Hóa Lộc', 'Thiên Cơ', 2));
          flights.push(makeFlight(8, 'Hóa Kỵ', 'Tử Vi', 9)); // 8 -> 9 -> 2 (opp of 8 = Hồi Đầu Kỵ!)
        } else if (p.branchIndex === 9) {
          flights.push(makeFlight(9, 'Hóa Kỵ', 'Thiên Cơ', 2));
        } else if (p.branchIndex === 11) {
          flights.push(makeFlight(11, 'Hóa Kỵ', 'Thiên Đồng', 7)); // 11 -> 7 -> 5 (Tật Ách)
        } else if (p.branchIndex === 7) {
          flights.push(makeFlight(7, 'Hóa Kỵ', 'Cự Môn', 5));
        } else {
          flights.push(makeFlight(p.branchIndex, 'Hóa Lộc', 'Thiên Cơ', 2));
          flights.push(makeFlight(p.branchIndex, 'Hóa Kỵ', 'Liêm Trinh', 6));
        }
        return {
          fromBranchIndex: p.branchIndex,
          fromBranchVi: p.branchVi,
          fromPalaceName: p.palaceName,
          fromStemVi: 'Giáp',
          flights,
        };
      });

      const tuHoaByBranch: BacPhaiPalaceTuHoaEntryInput[] = palaces.map((p) => {
        if (p.branchIndex === 2) {
          // Phu Thê (Dần) has Natal Hóa Lộc + Ly Tâm Tự Hóa Lộc (Tự Hóa Phá Lộc) + Hướng Tâm (Song Tự Hóa)
          return {
            branchIndex: 2,
            branchVi: p.branchVi,
            palaceName: p.palaceName,
            selfTransforms: [{ transform: 'Hóa Lộc', starName: 'Thiên Cơ', kind: 'TU_HOA_BAN_CUNG' }],
            centripetalTransforms: [
              {
                transform: 'Hóa Khoa',
                starName: 'Thiên Lương',
                sourceBranchIndex: 8,
                sourcePalaceName: 'Quan Lộc',
              },
            ],
            oppositeOutwardTransforms: [],
            hasSongTuHoa: true,
            songTuHoaKind: 'LY_TAM_VA_HUONG_TAM',
          };
        }
        if (p.branchIndex === 4) {
          // Tài Bạch (Thìn) has Ly Tâm Tự Hóa Kỵ (Tự Hóa Xuất Kỵ) + Hướng Tâm
          return {
            branchIndex: 4,
            branchVi: p.branchVi,
            palaceName: p.palaceName,
            selfTransforms: [{ transform: 'Hóa Kỵ', starName: 'Thái Âm', kind: 'TU_HOA_BAN_CUNG' }],
            centripetalTransforms: [],
            oppositeOutwardTransforms: [],
            hasSongTuHoa: false,
            songTuHoaKind: 'NONE',
          };
        }
        return {
          branchIndex: p.branchIndex,
          branchVi: p.branchVi,
          palaceName: p.palaceName,
          selfTransforms: [],
          centripetalTransforms: [],
          oppositeOutwardTransforms: [],
          hasSongTuHoa: false,
          songTuHoaKind: 'NONE',
        };
      });

      const bacPhaiContext: BacPhaiContextInput = {
        laiNhanCung: {
          primaryBranchIndex: 4,
          primaryBranchVi: 'Thìn',
          primaryPalaceName: 'Tài Bạch',
          stemVi: 'Mậu',
          palaceGroup: 'LUC_NOI_CUNG',
          noiCungFlightCount: 3,
          ngoaiCungFlightCount: 1,
          isTuHoaOnLaiNhan: true,
          theDung: {
            thePalaceName: 'Tài Bạch',
            thePalaceGroup: 'LUC_NOI_CUNG',
            theRoleVi: 'Tự lập nội lực (Lục Nội / Ngã Cung)',
            noiCungFlightCount: 3,
            ngoaiCungFlightCount: 1,
            summaryVi: 'Lai Nhân Cung tại Tài Bạch (Lục Nội / Ngã Cung): 3 hóa nhập Lục Nội, 1 hóa nhập Lục Ngoại.',
            dungTargets: [
              {
                transform: 'Hóa Lộc',
                starName: 'Thiên Cơ',
                targetBranchIndex: 2,
                targetBranchVi: 'Dần',
                targetPalaceName: 'Phu Thê',
                targetPalaceGroup: 'LUC_NGOAI_CUNG',
                oppositeBranchIndex: 8,
                oppositePalaceName: 'Quan Lộc',
                isSelfTransform: false,
                isXungMenh: false,
                isXungDoiCung: false,
                isNhapKho: false,
              },
              {
                transform: 'Hóa Kỵ',
                starName: 'Vũ Khúc',
                targetBranchIndex: 0,
                targetBranchVi: 'Tý',
                targetPalaceName: 'Mệnh',
                targetPalaceGroup: 'LUC_NOI_CUNG',
                oppositeBranchIndex: 6,
                oppositePalaceName: 'Thiên Di',
                isSelfTransform: false,
                isXungMenh: false,
                isXungDoiCung: false,
                isNhapKho: false,
              },
            ],
          },
        },
        outboundFlights: matrixRows.flatMap((r) => r.flights),
        phiCungMatrix: matrixRows,
        tuHoaByBranch,
        selfTransforms: [
          { branchIndex: 2, branchVi: 'Dần', palaceName: 'Phu Thê', kind: 'ly_tam', transform: 'Hóa Lộc', starName: 'Thiên Cơ' },
          { branchIndex: 2, branchVi: 'Dần', palaceName: 'Phu Thê', kind: 'huong_tam', transform: 'Hóa Khoa', starName: 'Thiên Lương', sourcePalaceName: 'Quan Lộc' },
          { branchIndex: 4, branchVi: 'Thìn', palaceName: 'Tài Bạch', kind: 'ly_tam', transform: 'Hóa Kỵ', starName: 'Thái Âm' },
        ],
        banMenhSihua: [
          { transformVi: 'Hóa Lộc', starName: 'Thiên Cơ', branchIndex: 2, branchVi: 'Dần', palaceName: 'Phu Thê' },
          { transformVi: 'Hóa Kỵ', starName: 'Thái Âm', branchIndex: 4, branchVi: 'Thìn', palaceName: 'Tài Bạch' },
        ],
        daiHanSihua: {
          palaceBranchIndex: 8,
          palaceBranchVi: 'Thân',
          palaceName: 'Quan Lộc',
          stemVi: 'Nhâm',
          transforms: [
            { transformVi: 'Hóa Lộc', starName: 'Thiên Cơ', branchIndex: 2, branchVi: 'Dần', palaceName: 'Phu Thê' },
            { transformVi: 'Hóa Kỵ', starName: 'Thái Âm', branchIndex: 4, branchVi: 'Thìn', palaceName: 'Tài Bạch' },
          ],
        },
        luuNienSihua: [
          { transformVi: 'Hóa Lộc', starName: 'Thiên Cơ', branchIndex: 2, branchVi: 'Dần', palaceName: 'Phu Thê' },
          { transformVi: 'Hóa Kỵ', starName: 'Thái Âm', branchIndex: 4, branchVi: 'Thìn', palaceName: 'Tài Bạch' },
        ],
      };

      const lienHoan = analyzeBacPhaiLienHoan(palaces, bacPhaiContext);

      // 1. Điệp Lộc / Điệp Kỵ across all 3 layers (Tam Trùng Lộc & Tam Trùng Kỵ)
      expect(lienHoan.diepLocHits.length).toBeGreaterThanOrEqual(1);
      expect(lienHoan.diepLocHits[0]!.layers).toEqual(['Sinh Niên', 'Đại Vận', 'Lưu Niên']);
      expect(lienHoan.diepLocHits[0]!.palaceName).toBe('Phu Thê');
      expect(lienHoan.diepKyHits.length).toBeGreaterThanOrEqual(1);
      expect(lienHoan.diepKyHits[0]!.layers).toEqual(['Sinh Niên', 'Đại Vận', 'Lưu Niên']);
      expect(lienHoan.diepKyHits[0]!.palaceName).toBe('Tài Bạch');

      // 2. Phản Cung Kỵ (Mệnh <-> Tài Bạch) & Hồi Đầu Kỵ (Quan Lộc -> Điền Trạch -> Phu Thê [opp of Quan Lộc])
      expect(lienHoan.kyLoopHits.some((h) => h.kind === 'phan_cung_ky')).toBe(true);
      expect(lienHoan.kyLoopHits.some((h) => h.kind === 'hoi_dau_ky')).toBe(true);

      // 3. Chuyển Kỵ (A -> B -> C), including Tật Ách non-medical
      expect(lienHoan.chuyenKyByBranch[8]).toBeDefined();
      expect(lienHoan.chuyenKyByBranch[8]!.viaPalaceName).toBe('Điền Trạch');
      expect(lienHoan.chuyenKyByBranch[8]!.toPalaceName).toBe('Phu Thê');
      expect(lienHoan.chuyenKyByBranch[11]?.toPalaceName).toBe('Tật Ách');
      expect(lienHoan.chuyenKyByBranch[11]!.summaryVi).not.toMatch(MEDICAL_ORGAN_FORBIDDEN_RE);

      // 4. Tự Hóa Phá/Tụ + Song Tự Hóa
      const p2Hits = lienHoan.tuHoaPhaTuByBranch[2] ?? [];
      expect(p2Hits.some((h) => h.kind === 'tu_hoa_pha_loc')).toBe(true);
      expect(p2Hits.some((h) => h.kind === 'tu_hoa_tu_huong_tam')).toBe(true);
      expect(p2Hits.some((h) => h.kind === 'song_tu_hoa')).toBe(true);
      const p4Hits = lienHoan.tuHoaPhaTuByBranch[4] ?? [];
      expect(p4Hits.some((h) => h.kind === 'tu_hoa_xuat_ky')).toBe(true);

      // 5. Thể–Dụng Lai Nhân Cung (Lục Nội Ngã Cung vs Lục Ngoại Tha Cung)
      expect(lienHoan.theDung).toBeDefined();
      expect(lienHoan.theDung!.isNoiCung).toBe(true);
      expect(lienHoan.theDung!.noiCungFlightCount).toBe(3);
      expect(lienHoan.theDung!.ngoaiCungFlightCount).toBe(1);
      expect(lienHoan.theDung!.summaryVi).toMatch(/Ngã Cung|Lục Nội Cung/);

      // Full document wiring & 100% Bắc Phái purity
      const doc = buildReadingDocumentV2({
        silo: 'bac-phai-phi-tinh',
        hourKnown: true,
        hourCertaintyMode: 'EXACT_TIME',
        targetYear: 2026,
        palacesByBranch: palaces,
        menhBranch: 0,
        thanBranch: 0,
        timing: {
          targetYear: 2026,
          nominalAge: 34,
          daiHanPalaceBranch: 8,
          daiHanPalaceName: 'Quan Lộc',
          daiHanBranchVi: 'Thân',
          daiHanStemVi: 'Nhâm',
          daiHanStartAge: 32,
          daiHanEndAge: 41,
          luuNienPalaceBranch: 2,
          luuNienPalaceName: 'Phu Thê',
          luuNienBranchVi: 'Dần',
          banMenhSihua: bacPhaiContext.banMenhSihua,
          daiHanSihua: bacPhaiContext.daiHanSihua!.transforms,
          luuNienSihua: bacPhaiContext.luuNienSihua,
        },
        bacPhaiContext,
      });

      const ch1Text = collectChapterProse(chapterById(doc, 'ban-than'), { includeBazi: false }).join('\n');
      const ch2Text = collectChapterProse(chapterById(doc, 'nghe'), { includeBazi: false }).join('\n');
      const ch4Text = collectChapterProse(chapterById(doc, 'tinh-cam'), { includeBazi: false }).join('\n');
      const ch6Text = collectChapterProse(chapterById(doc, 'theo-nam'), { includeBazi: false }).join('\n');

      expect(ch1Text).toMatch(/Lai Nhân Cung|Lục Nội|Ngã Cung/);
      expect(ch1Text).toMatch(/Phản Cung Kỵ/);
      expect(ch2Text).toMatch(/Hồi Đầu Kỵ|Chuyển Kỵ/);
      expect(ch4Text).toMatch(/Tự Hóa Phá Lộc|Hướng Tâm Tự Hóa|Song Tự Hóa/);
      expect(ch6Text).toMatch(/Tam Trùng Lộc|Tam Trùng Kỵ|Điệp Lộc|Điệp Kỵ/);

      // 100% Bắc Phái purity across the fixture doc AND all 5 synthetic WASM charts
      const allDocs = [
        doc,
        ...SYNTHETIC_CHARTS.map((spec) => getEntry(spec.id, 'bac-phai-phi-tinh').doc),
      ];
      for (const bpDoc of allDocs) {
        const tuviProse = collectTuViOnlyProse(bpDoc).join('\n');
        expect(tuviProse).not.toMatch(/Tân Biên|Thái Thứ Lang/i);
        expect(tuviProse).not.toMatch(BAC_PHAI_BRIGHTNESS_RE);
        expect(tuviProse).not.toMatch(BAC_PHAI_TAM_HOP_RE);
        const allProse = collectAllConsumerProse(bpDoc).join('\n');
        expect(allProse).not.toMatch(/Tân Biên|Thái Thứ Lang/i);
      }
    });
  });

  // =========================================================================
  // PART 3 — 35 VERIFIED TOÀN THƯ Q.1 PATTERNS + 4 ĐỊNH TẠP CỤC
  // =========================================================================
  describe('Part 3 — 35 Verified Toàn Thư Q.1 Patterns + 4 Định Tạp Cục', () => {
    it('3.1 verifies exact counts (31 + 4 = 35), 14 Key Verses, and ZERO medical/fatalistic rule leaks', () => {
      expect(TOAN_THU_VERIFIED_NATAL_COUNT).toBe(31);
      expect(TOAN_THU_VERIFIED_DINH_TAP_COUNT).toBe(4);
      expect(TOAN_THU_TOTAL_VERIFIED_COUNT).toBe(35);
      expect(TOAN_THU_Q1_PATTERNS).toHaveLength(31);
      expect(TOAN_THU_DINH_TAP_PATTERNS).toHaveLength(4);
      expect(TOAN_THU_KEY_VERSES).toHaveLength(14);

      const allText = [
        ...TOAN_THU_Q1_PATTERNS.flatMap((p) => [p.nameVi, p.literalMeaningVi, p.modernInterpretationVi, p.actionableAdviceVi]),
        ...TOAN_THU_DINH_TAP_PATTERNS.flatMap((p) => [p.nameVi, p.literalMeaningVi, p.modernInterpretationVi, p.actionableAdviceVi]),
        ...TOAN_THU_KEY_VERSES.flatMap((v) => [v.nameVi, v.hanViet, v.literalMeaningVi, v.modernInterpretationVi, v.actionableAdviceVi]),
      ].join('\n');

      expect(allText).not.toMatch(TAT_ACH_FATALISTIC_FORBIDDEN_RE);
      expect(allText).not.toMatch(/Tân Biên|Vân Đằng Thái Thứ Lang/i);
    });

    it('3.2 unit-tests positive + negative matches across dinh_phu, dinh_quy, dinh_ban_tien, all 4 Định Tạp Cục, and Chính cách vs Phá cách ranking', () => {
      // 1) Dinh Phu + Dinh Quy positive chart (TT-DF-02, TT-DF-05, TT-DQ-06, TT-DQ-16, TT-DQ-24, TT-DQ-25)
      // Menh at Mao(3) with Tử Vi, Tả Phụ, Hữu Bật, Cự Môn, Thiên Cơ, Lộc Tồn + Thái Âm(prev Dần), Thái Dương(next Thìn), opposite Thiên Di(Dậu) Hóa Lộc
      const phuQuyChart = make12Palaces(
        {
          2: { palaceName: 'Phụ Mẫu', majorStars: [{ name: 'Thái Âm', brightness: 'Hãm' }] },
          3: {
            palaceName: 'Mệnh',
            isMenh: true,
            isThan: true,
            majorStars: [
              { name: 'Tử Vi', brightness: 'Miếu' },
              { name: 'Cự Môn', brightness: 'Miếu' },
              { name: 'Thiên Cơ', brightness: 'Miếu' },
            ],
            minorStars: [
              { name: 'Tả Phù' }, // tests Tả Phù <-> Tả Phụ alias
              { name: 'Hữu Bật' },
              { name: 'Lộc Tồn' },
              { name: 'Văn Xương' },
              { name: 'Hóa Quyền' },
            ],
          },
          4: { palaceName: 'Huynh Đệ', majorStars: [{ name: 'Thái Dương', brightness: 'Vượng' }] },
          6: { palaceName: 'Nô Bộc' },
          7: {
            palaceName: 'Tài Bạch',
            majorStars: [{ name: 'Vũ Khúc', brightness: 'Miếu' }],
            minorStars: [{ name: 'Hóa Khoa' }],
          },
          9: {
            palaceName: 'Thiên Di',
            majorStars: [{ name: 'Thiên Phủ', brightness: 'Miếu', sihuaTransform: 'Hóa Lộc' }],
          },
          11: {
            palaceName: 'Điền Trạch',
            majorStars: [{ name: 'Thái Dương' }, { name: 'Thái Âm' }],
          },
        },
        3,
      );
      const phuQuyReport = evaluateToanThuQ1Patterns(phuQuyChart);
      const phuQuyIds = new Set(phuQuyReport.matchedPatterns.map((p) => p.id));
      expect(phuQuyIds.has('TT-DQ-06')).toBe(true); // Quân Thần Khánh Hội (alias Tả Phù)
      expect(phuQuyIds.has('TT-DQ-05')).toBe(true); // Phụ Bật Củng Chủ
      expect(phuQuyIds.has('TT-DQ-24')).toBe(true); // Cự Cơ Cư Mão
      expect(phuQuyIds.has('TT-DQ-25')).toBe(true); // Minh Lộc Ám Lộc
      expect(phuQuyIds.has('TT-DQ-16')).toBe(true); // Khoa Quyền Lộc Củng
      expect(phuQuyIds.has('TT-DF-05')).toBe(true); // Nhật Nguyệt Chiếu Bích
      // Negative checks: Vũ Khúc is at Tài Bạch(7), prev(6) != Thái Âm & next(8) != Thái Dương => TT-DF-02 false
      expect(phuQuyIds.has('TT-DF-02')).toBe(false);
      // TT-DQ-01 requires Mệnh NOT having Tuần/Triệt; here Mệnh has Tử Vi (no TT), Thái Âm at 2 (prev) & Thái Dương at 4 (next) => true,
      // and when trietLo: true is set on Mệnh, TT-DQ-01 MUST turn false!
      const withTrietOnMenh = phuQuyChart.map((p) => (p.branchIndex === 3 ? { ...p, trietLo: true } : p));
      expect(evaluateToanThuQ1Patterns(withTrietOnMenh).matchedPatterns.some((p) => p.id === 'TT-DQ-01')).toBe(false);

      // 2) TT-DF-02 positive + TT-DF-03 positive + TT-DQ-19 + Chính cách vs Phá cách grading
      const df03CleanChart = make12Palaces(
        {
          1: { palaceName: 'Phụ Mẫu', majorStars: [{ name: 'Vũ Khúc', brightness: 'Miếu' }] },
          2: {
            palaceName: 'Mệnh',
            isMenh: true,
            isThan: true,
            majorStars: [{ name: 'Thiên Lương', brightness: 'Miếu' }],
            minorStars: [{ name: 'Thiên Mã' }, { name: 'Thiên Khôi' }, { name: 'Văn Xương' }],
          },
          3: { palaceName: 'Huynh Đệ', minorStars: [{ name: 'Lộc Tồn' }] },
          6: { palaceName: 'Tài Bạch', majorStars: [{ name: 'Thiên Phủ', brightness: 'Miếu' }] },
          10: { palaceName: 'Quan Lộc', majorStars: [{ name: 'Thiên Tướng', brightness: 'Miếu' }] },
        },
        2,
      );
      const df03CleanReport = evaluateToanThuQ1Patterns(df03CleanChart);
      const cleanDf03 = df03CleanReport.matchedPatterns.find((p) => p.id === 'TT-DF-03');
      const cleanDq19 = df03CleanReport.matchedPatterns.find((p) => p.id === 'TT-DQ-19');
      expect(cleanDf03?.grade).toBe('chinh_cach');
      expect(cleanDq19?.grade).toBe('chinh_cach');

      // Corrupt Mệnh with Địa Không + Địa Kiếp => Phá cách & lower score than Chính cách!
      const df03BrokenChart = df03CleanChart.map((p) =>
        p.branchIndex === 2
          ? { ...p, minorStars: [{ name: 'Thiên Mã' }, { name: 'Địa Không' }, { name: 'Địa Kiếp' }] }
          : p,
      );
      const brokenDf03 = evaluateToanThuQ1Patterns(df03BrokenChart).matchedPatterns.find((p) => p.id === 'TT-DF-03');
      expect(brokenDf03?.grade).toBe('pha_cach');
      expect(cleanDf03!.score).toBeGreaterThan(brokenDf03!.score);
      // Verify sort order is strictly descending by score (and ascending by id on ties)
      for (let i = 1; i < df03CleanReport.matchedPatterns.length; i++) {
        const prev = df03CleanReport.matchedPatterns[i - 1]!;
        const curr = df03CleanReport.matchedPatterns[i]!;
        expect(prev.score).toBeGreaterThanOrEqual(curr.score);
      }

      // 3) Định Bần Tiện Cục (TT-DB-01, TT-DB-02, TT-DB-05, TT-DB-06, TT-DB-08)
      const banTienChart = make12PalacesByName(
        {
          'Mệnh': {
            isMenh: true,
            isThan: false,
            tuanTrung: true,
            majorStars: [
              { name: 'Liêm Trinh', brightness: 'Hãm' },
              { name: 'Phá Quân', brightness: 'Hãm' },
            ],
            minorStars: [{ name: 'Lộc Tồn' }, { name: 'Hóa Lộc' }, { name: 'Địa Không' }, { name: 'Địa Kiếp' }],
          },
          'Thiên Di': {
            isThan: true,
            majorStars: [{ name: 'Vũ Khúc', brightness: 'Bình' }],
          },
        },
        3,
      );
      const dbIds = new Set(evaluateToanThuQ1Patterns(banTienChart).matchedPatterns.map((p) => p.id));
      expect(dbIds.has('TT-DB-01')).toBe(true);
      expect(dbIds.has('TT-DB-02')).toBe(true);
      expect(dbIds.has('TT-DB-05')).toBe(true);
      expect(dbIds.has('TT-DB-06')).toBe(true);
      expect(dbIds.has('TT-DB-08')).toBe(true);

      // 4) ALL 4 Định Tạp Cục (TT-DT-01, TT-DT-02, TT-DT-03, TT-DT-08)
      // TT-DT-01 + TT-DT-08: weak Mệnh (VCD) & weak Thân (Triệt), activeDaiHanBranch = 4 (Thìn) with bright major, Tam Phương Lộc + Mã + Lục Cát, NO heavy sát directly on 4
      const dt0108Chart = make12Palaces(
        {
          0: { palaceName: 'Mệnh', isMenh: true, isThan: false, majorStars: [], voChinhDieu: true },
          2: { palaceName: 'Phúc Đức', isThan: true, trietLo: true, majorStars: [{ name: 'Cự Môn', brightness: 'Hãm' }] },
          4: { palaceName: 'Quan Lộc', majorStars: [{ name: 'Tử Vi', brightness: 'Miếu' }], minorStars: [{ name: 'Thiên Mã' }, { name: 'Tả Phụ' }] },
          8: { palaceName: 'Tài Bạch', minorStars: [{ name: 'Lộc Tồn' }] },
        },
        0,
      );
      const dt0108NoBranch = evaluateToanThuQ1Patterns(dt0108Chart);
      expect(dt0108NoBranch.matchedDinhTapPatterns).toHaveLength(0);
      const dt0108Report = evaluateToanThuQ1Patterns(dt0108Chart, { activeDaiHanBranch: 4 });
      const dt0108Ids = new Set(dt0108Report.matchedDinhTapPatterns.map((p) => p.id));
      expect(dt0108Ids.has('TT-DT-01')).toBe(true);
      expect(dt0108Ids.has('TT-DT-08')).toBe(true);
      expect(dt0108Ids.has('TT-DT-02')).toBe(false); // no direct sát on Đại Hạn 4

      // TT-DT-02 + TT-DT-03: activeDaiHanBranch = 4 has Kình Dương + bright major + Tam Phương Hóa Lộc & Thất Sát;
      // Lộc Tồn at 1 with Tuần, Thiên Mã at 9 with Địa Không
      const dt0203Chart = make12Palaces(
        {
          0: { palaceName: 'Mệnh', isMenh: true, isThan: true, majorStars: [{ name: 'Thiên Phủ', brightness: 'Miếu' }] },
          1: { palaceName: 'Phụ Mẫu', tuanTrung: true, minorStars: [{ name: 'Lộc Tồn' }] },
          4: { palaceName: 'Quan Lộc', majorStars: [{ name: 'Thái Dương', brightness: 'Vượng' }], minorStars: [{ name: 'Kình Dương' }] },
          8: { palaceName: 'Tài Bạch', majorStars: [{ name: 'Thất Sát', brightness: 'Miếu', sihuaTransform: 'Hóa Lộc' }] },
          9: { palaceName: 'Tử Tức', minorStars: [{ name: 'Thiên Mã' }, { name: 'Địa Không' }] },
        },
        0,
      );
      const dt0203Report = evaluateToanThuQ1Patterns(dt0203Chart, { activeDaiHanBranch: 4 });
      const dt0203Ids = new Set(dt0203Report.matchedDinhTapPatterns.map((p) => p.id));
      expect(dt0203Ids.has('TT-DT-02')).toBe(true);
      expect(dt0203Ids.has('TT-DT-03')).toBe(true);
      expect(dt0203Ids.has('TT-DT-08')).toBe(false); // heavy direct sát Kình Dương excludes TT-DT-08 and strong Mệnh

      // NEVER emit (Miếu) on Địa Không, Địa Kiếp, or Lộc Tồn
      const locNoMieuChart = make12Palaces(
        {
          0: {
            palaceName: 'Mệnh',
            isMenh: true,
            isThan: true,
            majorStars: [{ name: 'Thiên Phủ', brightness: 'Miếu' }],
            minorStars: [
              { name: 'Lộc Tồn', brightness: 'Miếu' },
              { name: 'Địa Không', brightness: 'Miếu' },
              { name: 'Địa Kiếp', brightness: 'Miếu' },
            ],
          },
          6: {
            palaceName: 'Thiên Di',
            majorStars: [{ name: 'Tham Lang', sihuaTransform: 'Hóa Lộc' }],
          },
        },
        0,
      );
      const locNoMieuReport = evaluateToanThuQ1Patterns(locNoMieuChart);
      const allToanThuProse = locNoMieuReport.allMatched.map((m) => m.proseSentenceVi).join('\n');
      expect(allToanThuProse).not.toMatch(/(?:Địa Không|Địa Kiếp|Lộc Tồn)\s*\(\s*Miếu/i);

      // tat-ach selector MUST always return []
      expect(selectToanThuPatternsForChapter('tat-ach', phuQuyReport)).toEqual([]);
      expect(selectToanThuPatternsForChapter('Tật Ách', dt0108Report)).toEqual([]);
    });

    it('3.3 toan-thu chapter integration surfaces Q.1 / Định Tạp Cục with 0 Tân Biên / Vân Đằng Thái Thứ Lang leakage', () => {
      for (const spec of EXACT_SYNTHETIC_CHARTS) {
        const { doc } = getEntry(spec.id, 'toan-thu');
        const allProse = collectAllConsumerProse(doc).join('\n');
        expect(allProse, `${spec.id} toan-thu leaked Tân Biên / Thái Thứ Lang`).not.toMatch(
          /Tân Biên|Vân Đằng Thái Thứ Lang|Thái Thứ Lang/i,
        );
        expect(allProse).not.toMatch(/(?:Địa Không|Địa Kiếp|Lộc Tồn)\s*\(\s*Miếu/i);
        const ch1To4 = ['ban-than', 'nghe', 'tai-dien', 'tinh-cam']
          .map((id) => collectChapterProse(chapterById(doc, id), { includeBazi: false }).join('\n'))
          .join('\n');
        expect(ch1To4).toMatch(/Tử Vi Đẩu Số Toàn Thư|Thái Vi Phú|Cốt Tủy Phú|Chư Tinh Vấn Đáp Luận/);
      }
    });
  });

  // =========================================================================
  // PART 4 — BÁT TỰ TAM HỘI + TUẦN KHÔNG + ZBZQ NUANCES
  // =========================================================================
  describe('Part 4 — Bát Tự Tam Hội, Tuần Không Vong & ZBZQ Classical Nuances', () => {
    it('4.1 verifies all 4 TAM_HOI_GROUPS with Hóa Thần exposed vs unexposed and evaluateBaziTamHoiImpact', () => {
      expect(TAM_HOI_GROUPS).toHaveLength(4);
      const groupCases: ReadonlyArray<{
        readonly branches: readonly [string, string, string];
        readonly elementVi: 'Thủy' | 'Mộc' | 'Hỏa' | 'Kim';
        readonly seasonVi: 'Đông' | 'Xuân' | 'Hạ' | 'Thu';
        readonly exposedStem: string;
        readonly neutralStem: string;
      }> = [
        { branches: ['Hợi', 'Tý', 'Sửu'], elementVi: 'Thủy', seasonVi: 'Đông', exposedStem: 'Nhâm', neutralStem: 'Giáp' },
        { branches: ['Dần', 'Mão', 'Thìn'], elementVi: 'Mộc', seasonVi: 'Xuân', exposedStem: 'Giáp', neutralStem: 'Bính' },
        { branches: ['Tỵ', 'Ngọ', 'Mùi'], elementVi: 'Hỏa', seasonVi: 'Hạ', exposedStem: 'Bính', neutralStem: 'Mậu' },
        { branches: ['Thân', 'Dậu', 'Tuất'], elementVi: 'Kim', seasonVi: 'Thu', exposedStem: 'Canh', neutralStem: 'Nhâm' },
      ];

      for (const tc of groupCases) {
        const exposedBazi = makeBaziInput(
          [
            [tc.exposedStem, tc.branches[0]],
            [tc.neutralStem, tc.branches[1]],
            ['Mậu', tc.branches[2]],
            ['Kỷ', 'Mùi'],
          ],
          { strengthClass: 'THAN_NHUOC', phuUc: { dungThanElementVi: tc.elementVi } },
        );
        const exposedRes = analyzeTamHoi(exposedBazi.pillars);
        expect(exposedRes.hasTamHoi).toBe(true);
        expect(exposedRes.elementVi).toBe(tc.elementVi);
        expect(exposedRes.seasonVi).toBe(tc.seasonVi);
        expect(exposedRes.hoaThanExposed).toBe(true);
        expect(exposedRes.fullyTransformed).toBe(true);
        expect(exposedRes.exposedHoaThanStems).toContain(tc.exposedStem);

        const impactExposed = evaluateBaziTamHoiImpact(exposedBazi);
        expect(impactExposed.fullyTransformed).toBe(true);
        expect(impactExposed.roleInChart).toBe('dung_than');
        expect(impactExposed.noteVi).toContain('Hóa Thần');
        expect(impactExposed.noteVi).toContain('Dụng Thần');

        // Unexposed Hóa Thần (none of the stems belong to tc.elementVi)
        const unexposedBazi = makeBaziInput(
          [
            ['Mậu', tc.branches[0]],
            ['Kỷ', tc.branches[1]],
            ['Mậu', tc.branches[2]],
            ['Kỷ', 'Thìn'],
          ],
          { strengthClass: 'THAN_VUONG', phuUc: { kyThanElementsVi: [tc.elementVi] } },
        );
        const unexposedRes = analyzeTamHoi(unexposedBazi.pillars);
        expect(unexposedRes.hasTamHoi).toBe(true);
        expect(unexposedRes.hoaThanExposed).toBe(false);
        expect(unexposedRes.fullyTransformed).toBe(false);

        const impactUnexposed = evaluateBaziTamHoiImpact(unexposedBazi);
        expect(impactUnexposed.fullyTransformed).toBe(false);
        expect(impactUnexposed.roleInChart).toBe('ky_than');
        expect(impactUnexposed.noteVi).toMatch(/chưa hóa cục/i);
      }

      // Annual/extra branch completion
      const partialBazi = makeBaziInput([
        ['Mậu', 'Hợi'],
        ['Kỷ', 'Tý'],
        ['Giáp', 'Dần'],
        ['Ất', 'Mão'],
      ]);
      const completed = analyzeTamHoi(partialBazi.pillars, { branchVi: 'Sửu', stemVi: 'Quý' });
      expect(completed.hasTamHoi).toBe(true);
      expect(completed.completedByExtra).toBe(true);
      expect(completed.fullyTransformed).toBe(true);
    });

    it('4.2 verifies computeTuanKhongBranches across all 6 Tuần, analyzeTuanKhong, and evaluateBaziTuanKhongImpact (Tài/Quan vs Kỵ Thần vs released)', () => {
      // All 6 60-Jiazi Tuần
      expect(computeTuanKhongBranches('Giáp', 'Tý')).toEqual(['Tuất', 'Hợi']);
      expect(computeTuanKhongBranches('Giáp', 'Tuất')).toEqual(['Thân', 'Dậu']);
      expect(computeTuanKhongBranches('Giáp', 'Thân')).toEqual(['Ngọ', 'Mùi']);
      expect(computeTuanKhongBranches('Giáp', 'Ngọ')).toEqual(['Thìn', 'Tỵ']);
      expect(computeTuanKhongBranches('Giáp', 'Thìn')).toEqual(['Dần', 'Mão']);
      expect(computeTuanKhongBranches('Giáp', 'Dần')).toEqual(['Tý', 'Sửu']);
      // Invalid stem/branch polarity mismatch returns null
      expect(computeTuanKhongBranches('Giáp', 'Sửu')).toBeNull();

      // Case A: Tài/Quan rơi Tuần Không (Giáp Tý day => Tuất/Hợi empty; Hour Mậu Tuất where Mậu=Thiên Tài, Tuất main=Mậu Thiên Tài; Month Đinh Tỵ does not clash/lục-hợp Tuất)
      const taiQuanEmptyBazi = makeBaziInput(
        [
          ['Bính', 'Dần'],
          ['Đinh', 'Tỵ'],
          ['Giáp', 'Tý'],
          ['Mậu', 'Tuất'],
        ],
        { strengthClass: 'THAN_VUONG' },
      );
      const tkA = evaluateBaziTuanKhongImpact(taiQuanEmptyBazi);
      expect(tkA.dayTuanKhongBranches).toEqual(['Tuất', 'Hợi']);
      expect(tkA.taiQuanEmptyHits.length).toBeGreaterThanOrEqual(1);
      expect(tkA.hasUnresolvedDayHit).toBe(true);
      expect(tkA.noteVi).toContain('Tài/Quan rơi Không Vong');

      // Case B: Kỵ Thần rơi Tuần Không (giảm hung): Thân Vượng with Ấn/Tỷ Kỵ Thần in Tuần Không (Giáp Tý day, Hợi main Nhâm=Thiên Ấn; no Tỵ/Dần clash or lục hợp)
      const kyEmptyBazi = makeBaziInput(
        [
          ['Nhâm', 'Hợi'],
          ['Quý', 'Mão'],
          ['Giáp', 'Tý'],
          ['Giáp', 'Tý'],
        ],
        { strengthClass: 'THAN_VUONG', phuUc: { kyThanElementsVi: ['Thủy'] } },
      );
      const tkB = evaluateBaziTuanKhongImpact(kyEmptyBazi);
      expect(tkB.kyThanEmptyHits.length).toBeGreaterThanOrEqual(1);
      expect(tkB.noteVi).toContain('Kỵ Thần rơi Không Vong');

      // Case C: Xung/Hợp giải Không (Giáp Tý day => Tuất empty at Hour, Year has Thìn clashing Tuất => released!)
      const releasedBazi = makeBaziInput(
        [
          ['Mậu', 'Thìn'],
          ['Ất', 'Mão'],
          ['Giáp', 'Tý'],
          ['Mậu', 'Tuất'],
        ],
        { strengthClass: 'THAN_VUONG' },
      );
      const tkC = analyzeTuanKhong(releasedBazi.pillars);
      expect(tkC.dayHits).toHaveLength(1);
      expect(tkC.dayHits[0]!.releasedByClashOrHop).toBe(true);
      expect(tkC.hasUnresolvedDayHit).toBe(false);
      const tkCImpact = evaluateBaziTuanKhongImpact(releasedBazi);
      expect(tkCImpact.releasedHits.length).toBeGreaterThanOrEqual(1);
      expect(tkCImpact.releasedHits.some((h) => h.source === 'day_pillar')).toBe(true);
      expect(tkCImpact.noteVi).toMatch(/giải Không/i);
    });

    it('4.3 verifies evaluateZbzqClassicalNuance & topic evaluators (Thất Sát Thực chế vs Kiêu đoạt Thực, Mộc–Hỏa Thương Quan, Tài đa Thân nhược, strict Tòng cách) with ZERO Tân Biên/Tử Vi leaks', () => {
      // 1) Thất Sát có Thực Thần chế (Giáp DM, Thân month Thất Sát, Bính Thực Thần, clean of Ấn & Tài)
      const thucCheBazi = makeBaziInput(
        [
          ['Bính', 'Dần'],
          ['Canh', 'Thân'],
          ['Giáp', 'Dần'],
          ['Bính', 'Dần'],
        ],
        { strengthClass: 'THAN_VUONG' },
      );
      const thucCheRes = evaluateZbzqClassicalNuance(thucCheBazi);
      expect(thucCheRes.thatSatThucCheStatus).toBe('thuc_che_thanh');

      // 2) Kiêu đoạt Thực (add Nhâm Thiên Ấn on year, still no Tài)
      const kieuDoatBazi = makeBaziInput(
        [
          ['Nhâm', 'Dần'],
          ['Canh', 'Thân'],
          ['Giáp', 'Dần'],
          ['Bính', 'Dần'],
        ],
        { strengthClass: 'THAN_VUONG' },
      );
      expect(evaluateZbzqClassicalNuance(kieuDoatBazi).thatSatThucCheStatus).toBe('kieu_doat_thuc');

      // 3) Mộc–Hỏa Thương Quan (Giáp/Ất DM + Ngọ/Tỵ month where Đinh/Bính=Thương Quan)
      const mocHoaNoQuanAn = makeBaziInput(
        [
          ['Bính', 'Dần'],
          ['Đinh', 'Ngọ'], // Ngọ main Đinh = Thương Quan for Giáp DM
          ['Giáp', 'Dần'],
          ['Bính', 'Dần'],
        ],
        { strengthClass: 'THAN_VUONG' },
      );
      const mhNo = evaluateZbzqClassicalNuance(mocHoaNoQuanAn);
      expect(mhNo.isMocHoaThuongQuan).toBe(true);
      expect(mhNo.mocHoaThuongQuanHasQuanOrAn).toBe(false);

      const mocHoaWithQuanAn = makeBaziInput(
        [
          ['Quý', 'Dần'], // Chính Ấn
          ['Canh', 'Ngọ'], // Thất Sát / Quan
          ['Giáp', 'Ngọ'], // Ngọ main Đinh? Actually month is Ngọ so moMainGod is Thương Quan!
          ['Bính', 'Dần'],
        ],
        { strengthClass: 'CAN_BANG' },
      );
      const mhYes = evaluateZbzqClassicalNuance(mocHoaWithQuanAn);
      expect(mhYes.isMocHoaThuongQuan).toBe(true);
      expect(mhYes.mocHoaThuongQuanHasQuanOrAn).toBe(true);

      // 4) Tài đa Thân nhược (hữu Tỷ/Ấn vs vô cứu)
      const taiDaHuuCuu = makeBaziInput(
        [
          ['Giáp', 'Tuất'], // Tỷ Kiên rescue
          ['Mậu', 'Thìn'], // Thiên Tài
          ['Giáp', 'Tuất'],
          ['Kỷ', 'Tỵ'], // Chính Tài
        ],
        { strengthClass: 'THAN_NHUOC' },
      );
      expect(evaluateZbzqClassicalNuance(taiDaHuuCuu).taiDaThanNhuocStatus).toBe('huu_ty_an_cuu');

      const taiDaVoCuu = makeBaziInput(
        [
          ['Mậu', 'Tuất'],
          ['Mậu', 'Thìn'],
          ['Giáp', 'Tuất'],
          ['Kỷ', 'Tỵ'],
        ],
        { strengthClass: 'THAN_NHUOC' },
      );
      expect(evaluateZbzqClassicalNuance(taiDaVoCuu).taiDaThanNhuocStatus).toBe('vo_cuu');

      // 5) Strict Tòng cách threshold: Giáp DM completely rootless (Dậu/Dậu/Thân/Tuất), zero exposed Tỷ/Kiếp/Ấn, Kim >= 3
      const strictTong = makeBaziInput(
        [
          ['Canh', 'Thân'],
          ['Tân', 'Dậu'],
          ['Giáp', 'Thân'],
          ['Canh', 'Tuất'],
        ],
        { strengthClass: 'THAN_NHUOC' },
      );
      const tongRes = evaluateZbzqClassicalNuance(strictTong);
      expect(tongRes.isTongCach).toBe(true);
      expect(tongRes.tongCachTypeVi).toBe('Tòng Sát');

      // If Giáp has even 1 light/heavy root (Hợi/Dần/Mão), strict Tòng cách MUST be false
      const nonTongRooted = makeBaziInput(
        [
          ['Canh', 'Thân'],
          ['Tân', 'Dậu'],
          ['Giáp', 'Hợi'],
          ['Canh', 'Tuất'],
        ],
        { strengthClass: 'THAN_NHUOC' },
      );
      expect(evaluateZbzqClassicalNuance(nonTongRooted).isTongCach).toBe(false);

      // Verify all 5 ZBZQ topic evaluators wire depth cleanly without Tân Biên / Tử Vi bleed
      for (const bazi of [thucCheBazi, mocHoaWithQuanAn, taiDaVoCuu, strictTong]) {
        const evals = [
          evaluateBaziSelf(bazi),
          evaluateBaziCareer(bazi),
          evaluateBaziWealth(bazi),
          evaluateBaziPhuThe(bazi),
          evaluateBaziAnnual(bazi, 2026),
        ];
        for (const ev of evals) {
          expect(ev.summaryVi.length).toBeGreaterThan(20);
          expect(ev.summaryVi).not.toMatch(/Tân Biên|Tử Vi|Vô Chính Diệu|Tam Phương Tứ Chính|Tuần Trung|Triệt Lộ/i);
        }
      }
    });
  });

  // =========================================================================
  // PART 5 — HARD INVARIANTS (WIRE BUDGET, WORD BOUNDS, DATE_ONLY, ZERO LEAKS/PII)
  // =========================================================================
  describe('Part 5 — Hard Invariants across All 5 Synthetic Charts × 3 Schools', () => {
    it('5.1 enforces ReadingDocumentV2 word bounds (total <= 3985, core 480–850, tat-ach 350–550), Chart 5 date_only, 0 medical/II.11 leaks, and 0 owner PII', () => {
      const violations: string[] = [];

      for (const spec of SYNTHETIC_CHARTS) {
        for (const silo of ALL_SILOS) {
          const { doc } = getEntry(spec.id, silo);
          expect(doc.schemaVersion, `${spec.id}[${silo}] schemaVersion`).toBe(READING_DOCUMENT_SCHEMA_VERSION);
          expect(findForbiddenPiiKeys(doc), `${spec.id}[${silo}] zero PII keys`).toEqual([]);

          if (spec.hourCertaintyMode === 'UNKNOWN') {
            expect(doc.mode, `${spec.id}[${silo}] mode`).toBe('date_only');
            expect(doc.chapters, `${spec.id}[${silo}] chapters`).toEqual([]);
            expect(Object.keys(doc.palaceDetailsByBranch), `${spec.id}[${silo}] palaces`).toHaveLength(0);
            expect(doc.dateReading?.pillars.map((p) => p.roleVi)).toEqual(['Năm', 'Tháng', 'Ngày']);
          } else {
            expect(doc.mode, `${spec.id}[${silo}] mode`).toBe('full_6_chapters');
            expect(doc.chapters.map((c) => c.id)).toEqual([...READING_CHAPTER_IDS]);

            const totalWords = doc.chapters.reduce((sum, ch) => sum + ch.wordCount, 0);
            expect(totalWords, `${spec.id}[${silo}] totalWords=${totalWords} > ${DOCUMENT_WORD_CAP}`).toBeLessThanOrEqual(
              DOCUMENT_WORD_CAP,
            );

            for (const ch of doc.chapters) {
              if (ch.id === 'tat-ach') {
                if (ch.wordCount < TAT_ACH_WORD_MIN || ch.wordCount > TAT_ACH_WORD_MAX) {
                  violations.push(`${spec.id}[${silo}] tat-ach wordCount=${ch.wordCount} outside ${TAT_ACH_WORD_MIN}–${TAT_ACH_WORD_MAX}`);
                }
              } else if (ch.wordCount < CORE_CHAPTER_WORD_MIN || ch.wordCount > CORE_CHAPTER_WORD_MAX) {
                violations.push(`${spec.id}[${silo}] ${ch.id} wordCount=${ch.wordCount} outside ${CORE_CHAPTER_WORD_MIN}–${CORE_CHAPTER_WORD_MAX}`);
              }
            }

            const ch5 = chapterById(doc, 'tat-ach');
            expect(ch5.hasTuViRules).toBe(false);
            expect(ch5.provenance.rules).toEqual([]);
          }

          const allProse = collectAllConsumerProse(doc).join('\n');
          const med = allProse.match(MEDICAL_ORGAN_FORBIDDEN_RE);
          if (med) violations.push(`${spec.id}[${silo}] leaked medical/fatalistic term: "${med[0]}"`);
          const ii11 = allProse.match(II11_FORBIDDEN_RE);
          if (ii11) violations.push(`${spec.id}[${silo}] leaked II.11 marker: "${ii11[0]}"`);
          for (const pat of HARD_LEAK_PATTERNS) {
            const m = allProse.match(pat.re);
            if (m) violations.push(`${spec.id}[${silo}] leaked ${pat.name}: "${m[0]}"`);
          }
        }
      }

      expect(violations, `Part 5 hard invariant violations:\n${violations.join('\n')}`).toEqual([]);
    });

    it('5.2 keeps /api/chart/bundle (includeXray=false) wire JSON <= 245,000 B across all 5 synthetic charts × 3 schools and <= 240,000 B for bac-phai-phi-tinh with 0 PII keys', async () => {
      const failures: string[] = [];

      for (const spec of SYNTHETIC_CHARTS) {
        for (const silo of ALL_SILOS) {
          const { bytes, doc } = await fetchWireBundle(spec, silo);
          expect(findForbiddenPiiKeys(doc), `${silo}:${spec.id} PII`).toEqual([]);
          const cap = silo === 'bac-phai-phi-tinh' ? BAC_PHAI_WIRE_BUDGET_BYTES : DEFAULT_WIRE_BUDGET_BYTES;
          if (bytes > cap) {
            failures.push(`${silo}:${spec.id} = ${bytes} B > ${cap} B`);
          }
        }
      }

      expect(failures, `Wire payload budget failures:\n${failures.join('\n')}`).toEqual([]);
    }, 90_000);
  });
});
