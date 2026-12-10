import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

export const WEST_CONTRACT_VERSION = 'west-v1' as const;
export const WEST_ENGINE_ID = 'sovana-west/0.6.0' as const;
export const WEST_EPHEMERIS_SOURCE = 'SVNEPH02_JPL_DE440S' as const;
export const POLAR_FALLBACK_THRESHOLD_LAT_DEG = 66.55;

export type WestEphemerisSource =
  | 'SVNEPH02_JPL_DE440S'
  | 'JPL_SPK_DIRECT'
  | 'VSOP87D_ELP2000_FALLBACK'
  | 'STUB_PREVIEW';

export type WestZodiacMode = 'tropical' | 'sidereal';
export type WestSect = 'day' | 'night';
export type WestHouseSystem =
  | 'placidus'
  | 'whole_sign'
  | 'equal'
  | 'porphyry'
  | 'koch'
  | 'regiomontanus'
  | 'campanus'
  | 'alcabitius'
  | 'topocentric';

export type WestSignName =
  | 'aries'
  | 'taurus'
  | 'gemini'
  | 'cancer'
  | 'leo'
  | 'virgo'
  | 'libra'
  | 'scorpio'
  | 'sagittarius'
  | 'capricorn'
  | 'aquarius'
  | 'pisces';

export type WestBodyId =
  | 'sun'
  | 'moon'
  | 'mercury'
  | 'venus'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'
  | 'pluto'
  | 'chiron'
  | 'ceres'
  | 'pallas'
  | 'juno'
  | 'vesta'
  | 'mean_north_node'
  | 'true_north_node'
  | 'mean_lilith'
  | 'true_lilith';

export type WestAspectType =
  | 'conjunction'
  | 'opposition'
  | 'trine'
  | 'square'
  | 'sextile'
  | 'quincunx'
  | 'semisextile'
  | 'semisquare'
  | 'sesquiquadrate'
  | 'quintile'
  | 'parallel'
  | 'contraparallel';

export interface WestNatalRequest {
  name?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM or HH:MM:SS
  tzOffsetMinutes?: number;
  timezone?: string;
  latitudeDeg: number;
  longitudeDeg: number;
  houseSystem?: WestHouseSystem;
  zodiac?: WestZodiacMode;
  profectionYear?: number;
}

export interface WestTransitsRequest {
  natal: WestNatalRequest;
  transitUtcIso?: string;
  transitDate?: string;
  transitTime?: string;
}

export interface WestSynastryRequest {
  personA: WestNatalRequest;
  personB: WestNatalRequest;
}

export interface WestAngles {
  ascDeg: number;
  mcDeg: number;
  descDeg: number;
  icDeg: number;
  vertexDeg: number;
}

export interface WestHouses {
  requestedSystem: WestHouseSystem;
  effectiveSystem: WestHouseSystem;
  houseFallbackApplied: boolean;
  fallbackReason: string | null;
  cuspsDeg: number[];
}

export interface WestDignities {
  essentialScore: number;
  tags: string[];
}

export interface WestBodyPosition {
  id: WestBodyId;
  longitudeDeg: number;
  latitudeDeg: number;
  distanceAu: number;
  speedLonDegPerDay: number;
  declinationDeg: number;
  isRetrograde: boolean;
  isStationary: boolean;
  isOutOfBounds: boolean;
  sign: WestSignName;
  degreeInSign: number;
  house: number;
  dignities: WestDignities;
}

export interface WestAspect {
  bodyA: string;
  bodyB: string;
  aspect: WestAspectType;
  exactAngleDeg: number;
  orbDeg: number;
  applying: boolean;
  outOfSign: boolean;
}

export interface WestHellenisticLot {
  id: string;
  name: string;
  longitudeDeg: number;
  sign: WestSignName;
  degreeInSign: number;
  house: number;
  formula?: string;
}

export interface WestAnnualProfection {
  age: number;
  profectedHouse: number;
  profectedSign: WestSignName;
  lordOfTheYear: WestBodyId;
}

export interface WestNatalResponse {
  contractVersion: typeof WEST_CONTRACT_VERSION;
  engine: string;
  ephemerisSource: WestEphemerisSource;
  julianDayUt: number;
  julianDayTt: number;
  deltaTSeconds: number;
  gmstDeg: number;
  lstDeg: number;
  obliquityTrueDeg: number;
  zodiac: WestZodiacMode;
  ayanamsaDeg: number;
  sect: WestSect;
  angles: WestAngles;
  houses: WestHouses;
  bodies: WestBodyPosition[];
  aspects: WestAspect[];
  hellenistic: {
    lots: WestHellenisticLot[];
    annualProfection: WestAnnualProfection;
  };
  sha256: string;
}

export interface WestTransitsResponse {
  contractVersion: typeof WEST_CONTRACT_VERSION;
  engine: string;
  ephemerisSource: WestEphemerisSource;
  transitUtcIso: string;
  transitBodies: WestBodyPosition[];
  natalToTransitAspects: WestAspect[];
  sha256: string;
}

export interface WestCompositeMidpoint {
  id: WestBodyId;
  longitudeDeg: number;
  sign: WestSignName;
  degreeInSign: number;
  house?: number;
}

export interface WestSynastryResponse {
  contractVersion: typeof WEST_CONTRACT_VERSION;
  engine: string;
  ephemerisSource: WestEphemerisSource;
  chartA: WestNatalResponse;
  chartB: WestNatalResponse;
  interAspects: WestAspect[];
  compositeMidpoints: WestCompositeMidpoint[];
  sha256: string;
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

// --- Server-only Node WASM singleton (SVNEPH02_JPL_DE440S) ---

export type JyotishAyanamsa =
  | 'sidereal_lahiri'
  | 'sidereal_raman'
  | 'sidereal_krishnamurti'
  | 'sidereal_fagan_bradley'
  | 'sidereal_true_citra';

export interface WestVedicRequest extends WestNatalRequest {
  ayanamsa?: JyotishAyanamsa;
  targetUtcIso?: string;
}

export interface JyotishBodyPlacement {
  id: string;
  sanskritName: string;
  longitudeDeg: number;
  rashiIndex: number;
  rashiName: string;
  signEn: WestSignName;
  degreeInSign: number;
  house: number;
  isRetrograde: boolean;
  dignity: 'exalted' | 'own' | 'debilitated' | 'neutral';
  nakshatraIndex: number;
  nakshatraName: string;
  pada: number;
  nakshatraLord: string;
  d9RashiIndex: number;
  d9RashiName: string;
  d9SignEn: WestSignName;
  d9House: number;
  d10RashiIndex: number;
  d10RashiName: string;
  d10SignEn: WestSignName;
  d10House: number;
}

export interface JyotishChartResponse {
  contractVersion: 'jyotish-v1';
  ephemerisSource: WestEphemerisSource;
  ayanamsaMode: JyotishAyanamsa;
  ayanamsaDeg: number;
  julianDayUt: number;
  lagna: JyotishBodyPlacement;
  grahas: JyotishBodyPlacement[];
  vimshottariDasha: {
    birthNakshatra: string;
    birthNakshatraLord: string;
    birthBalanceYears: number;
    yearBasisDays: number;
    mahadashas: Array<{
      lord: string;
      startUtcIso: string;
      endUtcIso: string;
      durationYears: number;
    }>;
    activeAtTarget: {
      targetUtcIso: string;
      mahadashaLord: string;
      antardashaLord: string;
      antardashaStartUtcIso: string;
      antardashaEndUtcIso: string;
    };
  };
  sha256: string;
}

interface SovanaWestWasmInstance {
  castWesternNatal(inputJson: string): string;
  computeTransits(inputJson: string): string;
  computeSynastry(inputJson: string): string;
  computeProfections(inputJson: string): string;
  compileJyotishChart(inputJson: string): string;
  engineInfoJson(): string;
}

interface SovanaWasmModule {
  SovanaWestWasmEngine: new (svneph02Bin: Uint8Array) => SovanaWestWasmInstance;
  castQimenChartFromTemporal(temporalJson: string): string;
}

const require = createRequire(import.meta.url);
let cachedWasmMod: SovanaWasmModule | null = null;
let cachedWestEngine: SovanaWestWasmInstance | null = null;

function resolveSharedWasmJsPath(here: string): string {
  const candidates: string[] = [];
  try {
    const geoTimeEntry = require.resolve('sovana-geo-time');
    candidates.push(path.resolve(path.dirname(geoTimeEntry), '..', 'data', 'wasm', 'sovana_wasm.js'));
  } catch {
    // Continue to ESM / path fallbacks
  }
  try {
    if (typeof import.meta.resolve === 'function') {
      const geoTimeEntry = fileURLToPath(import.meta.resolve('sovana-geo-time'));
      candidates.push(path.resolve(path.dirname(geoTimeEntry), '..', 'data', 'wasm', 'sovana_wasm.js'));
    }
  } catch {
    // Continue to path fallbacks
  }
  candidates.push(
    path.resolve(here, '..', '..', 'node_modules', 'sovana-geo-time', 'data', 'wasm', 'sovana_wasm.js'),
    path.join(process.cwd(), 'node_modules', 'sovana-geo-time', 'data', 'wasm', 'sovana_wasm.js'),
    path.resolve(process.cwd(), '..', '..', 'node_modules', 'sovana-geo-time', 'data', 'wasm', 'sovana_wasm.js'),
  );
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  throw new Error('Unable to locate shared sovana-geo-time/data/wasm/sovana_wasm.js runtime.');
}

function getSharedWasmModule(): SovanaWasmModule {
  if (cachedWasmMod) return cachedWasmMod;
  const here = path.dirname(fileURLToPath(import.meta.url));
  const jsPath = resolveSharedWasmJsPath(here);
  cachedWasmMod = require(jsPath) as SovanaWasmModule;
  return cachedWasmMod;
}

function getWestWasmEngine(): SovanaWestWasmInstance {
  if (cachedWestEngine) return cachedWestEngine;
  const here = path.dirname(fileURLToPath(import.meta.url));
  // Explicit static path so @vercel/nft traces svneph02_1900_2100.bin cleanly
  const ephPath = fs.existsSync(path.join(here, 'wasm', 'svneph02_1900_2100.bin'))
    ? path.join(here, 'wasm', 'svneph02_1900_2100.bin')
    : path.join(process.cwd(), 'api', '_lib', 'wasm', 'svneph02_1900_2100.bin');
  const mod = getSharedWasmModule();
  const svnephBytes = fs.readFileSync(ephPath);
  cachedWestEngine = new mod.SovanaWestWasmEngine(svnephBytes);
  return cachedWestEngine;
}

// --- RFC 8785 JCS Canonical JSON + SHA-256 ---

export function canonicalizeJcs(value: unknown): string {
  if (value === null) return 'null';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error('Non-finite numbers are not allowed in RFC 8785 JCS.');
    }
    return Object.is(value, -0) ? '0' : JSON.stringify(value);
  }
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeJcs(item)).join(',')}]`;
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalizeJcs(v)}`).join(',')}}`;
  }
  throw new Error(`Unsupported JCS value type: ${typeof value}`);
}

export function computeJcsSha256(payloadWithoutHash: Record<string, unknown>): string {
  const jcs = canonicalizeJcs(payloadWithoutHash);
  return createHash('sha256').update(jcs, 'utf8').digest('hex');
}

// --- Date / Time / IANA DST Validation & UTC Conversion ---

function parseDateParts(dateStr: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (year < 1800 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

function parseTimeParts(timeStr: string): { hour: number; minute: number; second: number } | null {
  const m = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(timeStr.trim());
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  const second = m[3] ? Number(m[3]) : 0;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59) {
    return null;
  }
  return { hour, minute, second };
}

function isValidIanaTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function getTimezoneOffsetAtUtcMs(utcMs: number, timezone: string): number {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  });
  const parts = fmt.formatToParts(new Date(utcMs));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? '0');
  const rawHour = get('hour');
  const localAsUtcMs = Date.UTC(
    get('year'),
    get('month') - 1,
    get('day'),
    rawHour === 24 ? 0 : rawHour,
    get('minute'),
    get('second'),
  );
  return Math.round((localAsUtcMs - utcMs) / 60_000);
}

function resolveTimezoneOffsetMinutes(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  tzOffsetMinutes?: number,
  timezone?: string,
): number {
  if (typeof tzOffsetMinutes === 'number' && Number.isFinite(tzOffsetMinutes)) {
    return tzOffsetMinutes;
  }
  const tz = timezone?.trim();
  if (tz) {
    try {
      const localAsUtcMs = Date.UTC(year, month - 1, day, hour, minute, second);
      const offset1 = getTimezoneOffsetAtUtcMs(localAsUtcMs, tz);
      const guessUtcMs = localAsUtcMs - offset1 * 60_000;
      const offset2 = getTimezoneOffsetAtUtcMs(guessUtcMs, tz);
      if (offset2 === offset1) return offset2;
      const refinedUtcMs = localAsUtcMs - offset2 * 60_000;
      return getTimezoneOffsetAtUtcMs(refinedUtcMs, tz);
    } catch {
      return 0;
    }
  }
  return 0;
}

function parseStrictFiniteNumber(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export function validateWestNatalRequest(
  raw: unknown,
  label = 'natal',
): { ok: true; data: WestNatalRequest } | { ok: false; message: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, message: `Invalid ${label} request object.` };
  }
  const rec = raw as Record<string, unknown>;
  if (typeof rec.date !== 'string' || !parseDateParts(rec.date)) {
    return { ok: false, message: `${label}.date must be a valid YYYY-MM-DD calendar date (1800–2200).` };
  }
  if (typeof rec.time !== 'string' || !parseTimeParts(rec.time)) {
    return { ok: false, message: `${label}.time must be a valid HH:MM or HH:MM:SS 24-hour time.` };
  }
  const lat = parseStrictFiniteNumber(rec.latitudeDeg);
  const lon = parseStrictFiniteNumber(rec.longitudeDeg);
  if (lat === null || lat < -89.99 || lat > 89.99) {
    return { ok: false, message: `${label}.latitudeDeg must be between -89.99 and 89.99.` };
  }
  if (lon === null || lon < -180 || lon > 180) {
    return { ok: false, message: `${label}.longitudeDeg must be between -180 and 180.` };
  }

  const houseSystemRaw =
    rec.houseSystem === undefined ? 'placidus' : String(rec.houseSystem).toLowerCase();
  if (!VALID_HOUSE_SYSTEMS.has(houseSystemRaw as WestHouseSystem)) {
    return {
      ok: false,
      message: `${label}.houseSystem must be one of: ${[...VALID_HOUSE_SYSTEMS].join(', ')}.`,
    };
  }

  const zodiacRaw = rec.zodiac === undefined ? 'tropical' : String(rec.zodiac).toLowerCase();
  if (zodiacRaw !== 'tropical' && zodiacRaw !== 'sidereal') {
    return { ok: false, message: `${label}.zodiac must be "tropical" or "sidereal".` };
  }

  let tzOffsetMinutes: number | undefined;
  if (
    rec.tzOffsetMinutes !== undefined &&
    rec.tzOffsetMinutes !== null &&
    rec.tzOffsetMinutes !== ''
  ) {
    const parsedTz = parseStrictFiniteNumber(rec.tzOffsetMinutes);
    if (parsedTz === null || parsedTz < -720 || parsedTz > 840) {
      return { ok: false, message: `${label}.tzOffsetMinutes must be between -720 and 840.` };
    }
    tzOffsetMinutes = parsedTz;
  }

  let profectionYear: number | undefined;
  if (
    rec.profectionYear !== undefined &&
    rec.profectionYear !== null &&
    rec.profectionYear !== ''
  ) {
    const py = parseStrictFiniteNumber(rec.profectionYear);
    if (py === null || !Number.isInteger(py) || py < 1800 || py > 2200) {
      return {
        ok: false,
        message: `${label}.profectionYear must be an integer between 1800 and 2200.`,
      };
    }
    profectionYear = py;
  }

  let timezone: string | undefined;
  if (rec.timezone !== undefined && rec.timezone !== null && rec.timezone !== '') {
    if (typeof rec.timezone !== 'string') {
      return { ok: false, message: `${label}.timezone must be a valid IANA time zone identifier.` };
    }
    const trimmedTz = rec.timezone.trim();
    if (!trimmedTz || trimmedTz.length > 64 || !isValidIanaTimeZone(trimmedTz)) {
      return { ok: false, message: `${label}.timezone must be a valid IANA time zone identifier.` };
    }
    timezone = trimmedTz;
  }

  const name = typeof rec.name === 'string' ? rec.name.trim().slice(0, 120) : undefined;

  return {
    ok: true,
    data: {
      ...(name ? { name } : {}),
      date: rec.date.trim(),
      time: rec.time.trim(),
      ...(tzOffsetMinutes !== undefined ? { tzOffsetMinutes } : {}),
      ...(timezone ? { timezone } : {}),
      latitudeDeg: lat,
      longitudeDeg: lon,
      houseSystem: houseSystemRaw as WestHouseSystem,
      zodiac: zodiacRaw as WestZodiacMode,
      ...(profectionYear !== undefined ? { profectionYear } : {}),
    },
  };
}

function toRustBirthAndOptions(req: WestNatalRequest) {
  const d = parseDateParts(req.date);
  const t = parseTimeParts(req.time);
  if (!d || !t) {
    throw new Error('Invalid date or time format.');
  }
  const tzOffsetMin = resolveTimezoneOffsetMinutes(
    d.year,
    d.month,
    d.day,
    t.hour,
    t.minute,
    t.second,
    req.tzOffsetMinutes,
    req.timezone,
  );
  const localAsUtcMs = Date.UTC(d.year, d.month - 1, d.day, t.hour, t.minute, t.second);
  const utcMs = localAsUtcMs - tzOffsetMin * 60_000;
  const utcIso = new Date(utcMs).toISOString();
  const zodiac: WestZodiacMode = req.zodiac ?? 'tropical';
  const profTargetYear = req.profectionYear ?? 2026;
  const profectionTargetAge = Math.max(0, Math.min(130, profTargetYear - d.year));

  return {
    birth: {
      ...(req.name ? { name: req.name } : {}),
      utcIso,
      latitudeDeg: req.latitudeDeg,
      longitudeDeg: req.longitudeDeg,
      elevationMeters: 0,
      ...(req.timezone ? { timezoneId: req.timezone } : {}),
    },
    options: {
      zodiac,
      ayanamsa: zodiac === 'sidereal' ? 'lahiri' : 'none',
      houseSystem: req.houseSystem ?? 'placidus',
      polarFallback: 'whole_sign',
      includeAsteroids: true,
      includeMinorAspects: false,
      includeHellenistic: true,
      profectionTargetAge,
    },
  };
}

export function computeWestNatal(req: WestNatalRequest): WestNatalResponse {
  const engine = getWestWasmEngine();
  const payload = toRustBirthAndOptions(req);
  const raw = engine.castWesternNatal(JSON.stringify(payload));
  return JSON.parse(raw) as WestNatalResponse;
}

export function computeWestTransits(req: WestTransitsRequest): WestTransitsResponse {
  const engine = getWestWasmEngine();
  const natalPayload = toRustBirthAndOptions(req.natal);

  let transitUtcMs: number;
  if (req.transitUtcIso) {
    const parsed = Date.parse(req.transitUtcIso);
    if (!Number.isFinite(parsed)) {
      throw new Error('transitUtcIso must be a valid ISO-8601 UTC timestamp.');
    }
    transitUtcMs = parsed;
  } else if (req.transitDate) {
    const dp = parseDateParts(req.transitDate);
    if (!dp) throw new Error('transitDate must be YYYY-MM-DD.');
    const tp = parseTimeParts(req.transitTime ?? '12:00');
    if (!tp) throw new Error('transitTime must be HH:MM or HH:MM:SS.');
    transitUtcMs = Date.UTC(dp.year, dp.month - 1, dp.day, tp.hour, tp.minute, tp.second);
  } else if (req.transitTime) {
    const tp = parseTimeParts(req.transitTime);
    if (!tp) throw new Error('transitTime must be HH:MM or HH:MM:SS.');
    transitUtcMs = Date.UTC(2026, 11, 8, tp.hour, tp.minute, tp.second);
  } else {
    transitUtcMs = Date.UTC(2026, 11, 8, 12, 0, 0);
  }

  const transitUtcIso = new Date(transitUtcMs).toISOString();
  const raw = engine.computeTransits(
    JSON.stringify({
      natal: natalPayload.birth,
      transitUtcIso,
      options: natalPayload.options,
    }),
  );
  return JSON.parse(raw) as WestTransitsResponse;
}

export function computeWestSynastry(req: WestSynastryRequest): WestSynastryResponse {
  const engine = getWestWasmEngine();
  const payloadA = toRustBirthAndOptions(req.personA);
  const payloadB = toRustBirthAndOptions(req.personB);
  const raw = engine.computeSynastry(
    JSON.stringify({
      personA: payloadA.birth,
      personB: payloadB.birth,
      options: payloadA.options,
    }),
  );
  return JSON.parse(raw) as WestSynastryResponse;
}

const VALID_JYOTISH_AYANAMSA = new Set<JyotishAyanamsa>([
  'sidereal_lahiri',
  'sidereal_raman',
  'sidereal_krishnamurti',
  'sidereal_fagan_bradley',
  'sidereal_true_citra',
]);

export function computeWestVedic(req: WestVedicRequest): JyotishChartResponse {
  const engine = getWestWasmEngine();
  const payload = toRustBirthAndOptions({ ...req, zodiac: 'sidereal', houseSystem: 'whole_sign' });
  const ayanamsa: JyotishAyanamsa =
    req.ayanamsa && VALID_JYOTISH_AYANAMSA.has(req.ayanamsa) ? req.ayanamsa : 'sidereal_lahiri';
  let targetUtcIso: string | undefined;
  if (req.targetUtcIso) {
    const parsed = Date.parse(req.targetUtcIso);
    if (!Number.isFinite(parsed)) {
      throw new Error('targetUtcIso must be a valid ISO-8601 UTC timestamp.');
    }
    targetUtcIso = new Date(parsed).toISOString();
  }
  const raw = engine.compileJyotishChart(
    JSON.stringify({
      birth: payload.birth,
      ayanamsa,
      ...(targetUtcIso ? { targetUtcIso } : {}),
    }),
  );
  return JSON.parse(raw) as JyotishChartResponse;
}

export function callWestWasmCastNatal(args: Record<string, unknown>): Record<string, unknown> {
  const engine = getWestWasmEngine();
  return JSON.parse(engine.castWesternNatal(JSON.stringify(args))) as Record<string, unknown>;
}

export function callWestWasmComputeTransits(args: Record<string, unknown>): Record<string, unknown> {
  const engine = getWestWasmEngine();
  return JSON.parse(engine.computeTransits(JSON.stringify(args))) as Record<string, unknown>;
}

export function callWestWasmComputeSynastry(args: Record<string, unknown>): Record<string, unknown> {
  const engine = getWestWasmEngine();
  return JSON.parse(engine.computeSynastry(JSON.stringify(args))) as Record<string, unknown>;
}

export function callWestWasmComputeProfections(args: Record<string, unknown>): Record<string, unknown> {
  const engine = getWestWasmEngine();
  return JSON.parse(engine.computeProfections(JSON.stringify(args))) as Record<string, unknown>;
}

export function callQimenWasmFromTemporal(temporal: unknown): Record<string, unknown> {
  const mod = getSharedWasmModule();
  return JSON.parse(mod.castQimenChartFromTemporal(JSON.stringify(temporal))) as Record<string, unknown>;
}
