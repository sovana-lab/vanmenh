import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import mcpHandler from '../../api/agent.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import {
  MCP_PROMPTS,
  MCP_PROTOCOL_VERSION,
  MCP_SERVER_INFO,
  REMOTE_MCP_TOOLS,
  RESOURCE_TEMPLATES,
} from '../../api/_lib/mcp/registry.js';

function makeMcpPost(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request('https://vanmenh-tuvi.vercel.app/api/mcp', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

describe('Task 4: Streamable HTTP 2025-06-18 Transport Conformance & Telemetry', () => {
  const savedApiKeys = process.env.VANMENH_MCP_API_KEYS;

  beforeEach(() => {
    resetRateLimitStore();
    delete process.env.VANMENH_MCP_API_KEYS;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (savedApiKeys === undefined) delete process.env.VANMENH_MCP_API_KEYS;
    else process.env.VANMENH_MCP_API_KEYS = savedApiKeys;
  });

  it('negotiates 2025-06-18 strictly (including when client proposes older version), declares tools/resources/prompts capabilities, and echoes MCP-Protocol-Version + X-Request-Id', async () => {
    const resDefault = await mcpHandler.fetch(
      makeMcpPost({
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2025-06-18' },
      }),
    );
    expect(resDefault.status).toBe(200);
    expect(resDefault.headers.get('MCP-Protocol-Version')).toBe('2025-06-18');
    expect(resDefault.headers.get('X-Request-Id')).toBeTruthy();

    const jsonDefault = (await resDefault.json()) as {
      result: {
        protocolVersion: string;
        serverInfo: { name: string; version: string };
        capabilities: { tools?: unknown; resources?: unknown; prompts?: unknown };
      };
    };
    expect(jsonDefault.result.protocolVersion).toBe(MCP_PROTOCOL_VERSION);
    expect(jsonDefault.result.serverInfo).toEqual(MCP_SERVER_INFO);
    expect(jsonDefault.result.capabilities.tools).toBeTruthy();
    expect(jsonDefault.result.capabilities.resources).toBeTruthy();
    expect(jsonDefault.result.capabilities.prompts).toBeTruthy();

    // Older client proposing 2025-03-26 receives server-supported 2025-06-18 per MCP spec negotiation
    const resLegacy = await mcpHandler.fetch(
      makeMcpPost(
        {
          jsonrpc: '2.0',
          id: 2,
          method: 'initialize',
          params: { protocolVersion: '2025-03-26' },
        },
        { 'X-Request-Id': 'req-custom-legacy-01' },
      ),
    );
    expect(resLegacy.status).toBe(200);
    expect(resLegacy.headers.get('MCP-Protocol-Version')).toBe('2025-06-18');
    expect(resLegacy.headers.get('X-Request-Id')).toBe('req-custom-legacy-01');
    const jsonLegacy = (await resLegacy.json()) as { result: { protocolVersion: string } };
    expect(jsonLegacy.result.protocolVersion).toBe('2025-06-18');
  });

  it('returns 405 Method Not Allowed on GET Accept: text/event-stream and 200 JSON discovery on regular GET', async () => {
    const sseGet = await mcpHandler.fetch(
      new Request('https://vanmenh-tuvi.vercel.app/api/mcp', {
        method: 'GET',
        headers: { Accept: 'text/event-stream' },
      }),
    );
    expect(sseGet.status).toBe(405);
    expect(sseGet.headers.get('Allow')).toContain('POST');
    expect(sseGet.headers.get('X-Request-Id')).toBeTruthy();

    const normalGet = await mcpHandler.fetch(
      new Request('https://vanmenh-tuvi.vercel.app/api/mcp', {
        method: 'GET',
        headers: { Accept: 'application/json' },
      }),
    );
    expect(normalGet.status).toBe(200);
    const disc = (await normalGet.json()) as {
      ok: boolean;
      protocolVersion: string;
      supportedProtocolVersions: string[];
      transport: string;
      authentication: string;
      tools: Array<{ name: string }>;
      resourceTemplates: Array<{ uriTemplate: string }>;
      prompts: Array<{ name: string }>;
    };
    expect(disc.ok).toBe(true);
    expect(disc.protocolVersion).toBe('2025-06-18');
    expect(disc.supportedProtocolVersions).toEqual(['2025-06-18']);
    expect(disc.transport).toBe('streamable-http');
    expect(disc.authentication).toBe('none');
    expect(disc.tools.map((t) => t.name)).toEqual(REMOTE_MCP_TOOLS.map((t) => t.name));
    expect(disc.resourceTemplates.map((r) => r.uriTemplate)).toEqual(
      RESOURCE_TEMPLATES.map((r) => r.uriTemplate),
    );
    expect(disc.prompts.map((p) => p.name)).toEqual(MCP_PROMPTS.map((p) => p.name));

    // When API keys are configured, discovery reports optional-api-key
    process.env.VANMENH_MCP_API_KEYS = 'vm_test_key_1';
    const keyDiscRes = await mcpHandler.fetch(
      new Request('https://vanmenh-tuvi.vercel.app/api/mcp', { method: 'GET' }),
    );
    const keyDisc = (await keyDiscRes.json()) as { authentication: string };
    expect(keyDisc.authentication).toBe('optional-api-key');
  });

  it('rejects JSON-RPC batch arrays with -32600 per MCP 2025-06-18', async () => {
    const res = await mcpHandler.fetch(
      makeMcpPost([
        { jsonrpc: '2.0', id: 1, method: 'ping' },
        { jsonrpc: '2.0', id: 2, method: 'tools/list' },
      ]),
    );
    expect(res.status).toBe(400);
    const json = (await res.json()) as { error: { code: number; message: string } };
    expect(json.error.code).toBe(-32600);
    expect(json.error.message).toMatch(/batch/i);
  });

  it('supports tools/list (with outputSchema), resources/list, resources/templates/list, resources/read, prompts/list, prompts/get, notifications/*, and ping', async () => {
    const toolsRes = await mcpHandler.fetch(makeMcpPost({ jsonrpc: '2.0', id: 10, method: 'tools/list' }));
    const toolsJson = (await toolsRes.json()) as { result: { tools: Array<{ name: string; outputSchema?: unknown }> } };
    expect(toolsJson.result.tools).toHaveLength(17);
    expect(toolsJson.result.tools.every((t) => Boolean(t.outputSchema))).toBe(true);

    const tplRes = await mcpHandler.fetch(
      makeMcpPost({ jsonrpc: '2.0', id: 11, method: 'resources/templates/list' }),
    );
    const tplJson = (await tplRes.json()) as { result: { resourceTemplates: Array<{ uriTemplate: string }> } };
    expect(tplJson.result.resourceTemplates.map((r) => r.uriTemplate)).toEqual([
      'vanmenh://excerpts/{id}',
      'vanmenh://rules/{id}',
    ]);

    const resListRes = await mcpHandler.fetch(
      makeMcpPost({ jsonrpc: '2.0', id: 12, method: 'resources/list' }),
    );
    const resListJson = (await resListRes.json()) as { result: { resources: Array<{ uri: string }> } };
    expect(resListJson.result.resources.length).toBeGreaterThan(20);

    const readOk = await mcpHandler.fetch(
      makeMcpPost({
        jsonrpc: '2.0',
        id: 13,
        method: 'resources/read',
        params: { uri: 'vanmenh://excerpts/EX-TB-II.14.1' },
      }),
    );
    const readOkJson = (await readOk.json()) as { result: { contents: Array<{ uri: string; mimeType: string; text: string }> } };
    expect(readOkJson.result.contents[0]!.uri).toBe('vanmenh://excerpts/EX-TB-II.14.1');
    expect(readOkJson.result.contents[0]!.mimeType).toBe('application/json');

    const readBlocked = await mcpHandler.fetch(
      makeMcpPost({
        jsonrpc: '2.0',
        id: 14,
        method: 'resources/read',
        params: { uri: 'vanmenh://rules/II.11.2' },
      }),
    );
    const readBlockedJson = (await readBlocked.json()) as { error?: { code: number; message: string } };
    expect(readBlockedJson.error?.code).toBe(-32602);

    const promptsList = await mcpHandler.fetch(
      makeMcpPost({ jsonrpc: '2.0', id: 15, method: 'prompts/list' }),
    );
    const promptsListJson = (await promptsList.json()) as { result: { prompts: Array<{ name: string }> } };
    expect(promptsListJson.result.prompts.map((p) => p.name)).toEqual([
      'read_full_chart_vi',
      'unknown_hour_triage',
      'compare_relationship_hopban',
      'annual_timing_review',
      'western_vedic_timing',
      'trach_nhat_date_picker',
    ]);

    const promptGet = await mcpHandler.fetch(
      makeMcpPost({
        jsonrpc: '2.0',
        id: 16,
        method: 'prompts/get',
        params: { name: 'read_full_chart_vi', arguments: { date: '1994-04-18', time: '09:30' } },
      }),
    );
    const promptGetJson = (await promptGet.json()) as {
      result: { description: string; messages: Array<{ role: string; content: { type: string; text: string } }> };
    };
    expect(promptGetJson.result.messages[0]!.content.text).toContain('inspect_ziwei_detail');

    const notif = await mcpHandler.fetch(
      makeMcpPost({ jsonrpc: '2.0', method: 'notifications/initialized' }),
    );
    expect(notif.status).toBe(202);

    const ping = await mcpHandler.fetch(makeMcpPost({ jsonrpc: '2.0', id: 17, method: 'ping' }));
    expect(ping.status).toBe(200);
    expect((await ping.json()) as Record<string, unknown>).toEqual({ jsonrpc: '2.0', id: 17, result: {} });
  });

  it('emits 1 Zero-PII structured JSON telemetry log per JSON-RPC call with matching X-Request-Id', async () => {
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => undefined);

    const res = await mcpHandler.fetch(
      makeMcpPost(
        {
          jsonrpc: '2.0',
          id: 99,
          method: 'tools/call',
          params: {
            name: 'cast_ziwei_bazi_chart',
            arguments: {
              name: 'Super Secret PII Name',
              date: '1994-04-18',
              time: '09:30',
              location: 'Hải Phòng',
            },
          },
        },
        { 'X-Request-Id': 'req-telemetry-check-99' },
      ),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('X-Request-Id')).toBe('req-telemetry-check-99');

    const mcpLogs = infoSpy.mock.calls
      .map((args) => String(args[0] ?? ''))
      .filter((line) => line.includes('"event":"mcp_rpc"'));
    expect(mcpLogs).toHaveLength(1);

    const logLine = mcpLogs[0]!;
    expect(logLine).not.toContain('Super Secret PII Name');
    expect(logLine).not.toContain('1994-04-18');
    expect(logLine).not.toContain('Hải Phòng');

    const parsed = JSON.parse(logLine) as Record<string, unknown>;
    // Major #7 (CWE-532): telemetry logs server-generated ID, NEVER raw client-supplied X-Request-Id
    expect(parsed.requestId).toMatch(/^mcp_[a-f0-9]{16}$/);
    expect(logLine).not.toContain('req-telemetry-check-99');
    expect(parsed.method).toBe('tools/call');
    expect(parsed.toolName).toBe('cast_ziwei_bazi_chart');
    expect(parsed.protocolVersion).toBe('2025-06-18');
    expect(parsed.status).toBe('ok');
    expect(typeof parsed.durationMs).toBe('number');
  });

  it('hardens transport: rejects unsupported MCP-Protocol-Version header (400), invalid id (-32600), array params/arguments (-32602), and sanitizes unknown tool/requestId in telemetry', async () => {
    const infoSpy = vi.spyOn(console, 'info').mockImplementation(() => undefined);

    // Unsupported explicit MCP-Protocol-Version header -> 400
    const badProto = await mcpHandler.fetch(
      makeMcpPost(
        { jsonrpc: '2.0', id: 1, method: 'ping' },
        { 'MCP-Protocol-Version': '1999-01-01' },
      ),
    );
    expect(badProto.status).toBe(400);

    // Non-string/non-integer JSON-RPC id (object, null, float) -> 400 -32600 with id: null
    for (const invalidId of [{ nested: 1 }, null, 1.5]) {
      const badId = await mcpHandler.fetch(
        makeMcpPost({ jsonrpc: '2.0', id: invalidId, method: 'ping' }),
      );
      expect(badId.status).toBe(400);
      const badIdJson = (await badId.json()) as { id: unknown; error: { code: number } };
      expect(badIdJson.id).toBeNull();
      expect(badIdJson.error.code).toBe(-32600);
    }

    // Missing required prompt argument -> -32602
    const missingPromptArg = await mcpHandler.fetch(
      makeMcpPost({
        jsonrpc: '2.0',
        id: 25,
        method: 'prompts/get',
        params: { name: 'read_full_chart_vi', arguments: { date: '1994-04-18' } },
      }),
    );
    const missingPromptJson = (await missingPromptArg.json()) as { error?: { code: number } };
    expect(missingPromptJson.error?.code).toBe(-32602);

    // Non-scalar prompt argument (object) -> -32602
    const objectPromptArg = await mcpHandler.fetch(
      makeMcpPost({
        jsonrpc: '2.0',
        id: 26,
        method: 'prompts/get',
        params: { name: 'read_full_chart_vi', arguments: { date: {}, time: '09:30' } },
      }),
    );
    const objectPromptJson = (await objectPromptArg.json()) as { error?: { code: number } };
    expect(objectPromptJson.error?.code).toBe(-32602);

    // Non-object params -> -32602
    const badParams = await mcpHandler.fetch(
      makeMcpPost({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: ['not', 'object'] }),
    );
    const badParamsJson = (await badParams.json()) as { error: { code: number } };
    expect(badParamsJson.error.code).toBe(-32602);

    // Non-object tools/call arguments -> -32602
    const badArgs = await mcpHandler.fetch(
      makeMcpPost({
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: { name: 'resolve_vietnam_location', arguments: ['bad'] },
      }),
    );
    const badArgsJson = (await badArgs.json()) as { error: { code: number } };
    expect(badArgsJson.error.code).toBe(-32602);

    // Unsupported 2025-03-26 HTTP header on post-handshake request is rejected with 400 / -32600 (strict 2025-06-18)
    const unsupportedHeader = await mcpHandler.fetch(
      makeMcpPost({ jsonrpc: '2.0', id: 4, method: 'ping' }, {
        'MCP-Protocol-Version': '2025-03-26',
      }),
    );
    expect(unsupportedHeader.status).toBe(400);
    const unsupportedHeaderJson = (await unsupportedHeader.json()) as { error: { code: number } };
    expect(unsupportedHeaderJson.error.code).toBe(-32600);

    // Handshake initialize with newer client MCP-Protocol-Version header negotiates down to 2025-06-18 cleanly
    const initNewerHeader = await mcpHandler.fetch(
      makeMcpPost(
        {
          jsonrpc: '2.0',
          id: 41,
          method: 'initialize',
          params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'mcptry', version: '1.0' } },
        },
        { 'MCP-Protocol-Version': '2025-11-25' },
      ),
    );
    expect(initNewerHeader.status).toBe(200);
    expect(initNewerHeader.headers.get('MCP-Protocol-Version')).toBe('2025-06-18');
    const initNewerJson = (await initNewerHeader.json()) as { result: { protocolVersion: string } };
    expect(initNewerJson.result.protocolVersion).toBe('2025-06-18');

    // Non-string params.protocolVersion on initialize is rejected with -32602
    const badInitProto = await mcpHandler.fetch(
      makeMcpPost(
        { jsonrpc: '2.0', id: 42, method: 'initialize', params: { protocolVersion: { nested: 1 } } },
        { 'MCP-Protocol-Version': '2025-11-25' },
      ),
    );
    expect(badInitProto.status).toBe(200);
    const badInitProtoJson = (await badInitProto.json()) as { error?: { code: number } };
    expect(badInitProtoJson.error?.code).toBe(-32602);

    // CWE-532: unknown toolName and client-supplied PII in X-Request-Id never leak into telemetry logs
    await mcpHandler.fetch(
      makeMcpPost(
        {
          jsonrpc: '2.0',
          id: 5,
          method: 'tools/call',
          params: { name: 'pii_1994-04-18_leak', arguments: {} },
        },
        { 'X-Request-Id': 'secret-dob-1994-04-18' },
      ),
    );
    const allLogs = infoSpy.mock.calls.map((c) => String(c[0] ?? '')).join('\n');
    expect(allLogs).not.toContain('pii_1994-04-18_leak');
    expect(allLogs).not.toContain('secret-dob-1994-04-18');
  });
});
