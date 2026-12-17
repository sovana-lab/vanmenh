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

const SYNTHETIC_CHARTS: readonly SyntheticChartSpec[] = [
  {
    id: 'syn1-1995',
    label: 'Syn1 (1995-06-15 10:00 M Hà Nội)',
    gender: 'male',
    year: 1995,
    month: 6,
    day: 15,
    hour: 10,
    minute: 0,
    birthLocation: 'Hà Nội',
  },
  {
    id: 'syn2-1990',
    label: 'Syn2 (1990-11-22 21:30 F TP. Hồ Chí Minh)',
    gender: 'female',
    year: 1990,
    month: 11,
    day: 22,
    hour: 21,
    minute: 30,
    birthLocation: 'TP. Hồ Chí Minh',
  },
  {
    id: 'syn3-1968',
    label: 'Syn3 (1968-03-12 00:30 M TP. Hồ Chí Minh)',
    gender: 'male',
    year: 1968,
    month: 3,
    day: 12,
    hour: 0,
    minute: 30,
    birthLocation: 'TP. Hồ Chí Minh',
  },
  {
    id: 'syn4-2002',
    label: 'Syn4 (2002-04-18 07:30 F Đà Nẵng)',
    gender: 'female',
    year: 2002,
    month: 4,
    day: 18,
    hour: 7,
    minute: 30,
    birthLocation: 'Đà Nẵng',
  },
  {
    id: 'syn5-unknown',
    label: 'Syn5 (1995-06-15 UNKNOWN hour, date_only)',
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

const EXACT_SYNTHETIC_CHARTS = SYNTHETIC_CHARTS.slice(0, 4);
const ALL_SILOS: readonly ReadingSiloId[] = ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'];

const DEFAULT_WIRE_BUDGET_BYTES = 245_000;
const DOCUMENT_WORD_CAP = 3985;
const HARD_WORD_CEILING = 4000;

const BRANCHES_VI = [
  'Tý',
  'Sửu',
  'Dần',
  'Mão',
  'Thìn',
  'Tỵ',
  'Ngọ',
  'Mùi',
  'Thân',
  'Dậu',
  'Tuất',
  'Hợi',
] as const;

const BRANCH_RE_PART = `(?:${BRANCHES_VI.join('|')})`;
const PALACE_RE_PART =
  '(?:Mệnh|Phụ Mẫu|Phúc Đức|Điền Trạch|Quan Lộc|Nô Bộc|Giao Hữu|Thiên Di|Tật Ách|Tài Bạch|Tử Tức|Phu Thê|Huynh Đệ)';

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
  { name: 'nested-parens-embedded', re: /\([^()]*\([^()]*\)[^()]*\)/ },
  { name: 'nested-parens-open', re: /\(\(/ },
  { name: 'adjacent-parens', re: /\)\s*\(/ },
];

function makeBirthInput(spec: SyntheticChartSpec, activeSilo: ReadingSiloId) {
  const hourCertaintyMode = spec.hourCertaintyMode ?? 'EXACT_TIME';
  return {
    id: `gen11-${activeSilo}-${spec.id}`,
    fullName: `Kiểm Thử Gen11 ${spec.id}`,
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
): Promise<{
  readonly bytes: number;
  readonly rawText: string;
  readonly json: Record<string, any>;
  readonly doc: ReadingDocumentV2;
}> {
  resetRateLimitStore();
  const mode = spec.hourCertaintyMode ?? 'EXACT_TIME';
  const payload = {
    name: `Kiểm Thử Gen11 ${spec.id}`,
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

function collectPalaceDetailsProse(doc: ReadingDocumentV2): string[] {
  const out: string[] = [];
  const push = (s: string | undefined | null) => {
    if (typeof s === 'string' && s.trim().length > 0) out.push(s);
  };
  for (const detail of Object.values(doc.palaceDetailsByBranch)) {
    push(detail.summaryVi);
    push(detail.vcdNoticeVi);
    push(detail.culturalScopeNoteVi);
    push(detail.abstentionVi);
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

function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .replace(/[“”"'()[\].,;:!?–—-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function resolveBranchIndexFromClause(
  clause: string,
  palacesByBranch: ReadonlyArray<{ readonly branchIndex: number; readonly branchVi: string; readonly palaceName: string }>,
): number | null {
  const branchMatch = clause.match(new RegExp(`(?<![\\p{L}\\p{N}])(${BRANCH_RE_PART})(?![\\p{L}\\p{N}])`, 'u'));
  if (branchMatch?.[1]) {
    const idx = BRANCHES_VI.indexOf(branchMatch[1] as (typeof BRANCHES_VI)[number]);
    if (idx >= 0) return idx;
  }
  const palaceMatch = clause.match(new RegExp(`(?<![\\p{L}\\p{N}])(${PALACE_RE_PART})(?![\\p{L}\\p{N}])`, 'iu'));
  if (palaceMatch?.[1]) {
    const found = palacesByBranch.find((p) => p.palaceName.toLowerCase() === palaceMatch[1]!.toLowerCase());
    if (found) return found.branchIndex;
  }
  return null;
}

function extractClosingClause(bullet: string): string {
  const trimmed = bullet.trim().replace(/[.!?]+$/, '');
  const markerMatch = trimmed.match(/^(?:.*)(?:\s+[—–-]\s+|\s+nhắc\s+|\s+để\s+)([^—–]+)$/);
  if (markerMatch?.[1]) return normalizeText(markerMatch[1]);
  let lastComma = -1;
  let depth = 0;
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i]!;
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) lastComma = i;
  }
  if (lastComma >= 0) return normalizeText(trimmed.slice(lastComma + 1));
  return normalizeText(trimmed);
}

describe('Gen-11 Multi-School Purity, Toàn Thư Classics & Editorial Prose (49.5+/50)', () => {
  const built = new Map<string, { readonly bundle: Record<string, any>; readonly doc: ReadingDocumentV2 }>();

  beforeAll(async () => {
    await ensureServerDataReady();
    for (const spec of SYNTHETIC_CHARTS) {
      for (const silo of ALL_SILOS) {
        built.set(`${spec.id}:${silo}`, buildChart(spec, silo));
      }
    }
  }, 60_000);

  afterEach(() => {
    resetRateLimitStore();
  });

  const getEntry = (chartId: string, silo: ReadingSiloId) => {
    const entry = built.get(`${chartId}:${silo}`);
    if (!entry) throw new Error(`Missing built entry ${chartId}:${silo}`);
    return entry;
  };

  const getDoc = (chartId: string, silo: ReadingSiloId): ReadingDocumentV2 => getEntry(chartId, silo).doc;

  // =========================================================================
  // MISSION A.1 — BẮC PHÁI PHI TINH PURITY & THỂ–DỤNG CH 6 TRACE
  // =========================================================================
  describe('Mission A.1 — Bắc Phái Phi Tinh Purity & Ch 6 Thể–Dụng Trace', () => {
    it('A1.1: ZERO tam hợp / Tam Phương Tứ Chính / mượn chiếu / hội chiếu về trục / Song Lộc tam hợp in bac-phai-phi-tinh Tử Vi prose (Hero, Ch 1–6, palaceDetailsByBranch)', () => {
      const bannedPatterns: ReadonlyArray<{ readonly name: string; readonly re: RegExp }> = [
        { name: 'tam-hop', re: /(?<![\p{L}\p{N}])tam\s+hợp(?![\p{L}\p{N}])/iu },
        { name: 'tam-phuong-tu-chinh', re: /Tam\s+Phương\s+Tứ\s+Chính/iu },
        { name: 'muon-chieu', re: /mượn\s+chiếu/iu },
        { name: 'hoi-chieu-ve-truc', re: /hội\s+chiếu\s+về\s+trục/iu },
        { name: 'song-loc-tam-hop', re: /Song\s+Lộc\s+tam\s+hợp/iu },
      ];

      const violations: string[] = [];
      for (const spec of SYNTHETIC_CHARTS) {
        const doc = getDoc(spec.id, 'bac-phai-phi-tinh');
        const tuviProse = collectTuViOnlyProse(doc);
        for (const block of tuviProse) {
          for (const pat of bannedPatterns) {
            const m = block.match(pat.re);
            if (m) {
              violations.push(`${spec.id} leaked ${pat.name}: "${m[0]}" in "${block.slice(0, 140)}"`);
            }
          }
        }
      }

      expect(violations, `A1.1 Bắc Phái Tử Vi prose leaks:\n${violations.join('\n')}`).toEqual([]);
    });

    it('A1.2: syn1-1995 bac-phai-phi-tinh Ch 1 attributes Hóa Khoa / Thái Âm explicitly to đối cung Thiên Di (ZERO "Hóa Khoa hội chiếu về trục")', () => {
      const ch1 = chapterById(getDoc('syn1-1995', 'bac-phai-phi-tinh'), 'ban-than');
      const ch1TuVi = collectChapterProse(ch1, { includeBazi: false }).join('\n');

      expect(ch1TuVi, 'A1.2 must NEVER emit "Hóa Khoa hội chiếu về trục"').not.toMatch(/Hóa Khoa\s+hội chiếu về trục/i);
      expect(ch1TuVi, 'A1.2 must explicitly name đối cung Thiên Di').toMatch(/đối cung\s+Thiên Di/i);
      expect(ch1TuVi, 'A1.2 must attribute Hóa Khoa to đối cung Thiên Di').toMatch(
        /(?:đối cung\s+Thiên Di[^.\n]*Hóa Khoa|Hóa Khoa[^.\n]*đối cung\s+Thiên Di)/i,
      );
      expect(ch1TuVi, 'A1.2 must trace Thái Âm on the đối cung Thiên Di / Mệnh Hóa Khoa axis').toMatch(
        /(?:đối cung\s+Thiên Di[^.\n]*Thái Âm|Thái Âm[^.\n]*đối cung\s+Thiên Di|Hóa Khoa[^.\n]*Thái Âm|Thái Âm[^.\n]*Hóa Khoa)/i,
      );
    });

    it('A1.3: syn1-1995 bac-phai-phi-tinh Ch 1 (Lục Nội 4/0) emits self-reliant Lục Nội guidance with ZERO giao thương / đối ngoại / hợp tác liên vùng', () => {
      const ch1 = chapterById(getDoc('syn1-1995', 'bac-phai-phi-tinh'), 'ban-than');
      const imp = ch1.practicalImplicationVi ?? '';
      const bullets = (ch1.guidanceBulletsVi ?? []).join('\n');
      const combined = `${imp}\n${bullets}`;

      expect(combined, `A1.3 Lục Nội 4/0 leaked external-trade phrasing:\n${combined}`).not.toMatch(
        /giao thương|đối ngoại|hợp tác liên vùng/i,
      );
      expect(imp, `A1.3 practicalImplicationVi must emit self-reliant Lục Nội guidance:\n${imp}`).toMatch(
        /Lục Nội[^.\n]*(?:tự chủ|tự thân|nội lực|bên trong)|(?:tự chủ|tự thân|nội lực|bên trong)[^.\n]*Lục Nội/i,
      );
      expect(bullets, `A1.3 guidanceBulletsVi must emit self-reliant Lục Nội guidance:\n${bullets}`).toMatch(
        /Lục Nội[^.\n]*(?:tự chủ|tự thân|nội lực|cầm lái|cốt lõi)|(?:tự chủ|tự thân|nội lực|quyền quyết định)[^.\n]*Lục Nội/i,
      );
    });

    it('A1.4: bac-phai-phi-tinh Ch 6 (theo-nam) across ALL exact synthetic charts traces Đại Vận stem Lộc/Kỵ + Lưu Niên 2026 Kỵ & opposite xung with ZERO medical words', () => {
      for (const spec of EXACT_SYNTHETIC_CHARTS) {
        const { bundle, doc } = getEntry(spec.id, 'bac-phai-phi-tinh');
        const ch6 = chapterById(doc, 'theo-nam');
        const ch6TuVi = collectChapterProse(ch6, { includeBazi: false }).join('\n');
        const ch6All = collectChapterProse(ch6, { includeBazi: true }).join('\n');

        // 0 medical words even when Liêm Trinh Hóa Kỵ hits Tật Ách (syn1-1995, syn4-2002)
        const medMatch = ch6All.match(MEDICAL_ORGAN_FORBIDDEN_RE);
        expect(medMatch, `A1.4 ${spec.id} Ch6 leaked medical term: "${medMatch?.[0]}"`).toBeNull();

        const activeSheet = bundle.activeSheet as {
          readonly palacesByBranch: ReadonlyArray<{
            readonly branchIndex: number;
            readonly branchVi: string;
            readonly palaceName: string;
          }>;
          readonly daiHanSihua?: {
            readonly stemVi?: string;
            readonly transforms?: ReadonlyArray<{
              readonly transform?: string;
              readonly starName?: string;
              readonly palaceName?: string;
            }>;
          };
          readonly luuNienSihua?: ReadonlyArray<{
            readonly transform?: string;
            readonly starName?: string;
            readonly branchIndex?: number;
            readonly palaceName?: string;
          }>;
        };

        const dhTransforms = activeSheet.daiHanSihua?.transforms ?? [];
        const dhLoc = dhTransforms.find((t) => t.transform === 'Hóa Lộc');
        const dhKy = dhTransforms.find((t) => t.transform === 'Hóa Kỵ');
        const lnKy = (activeSheet.luuNienSihua ?? []).find((t) => t.transform === 'Hóa Kỵ');

        expect(dhLoc, `A1.4 ${spec.id} missing Đại Vận Hóa Lộc`).toBeDefined();
        expect(dhKy, `A1.4 ${spec.id} missing Đại Vận Hóa Kỵ`).toBeDefined();
        expect(lnKy, `A1.4 ${spec.id} missing Lưu Niên Hóa Kỵ`).toBeDefined();

        expect(ch6TuVi, `A1.4 ${spec.id} Ch6 must mention Đại Vận`).toMatch(/Đại Vận/i);
        if (activeSheet.daiHanSihua?.stemVi) {
          expect(ch6TuVi, `A1.4 ${spec.id} Ch6 must trace Đại Vận stem ${activeSheet.daiHanSihua.stemVi}`).toContain(
            activeSheet.daiHanSihua.stemVi,
          );
        }
        expect(ch6TuVi, `A1.4 ${spec.id} Ch6 must trace ĐV Hóa Lộc star ${dhLoc!.starName}`).toContain(
          dhLoc!.starName!,
        );
        expect(ch6TuVi, `A1.4 ${spec.id} Ch6 must trace ĐV Hóa Kỵ star ${dhKy!.starName}`).toContain(dhKy!.starName!);
        if (dhKy!.palaceName) {
          expect(ch6TuVi, `A1.4 ${spec.id} Ch6 must name ĐV Hóa Kỵ palace ${dhKy!.palaceName}`).toContain(
            dhKy!.palaceName,
          );
        }

        // Lưu Niên 2026 Hóa Kỵ landing + opposite-palace xung
        expect(ch6TuVi, `A1.4 ${spec.id} Ch6 must anchor Lưu Niên 2026`).toMatch(/Lưu Niên[^.\n]*2026|2026[^.\n]*Lưu Niên/i);
        expect(ch6TuVi, `A1.4 ${spec.id} Ch6 must trace LN Hóa Kỵ (${lnKy!.starName})`).toContain(lnKy!.starName!);
        if (lnKy!.palaceName) {
          expect(ch6TuVi, `A1.4 ${spec.id} Ch6 must trace LN Hóa Kỵ landing (${lnKy!.palaceName})`).toContain(
            lnKy!.palaceName,
          );
        }
        if (typeof lnKy!.branchIndex === 'number') {
          const opp = activeSheet.palacesByBranch.find((p) => p.branchIndex === (lnKy!.branchIndex! + 6) % 12);
          if (opp) {
            expect(ch6TuVi, `A1.4 ${spec.id} Ch6 must trace opposite xung palace ${opp.palaceName}`).toMatch(
              new RegExp(`xung[^.\\n]*${opp.palaceName}|${opp.palaceName}[^.\\n]*xung`, 'i'),
            );
          }
        }
      }

      // Specific syn1-1995 assertions: Lộc–Kỵ giao chiến + xung Lai Nhân Cung Tài Bạch Dậu + Liêm Trinh Hóa Kỵ Tật Ách xung Phụ Mẫu
      const syn1Ch6 = collectChapterProse(chapterById(getDoc('syn1-1995', 'bac-phai-phi-tinh'), 'theo-nam'), {
        includeBazi: false,
      }).join('\n');
      expect(syn1Ch6, `A1.4 syn1-1995 missing Lộc–Kỵ giao chiến:\n${syn1Ch6}`).toMatch(/Lộc\s*[–-]\s*Kỵ\s+giao\s+chiến/i);
      expect(syn1Ch6, `A1.4 syn1-1995 missing xung Lai Nhân Cung Tài Bạch Dậu:\n${syn1Ch6}`).toMatch(
        /xung[^.\n]*Lai Nhân Cung[^.\n]*Tài Bạch[^.\n]*Dậu/i,
      );
      expect(syn1Ch6, `A1.4 syn1-1995 missing Liêm Trinh Hóa Kỵ Tật Ách xung Phụ Mẫu:\n${syn1Ch6}`).toMatch(
        /Liêm Trinh[^.\n]*Hóa Kỵ[^.\n]*Tật Ách[^.\n]*xung[^.\n]*Phụ Mẫu/i,
      );
    });
  });

  // =========================================================================
  // MISSION A.2 — TOÀN THƯ CLASSICS, TUẦN/TRIỆT SCOPING, KHOA–KỴ GEOMETRY & PARENS
  // =========================================================================
  describe('Mission A.2 — Toàn Thư Classics, Scoping, Geometry & Clean Parentheticals', () => {
    it('A2.1: syn1-1995 toan-thu Ch 2 (nghe) explicitly mentions Văn Xương seated in Quan Lộc', () => {
      const ch2 = chapterById(getDoc('syn1-1995', 'toan-thu'), 'nghe');
      const ch2TuVi = collectChapterProse(ch2, { includeBazi: false }).join('\n');
      expect(ch2TuVi, `A2.1 syn1-1995 toan-thu Ch 2 must mention Văn Xương in Quan Lộc:\n${ch2TuVi}`).toMatch(
        /(?:Văn Xương[^.\n]*(?:tọa|cư|đóng|an|tại|ở|Miếu)[^.\n]*Quan Lộc|Quan Lộc[^.\n]*Văn Xương)/i,
      );
    });

    it('A2.2: toan-thu cites authentic Toàn Thư phú/cách cục when triggered, with ZERO Tân Biên / Thái Thứ Lang in toan-thu or bac-phai-phi-tinh', () => {
      const classicFuRe = /Chư Tinh Vấn Đáp Luận|Thái Vi Phú|Cốt Tủy Phú/i;

      // syn1-1995 triggers Nhật Nguyệt đồng cung Sửu (Ch 1) and Văn Xương Quan Lộc (Ch 2)
      const syn1Ch1 = collectChapterProse(chapterById(getDoc('syn1-1995', 'toan-thu'), 'ban-than'), {
        includeBazi: false,
      }).join('\n');
      const syn1Ch2 = collectChapterProse(chapterById(getDoc('syn1-1995', 'toan-thu'), 'nghe'), {
        includeBazi: false,
      }).join('\n');
      expect(syn1Ch1, `A2.2 syn1-1995 toan-thu Ch 1 missing Toàn Thư phú citation:\n${syn1Ch1}`).toMatch(classicFuRe);
      expect(syn1Ch2, `A2.2 syn1-1995 toan-thu Ch 2 missing Toàn Thư phú citation:\n${syn1Ch2}`).toMatch(classicFuRe);

      // Every exact chart in toan-thu cites authentic Toàn Thư phú across its triggered chapters
      for (const spec of EXACT_SYNTHETIC_CHARTS) {
        const doc = getDoc(spec.id, 'toan-thu');
        const allChProse = doc.chapters.flatMap((c) => collectChapterProse(c, { includeBazi: false })).join('\n');
        expect(allChProse, `A2.2 ${spec.id} toan-thu should cite authentic Toàn Thư phú`).toMatch(classicFuRe);
      }

      // ZERO Tân Biên or Thái Thứ Lang anywhere in toan-thu or bac-phai-phi-tinh
      const bleedViolations: string[] = [];
      for (const spec of SYNTHETIC_CHARTS) {
        for (const silo of ['toan-thu', 'bac-phai-phi-tinh'] as const) {
          const prose = collectAllConsumerProse(getDoc(spec.id, silo)).join('\n');
          const m = prose.match(/Tân Biên|Thái Thứ Lang/i);
          if (m) bleedViolations.push(`${spec.id}[${silo}] leaked "${m[0]}"`);
        }
      }
      expect(bleedViolations, `A2.2 Nam Phái source bleed:\n${bleedViolations.join('\n')}`).toEqual([]);
    });

    it('A2.3: syn1-1995 toan-thu Hero / Ch 1 NEVER ambiguously attaches Tuần/Triệt to Điền Trạch (Thìn)', () => {
      const doc = getDoc('syn1-1995', 'toan-thu');
      const ch1 = chapterById(doc, 'ban-than');
      const blocks = [...collectHeroProse(doc), ...collectChapterProse(ch1, { includeBazi: false })];
      const sents = blocks.flatMap((b) => splitSentences(b));

      const ambiguousViolations: string[] = [];
      for (const sent of sents) {
        if (!/Điền Trạch/i.test(sent)) continue;
        if (
          /Điền Trạch(?:\s*\(\s*Thìn\s*\))?[^.;,\n]{0,30}(?:Tuần|Triệt)/i.test(sent) ||
          /cùng\s+Điền Trạch\s*\(\s*Thìn\s*\)[^.;\n]{0,30}(?:Tuần|Triệt)/i.test(sent) ||
          /Điền Trạch\s*\(\s*Thìn\s*\)[^.;\n]{0,45}(?:có lực tiết chế|gặp|án ngữ|chịu nhịp|vành đai|nhận lực)[^.;\n]{0,25}(?:Tuần|Triệt)/i.test(
            sent,
          ) ||
          /(?:Tuần|Triệt)[^.;\n]{0,30}Điền Trạch/i.test(sent)
        ) {
          ambiguousViolations.push(sent);
        }
      }

      expect(
        ambiguousViolations,
        `A2.3 syn1-1995 toan-thu ambiguously attaches Tuần/Triệt to Điền Trạch (Thìn):\n${ambiguousViolations.join('\n')}`,
      ).toEqual([]);
    });

    it('A2.4: toan-thu Ch 6 across ALL synthetic charts satisfies strict {0, 4, 6, 8} Khoa giải Kỵ geometry; syn1-1995 Văn Xương Hóa Khoa (Tỵ) NEVER directly mitigates Cự Môn Hóa Kỵ (Mão)', () => {
      // 1. Specific syn1-1995 check: Văn Xương Hóa Khoa (Tỵ) NEVER claims to directly mitigate Cự Môn Hóa Kỵ (Mão)
      const syn1Ch6 = chapterById(getDoc('syn1-1995', 'toan-thu'), 'theo-nam');
      const syn1Sents = collectChapterProse(syn1Ch6, { includeBazi: false }).flatMap(splitSentences);
      for (const sent of syn1Sents) {
        if (/(?:Văn Xương|Hóa Khoa)/i.test(sent) && /Cự Môn/i.test(sent)) {
          expect(
            sent,
            `A2.4 syn1-1995 Văn Xương Hóa Khoa (Tỵ) illegally claims to mitigate Cự Môn Hóa Kỵ (Mão): "${sent}"`,
          ).not.toMatch(/(?:Khoa giải Kỵ|mượn lực hòa giải|tiết chế|hòa giải|hóa giải|giảm nhẹ)[^.\n]*Cự Môn/i);
          expect(
            sent,
            `A2.4 syn1-1995 Cự Môn Hóa Kỵ illegally claims mitigation by Văn Xương Hóa Khoa: "${sent}"`,
          ).not.toMatch(/Cự Môn[^.\n]*(?:được|nhờ)[^.\n]*(?:Văn Xương|Hóa Khoa)[^.\n]*(?:giải|tiết chế|hòa giải)/i);
        }
      }

      // 2. General {0, 4, 6, 8} Tam Phương Tứ Chính geometry audit across all exact synthetic charts
      const validOffsets = new Set([0, 4, 6, 8]);
      const geometryViolations: string[] = [];

      for (const spec of EXACT_SYNTHETIC_CHARTS) {
        const { bundle, doc } = getEntry(spec.id, 'toan-thu');
        const palacesByBranch = (bundle.activeSheet?.palacesByBranch ?? []) as ReadonlyArray<{
          readonly branchIndex: number;
          readonly branchVi: string;
          readonly palaceName: string;
        }>;
        const ch6 = chapterById(doc, 'theo-nam');
        const sents = collectChapterProse(ch6, { includeBazi: false }).flatMap(splitSentences);

        for (const sent of sents) {
          const splitMatch = sent.match(
            /^(.*?(?:Hóa Khoa|Khoa)[^.\n]*?)\b(?:để\s+)?(?:giải Kỵ|tiết chế|hòa giải|hóa giải|mượn lực hòa giải)\b([^.\n]*?Hóa Kỵ[^.\n]*)$/i,
          );
          if (!splitMatch) continue;
          const khoaClause = splitMatch[1]!;
          const kyClause = splitMatch[2]!;
          const khoaBranch = resolveBranchIndexFromClause(khoaClause, palacesByBranch);
          const kyBranch = resolveBranchIndexFromClause(kyClause, palacesByBranch);
          if (khoaBranch !== null && kyBranch !== null) {
            const diff = (khoaBranch - kyBranch + 12) % 12;
            if (!validOffsets.has(diff)) {
              geometryViolations.push(
                `${spec.id}: Khoa branch ${BRANCHES_VI[khoaBranch]} vs Kỵ branch ${BRANCHES_VI[kyBranch]} (diff=${diff}) in "${sent}"`,
              );
            }
          }
        }
      }

      expect(
        geometryViolations,
        `A2.4 Khoa giải Kỵ geometry violations (must be {0,4,6,8}):\n${geometryViolations.join('\n')}`,
      ).toEqual([]);
    });

    it('A2.5: syn1-1995 toan-thu Ch 1 emits clean "mượn chiếu Thái Dương (Bất đắc địa) – Thái Âm (Miếu, Hóa Kỵ) · Triệt" with ZERO nested/adjacent parens', () => {
      const ch1 = chapterById(getDoc('syn1-1995', 'toan-thu'), 'ban-than');
      const ch1TuVi = collectChapterProse(ch1, { includeBazi: false }).join('\n');

      expect(ch1TuVi, `A2.5 missing expected clean VCD borrowed-star formatting:\n${ch1TuVi}`).toContain(
        'mượn chiếu Thái Dương (Bất đắc địa) – Thái Âm (Miếu, Hóa Kỵ) · Triệt',
      );
      expect(ch1TuVi, `A2.5 leaked raw "Thái Dương, Bất đắc địa,":\n${ch1TuVi}`).not.toContain(
        'Thái Dương, Bất đắc địa,',
      );
      expect(ch1TuVi).not.toMatch(/\([^()]*\([^()]*\)[^()]*\)/);
      expect(ch1TuVi).not.toMatch(/\(\(/);
      expect(ch1TuVi).not.toMatch(/\)\s*\(/);
    });
  });

  // =========================================================================
  // MISSION A.3 — CROSS-SCHOOL PROSE DIVERSIFICATION
  // =========================================================================
  describe('Mission A.3 — Cross-School Prose Diversification', () => {
    it('A3: ZERO verbatim shared ZWDS sentences (length > 40, excluding Bát Tự blocks) between toan-thu and bac-phai-phi-tinh across Ch 1–Ch 6 on syn1-1995, syn2-1990, syn3-1968', () => {
      const sharedViolations: string[] = [];

      for (const chartId of ['syn1-1995', 'syn2-1990', 'syn3-1968'] as const) {
        const ttDoc = getDoc(chartId, 'toan-thu');
        const bpDoc = getDoc(chartId, 'bac-phai-phi-tinh');

        for (const chId of READING_CHAPTER_IDS) {
          const ttSents = collectChapterProse(chapterById(ttDoc, chId), { includeBazi: false })
            .flatMap(splitSentences)
            .filter((s) => s.trim().length > 40);
          const bpSents = collectChapterProse(chapterById(bpDoc, chId), { includeBazi: false })
            .flatMap(splitSentences)
            .filter((s) => s.trim().length > 40);

          const ttNormSet = new Set(ttSents.map(normalizeText));
          for (const bpSent of bpSents) {
            const norm = normalizeText(bpSent);
            if (norm.length > 40 && ttNormSet.has(norm)) {
              sharedViolations.push(`${chartId}:${chId} verbatim shared sentence: "${bpSent}"`);
            }
          }
        }
      }

      expect(sharedViolations, `A3 cross-school verbatim shared ZWDS sentences:\n${sharedViolations.join('\n')}`).toEqual(
        [],
      );
    });
  });

  // =========================================================================
  // MISSION B.1 – B.4 — EDITORIAL POLISH, DEDUPLICATION & VCD+TUẦN SMOOTHING
  // =========================================================================
  describe('Mission B — Hero Bullet #3, Echoes, Slash Brightness & B4 Polish', () => {
    it('B1: Nam Phái Hero Bullet #3 closing clauses diversified across all 4 exact synthetic charts (ZERO shared old cliché, ZERO "để cần chia chặng ngắn")', () => {
      const closings: string[] = [];
      for (const spec of EXACT_SYNTHETIC_CHARTS) {
        for (const silo of ALL_SILOS) {
          const bullet3 = getDoc(spec.id, silo).hero.keyTakeawaysVi[2] ?? '';
          expect(bullet3, `B1 ${spec.id}[${silo}] Hero Bullet #3 leaked "để cần chia chặng ngắn"`).not.toMatch(
            /để\s+cần\s+chia\s+chặng\s+ngắn/i,
          );
          expect(bullet3, `B1 ${spec.id}[${silo}] Hero Bullet #3 leaked "để cần"`).not.toMatch(/\bđể\s+cần\b/i);
          expect(bullet3, `B1 ${spec.id}[${silo}] Hero Bullet #3 leaked old shared cliché`).not.toContain(
            'ưu tiên dồn lực đúng trục trọng tâm và giữ giới hạn an toàn cho các cam kết',
          );
        }
        const npBullet3 = getDoc(spec.id, 'nam-phai').hero.keyTakeawaysVi[2] ?? '';
        expect(npBullet3.length, `B1 ${spec.id} nam-phai Hero Bullet #3 missing`).toBeGreaterThan(25);
        closings.push(extractClosingClause(npBullet3));
      }

      expect(
        new Set(closings).size,
        `B1 Nam Phái Hero Bullet #3 closing clauses must be diversified across 4 charts (got ${new Set(closings).size}/4):\n${closings.join('\n')}`,
      ).toBeGreaterThanOrEqual(3);
    });

    it('B2: ZERO intra-sentence "tại <Palace> ... tại <Palace>" echoes and ZERO "tạo hiệu ứng ... tạo thế" echoes across ALL charts × ALL 3 schools', () => {
      const palaceEchoRe = new RegExp(`\\btại\\s+(${PALACE_RE_PART})\\b[^.\\n]*\\btại\\s+\\1(?![\\p{L}\\p{N}])`, 'iu');
      const taoTheEchoRe = /tạo\s+hiệu\s+ứng[^.\n]*tạo\s+thế/i;
      const violations: string[] = [];

      for (const spec of SYNTHETIC_CHARTS) {
        for (const silo of ALL_SILOS) {
          const sents = collectAllConsumerProse(getDoc(spec.id, silo)).flatMap(splitSentences);
          for (const sent of sents) {
            const pm = sent.match(palaceEchoRe);
            if (pm) violations.push(`${spec.id}[${silo}] palace echo "${pm[0]}" in "${sent}"`);
            const tm = sent.match(taoTheEchoRe);
            if (tm) violations.push(`${spec.id}[${silo}] tạo-thế echo "${tm[0]}" in "${sent}"`);
          }
        }
      }

      expect(violations, `B2 intra-sentence echoes:\n${violations.join('\n')}`).toEqual([]);
    });

    it('B3: ZERO single-star slash brightness (Miếu/Vượng, Hãm/Bình, Đắc/Bình, Vượng/Miếu, Bình/Hãm) in collectAllConsumerProse across ALL charts × ALL 3 schools', () => {
      const slashBrightnessRe = /(?:Miếu|Vượng|Đắc|Bình|Hãm)\s*\/\s*(?:Miếu|Vượng|Đắc|Bình|Hãm)/u;
      const violations: string[] = [];

      for (const spec of SYNTHETIC_CHARTS) {
        for (const silo of ALL_SILOS) {
          for (const block of collectAllConsumerProse(getDoc(spec.id, silo))) {
            const m = block.match(slashBrightnessRe);
            if (m) violations.push(`${spec.id}[${silo}] leaked slash brightness "${m[0]}" in "${block.slice(0, 140)}"`);
          }
        }
      }

      expect(violations, `B3 single-star slash brightness leaks:\n${violations.join('\n')}`).toEqual([]);
    });

    it('B4: syn1-1995 nam-phai Ch 3 (VCD + Tuần) never emits "lưu ý hao tán hoặc biến động"; ALL charts Ch 6 have ZERO abrupt endings', () => {
      const ch3 = chapterById(getDoc('syn1-1995', 'nam-phai'), 'tai-dien');
      const ch3Comp = ch3.baziBlock?.comparisonSummaryVi ?? '';
      expect(ch3Comp.length, 'B4 syn1-1995 Ch 3 comparisonSummaryVi must be present').toBeGreaterThan(20);
      expect(ch3Comp, `B4 syn1-1995 Ch 3 VCD+Tuần comparisonSummaryVi must be smoothed:\n${ch3Comp}`).not.toMatch(
        /lưu ý hao tán hoặc biến động/i,
      );

      const abruptEndings: string[] = [];
      for (const spec of EXACT_SYNTHETIC_CHARTS) {
        for (const silo of ALL_SILOS) {
          const ch6 = chapterById(getDoc(spec.id, silo), 'theo-nam');
          for (const block of collectChapterProse(ch6, { includeBazi: true })) {
            if (/kéo tâm điểm năm về\s+(?:dịch chuyển|sự phối hợp|quan hệ cộng sự|gia đạo|tích lũy)\./i.test(block)) {
              abruptEndings.push(`${spec.id}[${silo}] Ch6 abrupt ending in "${block}"`);
            }
          }
        }
      }

      expect(abruptEndings, `B4 Ch 6 abrupt highlight endings:\n${abruptEndings.join('\n')}`).toEqual([]);
    });
  });

  // =========================================================================
  // HARD INVARIANTS — WORD CAP, DATE_ONLY, WIRE BUDGET & ZERO PII
  // =========================================================================
  describe('Hard Invariants — Word Cap, syn5 date_only, <= 245,000 B Wire & Zero PII', () => {
    it('enforces chapter word sum <= 3985 (<= 4000), DQ3/DQ4 safety, and syn5-unknown date_only across ALL 3 schools', () => {
      const violations: string[] = [];

      for (const spec of SYNTHETIC_CHARTS) {
        for (const silo of ALL_SILOS) {
          const doc = getDoc(spec.id, silo);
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
            expect(totalWords, `${spec.id}[${silo}] totalWords=${totalWords} > ${HARD_WORD_CEILING}`).toBeLessThanOrEqual(
              HARD_WORD_CEILING,
            );

            const ch5 = chapterById(doc, 'tat-ach');
            expect(ch5.hasTuViRules, `${spec.id}[${silo}] Ch5 hasTuViRules`).toBe(false);
            expect(ch5.provenance.rules, `${spec.id}[${silo}] Ch5 provenance.rules`).toEqual([]);
            const ch5Text = collectChapterProse(ch5).join('\n');
            const med = ch5Text.match(MEDICAL_ORGAN_FORBIDDEN_RE);
            if (med) violations.push(`${spec.id}[${silo}] Ch5 medical term: "${med[0]}"`);
          }

          const allProse = collectAllConsumerProse(doc).join('\n');
          for (const pat of HARD_LEAK_PATTERNS) {
            const m = allProse.match(pat.re);
            if (m) violations.push(`${spec.id}[${silo}] leaked ${pat.name}: "${m[0]}"`);
          }
          const dupPalace = allProse.match(new RegExp(`(${PALACE_RE_PART})\\s*\\(\\s*\\1\\s*\\)`, 'i'));
          if (dupPalace) violations.push(`${spec.id}[${silo}] duplicate palace paren: "${dupPalace[0]}"`);
        }
      }

      expect(violations, `Hard invariant violations:\n${violations.join('\n')}`).toEqual([]);
    });

    it('keeps /api/chart/bundle wire JSON <= 245,000 B across ALL 5 synthetic charts × ALL 3 schools with ZERO PII keys', async () => {
      const failures: string[] = [];

      for (const spec of SYNTHETIC_CHARTS) {
        for (const silo of ALL_SILOS) {
          const { bytes, doc } = await fetchWireBundle(spec, silo);
          expect(findForbiddenPiiKeys(doc), `${silo}:${spec.id} PII`).toEqual([]);
          if (bytes > DEFAULT_WIRE_BUDGET_BYTES) {
            failures.push(`${silo}:${spec.id} = ${bytes} B > ${DEFAULT_WIRE_BUDGET_BYTES} B`);
          }
        }
      }

      expect(failures, `Wire payload budget (> ${DEFAULT_WIRE_BUDGET_BYTES} B):\n${failures.join('\n')}`).toEqual([]);
    }, 60_000);
  });
});
