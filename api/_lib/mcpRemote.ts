import { createHash, timingSafeEqual } from 'node:crypto';
import {
  convertLunarToSolar,
  findAuspiciousDates,
  isValidCivilDate,
  map34To63,
  map63To34,
  normalizeBirthTemporal,
  resolveLocation,
  sha256Canonical,
  type CalendarMode,
  type ElectionalPersonalProfile,
  type LateZiPolicy,
  type LeapMonthPolicy,
  type LocationQuery,
  type TimeMode,
} from 'sovana-geo-time';
import { compileChartIR, type Gender } from 'sovana-kernel';
import {
  executeAgentOracleAction,
  renderAgentMarkdown,
} from './agentOracle.js';
import { ensureServerDataReady } from './data.js';
import { API_SECURITY_HEADERS, errorResponse, getClientIp, readJsonBody } from './http.js';
import { evaluateRateLimitAsync } from './rateLimit.js';
import { vanmenhWasm } from './wasmDispatch.js';
import {
  callQimenWasmFromTemporal,
  callWestWasmCastNatal,
  callWestWasmComputeProfections,
  callWestWasmComputeSynastry,
  callWestWasmComputeTransits,
} from './westEngine.js';

const MCP_PROTOCOL_VERSION = '2025-03-26';
const MCP_SERVER_INFO = {
  name: 'sovana-vanmenh-mcp',
  version: '0.7.0',
} as const;

const MCP_INSTRUCTIONS =
  'SOVANA v0.7.0 Remote MCP provides 12 stateless, Zero-PII deterministic tools: Vietnamese Zi Wei Dou Shu (3 schools: nam-phai, toan-thu, bac-phai-phi-tinh), BaZi Four Pillars, Synastry (Hợp Bàn), I Ching Liu Yao, QiMen Dun Jia (Kỳ Môn Độn Giáp Chai Bu), bi-temporal 63<->34 Vietnam GIS, solar<->lunar calendar conversion, Trạch Nhật electional dates, and Western Astrology (Natal, Transits, Synastry, Profections) backed by NASA JPL DE440s ephemeris and True Solar Time. Always ground your readings strictly in the returned placements, palaces, and SHA-256 digests — never invent or guess stars.';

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

export interface RemoteMcpToolDefinition {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly annotations: {
    readonly readOnlyHint: boolean;
    readonly destructiveHint: boolean;
    readonly idempotentHint: boolean;
    readonly openWorldHint: boolean;
  };
  readonly inputSchema: Record<string, unknown>;
}

let cachedRemoteTools: readonly RemoteMcpToolDefinition[] | null = null;
function loadRemoteTools(): readonly RemoteMcpToolDefinition[] {
  if (!cachedRemoteTools) {
    cachedRemoteTools = vanmenhWasm<RemoteMcpToolDefinition[]>("mcp.remoteToolsJson", {});
  }
  return cachedRemoteTools;
}

export const REMOTE_MCP_TOOLS: readonly RemoteMcpToolDefinition[] = new Proxy(
  [] as RemoteMcpToolDefinition[],
  {
    get(_t, prop) {
      const list = loadRemoteTools();
      const v = Reflect.get(list, prop, list);
      return typeof v === "function" ? v.bind(list) : v;
    },
    ownKeys() {
      return Reflect.ownKeys(loadRemoteTools());
    },
    getOwnPropertyDescriptor(_t, prop) {
      return Reflect.getOwnPropertyDescriptor(loadRemoteTools(), prop);
    },
  },
);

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

function hasControlChar(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 32 || c === 127) return true;
  }
  return false;
}

function asInt(val: unknown, name: string, min: number, max: number, fallback?: number): number {
  if (val === undefined) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing required integer field '${name}'.`);
  }
  if (typeof val !== 'number' || !Number.isSafeInteger(val) || val < min || val > max) {
    throw new Error(`Field '${name}' must be an integer in [${min}, ${max}].`);
  }
  return val === 0 ? 0 : val;
}

function asOptionalCleanString(val: unknown, name: string, fallback: string): string {
  if (val === undefined) return fallback;
  if (typeof val !== 'string' || hasControlChar(val) || !val.trim()) {
    throw new Error(`Field '${name}' must be a clean non-empty string.`);
  }
  return val.trim();
}

function asCalendarMode(val: unknown): CalendarMode {
  if (val === undefined) return 'VN_HISTORICAL';
  if (val === 'VN_HISTORICAL' || val === 'VN_UTC7' || val === 'CN_UTC8') return val;
  throw new Error(`Invalid calendarMode.`);
}

function asLeapPolicy(val: unknown): LeapMonthPolicy {
  if (val === undefined) return 'keep';
  if (val === 'keep' || val === 'split-15' || val === 'next-month' || val === 'prev-month') return val;
  throw new Error(`Invalid leapMonthPolicy.`);
}

function asLateZiPolicy(val: unknown): LateZiPolicy {
  if (val === undefined) return 'next-day';
  if (val === 'next-day' || val === 'current-day') return val;
  throw new Error(`Invalid lateZiPolicy.`);
}

function asTimeMode(val: unknown): TimeMode | undefined {
  if (val === undefined) return undefined;
  if (val === 'civil' || val === 'true-solar') return val;
  throw new Error(`Invalid timeMode.`);
}

function asGender(val: unknown): Gender {
  if (val === 'male' || val === 'female') return val;
  throw new Error(`Field 'gender' must be "male" or "female".`);
}

const DIRECT_STATELESS_TOOLS = new Set<string>([
  'resolve_vietnam_location',
  'convert_vietnam_calendar',
  'find_auspicious_dates',
  'cast_western_natal',
  'compute_transits',
  'compute_synastry',
  'compute_profections',
  'cast_qimen_chart',
]);

function executeDirectStatelessTool(
  toolName: string,
  args: Record<string, unknown>,
): Record<string, unknown> {
  switch (toolName) {
    case 'resolve_vietnam_location': {
      if (args.query !== undefined) {
        if (typeof args.query !== 'string' || hasControlChar(args.query) || !args.query.trim()) {
          throw new Error('Field "query" must be a clean non-empty string.');
        }
      }
      let query: LocationQuery;
      if (args.lat !== undefined || args.lon !== undefined) {
        if (
          typeof args.lat !== 'number' ||
          !Number.isFinite(args.lat) ||
          typeof args.lon !== 'number' ||
          !Number.isFinite(args.lon) ||
          args.lat < -90 ||
          args.lat > 90 ||
          args.lon < -180 ||
          args.lon > 180
        ) {
          throw new Error('Fields "lat" and "lon" must both be finite WGS-84 numbers.');
        }
        query = { lat: args.lat, lon: args.lon };
      } else if (typeof args.query === 'string' && args.query.trim()) {
        query = args.query.trim();
      } else {
        throw new Error('Provide either non-empty string "query" or finite numeric "lat" & "lon".');
      }
      const resolved = resolveLocation(query);
      const mapped34 = resolved.province63Code ? map63To34(resolved.province63Code) : null;
      const mapped63 = resolved.post2025Id ? map34To63(resolved.post2025Id) : [];
      return {
        resolved,
        post2025Province: mapped34,
        mergedFromLegacy63: mapped63.map((p) => ({ code: p.code, name: p.name })),
      };
    }

    case 'convert_vietnam_calendar': {
      const mode =
        args.mode === undefined
          ? 'solar_to_lunar'
          : args.mode === 'solar_to_lunar' || args.mode === 'lunar_to_solar'
            ? args.mode
            : (() => {
                throw new Error('Invalid conversion mode (expected "solar_to_lunar" or "lunar_to_solar").');
              })();
      const calendarMode = asCalendarMode(args.calendarMode);
      const location = asOptionalCleanString(args.location, 'location', 'Hà Nội');
      const hour = asInt(args.hour, 'hour', 0, 23, 12);
      const minute = asInt(args.minute, 'minute', 0, 59, 0);
      const second = asInt(args.second, 'second', 0, 59, 0);
      const isLeapMonth =
        args.isLeapMonth === undefined
          ? false
          : typeof args.isLeapMonth === 'boolean'
            ? args.isLeapMonth
            : (() => {
                throw new Error("Field 'isLeapMonth' must be a boolean.");
              })();
      const leapMonthPolicy = asLeapPolicy(args.leapMonthPolicy);
      const lateZiPolicy = asLateZiPolicy(args.lateZiPolicy);
      const timeMode = asTimeMode(args.timeMode);

      if (mode === 'lunar_to_solar') {
        const lunarYear = asInt(args.year, 'year', 1900, 2100);
        const lunarMonth = asInt(args.month, 'month', 1, 12);
        const lunarDay = asInt(args.day, 'day', 1, 30);
        const solar = convertLunarToSolar({
          lunarYear,
          lunarMonth,
          lunarDay,
          isLeapMonth,
          calendarMode,
          location,
        });
        return { mode, solar };
      }

      const year = asInt(args.year, 'year', 1900, 2100);
      const month = asInt(args.month, 'month', 1, 12);
      const day = asInt(args.day, 'day', 1, 31);
      if (!isValidCivilDate(year, month, day)) {
        throw new Error(
          `Invalid Gregorian civil date: ${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        );
      }
      const temporal = normalizeBirthTemporal({
        year,
        month,
        day,
        hour,
        minute,
        second,
        location,
        calendarMode,
        leapMonthPolicy,
        lateZiPolicy,
        ...(timeMode !== undefined ? { timeMode } : {}),
      });
      const isLunarDivergentVnCn =
        temporal.lunarVn.lunarYear !== temporal.lunarCn.lunarYear ||
        temporal.lunarVn.lunarMonth !== temporal.lunarCn.lunarMonth ||
        temporal.lunarVn.lunarDay !== temporal.lunarCn.lunarDay ||
        temporal.lunarVn.isLeapMonth !== temporal.lunarCn.isLeapMonth;
      return {
        mode,
        isLunarDivergentVnCn,
        sha256: sha256Canonical(temporal),
        temporal,
      };
    }

    case 'find_auspicious_dates': {
      if (typeof args.startDate !== 'string' || hasControlChar(args.startDate) || !args.startDate.trim()) {
        throw new Error('Missing required YYYY-MM-DD string field "startDate".');
      }
      if (args.endDate !== undefined && (typeof args.endDate !== 'string' || hasControlChar(args.endDate))) {
        throw new Error('Field "endDate" must be a clean YYYY-MM-DD string.');
      }
      if (args.activity !== undefined && (typeof args.activity !== 'string' || hasControlChar(args.activity))) {
        throw new Error('Field "activity" must be a clean string.');
      }
      const location = asOptionalCleanString(args.location, 'location', 'Hà Nội');
      const calendarMode = asCalendarMode(args.calendarMode);
      const topN = args.topN !== undefined ? asInt(args.topN, 'topN', 1, 31) : 5;

      let personal: ElectionalPersonalProfile | undefined;
      let personalProfile: Record<string, unknown> | undefined;
      if (args.birth !== undefined) {
        if (!args.birth || typeof args.birth !== 'object' || Array.isArray(args.birth)) {
          throw new Error('Field "birth" must be an object with year, month, day, hour, gender.');
        }
        const b = args.birth as Record<string, unknown>;
        const bYear = asInt(b.year, 'birth.year', 1900, 2100);
        const bMonth = asInt(b.month, 'birth.month', 1, 12);
        const bDay = asInt(b.day, 'birth.day', 1, 31);
        if (!isValidCivilDate(bYear, bMonth, bDay)) {
          throw new Error('Invalid Gregorian civil date in "birth".');
        }
        const bHour = asInt(b.hour, 'birth.hour', 0, 23);
        const bMinute = asInt(b.minute, 'birth.minute', 0, 59, 0);
        const bGender = asGender(b.gender);
        const bLocation = asOptionalCleanString(b.location, 'birth.location', 'Hà Nội');
        const bCalMode = asCalendarMode(b.calendarMode);
        const bTimeMode = asTimeMode(b.timeMode);
        const temporal = normalizeBirthTemporal({
          year: bYear,
          month: bMonth,
          day: bDay,
          hour: bHour,
          minute: bMinute,
          second: 0,
          location: bLocation,
          calendarMode: bCalMode,
          ...(bTimeMode !== undefined ? { timeMode: bTimeMode } : {}),
        });
        const chart = compileChartIR({ temporal, gender: bGender });
        const syn = chart.bazi.dungThanSynthesis;
        personal = {
          natalYearStemIndex: temporal.pillars.baziYearPillar.stemIndex,
          natalYearBranchIndex: temporal.pillars.baziYearPillar.branchIndex,
          natalDayStemIndex: temporal.pillars.dayPillar.stemIndex,
          natalDayBranchIndex: temporal.pillars.dayPillar.branchIndex,
          dungThanElementVi: syn.dungThanElementVi,
          hyThanElementVi: syn.hyThanElementVi,
          kyThanElementsVi: syn.kyThanElementsVi,
          menhBranchIndex: chart.ziweiNamPhai.menhBranch,
        };
        personalProfile = {
          natalYearCanChi: temporal.pillars.baziYearPillar.labelVi,
          natalDayCanChi: temporal.pillars.dayPillar.labelVi,
          dayMasterVi: `${chart.bazi.dayMasterStemVi} (${chart.bazi.dayMasterElementVi})`,
          dungThanElementVi: syn.dungThanElementVi,
          hyThanElementVi: syn.hyThanElementVi,
          kyThanElementsVi: syn.kyThanElementsVi,
          menhBranchVi: chart.ziweiNamPhai.palaces[chart.ziweiNamPhai.menhBranch]?.branchVi ?? '',
        };
      }

      const result = findAuspiciousDates({
        startDate: args.startDate.trim(),
        ...(typeof args.endDate === 'string' && args.endDate.trim() ? { endDate: args.endDate.trim() } : {}),
        ...(typeof args.activity === 'string' && args.activity.trim() ? { activity: args.activity.trim() } : {}),
        location,
        calendarMode,
        topN,
        ...(personal !== undefined ? { personal } : {}),
      });
      return {
        ...result,
        ...(personalProfile !== undefined ? { personalProfile } : {}),
        sha256: sha256Canonical(result),
      };
    }

    case 'cast_western_natal': {
      if (!args.birth || typeof args.birth !== 'object' || Array.isArray(args.birth)) {
        throw new Error('Missing required object field "birth".');
      }
      return callWestWasmCastNatal(args);
    }

    case 'compute_transits': {
      if (!args.natal || typeof args.natal !== 'object' || Array.isArray(args.natal)) {
        throw new Error('Missing required object field "natal".');
      }
      if (typeof args.transitUtcIso !== 'string' || !args.transitUtcIso.trim()) {
        throw new Error('Missing required string field "transitUtcIso".');
      }
      return callWestWasmComputeTransits(args);
    }

    case 'compute_synastry': {
      if (!args.personA || typeof args.personA !== 'object' || Array.isArray(args.personA)) {
        throw new Error('Missing required object field "personA".');
      }
      if (!args.personB || typeof args.personB !== 'object' || Array.isArray(args.personB)) {
        throw new Error('Missing required object field "personB".');
      }
      return callWestWasmComputeSynastry(args);
    }

    case 'compute_profections': {
      if (!args.birth || typeof args.birth !== 'object' || Array.isArray(args.birth)) {
        throw new Error('Missing required object field "birth".');
      }
      asInt(args.targetAge, 'targetAge', 0, 130);
      return callWestWasmComputeProfections(args);
    }

    case 'cast_qimen_chart': {
      const year = asInt(args.year, 'year', 1900, 2100);
      const month = asInt(args.month, 'month', 1, 12);
      const day = asInt(args.day, 'day', 1, 31);
      if (!isValidCivilDate(year, month, day)) {
        throw new Error(
          `Invalid Gregorian civil date: ${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        );
      }
      const hour = asInt(args.hour, 'hour', 0, 23);
      const minute = asInt(args.minute, 'minute', 0, 59, 0);
      const second = asInt(args.second, 'second', 0, 59, 0);
      const location = asOptionalCleanString(args.location, 'location', 'Hà Nội');
      const calendarMode = asCalendarMode(args.calendarMode);
      const timeMode = asTimeMode(args.timeMode);
      const lateZiPolicy = asLateZiPolicy(args.lateZiPolicy);
      const temporal = normalizeBirthTemporal({
        year,
        month,
        day,
        hour,
        minute,
        second,
        location,
        calendarMode,
        lateZiPolicy,
        ...(timeMode !== undefined ? { timeMode } : {}),
      });
      return callQimenWasmFromTemporal(temporal);
    }

    default:
      throw new Error(`Unknown direct MCP tool: ${sanitizeRpcEcho(toolName)}`);
  }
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

    const rateEval = await evaluateRateLimitAsync(request, 'remote-mcp', {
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
      if (oracleBody) {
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

      if (DIRECT_STATELESS_TOOLS.has(toolName)) {
        try {
          if (
            toolName === 'resolve_vietnam_location' ||
            toolName === 'convert_vietnam_calendar' ||
            toolName === 'find_auspicious_dates'
          ) {
            await ensureServerDataReady();
          }
          const payload = executeDirectStatelessTool(toolName, toolArgs);
          return rpcJson(
            {
              jsonrpc: '2.0',
              id: id ?? null,
              result: {
                content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
                structuredContent: payload,
              },
            },
            200,
            tierHeaders,
          );
        } catch (err) {
          const message =
            err instanceof Error && err.message ? err.message.slice(0, 512) : 'Internal MCP execution error.';
          return rpcJson(
            {
              jsonrpc: '2.0',
              id: id ?? null,
              result: {
                isError: true,
                content: [{ type: 'text', text: message }],
              },
            },
            200,
            tierHeaders,
          );
        }
      }

      return rpcError(id, -32602, `Unknown MCP tool: ${sanitizeRpcEcho(toolName)}`, 200, tierHeaders);
    }

    return rpcError(id, -32601, `Method not found: ${sanitizeRpcEcho(method)}`, 200, tierHeaders);
}
