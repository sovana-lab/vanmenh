import { errorResponse, getClientIp } from './http.js';

const buckets = new Map<string, number[]>();

function readPositiveIntEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (Number.isInteger(parsed) && parsed > 0) return parsed;
  return fallback;
}

const MAX_BUCKETS = 5000;
const EVICT_TARGET_BUCKETS = 4000;
const DEFAULT_UPSTASH_TIMEOUT_MS = 1500;

export function resetRateLimitStore(): void {
  buckets.clear();
}

export function getRateLimitBucketCount(): number {
  return buckets.size;
}

export interface RateLimitOptions {
  maxRequests?: number;
  windowMs?: number;
  envMaxKey?: string;
  envWindowKey?: string;
  subjectKey?: string;
  extraHeaders?: Readonly<Record<string, string>>;
}

export interface RateLimitEvaluation {
  limited: Response | null;
  limit: number;
  remaining: number;
  retryAfterSec: number;
}

function resolveRateLimitConfig(
  request: Request,
  routeKey: string,
  options?: RateLimitOptions,
): { maxRequests: number; windowMs: number; key: string } {
  const maxRequests = readPositiveIntEnv(
    options?.envMaxKey ?? 'RATE_LIMIT_MAX',
    options?.maxRequests ?? 60,
  );
  const windowMs = readPositiveIntEnv(
    options?.envWindowKey ?? 'RATE_LIMIT_WINDOW_MS',
    options?.windowMs ?? 60_000,
  );
  const key = options?.subjectKey ?? `${getClientIp(request)}:${routeKey}`;
  return { maxRequests, windowMs, key };
}

function buildRateLimitedEvaluation(
  maxRequests: number,
  retryAfterSec: number,
  extraHeaders?: Readonly<Record<string, string>>,
): RateLimitEvaluation {
  return {
    limited: errorResponse(
      429,
      'RATE_LIMITED',
      'Quá nhiều yêu cầu trong thời gian ngắn, vui lòng thử lại sau.',
      {
        'Retry-After': String(retryAfterSec),
        'X-RateLimit-Limit': String(maxRequests),
        'X-RateLimit-Remaining': '0',
        ...(extraHeaders ?? {}),
      },
    ),
    limit: maxRequests,
    remaining: 0,
    retryAfterSec,
  };
}

export function evaluateRateLimit(
  request: Request,
  routeKey: string,
  options?: RateLimitOptions,
): RateLimitEvaluation {
  const { maxRequests, windowMs, key } = resolveRateLimitConfig(request, routeKey, options);
  const now = Date.now();
  const windowStart = now - windowMs;

  if (buckets.size > MAX_BUCKETS) {
    for (const [bKey, hits] of buckets.entries()) {
      const active = hits.filter((ts) => ts > windowStart);
      if (active.length === 0) {
        buckets.delete(bKey);
      } else {
        buckets.set(bKey, active);
      }
    }
    // ponytail: hard FIFO memory ceiling against distributed spoofed-IP floods within one active window
    if (buckets.size > MAX_BUCKETS) {
      for (const bKey of buckets.keys()) {
        buckets.delete(bKey);
        if (buckets.size <= EVICT_TARGET_BUCKETS) break;
      }
    }
  }

  const prevHits = buckets.get(key) ?? [];
  const activeHits = prevHits.filter((ts) => ts > windowStart);

  if (activeHits.length >= maxRequests) {
    const oldest = activeHits[0] ?? now;
    const retryAfterMs = Math.max(1000, oldest + windowMs - now);
    const retryAfterSec = Math.max(1, Math.ceil(retryAfterMs / 1000));
    buckets.set(key, activeHits);
    return buildRateLimitedEvaluation(maxRequests, retryAfterSec, options?.extraHeaders);
  }

  activeHits.push(now);
  buckets.set(key, activeHits);
  return {
    limited: null,
    limit: maxRequests,
    remaining: Math.max(0, maxRequests - activeHits.length),
    retryAfterSec: 0,
  };
}

export function checkRateLimit(
  request: Request,
  routeKey: string,
  options?: RateLimitOptions,
): Response | null {
  return evaluateRateLimit(request, routeKey, options).limited;
}

function getUpstashConfig(): { url: string; token: string; timeoutMs: number } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  const timeoutMs = readPositiveIntEnv('RATE_LIMIT_REDIS_TIMEOUT_MS', DEFAULT_UPSTASH_TIMEOUT_MS);
  return { url: url.replace(/\/+$/, ''), token, timeoutMs };
}

export async function evaluateRateLimitAsync(
  request: Request,
  routeKey: string,
  options?: RateLimitOptions,
): Promise<RateLimitEvaluation> {
  const upstash = getUpstashConfig();
  if (!upstash) {
    return evaluateRateLimit(request, routeKey, options);
  }

  const { maxRequests, windowMs, key } = resolveRateLimitConfig(request, routeKey, options);
  const now = Date.now();
  const windowId = Math.floor(now / windowMs);
  const redisKey = `vm:rl:${key}:${windowId}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), upstash.timeoutMs);

  try {
    const resp = await globalThis.fetch(`${upstash.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${upstash.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', redisKey],
        ['PEXPIRE', redisKey, String(windowMs)],
      ]),
      signal: controller.signal,
    });

    if (!resp.ok) {
      return evaluateRateLimit(request, routeKey, options);
    }

    const payload = (await resp.json()) as unknown;
    if (!Array.isArray(payload) || payload.length < 1) {
      return evaluateRateLimit(request, routeKey, options);
    }

    const first = payload[0] as { result?: unknown; error?: unknown } | null | undefined;
    if (!first || first.error !== undefined) {
      return evaluateRateLimit(request, routeKey, options);
    }

    const count = Number(first.result);
    if (!Number.isInteger(count) || count < 1) {
      return evaluateRateLimit(request, routeKey, options);
    }

    if (count > maxRequests) {
      const retryAfterMs = Math.max(1000, (windowId + 1) * windowMs - now);
      const retryAfterSec = Math.max(1, Math.ceil(retryAfterMs / 1000));
      return buildRateLimitedEvaluation(maxRequests, retryAfterSec, options?.extraHeaders);
    }

    return {
      limited: null,
      limit: maxRequests,
      remaining: Math.max(0, maxRequests - count),
      retryAfterSec: 0,
    };
  } catch {
    return evaluateRateLimit(request, routeKey, options);
  } finally {
    clearTimeout(timer);
  }
}

export async function checkRateLimitAsync(
  request: Request,
  routeKey: string,
  options?: RateLimitOptions,
): Promise<Response | null> {
  return (await evaluateRateLimitAsync(request, routeKey, options)).limited;
}
