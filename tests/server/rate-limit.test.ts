import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  checkRateLimit,
  checkRateLimitAsync,
  evaluateRateLimit,
  evaluateRateLimitAsync,
  getRateLimitBucketCount,
  resetRateLimitStore,
} from '../../api/_lib/rateLimit.js';

function makeReq(ip = '203.0.113.42'): Request {
  return new Request('https://vanmenh.app/api/health', {
    method: 'GET',
    headers: { 'x-forwarded-for': ip },
  });
}

describe('Durable Rate Limiting (Upstash Redis REST + In-Memory Fallback)', () => {
  const originalFetch = globalThis.fetch;
  const savedEnv: Record<string, string | undefined> = {};
  const envKeys = [
    'UPSTASH_REDIS_REST_URL',
    'UPSTASH_REDIS_REST_TOKEN',
    'RATE_LIMIT_REDIS_TIMEOUT_MS',
    'RATE_LIMIT_MAX',
    'RATE_LIMIT_WINDOW_MS',
  ];

  beforeEach(() => {
    for (const k of envKeys) {
      savedEnv[k] = process.env[k];
      delete process.env[k];
    }
    resetRateLimitStore();
    globalThis.fetch = originalFetch;
  });

  afterEach(() => {
    for (const k of envKeys) {
      if (savedEnv[k] === undefined) {
        delete process.env[k];
      } else {
        process.env[k] = savedEnv[k];
      }
    }
    resetRateLimitStore();
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('operates in normal in-memory mode when Upstash env vars are unset (sync & async)', async () => {
    const fetchSpy = vi.fn();
    globalThis.fetch = fetchSpy as unknown as typeof fetch;

    const req = makeReq('198.51.100.1');
    const r1 = await evaluateRateLimitAsync(req, 'test-mem', { maxRequests: 2, windowMs: 60_000 });
    expect(r1.limited).toBeNull();
    expect(r1.limit).toBe(2);
    expect(r1.remaining).toBe(1);

    const r2 = await checkRateLimitAsync(req, 'test-mem', { maxRequests: 2, windowMs: 60_000 });
    expect(r2).toBeNull();

    const r3 = await evaluateRateLimitAsync(req, 'test-mem', {
      maxRequests: 2,
      windowMs: 60_000,
      extraHeaders: { 'X-MCP-Tier': 'free' },
    });
    expect(r3.limited).not.toBeNull();
    expect(r3.limited?.status).toBe(429);
    expect(r3.limited?.headers.get('X-RateLimit-Limit')).toBe('2');
    expect(r3.limited?.headers.get('X-RateLimit-Remaining')).toBe('0');
    expect(r3.limited?.headers.get('X-MCP-Tier')).toBe('free');
    expect(Number(r3.limited?.headers.get('Retry-After'))).toBeGreaterThanOrEqual(1);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(getRateLimitBucketCount()).toBe(1);

    // Sync helpers remain backwards-compatible
    resetRateLimitStore();
    const s1 = evaluateRateLimit(req, 'test-sync', { maxRequests: 1, windowMs: 60_000 });
    expect(s1.limited).toBeNull();
    expect(s1.remaining).toBe(0);
    const s2 = checkRateLimit(req, 'test-sync', { maxRequests: 1, windowMs: 60_000 });
    expect(s2?.status).toBe(429);
  });

  it('uses Upstash Redis REST /pipeline for durable allow and 429 decisions', async () => {
    process.env.UPSTASH_REDIS_REST_URL = 'https://example-redis.upstash.io/';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'secret-upstash-token';

    let counter = 0;
    const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      counter += 1;
      expect(String(url)).toBe('https://example-redis.upstash.io/pipeline');
      expect(init?.method).toBe('POST');
      const headers = init?.headers as Record<string, string>;
      expect(headers.Authorization).toBe('Bearer secret-upstash-token');
      const commands = JSON.parse(String(init?.body)) as string[][];
      expect(commands).toHaveLength(2);
      expect(commands[0]?.[0]).toBe('INCR');
      expect(commands[0]?.[1]).toMatch(/^vm:rl:custom-subject:\d+$/);
      expect(commands[1]?.[0]).toBe('PEXPIRE');
      expect(commands[1]?.[2]).toBe('30000');

      return new Response(JSON.stringify([{ result: counter }, { result: 1 }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const req = makeReq('203.0.113.10');
    const opts = {
      maxRequests: 2,
      windowMs: 30_000,
      subjectKey: 'custom-subject',
      extraHeaders: { 'X-Custom-Header': 'ok' },
    };

    const e1 = await evaluateRateLimitAsync(req, 'chart-bundle', opts);
    expect(e1.limited).toBeNull();
    expect(e1.limit).toBe(2);
    expect(e1.remaining).toBe(1);

    const e2 = await evaluateRateLimitAsync(req, 'chart-bundle', opts);
    expect(e2.limited).toBeNull();
    expect(e2.remaining).toBe(0);

    const e3 = await evaluateRateLimitAsync(req, 'chart-bundle', opts);
    expect(e3.limited).not.toBeNull();
    expect(e3.limited?.status).toBe(429);
    expect(e3.limited?.headers.get('X-RateLimit-Limit')).toBe('2');
    expect(e3.limited?.headers.get('X-RateLimit-Remaining')).toBe('0');
    expect(e3.limited?.headers.get('X-Custom-Header')).toBe('ok');
    expect(e3.retryAfterSec).toBeGreaterThanOrEqual(1);
    const body = (await e3.limited?.json()) as { error?: { code?: string } };
    expect(body.error?.code).toBe('RATE_LIMITED');

    // Did not touch in-memory buckets while Upstash succeeded
    expect(getRateLimitBucketCount()).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('falls back gracefully to in-memory Map on network failure or HTTP 5xx from Upstash', async () => {
    process.env.UPSTASH_REDIS_REST_URL = 'https://unreachable.upstash.io';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'secret-token';

    globalThis.fetch = vi.fn(async () => {
      throw new Error('ECONNREFUSED');
    }) as unknown as typeof fetch;

    const req = makeReq('198.51.100.77');
    const r1 = await evaluateRateLimitAsync(req, 'fallback-net', { maxRequests: 1, windowMs: 60_000 });
    expect(r1.limited).toBeNull();
    expect(getRateLimitBucketCount()).toBe(1);

    // Second call with HTTP 503 also falls back to the same in-memory bucket -> 429
    globalThis.fetch = vi.fn(async () => new Response('Service Unavailable', { status: 503 })) as unknown as typeof fetch;
    const r2 = await evaluateRateLimitAsync(req, 'fallback-net', { maxRequests: 1, windowMs: 60_000 });
    expect(r2.limited?.status).toBe(429);
  });

  it('falls back gracefully to in-memory Map when Upstash request times out or returns Redis error', async () => {
    process.env.UPSTASH_REDIS_REST_URL = 'https://slow.upstash.io';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'secret-token';
    process.env.RATE_LIMIT_REDIS_TIMEOUT_MS = '30';

    globalThis.fetch = vi.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        }),
    ) as unknown as typeof fetch;

    const req = makeReq('198.51.100.88');
    const r1 = await evaluateRateLimitAsync(req, 'fallback-timeout', { maxRequests: 2, windowMs: 60_000 });
    expect(r1.limited).toBeNull();
    expect(r1.remaining).toBe(1);
    expect(getRateLimitBucketCount()).toBe(1);

    // Malformed / Redis error payload also falls back cleanly
    globalThis.fetch = vi.fn(
      async () =>
        new Response(JSON.stringify([{ error: 'WRONGTYPE Operation against a key' }]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
    ) as unknown as typeof fetch;

    const r2 = await evaluateRateLimitAsync(req, 'fallback-timeout', { maxRequests: 2, windowMs: 60_000 });
    expect(r2.limited).toBeNull();
    expect(r2.remaining).toBe(0);

    const r3 = await checkRateLimitAsync(req, 'fallback-timeout', { maxRequests: 2, windowMs: 60_000 });
    expect(r3?.status).toBe(429);
  });
});
