import { ensureServerDataReady } from '../_lib/data.js';
import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from '../_lib/http.js';
import { checkRateLimitAsync } from '../_lib/rateLimit.js';
import { evaluateRectificationStep } from '../_lib/readingHour.js';
import { validateRectificationStepBody } from '../_lib/validation.js';

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return methodNotAllowed(['POST']);
    }
    const originErr = enforceSameOriginForWebUi(request);
    if (originErr) return originErr;
    const limited = await checkRateLimitAsync(request, 'rectification-step');
    if (limited) return limited;

    const bodyCheck = await readJsonBody(request, 32 * 1024);
    if ('response' in bodyCheck) return bodyCheck.response;

    const reqCheck = validateRectificationStepBody(bodyCheck.data);
    if ('response' in reqCheck) return reqCheck.response;

    try {
      await ensureServerDataReady();
      const result = evaluateRectificationStep(reqCheck.data, { rejectSingleRequestStacking: true });
      if (!result.ok) return errorResponse(400, 'INVALID_RECTIFICATION_ANSWER', result.message);
      return jsonResponse(result.payload);
    } catch {
      return errorResponse(500, 'INTERNAL_ERROR', 'Không thể cập nhật phân tích khảo giờ sinh.');
    }
  },
};
