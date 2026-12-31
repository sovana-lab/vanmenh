/**
 * Almanac (Lịch Vạn Niên) query handler — hosted inside the existing
 * /api/calendar/convert function to stay within the 12-function Vercel budget.
 * Reached via the rewrite /api/almanac -> /api/calendar/convert?almanac=1
 * (or directly with ?almanac=1 on the calendar route).
 *
 * 100% deterministic calculation via `sovana-geo-time` + clean-room
 * Vietnamese cultural & seasonal notes (`kb/src/vn_cultural_almanac_notes.mjs`).
 */
import type { CalendarMode } from 'sovana-geo-time';
import {
  ALMANAC_CALENDAR_MODES,
  ALMANAC_FIRST_YEAR,
  ALMANAC_LAST_YEAR,
  ALMANAC_YEARS,
  buildAlmanacDay,
  ensureAlmanacReady,
  findCulturalNoteById,
  findSolarTermNoteByQuery,
  getAlmanacProvenance,
  loadCities,
  loadCulturalNotes,
  loadLunarFestivals,
  loadSolarObservances,
  loadSolarTermNotes,
  normalizeText,
  parseIsoDate,
} from './almanac.js';
import { errorResponse, jsonResponse, methodNotAllowed } from './http.js';
import { checkRateLimitAsync } from './rateLimit.js';

export const ALMANAC_ACTIONS = [
  'day',
  'ngay-le',
  'special-day',
  'solar-terms',
  'cultural-notes',
  'cities',
  'meta',
] as const;
type Action = (typeof ALMANAC_ACTIONS)[number];

function hasControlChar(s: string): boolean {
  for (let i = 0; i < s.length; i += 1) {
    const code = s.charCodeAt(i);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

function bad(message: string): Response {
  return errorResponse(400, 'INVALID_ARGUMENT', message);
}

function parseCalendarModeParam(raw: string | null): CalendarMode | null {
  if (raw === null || raw.trim() === '') return 'VN_UTC7';
  const upper = raw.trim().toUpperCase();
  if ((ALMANAC_CALENDAR_MODES as readonly string[]).includes(upper)) {
    return upper as CalendarMode;
  }
  return null;
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'GET') {
      return methodNotAllowed(['GET']);
    }
    const limited = await checkRateLimitAsync(request, 'almanac');
    if (limited) return limited;

    let url: URL;
    try {
      url = new URL(request.url, 'http://localhost');
    } catch {
      return errorResponse(400, 'INVALID_URL', 'URL truy vấn không hợp lệ.');
    }

    const rawAction = (url.searchParams.get('action') ?? 'day').trim().toLowerCase();
    if (!(ALMANAC_ACTIONS as readonly string[]).includes(rawAction)) {
      return bad(`action không hợp lệ. Chỉ chấp nhận: ${ALMANAC_ACTIONS.join(', ')}.`);
    }
    const action = rawAction as Action;

    try {
      await ensureAlmanacReady();

      switch (action) {
        case 'day': {
          const date = (url.searchParams.get('date') ?? '').trim();
          const parsed = parseIsoDate(date);
          if (!parsed) {
            return bad(
              `Tham số date phải có dạng YYYY-MM-DD trong khoảng ${ALMANAC_FIRST_YEAR}–${ALMANAC_LAST_YEAR}.`,
            );
          }

          const rawLocation = url.searchParams.get('location') ?? '';
          if (hasControlChar(rawLocation) || rawLocation.length > 80) {
            return bad('Tham số location không hợp lệ.');
          }
          const location = normalizeText(rawLocation) || 'Hà Nội';

          const calendarMode = parseCalendarModeParam(url.searchParams.get('calendarMode'));
          if (!calendarMode) {
            return bad(
              `Tham số calendarMode chỉ chấp nhận: ${ALMANAC_CALENDAR_MODES.join(', ')}.`,
            );
          }

          const res = buildAlmanacDay(date, { location, calendarMode });
          if (!res) {
            return errorResponse(404, 'NOT_FOUND', 'Không có dữ liệu lịch cho ngày này.');
          }
          return jsonResponse(res);
        }

        case 'ngay-le': {
          const all = loadLunarFestivals();
          const monthRaw = url.searchParams.get('month');
          const dayRaw = url.searchParams.get('day');
          if (monthRaw === null && dayRaw === null) {
            return jsonResponse({ count: all.length, items: all });
          }
          const month = monthRaw !== null ? Number(monthRaw) : undefined;
          const day = dayRaw !== null ? Number(dayRaw) : undefined;
          if (
            (month !== undefined && (!Number.isInteger(month) || month < 1 || month > 12)) ||
            (day !== undefined && (!Number.isInteger(day) || day < 1 || day > 30))
          ) {
            return bad('Tham số month (1–12) hoặc day (1–30) không hợp lệ.');
          }
          const filtered = all.filter(
            (item) =>
              (month === undefined || item.month === month) &&
              (day === undefined || item.day === day),
          );
          return jsonResponse({ count: filtered.length, items: filtered });
        }

        case 'special-day': {
          const items = loadSolarObservances();
          return jsonResponse({ count: items.length, items });
        }

        case 'solar-terms': {
          const termQuery = (url.searchParams.get('term') ?? '').trim();
          if (!termQuery) {
            const items = loadSolarTermNotes();
            return jsonResponse({ count: items.length, items });
          }
          if (hasControlChar(termQuery) || termQuery.length > 48) {
            return bad('Tham số term không hợp lệ.');
          }
          const found = findSolarTermNoteByQuery(termQuery);
          if (!found) {
            return errorResponse(404, 'NOT_FOUND', 'Không tìm thấy tiết khí yêu cầu.');
          }
          return jsonResponse(found);
        }

        case 'cultural-notes': {
          const idOrTopic = (url.searchParams.get('id') ?? url.searchParams.get('topic') ?? '').trim();
          const all = loadCulturalNotes();
          if (!idOrTopic) {
            return jsonResponse({
              count: all.length,
              items: all,
            });
          }
          if (hasControlChar(idOrTopic) || idOrTopic.length > 64) {
            return bad('Tham số id/topic không hợp lệ.');
          }
          const found = findCulturalNoteById(idOrTopic);
          if (!found) {
            return errorResponse(404, 'NOT_FOUND', 'Không tìm thấy ghi chú văn hóa.');
          }
          return jsonResponse(found);
        }

        case 'cities': {
          const { provinces63, provinces34 } = loadCities();
          return jsonResponse({
            count63: provinces63.length,
            count34: provinces34.length,
            provinces63,
            provinces34,
          });
        }

        case 'meta':
          return jsonResponse({
            firstYear: ALMANAC_FIRST_YEAR,
            lastYear: ALMANAC_LAST_YEAR,
            years: ALMANAC_YEARS.length,
            engine: 'sovana-geo-time',
            calendarModes: ALMANAC_CALENDAR_MODES,
            actions: ALMANAC_ACTIONS,
            provenance: getAlmanacProvenance(),
          });
      }
    } catch (err) {
      const message =
        err instanceof RangeError
          ? err.message
          : 'Không thể tính toán dữ liệu lịch Vạn Niên.';
      return errorResponse(500, 'INTERNAL_ERROR', message);
    }
    return bad('action không hợp lệ.');
  },
};
