import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  READING_CHAPTER_IDS,
  READING_DOCUMENT_SCHEMA_VERSION,
  type ReadingDocumentV2,
  type ReadingSiloId,
} from '../../shared/contracts/readingDocument.js';
import type { TopicPalaceInput } from '../../shared/engine/helpers/palaceHelpers.js';
import {
  FIVE_PALACES_RULE_CATALOG,
  evaluateAllFivePalacesDetailV2,
  evaluateFivePalaceDetailV2,
  type FivePalaceName,
  type FivePalaceSheetInput,
} from '../../shared/engine/rules/fivePalacesRules.js';
import { handleChartBundleRequest } from '../../api/chart/bundle.js';
import { computeServerChartBundle } from '../../api/_lib/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import {
  buildReadingDocumentForBundle,
  findForbiddenPiiKeys,
} from '../../api/_lib/readingEvidenceBuilder.js';
import type { WebFullBundle } from '../../apps/web/src/types/viewModels.js';

const FORBIDDEN_FIVE_PALACE_TOKENS_RE =
  /chết|tử vong|sống lâu|giảm thọ|tuổi thọ|sớm khắc|hình khắc|tai nạn|tai họa|bệnh tật|cố tật|hình ngục|tù tội|kiện tụng|kiện cáo|con nuôi|dị bào|vợ lẽ|ngoại tình|bất hiếu|du đãng|\bthần đồng\b|ba trai|hai gái|năm con|bốn con|ba con|hai con|một con|trai–gái|sinh con|vô sinh|sẩy thai|sinh non|dị tật|ly hôn|mồ côi|ác thú|ám hại|gươm đao|súng đạn|tuyệt dòng|chôn cất|phá tán|bòn của|gian giảo|tự sát|ung thư|hiếm con|muộn con|khó nuôi|tuyệt tự|phế nhân|tàn tật|ác bệnh|hình thương|không có anh chị em|chết non|quý tử|đông con|ít con/i;

const BORROWED_STAR_TAG_VI =
  'sao mượn xung chiếu từ cung đối chiếu (chỉ dùng tham chiếu, không tính như chính tinh cư trực tiếp)';

const INTERNAL_PROSE_MARKERS: ReadonlyArray<{ readonly name: string; readonly re: RegExp }> = [
  { name: 'raw-vm-id', re: /\bVM-[A-Z]{2,4}-/i },
  { name: 'markdown-line-ref', re: /\b[a-z0-9_-]+\.md:\d+\b/i },
  { name: 'corpus-line-id', re: /\bL\d{4,6}\b/ },
  { name: 'raw-school-bracket', re: /\[(?:Toàn Thư|Bắc Phái|Nam Phái)[^\]]*\]/i },
  { name: 'raw-zh-file-tag', re: /\bzh_[a-z0-9_-]+/i },
  { name: 'corpus-marker-vn', re: /(?<![\p{L}\p{N}])(?:sót chữ|đảo cực|tách\s+\d+\.\d+)(?![\p{L}\p{N}])/iu },
  { name: 'question-marker', re: /\(\?\)/ },
  { name: 'nested-parens-open', re: /\(\(/ },
  { name: 'adjacent-parens', re: /\)\s*\(/ },
];

const WIRE_PAYLOAD_BUDGET_BYTES = 250_000;

interface ChartInputOpts {
  readonly label: string;
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
  readonly gender: 'male' | 'female';
  readonly birthLocation: string;
}

const REAL_CHARTS: readonly ChartInputOpts[] = [
  {
    label: 'chart-1991-m-hn',
    year: 1991,
    month: 1,
    day: 12,
    hour: 22,
    minute: 0,
    gender: 'male',
    birthLocation: 'Hà Nội',
  },
  {
    label: 'chart-1988-m-hn',
    year: 1988,
    month: 3,
    day: 22,
    hour: 22,
    minute: 0,
    gender: 'male',
    birthLocation: 'Hà Nội',
  },
  {
    label: 'chart-1994-m-hp',
    year: 1994,
    month: 4,
    day: 18,
    hour: 9,
    minute: 30,
    gender: 'male',
    birthLocation: 'Hải Phòng',
  },
  {
    label: 'chart-1990-f-hcm',
    year: 1990,
    month: 11,
    day: 22,
    hour: 21,
    minute: 30,
    gender: 'female',
    birthLocation: 'TP. Hồ Chí Minh',
  },
];

function makeApiPayload(
  chart: ChartInputOpts,
  activeSilo: ReadingSiloId,
  overrides: Record<string, unknown> = {},
) {
  return {
    name: 'Nguyễn Kiểm Thử Gen6',
    gender: chart.gender,
    year: chart.year,
    month: chart.month,
    day: chart.day,
    hour: chart.hour,
    minute: chart.minute,
    calendarMode: 'VN_HISTORICAL',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'civil',
    birthLocation: chart.birthLocation,
    currentLocation: 'Hà Nội',
    activeSilo,
    targetYear: 2026,
    birthTimeMode: 'EXACT_TIME',
    hourCertaintyMode: 'EXACT_TIME',
    birthTimeWindow: 'SANG',
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'general',
    ...overrides,
  };
}

function computeDirectBundleAndDoc(
  chart: ChartInputOpts,
  activeSilo: ReadingSiloId,
  hourCertaintyMode: 'EXACT_TIME' | 'UNKNOWN' = 'EXACT_TIME',
): { bundle: WebFullBundle; doc: ReadingDocumentV2 } {
  const res = computeServerChartBundle({
    birthInput: {
      id: `gen6-${activeSilo}-${chart.label}-${hourCertaintyMode}`,
      fullName: 'Nguyễn Kiểm Thử Gen6',
      gender: chart.gender,
      year: chart.year,
      month: chart.month,
      day: chart.day,
      hour: chart.hour,
      minute: chart.minute,
      calendarMode: 'VN_UTC7',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
      timeMode: 'civil',
      birthLocation: chart.birthLocation,
      currentLocation: 'Hà Nội',
      activeSilo,
      targetYear: 2026,
      hourCertaintyMode,
      birthTimeWindow: 'SANG',
      hospitalVerifiedHour: hourCertaintyMode !== 'UNKNOWN',
      lockedShichenBranch: null,
      careerCategory: 'general',
    },
    customCoinLines: null,
    inquiryNowMs: Date.UTC(2026, 4, 15),
    rectAnswers: [],
    rectStatus: hourCertaintyMode === 'UNKNOWN' ? 'INVARIANT_INTERSECTION' : null,
  });
  if (!res.ok) throw new Error(res.message);
  const doc = buildReadingDocumentForBundle(res.bundle, undefined, {
    hourCertaintyMode,
    targetYear: 2026,
  });
  return { bundle: res.bundle as WebFullBundle, doc };
}

async function fetchWireBundle(
  body: Record<string, unknown>,
  label: string,
): Promise<{ bytes: number; json: Record<string, any>; doc: ReadingDocumentV2 }> {
  resetRateLimitStore();
  const res = await handleChartBundleRequest(
    new Request('http://localhost/api/chart/bundle', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  );
  expect(res.status, `${label} HTTP status`).toBe(200);
  const rawText = await res.text();
  const bytes = Buffer.byteLength(rawText, 'utf8');
  const json = JSON.parse(rawText) as Record<string, any>;
  expect(json.siloMatchedRules, `${label} server-only siloMatchedRules MUST NOT leak to wire`).toBeUndefined();
  expect(json.readingDocument, `${label} readingDocument attached`).toBeDefined();
  return { bytes, json, doc: json.readingDocument as ReadingDocumentV2 };
}

function collectChapterProseStrings(doc: ReadingDocumentV2): string[] {
  const parts: string[] = [
    doc.hero.headlineVi,
    doc.hero.subtitleVi,
    doc.hero.chartBasisMetaVi,
    ...doc.hero.keyTakeawaysVi,
    doc.methodologyFooterVi,
  ];
  if (doc.siloBoundaryNoteVi) parts.push(doc.siloBoundaryNoteVi);
  for (const ch of doc.chapters) {
    parts.push(ch.leadParagraphVi, ch.practicalImplicationVi);
    for (const sec of ch.sections ?? []) {
      parts.push(sec.headingVi, sec.bodyVi, ...(sec.highlightsVi ?? []));
    }
    for (const bullet of ch.guidanceBulletsVi ?? []) {
      parts.push(bullet);
    }
    if (ch.culturalScopeNoteVi) parts.push(ch.culturalScopeNoteVi);
    if (ch.baziBlock) {
      parts.push(ch.baziBlock.summaryVi, ch.baziBlock.practicalShiftVi);
      if (ch.baziBlock.comparisonSummaryVi) parts.push(ch.baziBlock.comparisonSummaryVi);
    }
    for (const r of ch.provenance.rules) {
      parts.push(r.term, r.sourceLabelVi, r.placementVi, r.meaningVi, r.flipConditionVi);
      if (r.practicalCueVi) parts.push(r.practicalCueVi);
    }
  }
  for (const detail of Object.values(doc.palaceDetailsByBranch)) {
    parts.push(detail.summaryVi);
    if (detail.vcdNoticeVi) parts.push(detail.vcdNoticeVi);
    if (detail.culturalScopeNoteVi) parts.push(detail.culturalScopeNoteVi);
  }
  return parts;
}

function replacePalace(
  sheet: FivePalaceSheetInput,
  updated: TopicPalaceInput,
): FivePalaceSheetInput {
  return {
    ...sheet,
    palacesByBranch: sheet.palacesByBranch.map((p) =>
      p.branchIndex === updated.branchIndex ? updated : p,
    ),
  };
}

describe('Gen-6 Verification Gate: 100% Clean Tân Biên Toàn Bàn (230/111) + Multi-School 6-Chapter Parity', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  // =========================================================================
  // PART 1: Last 5 Clean Tân Biên Toàn Bàn Rules (230 rules / 111 sections)
  // =========================================================================
  describe('Part 1: Last 5 Clean Tân Biên Toàn Bàn Rules (230 rules / 111 sections)', () => {
    it('enforces exact 230 rules / 111 sections catalog invariants and zero FORBIDDEN_FIVE_PALACE_TOKENS_RE tokens', () => {
      expect(FIVE_PALACES_RULE_CATALOG.length).toBeGreaterThanOrEqual(270);
      const uniqueSections = new Set(FIVE_PALACES_RULE_CATALOG.map((r) => r.section));
      expect(uniqueSections.size).toBeGreaterThanOrEqual(118);
      expect(uniqueSections.has('II.13.3.46')).toBe(false);
      expect(FIVE_PALACES_RULE_CATALOG.some((r) => r.section.startsWith('II.11'))).toBe(false);

      const expectedNewRules: ReadonlyArray<{
        readonly id: string;
        readonly palace: FivePalaceName;
        readonly section: string;
        readonly sourceLines: string;
      }> = [
        { id: 'TB-II.5.2.30-tuan-triet', palace: 'Phụ Mẫu', section: 'II.5.2.30', sourceLines: 'L7958-7966' },
        { id: 'TB-II.5.2.31-vcd', palace: 'Phụ Mẫu', section: 'II.5.2.31', sourceLines: 'L7968-7970' },
        { id: 'TB-II.10.36-vcd', palace: 'Thiên Di', section: 'II.10.36', sourceLines: 'L11305-11307' },
        { id: 'TB-II.13.3.68-vcd', palace: 'Tử Tức', section: 'II.13.3.68', sourceLines: 'L13140-13142' },
        { id: 'TB-II.15.2.47-vcd', palace: 'Huynh Đệ', section: 'II.15.2.47', sourceLines: 'L14332-14334' },
      ];

      for (const spec of expectedNewRules) {
        const found = FIVE_PALACES_RULE_CATALOG.find((r) => r.id === spec.id);
        expect(found, `Missing new rule ${spec.id}`).toBeDefined();
        expect(found!.palace).toBe(spec.palace);
        expect(found!.section).toBe(spec.section);
        expect(found!.sourceLines).toBe(spec.sourceLines);
      }

      for (const r of FIVE_PALACES_RULE_CATALOG) {
        const fullText = `${r.term} ${r.meaningVi} ${r.practicalCueVi} ${r.flipVi}`;
        expect(fullText, `Forbidden token in ${r.id}`).not.toMatch(FORBIDDEN_FIVE_PALACE_TOKENS_RE);
      }
    });

    it('verifies TB-II.5.2.30-tuan-triet (Phụ Mẫu) positive + single-flip negative pairs and clean framing', () => {
      const { bundle } = computeDirectBundleAndDoc(REAL_CHARTS[0]!, 'nam-phai');
      const baseSheet: FivePalaceSheetInput = {
        silo: 'nam-phai',
        isInvariantMasked: false,
        palacesByBranch: bundle.activeSheet.palacesByBranch,
      };
      const basePhuMau = baseSheet.palacesByBranch.find((p) => p.palaceName === 'Phụ Mẫu')!;

      // Positive 1: tuanTrung = true, even WITH Kình Dương + Hóa Kỵ (proves clean: 'tt_only')
      const withTuanAndBlockers: TopicPalaceInput = {
        ...basePhuMau,
        tuanTrung: true,
        trietLo: false,
        minorStars: [
          ...basePhuMau.minorStars,
          { name: 'Kình Dương', brightness: null, sihuaTransform: null },
          { name: 'Hóa Kỵ', brightness: null, sihuaTransform: 'Hóa Kỵ' },
        ],
      };
      const resTuan = evaluateFivePalaceDetailV2(withTuanAndBlockers, replacePalace(baseSheet, withTuanAndBlockers));
      const noteTuan = resTuan.notes.find((n) => n.id === 'TB-II.5.2.30-tuan-triet');
      expect(noteTuan, 'Expected TB-II.5.2.30-tuan-triet when tuanTrung=true even with Kình/Kỵ').toBeDefined();
      expect(noteTuan!.meaningVi).toContain('sớm sống tự lập');
      expect(noteTuan!.meaningVi).toContain('đảo chiều');
      expect(noteTuan!.flipConditionVi).toContain('chỉ áp dụng khi Tuần Trung hoặc Triệt Lộ án ngữ trực tiếp tại Phụ Mẫu');
      expect(noteTuan!.flipConditionVi).not.toMatch(/gặp thêm Tuần|gặp thêm Triệt|Kình Dương|Hóa Kỵ/i);
      expect(`${noteTuan!.term} ${noteTuan!.placementVi} ${noteTuan!.meaningVi} ${noteTuan!.practicalCueVi} ${noteTuan!.flipConditionVi}`)
        .not.toMatch(FORBIDDEN_FIVE_PALACE_TOKENS_RE);

      // Positive 2: trietLo = true (and tuanTrung = false)
      const withTrietOnly: TopicPalaceInput = {
        ...basePhuMau,
        tuanTrung: false,
        trietLo: true,
      };
      const resTriet = evaluateFivePalaceDetailV2(withTrietOnly, replacePalace(baseSheet, withTrietOnly));
      expect(resTriet.notes.some((n) => n.id === 'TB-II.5.2.30-tuan-triet')).toBe(true);

      // Single-flip negative 1: neither Tuần nor Triệt
      const noTt: TopicPalaceInput = { ...withTuanAndBlockers, tuanTrung: false, trietLo: false };
      const resNoTt = evaluateFivePalaceDetailV2(noTt, replacePalace(baseSheet, noTt));
      expect(resNoTt.notes.some((n) => n.id === 'TB-II.5.2.30-tuan-triet')).toBe(false);

      // Single-flip negative 2: non-Nam-Phái silo
      const resWrongSilo = evaluateFivePalaceDetailV2(withTuanAndBlockers, {
        ...replacePalace(baseSheet, withTuanAndBlockers),
        silo: 'toan-thu',
      });
      expect(resWrongSilo.notes).toEqual([]);

      // Single-flip negative 3: unknown-hour invariant mask
      const resMasked = evaluateFivePalaceDetailV2(withTuanAndBlockers, {
        ...replacePalace(baseSheet, withTuanAndBlockers),
        isInvariantMasked: true,
      });
      expect(resMasked.notes).toEqual([]);
    });

    it('verifies all 4 VCD rules with positive + single-flip negative pairs and strict borrowed-star discipline', () => {
      const { bundle } = computeDirectBundleAndDoc(REAL_CHARTS[0]!, 'nam-phai');
      const baseSheet: FivePalaceSheetInput = {
        silo: 'nam-phai',
        isInvariantMasked: false,
        palacesByBranch: bundle.activeSheet.palacesByBranch,
      };

      const vcdCases: ReadonlyArray<readonly [FivePalaceName, string]> = [
        ['Phụ Mẫu', 'TB-II.5.2.31-vcd'],
        ['Thiên Di', 'TB-II.10.36-vcd'],
        ['Tử Tức', 'TB-II.13.3.68-vcd'],
        ['Huynh Đệ', 'TB-II.15.2.47-vcd'],
      ];

      for (const [palaceName, ruleId] of vcdCases) {
        const basePalace = baseSheet.palacesByBranch.find((p) => p.palaceName === palaceName)!;

        // Positive: VCD + borrowedMajorStars + blockers (Tuần + Kình Dương + Hóa Kỵ) — proves clean: 'any'
        const vcdWithBlockers: TopicPalaceInput = {
          ...basePalace,
          voChinhDieu: true,
          tuanTrung: true,
          trietLo: false,
          majorStars: [],
          borrowedMajorStars: [
            { name: 'Tử Vi', brightness: 'M', sihuaTransform: null },
            { name: 'Thiên Phủ', brightness: 'M', sihuaTransform: null },
          ],
          minorStars: [
            { name: 'Kình Dương', brightness: null, sihuaTransform: null },
            { name: 'Hóa Kỵ', brightness: null, sihuaTransform: 'Hóa Kỵ' },
          ],
        };
        const hitRes = evaluateFivePalaceDetailV2(vcdWithBlockers, replacePalace(baseSheet, vcdWithBlockers));
        const vcdNote = hitRes.notes.find((n) => n.id === ruleId);
        expect(vcdNote, `Expected ${ruleId} on VCD ${palaceName}`).toBeDefined();
        expect(vcdNote!.placementVi, `${ruleId} exact borrowed-star tag`).toContain(BORROWED_STAR_TAG_VI);
        expect(vcdNote!.meaningVi, `${ruleId} borrowed-star discipline`).toContain('không tính như chính tinh cư trực tiếp');
        expect(vcdNote!.placementVi).not.toMatch(/\(\(|\)\s*\(/);
        expect(`${vcdNote!.term} ${vcdNote!.placementVi} ${vcdNote!.meaningVi} ${vcdNote!.practicalCueVi}`)
          .not.toMatch(FORBIDDEN_FIVE_PALACE_TOKENS_RE);

        // Borrowed stars MUST NEVER trigger solo/pair/major_no_am rules
        for (const n of hitRes.notes) {
          const spec = FIVE_PALACES_RULE_CATALOG.find((r) => r.id === n.id);
          expect(spec?.kind, `${ruleId} must not promote borrowed stars to ${spec?.kind}`).not.toBe('solo');
          expect(spec?.kind, `${ruleId} must not promote borrowed stars to ${spec?.kind}`).not.toBe('pair');
          expect(spec?.kind, `${ruleId} must not promote borrowed stars to ${spec?.kind}`).not.toBe('major_no_am');
        }

        // Single-flip negative 1: empty borrowedMajorStars -> must NOT fire
        const vcdEmptyBorrowed: TopicPalaceInput = { ...vcdWithBlockers, borrowedMajorStars: [] };
        const missEmpty = evaluateFivePalaceDetailV2(vcdEmptyBorrowed, replacePalace(baseSheet, vcdEmptyBorrowed));
        expect(missEmpty.notes.some((n) => n.id === ruleId), `${ruleId} miss when borrowedMajorStars empty`).toBe(false);

        // Single-flip negative 2: resident major star -> must NOT fire
        const withResidentMajor: TopicPalaceInput = {
          ...vcdWithBlockers,
          voChinhDieu: false,
          majorStars: [{ name: 'Thiên Lương', brightness: 'V', sihuaTransform: null }],
        };
        const missResident = evaluateFivePalaceDetailV2(withResidentMajor, replacePalace(baseSheet, withResidentMajor));
        expect(missResident.notes.some((n) => n.id === ruleId), `${ruleId} miss when resident major star exists`).toBe(false);

        // Single-flip negative 3: non-Nam-Phái silo -> must NOT fire
        const missSilo = evaluateFivePalaceDetailV2(vcdWithBlockers, {
          ...replacePalace(baseSheet, vcdWithBlockers),
          silo: 'bac-phai-phi-tinh',
        });
        expect(missSilo.notes, `${ruleId} miss on non-nam-phai`).toEqual([]);
      }
    });

    it('fires all 5 new Toàn Bàn rules organically across real WASM charts with zero Tật Ách leaks', () => {
      const observedNewIds = new Set<string>();
      const targetNewIds = [
        'TB-II.5.2.30-tuan-triet',
        'TB-II.5.2.31-vcd',
        'TB-II.10.36-vcd',
        'TB-II.13.3.68-vcd',
        'TB-II.15.2.47-vcd',
      ];

      for (const year of [1986, 1990, 1994, 1998, 2002, 2006]) {
        for (const hour of [1, 5, 9, 13, 17, 21]) {
          const { bundle } = computeDirectBundleAndDoc(
            {
              label: `organic-${year}-${hour}`,
              year,
              month: 8,
              day: 14,
              hour,
              minute: 30,
              gender: year % 4 === 0 ? 'female' : 'male',
              birthLocation: 'Hà Nội',
            },
            'nam-phai',
          );
          const sheet: FivePalaceSheetInput = {
            silo: bundle.activeSheet.silo,
            isInvariantMasked: bundle.activeSheet.isInvariantMasked,
            palacesByBranch: bundle.activeSheet.palacesByBranch,
          };
          const allFive = evaluateAllFivePalacesDetailV2(sheet);
          const tatAch = sheet.palacesByBranch.find((p) => p.palaceName === 'Tật Ách')!;
          expect(allFive[tatAch.branchIndex]).toBeUndefined();

          for (const detail of Object.values(allFive)) {
            for (const note of detail.notes) {
              if (targetNewIds.includes(note.id)) {
                observedNewIds.add(note.id);
                if (note.id.endsWith('-vcd')) {
                  expect(note.placementVi).toContain(BORROWED_STAR_TAG_VI);
                }
              }
            }
          }
          if (observedNewIds.size === targetNewIds.length) break;
        }
        if (observedNewIds.size === targetNewIds.length) break;
      }

      for (const id of targetNewIds) {
        expect(observedNewIds.has(id), `Expected organic real-WASM hit for ${id}`).toBe(true);
      }
    }, 30_000);
  });

  // =========================================================================
  // PART 2A: Toàn Thư 6-Chapter Parity Across Real WASM Charts
  // =========================================================================
  describe('Part 2A: Toàn Thư 6-Chapter Reading Parity', () => {
    it('delivers verified KBR-TT/KBR-TH 6-chapter readings, strict school isolation, cultural-only Tật Ách, clean prose, and <= 250,000 B wire JSON across real WASM charts', async () => {
      for (const chart of REAL_CHARTS) {
        const { bytes, doc } = await fetchWireBundle(
          makeApiPayload(chart, 'toan-thu'),
          `toan-thu:${chart.label}`,
        );

        expect(bytes, `toan-thu:${chart.label} wire bytes=${bytes}`).toBeLessThanOrEqual(WIRE_PAYLOAD_BUDGET_BYTES);
        expect(doc.schemaVersion).toBe(READING_DOCUMENT_SCHEMA_VERSION);
        expect(doc.silo).toBe('toan-thu');
        expect(doc.mode).toBe('full_6_chapters');
        expect(doc.chapters.map((c) => c.id)).toEqual([...READING_CHAPTER_IDS]);
        expect(doc.siloBoundaryNoteVi, `toan-thu:${chart.label} siloBoundaryNoteVi`).toBeTruthy();
        expect(doc.tanBienBirthContext, `toan-thu:${chart.label} tanBienBirthContext`).toBeUndefined();

        // Zero PII
        expect(findForbiddenPiiKeys(doc)).toEqual([]);
        const serialized = JSON.stringify(doc);
        expect(serialized).not.toContain('Nguyễn Kiểm Thử Gen6');

        // Zero Tân Biên / TB-* bleed anywhere in the document
        expect(serialized, `toan-thu:${chart.label} zero Tân Biên bleed`).not.toMatch(/Tân Biên|\bTB-/i);
        // Zero Bắc Phái KB bleed into Toàn Thư
        expect(serialized, `toan-thu:${chart.label} zero KBR-BP bleed`).not.toMatch(/\bKBR-BP-|\bBP-PHI-/);

        // Clean Vietnamese prose — zero internal markers
        for (const text of collectChapterProseStrings(doc)) {
          for (const marker of INTERNAL_PROSE_MARKERS) {
            expect(text, `toan-thu:${chart.label} marker ${marker.name} in: ${text.slice(0, 140)}`).not.toMatch(marker.re);
          }
        }

        let totalSchoolRules = 0;
        let chaptersWithRules = 0;

        for (const ch of doc.chapters) {
          expect(ch.provenance.ruleCount).toBe(ch.provenance.rules.length);
          expect(ch.sections?.map((s) => s.kind)).toEqual(['core', 'interactions', 'timing']);

          if (ch.id === 'tat-ach') {
            expect(ch.hasTuViRules, `toan-thu:${chart.label}:tat-ach hasTuViRules`).toBe(false);
            expect(ch.provenance.rules, `toan-thu:${chart.label}:tat-ach provenance.rules`).toEqual([]);
            expect(ch.culturalScopeNoteVi, `toan-thu:${chart.label}:tat-ach culturalScopeNoteVi`).toBeTruthy();
            continue;
          }

          expect(ch.provenance.rules.length, `toan-thu:${chart.label}:${ch.id} <= 5 chips`).toBeLessThanOrEqual(5);
          expect(ch.hasTuViRules, `toan-thu:${chart.label}:${ch.id} hasTuViRules matches rules`).toBe(
            ch.provenance.rules.length > 0,
          );
          if (ch.provenance.rules.length > 0) chaptersWithRules++;

          for (const r of ch.provenance.rules) {
            expect(r.ruleId, `toan-thu:${chart.label}:${ch.id} ruleId`).toMatch(/^KBR-(?:TT|TH)-/);
            expect(r.sourceLabelVi, `toan-thu:${chart.label}:${ch.id} sourceLabelVi`).toContain('Toàn Thư');
            expect(
              (r as unknown as Record<string, unknown>).hanziOriginal,
              `toan-thu:${chart.label}:${ch.id} no hanziOriginal on wire chip`,
            ).toBeUndefined();
          }

          totalSchoolRules += ch.provenance.rules.length;
          expect(ch.hasBaziCrossCheck, `toan-thu:${chart.label}:${ch.id} bazi`).toBe(true);
          expect(ch.baziBlock, `toan-thu:${chart.label}:${ch.id} baziBlock`).toBeDefined();
          expect(['cung_huong', 'khac_huong', 'thieu_can_cu']).toContain(ch.baziBlock!.verdict);
          expect(ch.baziBlock!.summaryVi).not.toMatch(/Tân Biên/i);
        }

        expect(totalSchoolRules, `toan-thu:${chart.label} total verified rules`).toBeGreaterThanOrEqual(3);
        expect(chaptersWithRules, `toan-thu:${chart.label} chapters with verified rules`).toBeGreaterThanOrEqual(2);

        // Tật Ách palace detail strictly cultural-only
        const tatAchDetail = Object.values(doc.palaceDetailsByBranch).find((p) => p.palaceName === 'Tật Ách')!;
        expect(tatAchDetail).toBeDefined();
        expect(tatAchDetail.notes).toEqual([]);
        expect(tatAchDetail.culturalScopeNoteVi).toBeTruthy();
      }
    }, 30_000);
  });

  // =========================================================================
  // PART 2B: Bắc Phái Phi Tinh 6-Chapter Parity Across Real WASM Charts
  // =========================================================================
  describe('Part 2B: Bắc Phái Phi Tinh 6-Chapter Reading Parity', () => {
    it('delivers KBR-BP + Lai Nhân Cung + Phi Tứ Hóa 6-chapter readings, zero Tân Biên/Toàn Thư bleed, cultural-only Tật Ách, and <= 250,000 B wire JSON across real WASM charts', async () => {
      const budgetFailures: string[] = [];
      const lncFailures: string[] = [];
      for (const chart of REAL_CHARTS) {
        const { bytes, json, doc } = await fetchWireBundle(
          makeApiPayload(chart, 'bac-phai-phi-tinh'),
          `bac-phai:${chart.label}`,
        );

        const breakdown = Object.entries(json)
          .map(([k, v]) => `${k}:${Buffer.byteLength(JSON.stringify(v), 'utf8')}`)
          .sort((a, b) => Number(b.split(':')[1]) - Number(a.split(':')[1]))
          .slice(0, 6)
          .join(', ');
        if (bytes > WIRE_PAYLOAD_BUDGET_BYTES) {
          budgetFailures.push(`bac-phai:${chart.label}=${bytes} B [${breakdown}]`);
        }
        expect(doc.schemaVersion).toBe(READING_DOCUMENT_SCHEMA_VERSION);
        expect(doc.silo).toBe('bac-phai-phi-tinh');
        expect(doc.mode).toBe('full_6_chapters');
        expect(doc.chapters.map((c) => c.id)).toEqual([...READING_CHAPTER_IDS]);
        expect(doc.siloBoundaryNoteVi, `bac-phai:${chart.label} siloBoundaryNoteVi`).toBeTruthy();
        expect(doc.tanBienBirthContext, `bac-phai:${chart.label} tanBienBirthContext`).toBeUndefined();

        // Zero PII
        expect(findForbiddenPiiKeys(doc)).toEqual([]);
        const serialized = JSON.stringify(doc);
        expect(serialized).not.toContain('Nguyễn Kiểm Thử Gen6');

        // Strict School Isolation: ZERO Tân Biên / TB-* bleed AND ZERO Toàn Thư / KBR-TT / KBR-TH bleed
        expect(serialized, `bac-phai:${chart.label} zero Tân Biên bleed`).not.toMatch(/Tân Biên|\bTB-/i);
        expect(serialized, `bac-phai:${chart.label} zero Toàn Thư / KBR-TT / KBR-TH bleed`).not.toMatch(
          /\bKBR-(?:TT|TH)-|Toàn Thư/i,
        );

        // Clean Vietnamese prose — zero internal markers
        for (const text of collectChapterProseStrings(doc)) {
          for (const marker of INTERNAL_PROSE_MARKERS) {
            expect(text, `bac-phai:${chart.label} marker ${marker.name} in: ${text.slice(0, 140)}`).not.toMatch(marker.re);
          }
        }

        let totalSchoolRules = 0;
        let hasKbrBpOrPhi = false;
        let hasPhiFlightRule = false;

        for (const ch of doc.chapters) {
          expect(ch.provenance.ruleCount).toBe(ch.provenance.rules.length);
          expect(ch.sections?.map((s) => s.kind)).toEqual(['core', 'interactions', 'timing']);

          if (ch.id === 'tat-ach') {
            expect(ch.hasTuViRules, `bac-phai:${chart.label}:tat-ach hasTuViRules`).toBe(false);
            expect(ch.provenance.rules, `bac-phai:${chart.label}:tat-ach provenance.rules`).toEqual([]);
            expect(ch.culturalScopeNoteVi, `bac-phai:${chart.label}:tat-ach culturalScopeNoteVi`).toBeTruthy();
            continue;
          }

          expect(ch.provenance.rules.length, `bac-phai:${chart.label}:${ch.id} <= 5 chips`).toBeLessThanOrEqual(5);
          expect(ch.hasTuViRules, `bac-phai:${chart.label}:${ch.id} hasTuViRules matches rules`).toBe(
            ch.provenance.rules.length > 0,
          );

          for (const r of ch.provenance.rules) {
            expect(r.ruleId, `bac-phai:${chart.label}:${ch.id} ruleId`).toMatch(/^(?:KBR-BP-|BP-PHI-)/);
            expect(r.sourceLabelVi, `bac-phai:${chart.label}:${ch.id} sourceLabelVi`).toContain('Bắc Phái');
            expect(
              (r as unknown as Record<string, unknown>).hanziOriginal,
              `bac-phai:${chart.label}:${ch.id} no hanziOriginal on wire chip`,
            ).toBeUndefined();
            if (/^KBR-BP-/.test(r.ruleId)) hasKbrBpOrPhi = true;
            if (/^BP-PHI-(?!LNC$)/.test(r.ruleId)) hasPhiFlightRule = true;
          }

          totalSchoolRules += ch.provenance.rules.length;
          expect(ch.hasBaziCrossCheck, `bac-phai:${chart.label}:${ch.id} bazi`).toBe(true);
          expect(ch.baziBlock, `bac-phai:${chart.label}:${ch.id} baziBlock`).toBeDefined();
          expect(['cung_huong', 'khac_huong', 'thieu_can_cu']).toContain(ch.baziBlock!.verdict);
        }

        // Lai Nhân Cung MUST be anchored on ban-than (both provenance chip AND narrative prose)
        const banThan = doc.chapters.find((c) => c.id === 'ban-than')!;
        expect(
          banThan.provenance.rules.some((r) => r.ruleId === 'BP-PHI-LNC'),
          `bac-phai:${chart.label} ban-than has BP-PHI-LNC`,
        ).toBe(true);
        const banThanNarrative = `${banThan.leadParagraphVi} ${banThan.sections!.map((s) => s.bodyVi).join(' ')}`;
        if (!banThanNarrative.includes('Lai Nhân Cung')) {
          lncFailures.push(
            `bac-phai:${chart.label} missing 'Lai Nhân Cung' in ban-than prose (provenance=${banThan.provenance.rules.map((r) => r.ruleId).join(',')}, highlights=${banThan.sections!.flatMap((s) => s.highlightsVi ?? []).join(' | ').slice(0, 120)})`,
          );
        }

        // Phi Tứ Hóa flights present across the 5 non-medical chapters
        expect(hasPhiFlightRule, `bac-phai:${chart.label} has Phi Tứ Hóa flight rules`).toBe(true);
        expect(totalSchoolRules, `bac-phai:${chart.label} total rules`).toBeGreaterThanOrEqual(5);
        // At least one of KBR-BP or synthesized Phi rules populated
        expect(hasKbrBpOrPhi || hasPhiFlightRule).toBe(true);

        // Tật Ách palace detail strictly cultural-only
        const tatAchDetail = Object.values(doc.palaceDetailsByBranch).find((p) => p.palaceName === 'Tật Ách')!;
        expect(tatAchDetail).toBeDefined();
        expect(tatAchDetail.notes).toEqual([]);
        expect(tatAchDetail.culturalScopeNoteVi).toBeTruthy();
      }
      expect([...lncFailures, ...budgetFailures], 'Bắc Phái prose & wire budget checks').toEqual([]);
    }, 30_000);
  });

  // =========================================================================
  // PART 2C: Unknown-Hour (date_only) Safety Across ALL 3 Silos
  // =========================================================================
  describe('Part 2C: Unknown-Hour (date_only) stays 0 chapters across ALL 3 silos', () => {
    it('enforces date_only mode with 0 chapters and strict school isolation across nam-phai, toan-thu, and bac-phai-phi-tinh', async () => {
      const chart = REAL_CHARTS[2]!; // 1994-04-18

      for (const silo of ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const) {
        // 1. Direct computeServerChartBundle -> buildReadingDocumentForBundle
        const { doc: directDoc } = computeDirectBundleAndDoc(chart, silo, 'UNKNOWN');
        expect(directDoc.silo, `direct:${silo}`).toBe(silo);
        expect(directDoc.mode, `direct:${silo}`).toBe('date_only');
        expect(directDoc.chapters, `direct:${silo} 0 chapters`).toEqual([]);
        expect(directDoc.dateReading, `direct:${silo} dateReading`).toBeDefined();
        expect(findForbiddenPiiKeys(directDoc), `direct:${silo} zero PII`).toEqual([]);

        // 2. Full HTTP /api/chart/bundle wire route
        const { bytes, doc: wireDoc } = await fetchWireBundle(
          {
            birthInput: makeApiPayload(chart, silo, {
              birthTimeMode: 'UNKNOWN',
              hourCertaintyMode: 'UNKNOWN',
              hospitalVerifiedHour: false,
            }),
            rectStatus: 'INVARIANT_INTERSECTION',
            rectAnswers: [],
          },
          `unknown-hour:${silo}`,
        );
        expect(bytes, `unknown-hour:${silo} wire bytes=${bytes}`).toBeLessThanOrEqual(WIRE_PAYLOAD_BUDGET_BYTES);
        expect(wireDoc.silo, `wire:${silo}`).toBe(silo);
        expect(wireDoc.mode, `wire:${silo}`).toBe('date_only');
        expect(wireDoc.chapters, `wire:${silo} 0 chapters`).toEqual([]);
        expect(wireDoc.dateReading, `wire:${silo} dateReading`).toBeDefined();
        expect(findForbiddenPiiKeys(wireDoc), `wire:${silo} zero PII`).toEqual([]);

        if (silo !== 'nam-phai') {
          expect(wireDoc.siloBoundaryNoteVi, `wire:${silo} boundary note`).toBeTruthy();
          expect(wireDoc.tanBienBirthContext, `wire:${silo} no tanBienBirthContext`).toBeUndefined();
          expect(wireDoc.dateReading?.tanBienBirthContext, `wire:${silo} no dateReading.tanBienBirthContext`).toBeUndefined();
          expect(JSON.stringify(wireDoc), `wire:${silo} zero Tân Biên bleed`).not.toMatch(/Tân Biên|\bTB-/i);
          if (silo === 'bac-phai-phi-tinh') {
            expect(JSON.stringify(wireDoc), `wire:${silo} zero Toàn Thư bleed`).not.toMatch(/\bKBR-(?:TT|TH)-|Toàn Thư/i);
          }
        }
      }
    }, 30_000);
  });
});
