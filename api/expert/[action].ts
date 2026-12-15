import {
  GROUNDED_READING_TOPICS,
  type GroundedReadingTopic,
} from '../../shared/groundedReadingTypes.js';
import { computeServerChartBundle } from '../_lib/bundle.js';
import { ensureServerDataReady } from '../_lib/data.js';
import {
  buildGroundedDeepReadPrompt,
  handleExpertDeepReadBody,
  type BuildGroundedPromptOptions,
  type GroundedDeepReadPrompt,
  type GroundedVerifiedCitation,
} from '../_lib/deepRead.js';
import { computeServerExpertAsk } from '../_lib/expertQa.js';
import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from '../_lib/http.js';
import { checkRateLimitAsync } from '../_lib/rateLimit.js';
import {
  synthesizeGroundedTopicReading,
  type ReadingModelClient,
} from '../_lib/readingAgent.js';
import type { ReadingSourceRetriever } from '../_lib/readingSourceRetriever.js';
import { validateChartBundleBody, validateExpertAskBody } from '../_lib/validation.js';

export {
  buildGroundedDeepReadPrompt,
  type BuildGroundedPromptOptions,
  type GroundedDeepReadPrompt,
  type GroundedVerifiedCitation,
};

export interface GroundedReadingHandlerDeps {
  readonly retriever?: ReadingSourceRetriever | undefined;
  readonly modelClient?: ReadingModelClient | undefined;
}

const ALLOWED_GROUNDED_TOPICS: ReadonlySet<string> = new Set(GROUNDED_READING_TOPICS);

function parseGroundedReadingTopic(raw: unknown): GroundedReadingTopic | null {
  if (raw === undefined || raw === null || raw === '') return 'phu-the';
  if (typeof raw === 'string' && ALLOWED_GROUNDED_TOPICS.has(raw)) {
    return raw as GroundedReadingTopic;
  }
  return null;
}

export async function handleGroundedReadingBody(
  rawBody: Record<string, unknown>,
  deps?: GroundedReadingHandlerDeps,
): Promise<Response> {
  const topic = parseGroundedReadingTopic(rawBody.topic);
  if (!topic) {
    return errorResponse(
      400,
      'VALIDATION_ERROR',
      "Trường 'topic' chỉ hỗ trợ 'ban-than', 'nghe-nghiep', 'tai-dien', 'phu-the' hoặc 'theo-nam'.",
    );
  }

  const reqCheck = validateChartBundleBody(rawBody);
  if ('response' in reqCheck) return reqCheck.response;

  try {
    await ensureServerDataReady();
    const computed = computeServerChartBundle(reqCheck.data);
    if ('message' in computed) {
      return errorResponse(400, 'VALIDATION_ERROR', computed.message);
    }
    const reading = await synthesizeGroundedTopicReading(computed.bundle, topic, {
      retriever: deps?.retriever,
      modelClient: deps?.modelClient,
      hourCertaintyMode: reqCheck.data.birthInput.hourCertaintyMode,
    });
    return jsonResponse({
      ok: true,
      topic,
      mode: reading.mode,
      verified: reading.verified,
      ...(reading.fallbackReason ? { fallbackReason: reading.fallbackReason } : {}),
      reading,
    });
  } catch {
    return errorResponse(
      500,
      'INTERNAL_ERROR',
      'Không thể tổng hợp bài đọc có kiểm chứng từ dữ liệu đầu vào.',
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
    const action = extractExpertAction(request.url);
    if (!action || (action !== 'ask' && action !== 'deep-read' && action !== 'reading-agent')) {
      return errorResponse(404, 'NOT_FOUND', `Unknown expert action: ${action ?? '(missing)'}.`);
    }

    if (request.method !== 'POST') {
      return methodNotAllowed(['POST']);
    }
    const originErr = enforceSameOriginForWebUi(request);
    if (originErr) return originErr;
    const limited = await checkRateLimitAsync(request, `expert-${action}`);
    if (limited) return limited;

    const bodyCheck = await readJsonBody(request, 32 * 1024);
    if ('response' in bodyCheck) return bodyCheck.response;

    if (action === 'deep-read') {
      return handleExpertDeepReadBody(bodyCheck.data);
    }

    if (action === 'reading-agent') {
      return handleGroundedReadingBody(bodyCheck.data);
    }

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
