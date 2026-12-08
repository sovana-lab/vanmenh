import { ensureServerDataReady } from '../_lib/data.js';
import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from '../_lib/http.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import {
  applyServerRectificationAnswers,
  buildServerRectificationPayload,
  initServerRectificationSession,
  resolveRequestedShichenBranch,
} from '../_lib/rectification.js';
import { validateRectificationStepBody } from '../_lib/validation.js';

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return methodNotAllowed(['POST']);
    }
    const originErr = enforceSameOriginForWebUi(request);
    if (originErr) return originErr;
    const limited = checkRateLimit(request, 'rectification-step');
    if (limited) return limited;

    const bodyCheck = await readJsonBody(request, 32 * 1024);
    if ('response' in bodyCheck) return bodyCheck.response;

    const reqCheck = validateRectificationStepBody(bodyCheck.data);
    if ('response' in reqCheck) return reqCheck.response;

    try {
      await ensureServerDataReady();
      const input = reqCheck.data.birthInput;
      const { session, temporal } = initServerRectificationSession(input);
      const initialEntropy = session.state.entropyMillibits;

      const applied = applyServerRectificationAnswers(session, reqCheck.data.answers);
      if ('message' in applied) {
        return errorResponse(400, 'INVALID_RECTIFICATION_ANSWER', applied.message);
      }

      const payload = buildServerRectificationPayload(
        applied.state,
        initialEntropy,
        input.hourCertaintyMode === 'EXACT_TIME' && input.hospitalVerifiedHour,
        input.lockedShichenBranch,
        resolveRequestedShichenBranch(input, temporal),
        session.compiledBank,
        input.hourCertaintyMode,
        false,
      );
      return jsonResponse(payload);
    } catch {
      return errorResponse(500, 'INTERNAL_ERROR', 'Không thể cập nhật phân tích khảo giờ sinh.');
    }
  },
};
