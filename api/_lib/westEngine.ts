import * as fs from 'node:fs';
import { createRequire } from 'node:module';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { canonicalJson, sha256Canonical } from 'sovana-geo-time';
import { vanmenhWasm } from './wasmDispatch.js';

export const WEST_CONTRACT_VERSION = 'west-v1' as const;
export const WEST_ENGINE_ID = 'sovana-west/0.7.0' as const;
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
  date: string;
  time: string;
  tzOffsetMinutes?: number;
  timezone?: string;
  latitudeDeg: number;
  longitudeDeg: number;
  houseSystem?: WestHouseSystem;
  zodiac?: WestZodiacMode;
  profectionYear?: number;
  profectionDate?: string;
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
  cachedWasmMod = require(resolveSharedWasmJsPath(here)) as SovanaWasmModule;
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
  cachedWestEngine = new mod.SovanaWestWasmEngine(fs.readFileSync(ephPath));
  return cachedWestEngine;
}

export function canonicalizeJcs(value: unknown): string {
  return canonicalJson(value);
}

export function computeJcsSha256(payloadWithoutHash: Record<string, unknown>): string {
  return sha256Canonical(payloadWithoutHash);
}

function parseStrictGregorianDate(value: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1800 || year > 2200 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

/**
 * Computes completed whole-year age for Annual Profections, accounting for
 * whether the native's birthday has already occurred in the reference year.
 */
export function computeCompletedProfectionAge(
  birthDate: string,
  opts: {
    profectionDate?: string | undefined;
    profectionYear?: number | undefined;
    nowDate?: Date | undefined;
  } = {},
): number {
  const birth = parseStrictGregorianDate(birthDate);
  if (!birth) return 0;

  if (opts.profectionDate !== undefined) {
    const ref = parseStrictGregorianDate(opts.profectionDate);
    if (!ref) {
      throw new Error('profectionDate must be a valid YYYY-MM-DD date.');
    }
    const hadBirthday = ref.month > birth.month || (ref.month === birth.month && ref.day >= birth.day);
    return Math.max(0, ref.year - birth.year - (hadBirthday ? 0 : 1));
  }

  const now = opts.nowDate ?? new Date();
  if (opts.profectionYear !== undefined) {
    if (opts.profectionYear === now.getUTCFullYear()) {
      const nM = now.getUTCMonth() + 1;
      const nD = now.getUTCDate();
      const hadBirthday = nM > birth.month || (nM === birth.month && nD >= birth.day);
      return Math.max(0, opts.profectionYear - birth.year - (hadBirthday ? 0 : 1));
    }
    return Math.max(0, opts.profectionYear - birth.year);
  }

  const nY = now.getUTCFullYear();
  const nM = now.getUTCMonth() + 1;
  const nD = now.getUTCDate();
  const hadBirthday = nM > birth.month || (nM === birth.month && nD >= birth.day);
  return Math.max(0, nY - birth.year - (hadBirthday ? 0 : 1));
}

export function validateWestNatalRequest(
  raw: unknown,
  label = 'natal',
): { ok: true; data: WestNatalRequest } | { ok: false; message: string } {
  const result = vanmenhWasm<
    { ok: true; data: WestNatalRequest } | { ok: false; message: string }
  >('west.validateNatal', { raw: raw ?? null, label });
  if (!result.ok) return result;

  if (raw !== null && typeof raw === 'object' && !Array.isArray(raw)) {
    const rawProfDate = (raw as Record<string, unknown>).profectionDate;
    if (rawProfDate !== undefined && rawProfDate !== null) {
      if (typeof rawProfDate !== 'string' || !parseStrictGregorianDate(rawProfDate)) {
        return { ok: false, message: 'profectionDate must be a valid YYYY-MM-DD date.' };
      }
      return {
        ok: true,
        data: { ...result.data, profectionDate: rawProfDate.trim() },
      };
    }
  }
  return result;
}

function toRustBirthAndOptions(req: WestNatalRequest): {
  birth: Record<string, unknown>;
  options: Record<string, unknown>;
} {
  const out = vanmenhWasm<{
    birth: Record<string, unknown>;
    options: Record<string, unknown>;
  }>('west.toRustBirthAndOptions', req);
  // WASM castWesternNatal rejects profectionTargetAge > 130 (matching west.toRustBirthAndOptions cap).
  const completedAge = computeCompletedProfectionAge(req.date, {
    ...(req.profectionDate !== undefined ? { profectionDate: req.profectionDate } : {}),
    ...(req.profectionYear !== undefined ? { profectionYear: req.profectionYear } : {}),
  });
  (out.options as Record<string, unknown>).profectionTargetAge = Math.min(130, completedAge);
  return out;
}

export function computeWestNatal(req: WestNatalRequest): WestNatalResponse {
  return JSON.parse(
    getWestWasmEngine().castWesternNatal(JSON.stringify(toRustBirthAndOptions(req))),
  ) as WestNatalResponse;
}

export function computeWestTransits(req: WestTransitsRequest): WestTransitsResponse {
  const natalPayload = toRustBirthAndOptions(req.natal);
  let transitUtcMs: number;
  if (req.transitUtcIso) {
    const parsed = Date.parse(req.transitUtcIso);
    if (!Number.isFinite(parsed)) {
      throw new Error('transitUtcIso must be a valid ISO-8601 UTC timestamp.');
    }
    const transitYear = new Date(parsed).getUTCFullYear();
    if (transitYear < 1900 || transitYear > 2100) {
      throw new Error('transitUtcIso must be within years 1900–2100.');
    }
    transitUtcMs = parsed;
  } else if (req.transitDate) {
    const check = validateWestNatalRequest(
      { date: req.transitDate, time: req.transitTime ?? '12:00', latitudeDeg: 0, longitudeDeg: 0 },
      'transit',
    );
    if (!check.ok) throw new Error(check.message);
    const [y, m, d] = req.transitDate.trim().split('-').map(Number);
    if (y! < 1900 || y! > 2100) {
      throw new Error('transitDate must be within years 1900–2100.');
    }
    const tParts = (req.transitTime ?? '12:00').trim().split(':').map(Number);
    transitUtcMs = Date.UTC(y!, m! - 1, d!, tParts[0]!, tParts[1]!, tParts[2] ?? 0);
  } else if (req.transitTime) {
    const now = new Date();
    const todayIso = now.toISOString().slice(0, 10);
    const check = validateWestNatalRequest(
      { date: todayIso, time: req.transitTime, latitudeDeg: 0, longitudeDeg: 0 },
      'transit',
    );
    if (!check.ok) throw new Error('transitTime must be HH:MM or HH:MM:SS.');
    const tParts = req.transitTime.trim().split(':').map(Number);
    transitUtcMs = Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
      tParts[0]!,
      tParts[1]!,
      tParts[2] ?? 0,
    );
  } else {
    const now = new Date();
    transitUtcMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 12, 0, 0);
  }
  return JSON.parse(
    getWestWasmEngine().computeTransits(
      JSON.stringify({
        natal: natalPayload.birth,
        transitUtcIso: new Date(transitUtcMs).toISOString(),
        options: natalPayload.options,
      }),
    ),
  ) as WestTransitsResponse;
}

export function computeWestSynastry(req: WestSynastryRequest): WestSynastryResponse {
  const payloadA = toRustBirthAndOptions(req.personA);
  const payloadB = toRustBirthAndOptions(req.personB);
  return JSON.parse(
    getWestWasmEngine().computeSynastry(
      JSON.stringify({
        personA: payloadA.birth,
        personB: payloadB.birth,
        options: payloadA.options,
      }),
    ),
  ) as WestSynastryResponse;
}

export const VALID_JYOTISH_AYANAMSA = new Set<JyotishAyanamsa>([
  'sidereal_lahiri',
  'sidereal_raman',
  'sidereal_krishnamurti',
  'sidereal_fagan_bradley',
  'sidereal_true_citra',
]);

export function computeWestVedic(req: WestVedicRequest): JyotishChartResponse {
  const payload = toRustBirthAndOptions({ ...req, zodiac: 'sidereal', houseSystem: 'whole_sign' });
  if (req.ayanamsa !== undefined) {
    if (typeof req.ayanamsa !== 'string' || !VALID_JYOTISH_AYANAMSA.has(req.ayanamsa)) {
      throw new Error(
        'ayanamsa must be one of: sidereal_lahiri, sidereal_raman, sidereal_krishnamurti, sidereal_fagan_bradley, sidereal_true_citra.',
      );
    }
  }
  const ayanamsa: JyotishAyanamsa = req.ayanamsa ?? 'sidereal_lahiri';
  const birthUtcIso = typeof payload.birth.utcIso === 'string' ? payload.birth.utcIso : undefined;
  const birthMs = birthUtcIso ? Date.parse(birthUtcIso) : NaN;

  let requestedMs: number;
  if (req.targetUtcIso !== undefined) {
    const parsed = Date.parse(req.targetUtcIso);
    if (!Number.isFinite(parsed)) {
      throw new Error('targetUtcIso must be a valid ISO-8601 UTC timestamp.');
    }
    const targetYear = new Date(parsed).getUTCFullYear();
    if (targetYear < 1900 || targetYear > 2100) {
      throw new Error('targetUtcIso must be within years 1900–2100.');
    }
    requestedMs = parsed;
  } else {
    requestedMs = Date.now();
  }

  let targetUtcIso: string | undefined;
  if (Number.isFinite(birthMs) && requestedMs < birthMs) {
    targetUtcIso = new Date(birthMs).toISOString();
  } else if (req.targetUtcIso !== undefined) {
    targetUtcIso = new Date(requestedMs).toISOString();
  }

  return JSON.parse(
    getWestWasmEngine().compileJyotishChart(
      JSON.stringify({
        birth: payload.birth,
        ayanamsa,
        ...(targetUtcIso ? { targetUtcIso } : {}),
      }),
    ),
  ) as JyotishChartResponse;
}

export function callWestWasmCastNatal(args: Record<string, unknown>): Record<string, unknown> {
  return JSON.parse(getWestWasmEngine().castWesternNatal(JSON.stringify(args))) as Record<string, unknown>;
}

export function callWestWasmComputeTransits(args: Record<string, unknown>): Record<string, unknown> {
  return JSON.parse(getWestWasmEngine().computeTransits(JSON.stringify(args))) as Record<string, unknown>;
}

export function callWestWasmComputeSynastry(args: Record<string, unknown>): Record<string, unknown> {
  return JSON.parse(getWestWasmEngine().computeSynastry(JSON.stringify(args))) as Record<string, unknown>;
}

export function callWestWasmComputeProfections(args: Record<string, unknown>): Record<string, unknown> {
  return JSON.parse(getWestWasmEngine().computeProfections(JSON.stringify(args))) as Record<string, unknown>;
}

export function callQimenWasmFromTemporal(temporal: unknown): Record<string, unknown> {
  return JSON.parse(
    getSharedWasmModule().castQimenChartFromTemporal(JSON.stringify(temporal)),
  ) as Record<string, unknown>;
}
