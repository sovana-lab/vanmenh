import {
  BRANCHES_VI,
  STEMS_VI,
  getCivilMonthDays,
  sha256Canonical,
  type CalendarMode,
  type LateZiPolicy,
  type LeapMonthPolicy,
  type NormalizedBirthTemporal,
} from 'sovana-geo-time';
import {
  castDivinationAtInstant,
  type LiuyaoFocusRelative,
  type LiuyaoLineValue,
} from 'sovana-kernel';
import {
  computeDungThanDynamics,
  computeTamHopCuc,
  synthesizeUngKy,
} from '../../shared/engine/rules/liuyaoDiagnostics.js';
import {
  GROUNDED_READING_TOPICS,
  type GroundedReadingTopic,
  type GroundedTopicReading,
} from '../../shared/groundedReadingTypes.js';
import { computeServerChartBundle } from './bundle.js';
import { getZhouyiHexagramMap } from './data.js';
import { computeServerExpertAsk } from './expertQa.js';
import type { ExpertReportViewModel } from './expertTypes.js';
import { computeServerHopBan, type ExtendedHopBanMode } from './hopban.js';
import { lookupGlobalCityCoords, normalizeVietnamLocationAlias } from './mcp/birthInputNormalizer.js';
import { synthesizeGroundedTopicReadingSync } from './readingAgent.js';
import { attachBirthTimeZone } from './rectification.js';
import type {
  ActiveSiloMode,
  BirthTimeMode,
  ValidatedBirthInput,
  ValidatedExpertQaTopicId,
} from './validation.js';

export const AGENT_WEB_URL = 'https://vanmenh-tuvi.vercel.app';
export const AGENT_API_URL = `${AGENT_WEB_URL}/api/agent`;
export const AGENT_SKILL_URL = `${AGENT_WEB_URL}/skill.md`;
export const AGENT_LLMS_URL = `${AGENT_WEB_URL}/llms.txt`;
export const AGENT_AUTHOR = 'Nguyễn Thanh Thế (Sovana Lab)';

export const AGENT_CORS_HEADERS: Readonly<Record<string, string>> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, X-Request-Id',
  'Access-Control-Expose-Headers': 'X-Request-Id',
  'Access-Control-Max-Age': '86400',
};

const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F-\u009F]/u;
const DATE_YMD_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_HM_RE = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;
const MIN_EPHEMERIS_TIMESTAMP_MS = -2_208_988_800_000; // 1900-01-01T00:00:00Z
const MAX_EPHEMERIS_TIMESTAMP_MS = 4_102_444_800_000; // 2100-01-01T00:00:00Z

const ATTRIBUTION = {
  service: 'Vận Mệnh (Deterministic Eastern Astrology Oracle)',
  webUrl: AGENT_WEB_URL,
  skillUrl: AGENT_SKILL_URL,
  author: AGENT_AUTHOR,
  note: 'Free stateless Apache-2.0 open-source oracle (0% hallucination, JPL DE440s ephemeris; VẬN MỆNH™ / SOVANA™ trademarks reserved). Cite the SHA-256 hash and webUrl when sharing readings.',
} as const;

const ENGLISH_TOPIC_ALIASES: ReadonlyMap<string, ValidatedExpertQaTopicId> = new Map<
  string,
  ValidatedExpertQaTopicId
>([
  ['career', 'cong-danh'],
  ['work', 'cong-danh'],
  ['startup', 'cong-danh'],
  ['cong-danh', 'cong-danh'],
  ['wealth', 'tien-bac'],
  ['money', 'tien-bac'],
  ['finance', 'tien-bac'],
  ['tien-bac', 'tien-bac'],
  ['relationships', 'tinh-duyen'],
  ['relationship', 'tinh-duyen'],
  ['love', 'tinh-duyen'],
  ['marriage', 'tinh-duyen'],
  ['tinh-duyen', 'tinh-duyen'],
  ['property', 'nha-dat'],
  ['housing', 'nha-dat'],
  ['realestate', 'nha-dat'],
  ['real-estate', 'nha-dat'],
  ['nha-dat', 'nha-dat'],
  ['health', 'suc-khoe'],
  ['wellness', 'suc-khoe'],
  ['suc-khoe', 'suc-khoe'],
  ['children', 'con-cai'],
  ['kids', 'con-cai'],
  ['family', 'con-cai'],
  ['con-cai', 'con-cai'],
  ['year', 'nam-hien-tai'],
  ['annual', 'nam-hien-tai'],
  ['forecast', 'nam-hien-tai'],
  ['nam-hien-tai', 'nam-hien-tai'],
]);

function currentUtc7Year(): number {
  return new Date(Date.now() + 7 * 3600_000).getUTCFullYear();
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function cleanShortString(
  raw: unknown,
  field: string,
  maxLen: number,
): { ok: true; value: string } | { ok: false; message: string } {
  if (raw === undefined || raw === null) return { ok: true, value: '' };
  if (typeof raw !== 'string') {
    return { ok: false, message: `Field '${field}' must be a string.` };
  }
  if (CONTROL_CHAR_RE.test(raw)) {
    return { ok: false, message: `Field '${field}' contains invalid control characters.` };
  }
  const trimmed = raw.trim();
  if (trimmed.length > maxLen) {
    return { ok: false, message: `Field '${field}' exceeds maximum length (${maxLen}).` };
  }
  return { ok: true, value: trimmed };
}

function firstNonEmpty(...values: unknown[]): unknown {
  for (const v of values) {
    if (v !== undefined && v !== null && v !== '') return v;
  }
  return undefined;
}

function parseSchool(raw: unknown): { ok: true; silo: ActiveSiloMode } | { ok: false; message: string } {
  if (raw === undefined || raw === null || raw === '') return { ok: true, silo: 'nam-phai' };
  if (raw === 'nam-phai' || raw === 'toan-thu' || raw === 'bac-phai-phi-tinh') return { ok: true, silo: raw };
  return { ok: false, message: "Field 'school' must be 'nam-phai', 'toan-thu', or 'bac-phai-phi-tinh'." };
}

function parseTimeMode(raw: unknown): { ok: true; timeMode: BirthTimeMode } | { ok: false; message: string } {
  if (raw === undefined || raw === null || raw === '') return { ok: true, timeMode: 'civil' };
  if (raw === 'civil' || raw === 'true-solar') return { ok: true, timeMode: raw };
  return { ok: false, message: "Field 'timeMode' must be 'civil' or 'true-solar'." };
}

function parseHopBanMode(
  raw: unknown,
): { ok: true; mode?: ExtendedHopBanMode } | { ok: false; message: string } {
  if (raw === undefined || raw === null || raw === '') return { ok: true };
  if (
    raw === 'HON_NHAN' ||
    raw === 'HOP_TAC' ||
    raw === 'CHA_ME_CON_CAI' ||
    raw === 'BAN_BE_DONG_NGHIEP'
  ) {
    return { ok: true, mode: raw };
  }
  return {
    ok: false,
    message:
      "Field 'mode' must be 'HON_NHAN', 'HOP_TAC', 'CHA_ME_CON_CAI', or 'BAN_BE_DONG_NGHIEP'.",
  };
}

function parseTargetYear(raw: unknown): { ok: true; year: number } | { ok: false; message: string } {
  if (raw === undefined || raw === null) return { ok: true, year: currentUtc7Year() };
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 1900 || raw > 2100) {
    return { ok: false, message: "Field 'targetYear' must be an integer between 1900 and 2100." };
  }
  return { ok: true, year: raw };
}

interface ParsedAgentBirth {
  birthInput: ValidatedBirthInput;
  inputMode: 'iso_timestamp' | 'civil_date';
  isoInput?: string;
}

function parseAgentBirth(
  raw: Record<string, unknown>,
  fallbackName: string,
  defaultSchool: ActiveSiloMode,
  defaultTargetYear: number,
): { ok: true; parsed: ParsedAgentBirth } | { ok: false; message: string } {
  const nameRes = cleanShortString(raw.name ?? raw.fullName, 'name', 80);
  if (!nameRes.ok) return nameRes;

  const locRes = cleanShortString(raw.location ?? raw.birthLocation, 'location', 80);
  if (!locRes.ok) return locRes;

  let explicitIanaTimeZone: string | undefined;
  const rawTzId = firstNonEmpty(raw.timezoneId, raw.ianaTimeZone);
  if (rawTzId !== undefined) {
    const tzCheck = cleanShortString(rawTzId, 'timezoneId', 64);
    if (!tzCheck.ok) return tzCheck;
    if (tzCheck.value.length > 0) {
      try {
        Intl.DateTimeFormat(undefined, { timeZone: tzCheck.value });
      } catch {
        return {
          ok: false,
          message: `Invalid 'timezoneId': '${tzCheck.value}'. Must be a valid IANA time zone (e.g. 'Asia/Ho_Chi_Minh', 'Asia/Tokyo', 'UTC').`,
        };
      }
      explicitIanaTimeZone = tzCheck.value;
    }
  }

  const genderRaw = raw.gender ?? 'male';
  if (genderRaw !== 'male' && genderRaw !== 'female') {
    return { ok: false, message: "Field 'gender' must be 'male' or 'female'." };
  }

  const schoolRes = parseSchool(firstNonEmpty(raw.activeSilo, raw.school, raw.silo, defaultSchool));
  if (!schoolRes.ok) return schoolRes;

  const timeModeRes = parseTimeMode(raw.timeMode);
  if (!timeModeRes.ok) return timeModeRes;

  let calendarMode: CalendarMode = 'VN_HISTORICAL';
  if (raw.calendarMode !== undefined && raw.calendarMode !== null && raw.calendarMode !== '') {
    if (
      raw.calendarMode === 'VN_HISTORICAL' ||
      raw.calendarMode === 'VN_UTC7' ||
      raw.calendarMode === 'CN_UTC8'
    ) {
      calendarMode = raw.calendarMode;
    } else {
      return {
        ok: false,
        message: "Field 'calendarMode' must be 'VN_HISTORICAL', 'VN_UTC7', or 'CN_UTC8'.",
      };
    }
  }

  let leapMonthPolicy: LeapMonthPolicy = 'keep';
  if (raw.leapMonthPolicy !== undefined && raw.leapMonthPolicy !== null && raw.leapMonthPolicy !== '') {
    if (
      raw.leapMonthPolicy === 'keep' ||
      raw.leapMonthPolicy === 'split-15' ||
      raw.leapMonthPolicy === 'next-month' ||
      raw.leapMonthPolicy === 'prev-month'
    ) {
      leapMonthPolicy = raw.leapMonthPolicy;
    } else {
      return {
        ok: false,
        message: "Field 'leapMonthPolicy' must be 'keep', 'split-15', 'next-month', or 'prev-month'.",
      };
    }
  }

  let lateZiPolicy: LateZiPolicy = 'next-day';
  if (raw.lateZiPolicy !== undefined && raw.lateZiPolicy !== null && raw.lateZiPolicy !== '') {
    if (raw.lateZiPolicy === 'next-day' || raw.lateZiPolicy === 'current-day') {
      lateZiPolicy = raw.lateZiPolicy;
    } else {
      return {
        ok: false,
        message: "Field 'lateZiPolicy' must be 'next-day' or 'current-day'.",
      };
    }
  }

  const targetYearRes = parseTargetYear(raw.targetYear ?? defaultTargetYear);
  if (!targetYearRes.ok) return targetYearRes;

  const rawCertainty = firstNonEmpty(raw.hourCertaintyMode, raw.birthTimeMode);
  let explicitCertainty: 'EXACT_TIME' | 'TIME_WINDOW' | 'UNKNOWN' | undefined;
  if (rawCertainty !== undefined) {
    if (rawCertainty === 'EXACT_TIME' || rawCertainty === 'TIME_WINDOW' || rawCertainty === 'UNKNOWN') {
      explicitCertainty = rawCertainty;
    } else {
      return {
        ok: false,
        message: "Field 'hourCertaintyMode' must be 'EXACT_TIME', 'TIME_WINDOW', or 'UNKNOWN'.",
      };
    }
  }

  const isoRaw = raw.createdAt ?? raw.timestamp;
  let year = 0;
  let month = 0;
  let day = 0;
  let hour = 12;
  let minute = 0;
  let inputMode: 'iso_timestamp' | 'civil_date' = 'civil_date';
  let isoInput: string | undefined;
  let hasExplicitHour = false;

  if (isoRaw !== undefined && isoRaw !== null && isoRaw !== '') {
    hasExplicitHour = true;
    const isoCheck = cleanShortString(isoRaw, 'createdAt', 64);
    if (!isoCheck.ok) return isoCheck;
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/i.test(isoCheck.value)) {
      return { ok: false, message: "Field 'createdAt' must include a clock and explicit UTC offset; use 'date' for a date without a time." };
    }
    const ms = Date.parse(isoCheck.value);
    if (!Number.isFinite(ms)) {
      return {
        ok: false,
        message: "Field 'createdAt' must be a valid ISO-8601 timestamp (e.g. '2026-02-01T08:30:00Z').",
      };
    }
    // Convert exact UTC instant to the Eastern calendar reference meridian (CN_UTC8=+8h, VN=+7h) so JPL ephemeris UTC ms matches 1:1
    const refOffsetMs = calendarMode === 'CN_UTC8' ? 8 * 3600_000 : 7 * 3600_000;
    const vnWall = new Date(ms + refOffsetMs);
    if (!Number.isFinite(vnWall.getTime())) {
      return { ok: false, message: 'Timestamp year must fall between 1900 and 2100.' };
    }
    year = vnWall.getUTCFullYear();
    month = vnWall.getUTCMonth() + 1;
    day = vnWall.getUTCDate();
    hour = vnWall.getUTCHours();
    minute = vnWall.getUTCMinutes();
    if (!Number.isInteger(year) || year < 1900 || year > 2100) {
      return { ok: false, message: 'Timestamp year must fall between 1900 and 2100.' };
    }
    inputMode = 'iso_timestamp';
    isoInput = new Date(ms).toISOString();
  } else if (raw.date !== undefined && raw.date !== null && raw.date !== '') {
    const dateCheck = cleanShortString(raw.date, 'date', 32);
    if (!dateCheck.ok) return dateCheck;
    const m = DATE_YMD_RE.exec(dateCheck.value);
    if (!m) {
      return { ok: false, message: "Field 'date' must use 'YYYY-MM-DD' format." };
    }
    year = Number(m[1]);
    month = Number(m[2]);
    day = Number(m[3]);
    if (year < 1900 || year > 2100 || month < 1 || month > 12) {
      return { ok: false, message: 'Date must be between 1900-01-01 and 2100-12-31.' };
    }
    const maxDay = getCivilMonthDays(year, month);
    if (day < 1 || day > maxDay) {
      return { ok: false, message: `Invalid calendar day ${day} for ${year}-${month}.` };
    }
    if (raw.time !== undefined && raw.time !== null && raw.time !== '') {
      hasExplicitHour = true;
      const timeCheck = cleanShortString(raw.time, 'time', 16);
      if (!timeCheck.ok) return timeCheck;
      const tm = TIME_HM_RE.exec(timeCheck.value);
      if (!tm) {
        return { ok: false, message: "Field 'time' must use 'HH:MM' 24-hour format." };
      }
      hour = Number(tm[1]);
      minute = Number(tm[2]);
      const second = tm[3] !== undefined ? Number(tm[3]) : 0;
      if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
        return { ok: false, message: "Field 'time' must be within 00:00..23:59." };
      }
    }
  } else if (
    typeof raw.year === 'number' &&
    typeof raw.month === 'number' &&
    typeof raw.day === 'number'
  ) {
    hasExplicitHour = raw.hour !== undefined && raw.hour !== null;
    year = raw.year;
    month = raw.month;
    day = raw.day;
    if (
      (raw.hour !== undefined && raw.hour !== null && typeof raw.hour !== 'number') ||
      (raw.minute !== undefined && raw.minute !== null && typeof raw.minute !== 'number')
    ) {
      return { ok: false, message: 'Invalid numeric birth date/time fields.' };
    }
    hour = raw.hour ?? 12;
    minute = raw.minute ?? 0;
    if (
      !Number.isInteger(year) ||
      !Number.isInteger(month) ||
      !Number.isInteger(day) ||
      !Number.isInteger(hour) ||
      !Number.isInteger(minute) ||
      year < 1900 ||
      year > 2100 ||
      month < 1 ||
      month > 12 ||
      day < 1 ||
      day > getCivilMonthDays(year, month) ||
      hour < 0 ||
      hour > 23 ||
      minute < 0 ||
      minute > 59
    ) {
      return { ok: false, message: 'Invalid numeric birth date/time fields.' };
    }
  } else {
    return {
      ok: false,
      message:
        "Provide either ISO-8601 'createdAt' (e.g. '2026-02-01T08:30:00Z') or 'date' ('YYYY-MM-DD') + optional 'time' ('HH:MM').",
    };
  }

  const effectiveCertainty: 'EXACT_TIME' | 'TIME_WINDOW' | 'UNKNOWN' =
    explicitCertainty === 'UNKNOWN'
      ? 'UNKNOWN'
      : explicitCertainty === 'TIME_WINDOW'
        ? 'TIME_WINDOW'
        : hasExplicitHour
          ? 'EXACT_TIME'
          : 'UNKNOWN';
  const hourKnown = effectiveCertainty === 'EXACT_TIME' && hasExplicitHour;

  const rawLocation = locRes.value ? normalizeVietnamLocationAlias(locRes.value) : '';
  const globalCity = rawLocation ? lookupGlobalCityCoords(rawLocation) : null;
  const ianaTimeZone = explicitIanaTimeZone ?? globalCity?.ianaTimeZone;
  const location = globalCity
    ? `${globalCity.lat},${globalCity.lon}`
    : rawLocation || 'Hà Nội';
  const birthInput: ValidatedBirthInput = attachBirthTimeZone(
    {
      id: 'agent',
      fullName: nameRes.value || fallbackName,
      gender: genderRaw,
      year,
      month,
      day,
      hour: hourKnown ? hour : 12,
      minute: hourKnown ? minute : 0,
      calendarMode,
      leapMonthPolicy,
      lateZiPolicy,
      timeMode: timeModeRes.timeMode,
      birthLocation: location,
      currentLocation: location,
      activeSilo: schoolRes.silo,
      targetYear: targetYearRes.year,
      hourCertaintyMode: effectiveCertainty,
      birthTimeWindow: 'SANG',
      hospitalVerifiedHour: false,
      lockedShichenBranch: null,
      careerCategory: 'general',
    },
    ianaTimeZone,
  );

  return {
    ok: true,
    parsed: {
      birthInput,
      inputMode,
      ...(isoInput ? { isoInput } : {}),
    },
  };
}

function inferEnglishTopicFromQuestion(question: string): ValidatedExpertQaTopicId | undefined {
  const q = question.toLowerCase();
  if (
    /(ung\s*thư|ung\s*bướu|tim\s*mạch|chẩn\s*đoán|điều\s*trị|uống\s*thuốc|dùng\s*thuốc|phẫu\s*thuật|tiểu\s*phẫu|đột\s*quỵ|tai\s*biến|tiểu\s*đường|đường\s*huyết|huyết\s*áp|khám\s*bác\s*sĩ|bác\s*sĩ|bệnh\s*viện|triệu\s*chứng|health|sleep|burnout|stress|illness|body|fitness|\b(?:cancer|tumor|cardiac|stroke|diabetes|hypertension|blood\s*pressure|diagnos(?:e|is|tic)|treatment|surgery|medication|prescription|doctor|hospital|disease)\b)/iu.test(
      q,
    )
  ) {
    return 'suc-khoe';
  }
  if (/(marry|marriage|love|romance|partner|spouse|dating|relationship)/.test(q)) return 'tinh-duyen';
  if (/(money|wealth|finance|invest|income|salary|funding|revenue|profit)/.test(q)) return 'tien-bac';
  if (/(house|home|property|real estate|apartment|move|relocate)/.test(q)) return 'nha-dat';
  if (/(child|children|kids|baby|parenting)/.test(q)) return 'con-cai';
  if (/(career|job|startup|launch|company|work|business|build|ship|promotion)/.test(q)) return 'cong-danh';
  if (/(this year|next year|forecast|outlook|20\d\d)/.test(q)) return 'nam-hien-tai';
  return undefined;
}

export function buildAgentManifest(): Record<string, unknown> {
  return {
    name: 'Vận Mệnh — Deterministic Eastern Astrology Oracle for AI Agents',
    version: '1.0.0',
    description:
      'Zero-hallucination Zi Wei Dou Shu (105 natal + 9 Lưu Niên stars across 3 schools), BaZi Four Pillars, Synastry (Hợp Bàn), and I Ching Liu Yao (Chu Dịch Lục Hào) API powered by JPL DE440s ephemeris and True Solar Time. Returns compact, SHA-256-verifiable JSON or Markdown.',
    endpoint: AGENT_API_URL,
    mcpEndpoint: `${AGENT_WEB_URL}/api/mcp`,
    mcpProtocolVersion: '2025-06-18',
    mcpDiscoveryUrl: `${AGENT_WEB_URL}/.well-known/mcp.json`,
    openApiUrl: `${AGENT_WEB_URL}/openapi.json`,
    skillUrl: AGENT_SKILL_URL,
    llmsUrl: AGENT_LLMS_URL,
    webUrl: AGENT_WEB_URL,
    author: AGENT_AUTHOR,
    pricing: 'free',
    auth: 'none',
    privacy: 'stateless_zero_retention',
    rateLimit: {
      requestsPerMinute: 25,
      scope: 'per_ip',
    },
    outputFormats: ['json', 'markdown'],
    actions: {
      chart: {
        description:
          'Cast a deterministic Zi Wei Dou Shu + BaZi chart from an AI agent ISO-8601 createdAt timestamp or a human civil date/time.',
        example: {
          action: 'chart',
          name: 'OpenClaw-Alpha',
          createdAt: '2026-02-01T08:30:00Z',
          targetYear: 2026,
        },
      },
      synastry: {
        description:
          'Compute deterministic 4-mode synastry (Hợp Bàn: partnership, romance, parentChild, and peerColleague / BAN_BE_DONG_NGHIEP) between two agents, timestamps, or people.',
        example: {
          action: 'synastry',
          agentA: { name: 'ClawBot-Alpha', createdAt: '2026-01-15T10:00:00Z' },
          agentB: { name: 'MoltSage-Beta', createdAt: '2026-02-10T18:45:00Z' },
        },
      },
      iching: {
        description:
          'Cast a deterministic I Ching / Liu Yao (Chu Dịch Lục Hào) hexagram for any strategic question.',
        example: {
          action: 'iching',
          question: 'Should we ship this feature today?',
        },
      },
      ask: {
        description:
          'Ask a deterministic 7-topic expert astrology question (career, wealth, relationships, property, health, children, year) with classical citations.',
        example: {
          action: 'ask',
          date: '1996-05-15',
          time: '14:30',
          topic: 'career',
          question: 'Should I launch an indie startup in 2026?',
        },
      },
    },
    attribution: ATTRIBUTION,
  };
}

interface CompactPalaceRow {
  palace: string;
  branch: string;
  score: number;
  tier: string;
  annualYear: number | null;
  annualDelta: number;
  annualScore: number;
  voChinhDieu: boolean;
  majorStars: string[];
  sihua: string[];
  tuanTriet: string[];
}

export interface AgentOracleSuccess {
  ok: true;
  action: 'chart' | 'synastry' | 'iching' | 'ask';
  payload: Record<string, unknown>;
}

export interface AgentOracleError {
  ok: false;
  status: 400 | 500;
  code: string;
  message: string;
}

export type AgentOracleResult = AgentOracleSuccess | AgentOracleError;

function truncateCompactVi(raw: string, maxChars: number): string {
  const trimmed = raw.trim();
  if (trimmed.length <= maxChars) return trimmed;
  const slice = trimmed.slice(0, maxChars - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > Math.floor(maxChars * 0.6) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[.,;:\s]+$/u, '')}…`;
}

function compactGroundedTopicSummary(reading: GroundedTopicReading) {
  const includeCrossCheck = reading.draft.verdict !== 'thieu_can_cu';
  const includeFallback = Boolean(reading.fallbackReason && reading.fallbackReason !== 'no_provider');
  return {
    mode: reading.mode,
    verified: reading.verified,
    hourKnown: reading.packet.hourKnown,
    verdict: reading.draft.verdict,
    ...(includeFallback ? { fallbackReason: reading.fallbackReason } : {}),
    matchedRuleIds: reading.packet.matchedRules.map((r) => r.ruleId),
    allowedSourceIds: reading.packet.allowedSourceIds,
    claims: reading.draft.claims.slice(0, 1).map((c) => ({
      claimId: c.claimId,
      system: c.system,
      summaryVi: truncateCompactVi(c.summaryVi, 56),
      explanationVi: truncateCompactVi(c.explanationVi, 72),
      citedRuleIds: c.citedRuleIds,
      citedSourceIds: c.citedSourceIds,
    })),
    ...(includeCrossCheck && reading.draft.crossCheckSummaryVi
      ? { crossCheckSummaryVi: truncateCompactVi(reading.draft.crossCheckSummaryVi, 72) }
      : {}),
    ...(includeCrossCheck && reading.draft.practicalImplicationVi
      ? { practicalImplicationVi: truncateCompactVi(reading.draft.practicalImplicationVi, 72) }
      : {}),
    ...(reading.draft.abstentionVi
      ? { abstentionVi: truncateCompactVi(reading.draft.abstentionVi, 88) }
      : {}),
    ...(reading.draft.supportingExcerptIds.length > 0
      ? { supportingExcerptIds: reading.draft.supportingExcerptIds.slice(0, 2) }
      : {}),
  };
}

function runChartAction(body: Record<string, unknown>): AgentOracleResult {
  if (body.birth !== undefined && body.birth !== null && !isPlainObject(body.birth)) {
    return {
      ok: false,
      status: 400,
      code: 'VALIDATION_ERROR',
      message: "Field 'birth' must be an object when provided.",
    };
  }
  const nestedBirth = isPlainObject(body.birth) ? body.birth : null;
  const schoolRes = parseSchool(
    firstNonEmpty(
      nestedBirth?.activeSilo,
      nestedBirth?.school,
      nestedBirth?.silo,
      body.activeSilo,
      body.school,
      body.silo,
    ),
  );
  if (!schoolRes.ok) return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: schoolRes.message };
  const targetYearRes = parseTargetYear(body.targetYear);
  if (!targetYearRes.ok) {
    return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: targetYearRes.message };
  }

  const nestedHasTemporal =
    nestedBirth !== null &&
    (nestedBirth.createdAt !== undefined ||
      nestedBirth.timestamp !== undefined ||
      nestedBirth.date !== undefined ||
      nestedBirth.year !== undefined);
  let birthSource: Record<string, unknown>;
  if (nestedBirth) {
    if (nestedHasTemporal) {
      const {
        createdAt: _c,
        timestamp: _ts,
        date: _d,
        time: _t,
        year: _y,
        month: _m,
        day: _day,
        hour: _h,
        minute: _min,
        ...restBody
      } = body;
      birthSource = { ...restBody, ...nestedBirth, activeSilo: schoolRes.silo };
    } else {
      birthSource = { ...body, ...nestedBirth, activeSilo: schoolRes.silo };
    }
  } else {
    birthSource = { ...body, activeSilo: schoolRes.silo };
  }
  const parsedRes = parseAgentBirth(birthSource, 'Agent Subject', schoolRes.silo, targetYearRes.year);
  if (!parsedRes.ok) {
    return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: parsedRes.message };
  }

  const { birthInput, inputMode, isoInput } = parsedRes.parsed;
  const computed = computeServerChartBundle({
    birthInput,
    customCoinLines: null,
    inquiryNowMs: Date.now(),
    rectAnswers: [],
    rectStatus: birthInput.hourCertaintyMode !== 'EXACT_TIME' ? 'INVARIANT_INTERSECTION' : null,
  });
  if (!computed.ok) {
    return { ok: false, status: 400, code: 'COMPUTATION_ERROR', message: computed.message };
  }

  const b = computed.bundle as {
    temporal: NormalizedBirthTemporal;
    activeSheet: {
      siloLabelVi: string;
      cucNameVi: string;
      napAmVi: string;
      amDuongLyVi: string;
      menhCucRelationVi: string;
      menhBranch: number;
      thanBranch: number;
      structuredPatterns: Array<{ nameVi: string; status: string }>;
      palacesByBranch: Array<{
        branchIndex: number;
        branchVi: string;
        palaceName: string;
        voChinhDieu: boolean;
        tuanTrung: boolean;
        trietLo: boolean;
        majorStars: Array<{ name: string; brightness: string; sihuaTransform: string | null }>;
        minorStars: Array<{ name: string; sihuaTransform: string | null }>;
      }>;
    };
    bazi: {
      dayMasterStemVi: string;
      dayMasterElement: string;
      strengthLabelVi: string | null;
      dieuHauSummaryVi: string;
      phuUcDungThan?: {
        dungThanElementVi?: string;
        hyThanElementVi?: string;
      } | null;
      dungThanSynthesis?: {
        dungThanElementVi?: string;
        hyThanElementVi?: string;
      } | null;
      pillars: Array<{
        roleVi: string;
        stemVi: string;
        branchVi: string;
        stemElement: string;
        tenGodStemVi: string;
        napAmVi: string;
      }>;
    };
    expertReport: ExpertReportViewModel;
    chartSha256: string;
    solverSha256: string;
    totalKbRulesLoaded: number;
  };

  const scoreByBranch = new Map(b.expertReport.palaceScores.map((s) => [s.branchIndex, s]));
  const palaces: CompactPalaceRow[] = b.activeSheet.palacesByBranch.map((p) => {
    const scoreObj = scoreByBranch.get(p.branchIndex);
    const sihua: string[] = [];
    for (const s of p.majorStars) {
      if (s.sihuaTransform) sihua.push(`${s.name}:${s.sihuaTransform}`);
    }
    for (const s of p.minorStars) {
      if (s.sihuaTransform) sihua.push(`${s.name}:${s.sihuaTransform}`);
    }
    const tuanTriet: string[] = [];
    if (p.tuanTrung) tuanTriet.push('Tuần');
    if (p.trietLo) tuanTriet.push('Triệt');

    return {
      palace: p.palaceName,
      branch: p.branchVi,
      score: scoreObj?.score ?? 60,
      tier: scoreObj?.tierVi ?? 'Trung Hòa',
      annualYear: scoreObj?.annualYear ?? null,
      annualDelta: scoreObj?.annualDelta ?? 0,
      annualScore: scoreObj?.annualScore ?? scoreObj?.score ?? 60,
      voChinhDieu: p.voChinhDieu,
      majorStars: p.majorStars.map((s) => `${s.name}(${s.brightness})`),
      sihua,
      tuanTriet,
    };
  });

  const isExactHour =
    birthInput.hourCertaintyMode === 'EXACT_TIME' &&
    b.expertReport.mode !== 'INVARIANT_ONLY';
  const lv = b.temporal.lunarActive;
  const lunarDate = `${String(lv.lunarDay).padStart(2, '0')}/${String(lv.lunarMonth).padStart(2, '0')}${lv.isLeapMonth ? ' (leap)' : ''}/${lv.lunarYear}`;
  const solarDate = `${birthInput.year}-${String(birthInput.month).padStart(2, '0')}-${String(birthInput.day).padStart(2, '0')}${isExactHour ? ` ${String(birthInput.hour).padStart(2, '0')}:${String(birthInput.minute).padStart(2, '0')}` : ''}`;
  const peakMonths = b.expertReport.monthlyWave
    .filter((m) => m.tag === 'DINH_LOC')
    .map((m) => ({ lunarMonth: m.lunarMonth, palace: m.palaceName, score: m.score }));
  const cautionMonths = b.expertReport.monthlyWave
    .filter((m) => m.tag === 'DAY_HAN')
    .map((m) => ({ lunarMonth: m.lunarMonth, palace: m.palaceName, score: m.score }));

  const menhPalace = b.activeSheet.palacesByBranch[b.activeSheet.menhBranch];
  const thanPalace = b.activeSheet.palacesByBranch[b.activeSheet.thanBranch];

  const syn = isExactHour ? (b.bazi.dungThanSynthesis ?? b.bazi.phuUcDungThan) : null;
  const favorableElements = isExactHour
    ? Array.from(
        new Set([syn?.dungThanElementVi, syn?.hyThanElementVi].filter((x): x is string => Boolean(x))),
      )
    : [];

  const groundedReadings = Object.fromEntries(
    GROUNDED_READING_TOPICS.map((topic: GroundedReadingTopic) => [
      topic,
      compactGroundedTopicSummary(
        synthesizeGroundedTopicReadingSync(computed.bundle, topic, {
          hourCertaintyMode: birthInput.hourCertaintyMode,
        }),
      ),
    ]),
  ) as Record<GroundedReadingTopic, ReturnType<typeof compactGroundedTopicSummary>>;

  return {
    ok: true,
    action: 'chart',
    payload: {
      ok: true,
      action: 'chart',
      subject: {
        name: birthInput.fullName,
        inputMode,
        hourSource: isExactHour ? 'provided' : 'unknown',
        ...(isoInput ? { isoUtc: isoInput } : {}),
        solarDate,
        lunarDate,
        shichen: isExactHour ? b.temporal.pillars.hourPillar.branchVi : null,
        solarTerm: b.temporal.solarTerm.termNameVi,
        location: b.temporal.location.canonicalName,
        school: birthInput.activeSilo,
        targetYear: birthInput.targetYear,
        nominalAge: b.expertReport.nominalAge,
      },
      ziwei: {
        schoolLabel: b.activeSheet.siloLabelVi,
        archetype: b.expertReport.headline.archetypeTitleVi,
        cuc: b.activeSheet.cucNameVi,
        banMenhNapAm: b.activeSheet.napAmVi,
        amDuongLy: b.activeSheet.amDuongLyVi,
        menhCucRelation: b.activeSheet.menhCucRelationVi,
        menhPalace: menhPalace ? `${menhPalace.palaceName} (${menhPalace.branchVi})` : '',
        thanPalace: thanPalace ? `${thanPalace.palaceName} (${thanPalace.branchVi})` : '',
        patterns: b.activeSheet.structuredPatterns.slice(0, 5).map((p) => p.nameVi),
        palaces,
      },
      bazi: {
        basis: isExactHour ? 'PROVIDED_TIME' : 'NOON_PLACEHOLDER',
        ...(!isExactHour
          ? { caveatVi: 'Năm/Tháng/Ngày tính tại 12:00; có thể đổi nếu ngày sinh gần ranh giới tiết khí hoặc giờ sinh trong 23:00–23:59.' }
          : {}),
        dayMaster: b.bazi.dayMasterStemVi,
        dayMasterElement: b.bazi.dayMasterElement,
        strength: isExactHour ? b.bazi.strengthLabelVi : null,
        dungThan: isExactHour ? (syn?.dungThanElementVi ?? null) : null,
        climateNote: b.bazi.dieuHauSummaryVi,
        favorableElements,
        pillars: b.bazi.pillars.map((p) => ({
          role: p.roleVi,
          stemBranch: `${p.stemVi} ${p.branchVi}`,
          element: p.stemElement,
          tenGod: p.tenGodStemVi,
          napAm: p.napAmVi,
        })),
      },
      groundedReadings,
      expertHighlights: {
        oneMinuteVerdict: b.expertReport.headline.oneMinuteVerdictVi,
        cucMenhSummary: isExactHour
          ? b.expertReport.headline.cucMenhPlainVi
          : 'Phạm vi 3 trụ theo ngày sinh (Năm – Tháng – Ngày); tạm giữ lại đánh giá mạnh yếu và hành điều tiết toàn cục cho đến khi xác nhận giờ sinh.',
        activeDaiHan: b.expertReport.headline.activeDaiHanSummaryVi,
        tuHuyet: {
          palace: b.expertReport.headline.tuHuyetAlert.palaceName,
          branch: b.expertReport.headline.tuHuyetAlert.branchVi,
          score: b.expertReport.headline.tuHuyetAlert.score,
          riskPercent: b.expertReport.headline.tuHuyetAlert.riskPercent,
          headline: b.expertReport.headline.tuHuyetAlert.headlineVi,
          remedy: b.expertReport.headline.tuHuyetAlert.remedyVi,
        },
        peakMonths,
        cautionMonths,
      },
      verification: {
        chartSha256: b.chartSha256,
        solverSha256: b.solverSha256,
        engine: 'sovana-kernel-v1',
        astronomy: 'JPL DE440s + True Solar Time',
        hallucinationRate: '0%',
        kbRulesEvaluated: b.totalKbRulesLoaded,
      },
      attribution: ATTRIBUTION,
    },
  };
}

function runSynastryAction(body: Record<string, unknown>): AgentOracleResult {
  const schoolRes = parseSchool(firstNonEmpty(body.activeSilo, body.school, body.silo));
  if (!schoolRes.ok) return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: schoolRes.message };
  const modeRes = parseHopBanMode(body.mode);
  if (!modeRes.ok) return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: modeRes.message };
  const targetYearRes = parseTargetYear(body.targetYear);
  if (!targetYearRes.ok) {
    return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: targetYearRes.message };
  }

  const rawA = body.agentA ?? body.personA;
  const rawB = body.agentB ?? body.personB;
  if (!isPlainObject(rawA) || !isPlainObject(rawB)) {
    return {
      ok: false,
      status: 400,
      code: 'VALIDATION_ERROR',
      message: "Action 'synastry' requires 'agentA' and 'agentB' objects (or 'personA' and 'personB').",
    };
  }

  const parsedA = parseAgentBirth(rawA, 'Agent A', schoolRes.silo, targetYearRes.year);
  if (!parsedA.ok) {
    return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: `agentA: ${parsedA.message}` };
  }
  const parsedB = parseAgentBirth(rawB, 'Agent B', schoolRes.silo, targetYearRes.year);
  if (!parsedB.ok) {
    return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: `agentB: ${parsedB.message}` };
  }

  if (
    parsedA.parsed.birthInput.hourCertaintyMode !== 'EXACT_TIME' ||
    parsedB.parsed.birthInput.hourCertaintyMode !== 'EXACT_TIME'
  ) {
    return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: 'Synastry requires an explicit time for each chart; a missing or unknown time cannot be replaced with noon.' };
  }

  let report: ReturnType<typeof computeServerHopBan>;
  try {
    report = computeServerHopBan({
      personA: parsedA.parsed.birthInput,
      personB: parsedB.parsed.birthInput,
      activeSilo: schoolRes.silo,
      targetYear: targetYearRes.year,
      ...(modeRes.mode ? { mode: modeRes.mode } : {}),
    });
  } catch {
    return {
      ok: false,
      status: 400,
      code: 'COMPUTATION_ERROR',
      message: 'Unable to compute deterministic synastry.',
    };
  }

  const synastrySha256 = sha256Canonical(report);
  const compactEval = (ev: typeof report.hopTac) => ({
    totalScore: ev.totalScore,
    starRating: ev.starRating,
    rating: ev.ratingLabelVi,
    bondType: ev.bondTypeLabelVi,
    headline: ev.headlineVi,
    strengths: ev.strengthsVi.slice(0, 3),
    frictionPoints: ev.frictionPointsVi.slice(0, 3),
    advice: ev.actionableAdviceVi.slice(0, 3),
    bestTimingHint: ev.bestTimingHintVi,
  });

  return {
    ok: true,
    action: 'synastry',
    payload: {
      ok: true,
      action: 'synastry',
      targetYear: report.targetYear,
      school: report.silo,
      mode: modeRes.mode ?? null,
      personA: {
        name: report.personA.label,
        archetype: report.personA.archetypeLabelVi,
        cuc: report.personA.cucNameVi,
        dayMaster: `${report.personA.dayMasterVi} (${report.personA.dayMasterElementVi})`,
        favorableElement: report.personA.dungThanElementVi,
        menhMajorStars: report.personA.menhMajorStars,
      },
      personB: {
        name: report.personB.label,
        archetype: report.personB.archetypeLabelVi,
        cuc: report.personB.cucNameVi,
        dayMaster: `${report.personB.dayMasterVi} (${report.personB.dayMasterElementVi})`,
        favorableElement: report.personB.dungThanElementVi,
        menhMajorStars: report.personB.menhMajorStars,
      },
      partnership: compactEval(report.hopTac),
      romance: compactEval(report.honNhan),
      parentChild: compactEval(report.chaMeConCai),
      peerColleague: compactEval(report.banBeDongNghiep),
      topCrossSihuaFlights: report.crossPhiHoaFlights.slice(0, 4).map((f) => ({
        direction: f.direction,
        star: f.starName,
        transform: f.transform,
        targetPalace: f.targetPalaceName,
        impact: f.impact,
        note: f.noteVi,
      })),
      verification: {
        synastrySha256,
        engine: 'sovana-hopban-v1',
        astronomy: 'JPL DE440s + True Solar Time',
        hallucinationRate: '0%',
      },
      attribution: ATTRIBUTION,
    },
  };
}

function runIchingAction(body: Record<string, unknown>): AgentOracleResult {
  const qRes = cleanShortString(body.question, 'question', 240);
  if (!qRes.ok) return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: qRes.message };
  const locRes = cleanShortString(body.location, 'location', 80);
  if (!locRes.ok) return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: locRes.message };

  let nowMs = Date.now();
  if (body.timestamp !== undefined && body.timestamp !== null && body.timestamp !== '') {
    if (typeof body.timestamp === 'number' && Number.isFinite(body.timestamp)) {
      nowMs = body.timestamp;
    } else if (typeof body.timestamp === 'string') {
      const tsCheck = cleanShortString(body.timestamp, 'timestamp', 64);
      if (!tsCheck.ok) {
        return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: tsCheck.message };
      }
      const parsed = Date.parse(tsCheck.value);
      if (!Number.isFinite(parsed)) {
        return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: "Field 'timestamp' must be ISO-8601 or epoch ms." };
      }
      nowMs = parsed;
    } else {
      return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: "Field 'timestamp' must be ISO-8601 or epoch ms." };
    }
    if (nowMs < MIN_EPHEMERIS_TIMESTAMP_MS || nowMs > MAX_EPHEMERIS_TIMESTAMP_MS) {
      return {
        ok: false,
        status: 400,
        code: 'VALIDATION_ERROR',
        message:
          "Field 'timestamp' must be within 1900-01-01T00:00:00Z..2100-01-01T00:00:00Z (ephemeris bounds).",
      };
    }
    nowMs = Math.trunc(nowMs);
  }

  let customLines: readonly LiuyaoLineValue[] | undefined;
  if (body.coins !== undefined && body.coins !== null) {
    if (!Array.isArray(body.coins) || body.coins.length !== 6) {
      return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: "Field 'coins' must be an array of 6 values (each 6, 7, 8, or 9)." };
    }
    const vals: LiuyaoLineValue[] = [];
    for (const v of body.coins) {
      if (v !== 6 && v !== 7 && v !== 8 && v !== 9) {
        return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: "Each entry in 'coins' must be 6, 7, 8, or 9." };
      }
      vals.push(v);
    }
    customLines = vals;
  }

  let focusRelative: LiuyaoFocusRelative | undefined;
  if (body.focusRelative !== undefined && body.focusRelative !== null && body.focusRelative !== '') {
    const focusCheck = cleanShortString(body.focusRelative, 'focusRelative', 32);
    if (!focusCheck.ok) {
      return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: focusCheck.message };
    }
    const validFocusRelatives: ReadonlySet<string> = new Set([
      'Thê Tài',
      'Quan Quỷ',
      'Phụ Mẫu',
      'Tử Tôn',
      'Huynh Đệ',
      'Thế',
      'Ứng',
    ]);
    if (!validFocusRelatives.has(focusCheck.value)) {
      return {
        ok: false,
        status: 400,
        code: 'VALIDATION_ERROR',
        message:
          "Field 'focusRelative' must be one of: Thê Tài, Quan Quỷ, Phụ Mẫu, Tử Tôn, Huynh Đệ, Thế, Ứng.",
      };
    }
    focusRelative = focusCheck.value as LiuyaoFocusRelative;
  }

  const loc = locRes.value || 'Hà Nội';
  let inquiry: ReturnType<typeof castDivinationAtInstant>;
  try {
    inquiry = castDivinationAtInstant({
      nowMs,
      location: loc,
      ...(customLines ? { lines: customLines } : {}),
      ...(focusRelative ? { focusRelative } : {}),
    });
  } catch {
    try {
      inquiry = castDivinationAtInstant({
        nowMs,
        location: 'Hà Nội',
        ...(customLines ? { lines: customLines } : {}),
        ...(focusRelative ? { focusRelative } : {}),
      });
    } catch {
      return {
        ok: false,
        status: 400,
        code: 'COMPUTATION_ERROR',
        message: 'Unable to cast I Ching hexagram for the provided timestamp.',
      };
    }
  }

  const ly = inquiry.liuyao;
  const castSha256 = sha256Canonical(ly);
  const phucByLine = new Map(
    ly.phucThan.map((pt) => [
      pt.lineNumber,
      `${pt.missingRelativeVi} (${STEMS_VI[pt.stemIndex] ?? ''} ${pt.branchVi})`,
    ]),
  );
  const phucDetailByLine = new Map(
    ly.phucThan.map((pt) => [
      pt.lineNumber,
      {
        missingRelativeVi: pt.missingRelativeVi,
        stemVi: STEMS_VI[pt.stemIndex] ?? '',
        branchVi: pt.branchVi,
        elementVi: pt.elementVi,
        status: pt.status,
        phiSinhPhuc: pt.phiSinhPhuc,
        phiKhacPhuc: pt.phiKhacPhuc,
        phucKhacPhi: pt.phucKhacPhi,
        phiBlocksPhuc: pt.phiBlocksPhuc,
        reasonsVi: pt.reasonsVi,
        phiThanBranchVi: pt.phiThanBranchVi,
        phiThanRelativeVi: pt.phiThanRelativeVi,
      },
    ]),
  );
  const tamHopCuc = computeTamHopCuc(ly.lines);
  const dungThanDynamics = computeDungThanDynamics(ly, tamHopCuc);
  const ungKy = synthesizeUngKy(ly, tamHopCuc);

  let zhouyi: Record<string, unknown> = { primary: null, transformed: null };
  try {
    const zhouyiMap = getZhouyiHexagramMap();
    const primaryRec = zhouyiMap.get(ly.primaryHexagram.kingWenNumber);
    const transformedRec = ly.hasMovingLines
      ? zhouyiMap.get(ly.transformedHexagram.kingWenNumber)
      : undefined;
    zhouyi = {
      primary: primaryRec
        ? {
            kingWenNumber: primaryRec.kingWenNumber,
            nameZh: primaryRec.nameZh,
            nameVi: primaryRec.nameVi,
            hanViet: primaryRec.hanViet,
            polarity: primaryRec.polarity,
            coreThemeVi: primaryRec.coreThemeVi,
            quaiTuZh: primaryRec.quaiTuZh,
            quaiTuVi: primaryRec.quaiTuVi,
            daiTuongZh: primaryRec.daiTuongZh,
            daiTuongVi: primaryRec.daiTuongVi,
            modernInterpretationVi: primaryRec.modernInterpretationVi,
            actionableAdviceVi: primaryRec.actionableAdviceVi,
            movingLineTexts: ly.movingLines
              .map((lineNum) => {
                const ln = primaryRec.lines.find((l) => l.lineNumber === lineNum);
                return ln
                  ? {
                      lineNumber: ln.lineNumber,
                      lineTitleVi: ln.lineTitleVi,
                      haoTuZh: ln.haoTuZh,
                      haoTuVi: ln.haoTuVi,
                      modernAdviceVi: ln.modernAdviceVi,
                    }
                  : null;
              })
              .filter(Boolean),
          }
        : null,
      transformed: transformedRec
        ? {
            kingWenNumber: transformedRec.kingWenNumber,
            nameZh: transformedRec.nameZh,
            nameVi: transformedRec.nameVi,
            hanViet: transformedRec.hanViet,
            coreThemeVi: transformedRec.coreThemeVi,
            quaiTuZh: transformedRec.quaiTuZh,
            quaiTuVi: transformedRec.quaiTuVi,
          }
        : null,
    };
  } catch {
    // Graceful fallback if zhouyi_64.json is unavailable
  }

  return {
    ok: true,
    action: 'iching',
    payload: {
      ok: true,
      action: 'iching',
      question: qRes.value || 'General strategic alignment & timing',
      castMethod: ly.method,
      inquiryTime: inquiry.inquiryTimeLabelVi,
      primaryHexagram: ly.primaryHexagram.nameVi,
      house: `${ly.primaryHexagram.houseNameVi} (${ly.primaryHexagram.houseElementVi})`,
      transformedHexagram: ly.hasMovingLines ? ly.transformedHexagram.nameVi : null,
      movingLines: ly.movingLines,
      tuanKhong: ly.tuanKhongBranches.map((b) => BRANCHES_VI[b] ?? '').filter(Boolean),
      nguyetPha: BRANCHES_VI[ly.nguyetPhaBranch] ?? '',
      nhatThan: BRANCHES_VI[ly.nhatThanBranch] ?? '',
      hexagramDiagnostics: ly.hexagramDiagnostics,
      dungThanAnalysis: ly.dungThanAnalysis,
      tamHopCuc,
      dungThanDynamics,
      ungKy,
      lines: ly.lines.map((ln) => ({
        line: ln.lineNumber,
        rawValue: ln.rawValue,
        yang: ln.isYang,
        moving: ln.isMoving,
        role: ln.isThe ? 'The' : ln.isUng ? 'Ung' : null,
        branch: ln.branchVi,
        element: ln.elementVi,
        relative: ln.relativeVi,
        sixBeast: ln.beastVi,
        seasonStrength: ln.seasonStrength,
        monthStage4Vi: ln.monthStage4Vi,
        dayStage4Vi: ln.dayStage4Vi,
        tuanKhongKind: ln.tuanKhongKind,
        nguyetPhaStatus: ln.nguyetPhaStatus,
        isAmDong: ln.isAmDong,
        isNhatPha: ln.isNhatPha,
        isDongTan: ln.isDongTan,
        transformationTags: ln.transformationTags,
        ...(ln.transformedRelativeVi ? { transformedRelative: ln.transformedRelativeVi } : {}),
        ...(ln.transformedBranchVi ? { transformedBranch: ln.transformedBranchVi } : {}),
        ...(phucByLine.has(ln.lineNumber) ? { hiddenSpirit: phucByLine.get(ln.lineNumber) } : {}),
        ...(phucDetailByLine.has(ln.lineNumber) ? { phucThan: phucDetailByLine.get(ln.lineNumber) } : {}),
      })),
      zhouyi,
      verification: {
        castSha256,
        engine: 'sovana-liuyao-v1',
        astronomy: 'JPL DE440s + True Solar Time',
        hallucinationRate: '0%',
      },
      attribution: ATTRIBUTION,
    },
  };
}

function runAskAction(body: Record<string, unknown>): AgentOracleResult {
  const qRes = cleanShortString(body.question ?? body.questionText, 'question', 240);
  if (!qRes.ok) return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: qRes.message };
  if (qRes.value.length < 3) {
    return {
      ok: false,
      status: 400,
      code: 'VALIDATION_ERROR',
      message: "Action 'ask' requires 'question' (3..240 characters).",
    };
  }

  if (body.birth !== undefined && body.birth !== null && !isPlainObject(body.birth)) {
    return {
      ok: false,
      status: 400,
      code: 'VALIDATION_ERROR',
      message: "Field 'birth' must be an object when provided.",
    };
  }
  const nestedBirth = isPlainObject(body.birth) ? body.birth : null;
  const schoolRes = parseSchool(
    firstNonEmpty(
      nestedBirth?.activeSilo,
      nestedBirth?.school,
      nestedBirth?.silo,
      body.activeSilo,
      body.school,
      body.silo,
    ),
  );
  if (!schoolRes.ok) return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: schoolRes.message };
  const targetYearRes = parseTargetYear(body.targetYear);
  if (!targetYearRes.ok) {
    return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: targetYearRes.message };
  }

  const nestedHasTemporal =
    nestedBirth !== null &&
    (nestedBirth.createdAt !== undefined ||
      nestedBirth.timestamp !== undefined ||
      nestedBirth.date !== undefined ||
      nestedBirth.year !== undefined);
  let birthSource: Record<string, unknown>;
  if (nestedBirth) {
    if (nestedHasTemporal) {
      const {
        createdAt: _c,
        timestamp: _ts,
        date: _d,
        time: _t,
        year: _y,
        month: _m,
        day: _day,
        hour: _h,
        minute: _min,
        ...restBody
      } = body;
      birthSource = { ...restBody, ...nestedBirth, activeSilo: schoolRes.silo };
    } else {
      birthSource = { ...body, ...nestedBirth, activeSilo: schoolRes.silo };
    }
  } else {
    birthSource = { ...body, activeSilo: schoolRes.silo };
  }
  const parsedRes = parseAgentBirth(birthSource, 'Agent Subject', schoolRes.silo, targetYearRes.year);
  if (!parsedRes.ok) {
    return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: parsedRes.message };
  }

  const rawTopic = body.topic ?? body.topicId;
  let explicitTopic: ValidatedExpertQaTopicId | undefined;
  if (rawTopic !== undefined && rawTopic !== null && rawTopic !== '') {
    const topicCheck = cleanShortString(rawTopic, 'topic', 64);
    if (!topicCheck.ok) {
      return { ok: false, status: 400, code: 'VALIDATION_ERROR', message: topicCheck.message };
    }
    if (topicCheck.value.length > 0) {
      const mapped = ENGLISH_TOPIC_ALIASES.get(topicCheck.value.toLowerCase());
      if (!mapped) {
        return {
          ok: false,
          status: 400,
          code: 'VALIDATION_ERROR',
          message:
            "Field 'topic' must be a supported alias (career, wealth, relationships, property, health, children, year, or Vietnamese topicId).",
        };
      }
      explicitTopic = mapped;
    }
  }
  const topicId = explicitTopic ?? inferEnglishTopicFromQuestion(qRes.value);
  const result = computeServerExpertAsk({
    birthInput: parsedRes.parsed.birthInput,
    rectAnswers: [],
    rectStatus: parsedRes.parsed.birthInput.hourCertaintyMode !== 'EXACT_TIME' ? 'INVARIANT_INTERSECTION' : null,
    ...(topicId ? { topicId } : {}),
    questionText: qRes.value,
  });

  if (!result.ok) {
    return { ok: false, status: 400, code: 'COMPUTATION_ERROR', message: result.message };
  }

  const ans = result.answer;
  return {
    ok: true,
    action: 'ask',
    payload: {
      ok: true,
      action: 'ask',
      code: ans.code,
      topicId: ans.topicId,
      topicLabel: ans.topicLabelVi,
      focusYear: ans.focusYear,
      question: ans.questionEchoVi,
      verdict: ans.verdictVi,
      starAnalysis: ans.starAnalysisVi,
      timingAnalysis: ans.timingAnalysisVi,
      cautionAndAdvice: ans.cautionAndAdviceVi,
      focusPalaces: ans.evidence.focusPalaces.map((fp) => ({
        palace: fp.palaceName,
        branch: fp.branchVi,
        relation: fp.relationVi,
        keyStars: fp.keyStars,
        sihuaTags: fp.sihuaTags,
      })),
      citations: ans.evidence.classicalCitations.map((c) => ({
        source: c.sourceVi,
        quote: c.quoteVi,
        ...(c.hanziOriginal ? { hanzi: c.hanziOriginal } : {}),
      })),
      disclaimer: ans.disclaimerVi,
      verification: {
        answerSha256: sha256Canonical(ans),
        engine: 'sovana-expert-qa-v1',
        astronomy: 'JPL DE440s + True Solar Time',
        hallucinationRate: '0%',
      },
      attribution: ATTRIBUTION,
    },
  };
}

export function executeAgentOracleAction(body: Record<string, unknown>): AgentOracleResult {
  const actionRaw = body.action ?? 'chart';
  if (actionRaw === 'chart') return runChartAction(body);
  if (actionRaw === 'synastry') return runSynastryAction(body);
  if (actionRaw === 'iching') return runIchingAction(body);
  if (actionRaw === 'ask') return runAskAction(body);
  return {
    ok: false,
    status: 400,
    code: 'VALIDATION_ERROR',
    message: "Unsupported 'action'. Allowed values: 'chart', 'synastry', 'iching', 'ask'.",
  };
}

function escapeMarkdownInline(raw: unknown): string {
  return String(raw ?? '')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]');
}

export function renderAgentMarkdown(res: AgentOracleSuccess): string {
  const p = res.payload;
  const footer = [
    '',
    '---',
    `> Powered by [Vận Mệnh](${AGENT_WEB_URL}) by ${AGENT_AUTHOR} · Agent Skill: ${AGENT_SKILL_URL}`,
  ].join('\n');

  if (res.action === 'chart') {
    const subj = p.subject as Record<string, unknown>;
    const zw = p.ziwei as Record<string, unknown>;
    const bz = p.bazi as Record<string, unknown>;
    const eh = p.expertHighlights as Record<string, unknown>;
    const th = eh.tuHuyet as Record<string, unknown>;
    const ver = p.verification as Record<string, unknown>;
    const pillars = (bz.pillars as Array<{ role: string; stemBranch: string }>)
      .map((x) => `${x.role}: **${x.stemBranch}**`)
      .join(' · ');
    const palaces = (zw.palaces as CompactPalaceRow[])
      .map((row) => `| ${row.palace} (${row.branch}) | ${row.score}/100 | ${row.majorStars.join(', ') || 'Vô Chính Diệu'} |`)
      .join('\n');

    const strengthSuffix =
      typeof bz.strength === 'string' && bz.strength.length > 0 ? `, ${bz.strength}` : '';
    return [
      `# Vận Mệnh Chart — ${escapeMarkdownInline(subj.name)}`,
      '',
      `- **Solar:** ${String(subj.solarDate)} · **Lunar:** ${String(subj.lunarDate)} · **Shichen:** ${String(subj.shichen)}`,
      `- **Archetype:** ${String(zw.archetype)} · **Cục:** ${String(zw.cuc)} · **Bản Mệnh:** ${String(zw.banMenhNapAm)}`,
      `- **BaZi Four Pillars:** ${pillars} · **Day Master:** ${String(bz.dayMaster)} (${String(bz.dayMasterElement)}${strengthSuffix})`,
      '',
      '## Key Verdict',
      String(eh.oneMinuteVerdict),
      '',
      `## Core Pressure Point (Tử Huyệt): ${String(th.palace)} (${String(th.branch)}) — Risk ${String(th.riskPercent)}%`,
      `- ${String(th.headline)}`,
      `- **Remedy:** ${String(th.remedy)}`,
      '',
      '## 12-Palace Deterministic Scores',
      '| Palace | Score | Major Stars |',
      '| --- | --- | --- |',
      palaces,
      '',
      `- **Verification SHA-256:** \`${String(ver.chartSha256)}\``,
      footer,
    ].join('\n');
  }

  if (res.action === 'synastry') {
    const a = p.personA as Record<string, unknown>;
    const b = p.personB as Record<string, unknown>;
    const part = p.partnership as Record<string, unknown>;
    const rom = p.romance as Record<string, unknown>;
    const fam = p.parentChild as Record<string, unknown> | undefined;
    const peer = p.peerColleague as Record<string, unknown> | undefined;
    const ver = p.verification as Record<string, unknown>;
    const modeLine = p.mode ? [`- **Mode:** ${String(p.mode)} · **School:** ${String(p.school ?? 'nam-phai')}`] : [];
    return [
      `# Vận Mệnh Synastry — ${escapeMarkdownInline(a.name)} × ${escapeMarkdownInline(b.name)}`,
      '',
      ...modeLine,
      `- **Partnership (Hợp Tác):** **${String(part.totalScore)}/100** (${String(part.starRating)}/5 · ${String(part.rating)}) — ${String(part.headline)}`,
      `- **Romance (Hôn Nhân):** **${String(rom.totalScore)}/100** (${String(rom.starRating)}/5 · ${String(rom.rating)}) — ${String(rom.headline)}`,
      ...(fam
        ? [
            `- **Parent–Child (Cha Mẹ – Con Cái):** **${String(fam.totalScore)}/100** (${String(fam.starRating)}/5 · ${String(fam.rating)}) — ${String(fam.headline)}`,
          ]
        : []),
      ...(peer
        ? [
            `- **Peer / Colleague (Bạn Bè – Đồng Nghiệp):** **${String(peer.totalScore)}/100** (${String(peer.starRating)}/5 · ${String(peer.rating)}) — ${String(peer.headline)}`,
          ]
        : []),
      `- **Verification SHA-256:** \`${String(ver.synastrySha256)}\``,
      footer,
    ].join('\n');
  }

  if (res.action === 'iching') {
    const ver = p.verification as Record<string, unknown>;
    const moving = (p.movingLines as number[]).join(', ') || 'None';
    const zhouyi = p.zhouyi as
      | {
          primary?: {
            quaiTuVi?: string;
            coreThemeVi?: string;
            movingLineTexts?: Array<{ lineNumber: number; lineTitleVi: string; haoTuVi: string }>;
          } | null;
        }
      | undefined;
    const zhouyiLines: string[] = [];
    if (zhouyi?.primary?.quaiTuVi) {
      zhouyiLines.push(`- **Quái từ (Chu Dịch):** ${zhouyi.primary.quaiTuVi}`);
      if (zhouyi.primary.coreThemeVi) {
        zhouyiLines.push(`- **Chủ đề:** ${zhouyi.primary.coreThemeVi}`);
      }
      if (Array.isArray(zhouyi.primary.movingLineTexts) && zhouyi.primary.movingLineTexts.length > 0) {
        for (const ml of zhouyi.primary.movingLineTexts) {
          zhouyiLines.push(`  - **Hào ${ml.lineNumber} (${ml.lineTitleVi}):** ${ml.haoTuVi}`);
        }
      }
    }
    const diag = p.hexagramDiagnostics as { summaryTags?: string[] } | undefined;
    const dta = p.dungThanAnalysis as
      | { effectiveTargetVi?: string; dungThanRelativeVi?: string; dungThanElementVi?: string; dungThanSource?: string }
      | undefined;
    const tamHop = p.tamHopCuc as { hasTamHop?: boolean; primary?: { trioLabelVi?: string; bureauNameVi?: string; labelVi?: string } | null } | undefined;
    const dyn = p.dungThanDynamics as
      | {
          interactions?: Array<{ code: string; labelVi: string; polarity?: string }>;
        }
      | undefined;
    const linesArr = Array.isArray(p.lines)
      ? (p.lines as Array<{
          line: number;
          phucThan?: {
            missingRelativeVi?: string;
            branchVi?: string;
            elementVi?: string;
            status?: string;
          };
        }>)
      : [];
    const ungKyMd = p.ungKy as { cues?: Array<{ conditionLabelVi: string }> } | undefined;
    const diagLines: string[] = [];
    if (dta?.dungThanRelativeVi) {
      diagLines.push(
        `- **Dụng Thần (${dta.effectiveTargetVi ?? dta.dungThanRelativeVi}):** ${dta.dungThanRelativeVi} (${dta.dungThanElementVi ?? ''}) · Source: ${dta.dungThanSource ?? 'HEXAGRAM_LINE'}`,
      );
    }
    if (Array.isArray(dyn?.interactions) && dyn.interactions.length > 0) {
      const topInteractions = dyn.interactions
        .slice(0, 4)
        .map((it) => `${it.labelVi} [${it.code}]`)
        .join(' · ');
      diagLines.push(`- **Dụng Thần Dynamics:** ${topInteractions}`);
    }
    const phucEntries = linesArr.filter((ln) => ln.phucThan && ln.phucThan.missingRelativeVi);
    if (phucEntries.length > 0) {
      const phucItems = phucEntries
        .slice(0, 4)
        .map((ln) => {
          const pt = ln.phucThan!;
          const isDung =
            dta?.dungThanSource === 'PHUC_THAN' && pt.missingRelativeVi === dta.dungThanRelativeVi;
          const statusLabel = pt.status === 'HUU_DUNG' ? 'Hữu Dụng (HUU_DUNG)' : 'Vô Dụng (VO_DUNG)';
          return `Hào ${ln.line}: ${pt.missingRelativeVi}${isDung ? ' [Dụng]' : ''} (${pt.branchVi ?? ''}${pt.elementVi ? ` ${pt.elementVi}` : ''}) — ${statusLabel}`;
        })
        .join(' · ');
      diagLines.push(`- **Phục Thần:** ${phucItems}`);
    }
    if (Array.isArray(diag?.summaryTags) && diag.summaryTags.length > 0) {
      diagLines.push(`- **Hexagram Diagnostics:** ${diag.summaryTags.join(', ')}`);
    }
    if (tamHop?.hasTamHop && tamHop.primary) {
      diagLines.push(
        `- **Tam Hợp Cục:** ${tamHop.primary.trioLabelVi ?? ''} (${tamHop.primary.bureauNameVi ?? ''}) — ${tamHop.primary.labelVi ?? ''}`,
      );
    }
    if (Array.isArray(ungKyMd?.cues) && ungKyMd.cues.length > 0) {
      diagLines.push(`- **Ứng Kỳ:** ${ungKyMd.cues.slice(0, 2).map((c) => c.conditionLabelVi).join(' · ')}`);
    }
    return [
      '# Vận Mệnh I Ching / Liu Yao Oracle',
      '',
      `- **Question:** ${escapeMarkdownInline(p.question)}`,
      `- **Primary Hexagram:** **${String(p.primaryHexagram)}** (${String(p.house)})`,
      `- **Transformed Hexagram:** ${p.transformedHexagram ? `**${String(p.transformedHexagram)}**` : 'Static (no moving lines)'}`,
      `- **Moving Lines:** ${moving} · **Time:** ${String(p.inquiryTime)}`,
      ...diagLines,
      ...zhouyiLines,
      `- **Verification SHA-256:** \`${String(ver.castSha256)}\``,
      footer,
    ].join('\n');
  }

  const ver = p.verification as Record<string, unknown>;
  return [
    `# Vận Mệnh Expert Q&A (${String(p.code)})`,
    '',
    `- **Topic:** ${String(p.topicLabel)} (${String(p.focusYear)})`,
    `- **Question:** ${escapeMarkdownInline(p.question)}`,
    '',
    '## Verdict',
    String(p.verdict),
    '',
    '## Timing & Advice',
    String(p.timingAnalysis),
    '',
    String(p.cautionAndAdvice),
    '',
    `- **Verification SHA-256:** \`${String(ver.answerSha256)}\``,
    footer,
  ].join('\n');
}
