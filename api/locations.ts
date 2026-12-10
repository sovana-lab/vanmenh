import { ensureServerDataReady } from './_lib/data.js';
import { errorResponse, jsonResponse, methodNotAllowed } from './_lib/http.js';
import { searchServerLocations } from './_lib/locations.js';
import { checkRateLimitAsync } from './_lib/rateLimit.js';
import { validateLocationQuery } from './_lib/validation.js';

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'GET') {
      return methodNotAllowed(['GET']);
    }
    const limited = await checkRateLimitAsync(request, 'locations');
    if (limited) return limited;

    let url: URL;
    try {
      url = new URL(request.url, 'http://localhost');
    } catch {
      return errorResponse(400, 'INVALID_URL', 'URL truy vấn không hợp lệ.');
    }

    try {
      await ensureServerDataReady();
      const queryCheck = validateLocationQuery(url);
      if ('response' in queryCheck) return queryCheck.response;
      const result = searchServerLocations(queryCheck.data.q, queryCheck.data.limit);
      return jsonResponse(result);
    } catch {
      return errorResponse(500, 'INTERNAL_ERROR', 'Không thể tra cứu dữ liệu địa danh.');
    }
  },
};
