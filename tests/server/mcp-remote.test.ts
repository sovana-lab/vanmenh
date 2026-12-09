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
      result: { protocolVersion: string; serverInfo: { name: string } };
    };
    expect(initJson.result.protocolVersion).toBe('2025-03-26');
    expect(initJson.result.serverInfo.name).toBe('sovana-vanmenh-mcp');

    const notifRes = await mcpHandler.fetch(
      makeRpcRequest({ jsonrpc: '2.0', method: 'notifications/initialized' }),
    );
    expect(notifRes.status).toBe(202);

    const listRes = await mcpHandler.fetch(
      makeRpcRequest({ jsonrpc: '2.0', id: 2, method: 'tools/list' }),
    );
    const listJson = (await listRes.json()) as { result: { tools: Array<{ name: string }> } };
    expect(listJson.result.tools.map((t) => t.name)).toEqual(REMOTE_MCP_TOOLS.map((t) => t.name));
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
