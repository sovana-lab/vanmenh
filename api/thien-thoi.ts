import { ensureServerDataReady } from './_lib/data.js';
import { errorResponse, jsonResponse, methodNotAllowed } from './_lib/http.js';
import { checkRateLimitAsync } from './_lib/rateLimit.js';
import { computeServerThienThoi } from './_lib/thienThoi.js';

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'GET') {
      return methodNotAllowed(['GET']);
    }
    const limited = await checkRateLimitAsync(request, 'thien-thoi');
    if (limited) return limited;

    try {
      await ensureServerDataReady();
      return jsonResponse(computeServerThienThoi(Date.now()));
    } catch {
      return errorResponse(500, 'INTERNAL_ERROR', 'Không thể tính toán Thiên Thời hiện tại.');
    }
  },
};
