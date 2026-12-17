import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import mcpHandler from '../../api/agent.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import {
  computeServerExpertAsk,
  computeServerExpertAskWithContext,
} from '../../api/_lib/expertQa.js';
import type { ActiveSiloMode, ValidatedBirthInput } from '../../api/_lib/validation.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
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

interface SyntheticMcpBirth {
  readonly label: string;
  readonly name: string;
  readonly date: string;
  readonly time: string;
  readonly gender: 'male' | 'female';
  readonly location: string;
  readonly targetYear: number;
}

const SYNTHETIC_CHARTS: readonly SyntheticMcpBirth[] = [
  {
    label: '1993-m-danang',
    name: 'Trần Minh Khôi',
    date: '1993-05-14',
    time: '09:30',
    gender: 'male',
    location: 'Đà Nẵng',
    targetYear: 2026,
  },
  {
    label: '1995-f-hanoi',
    name: 'Phạm Lan Anh',
    date: '1995-06-15',
    time: '10:30',
    gender: 'female',
    location: 'Hà Nội',
    targetYear: 2026,
  },
  {
    label: '1988-m-hcm',
    name: 'Lê Hoàng Nam',
    date: '1988-11-22',
    time: '15:40',
    gender: 'male',
    location: 'TP. Hồ Chí Minh',
    targetYear: 2026,
  },
  {
    label: '1991-m-hue',
    name: 'Võ Quang Huy',
    date: '1991-01-12',
    time: '22:00',
    gender: 'male',
    location: 'Huế',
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
  chart: SyntheticMcpBirth,
  activeSilo: ActiveSiloMode,
  targetYear = chart.targetYear,
): ValidatedBirthInput {
  const [yearStr, monthStr, dayStr] = chart.date.split('-');
  const [hourStr, minuteStr] = chart.time.split(':');
  const hour = Number(hourStr);
  return {
    id: `gen12-${chart.label}-${activeSilo}-${targetYear}`,
    fullName: chart.name,
    gender: chart.gender,
    year: Number(yearStr),
    month: Number(monthStr),
    day: Number(dayStr),
    hour,
    minute: Number(minuteStr),
    calendarMode: 'VN_HISTORICAL',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'civil',
    birthLocation: chart.location,
    currentLocation: chart.location,
    activeSilo,
    targetYear,
    hourCertaintyMode: 'EXACT_TIME',
    birthTimeWindow: hour >= 18 ? 'TOI' : 'SANG',
    hospitalVerifiedHour: true,
    lockedShichenBranch: null,
    careerCategory: 'general',
  };
}

const NAM_PHAI_SCHOOL_BLEED_RE = /Tân\s+Biên|Vân\s+Đằng|Thái\s+Thứ\s+Lang/iu;
const ZIWEI_BRIGHTNESS_WORD_RE =
  /(?<![\p{L}\p{N}])(?:Miếu(?:\s+địa)?|Vượng(?:\s+địa)?|Đắc(?:\s+địa)?|Bất\s+đắc(?:\s+địa)?|Hãm(?:\s+địa)?)(?![\p{L}\p{N}])/iu;
const ZIWEI_BRIGHTNESS_TAG_RE =
  /(?:\((?:Miếu|Vượng|Đắc|Bất\s+đắc\s+địa|Hãm)(?:\s+địa)?\)|độ\s+sáng\s*[:=]?\s*(?:Miếu|Vượng|Đắc|Bất\s+đắc(?:\s+địa)?|Hãm))/iu;

describe('Gen-12 MCP 49.8 Multi-School Silo Depth, Phi Tinh, Resources, Prompts & Expert Q&A Symmetry', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  }, 60_000);

  beforeEach(() => {
    resetRateLimitStore();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  describe('Suite 1: get_grounded_reading multi-school silo depth & isolation', () => {
    it('returns full 5-topic school_chapters readings <= 26,000 B across toan-thu and bac-phai-phi-tinh with zero Nam Phái / brightness bleed and resolvable non-TB resources', async () => {
      let rpcId = 100;
      for (const chart of SYNTHETIC_CHARTS) {
        for (const activeSilo of ['toan-thu', 'bac-phai-phi-tinh'] as const) {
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
              activeSilo,
              topics: ['all'],
            },
            rpcId++,
          );

          expect(res.status, `${chart.label}:${activeSilo} status`).toBe(200);
          expect(res.isError, `${chart.label}:${activeSilo} error: ${res.contentText}`).toBe(false);
          expect(res.wireBytes, `${chart.label}:${activeSilo} wireBytes <= 26000`).toBeLessThanOrEqual(26_000);

          const sc = res.structuredContent!;
          expect(sc.ok).toBe(true);
          expect(sc.hourKnown).toBe(true);
          expect(sc.silo).toBe(activeSilo);
          expect(sc.readingMode).toBe('school_chapters');
          expect(typeof sc.siloBoundaryNoteVi).toBe('string');
          expect((sc.siloBoundaryNoteVi as string).length).toBeGreaterThan(20);
          expect(typeof sc.heroSummaryVi).toBe('string');
          expect((sc.heroSummaryVi as string).length).toBeGreaterThan(15);

          // Hoisted compact baziOverviewVi
          expect(typeof sc.baziOverviewVi).toBe('string');
          expect((sc.baziOverviewVi as string).length).toBeGreaterThan(20);

          // Zero Tân Biên / Vân Đằng / Thái Thứ Lang bleed in BOTH JSON & Markdown
          const serializedSc = JSON.stringify(sc);
          expect(serializedSc, `${chart.label}:${activeSilo} SC bleed`).not.toMatch(NAM_PHAI_SCHOOL_BLEED_RE);
          expect(res.contentText, `${chart.label}:${activeSilo} MD bleed`).not.toMatch(NAM_PHAI_SCHOOL_BLEED_RE);

          const topics = sc.topics as Record<
            string,
            {
              topicLabelVi: string;
              claims: Array<{
                system: string;
                summaryVi: string;
                explanationVi: string;
                citedRuleIds?: string[];
                citedSourceIds?: string[];
              }>;
              crossCheck: {
                verdict?: string;
                verdictLabelVi?: string;
                baziTopicVerdictVi?: string;
              } | null;
            }
          >;
          expect(Object.keys(topics).sort()).toEqual([...GROUNDED_READING_TOPICS].sort());

          // Compact crossCheck.baziTopicVerdictVi on topics 2-5 (<= 160 chars, clean ending)
          for (const topicSlug of ['nghe-nghiep', 'tai-dien', 'phu-the', 'theo-nam'] as const) {
            const verdictVi = topics[topicSlug]?.crossCheck?.baziTopicVerdictVi;
            expect(
              typeof verdictVi === 'string' && verdictVi.length > 0,
              `${chart.label}:${activeSilo}:${topicSlug} missing baziTopicVerdictVi`,
            ).toBe(true);
            expect(verdictVi!.length, `${chart.label}:${activeSilo}:${topicSlug} <= 160`).toBeLessThanOrEqual(160);
            expect(verdictVi!.endsWith('…'), `${chart.label}:${activeSilo}:${topicSlug} no … cutoff`).toBe(false);
            expect(verdictVi!.endsWith('...'), `${chart.label}:${activeSilo}:${topicSlug} no ... cutoff`).toBe(false);
            expect(verdictVi!).toMatch(/[.!?]$/u);
          }

          if (activeSilo === 'bac-phai-phi-tinh') {
            expect(sc.siloBoundaryNoteVi as string).not.toMatch(ZIWEI_BRIGHTNESS_WORD_RE);
            expect(sc.heroSummaryVi as string).not.toMatch(ZIWEI_BRIGHTNESS_WORD_RE);
            expect(serializedSc, `${chart.label} BP parenthesized/labeled brightness tag`).not.toMatch(
              ZIWEI_BRIGHTNESS_TAG_RE,
            );
            expect(res.contentText, `${chart.label} BP MD brightness tag`).not.toMatch(
              ZIWEI_BRIGHTNESS_TAG_RE,
            );
            const nonBaziMdLines = res.contentText
              .split(/\r?\n/)
              .filter((line) => !line.trimStart().startsWith('- **Bát Tự'))
              .map((line) => {
                if (!line.trimStart().startsWith('|')) return line;
                const cols = line.split('|');
                // Strip the Bát Tự Cross-Check column (index 3) before checking Zi Wei brightness terms
                if (cols.length >= 6) {
                  return [...cols.slice(0, 3), ...cols.slice(4)].join('|');
                }
                return line;
              })
              .join('\n');
            expect(nonBaziMdLines, `${chart.label} BP non-BaZi MD brightness`).not.toMatch(
              ZIWEI_BRIGHTNESS_WORD_RE,
            );
            for (const [slug, topic] of Object.entries(topics)) {
              for (const claim of topic.claims) {
                if (claim.system === 'tuvi-bac-phai') {
                  expect(
                    claim.summaryVi,
                    `${chart.label}:bp:${slug} summary brightness bleed`,
                  ).not.toMatch(ZIWEI_BRIGHTNESS_WORD_RE);
                  expect(
                    claim.explanationVi,
                    `${chart.label}:bp:${slug} explanation brightness bleed`,
                  ).not.toMatch(ZIWEI_BRIGHTNESS_WORD_RE);
                }
              }
            }
          }

          // Verify all resourceUris resolve cleanly via resources/read with zero TB-* bleed
          const uris = sc.resourceUris as string[];
          expect(Array.isArray(uris)).toBe(true);
          expect(uris.length).toBeGreaterThan(0);

          const expectedRulePrefix = activeSilo === 'toan-thu' ? 'vanmenh://rules/TT-' : 'vanmenh://rules/BP-';
          expect(uris.some((u) => u.startsWith(expectedRulePrefix)), `${chart.label}:${activeSilo} has school rules`).toBe(
            true,
          );
          expect(uris.some((u) => u.startsWith('vanmenh://rules/DTS-')), `${chart.label}:${activeSilo} has DTS rules`).toBe(
            true,
          );

          for (const uri of uris) {
            expect(uri, `${chart.label}:${activeSilo} zero TB-* URI bleed`).not.toMatch(
              /vanmenh:\/\/(?:rules|excerpts)\/(?:EX-)?TB/i,
            );
            resetRateLimitStore();
            const rRes = await readMcpResourceHttp(uri, rpcId++);
            expect(rRes.status, `resource ${uri} HTTP 200`).toBe(200);
            expect(rRes.parsed.error, `resource ${uri} no RPC error`).toBeUndefined();
            const text = rRes.parsed.result?.contents?.[0]?.text ?? '';
            const payload = JSON.parse(text) as { verified?: boolean; staticZeroPii?: boolean };
            expect(payload.verified).toBe(true);
            expect(payload.staticZeroPii).toBe(true);
            expect(text, `resource ${uri} zero Nam Phái bleed`).not.toMatch(NAM_PHAI_SCHOOL_BLEED_RE);
          }
        }
      }
    }, 30_000);

    it('maintains compact hoisted baziOverviewVi & <= 160-char clean baziTopicVerdictVi parity on nam-phai and zero brightness bleed in bac-phai compact: false', async () => {
      for (const chart of SYNTHETIC_CHARTS) {
        resetRateLimitStore();
        const namPhaiRes = await callMcpToolHttp(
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
          201,
        );
        expect(namPhaiRes.status).toBe(200);
        expect(namPhaiRes.isError, namPhaiRes.contentText).toBe(false);
        if (chart.label === '1991-m-hue') {
          expect(namPhaiRes.wireBytes).toBeLessThanOrEqual(26_000);
        }
        const npSc = namPhaiRes.structuredContent!;
        expect(npSc.silo).toBe('nam-phai');
        expect(typeof npSc.baziOverviewVi).toBe('string');
        expect((npSc.baziOverviewVi as string).length).toBeGreaterThan(20);
        const npTopics = npSc.topics as Record<
          string,
          { crossCheck: { baziTopicVerdictVi?: string } | null }
        >;
        for (const topicSlug of ['nghe-nghiep', 'tai-dien', 'phu-the', 'theo-nam'] as const) {
          const v = npTopics[topicSlug]?.crossCheck?.baziTopicVerdictVi;
          expect(typeof v === 'string' && v.length > 0).toBe(true);
          expect(v!.length).toBeLessThanOrEqual(160);
          expect(v!.endsWith('…')).toBe(false);
          expect(v!.endsWith('...')).toBe(false);
          expect(v!).toMatch(/[.!?]$/u);
        }
      }

      // bac-phai-phi-tinh with compact: false (full chapters + bazi-zbzq claim + inline excerpts)
      const chart = SYNTHETIC_CHARTS[0]!;
      const bpFullRes = await callMcpToolHttp(
        'get_grounded_reading',
        {
          name: chart.name,
          date: chart.date,
          time: chart.time,
          gender: chart.gender,
          location: chart.location,
          targetYear: chart.targetYear,
          activeSilo: 'bac-phai-phi-tinh',
          topics: ['all'],
          compact: false,
        },
        202,
      );
      expect(bpFullRes.status).toBe(200);
      expect(bpFullRes.isError, bpFullRes.contentText).toBe(false);
      const bpSc = bpFullRes.structuredContent!;
      expect(bpSc.silo).toBe('bac-phai-phi-tinh');
      expect(bpSc.readingMode).toBe('school_chapters');
      expect(JSON.stringify(bpSc)).not.toMatch(NAM_PHAI_SCHOOL_BLEED_RE);
      expect(JSON.stringify(bpSc)).not.toMatch(ZIWEI_BRIGHTNESS_TAG_RE);
      const bpTopics = bpSc.topics as Record<
        string,
        { claims: Array<{ system: string; summaryVi: string; explanationVi: string }> }
      >;
      for (const topic of Object.values(bpTopics)) {
        for (const claim of topic.claims) {
          if (claim.system === 'tuvi-bac-phai') {
            expect(claim.summaryVi).not.toMatch(ZIWEI_BRIGHTNESS_WORD_RE);
            expect(claim.explanationVi).not.toMatch(ZIWEI_BRIGHTNESS_WORD_RE);
          }
        }
      }
    });

    it('enforces safe date_only abstention without fabricating 12 palaces for toan-thu and bac-phai-phi-tinh when birth hour is unknown', async () => {
      const chart = SYNTHETIC_CHARTS[1]!;
      let rpcId = 220;

      for (const activeSilo of ['toan-thu', 'bac-phai-phi-tinh'] as const) {
        for (const unknownVariant of [
          { date: chart.date, gender: chart.gender, location: chart.location },
          {
            date: chart.date,
            time: chart.time,
            hourCertaintyMode: 'UNKNOWN',
            gender: chart.gender,
            location: chart.location,
          },
        ]) {
          resetRateLimitStore();
          const res = await callMcpToolHttp(
            'get_grounded_reading',
            {
              ...unknownVariant,
              targetYear: chart.targetYear,
              activeSilo,
              topics: ['all'],
            },
            rpcId++,
          );
          expect(res.status).toBe(200);
          expect(res.isError, res.contentText).toBe(false);

          const sc = res.structuredContent!;
          expect(sc.hourKnown).toBe(false);
          expect(sc.silo).toBe(activeSilo);
          expect(sc.readingMode).toBe('date_only');
          expect(typeof sc.siloBoundaryNoteVi).toBe('string');

          const serialized = JSON.stringify(sc);
          expect(serialized).not.toMatch(NAM_PHAI_SCHOOL_BLEED_RE);
          expect(serialized).not.toMatch(/Đại\s*Hạn\s+\d+–\d+/i);
          expect(res.contentText).toContain('Abstention Enforced');

          const topics = sc.topics as Record<
            string,
            {
              verdict: string;
              claims: unknown[];
              crossCheck: unknown;
              abstentionVi?: string;
            }
          >;
          for (const topicSlug of GROUNDED_READING_TOPICS) {
            const t = topics[topicSlug]!;
            expect(t.verdict).toBe('thieu_can_cu');
            expect(t.claims).toEqual([]);
            expect(t.crossCheck).toBeNull();
            expect(typeof t.abstentionVi).toBe('string');
            expect(t.abstentionVi!.length).toBeGreaterThan(15);
          }

          const uris = sc.resourceUris as string[];
          expect(uris.length).toBeGreaterThan(0);
          expect(uris.every((u) => !/vanmenh:\/\/(?:rules|excerpts)\/(?:EX-)?TB/i.test(u))).toBe(true);
        }
      }
    });
  });

  describe('Suite 2: inspect_ziwei_detail with include: [phi_tinh] (compact & full + batched dai_han)', () => {
    it('returns 4-transform luuNienSihua, laiNhanCung.theDung, and surfaces both in Markdown across compact: true, compact: false, and batched [phi_tinh, dai_han]', async () => {
      const chart = SYNTHETIC_CHARTS[0]!;
      const variants = [
        { include: ['phi_tinh'], compact: undefined },
        { include: ['phi_tinh'], compact: false },
        { include: ['phi_tinh', 'dai_han'], compact: undefined },
      ] as const;

      let rpcId = 300;
      for (const variant of variants) {
        const res = await callMcpToolHttp(
          'inspect_ziwei_detail',
          {
            name: chart.name,
            date: chart.date,
            time: chart.time,
            gender: chart.gender,
            location: chart.location,
            targetYear: chart.targetYear,
            activeSilo: 'bac-phai-phi-tinh',
            include: [...variant.include],
            ...(variant.compact !== undefined ? { compact: variant.compact } : {}),
          },
          rpcId++,
        );

        expect(res.status).toBe(200);
        expect(res.isError, res.contentText).toBe(false);
        if (variant.compact !== false) {
          expect(res.wireBytes).toBeLessThanOrEqual(28_000);
        }

        const sc = res.structuredContent!;
        const phiTinh = sc.phiTinh as {
          luuNienSihua: Array<{
            transform: string;
            starName: string;
            palaceName: string;
            branchVi: string;
          }>;
          laiNhanCung: {
            palaceName?: string;
            primaryPalaceName?: string;
            theDung: {
              thePalaceName: string;
              thePalaceGroup: string;
              theRoleVi: string;
              noiCungFlightCount: number;
              ngoaiCungFlightCount: number;
              summaryVi: string;
            };
          } | null;
        };

        expect(Array.isArray(phiTinh.luuNienSihua)).toBe(true);
        expect(phiTinh.luuNienSihua).toHaveLength(4);
        const transformNames = phiTinh.luuNienSihua.map((x) => x.transform).sort();
        expect(transformNames).toEqual(['Hóa Khoa', 'Hóa Kỵ', 'Hóa Lộc', 'Hóa Quyền'].sort());
        for (const item of phiTinh.luuNienSihua) {
          expect(typeof item.starName).toBe('string');
          expect(item.starName.length).toBeGreaterThan(0);
          expect(typeof item.palaceName).toBe('string');
          expect(item.palaceName.length).toBeGreaterThan(0);
          expect(typeof item.branchVi).toBe('string');
          expect(item.branchVi.length).toBeGreaterThan(0);
        }

        const theDung = phiTinh.laiNhanCung?.theDung;
        expect(theDung).toBeDefined();
        expect(typeof theDung!.thePalaceName).toBe('string');
        expect(theDung!.thePalaceName.length).toBeGreaterThan(0);
        expect(['LUC_NOI_CUNG', 'LUC_NGOAI_CUNG']).toContain(theDung!.thePalaceGroup);
        expect(typeof theDung!.theRoleVi).toBe('string');
        expect(theDung!.theRoleVi.length).toBeGreaterThan(0);
        expect(theDung!.theRoleVi).toMatch(
          theDung!.thePalaceGroup === 'LUC_NOI_CUNG' ? /Lục Nội/ : /Lục Ngoại/,
        );
        expect(typeof theDung!.noiCungFlightCount).toBe('number');
        expect(Number.isFinite(theDung!.noiCungFlightCount)).toBe(true);
        expect(typeof theDung!.ngoaiCungFlightCount).toBe('number');
        expect(Number.isFinite(theDung!.ngoaiCungFlightCount)).toBe(true);
        expect(theDung!.noiCungFlightCount + theDung!.ngoaiCungFlightCount).toBe(4);
        expect(typeof theDung!.summaryVi).toBe('string');
        expect(theDung!.summaryVi.length).toBeGreaterThan(10);

        // Verify Markdown surfaces BOTH Lưu Niên Tứ Hóa and Thể–Dụng
        expect(res.contentText).toContain('**Lưu Niên Tứ Hóa:**');
        for (const item of phiTinh.luuNienSihua) {
          expect(res.contentText).toContain(`${item.transform}: ${item.starName}`);
        }
        expect(res.contentText).toContain(`**Thể–Dụng (${theDung!.thePalaceName}`);
        expect(res.contentText).toContain(`Nội ${theDung!.noiCungFlightCount}`);
        expect(res.contentText).toContain(`Ngoại ${theDung!.ngoaiCungFlightCount}`);

        if (variant.include.includes('dai_han')) {
          expect(Array.isArray(sc.daiHan)).toBe(true);
          expect(sc.daiHan as unknown[]).toHaveLength(10);
          expect(res.contentText).toContain('## 10 Đại Hạn');
        }
      }
    });
  });

  describe('Suite 3: resources/list & resources/read for vanmenh://rules/{id}', () => {
    it('resolves all curated TT-*, BP-* (catalog & synthesized), and DTS-* rules with verified: true, staticZeroPii: true, and non-empty textVi', async () => {
      const allowedRuleIds = [
        // TT-*
        'TT-Q1-CACH-CUC',
        'TT-Q1-NHAT-NGUYET',
        'TT-TU-HOA',
        'TT-CHU-TINH-MENH',
        'TT-HAN-VAN',
        'TT-HAN-VAN-LN-LOC',
        // BP-* catalog
        'BP-PHI-LNC',
        'BP-PHI-TU-HOA',
        'BP-PHI-NHAP-CUNG',
        'BP-PHI-LOC-KY',
        'BP-PHI-DH-LOC',
        'BP-PHI-DH-KY',
        'BP-PHI-LN-LOC',
        'BP-PHI-LN-KHOA',
        'BP-PHI-LN-KY',
        // BP-* synthesized
        'BP-PHI-LNC-MENH',
        'BP-PHI-QUAN-LOC',
        'BP-PHI-COL-TAI-LK',
        'BP-PHI-MENH-TUHOA',
        // DTS-*
        'DTS-THONG-CAN',
        'DTS-THAN-VUONG-NHUOC',
        'DTS-BENH-DUOC',
        'DTS-THONG-QUAN',
        'DTS-DIEU-HAU',
        'DTS-THUAN-NGHICH',
        'DTS-HANH-VAN',
        'DTS-PHU-THE',
        // Nam Phái prompt hint
        'TB12',
      ] as const;

      let rpcId = 400;
      for (const ruleId of allowedRuleIds) {
        resetRateLimitStore();
        const uri = `vanmenh://rules/${ruleId}`;
        const res = await readMcpResourceHttp(uri, rpcId++);
        expect(res.status, `${uri} HTTP 200`).toBe(200);
        expect(res.parsed.error, `${uri} no RPC error`).toBeUndefined();
        const contents = res.parsed.result?.contents;
        expect(contents, `${uri} contents`).toHaveLength(1);
        expect(contents![0]!.uri).toBe(uri);
        expect(contents![0]!.mimeType).toBe('application/json');

        const parsed = JSON.parse(contents![0]!.text) as {
          kind: string;
          ruleId: string;
          verified: boolean;
          staticZeroPii: boolean;
          textVi: string;
        };
        expect(parsed.kind).toBe('rule');
        expect(parsed.ruleId).toBe(ruleId);
        expect(parsed.verified).toBe(true);
        expect(parsed.staticZeroPii).toBe(true);
        expect(typeof parsed.textVi).toBe('string');
        expect(parsed.textVi.trim().length).toBeGreaterThan(20);
      }
    });

    it('rejects all hard-blocked IDs with JSON-RPC error -32602', async () => {
      const blockedIds = [
        'II.11',
        'II.11.1',
        'II.11.2',
        'TB-II.11.1',
        'TT-II.11',
        'BP-II.11.1',
        'DTS-II.11',
        'BP-PHI-LNC-TAT',
        'BP-PHI-TAT_ACH',
        'BP-PHI-COL-TAT-LK',
        'II.13.3.46',
        'TB-II.13.3.46',
        'III.3.2.16',
        'III.3.2.17',
        'III.3.2.18',
        'TB-III.3.2.16',
        '3.2.16',
        '3.2.17',
        '3.2.18',
        'VM-001',
        'VM-MENH-01',
        'KBR-001',
      ] as const;

      let rpcId = 500;
      for (const blockedId of blockedIds) {
        resetRateLimitStore();
        const uri = `vanmenh://rules/${blockedId}`;
        const res = await readMcpResourceHttp(uri, rpcId++);
        expect(res.status, `${uri} HTTP 200 JSON-RPC error`).toBe(200);
        expect(res.parsed.result, `${uri} must not return result`).toBeUndefined();
        expect(res.parsed.error?.code, `${uri} must reject with -32602`).toBe(-32602);
      }
    });

    it('resources/list exposes TT-*, BP-*, and DTS-* entries and zero blocked IDs', async () => {
      const listRes = await callMcpRpc<{
        result?: { resources: Array<{ uri: string; name: string; mimeType: string }> };
        error?: { code: number; message: string };
      }>('resources/list', undefined, 550);

      expect(listRes.status).toBe(200);
      expect(listRes.parsed.error).toBeUndefined();
      const uris = (listRes.parsed.result?.resources ?? []).map((r) => r.uri);
      expect(uris.some((u) => u.startsWith('vanmenh://rules/TT-'))).toBe(true);
      expect(uris.some((u) => u.startsWith('vanmenh://rules/BP-'))).toBe(true);
      expect(uris.some((u) => u.startsWith('vanmenh://rules/DTS-'))).toBe(true);

      const blockedRe =
        /vanmenh:\/\/(?:rules|excerpts)\/(?:(?:EX-)?(?:TB-|TT-|BP-|DTS-)?II\.11|(?:EX-)?(?:TB-)?II\.13\.3\.46|(?:EX-)?(?:TB-)?III\.3\.2\.1[678]|(?:EX-)?(?:TB-)?3\.2\.1[678]|(?:EX-)?(?:VM|KBR)-|BP-PHI-(?:LNC-|COL-)?TAT)/i;
      for (const uri of uris) {
        expect(uri, `listed resource must never be blocked: ${uri}`).not.toMatch(blockedRe);
      }
    });
  });

  describe('Suite 4: prompts/list & prompts/get for read_full_chart_vi & annual_timing_review', () => {
    it('prompts/list declares optional activeSilo (required: false) on both prompts', async () => {
      const listRes = await callMcpRpc<{
        result?: {
          prompts: Array<{
            name: string;
            arguments: Array<{ name: string; required: boolean }>;
          }>;
        };
      }>('prompts/list', undefined, 600);

      expect(listRes.status).toBe(200);
      const prompts = listRes.parsed.result?.prompts ?? [];
      for (const name of ['read_full_chart_vi', 'annual_timing_review'] as const) {
        const p = prompts.find((item) => item.name === name);
        expect(p, `prompt ${name} missing`).toBeDefined();
        const arg = p!.arguments.find((a) => a.name === 'activeSilo');
        expect(arg, `${name}.arguments.activeSilo missing`).toBeDefined();
        expect(arg!.required).toBe(false);
      }
    });

    it('prompts/get preserves backwards-compatible default text when activeSilo is omitted and tailors instructions + vanmenh://rules/* hints per silo (rejecting invalid activeSilo with -32602)', async () => {
      type PromptGetRes = {
        result?: {
          description: string;
          messages: Array<{ role: string; content: { type: string; text: string } }>;
        };
        error?: { code: number; message: string };
      };

      const baseBirthArgs = {
        date: '1993-05-14',
        time: '09:30',
        gender: 'male',
        location: 'Đà Nẵng',
      };

      // 1. Omitted activeSilo preserves default text
      const defaultRead = await callMcpRpc<PromptGetRes>(
        'prompts/get',
        { name: 'read_full_chart_vi', arguments: baseBirthArgs },
        601,
      );
      expect(defaultRead.status).toBe(200);
      expect(defaultRead.parsed.error).toBeUndefined();
      const defaultReadText = defaultRead.parsed.result?.messages[0]?.content.text ?? '';
      expect(defaultReadText).toContain('theo quy trình 0% bịa đặt');
      expect(defaultReadText).not.toContain('activeSilo:');
      expect(defaultReadText).toContain('vanmenh://excerpts/{id}');

      const defaultAnnual = await callMcpRpc<PromptGetRes>(
        'prompts/get',
        {
          name: 'annual_timing_review',
          arguments: { date: '1993-05-14', time: '09:30', startYear: '2026', endYear: '2030' },
        },
        602,
      );
      expect(defaultAnnual.status).toBe(200);
      expect(defaultAnnual.parsed.error).toBeUndefined();
      const defaultAnnualText = defaultAnnual.parsed.result?.messages[0]?.content.text ?? '';
      expect(defaultAnnualText).toContain('Rà soát vận hạn giai đoạn 2026–2030 (tối đa 12 năm) cho lá số sinh ngày 1993-05-14, giờ 09:30:');
      expect(defaultAnnualText).not.toContain('activeSilo:');

      // 2. Silo-tailored instructions for nam-phai, toan-thu, bac-phai-phi-tinh
      const expectedReadHints: Record<ActiveSiloMode, readonly string[]> = {
        'nam-phai': ['activeSilo: "nam-phai"', 'TB*', 'DTS-*'],
        'toan-thu': ['activeSilo: "toan-thu"', 'vanmenh://rules/TT-*', 'TT-Q1-CACH-CUC', 'vanmenh://rules/DTS-*'],
        'bac-phai-phi-tinh': [
          'activeSilo: "bac-phai-phi-tinh"',
          'laiNhanCung.theDung',
          'luuNienSihua',
          'vanmenh://rules/BP-*',
          'BP-PHI-LNC',
          'vanmenh://rules/DTS-*',
        ],
      };

      const expectedAnnualHints: Record<ActiveSiloMode, readonly string[]> = {
        'nam-phai': ['activeSilo: "nam-phai"', 'vanmenh://rules/TB12', 'vanmenh://rules/DTS-HANH-VAN'],
        'toan-thu': ['activeSilo: "toan-thu"', 'vanmenh://rules/TT-HAN-VAN', 'DTS-HANH-VAN'],
        'bac-phai-phi-tinh': [
          'activeSilo: "bac-phai-phi-tinh"',
          'laiNhanCung.theDung',
          'luuNienSihua',
          'vanmenh://rules/BP-PHI-DH-LOC',
          'BP-PHI-LN-KY',
          'DTS-HANH-VAN',
        ],
      };

      let rpcId = 610;
      for (const silo of ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const) {
        const readRes = await callMcpRpc<PromptGetRes>(
          'prompts/get',
          { name: 'read_full_chart_vi', arguments: { ...baseBirthArgs, activeSilo: silo } },
          rpcId++,
        );
        expect(readRes.status).toBe(200);
        const readText = readRes.parsed.result?.messages[0]?.content.text ?? '';
        for (const hint of expectedReadHints[silo]) {
          expect(readText, `read_full_chart_vi(${silo}) missing ${hint}`).toContain(hint);
        }

        const annualRes = await callMcpRpc<PromptGetRes>(
          'prompts/get',
          {
            name: 'annual_timing_review',
            arguments: { date: '1993-05-14', time: '09:30', startYear: '2026', endYear: '2030', activeSilo: silo },
          },
          rpcId++,
        );
        expect(annualRes.status).toBe(200);
        const annualText = annualRes.parsed.result?.messages[0]?.content.text ?? '';
        for (const hint of expectedAnnualHints[silo]) {
          expect(annualText, `annual_timing_review(${silo}) missing ${hint}`).toContain(hint);
        }
      }

      // 3. Invalid activeSilo rejects with JSON-RPC -32602
      for (const [promptName, badSilo, extraArgs] of [
        ['read_full_chart_vi', 'invalid-school-xyz', baseBirthArgs],
        ['annual_timing_review', 'unknown-school', { date: '1993-05-14', time: '09:30' }],
        ['read_full_chart_vi', 'BOGUS_SILO', baseBirthArgs],
        ['annual_timing_review', 'BOGUS_SILO', { date: '1993-05-14', time: '09:30' }],
      ] as const) {
        const invalidRes = await callMcpRpc<PromptGetRes>(
          'prompts/get',
          { name: promptName, arguments: { ...extraArgs, activeSilo: badSilo } },
          rpcId++,
        );
        expect(invalidRes.status, `${promptName}(${badSilo}) HTTP 200`).toBe(200);
        expect(invalidRes.parsed.result, `${promptName}(${badSilo}) no result`).toBeUndefined();
        expect(invalidRes.parsed.error?.code, `${promptName}(${badSilo}) -32602`).toBe(-32602);
      }
    });
  });

  describe('Suite 5: expertQa.ts Tật Ách / suc-khoe everyday-symbolism suppression symmetry', () => {
    it('suppresses "Ứng tượng đời thường" on topicId: suc-khoe across all 3 silos via direct computeServerExpertAsk and ask_ziwei_master', async () => {
      const chart = SYNTHETIC_CHARTS[0]!;
      let rpcId = 700;

      for (const activeSilo of ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const) {
        const directRes = computeServerExpertAsk({
          birthInput: toValidatedBirthInput(chart, activeSilo),
          rectAnswers: [],
          rectStatus: null,
          topicId: 'suc-khoe',
          questionText: 'Sức khỏe và nhịp sinh hoạt năm 2026 cần lưu ý gì?',
        });
        expect(directRes.ok, `${activeSilo} direct suc-khoe ok`).toBe(true);
        if (!directRes.ok) continue;
        expect(directRes.answer.topicId).toBe('suc-khoe');
        expect(directRes.answer.starAnalysisVi).not.toContain('Ứng tượng đời thường');
        expect(JSON.stringify(directRes.answer)).not.toContain('Ứng tượng đời thường');

        const mcpRes = await callMcpToolHttp(
          'ask_ziwei_master',
          {
            name: chart.name,
            date: chart.date,
            time: chart.time,
            gender: chart.gender,
            location: chart.location,
            targetYear: chart.targetYear,
            activeSilo,
            topic: 'suc-khoe',
            question: 'Sức khỏe và nhịp sinh hoạt năm 2026 cần lưu ý gì?',
          },
          rpcId++,
        );
        expect(mcpRes.status).toBe(200);
        expect(mcpRes.isError, mcpRes.contentText).toBe(false);
        expect(mcpRes.contentText).not.toContain('Ứng tượng đời thường');
        expect(JSON.stringify(mcpRes.structuredContent)).not.toContain('Ứng tượng đời thường');
      }
    });

    it('suppresses "Ứng tượng đời thường" when nam-hien-tai Lưu Niên lands on Tật Ách (across 2020..2031) across all 3 silos, while keeping it on mapped non-health / non-Tật-Ách palaces', async () => {
      const cueStarNames = new Set([
        'Mộc Dục',
        'Đà La',
        'Kình Dương',
        'Cự Môn',
        'Tang Môn',
        'Bạch Hổ',
        'Thiên Mã',
        'Lộc Tồn',
        'Hỏa Tinh',
        'Linh Tinh',
        'Địa Không',
        'Địa Kiếp',
      ]);

      const chart = SYNTHETIC_CHARTS[0]!;
      let tatAchYear: number | null = null;
      for (let year = 2020; year <= 2031; year += 1) {
        const probe = computeServerExpertAskWithContext({
          birthInput: toValidatedBirthInput(chart, 'nam-phai', year),
          rectAnswers: [],
          rectStatus: null,
          topicId: 'nam-hien-tai',
          questionText: `Tổng quan năm ${year} lưu ý gì?`,
        });
        if (probe.ok && probe.answer.evidence.focusPalaces[0]?.palaceName === 'Tật Ách') {
          const tatPal = probe.activeSheet?.palaces.find((p) => p.palaceName === 'Tật Ách');
          const hasMappedCueStar = tatPal
            ? [...tatPal.majorStars, ...tatPal.borrowedMajorStars, ...tatPal.minorStars].some((s) =>
                cueStarNames.has(s.name),
              )
            : false;
          if (hasMappedCueStar) {
            tatAchYear = year;
            break;
          }
        }
      }
      expect(tatAchYear, 'Expected a year in 2020..2031 where Lưu Niên lands on Tật Ách with a mapped cue star').not.toBeNull();

      let rpcId = 750;
      for (const activeSilo of ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const) {
        const directLn = computeServerExpertAsk({
          birthInput: toValidatedBirthInput(chart, activeSilo, tatAchYear!),
          rectAnswers: [],
          rectStatus: null,
          topicId: 'nam-hien-tai',
          questionText: `Tổng quan năm ${tatAchYear} lưu ý gì?`,
        });
        expect(directLn.ok, `${activeSilo} direct nam-hien-tai(${tatAchYear})`).toBe(true);
        if (directLn.ok) {
          expect(directLn.answer.evidence.focusPalaces[0]?.palaceName).toBe('Tật Ách');
          expect(directLn.answer.starAnalysisVi).not.toContain('Ứng tượng đời thường');
          expect(JSON.stringify(directLn.answer)).not.toContain('Ứng tượng đời thường');
        }

        const mcpLn = await callMcpToolHttp(
          'ask_ziwei_master',
          {
            name: chart.name,
            date: chart.date,
            time: chart.time,
            gender: chart.gender,
            location: chart.location,
            targetYear: tatAchYear!,
            activeSilo,
            topic: 'nam-hien-tai',
            question: `Tổng quan năm ${tatAchYear} lưu ý gì?`,
          },
          rpcId++,
        );
        expect(mcpLn.status).toBe(200);
        expect(mcpLn.isError, mcpLn.contentText).toBe(false);
        expect(mcpLn.contentText).not.toContain('Ứng tượng đời thường');
        expect(JSON.stringify(mcpLn.structuredContent)).not.toContain('Ứng tượng đời thường');
      }

      // Verify non-health / non-Tật-Ách topic with a mapped cue star STILL renders everyday symbolism
      let foundCueSample: { chart: SyntheticMcpBirth; topicId: 'cong-danh' | 'tien-bac' } | null = null;
      for (const candidate of SYNTHETIC_CHARTS) {
        for (const topicId of ['cong-danh', 'tien-bac'] as const) {
          const ctx = computeServerExpertAskWithContext({
            birthInput: toValidatedBirthInput(candidate, 'nam-phai'),
            rectAnswers: [],
            rectStatus: null,
            topicId,
            questionText: `Luận ${topicId} năm 2026`,
          });
          if (!ctx.ok || !ctx.activeSheet) continue;
          const palaceName = topicId === 'cong-danh' ? 'Quan Lộc' : 'Tài Bạch';
          const pal = ctx.activeSheet.palaces.find((p) => p.palaceName === palaceName);
          if (!pal) continue;
          const stars = [
            ...(pal.majorStars.length > 0 ? pal.majorStars : pal.borrowedMajorStars),
            ...pal.minorStars,
          ];
          if (stars.some((s) => cueStarNames.has(s.name))) {
            foundCueSample = { chart: candidate, topicId };
            break;
          }
        }
        if (foundCueSample) break;
      }

      expect(foundCueSample, 'Expected a synthetic chart with a mapped cue star in Quan Lộc / Tài Bạch').not.toBeNull();
      const nonHealthRes = computeServerExpertAsk({
        birthInput: toValidatedBirthInput(foundCueSample!.chart, 'nam-phai'),
        rectAnswers: [],
        rectStatus: null,
        topicId: foundCueSample!.topicId,
        questionText: `Luận ${foundCueSample!.topicId} năm 2026`,
      });
      expect(nonHealthRes.ok).toBe(true);
      if (nonHealthRes.ok) {
        const expectedPalace = foundCueSample!.topicId === 'cong-danh' ? 'Quan Lộc' : 'Tài Bạch';
        expect(nonHealthRes.answer.starAnalysisVi).toContain(
          `Ứng tượng đời thường dễ nhận ra tại cung ${expectedPalace}:`,
        );
      }

      const mcpNonHealth = await callMcpToolHttp(
        'ask_ziwei_master',
        {
          name: foundCueSample!.chart.name,
          date: foundCueSample!.chart.date,
          time: foundCueSample!.chart.time,
          gender: foundCueSample!.chart.gender,
          location: foundCueSample!.chart.location,
          targetYear: foundCueSample!.chart.targetYear,
          activeSilo: 'nam-phai',
          topic: foundCueSample!.topicId,
          question: `Luận ${foundCueSample!.topicId} năm 2026`,
        },
        rpcId++,
      );
      expect(mcpNonHealth.status).toBe(200);
      expect(mcpNonHealth.isError, mcpNonHealth.contentText).toBe(false);
      const expectedPalace = foundCueSample!.topicId === 'cong-danh' ? 'Quan Lộc' : 'Tài Bạch';
      expect(String(mcpNonHealth.structuredContent?.starAnalysis ?? '')).toContain(
        `Ứng tượng đời thường dễ nhận ra tại cung ${expectedPalace}:`,
      );
    });
  });

  describe('Suite 6: Gen-14E Judge #4 P1 + P2 Regression Suite', () => {
    const P2_1_CORRUPTION_RE =
      /hệ\s+hệ\s+phái\s+khác|phái\s+hệ\s+phái\s+khác|Lưu\s*Niên\s*(?:\/|–|—|-)\s*Lưu\s*Niên/iu;
    const BP_CORE_MINOR_STARS = new Set(['Tả Phù', 'Tả Phụ', 'Hữu Bật', 'Văn Xương', 'Văn Khúc']);
    const TOAN_THU_NO_BRIGHTNESS_STARS = new Set(['Địa Không', 'Địa Kiếp', 'Lộc Tồn']);

    it('P1-1 & P2-1: compact 5-topic get_grounded_reading on toan-thu and bac-phai-phi-tinh retains >360-char clean prose, Cách Cục/Đại Hạn/Lưu Niên/practical prose, <=26,000 B, and zero P2-1 duplication', async () => {
      let rpcId = 800;
      for (const chart of SYNTHETIC_CHARTS) {
        for (const activeSilo of ['toan-thu', 'bac-phai-phi-tinh'] as const) {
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
              activeSilo,
              topics: ['all'],
            },
            rpcId++,
          );

          expect(res.status).toBe(200);
          expect(res.isError, res.contentText).toBe(false);
          expect(res.wireBytes, `${chart.label}:${activeSilo} wireBytes <= 26000`).toBeLessThanOrEqual(26_000);

          const sc = res.structuredContent!;
          const serializedSc = JSON.stringify(sc);
          expect(serializedSc, `${chart.label}:${activeSilo} JSON P2-1`).not.toMatch(P2_1_CORRUPTION_RE);
          expect(res.contentText, `${chart.label}:${activeSilo} MD P2-1`).not.toMatch(P2_1_CORRUPTION_RE);

          const topics = sc.topics as Record<
            string,
            {
              claims: Array<{ explanationVi: string }>;
              crossCheck: { practicalShiftVi?: string } | null;
            }
          >;

          const allExplanations: string[] = [];
          for (const topicSlug of GROUNDED_READING_TOPICS) {
            const expl = topics[topicSlug]?.claims?.[0]?.explanationVi ?? '';
            expect(
              expl.length,
              `${chart.label}:${activeSilo}:${topicSlug} explanationVi.length > 360`,
            ).toBeGreaterThan(360);
            expect(expl.endsWith('…'), `${chart.label}:${activeSilo}:${topicSlug} no …`).toBe(false);
            expect(expl.endsWith('...'), `${chart.label}:${activeSilo}:${topicSlug} no ...`).toBe(false);
            allExplanations.push(expl);
          }

          const combinedChartProse = allExplanations.join('\n');
          expect(
            combinedChartProse,
            `${chart.label}:${activeSilo} retains Cách Cục / Phi Hóa prose`,
          ).toMatch(/Cách\s+cục|cách\s|Phi\s+Hóa|Lai\s+Nhân|Tứ\s+Hóa/iu);
          expect(
            topics['theo-nam']?.claims?.[0]?.explanationVi ?? '',
            `${chart.label}:${activeSilo}:theo-nam retains Đại Hạn/Đại Vận`,
          ).toMatch(/Đại\s+(?:Hạn|Vận)/iu);
          expect(
            topics['theo-nam']?.claims?.[0]?.explanationVi ?? '',
            `${chart.label}:${activeSilo}:theo-nam retains Lưu Niên`,
          ).toMatch(/Lưu\s+Niên/iu);
          for (const topicSlug of GROUNDED_READING_TOPICS) {
            const expl = topics[topicSlug]?.claims?.[0]?.explanationVi ?? '';
            expect(
              expl,
              `${chart.label}:${activeSilo}:${topicSlug} retains practical implication prose`,
            ).toMatch(/nên|cần|lưu ý|ưu tiên|giữ|hướng|tránh|chủ động|thực tế/iu);
          }
        }
      }
    }, 30_000);

    it('P1-2 & P2-1: cast_ziwei_bazi_chart and inspect_ziwei_detail enforce school purity, minor-star filtering, zero brightness bleed, and <8,000 B wire size across toan-thu and bac-phai-phi-tinh', async () => {
      const chart = SYNTHETIC_CHARTS[0]!;
      let rpcId = 840;

      // 1. cast_ziwei_bazi_chart across all synthetic charts for both non-Nam-Phái silos
      for (const candidate of SYNTHETIC_CHARTS) {
        for (const activeSilo of ['toan-thu', 'bac-phai-phi-tinh'] as const) {
          resetRateLimitStore();
          const castRes = await callMcpToolHttp(
            'cast_ziwei_bazi_chart',
            {
              name: candidate.name,
              date: candidate.date,
              time: candidate.time,
              gender: candidate.gender,
              location: candidate.location,
              targetYear: candidate.targetYear,
              activeSilo,
            },
            rpcId++,
          );

          expect(castRes.status).toBe(200);
          expect(castRes.isError, castRes.contentText).toBe(false);
          expect(castRes.wireBytes, `${candidate.label}:${activeSilo} cast wireBytes < 8000`).toBeLessThan(8_000);

          const sc = castRes.structuredContent!;
          const serializedSc = JSON.stringify(sc);
          expect(serializedSc).not.toContain('Hệ thống đối chiếu Nam Phái');
          expect(serializedSc).not.toMatch(P2_1_CORRUPTION_RE);
          expect(castRes.contentText).not.toMatch(P2_1_CORRUPTION_RE);

          const expectedSystem = activeSilo === 'toan-thu' ? 'tuvi-toan-thu' : 'tuvi-bac-phai';
          const gr = sc.groundedReadings as Record<
            string,
            {
              mode: string;
              verified: boolean;
              hourKnown: boolean;
              abstentionVi?: string;
              claims: Array<{ system: string; summaryVi: string }>;
            }
          >;
          for (const topicSlug of GROUNDED_READING_TOPICS) {
            const entry = gr[topicSlug]!;
            expect(entry.mode).toBe('school_chapters');
            expect(entry.verified).toBe(true);
            expect(entry.hourKnown).toBe(true);
            expect(entry.abstentionVi).toBeUndefined();
            expect(entry.claims[0]?.system).toBe(expectedSystem);
            expect(entry.claims[0]?.summaryVi.length).toBeGreaterThan(10);
          }

          const ziwei = sc.ziwei as {
            patterns: unknown[];
            palaces: Array<{ majorStars: string[]; tuanTriet?: unknown }>;
          };
          if (activeSilo === 'bac-phai-phi-tinh') {
            expect(ziwei.patterns).toEqual([]);
            for (const p of ziwei.palaces) {
              expect(p.tuanTriet).toBeUndefined();
              for (const starLabel of p.majorStars) {
                expect(starLabel).not.toMatch(ZIWEI_BRIGHTNESS_TAG_RE);
                expect(starLabel).not.toMatch(ZIWEI_BRIGHTNESS_WORD_RE);
                expect(starLabel).not.toMatch(/\(\s*\)/);
              }
            }
            expect(castRes.contentText).not.toMatch(ZIWEI_BRIGHTNESS_TAG_RE);
            expect(castRes.contentText).not.toMatch(/\(\s*\)/);
          }
        }
      }

      // 2. inspect_ziwei_detail with include: ['palace:Mệnh', 'minor_stars'] for BOTH compact: true and compact: false
      for (const compact of [true, false] as const) {
        // 2a. bac-phai-phi-tinh
        resetRateLimitStore();
        const bpInspect = await callMcpToolHttp(
          'inspect_ziwei_detail',
          {
            name: chart.name,
            date: chart.date,
            time: chart.time,
            gender: chart.gender,
            location: chart.location,
            targetYear: chart.targetYear,
            activeSilo: 'bac-phai-phi-tinh',
            include: ['palace:Mệnh', 'minor_stars'],
            compact,
          },
          rpcId++,
        );
        expect(bpInspect.status).toBe(200);
        expect(bpInspect.isError, bpInspect.contentText).toBe(false);
        const bpSc = bpInspect.structuredContent!;
        expect(JSON.stringify(bpSc)).not.toMatch(P2_1_CORRUPTION_RE);
        expect(bpInspect.contentText).not.toMatch(P2_1_CORRUPTION_RE);
        expect(bpInspect.contentText).not.toMatch(ZIWEI_BRIGHTNESS_TAG_RE);
        expect(bpInspect.contentText).not.toMatch(/\(\s*\)/);

        const bpPalaces = bpSc.palaces as Array<Record<string, unknown>>;
        expect(bpPalaces).toHaveLength(1);
        const menhPal = bpPalaces[0]!;
        for (const forbiddenKey of [
          'trangSinhStar',
          'thaiTueStar',
          'bacSyStar',
          'tuanTrung',
          'trietLo',
          'tamKhongTypes',
          'tuLinhPresent',
        ] as const) {
          expect(forbiddenKey in menhPal, `BP palace:Mệnh must omit ${forbiddenKey}`).toBe(false);
        }
        for (const listKey of ['majorStars', 'borrowedMajorStars', 'minorStars'] as const) {
          const stars = menhPal[listKey] as Array<Record<string, unknown>>;
          for (const star of stars) {
            expect('brightness' in star, `BP ${listKey}.${String(star.name)} must omit brightness`).toBe(false);
            if (listKey === 'minorStars') {
              expect(BP_CORE_MINOR_STARS.has(String(star.name))).toBe(true);
            }
          }
        }

        const bpMinorRows = bpSc.minorStarsByPalace as Array<Record<string, unknown>>;
        expect(bpMinorRows).toHaveLength(12);
        let bpMinorTotal = 0;
        for (const row of bpMinorRows) {
          for (const forbiddenKey of ['trangSinhStar', 'thaiTueStar', 'bacSyStar'] as const) {
            expect(forbiddenKey in row, `BP minorStarsByPalace must omit ${forbiddenKey}`).toBe(false);
          }
          const stars = row.minorStars as unknown[];
          bpMinorTotal += stars.length;
          for (const s of stars) {
            if (typeof s === 'string') {
              const starName = s.split(':')[0]!.replace(/\([^)]*\)/g, '').trim();
              expect(BP_CORE_MINOR_STARS.has(starName), `unexpected BP minor star ${s}`).toBe(true);
              expect(s).not.toMatch(ZIWEI_BRIGHTNESS_TAG_RE);
              expect(s).not.toMatch(/\(\s*\)/);
            } else {
              const obj = s as Record<string, unknown>;
              expect(BP_CORE_MINOR_STARS.has(String(obj.name))).toBe(true);
              expect('brightness' in obj, `BP minorStars[${String(obj.name)}] must omit brightness`).toBe(false);
            }
          }
        }
        expect(bpMinorTotal, `BP total minor stars across 12 palaces (compact=${String(compact)})`).toBe(4);

        // Verify Requested Palaces Markdown Major Stars column has no brightness word
        for (const line of bpInspect.contentText.split(/\r?\n/)) {
          if (line.startsWith('| **Mệnh**')) {
            const cols = line.split('|');
            expect(cols[3] ?? '').not.toMatch(ZIWEI_BRIGHTNESS_WORD_RE);
            expect(cols[3] ?? '').not.toMatch(/\(\s*\)/);
          }
        }

        // 2b. toan-thu
        resetRateLimitStore();
        const ttInspect = await callMcpToolHttp(
          'inspect_ziwei_detail',
          {
            name: chart.name,
            date: chart.date,
            time: chart.time,
            gender: chart.gender,
            location: chart.location,
            targetYear: chart.targetYear,
            activeSilo: 'toan-thu',
            include: ['palace:Mệnh', 'minor_stars'],
            compact,
          },
          rpcId++,
        );
        expect(ttInspect.status).toBe(200);
        expect(ttInspect.isError, ttInspect.contentText).toBe(false);
        expect(ttInspect.contentText).not.toMatch(
          /(?:Địa\s+Không|Địa\s+Kiếp|Lộc\s+Tồn)\s*\(/iu,
        );

        const ttSc = ttInspect.structuredContent!;
        const ttPalaces = ttSc.palaces as Array<{
          minorStars: Array<{ name: string; brightness?: string | null }>;
        }>;
        for (const s of ttPalaces[0]!.minorStars) {
          if (TOAN_THU_NO_BRIGHTNESS_STARS.has(s.name)) {
            expect(s.brightness ?? null, `TT palace minor star ${s.name} no brightness`).toBeNull();
          }
        }

        const ttMinorRows = ttSc.minorStarsByPalace as Array<{ minorStars: unknown[] }>;
        const seenNoBright = new Set<string>();
        for (const row of ttMinorRows) {
          for (const s of row.minorStars) {
            if (typeof s === 'string') {
              const baseName = s.split(':')[0]!.split('(')[0]!.trim();
              if (TOAN_THU_NO_BRIGHTNESS_STARS.has(baseName)) {
                seenNoBright.add(baseName);
                expect(s, `TT compact minor star ${baseName} must have no (...) brightness`).not.toMatch(
                  /\([^)]*\)/,
                );
              }
            } else {
              const obj = s as { name: string; brightness?: string | null };
              if (TOAN_THU_NO_BRIGHTNESS_STARS.has(obj.name)) {
                seenNoBright.add(obj.name);
                expect(obj.brightness ?? null, `TT minor star ${obj.name} no brightness`).toBeNull();
              }
            }
          }
        }
        expect(seenNoBright.size, 'Expected Địa Không, Địa Kiếp, Lộc Tồn across 12 palaces').toBe(3);
      }
    });

    it('P1-3: toan-thu get_grounded_reading loads KB rules (kbRulesLoaded: true), emits real cung_huong/khac_huong verdicts, and non-empty comparisonSummaryVi in both compact and full modes', async () => {
      let rpcId = 870;
      const observedVerdicts = new Set<string>();
      for (const chart of SYNTHETIC_CHARTS) {
        for (const compact of [true, false] as const) {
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
              activeSilo: 'toan-thu',
              topics: ['all'],
              compact,
            },
            rpcId++,
          );
          expect(res.status).toBe(200);
          expect(res.isError, res.contentText).toBe(false);

          const sc = res.structuredContent!;
          const ver = sc.verification as { kbRulesLoaded?: boolean };
          expect(ver.kbRulesLoaded, `${chart.label} compact=${String(compact)} kbRulesLoaded`).toBe(true);

          const topics = sc.topics as Record<
            string,
            { verdict: string; crossCheck: { comparisonSummaryVi?: string } | null }
          >;
          const verdicts = GROUNDED_READING_TOPICS.map((slug) => topics[slug]?.verdict ?? '');
          for (const v of verdicts) observedVerdicts.add(v);

          // 1993-m-danang has genuinely neutral BaZi direction across topics (matching Web);
          // decisive-BaZi charts (1995-f-hanoi, 1988-m-hcm, 1991-m-hue) must emit real verdicts.
          if (chart.label !== '1993-m-danang') {
            expect(
              verdicts.some((v) => v === 'cung_huong' || v === 'khac_huong'),
              `${chart.label} compact=${String(compact)} must emit real verdicts, got ${JSON.stringify(verdicts)}`,
            ).toBe(true);
            expect(verdicts.every((v) => v === 'thieu_can_cu')).toBe(false);
          }

          for (const slug of GROUNDED_READING_TOPICS) {
            const comp = topics[slug]?.crossCheck?.comparisonSummaryVi;
            expect(
              typeof comp === 'string' && comp.trim().length > 0,
              `${chart.label} compact=${String(compact)} ${slug} non-empty comparisonSummaryVi`,
            ).toBe(true);
          }
        }
      }
      expect(observedVerdicts.has('cung_huong')).toBe(true);
      expect(observedVerdicts.has('khac_huong')).toBe(true);
    }, 30_000);

    it('P2-2: prompts/get enforces -32602 validation across invalid activeSilo/mode/years and strips backticks/quotes via safeArg', async () => {
      type PromptGetRes = {
        result?: {
          description: string;
          messages: Array<{ role: string; content: { type: string; text: string } }>;
        };
        error?: { code: number; message: string };
      };

      const invalidCases: Array<{ label: string; name: string; arguments: Record<string, unknown> }> = [
        {
          label: 'read_full_chart_vi BOGUS_SILO',
          name: 'read_full_chart_vi',
          arguments: { date: '1993-05-14', time: '09:30', activeSilo: 'BOGUS_SILO' },
        },
        {
          label: 'annual_timing_review BOGUS_SILO',
          name: 'annual_timing_review',
          arguments: { date: '1993-05-14', time: '09:30', activeSilo: 'BOGUS_SILO' },
        },
        {
          label: 'compare_relationship_hopban BOGUS_SILO',
          name: 'compare_relationship_hopban',
          arguments: { activeSilo: 'BOGUS_SILO' },
        },
        {
          label: 'compare_relationship_hopban BOGUS_MODE',
          name: 'compare_relationship_hopban',
          arguments: { mode: 'BOGUS_MODE' },
        },
        {
          label: 'compare_relationship_hopban targetYear abc',
          name: 'compare_relationship_hopban',
          arguments: { targetYear: 'abc' },
        },
        {
          label: 'western_vedic_timing targetYear abc',
          name: 'western_vedic_timing',
          arguments: { date: '1993-05-14', time: '09:30', targetYear: 'abc' },
        },
        {
          label: 'annual_timing_review startYear bad',
          name: 'annual_timing_review',
          arguments: { date: '1993-05-14', time: '09:30', startYear: 'bad' },
        },
        {
          label: 'annual_timing_review endYear xyz',
          name: 'annual_timing_review',
          arguments: { date: '1993-05-14', time: '09:30', startYear: '2026', endYear: 'xyz' },
        },
        {
          label: 'annual_timing_review endYear < startYear',
          name: 'annual_timing_review',
          arguments: { date: '1993-05-14', time: '09:30', startYear: '2030', endYear: '2026' },
        },
      ];

      let rpcId = 900;
      for (const tc of invalidCases) {
        const res = await callMcpRpc<PromptGetRes>(
          'prompts/get',
          { name: tc.name, arguments: tc.arguments },
          rpcId++,
        );
        expect(res.status, `${tc.label} HTTP 200`).toBe(200);
        expect(res.parsed.result, `${tc.label} no result`).toBeUndefined();
        expect(res.parsed.error?.code, `${tc.label} -32602`).toBe(-32602);
      }

      const safeRes = await callMcpRpc<PromptGetRes>(
        'prompts/get',
        {
          name: 'read_full_chart_vi',
          arguments: {
            date: '1993-05-14',
            time: '09:30',
            gender: 'male',
            location: 'Hà `Nội"test',
          },
        },
        rpcId++,
      );
      expect(safeRes.status).toBe(200);
      expect(safeRes.parsed.error).toBeUndefined();
      const safeText = safeRes.parsed.result?.messages[0]?.content.text ?? '';
      expect(safeText).toContain('nơi sinh Hà Nộitest');
      expect(safeText).not.toContain('Hà `Nội');
      expect(safeText).not.toContain('Nội"test');
    });

    it('P2-3: 3-topic subset [nghe-nghiep, tai-dien, phu-the] hoists nghe-nghiep into baziOverviewVi and omits its baziTopicVerdictVi across all 3 silos', async () => {
      const chart = SYNTHETIC_CHARTS[0]!;
      let rpcId = 930;

      for (const activeSilo of ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const) {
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
            activeSilo,
            topics: ['nghe-nghiep', 'tai-dien', 'phu-the'],
          },
          rpcId++,
        );
        expect(res.status).toBe(200);
        expect(res.isError, res.contentText).toBe(false);

        const sc = res.structuredContent!;
        expect(typeof sc.baziOverviewVi).toBe('string');
        expect((sc.baziOverviewVi as string).trim().length).toBeGreaterThan(20);

        const topics = sc.topics as Record<
          string,
          { crossCheck: { baziTopicVerdictVi?: string } | null }
        >;
        expect(topics['nghe-nghiep']?.crossCheck?.baziTopicVerdictVi).toBeUndefined();
        for (const keptSlug of ['tai-dien', 'phu-the'] as const) {
          const v = topics[keptSlug]?.crossCheck?.baziTopicVerdictVi;
          expect(
            typeof v === 'string' && v.trim().length > 0,
            `${activeSilo}:${keptSlug} keeps baziTopicVerdictVi`,
          ).toBe(true);
        }
      }
    });

    it('P2-4: get_grounded_reading Markdown renders Bát Tự Overview, Bát Tự Điều Hậu, per-topic verdicts in full-hour mode, and Date-Only 3-Pillar Notes without TT-TU-HOA / BP-PHI-LNC leakage', async () => {
      const chart = SYNTHETIC_CHARTS[0]!;
      let rpcId = 940;
      let sawFullDieuHau = false;

      // Full-hour mode (5-topic compact default) across all 3 silos
      for (const activeSilo of ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const) {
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
            activeSilo,
            topics: ['all'],
          },
          rpcId++,
        );
        expect(res.status).toBe(200);
        expect(res.isError, res.contentText).toBe(false);

        const sc = res.structuredContent!;
        expect(res.contentText).toContain('- **Bát Tự Overview:** ');
        if (typeof sc.baziDieuHauNoteVi === 'string' && sc.baziDieuHauNoteVi.trim().length > 0) {
          sawFullDieuHau = true;
          expect(res.contentText).toContain('- **Bát Tự Điều Hậu:** ');
        }

        const topics = sc.topics as Record<
          string,
          { crossCheck: { baziTopicVerdictVi?: string } | null }
        >;
        for (const slug of ['nghe-nghiep', 'tai-dien', 'phu-the', 'theo-nam'] as const) {
          const verdictVi = topics[slug]?.crossCheck?.baziTopicVerdictVi?.trim();
          expect(typeof verdictVi === 'string' && verdictVi.length > 0).toBe(true);
          expect(res.contentText).toContain(verdictVi!.replace(/\|/g, '/'));
        }
      }
      expect(sawFullDieuHau).toBe(true);

      // date_only mode across toan-thu and bac-phai-phi-tinh
      let sawDateOnlyDieuHau = false;
      for (const activeSilo of ['toan-thu', 'bac-phai-phi-tinh'] as const) {
        resetRateLimitStore();
        const dateOnlyRes = await callMcpToolHttp(
          'get_grounded_reading',
          {
            name: chart.name,
            date: chart.date,
            gender: chart.gender,
            location: chart.location,
            targetYear: chart.targetYear,
            activeSilo,
            topics: ['all'],
          },
          rpcId++,
        );
        expect(dateOnlyRes.status).toBe(200);
        expect(dateOnlyRes.isError, dateOnlyRes.contentText).toBe(false);

        const sc = dateOnlyRes.structuredContent!;
        expect(sc.readingMode).toBe('date_only');
        expect(dateOnlyRes.contentText).toContain('## Date-Only 3-Pillar Notes');
        if (typeof sc.baziDieuHauNoteVi === 'string' && sc.baziDieuHauNoteVi.trim().length > 0) {
          sawDateOnlyDieuHau = true;
          expect(dateOnlyRes.contentText).toContain('- **Bát Tự Điều Hậu:** ');
        }
        expect(dateOnlyRes.contentText).not.toContain('TT-TU-HOA');
        expect(dateOnlyRes.contentText).not.toContain('BP-PHI-LNC');
        const uris = sc.resourceUris as string[];
        expect(uris.some((u) => u.includes('TT-TU-HOA') || u.includes('BP-PHI-LNC'))).toBe(false);
      }
      expect(sawDateOnlyDieuHau).toBe(true);
    });

    it('P2-5: sweep_years omits tieuHanPalaceBranch and tieuHanPalaceName for bac-phai-phi-tinh while preserving both for nam-phai and toan-thu', async () => {
      const chart = SYNTHETIC_CHARTS[0]!;
      let rpcId = 960;

      for (const activeSilo of ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const) {
        resetRateLimitStore();
        const res = await callMcpToolHttp(
          'sweep_years',
          {
            name: chart.name,
            date: chart.date,
            time: chart.time,
            gender: chart.gender,
            location: chart.location,
            startYear: 2025,
            endYear: 2027,
            activeSilo,
          },
          rpcId++,
        );
        expect(res.status).toBe(200);
        expect(res.isError, res.contentText).toBe(false);

        const years = res.structuredContent?.years as Array<{
          year: number;
          ziwei: Record<string, unknown>;
        }>;
        expect(years).toHaveLength(3);
        for (const row of years) {
          expect(typeof row.ziwei.luuNienPalaceName).toBe('string');
          if (activeSilo === 'bac-phai-phi-tinh') {
            expect('tieuHanPalaceBranch' in row.ziwei).toBe(false);
            expect('tieuHanPalaceName' in row.ziwei).toBe(false);
          } else {
            expect(typeof row.ziwei.tieuHanPalaceBranch).toBe('number');
            expect(typeof row.ziwei.tieuHanPalaceName).toBe('string');
            expect((row.ziwei.tieuHanPalaceName as string).length).toBeGreaterThan(0);
          }
        }
      }
    });

    it('P2-6: resources/read rejects all school-prefixed/excerpt/underscore blocked IDs with -32602 (never -32002)', async () => {
      const p26BlockedIds = [
        'TT-II.13.3.46',
        'BP-II.13.3.46',
        'DTS-II.13.3.46',
        'EX-TT-II.13.3.46',
        'TT-III.3.2.16',
        'TT-III.3.2.17',
        'TT-III.3.2.18',
        'TT-3.2.16',
        'EX-TT-II.11.1',
        'TT-II.11.2',
        'TT_II.11.1',
        'BP-II.11.1',
        'DTS-II.11',
      ] as const;

      let rpcId = 970;
      for (const id of p26BlockedIds) {
        for (const kind of ['rules', 'excerpts'] as const) {
          resetRateLimitStore();
          const uri = `vanmenh://${kind}/${id}`;
          const res = await readMcpResourceHttp(uri, rpcId++);
          expect(res.status, `${uri} HTTP 200`).toBe(200);
          expect(res.parsed.result, `${uri} must not return result`).toBeUndefined();
          expect(res.parsed.error?.code, `${uri} must return -32602 (not -32002)`).toBe(-32602);
        }
      }

      // Contrast check: genuine unknown non-blocked ID still returns -32002
      resetRateLimitStore();
      const missingRes = await readMcpResourceHttp('vanmenh://rules/TT-NONEXISTENT-999', rpcId++);
      expect(missingRes.status).toBe(200);
      expect(missingRes.parsed.error?.code).toBe(-32002);
    });
  });
});
