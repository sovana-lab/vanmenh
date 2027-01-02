import {
  callWestWasmCastNatal,
  callWestWasmComputeProfections,
  callWestWasmComputeSynastry,
  callWestWasmComputeTransits,
  computeWestVedic,
} from '../../westEngine.js';
import {
  isValidIsoCalendarAndClock,
  mergeNestedBirthInput,
  parseCivilYmdDate,
  parseClockTimeHms,
  toWestNatalInput,
} from '../birthInputNormalizer.js';
import { ensureGeoTimeReady } from '../lazyLoaders.js';
import {
  asInt,
  hasControlChar,
  hasTemporalInputKeys,
  isPlainRecord,
  okResult,
  sanitizeRpcEcho,
  toolError,
  type McpToolCallOutcome,
} from './shared.js';

const VALID_WEST_HOUSE_SYSTEMS = new Set([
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

const VALID_WEST_ZODIACS = new Set(['tropical', 'sidereal']);

const WEST_AYANAMSA_WASM_MAP: Readonly<Record<string, string>> = {
  sidereal_lahiri: 'lahiri',
  sidereal_raman: 'raman',
  sidereal_krishnamurti: 'krishnamurti',
  sidereal_fagan_bradley: 'fagan_bradley',
  sidereal_true_citra: 'true_citra',
};

const VALID_WEST_POLAR_FALLBACKS = new Set(['porphyry', 'whole_sign', 'equal']);

const WEST_OPTIONS_KEYS = [
  'zodiac',
  'ayanamsa',
  'houseSystem',
  'polarFallback',
  'includeAsteroids',
  'includeMinorAspects',
  'includeHellenistic',
  'profectionTargetAge',
] as const;

const WEST_SIGNS = [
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
] as const;

function westSignFromDeg(deg: unknown): string | null {
  if (typeof deg !== 'number' || !Number.isFinite(deg)) return null;
  const norm = ((deg % 360) + 360) % 360;
  return WEST_SIGNS[Math.floor(norm / 30) % 12] ?? null;
}

function summarizeWestChartForSynastry(chart: unknown, utcIso: unknown): Record<string, unknown> {
  const c = isPlainRecord(chart) ? chart : {};
  const bodies = Array.isArray(c.bodies)
    ? (c.bodies as Array<{ id?: unknown; sign?: unknown }>)
    : [];
  const sun = bodies.find((b) => b?.id === 'sun');
  const moon = bodies.find((b) => b?.id === 'moon');
  const angles = isPlainRecord(c.angles) ? c.angles : {};
  return {
    utcIso: typeof utcIso === 'string' ? utcIso : null,
    sunSign: typeof sun?.sign === 'string' ? sun.sign : null,
    moonSign: typeof moon?.sign === 'string' ? moon.sign : null,
    ascendantSign: westSignFromDeg(angles.ascDeg),
    bodyCount: bodies.length,
  };
}

function sortAndFilterWestAspects(
  rawAspects: unknown,
  maxOrbDeg: number,
  limit: number,
): { total: number; kept: unknown[] } {
  const list = Array.isArray(rawAspects) ? rawAspects : [];
  const sorted = [...list].sort((a, b) => {
    const oa = isPlainRecord(a) && typeof a.orbDeg === 'number' ? a.orbDeg : Number.POSITIVE_INFINITY;
    const ob = isPlainRecord(b) && typeof b.orbDeg === 'number' ? b.orbDeg : Number.POSITIVE_INFINITY;
    return oa - ob;
  });
  const tight = sorted.filter(
    (a) => isPlainRecord(a) && typeof a.orbDeg === 'number' && a.orbDeg <= maxOrbDeg,
  );
  const kept = (tight.length > 0 ? tight : sorted).slice(0, limit);
  return { total: list.length, kept };
}

function compactSynastryResult(
  raw: Record<string, unknown>,
  personAUtcIso: unknown,
  personBUtcIso: unknown,
): Record<string, unknown> {
  const { total: totalInterAspectsCount, kept: interAspects } = sortAndFilterWestAspects(
    raw.interAspects,
    4.0,
    30,
  );
  const compositeMidpoints = Array.isArray(raw.compositeMidpoints)
    ? raw.compositeMidpoints.slice(0, 15)
    : [];
  return {
    contractVersion: raw.contractVersion,
    engine: raw.engine,
    ephemerisSource: raw.ephemerisSource,
    compact: true,
    personASummary: summarizeWestChartForSynastry(raw.chartA, personAUtcIso),
    personBSummary: summarizeWestChartForSynastry(raw.chartB, personBUtcIso),
    totalInterAspectsCount,
    interAspects,
    compositeMidpoints,
    sha256: raw.sha256,
  };
}

function compactTransitsResult(raw: Record<string, unknown>): Record<string, unknown> {
  const rawBodies = Array.isArray(raw.transitBodies) ? raw.transitBodies : [];
  const transitBodies = rawBodies.map((b) => {
    const r = isPlainRecord(b) ? b : {};
    return {
      id: r.id,
      sign: r.sign,
      degreeInSign:
        typeof r.degreeInSign === 'number' ? Math.round(r.degreeInSign * 100) / 100 : r.degreeInSign,
      house: r.house,
      isRetrograde: Boolean(r.isRetrograde),
    };
  });
  const { total: totalAspectsCount, kept: natalToTransitAspects } = sortAndFilterWestAspects(
    raw.natalToTransitAspects,
    3.5,
    35,
  );
  return {
    contractVersion: raw.contractVersion,
    engine: raw.engine,
    ephemerisSource: raw.ephemerisSource,
    compact: true,
    transitUtcIso: raw.transitUtcIso,
    transitBodies,
    totalAspectsCount,
    natalToTransitAspects,
    sha256: raw.sha256,
  };
}

function normalizeWestBirthWithCivilDate(raw: Record<string, unknown>): {
  birth: Record<string, unknown>;
  civilYmd: { year: number; month: number; day: number };
} {
  const nested = isPlainRecord(raw.birth)
    ? raw.birth
    : isPlainRecord(raw.natal)
      ? raw.natal
      : null;

  let elevationMeters: number | undefined;
  const rawElev = nested?.elevationMeters !== undefined ? nested.elevationMeters : raw.elevationMeters;
  if (rawElev !== undefined && rawElev !== null) {
    if (typeof rawElev !== 'number' || !Number.isFinite(rawElev)) {
      throw new Error("Field 'elevationMeters' must be a finite number.");
    }
    elevationMeters = rawElev;
  }

  let timezoneId: string | undefined;
  const rawTzId = nested?.timezoneId !== undefined ? nested.timezoneId : raw.timezoneId;
  if (rawTzId !== undefined && rawTzId !== null && rawTzId !== '') {
    if (typeof rawTzId !== 'string' || hasControlChar(rawTzId) || rawTzId.trim().length > 64) {
      throw new Error("Field 'timezoneId' must be a clean string (<= 64 chars).");
    }
    const tzTrimmed = rawTzId.trim();
    try {
      Intl.DateTimeFormat(undefined, { timeZone: tzTrimmed });
    } catch {
      throw new Error(`Invalid 'timezoneId': '${sanitizeRpcEcho(tzTrimmed, 64)}'. Must be a valid IANA time zone (e.g. 'Asia/Ho_Chi_Minh', 'UTC').`);
    }
    timezoneId = tzTrimmed;
  }

  const parsed = toWestNatalInput(raw);
  if (!parsed.ok) {
    throw new Error(parsed.message);
  }

  const [y, m, d] = parsed.value.date.split('-').map(Number);

  const birth: Record<string, unknown> = {
    utcIso: parsed.value.utcIso,
    latitudeDeg: parsed.value.latitudeDeg,
    longitudeDeg: parsed.value.longitudeDeg,
  };
  if (parsed.value.name) birth.name = parsed.value.name;
  if (elevationMeters !== undefined) birth.elevationMeters = elevationMeters;
  if (timezoneId !== undefined) birth.timezoneId = timezoneId;

  return {
    birth,
    civilYmd: { year: y!, month: m!, day: d! },
  };
}

function normalizeWestBirthObject(raw: Record<string, unknown>): Record<string, unknown> {
  return normalizeWestBirthWithCivilDate(raw).birth;
}

function extractWestOptions(args: Record<string, unknown>): Record<string, unknown> | undefined {
  let rawOpts: Record<string, unknown> = {};
  if (args.options !== undefined && args.options !== null) {
    if (!isPlainRecord(args.options)) {
      throw new Error("Field 'options' must be a JSON object.");
    }
    const allowedOptKeys = new Set<string>(WEST_OPTIONS_KEYS);
    for (const k of Object.keys(args.options)) {
      if (!allowedOptKeys.has(k)) {
        throw new Error(`Unknown parameter 'options.${sanitizeRpcEcho(k, 64)}'.`);
      }
    }
    rawOpts = args.options;
  }

  const out: Record<string, unknown> = {};
  for (const key of WEST_OPTIONS_KEYS) {
    const val = rawOpts[key] !== undefined && rawOpts[key] !== null ? rawOpts[key] : args[key];
    if (val === undefined || val === null) continue;
    if (key === 'zodiac') {
      if (typeof val !== 'string' || !VALID_WEST_ZODIACS.has(val)) {
        throw new Error("Field 'zodiac' must be 'tropical' or 'sidereal'.");
      }
      out.zodiac = val;
    } else if (key === 'houseSystem') {
      if (typeof val !== 'string' || !VALID_WEST_HOUSE_SYSTEMS.has(val)) {
        throw new Error("Invalid 'houseSystem'.");
      }
      out.houseSystem = val;
    } else if (key === 'ayanamsa') {
      const mappedAyanamsa = typeof val === 'string' ? WEST_AYANAMSA_WASM_MAP[val.trim()] : undefined;
      if (!mappedAyanamsa) {
        throw new Error(
          "Invalid 'ayanamsa'. Allowed: 'sidereal_lahiri', 'sidereal_raman', 'sidereal_krishnamurti', 'sidereal_fagan_bradley', 'sidereal_true_citra'.",
        );
      }
      out.ayanamsa = mappedAyanamsa;
    } else if (key === 'polarFallback') {
      if (typeof val !== 'string' || hasControlChar(val) || !VALID_WEST_POLAR_FALLBACKS.has(val.trim())) {
        throw new Error("Invalid 'polarFallback'. Allowed: 'porphyry', 'whole_sign', 'equal'.");
      }
      out[key] = val.trim();
    } else if (key === 'includeAsteroids' || key === 'includeMinorAspects' || key === 'includeHellenistic') {
      if (typeof val !== 'boolean') {
        throw new Error(`Field '${key}' must be a boolean.`);
      }
      out[key] = val;
    } else if (key === 'profectionTargetAge') {
      out.profectionTargetAge = asInt(val, 'profectionTargetAge', 0, 130);
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function resolveTransitUtcIso(args: Record<string, unknown>): string {
  if (args.transitUtcIso !== undefined && args.transitUtcIso !== null && args.transitUtcIso !== '') {
    if (typeof args.transitUtcIso !== 'string' || hasControlChar(args.transitUtcIso)) {
      throw new Error("Field 'transitUtcIso' must be a valid ISO-8601 UTC timestamp.");
    }
    const trimmed = args.transitUtcIso.trim();
    if (!isValidIsoCalendarAndClock(trimmed) || !Number.isFinite(Date.parse(trimmed))) {
      throw new Error(
        "Field 'transitUtcIso' must be a valid ISO-8601 timestamp with calendar date, clock, and explicit UTC offset (e.g. '2026-12-08T12:00:00Z').",
      );
    }
    return new Date(Date.parse(trimmed)).toISOString();
  }

  if (args.transitDate !== undefined && args.transitDate !== null && args.transitDate !== '') {
    const parsedDate = parseCivilYmdDate(args.transitDate, 'transitDate');
    if (!parsedDate.ok) throw new Error(parsedDate.message);

    let hour = 12;
    let minute = 0;
    let second = 0;
    if (args.transitTime !== undefined && args.transitTime !== null && args.transitTime !== '') {
      const parsedTime = parseClockTimeHms(args.transitTime, 'transitTime');
      if (!parsedTime.ok) throw new Error(parsedTime.message);
      hour = parsedTime.hour;
      minute = parsedTime.minute;
      second = parsedTime.second;
    }

    let offsetMin = 0;
    if (args.transitTzOffsetMinutes !== undefined && args.transitTzOffsetMinutes !== null) {
      if (
        typeof args.transitTzOffsetMinutes !== 'number' ||
        !Number.isFinite(args.transitTzOffsetMinutes) ||
        args.transitTzOffsetMinutes < -720 ||
        args.transitTzOffsetMinutes > 840
      ) {
        throw new Error("Field 'transitTzOffsetMinutes' must be a finite number in [-720, 840].");
      }
      offsetMin = Math.trunc(args.transitTzOffsetMinutes);
    }

    const utcMs =
      Date.UTC(parsedDate.year, parsedDate.month - 1, parsedDate.day, hour, minute, second) -
      offsetMin * 60_000;
    return new Date(utcMs).toISOString();
  }

  throw new Error(
    'Missing required transit timestamp: provide "transitUtcIso" (ISO-8601) or "transitDate" ("YYYY-MM-DD", optional "transitTime").',
  );
}

export async function handleCastWesternNatal(
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  if (args.birth !== undefined && args.birth !== null && !isPlainRecord(args.birth)) {
    return toolError("Field 'birth' must be a JSON object when provided.");
  }
  if (args.natal !== undefined && args.natal !== null && !isPlainRecord(args.natal)) {
    return toolError("Field 'natal' must be a JSON object when provided.");
  }
  await ensureGeoTimeReady();
  const {
    options: _opt,
    zodiac: _z,
    ayanamsa: _ay,
    houseSystem: _hs,
    polarFallback: _pf,
    includeAsteroids: _ia,
    includeMinorAspects: _ima,
    includeHellenistic: _ih,
    profectionTargetAge: _pta,
    ...birthRaw
  } = args;
  const birth = normalizeWestBirthObject(birthRaw);
  const options = extractWestOptions(args);
  return okResult(
    'cast_western_natal',
    callWestWasmCastNatal({
      birth,
      ...(options ? { options } : {}),
    }),
  );
}

export async function handleComputeTransits(
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  if (args.compact !== undefined && args.compact !== null && typeof args.compact !== 'boolean') {
    return toolError("Field 'compact' must be a boolean.");
  }
  const compact = args.compact !== false;

  const {
    transitUtcIso: _tu,
    transitDate: _td,
    transitTime: _tt,
    transitTzOffsetMinutes: _tz,
    options: _opt,
    compact: _compact,
    birth: _b,
    natal: _n,
    ...restTop
  } = args;

  let natalRaw: Record<string, unknown>;
  if (args.natal !== undefined && args.natal !== null) {
    if (!isPlainRecord(args.natal)) {
      return toolError("Field 'natal' must be a JSON object.");
    }
    natalRaw = { ...restTop, natal: args.natal };
  } else if (args.birth !== undefined && args.birth !== null) {
    if (!isPlainRecord(args.birth)) {
      return toolError("Field 'birth' must be a JSON object.");
    }
    natalRaw = { ...restTop, birth: args.birth };
  } else if (hasTemporalInputKeys(args)) {
    natalRaw = restTop;
  } else {
    return toolError(
      'Missing required natal birth input: provide "natal", "birth", or flat BirthInputV2 fields ("date", "time", "location" / coordinates).',
    );
  }

  const transitUtcIso = resolveTransitUtcIso(args);
  await ensureGeoTimeReady();
  const natal = normalizeWestBirthObject(natalRaw);
  const options = extractWestOptions(args);
  const raw = callWestWasmComputeTransits({
    natal,
    transitUtcIso,
    ...(options ? { options } : {}),
  });
  return okResult('compute_transits', compact ? compactTransitsResult(raw) : raw);
}

export async function handleComputeSynastry(
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  if (args.compact !== undefined && args.compact !== null && typeof args.compact !== 'boolean') {
    return toolError("Field 'compact' must be a boolean.");
  }
  const compact = args.compact !== false;

  if (!isPlainRecord(args.personA)) {
    return toolError('Missing required object field "personA".');
  }
  if (!isPlainRecord(args.personB)) {
    return toolError('Missing required object field "personB".');
  }
  const {
    personA: _pa,
    personB: _pb,
    options: _opt,
    compact: _compact,
    birth: _b,
    natal: _n,
    ...restTop
  } = args;
  await ensureGeoTimeReady();
  const personA = normalizeWestBirthObject(
    mergeNestedBirthInput(restTop, args.personA, { alwaysStripTopTemporal: true }),
  );
  const personB = normalizeWestBirthObject(
    mergeNestedBirthInput(restTop, args.personB, { alwaysStripTopTemporal: true }),
  );
  const options = extractWestOptions(args);
  const raw = callWestWasmComputeSynastry({
    personA,
    personB,
    ...(options ? { options } : {}),
  });
  return okResult(
    'compute_synastry',
    compact ? compactSynastryResult(raw, personA.utcIso, personB.utcIso) : raw,
  );
}

export async function handleComputeProfections(
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  const {
    targetAge: _ta,
    targetDate: _td,
    targetYear: _ty,
    options: _opt,
    birth: _b,
    natal: _n,
    ...restTop
  } = args;

  let birthRaw: Record<string, unknown>;
  if (args.birth !== undefined && args.birth !== null) {
    if (!isPlainRecord(args.birth)) {
      return toolError("Field 'birth' must be a JSON object.");
    }
    birthRaw = { ...restTop, birth: args.birth };
  } else if (args.natal !== undefined && args.natal !== null) {
    if (!isPlainRecord(args.natal)) {
      return toolError("Field 'natal' must be a JSON object.");
    }
    birthRaw = { ...restTop, natal: args.natal };
  } else if (hasTemporalInputKeys(args)) {
    birthRaw = restTop;
  } else {
    return toolError(
      'Missing required birth input: provide "birth", "natal", or flat BirthInputV2 fields ("date", "time", "location" / coordinates).',
    );
  }

  await ensureGeoTimeReady();
  const norm = normalizeWestBirthWithCivilDate(birthRaw);

  let targetAge: number;
  if (args.targetAge !== undefined && args.targetAge !== null) {
    targetAge = asInt(args.targetAge, 'targetAge', 0, 130);
  } else if (args.targetDate !== undefined && args.targetDate !== null && args.targetDate !== '') {
    const parsedTarget = parseCivilYmdDate(args.targetDate, 'targetDate');
    if (!parsedTarget.ok) return toolError(parsedTarget.message);
    let computed = parsedTarget.year - norm.civilYmd.year;
    if (
      parsedTarget.month < norm.civilYmd.month ||
      (parsedTarget.month === norm.civilYmd.month && parsedTarget.day < norm.civilYmd.day)
    ) {
      computed -= 1;
    }
    if (computed < 0) {
      return toolError("Field 'targetDate' cannot be earlier than the birth date.");
    }
    if (computed > 130) {
      return toolError("Computed 'targetAge' from 'targetDate' must be in [0, 130].");
    }
    targetAge = computed;
  } else if (args.targetYear !== undefined && args.targetYear !== null) {
    const ty = asInt(args.targetYear, 'targetYear', 1900, 2100);
    const computed = ty - norm.civilYmd.year;
    if (computed < 0) {
      return toolError("Field 'targetYear' cannot be earlier than the birth year.");
    }
    if (computed > 130) {
      return toolError("Computed 'targetAge' from 'targetYear' must be in [0, 130].");
    }
    targetAge = computed;
  } else {
    return toolError(
      'Missing required target age: provide "targetAge" (integer 0–130), "targetDate" ("YYYY-MM-DD"), or "targetYear" (integer).',
    );
  }

  const options = extractWestOptions(args);
  return okResult(
    'compute_profections',
    callWestWasmComputeProfections({
      birth: norm.birth,
      targetAge,
      ...(options ? { options } : {}),
    }),
  );
}

export async function handleCastVedicChart(
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  await ensureGeoTimeReady();
  let effectiveArgs = args;
  if (args.options !== undefined && args.options !== null) {
    if (!isPlainRecord(args.options)) {
      return toolError("Field 'options' must be a JSON object.");
    }
    for (const k of Object.keys(args.options)) {
      if (k !== 'ayanamsa') {
        return toolError(`Unknown parameter 'options.${sanitizeRpcEcho(k, 64)}' for MCP tool 'cast_vedic_chart'.`);
      }
    }
    if (args.options.ayanamsa !== undefined && args.ayanamsa === undefined) {
      effectiveArgs = { ...args, ayanamsa: args.options.ayanamsa };
    }
  }
  const westReq = toWestNatalInput(effectiveArgs);
  if (!westReq.ok) return toolError(westReq.message);
  const jyotish = computeWestVedic(westReq.value);
  return okResult('cast_vedic_chart', jyotish as unknown as Record<string, unknown>);
}
