import { ensureServerDataReady } from './_lib/data.js';
import feedbackHandler from './_lib/feedback.js';
import { errorResponse, jsonResponse, methodNotAllowed } from './_lib/http.js';
import { checkRateLimitAsync } from './_lib/rateLimit.js';

const APP_VERSION = '1.0.0';

export default {
  async fetch(request: Request): Promise<Response> {
    let isFeedbackRoute = false;
    try {
      const reqUrl = new URL(request.url, 'http://localhost');
      isFeedbackRoute =
        reqUrl.searchParams.get('action') === 'feedback' || reqUrl.pathname === '/api/feedback';
    } catch {
      isFeedbackRoute = false;
    }

    if (request.method === 'POST') {
      if (isFeedbackRoute) {
        return feedbackHandler.fetch(request);
      }
      return methodNotAllowed(['GET']);
    }
    if (request.method !== 'GET') {
      return methodNotAllowed(isFeedbackRoute ? ['POST'] : ['GET']);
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
