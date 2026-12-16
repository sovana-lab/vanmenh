import type { GroundedReadingTopic, GroundedReadingsBundleMap } from '../../shared/contracts/groundedReadingTypes.js';
import { computeServerChartBundle } from '../_lib/bundle.js';
import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from '../_lib/http.js';
import { checkRateLimitAsync } from '../_lib/rateLimit.js';
import {
  synthesizeGroundedReadingsForBundle,
  type SynthesizeReadingOptions,
} from '../_lib/readingAgent.js';
import { buildReadingDocumentForBundle } from '../_lib/readingEvidenceBuilder.js';
import { verifyTurnstileToken } from '../_lib/turnstile.js';
import { validateChartBundleBody } from '../_lib/validation.js';

function stripFactsFromGroundedReadings(
  readings: GroundedReadingsBundleMap,
): GroundedReadingsBundleMap {
  const slim: GroundedReadingsBundleMap = {};
  for (const [topic, entry] of Object.entries(readings)) {
    if (!entry) continue;
    slim[topic as GroundedReadingTopic] = {
      ...entry,
      packet: {
        ...entry.packet,
        facts: [],
      },
      supportingExcerpts: entry.supportingExcerpts.slice(0, 1),
    };
  }
  return slim;
}

export async function handleChartBundleRequest(
  request: Request,
  groundedOptions?: SynthesizeReadingOptions,
): Promise<Response> {
  if (request.method !== 'POST') {
    return methodNotAllowed(['POST']);
  }
  const originErr = enforceSameOriginForWebUi(request);
  if (originErr) return originErr;
  const limited = await checkRateLimitAsync(request, 'chart-bundle');
  if (limited) return limited;

  const bodyCheck = await readJsonBody(request, 32 * 1024);
  if ('response' in bodyCheck) return bodyCheck.response;

  const turnstileErr = await verifyTurnstileToken({
    request,
    tokenFromBody: bodyCheck.data.turnstileToken,
    expectedAction: 'chart_bundle',
  });
  if (turnstileErr) return turnstileErr;

  const reqCheck = validateChartBundleBody(bodyCheck.data);
  if ('response' in reqCheck) return reqCheck.response;

  try {
    // The Node data providers load and cache on demand. Avoid loading unrelated
    // rectification, electional and Zhouyi assets on the first chart request.
    const result = computeServerChartBundle(reqCheck.data);
    if ('message' in result) {
      return errorResponse(400, 'VALIDATION_ERROR', result.message);
    }
    const groundedReadings = await synthesizeGroundedReadingsForBundle(result.bundle, {
      ...groundedOptions,
      hourCertaintyMode: reqCheck.data.birthInput.hourCertaintyMode,
    });
    const readingDocument = buildReadingDocumentForBundle(result.bundle, groundedReadings, {
      hourCertaintyMode: reqCheck.data.birthInput.hourCertaintyMode,
      targetYear: reqCheck.data.birthInput.targetYear,
    });
    const includeGrounded = Boolean(reqCheck.data.includeDebugFacts || reqCheck.data.includeXray);
    const wireGroundedReadings = reqCheck.data.includeDebugFacts
      ? groundedReadings
      : reqCheck.data.includeXray
        ? stripFactsFromGroundedReadings(groundedReadings)
        : undefined;
    return jsonResponse({
      ...result.bundle,
      ...(includeGrounded && wireGroundedReadings ? { groundedReadings: wireGroundedReadings } : {}),
      readingDocument,
    });
  } catch {
    return errorResponse(500, 'INTERNAL_ERROR', 'Không thể lập lá số từ dữ liệu đầu vào.');
  }
}

export default {
  async fetch(request: Request): Promise<Response> {
    return handleChartBundleRequest(request);
  },
};
