import { createHash, timingSafeEqual } from 'node:crypto';
import {
  executeAgentOracleAction,
  renderAgentMarkdown,
} from './agentOracle.js';
import { ensureServerDataReady } from './data.js';
import { API_SECURITY_HEADERS, errorResponse, getClientIp, readJsonBody } from './http.js';
import { evaluateRateLimit } from './rateLimit.js';

const MCP_PROTOCOL_VERSION = '2025-03-26';
const MCP_SERVER_INFO = {
  name: 'sovana-vanmenh-mcp',
  version: '0.5.0',
} as const;

const MCP_INSTRUCTIONS =
  'SOVANA Remote MCP provides zero-hallucination Vietnamese Zi Wei Dou Shu (3 schools: nam-phai, toan-thu, bac-phai-phi-tinh), BaZi Four Pillars, Synastry (Hợp Bàn), and I Ching Liu Yao calculations backed by NASA JPL DE440s ephemeris and True Solar Time. Always ground your readings strictly in the returned star placements, palaces, and SHA-256 digests — never invent or guess stars.';

const MCP_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers':
    'Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version, Authorization, X-API-Key',
  'Access-Control-Expose-Headers':
    'Mcp-Session-Id, MCP-Protocol-Version, X-RateLimit-Limit, X-RateLimit-Remaining, X-MCP-Tier, Retry-After',
  'Access-Control-Max-Age': '86400',
  'MCP-Protocol-Version': MCP_PROTOCOL_VERSION,
  'Cache-Control': API_SECURITY_HEADERS['Cache-Control']!,
  Pragma: API_SECURITY_HEADERS['Pragma']!,
  'X-Content-Type-Options': API_SECURITY_HEADERS['X-Content-Type-Options']!,
  'X-Frame-Options': API_SECURITY_HEADERS['X-Frame-Options']!,
  'Referrer-Policy': API_SECURITY_HEADERS['Referrer-Policy']!,
  'X-Robots-Tag': API_SECURITY_HEADERS['X-Robots-Tag']!,
};

const READ_ONLY_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

export const REMOTE_MCP_TOOLS = [
  {
    name: 'cast_ziwei_bazi_chart',
    title: 'Cast Zi Wei Dou Shu & BaZi Chart (Zero-Hallucination)',
    description:
      'Compute a deterministic Vietnamese Zi Wei Dou Shu (105 natal + 9 Lưu Niên stars across Nam Phái, Toàn Thư, or Bắc Phái Phi Tinh) and BaZi Four Pillars chart using NASA JPL DE440s ephemeris, Vietnam historical timezones, and 63<->34 province GIS.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Optional display name for the subject.' },
        date: { type: 'string', description: 'Gregorian birth date in YYYY-MM-DD (e.g. 1996-05-15).' },
        time: { type: 'string', description: 'Local civil birth time in HH:MM 24h format (e.g. 14:30).' },
        gender: { type: 'string', enum: ['male', 'female'], description: 'Biological gender (male or female).' },
        location: { type: 'string', description: 'Birth city or province in Vietnam (e.g. Hà Nội, TP.HCM, Đà Nẵng).' },
        silo: {
          type: 'string',
          enum: ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'],
          description: 'Zi Wei school (default: nam-phai).',
        },
        targetYear: { type: 'integer', description: 'Transit / Lưu Niên year (1900..2100, default: current year).' },
      },
      required: ['date', 'time'],
    },
  },
  {
    name: 'ask_ziwei_master',
    title: 'Ask Deterministic Zi Wei Expert Question',
    description:
      'Answer a targeted life question (career, wealth, relationships, property, health, children, or annual luck) grounded 100% in the subject chart with classical Vietnamese & Chinese citations.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        date: { type: 'string', description: 'Gregorian birth date YYYY-MM-DD.' },
        time: { type: 'string', description: 'Birth time HH:MM (24h).' },
        gender: { type: 'string', enum: ['male', 'female'] },
        location: { type: 'string', description: 'Birth location in Vietnam (default: Hà Nội).' },
        topic: {
          type: 'string',
          enum: ['career', 'wealth', 'relationships', 'property', 'health', 'children', 'year'],
          description: 'Domain topic to focus on.',
        },
        question: { type: 'string', description: 'Specific question from the user.' },
        targetYear: { type: 'integer', description: 'Target year (default: current year).' },
      },
      required: ['date', 'time', 'question'],
    },
  },
  {
    name: 'analyze_hop_ban_synastry',
    title: 'Analyze 2-Chart Compatibility (Hợp Bàn)',
    description:
      'Compute deterministic compatibility (partnership, romance, and parent-child synastry) between two people from their birth dates and times.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        personA: {
          type: 'object',
          description: 'First person birth details.',
          properties: {
            name: { type: 'string' },
            date: { type: 'string', description: 'YYYY-MM-DD' },
            time: { type: 'string', description: 'HH:MM' },
            gender: { type: 'string', enum: ['male', 'female'] },
            location: { type: 'string' },
          },
          required: ['date', 'time'],
        },
        personB: {
          type: 'object',
          description: 'Second person birth details.',
          properties: {
            name: { type: 'string' },
            date: { type: 'string', description: 'YYYY-MM-DD' },
            time: { type: 'string', description: 'HH:MM' },
            gender: { type: 'string', enum: ['male', 'female'] },
            location: { type: 'string' },
          },
          required: ['date', 'time'],
        },
        targetYear: { type: 'integer' },
      },
      required: ['personA', 'personB'],
    },
  },
  {
    name: 'cast_liuyao_iching',
    title: 'Cast I Ching / Liu Yao Hexagram (Chu Dịch Lục Hào)',
    description:
      'Cast a deterministic Mai Hoa / Liu Yao 6-line I Ching hexagram with primary/transformed hexagrams, moving lines, and classical Zhouyi texts for a strategic question.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        question: { type: 'string', description: 'The question to cast an I Ching hexagram for.' },
      },
      required: ['question'],
    },
  },
] as const;

function sha256Buffer(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

function parsePositiveIntEnv(name: string): number | null {
  const raw = process.env[name];
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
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
  | { ok: true; tier: 'anonymous'; subjectKey: string; maxRequests: number }
  | { ok: true; tier: 'api-key'; subjectKey: string; maxRequests: number }
  | { ok: false; response: Response };

function resolveMcpAuthAndQuota(request: Request): McpAuthResult {
  const configuredKeys = (process.env.VANMENH_MCP_API_KEYS ?? '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);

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
          };
        }
      }
    }
    return {
      ok: false,
      response: errorResponse(401, 'INVALID_API_KEY', 'API key không hợp lệ.', MCP_CORS_HEADERS),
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
  };
}

function rpcJson(
  body: unknown,
  status = 200,
  extraHeaders?: Readonly<Record<string, string>>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...MCP_CORS_HEADERS,
      ...(extraHeaders ?? {}),
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

function rpcError(
  id: unknown,
  code: number,
  message: string,
  httpStatus = 200,
  extraHeaders?: Readonly<Record<string, string>>,
): Response {
  return rpcJson(
    {
      jsonrpc: '2.0',
      id: id ?? null,
      error: { code, message },
    },
    httpStatus,
    extraHeaders,
  );
}

function mapToolToOracleBody(
  toolName: string,
  args: Record<string, unknown>,
): Record<string, unknown> | null {
  if (toolName === 'cast_ziwei_bazi_chart') {
    return { action: 'chart', ...args };
  }
  if (toolName === 'ask_ziwei_master') {
    return { action: 'ask', ...args };
  }
  if (toolName === 'analyze_hop_ban_synastry') {
    return {
      action: 'synastry',
      agentA: args.personA ?? args.agentA,
      agentB: args.personB ?? args.agentB,
      ...(args.targetYear !== undefined ? { targetYear: args.targetYear } : {}),
    };
  }
  if (toolName === 'cast_liuyao_iching') {
    return { action: 'iching', ...args };
  }
  return null;
}

function sanitizeRpcEcho(raw: string, maxLen = 64): string {
  const cleaned = raw.replace(/[\u0000-\u001F\u007F-\u009F<>`[\]]/gu, '').trim().slice(0, maxLen);
  return cleaned || '(empty)';
}

export async function handleRemoteMcp(request: Request): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: MCP_CORS_HEADERS });
    }

    const auth = resolveMcpAuthAndQuota(request);
    if (!auth.ok) {
      return auth.response;
    }

    const windowMs =
      parsePositiveIntEnv('MCP_RATE_LIMIT_WINDOW_MS') ??
      parsePositiveIntEnv('RATE_LIMIT_WINDOW_MS') ??
      60_000;

    const rateEval = evaluateRateLimit(request, 'remote-mcp', {
      envMaxKey: '__MCP_EXPLICIT_MAX__',
      envWindowKey: '__MCP_EXPLICIT_WINDOW__',
      maxRequests: auth.maxRequests,
      windowMs,
      subjectKey: auth.subjectKey,
      extraHeaders: {
        ...MCP_CORS_HEADERS,
        'X-MCP-Tier': auth.tier,
      },
    });
    if (rateEval.limited) return rateEval.limited;

    const tierHeaders: Record<string, string> = {
      'X-RateLimit-Limit': String(rateEval.limit),
      'X-RateLimit-Remaining': String(rateEval.remaining),
      'X-MCP-Tier': auth.tier,
    };

    if (request.method === 'DELETE') {
      return new Response(null, { status: 204, headers: { ...MCP_CORS_HEADERS, ...tierHeaders } });
    }

    if (request.method === 'GET' || request.method === 'HEAD') {
      if (request.method === 'HEAD') {
        return new Response(null, { status: 200, headers: { ...MCP_CORS_HEADERS, ...tierHeaders } });
      }
      return rpcJson(
        {
          ok: true,
          server: MCP_SERVER_INFO,
          protocolVersion: MCP_PROTOCOL_VERSION,
          transport: 'streamable-http',
          authentication: 'none',
          endpoint: 'https://vanmenh-tuvi.vercel.app/api/mcp',
          tools: REMOTE_MCP_TOOLS.map((t) => ({ name: t.name, title: t.title })),
          howToConnect:
            'Paste https://vanmenh-tuvi.vercel.app/api/mcp into ChatGPT (Plugins -> Add custom MCP server, Auth: None), Claude.ai Custom Connectors, Cursor, VS Code, or Antigravity.',
        },
        200,
        tierHeaders,
      );
    }

    if (request.method !== 'POST') {
      return rpcError(null, -32600, 'Method not allowed. Use POST for MCP JSON-RPC.', 405, tierHeaders);
    }

    const parsed = await readJsonBody(request, 24 * 1024);
    if ('response' in parsed) {
      if (parsed.response.status === 413) {
        return rpcError(null, -32600, 'Request payload too large (max 24 KB).', 413, tierHeaders);
      }
      return rpcError(null, -32700, 'Invalid JSON-RPC request body.', 400, tierHeaders);
    }

    const msg = parsed.data;
    const id = 'id' in msg ? msg.id : undefined;
    if (msg.jsonrpc !== '2.0') {
      return rpcError(id, -32600, "Invalid Request: 'jsonrpc' must be '2.0'.", 400, tierHeaders);
    }
    const method = typeof msg.method === 'string' ? msg.method : '';

    if (!method) {
      return rpcError(id, -32600, 'Missing JSON-RPC method.', 400, tierHeaders);
    }

    // Notifications (no id) return 202 Accepted per MCP Streamable HTTP spec
    if (method.startsWith('notifications/')) {
      return new Response(null, { status: 202, headers: { ...MCP_CORS_HEADERS, ...tierHeaders } });
    }

    if (method === 'ping') {
      return rpcJson({ jsonrpc: '2.0', id: id ?? null, result: {} }, 200, tierHeaders);
    }

    if (method === 'initialize') {
      return rpcJson(
        {
          jsonrpc: '2.0',
          id: id ?? null,
          result: {
            protocolVersion: MCP_PROTOCOL_VERSION,
            capabilities: {
              tools: { listChanged: false },
            },
            serverInfo: MCP_SERVER_INFO,
            instructions: MCP_INSTRUCTIONS,
          },
        },
        200,
        tierHeaders,
      );
    }

    if (method === 'tools/list') {
      return rpcJson(
        {
          jsonrpc: '2.0',
          id: id ?? null,
          result: {
            tools: REMOTE_MCP_TOOLS,
          },
        },
        200,
        tierHeaders,
      );
    }

    if (method === 'tools/call') {
      const params = (msg.params && typeof msg.params === 'object' ? msg.params : {}) as Record<
        string,
        unknown
      >;
      const toolName = typeof params.name === 'string' ? params.name : '';
      const toolArgs = (
        params.arguments && typeof params.arguments === 'object' ? params.arguments : {}
      ) as Record<string, unknown>;

      const oracleBody = mapToolToOracleBody(toolName, toolArgs);
      if (!oracleBody) {
        return rpcError(id, -32602, `Unknown MCP tool: ${sanitizeRpcEcho(toolName)}`, 200, tierHeaders);
      }

      try {
        await ensureServerDataReady();
        const result = executeAgentOracleAction(oracleBody);
        if (!result.ok) {
          return rpcJson(
            {
              jsonrpc: '2.0',
              id: id ?? null,
              result: {
                isError: true,
                content: [{ type: 'text', text: result.message }],
              },
            },
            200,
            tierHeaders,
          );
        }
        const markdown = renderAgentMarkdown(result);
        return rpcJson(
          {
            jsonrpc: '2.0',
            id: id ?? null,
            result: {
              content: [{ type: 'text', text: markdown }],
              structuredContent: result.payload,
            },
          },
          200,
          tierHeaders,
        );
      } catch {
        return rpcJson(
          {
            jsonrpc: '2.0',
            id: id ?? null,
            result: {
              isError: true,
              content: [
                {
                  type: 'text',
                  text: 'Internal MCP execution error.',
                },
              ],
            },
          },
          200,
          tierHeaders,
        );
      }
    }

    return rpcError(id, -32601, `Method not found: ${sanitizeRpcEcho(method)}`, 200, tierHeaders);
}
