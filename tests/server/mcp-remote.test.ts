import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import mcpHandler from '../../api/agent';
import bundleHandler from '../../api/chart/bundle';
import { REMOTE_MCP_TOOLS } from '../../api/_lib/mcpRemote';
import { resetRateLimitStore } from '../../api/_lib/rateLimit';

function makeRpcRequest(
  payload: Record<string, unknown>,
  extraHeaders: Record<string, string> = {},
): Request {
  return new Request('https://vanmenh-tuvi.vercel.app/api/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      ...extraHeaders,
    },
    body: JSON.stringify(payload),
  });
}

describe('Remote Streamable HTTP MCP Endpoint (/api/mcp)', () => {
  const savedEnv: Record<string, string | undefined> = {};
  const ENV_KEYS = [
    'VANMENH_MCP_API_KEYS',
    'MCP_ANON_RATE_LIMIT_MAX',
    'MCP_KEY_RATE_LIMIT_MAX',
    'MCP_RATE_LIMIT_MAX',
    'RATE_LIMIT_MAX',
    'RATE_LIMIT_WINDOW_MS',
    'TURNSTILE_SECRET',
    'TURNSTILE_HOSTNAMES',
  ] as const;

  beforeEach(() => {
    resetRateLimitStore();
    for (const k of ENV_KEYS) {
      savedEnv[k] = process.env[k];
      delete process.env[k];
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    for (const k of ENV_KEYS) {
      if (savedEnv[k] === undefined) delete process.env[k];
      else process.env[k] = savedEnv[k];
    }
  });

  it('returns discovery metadata on GET and CORS headers on OPTIONS', async () => {
    const optRes = await mcpHandler.fetch(
      new Request('https://vanmenh-tuvi.vercel.app/api/mcp', { method: 'OPTIONS' }),
    );
    expect(optRes.status).toBe(204);
    expect(optRes.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(optRes.headers.get('Access-Control-Allow-Headers')).toContain('Authorization');
    expect(optRes.headers.get('Access-Control-Allow-Headers')).toContain('X-API-Key');

    const getRes = await mcpHandler.fetch(
      new Request('https://vanmenh-tuvi.vercel.app/api/mcp', { method: 'GET' }),
    );
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get('X-MCP-Tier')).toBe('anonymous');
    expect(getRes.headers.get('X-RateLimit-Limit')).toBe('20');
    const data = (await getRes.json()) as { ok: boolean; transport: string; authentication: string };
    expect(data.ok).toBe(true);
    expect(data.transport).toBe('streamable-http');
    expect(data.authentication).toBe('none');
  });

  it('handles initialize, notifications/initialized, and tools/list cleanly', async () => {
    const initRes = await mcpHandler.fetch(
      makeRpcRequest({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
    );
    expect(initRes.status).toBe(200);
    const initJson = (await initRes.json()) as {
      result: { protocolVersion: string; serverInfo: { name: string; version: string } };
    };
    expect(initJson.result.protocolVersion).toBe('2025-06-18');
    expect(initJson.result.serverInfo.name).toBe('sovana-vanmenh-mcp');
    expect(initJson.result.serverInfo.version).toBe('2.0.0');

    const notifRes = await mcpHandler.fetch(
      makeRpcRequest({ jsonrpc: '2.0', method: 'notifications/initialized' }),
    );
    expect(notifRes.status).toBe(202);

    const listRes = await mcpHandler.fetch(
      makeRpcRequest({ jsonrpc: '2.0', id: 2, method: 'tools/list' }),
    );
    const listJson = (await listRes.json()) as { result: { tools: Array<{ name: string }> } };
    expect(listJson.result.tools).toHaveLength(17);
    expect(listJson.result.tools.map((t) => t.name)).toEqual([
      'cast_ziwei_bazi_chart',
      'inspect_ziwei_detail',
      'get_grounded_reading',
      'rectify_birth_hour',
      'sweep_years',
      'ask_ziwei_master',
      'analyze_hop_ban_synastry',
      'cast_liuyao_iching',
      'cast_qimen_chart',
      'resolve_vietnam_location',
      'convert_vietnam_calendar',
      'find_auspicious_dates',
      'cast_western_natal',
      'compute_transits',
      'compute_synastry',
      'compute_profections',
      'cast_vedic_chart',
    ]);
    expect(listJson.result.tools.map((t) => t.name)).toEqual(REMOTE_MCP_TOOLS.map((t) => t.name));
    expect(listJson.result.tools.map((t) => t.name)).not.toContain('manage_dossier');
  });

  it('executes all 7 stateless deterministic Zero-PII tools via tools/call', async () => {
    const callTool = async (id: number, name: string, args: Record<string, unknown>) => {
      const res = await mcpHandler.fetch(
        makeRpcRequest(
          { jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } },
          { 'x-real-ip': `198.51.100.${10 + id}` },
        ),
      );
      expect(res.status).toBe(200);
      const json = (await res.json()) as {
        result: { isError?: boolean; content: Array<{ text: string }>; structuredContent?: Record<string, unknown> };
      };
      expect(json.result.isError, `Tool ${name} returned error: ${json.result.content[0]?.text}`).toBeUndefined();
      expect(json.result.structuredContent).toBeTruthy();
      return json.result.structuredContent!;
    };

    const loc = await callTool(10, 'resolve_vietnam_location', { query: 'Sài Gòn' });
    expect((loc.resolved as { post2025Id?: string }).post2025Id).toBe('tp-ho-chi-minh');

    const cal = await callTool(11, 'convert_vietnam_calendar', {
      year: 2006,
      month: 8,
      day: 31,
      hour: 1,
      minute: 45,
      location: 'Thái Bình',
    });
    expect(cal.mode).toBe('solar_to_lunar');
    expect(typeof cal.sha256).toBe('string');

    const dates = await callTool(12, 'find_auspicious_dates', {
      startDate: '2026-09-01',
      endDate: '2026-09-07',
      activity: 'khai-truong',
      location: 'Hà Nội',
    });
    expect(Array.isArray(dates.topDays)).toBe(true);
    expect(typeof dates.sha256).toBe('string');

    const birthA = {
      name: 'Ada',
      utcIso: '1990-06-15T14:30:00Z',
      latitudeDeg: 51.5074,
      longitudeDeg: -0.1278,
    };
    const birthB = {
      name: 'Grace',
      utcIso: '1992-03-21T08:15:00Z',
      latitudeDeg: 40.7128,
      longitudeDeg: -74.006,
    };

    const natal = await callTool(13, 'cast_western_natal', { birth: birthA });
    expect(natal.contractVersion).toBe('west-v1');
    expect(natal.engine).toBe('sovana-west/0.7.0');
    expect(typeof natal.sha256).toBe('string');

    const transits = await callTool(14, 'compute_transits', {
      natal: birthA,
      transitUtcIso: '2026-12-08T12:00:00Z',
    });
    expect(Array.isArray(transits.transitBodies)).toBe(true);
    expect(typeof transits.sha256).toBe('string');

    const synastry = await callTool(15, 'compute_synastry', {
      personA: birthA,
      personB: birthB,
    });
    expect(Array.isArray(synastry.interAspects)).toBe(true);
    expect(typeof synastry.sha256).toBe('string');

    const prof = await callTool(16, 'compute_profections', {
      birth: birthA,
      targetAge: 36,
    });
    expect(prof.contractVersion).toBe('west-v1');
    const annual = prof.annualProfection as { age: number; profectedHouse: number; lordOfTheYear: string };
    expect(annual.age).toBe(36);
    expect(annual.profectedHouse).toBe(1);
    expect(typeof annual.lordOfTheYear).toBe('string');
    expect(typeof prof.sha256).toBe('string');

    const qimen = await callTool(17, 'cast_qimen_chart', {
      year: 2024,
      month: 12,
      day: 22,
      hour: 10,
      minute: 0,
      location: 'Hà Nội',
      calendarMode: 'VN_UTC7',
      timeMode: 'true-solar',
    });
    expect(qimen.method).toBe('chai_bu');
    expect(qimen.dunType).toBe('yang');
    expect(qimen.solarTermVi).toBe('Đông Chí');
    expect(qimen.juNumber).toBe(4);
    expect(qimen.digest).toBe('afe7969d893b88d46ffa6254f08b4a3dc93c6a5f6001c38bda5404055f84d147');
  });

  it('executes cast_ziwei_bazi_chart via tools/call and returns grounded markdown + structuredContent', async () => {
    const callRes = await mcpHandler.fetch(
      makeRpcRequest({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'cast_ziwei_bazi_chart',
          arguments: {
            name: 'Nguyen Thanh The',
            date: '2006-08-31',
            time: '01:45',
            gender: 'male',
            location: 'Hà Nội',
            targetYear: 2026,
          },
        },
      }),
    );
    expect(callRes.status).toBe(200);
    const callJson = (await callRes.json()) as {
      result: { isError?: boolean; content: Array<{ text: string }>; structuredContent?: Record<string, unknown> };
    };
    expect(callJson.result.isError).toBeUndefined();
    expect(callJson.result.content[0]?.text).toContain('Nguyen Thanh The');
    expect(callJson.result.structuredContent).toBeTruthy();
  });

  it('isolates /api/mcp quota from /api/chart/bundle and enforces anonymous vs API-key tiers', async () => {
    process.env.VANMENH_MCP_API_KEYS = 'vm_live_partner_key_alpha, vm_live_partner_key_beta';
    process.env.MCP_ANON_RATE_LIMIT_MAX = '2';
    process.env.MCP_KEY_RATE_LIMIT_MAX = '5';
    const ip = '198.51.100.42';

    // Exhaust anonymous MCP quota (2 req)
    const r1 = await mcpHandler.fetch(
      makeRpcRequest({ jsonrpc: '2.0', id: 1, method: 'ping' }, { 'x-real-ip': ip }),
    );
    expect(r1.status).toBe(200);
    expect(r1.headers.get('X-MCP-Tier')).toBe('anonymous');
    expect(r1.headers.get('X-RateLimit-Limit')).toBe('2');
    expect(r1.headers.get('X-RateLimit-Remaining')).toBe('1');

    const r2 = await mcpHandler.fetch(
      makeRpcRequest({ jsonrpc: '2.0', id: 2, method: 'ping' }, { 'x-real-ip': ip }),
    );
    expect(r2.status).toBe(200);
    expect(r2.headers.get('X-RateLimit-Remaining')).toBe('0');

    const r3 = await mcpHandler.fetch(
      makeRpcRequest({ jsonrpc: '2.0', id: 3, method: 'ping' }, { 'x-real-ip': ip }),
    );
    expect(r3.status).toBe(429);
    expect(r3.headers.get('X-MCP-Tier')).toBe('anonymous');
    expect(r3.headers.get('X-RateLimit-Limit')).toBe('2');
    expect(r3.headers.get('X-RateLimit-Remaining')).toBe('0');
    expect(Number(r3.headers.get('Retry-After'))).toBeGreaterThanOrEqual(1);

    // Valid API key via Bearer uses separate higher-quota keyspace from the same IP
    const k1 = await mcpHandler.fetch(
      makeRpcRequest(
        { jsonrpc: '2.0', id: 4, method: 'ping' },
        { 'x-real-ip': ip, Authorization: 'Bearer vm_live_partner_key_alpha' },
      ),
    );
    expect(k1.status).toBe(200);
    expect(k1.headers.get('X-MCP-Tier')).toBe('api-key');
    expect(k1.headers.get('X-RateLimit-Limit')).toBe('5');
    expect(k1.headers.get('X-RateLimit-Remaining')).toBe('4');

    // Valid API key via X-API-Key also works
    const k2 = await mcpHandler.fetch(
      makeRpcRequest(
        { jsonrpc: '2.0', id: 5, method: 'ping' },
        { 'x-real-ip': ip, 'X-API-Key': 'vm_live_partner_key_beta' },
      ),
    );
    expect(k2.status).toBe(200);
    expect(k2.headers.get('X-MCP-Tier')).toBe('api-key');
    expect(k2.headers.get('X-RateLimit-Limit')).toBe('5');
    expect(k2.headers.get('X-RateLimit-Remaining')).toBe('4');

    // Invalid API key returns 401 INVALID_API_KEY
    const badKey = await mcpHandler.fetch(
      makeRpcRequest(
        { jsonrpc: '2.0', id: 6, method: 'ping' },
        { 'x-real-ip': ip, Authorization: 'Bearer vm_invalid_key' },
      ),
    );
    expect(badKey.status).toBe(401);
    const badJson = (await badKey.json()) as { error?: { code?: string } };
    expect(badJson.error?.code).toBe('INVALID_API_KEY');
  });

  it('enforces server-side Turnstile on /api/chart/bundle when TURNSTILE_SECRET is configured', async () => {
    process.env.TURNSTILE_SECRET = 'test-bundle-turnstile-secret';
    process.env.TURNSTILE_HOSTNAMES = 'vanmenh.app,vanmenh-tuvi.vercel.app';

    const validBundlePayload = {
      birthInput: {
        name: 'Nguyen Van A',
        gender: 'male',
        year: 1996,
        month: 5,
        day: 15,
        hour: 14,
        minute: 30,
        calendarMode: 'VN_HISTORICAL',
        leapMonthPolicy: 'keep',
        lateZiPolicy: 'next-day',
        birthLocation: 'Hà Nội',
        currentLocation: 'Hà Nội',
        activeSilo: 'nam-phai',
        targetYear: 2026,
        birthTimeMode: 'EXACT_TIME',
        twinPosition: 'SANG',
        hospitalVerifiedHour: true,
        lockedShichenBranch: null,
      },
    };

    const makeBundleReq = (headers: Record<string, string> = {}) =>
      new Request('https://vanmenh-tuvi.vercel.app/api/chart/bundle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://vanmenh-tuvi.vercel.app',
          Host: 'vanmenh-tuvi.vercel.app',
          'x-real-ip': '198.51.100.55',
          ...headers,
        },
        body: JSON.stringify(validBundlePayload),
      });

    // Missing token -> 403 TURNSTILE_REQUIRED
    const missing = await bundleHandler.fetch(makeBundleReq());
    expect(missing.status).toBe(403);
    const missingJson = (await missing.json()) as { error?: { code?: string } };
    expect(missingJson.error?.code).toBe('TURNSTILE_REQUIRED');

    // Wrong action -> 403 TURNSTILE_FAILED
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ success: true, action: 'ai_synthesize', hostname: 'vanmenh.app' }),
          { status: 200 },
        ),
      ),
    );
    const wrongAction = await bundleHandler.fetch(
      makeBundleReq({ 'X-Turnstile-Token': 'wrong-action-token' }),
    );
    expect(wrongAction.status).toBe(403);

    // Valid token -> 200
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ success: true, action: 'chart_bundle', hostname: 'vanmenh-tuvi.vercel.app' }),
          { status: 200 },
        ),
      ),
    );
    const okRes = await bundleHandler.fetch(
      makeBundleReq({ 'X-Turnstile-Token': 'valid-bundle-token' }),
    );
    expect(okRes.status).toBe(200);
  });
});
