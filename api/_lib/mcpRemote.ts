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
  version: '0.6.0',
} as const;

const MCP_INSTRUCTIONS =
  'SOVANA v0.6.0 Remote MCP provides 12 stateless, Zero-PII deterministic tools: Vietnamese Zi Wei Dou Shu (3 schools: nam-phai, toan-thu, bac-phai-phi-tinh), BaZi Four Pillars, Synastry (Hợp Bàn), I Ching Liu Yao, QiMen Dun Jia (Kỳ Môn Độn Giáp Chai Bu), bi-temporal 63<->34 Vietnam GIS, solar<->lunar calendar conversion, Trạch Nhật electional dates, and Western Astrology (Natal, Transits, Synastry, Profections) backed by NASA JPL DE440s ephemeris and True Solar Time. Always ground your readings strictly in the returned placements, palaces, and SHA-256 digests — never invent or guess stars.';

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

const WEST_BIRTH_MOMENT_SCHEMA = {
  type: 'object',
  required: ['utcIso', 'latitudeDeg', 'longitudeDeg'],
  additionalProperties: false,
  properties: {
    name: { type: 'string', maxLength: 120 },
    utcIso: { type: 'string', format: 'date-time' },
    latitudeDeg: { type: 'number', minimum: -90, maximum: 90 },
    longitudeDeg: { type: 'number', minimum: -180, maximum: 180 },
    elevationMeters: { type: 'number', default: 0 },
    timezoneId: { type: 'string' },
  },
} as const;

const WEST_CHART_OPTIONS_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    zodiac: { type: 'string', enum: ['tropical', 'sidereal'], default: 'tropical' },
    ayanamsa: {
      type: 'string',
      enum: ['none', 'lahiri', 'fagan_bradley', 'raman', 'krishnamurti', 'true_citra'],
      default: 'none',
    },
    houseSystem: {
      type: 'string',
      enum: [
        'whole_sign',
        'placidus',
        'koch',
        'porphyry',
        'equal',
        'regiomontanus',
        'campanus',
        'alcabitius',
        'topocentric',
      ],
      default: 'placidus',
    },
    polarFallback: {
      type: 'string',
      enum: ['porphyry', 'whole_sign', 'equal'],
      default: 'whole_sign',
    },
    includeAsteroids: { type: 'boolean', default: true },
    includeMinorAspects: { type: 'boolean', default: false },
    includeHellenistic: { type: 'boolean', default: true },
    profectionTargetAge: { type: 'integer', minimum: 0, maximum: 130 },
  },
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
  {
    name: 'resolve_vietnam_location',
    title: 'Resolve Vietnam Bi-Temporal Location (63 <-> 34 GIS)',
    description:
      'Resolve any Vietnamese province, district, historical alias (e.g. Sài Gòn, Gia Định, Hà Tây), or WGS-84 coordinate with bidirectional 63 legacy <-> 34 post-2025 province mapping (Nghị quyết 202/2025/QH15), Köppen climate zone, and historical timezone zone.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'Province/district/city name, GSO code, or historical alias (e.g. "Sài Gòn", "Huế", "Hà Nội").',
        },
        lat: { type: 'number', minimum: -90, maximum: 90, description: 'Optional WGS-84 latitude.' },
        lon: { type: 'number', minimum: -180, maximum: 180, description: 'Optional WGS-84 longitude.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'convert_vietnam_calendar',
    title: 'Convert Vietnam Solar <-> Lunar Calendar (JPL DE440s)',
    description:
      'Deterministic NASA JPL DE440s (1900-2100) solar <-> lunar calendar conversion, Meeus True Solar Time, 24 Solar Terms, historical Vietnam timezones (1960-1975 South UTC+8 vs North UTC+7), and VN UTC+7 (121-CP) vs CN UTC+8 divergence check.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        mode: {
          type: 'string',
          enum: ['solar_to_lunar', 'lunar_to_solar'],
          description: 'Conversion direction. Defaults to "solar_to_lunar".',
        },
        year: { type: 'integer', minimum: 1900, maximum: 2100 },
        month: { type: 'integer', minimum: 1, maximum: 12 },
        day: { type: 'integer', minimum: 1, maximum: 31 },
        hour: { type: 'integer', minimum: 0, maximum: 23 },
        minute: { type: 'integer', minimum: 0, maximum: 59 },
        second: { type: 'integer', minimum: 0, maximum: 59 },
        isLeapMonth: { type: 'boolean' },
        location: { type: 'string' },
        calendarMode: { type: 'string', enum: ['VN_HISTORICAL', 'VN_UTC7', 'CN_UTC8'] },
        leapMonthPolicy: { type: 'string', enum: ['keep', 'split-15', 'next-month', 'prev-month'] },
        lateZiPolicy: { type: 'string', enum: ['next-day', 'current-day'] },
        timeMode: { type: 'string', enum: ['civil', 'true-solar'] },
      },
      required: ['year', 'month', 'day'],
      additionalProperties: false,
    },
  },
  {
    name: 'find_auspicious_dates',
    title: 'Find Auspicious Dates (Trạch Nhật Electional Astrology)',
    description:
      'Deterministic electional astrology (Trạch Nhật) over NASA JPL DE440s (1900-2100): scores each date in a bounded range (<= 93 days) across 12 Trực, 28 Lunar Mansions, Hoàng/Hắc Đạo days & hours, classical taboos, and optional personal birth-chart resonance.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      properties: {
        startDate: { type: 'string', description: 'Start civil date in YYYY-MM-DD format.' },
        endDate: { type: 'string', description: 'Optional end civil date YYYY-MM-DD (max 93 days inclusive).' },
        activity: {
          type: 'string',
          enum: [
            'tong-quat',
            'khai-truong',
            'ky-hop-dong',
            'cuoi-hoi',
            'dong-tho',
            'nhap-trach',
            'xuat-hanh',
            'giao-dich',
          ],
        },
        location: { type: 'string' },
        calendarMode: { type: 'string', enum: ['VN_HISTORICAL', 'VN_UTC7', 'CN_UTC8'] },
        topN: { type: 'integer', minimum: 1, maximum: 31 },
        birth: {
          type: 'object',
          properties: {
            year: { type: 'integer', minimum: 1900, maximum: 2100 },
            month: { type: 'integer', minimum: 1, maximum: 12 },
            day: { type: 'integer', minimum: 1, maximum: 31 },
            hour: { type: 'integer', minimum: 0, maximum: 23 },
            minute: { type: 'integer', minimum: 0, maximum: 59 },
            gender: { type: 'string', enum: ['male', 'female'] },
            location: { type: 'string' },
            calendarMode: { type: 'string', enum: ['VN_HISTORICAL', 'VN_UTC7', 'CN_UTC8'] },
            timeMode: { type: 'string', enum: ['civil', 'true-solar'] },
          },
          required: ['year', 'month', 'day', 'hour', 'gender'],
          additionalProperties: false,
        },
      },
      required: ['startDate'],
      additionalProperties: false,
    },
  },
  {
    name: 'cast_western_natal',
    title: 'Cast Western Natal Chart (JPL DE440s SVNEPH02)',
    description:
      'Compute a deterministic Western natal chart (SVNEPH02 NASA JPL DE440s + Small-Body SPK, 9 house systems with >=66.55 deg Polar Fallback, Tropical & 5 Sidereal ayanamsas, Aspects, Hellenistic Dignities & Lots) with RFC 8785 SHA-256.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      required: ['birth'],
      additionalProperties: false,
      properties: {
        birth: WEST_BIRTH_MOMENT_SCHEMA,
        options: WEST_CHART_OPTIONS_SCHEMA,
      },
    },
  },
  {
    name: 'compute_transits',
    title: 'Compute Western Planetary Transits',
    description:
      'Compute planetary transits at transitUtcIso over a Western natal chart with house placements and applying/separating natal-to-transit aspects.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      required: ['natal', 'transitUtcIso'],
      additionalProperties: false,
      properties: {
        natal: WEST_BIRTH_MOMENT_SCHEMA,
        transitUtcIso: { type: 'string', format: 'date-time' },
        options: WEST_CHART_OPTIONS_SCHEMA,
      },
    },
  },
  {
    name: 'compute_synastry',
    title: 'Compute Western Dual-Chart Synastry',
    description:
      'Compute dual-chart Western synastry returning both natal charts, inter-chart aspects, and shortest-arc composite midpoints with RFC 8785 SHA-256.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      required: ['personA', 'personB'],
      additionalProperties: false,
      properties: {
        personA: WEST_BIRTH_MOMENT_SCHEMA,
        personB: WEST_BIRTH_MOMENT_SCHEMA,
        options: WEST_CHART_OPTIONS_SCHEMA,
      },
    },
  },
  {
    name: 'compute_profections',
    title: 'Compute Whole-Sign Annual Profections',
    description:
      'Compute Whole-Sign Annual Profection (profected house, sign, Lord of the Year, and activated natal placements) for targetAge.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      required: ['birth', 'targetAge'],
      additionalProperties: false,
      properties: {
        birth: WEST_BIRTH_MOMENT_SCHEMA,
        targetAge: { type: 'integer', minimum: 0, maximum: 130 },
        options: WEST_CHART_OPTIONS_SCHEMA,
      },
    },
  },
  {
    name: 'cast_qimen_chart',
    title: 'Cast QiMen Dun Jia Chart (Chai Bu Thời Gia Kỳ Môn Độn Giáp)',
    description:
      'Cast a deterministic Chai Bu (拆補) Thời Gia Chuyển Bàn QiMen Dun Jia (Kỳ Môn Độn Giáp) chart using NASA JPL DE440s 24 Solar Terms: Yang/Yin Dun, Thượng/Trung/Hạ Nguyên (Yuan), Ju (1..9), Earth & Heaven Plates, 9 Stars (Cửu Tinh), 8 Gates (Bát Môn), 8 Deities (Bát Thần), Tuần Thủ, Trực Phù, Trực Sử, Tuần Không, Mã Tinh, and RFC 8785 SHA-256 digest.',
    annotations: READ_ONLY_ANNOTATIONS,
    inputSchema: {
      type: 'object',
      required: ['year', 'month', 'day', 'hour'],
      additionalProperties: false,
      properties: {
        year: { type: 'integer', minimum: 1900, maximum: 2100 },
        month: { type: 'integer', minimum: 1, maximum: 12 },
        day: { type: 'integer', minimum: 1, maximum: 31 },
        hour: { type: 'integer', minimum: 0, maximum: 23 },
        minute: { type: 'integer', minimum: 0, maximum: 59, description: 'Default 0.' },
        second: { type: 'integer', minimum: 0, maximum: 59, description: 'Default 0.' },
        location: { type: 'string', description: 'Location in Vietnam (default "Hà Nội").' },
        calendarMode: { type: 'string', enum: ['VN_HISTORICAL', 'VN_UTC7', 'CN_UTC8'] },
        timeMode: { type: 'string', enum: ['civil', 'true-solar'] },
        lateZiPolicy: { type: 'string', enum: ['next-day', 'current-day'] },
      },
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
