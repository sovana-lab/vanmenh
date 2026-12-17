import {
  getCivilMonthDays,
  resolveLocation,
  type CalendarMode,
  type LateZiPolicy,
  type LeapMonthPolicy,
  type LocationQuery,
  type TimeMode,
} from 'sovana-geo-time';
import type { GengSihuaVariant } from 'sovana-kernel';
import type { HourCertaintyMode } from '../../../shared/contracts/groundedReadingTypes.js';
import type { ActiveSiloMode, ValidatedBirthInput } from '../validation.js';
import type { JyotishAyanamsa, WestHouseSystem, WestNatalRequest, WestZodiacMode } from '../westEngine.js';

const VALID_CAREER_CATEGORIES = new Set<string>([
  'general',
  'engineering_tech',
  'finance_business',
  'medicine_research',
  'law_governance',
  'arts_education',
]);

const VALID_GENG_SIHUA_VARIANTS = new Set<GengSihuaVariant>([
  'default',
  'duong-vu-am-dong',
  'duong-vu-dong-am',
  'duong-vu-phu-dong',
  'duong-vu-phu-tuong',
  'duong-vu-dong-tuong',
]);

const VIETNAM_LOCATION_ALIAS_MAP: Readonly<Record<string, string>> = {
  'tp.hcm': 'TP. Hồ Chí Minh',
  'tp hcm': 'TP. Hồ Chí Minh',
  tphcm: 'TP. Hồ Chí Minh',
  hcm: 'TP. Hồ Chí Minh',
  hcmc: 'TP. Hồ Chí Minh',
  sg: 'TP. Hồ Chí Minh',
  'sai gon': 'TP. Hồ Chí Minh',
  'sài gòn': 'TP. Hồ Chí Minh',
  'ho chi minh city': 'TP. Hồ Chí Minh',
  'tp.hn': 'Hà Nội',
  hn: 'Hà Nội',
};

const GLOBAL_CITY_COORDS: Readonly<
  Record<string, { readonly lat: number; readonly lon: number; readonly label: string; readonly ianaTimeZone: string }>
> = {
  tokyo: { lat: 35.6762, lon: 139.6503, label: 'Tokyo', ianaTimeZone: 'Asia/Tokyo' },
  osaka: { lat: 34.6937, lon: 135.5023, label: 'Osaka', ianaTimeZone: 'Asia/Tokyo' },
  london: { lat: 51.5074, lon: -0.1278, label: 'London', ianaTimeZone: 'Europe/London' },
  'new york': { lat: 40.7128, lon: -74.006, label: 'New York', ianaTimeZone: 'America/New_York' },
  'los angeles': { lat: 34.0522, lon: -118.2437, label: 'Los Angeles', ianaTimeZone: 'America/Los_Angeles' },
  'san francisco': { lat: 37.7749, lon: -122.4194, label: 'San Francisco', ianaTimeZone: 'America/Los_Angeles' },
  paris: { lat: 48.8566, lon: 2.3522, label: 'Paris', ianaTimeZone: 'Europe/Paris' },
  berlin: { lat: 52.52, lon: 13.405, label: 'Berlin', ianaTimeZone: 'Europe/Berlin' },
  sydney: { lat: -33.8688, lon: 151.2093, label: 'Sydney', ianaTimeZone: 'Australia/Sydney' },
  melbourne: { lat: -37.8136, lon: 144.9631, label: 'Melbourne', ianaTimeZone: 'Australia/Melbourne' },
  singapore: { lat: 1.3521, lon: 103.8198, label: 'Singapore', ianaTimeZone: 'Asia/Singapore' },
  seoul: { lat: 37.5665, lon: 126.978, label: 'Seoul', ianaTimeZone: 'Asia/Seoul' },
  bangkok: { lat: 13.7563, lon: 100.5018, label: 'Bangkok', ianaTimeZone: 'Asia/Bangkok' },
  taipei: { lat: 25.033, lon: 121.5654, label: 'Taipei', ianaTimeZone: 'Asia/Taipei' },
  'hong kong': { lat: 22.3193, lon: 114.1694, label: 'Hong Kong', ianaTimeZone: 'Asia/Hong_Kong' },
  beijing: { lat: 39.9042, lon: 116.4074, label: 'Beijing', ianaTimeZone: 'Asia/Shanghai' },
  shanghai: { lat: 31.2304, lon: 121.4737, label: 'Shanghai', ianaTimeZone: 'Asia/Shanghai' },
  toronto: { lat: 43.6532, lon: -79.3832, label: 'Toronto', ianaTimeZone: 'America/Toronto' },
};

export function normalizeVietnamLocationAlias(raw: string): string {
  const trimmed = raw.trim();
  const mapped = VIETNAM_LOCATION_ALIAS_MAP[trimmed.toLowerCase()];
  return mapped ?? trimmed;
}

export function lookupGlobalCityCoords(
  raw: string,
): { readonly lat: number; readonly lon: number; readonly label: string; readonly ianaTimeZone: string } | null {
  return GLOBAL_CITY_COORDS[raw.trim().toLowerCase()] ?? null;
}

export interface BirthInputV2 {
  readonly name?: string;
  readonly date?: string;
  readonly time?: string;
  readonly hourCertaintyMode?: HourCertaintyMode;
  readonly gender?: 'male' | 'female';
  readonly location?: string;
  readonly latitude?: number;
  readonly longitude?: number;
  readonly timezoneOffsetMinutes?: number;
  readonly calendarMode?: CalendarMode;
  readonly leapMonthPolicy?: LeapMonthPolicy;
  readonly lateZiPolicy?: LateZiPolicy;
  readonly timeMode?: TimeMode;
  readonly activeSilo?: ActiveSiloMode;
  readonly targetYear?: number;
}

export interface NormalizedBirthV2 {
  readonly birthInput: ValidatedBirthInput;
  readonly inputMode: 'v2_flat' | 'legacy_date_time' | 'legacy_ymd' | 'legacy_iso';
  readonly hourKnown: boolean;
  readonly hasExplicitTime: boolean;
  readonly date: string;
  readonly time: string | null;
  readonly second: number;
  readonly locationQuery: LocationQuery;
  readonly hasExplicitCoordinates: boolean;
  readonly latitudeDeg?: number;
  readonly longitudeDeg?: number;
  readonly timezoneOffsetMinutes?: number;
  readonly ianaTimeZone?: string;
  readonly utcIso?: string;
}

export interface NormalizeBirthOptions {
  readonly fallbackName?: string;
  readonly defaultSchool?: ActiveSiloMode;
  readonly defaultTargetYear?: number;
  readonly defaultLocation?: string;
  readonly preserveCallerIsoOffset?: boolean;
}

const CONTROL_CHAR_RE = /[\u0000-\u001F\u007F-\u009F]/u;
const DATE_YMD_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_HM_RE = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;
const ISO_OFFSET_RE =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|([+-])(\d{2}):(\d{2}))$/i;

export function resolveIanaTimezoneOffsetMinutes(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  ianaTimeZone: string,
): number {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: ianaTimeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const wallAsUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);
  const offsetAtUtcMs = (utcMs: number): number => {
    const parts = fmt.formatToParts(new Date(utcMs));
    let py = 0;
    let pm = 1;
    let pd = 1;
    let ph = 0;
    let pmi = 0;
    let ps = 0;
    for (const part of parts) {
      if (part.type === 'year') py = Number(part.value);
      else if (part.type === 'month') pm = Number(part.value);
      else if (part.type === 'day') pd = Number(part.value);
      else if (part.type === 'hour') ph = Number(part.value) % 24;
      else if (part.type === 'minute') pmi = Number(part.value);
      else if (part.type === 'second') ps = Number(part.value);
    }
    const zonedAsUtcMs = Date.UTC(py, pm - 1, pd, ph, pmi, ps);
    return Math.round((zonedAsUtcMs - utcMs) / 60_000);
  };
  const est1 = offsetAtUtcMs(wallAsUtcMs);
  const est2 = offsetAtUtcMs(wallAsUtcMs - est1 * 60_000);
  return est2 === 0 ? 0 : est2;
}

export function parseIsoOffsetMinutes(iso: string): number | null {
  const m = ISO_OFFSET_RE.exec(iso.trim());
  if (!m) return null;
  if (!m[8]) return 0;
  const offH = Number(m[9]);
  const offM = Number(m[10]);
  if (offM > 59) return null;
  const offsetMin = (m[8] === '-' ? -1 : 1) * (offH * 60 + offM);
  if (offsetMin < -720 || offsetMin > 840) return null;
  return offsetMin === 0 ? 0 : offsetMin;
}

export function isValidIsoCalendarAndClock(iso: string): boolean {
  const m = ISO_OFFSET_RE.exec(iso);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const h = Number(m[4]);
  const mi = Number(m[5]);
  const s = m[6] !== undefined ? Number(m[6]) : 0;
  if (mo < 1 || mo > 12 || h > 23 || mi > 59 || s > 59) return false;
  if (d < 1 || d > getCivilMonthDays(y, mo)) return false;
  if (m[8]) {
    const offH = Number(m[9]);
    const offM = Number(m[10]);
    if (offM > 59) return false;
    const offsetMin = (m[8] === '-' ? -1 : 1) * (offH * 60 + offM);
    if (offsetMin < -720 || offsetMin > 840) return false;
  }
  return true;
}

export function parseCivilYmdDate(
  raw: unknown,
  field: string,
): { ok: true; year: number; month: number; day: number; formatted: string } | { ok: false; message: string } {
  if (typeof raw !== 'string' || CONTROL_CHAR_RE.test(raw)) {
    return { ok: false, message: `Field '${field}' must be a clean 'YYYY-MM-DD' string.` };
  }
  const trimmed = raw.trim();
  const m = DATE_YMD_RE.exec(trimmed);
  if (!m) {
    return { ok: false, message: `Field '${field}' must use 'YYYY-MM-DD' format.` };
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (year < 1900 || year > 2100 || month < 1 || month > 12) {
    return { ok: false, message: `Field '${field}' must be between 1900-01-01 and 2100-12-31.` };
  }
  const maxDay = getCivilMonthDays(year, month);
  if (day < 1 || day > maxDay) {
    return { ok: false, message: `Invalid calendar day ${day} for ${year}-${pad2(month)} in '${field}'.` };
  }
  return { ok: true, year, month, day, formatted: `${year}-${pad2(month)}-${pad2(day)}` };
}

export function parseClockTimeHms(
  raw: unknown,
  field: string,
): { ok: true; hour: number; minute: number; second: number } | { ok: false; message: string } {
  if (typeof raw !== 'string' || CONTROL_CHAR_RE.test(raw)) {
    return { ok: false, message: `Field '${field}' must be a clean 'HH:MM' (or 'HH:MM:SS') string.` };
  }
  const trimmed = raw.trim();
  const tm = TIME_HM_RE.exec(trimmed);
  if (!tm) {
    return { ok: false, message: `Field '${field}' must use 'HH:MM' (or 'HH:MM:SS') 24-hour format.` };
  }
  const hour = Number(tm[1]);
  const minute = Number(tm[2]);
  const second = tm[3] !== undefined ? Number(tm[3]) : 0;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
    return { ok: false, message: `Field '${field}' must be within 00:00..23:59.` };
  }
  return { ok: true, hour, minute, second };
}

function currentUtc7Year(): number {
  return new Date(Date.now() + 7 * 3600_000).getUTCFullYear();
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function cleanString(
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

export function parseSchoolMode(
  raw: unknown,
  fallback: ActiveSiloMode = 'nam-phai',
): { ok: true; value: ActiveSiloMode } | { ok: false; message: string } {
  if (raw === undefined || raw === null || raw === '') return { ok: true, value: fallback };
  if (raw === 'nam-phai' || raw === 'toan-thu' || raw === 'bac-phai-phi-tinh') {
    return { ok: true, value: raw };
  }
  return {
    ok: false,
    message: "Field 'activeSilo'/'school' must be 'nam-phai', 'toan-thu', or 'bac-phai-phi-tinh'.",
  };
}

export function parseTimeMode(
  raw: unknown,
  fallback: TimeMode = 'civil',
): { ok: true; value: TimeMode } | { ok: false; message: string } {
  if (raw === undefined || raw === null || raw === '') return { ok: true, value: fallback };
  if (raw === 'civil' || raw === 'true-solar') return { ok: true, value: raw };
  return { ok: false, message: "Field 'timeMode' must be 'civil' or 'true-solar'." };
}

export function parseCalendarMode(
  raw: unknown,
  fallback: CalendarMode = 'VN_HISTORICAL',
): { ok: true; value: CalendarMode } | { ok: false; message: string } {
  if (raw === undefined || raw === null || raw === '') return { ok: true, value: fallback };
  if (raw === 'VN_HISTORICAL' || raw === 'VN_UTC7' || raw === 'CN_UTC8') {
    return { ok: true, value: raw };
  }
  return {
    ok: false,
    message: "Field 'calendarMode' must be 'VN_HISTORICAL', 'VN_UTC7', or 'CN_UTC8'.",
  };
}

export function parseLeapMonthPolicy(
  raw: unknown,
  fallback: LeapMonthPolicy = 'keep',
): { ok: true; value: LeapMonthPolicy } | { ok: false; message: string } {
  if (raw === undefined || raw === null || raw === '') return { ok: true, value: fallback };
  if (raw === 'keep' || raw === 'split-15' || raw === 'next-month' || raw === 'prev-month') {
    return { ok: true, value: raw };
  }
  return {
    ok: false,
    message: "Field 'leapMonthPolicy' must be 'keep', 'split-15', 'next-month', or 'prev-month'.",
  };
}

export function parseLateZiPolicy(
  raw: unknown,
  fallback: LateZiPolicy = 'next-day',
): { ok: true; value: LateZiPolicy } | { ok: false; message: string } {
  if (raw === undefined || raw === null || raw === '') return { ok: true, value: fallback };
  if (raw === 'next-day' || raw === 'current-day') return { ok: true, value: raw };
  return { ok: false, message: "Field 'lateZiPolicy' must be 'next-day' or 'current-day'." };
}

export function parseTargetYear(
  raw: unknown,
  fallback: number = currentUtc7Year(),
): { ok: true; value: number } | { ok: false; message: string } {
  if (raw === undefined || raw === null) return { ok: true, value: fallback };
  if (typeof raw !== 'number' || !Number.isInteger(raw) || raw < 1900 || raw > 2100) {
    return { ok: false, message: "Field 'targetYear' must be an integer between 1900 and 2100." };
  }
  return { ok: true, value: raw };
}

function parseOptionalCoord(
  raw: unknown,
  field: string,
  min: number,
  max: number,
): { ok: true; value: number | undefined } | { ok: false; message: string } {
  if (raw === undefined || raw === null) return { ok: true, value: undefined };
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < min || raw > max) {
    return { ok: false, message: `Field '${field}' must be a finite number in [${min}, ${max}].` };
  }
  return { ok: true, value: raw };
}

function parseOptionalTzOffset(
  raw: unknown,
): { ok: true; value: number | undefined } | { ok: false; message: string } {
  if (raw === undefined || raw === null) return { ok: true, value: undefined };
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < -720 || raw > 840) {
    return { ok: false, message: "Field 'timezoneOffsetMinutes' must be in [-720, 840]." };
  }
  return { ok: true, value: Math.trunc(raw) };
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

const PRIMARY_TEMPORAL_KEYS = ['utcIso', 'createdAt', 'timestamp', 'date', 'year'] as const;

const ALL_TEMPORAL_KEYS = [
  'utcIso',
  'createdAt',
  'timestamp',
  'date',
  'time',
  'year',
  'month',
  'day',
  'hour',
  'minute',
  'second',
  'timezoneOffsetMinutes',
  'tzOffsetMinutes',
  'hourCertaintyMode',
  'birthTimeMode',
] as const;

const COORD_KEYS = ['latitude', 'latitudeDeg', 'lat', 'longitude', 'longitudeDeg', 'lon'] as const;
const LOCATION_KEYS = ['location', 'birthLocation'] as const;
const NAME_KEYS = ['name', 'fullName'] as const;
const SCHOOL_KEYS = ['activeSilo', 'school', 'silo'] as const;
const TZ_KEYS = ['timezoneOffsetMinutes', 'tzOffsetMinutes'] as const;
const CERTAINTY_KEYS = ['hourCertaintyMode', 'birthTimeMode'] as const;

function hasNonEmptyValue(obj: Record<string, unknown>, keys: readonly string[]): boolean {
  return keys.some((k) => {
    const v = obj[k];
    return v !== undefined && v !== null && v !== '';
  });
}

function hasDefinedValue(obj: Record<string, unknown>, keys: readonly string[]): boolean {
  return keys.some((k) => obj[k] !== undefined);
}

/**
 * Strips all top-level temporal keys recognized by the birth normalizer while
 * preserving non-temporal defaults (location, coordinates, gender, school, West/Vedic options).
 */
export function stripTopLevelTemporalFields(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...obj };
  for (const k of ALL_TEMPORAL_KEYS) {
    delete out[k];
  }
  return out;
}

/**
 * Merges a selected nested birth wrapper (`birth` / `natal` / `personA` / `personB`) over
 * top-level defaults, isolating the nested wrapper's temporal fields whenever it supplies
 * its own temporal input (or when `alwaysStripTopTemporal` is set) and preventing alias shadowing.
 */
export function mergeNestedBirthInput(
  top: Record<string, unknown>,
  nested: Record<string, unknown>,
  options: { alwaysStripTopTemporal?: boolean; stripWrapperKeys?: readonly string[] } = {},
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...top };
  if (options.stripWrapperKeys) {
    for (const k of options.stripWrapperKeys) {
      delete out[k];
    }
  }

  const nestedHasTemporal =
    options.alwaysStripTopTemporal === true || hasNonEmptyValue(nested, PRIMARY_TEMPORAL_KEYS);
  if (nestedHasTemporal) {
    for (const k of ALL_TEMPORAL_KEYS) {
      delete out[k];
    }
  } else {
    if (hasDefinedValue(nested, TZ_KEYS)) {
      for (const k of TZ_KEYS) delete out[k];
    }
    if (hasDefinedValue(nested, CERTAINTY_KEYS)) {
      for (const k of CERTAINTY_KEYS) delete out[k];
    }
  }

  if (hasNonEmptyValue(nested, COORD_KEYS) || hasNonEmptyValue(nested, LOCATION_KEYS)) {
    for (const k of COORD_KEYS) delete out[k];
    for (const k of LOCATION_KEYS) delete out[k];
  }
  if (hasNonEmptyValue(nested, NAME_KEYS)) {
    for (const k of NAME_KEYS) delete out[k];
  }
  if (hasNonEmptyValue(nested, SCHOOL_KEYS)) {
    for (const k of SCHOOL_KEYS) delete out[k];
  }

  return { ...out, ...nested };
}

/**
 * Unifies flat BirthInputV2 plus all 3 legacy aliases:
 * 1) `date`/`time` + `school`/`silo`
 * 2) `year`/`month`/`day` + optional `hour`/`minute`/`second`
 * 3) `birth: { utcIso | date/time, lat/lon | latitudeDeg/longitudeDeg }` or top-level `createdAt`/`timestamp`/`utcIso`
 */
export function normalizeBirthInputV2(
  rawInput: unknown,
  options: NormalizeBirthOptions = {},
): { ok: true; value: NormalizedBirthV2 } | { ok: false; message: string } {
  if (!isPlainObject(rawInput)) {
    return { ok: false, message: 'Birth input must be a JSON object.' };
  }

  if (rawInput.birth !== undefined && rawInput.birth !== null && !isPlainObject(rawInput.birth)) {
    return { ok: false, message: "Field 'birth' must be an object when provided." };
  }

  const nestedBirth = isPlainObject(rawInput.birth) ? rawInput.birth : null;
  const merged: Record<string, unknown> = nestedBirth
    ? mergeNestedBirthInput(rawInput, nestedBirth, { stripWrapperKeys: ['birth'] })
    : rawInput;

  // Reject malformed raw.date immediately even when year/month/day are also provided
  if (merged.date !== undefined && merged.date !== null && merged.date !== '') {
    if (typeof merged.date !== 'string' || CONTROL_CHAR_RE.test(merged.date)) {
      return { ok: false, message: "Field 'date' must be a clean 'YYYY-MM-DD' string." };
    }
  }

  const nameRes = cleanString(merged.name ?? merged.fullName, 'name', 80);
  if (!nameRes.ok) return nameRes;

  const locRes = cleanString(merged.location ?? merged.birthLocation, 'location', 80);
  if (!locRes.ok) return locRes;

  const genderRaw = merged.gender ?? 'male';
  if (genderRaw !== 'male' && genderRaw !== 'female') {
    return { ok: false, message: "Field 'gender' must be 'male' or 'female'." };
  }

  // Nested birth school/activeSilo/silo takes precedence over top-level aliases
  const schoolCandidate = [
    nestedBirth?.activeSilo,
    nestedBirth?.school,
    nestedBirth?.silo,
    rawInput.activeSilo,
    rawInput.school,
    rawInput.silo,
  ].find((v) => v !== undefined && v !== null && v !== '');
  const schoolRes = parseSchoolMode(schoolCandidate, options.defaultSchool ?? 'nam-phai');
  if (!schoolRes.ok) return schoolRes;

  const timeModeRes = parseTimeMode(merged.timeMode, 'civil');
  if (!timeModeRes.ok) return timeModeRes;

  const calModeRes = parseCalendarMode(merged.calendarMode, 'VN_HISTORICAL');
  if (!calModeRes.ok) return calModeRes;

  const leapRes = parseLeapMonthPolicy(merged.leapMonthPolicy, 'keep');
  if (!leapRes.ok) return leapRes;

  const lateZiRes = parseLateZiPolicy(merged.lateZiPolicy, 'next-day');
  if (!lateZiRes.ok) return lateZiRes;

  const targetYearRes = parseTargetYear(merged.targetYear, options.defaultTargetYear ?? currentUtc7Year());
  if (!targetYearRes.ok) return targetYearRes;

  const latRes = parseOptionalCoord(
    merged.latitude ?? merged.latitudeDeg ?? merged.lat,
    'latitude',
    -90,
    90,
  );
  if (!latRes.ok) return latRes;

  const lonRes = parseOptionalCoord(
    merged.longitude ?? merged.longitudeDeg ?? merged.lon,
    'longitude',
    -180,
    180,
  );
  if (!lonRes.ok) return lonRes;

  if ((latRes.value !== undefined) !== (lonRes.value !== undefined)) {
    return {
      ok: false,
      message: "Provide both 'latitude' and 'longitude' together (partial coordinate pair is not allowed).",
    };
  }

  const tzRes = parseOptionalTzOffset(merged.timezoneOffsetMinutes ?? merged.tzOffsetMinutes);
  if (!tzRes.ok) return tzRes;

  const explicitCertaintyRaw = merged.hourCertaintyMode ?? merged.birthTimeMode;
  let explicitCertainty: HourCertaintyMode | undefined;
  if (explicitCertaintyRaw !== undefined && explicitCertaintyRaw !== null && explicitCertaintyRaw !== '') {
    if (
      explicitCertaintyRaw === 'EXACT_TIME' ||
      explicitCertaintyRaw === 'TIME_WINDOW' ||
      explicitCertaintyRaw === 'UNKNOWN'
    ) {
      explicitCertainty = explicitCertaintyRaw;
    } else {
      return {
        ok: false,
        message: "Field 'hourCertaintyMode' must be 'EXACT_TIME', 'TIME_WINDOW', or 'UNKNOWN'.",
      };
    }
  }

  const isoRaw = merged.utcIso ?? merged.createdAt ?? merged.timestamp;
  let year = 0;
  let month = 0;
  let day = 0;
  let hour = 12;
  let minute = 0;
  let second = 0;
  let hasExplicitTime = false;
  let inputMode: NormalizedBirthV2['inputMode'] = 'v2_flat';
  let utcIso: string | undefined;

  if (isoRaw !== undefined && isoRaw !== null && isoRaw !== '') {
    const isoCheck = cleanString(isoRaw, 'utcIso', 64);
    if (!isoCheck.ok) return isoCheck;
    if (!isValidIsoCalendarAndClock(isoCheck.value)) {
      return {
        ok: false,
        message:
          "Field 'utcIso'/'createdAt' must be a valid calendar date with clock and explicit UTC offset (e.g. '2026-02-01T08:30:00Z').",
      };
    }
    const ms = Date.parse(isoCheck.value);
    if (!Number.isFinite(ms)) {
      return { ok: false, message: "Field 'utcIso'/'createdAt' must be a valid ISO-8601 timestamp." };
    }
    // On Eastern paths (preserveCallerIsoOffset !== true), normalizeBirthTemporal interprets
    // wall clock under the Eastern calendar regime (CN_UTC8=+480, VN=+420) and drops caller
    // timezoneOffsetMinutes — project the exact UTC instant into the Eastern reference offset
    // so supplying timezoneOffsetMinutes alongside utcIso never shifts the UTC instant.
    const easternRefOffsetMin = calModeRes.value === 'CN_UTC8' ? 480 : 420;
    const embeddedIsoOffsetMin = parseIsoOffsetMinutes(isoCheck.value);
    const offsetMin = options.preserveCallerIsoOffset
      ? (tzRes.value ?? embeddedIsoOffsetMin ?? 0)
      : easternRefOffsetMin;
    const wall = new Date(ms + offsetMin * 60_000);
    if (!Number.isFinite(wall.getTime())) {
      return { ok: false, message: 'Timestamp year must fall between 1900 and 2100.' };
    }
    year = wall.getUTCFullYear();
    month = wall.getUTCMonth() + 1;
    day = wall.getUTCDate();
    hour = wall.getUTCHours();
    minute = wall.getUTCMinutes();
    second = wall.getUTCSeconds();
    if (!Number.isInteger(year) || year < 1900 || year > 2100) {
      return { ok: false, message: 'Timestamp year must fall between 1900 and 2100.' };
    }
    hasExplicitTime = true;
    inputMode = 'legacy_iso';
    utcIso = new Date(ms).toISOString();
  } else if (typeof merged.date === 'string' && merged.date.trim() !== '') {
    const trimmedDate = merged.date.trim();
    const m = DATE_YMD_RE.exec(trimmedDate);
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
    if (merged.time !== undefined && merged.time !== null && merged.time !== '') {
      const timeCheck = cleanString(merged.time, 'time', 16);
      if (!timeCheck.ok) return timeCheck;
      const tm = TIME_HM_RE.exec(timeCheck.value);
      if (!tm) {
        return { ok: false, message: "Field 'time' must use 'HH:MM' (or 'HH:MM:SS') 24-hour format." };
      }
      hour = Number(tm[1]);
      minute = Number(tm[2]);
      second = tm[3] !== undefined ? Number(tm[3]) : 0;
      if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
        return { ok: false, message: "Field 'time' must be within 00:00..23:59." };
      }
      hasExplicitTime = true;
    }
    const hasLegacyKeys =
      rawInput.school !== undefined ||
      rawInput.birthLocation !== undefined ||
      nestedBirth !== null;
    inputMode = hasLegacyKeys ? 'legacy_date_time' : 'v2_flat';
  } else if (
    typeof merged.year === 'number' &&
    typeof merged.month === 'number' &&
    typeof merged.day === 'number'
  ) {
    if (
      (merged.hour !== undefined && merged.hour !== null && typeof merged.hour !== 'number') ||
      (merged.minute !== undefined && merged.minute !== null && typeof merged.minute !== 'number') ||
      (merged.second !== undefined && merged.second !== null && typeof merged.second !== 'number')
    ) {
      return { ok: false, message: 'Invalid numeric birth date/time fields.' };
    }
    year = merged.year;
    month = merged.month;
    day = merged.day;
    hasExplicitTime = merged.hour !== undefined && merged.hour !== null;
    hour = (merged.hour as number | undefined) ?? 12;
    minute = (merged.minute as number | undefined) ?? 0;
    second = (merged.second as number | undefined) ?? 0;
    if (
      !Number.isInteger(year) ||
      !Number.isInteger(month) ||
      !Number.isInteger(day) ||
      !Number.isInteger(hour) ||
      !Number.isInteger(minute) ||
      !Number.isInteger(second) ||
      year < 1900 ||
      year > 2100 ||
      month < 1 ||
      month > 12 ||
      day < 1 ||
      day > getCivilMonthDays(year, month) ||
      hour < 0 ||
      hour > 23 ||
      minute < 0 ||
      minute > 59 ||
      second < 0 ||
      second > 59
    ) {
      return { ok: false, message: 'Invalid numeric birth date/time fields.' };
    }
    inputMode = 'legacy_ymd';
  } else {
    return {
      ok: false,
      message:
        "Provide 'date' ('YYYY-MM-DD', with optional 'time' 'HH:MM'), numeric 'year'/'month'/'day', or ISO-8601 'utcIso'/'createdAt'.",
    };
  }

  const effectiveCertainty: HourCertaintyMode =
    explicitCertainty === 'UNKNOWN'
      ? 'UNKNOWN'
      : explicitCertainty === 'TIME_WINDOW'
        ? 'TIME_WINDOW'
        : hasExplicitTime
          ? 'EXACT_TIME'
          : 'UNKNOWN';

  let careerCategory = 'general';
  if (merged.careerCategory !== undefined && merged.careerCategory !== null && merged.careerCategory !== '') {
    if (typeof merged.careerCategory !== 'string' || !VALID_CAREER_CATEGORIES.has(merged.careerCategory.trim())) {
      return {
        ok: false,
        message: `Invalid 'careerCategory'. Allowed: ${[...VALID_CAREER_CATEGORIES].join(', ')}.`,
      };
    }
    careerCategory = merged.careerCategory.trim();
  }

  let gengSihuaVariant: GengSihuaVariant | undefined;
  if (merged.gengSihuaVariant !== undefined && merged.gengSihuaVariant !== null && merged.gengSihuaVariant !== '') {
    if (
      typeof merged.gengSihuaVariant !== 'string' ||
      !VALID_GENG_SIHUA_VARIANTS.has(merged.gengSihuaVariant.trim() as GengSihuaVariant)
    ) {
      return {
        ok: false,
        message: `Invalid 'gengSihuaVariant'. Allowed: ${[...VALID_GENG_SIHUA_VARIANTS].join(', ')}.`,
      };
    }
    gengSihuaVariant = merged.gengSihuaVariant.trim() as GengSihuaVariant;
  }

  let explicitIanaTimeZone: string | undefined;
  if (merged.timezoneId !== undefined && merged.timezoneId !== null && merged.timezoneId !== '') {
    if (
      typeof merged.timezoneId !== 'string' ||
      CONTROL_CHAR_RE.test(merged.timezoneId) ||
      merged.timezoneId.trim().length > 64
    ) {
      return { ok: false, message: "Field 'timezoneId' must be a clean string (<= 64 chars)." };
    }
    const tzCandidate = merged.timezoneId.trim();
    try {
      Intl.DateTimeFormat(undefined, { timeZone: tzCandidate });
    } catch {
      const safeTz = tzCandidate.replace(/[\u0000-\u001F\u007F-\u009F<>`[\]]/gu, '').slice(0, 64);
      return {
        ok: false,
        message: `Invalid 'timezoneId': '${safeTz}'. Must be a valid IANA time zone (e.g. 'Asia/Ho_Chi_Minh', 'Asia/Tokyo', 'UTC').`,
      };
    }
    explicitIanaTimeZone = tzCandidate;
  }

  if (merged.elevationMeters !== undefined && merged.elevationMeters !== null) {
    if (
      typeof merged.elevationMeters !== 'number' ||
      !Number.isFinite(merged.elevationMeters) ||
      merged.elevationMeters < -500 ||
      merged.elevationMeters > 9000
    ) {
      return { ok: false, message: "Field 'elevationMeters' must be a finite number in [-500, 9000]." };
    }
  }

  const hourKnown = effectiveCertainty === 'EXACT_TIME' && hasExplicitTime;
  const hasExplicitCoordinates = latRes.value !== undefined && lonRes.value !== undefined;
  const rawLocation = locRes.value ? normalizeVietnamLocationAlias(locRes.value) : '';
  const globalCity = !hasExplicitCoordinates && rawLocation ? lookupGlobalCityCoords(rawLocation) : null;
  const ianaTimeZone = explicitIanaTimeZone ?? globalCity?.ianaTimeZone;
  // Explicit (latitude, longitude) is authoritative across ALL tools (Eastern, Rectification, Western/Vedic)
  const location = hasExplicitCoordinates
    ? `${latRes.value!},${lonRes.value!}`
    : globalCity
      ? `${globalCity.lat},${globalCity.lon}`
      : rawLocation || options.defaultLocation || 'Hà Nội';
  const locationQuery: LocationQuery = hasExplicitCoordinates
    ? { lat: latRes.value!, lon: lonRes.value! }
    : globalCity
      ? { lat: globalCity.lat, lon: globalCity.lon }
      : location;
  const formattedDate = `${year}-${pad2(month)}-${pad2(day)}`;
  const formattedTime = hourKnown ? `${pad2(hour)}:${pad2(minute)}` : null;

  const birthInput: ValidatedBirthInput = {
    id: 'mcp-v2',
    fullName: nameRes.value || options.fallbackName || 'Subject',
    gender: genderRaw,
    year,
    month,
    day,
    hour: hourKnown ? hour : 12,
    minute: hourKnown ? minute : 0,
    calendarMode: calModeRes.value,
    leapMonthPolicy: leapRes.value,
    lateZiPolicy: lateZiRes.value,
    timeMode: timeModeRes.value,
    birthLocation: location,
    currentLocation: location,
    activeSilo: schoolRes.value,
    ...(gengSihuaVariant !== undefined ? { gengSihuaVariant } : {}),
    targetYear: targetYearRes.value,
    hourCertaintyMode: effectiveCertainty,
    birthTimeWindow: 'SANG',
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
    careerCategory,
  };

  return {
    ok: true,
    value: {
      birthInput,
      inputMode,
      hourKnown,
      hasExplicitTime,
      date: formattedDate,
      time: formattedTime,
      second: hourKnown ? second : 0,
      locationQuery,
      hasExplicitCoordinates,
      ...(latRes.value !== undefined ? { latitudeDeg: latRes.value } : {}),
      ...(lonRes.value !== undefined ? { longitudeDeg: lonRes.value } : {}),
      ...(tzRes.value !== undefined ? { timezoneOffsetMinutes: tzRes.value } : {}),
      ...(ianaTimeZone ? { ianaTimeZone } : {}),
      ...(utcIso ? { utcIso } : {}),
    },
  };
}

export interface NormalizedWestInput extends WestNatalRequest {
  readonly utcIso: string;
  readonly ayanamsa?: JyotishAyanamsa;
  readonly targetUtcIso?: string;
}

const VALID_HOUSE_SYSTEMS = new Set<WestHouseSystem>([
  'placidus',
  'whole_sign',
  'equal',
  'porphyry',
  'koch',
  'regiomontanus',
  'campanus',
  'alcabitius',
  'topocentric',
]);

const VALID_AYANAMSA = new Set<JyotishAyanamsa>([
  'sidereal_lahiri',
  'sidereal_raman',
  'sidereal_krishnamurti',
  'sidereal_fagan_bradley',
  'sidereal_true_citra',
]);

/**
 * Converts either legacy `{ birth: { utcIso, latitudeDeg, longitudeDeg } }` or flat `BirthInputV2`
 * into `WestNatalRequest` (resolving coordinates from `location` when lat/lon are omitted).
 */
export function toWestNatalInput(
  rawInput: unknown,
): { ok: true; value: NormalizedWestInput } | { ok: false; message: string } {
  if (!isPlainObject(rawInput)) {
    return { ok: false, message: 'Input must be a JSON object.' };
  }
  if (rawInput.birth !== undefined && rawInput.birth !== null && !isPlainObject(rawInput.birth)) {
    return { ok: false, message: "Field 'birth' must be a JSON object when provided." };
  }
  if (rawInput.natal !== undefined && rawInput.natal !== null && !isPlainObject(rawInput.natal)) {
    return { ok: false, message: "Field 'natal' must be a JSON object when provided." };
  }
  const nested = isPlainObject(rawInput.birth)
    ? rawInput.birth
    : isPlainObject(rawInput.natal)
      ? rawInput.natal
      : null;
  const src: Record<string, unknown> = nested
    ? mergeNestedBirthInput(rawInput, nested, { stripWrapperKeys: ['birth', 'natal'] })
    : rawInput;

  // Strip wrapper keys so normalizeBirthInputV2 does not re-unwrap them; if an ISO timestamp
  // is supplied without a numeric timezoneOffsetMinutes/tzOffsetMinutes, preserve the ISO
  // string's own explicit offset (e.g. +07:00 -> +420, -05:00 -> -300, Z -> 0) for civil date
  // while keeping the exact UTC instant in utcIso.
  const { birth: _ignoredNested, natal: _ignoredNatal, ...flatSrc } = src;
  const isoCandidate =
    typeof flatSrc.utcIso === 'string' && flatSrc.utcIso.trim() !== ''
      ? flatSrc.utcIso.trim()
      : typeof flatSrc.createdAt === 'string' && flatSrc.createdAt.trim() !== ''
        ? flatSrc.createdAt.trim()
        : typeof flatSrc.timestamp === 'string' && flatSrc.timestamp.trim() !== ''
          ? flatSrc.timestamp.trim()
          : null;
  const hasIso = isoCandidate !== null;
  const embeddedIsoOffsetMin = isoCandidate !== null ? parseIsoOffsetMinutes(isoCandidate) : null;
  const normalized = normalizeBirthInputV2(
    hasIso && flatSrc.timezoneOffsetMinutes == null && flatSrc.tzOffsetMinutes == null
      ? { ...flatSrc, timezoneOffsetMinutes: embeddedIsoOffsetMin ?? 0 }
      : flatSrc,
    { preserveCallerIsoOffset: true },
  );
  if (!normalized.ok) return normalized;

  const v = normalized.value;
  if (!v.hourKnown) {
    return { ok: false, message: 'Western/Vedic chart requires an explicit birth time.' };
  }

  let lat = v.latitudeDeg;
  let lon = v.longitudeDeg;
  let isVietnamLocation = false;
  if (lat === undefined || lon === undefined) {
    const locQuery =
      typeof src.location === 'string' && src.location.trim()
        ? src.location.trim()
        : typeof src.birthLocation === 'string' && src.birthLocation.trim()
          ? src.birthLocation.trim()
          : '';
    if (!locQuery) {
      return {
        ok: false,
        message: "Provide numeric 'latitude'/'longitude' (or 'latitudeDeg'/'longitudeDeg') or a valid 'location'.",
      };
    }
    const canonicalQuery = normalizeVietnamLocationAlias(locQuery);
    const globalCity = lookupGlobalCityCoords(canonicalQuery);
    if (globalCity) {
      lat = globalCity.lat;
      lon = globalCity.lon;
      isVietnamLocation = false;
    } else {
      try {
        const resolved = resolveLocation(canonicalQuery);
        lat = resolved.lat;
        lon = resolved.lon;
        isVietnamLocation = Boolean(
          resolved.province63Code || resolved.post2025Id || resolved.tzZone,
        );
      } catch {
        const safeLoc = String(locQuery).replace(/[\u0000-\u001F\u007F-\u009F<>`[\]]/gu, '').slice(0, 64);
        return { ok: false, message: `Unable to resolve coordinates for location '${safeLoc}'.` };
      }
    }
  } else {
    // Check whether supplied coordinates fall within Vietnam GIS bounds
    try {
      const resolved = resolveLocation({ lat, lon });
      isVietnamLocation = Boolean(
        resolved.province63Code || resolved.post2025Id || resolved.tzZone,
      );
    } catch {
      isVietnamLocation = false;
    }
  }

  const timeStr =
    v.second > 0 || hasIso
      ? `${pad2(v.birthInput.hour)}:${pad2(v.birthInput.minute)}:${pad2(v.second)}`
      : `${pad2(v.birthInput.hour)}:${pad2(v.birthInput.minute)}`;

  let tzOffsetMinutes: number;
  if (v.timezoneOffsetMinutes !== undefined) {
    tzOffsetMinutes = v.timezoneOffsetMinutes;
  } else if (hasIso) {
    tzOffsetMinutes = 0;
  } else if (v.ianaTimeZone) {
    tzOffsetMinutes = resolveIanaTimezoneOffsetMinutes(
      v.birthInput.year,
      v.birthInput.month,
      v.birthInput.day,
      v.birthInput.hour,
      v.birthInput.minute,
      v.second,
      v.ianaTimeZone,
    );
  } else if (isVietnamLocation) {
    tzOffsetMinutes = 420;
  } else {
    return {
      ok: false,
      message:
        "Provide explicit 'timezoneOffsetMinutes', 'timezoneId' (IANA), or ISO-8601 'utcIso' for non-Vietnam civil birth inputs.",
    };
  }

  let houseSystem: WestHouseSystem | undefined;
  if (src.houseSystem !== undefined && src.houseSystem !== null) {
    if (typeof src.houseSystem !== 'string' || !VALID_HOUSE_SYSTEMS.has(src.houseSystem as WestHouseSystem)) {
      return { ok: false, message: `Invalid 'houseSystem'.` };
    }
    houseSystem = src.houseSystem as WestHouseSystem;
  }

  let zodiac: WestZodiacMode | undefined;
  if (src.zodiac !== undefined && src.zodiac !== null) {
    if (src.zodiac !== 'tropical' && src.zodiac !== 'sidereal') {
      return { ok: false, message: "Field 'zodiac' must be 'tropical' or 'sidereal'." };
    }
    zodiac = src.zodiac;
  }

  let ayanamsa: JyotishAyanamsa | undefined;
  if (src.ayanamsa !== undefined && src.ayanamsa !== null) {
    if (typeof src.ayanamsa !== 'string' || !VALID_AYANAMSA.has(src.ayanamsa as JyotishAyanamsa)) {
      return { ok: false, message: "Invalid 'ayanamsa'." };
    }
    ayanamsa = src.ayanamsa as JyotishAyanamsa;
  }

  let targetUtcIso: string | undefined;
  if (src.targetUtcIso !== undefined && src.targetUtcIso !== null && src.targetUtcIso !== '') {
    if (
      typeof src.targetUtcIso !== 'string' ||
      !isValidIsoCalendarAndClock(src.targetUtcIso.trim()) ||
      !Number.isFinite(Date.parse(src.targetUtcIso.trim()))
    ) {
      return {
        ok: false,
        message: "Field 'targetUtcIso' must be a valid ISO-8601 timestamp with valid calendar date and explicit UTC offset (e.g. '2026-06-15T00:00:00Z').",
      };
    }
    targetUtcIso = new Date(Date.parse(src.targetUtcIso.trim())).toISOString();
  }

  const canonicalUtcIso =
    v.utcIso ??
    new Date(
      Date.UTC(v.birthInput.year, v.birthInput.month - 1, v.birthInput.day, v.birthInput.hour, v.birthInput.minute, v.second) -
        tzOffsetMinutes * 60_000,
    ).toISOString();

  return {
    ok: true,
    value: {
      ...(v.birthInput.fullName !== 'Subject' ? { name: v.birthInput.fullName } : {}),
      date: v.date,
      time: timeStr,
      tzOffsetMinutes,
      utcIso: canonicalUtcIso,
      latitudeDeg: lat,
      longitudeDeg: lon,
      ...(houseSystem ? { houseSystem } : {}),
      ...(zodiac ? { zodiac } : {}),
      ...(ayanamsa ? { ayanamsa } : {}),
      ...(targetUtcIso ? { targetUtcIso } : {}),
    },
  };
}
