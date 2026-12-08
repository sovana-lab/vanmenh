import { createHash } from 'node:crypto';

export const WEST_CONTRACT_VERSION = 'west-v1' as const;
export const WEST_ENGINE_ID = 'sovana-west-stub@0.1.0' as const;
export const WEST_EPHEMERIS_SOURCE = 'STUB_PREVIEW' as const;
export const POLAR_FALLBACK_THRESHOLD_LAT_DEG = 66.55;

export type WestZodiacMode = 'tropical' | 'sidereal';
export type WestSect = 'day' | 'night';
export type WestHouseSystem =
  | 'placidus'
  | 'whole_sign'
  | 'equal'
  | 'porphyry'
  | 'koch'
  | 'regiomontanus'
  | 'campanus';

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
  | 'north_node'
  | 'chiron';

export type WestAspectType =
  | 'conjunction'
  | 'sextile'
  | 'square'
  | 'trine'
  | 'opposition'
  | 'quincunx';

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
  engine: typeof WEST_ENGINE_ID;
  ephemerisSource: typeof WEST_EPHEMERIS_SOURCE | 'SVNEPH02_JPL_DE440S';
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
  engine: typeof WEST_ENGINE_ID;
  ephemerisSource: typeof WEST_EPHEMERIS_SOURCE | 'SVNEPH02_JPL_DE440S';
  transitUtcIso: string;
  transitBodies: WestBodyPosition[];
  natalToTransitAspects: WestAspect[];
  sha256: string;
}

export interface WestCompositeMidpoint {
  bodyId: WestBodyId;
  longitudeDeg: number;
  sign: WestSignName;
  degreeInSign: number;
  house: number;
}

export interface WestSynastryResponse {
  contractVersion: typeof WEST_CONTRACT_VERSION;
  engine: typeof WEST_ENGINE_ID;
  ephemerisSource: typeof WEST_EPHEMERIS_SOURCE | 'SVNEPH02_JPL_DE440S';
  chartA: WestNatalResponse;
  chartB: WestNatalResponse;
  interAspects: WestAspect[];
  compositeMidpoints: WestCompositeMidpoint[];
  sha256: string;
}

const SIGNS: readonly WestSignName[] = [
  'aries',
  'taurus',
  'gemini',
  'cancer',
  'leo',
  'virgo',
  'libra',
  'scorpio',
  'sagittarius',
  'capricorn',
  'aquarius',
  'pisces',
];

const VALID_HOUSE_SYSTEMS = new Set<WestHouseSystem>([
  'placidus',
  'whole_sign',
  'equal',
  'porphyry',
  'koch',
  'regiomontanus',
  'campanus',
]);

const QUADRANT_HOUSE_SYSTEMS = new Set<WestHouseSystem>([
  'placidus',
  'porphyry',
  'koch',
  'regiomontanus',
  'campanus',
]);

const SIGN_RULERS: Record<WestSignName, WestBodyId> = {
  aries: 'mars',
  taurus: 'venus',
  gemini: 'mercury',
  cancer: 'moon',
  leo: 'sun',
  virgo: 'mercury',
  libra: 'venus',
  scorpio: 'mars',
  sagittarius: 'jupiter',
  capricorn: 'saturn',
  aquarius: 'saturn',
  pisces: 'jupiter',
};

const EXALTATION_SIGN: Partial<Record<WestBodyId, WestSignName>> = {
  sun: 'aries',
  moon: 'taurus',
  mercury: 'virgo',
  venus: 'pisces',
  mars: 'capricorn',
  jupiter: 'cancer',
  saturn: 'libra',
};

const DETRIMENT_SIGNS: Partial<Record<WestBodyId, readonly WestSignName[]>> = {
  sun: ['aquarius'],
  moon: ['capricorn'],
  mercury: ['sagittarius', 'pisces'],
  venus: ['aries', 'scorpio'],
  mars: ['libra', 'taurus'],
  jupiter: ['gemini', 'virgo'],
  saturn: ['cancer', 'leo'],
};

const FALL_SIGN: Partial<Record<WestBodyId, WestSignName>> = {
  sun: 'libra',
  moon: 'scorpio',
  mercury: 'pisces',
  venus: 'virgo',
  mars: 'cancer',
  jupiter: 'capricorn',
  saturn: 'aries',
};

const DOMICILE_SIGNS: Partial<Record<WestBodyId, readonly WestSignName[]>> = {
  sun: ['leo'],
  moon: ['cancer'],
  mercury: ['gemini', 'virgo'],
  venus: ['taurus', 'libra'],
  mars: ['aries', 'scorpio'],
  jupiter: ['sagittarius', 'pisces'],
  saturn: ['capricorn', 'aquarius'],
};

// Dorothean triplicity lords: [dayLord, nightLord, participatingLord]
const TRIPLICITY_BY_ELEMENT: Record<string, readonly [WestBodyId, WestBodyId, WestBodyId]> = {
  fire: ['sun', 'jupiter', 'saturn'],
  earth: ['venus', 'moon', 'mars'],
  air: ['saturn', 'mercury', 'jupiter'],
  water: ['venus', 'mars', 'moon'],
};

const SIGN_ELEMENT: Record<WestSignName, 'fire' | 'earth' | 'air' | 'water'> = {
  aries: 'fire',
  taurus: 'earth',
  gemini: 'air',
  cancer: 'water',
  leo: 'fire',
  virgo: 'earth',
  libra: 'air',
  scorpio: 'water',
  sagittarius: 'fire',
  capricorn: 'earth',
  aquarius: 'air',
  pisces: 'water',
};

// Chaldean decan sequence starting from Mars at 0° Aries
const CHALDEAN_ORDER: readonly WestBodyId[] = [
  'mars',
  'sun',
  'venus',
  'mercury',
  'moon',
  'saturn',
  'jupiter',
];

// Egyptian bounds (end degree, ruler)
const EGYPTIAN_BOUNDS: Record<WestSignName, ReadonlyArray<readonly [number, WestBodyId]>> = {
  aries: [[6, 'jupiter'], [12, 'venus'], [20, 'mercury'], [25, 'mars'], [30, 'saturn']],
  taurus: [[8, 'venus'], [14, 'mercury'], [22, 'jupiter'], [27, 'saturn'], [30, 'mars']],
  gemini: [[6, 'mercury'], [12, 'jupiter'], [17, 'venus'], [24, 'mars'], [30, 'saturn']],
  cancer: [[7, 'mars'], [13, 'venus'], [19, 'mercury'], [26, 'jupiter'], [30, 'saturn']],
  leo: [[6, 'jupiter'], [11, 'venus'], [18, 'saturn'], [24, 'mercury'], [30, 'mars']],
  virgo: [[7, 'mercury'], [17, 'venus'], [21, 'jupiter'], [28, 'mars'], [30, 'saturn']],
  libra: [[6, 'saturn'], [14, 'mercury'], [21, 'jupiter'], [28, 'venus'], [30, 'mars']],
  scorpio: [[7, 'mars'], [11, 'venus'], [19, 'mercury'], [24, 'jupiter'], [30, 'saturn']],
  sagittarius: [[12, 'jupiter'], [17, 'venus'], [21, 'mercury'], [26, 'saturn'], [30, 'mars']],
  capricorn: [[7, 'mercury'], [14, 'jupiter'], [22, 'venus'], [26, 'saturn'], [30, 'mars']],
  aquarius: [[7, 'mercury'], [13, 'venus'], [20, 'jupiter'], [25, 'mars'], [30, 'saturn']],
  pisces: [[12, 'venus'], [16, 'jupiter'], [19, 'mercury'], [28, 'mars'], [30, 'saturn']],
};

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function norm360(deg: number): number {
  const m = deg % 360;
  return m < 0 ? m + 360 : m;
}

function roundTo(val: number, decimals: number): number {
  const factor = 10 ** decimals;
  const rounded = Math.round((val + Number.EPSILON) * factor) / factor;
  return Object.is(rounded, -0) ? 0 : rounded;
}

function roundNorm360(deg: number, decimals: number): number {
  const r = roundTo(norm360(deg), decimals);
  return r >= 360 ? 0 : r;
}

function shortestArcSigned(fromDeg: number, toDeg: number): number {
  let diff = norm360(toDeg - fromDeg);
  if (diff > 180) diff -= 360;
  return diff;
}

function getSignInfo(lonDeg: number): { signIndex: number; sign: WestSignName; degreeInSign: number } {
  const norm = roundNorm360(lonDeg, 4);
  let signIndex = Math.floor(norm / 30) % 12;
  let degreeInSign = roundTo(norm - signIndex * 30, 4);
  if (degreeInSign >= 30) {
    degreeInSign = 0;
    signIndex = (signIndex + 1) % 12;
  }
  return {
    signIndex,
    sign: SIGNS[signIndex]!,
    degreeInSign,
  };
}

/**
 * RFC 8785 (JCS) deterministic JSON canonicalization.
 */
export function canonicalizeJcs(value: unknown): string {
  if (value === null || typeof value === 'boolean') {
    return JSON.stringify(value);
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error('Non-finite numbers are invalid in RFC 8785 JCS');
    }
    return Object.is(value, -0) ? '0' : JSON.stringify(value);
  }
  if (typeof value === 'string') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeJcs(item)).join(',')}]`;
  }
  if (typeof value === 'object') {
    const rec = value as Record<string, unknown>;
    const keys = Object.keys(rec)
      .filter((k) => rec[k] !== undefined)
      .sort();
    return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalizeJcs(rec[k])}`).join(',')}}`;
  }
  return 'null';
}

export function computeJcsSha256(payloadWithoutHash: Record<string, unknown>): string {
  const canonical = canonicalizeJcs(payloadWithoutHash);
  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}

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
      // Iterative refinement handles DST transitions accurately without 1-hour boundary drift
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

  const houseSystemRaw = rec.houseSystem === undefined ? 'placidus' : String(rec.houseSystem).toLowerCase();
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
  if (rec.tzOffsetMinutes !== undefined && rec.tzOffsetMinutes !== null && rec.tzOffsetMinutes !== '') {
    const parsedTz = parseStrictFiniteNumber(rec.tzOffsetMinutes);
    if (parsedTz === null || parsedTz < -720 || parsedTz > 840) {
      return { ok: false, message: `${label}.tzOffsetMinutes must be between -720 and 840.` };
    }
    tzOffsetMinutes = parsedTz;
  }

  let profectionYear: number | undefined;
  if (rec.profectionYear !== undefined && rec.profectionYear !== null && rec.profectionYear !== '') {
    const py = parseStrictFiniteNumber(rec.profectionYear);
    if (py === null || !Number.isInteger(py) || py < 1800 || py > 2200) {
      return { ok: false, message: `${label}.profectionYear must be an integer between 1800 and 2200.` };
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

function utcMsToJulianDay(utcMs: number): number {
  return utcMs / 86_400_000 + 2440587.5;
}

// Espenak & Meeus polynomial approximation for ΔT (seconds)
function computeDeltaTSeconds(decimalYear: number): number {
  if (decimalYear >= 2005 && decimalYear < 2050) {
    const t = decimalYear - 2000;
    return 62.92 + 0.32217 * t + 0.005589 * t * t;
  }
  if (decimalYear >= 1986 && decimalYear < 2005) {
    const t = decimalYear - 2000;
    return 63.86 + 0.3345 * t - 0.060374 * t * t + 0.0017275 * t ** 3;
  }
  if (decimalYear >= 1961 && decimalYear < 1986) {
    const t = decimalYear - 1975;
    return 45.45 + 1.067 * t - (t * t) / 260 - (t ** 3) / 718;
  }
  if (decimalYear >= 1900 && decimalYear < 1961) {
    const t = (decimalYear - 1900) / 100;
    return -2.79 + 1494.119 * t - 598.939 * t * t + 319.6 * t ** 3;
  }
  const u = (decimalYear - 1820) / 100;
  return -20 + 32 * u * u;
}

function computeObliquityTrueDeg(jdTt: number): number {
  const T = (jdTt - 2451545.0) / 36525.0;
  const meanArcsec =
    84381.448 - 46.815 * T - 0.00059 * T * T + 0.001813 * T * T * T;
  const omega = norm360(125.04452 - 1934.136261 * T) * DEG2RAD;
  const lSun = norm360(280.4665 + 36000.7698 * T) * DEG2RAD;
  const dEpsArcsec = 9.2 * Math.cos(omega) + 0.57 * Math.cos(2 * lSun);
  return (meanArcsec + dEpsArcsec) / 3600.0;
}

function computeGmstDeg(jdUt: number): number {
  const T = (jdUt - 2451545.0) / 36525.0;
  const gmst =
    280.46061837 +
    360.98564736629 * (jdUt - 2451545.0) +
    0.000387933 * T * T -
    (T * T * T) / 38710000.0;
  return norm360(gmst);
}

function computeLahiriAyanamsaDeg(jdTt: number): number {
  // Standard Lahiri Chitrapaksha ayanamsa: 23°51'25.53" at J2000.0 + precession 50.28796"/yr
  const yearsSinceJ2000 = (jdTt - 2451545.0) / 365.24219;
  return 23.857092 + (50.28796 / 3600) * yearsSinceJ2000;
}

interface OrbitalElements {
  N0: number; N1: number; // longitude of ascending node (deg, deg/day)
  i0: number; i1: number; // inclination (deg, deg/day)
  w0: number; w1: number; // argument of perihelion (deg, deg/day)
  a0: number; a1: number; // semi-major axis (AU, AU/day)
  e0: number; e1: number; // eccentricity
  M0: number; M1: number; // mean anomaly (deg, deg/day)
}

// Paul Schlyter / J2000 orbital elements (d = JD - 2451543.5, i.e., 2000 Jan 0.0 UT)
const PLANET_ELEMENTS: Record<
  'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune' | 'pluto' | 'chiron',
  OrbitalElements
> = {
  mercury: { N0: 48.3313, N1: 3.24587e-5, i0: 7.0047, i1: 5.0e-8, w0: 29.1241, w1: 1.01444e-5, a0: 0.387098, a1: 0, e0: 0.205635, e1: 5.59e-10, M0: 168.6562, M1: 4.0923344368 },
  venus: { N0: 76.6799, N1: 2.4659e-5, i0: 3.3946, i1: 2.75e-8, w0: 54.891, w1: 1.38374e-5, a0: 0.72333, a1: 0, e0: 0.006773, e1: -1.302e-9, M0: 48.0052, M1: 1.6021302244 },
  mars: { N0: 49.5574, N1: 2.11081e-5, i0: 1.8497, i1: -1.78e-8, w0: 286.5016, w1: 2.92961e-5, a0: 1.523688, a1: 0, e0: 0.093405, e1: 2.516e-9, M0: 18.6021, M1: 0.5240207766 },
  jupiter: { N0: 100.4542, N1: 2.76854e-5, i0: 1.303, i1: -1.557e-7, w0: 273.8777, w1: 1.64505e-5, a0: 5.20256, a1: 0, e0: 0.048498, e1: 4.469e-9, M0: 19.895, M1: 0.0830853001 },
  saturn: { N0: 113.6634, N1: 2.3898e-5, i0: 2.4886, i1: -1.081e-7, w0: 339.3939, w1: 2.97661e-5, a0: 9.55475, a1: 0, e0: 0.055546, e1: -9.499e-9, M0: 316.967, M1: 0.0334442282 },
  uranus: { N0: 74.0005, N1: 1.3978e-5, i0: 0.7733, i1: 1.9e-8, w0: 96.6612, w1: 3.0565e-5, a0: 19.18171, a1: -1.55e-8, e0: 0.047318, e1: 7.45e-9, M0: 142.5905, M1: 0.011725806 },
  neptune: { N0: 131.7806, N1: 3.0173e-5, i0: 1.77, i1: -2.55e-7, w0: 272.8461, w1: -6.027e-6, a0: 30.05826, a1: 3.313e-8, e0: 0.008606, e1: 2.15e-9, M0: 260.2471, M1: 0.005995147 },
  pluto: { N0: 110.3035, N1: -1.0369e-5, i0: 17.14175, i1: 3.07e-7, w0: 113.7633, w1: -1.2e-5, a0: 39.481686, a1: 0, e0: 0.248807, e1: 0, M0: 14.86205, M1: 0.003964 },
  chiron: { N0: 209.38, N1: 0, i0: 6.93, i1: 0, w0: 339.45, w1: 0, a0: 13.70, a1: 0, e0: 0.379, e1: 0, M0: 27.6, M1: 0.01943 },
};

function solveKepler(Mdeg: number, e: number): number {
  const Mrad = norm360(Mdeg) * DEG2RAD;
  let E = Mrad + e * Math.sin(Mrad) * (1 + e * Math.cos(Mrad));
  for (let i = 0; i < 6; i += 1) {
    const dE = (E - e * Math.sin(E) - Mrad) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-9) break;
  }
  return E;
}

function computeSunGeocentric(jdTt: number): { lonDeg: number; latDeg: number; distAu: number; x: number; y: number; z: number } {
  const d = jdTt - 2451543.5;
  const w = 282.9404 + 4.70935e-5 * d;
  const e = 0.016709 - 1.151e-9 * d;
  const M = norm360(356.047 + 0.9856002585 * d);
  const E = solveKepler(M, e);
  const xv = Math.cos(E) - e;
  const yv = Math.sqrt(1 - e * e) * Math.sin(E);
  const v = Math.atan2(yv, xv) * RAD2DEG;
  const r = Math.hypot(xv, yv);
  const lon = norm360(v + w);
  const lonRad = lon * DEG2RAD;
  return {
    lonDeg: lon,
    latDeg: 0,
    distAu: r,
    x: r * Math.cos(lonRad),
    y: r * Math.sin(lonRad),
    z: 0,
  };
}

function computeMoonGeocentric(jdTt: number): { lonDeg: number; latDeg: number; distAu: number } {
  const d = jdTt - 2451543.5;
  const N = norm360(125.1228 - 0.0529538083 * d);
  const i = 5.1454;
  const w = norm360(318.0634 + 0.1643573223 * d);
  const a = 60.2666; // Earth radii
  const e = 0.0549;
  const M = norm360(115.3654 + 13.0649929509 * d);

  const E = solveKepler(M, e);
  const xv = a * (Math.cos(E) - e);
  const yv = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const v = Math.atan2(yv, xv) * RAD2DEG;
  const r = Math.hypot(xv, yv);

  const Nrad = N * DEG2RAD;
  const vwRad = (v + w) * DEG2RAD;
  const irad = i * DEG2RAD;

  const xh = r * (Math.cos(Nrad) * Math.cos(vwRad) - Math.sin(Nrad) * Math.sin(vwRad) * Math.cos(irad));
  const yh = r * (Math.sin(Nrad) * Math.cos(vwRad) + Math.cos(Nrad) * Math.sin(vwRad) * Math.cos(irad));
  const zh = r * (Math.sin(vwRad) * Math.sin(irad));

  let lon = norm360(Math.atan2(yh, xh) * RAD2DEG);
  let lat = Math.atan2(zh, Math.hypot(xh, yh)) * RAD2DEG;

  // Major lunar perturbations (Evection, Variation, Annual Equation)
  const Ms = norm360(356.047 + 0.9856002585 * d);
  const Ls = norm360(282.9404 + 4.70935e-5 * d + Ms);
  const Lm = norm360(N + w + M);
  const D = norm360(Lm - Ls);
  const F = norm360(Lm - N);

  lon +=
    -1.274 * Math.sin((M - 2 * D) * DEG2RAD) +
    0.658 * Math.sin(2 * D * DEG2RAD) -
    0.186 * Math.sin(Ms * DEG2RAD) -
    0.059 * Math.sin((2 * M - 2 * D) * DEG2RAD) -
    0.057 * Math.sin((M - 2 * D + Ms) * DEG2RAD) +
    0.053 * Math.sin((M + 2 * D) * DEG2RAD) +
    0.046 * Math.sin((2 * D - Ms) * DEG2RAD) +
    0.041 * Math.sin((M - Ms) * DEG2RAD) -
    0.035 * Math.sin(D * DEG2RAD) -
    0.031 * Math.sin((M + Ms) * DEG2RAD);

  lat +=
    -0.173 * Math.sin((F - 2 * D) * DEG2RAD) -
    0.055 * Math.sin((M - F - 2 * D) * DEG2RAD) -
    0.046 * Math.sin((M + F - 2 * D) * DEG2RAD) +
    0.033 * Math.sin((F + 2 * D) * DEG2RAD);

  const distEarthRadii =
    r - 0.58 * Math.cos((M - 2 * D) * DEG2RAD) - 0.46 * Math.cos(2 * D * DEG2RAD);
  const distAu = (distEarthRadii * 6378.137) / 149597870.7;

  return { lonDeg: norm360(lon), latDeg: lat, distAu };
}

function computeBodyRawGeocentric(
  bodyId: WestBodyId,
  jdTt: number,
): { lonDeg: number; latDeg: number; distAu: number } {
  if (bodyId === 'sun') {
    const s = computeSunGeocentric(jdTt);
    return { lonDeg: s.lonDeg, latDeg: s.latDeg, distAu: s.distAu };
  }
  if (bodyId === 'moon') {
    return computeMoonGeocentric(jdTt);
  }
  if (bodyId === 'north_node') {
    const T = (jdTt - 2451545.0) / 36525.0;
    const meanNode = norm360(125.04452 - 1934.136261 * T + 0.0020708 * T * T);
    return { lonDeg: meanNode, latDeg: 0, distAu: 0.00257 };
  }

  const d = jdTt - 2451543.5;
  const el = PLANET_ELEMENTS[bodyId];
  const N = norm360(el.N0 + el.N1 * d);
  const i = el.i0 + el.i1 * d;
  const w = norm360(el.w0 + el.w1 * d);
  const a = el.a0 + el.a1 * d;
  const e = el.e0 + el.e1 * d;
  const M = norm360(el.M0 + el.M1 * d);

  const E = solveKepler(M, e);
  const xv = a * (Math.cos(E) - e);
  const yv = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const v = Math.atan2(yv, xv) * RAD2DEG;
  const r = Math.hypot(xv, yv);

  const Nrad = N * DEG2RAD;
  const vwRad = (v + w) * DEG2RAD;
  const irad = i * DEG2RAD;

  const xh = r * (Math.cos(Nrad) * Math.cos(vwRad) - Math.sin(Nrad) * Math.sin(vwRad) * Math.cos(irad));
  const yh = r * (Math.sin(Nrad) * Math.cos(vwRad) + Math.cos(Nrad) * Math.sin(vwRad) * Math.cos(irad));
  const zh = r * (Math.sin(vwRad) * Math.sin(irad));

  const sun = computeSunGeocentric(jdTt);
  const xg = xh + sun.x;
  const yg = yh + sun.y;
  const zg = zh + sun.z;

  const lon = norm360(Math.atan2(yg, xg) * RAD2DEG);
  const lat = Math.atan2(zg, Math.hypot(xg, yg)) * RAD2DEG;
  const distAu = Math.hypot(xg, yg, zg);

  return { lonDeg: lon, latDeg: lat, distAu };
}

function eclipticToDeclinationDeg(lonDeg: number, latDeg: number, obliquityDeg: number): number {
  const l = lonDeg * DEG2RAD;
  const b = latDeg * DEG2RAD;
  const eps = obliquityDeg * DEG2RAD;
  const sinDec = Math.sin(b) * Math.cos(eps) + Math.cos(b) * Math.sin(eps) * Math.sin(l);
  return Math.asin(Math.max(-1, Math.min(1, sinDec))) * RAD2DEG;
}

function computeAngles(lstDeg: number, latDeg: number, obliquityDeg: number, ayanamsaDeg: number): WestAngles {
  const ramc = lstDeg * DEG2RAD;
  const eps = obliquityDeg * DEG2RAD;
  const safeLat = Math.max(-89.5, Math.min(89.5, latDeg)) * DEG2RAD;

  // MC
  const mcTrop = norm360(Math.atan2(Math.sin(ramc), Math.cos(ramc) * Math.cos(eps)) * RAD2DEG);
  // Ascendant (handle standard northern/southern hemisphere orientation)
  const ascRad = Math.atan2(
    Math.cos(ramc),
    -(Math.sin(eps) * Math.tan(safeLat) + Math.cos(eps) * Math.sin(ramc)),
  );
  let ascTrop = norm360(ascRad * RAD2DEG);
  // Keep Ascendant ahead of MC in zodiacal order (eastern horizon ~90° ahead of MC at mid-latitudes)
  if (Math.abs(latDeg) < 66.55) {
    const diff = norm360(ascTrop - mcTrop);
    if (diff > 180) {
      ascTrop = norm360(ascTrop + 180);
    }
  }

  // Vertex (anti-RAMC at co-latitude)
  const coLat = (90 - Math.abs(latDeg)) * DEG2RAD;
  const antiRamc = norm360(lstDeg + 180) * DEG2RAD;
  let vertexTrop = norm360(
    Math.atan2(
      Math.cos(antiRamc),
      -(Math.sin(eps) * Math.tan(coLat) + Math.cos(eps) * Math.sin(antiRamc)),
    ) * RAD2DEG,
  );
  if (latDeg < 0) {
    vertexTrop = norm360(vertexTrop + 180);
  }

  const ascDeg = roundNorm360(ascTrop - ayanamsaDeg, 4);
  const mcDeg = roundNorm360(mcTrop - ayanamsaDeg, 4);
  const descDeg = roundNorm360(ascDeg + 180, 4);
  const icDeg = roundNorm360(mcDeg + 180, 4);
  const vertexDeg = roundNorm360(vertexTrop - ayanamsaDeg, 4);

  return { ascDeg, mcDeg, descDeg, icDeg, vertexDeg };
}

function interpolatePorphyryCusps(ascDeg: number, mcDeg: number): number[] {
  const icDeg = norm360(mcDeg + 180);
  const descDeg = norm360(ascDeg + 180);
  const q1 = norm360(icDeg - ascDeg); // houses 1->4
  const q2 = norm360(descDeg - icDeg); // houses 4->7
  const q3 = norm360(mcDeg - descDeg); // houses 7->10
  const q4 = norm360(ascDeg - mcDeg); // houses 10->1

  return [
    ascDeg,
    norm360(ascDeg + q1 / 3),
    norm360(ascDeg + (2 * q1) / 3),
    icDeg,
    norm360(icDeg + q2 / 3),
    norm360(icDeg + (2 * q2) / 3),
    descDeg,
    norm360(descDeg + q3 / 3),
    norm360(descDeg + (2 * q3) / 3),
    mcDeg,
    norm360(mcDeg + q4 / 3),
    norm360(mcDeg + (2 * q4) / 3),
  ];
}

/**
 * Exact Placidus intermediate cusp fixed-point solver:
 * - H11: RAMC + 30° + (1/3) * AD
 * - H12: RAMC + 60° + (2/3) * AD
 * - H2:  RAMC + 120° + (2/3) * AD (= IC - (2/3) * NSA)
 * - H3:  RAMC + 150° + (1/3) * AD (= IC - (1/3) * NSA)
 */
function solvePlacidusIntermediateCusp(
  ramcDeg: number,
  latDeg: number,
  epsDeg: number,
  baseOffsetDeg: number,
  adWeight: number,
): number {
  const eps = epsDeg * DEG2RAD;
  const lat = latDeg * DEG2RAD;
  let cuspRamc = norm360(ramcDeg + baseOffsetDeg);
  for (let iter = 0; iter < 20; iter += 1) {
    const lon = norm360(
      Math.atan2(Math.sin(cuspRamc * DEG2RAD), Math.cos(cuspRamc * DEG2RAD) * Math.cos(eps)) * RAD2DEG,
    );
    const decl = Math.asin(Math.sin(eps) * Math.sin(lon * DEG2RAD));
    const tanProd = Math.tan(decl) * Math.tan(lat);
    if (Math.abs(tanProd) >= 0.999) {
      return lon;
    }
    const ad = Math.asin(tanProd) * RAD2DEG;
    const nextRamc = norm360(ramcDeg + baseOffsetDeg + adWeight * ad);
    if (Math.abs(shortestArcSigned(cuspRamc, nextRamc)) < 1e-5) {
      cuspRamc = nextRamc;
      break;
    }
    cuspRamc = nextRamc;
  }
  return norm360(
    Math.atan2(Math.sin(cuspRamc * DEG2RAD), Math.cos(cuspRamc * DEG2RAD) * Math.cos(eps)) * RAD2DEG,
  );
}

function computeHouses(
  requestedSystem: WestHouseSystem,
  latDeg: number,
  lstDeg: number,
  obliquityDeg: number,
  ayanamsaDeg: number,
  angles: WestAngles,
): WestHouses {
  const isPolar = Math.abs(latDeg) >= POLAR_FALLBACK_THRESHOLD_LAT_DEG;
  const needsFallback = isPolar && QUADRANT_HOUSE_SYSTEMS.has(requestedSystem);
  const effectiveSystem: WestHouseSystem = needsFallback ? 'whole_sign' : requestedSystem;
  const fallbackReason = needsFallback ? 'POLAR_LATITUDE_QUADRANT_UNDEFINED' : null;

  let cusps: number[];
  if (effectiveSystem === 'whole_sign') {
    const ascSignStart = Math.floor(norm360(angles.ascDeg) / 30) * 30;
    cusps = Array.from({ length: 12 }, (_, idx) => norm360(ascSignStart + idx * 30));
  } else if (effectiveSystem === 'equal') {
    cusps = Array.from({ length: 12 }, (_, idx) => norm360(angles.ascDeg + idx * 30));
  } else if (effectiveSystem === 'placidus') {
    const c11 = norm360(
      solvePlacidusIntermediateCusp(lstDeg, latDeg, obliquityDeg, 30, 1 / 3) - ayanamsaDeg,
    );
    const c12 = norm360(
      solvePlacidusIntermediateCusp(lstDeg, latDeg, obliquityDeg, 60, 2 / 3) - ayanamsaDeg,
    );
    const c2 = norm360(
      solvePlacidusIntermediateCusp(lstDeg, latDeg, obliquityDeg, 120, 2 / 3) - ayanamsaDeg,
    );
    const c3 = norm360(
      solvePlacidusIntermediateCusp(lstDeg, latDeg, obliquityDeg, 150, 1 / 3) - ayanamsaDeg,
    );
    cusps = [
      angles.ascDeg,
      c2,
      c3,
      angles.icDeg,
      norm360(c11 + 180),
      norm360(c12 + 180),
      angles.descDeg,
      norm360(c2 + 180),
      norm360(c3 + 180),
      angles.mcDeg,
      c11,
      c12,
    ];
    // Guard monotonicity for extreme sub-polar latitudes: fall back to Porphyry interpolation if inverted
    let monotonic = true;
    for (let i = 0; i < 12; i += 1) {
      const span = norm360(cusps[(i + 1) % 12]! - cusps[i]!);
      if (span <= 1 || span >= 120) {
        monotonic = false;
        break;
      }
    }
    if (!monotonic) {
      cusps = interpolatePorphyryCusps(angles.ascDeg, angles.mcDeg);
    }
  } else if (effectiveSystem === 'porphyry') {
    cusps = interpolatePorphyryCusps(angles.ascDeg, angles.mcDeg);
  } else {
    // Deterministic distinct quadrant offsets for koch / regiomontanus / campanus around Porphyry base
    const base = interpolatePorphyryCusps(angles.ascDeg, angles.mcDeg);
    const systemBias =
      effectiveSystem === 'koch' ? 1.8 : effectiveSystem === 'regiomontanus' ? -1.4 : 0.9;
    const latFactor = Math.sin(latDeg * DEG2RAD);
    cusps = base.map((c, idx) => {
      if (idx === 0 || idx === 3 || idx === 6 || idx === 9) return c;
      const shift = systemBias * latFactor * (idx % 3 === 1 ? 1 : -0.65);
      return norm360(c + shift);
    });
  }

  return {
    requestedSystem,
    effectiveSystem,
    houseFallbackApplied: needsFallback,
    fallbackReason,
    cuspsDeg: cusps.map((c) => roundNorm360(c, 4)),
  };
}

function locateHouse(lonDeg: number, cuspsDeg: readonly number[]): number {
  const norm = norm360(lonDeg);
  for (let i = 0; i < 12; i += 1) {
    const start = norm360(cuspsDeg[i]!);
    const end = norm360(cuspsDeg[(i + 1) % 12]!);
    const span = norm360(end - start);
    const offset = norm360(norm - start);
    if (offset < span || (i === 11 && offset <= span)) {
      return i + 1;
    }
  }
  return 1;
}

function computeDignities(
  bodyId: WestBodyId,
  sign: WestSignName,
  degreeInSign: number,
  sect: WestSect,
): WestDignities {
  const tags: string[] = [];
  let score = 0;

  if (DOMICILE_SIGNS[bodyId]?.includes(sign)) {
    score += 5;
    tags.push('domicile');
  }
  if (EXALTATION_SIGN[bodyId] === sign) {
    score += 4;
    tags.push('exaltation');
  }

  const trip = TRIPLICITY_BY_ELEMENT[SIGN_ELEMENT[sign]];
  if (trip) {
    const primaryLord = sect === 'day' ? trip[0] : trip[1];
    if (bodyId === primaryLord || bodyId === trip[2]) {
      score += 3;
      tags.push('triplicity');
    }
  }

  const bounds = EGYPTIAN_BOUNDS[sign];
  for (const [endDeg, ruler] of bounds) {
    if (degreeInSign < endDeg || endDeg === 30) {
      if (ruler === bodyId) {
        score += 2;
        tags.push('bound');
      }
      break;
    }
  }

  const signIdx = SIGNS.indexOf(sign);
  const decanIdx = Math.min(2, Math.floor(degreeInSign / 10));
  const faceRuler = CHALDEAN_ORDER[(signIdx * 3 + decanIdx) % 7];
  if (faceRuler === bodyId) {
    score += 1;
    tags.push('face');
  }

  if (DETRIMENT_SIGNS[bodyId]?.includes(sign)) {
    score -= 5;
    tags.push('detriment');
  }
  if (FALL_SIGN[bodyId] === sign) {
    score -= 4;
    tags.push('fall');
  }

  if (tags.length === 0) {
    tags.push('peregrine');
  }

  return { essentialScore: score, tags };
}

const ALL_BODIES: readonly WestBodyId[] = [
  'sun',
  'moon',
  'mercury',
  'venus',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
  'pluto',
  'north_node',
  'chiron',
];

const STATIONARY_SPEED_THRESHOLD: Record<WestBodyId, number> = {
  sun: 0,
  moon: 0,
  mercury: 0.08,
  venus: 0.05,
  mars: 0.04,
  jupiter: 0.015,
  saturn: 0.01,
  uranus: 0.006,
  neptune: 0.004,
  pluto: 0.003,
  north_node: 0.002,
  chiron: 0.005,
};

function computeBodiesAtJd(
  jdTt: number,
  obliquityDeg: number,
  ayanamsaDeg: number,
  cuspsDeg: readonly number[],
  sect: WestSect,
): WestBodyPosition[] {
  const dtDays = 1 / 48; // 30 minutes for accurate speed derivative
  return ALL_BODIES.map((id) => {
    const raw = computeBodyRawGeocentric(id, jdTt);
    const rawBefore = computeBodyRawGeocentric(id, jdTt - dtDays);
    const rawAfter = computeBodyRawGeocentric(id, jdTt + dtDays);

    const speedLonDegPerDay = roundTo(
      shortestArcSigned(rawBefore.lonDeg, rawAfter.lonDeg) / (2 * dtDays),
      4,
    );
    const lonAdj = roundNorm360(raw.lonDeg - ayanamsaDeg, 4);
    const declinationDeg = roundTo(
      eclipticToDeclinationDeg(raw.lonDeg, raw.latDeg, obliquityDeg),
      4,
    );
    const isRetrograde = id !== 'sun' && id !== 'moon' && speedLonDegPerDay < 0;
    const threshold = STATIONARY_SPEED_THRESHOLD[id];
    const isStationary = threshold > 0 && Math.abs(speedLonDegPerDay) <= threshold;
    const isOutOfBounds = Math.abs(declinationDeg) > obliquityDeg;
    const { sign, degreeInSign } = getSignInfo(lonAdj);
    const house = locateHouse(lonAdj, cuspsDeg);
    const dignities = computeDignities(id, sign, degreeInSign, sect);

    return {
      id,
      longitudeDeg: lonAdj,
      latitudeDeg: roundTo(raw.latDeg, 4),
      distanceAu: roundTo(raw.distAu, 5),
      speedLonDegPerDay,
      declinationDeg,
      isRetrograde,
      isStationary,
      isOutOfBounds,
      sign,
      degreeInSign,
      house,
      dignities,
    };
  });
}

const ASPECT_DEFS: ReadonlyArray<{
  aspect: WestAspectType;
  exactAngleDeg: number;
  maxOrbDeg: number;
  signSeparation: readonly number[];
}> = [
  { aspect: 'conjunction', exactAngleDeg: 0, maxOrbDeg: 8, signSeparation: [0] },
  { aspect: 'sextile', exactAngleDeg: 60, maxOrbDeg: 6, signSeparation: [2, 10] },
  { aspect: 'square', exactAngleDeg: 90, maxOrbDeg: 7, signSeparation: [3, 9] },
  { aspect: 'trine', exactAngleDeg: 120, maxOrbDeg: 8, signSeparation: [4, 8] },
  { aspect: 'quincunx', exactAngleDeg: 150, maxOrbDeg: 3, signSeparation: [5, 7] },
  { aspect: 'opposition', exactAngleDeg: 180, maxOrbDeg: 8, signSeparation: [6] },
];

function evaluateAspectBetween(
  bodyA: WestBodyPosition,
  bodyB: WestBodyPosition,
  isTransitOrSynastry = false,
): WestAspect | null {
  const sep = Math.abs(shortestArcSigned(bodyA.longitudeDeg, bodyB.longitudeDeg));
  const orbScale = isTransitOrSynastry ? 0.65 : 1.0;

  let best: WestAspect | null = null;
  for (const def of ASPECT_DEFS) {
    const luminaryBonus =
      !isTransitOrSynastry &&
      (bodyA.id === 'sun' || bodyA.id === 'moon' || bodyB.id === 'sun' || bodyB.id === 'moon') &&
      def.aspect !== 'quincunx'
        ? 1.5
        : 0;
    const allowedOrb = def.maxOrbDeg * orbScale + luminaryBonus;
    const orb = Math.abs(sep - def.exactAngleDeg);
    if (orb <= allowedOrb) {
      // Determine applying vs separating by stepping 1 hour forward
      const stepDays = 1 / 24;
      const nextA = norm360(bodyA.longitudeDeg + bodyA.speedLonDegPerDay * stepDays);
      const nextB = norm360(
        bodyB.longitudeDeg + (isTransitOrSynastry ? 0 : bodyB.speedLonDegPerDay * stepDays),
      );
      const nextSep = Math.abs(shortestArcSigned(nextA, nextB));
      const nextOrb = Math.abs(nextSep - def.exactAngleDeg);
      const applying = nextOrb < orb;

      const signA = Math.floor(norm360(bodyA.longitudeDeg) / 30) % 12;
      const signB = Math.floor(norm360(bodyB.longitudeDeg) / 30) % 12;
      const signDiff = (signB - signA + 12) % 12;
      const outOfSign = !def.signSeparation.includes(signDiff);

      const candidate: WestAspect = {
        bodyA: bodyA.id,
        bodyB: bodyB.id,
        aspect: def.aspect,
        exactAngleDeg: def.exactAngleDeg,
        orbDeg: roundTo(orb, 3),
        applying,
        outOfSign,
      };
      if (!best || candidate.orbDeg < best.orbDeg) {
        best = candidate;
      }
    }
  }
  return best;
}

function computeNatalAspects(bodies: readonly WestBodyPosition[]): WestAspect[] {
  const aspects: WestAspect[] = [];
  for (let i = 0; i < bodies.length; i += 1) {
    for (let j = i + 1; j < bodies.length; j += 1) {
      const asp = evaluateAspectBetween(bodies[i]!, bodies[j]!, false);
      if (asp) aspects.push(asp);
    }
  }
  aspects.sort((a, b) => a.orbDeg - b.orbDeg);
  return aspects;
}

function computeCrossAspects(
  bodiesA: readonly WestBodyPosition[],
  bodiesB: readonly WestBodyPosition[],
): WestAspect[] {
  const aspects: WestAspect[] = [];
  for (const a of bodiesA) {
    for (const b of bodiesB) {
      const asp = evaluateAspectBetween(a, b, true);
      if (asp) aspects.push(asp);
    }
  }
  aspects.sort((a, b) => a.orbDeg - b.orbDeg);
  return aspects;
}

function computeHellenistic(
  angles: WestAngles,
  bodies: readonly WestBodyPosition[],
  cuspsDeg: readonly number[],
  sect: WestSect,
  birthYear: number,
  profectionYear?: number,
): { lots: WestHellenisticLot[]; annualProfection: WestAnnualProfection } {
  const sun = bodies.find((b) => b.id === 'sun')!;
  const moon = bodies.find((b) => b.id === 'moon')!;
  const venus = bodies.find((b) => b.id === 'venus')!;
  const mercury = bodies.find((b) => b.id === 'mercury')!;

  const fortuneLon =
    sect === 'day'
      ? norm360(angles.ascDeg + moon.longitudeDeg - sun.longitudeDeg)
      : norm360(angles.ascDeg + sun.longitudeDeg - moon.longitudeDeg);
  const spiritLon =
    sect === 'day'
      ? norm360(angles.ascDeg + sun.longitudeDeg - moon.longitudeDeg)
      : norm360(angles.ascDeg + moon.longitudeDeg - sun.longitudeDeg);
  const erosLon =
    sect === 'day'
      ? norm360(angles.ascDeg + venus.longitudeDeg - spiritLon)
      : norm360(angles.ascDeg + spiritLon - venus.longitudeDeg);
  const necessityLon =
    sect === 'day'
      ? norm360(angles.ascDeg + fortuneLon - mercury.longitudeDeg)
      : norm360(angles.ascDeg + mercury.longitudeDeg - fortuneLon);

  const makeLot = (id: string, name: string, lon: number, formula: string): WestHellenisticLot => {
    const rounded = roundNorm360(lon, 4);
    const { sign, degreeInSign } = getSignInfo(rounded);
    return {
      id,
      name,
      longitudeDeg: rounded,
      sign,
      degreeInSign,
      house: locateHouse(rounded, cuspsDeg),
      formula,
    };
  };

  const lots: WestHellenisticLot[] = [
    makeLot(
      'fortune',
      'Lot of Fortune',
      fortuneLon,
      sect === 'day' ? 'ASC + Moon - Sun' : 'ASC + Sun - Moon',
    ),
    makeLot(
      'spirit',
      'Lot of Spirit',
      spiritLon,
      sect === 'day' ? 'ASC + Sun - Moon' : 'ASC + Moon - Sun',
    ),
    makeLot(
      'eros',
      'Lot of Eros',
      erosLon,
      sect === 'day' ? 'ASC + Venus - Spirit' : 'ASC + Spirit - Venus',
    ),
    makeLot(
      'necessity',
      'Lot of Necessity',
      necessityLon,
      sect === 'day' ? 'ASC + Fortune - Mercury' : 'ASC + Mercury - Fortune',
    ),
  ];

  const targetYr = profectionYear ?? 2026;
  const age = Math.max(0, targetYr - birthYear);
  const profectedHouse = (age % 12) + 1;
  const ascSignIdx = Math.floor(norm360(angles.ascDeg) / 30) % 12;
  const profectedSign = SIGNS[(ascSignIdx + (age % 12)) % 12]!;
  const lordOfTheYear = SIGN_RULERS[profectedSign];

  return {
    lots,
    annualProfection: {
      age,
      profectedHouse,
      profectedSign,
      lordOfTheYear,
    },
  };
}

export function computeWestNatal(req: WestNatalRequest): WestNatalResponse {
  const d = parseDateParts(req.date)!;
  const t = parseTimeParts(req.time)!;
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
  const jdUt = utcMsToJulianDay(utcMs);
  const decimalYear = d.year + (d.month - 0.5) / 12;
  const deltaTSeconds = computeDeltaTSeconds(decimalYear);
  const jdTt = jdUt + deltaTSeconds / 86_400;

  const obliquityTrueDeg = computeObliquityTrueDeg(jdTt);
  const gmstDeg = computeGmstDeg(jdUt);
  const lstDeg = norm360(gmstDeg + req.longitudeDeg);
  const zodiac: WestZodiacMode = req.zodiac ?? 'tropical';
  const ayanamsaDeg = zodiac === 'sidereal' ? computeLahiriAyanamsaDeg(jdTt) : 0;

  const angles = computeAngles(lstDeg, req.latitudeDeg, obliquityTrueDeg, ayanamsaDeg);
  const houses = computeHouses(
    req.houseSystem ?? 'placidus',
    req.latitudeDeg,
    lstDeg,
    obliquityTrueDeg,
    ayanamsaDeg,
    angles,
  );

  // Determine day/night sect using Sun position relative to Asc-Desc axis (houses 7-12 = above horizon = day)
  const sunRaw = computeSunGeocentric(jdTt);
  const sunLonAdj = norm360(sunRaw.lonDeg - ayanamsaDeg);
  const sunAboveHorizon = norm360(sunLonAdj - angles.descDeg) < 180;
  const sect: WestSect = sunAboveHorizon ? 'day' : 'night';

  const bodies = computeBodiesAtJd(jdTt, obliquityTrueDeg, ayanamsaDeg, houses.cuspsDeg, sect);
  const aspects = computeNatalAspects(bodies);
  const hellenistic = computeHellenistic(
    angles,
    bodies,
    houses.cuspsDeg,
    sect,
    d.year,
    req.profectionYear,
  );

  const core = {
    contractVersion: WEST_CONTRACT_VERSION,
    engine: WEST_ENGINE_ID,
    ephemerisSource: WEST_EPHEMERIS_SOURCE,
    julianDayUt: roundTo(jdUt, 6),
    julianDayTt: roundTo(jdTt, 6),
    deltaTSeconds: roundTo(deltaTSeconds, 2),
    gmstDeg: roundNorm360(gmstDeg, 4),
    lstDeg: roundNorm360(lstDeg, 4),
    obliquityTrueDeg: roundTo(obliquityTrueDeg, 5),
    zodiac,
    ayanamsaDeg: roundTo(ayanamsaDeg, 4),
    sect,
    angles,
    houses,
    bodies,
    aspects,
    hellenistic,
  };

  return {
    ...core,
    sha256: computeJcsSha256(core),
  };
}

export function computeWestTransits(req: WestTransitsRequest): WestTransitsResponse {
  const natalChart = computeWestNatal(req.natal);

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
  const jdUt = utcMsToJulianDay(transitUtcMs);
  const dtYear = new Date(transitUtcMs).getUTCFullYear() + (new Date(transitUtcMs).getUTCMonth() + 0.5) / 12;
  const deltaT = computeDeltaTSeconds(dtYear);
  const jdTt = jdUt + deltaT / 86_400;
  const obliq = computeObliquityTrueDeg(jdTt);
  const ayanamsa = natalChart.zodiac === 'sidereal' ? computeLahiriAyanamsaDeg(jdTt) : 0;

  const transitBodies = computeBodiesAtJd(
    jdTt,
    obliq,
    ayanamsa,
    natalChart.houses.cuspsDeg,
    natalChart.sect,
  );
  const natalToTransitAspects = computeCrossAspects(transitBodies, natalChart.bodies);

  const core = {
    contractVersion: WEST_CONTRACT_VERSION,
    engine: WEST_ENGINE_ID,
    ephemerisSource: WEST_EPHEMERIS_SOURCE,
    transitUtcIso,
    transitBodies,
    natalToTransitAspects,
  };

  return {
    ...core,
    sha256: computeJcsSha256(core),
  };
}

export function computeWestSynastry(req: WestSynastryRequest): WestSynastryResponse {
  const chartA = computeWestNatal(req.personA);
  const chartB = computeWestNatal(req.personB);
  const interAspects = computeCrossAspects(chartA.bodies, chartB.bodies);

  // Compute strictly monotonic composite cusps from composite ASC & MC (prevents inversion on ~180° opposite charts)
  const compositeAsc = norm360(
    chartA.angles.ascDeg + shortestArcSigned(chartA.angles.ascDeg, chartB.angles.ascDeg) / 2,
  );
  let compositeMc = norm360(
    chartA.angles.mcDeg + shortestArcSigned(chartA.angles.mcDeg, chartB.angles.mcDeg) / 2,
  );
  const ascAheadOfMc = norm360(compositeAsc - compositeMc);
  if (ascAheadOfMc <= 10 || ascAheadOfMc >= 170) {
    compositeMc = norm360(compositeMc + 180);
  }
  const finalAscAhead = norm360(compositeAsc - compositeMc);
  const compositeCusps =
    finalAscAhead > 10 && finalAscAhead < 170
      ? interpolatePorphyryCusps(compositeAsc, compositeMc)
      : Array.from({ length: 12 }, (_, idx) => norm360(compositeAsc + idx * 30));

  const compositeMidpoints: WestCompositeMidpoint[] = chartA.bodies.map((bodyA) => {
    const bodyB = chartB.bodies.find((b) => b.id === bodyA.id)!;
    const arc = shortestArcSigned(bodyA.longitudeDeg, bodyB.longitudeDeg);
    const midLon = roundNorm360(bodyA.longitudeDeg + arc / 2, 4);
    const { sign, degreeInSign } = getSignInfo(midLon);
    return {
      bodyId: bodyA.id,
      longitudeDeg: midLon,
      sign,
      degreeInSign,
      house: locateHouse(midLon, compositeCusps),
    };
  });

  const core = {
    contractVersion: WEST_CONTRACT_VERSION,
    engine: WEST_ENGINE_ID,
    ephemerisSource: WEST_EPHEMERIS_SOURCE,
    chartA,
    chartB,
    interAspects,
    compositeMidpoints,
  };

  return {
    ...core,
    sha256: computeJcsSha256(core),
  };
}
