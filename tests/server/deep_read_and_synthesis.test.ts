import * as fs from 'node:fs';
import * as path from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { normalizeBirthTemporal } from 'sovana-geo-time';
import { compileChartIR, detectStructuredPatterns } from 'sovana-kernel';
import { type SolverReportIR } from 'sovana-solver';
import type { VanmenhRuleIR } from '@vanmenh/kb';
import expertRoute from '../../api/expert/[action].js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import {
  assessBaziStrengthConsistency,
  computeExpertPalaceScores,
  isRuleConsistentWithBaziStrength,
  rankStructuralHierarchy,
} from '../../api/_lib/expertScoring.js';
import {
  collectClassicalCitations,
  collectTechnicalSynthesisNotes,
  isEditorialSynthesisRule,
  isVerifiedClassicalRule,
} from '../../api/_lib/expertSynthesis.js';
import { GeminiReadingClient } from '../../api/_lib/geminiReadingClient.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import { enhanceChapterReadingV2 } from '../../api/_lib/readingAgent.js';
import { buildReadingEntityCatalog } from '../../api/_lib/readingEntityCatalog.js';
import * as readingSourceRetrieverMod from '../../api/_lib/readingSourceRetriever.js';
import type { ReadingEvidencePacket } from '../../shared/groundedReadingTypes.js';

function makeSamplePacket(overrides: Partial<ReadingEvidencePacket> = {}): ReadingEvidencePacket {
  return {
    schemaVersion: '1.0.0',
    topic: 'nghe-nghiep',
    topicLabelVi: 'Nghề nghiệp & Công danh',
    silo: 'nam-phai',
    hourKnown: true,
    palaceName: 'Quan Lộc',
    facts: [
      {
        factId: 'F-PAL-QUAN',
        system: 'tuvi-nam-phai',
        kind: 'palace_placement',
        palace: 'Quan Lộc',
        branchVi: 'Thìn',
        summaryVi: 'Cung Quan Lộc tại Thìn',
      },
      {
        factId: 'F-STAR-TA',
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
        section: 'II.8.8',
        sourceId: 'TB-II.8.8',
        sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên',
        palace: 'Quan Lộc',
        term: 'Thái Âm Miếu cư Quan Lộc',
        conditionVi: 'Thái Âm Miếu tọa cung Quan Lộc tại Thìn',
        placementVi: 'Thái Âm (Miếu) tại cung Quan Lộc (Thìn)',
        flipConditionVi: 'Đổi hướng khi gặp sát tinh mạnh hoặc Tuần/Triệt án ngữ.',
        meaningVi: 'Nền công việc bền bỉ, hợp môi trường có quy trình rõ ràng.',
        practicalCueVi: 'Ưu tiên tích lũy chuyên môn dài hạn.',
        direction: 'steady',
        status: 'matched',
        factIds: ['F-PAL-QUAN', 'F-STAR-TA'],
      },
    ],
    blockedOrAbstained: [],
    allowedSourceIds: ['TB-II.8.8', 'ZBZQ-QUAN'],
    allowedSourceBySystem: {
      'tuvi-nam-phai': ['TB-II.8.8'],
      'bazi-zbzq': ['ZBZQ-QUAN'],
    },
    crossCheck: {
      verdict: 'cung_huong',
      verdictLabelVi: 'Cùng hướng',
      tuviDirection: 'steady',
      baziDirection: 'steady',
      baziSummaryVi: 'Chính Quan đắc lệnh, giữ nhịp công việc ổn định.',
      comparisonSummaryVi: 'Tử Vi và Bát Tự cùng cho thấy nhịp phát triển ổn định.',
      practicalShiftVi: 'Giữ kỷ luật kế hoạch trung hạn.',
      baziSourceId: 'ZBZQ-QUAN',
      baziSourceVi: 'Tử Bình Chân Thuyên',
      flipConditionVi: 'Đổi hướng nếu đại vận xung khắc Quan tinh.',
    },
    uncertainty: {
      hourKnown: true,
      hourCertaintyMode: 'EXACT_TIME',
      hasMatchedTuViRule: true,
      hasDeterminedBazi: true,
      missingSourceIds: [],
    },
    ...overrides,
  };
}

function makeMockUpstashFetch(options: { initialCount?: number } = {}) {
  const kv = new Map<string, string>();
  let dailyCount = options.initialCount ?? 0;

  const fetchImpl = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    const cmds = JSON.parse(String(init?.body)) as unknown[][];
    const first = cmds[0]?.[0];
    if (first === 'GET') {
      const key = String(cmds[0]?.[1]);
      return new Response(JSON.stringify([{ result: kv.get(key) ?? null }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (first === 'SET') {
      const key = String(cmds[0]?.[1]);
      const val = String(cmds[0]?.[2]);
      kv.set(key, val);
      return new Response(JSON.stringify([{ result: 'OK' }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (first === 'INCR') {
      dailyCount += 1;
      return new Response(JSON.stringify([{ result: dailyCount }, { result: 1 }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    return new Response('Bad Request', { status: 400 });
  });

  return { fetchImpl: fetchImpl as unknown as typeof fetch, kv, getDailyCount: () => dailyCount };
}

describe('Phase 3 & PR A2 — Combinatorial Synthesis, Citation Discipline & 2-Tier Verified Reading Enhancement', () => {
  const envKeys = [
    'GEMINI_API_KEY',
    'ALLOW_BYOK_GEMINI',
    'ENABLE_LIVE_READING_LLM',
    'UPSTASH_REDIS_REST_URL',
    'UPSTASH_REDIS_REST_TOKEN',
    'DAILY_LLM_CALL_LIMIT',
  ] as const;
  const savedEnv: Record<string, string | undefined> = {};

  beforeAll(async () => {
    await ensureServerDataReady();
  });

  beforeEach(() => {
    for (const k of envKeys) {
      savedEnv[k] = process.env[k];
      delete process.env[k];
    }
    resetRateLimitStore();
  });

  afterEach(() => {
    resetRateLimitStore();
    for (const k of envKeys) {
      if (savedEnv[k] === undefined) {
        delete process.env[k];
      } else {
        process.env[k] = savedEnv[k];
      }
    }
    vi.restoreAllMocks();
  });

  it('strictly blocks editorial_synthesis and unverified rules from classical citations and labels them as technical synthesis', () => {
    const editorialRule: VanmenhRuleIR = {
      id: 'VM-BZ-SYN-TEST-1',
      silo: 'bazi',
      stratum: 1,
      domain: 'quan',
      polarity: 'CAT',
      when: { op: 'bazi_strength_is', value: 'THAN_VUONG' },
      claimVi: 'Tổng hợp kỹ thuật thử nghiệm cho cung Quan Lộc.',
      actionableAdviceVi: 'Giữ kỷ luật làm việc.',
      classicalSource: 'Tổng hợp kỹ thuật Vận Mệnh (chưa đối chiếu nguyên văn)',
      classicalStatus: 'editorial_synthesis',
      rarityPct: 25.0,
    };

    const unverifiedNoHanziRule: VanmenhRuleIR = {
      id: 'VM-NP-NOHANZI-TEST-1',
      silo: 'nam-phai',
      stratum: 1,
      domain: 'quan',
      polarity: 'CAT',
      when: { op: 'vo_chinh_dieu', palace: 'Quan Lộc', value: false },
      claimVi: 'Quy tắc chưa có nguyên văn Hán tự.',
      actionableAdviceVi: 'Theo dõi thêm.',
      classicalSource: 'Tử Vi Đẩu Số Tân Biên',
      classicalStatus: 'verified',
      rarityPct: 12.0,
    };

    const verifiedRule: VanmenhRuleIR = {
      id: 'VM-TT-VERIFIED-TEST-1',
      silo: 'toan-thu',
      stratum: 1,
      domain: 'quan',
      polarity: 'CAT',
      when: { op: 'vo_chinh_dieu', palace: 'Quan Lộc', value: false },
      claimVi: '[Toàn Thư] Tử Vi cư Quan Lộc chủ uy quyền lãnh đạo và nền tảng công danh vững.',
      actionableAdviceVi: 'Phát huy vai trò điều phối.',
      classicalSource: '紫微斗數全書 · 卷二 · 官祿宮',
      hanziOriginal: '紫微居官祿，主掌權柄。',
      classicalStatus: 'verified',
      rarityPct: 8.5,
    };

    expect(isEditorialSynthesisRule(editorialRule)).toBe(true);
    expect(isVerifiedClassicalRule(editorialRule)).toBe(false);
    expect(isVerifiedClassicalRule(unverifiedNoHanziRule)).toBe(false);
    expect(isVerifiedClassicalRule(verifiedRule)).toBe(true);

    const syntheticRuleMap = new Map<string, VanmenhRuleIR>([
      [editorialRule.id, editorialRule],
      [unverifiedNoHanziRule.id, unverifiedNoHanziRule],
      [verifiedRule.id, verifiedRule],
    ]);

    const syntheticSolverReport: SolverReportIR = {
      nodes: [
        {
          nodeId: editorialRule.id,
          silo: 'bazi',
          domain: 'quan',
          polarity: 'CAT',
          stratum: 1,
          claimVi: editorialRule.claimVi,
          actionableAdviceVi: editorialRule.actionableAdviceVi,
          classicalSource: editorialRule.classicalSource,
        },
        {
          nodeId: unverifiedNoHanziRule.id,
          silo: 'nam-phai',
          domain: 'quan',
          polarity: 'CAT',
          stratum: 1,
          claimVi: unverifiedNoHanziRule.claimVi,
          actionableAdviceVi: unverifiedNoHanziRule.actionableAdviceVi,
          classicalSource: unverifiedNoHanziRule.classicalSource,
        },
        {
          nodeId: verifiedRule.id,
          silo: 'toan-thu',
          domain: 'quan',
          polarity: 'CAT',
          stratum: 1,
          claimVi: verifiedRule.claimVi,
          actionableAdviceVi: verifiedRule.actionableAdviceVi,
          classicalSource: verifiedRule.classicalSource,
        },
      ],
    } as unknown as SolverReportIR;

    const citations = collectClassicalCitations({
      domains: ['quan'],
      solverReport: syntheticSolverReport,
      kbRuleMap: syntheticRuleMap,
      patterns: [],
      palaceNames: ['Quan Lộc'],
      fallbackAxioms: [],
      maxCount: 5,
    });

    expect(citations).toHaveLength(1);
    expect(citations[0]!.kind).toBe('kb_rule');
    expect(citations[0]!.hanziOriginal).toBe(verifiedRule.hanziOriginal);
    expect(citations.some((c) => c.quoteVi.includes('Tổng hợp kỹ thuật'))).toBe(false);

    const technicalNotes = collectTechnicalSynthesisNotes({
      domains: ['quan'],
      solverReport: syntheticSolverReport,
      kbRuleMap: syntheticRuleMap,
    });
    expect(technicalNotes).toHaveLength(1);
    expect(technicalNotes[0]!.ruleId).toBe(editorialRule.id);
    expect(technicalNotes[0]!.labelVi).toBe('Tổng hợp kỹ thuật');
    expect(technicalNotes[0]!.sourceVi).toContain('không phải trích dẫn cổ thư');
  });

  it('respects Bazi effectiveStrengthClass and isBorderline, filtering contradictory Thân Vượng vs Thân Nhược claims', () => {
    const temporal = normalizeBirthTemporal({
      year: 2006,
      month: 8,
      day: 31,
      hour: 1,
      minute: 45,
      location: 'Thái Bình',
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
      lateZiPolicy: 'next-day',
    });
    const chart = compileChartIR({ temporal, gender: 'male', targetYear: 2026 });

    // Create a borderline Bazi chart where effectiveStrengthClass is THAN_NHUOC (score near 5000)
    const borderlineWeakBazi = {
      ...chart.bazi,
      strengthClass: 'THAN_VUONG' as const,
      strengthBreakdown: {
        ...chart.bazi.strengthBreakdown,
        effectiveDayMasterScoreBps: 4750,
        effectiveStrengthClass: 'THAN_NHUOC' as const,
      },
    };

    const assessment = assessBaziStrengthConsistency(borderlineWeakBazi);
    expect(assessment.effectiveStrengthClass).toBe('THAN_NHUOC');
    expect(assessment.strengthLabelVi).toBe('Thân Nhược');
    expect(assessment.isBorderline).toBe(true);
    expect(assessment.borderlineNoteVi).toBeTruthy();

    const conflictingStrongRule: VanmenhRuleIR = {
      id: 'VM-BZ-CONFLICT-STRONG',
      silo: 'bazi',
      stratum: 1,
      domain: 'tat_ach',
      polarity: 'CAT',
      when: { op: 'bazi_strength_is', value: 'THAN_VUONG' },
      claimVi: 'Bát Tự Thân Cường vượng quá cần tiết hao.',
      actionableAdviceVi: 'Vận động mạnh.',
      classicalSource: 'Tử Bình Chân Thuyên',
      hanziOriginal: '身強宜洩。',
      classicalStatus: 'verified',
    };

    const alignedWeakRule: VanmenhRuleIR = {
      id: 'VM-BZ-ALIGNED-WEAK',
      silo: 'bazi',
      stratum: 1,
      domain: 'tat_ach',
      polarity: 'CAT',
      when: { op: 'bazi_strength_is', value: 'THAN_NHUOC' },
      claimVi: 'Bát Tự Thân Nhược cần Ấn Tỷ nâng đỡ dưỡng sức.',
      actionableAdviceVi: 'Nghỉ ngơi điều độ.',
      classicalSource: 'Tử Bình Chân Thuyên',
      hanziOriginal: '身弱宜生扶。',
      classicalStatus: 'verified',
    };

    expect(isRuleConsistentWithBaziStrength(conflictingStrongRule, 'THAN_NHUOC')).toBe(false);
    expect(isRuleConsistentWithBaziStrength(alignedWeakRule, 'THAN_NHUOC')).toBe(true);
    expect(isRuleConsistentWithBaziStrength(alignedWeakRule, 'THAN_VUONG')).toBe(false);

    const ruleMap = new Map<string, VanmenhRuleIR>([
      [conflictingStrongRule.id, conflictingStrongRule],
      [alignedWeakRule.id, alignedWeakRule],
    ]);
    const solverReport = {
      nodes: [
        {
          nodeId: conflictingStrongRule.id,
          silo: 'bazi',
          domain: 'tat_ach',
          polarity: 'CAT',
          stratum: 1,
          claimVi: conflictingStrongRule.claimVi,
          actionableAdviceVi: conflictingStrongRule.actionableAdviceVi,
          classicalSource: conflictingStrongRule.classicalSource,
        },
        {
          nodeId: alignedWeakRule.id,
          silo: 'bazi',
          domain: 'tat_ach',
          polarity: 'CAT',
          stratum: 1,
          claimVi: alignedWeakRule.claimVi,
          actionableAdviceVi: alignedWeakRule.actionableAdviceVi,
          classicalSource: alignedWeakRule.classicalSource,
        },
      ],
    } as unknown as SolverReportIR;

    const citations = collectClassicalCitations({
      domains: ['tat_ach'],
      solverReport,
      kbRuleMap: ruleMap,
      patterns: [],
      palaceNames: ['Tật Ách'],
      fallbackAxioms: [],
      bazi: borderlineWeakBazi,
      maxCount: 4,
    });

    expect(citations).toHaveLength(1);
    expect(citations[0]!.quoteVi).toContain('Thân Nhược');
    expect(citations.some((c) => /Thân Cường|Thân Vượng/i.test(c.quoteVi))).toBe(false);

    // Structural hierarchy check on real chart
    const scores = computeExpertPalaceScores(chart.ziweiNamPhai);
    const patterns = detectStructuredPatterns(chart.ziweiNamPhai);
    const hierarchy = rankStructuralHierarchy(chart.ziweiNamPhai, scores, patterns);
    expect(hierarchy.tamPhuongConvergence.focusPalaceName).toBe('Mệnh');
    expect(hierarchy.tamPhuongConvergence.tamHopPalaces).toHaveLength(2);
  });

  it('enhanceChapterReadingV2 orchestrates cache miss -> budget -> Gemini -> Verifier v2 -> cache set, then serves cache hit without calling Gemini or incrementing budget', async () => {
    process.env.UPSTASH_REDIS_REST_URL = 'https://cache.upstash.io';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'secret-cache-token';

    const packet = makeSamplePacket();
    const catalog = buildReadingEntityCatalog(packet);
    const starHandle = catalog.directStarHandles[0]!.handle;
    const palaceHandle = catalog.palaceHandles[0]!.handle;
    const ruleHandle = catalog.ruleHandles[0]!.handle;

    const upstash = makeMockUpstashFetch();
    const geminiFetch = vi.fn(async () => {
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
                      narrativeParagraphVi: `Mạch công việc giữ nhịp bình lặng nhờ ${starHandle} tại ${palaceHandle}, đối chiếu đúng ${ruleHandle}.`,
                      practicalImplicationVi: 'Phù hợp đi từng bước chắc chắn hơn theo kế hoạch trung hạn.',
                      crossCheckBridgeVi: 'Trong khi Tử Vi nhấn mạnh nền tảng ổn định, đối chiếu Bát Tự cũng đi cùng hướng.',
                      declaredPolarity: 'cung_huong',
                      usedHandleIds: [starHandle, palaceHandle, ruleHandle],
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

    const geminiClient = new GeminiReadingClient({
      apiKey: 'unit-test-gemini-key',
      fetchImpl: geminiFetch as unknown as typeof fetch,
    });

    // 1. Cache miss -> budget ok -> Gemini -> Verifier v2 -> cache set
    const first = await enhanceChapterReadingV2({
      packet,
      modelClient: geminiClient,
      cacheOptions: { fetchImpl: upstash.fetchImpl },
      budgetOptions: { limit: 10 },
      allowLiveLlm: true,
    });

    expect(first.ok).toBe(true);
    expect(first.mode).toBe('verified_model');
    expect(first.verified).toBe(true);
    expect(first.cacheStatus).toBe('miss');
    expect(first.tierAttempted).toBe('gemini_v2');
    expect(first.tierSucceeded).toBe('gemini_v2');
    expect(first.verifierOk).toBe(true);
    expect(first.violationCodes).toEqual([]);
    expect(first.enhancement?.narrativeParagraphVi).toContain('Thái Âm');
    expect(first.enhancement?.narrativeParagraphVi).not.toContain('[[');
    expect(first.enhancement?.citedRuleIds).toContain('TB-NGHE-01');
    expect(geminiFetch).toHaveBeenCalledTimes(1);
    expect(upstash.getDailyCount()).toBe(1);
    expect(upstash.kv.size).toBe(1);

    // 2. Subsequent call hits cache immediately -> 0 Gemini calls, 0 extra budget consumption
    const second = await enhanceChapterReadingV2({
      packet,
      modelClient: geminiClient,
      cacheOptions: { fetchImpl: upstash.fetchImpl },
      budgetOptions: { limit: 10 },
      allowLiveLlm: true,
    });

    expect(second.mode).toBe('verified_model');
    expect(second.verified).toBe(true);
    expect(second.cacheStatus).toBe('hit');
    expect(second.tierAttempted).toBe('cache');
    expect(second.tierSucceeded).toBe('cache');
    expect(second.verifierOk).toBe(true);
    expect(second.enhancement?.narrativeParagraphVi).toBe(first.enhancement?.narrativeParagraphVi);
    expect(geminiFetch).toHaveBeenCalledTimes(1);
    expect(upstash.getDailyCount()).toBe(1);
  });

  it('enhanceChapterReadingV2 falls back cleanly on unknown_hour, no_provider, quota_exceeded, timeout, schema_invalid, and verification_failed', async () => {
    const packet = makeSamplePacket();

    // 1. unknown_hour
    const unknownHour = await enhanceChapterReadingV2({
      packet: makeSamplePacket({ hourKnown: false }),
      allowLiveLlm: true,
    });
    expect(unknownHour.mode).toBe('deterministic_fallback');
    expect(unknownHour.fallbackReason).toBe('unknown_hour');
    expect(unknownHour.cacheStatus).toBe('bypass');

    // 2. no_provider (live LLM off & no injected model)
    const noProvider = await enhanceChapterReadingV2({
      packet,
      allowLiveLlm: false,
    });
    expect(noProvider.mode).toBe('deterministic_fallback');
    expect(noProvider.fallbackReason).toBe('no_provider');

    // 2b. Major #5 regression: missing GEMINI_API_KEY MUST NOT burn Upstash daily budget (0 INCR calls)
    process.env.UPSTASH_REDIS_REST_URL = 'https://cache.upstash.io';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'secret-cache-token';
    delete process.env.GEMINI_API_KEY;
    const budgetGuardUpstash = makeMockUpstashFetch();
    const missingKeyGeminiFetch = vi.fn();
    const missingKeyRes = await enhanceChapterReadingV2({
      packet,
      modelClient: new GeminiReadingClient({
        apiKey: '',
        fetchImpl: missingKeyGeminiFetch as unknown as typeof fetch,
      }),
      cacheOptions: { fetchImpl: budgetGuardUpstash.fetchImpl },
      budgetOptions: { limit: 10 },
      allowLiveLlm: true,
    });
    expect(missingKeyRes.mode).toBe('deterministic_fallback');
    expect(missingKeyRes.fallbackReason).toBe('no_provider');
    expect(budgetGuardUpstash.getDailyCount()).toBe(0);
    expect(missingKeyGeminiFetch).not.toHaveBeenCalled();
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;

    // 3. quota_exceeded when Redis unavailable (fail-closed)
    const redisDownClient = new GeminiReadingClient({
      apiKey: 'unit-test-key',
      fetchImpl: vi.fn() as unknown as typeof fetch,
    });
    const redisUnavailable = await enhanceChapterReadingV2({
      packet,
      modelClient: redisDownClient,
      allowLiveLlm: true,
    });
    expect(redisUnavailable.mode).toBe('deterministic_fallback');
    expect(redisUnavailable.fallbackReason).toBe('quota_exceeded');

    // Configure mock Upstash for remaining tests
    process.env.UPSTASH_REDIS_REST_URL = 'https://cache.upstash.io';
    process.env.UPSTASH_REDIS_REST_TOKEN = 'secret-cache-token';

    // 4. quota_exceeded when daily budget exhausted
    const overBudget = makeMockUpstashFetch({ initialCount: 5 });
    const geminiNeverCalled = vi.fn();
    const quotaHit = await enhanceChapterReadingV2({
      packet,
      modelClient: new GeminiReadingClient({
        apiKey: 'unit-test-key',
        fetchImpl: geminiNeverCalled as unknown as typeof fetch,
      }),
      cacheOptions: { fetchImpl: overBudget.fetchImpl },
      budgetOptions: { limit: 5 },
      allowLiveLlm: true,
    });
    expect(quotaHit.mode).toBe('deterministic_fallback');
    expect(quotaHit.fallbackReason).toBe('quota_exceeded');
    expect(geminiNeverCalled).not.toHaveBeenCalled();

    // 5. timeout
    const upstashForTimeout = makeMockUpstashFetch();
    const timeoutFetch = vi.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'));
          });
        }),
    );
    const timedOut = await enhanceChapterReadingV2({
      packet,
      modelClient: new GeminiReadingClient({
        apiKey: 'unit-test-key',
        timeoutMs: 20,
        fetchImpl: timeoutFetch as unknown as typeof fetch,
      }),
      cacheOptions: { fetchImpl: upstashForTimeout.fetchImpl },
      budgetOptions: { limit: 10 },
      allowLiveLlm: true,
    });
    expect(timedOut.mode).toBe('deterministic_fallback');
    expect(timedOut.fallbackReason).toBe('timeout');

    // 6. schema_invalid
    const upstashForSchema = makeMockUpstashFetch();
    const badSchemaFetch = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: '{"schemaVersion":"1.0.0"}' }] } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    });
    const schemaErr = await enhanceChapterReadingV2({
      packet,
      modelClient: new GeminiReadingClient({
        apiKey: 'unit-test-key',
        fetchImpl: badSchemaFetch as unknown as typeof fetch,
      }),
      cacheOptions: { fetchImpl: upstashForSchema.fetchImpl },
      budgetOptions: { limit: 10 },
      allowLiveLlm: true,
    });
    expect(schemaErr.mode).toBe('deterministic_fallback');
    expect(schemaErr.fallbackReason).toBe('schema_invalid');
    expect(schemaErr.verifierOk).toBe(false);
    expect(schemaErr.violationCodes.length).toBeGreaterThan(0);

    // 7. verification_failed (bare hallucinated auxiliary star Lộc Tồn)
    const upstashForVerify = makeMockUpstashFetch();
    const catalog = buildReadingEntityCatalog(packet);
    const hallucinatedFetch = vi.fn(async () => {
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
                      narrativeParagraphVi: `Nhờ ${catalog.directStarHandles[0]!.handle} và sao Lộc Tồn nên rất thuận lợi.`,
                      practicalImplicationVi: 'Tiếp tục ổn định.',
                      declaredPolarity: 'cung_huong',
                      usedHandleIds: [catalog.directStarHandles[0]!.handle],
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
    const verifyErr = await enhanceChapterReadingV2({
      packet,
      modelClient: new GeminiReadingClient({
        apiKey: 'unit-test-key',
        fetchImpl: hallucinatedFetch as unknown as typeof fetch,
      }),
      cacheOptions: { fetchImpl: upstashForVerify.fetchImpl },
      budgetOptions: { limit: 10 },
      allowLiveLlm: true,
    });
    expect(verifyErr.mode).toBe('deterministic_fallback');
    expect(verifyErr.fallbackReason).toBe('verification_failed');
    expect(verifyErr.verifierOk).toBe(false);
    expect(verifyErr.violationCodes.some((c) => c.includes('Lộc Tồn'))).toBe(true);
    expect(upstashForVerify.kv.size).toBe(0);
  });

  it('removes dead deepRead.ts and createRagflowSourceRetriever stub with 404 on /api/expert/deep-read', async () => {
    expect(fs.existsSync(path.resolve(process.cwd(), 'api/_lib/deepRead.ts'))).toBe(false);
    expect('createRagflowSourceRetriever' in readingSourceRetrieverMod).toBe(false);

    const res = await expertRoute.fetch(
      new Request('http://localhost/api/expert/deep-read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      }),
    );
    expect(res.status).toBe(404);
    expect(res.headers.get('X-Request-Id')).toBeTruthy();
  });
});
