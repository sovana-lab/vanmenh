import { ensureServerDataReady } from '../_lib/data.js';
import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from '../_lib/http.js';
import { checkRateLimitAsync } from '../_lib/rateLimit.js';
import {
  buildServerRectificationPayload,
  initServerRectificationSession,
  resolveRequestedShichenBranch,
} from '../_lib/rectification.js';
import { validateRectificationInitBody } from '../_lib/validation.js';

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return methodNotAllowed(['POST']);
    }
    const originErr = enforceSameOriginForWebUi(request);
    if (originErr) return originErr;
    const limited = await checkRateLimitAsync(request, 'rectification-init');
    if (limited) return limited;

    const bodyCheck = await readJsonBody(request, 32 * 1024);
    if ('response' in bodyCheck) return bodyCheck.response;

    const reqCheck = validateRectificationInitBody(bodyCheck.data);
    if ('response' in reqCheck) return reqCheck.response;

    try {
      await ensureServerDataReady();
      const input = reqCheck.data.birthInput;
      const { session, temporal, charts, lifeEventTraces } = initServerRectificationSession(
        input,
        undefined,
        undefined,
        { lifeEvents: reqCheck.data.lifeEvents },
      );
      const payload = buildServerRectificationPayload(
        session.state,
        session.state.entropyMillibits,
        input.hourCertaintyMode === 'EXACT_TIME' && input.hospitalVerifiedHour,
        input.lockedShichenBranch,
        resolveRequestedShichenBranch(input, temporal),
        session.compiledBank,
        input.hourCertaintyMode,
        true,
        {
          candidateCharts: charts,
          birthYear: input.year,
          extraTraces: lifeEventTraces,
          skippedQuestionIds: [],
        },
      );
      return jsonResponse(payload);
    } catch {
      return errorResponse(500, 'INTERNAL_ERROR', 'Không thể khởi tạo phiên khảo giờ sinh.');
    }
  },
};
