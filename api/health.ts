import { ensureServerDataReady } from './_lib/data.js';
import feedbackHandler from './_lib/feedback.js';
import { errorResponse, jsonResponse, methodNotAllowed } from './_lib/http.js';
import { checkRateLimitAsync } from './_lib/rateLimit.js';

const APP_VERSION = '0.1.0';

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === 'POST') {
      return feedbackHandler.fetch(request);
    }
    if (request.method !== 'GET') {
      return methodNotAllowed(['GET', 'POST']);
    }
    const limited = await checkRateLimitAsync(request, 'health');
    if (limited) return limited;

    try {
      await ensureServerDataReady();
      return jsonResponse({
        ok: true,
        version: APP_VERSION,
        timestamp: new Date().toISOString(),
      });
    } catch {
      return errorResponse(500, 'INTERNAL_ERROR', 'Hệ thống đang khởi tạo dữ liệu thiên văn.');
    }
  },
};
