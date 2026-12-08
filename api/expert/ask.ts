import { ensureServerDataReady } from '../_lib/data.js';
import { computeServerExpertAsk } from '../_lib/expertQa.js';
import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from '../_lib/http.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import { validateExpertAskBody } from '../_lib/validation.js';

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return methodNotAllowed(['POST']);
    }
    const originErr = enforceSameOriginForWebUi(request);
    if (originErr) return originErr;
    const limited = checkRateLimit(request, 'expert-ask');
    if (limited) return limited;

    const bodyCheck = await readJsonBody(request, 32 * 1024);
    if ('response' in bodyCheck) return bodyCheck.response;

    const reqCheck = validateExpertAskBody(bodyCheck.data);
    if ('response' in reqCheck) return reqCheck.response;

    try {
      await ensureServerDataReady();
      const result = computeServerExpertAsk(reqCheck.data);
      if ('message' in result) {
        return errorResponse(400, 'VALIDATION_ERROR', result.message);
      }
      return jsonResponse({ ok: true, answer: result.answer });
    } catch {
      return errorResponse(500, 'INTERNAL_ERROR', 'Không thể tổng hợp lời luận chuyên gia từ dữ liệu đầu vào.');
    }
  },
};
