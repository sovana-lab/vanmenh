import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import mcpHandler from '../../api/agent.js';
import { executeMcpTool } from '../../api/_lib/mcp/handlers.js';
import { REMOTE_MCP_TOOLS } from '../../api/_lib/mcp/registry.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import { GROUNDED_READING_TOPICS } from '../../shared/contracts/groundedReadingTypes.js';

interface McpHttpToolResult {
  status: number;
  rawText: string;
  wireBytes: number;
  isError: boolean;
  contentText: string;
  contentTextBytes: number;
  structuredContent: Record<string, unknown> | undefined;
  rpcError?: { code: number; message: string };
}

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
    contentTextBytes: Buffer.byteLength(contentText, 'utf8'),
    structuredContent: parsed.result?.structuredContent,
    rpcError: parsed.error,
  };
}

const PERSON_A = {
  name: 'Alpha',
  date: '1990-06-15',
  time: '14:30',
  tzOffsetMinutes: 420,
  latitude: 21.0285,
  longitude: 105.8542,
  location: 'Hà Nội',
};

const PERSON_B = {
  name: 'Beta',
  date: '1992-11-20',
  time: '09:15',
  tzOffsetMinutes: 420,
  latitude: 10.7769,
  longitude: 106.7009,
  location: 'TP. Hồ Chí Minh',
};

describe('Gen-5 MCP v2 48+ Context-Window Discipline & DX Polish Suite', () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  describe('Deliverable 1: compute_synastry Context Diet (default compact <= 14,000 B)', () => {
    it('returns compact payload <= 14,000 B by default without chartA/chartB and restores full chartA/chartB when compact: false', async () => {
      const compactRes = await callMcpToolHttp('compute_synastry', {
        personA: PERSON_A,
        personB: PERSON_B,
      });

      expect(compactRes.status).toBe(200);
      expect(compactRes.isError, compactRes.contentText).toBe(false);
      expect(compactRes.wireBytes).toBeLessThanOrEqual(14_000);

      const sc = compactRes.structuredContent!;
      expect(sc.compact).toBe(true);
      expect(sc.chartA).toBeUndefined();
      expect(sc.chartB).toBeUndefined();
      expect(sc.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(typeof sc.contractVersion).toBe('string');

      const summaryA = sc.personASummary as Record<string, unknown>;
      const summaryB = sc.personBSummary as Record<string, unknown>;
      for (const summary of [summaryA, summaryB]) {
        expect(summary).toBeTruthy();
        expect(typeof summary.utcIso).toBe('string');
        expect(typeof summary.sunSign).toBe('string');
        expect(typeof summary.moonSign).toBe('string');
        expect(typeof summary.ascendantSign).toBe('string');
        expect(typeof summary.bodyCount).toBe('number');
        expect(summary.bodyCount as number).toBeGreaterThanOrEqual(10);
      }

      const compactAspects = sc.interAspects as Array<{ orbDeg?: number; orb?: number }>;
      expect(Array.isArray(compactAspects)).toBe(true);
      expect(compactAspects.length).toBeGreaterThan(0);
      expect(compactAspects.length).toBeLessThanOrEqual(30);
      expect(typeof sc.totalInterAspectsCount).toBe('number');
      expect(sc.totalInterAspectsCount as number).toBeGreaterThanOrEqual(compactAspects.length);

      // Sorted by tightest orb ascending and within 4 degrees
      let prevOrb = -1;
      for (const asp of compactAspects) {
        const orb = typeof asp.orbDeg === 'number' ? asp.orbDeg : Number(asp.orb ?? 0);
        expect(orb).toBeLessThanOrEqual(4.0001);
        expect(orb).toBeGreaterThanOrEqual(prevOrb - 1e-9);
        prevOrb = orb;
      }

      const midpoints = sc.compositeMidpoints as unknown[];
      expect(Array.isArray(midpoints)).toBe(true);
      expect(midpoints.length).toBeLessThanOrEqual(15);

      // Verify outputSchema required keys satisfied in compact mode
      const toolDef = REMOTE_MCP_TOOLS.find((t) => t.name === 'compute_synastry')!;
      for (const reqKey of (toolDef.outputSchema.required ?? []) as string[]) {
        expect(sc[reqKey]).toBeDefined();
      }

      // compact: false restores full lossless chartA, chartB, and full aspect list
      const fullRes = await callMcpToolHttp(
        'compute_synastry',
        {
          personA: PERSON_A,
          personB: PERSON_B,
          compact: false,
        },
        2,
      );
      expect(fullRes.status).toBe(200);
      expect(fullRes.isError, fullRes.contentText).toBe(false);
      const fullSc = fullRes.structuredContent!;
      expect(fullSc.chartA).toBeTruthy();
      expect(fullSc.chartB).toBeTruthy();
      expect(fullSc.sha256).toMatch(/^[a-f0-9]{64}$/);
      const fullAspects = fullSc.interAspects as unknown[];
      expect(Array.isArray(fullAspects)).toBe(true);
      expect(fullAspects.length).toBe(sc.totalInterAspectsCount);
      expect(fullAspects.length).toBeGreaterThan(compactAspects.length);
      expect(fullRes.wireBytes).toBeGreaterThan(compactRes.wireBytes);
    });
  });

  describe('Deliverable 2: get_grounded_reading Context Diet (5-topic default <= 26,000 B + outputSchema)', () => {
    it('declares generalFlipConditionVi in outputSchema and includeExcerpts/compact in inputSchema', () => {
      const def = REMOTE_MCP_TOOLS.find((t) => t.name === 'get_grounded_reading')!;
      const outProps = (def.outputSchema.properties ?? {}) as Record<string, unknown>;
      const inProps = (def.inputSchema.properties ?? {}) as Record<string, unknown>;
      expect(outProps.generalFlipConditionVi).toBeDefined();
      expect(inProps.includeExcerpts).toBeDefined();
      expect(inProps.compact).toBeDefined();
    });

    it('keeps 5-topic default wire size <= 26,000 B with all resourceUris intact, zero text truncation, and supports includeExcerpts override & 1-2 topic inline excerpts', async () => {
      const fiveTopicCharts = [
        { date: '1991-01-12', time: '22:00', gender: 'male', location: 'Huế', targetYear: 2026 },
        { date: '1994-04-18', time: '09:30', gender: 'male', location: 'Hải Phòng', targetYear: 2026 },
      ];

      for (const [idx, birth] of fiveTopicCharts.entries()) {
        const res = await callMcpToolHttp(
          'get_grounded_reading',
          { ...birth, topics: ['all'] },
          10 + idx,
        );
        expect(res.status).toBe(200);
        expect(res.isError, res.contentText).toBe(false);
        expect(res.wireBytes).toBeLessThanOrEqual(26_000);

        const sc = res.structuredContent!;
        const topics = sc.topics as Record<
          string,
          {
            claims: Array<{ summaryVi: string; explanationVi: string }>;
            supportingExcerpts?: unknown[];
          }
        >;
        expect(Object.keys(topics).sort()).toEqual([...GROUNDED_READING_TOPICS].sort());

        let totalClaims = 0;
        for (const topic of Object.values(topics)) {
          for (const claim of topic.claims ?? []) {
            totalClaims += 1;
            expect(claim.explanationVi.length).toBeGreaterThan(50);
            expect(claim.explanationVi.endsWith('…')).toBe(false);
            expect(claim.explanationVi.endsWith('...')).toBe(false);
          }
          // Default >= 3 topics omits inline supportingExcerpts (recoverable via resourceUris)
          expect((topic.supportingExcerpts ?? []).length).toBe(0);
        }
        expect(totalClaims).toBeGreaterThan(0);

        const uris = sc.resourceUris as string[];
        expect(Array.isArray(uris)).toBe(true);
        expect(uris.length).toBeGreaterThan(0);
        expect(uris.every((u) => u.startsWith('vanmenh://excerpts/') || u.startsWith('vanmenh://rules/'))).toBe(
          true,
        );
        expect(res.contentText).toContain('vanmenh://');
      }

      // Explicit includeExcerpts: true override on 5-topic call includes inline supportingExcerpts
      const withExcerpts = await executeMcpTool('get_grounded_reading', {
        date: '1991-01-12',
        time: '22:00',
        gender: 'male',
        location: 'Huế',
        targetYear: 2026,
        topics: ['all'],
        includeExcerpts: true,
      });
      expect(withExcerpts.ok, withExcerpts.ok ? '' : withExcerpts.message).toBe(true);
      if (withExcerpts.ok) {
        const topics = withExcerpts.structuredContent.topics as Record<
          string,
          { supportingExcerpts?: unknown[] }
        >;
        const totalInlineExcerpts = Object.values(topics).reduce(
          (sum, t) => sum + (t.supportingExcerpts?.length ?? 0),
          0,
        );
        expect(totalInlineExcerpts).toBeGreaterThan(0);
      }

      // Focused 1-2 topic default automatically includes inline supportingExcerpts
      const focusedRes = await executeMcpTool('get_grounded_reading', {
        date: '1991-01-12',
        time: '22:00',
        gender: 'male',
        location: 'Huế',
        targetYear: 2026,
        topics: ['nghe-nghiep'],
      });
      expect(focusedRes.ok, focusedRes.ok ? '' : focusedRes.message).toBe(true);
      if (focusedRes.ok) {
        const topics = focusedRes.structuredContent.topics as Record<
          string,
          { supportingExcerpts?: unknown[] }
        >;
        expect((topics['nghe-nghiep']?.supportingExcerpts ?? []).length).toBeGreaterThan(0);
      }
    });
  });

  describe('Deliverable 3a & 3b: inspect_ziwei_detail (<= 28,000 B) & compute_transits (<= 12,000 B)', () => {
    it('keeps 6-slice batched inspect_ziwei_detail default <= 28,000 B and restores incomingPhiTinhByBranch with phiTinhDirection: both or compact: false', async () => {
      const baseArgs = {
        date: '1994-04-18',
        time: '01:45',
        gender: 'male',
        location: 'Hà Nội',
        timeMode: 'true-solar',
        activeSilo: 'nam-phai',
        targetYear: 2026,
        include: [
          'palace:Quan Lộc',
          'minor_stars',
          'dai_han',
          'phi_tinh',
          'bazi_cycles',
          'compare_schools',
        ],
      };

      const defaultRes = await callMcpToolHttp('inspect_ziwei_detail', baseArgs, 20);
      expect(defaultRes.status).toBe(200);
      expect(defaultRes.isError, defaultRes.contentText).toBe(false);
      expect(defaultRes.wireBytes).toBeLessThanOrEqual(28_000);

      const defaultPhi = defaultRes.structuredContent!.phiTinh as {
        outboundPhiTinhByBranch: unknown[];
        incomingPhiTinhByBranch?: unknown[];
      };
      expect(defaultPhi.outboundPhiTinhByBranch).toHaveLength(12);
      expect(defaultPhi.incomingPhiTinhByBranch).toBeUndefined();

      // phiTinhDirection: 'both' restores incomingPhiTinhByBranch
      const bothRes = await executeMcpTool('inspect_ziwei_detail', {
        ...baseArgs,
        phiTinhDirection: 'both',
      });
      expect(bothRes.ok, bothRes.ok ? '' : bothRes.message).toBe(true);
      if (bothRes.ok) {
        const bothPhi = bothRes.structuredContent.phiTinh as { incomingPhiTinhByBranch?: unknown[] };
        expect(bothPhi.incomingPhiTinhByBranch).toHaveLength(12);
      }

      // compact: false also restores incomingPhiTinhByBranch
      const fullRes = await executeMcpTool('inspect_ziwei_detail', {
        ...baseArgs,
        compact: false,
      });
      expect(fullRes.ok, fullRes.ok ? '' : fullRes.message).toBe(true);
      if (fullRes.ok) {
        const fullPhi = fullRes.structuredContent.phiTinh as { incomingPhiTinhByBranch?: unknown[] };
        expect(fullPhi.incomingPhiTinhByBranch).toHaveLength(12);
      }
    });

    it('keeps compute_transits default compact <= 12,000 B and restores full aspect list when compact: false', async () => {
      const compactRes = await callMcpToolHttp(
        'compute_transits',
        {
          natal: PERSON_A,
          transitUtcIso: '2026-09-15T12:00:00Z',
        },
        30,
      );
      expect(compactRes.status).toBe(200);
      expect(compactRes.isError, compactRes.contentText).toBe(false);
      expect(compactRes.wireBytes).toBeLessThanOrEqual(12_000);

      const sc = compactRes.structuredContent!;
      expect(sc.compact).toBe(true);
      expect(sc.sha256).toMatch(/^[a-f0-9]{64}$/);
      const bodies = sc.transitBodies as Array<Record<string, unknown>>;
      expect(Array.isArray(bodies)).toBe(true);
      expect(bodies.length).toBeGreaterThanOrEqual(14);
      expect(typeof bodies[0]!.id).toBe('string');
      expect(typeof bodies[0]!.sign).toBe('string');

      const compactAspects = sc.natalToTransitAspects as Array<{ orbDeg?: number; orb?: number }>;
      expect(Array.isArray(compactAspects)).toBe(true);
      expect(compactAspects.length).toBeGreaterThan(0);
      expect(compactAspects.length).toBeLessThanOrEqual(35);
      expect(typeof sc.totalAspectsCount).toBe('number');
      expect(sc.totalAspectsCount as number).toBeGreaterThan(compactAspects.length);

      for (const asp of compactAspects) {
        const orb = typeof asp.orbDeg === 'number' ? asp.orbDeg : Number(asp.orb ?? 0);
        expect(orb).toBeLessThanOrEqual(3.5001);
      }

      // compact: false restores the full lossless aspect list
      const fullRes = await callMcpToolHttp(
        'compute_transits',
        {
          natal: PERSON_A,
          transitUtcIso: '2026-09-15T12:00:00Z',
          compact: false,
        },
        31,
      );
      expect(fullRes.status).toBe(200);
      expect(fullRes.isError, fullRes.contentText).toBe(false);
      const fullSc = fullRes.structuredContent!;
      const fullAspects = fullSc.natalToTransitAspects as unknown[];
      expect(Array.isArray(fullAspects)).toBe(true);
      expect(fullAspects.length).toBe(sc.totalAspectsCount);
      expect(fullAspects.length).toBeGreaterThan(35);
    });
  });

  describe('Deliverable 3c: Unknown-Hour Safety (ZERO fabricated 3-pillar strength / dungThan)', () => {
    it('cast_ziwei_bazi_chart emits strength: null, dungThan: null, and explicit missing-hour note when time is omitted or UNKNOWN', async () => {
      const cases = [
        { date: '1995-01-15', gender: 'female', location: 'Hà Nội' },
        {
          date: '1995-01-15',
          time: '12:00',
          hourCertaintyMode: 'UNKNOWN',
          gender: 'female',
          location: 'Hà Nội',
        },
      ];

      for (const args of cases) {
        const res = await executeMcpTool('cast_ziwei_bazi_chart', args);
        expect(res.ok, res.ok ? '' : res.message).toBe(true);
        if (!res.ok) continue;

        expect(res.structuredContent.mode).toBe('date_only');
        const bazi = res.structuredContent.bazi as Record<string, unknown>;
        expect(bazi.basis).toBe('DATE_ONLY_3_PILLARS');
        expect(bazi.pillars).toHaveLength(3);
        expect(bazi.strength).toBeNull();
        expect(bazi.dungThan).toBeNull();
        expect(bazi.favorableElements).toEqual([]);
        expect(String(bazi.noteVi ?? bazi.caveatVi ?? '')).toContain('Chưa xác định (thiếu giờ sinh)');

        // Markdown must explicitly note missing birth hour and never fabricate 3-pillar Thân Vượng/Nhược
        expect(res.markdown).toContain('Chưa xác định (thiếu giờ sinh)');
        expect(res.markdown).not.toMatch(/Thân\s+(?:Vượng|Nhược|Cường|Suy)/i);
      }
    });

    it('find_auspicious_dates emits strength: null & dungThan: null with zero 3-pillar dungThan personalization when birth hour is unknown', async () => {
      const cases = [
        { date: '1995-01-15', gender: 'female', location: 'Hà Nội' },
        {
          date: '1995-01-15',
          time: '12:00',
          hourCertaintyMode: 'UNKNOWN',
          gender: 'female',
          location: 'Hà Nội',
        },
      ];

      for (const birth of cases) {
        const res = await executeMcpTool('find_auspicious_dates', {
          startDate: '2026-09-01',
          endDate: '2026-09-07',
          activity: 'khai-truong',
          location: 'Hà Nội',
          birth,
        });
        expect(res.ok, res.ok ? '' : res.message).toBe(true);
        if (!res.ok) continue;

        const pp = res.structuredContent.personalProfile as Record<string, unknown>;
        expect(pp.basis).toBe('DATE_ONLY_3_PILLARS');
        expect(pp.menhBranchVi).toBeNull();
        expect(pp.strength).toBeNull();
        expect(pp.dungThan).toBeNull();
        expect(pp.dungThanElementVi ?? null).toBeNull();
        expect(pp.hyThanElementVi ?? null).toBeNull();
        expect(pp.kyThanElementsVi ?? []).toEqual([]);
        expect(String(pp.noteVi ?? pp.caveatVi ?? '')).toContain('Chưa xác định (thiếu giờ sinh)');
        expect(res.markdown).not.toMatch(/Dụng\s*Thần\s*:\s*(?:Kim|Mộc|Thủy|Hỏa|Thổ)/i);
      }
    });
  });

  describe('Deliverable 4: cast_western_natal Flat vs Nested BirthInputV2 Parity', () => {
    it('returns exact same body count (14) and bit-identical sha256 for flat vs nested with includeAsteroids: false and honors houseSystem/zodiac/options', async () => {
      const flatNoAst = await executeMcpTool('cast_western_natal', {
        ...PERSON_A,
        includeAsteroids: false,
      });
      const nestedNoAst = await executeMcpTool('cast_western_natal', {
        birth: PERSON_A,
        includeAsteroids: false,
      });

      expect(flatNoAst.ok, flatNoAst.ok ? '' : flatNoAst.message).toBe(true);
      expect(nestedNoAst.ok, nestedNoAst.ok ? '' : nestedNoAst.message).toBe(true);
      if (!flatNoAst.ok || !nestedNoAst.ok) return;

      const flatBodies = flatNoAst.structuredContent.bodies as unknown[];
      const nestedBodies = nestedNoAst.structuredContent.bodies as unknown[];
      expect(flatBodies).toHaveLength(14);
      expect(nestedBodies).toHaveLength(14);
      expect(flatNoAst.structuredContent.sha256).toBe(nestedNoAst.structuredContent.sha256);

      // Also verify houseSystem + zodiac + options parity between flat and nested
      const flatOpts = await executeMcpTool('cast_western_natal', {
        ...PERSON_A,
        houseSystem: 'whole_sign',
        zodiac: 'sidereal',
        options: { includeAsteroids: false },
      });
      const nestedOpts = await executeMcpTool('cast_western_natal', {
        birth: PERSON_A,
        houseSystem: 'whole_sign',
        zodiac: 'sidereal',
        options: { includeAsteroids: false },
      });
      expect(flatOpts.ok, flatOpts.ok ? '' : flatOpts.message).toBe(true);
      expect(nestedOpts.ok, nestedOpts.ok ? '' : nestedOpts.message).toBe(true);
      if (!flatOpts.ok || !nestedOpts.ok) return;

      expect(flatOpts.structuredContent.bodies as unknown[]).toHaveLength(14);
      expect(flatOpts.structuredContent.sha256).toBe(nestedOpts.structuredContent.sha256);
      expect(flatOpts.structuredContent.sha256).not.toBe(flatNoAst.structuredContent.sha256);
    });
  });

  describe('Deliverable 5: 2 New Dedicated Prompts (western_vedic_timing & trach_nhat_date_picker) + Registry Parity', () => {
    it('exposes all 6 prompts via prompts/list and returns valid non-empty messages via prompts/get for both new prompts', async () => {
      const listRes = await callMcpRpc<{
        result: { prompts: Array<{ name: string; description: string }> };
      }>('prompts/list', undefined, 50);
      expect(listRes.status).toBe(200);
      const names = listRes.parsed.result.prompts.map((p) => p.name);
      expect(names).toHaveLength(6);
      expect(names).toContain('western_vedic_timing');
      expect(names).toContain('trach_nhat_date_picker');

      // prompts/get: western_vedic_timing
      const wvRes = await callMcpRpc<{
        result?: {
          description: string;
          messages: Array<{ role: string; content: { type: string; text: string } }>;
        };
        error?: { code: number; message: string };
      }>(
        'prompts/get',
        {
          name: 'western_vedic_timing',
          arguments: {
            date: '1990-06-15',
            time: '14:30',
            location: 'Hà Nội',
            targetYear: '2026',
            transitDate: '2026-09-15',
          },
        },
        51,
      );
      expect(wvRes.status).toBe(200);
      expect(wvRes.parsed.error).toBeUndefined();
      const wvText = wvRes.parsed.result?.messages?.[0]?.content?.text ?? '';
      expect(wvText.length).toBeGreaterThan(80);
      expect(wvText).toContain('cast_western_natal');
      expect(wvText).toContain('compute_transits');
      expect(wvText).toContain('compute_profections');
      expect(wvText).toContain('cast_vedic_chart');

      // prompts/get: trach_nhat_date_picker (with args AND with empty args)
      const tnRes = await callMcpRpc<{
        result?: {
          description: string;
          messages: Array<{ role: string; content: { type: string; text: string } }>;
        };
        error?: { code: number; message: string };
      }>(
        'prompts/get',
        {
          name: 'trach_nhat_date_picker',
          arguments: {
            startDate: '2026-09-01',
            endDate: '2026-09-30',
            activity: 'khai-truong',
            location: 'TP. Hồ Chí Minh',
            birthDate: '1995-01-15',
          },
        },
        52,
      );
      expect(tnRes.status).toBe(200);
      expect(tnRes.parsed.error).toBeUndefined();
      const tnText = tnRes.parsed.result?.messages?.[0]?.content?.text ?? '';
      expect(tnText.length).toBeGreaterThan(80);
      expect(tnText).toContain('resolve_vietnam_location');
      expect(tnText).toContain('find_auspicious_dates');

      const tnDefaultRes = await callMcpRpc<{
        result?: {
          messages: Array<{ role: string; content: { type: string; text: string } }>;
        };
        error?: { code: number; message: string };
      }>('prompts/get', { name: 'trach_nhat_date_picker', arguments: {} }, 53);
      expect(tnDefaultRes.status).toBe(200);
      expect(tnDefaultRes.parsed.error).toBeUndefined();
      expect((tnDefaultRes.parsed.result?.messages?.[0]?.content?.text ?? '').length).toBeGreaterThan(50);
    });

    it('exposes Gen-5 compact / phiTinhDirection / includeAsteroids schema properties in REMOTE_MCP_TOOLS', () => {
      const byName = new Map(REMOTE_MCP_TOOLS.map((t) => [t.name, t]));
      const propsOf = (name: string) =>
        ((byName.get(name)?.inputSchema as { properties?: Record<string, unknown> })?.properties ?? {});

      expect(propsOf('compute_synastry').compact).toBeDefined();
      expect(propsOf('compute_transits').compact).toBeDefined();
      expect(propsOf('get_grounded_reading').includeExcerpts).toBeDefined();
      expect(propsOf('get_grounded_reading').compact).toBeDefined();
      expect(propsOf('inspect_ziwei_detail').phiTinhDirection).toBeDefined();
      expect(propsOf('inspect_ziwei_detail').compact).toBeDefined();
      expect(propsOf('cast_western_natal').includeAsteroids).toBeDefined();
    });
  });
});
