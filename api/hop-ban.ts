import { isUnconfirmedHourMode } from './_lib/invariantSanitizer.js';
import { ensureServerDataReady } from './_lib/data.js';
import { computeServerHopBan } from './_lib/hopban.js';
import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from './_lib/http.js';
import { checkRateLimitAsync } from './_lib/rateLimit.js';
import { validateHopBanBody } from './_lib/validation.js';

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return methodNotAllowed(['POST']);
    }
    const originErr = enforceSameOriginForWebUi(request);
    if (originErr) return originErr;
    const limited = await checkRateLimitAsync(request, 'hop-ban');
    if (limited) return limited;

    const bodyCheck = await readJsonBody(request, 32 * 1024);
    if ('response' in bodyCheck) return bodyCheck.response;

    const reqCheck = validateHopBanBody(bodyCheck.data);
    if ('response' in reqCheck) return reqCheck.response;

    if (isUnconfirmedHourMode(reqCheck.data.personA) || isUnconfirmedHourMode(reqCheck.data.personB)) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Hãy xác nhận giờ sinh của cả hai người trước khi so sánh.');
    }

    try {
      await ensureServerDataReady();
      const report = computeServerHopBan(reqCheck.data);
      return jsonResponse(report);
    } catch {
      return errorResponse(500, 'INTERNAL_ERROR', 'Không thể đối chiếu Hợp bàn từ dữ liệu đầu vào.');
    }
  },
};
