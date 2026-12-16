import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import mcpHandler from '../../api/agent.js';
import { executeMcpTool } from '../../api/_lib/mcp/handlers.js';
import { REMOTE_MCP_TOOLS } from '../../api/_lib/mcp/registry.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import { GROUNDED_READING_TOPICS } from '../../shared/contracts/groundedReadingTypes.js';

interface McpHttpCallResult {
  status: number;
  rawText: string;
  wireBytes: number;
  isError: boolean;
  contentText: string;
  contentTextBytes: number;
  structuredContent: Record<string, unknown> | undefined;
  rpcError?: { code: number; message: string };
}

async function callMcpHttp(
  toolName: string,
  args: Record<string, unknown>,
  id = 1,
): Promise<McpHttpCallResult> {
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
        method: 'tools/call',
        params: {
          name: toolName,
          arguments: args,
        },
      }),
    }),
  );
  const rawText = await res.text();
  const wireBytes = Buffer.byteLength(rawText, 'utf8');
  const parsed = JSON.parse(rawText) as {
    result?: {
      isError?: boolean;
      content?: Array<{ type: string; text?: string }>;
      structuredContent?: Record<string, unknown>;
    };
    error?: { code: number; message: string };
  };
  const contentText = parsed.result?.content?.[0]?.text ?? '';
  return {
    status: res.status,
    rawText,
    wireBytes,
    isError: Boolean(parsed.result?.isError || parsed.error),
    contentText,
    contentTextBytes: Buffer.byteLength(contentText, 'utf8'),
    structuredContent: parsed.result?.structuredContent,
    rpcError: parsed.error,
  };
}

const RAW_SERDE_PANIC_RE = /unknown field|missing field `|panicked|serde/i;

describe('Gen-4 MCP v2 Platform Mastery Verification Suite', () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  describe('P0 #1: Strict Allowlist Normalization across Western & Vedic WASM tools', () => {
    const birthCivil = {
      name: 'Civil Input',
      date: '1990-06-15',
      time: '14:30',
      tzOffsetMinutes: 420,
      latitude: 21.0285,
      longitude: 105.8542,
      location: 'Hà Nội',
    };

    const birthCivilB = {
      name: 'Civil Partner',
      date: '1992-11-20',
      time: '09:15',
      tzOffsetMinutes: 420,
      latitude: 10.7769,
      longitude: 106.7009,
      location: 'TP. Hồ Chí Minh',
    };

    const birthUtcWithExtraTz = {
      name: 'UTC Input',
      utcIso: '1990-06-15T14:30:00Z',
      tzOffsetMinutes: 0,
      latitudeDeg: 51.5074,
      longitudeDeg: -0.1278,
    };

    const birthUtcWithExtraTzB = {
      name: 'UTC Partner',
      utcIso: '1992-11-20T09:15:00Z',
      tzOffsetMinutes: 0,
      latitudeDeg: 48.8566,
      longitudeDeg: 2.3522,
    };

    it('cast_western_natal accepts both civil BirthInputV2 + tzOffsetMinutes and utcIso + tzOffsetMinutes with zero Rust unknown field errors', async () => {
      const civilNested = await executeMcpTool('cast_western_natal', { birth: birthCivil });
      expect(civilNested.ok, civilNested.ok ? '' : civilNested.message).toBe(true);

      const civilFlat = await executeMcpTool('cast_western_natal', { ...birthCivil });
      expect(civilFlat.ok, civilFlat.ok ? '' : civilFlat.message).toBe(true);

      const utcNested = await executeMcpTool('cast_western_natal', { birth: birthUtcWithExtraTz });
      expect(utcNested.ok, utcNested.ok ? '' : utcNested.message).toBe(true);

      const utcFlat = await executeMcpTool('cast_western_natal', { ...birthUtcWithExtraTz });
      expect(utcFlat.ok, utcFlat.ok ? '' : utcFlat.message).toBe(true);
    });

    it('cast_vedic_chart accepts both civil BirthInputV2 + tzOffsetMinutes and utcIso + tzOffsetMinutes with zero Rust unknown field errors', async () => {
      const civilRes = await executeMcpTool('cast_vedic_chart', {
        ...birthCivil,
        ayanamsa: 'sidereal_lahiri',
      });
      expect(civilRes.ok, civilRes.ok ? '' : civilRes.message).toBe(true);

      const civilCoordsOnly = await executeMcpTool('cast_vedic_chart', {
        date: '1990-06-15',
        time: '14:30',
        tzOffsetMinutes: 420,
        latitude: 21.0285,
        longitude: 105.8542,
        ayanamsa: 'sidereal_lahiri',
      });
      expect(civilCoordsOnly.ok, civilCoordsOnly.ok ? '' : civilCoordsOnly.message).toBe(true);

      const utcRes = await executeMcpTool('cast_vedic_chart', {
        birth: birthUtcWithExtraTz,
        ayanamsa: 'sidereal_lahiri',
      });
      expect(utcRes.ok, utcRes.ok ? '' : utcRes.message).toBe(true);
    });

    it('compute_transits accepts both civil BirthInputV2 + tzOffsetMinutes and utcIso + tzOffsetMinutes with zero Rust unknown field errors', async () => {
      const civilRes = await executeMcpTool('compute_transits', {
        natal: birthCivil,
        transitUtcIso: '2026-09-15T12:00:00Z',
      });
      expect(civilRes.ok, civilRes.ok ? '' : civilRes.message).toBe(true);

      const utcRes = await executeMcpTool('compute_transits', {
        natal: birthUtcWithExtraTz,
        transitUtcIso: '2026-09-15T12:00:00Z',
      });
      expect(utcRes.ok, utcRes.ok ? '' : utcRes.message).toBe(true);
    });

    it('compute_synastry accepts both civil BirthInputV2 + tzOffsetMinutes and utcIso + tzOffsetMinutes in personA/personB', async () => {
      const civilRes = await executeMcpTool('compute_synastry', {
        personA: birthCivil,
        personB: birthCivilB,
      });
      expect(civilRes.ok, civilRes.ok ? '' : civilRes.message).toBe(true);

      const utcRes = await executeMcpTool('compute_synastry', {
        personA: birthUtcWithExtraTz,
        personB: birthUtcWithExtraTzB,
      });
      expect(utcRes.ok, utcRes.ok ? '' : utcRes.message).toBe(true);
    });

    it('compute_profections accepts both civil BirthInputV2 + tzOffsetMinutes and utcIso + tzOffsetMinutes with zero Rust unknown field errors', async () => {
      const civilRes = await executeMcpTool('compute_profections', {
        birth: birthCivil,
        targetAge: 36,
      });
      expect(civilRes.ok, civilRes.ok ? '' : civilRes.message).toBe(true);

      const utcRes = await executeMcpTool('compute_profections', {
        birth: birthUtcWithExtraTz,
        targetAge: 36,
      });
      expect(utcRes.ok, utcRes.ok ? '' : utcRes.message).toBe(true);
    });

    it('malformed inputs without utcIso return clean validation errors (never raw Rust serde panics)', async () => {
      const malformedCalls: Array<[string, Record<string, unknown>]> = [
        ['cast_western_natal', { birth: { date: '2025-02-30', time: '10:00', latitude: 21.0285, longitude: 105.8542 } }],
        ['cast_western_natal', { birth: { latitude: 21.0285, longitude: 105.8542 } }],
        ['compute_transits', { natal: { date: 'invalid-date', time: '12:00' }, transitUtcIso: '2026-09-15T12:00:00Z' }],
        ['compute_synastry', { personA: { date: '1990-06-15' }, personB: birthCivilB }],
        ['compute_profections', { birth: { date: '1990-06-15', time: '99:99', location: 'Hà Nội' }, targetAge: 36 }],
        ['cast_vedic_chart', { date: '2025-02-30', time: '10:00', location: 'Hà Nội' }],
      ];

      for (const [tool, args] of malformedCalls) {
        const res = await executeMcpTool(tool, args);
        expect(res.ok, `Expected validation failure for ${tool} with ${JSON.stringify(args)}`).toBe(false);
        if (!res.ok) {
          expect(res.message.trim().length).toBeGreaterThan(5);
          expect(res.message, `${tool} leaked raw serde panic: ${res.message}`).not.toMatch(RAW_SERDE_PANIC_RE);
        }
      }
    });
  });

  describe('P1 #6: Western Tool Ergonomics Unification', () => {
    it('compute_transits accepts birth alias, flat BirthInputV2, transitDate (default time), and transitDate + transitTime', async () => {
      const viaBirthAlias = await executeMcpTool('compute_transits', {
        birth: {
          date: '1990-06-15',
          time: '14:30',
          tzOffsetMinutes: 420,
          latitude: 21.0285,
          longitude: 105.8542,
        },
        transitDate: '2026-09-15',
      });
      expect(viaBirthAlias.ok, viaBirthAlias.ok ? '' : viaBirthAlias.message).toBe(true);

      const viaBirthAndTime = await executeMcpTool('compute_transits', {
        birth: {
          date: '1990-06-15',
          time: '14:30',
          location: 'Hà Nội',
        },
        transitDate: '2026-09-15',
        transitTime: '18:30',
      });
      expect(viaBirthAndTime.ok, viaBirthAndTime.ok ? '' : viaBirthAndTime.message).toBe(true);

      const viaFlatBirth = await executeMcpTool('compute_transits', {
        date: '1990-06-15',
        time: '14:30',
        tzOffsetMinutes: 420,
        latitude: 21.0285,
        longitude: 105.8542,
        transitDate: '2026-09-15',
      });
      expect(viaFlatBirth.ok, viaFlatBirth.ok ? '' : viaFlatBirth.message).toBe(true);
    });

    it('compute_profections accepts natal alias, flat BirthInputV2, targetDate, and targetYear when targetAge is omitted', async () => {
      const viaNatalAndTargetDateAfterBirthday = await executeMcpTool('compute_profections', {
        natal: {
          date: '1990-06-15',
          time: '14:30',
          tzOffsetMinutes: 420,
          latitude: 21.0285,
          longitude: 105.8542,
        },
        targetDate: '2026-09-15',
      });
      expect(
        viaNatalAndTargetDateAfterBirthday.ok,
        viaNatalAndTargetDateAfterBirthday.ok ? '' : viaNatalAndTargetDateAfterBirthday.message,
      ).toBe(true);

      const viaBirthAndTargetDateBeforeBirthday = await executeMcpTool('compute_profections', {
        birth: {
          date: '1990-06-15',
          time: '14:30',
          tzOffsetMinutes: 420,
          latitude: 21.0285,
          longitude: 105.8542,
        },
        targetDate: '2026-03-01',
      });
      expect(
        viaBirthAndTargetDateBeforeBirthday.ok,
        viaBirthAndTargetDateBeforeBirthday.ok ? '' : viaBirthAndTargetDateBeforeBirthday.message,
      ).toBe(true);

      const viaFlatAndTargetYear = await executeMcpTool('compute_profections', {
        date: '1990-06-15',
        time: '14:30',
        location: 'Hà Nội',
        targetYear: 2026,
      });
      expect(
        viaFlatAndTargetYear.ok,
        viaFlatAndTargetYear.ok ? '' : viaFlatAndTargetYear.message,
      ).toBe(true);

      if (viaNatalAndTargetDateAfterBirthday.ok && viaBirthAndTargetDateBeforeBirthday.ok) {
        const afterAge = (viaNatalAndTargetDateAfterBirthday.structuredContent as Record<string, unknown>).age;
        const beforeAge = (viaBirthAndTargetDateBeforeBirthday.structuredContent as Record<string, unknown>).age;
        if (typeof afterAge === 'number' && typeof beforeAge === 'number') {
          expect(afterAge).toBe(36);
          expect(beforeAge).toBe(35);
        }
      }
    });
  });

  describe('P0 #2 & P1 #3: find_auspicious_dates Renderer Fix & Wire Bloat Discipline', () => {
    it('renders real dates with lunar/truc12/tu28/hoangDaoHours (ZERO ****) and keeps default HTTP payload < 8 KB', async () => {
      const httpRes = await callMcpHttp('find_auspicious_dates', {
        startDate: '2026-09-01',
        endDate: '2026-10-31',
        activity: 'khai-truong',
        location: 'Hà Nội',
      });

      expect(httpRes.status).toBe(200);
      expect(httpRes.isError, httpRes.contentText).toBe(false);
      expect(httpRes.contentText).not.toContain('****');

      const sc = httpRes.structuredContent!;
      const topDays = sc.topDays as Array<{
        date: string;
        lunarDate?: { labelVi?: string };
        truc12?: { nameVi?: string };
        tu28?: { nameVi?: string };
        hoangDaoHours?: unknown[];
      }>;
      expect(Array.isArray(topDays)).toBe(true);
      expect(topDays.length).toBeGreaterThan(0);

      const firstDay = topDays[0]!;
      expect(firstDay.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(httpRes.contentText).toContain(firstDay.date);
      if (firstDay.lunarDate?.labelVi) {
        expect(httpRes.contentText).toContain(firstDay.lunarDate.labelVi);
      }
      if (firstDay.truc12?.nameVi) {
        expect(httpRes.contentText).toContain(firstDay.truc12.nameVi);
      }
      if (firstDay.tu28?.nameVi) {
        expect(httpRes.contentText).toContain(firstDay.tu28.nameVi);
      }
      if (Array.isArray(firstDay.hoangDaoHours) && firstDay.hoangDaoHours.length > 0) {
        expect(httpRes.contentText).toMatch(/Hoàng Đạo|hoàng đạo|giờ tốt/i);
      }

      // Default response omits huge days array and includes rangeSummary + sha256
      expect(sc.days).toBeUndefined();
      expect(sc.sha256).toMatch(/^[a-f0-9]{64}$/);
      expect(sc.rangeSummary).toEqual({
        startDate: '2026-09-01',
        endDate: '2026-10-31',
        scannedDays: 61,
      });

      // Strict wire payload guard (< 8 KB)
      expect(httpRes.wireBytes).toBeLessThan(8_000);
    });

    it('returns full days array when includeAllDays: true is explicitly requested', async () => {
      const res = await executeMcpTool('find_auspicious_dates', {
        startDate: '2026-09-01',
        endDate: '2026-09-10',
        activity: 'khai-truong',
        location: 'Hà Nội',
        includeAllDays: true,
      });
      expect(res.ok, res.ok ? '' : res.message).toBe(true);
      if (!res.ok) return;
      const days = res.structuredContent.days as unknown[];
      expect(Array.isArray(days)).toBe(true);
      expect(days).toHaveLength(10);
      expect(res.structuredContent.rangeSummary).toEqual({
        startDate: '2026-09-01',
        endDate: '2026-09-10',
        scannedDays: 10,
      });
    });
  });

  describe('P1 #4: get_grounded_reading Ergonomics (topics: all/*) & Wire Payload Discipline', () => {
    it('expands topics: ["all"], topics: ["*"], and topics: "all" to all 5 grounded topics', async () => {
      const base = {
        date: '1991-01-12',
        time: '22:00',
        gender: 'male',
        location: 'Huế',
        targetYear: 2026,
      };
      const expectedTopics = [...GROUNDED_READING_TOPICS].sort();

      for (const topicsInput of [['all'], ['*'], 'all'] as const) {
        const res = await executeMcpTool('get_grounded_reading', {
          ...base,
          topics: topicsInput,
        });
        expect(res.ok, res.ok ? '' : res.message).toBe(true);
        if (!res.ok) continue;
        const topics = res.structuredContent.topics as Record<string, unknown>;
        expect(Object.keys(topics).sort()).toEqual(expectedTopics);
      }
    });

    it('keeps full 5-topic HTTP JSON-RPC wire payload <= 35 KB with zero truncation of Vietnamese reading text or resource URIs', async () => {
      const httpRes = await callMcpHttp('get_grounded_reading', {
        date: '1991-01-12',
        time: '22:00',
        gender: 'male',
        location: 'Huế',
        targetYear: 2026,
        topics: ['all'],
      });
      expect(httpRes.status).toBe(200);
      expect(httpRes.isError, httpRes.contentText).toBe(false);
      expect(httpRes.wireBytes).toBeLessThanOrEqual(35_000);

      const sc = httpRes.structuredContent!;
      const topics = sc.topics as Record<
        string,
        {
          claims: Array<{ summaryVi: string; explanationVi: string; flipConditionVi?: string }>;
        }
      >;
      expect(Object.keys(topics).sort()).toEqual([...GROUNDED_READING_TOPICS].sort());

      let checkedClaims = 0;
      for (const topic of Object.values(topics)) {
        for (const claim of topic.claims ?? []) {
          checkedClaims += 1;
          expect(claim.explanationVi.endsWith('…')).toBe(false);
          expect(claim.explanationVi.endsWith('...')).toBe(false);
          expect(claim.explanationVi.length).toBeGreaterThan(50);
        }
      }
      expect(checkedClaims).toBeGreaterThan(0);

      const uris = sc.resourceUris as string[];
      expect(Array.isArray(uris)).toBe(true);
      expect(uris.length).toBeGreaterThan(0);
      expect(uris.every((u) => u.startsWith('vanmenh://excerpts/') || u.startsWith('vanmenh://rules/'))).toBe(true);
      expect(httpRes.contentText).toContain('vanmenh://');
    });
  });

  describe('P1 #5: inspect_ziwei_detail Wire Payload Discipline', () => {
    it('keeps full 6-slice HTTP JSON-RPC wire payload <= 45 KB and content[0].text < 4 KB while retaining lossless slices', async () => {
      const httpRes = await callMcpHttp('inspect_ziwei_detail', {
        date: '2006-08-31',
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
      });

      expect(httpRes.status).toBe(200);
      expect(httpRes.isError, httpRes.contentText).toBe(false);
      expect(httpRes.wireBytes).toBeLessThanOrEqual(45_000);
      expect(httpRes.contentTextBytes).toBeLessThan(4_000);

      const sc = httpRes.structuredContent!;
      expect((sc.verification as Record<string, unknown>).kbRulesLoaded).toBe(false);
      expect(sc.palaces as unknown[]).toHaveLength(1);
      const minorByPalace = sc.minorStarsByPalace as Array<{ minorStars: unknown[] }>;
      expect(minorByPalace).toHaveLength(12);
      expect(minorByPalace.reduce((acc, p) => acc + p.minorStars.length, 0)).toBeGreaterThanOrEqual(80);
      expect(sc.daiHan as unknown[]).toHaveLength(10);
      expect(sc.phiTinh).toBeTruthy();
      expect(sc.baziCycles).toBeTruthy();
      expect(sc.schoolComparison).toBeTruthy();
    });
  });

  describe('P1 #7: rectify_birth_hour Clear Zero-PII Resend Hint', () => {
    const EXPECTED_ZERO_PII_HINT =
      "rectToken is Zero-PII and intentionally stores no birth data; please resend 'date', 'gender', and 'location' alongside 'rectToken' and 'answer'.";

    it('returns the exact Zero-PII resend hint when called with rectToken (with or without answer) and no birth date inputs', async () => {
      const step1 = await executeMcpTool('rectify_birth_hour', {
        date: '1995-01-15',
        gender: 'male',
        location: 'Hà Nội',
      });
      expect(step1.ok).toBe(true);
      if (!step1.ok) return;

      const s1 = step1.structuredContent as {
        rectToken: string;
        nextQuestion: { id: string; options: Array<{ id: string }> };
      };

      const tokenAndAnswerOnly = await executeMcpTool('rectify_birth_hour', {
        rectToken: s1.rectToken,
        answer: {
          questionId: s1.nextQuestion.id,
          optionId: s1.nextQuestion.options[0]!.id,
        },
      });
      expect(tokenAndAnswerOnly.ok).toBe(false);
      if (!tokenAndAnswerOnly.ok) {
        expect(tokenAndAnswerOnly.message).toBe(EXPECTED_ZERO_PII_HINT);
      }

      const tokenOnly = await executeMcpTool('rectify_birth_hour', {
        rectToken: s1.rectToken,
      });
      expect(tokenOnly.ok).toBe(false);
      if (!tokenOnly.ok) {
        expect(tokenOnly.message).toBe(EXPECTED_ZERO_PII_HINT);
      }
    });
  });

  describe('P2 #8: convert_vietnam_calendar (lunar_to_solar) SHA-256 Parity', () => {
    it('emits a deterministic 64-hex sha256 on lunar_to_solar and renders it in Markdown', async () => {
      const args = {
        mode: 'lunar_to_solar',
        year: 2006,
        month: 8,
        day: 8,
        location: 'Hà Nội',
      };
      const res1 = await executeMcpTool('convert_vietnam_calendar', args);
      const res2 = await executeMcpTool('convert_vietnam_calendar', args);

      expect(res1.ok, res1.ok ? '' : res1.message).toBe(true);
      expect(res2.ok, res2.ok ? '' : res2.message).toBe(true);
      if (!res1.ok || !res2.ok) return;

      expect(res1.structuredContent.mode).toBe('lunar_to_solar');
      const sha1 = String(res1.structuredContent.sha256 ?? '');
      const sha2 = String(res2.structuredContent.sha256 ?? '');
      expect(sha1).toMatch(/^[a-f0-9]{64}$/);
      expect(sha1).toBe(sha2);
      expect(res1.markdown).toContain(sha1);
    });
  });

  describe('P2 #9: Registry Schema Parity for New Ergonomics Parameters', () => {
    it('exposes includeAllDays, transitDate/birth, and targetDate/targetYear in REMOTE_MCP_TOOLS inputSchemas', () => {
      const byName = new Map(REMOTE_MCP_TOOLS.map((t) => [t.name, t]));

      const findAuspicious = byName.get('find_auspicious_dates')!;
      const findProps = (findAuspicious.inputSchema as { properties?: Record<string, unknown> }).properties ?? {};
      expect(findProps.includeAllDays).toBeDefined();

      const transits = byName.get('compute_transits')!;
      const transitProps = (transits.inputSchema as { properties?: Record<string, unknown> }).properties ?? {};
      expect(transitProps.birth).toBeDefined();
      expect(transitProps.transitDate).toBeDefined();

      const profections = byName.get('compute_profections')!;
      const profProps = (profections.inputSchema as { properties?: Record<string, unknown> }).properties ?? {};
      expect(profProps.natal).toBeDefined();
      expect(profProps.targetDate).toBeDefined();
      expect(profProps.targetYear).toBeDefined();
    });
  });
});
