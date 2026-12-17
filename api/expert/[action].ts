import {
  GROUNDED_READING_TOPICS,
  type GroundedReadingTopic,
  type ReadingEvidencePacket,
} from '../../shared/groundedReadingTypes.js';
import { computeServerChartBundle } from '../_lib/bundle.js';
import {
  ensureGeoTimeReady,
  ensureKernelReady,
  ensureServerDataReady,
  ensureSolverReady,
  getDataAssetLoadState,
} from '../_lib/data.js';
import { computePacketHash, verifyEnhanceToken } from '../_lib/enhanceToken.js';
import { computeServerExpertAsk } from '../_lib/expertQa.js';
import type { GeminiReadingClient } from '../_lib/geminiReadingClient.js';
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
  enhanceChapterReadingV2,
  synthesizeGroundedTopicReading,
  type ReadingModelClient,
} from '../_lib/readingAgent.js';
import {
  buildReadingEvidencePacket,
  findForbiddenPiiKeys,
} from '../_lib/readingEvidenceBuilder.js';
import {
  retrieveVerifiedSupportingExcerptsSync,
  type ReadingSourceRetriever,
} from '../_lib/readingSourceRetriever.js';
import {
  attachRequestIdHeader,
  createRequestId,
  emitReadingTelemetry,
} from '../_lib/telemetry.js';
import type { UpstashCallOptions } from '../_lib/upstashRest.js';
import { validateChartBundleBody, validateExpertAskBody } from '../_lib/validation.js';

export interface GroundedReadingHandlerDeps {
  readonly retriever?: ReadingSourceRetriever | undefined;
  readonly modelClient?: ReadingModelClient | undefined;
  readonly geminiClient?: GeminiReadingClient | undefined;
  readonly enhanceTokenSecret?: string | undefined;
  readonly cacheOptions?: UpstashCallOptions | undefined;
  readonly budgetOptions?: { readonly limit?: number | undefined; readonly now?: Date | undefined } | undefined;
  readonly allowLiveLlm?: boolean | undefined;
  readonly requestId?: string | undefined;
  readonly telemetrySink?: ((line: string) => void) | undefined;
  readonly rateLimitBackend?: 'upstash' | 'memory' | undefined;
}

const ALLOWED_GROUNDED_TOPICS: ReadonlySet<string> = new Set(GROUNDED_READING_TOPICS);

function parseGroundedReadingTopic(raw: unknown, allowDefault = true): GroundedReadingTopic | null {
  if (allowDefault && (raw === undefined || raw === null || raw === '')) return 'phu-the';
  if (typeof raw === 'string' && ALLOWED_GROUNDED_TOPICS.has(raw)) {
    return raw as GroundedReadingTopic;
  }
  return null;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function enhanceTokenErrorResponse(code: string, requestId: string): Response {
  const isForbidden =
    code === 'topic_mismatch' ||
    code === 'packet_hash_mismatch' ||
    code === 'pii_detected';
  return attachRequestIdHeader(
    errorResponse(
      isForbidden ? 403 : 401,
      isForbidden ? 'FORBIDDEN' : 'UNAUTHORIZED',
      `Xác thực enhanceToken không hợp lệ (${code}).`,
    ),
    requestId,
  );
}

async function handleTokenAuthenticatedEnhancement(
  rawBody: Record<string, unknown>,
  deps?: GroundedReadingHandlerDeps,
): Promise<Response> {
  const startedAt = Date.now();
  const requestId = deps?.requestId ?? createRequestId();
  const wasmColdStart = !getDataAssetLoadState().kernel;
  const rateLimitBackend = deps?.rateLimitBackend ?? getActiveRateLimitBackend();

  const topic = parseGroundedReadingTopic(rawBody.topic, false);
  if (!topic) {
    return attachRequestIdHeader(
      errorResponse(
        400,
        'VALIDATION_ERROR',
        "Trường 'topic' chỉ hỗ trợ 'ban-than', 'nghe-nghiep', 'tai-dien', 'phu-the' hoặc 'theo-nam'.",
      ),
      requestId,
    );
  }

  const rawToken = typeof rawBody.enhanceToken === 'string' ? rawBody.enhanceToken.trim() : '';
  const hasInlinePacket = rawBody.packet !== undefined && rawBody.packet !== null;
  let packet: ReadingEvidencePacket;

  if (hasInlinePacket) {
    if (!isPlainObject(rawBody.packet) || rawBody.packet.topic !== topic) {
      return attachRequestIdHeader(
        errorResponse(
          400,
          'VALIDATION_ERROR',
          "Trường 'packet' phải là ReadingEvidencePacket hợp lệ khớp với 'topic'.",
        ),
        requestId,
      );
    }

    const piiHits = findForbiddenPiiKeys(rawBody.packet, 'packet');
    if (piiHits.length > 0) {
      return attachRequestIdHeader(
        errorResponse(
          400,
          'VALIDATION_ERROR',
          'Gói bằng chứng nâng cấp AI không được chứa thông tin định danh cá nhân (PII).',
        ),
        requestId,
      );
    }

    if (!rawToken) {
      return attachRequestIdHeader(
        errorResponse(401, 'UNAUTHORIZED', 'Thiếu mã xác thực nâng cấp AI (enhanceToken).'),
        requestId,
      );
    }

    packet = rawBody.packet as unknown as ReadingEvidencePacket;
  } else {
    if (!isPlainObject(rawBody.birthInput)) {
      return attachRequestIdHeader(
        errorResponse(
          400,
          'VALIDATION_ERROR',
          "Trường 'packet' phải là ReadingEvidencePacket hợp lệ khớp với 'topic', hoặc cung cấp 'birthInput' hợp lệ để tái dựng gói bằng chứng.",
        ),
        requestId,
      );
    }

    if (!rawToken) {
      return attachRequestIdHeader(
        errorResponse(401, 'UNAUTHORIZED', 'Thiếu mã xác thực nâng cấp AI (enhanceToken).'),
        requestId,
      );
    }

    // Verify token signature, expiry, Zero-PII claims, and topic before running WASM synthesis.
    const preCheck = verifyEnhanceToken(rawToken, {
      secret: deps?.enhanceTokenSecret,
      expectedTopic: topic,
    });
    if (!preCheck.ok) {
      return enhanceTokenErrorResponse(preCheck.code, requestId);
    }

    const rebuildBody: Record<string, unknown> = {
      birthInput: rawBody.birthInput,
      ...(rawBody.rectAnswers !== undefined ? { rectAnswers: rawBody.rectAnswers } : {}),
      ...(rawBody.rectStatus !== undefined ? { rectStatus: rawBody.rectStatus } : {}),
    };
    const reqCheck = validateChartBundleBody(rebuildBody);
    if ('response' in reqCheck) {
      return attachRequestIdHeader(reqCheck.response, requestId);
    }

    try {
      await Promise.all([ensureGeoTimeReady(), ensureKernelReady(), ensureSolverReady()]);
      const computed = computeServerChartBundle(reqCheck.data);
      if ('message' in computed) {
        return attachRequestIdHeader(
          errorResponse(400, 'VALIDATION_ERROR', computed.message),
          requestId,
        );
      }
      packet = buildReadingEvidencePacket(computed.bundle, topic, {
        hourCertaintyMode: reqCheck.data.birthInput.hourCertaintyMode,
      });
    } catch {
      emitReadingTelemetry(
        {
          requestId,
          route: '/api/expert/reading-agent',
          topic,
          tierAttempted: 'gemini_v2',
          tierSucceeded: 'error',
          cacheStatus: 'bypass',
          verifierOk: null,
          violationCodes: ['internal_error'],
          wasmColdStart,
          durationMs: Date.now() - startedAt,
          rateLimitBackend,
        },
        deps?.telemetrySink,
      );
      return attachRequestIdHeader(
        errorResponse(
          500,
          'INTERNAL_ERROR',
          'Không thể tái dựng gói bằng chứng từ dữ liệu đầu vào.',
        ),
        requestId,
      );
    }

    const piiHits = findForbiddenPiiKeys(packet, 'packet');
    if (piiHits.length > 0) {
      return attachRequestIdHeader(
        errorResponse(
          400,
          'VALIDATION_ERROR',
          'Gói bằng chứng nâng cấp AI không được chứa thông tin định danh cá nhân (PII).',
        ),
        requestId,
      );
    }
  }

  const packetHash = computePacketHash(packet);
  const tokenCheck = verifyEnhanceToken(rawToken, {
    secret: deps?.enhanceTokenSecret,
    expectedTopic: topic,
    expectedPacketHash: packetHash,
  });

  if (!tokenCheck.ok) {
    return enhanceTokenErrorResponse(tokenCheck.code, requestId);
  }

  // Derive supporting excerpts strictly server-side (ignore client-supplied excerpts to prevent CWE-1427 cache poisoning)
  const allowedSourceIds = Array.isArray(packet.allowedSourceIds)
    ? packet.allowedSourceIds.filter((id): id is string => typeof id === 'string')
    : [];
  const supportingExcerpts = retrieveVerifiedSupportingExcerptsSync({
    topic,
    sourceIds: allowedSourceIds,
    hourKnown: Boolean(packet.hourKnown),
  });

  try {
    const result = await enhanceChapterReadingV2({
      packet,
      supportingExcerpts,
      modelClient: deps?.geminiClient,
      cacheOptions: deps?.cacheOptions,
      budgetOptions: deps?.budgetOptions,
      allowLiveLlm: deps?.allowLiveLlm,
    });

    const responsePayload = {
      ok: true as const,
      topic: result.topic,
      mode: result.mode,
      verified: result.verified,
      cacheStatus: result.cacheStatus,
      ...(result.fallbackReason ? { fallbackReason: result.fallbackReason } : {}),
      ...(result.enhancement ? { enhancement: result.enhancement } : {}),
    };

    const payloadBytes = Buffer.byteLength(JSON.stringify(responsePayload), 'utf8');
    emitReadingTelemetry(
      {
        requestId,
        route: '/api/expert/reading-agent',
        topic: result.topic,
        packetHash: result.packetHash,
        tierAttempted: result.tierAttempted,
        tierSucceeded: result.tierSucceeded,
        cacheStatus: result.cacheStatus,
        verifierOk: result.verifierOk,
        violationCodes: result.violationCodes,
        wasmColdStart,
        durationMs: Date.now() - startedAt,
        payloadBytes,
        rateLimitBackend,
      },
      deps?.telemetrySink,
    );

    return attachRequestIdHeader(jsonResponse(responsePayload), requestId);
  } catch {
    emitReadingTelemetry(
      {
        requestId,
        route: '/api/expert/reading-agent',
        topic,
        packetHash,
        tierAttempted: 'gemini_v2',
        tierSucceeded: 'error',
        cacheStatus: 'bypass',
        verifierOk: null,
        violationCodes: ['internal_error'],
        wasmColdStart,
        durationMs: Date.now() - startedAt,
        rateLimitBackend,
      },
      deps?.telemetrySink,
    );
    return attachRequestIdHeader(
      errorResponse(
        500,
        'INTERNAL_ERROR',
        'Không thể thực hiện nâng cấp diễn giải AI có kiểm chứng.',
      ),
      requestId,
    );
  }
}

export async function handleGroundedReadingBody(
  rawBody: Record<string, unknown>,
  deps?: GroundedReadingHandlerDeps,
): Promise<Response> {
  if ('enhanceToken' in rawBody) {
    return handleTokenAuthenticatedEnhancement(rawBody, deps);
  }

  const startedAt = Date.now();
  const requestId = deps?.requestId ?? createRequestId();
  const wasmColdStart = !getDataAssetLoadState().kernel;
  const rateLimitBackend = deps?.rateLimitBackend ?? getActiveRateLimitBackend();

  const topic = parseGroundedReadingTopic(rawBody.topic, true);
  if (!topic) {
    return attachRequestIdHeader(
      errorResponse(
        400,
        'VALIDATION_ERROR',
        "Trường 'topic' chỉ hỗ trợ 'ban-than', 'nghe-nghiep', 'tai-dien', 'phu-the' hoặc 'theo-nam'.",
      ),
      requestId,
    );
  }

  const reqCheck = validateChartBundleBody(rawBody);
  if ('response' in reqCheck) {
    return attachRequestIdHeader(reqCheck.response, requestId);
  }

  try {
    await Promise.all([ensureGeoTimeReady(), ensureKernelReady(), ensureSolverReady()]);
    const computed = computeServerChartBundle(reqCheck.data);
    if ('message' in computed) {
      return attachRequestIdHeader(
        errorResponse(400, 'VALIDATION_ERROR', computed.message),
        requestId,
      );
    }
    const reading = await synthesizeGroundedTopicReading(computed.bundle, topic, {
      retriever: deps?.retriever,
      modelClient: deps?.modelClient,
      hourCertaintyMode: reqCheck.data.birthInput.hourCertaintyMode,
    });
    const responsePayload = {
      ok: true as const,
      topic,
      mode: reading.mode,
      verified: reading.verified,
      ...(reading.fallbackReason ? { fallbackReason: reading.fallbackReason } : {}),
      reading,
    };
    const payloadBytes = Buffer.byteLength(JSON.stringify(responsePayload), 'utf8');
    emitReadingTelemetry(
      {
        requestId,
        route: '/api/expert/reading-agent',
        topic,
        packetHash: computePacketHash(reading.packet),
        tierAttempted: 'deterministic',
        tierSucceeded: 'deterministic',
        cacheStatus: 'bypass',
        verifierOk: reading.verified,
        violationCodes: reading.verificationViolations ?? [],
        wasmColdStart,
        durationMs: Date.now() - startedAt,
        payloadBytes,
        rateLimitBackend,
      },
      deps?.telemetrySink,
    );
    return attachRequestIdHeader(jsonResponse(responsePayload), requestId);
  } catch {
    emitReadingTelemetry(
      {
        requestId,
        route: '/api/expert/reading-agent',
        topic,
        tierAttempted: 'deterministic',
        tierSucceeded: 'error',
        cacheStatus: 'bypass',
        verifierOk: null,
        violationCodes: ['internal_error'],
        wasmColdStart,
        durationMs: Date.now() - startedAt,
        rateLimitBackend,
      },
      deps?.telemetrySink,
    );
    return attachRequestIdHeader(
      errorResponse(
        500,
        'INTERNAL_ERROR',
        'Không thể tổng hợp bài đọc có kiểm chứng từ dữ liệu đầu vào.',
      ),
      requestId,
    );
  }
}

function extractExpertAction(requestUrl: string): string | null {
  try {
    const url = new URL(requestUrl);
    const match = /^\/api\/expert\/([^/]+)\/?$/.exec(url.pathname);
    if (!match) return null;
    const segment = match[1]!;
    if (segment === '[action]') {
      const q = url.searchParams.get('action')?.trim().toLowerCase();
      return q || null;
    }
    return segment.toLowerCase();
  } catch {
    return null;
  }
}

export default {
  async fetch(request: Request): Promise<Response> {
    const requestId = createRequestId();
    const action = extractExpertAction(request.url);
    if (!action || (action !== 'ask' && action !== 'reading-agent')) {
      const safeAction = String(action ?? '').replace(/[^\w-]/g, '').slice(0, 40) || '(missing)';
      return attachRequestIdHeader(
        errorResponse(404, 'NOT_FOUND', `Unknown expert action: ${safeAction}.`),
        requestId,
      );
    }

    if (request.method !== 'POST') {
      return attachRequestIdHeader(methodNotAllowed(['POST']), requestId);
    }
    const originErr = enforceSameOriginForWebUi(request);
    if (originErr) return attachRequestIdHeader(originErr, requestId);

    const rateEval = await evaluateRateLimitAsync(request, `expert-${action}`);
    if (rateEval.limited) return attachRequestIdHeader(rateEval.limited, requestId);

    const maxBodyBytes = action === 'reading-agent' ? 128 * 1024 : 32 * 1024;
    const bodyCheck = await readJsonBody(request, maxBodyBytes);
    if ('response' in bodyCheck) return attachRequestIdHeader(bodyCheck.response, requestId);

    if (action === 'reading-agent') {
      return handleGroundedReadingBody(bodyCheck.data, {
        requestId,
        rateLimitBackend: rateEval.backend ?? getActiveRateLimitBackend(),
      });
    }

    const reqCheck = validateExpertAskBody(bodyCheck.data);
    if ('response' in reqCheck) return attachRequestIdHeader(reqCheck.response, requestId);

    try {
      await ensureServerDataReady();
      const result = computeServerExpertAsk(reqCheck.data);
      if ('message' in result) {
        return attachRequestIdHeader(
          errorResponse(400, 'VALIDATION_ERROR', result.message),
          requestId,
        );
      }
      return attachRequestIdHeader(jsonResponse({ ok: true, answer: result.answer }), requestId);
    } catch {
      return attachRequestIdHeader(
        errorResponse(
          500,
          'INTERNAL_ERROR',
          'Không thể tổng hợp lời luận chuyên gia từ dữ liệu đầu vào.',
        ),
        requestId,
      );
    }
  },
};
