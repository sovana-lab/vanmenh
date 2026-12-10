import {
  convertLunarToSolar,
  formatIsoDate,
  getCivilMonthDays,
  getLunarYearLeapInfo,
  normalizeBirthTemporal,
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

export default {
  async fetch(request: Request): Promise<Response> {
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

      if (req.mode === 'solar-to-lunar') {
        let temporal;
        try {
          temporal = normalizeBirthTemporal({
            year: req.year,
            month: req.month,
            day: req.day,
            hour: 12,
            minute: 0,
            second: 0,
            location: req.location,
            calendarMode: req.calendarMode,
            leapMonthPolicy: req.leapMonthPolicy,
          });
        } catch {
          temporal = normalizeBirthTemporal({
            year: req.year,
            month: req.month,
            day: req.day,
            hour: 12,
            minute: 0,
            second: 0,
            location: 'Hà Nội',
            calendarMode: req.calendarMode,
            leapMonthPolicy: req.leapMonthPolicy,
          });
        }

        const lunar = temporal.lunarActive;
        const effMode: 'VN_UTC7' | 'CN_UTC8' =
          req.calendarMode === 'CN_UTC8'
            ? 'CN_UTC8'
            : req.calendarMode === 'VN_UTC7'
              ? 'VN_UTC7'
              : lunar.offsetSeconds === 28_800
                ? 'CN_UTC8'
                : 'VN_UTC7';
        const leapInfo = getLunarYearLeapInfo(lunar.lunarYear, effMode);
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
      let effMode: 'VN_UTC7' | 'CN_UTC8' =
        req.calendarMode === 'CN_UTC8' ? 'CN_UTC8' : 'VN_UTC7';
      if (req.calendarMode === 'VN_HISTORICAL') {
        try {
          const probe = convertLunarToSolar({
            lunarYear: req.year,
            lunarMonth: req.month,
            lunarDay: 1,
            isLeapMonth: false,
            calendarMode: req.calendarMode,
            location: req.location,
          });
          effMode = probe.effectiveLunarCalendar;
        } catch {
          effMode = 'VN_UTC7';
        }
      }

      const leapInfo = getLunarYearLeapInfo(req.year, effMode);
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

      let converted;
      try {
        converted = convertLunarToSolar({
          lunarYear: req.year,
          lunarMonth: req.month,
          lunarDay: req.day,
          isLeapMonth: req.isLeapMonth,
          calendarMode: req.calendarMode,
          location: req.location,
        });
      } catch {
        converted = convertLunarToSolar({
          lunarYear: req.year,
          lunarMonth: req.month,
          lunarDay: req.day,
          isLeapMonth: req.isLeapMonth,
          calendarMode: req.calendarMode,
          location: 'Hà Nội',
        });
      }

      if (converted.year < 1900 || converted.year > 2100) {
        return errorResponse(
          400,
          'OUT_OF_RANGE',
          'Ngày Dương lịch quy đổi vượt ngoài phạm vi 1900–2100.',
        );
      }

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
          effectiveLunarMonth: converted.lunarMonth,
          monthLengthDays: converted.monthLengthDays,
          calendarMode: converted.calendarMode,
          effectiveLunarCalendar: converted.effectiveLunarCalendar,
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
