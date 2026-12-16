import { computeServerChartBundle } from '../_lib/bundle.js';
import {
  ensureGeoTimeReady,
  ensureKernelReady,
  ensureSolverReady,
  getDataAssetLoadState,
} from '../_lib/data.js';
import {
  computeChartSha256,
  computePacketHash,
  getEnhanceTokenSecret,
  signEnhanceToken,
} from '../_lib/enhanceToken.js';
import { isLiveReadingLlmEnabled } from '../_lib/geminiReadingClient.js';
import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from '../_lib/http.js';
import {
  evaluateRateLimitAsync,
  getActiveRateLimitBackend,
} from '../_lib/rateLimit.js';
import {
  synthesizeGroundedReadingsForBundle,
  type SynthesizeReadingOptions,
} from '../_lib/readingAgent.js';
import {
  attachRequestIdHeader,
  createRequestId,
  emitReadingTelemetry,
} from '../_lib/telemetry.js';
import { verifyTurnstileToken } from '../_lib/turnstile.js';
import { validateChartBundleBody } from '../_lib/validation.js';

export interface ChartBundleRequestOptions extends SynthesizeReadingOptions {
  readonly enableEnhanceToken?: boolean | undefined;
  readonly enhanceTokenSecret?: string | undefined;
  readonly telemetrySink?: ((line: string) => void) | undefined;
}

export async function handleChartBundleRequest(
  request: Request,
  groundedOptions?: ChartBundleRequestOptions,
): Promise<Response> {
  const requestId = createRequestId();
  const startedAt = Date.now();
  const wasmColdStart = !getDataAssetLoadState().kernel;
  const finish = (response: Response): Response => attachRequestIdHeader(response, requestId);

  if (request.method !== 'POST') {
    return finish(methodNotAllowed(['POST']));
  }
  const originErr = enforceSameOriginForWebUi(request);
  if (originErr) return finish(originErr);

  const rateLimitEval = await evaluateRateLimitAsync(request, 'chart-bundle');
  const rateLimitBackend = rateLimitEval.backend ?? getActiveRateLimitBackend();
  if (rateLimitEval.limited) return finish(rateLimitEval.limited);

  const bodyCheck = await readJsonBody(request, 32 * 1024);
  if ('response' in bodyCheck) return finish(bodyCheck.response);

  const turnstileErr = await verifyTurnstileToken({
    request,
    tokenFromBody: bodyCheck.data.turnstileToken,
    expectedAction: 'chart_bundle',
  });
  if (turnstileErr) return finish(turnstileErr);

  const reqCheck = validateChartBundleBody(bodyCheck.data);
  if ('response' in reqCheck) return finish(reqCheck.response);

  try {
    // Load only the WASM chart calculation tiers lazily (avoid loading unrelated
    // kbRules, rectification, and Zhouyi assets on the first chart request) so
    // warm invocations accurately report wasmColdStart: false.
    await Promise.all([ensureGeoTimeReady(), ensureKernelReady(), ensureSolverReady()]);
    const result = computeServerChartBundle(reqCheck.data);
    if ('message' in result) {
      return finish(errorResponse(400, 'VALIDATION_ERROR', result.message));
    }
    const groundedReadings = await synthesizeGroundedReadingsForBundle(result.bundle, {
      ...groundedOptions,
      hourCertaintyMode: reqCheck.data.birthInput.hourCertaintyMode,
    });

    const wantEnhance = groundedOptions?.enableEnhanceToken ?? isLiveReadingLlmEnabled();
    const secret = groundedOptions?.enhanceTokenSecret?.trim() || getEnhanceTokenSecret();
    const topicHashes: Record<string, string> = {};
    let hasKnownHourPacket = false;

    for (const [topic, reading] of Object.entries(groundedReadings)) {
      if (reading?.packet) {
        topicHashes[topic] = computePacketHash(reading.packet);
        if (reading.packet.hourKnown) {
          hasKnownHourPacket = true;
        }
      }
    }

    const canEnhance =
      wantEnhance &&
      Boolean(secret) &&
      reqCheck.data.birthInput.hourCertaintyMode !== 'UNKNOWN' &&
      hasKnownHourPacket &&
      Object.keys(topicHashes).length > 0;

    let responsePayload: Record<string, unknown>;
    if (canEnhance && secret) {
      const chartSha256 = computeChartSha256(topicHashes);
      const enhanceToken = signEnhanceToken({ chartSha256, topicHashes }, { secret });
      responsePayload = {
        ...result.bundle,
        groundedReadings,
        aiEnhancementAvailable: true,
        enhanceToken,
      };
    } else {
      responsePayload = {
        ...result.bundle,
        groundedReadings,
        aiEnhancementAvailable: false,
      };
    }

    const payloadBytes = Buffer.byteLength(JSON.stringify(responsePayload), 'utf8');
    emitReadingTelemetry(
      {
        requestId,
        route: '/api/chart/bundle',
        tierAttempted: 'deterministic',
        tierSucceeded: 'deterministic',
        cacheStatus: 'bypass',
        verifierOk: null,
        violationCodes: [],
        wasmColdStart,
        durationMs: Date.now() - startedAt,
        payloadBytes,
        rateLimitBackend,
      },
      groundedOptions?.telemetrySink,
    );

    return finish(jsonResponse(responsePayload));
  } catch {
    return finish(errorResponse(500, 'INTERNAL_ERROR', 'Không thể lập lá số từ dữ liệu đầu vào.'));
  }
}

export default {
  async fetch(request: Request): Promise<Response> {
    return handleChartBundleRequest(request);
  },
};
