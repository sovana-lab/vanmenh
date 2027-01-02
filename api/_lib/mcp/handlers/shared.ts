import {
  normalizeBirthTemporal,
  type LocationQuery,
  type NormalizedBirthTemporal,
} from 'sovana-geo-time';
import {
  compileChartIR,
  type ChartIR,
  type ZiweiChartIR,
} from 'sovana-kernel';
import { canonicalizeBirthInputForInvariant } from '../../invariantSanitizer.js';
import { resolveChartTime } from '../../readingHour.js';
import type { ActiveSiloMode, ValidatedBirthInput } from '../../validation.js';
import {
  normalizeBirthInputV2,
  parseSchoolMode,
} from '../birthInputNormalizer.js';
import { ALLOWED_MCP_TOOL_ARG_KEYS } from '../registry.js';
import { renderMcpToolMarkdown } from '../renderers.js';

export type McpToolCallOutcome =
  | {
      readonly ok: true;
      readonly structuredContent: Record<string, unknown>;
      readonly markdown: string;
    }
  | {
      readonly ok: false;
      readonly isToolError: boolean;
      readonly rpcCode?: number;
      readonly message: string;
    };

export { parseSchoolMode };

const BAC_PHAI_CORE_MINOR_STARS = new Set([
  'Tả Phù',
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
]);

export const NO_BRIGHTNESS_TOAN_THU_STARS = new Set([
  'Địa Không',
  'Địa Kiếp',
  'Lộc Tồn',
]);

export function sanitizeBrightnessForSilo(
  brightness: string | null | undefined,
  starName: string,
  silo: ActiveSiloMode,
): string | undefined {
  if (silo === 'bac-phai-phi-tinh') return undefined;
  if (silo === 'toan-thu' && NO_BRIGHTNESS_TOAN_THU_STARS.has(starName)) return undefined;
  if (typeof brightness !== 'string') return undefined;
  const trimmed = brightness.trim();
  return trimmed || undefined;
}

export function formatStarLabelForSilo(
  star: { name: string; brightness?: string | null | undefined },
  silo: ActiveSiloMode,
): string {
  const br = sanitizeBrightnessForSilo(star.brightness, star.name, silo);
  return br ? `${star.name}(${br})` : star.name;
}

export function filterMinorStarsForSilo<T extends { name: string }>(
  stars: readonly T[],
  silo: ActiveSiloMode,
): readonly T[] {
  return silo === 'bac-phai-phi-tinh'
    ? stars.filter((s) => BAC_PHAI_CORE_MINOR_STARS.has(s.name))
    : stars;
}

export function hasControlChar(s: string): boolean {
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 32 || c === 127) return true;
  }
  return false;
}

export function asInt(
  val: unknown,
  name: string,
  min: number,
  max: number,
  fallback?: number,
): number {
  if (val === undefined) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing required integer field '${name}'.`);
  }
  if (typeof val !== 'number' || !Number.isSafeInteger(val) || val < min || val > max) {
    throw new Error(`Field '${name}' must be an integer in [${min}, ${max}].`);
  }
  return val === 0 ? 0 : val;
}

export function asOptionalCleanString(val: unknown, name: string, fallback: string): string {
  if (val === undefined || val === null) return fallback;
  if (typeof val !== 'string' || hasControlChar(val) || !val.trim()) {
    throw new Error(`Field '${name}' must be a clean non-empty string.`);
  }
  return val.trim();
}

export function normalizePalaceSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function selectZiweiSheet(chart: ChartIR, silo: ActiveSiloMode): ZiweiChartIR {
  if (silo === 'toan-thu') return chart.ziweiToanThu;
  if (silo === 'bac-phai-phi-tinh' && chart.ziweiBacPhaiPhiTinh) {
    return chart.ziweiBacPhaiPhiTinh;
  }
  return chart.ziweiNamPhai;
}

export function formatLunarDate(temporal: NormalizedBirthTemporal): string {
  const lv = temporal.lunarActive;
  return `${String(lv.lunarDay).padStart(2, '0')}/${String(lv.lunarMonth).padStart(2, '0')}${lv.isLeapMonth ? ' (leap)' : ''}/${lv.lunarYear}`;
}

export function resolveFastTemporal(
  effectiveInput: ValidatedBirthInput,
  hourKnown: boolean,
  locationQuery?: LocationQuery,
  second = 0,
  ianaTimeZone?: string,
): { effectiveTemporal: NormalizedBirthTemporal; effectiveBranch: number } {
  const effectiveLoc: LocationQuery = locationQuery ?? effectiveInput.birthLocation;
  if (typeof effectiveLoc === 'object' || ianaTimeZone || (hourKnown && second > 0)) {
    const baseTemporal = normalizeBirthTemporal({
      year: effectiveInput.year,
      month: effectiveInput.month,
      day: effectiveInput.day,
      hour: hourKnown ? effectiveInput.hour : 12,
      minute: hourKnown ? effectiveInput.minute : 0,
      second: hourKnown ? second : 0,
      location: effectiveLoc,
      ...(ianaTimeZone ? { ianaTimeZone } : {}),
      calendarMode: effectiveInput.calendarMode,
      leapMonthPolicy: effectiveInput.leapMonthPolicy,
      lateZiPolicy: effectiveInput.lateZiPolicy,
      timeMode: effectiveInput.timeMode,
    });
    if (!hourKnown || typeof effectiveLoc === 'object' || effectiveInput.timeMode === 'true-solar') {
      return {
        effectiveTemporal: baseTemporal,
        effectiveBranch: baseTemporal.pillars.hourPillar.branchIndex,
      };
    }
    const resolved = resolveChartTime(effectiveInput, null, false, baseTemporal);
    return {
      effectiveTemporal: resolved.effectiveTemporal,
      effectiveBranch: resolved.effectiveBranch,
    };
  }
  const resolved = resolveChartTime(effectiveInput, null, !hourKnown);
  return {
    effectiveTemporal: resolved.effectiveTemporal,
    effectiveBranch: resolved.effectiveBranch,
  };
}

export function compileFastChart(
  birthInput: ValidatedBirthInput,
  includeBacPhai = false,
  locationQuery?: LocationQuery,
  second = 0,
  ianaTimeZone?: string,
) {
  const hourKnown = birthInput.hourCertaintyMode === 'EXACT_TIME';
  const effectiveInput = hourKnown ? birthInput : canonicalizeBirthInputForInvariant(birthInput, true);
  const { effectiveTemporal, effectiveBranch } = resolveFastTemporal(
    effectiveInput,
    hourKnown,
    locationQuery,
    second,
    ianaTimeZone,
  );
  const chart = compileChartIR({
    temporal: effectiveTemporal,
    gender: effectiveInput.gender,
    targetYear: effectiveInput.targetYear,
    ...(includeBacPhai || effectiveInput.activeSilo === 'bac-phai-phi-tinh'
      ? { includeBacPhaiPhiTinh: true }
      : {}),
  });
  return { chart, effectiveTemporal, effectiveBranch, hourKnown };
}

export function toOracleBirthPayload(
  raw: unknown,
  fallbackName: string,
): { ok: true; value: Record<string, unknown> } | { ok: false; message: string } {
  const norm = normalizeBirthInputV2(raw, { fallbackName });
  if (!norm.ok) return norm;
  if (norm.value.hasExplicitCoordinates) {
    return {
      ok: false,
      message:
        "This tool requires a named 'location' string (raw latitude/longitude coordinates are not supported). Pass a city/province name (e.g. 'Hà Nội', 'TP. Hồ Chí Minh', 'Tokyo').",
    };
  }
  const bi = norm.value.birthInput;
  return {
    ok: true,
    value: {
      name: bi.fullName,
      date: norm.value.date,
      ...(norm.value.hourKnown && norm.value.time ? { time: norm.value.time } : {}),
      hourCertaintyMode: bi.hourCertaintyMode,
      gender: bi.gender,
      location: bi.birthLocation,
      ...(norm.value.ianaTimeZone ? { timezoneId: norm.value.ianaTimeZone } : {}),
      calendarMode: bi.calendarMode,
      leapMonthPolicy: bi.leapMonthPolicy,
      lateZiPolicy: bi.lateZiPolicy,
      timeMode: bi.timeMode,
      activeSilo: bi.activeSilo,
      targetYear: bi.targetYear,
    },
  };
}

const VALID_SCHOOL_MODES = new Set(['nam-phai', 'toan-thu', 'bac-phai-phi-tinh']);
const SCHOOL_ALIAS_KEYS = ['activeSilo', 'school', 'silo'] as const;
const NESTED_BIRTH_WRAPPER_KEYS = ['birth', 'natal', 'personA', 'personB', 'agentA', 'agentB'] as const;

export function validateSchoolAliasesInObject(obj: Record<string, unknown>, prefix = ''): string | null {
  const hasValidSibling = SCHOOL_ALIAS_KEYS.some((k) => {
    const v = obj[k];
    return typeof v === 'string' && VALID_SCHOOL_MODES.has(v);
  });
  for (const key of SCHOOL_ALIAS_KEYS) {
    if (!Object.prototype.hasOwnProperty.call(obj, key)) continue;
    const val = obj[key];
    if (val === undefined) continue;
    const fieldName = prefix ? `${prefix}.${key}` : key;
    if (typeof val !== 'string') {
      return `Field '${fieldName}' must be 'nam-phai', 'toan-thu', or 'bac-phai-phi-tinh'.`;
    }
    if (val === '') {
      if (hasValidSibling) continue;
      return `Field '${fieldName}' cannot be empty. Allowed: 'nam-phai', 'toan-thu', or 'bac-phai-phi-tinh'.`;
    }
    if (!VALID_SCHOOL_MODES.has(val)) {
      return `Invalid '${fieldName}': '${sanitizeRpcEcho(val, 64)}'. Allowed: 'nam-phai', 'toan-thu', or 'bac-phai-phi-tinh'.`;
    }
  }
  return null;
}

const ALLOWED_NESTED_BIRTH_KEYS: ReadonlySet<string> = new Set([
  'date',
  'time',
  'second',
  'year',
  'month',
  'day',
  'hour',
  'minute',
  'gender',
  'name',
  'fullName',
  'location',
  'birthLocation',
  'currentLocation',
  'latitude',
  'longitude',
  'lat',
  'lon',
  'latitudeDeg',
  'longitudeDeg',
  'elevationMeters',
  'timezoneOffsetMinutes',
  'tzOffsetMinutes',
  'timezoneId',
  'timeMode',
  'calendarMode',
  'leapMonthPolicy',
  'lateZiPolicy',
  'hourCertaintyMode',
  'birthTimeMode',
  'activeSilo',
  'school',
  'silo',
  'targetYear',
  'utcIso',
  'createdAt',
  'timestamp',
  'careerCategory',
  'gengSihuaVariant',
  'isLeapMonth',
]);

const ALLOWED_RECT_ANSWER_KEYS: ReadonlySet<string> = new Set(['questionId', 'optionId']);
const ALLOWED_RECT_LIFE_EVENT_KEYS: ReadonlySet<string> = new Set(['year', 'category']);

export function validateMcpToolParams(toolName: string, args: Record<string, unknown>): string | null {
  if (!isPlainRecord(args)) {
    return 'Tool arguments must be a JSON object.';
  }
  if (
    toolName === 'get_grounded_reading' &&
    Object.prototype.hasOwnProperty.call(args, 'topicIds') &&
    args.topicIds !== undefined
  ) {
    return "Parameter 'topicIds' is not supported on 'get_grounded_reading'; use 'topics' instead (e.g. ['ban-than', 'nghe-nghiep'] or ['all']).";
  }
  if (Object.prototype.hasOwnProperty.call(args, 'outputFormat') && args.outputFormat !== undefined) {
    return `Parameter 'outputFormat' is not supported on MCP tool '${toolName}'. MCP tools emit both Markdown and structuredContent.`;
  }
  if (
    toolName !== 'convert_vietnam_calendar' &&
    toolName !== 'analyze_hop_ban_synastry' &&
    Object.prototype.hasOwnProperty.call(args, 'mode') &&
    args.mode !== undefined
  ) {
    return `Parameter 'mode' is not supported on MCP tool '${toolName}'.`;
  }

  const topSchoolErr = validateSchoolAliasesInObject(args);
  if (topSchoolErr) return topSchoolErr;
  for (const wrapperKey of NESTED_BIRTH_WRAPPER_KEYS) {
    const nested = args[wrapperKey];
    if (isPlainRecord(nested)) {
      const nestedSchoolErr = validateSchoolAliasesInObject(nested, wrapperKey);
      if (nestedSchoolErr) return nestedSchoolErr;
      for (const k of Object.keys(nested)) {
        if (nested[k] !== undefined && !ALLOWED_NESTED_BIRTH_KEYS.has(k)) {
          return `Unknown parameter '${wrapperKey}.${sanitizeRpcEcho(k, 64)}' for MCP tool '${sanitizeRpcEcho(toolName, 64)}'.`;
        }
      }
    }
  }

  if (toolName === 'rectify_birth_hour') {
    if (isPlainRecord(args.answer)) {
      for (const k of Object.keys(args.answer)) {
        if (args.answer[k] !== undefined && !ALLOWED_RECT_ANSWER_KEYS.has(k)) {
          return `Unknown parameter 'answer.${sanitizeRpcEcho(k, 64)}' for MCP tool 'rectify_birth_hour'.`;
        }
      }
    }
    if (Array.isArray(args.answers)) {
      for (let i = 0; i < args.answers.length; i++) {
        const item = args.answers[i];
        if (isPlainRecord(item)) {
          for (const k of Object.keys(item)) {
            if (item[k] !== undefined && !ALLOWED_RECT_ANSWER_KEYS.has(k)) {
              return `Unknown parameter 'answers[${i}].${sanitizeRpcEcho(k, 64)}' for MCP tool 'rectify_birth_hour'.`;
            }
          }
        }
      }
    }
    if (Array.isArray(args.lifeEvents)) {
      for (let i = 0; i < args.lifeEvents.length; i++) {
        const item = args.lifeEvents[i];
        if (isPlainRecord(item)) {
          for (const k of Object.keys(item)) {
            if (item[k] !== undefined && !ALLOWED_RECT_LIFE_EVENT_KEYS.has(k)) {
              return `Unknown parameter 'lifeEvents[${i}].${sanitizeRpcEcho(k, 64)}' for MCP tool 'rectify_birth_hour'.`;
            }
          }
        }
      }
    }
  }

  const allowlist = ALLOWED_MCP_TOOL_ARG_KEYS[toolName];
  if (allowlist) {
    for (const key of Object.keys(args)) {
      if (args[key] !== undefined && !allowlist.has(key)) {
        return `Unknown parameter '${sanitizeRpcEcho(key, 64)}' for MCP tool '${sanitizeRpcEcho(toolName, 64)}'.`;
      }
    }
  }
  return null;
}

export function isPlainRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

export function hasTemporalInputKeys(obj: Record<string, unknown>): boolean {
  return (
    obj.date !== undefined ||
    obj.utcIso !== undefined ||
    obj.createdAt !== undefined ||
    obj.timestamp !== undefined ||
    obj.year !== undefined
  );
}

export function okResult(toolName: string, structuredContent: Record<string, unknown>): McpToolCallOutcome {
  return {
    ok: true,
    structuredContent,
    markdown: renderMcpToolMarkdown(toolName, structuredContent),
  };
}

export function sanitizeRpcEcho(raw: unknown, maxLen = 64): string {
  const text = typeof raw === 'string' ? raw : String(raw ?? '');
  const cleaned = text.replace(/[\u0000-\u001F\u007F-\u009F<>`[\]]/gu, '').trim().slice(0, maxLen);
  return cleaned || '(empty)';
}

export function sanitizeToolErrorMessage(raw: string, maxLen = 320): string {
  const cleaned = raw.replace(/[\u0000-\u001F\u007F-\u009F]/gu, ' ').replace(/\s+/g, ' ').trim();
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1).trimEnd()}…` : cleaned;
}

export function toolError(message: string): McpToolCallOutcome {
  return { ok: false, isToolError: true, message: sanitizeToolErrorMessage(message) };
}
