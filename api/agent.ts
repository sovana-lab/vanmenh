import {
  AGENT_CORS_HEADERS,
  buildAgentManifest,
  executeAgentOracleAction,
  renderAgentMarkdown,
} from './_lib/agentOracle.js';
import { ensureServerDataReady } from './_lib/data.js';
import {
  API_SECURITY_HEADERS,
  errorResponse,
  jsonResponse,
  readJsonBody,
} from './_lib/http.js';
import { handleRemoteMcp } from './_lib/mcpRemote.js';
import { checkRateLimitAsync } from './_lib/rateLimit.js';

const AGENT_LIMIT_OPTS = {
  envMaxKey: 'AGENT_RATE_LIMIT_MAX',
  maxRequests: 25,
  extraHeaders: AGENT_CORS_HEADERS,
} as const;

export default {
  async fetch(request: Request): Promise<Response> {
    const reqUrl = new URL(request.url);
    if (reqUrl.pathname === '/api/mcp' || reqUrl.searchParams.get('__mcp') === '1') {
      return handleRemoteMcp(request);
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          ...AGENT_CORS_HEADERS,
          'Cache-Control': 'no-store, max-age=0',
          'X-Content-Type-Options': 'nosniff',
          'X-Frame-Options': 'DENY',
          'Referrer-Policy': 'no-referrer',
          'X-Robots-Tag': 'noindex, nofollow',
        },
      });
    }

    if (request.method === 'GET' || request.method === 'HEAD') {
      const limited = await checkRateLimitAsync(request, 'agent-manifest', AGENT_LIMIT_OPTS);
      if (limited) return limited;
      const manifestHeaders = {
        ...AGENT_CORS_HEADERS,
        'Cache-Control': 'public, max-age=3600, stale-while-revalidate=86400',
      };
      if (request.method === 'HEAD') {
        const headers = new Headers(API_SECURITY_HEADERS);
        for (const [k, v] of Object.entries(manifestHeaders)) {
          headers.set(k, v);
        }
        return new Response(null, { status: 200, headers });
      }
      return jsonResponse(buildAgentManifest(), 200, manifestHeaders);
    }

    if (request.method !== 'POST') {
      return errorResponse(
        405,
        'METHOD_NOT_ALLOWED',
        'Unsupported HTTP method. Allowed: GET, HEAD, POST, OPTIONS.',
        {
          Allow: 'GET, HEAD, POST, OPTIONS',
          ...AGENT_CORS_HEADERS,
        },
      );
    }

    const limited = await checkRateLimitAsync(request, 'agent-oracle', AGENT_LIMIT_OPTS);
    if (limited) return limited;

    const rawBody = await readJsonBody(request, 16 * 1024);
    if ('response' in rawBody) {
      const cloned = new Response(rawBody.response.body, {
        status: rawBody.response.status,
        headers: new Headers(rawBody.response.headers),
      });
      for (const [k, v] of Object.entries(AGENT_CORS_HEADERS)) {
        cloned.headers.set(k, v);
      }
      return cloned;
    }

    try {
      await ensureServerDataReady();
      const result = executeAgentOracleAction(rawBody.data);
      if ('code' in result) {
        return errorResponse(result.status, result.code, result.message, AGENT_CORS_HEADERS);
      }

      const accept = request.headers.get('accept') ?? '';
      const wantsMarkdown =
        rawBody.data.format === 'markdown' || accept.toLowerCase().includes('text/markdown');

      if (wantsMarkdown) {
        const headers = new Headers(API_SECURITY_HEADERS);
        headers.set('Content-Type', 'text/markdown; charset=utf-8');
        for (const [k, v] of Object.entries(AGENT_CORS_HEADERS)) {
          headers.set(k, v);
        }
        return new Response(renderAgentMarkdown(result), { status: 200, headers });
      }

      return jsonResponse(result.payload, 200, AGENT_CORS_HEADERS);
    } catch {
      return errorResponse(
        500,
        'INTERNAL_ERROR',
        'Unable to compute deterministic oracle result.',
        AGENT_CORS_HEADERS,
      );
    }
  },
};
