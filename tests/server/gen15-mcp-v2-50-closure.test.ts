import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { sha256Canonical } from 'sovana-geo-time';
import mcpHandler from '../../api/agent.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { computeServerExpertAskWithContext } from '../../api/_lib/expertQa.js';
import { executeMcpTool } from '../../api/_lib/mcp/handlers.js';
import {
  isBlockedResourceId,
  listStaticResources,
  readCuratedResource,
} from '../../api/_lib/mcp/resources.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import type { ActiveSiloMode, ValidatedBirthInput } from '../../api/_lib/validation.js';
import { GROUNDED_READING_TOPICS } from '../../shared/contracts/groundedReadingTypes.js';

interface McpHttpToolResult {
  status: number;
  rawText: string;
  wireBytes: number;
  isError: boolean;
  contentText: string;
  structuredContent: Record<string, unknown> | undefined;
  rpcError?: { code: number; message: string };
}

interface SyntheticChartSpec {
  readonly label: string;
  readonly name: string;
  readonly date: string;
  readonly time: string;
  readonly gender: 'male' | 'female';
  readonly location: string;
  readonly targetYear: number;
}

const CHARTS: readonly SyntheticChartSpec[] = [
  {
    label: '1995-m-hanoi',
    name: 'Lê Văn Minh',
    date: '1995-06-15',
    time: '08:30',
    gender: 'male',
    location: 'Hà Nội',
    targetYear: 2026,
  },
  {
    label: '1985-f-hcm',
    name: 'Nguyễn Thu Hà',
    date: '1985-04-05',
    time: '14:30',
    gender: 'female',
    location: 'TP. Hồ Chí Minh',
    targetYear: 2026,
  },
  {
    label: '1993-m-danang',
    name: 'Trần Minh Khôi',
    date: '1993-05-14',
    time: '09:30',
    gender: 'male',
    location: 'Đà Nẵng',
    targetYear: 2026,
  },
];

async function callMcpRpc<T = Record<string, unknown>>(
  method: string,
  params?: Record<string, unknown>,
  id = 1,
): Promise<{ status: number; rawText: string; wireBytes: number; parsed: T }> {
  const res = await mcpHandler.fetch(
    new Request('https://vanmenh-tuvi.vercel.app/api/mcp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id,
        method,
        ...(params !== undefined ? { params } : {}),
      }),
    }),
  );
  const rawText = await res.text();
  return {
    status: res.status,
    rawText,
    wireBytes: Buffer.byteLength(rawText, 'utf8'),
    parsed: JSON.parse(rawText) as T,
  };
}

async function callMcpToolHttp(
  toolName: string,
  args: Record<string, unknown>,
  id = 1,
): Promise<McpHttpToolResult> {
  const { status, rawText, wireBytes, parsed } = await callMcpRpc<{
    result?: {
      isError?: boolean;
      content?: Array<{ type: string; text?: string }>;
      structuredContent?: Record<string, unknown>;
    };
    error?: { code: number; message: string };
  }>('tools/call', { name: toolName, arguments: args }, id);

  const contentText = parsed.result?.content?.[0]?.text ?? '';
  return {
    status,
    rawText,
    wireBytes,
    isError: Boolean(parsed.result?.isError || parsed.error),
    contentText,
    structuredContent: parsed.result?.structuredContent,
    rpcError: parsed.error,
  };
}

async function readMcpResourceHttp(uri: string, id = 1) {
  return callMcpRpc<{
    result?: {
      contents?: Array<{ uri: string; mimeType: string; text: string }>;
    };
    error?: { code: number; message: string };
  }>('resources/read', { uri }, id);
}

function toValidatedBirthInput(
  chart: SyntheticChartSpec,
  activeSilo: ActiveSiloMode,
): ValidatedBirthInput {
  const [y, m, d] = chart.date.split('-').map(Number);
  const [hh, mm] = chart.time.split(':').map(Number);
  return {
    id: `gen15-${chart.label}-${activeSilo}`,
    fullName: chart.name,
    gender: chart.gender,
    year: y!,
    month: m!,
    day: d!,
    hour: hh!,
    minute: mm!,
    calendarMode: 'VN_HISTORICAL',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'civil',
    birthLocation: chart.location,
    currentLocation: chart.location,
    activeSilo,
    targetYear: chart.targetYear,
    hourCertaintyMode: 'EXACT_TIME',
    birthTimeWindow: hh! >= 18 ? 'TOI' : 'SANG',
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'general',
  };
}

const BRIGHTNESS_TAG_RE =
  /(?:\((?:Miếu|Vượng|Đắc|Bình|Hãm|Lợi|Bất\s*đắc)(?:\s*(?:địa|hòa))?\)|độ\s+sáng\s*[:=]?\s*(?:Miếu|Vượng|Đắc|Bình|Hãm|Lợi|Bất\s*đắc))/iu;
const BRIGHTNESS_WORD_RE =
  /(?<![\p{L}\p{N}])(?:Miếu(?:\s+địa)?|Vượng(?:\s+địa)?|Đắc(?:\s+địa)?|Bất\s+đắc(?:\s+địa)?|Hãm(?:\s+địa)?)(?![\p{L}\p{N}])/iu;

const FOURTEEN_MAJOR_AND_FOUR_CORE_MINOR = new Set([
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
  'Tả Phù',
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
]);

describe('Gen-15 Remote MCP v2 5.0 Closure Verification Suite (P1-A..C & P2-A..E)', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  }, 60_000);

  beforeEach(() => {
    resetRateLimitStore();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  describe('P1-A: Blocked Resource ID Separator & Prefix Normalization (-32602)', () => {
    it('blocks all separator/prefix/bare-11.x variants with -32602 FORBIDDEN_RESOURCE while keeping valid static resources unblocked', async () => {
      const mustBlockIds = [
        'TB-II_11_1',
        'II_11_1',
        'TT_II_11_1',
        'BP_II_11_1',
        'EX_TB_II_11_1',
        '11.1.10',
        '11.2.11',
        'TB-11.1.10',
        'TB-11.2.11',
        'II_13_3_46',
        'TB_II_13_3_46',
        'II_7_31',
        'III_3_2_16',
        'VM_CT_001',
        'KBR_TT_001',
        'BP_PHI_TAT_ACH',
      ] as const;

      let rpcId = 10;
      for (const id of mustBlockIds) {
        expect(isBlockedResourceId(id), `isBlockedResourceId(${id})`).toBe(true);
        for (const kind of ['rules', 'excerpts'] as const) {
          const uri = `vanmenh://${kind}/${id}`;
          const direct = readCuratedResource(uri);
          expect(direct.ok, `${uri} direct blocked`).toBe(false);
          if (!direct.ok) {
            expect(direct.code, `${uri} FORBIDDEN_RESOURCE`).toBe('FORBIDDEN_RESOURCE');
            expect(direct.rpcCode, `${uri} -32602`).toBe(-32602);
          }

          resetRateLimitStore();
          const httpRes = await readMcpResourceHttp(uri, rpcId++);
          expect(httpRes.status).toBe(200);
          expect(httpRes.parsed.error?.code, `${uri} HTTP -32602 (never -32002)`).toBe(-32602);
        }
      }

      const mustAllowIds = ['TB-II.14.1', 'TB11', 'EX-CTBG-DIEU-HAU', 'DTS-DIEU-HAU', 'BP-PHI-LNC'] as const;
      for (const id of mustAllowIds) {
        expect(isBlockedResourceId(id), `must NOT block ${id}`).toBe(false);
      }
      for (const entry of listStaticResources()) {
        const id = entry.uri.split('/').pop()!;
        expect(isBlockedResourceId(id), `static listed ${entry.uri} must not be blocked`).toBe(false);
      }
    });
  });

  describe('P1-B: ask_ziwei_master bac-phai-phi-tinh 18-Star Purity & Zero Brightness', () => {
    it('strips all brightness labels and non-18-core stars across all 5 topics on 1995-06-15 08:30 Hà Nội', async () => {
      const chart = CHARTS[0]!;
      const topics = ['cong-danh', 'tien-bac', 'tinh-duyen', 'nha-dat', 'suc-khoe'] as const;
      let rpcId = 100;

      for (const topicId of topics) {
        const direct = computeServerExpertAskWithContext({
          birthInput: toValidatedBirthInput(chart, 'bac-phai-phi-tinh'),
          rectAnswers: [],
          rectStatus: null,
          topicId,
          questionText: `Luận ${topicId} năm 2026 theo Bắc Phái Phi Tinh`,
        });
        expect(direct.ok, `direct ${topicId}`).toBe(true);
        if (direct.ok) {
          const ans = direct.answer;
          for (const fp of ans.evidence.focusPalaces) {
            for (const star of fp.keyStars) {
              expect(star, `${topicId} keyStar no brightness tag`).not.toMatch(BRIGHTNESS_TAG_RE);
              expect(star, `${topicId} keyStar no brightness word`).not.toMatch(BRIGHTNESS_WORD_RE);
              const baseName = star.replace(/\s*\([^)]*\)/g, '').trim();
              expect(
                FOURTEEN_MAJOR_AND_FOUR_CORE_MINOR.has(baseName),
                `${topicId} focusPalace star '${star}' must be 18-star core`,
              ).toBe(true);
            }
          }
          for (const field of [
            ans.verdictVi,
            ans.starAnalysisVi,
            ans.timingAnalysisVi,
            ans.cautionAndAdviceVi,
            ...(ans.specialNoticeVi ? [ans.specialNoticeVi.titleVi, ans.specialNoticeVi.bodyVi] : []),
            ...ans.stepsTraceVi,
            ...ans.evidence.classicalCitations.flatMap((c) => [c.sourceVi, c.quoteVi]),
          ]) {
            expect(field, `direct ${topicId} text no brightness tag`).not.toMatch(BRIGHTNESS_TAG_RE);
            const nonBaziText = field.replace(/Thân\s+Vượng/giu, '');
            expect(nonBaziText, `direct ${topicId} non-BaZi text no brightness word`).not.toMatch(
              BRIGHTNESS_WORD_RE,
            );
          }
        }

        resetRateLimitStore();
        const httpRes = await callMcpToolHttp(
          'ask_ziwei_master',
          {
            name: chart.name,
            date: chart.date,
            time: chart.time,
            gender: chart.gender,
            location: chart.location,
            targetYear: chart.targetYear,
            activeSilo: 'bac-phai-phi-tinh',
            topic: topicId,
            question: `Luận ${topicId} năm 2026`,
          },
          rpcId++,
        );
        expect(httpRes.status).toBe(200);
        expect(httpRes.isError, httpRes.contentText).toBe(false);
        expect(JSON.stringify(httpRes.structuredContent), `HTTP SC ${topicId}`).not.toMatch(BRIGHTNESS_TAG_RE);
        expect(httpRes.contentText, `HTTP MD ${topicId}`).not.toMatch(BRIGHTNESS_TAG_RE);
      }
    });
  });

  describe('P1-C & P2-E: nam-phai 5-Topic Compact Wire Budget (<= 26,000 B) & kbRulesLoaded', () => {
    it('enforces <= 26,000 B wire size, sentence-complete prose, resourceUris preservation, readingMode grounded_topics, and kbRulesLoaded: true', async () => {
      let rpcId = 200;
      for (const chart of CHARTS) {
        resetRateLimitStore();
        const res = await callMcpToolHttp(
          'get_grounded_reading',
          {
            name: chart.name,
            date: chart.date,
            time: chart.time,
            gender: chart.gender,
            location: chart.location,
            targetYear: chart.targetYear,
            activeSilo: 'nam-phai',
            topics: ['all'],
          },
          rpcId++,
        );

        expect(res.status).toBe(200);
        expect(res.isError, `${chart.label} error: ${res.contentText}`).toBe(false);
        expect(res.wireBytes, `${chart.label} wireBytes <= 26000`).toBeLessThanOrEqual(26_000);

        const sc = res.structuredContent!;
        expect(sc.silo).toBe('nam-phai');
        expect(sc.hourKnown).toBe(true);
        expect(sc.readingMode).toBe('grounded_topics');
        expect(typeof sc.baziOverviewVi).toBe('string');
        expect((sc.baziOverviewVi as string).length).toBeGreaterThan(20);
        expect(typeof sc.baziDieuHauNoteVi).toBe('string');
        expect((sc.baziDieuHauNoteVi as string).length).toBeGreaterThan(10);

        const topics = sc.topics as Record<
          string,
          {
            verdict: string;
            claims: Array<{ summaryVi: string; explanationVi: string; flipConditionVi?: string }>;
            crossCheck: { comparisonSummaryVi?: string; practicalShiftVi?: string } | null;
            abstentionVi?: string;
          }
        >;
        expect(Object.keys(topics).sort()).toEqual([...GROUNDED_READING_TOPICS].sort());
        let totalClaims = 0;
        for (const slug of GROUNDED_READING_TOPICS) {
          const t = topics[slug]!;
          if (t.claims.length > 0) {
            totalClaims += t.claims.length;
            for (const claim of t.claims) {
              expect(claim.explanationVi.length).toBeGreaterThan(50);
              expect(claim.explanationVi.endsWith('…')).toBe(false);
              expect(claim.explanationVi.endsWith('...')).toBe(false);
              if (claim.flipConditionVi) {
                expect(claim.flipConditionVi.endsWith('…')).toBe(false);
              }
            }
          } else {
            expect(t.verdict).toBe('thieu_can_cu');
            expect(typeof t.abstentionVi).toBe('string');
            expect(t.abstentionVi!.length).toBeGreaterThan(15);
          }
          if (t.crossCheck?.comparisonSummaryVi) {
            expect(t.crossCheck.comparisonSummaryVi.endsWith('…')).toBe(false);
          }
          if (t.crossCheck?.practicalShiftVi) {
            expect(t.crossCheck.practicalShiftVi.endsWith('…')).toBe(false);
          }
        }
        expect(totalClaims).toBeGreaterThan(0);

        const uris = sc.resourceUris as string[];
        expect(Array.isArray(uris)).toBe(true);
        expect(uris.length).toBeGreaterThan(0);

        const ver = sc.verification as { readingSha256: string; kbRulesLoaded: boolean };
        expect(ver.kbRulesLoaded).toBe(true);
        expect(ver.readingSha256).toBe(sha256Canonical({ topics: sc.topics, resourceUris: sc.resourceUris }));
      }
    });

    it('keeps kbRulesLoaded: false on inspect_ziwei_detail and sweep_years', async () => {
      const chart = CHARTS[0]!;
      const inspectRes = await executeMcpTool('inspect_ziwei_detail', {
        date: chart.date,
        time: chart.time,
        gender: chart.gender,
        location: chart.location,
        include: ['dai_han'],
      });
      expect(inspectRes.ok).toBe(true);
      if (inspectRes.ok) {
        expect((inspectRes.structuredContent.verification as { kbRulesLoaded: boolean }).kbRulesLoaded).toBe(false);
      }

      const sweepRes = await executeMcpTool('sweep_years', {
        date: chart.date,
        time: chart.time,
        gender: chart.gender,
        location: chart.location,
        startYear: 2025,
        endYear: 2027,
      });
      expect(sweepRes.ok).toBe(true);
      if (sweepRes.ok) {
        expect((sweepRes.structuredContent.verification as { kbRulesLoaded: boolean }).kbRulesLoaded).toBe(false);
      }
    });
  });

  describe('P2-A: nam-phai date_only Parity on Unknown Birth Hour', () => {
    it('emits full date_only payload (heroSummaryVi, dateOnlyNotesVi, baziDieuHauNoteVi, Bát Tự resourceUris, abstention, Markdown notes) for nam-phai without time or with hourCertaintyMode UNKNOWN', async () => {
      const chart = CHARTS[0]!;
      let rpcId = 300;
      for (const variant of [
        { date: chart.date, gender: chart.gender, location: chart.location, topics: ['all'], compact: true },
        {
          date: chart.date,
          time: chart.time,
          hourCertaintyMode: 'UNKNOWN',
          gender: chart.gender,
          location: chart.location,
          topics: ['nghe-nghiep', 'tai-dien'],
          compact: false,
        },
      ]) {
        resetRateLimitStore();
        const res = await callMcpToolHttp(
          'get_grounded_reading',
          {
            ...variant,
            targetYear: chart.targetYear,
            activeSilo: 'nam-phai',
          },
          rpcId++,
        );
        expect(res.status).toBe(200);
        expect(res.isError, res.contentText).toBe(false);

        const sc = res.structuredContent!;
        expect(sc.hourKnown).toBe(false);
        expect(sc.silo).toBe('nam-phai');
        expect(sc.readingMode).toBe('date_only');
        expect(typeof sc.heroSummaryVi).toBe('string');
        expect((sc.heroSummaryVi as string).length).toBeGreaterThan(15);
        expect(Array.isArray(sc.dateOnlyNotesVi)).toBe(true);
        expect((sc.dateOnlyNotesVi as string[]).length).toBeGreaterThan(0);
        expect(typeof sc.baziDieuHauNoteVi).toBe('string');
        expect((sc.baziDieuHauNoteVi as string).length).toBeGreaterThan(10);
        expect((sc.verification as { kbRulesLoaded: boolean }).kbRulesLoaded).toBe(false);

        const uris = sc.resourceUris as string[];
        expect(uris).toContain('vanmenh://excerpts/EX-CTBG-DIEU-HAU');
        expect(uris).toContain('vanmenh://rules/DTS-DIEU-HAU');

        const topics = sc.topics as Record<
          string,
          {
            verdict: string;
            claims: unknown[];
            crossCheck: unknown;
            abstentionVi?: string;
            provenance?: { ruleCount: number; ruleIds: string[] };
            allowedSourceIds?: string[];
          }
        >;
        for (const t of Object.values(topics)) {
          expect(t.verdict).toBe('thieu_can_cu');
          expect(t.claims).toEqual([]);
          expect(t.crossCheck).toBeNull();
          expect(typeof t.abstentionVi).toBe('string');
          expect(t.abstentionVi!.length).toBeGreaterThan(15);
          expect(t.provenance).toEqual({ ruleCount: 1, ruleIds: ['DTS-DIEU-HAU'] });
          if (variant.compact === false) {
            expect(t.allowedSourceIds).toEqual(['DTS-DIEU-HAU']);
          }
        }

        expect(res.contentText).toContain('Abstention Enforced');
        expect(res.contentText).toContain('## Date-Only 3-Pillar Notes');
        expect(res.contentText).toContain('- **Bát Tự Điều Hậu:** ');
      }
    });
  });

  describe('P2-B: Explicit Rejection of Bogus / Unknown Parameters & ayanamsa', () => {
    it('rejects topicIds, outputFormat, unsupported mode, invalid/empty school aliases, unknown top-level keys, and bogus ayanamsa while keeping unknown tools as -32602', async () => {
      const chart = CHARTS[0]!;
      const base = {
        date: chart.date,
        time: chart.time,
        gender: chart.gender,
        location: chart.location,
      };

      const topicIdsRes = await executeMcpTool('get_grounded_reading', {
        ...base,
        topicIds: ['ban-than'],
      });
      expect(topicIdsRes.ok).toBe(false);
      if (!topicIdsRes.ok) expect(topicIdsRes.message).toMatch(/topics/i);

      for (const fmt of ['xml', 'bogus', 'json']) {
        const outFmtRes = await executeMcpTool('get_grounded_reading', {
          ...base,
          outputFormat: fmt,
        });
        expect(outFmtRes.ok, `outputFormat=${fmt}`).toBe(false);
        if (!outFmtRes.ok) expect(outFmtRes.message).toMatch(/outputFormat/i);
      }

      for (const [tool, args] of [
        ['cast_ziwei_bazi_chart', { ...base, mode: 'bogus' }],
        ['get_grounded_reading', { ...base, mode: 'date_only' }],
        ['cast_western_natal', { ...base, mode: 'tropical' }],
        ['find_auspicious_dates', { startDate: '2026-09-01', mode: 'bogus' }],
      ] as const) {
        const modeRes = await executeMcpTool(tool, args);
        expect(modeRes.ok, `${tool} unexpected mode`).toBe(false);
        if (!modeRes.ok) expect(modeRes.message).toMatch(/mode/i);
      }

      for (const [tool, args] of [
        ['cast_ziwei_bazi_chart', { ...base, activeSilo: 'invalid-silo' }],
        ['get_grounded_reading', { ...base, school: 'invalid-silo' }],
        ['inspect_ziwei_detail', { ...base, include: ['dai_han'], silo: '' }],
        ['cast_ziwei_bazi_chart', { ...base, activeSilo: 'nam-phai', school: 'bogus' }],
        ['cast_ziwei_bazi_chart', { birth: { ...base, school: 'bogus' } }],
        ['cast_ziwei_bazi_chart', { birth: { ...base, activeSilo: '' } }],
        ['cast_western_natal', { ...base, activeSilo: 'bogus' }],
        ['resolve_vietnam_location', { query: 'Hà Nội', school: 'bogus' }],
      ] as const) {
        const schoolRes = await executeMcpTool(tool, args);
        expect(schoolRes.ok, `${tool} invalid school ${JSON.stringify(args)}`).toBe(false);
      }

      for (const [tool, args] of [
        ['get_grounded_reading', { ...base, bogusParam: 123 }],
        ['resolve_vietnam_location', { query: 'Hà Nội', extraKey: 'nope' }],
        ['cast_western_natal', { ...base, unknownWestFlag: true }],
      ] as const) {
        const unkRes = await executeMcpTool(tool, args);
        expect(unkRes.ok, `${tool} unknown key`).toBe(false);
        if (!unkRes.ok) expect(unkRes.message).toMatch(/Unknown parameter/i);
      }

      for (const badAy of [
        { ...base, ayanamsa: 'bogus_ayanamsa' },
        { ...base, options: { ayanamsa: 'bogus_ayanamsa' } },
      ]) {
        const ayRes = await executeMcpTool('cast_western_natal', badAy);
        expect(ayRes.ok).toBe(false);
        if (!ayRes.ok) expect(ayRes.message).toMatch(/ayanamsa/i);
      }

      const validAy = await executeMcpTool('cast_western_natal', {
        ...base,
        zodiac: 'sidereal',
        ayanamsa: 'sidereal_krishnamurti',
      });
      expect(validAy.ok, validAy.ok ? '' : validAy.message).toBe(true);
      if (validAy.ok) {
        expect(validAy.structuredContent.zodiac).toBe('sidereal');
        expect(Number(validAy.structuredContent.ayanamsaDeg)).toBeGreaterThan(20);
      }

      const validTransitAy = await executeMcpTool('compute_transits', {
        ...base,
        transitDate: '2026-06-15',
        zodiac: 'sidereal',
        ayanamsa: 'sidereal_lahiri',
      });
      expect(validTransitAy.ok, validTransitAy.ok ? '' : validTransitAy.message).toBe(true);

      const badTransitAy = await executeMcpTool('compute_transits', {
        ...base,
        transitDate: '2026-06-15',
        ayanamsa: 'invalid_ay',
      });
      expect(badTransitAy.ok).toBe(false);

      const unknownTool = await executeMcpTool('nonexistent_tool_xyz', {});
      expect(unknownTool.ok).toBe(false);
      if (!unknownTool.ok) {
        expect(unknownTool.isToolError).toBe(false);
        expect(unknownTool.rpcCode).toBe(-32602);
        expect(unknownTool.message).toContain('Unknown MCP tool');
      }
    });
  });

  describe('P2-C: prompts/get Argument Validation Returns Real Error Message (-32602)', () => {
    it('rejects invalid gender, timeMode, outputFormat, and ayanamsa with real descriptive error message (not Unknown MCP prompt) while accepting valid short/full ayanamsa', async () => {
      type PromptRes = {
        result?: { messages: Array<{ content: { text: string } }> };
        error?: { code: number; message: string };
      };
      let rpcId = 500;
      const cases: Array<[string, Record<string, unknown>, RegExp]> = [
        ['read_full_chart_vi', { date: '1995-06-15', time: '08:30', gender: 'other' }, /gender/i],
        ['read_full_chart_vi', { date: '1995-06-15', time: '08:30', timeMode: 'bogus' }, /timeMode/i],
        ['read_full_chart_vi', { date: '1995-06-15', time: '08:30', outputFormat: 'xml' }, /outputFormat/i],
        ['western_vedic_timing', { date: '1995-06-15', time: '08:30', ayanamsa: 'bogus_ay' }, /ayanamsa/i],
      ];

      for (const [name, args, msgRe] of cases) {
        resetRateLimitStore();
        const res = await callMcpRpc<PromptRes>('prompts/get', { name, arguments: args }, rpcId++);
        expect(res.status).toBe(200);
        expect(res.parsed.error?.code).toBe(-32602);
        expect(res.parsed.error?.message).not.toContain('Unknown MCP prompt');
        expect(res.parsed.error?.message).toMatch(msgRe);
      }

      resetRateLimitStore();
      const shortAy = await callMcpRpc<PromptRes>(
        'prompts/get',
        { name: 'western_vedic_timing', arguments: { date: '1995-06-15', time: '08:30', ayanamsa: 'lahiri' } },
        rpcId++,
      );
      expect(shortAy.status).toBe(200);
      expect(shortAy.parsed.error).toBeUndefined();
      expect(shortAy.parsed.result?.messages[0]?.content.text).toContain('sidereal_lahiri');
    });
  });

  describe('P2-D: Cross-Silo baziDieuHauNoteVi Hoisting (No ban-than) & compact: false Parity', () => {
    it('hoists baziDieuHauNoteVi when ban-than is omitted and emits baziOverviewVi + concise per-topic Markdown summaries in compact: false across all 3 silos', async () => {
      const chart = CHARTS[0]!;
      let rpcId = 600;

      for (const activeSilo of ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const) {
        // 1. ban-than omitted -> baziDieuHauNoteVi still hoisted
        resetRateLimitStore();
        const subsetRes = await callMcpToolHttp(
          'get_grounded_reading',
          {
            name: chart.name,
            date: chart.date,
            time: chart.time,
            gender: chart.gender,
            location: chart.location,
            targetYear: chart.targetYear,
            activeSilo,
            topics: ['nghe-nghiep', 'tai-dien', 'phu-the'],
          },
          rpcId++,
        );
        expect(subsetRes.status).toBe(200);
        expect(subsetRes.isError, subsetRes.contentText).toBe(false);
        const subSc = subsetRes.structuredContent!;
        expect(typeof subSc.baziDieuHauNoteVi).toBe('string');
        expect((subSc.baziDieuHauNoteVi as string).trim().length).toBeGreaterThan(10);
        expect(subsetRes.contentText).toContain('- **Bát Tự Điều Hậu:** ');

        // 2. compact: false -> emits BOTH baziOverviewVi AND per-topic crossCheck summary in Markdown
        resetRateLimitStore();
        const fullRes = await callMcpToolHttp(
          'get_grounded_reading',
          {
            name: chart.name,
            date: chart.date,
            time: chart.time,
            gender: chart.gender,
            location: chart.location,
            targetYear: chart.targetYear,
            activeSilo,
            topics: ['all'],
            compact: false,
          },
          rpcId++,
        );
        expect(fullRes.status).toBe(200);
        expect(fullRes.isError, fullRes.contentText).toBe(false);
        const fullSc = fullRes.structuredContent!;
        expect(fullSc.compact).toBe(false);
        expect(typeof fullSc.baziOverviewVi).toBe('string');
        expect((fullSc.baziOverviewVi as string).trim().length).toBeGreaterThan(20);
        expect(fullRes.contentText).toContain('- **Bát Tự Overview:** ');

        const topics = fullSc.topics as Record<
          string,
          { crossCheck: { verdictLabelVi?: string; baziSummaryVi?: string; baziTopicVerdictVi?: string } | null }
        >;
        for (const slug of GROUNDED_READING_TOPICS) {
          const cc = topics[slug]?.crossCheck;
          expect(cc).toBeTruthy();
          expect(cc?.baziTopicVerdictVi).toBeUndefined();
          expect(typeof cc?.baziSummaryVi).toBe('string');
          expect(cc!.baziSummaryVi!.length).toBeGreaterThan(10);
          // Table row has verdictLabelVi — concise snippet (non-empty)
          const rowLine = fullRes.contentText
            .split(/\r?\n/)
            .find((line) => line.includes(`(\`${slug}\`)`));
          expect(rowLine, `${activeSilo}:${slug} table row missing`).toBeDefined();
          const cols = rowLine!.split('|');
          expect(cols.length).toBe(7);
          expect(cols[3]!).toContain(' — ');
        }
      }
    });
  });

  describe('Judge #6 Closure (46.4 -> 50.0): ask_ziwei_master BP Silo, Nested Unknown Keys, Strict Liuyao/Prompts & Reversed Medical/Prefix Guard', () => {
    it('P1-1: ask_ziwei_master under bac-phai-phi-tinh strips Toàn Thư/Tân Biên citations and Tiểu Hạn/Lưu Thái Tuế/Lưu Lộc Tồn/Lưu Thiên Mã across all topics + nam-hien-tai', async () => {
      const chart = CHARTS[0]!;
      let rpcId = 700;
      const questions = [
        'Luận vận hạn năm hiện tại 2026 và những năm tới',
        'Luận nghề nghiệp và công danh năm nay',
        'Luận tài bạch và điền trạch',
        'Luận tình duyên phu thê',
        'Luận bản thân và tổng quan lá số',
      ];
      for (const question of questions) {
        resetRateLimitStore();
        const res = await callMcpToolHttp(
          'ask_ziwei_master',
          {
            name: chart.name,
            date: chart.date,
            time: chart.time,
            gender: chart.gender,
            location: chart.location,
            activeSilo: 'bac-phai-phi-tinh',
            targetYear: 2026,
            question,
          },
          rpcId++,
        );
        expect(res.status).toBe(200);
        expect(res.isError, res.contentText).toBe(false);
        const body = `${res.contentText}\n${JSON.stringify(res.structuredContent)}`;
        expect(body).not.toMatch(/紫微斗數全書|Toàn Thư|Tân Biên|Tiểu Hạn|Lưu Thái Tuế|Lưu Lộc Tồn|Lưu Thiên Mã/u);
        expect(body).not.toMatch(/(?<!\.)\.\.(?!\.)/);
      }
    });

    it('P2-1 & P2-2: cast_liuyao_iching rejects ignored method/lines keys; cast_western_natal options & find_auspicious_dates birth reject unknown nested keys', async () => {
      const badLiuyao1 = await executeMcpTool('cast_liuyao_iching', {
        question: 'Kiểm tra tham số',
        method: 'three_coins',
      });
      expect(badLiuyao1.ok).toBe(false);
      if (!badLiuyao1.ok) expect(badLiuyao1.message).toMatch(/Unknown parameter/i);

      const badLiuyao2 = await executeMcpTool('cast_liuyao_iching', {
        question: 'Kiểm tra tham số',
        lines: [7, 8, 9, 7, 8, 6],
      });
      expect(badLiuyao2.ok).toBe(false);

      const badWestOpt = await executeMcpTool('cast_western_natal', {
        date: '1995-06-15',
        time: '08:30',
        gender: 'female',
        location: 'Hà Nội',
        options: { bogusOption: true },
      });
      expect(badWestOpt.ok).toBe(false);
      if (!badWestOpt.ok) expect(badWestOpt.message).toMatch(/Unknown parameter.*options\.bogusOption/i);

      const badTrachBirth = await executeMcpTool('find_auspicious_dates', {
        startDate: '2026-09-01',
        endDate: '2026-09-03',
        activity: 'khai-truong',
        birth: { date: '1995-06-15', bogusNested: 123 },
      });
      expect(badTrachBirth.ok).toBe(false);
      if (!badTrachBirth.ok) expect(badTrachBirth.message).toMatch(/Unknown parameter.*birth\.bogusNested/i);
    });

    it('P2-3 & P2-4: prompts/get rejects bogus args & invalid date/time with -32602; resources/read blocks reversed TB-EX-II.11.1 & BP-TAT-ACH', async () => {
      type RpcRes = { result?: unknown; error?: { code: number; message: string } };
      let rpcId = 750;

      const badPromptCases: Array<[string, Record<string, unknown>, RegExp]> = [
        ['read_full_chart_vi', { date: '2026-02-30', time: '08:30' }, /date/i],
        ['read_full_chart_vi', { date: '1995-06-15', time: '25:99' }, /time/i],
        ['read_full_chart_vi', { date: '1995-06-15', time: '08:30', bogusArg: 'x' }, /Unknown argument/i],
        ['trach_nhat_date_picker', { startDate: '2026-13-45' }, /startDate/i],
        ['trach_nhat_date_picker', { startDate: '2026-09-01', activeSilo: 'nam-phai' }, /Unknown argument/i],
        ['western_vedic_timing', { date: '1995-06-15', time: '08:30', transitDate: 'not-a-date' }, /transitDate/i],
      ];
      for (const [name, args, re] of badPromptCases) {
        resetRateLimitStore();
        const res = await callMcpRpc<RpcRes>('prompts/get', { name, arguments: args }, rpcId++);
        expect(res.status).toBe(200);
        expect(res.parsed.error?.code, `${name} ${JSON.stringify(args)}`).toBe(-32602);
        expect(res.parsed.error?.message).toMatch(re);
      }

      for (const blockedUri of [
        'vanmenh://rules/TB-EX-II.11.1',
        'vanmenh://excerpts/TB-EX-II.11.1',
        'vanmenh://rules/TT-EX-II.11.2',
        'vanmenh://rules/BP-TAT-ACH',
        'vanmenh://rules/TAT-ACH',
        'vanmenh://rules/BP-PHI-TAT-ACH',
      ]) {
        resetRateLimitStore();
        const res = await callMcpRpc<RpcRes>('resources/read', { uri: blockedUri }, rpcId++);
        expect(res.status).toBe(200);
        expect(res.parsed.error?.code, blockedUri).toBe(-32602);
      }
    });
  });

  describe('Judge #7 Closure (44.0 -> 50.0): Locked Shichen, Geo-Time Errors, Vedic/Liuyao/Nested Hygiene, TP.HCM/Tokyo, PolarFallback & Prompt Range', () => {
    it('P1-1: rectify_birth_hour populates non-null lockedShichenBranch whenever status === LOCKED', async () => {
      const init = await executeMcpTool('rectify_birth_hour', {
        date: '1992-04-12',
        gender: 'male',
        location: 'Hà Nội',
      });
      expect(init.ok).toBe(true);
      if (!init.ok) return;
      const token1 = String(init.structuredContent.rectToken);
      const q1 = init.structuredContent.nextQuestion as { id: string; options: Array<{ id: string }> };
      const step1 = await executeMcpTool('rectify_birth_hour', {
        date: '1992-04-12',
        gender: 'male',
        location: 'Hà Nội',
        rectToken: token1,
        answer: { questionId: q1.id, optionId: q1.options[0]!.id },
      });
      expect(step1.ok).toBe(true);
      if (!step1.ok) return;
      const step2 = await executeMcpTool('rectify_birth_hour', {
        date: '1992-04-12',
        gender: 'male',
        location: 'Hà Nội',
        rectToken: String(step1.structuredContent.rectToken),
        headToHeadChoice: 'A',
      });
      expect(step2.ok).toBe(true);
      if (!step2.ok) return;
      if (step2.structuredContent.status === 'LOCKED') {
        expect(typeof step2.structuredContent.lockedShichenBranch).toBe('number');
        expect(step2.structuredContent.lockedShichenBranch).toBeGreaterThanOrEqual(0);
        expect(step2.structuredContent.lockedShichenBranch).toBeLessThanOrEqual(11);
      }
    });

    it('P1-2: sovana-geo-time domain validation errors return descriptive messages (never Internal deterministic engine error)', async () => {
      const probes: Array<[string, Record<string, unknown>, RegExp]> = [
        ['find_auspicious_dates', { startDate: '2026-01-01', endDate: '2026-06-01' }, /93 days/i],
        ['find_auspicious_dates', { startDate: '2026-06-10', endDate: '2026-06-01' }, /endDate/i],
        ['find_auspicious_dates', { startDate: '2026-06-01', activity: 'bogus_act' }, /Unknown electional activity/i],
        ['find_auspicious_dates', { startDate: '2026-06-01', location: 'NonExistentXYZ123' }, /Unable to resolve Vietnam location/i],
        ['convert_vietnam_calendar', { mode: 'lunar_to_solar', year: 2026, month: 2, day: 15, isLeapMonth: true }, /Lunar month/i],
        ['resolve_vietnam_location', { query: 'NonExistentXYZ123' }, /Unable to resolve Vietnam location/i],
      ];
      for (const [tool, args, re] of probes) {
        const res = await executeMcpTool(tool, args);
        expect(res.ok, `${tool} ${JSON.stringify(args)}`).toBe(false);
        if (!res.ok) {
          expect(res.message).not.toBe('Internal deterministic engine error.');
          expect(res.message).toMatch(re);
        }
      }
    });

    it('P1-3, P1-4, P2-1..3: Vedic options, Liuyao createdAt, nested birth keys, careerCategory/gengSihua/timezoneId/polarFallback, TP.HCM/Tokyo, and trach_nhat prompt range', async () => {
      // P1-3: cast_vedic_chart rejects bogus options & Western-only flags
      const badVedicOpt = await executeMcpTool('cast_vedic_chart', {
        date: '1992-04-12',
        time: '09:30',
        location: 'Hà Nội',
        options: { bogusOption: 1 },
      });
      expect(badVedicOpt.ok).toBe(false);
      const badVedicAst = await executeMcpTool('cast_vedic_chart', {
        date: '1992-04-12',
        time: '09:30',
        location: 'Hà Nội',
        includeAsteroids: 'bogus',
      });
      expect(badVedicAst.ok).toBe(false);

      // P1-4: cast_liuyao_iching honors createdAt -> timestamp (1999, not Date.now())
      const liuyaoCreatedAt = await executeMcpTool('cast_liuyao_iching', {
        question: 'Kiểm tra createdAt',
        createdAt: '1999-01-01T00:00:00Z',
        coins: [7, 8, 7, 8, 7, 8],
      });
      expect(liuyaoCreatedAt.ok).toBe(true);
      if (liuyaoCreatedAt.ok) {
        expect(liuyaoCreatedAt.markdown).toContain('1999');
      }

      // P2-1: nested birth wrappers reject bogusNested across Eastern & Western tools
      for (const [tool, args] of [
        ['cast_ziwei_bazi_chart', { birth: { date: '1992-04-12', time: '09:30', bogusNested: 1 } }],
        ['cast_western_natal', { birth: { date: '1992-04-12', time: '09:30', location: 'Hà Nội', bogusNested: 1 } }],
        ['analyze_hop_ban_synastry', {
          personA: { date: '1992-04-12', time: '09:30', location: 'Hà Nội', bogusNested: 1 },
          personB: { date: '1994-11-20', time: '15:15', location: 'TP.HCM' },
        }],
      ] as const) {
        const res = await executeMcpTool(tool, args);
        expect(res.ok, `${tool} bogusNested`).toBe(false);
        if (!res.ok) expect(res.message).toMatch(/Unknown parameter/i);
      }

      // P2-2: gengSihuaVariant, careerCategory, timezoneId, polarFallback validation + TP.HCM / Tokyo resolution
      const badGeng = await executeMcpTool('cast_ziwei_bazi_chart', {
        date: '1992-04-12',
        time: '09:30',
        gengSihuaVariant: 'bogus',
      });
      expect(badGeng.ok).toBe(false);
      const badCareer = await executeMcpTool('cast_ziwei_bazi_chart', {
        date: '1992-04-12',
        time: '09:30',
        careerCategory: 'bogus',
      });
      expect(badCareer.ok).toBe(false);
      const badTz = await executeMcpTool('cast_western_natal', {
        date: '1992-04-12',
        time: '09:30',
        location: 'Hà Nội',
        timezoneId: 'Invalid/Zone',
      });
      expect(badTz.ok).toBe(false);
      if (!badTz.ok) expect(badTz.message).toMatch(/timezoneId/i);

      const badPolar = await executeMcpTool('cast_western_natal', {
        date: '1992-04-12',
        time: '09:30',
        location: 'Hà Nội',
        polarFallback: 'bogus',
      });
      expect(badPolar.ok).toBe(false);
      if (!badPolar.ok) {
        expect(badPolar.message).toMatch(/polarFallback/i);
        expect(badPolar.message).not.toMatch(/serde|line 1 column/i);
      }

      // TP.HCM resolves in Western & resolve_vietnam_location; Tokyo resolves in Eastern true-solar without falling back to Hà Nội
      const hcmLoc = await executeMcpTool('resolve_vietnam_location', { query: 'TP.HCM' });
      expect(hcmLoc.ok).toBe(true);
      const hcmWest = await executeMcpTool('cast_western_natal', {
        date: '1992-04-12',
        time: '09:30',
        location: 'TP.HCM',
      });
      expect(hcmWest.ok).toBe(true);
      const tokyoEast = await executeMcpTool('cast_ziwei_bazi_chart', {
        date: '1992-04-12',
        time: '09:30',
        gender: 'male',
        location: 'Tokyo',
        timeMode: 'true-solar',
      });
      expect(tokyoEast.ok).toBe(true);
      if (tokyoEast.ok) {
        expect(String((tokyoEast.structuredContent.subject as Record<string, unknown>).location)).not.toContain('Hà Nội');
      }

      // P2-3: trach_nhat_date_picker rejects endDate < startDate
      type RpcRes = { result?: unknown; error?: { code: number; message: string } };
      resetRateLimitStore();
      const badRange = await callMcpRpc<RpcRes>(
        'prompts/get',
        { name: 'trach_nhat_date_picker', arguments: { startDate: '2026-06-10', endDate: '2026-06-01' } },
        799,
      );
      expect(badRange.status).toBe(200);
      expect(badRange.parsed.error?.code).toBe(-32602);
      expect(badRange.parsed.error?.message).toMatch(/endDate/i);
    });

    it('Judge #8 Closure (48.3 -> 50.0): Tokyo true-solar uses Asia/Tokyo JST (not UTC+0), Eastern validates timezoneId/elevationMeters, and rectify_birth_hour rejects bogus keys inside answers[*]', async () => {
      // P1-1: Tokyo 1992-04-12 09:30 true-solar -> JST 09:47 (Giờ Tỵ), NOT UTC+0 18:47 (Giờ Dậu)
      const tokyoChart = await executeMcpTool('cast_ziwei_bazi_chart', {
        date: '1992-04-12',
        time: '09:30',
        gender: 'male',
        location: 'Tokyo',
        timeMode: 'true-solar',
        activeSilo: 'nam-phai',
      });
      expect(tokyoChart.ok).toBe(true);
      if (tokyoChart.ok) {
        const sc = tokyoChart.structuredContent as { subject: { shichen: string } };
        expect(sc.subject.shichen).toContain('Tỵ');
        expect(sc.subject.shichen).not.toContain('Dậu');
      }

      // Tokyo Qimen 2026-06-19 11:30 true-solar -> Giờ Ngọ (~11:48 JST), NOT Giờ Tuất (~20:47)
      const tokyoQimen = await executeMcpTool('cast_qimen_chart', {
        date: '2026-06-19',
        time: '11:30',
        location: 'Tokyo',
        timeMode: 'true-solar',
      });
      expect(tokyoQimen.ok).toBe(true);
      if (tokyoQimen.ok) {
        const pillars = tokyoQimen.structuredContent.pillars as { hour: { labelVi: string } };
        expect(pillars.hour.labelVi).toContain('Ngọ');
        expect(pillars.hour.labelVi).not.toContain('Tuất');
      }

      // P2-2: Eastern tools reject invalid timezoneId and bogus elevationMeters
      const badEastTz = await executeMcpTool('cast_ziwei_bazi_chart', {
        date: '1992-04-12',
        time: '09:30',
        gender: 'male',
        location: 'Hà Nội',
        timezoneId: 'Invalid/Zone',
      });
      expect(badEastTz.ok).toBe(false);
      if (!badEastTz.ok) expect(badEastTz.message).toMatch(/timezoneId/i);

      const badEastElev = await executeMcpTool('cast_ziwei_bazi_chart', {
        date: '1992-04-12',
        time: '09:30',
        gender: 'male',
        location: 'Hà Nội',
        elevationMeters: 'bogus',
      });
      expect(badEastElev.ok).toBe(false);
      if (!badEastElev.ok) expect(badEastElev.message).toMatch(/elevationMeters/i);

      // P2-1: rectify_birth_hour rejects bogus keys inside answers[*]
      const badAnswers = await executeMcpTool('rectify_birth_hour', {
        birth: { date: '1995-06-15', gender: 'female', location: 'TP.HCM' },
        answers: [{ questionId: 'RB-2540-20', optionId: 'M25_Q20_A', bogusAnswerKey: 1 }],
      });
      expect(badAnswers.ok).toBe(false);
      if (!badAnswers.ok) expect(badAnswers.message).toMatch(/answers\[0\]\.bogusAnswerKey/i);
    });
  });
});
