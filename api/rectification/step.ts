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
  applyHeadToHeadChoice,
  applyServerRectificationAnswers,
  buildServerRectificationPayload,
  initServerRectificationSession,
  resolveRequestedShichenBranch,
  type ServerRectificationEvidenceTrace,
} from '../_lib/rectification.js';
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
      const input = reqCheck.data.birthInput;
      const { session, temporal, charts, lifeEventTraces } = initServerRectificationSession(
        input,
        undefined,
        undefined,
        { lifeEvents: reqCheck.data.lifeEvents },
      );
      const initialEntropy = session.state.entropyMillibits;

      const applied = applyServerRectificationAnswers(session, reqCheck.data.answers);
      if ('message' in applied) {
        return errorResponse(400, 'INVALID_RECTIFICATION_ANSWER', applied.message);
      }

      let finalState = applied.state;
      const extraTraces: ServerRectificationEvidenceTrace[] = [...lifeEventTraces];
      let headToHeadApplied = false;

      if (reqCheck.data.headToHeadChoice) {
        const h2h = applyHeadToHeadChoice(
          finalState,
          charts,
          input.year,
          reqCheck.data.headToHeadChoice,
        );
        finalState = h2h.state;
        extraTraces.push(h2h.trace);
        headToHeadApplied = true;
      }

      const payload = buildServerRectificationPayload(
        finalState,
        initialEntropy,
        input.hourCertaintyMode === 'EXACT_TIME' && input.hospitalVerifiedHour,
        input.lockedShichenBranch,
        resolveRequestedShichenBranch(input, temporal),
        session.compiledBank,
        input.hourCertaintyMode,
        false,
        {
          candidateCharts: charts,
          birthYear: input.year,
          extraTraces,
          headToHeadApplied,
        },
      );
      return jsonResponse(payload);
    } catch {
      return errorResponse(500, 'INTERNAL_ERROR', 'Không thể cập nhật phân tích khảo giờ sinh.');
    }
  },
};
