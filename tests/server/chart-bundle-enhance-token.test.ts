import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { handleChartBundleRequest } from '../../api/chart/bundle.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import {
  computePacketHash,
  verifyEnhanceToken,
} from '../../api/_lib/enhanceToken.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import { findForbiddenPiiKeys } from '../../api/_lib/readingEvidenceBuilder.js';
import { GROUNDED_READING_TOPICS } from '../../shared/groundedReadingTypes.js';

function makeBundleRequest(overrides: Record<string, unknown> = {}): Request {
  return new Request('https://vanmenh-tuvi.vercel.app/api/chart/bundle', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://vanmenh-tuvi.vercel.app',
    },
    body: JSON.stringify({
      birthInput: {
        id: 'pii-secret-profile-901',
        fullName: 'Nguyễn Minh Kiểm Thử',
        gender: 'male',
        year: 1990,
        month: 5,
        day: 5,
        hour: 0,
        minute: 15,
        calendarMode: 'VN_UTC7',
        leapMonthPolicy: 'keep',
        lateZiPolicy: 'next-day',
        timeMode: 'civil',
        birthLocation: 'Hà Nội',
        currentLocation: 'Hà Nội',
        activeSilo: 'nam-phai',
        targetYear: 2026,
        hourCertaintyMode: 'EXACT_TIME',
        birthTimeWindow: 'SANG',
        hospitalVerifiedHour: true,
        lockedShichenBranch: null,
        careerCategory: 'general',
        ...overrides,
      },
    }),
  });
}

describe('POST /api/chart/bundle — X-Request-Id, telemetry, and HMAC enhanceToken', () => {
  const originalUpstashUrl = process.env.UPSTASH_REDIS_REST_URL;
  const originalUpstashToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  beforeAll(async () => {
    await ensureServerDataReady();
  });

  beforeEach(() => {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
  });

  afterEach(() => {
    if (originalUpstashUrl === undefined) {
      delete process.env.UPSTASH_REDIS_REST_URL;
    } else {
      process.env.UPSTASH_REDIS_REST_URL = originalUpstashUrl;
    }
    if (originalUpstashToken === undefined) {
      delete process.env.UPSTASH_REDIS_REST_TOKEN;
    } else {
      process.env.UPSTASH_REDIS_REST_TOKEN = originalUpstashToken;
    }
  });

  it('attaches X-Request-Id and returns aiEnhancementAvailable: false without enhanceToken by default (Dark Launch)', async () => {
    resetRateLimitStore();
    const telemetryLines: string[] = [];

    const res = await handleChartBundleRequest(makeBundleRequest(), {
      telemetrySink: (line) => telemetryLines.push(line),
    });

    expect(res.status).toBe(200);
    const requestId = res.headers.get('X-Request-Id');
    expect(requestId).toBeTruthy();

    const body = (await res.json()) as Record<string, unknown>;
    expect(body.aiEnhancementAvailable).toBe(false);
    expect(body.enhanceToken).toBeUndefined();

    expect(telemetryLines).toHaveLength(1);
    const parsedTelemetry = JSON.parse(telemetryLines[0]!) as Record<string, unknown>;
    expect(parsedTelemetry.requestId).toBe(requestId);
    expect(parsedTelemetry.route).toBe('/api/chart/bundle');
    expect(typeof parsedTelemetry.durationMs).toBe('number');
    expect(typeof parsedTelemetry.payloadBytes).toBe('number');
    expect((parsedTelemetry.payloadBytes as number) > 0).toBe(true);
    expect(parsedTelemetry.rateLimitBackend).toBe('memory');
    expect(parsedTelemetry.wasmColdStart).toBe(false);
    expect(findForbiddenPiiKeys(parsedTelemetry)).toEqual([]);

    // Second warm call also reports wasmColdStart: false
    const warmLines: string[] = [];
    const warmRes = await handleChartBundleRequest(makeBundleRequest(), {
      telemetrySink: (line) => warmLines.push(line),
    });
    expect(warmRes.status).toBe(200);
    expect(warmLines).toHaveLength(1);
    expect((JSON.parse(warmLines[0]!) as Record<string, unknown>).wasmColdStart).toBe(false);
  });

  it('mints a Zero-PII HMAC enhanceToken while omitting groundedReadings by default (<= 250 KB), and verifies every topic packetHash when includeDebugFacts is set', async () => {
    resetRateLimitStore();
    const secret = 'test-pr-a2-enhance-secret-256bit';
    const telemetryLines: string[] = [];

    // Default production call (canEnhance=true, includeDebugFacts=false): omits heavy groundedReadings and stays <= 250 KB
    const prodRes = await handleChartBundleRequest(makeBundleRequest(), {
      enableEnhanceToken: true,
      enhanceTokenSecret: secret,
      telemetrySink: (line) => telemetryLines.push(line),
    });

    expect(prodRes.status).toBe(200);
    expect(prodRes.headers.get('X-Request-Id')).toBeTruthy();

    const prodRaw = await prodRes.text();
    expect(Buffer.byteLength(prodRaw, 'utf8')).toBeLessThanOrEqual(250_000);
    const prodBody = JSON.parse(prodRaw) as {
      aiEnhancementAvailable?: boolean;
      enhanceToken?: string;
      groundedReadings?: Record<string, { packet?: unknown }>;
    };

    expect(prodBody.aiEnhancementAvailable).toBe(true);
    expect(typeof prodBody.enhanceToken).toBe('string');
    expect(prodBody.enhanceToken!.length).toBeGreaterThan(20);
    expect(prodBody.groundedReadings).toBeUndefined();

    const decodedPayloadPart = prodBody.enhanceToken!.split('.')[0]!;
    const decodedClaims = JSON.parse(Buffer.from(decodedPayloadPart, 'base64url').toString('utf8')) as unknown;
    expect(findForbiddenPiiKeys(decodedClaims)).toEqual([]);

    expect(telemetryLines).toHaveLength(1);
    const parsedTelemetry = JSON.parse(telemetryLines[0]!) as Record<string, unknown>;
    expect(findForbiddenPiiKeys(parsedTelemetry)).toEqual([]);

    // Explicit includeDebugFacts: true exposes groundedReadings packets verifiable against enhanceToken
    resetRateLimitStore();
    const debugRes = await handleChartBundleRequest(
      new Request('https://vanmenh-tuvi.vercel.app/api/chart/bundle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'https://vanmenh-tuvi.vercel.app',
        },
        body: JSON.stringify({
          includeDebugFacts: true,
          birthInput: {
            id: 'pii-secret-profile-901',
            fullName: 'Nguyễn Minh Kiểm Thử',
            gender: 'male',
            year: 1990,
            month: 5,
            day: 5,
            hour: 0,
            minute: 15,
            calendarMode: 'VN_UTC7',
            leapMonthPolicy: 'keep',
            lateZiPolicy: 'next-day',
            timeMode: 'civil',
            birthLocation: 'Hà Nội',
            currentLocation: 'Hà Nội',
            activeSilo: 'nam-phai',
            targetYear: 2026,
            hourCertaintyMode: 'EXACT_TIME',
            birthTimeWindow: 'SANG',
            hospitalVerifiedHour: true,
            lockedShichenBranch: null,
            careerCategory: 'general',
          },
        }),
      }),
      {
        enableEnhanceToken: true,
        enhanceTokenSecret: secret,
      },
    );

    expect(debugRes.status).toBe(200);
    const debugBody = (await debugRes.json()) as {
      aiEnhancementAvailable?: boolean;
      enhanceToken?: string;
      groundedReadings?: Record<string, { packet?: unknown }>;
    };
    expect(debugBody.aiEnhancementAvailable).toBe(true);
    expect(typeof debugBody.enhanceToken).toBe('string');

    for (const topic of GROUNDED_READING_TOPICS) {
      const reading = debugBody.groundedReadings?.[topic];
      expect(reading?.packet).toBeDefined();
      const expectedHash = computePacketHash(reading!.packet);
      const verified = verifyEnhanceToken(debugBody.enhanceToken!, {
        secret,
        expectedTopic: topic,
        expectedPacketHash: expectedHash,
      });
      expect(verified.ok).toBe(true);
    }
  });

  it('keeps aiEnhancementAvailable: false when hourCertaintyMode is UNKNOWN even if flag is on', async () => {
    resetRateLimitStore();
    const res = await handleChartBundleRequest(
      makeBundleRequest({
        hourCertaintyMode: 'UNKNOWN',
        hospitalVerifiedHour: false,
      }),
      {
        enableEnhanceToken: true,
        enhanceTokenSecret: 'test-pr-a2-enhance-secret-256bit',
      },
    );

    expect(res.status).toBe(200);
    expect(res.headers.get('X-Request-Id')).toBeTruthy();

    const body = (await res.json()) as Record<string, unknown>;
    expect(body.aiEnhancementAvailable).toBe(false);
    expect(body.enhanceToken).toBeUndefined();
  });

  it('attaches X-Request-Id even on non-200 responses (e.g. GET 405)', async () => {
    const res = await handleChartBundleRequest(
      new Request('https://vanmenh-tuvi.vercel.app/api/chart/bundle', { method: 'GET' }),
    );
    expect(res.status).toBe(405);
    expect(res.headers.get('X-Request-Id')).toBeTruthy();
  });
});
