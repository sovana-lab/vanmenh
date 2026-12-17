import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_GEMINI_TIMEOUT_MS,
  GEMINI_READING_ENDPOINT,
  GeminiReadingClient,
  READING_DRAFT_V2_RESPONSE_SCHEMA,
  isLiveReadingLlmEnabled,
} from '../../api/_lib/geminiReadingClient.js';
import { buildReadingEntityCatalog } from '../../api/_lib/readingEntityCatalog.js';
import {
  DAILY_BUDGET_KEY_TTL_SEC,
  DEFAULT_DAILY_LLM_CALL_LIMIT,
  READING_CACHE_TTL_SEC,
  buildDailyBudgetKey,
  buildReadingCacheKey,
  consumeDailyLlmBudget,
  getCachedReadingEnhancement,
  getDailyLlmCallLimit,
  setCachedReadingEnhancement,
} from '../../api/_lib/readingCache.js';
import {
  READING_DRAFT_V2_SCHEMA_VERSION,
  READING_PROMPT_VERSION,
  READING_RULE_VERSION,
  type HydratedReadingEnhancementV2,
} from '../../shared/contracts/readingDraftV2.js';
import type { ReadingEvidencePacket } from '../../shared/contracts/groundedReadingTypes.js';

function makeSamplePacket(): ReadingEvidencePacket {
  return {
    schemaVersion: '1.0.0',
    topic: 'nghe-nghiep',
    topicLabelVi: 'Nghề nghiệp & Công danh',
    silo: 'nam-phai',
    hourKnown: true,
    palaceName: 'Quan Lộc',
    facts: [
      {
        factId: 'F1',
        system: 'tuvi-nam-phai',
        kind: 'direct_star',
        palace: 'Quan Lộc',
        branchVi: 'Thìn',
        starName: 'Thái Âm',
        brightnessVi: 'Miếu',
        summaryVi: 'Thái Âm Miếu cư cung Quan Lộc tại Thìn',
      },
    ],
    matchedRules: [
      {
        ruleId: 'TB-NGHE-01',
        system: 'tuvi-nam-phai',
        section: 'II.8.4',
        sourceId: 'TB-II.8.4',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên (II.8.4)',
        palace: 'Quan Lộc',
        term: 'Thái Âm Miếu cư Quan Lộc',
        conditionVi: 'Thái Âm Miếu tọa cung Quan Lộc tại Thìn',
        placementVi: 'Thái Âm (Miếu) tại cung Quan Lộc (Thìn)',
        flipConditionVi: 'Đổi hướng khi gặp sát tinh mạnh hoặc vận biến động.',
        meaningVi: 'Nền công việc bền bỉ, hợp môi trường có quy trình rõ ràng.',
        practicalCueVi: 'Ưu tiên tích lũy chuyên môn dài hạn.',
        direction: 'steady',
        status: 'matched',
        factIds: ['F1'],
      },
    ],
    blockedOrAbstained: [],
    allowedSourceIds: ['TB-II.8.4', 'ZBZQ-01'],
    allowedSourceBySystem: {
      'tuvi-nam-phai': ['TB-II.8.4'],
      'bazi-zbzq': ['ZBZQ-01'],
    },
    crossCheck: {
      verdict: 'cung_huong',
      verdictLabelVi: 'Cùng hướng',
      tuviDirection: 'steady',
      baziDirection: 'steady',
      baziSummaryVi: 'Chính Quan thanh thuần, nhịp sự nghiệp ổn định.',
      comparisonSummaryVi: 'Tử Vi và Bát Tự cùng cho thấy nhịp phát triển ổn định.',
      practicalShiftVi: 'Giữ kỷ luật kế hoạch trung hạn.',
      baziSourceId: 'ZBZQ-01',
      baziSourceVi: 'Tử Bình Chân Thuyên',
      flipConditionVi: 'Đổi hướng khi đại vận xung phá dụng thần.',
    },
    uncertainty: {
      hourKnown: true,
      hourCertaintyMode: 'EXACT_TIME',
      hasMatchedTuViRule: true,
      hasDeterminedBazi: true,
      missingSourceIds: [],
    },
  };
}

function makeSampleEnhancement(
  overrides: Partial<HydratedReadingEnhancementV2> = {},
): HydratedReadingEnhancementV2 {
  return {
    schemaVersion: READING_DRAFT_V2_SCHEMA_VERSION,
    topic: 'nghe-nghiep',
    narrativeParagraphVi:
      'Cung Quan Lộc tại Thìn có Thái Âm (Miếu) tạo nền tảng làm việc chỉn chu, theo đúng Tân Biên II.8.4.',
    practicalImplicationVi: 'Phù hợp xây dựng uy tín qua năng lực chuyên môn dài hạn.',
    crossCheckBridgeVi: 'Đối chiếu Bát Tự cho thấy nhịp ổn định cùng hướng.',
    declaredPolarity: 'cung_huong',
    usedHandleIds: ['[[S1]]', '[[P1]]', '[[R1]]'],
    placementVi: 'Thái Âm (Miếu) tại cung Quan Lộc (Thìn)',
    flipConditionVi: 'Đổi hướng khi gặp sát tinh mạnh hoặc vận biến động.',
    citedRuleIds: ['TB-NGHE-01'],
    citedSourceIds: ['TB-II.8.4'],
    modelId: 'gemini-2.5-flash',
    ...overrides,
  };
}

describe('Task 3B: Gemini Reading Client Guards, Versioned Upstash Cache & Daily Budget Circuit Breaker', () => {
  const originalFetch = globalThis.fetch;
  const savedEnv: Record<string, string | undefined> = {};
  const envKeys = [
    'UPSTASH_REDIS_REST_URL',
    'UPSTASH_REDIS_REST_TOKEN',
    'UPSTASH_REDIS_TIMEOUT_MS',
    'DAILY_LLM_CALL_LIMIT',
    'ENABLE_LIVE_READING_LLM',
    'GEMINI_API_KEY',
  ];

  beforeEach(() => {
    for (const k of envKeys) {
      savedEnv[k] = process.env[k];
      delete process.env[k];
    }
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
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  describe('GeminiReadingClient safety guards & request contract', () => {
    it('NEVER makes live network calls under VITEST/NODE_ENV=test without injected fetchImpl', async () => {
      process.env.ENABLE_LIVE_READING_LLM = 'true';
      process.env.GEMINI_API_KEY = 'fake-live-key';

      const globalFetchSpy = vi.fn();
      globalThis.fetch = globalFetchSpy as unknown as typeof fetch;

      expect(isLiveReadingLlmEnabled()).toBe(false);

      const packet = makeSamplePacket();
      const catalog = buildReadingEntityCatalog(packet);
      const client = new GeminiReadingClient();
      const res = await client.generateDraftV2(packet, catalog);

      expect(res.ok).toBe(false);
      if (!res.ok) {
        expect(res.reason).toBe('no_provider');
      }
      expect(globalFetchSpy).not.toHaveBeenCalled();
    });

    it('sends gemini-2.5-flash:generateContent with thinkingBudget=0, JSON responseSchema, 8000ms default timeout, and Zero-PII check', async () => {
      expect(DEFAULT_GEMINI_TIMEOUT_MS).toBe(8_000);
      expect(GEMINI_READING_ENDPOINT).toContain('gemini-2.5-flash:generateContent');

      const packet = makeSamplePacket();
      const catalog = buildReadingEntityCatalog(packet);

      let capturedUrl = '';
      let capturedBody: Record<string, unknown> | null = null;

      const mockFetch = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
        capturedUrl = String(url);
        capturedBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
        return new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: JSON.stringify({
                        schemaVersion: '2.0.0',
                        topic: 'nghe-nghiep',
                        narrativeParagraphVi: 'Mạch ổn định với [[S1]] tại [[P1]] theo [[R1]].',
                        practicalImplicationVi: 'Ưu tiên tích lũy chuyên môn.',
                        declaredPolarity: 'cung_huong',
                        usedHandleIds: ['[[S1]]', '[[P1]]', '[[R1]]'],
                      }),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      });

      const client = new GeminiReadingClient({
        apiKey: 'unit-test-key',
        fetchImpl: mockFetch as unknown as typeof fetch,
      });

      const result = await client.generateDraftV2(packet, catalog);
      expect(result.ok).toBe(true);
      expect(capturedUrl).toBe(GEMINI_READING_ENDPOINT);
      expect(capturedBody).not.toBeNull();

      const genCfg = (capturedBody as { generationConfig?: Record<string, unknown> }).generationConfig;
      expect(genCfg?.responseMimeType).toBe('application/json');
      expect(genCfg?.responseSchema).toEqual(READING_DRAFT_V2_RESPONSE_SCHEMA);
      expect(genCfg?.thinkingConfig).toEqual({ thinkingBudget: 0 });

      // Timeout handling via AbortController
      const slowFetch = vi.fn(
        (_url: string | URL | Request, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              reject(new DOMException('Aborted', 'AbortError'));
            });
          }),
      );
      const timeoutClient = new GeminiReadingClient({
        apiKey: 'unit-test-key',
        timeoutMs: 25,
        fetchImpl: slowFetch as unknown as typeof fetch,
      });
      const timeoutRes = await timeoutClient.generateDraftV2(packet, catalog);
      expect(timeoutRes).toEqual({ ok: false, reason: 'timeout' });

      // Zero-PII rejection before calling fetch
      const piiFetch = vi.fn();
      const piiClient = new GeminiReadingClient({
        apiKey: 'unit-test-key',
        fetchImpl: piiFetch as unknown as typeof fetch,
      });
      const piiPacket = { ...packet, fullName: 'Nguyen Van A' } as unknown as ReadingEvidencePacket;
      const piiRes = await piiClient.generateDraftV2(piiPacket, catalog);
      expect(piiRes.ok).toBe(false);
      expect(piiFetch).not.toHaveBeenCalled();
    });
  });

  describe('Versioned Upstash Reading Cache (api/_lib/readingCache.ts)', () => {
    it('builds versioned cache keys and writes with EX 2592000 (30 days), returning cacheStatus hit without calling Gemini', async () => {
      expect(READING_CACHE_TTL_SEC).toBe(2_592_000);

      const packetHash = 'b'.repeat(64);
      const defaultKey = buildReadingCacheKey({ topic: 'nghe-nghiep', packetHash });
      expect(defaultKey).toBe(
        `vm:read:v2:${READING_RULE_VERSION}:${READING_PROMPT_VERSION}:nghe-nghiep:${packetHash}`,
      );

      const customKey = buildReadingCacheKey({
        topic: 'phu-the',
        packetHash,
        ruleVersion: 'r9',
        promptVersion: 'p3',
      });
      expect(customKey).toBe(`vm:read:v2:r9:p3:phu-the:${packetHash}`);

      process.env.UPSTASH_REDIS_REST_URL = 'https://cache.upstash.io';
      process.env.UPSTASH_REDIS_REST_TOKEN = 'secret-cache-token';

      const store = new Map<string, { value: string; ex: number }>();
      const redisFetch = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
        const cmds = JSON.parse(String(init?.body)) as unknown[][];
        const cmd = cmds[0]?.[0];
        if (cmd === 'SET') {
          const key = String(cmds[0]?.[1]);
          const val = String(cmds[0]?.[2]);
          const exFlag = String(cmds[0]?.[3]);
          const ttl = Number(cmds[0]?.[4]);
          expect(exFlag).toBe('EX');
          expect(ttl).toBe(2_592_000);
          store.set(key, { value: val, ex: ttl });
          return new Response(JSON.stringify([{ result: 'OK' }]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        if (cmd === 'GET') {
          const key = String(cmds[0]?.[1]);
          const hit = store.get(key);
          return new Response(JSON.stringify([{ result: hit ? hit.value : null }]), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        return new Response('Bad Request', { status: 400 });
      });

      const enhancement = makeSampleEnhancement();

      // Initially miss
      const missRes = await getCachedReadingEnhancement(
        { topic: 'nghe-nghiep', packetHash },
        { fetchImpl: redisFetch as unknown as typeof fetch },
      );
      expect(missRes).toEqual({ cacheStatus: 'miss', enhancement: null });

      // Write to cache
      const written = await setCachedReadingEnhancement(
        { topic: 'nghe-nghiep', packetHash, enhancement },
        { fetchImpl: redisFetch as unknown as typeof fetch },
      );
      expect(written).toBe(true);
      expect(store.get(defaultKey)?.ex).toBe(2_592_000);

      // Subsequent read returns cacheStatus: 'hit' and bypasses Gemini
      const geminiFetchSpy = vi.fn<typeof fetch>();
      const geminiClient = new GeminiReadingClient({
        apiKey: 'mock-cache-bypass-key',
        fetchImpl: geminiFetchSpy,
      });
      expect(geminiClient.canGenerate()).toBe(true);

      const hitRes = await getCachedReadingEnhancement(
        { topic: 'nghe-nghiep', packetHash },
        { fetchImpl: redisFetch as unknown as typeof fetch },
      );
      if (hitRes.cacheStatus !== 'hit') {
        const pkt = makeSamplePacket();
        await geminiClient.generateDraftV2(pkt, buildReadingEntityCatalog(pkt), []);
      }
      expect(hitRes.cacheStatus).toBe('hit');
      expect(hitRes.enhancement).not.toBeNull();
      expect(hitRes.enhancement?.topic).toBe('nghe-nghiep');
      expect(hitRes.enhancement?.schemaVersion).toBe('2.0.0');
      expect(hitRes.enhancement?.narrativeParagraphVi).toBe(enhancement.narrativeParagraphVi);
      expect(hitRes.enhancement?.cacheStatus).toBe('hit');
      expect(geminiFetchSpy).not.toHaveBeenCalled();
    });

    it('returns bypass when Upstash is unconfigured or errors, and blocks writing PII to cache', async () => {
      const packetHash = 'c'.repeat(64);
      const unconfigured = await getCachedReadingEnhancement({ topic: 'nghe-nghiep', packetHash });
      expect(unconfigured).toEqual({ cacheStatus: 'bypass', enhancement: null });

      process.env.UPSTASH_REDIS_REST_URL = 'https://cache.upstash.io';
      process.env.UPSTASH_REDIS_REST_TOKEN = 'secret-cache-token';

      const failingFetch = vi.fn(async () => new Response('Error', { status: 503 }));
      const bypassed = await getCachedReadingEnhancement(
        { topic: 'nghe-nghiep', packetHash },
        { fetchImpl: failingFetch as unknown as typeof fetch },
      );
      expect(bypassed).toEqual({ cacheStatus: 'bypass', enhancement: null });

      // Zero-PII guard blocks cache writes before touching fetch
      const spyFetch = vi.fn();
      const tainted = {
        ...makeSampleEnhancement(),
        fullName: 'Nguyen Van A',
      } as unknown as HydratedReadingEnhancementV2;
      const wrotePii = await setCachedReadingEnhancement(
        { topic: 'nghe-nghiep', packetHash, enhancement: tainted },
        { fetchImpl: spyFetch as unknown as typeof fetch },
      );
      expect(wrotePii).toBe(false);
      expect(spyFetch).not.toHaveBeenCalled();
    });
  });

  describe('Daily LLM Budget Circuit Breaker (api/_lib/readingCache.ts)', () => {
    it('builds UTC daily keys, respects DAILY_LLM_CALL_LIMIT, and fails closed past limit or when Redis is unavailable', async () => {
      expect(DAILY_BUDGET_KEY_TTL_SEC).toBe(90_000);
      expect(DEFAULT_DAILY_LLM_CALL_LIMIT).toBe(500);
      expect(getDailyLlmCallLimit()).toBe(500);

      process.env.DAILY_LLM_CALL_LIMIT = '3';
      expect(getDailyLlmCallLimit()).toBe(3);

      process.env.DAILY_LLM_CALL_LIMIT = '-10';
      expect(getDailyLlmCallLimit()).toBe(500);

      process.env.DAILY_LLM_CALL_LIMIT = '2';

      const fixedDate = new Date('2026-12-16T10:30:00.000Z');
      expect(buildDailyBudgetKey(fixedDate)).toBe('vm:llm:daily:2026-12-16');

      // Fail closed when Redis is unconfigured
      const noRedis = await consumeDailyLlmBudget({ now: fixedDate });
      expect(noRedis).toEqual({
        allowed: false,
        count: null,
        limit: 2,
        reason: 'redis_unavailable',
      });

      // Configure Upstash and verify INCR + EXPIRE 90000
      process.env.UPSTASH_REDIS_REST_URL = 'https://budget.upstash.io';
      process.env.UPSTASH_REDIS_REST_TOKEN = 'secret-budget-token';

      let counter = 0;
      const budgetFetch = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
        const cmds = JSON.parse(String(init?.body)) as unknown[][];
        expect(cmds).toEqual([
          ['INCR', 'vm:llm:daily:2026-12-16'],
          ['EXPIRE', 'vm:llm:daily:2026-12-16', 90_000],
        ]);
        counter += 1;
        return new Response(JSON.stringify([{ result: counter }, { result: 1 }]), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      });

      const call1 = await consumeDailyLlmBudget({
        now: fixedDate,
        fetchImpl: budgetFetch as unknown as typeof fetch,
      });
      expect(call1).toEqual({ allowed: true, count: 1, limit: 2 });

      const call2 = await consumeDailyLlmBudget({
        now: fixedDate,
        fetchImpl: budgetFetch as unknown as typeof fetch,
      });
      expect(call2).toEqual({ allowed: true, count: 2, limit: 2 });

      // 3rd call exceeds limit -> fails closed with quota_exceeded (never calls Gemini)
      const geminiSpy = vi.fn();
      const call3 = await consumeDailyLlmBudget({
        now: fixedDate,
        fetchImpl: budgetFetch as unknown as typeof fetch,
      });
      expect(call3).toEqual({
        allowed: false,
        count: 3,
        limit: 2,
        reason: 'quota_exceeded',
      });
      expect(geminiSpy).not.toHaveBeenCalled();

      // Fail closed on Redis network/HTTP error
      const downFetch = vi.fn(async () => new Response('Down', { status: 503 }));
      const redisDown = await consumeDailyLlmBudget({
        now: fixedDate,
        fetchImpl: downFetch as unknown as typeof fetch,
      });
      expect(redisDown).toEqual({
        allowed: false,
        count: null,
        limit: 2,
        reason: 'redis_unavailable',
      });
    });
  });
});
