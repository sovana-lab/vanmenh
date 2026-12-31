import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ENHANCE_TOKEN_TTL_SEC,
  canonicalizeForHash,
  computeChartSha256,
  computePacketHash,
  getEnhanceTokenSecret,
  signEnhanceToken,
  verifyEnhanceToken,
} from '../../api/_lib/enhanceToken.js';
import { computePacketHash as computeSharedPacketHash } from '../../shared/engine/composer/discourseComposer.js';
import { jsonResponse } from '../../api/_lib/http.js';
import {
  evaluateRateLimitAsync,
  getActiveRateLimitBackend,
  resetRateLimitStore,
} from '../../api/_lib/rateLimit.js';
import { findForbiddenPiiKeys } from '../../api/_lib/readingEvidenceBuilder.js';
import {
  attachRequestIdHeader,
  createRequestId,
  emitReadingTelemetry,
  type ReadingTelemetryEvent,
} from '../../api/_lib/telemetry.js';
import {
  DEFAULT_UPSTASH_TIMEOUT_MS,
  getUpstashRestConfig,
  isUpstashConfigured,
  upstashGet,
  upstashIncrWithExpire,
  upstashPipeline,
  upstashSetEx,
} from '../../api/_lib/upstashRest.js';

describe('Task 1 Infra: Lazy Data Loaders, Upstash REST, Telemetry & HMAC enhanceToken', () => {
  const originalFetch = globalThis.fetch;
  const savedEnv: Record<string, string | undefined> = {};
  const envKeys = [
    'UPSTASH_REDIS_REST_URL',
    'UPSTASH_REDIS_REST_TOKEN',
    'UPSTASH_REDIS_TIMEOUT_MS',
    'RATE_LIMIT_REDIS_TIMEOUT_MS',
    'ENHANCE_TOKEN_SECRET',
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

  describe('Lazy Data Loaders (api/_lib/data.ts)', () => {
    it('loads geoTime and kernel lazily without parsing kb/vanmenh_rules.json or question_bank.json, while ensureServerDataReady loads all 6 assets', async () => {
      vi.resetModules();
      const dataMod = await import('../../api/_lib/data.js');

      expect(dataMod.getDataAssetLoadState()).toEqual({
        geoTime: false,
        kernel: false,
        solver: false,
        kbRules: false,
        rectification: false,
        zhouyi: false,
      });

      await dataMod.ensureGeoTimeReady();
      expect(dataMod.getDataAssetLoadState()).toEqual({
        geoTime: true,
        kernel: false,
        solver: false,
        kbRules: false,
        rectification: false,
        zhouyi: false,
      });

      await dataMod.ensureKernelReady();
      expect(dataMod.getDataAssetLoadState()).toEqual({
        geoTime: true,
        kernel: true,
        solver: false,
        kbRules: false,
        rectification: false,
        zhouyi: false,
      });

      await dataMod.ensureSolverReady();
      expect(dataMod.getDataAssetLoadState()).toEqual({
        geoTime: true,
        kernel: true,
        solver: true,
        kbRules: false,
        rectification: false,
        zhouyi: false,
      });

      // Full backward compatibility
      await dataMod.ensureServerDataReady();
      expect(dataMod.getDataAssetLoadState()).toEqual({
        geoTime: true,
        kernel: true,
        solver: true,
        kbRules: true,
        rectification: true,
        zhouyi: true,
      });

      expect(dataMod.getKbRules().length).toBeGreaterThan(0);
      expect(dataMod.getInvariantNonZiweiKbRules().length).toBeGreaterThan(0);
      expect(dataMod.getKbRuleMap().size).toBeGreaterThan(0);
      expect(dataMod.getRectificationQuestions().length).toBeGreaterThan(0);
      expect(dataMod.getZhouyiHexagramMap().size).toBe(64);
    });
  });

  describe('Shared Upstash REST Helper & Rate Limit Backend', () => {
    it('reports unconfigured state cleanly and defaults timeout to 1500 ms', () => {
      expect(DEFAULT_UPSTASH_TIMEOUT_MS).toBe(1500);
      expect(isUpstashConfigured()).toBe(false);
      expect(getUpstashRestConfig()).toBeNull();
      expect(getActiveRateLimitBackend()).toBe('memory');

      process.env.UPSTASH_REDIS_REST_URL = 'http://insecure.upstash.io';
      process.env.UPSTASH_REDIS_REST_TOKEN = 'tok-123';
      expect(isUpstashConfigured()).toBe(false);
      expect(getUpstashRestConfig()).toBeNull();
      expect(getActiveRateLimitBackend()).toBe('memory');

      process.env.UPSTASH_REDIS_REST_URL = 'not-a-valid-url';
      expect(isUpstashConfigured()).toBe(false);
      expect(getUpstashRestConfig()).toBeNull();

      process.env.UPSTASH_REDIS_REST_URL = 'https://cache.upstash.io///';
      process.env.UPSTASH_REDIS_REST_TOKEN = 'tok-123';
      expect(isUpstashConfigured()).toBe(true);
      expect(getActiveRateLimitBackend()).toBe('upstash');
      expect(getUpstashRestConfig()).toEqual({
        url: 'https://cache.upstash.io',
        token: 'tok-123',
        timeoutMs: 1500,
      });

      process.env.RATE_LIMIT_REDIS_TIMEOUT_MS = '900';
      expect(getUpstashRestConfig('RATE_LIMIT_REDIS_TIMEOUT_MS')).toEqual({
        url: 'https://cache.upstash.io',
        token: 'tok-123',
        timeoutMs: 900,
      });
    });

    it('supports pipeline GET, SET EX, and INCR + EXPIRE over mocked fetch', async () => {
      process.env.UPSTASH_REDIS_REST_URL = 'https://cache.upstash.io/';
      process.env.UPSTASH_REDIS_REST_TOKEN = 'secret-rest-token';

      const recordedCommands: unknown[] = [];
      const fetchMock = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
        expect(String(url)).toBe('https://cache.upstash.io/pipeline');
        expect(init?.method).toBe('POST');
        const headers = init?.headers as Record<string, string>;
        expect(headers.Authorization).toBe('Bearer secret-rest-token');
        const cmds = JSON.parse(String(init?.body)) as unknown[][];
        recordedCommands.push(cmds);

        const firstCmd = cmds[0]?.[0];
        if (firstCmd === 'GET') {
          const key = cmds[0]?.[1];
          return new Response(
            JSON.stringify([{ result: key === 'hit-key' ? '{"ok":true}' : null }]),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }
        if (firstCmd === 'SET') {
          return new Response(JSON.stringify([{ result: 'OK' }]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (firstCmd === 'INCR') {
          return new Response(JSON.stringify([{ result: 7 }, { result: 1 }]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response('Bad Request', { status: 400 });
      });

      const getHit = await upstashGet('hit-key', { fetchImpl: fetchMock as unknown as typeof fetch });
      expect(getHit).toEqual({ ok: true, value: '{"ok":true}' });

      const getMiss = await upstashGet('miss-key', { fetchImpl: fetchMock as unknown as typeof fetch });
      expect(getMiss).toEqual({ ok: true, value: null });

      const setOk = await upstashSetEx('vm:read:v2:r1:p1:nghe:abc', 2_592_000, '{"draft":1}', {
        fetchImpl: fetchMock as unknown as typeof fetch,
      });
      expect(setOk).toBe(true);

      const incr = await upstashIncrWithExpire('vm:llm:daily:2026-12-16', 90_000, {
        fetchImpl: fetchMock as unknown as typeof fetch,
      });
      expect(incr).toEqual({ ok: true, count: 7 });

      expect(recordedCommands).toEqual([
        [['GET', 'hit-key']],
        [['GET', 'miss-key']],
        [['SET', 'vm:read:v2:r1:p1:nghe:abc', '{"draft":1}', 'EX', 2_592_000]],
        [
          ['INCR', 'vm:llm:daily:2026-12-16'],
          ['EXPIRE', 'vm:llm:daily:2026-12-16', 90_000],
        ],
      ]);
    });

    it('gracefully falls back on AbortController timeout and non-OK responses', async () => {
      process.env.UPSTASH_REDIS_REST_URL = 'https://slow.upstash.io';
      process.env.UPSTASH_REDIS_REST_TOKEN = 'secret-rest-token';

      const slowFetch = vi.fn(
        (_url: string | URL | Request, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(new DOMException('Aborted', 'AbortError'));
            });
          }),
      );

      const timedOut = await upstashPipeline([['GET', 'k']], {
        timeoutMs: 25,
        fetchImpl: slowFetch as unknown as typeof fetch,
      });
      expect(timedOut).toBeNull();

      const errorFetch = vi.fn(async () => new Response('Unavailable', { status: 503 }));
      expect(await upstashGet('k', { fetchImpl: errorFetch as unknown as typeof fetch })).toEqual({
        ok: false,
        value: null,
      });
      expect(
        await upstashSetEx('k', 60, 'v', { fetchImpl: errorFetch as unknown as typeof fetch }),
      ).toBe(false);
      expect(
        await upstashIncrWithExpire('k', 60, { fetchImpl: errorFetch as unknown as typeof fetch }),
      ).toEqual({ ok: false, count: null });
    });

    it('reports backend on evaluateRateLimitAsync for upstash and memory fallback', async () => {
      process.env.UPSTASH_REDIS_REST_URL = 'https://cache.upstash.io';
      process.env.UPSTASH_REDIS_REST_TOKEN = 'secret-token';

      globalThis.fetch = vi.fn(
        async () =>
          new Response(JSON.stringify([{ result: 1 }, { result: 1 }]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          }),
      ) as unknown as typeof fetch;

      const req = new Request('https://vanmenh.app/api/chart/bundle', {
        method: 'POST',
        headers: { 'x-forwarded-for': '198.51.100.5' },
      });
      const okUpstash = await evaluateRateLimitAsync(req, 'bundle', { maxRequests: 5, windowMs: 60_000 });
      expect(okUpstash.limited).toBeNull();
      expect(okUpstash.backend).toBe('upstash');

      globalThis.fetch = vi.fn(async () => {
        throw new Error('network down');
      }) as unknown as typeof fetch;
      const fallbackMem = await evaluateRateLimitAsync(req, 'bundle', { maxRequests: 5, windowMs: 60_000 });
      expect(fallbackMem.limited).toBeNull();
      expect(fallbackMem.backend).toBe('memory');
    });
  });

  describe('Zero-PII HMAC enhanceToken (api/_lib/enhanceToken.ts)', () => {
    const secret = 'test-enhance-hmac-secret-32-bytes-minimum';

    it('canonicalizes and hashes packets and chart hashes deterministically', () => {
      const p1 = { b: 2, a: { z: true, m: [3, { y: 'ok', x: 1 }] }, skip: undefined };
      const p2 = { a: { m: [3, { x: 1, y: 'ok' }], z: true }, b: 2 };

      expect(canonicalizeForHash(p1)).toBe(canonicalizeForHash(p2));
      expect(computePacketHash(p1)).toBe(computePacketHash(p2));
      expect(computePacketHash(p1)).toMatch(/^[a-f0-9]{64}$/);

      const h1 = computeChartSha256({ nghe: 'aaa', 'ban-than': 'bbb' });
      const h2 = computeChartSha256({ 'ban-than': 'bbb', nghe: 'aaa' });
      expect(h1).toBe(h2);
      expect(h1).toMatch(/^[a-f0-9]{64}$/);
    });

    it('signs and verifies valid Zero-PII tokens and rejects tampered, expired, mismatched, or PII payloads', () => {
      expect(ENHANCE_TOKEN_TTL_SEC).toBe(900);
      expect(getEnhanceTokenSecret()).toBeNull();
      process.env.ENHANCE_TOKEN_SECRET = secret;
      expect(getEnhanceTokenSecret()).toBe(secret);

      const ngheHash = computePacketHash({ topic: 'nghe', palace: 'Quan Lộc', stars: ['Thái Âm'] });
      const selfHash = computePacketHash({ topic: 'ban-than', palace: 'Mệnh', stars: ['Tử Vi'] });
      const topicHashes = { nghe: ngheHash, 'ban-than': selfHash };
      const chartSha256 = computeChartSha256(topicHashes);
      const nowSec = 1_800_000_000;

      const token = signEnhanceToken(
        { chartSha256, topicHashes },
        { nowSec },
      );

      // Decode raw payload and prove zero PII keys
      const [encodedPayload, encodedSig] = token.split('.');
      expect(encodedPayload).toBeTruthy();
      expect(encodedSig).toBeTruthy();
      const decodedPayload = JSON.parse(
        Buffer.from(encodedPayload!, 'base64url').toString('utf8'),
      ) as Record<string, unknown>;
      expect(findForbiddenPiiKeys(decodedPayload)).toEqual([]);
      expect(decodedPayload.v).toBe(2);
      expect(decodedPayload.exp).toBe(nowSec + ENHANCE_TOKEN_TTL_SEC);

      // Valid verification
      const verified = verifyEnhanceToken(token, {
        nowSec: nowSec + 60,
        expectedTopic: 'nghe',
        expectedPacketHash: ngheHash,
      });
      expect(verified).toEqual({
        ok: true,
        claims: {
          v: 2,
          chartSha256,
          topicHashes: { 'ban-than': selfHash, nghe: ngheHash },
          exp: nowSec + ENHANCE_TOKEN_TTL_SEC,
        },
      });

      // Tampered signature
      const flippedChar = encodedSig![0] === 'a' ? 'b' : 'a';
      const tampered = `${encodedPayload}.${flippedChar}${encodedSig!.slice(1)}`;
      expect(verifyEnhanceToken(tampered, { nowSec })).toEqual({
        ok: false,
        code: 'invalid_signature',
      });

      // Malformed
      expect(verifyEnhanceToken('not-a-valid-token', { nowSec })).toEqual({
        ok: false,
        code: 'malformed',
      });

      // Expired
      expect(
        verifyEnhanceToken(token, {
          nowSec: nowSec + ENHANCE_TOKEN_TTL_SEC,
          expectedTopic: 'nghe',
          expectedPacketHash: ngheHash,
        }),
      ).toEqual({ ok: false, code: 'expired' });

      // Topic mismatch
      expect(
        verifyEnhanceToken(token, {
          nowSec: nowSec + 10,
          expectedTopic: 'tinh-cam',
          expectedPacketHash: ngheHash,
        }),
      ).toEqual({ ok: false, code: 'topic_mismatch' });

      // Packet hash mismatch
      expect(
        verifyEnhanceToken(token, {
          nowSec: nowSec + 10,
          expectedTopic: 'nghe',
          expectedPacketHash: selfHash,
        }),
      ).toEqual({ ok: false, code: 'packet_hash_mismatch' });

      // Missing secret
      delete process.env.ENHANCE_TOKEN_SECRET;
      expect(verifyEnhanceToken(token, { nowSec })).toEqual({
        ok: false,
        code: 'missing_secret',
      });
      expect(() => signEnhanceToken({ chartSha256, topicHashes }, { nowSec })).toThrow();

      // Reject PII during signing
      expect(() =>
        signEnhanceToken(
          {
            chartSha256,
            topicHashes: { fullName: 'Nguyen Van A', nghe: ngheHash },
          },
          { secret, nowSec },
        ),
      ).toThrow();

      // Reject PII even if validly signed externally
      const piiPayload = Buffer.from(
        JSON.stringify({
          v: 2,
          chartSha256,
          topicHashes,
          exp: nowSec + 600,
          fullName: 'Nguyen Van A',
        }),
        'utf8',
      ).toString('base64url');
      const piiSig = createHmac('sha256', secret).update(piiPayload, 'utf8').digest('base64url');
      expect(verifyEnhanceToken(`${piiPayload}.${piiSig}`, { secret, nowSec })).toEqual({
        ok: false,
        code: 'pii_detected',
      });

      // Unified computePacketHash parity between enhanceToken.ts and discourseComposer.ts
      const samplePacketA = {
        topic: 'nghe',
        nested: { z: 1, a: [true, null, 'hello'] },
        custom: { toJSON: () => ({ serialized: 'yes' }) },
      };
      const samplePacketB = {
        custom: { toJSON: () => ({ serialized: 'yes' }) },
        nested: { a: [true, null, 'hello'], z: 1 },
        topic: 'nghe',
      };
      expect(computePacketHash(samplePacketA)).toBe(computeSharedPacketHash(samplePacketB));
      expect(computePacketHash(samplePacketA)).toBe(computeSharedPacketHash(samplePacketA));
      expect(canonicalizeForHash(undefined)).toBe('null');
    });
  });

  describe('Zero-PII Structured Telemetry (api/_lib/telemetry.ts)', () => {
    it('generates X-Request-Id, attaches header cleanly, and emits single-line Zero-PII JSON', async () => {
      const id1 = createRequestId();
      const id2 = createRequestId();
      expect(id1).toMatch(/^[0-9a-f-]{36}$/i);
      expect(id1).not.toBe(id2);

      const original = jsonResponse({ ok: true, count: 3 }, 201, { 'X-Custom': 'yes' });
      const withReqId = attachRequestIdHeader(original, id1);
      expect(withReqId.status).toBe(201);
      expect(withReqId.headers.get('X-Request-Id')).toBe(id1);
      expect(withReqId.headers.get('X-Custom')).toBe('yes');
      expect(await withReqId.json()).toEqual({ ok: true, count: 3 });

      const lines: string[] = [];
      const rawPacketHash = 'a'.repeat(64);
      const event: ReadingTelemetryEvent = {
        requestId: id1,
        route: '/api/expert/reading-agent',
        topic: 'nghe',
        packetHash: rawPacketHash,
        tierAttempted: 'gemini_v2',
        tierSucceeded: 'gemini_v2',
        cacheStatus: 'miss',
        verifierOk: true,
        violationCodes: [],
        wasmColdStart: false,
        durationMs: 412.7,
        payloadBytes: 1842,
        rateLimitBackend: 'upstash',
      };

      // Without ENHANCE_TOKEN_SECRET: raw unkeyed packetHash MUST be omitted (CWE-328)
      delete process.env.ENHANCE_TOKEN_SECRET;
      const emittedNoSecret = emitReadingTelemetry(
        { ...(event as unknown as Record<string, unknown>), fullName: 'Hidden Name', birthDate: '1990-01-01' } as unknown as ReadingTelemetryEvent,
        (line) => lines.push(line),
      );

      expect(lines).toHaveLength(1);
      expect(lines[0]).toBe(emittedNoSecret);
      expect(emittedNoSecret).not.toContain('\n');
      expect(emittedNoSecret).not.toContain('\r');
      expect(emittedNoSecret).not.toContain('Hidden Name');
      expect(emittedNoSecret).not.toContain('1990-01-01');
      expect(emittedNoSecret).not.toContain(rawPacketHash);

      const parsedNoSecret = JSON.parse(emittedNoSecret) as Record<string, unknown>;
      expect(findForbiddenPiiKeys(parsedNoSecret)).toEqual([]);
      expect(parsedNoSecret.packetHash).toBeUndefined();
      expect(parsedNoSecret).toMatchObject({
        requestId: id1,
        route: '/api/expert/reading-agent',
        topic: 'nghe',
        tierAttempted: 'gemini_v2',
        tierSucceeded: 'gemini_v2',
        cacheStatus: 'miss',
        verifierOk: true,
        violationCodes: [],
        wasmColdStart: false,
        durationMs: 413,
        payloadBytes: 1842,
        rateLimitBackend: 'upstash',
      });

      // With ENHANCE_TOKEN_SECRET: emit 16-char keyed HMAC-SHA256 digest, NEVER raw packetHash
      const telemetrySecret = 'test-telemetry-hmac-secret-32-bytes';
      process.env.ENHANCE_TOKEN_SECRET = telemetrySecret;
      const expectedKeyedDigest = createHmac('sha256', telemetrySecret)
        .update(rawPacketHash, 'utf8')
        .digest('hex')
        .slice(0, 16);

      const emittedKeyed = emitReadingTelemetry(event, (line) => lines.push(line));
      expect(emittedKeyed).not.toContain(rawPacketHash);
      const parsedKeyed = JSON.parse(emittedKeyed) as Record<string, unknown>;
      expect(findForbiddenPiiKeys(parsedKeyed)).toEqual([]);
      expect(parsedKeyed.packetHash).toBe(expectedKeyedDigest);
    });
  });
});
