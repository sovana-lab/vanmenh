import { errorResponse, getClientIp } from './http.js';

const buckets = new Map<string, number[]>();

function readPositiveIntEnv(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const parsed = Number(raw);
  if (Number.isInteger(parsed) && parsed > 0) return parsed;
  return fallback;
}

export function resetRateLimitStore(): void {
  buckets.clear();
}

export function checkRateLimit(request: Request, routeKey: string): Response | null {
  const maxRequests = readPositiveIntEnv('RATE_LIMIT_MAX', 60);
  const windowMs = readPositiveIntEnv('RATE_LIMIT_WINDOW_MS', 60_000);
  const now = Date.now();
  const windowStart = now - windowMs;
  const clientIp = getClientIp(request);
  const key = `${clientIp}:${routeKey}`;

  if (buckets.size > 5000) {
    for (const [bKey, hits] of buckets.entries()) {
      const active = hits.filter((ts) => ts > windowStart);
      if (active.length === 0) {
        buckets.delete(bKey);
      } else {
        buckets.set(bKey, active);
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
      { 'Retry-After': String(retryAfterSec) },
    );
  }

  activeHits.push(now);
  buckets.set(key, activeHits);
  return null;
}
