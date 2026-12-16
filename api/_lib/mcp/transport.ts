/**
 * Streamable HTTP MCP Transport (2025-06-18 default, 2025-03-26 legacy compat).
 * Stateless, Zero-PII, bounded 24 KB body cap, timing-safe optional API key auth,
 * Upstash/in-memory rate limiting, and per-call structured JSON telemetry with X-Request-Id.
 */
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { API_SECURITY_HEADERS, errorResponse, getClientIp } from '../http.js';
import { evaluateRateLimitAsync } from '../rateLimit.js';
import { executeMcpTool } from './handlers.js';
import {
  MCP_ENDPOINT_URL,
  MCP_INSTRUCTIONS,
  MCP_PROMPTS,
  MCP_PROTOCOL_VERSION,
  MCP_SERVER_INFO,
  MCP_SUPPORTED_PROTOCOL_VERSIONS,
  REMOTE_MCP_TOOLS,
  RESOURCE_TEMPLATES,
  getPromptMessages,
  type SupportedMcpProtocolVersion,
} from './registry.js';
import { listStaticResources, readCuratedResource } from './resources.js';
import { emitMcpTelemetry } from './telemetry.js';

const MAX_MCP_BODY_BYTES = 24 * 1024;
const ALLOWED_HTTP_METHODS = 'POST, GET, HEAD, DELETE, OPTIONS';

const BASE_CORS_HEADERS: Readonly<Record<string, string>> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version, Authorization, X-API-Key, X-Request-Id',
  'Access-Control-Expose-Headers':
    'Mcp-Session-Id, MCP-Protocol-Version, X-Request-Id, X-RateLimit-Limit, X-RateLimit-Remaining, X-MCP-Tier, Retry-After',
  'Access-Control-Max-Age': '86400',
  'Cache-Control': API_SECURITY_HEADERS['Cache-Control']!,
  Pragma: API_SECURITY_HEADERS['Pragma']!,
  'X-Content-Type-Options': API_SECURITY_HEADERS['X-Content-Type-Options']!,
  'X-Frame-Options': API_SECURITY_HEADERS['X-Frame-Options']!,
  'Referrer-Policy': API_SECURITY_HEADERS['Referrer-Policy']!,
  'X-Robots-Tag': API_SECURITY_HEADERS['X-Robots-Tag']!,
};

function sanitizeRpcEcho(raw: string, maxLen = 64): string {
  const cleaned = raw.replace(/[\u0000-\u001F\u007F-\u009F<>`[\]]/gu, '').trim().slice(0, maxLen);
  return cleaned || '(empty)';
}

function resolveRequestId(request: Request): string {
  const incoming = request.headers.get('x-request-id');
  if (incoming) {
    const cleaned = incoming.replace(/[^A-Za-z0-9._:-]/g, '').slice(0, 64);
    if (cleaned) return cleaned;
  }
  return `mcp_${randomUUID().replace(/-/g, '').slice(0, 16)}`;
}

function negotiateProtocolVersion(requested: unknown): SupportedMcpProtocolVersion {
  if (requested === '2025-03-26') return '2025-03-26';
  return MCP_PROTOCOL_VERSION;
}

function sha256Buffer(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

function parsePositiveIntEnv(name: string): number | null {
  const raw = process.env[name];
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

function getConfiguredApiKeys(): string[] {
  return (process.env.VANMENH_MCP_API_KEYS ?? '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
}

function extractPresentedApiKey(request: Request): { provided: boolean; token: string } {
  const xApiKey = request.headers.get('x-api-key');
  if (xApiKey !== null) {
    return { provided: true, token: xApiKey.trim() };
  }
  const auth = request.headers.get('authorization');
  if (auth !== null) {
    const match = /^bearer\s+(.+)$/i.exec(auth.trim());
    return { provided: true, token: match ? match[1]!.trim() : '' };
  }
  return { provided: false, token: '' };
}

type McpAuthResult =
  | { ok: true; tier: 'anonymous'; subjectKey: string; maxRequests: number; keysConfigured: boolean }
  | { ok: true; tier: 'api-key'; subjectKey: string; maxRequests: number; keysConfigured: boolean }
  | { ok: false; response: Response };

function resolveMcpAuthAndQuota(
  request: Request,
  baseHeaders: Readonly<Record<string, string>>,
): McpAuthResult {
  const configuredKeys = getConfiguredApiKeys();
  const presented = extractPresentedApiKey(request);

  if (configuredKeys.length > 0 && presented.provided) {
    if (presented.token) {
      const candidateHash = sha256Buffer(presented.token);
      for (const validKey of configuredKeys) {
        const validHash = sha256Buffer(validKey);
        if (timingSafeEqual(candidateHash, validHash)) {
          const keyMax = parsePositiveIntEnv('MCP_KEY_RATE_LIMIT_MAX') ?? 120;
          return {
            ok: true,
            tier: 'api-key',
            subjectKey: `mcp:key:${validHash.toString('hex').slice(0, 16)}`,
            maxRequests: keyMax,
            keysConfigured: true,
          };
        }
      }
    }
    return {
      ok: false,
      response: errorResponse(401, 'INVALID_API_KEY', 'API key không hợp lệ.', baseHeaders),
    };
  }

  const anonMax =
    parsePositiveIntEnv('MCP_ANON_RATE_LIMIT_MAX') ??
    parsePositiveIntEnv('MCP_RATE_LIMIT_MAX') ??
    parsePositiveIntEnv('RATE_LIMIT_MAX') ??
    20;

  return {
    ok: true,
    tier: 'anonymous',
    subjectKey: `mcp:anon:${getClientIp(request)}`,
    maxRequests: anonMax,
    keysConfigured: configuredKeys.length > 0,
  };
}

type RawBodyParseResult =
  | { ok: true; parsed: unknown }
  | { ok: false; httpStatus: 400 | 413; rpcCode: -32700 | -32600; message: string };

async function readRawJsonValue(request: Request, maxBytes: number): Promise<RawBodyParseResult> {
  const contentLengthRaw = request.headers.get('content-length');
  if (contentLengthRaw !== null) {
    const declaredLen = Number(contentLengthRaw);
    if (Number.isFinite(declaredLen) && declaredLen > maxBytes) {
      return {
        ok: false,
        httpStatus: 413,
        rpcCode: -32600,
        message: 'Request payload too large (max 24 KB).',
      };
    }
  }

  if (!request.body) {
    return {
      ok: false,
      httpStatus: 400,
      rpcCode: -32700,
      message: 'Empty JSON-RPC request body.',
    };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel().catch(() => undefined);
          return {
            ok: false,
            httpStatus: 413,
            rpcCode: -32600,
            message: 'Request payload too large (max 24 KB).',
          };
        }
        chunks.push(value);
      }
    }
  } catch {
    return {
      ok: false,
      httpStatus: 400,
      rpcCode: -32700,
      message: 'Unable to read JSON-RPC request stream.',
    };
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const text = new TextDecoder('utf-8', { fatal: false }).decode(combined).trim();
  if (!text) {
    return {
      ok: false,
      httpStatus: 400,
      rpcCode: -32700,
      message: 'Empty JSON-RPC request body.',
    };
  }

  try {
    return { ok: true, parsed: JSON.parse(text) };
  } catch {
    return {
      ok: false,
      httpStatus: 400,
      rpcCode: -32700,
      message: 'Invalid JSON-RPC request body.',
    };
  }
}

function buildHeaders(
  protocolVersion: SupportedMcpProtocolVersion,
  requestId: string,
  extra?: Readonly<Record<string, string>>,
): Record<string, string> {
  return {
    ...BASE_CORS_HEADERS,
    'MCP-Protocol-Version': protocolVersion,
    'X-Request-Id': requestId,
    ...(extra ?? {}),
  };
}

function rpcJson(
  body: unknown,
  status: number,
  headers: Readonly<Record<string, string>>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...headers,
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

function rpcError(
  id: unknown,
  code: number,
  message: string,
  httpStatus: number,
  headers: Readonly<Record<string, string>>,
): Response {
  return rpcJson(
    {
      jsonrpc: '2.0',
      id: id ?? null,
      error: { code, message },
    },
    httpStatus,
    headers,
  );
}

export async function handleRemoteMcp(request: Request): Promise<Response> {
  const startedAt = Date.now();
  const requestId = resolveRequestId(request);
  const headerProto = negotiateProtocolVersion(request.headers.get('mcp-protocol-version'));

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: buildHeaders(headerProto, requestId),
    });
  }

  const auth = resolveMcpAuthAndQuota(request, buildHeaders(headerProto, requestId));
  if (!auth.ok) {
    return auth.response;
  }

  const windowMs =
    parsePositiveIntEnv('MCP_RATE_LIMIT_WINDOW_MS') ??
    parsePositiveIntEnv('RATE_LIMIT_WINDOW_MS') ??
    60_000;

  const rateEval = await evaluateRateLimitAsync(request, 'remote-mcp', {
    envMaxKey: '__MCP_EXPLICIT_MAX__',
    envWindowKey: '__MCP_EXPLICIT_WINDOW__',
    maxRequests: auth.maxRequests,
    windowMs,
    subjectKey: auth.subjectKey,
    extraHeaders: buildHeaders(headerProto, requestId, { 'X-MCP-Tier': auth.tier }),
  });
  if (rateEval.limited) return rateEval.limited;

  const tierHeaders: Record<string, string> = {
    'X-RateLimit-Limit': String(rateEval.limit),
    'X-RateLimit-Remaining': String(rateEval.remaining),
    'X-MCP-Tier': auth.tier,
  };

  if (request.method === 'DELETE') {
    return new Response(null, {
      status: 204,
      headers: buildHeaders(headerProto, requestId, tierHeaders),
    });
  }

  if (request.method === 'HEAD') {
    return new Response(null, {
      status: 200,
      headers: buildHeaders(headerProto, requestId, tierHeaders),
    });
  }

  if (request.method === 'GET') {
    const accept = (request.headers.get('accept') ?? '').toLowerCase();
    // MCP 2025-06-18: stateless servers without SSE streams MUST return 405 on GET Accept: text/event-stream
    if (accept.includes('text/event-stream')) {
      return rpcJson(
        {
          error: {
            code: 'SSE_NOT_SUPPORTED',
            message:
              'This Remote MCP endpoint is stateless Streamable HTTP and does not open server-initiated SSE streams. Use POST /api/mcp for JSON-RPC 2.0 requests.',
          },
        },
        405,
        buildHeaders(headerProto, requestId, {
          ...tierHeaders,
          Allow: ALLOWED_HTTP_METHODS,
        }),
      );
    }

    return rpcJson(
      {
        ok: true,
        server: MCP_SERVER_INFO,
        protocolVersion: MCP_PROTOCOL_VERSION,
        supportedProtocolVersions: [...MCP_SUPPORTED_PROTOCOL_VERSIONS],
        transport: 'streamable-http',
        authentication: auth.keysConfigured ? 'optional-api-key' : 'none',
        endpoint: MCP_ENDPOINT_URL,
        tools: REMOTE_MCP_TOOLS.map((t) => ({ name: t.name, title: t.title })),
        resourceTemplates: RESOURCE_TEMPLATES,
        prompts: MCP_PROMPTS.map((p) => ({
          name: p.name,
          title: p.title,
          description: p.description,
        })),
        howToConnect:
          'Paste https://vanmenh-tuvi.vercel.app/api/mcp into ChatGPT Custom Connectors, Claude.ai Custom Connectors, Cursor, VS Code, or Antigravity (Auth: None).',
      },
      200,
      buildHeaders(headerProto, requestId, tierHeaders),
    );
  }

  if (request.method !== 'POST') {
    return rpcError(
      null,
      -32600,
      'Method not allowed. Use POST for MCP JSON-RPC.',
      405,
      buildHeaders(headerProto, requestId, { ...tierHeaders, Allow: ALLOWED_HTTP_METHODS }),
    );
  }

  const parsedBody = await readRawJsonValue(request, MAX_MCP_BODY_BYTES);
  if (!parsedBody.ok) {
    emitMcpTelemetry({
      requestId,
      protocolVersion: headerProto,
      method: 'parse_error',
      tier: auth.tier,
      status: 'error',
      httpStatus: parsedBody.httpStatus,
      rpcErrorCode: parsedBody.rpcCode,
      durationMs: Date.now() - startedAt,
    });
    return rpcError(
      null,
      parsedBody.rpcCode,
      parsedBody.message,
      parsedBody.httpStatus,
      buildHeaders(headerProto, requestId, tierHeaders),
    );
  }

  // MCP 2025-06-18 removed JSON-RPC batching
  if (Array.isArray(parsedBody.parsed)) {
    emitMcpTelemetry({
      requestId,
      protocolVersion: headerProto,
      method: 'batch_rejected',
      tier: auth.tier,
      status: 'error',
      httpStatus: 400,
      rpcErrorCode: -32600,
      durationMs: Date.now() - startedAt,
    });
    return rpcError(
      null,
      -32600,
      'JSON-RPC batch requests are not supported in MCP 2025-06-18.',
      400,
      buildHeaders(headerProto, requestId, tierHeaders),
    );
  }

  if (!parsedBody.parsed || typeof parsedBody.parsed !== 'object') {
    emitMcpTelemetry({
      requestId,
      protocolVersion: headerProto,
      method: 'invalid_request',
      tier: auth.tier,
      status: 'error',
      httpStatus: 400,
      rpcErrorCode: -32600,
      durationMs: Date.now() - startedAt,
    });
    return rpcError(
      null,
      -32600,
      'Invalid Request: body must be a JSON-RPC 2.0 object.',
      400,
      buildHeaders(headerProto, requestId, tierHeaders),
    );
  }

  const msg = parsedBody.parsed as Record<string, unknown>;
  const id = 'id' in msg ? msg.id : undefined;
  if (msg.jsonrpc !== '2.0') {
    emitMcpTelemetry({
      requestId,
      protocolVersion: headerProto,
      method: 'invalid_jsonrpc',
      tier: auth.tier,
      status: 'error',
      httpStatus: 400,
      rpcErrorCode: -32600,
      durationMs: Date.now() - startedAt,
    });
    return rpcError(
      id,
      -32600,
      "Invalid Request: 'jsonrpc' must be '2.0'.",
      400,
      buildHeaders(headerProto, requestId, tierHeaders),
    );
  }

  const method = typeof msg.method === 'string' ? msg.method : '';
  if (!method) {
    emitMcpTelemetry({
      requestId,
      protocolVersion: headerProto,
      method: 'missing_method',
      tier: auth.tier,
      status: 'error',
      httpStatus: 400,
      rpcErrorCode: -32600,
      durationMs: Date.now() - startedAt,
    });
    return rpcError(
      id,
      -32600,
      'Missing JSON-RPC method.',
      400,
      buildHeaders(headerProto, requestId, tierHeaders),
    );
  }

  const params = (
    msg.params && typeof msg.params === 'object' && !Array.isArray(msg.params) ? msg.params : {}
  ) as Record<string, unknown>;

  if (method.startsWith('notifications/')) {
    emitMcpTelemetry({
      requestId,
      protocolVersion: headerProto,
      method,
      tier: auth.tier,
      status: 'ok',
      httpStatus: 202,
      durationMs: Date.now() - startedAt,
    });
    return new Response(null, {
      status: 202,
      headers: buildHeaders(headerProto, requestId, tierHeaders),
    });
  }

  if (method === 'ping') {
    emitMcpTelemetry({
      requestId,
      protocolVersion: headerProto,
      method: 'ping',
      tier: auth.tier,
      status: 'ok',
      httpStatus: 200,
      durationMs: Date.now() - startedAt,
    });
    return rpcJson(
      { jsonrpc: '2.0', id: id ?? null, result: {} },
      200,
      buildHeaders(headerProto, requestId, tierHeaders),
    );
  }

  if (method === 'initialize') {
    const negotiated = negotiateProtocolVersion(
      params.protocolVersion ?? request.headers.get('mcp-protocol-version'),
    );
    emitMcpTelemetry({
      requestId,
      protocolVersion: negotiated,
      method: 'initialize',
      tier: auth.tier,
      status: 'ok',
      httpStatus: 200,
      durationMs: Date.now() - startedAt,
    });
    return rpcJson(
      {
        jsonrpc: '2.0',
        id: id ?? null,
        result: {
          protocolVersion: negotiated,
          capabilities: {
            tools: { listChanged: false },
            resources: { subscribe: false, listChanged: false },
            prompts: { listChanged: false },
          },
          serverInfo: MCP_SERVER_INFO,
          instructions: MCP_INSTRUCTIONS,
        },
      },
      200,
      buildHeaders(negotiated, requestId, tierHeaders),
    );
  }

  if (method === 'tools/list') {
    emitMcpTelemetry({
      requestId,
      protocolVersion: headerProto,
      method: 'tools/list',
      tier: auth.tier,
      status: 'ok',
      httpStatus: 200,
      durationMs: Date.now() - startedAt,
    });
    return rpcJson(
      { jsonrpc: '2.0', id: id ?? null, result: { tools: REMOTE_MCP_TOOLS } },
      200,
      buildHeaders(headerProto, requestId, tierHeaders),
    );
  }

  if (method === 'tools/call') {
    const toolName = typeof params.name === 'string' ? params.name : '';
    const toolArgs = (
      params.arguments && typeof params.arguments === 'object' && !Array.isArray(params.arguments)
        ? params.arguments
        : {}
    ) as Record<string, unknown>;

    const outcome = await executeMcpTool(toolName, toolArgs);
    if (!outcome.ok) {
      if (!outcome.isToolError && outcome.rpcCode) {
        emitMcpTelemetry({
          requestId,
          protocolVersion: headerProto,
          method: 'tools/call',
          toolName,
          tier: auth.tier,
          status: 'error',
          httpStatus: 200,
          rpcErrorCode: outcome.rpcCode,
          durationMs: Date.now() - startedAt,
        });
        return rpcError(
          id,
          outcome.rpcCode,
          outcome.message,
          200,
          buildHeaders(headerProto, requestId, tierHeaders),
        );
      }
      emitMcpTelemetry({
        requestId,
        protocolVersion: headerProto,
        method: 'tools/call',
        toolName,
        tier: auth.tier,
        status: 'error',
        httpStatus: 200,
        durationMs: Date.now() - startedAt,
      });
      return rpcJson(
        {
          jsonrpc: '2.0',
          id: id ?? null,
          result: {
            isError: true,
            content: [{ type: 'text', text: outcome.message }],
          },
        },
        200,
        buildHeaders(headerProto, requestId, tierHeaders),
      );
    }

    emitMcpTelemetry({
      requestId,
      protocolVersion: headerProto,
      method: 'tools/call',
      toolName,
      tier: auth.tier,
      status: 'ok',
      httpStatus: 200,
      durationMs: Date.now() - startedAt,
    });
    return rpcJson(
      {
        jsonrpc: '2.0',
        id: id ?? null,
        result: {
          content: [{ type: 'text', text: outcome.markdown }],
          structuredContent: outcome.structuredContent,
        },
      },
      200,
      buildHeaders(headerProto, requestId, tierHeaders),
    );
  }

  if (method === 'resources/list') {
    emitMcpTelemetry({
      requestId,
      protocolVersion: headerProto,
      method: 'resources/list',
      tier: auth.tier,
      status: 'ok',
      httpStatus: 200,
      durationMs: Date.now() - startedAt,
    });
    return rpcJson(
      { jsonrpc: '2.0', id: id ?? null, result: { resources: listStaticResources() } },
      200,
      buildHeaders(headerProto, requestId, tierHeaders),
    );
  }

  if (method === 'resources/templates/list') {
    emitMcpTelemetry({
      requestId,
      protocolVersion: headerProto,
      method: 'resources/templates/list',
      tier: auth.tier,
      status: 'ok',
      httpStatus: 200,
      durationMs: Date.now() - startedAt,
    });
    return rpcJson(
      { jsonrpc: '2.0', id: id ?? null, result: { resourceTemplates: RESOURCE_TEMPLATES } },
      200,
      buildHeaders(headerProto, requestId, tierHeaders),
    );
  }

  if (method === 'resources/read') {
    const uri = typeof params.uri === 'string' ? params.uri : '';
    const resourceKind = uri.startsWith('vanmenh://excerpts/')
      ? 'excerpts'
      : uri.startsWith('vanmenh://rules/')
        ? 'rules'
        : undefined;
    const res = readCuratedResource(uri);
    if (!res.ok) {
      emitMcpTelemetry({
        requestId,
        protocolVersion: headerProto,
        method: 'resources/read',
        ...(resourceKind ? { resourceKind } : {}),
        tier: auth.tier,
        status: 'error',
        httpStatus: 200,
        rpcErrorCode: res.rpcCode,
        durationMs: Date.now() - startedAt,
      });
      return rpcError(
        id,
        res.rpcCode,
        res.message,
        200,
        buildHeaders(headerProto, requestId, tierHeaders),
      );
    }
    emitMcpTelemetry({
      requestId,
      protocolVersion: headerProto,
      method: 'resources/read',
      ...(resourceKind ? { resourceKind } : {}),
      tier: auth.tier,
      status: 'ok',
      httpStatus: 200,
      durationMs: Date.now() - startedAt,
    });
    return rpcJson(
      { jsonrpc: '2.0', id: id ?? null, result: { contents: res.contents } },
      200,
      buildHeaders(headerProto, requestId, tierHeaders),
    );
  }

  if (method === 'prompts/list') {
    emitMcpTelemetry({
      requestId,
      protocolVersion: headerProto,
      method: 'prompts/list',
      tier: auth.tier,
      status: 'ok',
      httpStatus: 200,
      durationMs: Date.now() - startedAt,
    });
    return rpcJson(
      { jsonrpc: '2.0', id: id ?? null, result: { prompts: MCP_PROMPTS } },
      200,
      buildHeaders(headerProto, requestId, tierHeaders),
    );
  }

  if (method === 'prompts/get') {
    const promptName = typeof params.name === 'string' ? params.name : '';
    const promptArgs = (
      params.arguments && typeof params.arguments === 'object' && !Array.isArray(params.arguments)
        ? params.arguments
        : undefined
    ) as Record<string, unknown> | undefined;

    const promptRes = getPromptMessages(promptName, promptArgs);
    if (!promptRes.ok) {
      emitMcpTelemetry({
        requestId,
        protocolVersion: headerProto,
        method: 'prompts/get',
        promptName,
        tier: auth.tier,
        status: 'error',
        httpStatus: 200,
        rpcErrorCode: -32602,
        durationMs: Date.now() - startedAt,
      });
      return rpcError(
        id,
        -32602,
        `Unknown MCP prompt: ${sanitizeRpcEcho(promptName)}`,
        200,
        buildHeaders(headerProto, requestId, tierHeaders),
      );
    }

    emitMcpTelemetry({
      requestId,
      protocolVersion: headerProto,
      method: 'prompts/get',
      promptName,
      tier: auth.tier,
      status: 'ok',
      httpStatus: 200,
      durationMs: Date.now() - startedAt,
    });
    return rpcJson(
      {
        jsonrpc: '2.0',
        id: id ?? null,
        result: {
          description: promptRes.description,
          messages: promptRes.messages,
        },
      },
      200,
      buildHeaders(headerProto, requestId, tierHeaders),
    );
  }

  emitMcpTelemetry({
    requestId,
    protocolVersion: headerProto,
    method: 'method_not_found',
    tier: auth.tier,
    status: 'error',
    httpStatus: 200,
    rpcErrorCode: -32601,
    durationMs: Date.now() - startedAt,
  });
  return rpcError(
    id,
    -32601,
    `Method not found: ${sanitizeRpcEcho(method)}`,
    200,
    buildHeaders(headerProto, requestId, tierHeaders),
  );
}
