import { ensureServerDataReady } from './_lib/data.js';
import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from './_lib/http.js';
import { checkRateLimitAsync } from './_lib/rateLimit.js';
import { computeServerTrachNhat } from './_lib/trachNhat.js';
import { validateTrachNhatBody } from './_lib/validation.js';

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return methodNotAllowed(['POST']);
    }
    const originErr = enforceSameOriginForWebUi(request);
    if (originErr) return originErr;
    const limited = await checkRateLimitAsync(request, 'trach-nhat');
    if (limited) return limited;

    const bodyCheck = await readJsonBody(request, 32 * 1024);
    if ('response' in bodyCheck) return bodyCheck.response;

    try {
      await ensureServerDataReady();
      const reqCheck = validateTrachNhatBody(bodyCheck.data);
      if ('response' in reqCheck) return reqCheck.response;

      const report = computeServerTrachNhat(reqCheck.data);
      return jsonResponse(report);
    } catch (err) {
      if (
        err instanceof RangeError ||
        (err instanceof Error &&
          /Unable to resolve Vietnam location|Unknown electional activity|Invalid calendarMode/i.test(
            err.message,
          ))
      ) {
        return errorResponse(400, 'VALIDATION_ERROR', err.message);
      }
      return errorResponse(500, 'INTERNAL_ERROR', 'Không thể tính toán lịch Trạch Nhật từ dữ liệu đầu vào.');
    }
  },
};
