import {
  convertLunarToSolar,
  findAuspiciousDates,
  isValidCivilDate,
  map34To63,
  map63To34,
  normalizeBirthTemporal,
  resolveLocation,
  sha256Canonical,
  type ElectionalPersonalProfile,
  type LocationQuery,
} from 'sovana-geo-time';
import { compileChartIR } from 'sovana-kernel';
import { projectInvariantThreePillarBazi } from '../../invariantSanitizer.js';
import {
  normalizeBirthInputV2,
  normalizeVietnamLocationAlias,
  parseCalendarMode,
} from '../birthInputNormalizer.js';
import { ensureGeoTimeReady, ensureKernelReady } from '../lazyLoaders.js';
import { ALLOWED_MCP_TOOL_ARG_KEYS } from '../registry.js';
import { normalizeEffectiveBaziForMcp } from './bazi.js';
import {
  asInt,
  asOptionalCleanString,
  hasControlChar,
  isPlainRecord,
  okResult,
  sanitizeRpcEcho,
  toolError,
  type McpToolCallOutcome,
} from './shared.js';

export async function handleResolveVietnamLocation(
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  await ensureGeoTimeReady();
  if (args.query !== undefined) {
    if (typeof args.query !== 'string' || hasControlChar(args.query) || !args.query.trim()) {
      return toolError('Field "query" must be a clean non-empty string.');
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
      return toolError('Fields "lat" and "lon" must both be finite WGS-84 numbers.');
    }
    query = { lat: args.lat, lon: args.lon };
  } else if (typeof args.query === 'string' && args.query.trim()) {
    query = args.query.trim();
  } else {
    return toolError('Provide either non-empty string "query" or finite numeric "lat" & "lon".');
  }
  const resolved = resolveLocation(typeof query === 'string' ? normalizeVietnamLocationAlias(query) : query);
  const mapped34 = resolved.province63Code ? map63To34(resolved.province63Code) : null;
  const mapped63 = resolved.post2025Id ? map34To63(resolved.post2025Id) : [];
  return okResult('resolve_vietnam_location', {
    resolved,
    post2025Province: mapped34,
    mergedFromLegacy63: mapped63.map((p) => ({ code: p.code, name: p.name })),
  });
}

export async function handleConvertVietnamCalendar(
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  await ensureGeoTimeReady();
  const mode =
    args.mode === undefined
      ? 'solar_to_lunar'
      : args.mode === 'solar_to_lunar' || args.mode === 'lunar_to_solar'
        ? args.mode
        : null;
  if (!mode) {
    return toolError('Invalid conversion mode (expected "solar_to_lunar" or "lunar_to_solar").');
  }
  const calRes = parseCalendarMode(args.calendarMode);
  if (!calRes.ok) return toolError(calRes.message);

  const location = normalizeVietnamLocationAlias(asOptionalCleanString(args.location, 'location', 'Hà Nội'));
  const isLeapMonth =
    args.isLeapMonth === undefined
      ? false
      : typeof args.isLeapMonth === 'boolean'
        ? args.isLeapMonth
        : (() => {
            throw new Error("Field 'isLeapMonth' must be a boolean.");
          })();

  if (mode === 'lunar_to_solar') {
    const lunarYear = asInt(args.year, 'year', 1900, 2100);
    const lunarMonth = asInt(args.month, 'month', 1, 12);
    const lunarDay = asInt(args.day, 'day', 1, 30);
    const solar = convertLunarToSolar({
      lunarYear,
      lunarMonth,
      lunarDay,
      isLeapMonth,
      calendarMode: calRes.value,
      location,
    });
    return okResult('convert_vietnam_calendar', {
      mode,
      sha256: sha256Canonical({
        mode,
        lunarYear,
        lunarMonth,
        lunarDay,
        isLeapMonth,
        calendarMode: calRes.value,
        location,
        solar,
      }),
      solar,
    });
  }

  const norm = normalizeBirthInputV2(args, { defaultLocation: 'Hà Nội' });
  if (!norm.ok) return toolError(norm.message);
  const bi = norm.value.birthInput;
  if (!isValidCivilDate(bi.year, bi.month, bi.day)) {
    return toolError(
      `Invalid Gregorian civil date: ${bi.year}-${String(bi.month).padStart(2, '0')}-${String(bi.day).padStart(2, '0')}`,
    );
  }
  const temporal = normalizeBirthTemporal({
    year: bi.year,
    month: bi.month,
    day: bi.day,
    hour: bi.hour,
    minute: bi.minute,
    second: norm.value.second,
    location: norm.value.locationQuery,
    ...(norm.value.ianaTimeZone ? { ianaTimeZone: norm.value.ianaTimeZone } : {}),
    calendarMode: bi.calendarMode,
    leapMonthPolicy: bi.leapMonthPolicy,
    lateZiPolicy: bi.lateZiPolicy,
    timeMode: bi.timeMode,
  });
  const isLunarDivergentVnCn =
    temporal.lunarVn.lunarYear !== temporal.lunarCn.lunarYear ||
    temporal.lunarVn.lunarMonth !== temporal.lunarCn.lunarMonth ||
    temporal.lunarVn.lunarDay !== temporal.lunarCn.lunarDay ||
    temporal.lunarVn.isLeapMonth !== temporal.lunarCn.isLeapMonth;
  return okResult('convert_vietnam_calendar', {
    mode,
    isLunarDivergentVnCn,
    sha256: sha256Canonical(temporal),
    temporal,
  });
}

export async function handleFindAuspiciousDates(
  args: Record<string, unknown>,
): Promise<McpToolCallOutcome> {
  if (typeof args.startDate !== 'string' || hasControlChar(args.startDate) || !args.startDate.trim()) {
    return toolError('Missing required YYYY-MM-DD string field "startDate".');
  }
  if (args.endDate !== undefined && (typeof args.endDate !== 'string' || hasControlChar(args.endDate))) {
    return toolError('Field "endDate" must be a clean YYYY-MM-DD string.');
  }
  if (args.activity !== undefined && (typeof args.activity !== 'string' || hasControlChar(args.activity))) {
    return toolError('Field "activity" must be a clean string.');
  }
  const location = normalizeVietnamLocationAlias(asOptionalCleanString(args.location, 'location', 'Hà Nội'));
  const calRes = parseCalendarMode(args.calendarMode);
  if (!calRes.ok) return toolError(calRes.message);
  const topN = args.topN !== undefined ? asInt(args.topN, 'topN', 1, 31) : 5;

  let personal: ElectionalPersonalProfile | undefined;
  let personalProfile: Record<string, unknown> | undefined;
  if (args.birth !== undefined) {
    if (!isPlainRecord(args.birth)) {
      return toolError("Field 'birth' must be a JSON object.");
    }
    const allowedBirthKeys = ALLOWED_MCP_TOOL_ARG_KEYS.cast_ziwei_bazi_chart;
    for (const k of Object.keys(args.birth)) {
      if (allowedBirthKeys && !allowedBirthKeys.has(k)) {
        return toolError(`Unknown parameter 'birth.${sanitizeRpcEcho(k, 64)}'.`);
      }
    }
    await ensureKernelReady();
    const bNorm = normalizeBirthInputV2(args.birth, { defaultLocation: 'Hà Nội' });
    if (!bNorm.ok) return toolError(bNorm.message);
    const bi = bNorm.value.birthInput;
    const temporal = normalizeBirthTemporal({
      year: bi.year,
      month: bi.month,
      day: bi.day,
      hour: bi.hour,
      minute: bi.minute,
      second: bNorm.value.second,
      location: bNorm.value.locationQuery,
      ...(bNorm.value.ianaTimeZone ? { ianaTimeZone: bNorm.value.ianaTimeZone } : {}),
      calendarMode: bi.calendarMode,
      leapMonthPolicy: bi.leapMonthPolicy,
      lateZiPolicy: bi.lateZiPolicy,
      timeMode: bi.timeMode,
    });
    const chart = compileChartIR({ temporal, gender: bi.gender });
    if (bNorm.value.hourKnown) {
      const effectiveBazi = normalizeEffectiveBaziForMcp(chart.bazi);
      const syn = effectiveBazi.dungThanSynthesis;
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
        basis: 'PROVIDED_TIME',
        natalYearCanChi: temporal.pillars.baziYearPillar.labelVi,
        natalDayCanChi: temporal.pillars.dayPillar.labelVi,
        dayMasterVi: `${chart.bazi.dayMasterStemVi} (${chart.bazi.dayMasterElementVi})`,
        dungThanElementVi: syn.dungThanElementVi,
        hyThanElementVi: syn.hyThanElementVi,
        kyThanElementsVi: syn.kyThanElementsVi,
        menhBranchVi: chart.ziweiNamPhai.palaces[chart.ziweiNamPhai.menhBranch]?.branchVi ?? '',
      };
    } else {
      const bazi3 = projectInvariantThreePillarBazi(chart.bazi);
      personal = {
        natalYearStemIndex: temporal.pillars.baziYearPillar.stemIndex,
        natalYearBranchIndex: temporal.pillars.baziYearPillar.branchIndex,
        natalDayStemIndex: temporal.pillars.dayPillar.stemIndex,
        natalDayBranchIndex: temporal.pillars.dayPillar.branchIndex,
      };
      personalProfile = {
        basis: 'DATE_ONLY_3_PILLARS',
        natalYearCanChi: temporal.pillars.baziYearPillar.labelVi,
        natalDayCanChi: temporal.pillars.dayPillar.labelVi,
        dayMasterVi: `${bazi3.dayMasterStemVi} (${bazi3.dayMasterElementVi})`,
        strength: null,
        dungThan: null,
        dungThanElementVi: null,
        hyThanElementVi: null,
        kyThanElementsVi: [],
        menhBranchVi: null,
        noteVi:
          'Chưa xác định (thiếu giờ sinh) — chỉ cá nhân hóa an toàn theo xung/hợp Can Chi Năm/Ngày; không suy Thân Vượng-Nhược, Dụng Thần hay cung Mệnh Tử Vi khi thiếu trụ Giờ.',
      };
    }
  } else {
    await ensureGeoTimeReady();
  }

  if (args.includeAllDays !== undefined && args.includeAllDays !== null && typeof args.includeAllDays !== 'boolean') {
    return toolError('Field "includeAllDays" must be a boolean.');
  }
  const includeAllDays = args.includeAllDays === true;

  const result = findAuspiciousDates({
    startDate: args.startDate.trim(),
    ...(typeof args.endDate === 'string' && args.endDate.trim() ? { endDate: args.endDate.trim() } : {}),
    ...(typeof args.activity === 'string' && args.activity.trim() ? { activity: args.activity.trim() } : {}),
    location,
    calendarMode: calRes.value,
    topN,
    ...(personal !== undefined ? { personal } : {}),
  });
  const rangeSummary = {
    startDate: result.startDate,
    endDate: result.endDate,
    scannedDays: result.totalDaysEvaluated,
  };
  const sha256 = sha256Canonical(result);

  if (includeAllDays) {
    return okResult('find_auspicious_dates', {
      ...result,
      rangeSummary,
      ...(personalProfile !== undefined ? { personalProfile } : {}),
      sha256,
    });
  }

  const compactTopDays = result.topDays.map((d) => ({
    date: d.date,
    lunarDate: {
      labelVi: d.lunarDate.labelVi,
      ...(d.lunarDate.isLeapMonth ? { isLeapMonth: true } : {}),
    },
    canChiDay: d.canChiDay,
    solarTermVi: d.solarTermVi,
    score: d.score,
    tierVi: d.tierVi,
    ...(d.hoangDaoDay ? { hoangDaoDay: true, hoangDaoGodVi: d.hoangDaoGodVi } : {}),
    truc12: { nameVi: d.truc12.nameVi, rating: d.truc12.rating },
    tu28: { nameVi: d.tu28.nameVi, rating: d.tu28.rating },
    hoangDaoHours: d.hoangDaoHours.map((h) => ({
      branchVi: h.branchVi,
      timeRange: h.timeRange,
      ...(h.isPersonalClash ? { isPersonalClash: true } : {}),
    })),
    auspiciousReasons: d.auspiciousReasons,
    ...(d.clashReasons.length > 0 ? { clashReasons: d.clashReasons } : {}),
    ...(d.taboos.length > 0 ? { taboos: d.taboos } : {}),
  }));

  return okResult('find_auspicious_dates', {
    activity: result.activity,
    location: result.location,
    calendarMode: result.calendarMode,
    personalized: result.personalized,
    rangeSummary,
    topDays: compactTopDays,
    ...(personalProfile !== undefined ? { personalProfile } : {}),
    sha256,
  });
}
