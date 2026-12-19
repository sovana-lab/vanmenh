import {
  computeEffectiveLunarMonth,
  convertLunarToSolar,
  epochDayFromCivil,
  formatIsoDate,
  getCivilMonthDays,
  getLunarYearLeapInfo,
  loadEphemeris,
  normalizeBirthTemporal,
  resolveHistoricalTimezone,
  resolveLocation,
  solarToLunar,
  type CalendarMode,
  type ResolvedLocation,
} from 'sovana-geo-time';
import { ensureServerDataReady } from '../_lib/data.js';
import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from '../_lib/http.js';
import { checkRateLimitAsync } from '../_lib/rateLimit.js';
import { validateCalendarConvertBody } from '../_lib/validation.js';
import almanacHandler from '../_lib/almanacHandler.js';

const OFFSET_VN_UTC7 = 25_200;
const OFFSET_CN_UTC8 = 28_800;

const LOCATION_ALIAS_MAP: Readonly<Record<string, string>> = {
  'tp.hcm': 'TP. Hồ Chí Minh',
  'tp hcm': 'TP. Hồ Chí Minh',
  'tphcm': 'TP. Hồ Chí Minh',
  'hcm': 'TP. Hồ Chí Minh',
  'hcmc': 'TP. Hồ Chí Minh',
  'ho chi minh': 'TP. Hồ Chí Minh',
  'hồ chí minh': 'TP. Hồ Chí Minh',
  'sg': 'TP. Hồ Chí Minh',
  'hn': 'Hà Nội',
  'ha noi': 'Hà Nội',
  'dn': 'Đà Nẵng',
  'đn': 'Đà Nẵng',
  'da nang': 'Đà Nẵng',
  'hp': 'Hải Phòng',
  'ct': 'Cần Thơ',
};

function normalizeLocationAlias(location: string): string {
  const trimmed = location.trim();
  const key = trimmed.toLowerCase().replace(/\s+/g, ' ');
  return LOCATION_ALIAS_MAP[key] ?? trimmed;
}

function resolveLocationSafe(location: string): { locationQuery: string; resolved: ResolvedLocation } {
  const normalized = normalizeLocationAlias(location);
  try {
    return { locationQuery: normalized, resolved: resolveLocation(normalized) };
  } catch {
    return { locationQuery: 'Hà Nội', resolved: resolveLocation('Hà Nội') };
  }
}

function resolveEffectiveCalendarMode(
  requestedMode: CalendarMode,
  statutoryOffsetSeconds: number,
): CalendarMode {
  if (requestedMode === 'CN_UTC8') return 'CN_UTC8';
  if (requestedMode === 'VN_UTC7') return 'VN_UTC7';
  if (statutoryOffsetSeconds === OFFSET_VN_UTC7) return 'VN_UTC7';
  if (statutoryOffsetSeconds === OFFSET_CN_UTC8) return 'CN_UTC8';
  return 'VN_HISTORICAL';
}

function resolveNoonOffsetSeconds(
  solar: { year: number; month: number; day: number },
  resolvedLoc: ResolvedLocation,
): number {
  return resolveHistoricalTimezone({
    year: solar.year,
    month: solar.month,
    day: solar.day,
    hour: 12,
    minute: 0,
    second: 0,
    lat: resolvedLoc.lat,
    lon: resolvedLoc.lon,
    tzZone: resolvedLoc.tzZone,
  }).utcOffsetSeconds;
}

function probeHistoricalLunarToSolar(
  lunarYear: number,
  lunarMonth: number,
  lunarDay: number,
  isLeapMonth: boolean,
  location: string,
  resolvedLoc: ResolvedLocation,
): number | null {
  // Check UTC+8 before UTC+7: on regime transitions like 1947-04-01 (SG/Huế),
  // both offsets can yield self-consistent adjacent solar dates for the same lunar date.
  const selfConsistentOffsets: number[] = [];
  for (const candidateOffset of [OFFSET_CN_UTC8, OFFSET_VN_UTC7]) {
    try {
      const candidate = convertLunarToSolar({
        lunarYear,
        lunarMonth,
        lunarDay,
        isLeapMonth,
        calendarMode: 'VN_HISTORICAL',
        location,
        offsetSecondsOverride: candidateOffset,
      });
      if (resolveNoonOffsetSeconds(candidate, resolvedLoc) === candidateOffset) {
        selfConsistentOffsets.push(candidateOffset);
      }
    } catch {
      // Candidate offset has no exact match (e.g. 29-day month or absent leap month).
    }
  }
  if (selfConsistentOffsets.length > 0) {
    return selfConsistentOffsets[0]!;
  }

  const attempts: Array<{ day: number; leap: boolean }> = [{ day: lunarDay, leap: isLeapMonth }];
  if (lunarDay > 29) {
    attempts.push({ day: 29, leap: isLeapMonth });
  }
  if (isLeapMonth) {
    attempts.push({ day: Math.min(lunarDay, 29), leap: false });
  }
  if (lunarDay !== 1 || isLeapMonth) {
    attempts.push({ day: 1, leap: false });
  }

  for (const attempt of attempts) {
    try {
      const result = convertLunarToSolar({
        lunarYear,
        lunarMonth,
        lunarDay: attempt.day,
        isLeapMonth: attempt.leap,
        calendarMode: 'VN_HISTORICAL',
        location,
      });
      return resolveNoonOffsetSeconds(result, resolvedLoc);
    } catch {
      // Fall back cleanly when day 30 does not exist in a 29-day month or leap month is absent.
    }
  }
  return null;
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === 'GET') {
      let probe: URL | null = null;
      try {
        probe = new URL(request.url, 'http://localhost');
      } catch {
        probe = null;
      }
      if (probe && (probe.pathname === '/api/almanac' || probe.searchParams.has('almanac'))) {
        return almanacHandler.fetch(request);
      }
      return methodNotAllowed(['POST']);
    }
    if (request.method !== 'POST') {
      return methodNotAllowed(['POST']);
    }
    const originErr = enforceSameOriginForWebUi(request);
    if (originErr) return originErr;
    const limited = await checkRateLimitAsync(request, 'calendar-convert');
    if (limited) return limited;

    const bodyCheck = await readJsonBody(request, 32 * 1024);
    if ('response' in bodyCheck) return bodyCheck.response;

    try {
      await ensureServerDataReady();

      const inputCheck = validateCalendarConvertBody(bodyCheck.data);
      if ('response' in inputCheck) return inputCheck.response;

      const req = inputCheck.data;
      const { locationQuery, resolved: resolvedLoc } = resolveLocationSafe(req.location);

      if (req.mode === 'solar-to-lunar') {
        const temporal = normalizeBirthTemporal({
          year: req.year,
          month: req.month,
          day: req.day,
          hour: 12,
          minute: 0,
          second: 0,
          location: locationQuery,
          calendarMode: req.calendarMode,
          leapMonthPolicy: req.leapMonthPolicy,
        });

        const statutoryOffset = temporal.timezone.utcOffsetSeconds;
        const effMode = resolveEffectiveCalendarMode(req.calendarMode, statutoryOffset);
        const lunar =
          req.calendarMode === 'VN_HISTORICAL' && statutoryOffset !== temporal.lunarActive.offsetSeconds
            ? solarToLunar(
                loadEphemeris(),
                epochDayFromCivil(req.year, req.month, req.day),
                effMode,
                req.leapMonthPolicy,
                statutoryOffset,
              )
            : temporal.lunarActive;
        const leapInfo = getLunarYearLeapInfo(
          lunar.lunarYear,
          effMode,
          req.calendarMode === 'VN_HISTORICAL' ? statutoryOffset : undefined,
        );
        const monthDays = getCivilMonthDays(req.year, req.month);

        return jsonResponse({
          solar: {
            year: req.year,
            month: req.month,
            day: req.day,
            isoDate: formatIsoDate(req.year, req.month, req.day),
          },
          lunar,
          lunarVn: temporal.lunarVn,
          lunarCn: temporal.lunarCn,
          leapInfo,
          monthDays,
        });
      }

      // lunar-to-solar
      let effMode: CalendarMode = req.calendarMode === 'CN_UTC8' ? 'CN_UTC8' : 'VN_UTC7';
      let statutoryOffsetOverride: number | undefined;
      if (req.calendarMode === 'VN_HISTORICAL') {
        const resolvedOffset = probeHistoricalLunarToSolar(
          req.year,
          req.month,
          req.day,
          req.isLeapMonth,
          locationQuery,
          resolvedLoc,
        );
        if (resolvedOffset !== null) {
          statutoryOffsetOverride = resolvedOffset;
          effMode = resolveEffectiveCalendarMode(req.calendarMode, statutoryOffsetOverride);
        }
      }

      const leapInfo = getLunarYearLeapInfo(req.year, effMode, statutoryOffsetOverride);
      if (req.isLeapMonth && leapInfo.leapMonth !== req.month) {
        return errorResponse(
          400,
          'INVALID_LEAP_MONTH',
          `Năm ${req.year} Âm lịch không có tháng ${req.month} Nhuận.`,
        );
      }

      const monthMeta = leapInfo.months.find(
        (m) => m.lunarMonth === req.month && m.isLeapMonth === req.isLeapMonth,
      );
      if (!monthMeta) {
        return errorResponse(
          400,
          'INVALID_LUNAR_MONTH',
          `Không tìm thấy tháng ${req.month} năm ${req.year} Âm lịch.`,
        );
      }
      if (req.day > monthMeta.lengthDays) {
        return errorResponse(
          400,
          'INVALID_LUNAR_DAY',
          `Ngày ${req.day} tháng ${req.month}${req.isLeapMonth ? ' Nhuận' : ''} năm ${req.year} Âm lịch không hợp lệ (tháng này chỉ có ${monthMeta.lengthDays} ngày).`,
        );
      }

      const converted = convertLunarToSolar({
        lunarYear: req.year,
        lunarMonth: req.month,
        lunarDay: req.day,
        isLeapMonth: req.isLeapMonth,
        calendarMode: req.calendarMode,
        location: locationQuery,
        ...(statutoryOffsetOverride !== undefined
          ? { offsetSecondsOverride: statutoryOffsetOverride }
          : {}),
      });

      if (converted.year < 1900 || converted.year > 2100) {
        return errorResponse(
          400,
          'OUT_OF_RANGE',
          'Ngày Dương lịch quy đổi vượt ngoài phạm vi 1900–2100.',
        );
      }

      const effectiveLunarMonth = computeEffectiveLunarMonth(
        converted.lunarMonth,
        converted.lunarDay,
        converted.isLeapMonth,
        req.leapMonthPolicy,
      );
      const effectiveLunarCalendar = resolveEffectiveCalendarMode(
        req.calendarMode,
        converted.offsetSeconds,
      );

      return jsonResponse({
        solar: {
          year: converted.year,
          month: converted.month,
          day: converted.day,
          epochDay: converted.epochDay,
          isoDate: converted.isoDate,
        },
        lunar: {
          lunarYear: converted.lunarYear,
          lunarMonth: converted.lunarMonth,
          lunarDay: converted.lunarDay,
          isLeapMonth: converted.isLeapMonth,
          effectiveLunarMonth,
          monthLengthDays: converted.monthLengthDays,
          calendarMode: converted.calendarMode,
          effectiveLunarCalendar,
          offsetSeconds: converted.offsetSeconds,
          leapMonthPolicy: req.leapMonthPolicy,
        },
        leapInfo,
        monthDays: converted.monthLengthDays,
      });
    } catch {
      return errorResponse(500, 'INTERNAL_ERROR', 'Không thể quy đổi lịch Âm – Dương.');
    }
  },
};
