/**
 * Almanac (Lịch Vạn Niên) query handler — hosted inside the existing
 * /api/calendar/convert function to stay within the 12-function Vercel budget.
 * Reached via the rewrite /api/almanac -> /api/calendar/convert?almanac=1
 * (or directly with ?almanac=1 on the calendar route).
 */
import {
  ALMANAC_FIRST_YEAR,
  ALMANAC_LAST_YEAR,
  ALMANAC_YEARS,
  canChiForYear,
  findVanKhan,
  listVanKhanGroups,
  normalizeText,
  parseIsoDate,
} from '@vanmenh/kb/almanac';
import {
  buildAlmanacDay,
  buildTuviTronDoi,
  loadMbti,
  loadNgayLe,
  loadSao,
  loadSpecialDays,
  loadTuviTronDoi,
  loadVanKhan,
  loadCities,
  loadDanhNgon,
} from './almanac.js';
import { errorResponse, jsonResponse, methodNotAllowed } from './http.js';
import { checkRateLimitAsync } from './rateLimit.js';

export const ALMANAC_ACTIONS = [
  'day',
  'van-khan',
  'ngay-le',
  'tuvi-tron-doi',
  'sao',
  'mbti',
  'special-day',
  'cities',
  'danh-ngon',
  'meta',
] as const;
type Action = (typeof ALMANAC_ACTIONS)[number];

function bad(message: string): Response {
  return errorResponse(400, 'INVALID_ARGUMENT', message);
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
      switch (action) {
        case 'day': {
          const date = (url.searchParams.get('date') ?? '').trim();
          const parsed = parseIsoDate(date);
          if (!parsed) return bad('Tham số date phải có dạng YYYY-MM-DD trong khoảng 1930–2029.');
          const res = buildAlmanacDay(date);
          if (!res) return errorResponse(404, 'NOT_FOUND', 'Không có dữ liệu lịch cho ngày này.');
          return jsonResponse(res);
        }
        case 'van-khan': {
          const id = (url.searchParams.get('id') ?? '').trim();
          const list = loadVanKhan();
          if (!id) {
            return jsonResponse({
              count: list.length,
              groups: listVanKhanGroups(list),
              entries: list.map((e) => ({ id: e.id, title: e.title, group: e.group, groupTitle: e.groupTitle })),
            });
          }
          if (id.length > 32) return bad('Tham số id quá dài.');
          const entry = findVanKhan(list, id);
          if (!entry) return errorResponse(404, 'NOT_FOUND', 'Không tìm thấy văn khấn.');
          return jsonResponse(entry);
        }
        case 'ngay-le':
          return jsonResponse(loadNgayLe());
        case 'tuvi-tron-doi': {
          const canChi = (url.searchParams.get('canChi') ?? '').trim();
          const yearRaw = (url.searchParams.get('year') ?? '').trim();
          const genderRaw = (url.searchParams.get('gender') ?? '').trim().toLowerCase();
          const gender = genderRaw === '' ? undefined : genderRaw === '1' || genderRaw === 'nam' || genderRaw === 'm' ? 1 : genderRaw === '0' || genderRaw === 'nu' || genderRaw === 'nữ' || genderRaw === 'f' ? 0 : NaN;
          if (Number.isNaN(gender)) return bad('Tham số gender phải là 1|0 (hoặc nam|nữ).');
          if (!canChi && !yearRaw) {
            return jsonResponse({
              count: loadTuviTronDoi().length,
              hint: 'Truyền ?year=1990 hoặc ?canChi=Canh%20Ng%E1%BB%8D',
            });
          }
          if (yearRaw) {
            const y = Number(yearRaw);
            if (!Number.isInteger(y) || y < 1900 || y > 2100) {
              return bad('Tham số year phải là số nguyên trong 1900–2100.');
            }
            const entry = buildTuviTronDoi(y, gender);
            if (!entry) return errorResponse(404, 'NOT_FOUND', 'Không có dữ liệu tử vi cho năm này.');
            return jsonResponse({ year: y, ...entry, canChi: canChiForYear(y) });
          }
          if (canChi.length > 24) return bad('Tham số canChi quá dài.');
          const entry = buildTuviTronDoi(normalizeText(canChi), gender);
          if (!entry) return errorResponse(404, 'NOT_FOUND', 'Không có dữ liệu tử vi cho can chi này.');
          return jsonResponse(entry);
        }
        case 'sao':
          return jsonResponse(loadSao());
        case 'mbti': {
          const type = (url.searchParams.get('type') ?? '').trim().toUpperCase();
          const mbti = loadMbti();
          if (!type) {
            return jsonResponse({
              types: mbti.types.map((t) => ({ id: t.id, label: t.label })),
              bank40: mbti.bank40.length,
              bank70: mbti.bank70.length,
            });
          }
          if (type.length > 8) return bad('Tham số type quá dài.');
          const found = mbti.types.find(
            (t) => t.label.toUpperCase() === type || t.id.toUpperCase() === type,
          );
          if (!found) return errorResponse(404, 'NOT_FOUND', 'Không tìm thấy nhóm tính cách MBTI.');
          return jsonResponse(found);
        }
        case 'special-day':
          return jsonResponse(loadSpecialDays());
        case 'cities':
          return jsonResponse(loadCities());
        case 'danh-ngon': {
          const all = loadDanhNgon();
          const limitRaw = Number(url.searchParams.get('limit') ?? '20');
          const limit = Number.isInteger(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 100) : 20;
          const offsetRaw = Number(url.searchParams.get('offset') ?? '0');
          const offset = Number.isInteger(offsetRaw) && offsetRaw > 0 ? offsetRaw : 0;
          return jsonResponse({
            total: all.length,
            offset,
            limit,
            items: all.slice(offset, offset + limit),
          });
        }
        case 'meta':
          return jsonResponse({
            firstYear: ALMANAC_FIRST_YEAR,
            lastYear: ALMANAC_LAST_YEAR,
            years: ALMANAC_YEARS.length,
            actions: ALMANAC_ACTIONS,
          });
      }
    } catch (err) {
      const message = err instanceof RangeError ? err.message : 'Không thể đọc dữ liệu lịch Vạn Niên.';
      return errorResponse(500, 'INTERNAL_ERROR', message);
    }
    return bad('action không hợp lệ.');
  },
};
