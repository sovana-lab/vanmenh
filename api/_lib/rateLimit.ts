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
  extraHeaders?: Readonly<Record<string, string>>;
}

export function checkRateLimit(
  request: Request,
  routeKey: string,
  options?: RateLimitOptions,
): Response | null {
  const maxRequests = readPositiveIntEnv(
    options?.envMaxKey ?? 'RATE_LIMIT_MAX',
    options?.maxRequests ?? 60,
  );
  const windowMs = readPositiveIntEnv(
    options?.envWindowKey ?? 'RATE_LIMIT_WINDOW_MS',
    options?.windowMs ?? 60_000,
  );
  const now = Date.now();
  const windowStart = now - windowMs;
  const clientIp = getClientIp(request);
  const key = `${clientIp}:${routeKey}`;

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
    return errorResponse(
      429,
      'RATE_LIMITED',
      'Quá nhiều yêu cầu trong thời gian ngắn, vui lòng thử lại sau.',
      {
        'Retry-After': String(retryAfterSec),
        ...(options?.extraHeaders ?? {}),
      },
    );
  }

  activeHits.push(now);
  buckets.set(key, activeHits);
  return null;
}
