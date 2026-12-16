import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import chartBundleRoute from '../../api/chart/bundle.js';
import expertAskRoute from '../../api/expert/[action].js';
import healthRoute from '../../api/health.js';
import { ensureServerDataReady, getKbRules } from '../../api/_lib/data.js';
import {
  MAX_ENHANCE_TOKEN_LENGTH,
  computeChartSha256,
  computePacketHash,
  signEnhanceToken,
  verifyEnhanceToken,
} from '../../api/_lib/enhanceToken.js';
import { STAR_PLAIN_PROFILE } from '../../api/_lib/expertSynthesis.js';
import type { ExpertQaAnswer, ExpertReportViewModel } from '../../api/_lib/expertTypes.js';
import {
  BIRTH_PII_CHART_CONTEXT_KEYS,
  stripBirthPiiFromChartContext,
} from '../../api/_lib/feedback.js';
import { executeMcpTool } from '../../api/_lib/mcp/handlers.js';
import { effectivePalaceEvidence } from '../../api/_lib/palaceEvidence.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';

const FORBIDDEN_MEDICAL_RE =
  /tim mạch|huyết áp|đường huyết|dạ dày|gan thận|gan mật|phòng bệnh sớm|thận thủy|ung thư|đột quỵ|tiểu đường/i;

const FORBIDDEN_II11_RE = /\b11\.[12](?:\.\d+)?\b/;

const SCHOOLS = ['nam-phai', 'toan-thu', 'bac-phai-phi-tinh'] as const;

const TEST_CHARTS = [
  {
    label: '2006-male-suu',
    birthInput: {
      name: 'Nguyễn Thanh Thế',
      gender: 'male' as const,
      year: 2006,
      month: 8,
      day: 31,
      hour: 1,
      minute: 45,
      calendarMode: 'VN_HISTORICAL' as const,
      leapMonthPolicy: 'keep' as const,
      lateZiPolicy: 'next-day' as const,
      birthLocation: 'Thái Bình',
      currentLocation: 'Hà Nội',
      targetYear: 2026,
      birthTimeMode: 'EXACT_TIME' as const,
      twinPosition: 'SANG' as const,
      hospitalVerifiedHour: true,
      lockedShichenBranch: null,
    },
    mcp: { date: '2006-08-31', time: '01:45', gender: 'male', location: 'Thái Bình' },
  },
  {
    label: '1992-female-ngo',
    birthInput: {
      name: 'Trần Minh Anh',
      gender: 'female' as const,
      year: 1992,
      month: 11,
      day: 20,
      hour: 12,
      minute: 15,
      calendarMode: 'VN_HISTORICAL' as const,
      leapMonthPolicy: 'keep' as const,
      lateZiPolicy: 'next-day' as const,
      birthLocation: 'TP. Hồ Chí Minh',
      currentLocation: 'TP. Hồ Chí Minh',
      targetYear: 2026,
      birthTimeMode: 'EXACT_TIME' as const,
      twinPosition: 'SANG' as const,
      hospitalVerifiedHour: true,
      lockedShichenBranch: null,
    },
    mcp: { date: '1992-11-20', time: '12:15', gender: 'female', location: 'TP. Hồ Chí Minh' },
  },
  {
    label: '1988-male-tuat',
    birthInput: {
      name: 'Lê Hoàng Nam',
      gender: 'male' as const,
      year: 1988,
      month: 4,
      day: 12,
      hour: 20,
      minute: 30,
      calendarMode: 'VN_HISTORICAL' as const,
      leapMonthPolicy: 'keep' as const,
      lateZiPolicy: 'next-day' as const,
      birthLocation: 'Hà Nội',
      currentLocation: 'Đà Nẵng',
      targetYear: 2026,
      birthTimeMode: 'EXACT_TIME' as const,
      twinPosition: 'SANG' as const,
      hospitalVerifiedHour: true,
      lockedShichenBranch: null,
    },
    mcp: { date: '1988-04-12', time: '20:30', gender: 'male', location: 'Hà Nội' },
  },
] as const;

describe('Gen-6 Security Hardening Regression Suite (H1, M2, L1)', () => {
  const originalFetch = globalThis.fetch;
  const savedEnv: Record<string, string | undefined> = {};
  const envKeys = [
    'ENHANCE_TOKEN_SECRET',
    'RECT_TOKEN_SECRET',
    'VERCEL',
    'NODE_ENV',
    'GITHUB_FEEDBACK_TOKEN',
    'GITHUB_FEEDBACK_REPO',
  ];

  beforeAll(async () => {
    await ensureServerDataReady();
  });

  beforeEach(() => {
    for (const k of envKeys) {
      savedEnv[k] = process.env[k];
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

  describe('Fix H1: Purge II.11.* citations & organ/disease Ziwei tat_ach claims', () => {
    it('palaceEvidence & loaded KB catalog emit ZERO 11.1.* / 11.2.* strings across all rules', () => {
      const rules = getKbRules();
      expect(rules.length).toBeGreaterThan(1500);

      for (const rule of rules) {
        expect(
          rule.classicalSource,
          `Rule ${rule.id} leaked II.11.* citation: ${rule.classicalSource}`,
        ).not.toMatch(FORBIDDEN_II11_RE);
      }

      // Spot-check formerly hardcoded Tật Ách rules
      for (const id of ['VM-CC-050', 'VM-CT-108', 'VM-CT-268', 'VM-CT-304']) {
        const rule = rules.find((r) => r.id === id);
        expect(rule, `Expected KB rule ${id}`).toBeDefined();
        expect(rule!.classicalSource).not.toMatch(FORBIDDEN_II11_RE);
        expect(rule!.classicalSource).toContain('không trích dẫn mục II.11');
      }

      // Defensive pass-through check on effectivePalaceEvidence with synthetic 11.2.* source
      const syntheticTatAch = effectivePalaceEvidence({
        id: 'VM-TT-SYNTHETIC',
        silo: 'nam-phai',
        domain: 'tat_ach',
        polarity: 'TRUNG',
        weight: 1,
        when: { op: 'star_in_palace', star: 'Liêm Trinh', palace: 'Tật Ách' },
        claimVi: 'Cung Tật Ách có Liêm Trinh.',
        classicalSource: 'Tân Biên II · mục 11.2.1',
        classicalStatus: 'editorial_synthesis',
      } as Parameters<typeof effectivePalaceEvidence>[0]);
      expect(syntheticTatAch.classicalSource).not.toMatch(FORBIDDEN_II11_RE);
      expect(syntheticTatAch.classicalSource).toContain('không trích dẫn mục II.11');

      // STAR_PLAIN_PROFILE health notes must never carry organ/disease claims
      for (const [star, profile] of Object.entries(STAR_PLAIN_PROFILE)) {
        expect(profile.healthNote, `STAR_PLAIN_PROFILE[${star}].healthNote`).not.toMatch(
          FORBIDDEN_MEDICAL_RE,
        );
      }
    });

    it('expertQa (topicId: suc-khoe), expertSynthesis, and MCP ask_ziwei_master emit ZERO organ/disease strings & ZERO 11.1/11.2 citations across all 3 schools', async () => {
      for (const school of SCHOOLS) {
        for (const fixture of TEST_CHARTS) {
          resetRateLimitStore();

          // 1. Expert Q&A (suc-khoe)
          const qaRes = await expertAskRoute.fetch(
            new Request('http://localhost/api/expert/ask', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                birthInput: { ...fixture.birthInput, activeSilo: school },
                topicId: 'suc-khoe',
                questionText: 'Nhịp sinh hoạt và sức khỏe của tôi năm nay cần lưu tâm điều gì?',
              }),
            }),
          );
          expect(qaRes.status, `expertQa ${school}/${fixture.label}`).toBe(200);
          const qaJson = (await qaRes.json()) as { ok: boolean; answer: ExpertQaAnswer };
          expect(qaJson.ok).toBe(true);
          const qaSerialized = JSON.stringify(qaJson.answer);
          expect(
            qaSerialized,
            `expertQa medical leak [${school}/${fixture.label}]`,
          ).not.toMatch(FORBIDDEN_MEDICAL_RE);
          expect(
            qaSerialized,
            `expertQa II.11.* leak [${school}/${fixture.label}]`,
          ).not.toMatch(FORBIDDEN_II11_RE);

          // 2. Expert Synthesis via POST /api/chart/bundle
          const bundleRes = await chartBundleRoute.fetch(
            new Request('http://localhost/api/chart/bundle', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                birthInput: { ...fixture.birthInput, activeSilo: school },
                includeXray: true,
              }),
            }),
          );
          expect(bundleRes.status, `bundle ${school}/${fixture.label}`).toBe(200);
          const bundleJson = (await bundleRes.json()) as {
            expertReport?: ExpertReportViewModel;
          };
          expect(bundleJson.expertReport).toBeDefined();
          const reportSerialized = JSON.stringify(bundleJson.expertReport);
          expect(
            reportSerialized,
            `expertSynthesis medical leak [${school}/${fixture.label}]`,
          ).not.toMatch(FORBIDDEN_MEDICAL_RE);
          expect(
            reportSerialized,
            `expertSynthesis II.11.* leak [${school}/${fixture.label}]`,
          ).not.toMatch(FORBIDDEN_II11_RE);

          // 3. MCP ask_ziwei_master (health question)
          const mcpRes = await executeMcpTool('ask_ziwei_master', {
            ...fixture.mcp,
            activeSilo: school,
            targetYear: 2026,
            topic: 'health',
            question: 'Tình trạng sức khỏe và nhịp nghỉ ngơi năm nay cần chú ý gì?',
          });
          expect(mcpRes.ok, `ask_ziwei_master ${school}/${fixture.label}`).toBe(true);
          if (mcpRes.ok) {
            const mcpCombined = `${mcpRes.markdown}\n${JSON.stringify(mcpRes.structuredContent)}`;
            expect(
              mcpCombined,
              `MCP ask_ziwei_master medical leak [${school}/${fixture.label}]`,
            ).not.toMatch(FORBIDDEN_MEDICAL_RE);
            expect(
              mcpCombined,
              `MCP ask_ziwei_master II.11.* leak [${school}/${fixture.label}]`,
            ).not.toMatch(FORBIDDEN_II11_RE);
          }
        }
      }
    });
  });

  describe('Fix M2: Feedback Birth/Shichen PII Stripping & /api/health POST Gating', () => {
    it('stripBirthPiiFromChartContext strips trueSolarTime & shichen keys while retaining non-PII knobs', () => {
      for (const requiredKey of [
        'birthDate',
        'birthTime',
        'birthLocation',
        'trueSolarTime',
        'civilShichenVi',
        'trueSolarShichenVi',
        'effectiveShichenBranch',
      ]) {
        expect(BIRTH_PII_CHART_CONTEXT_KEYS.has(requiredKey)).toBe(true);
      }

      const stripped = stripBirthPiiFromChartContext({
        birthDate: '1995-11-03',
        birthTime: '08:50',
        birthLocation: 'TP. Hồ Chí Minh',
        trueSolarTime: '09:13',
        civilShichenVi: 'Thìn',
        trueSolarShichenVi: 'Tỵ',
        effectiveShichenBranch: 4,
        true_solar_time: '09:13',
        CIVIL_SHICHEN_VI: 'Thìn',
        timeMode: 'civil',
        activeSilo: 'nam-phai',
        calendarMode: 'VN_HISTORICAL',
        leapMonthPolicy: 'keep',
        chartSha256: 'abc123def456',
      });

      expect(stripped).toEqual({
        timeMode: 'civil',
        activeSilo: 'nam-phai',
        calendarMode: 'VN_HISTORICAL',
        leapMonthPolicy: 'keep',
        chartSha256: 'abc123def456',
      });

      expect(stripBirthPiiFromChartContext(null)).toBeNull();
      expect(
        stripBirthPiiFromChartContext({
          trueSolarTime: '09:13',
          civilShichenVi: 'Thìn',
          trueSolarShichenVi: 'Tỵ',
          effectiveShichenBranch: 4,
        }),
      ).toBeNull();
    });

    it('gates POST /api/health strictly to action=feedback or /api/feedback and rejects bare POST /api/health with 405', async () => {
      // Bare POST /api/health -> 405 Method Not Allowed
      const barePost = await healthRoute.fetch(
        new Request('https://vanmenh.sovana.ai/api/health', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://vanmenh.sovana.ai',
            'X-Forwarded-For': '203.0.113.90',
          },
          body: JSON.stringify({ rating: 5, message: 'Should be rejected on bare /api/health' }),
        }),
      );
      expect(barePost.status).toBe(405);
      expect(barePost.headers.get('allow')).toContain('GET');

      // Wrong action query param -> 405
      const wrongActionPost = await healthRoute.fetch(
        new Request('https://vanmenh.sovana.ai/api/health?action=other', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://vanmenh.sovana.ai',
            'X-Forwarded-For': '203.0.113.91',
          },
          body: JSON.stringify({ rating: 5, message: 'Wrong action' }),
        }),
      );
      expect(wrongActionPost.status).toBe(405);

      // GET /api/health still returns 200
      const getHealth = await healthRoute.fetch(
        new Request('https://vanmenh.sovana.ai/api/health', {
          method: 'GET',
          headers: { 'X-Forwarded-For': '203.0.113.92' },
        }),
      );
      expect(getHealth.status).toBe(200);
      const healthBody = (await getHealth.json()) as { ok: boolean };
      expect(healthBody.ok).toBe(true);
    });

    it('accepts POST /api/health?action=feedback and POST /api/feedback while stripping trueSolarTime & shichen PII from stdout logs and GitHub payload', async () => {
      const infoLogs: string[] = [];
      vi.spyOn(console, 'info').mockImplementation((...args: unknown[]) => {
        infoLogs.push(args.map(String).join(' '));
      });

      const payload = {
        rating: 5,
        category: 'chart_mismatch',
        message: 'Kiểm tra ẩn thông tin giờ sinh mặt trời.',
        includeChartContext: true,
        chartContext: {
          birthDate: '1995-11-03',
          birthTime: '08:50',
          birthLocation: 'TP. Hồ Chí Minh',
          trueSolarTime: '09:13',
          civilShichenVi: 'Giờ Thìn (07-09)',
          trueSolarShichenVi: 'Giờ Tỵ (09-11)',
          effectiveShichenBranch: 4,
          timeMode: 'civil',
          activeSilo: 'nam-phai',
          calendarMode: 'VN_HISTORICAL',
          leapMonthPolicy: 'keep',
          chartSha256: 'sha256-safe-knobs',
        },
      };

      // 1. Direct /api/health?action=feedback (Vercel rewrite path, no GitHub token -> stdout log)
      delete process.env.GITHUB_FEEDBACK_TOKEN;
      const rewriteRes = await healthRoute.fetch(
        new Request('https://vanmenh.sovana.ai/api/health?action=feedback', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://vanmenh.sovana.ai',
            'X-Forwarded-For': '203.0.113.93',
          },
          body: JSON.stringify(payload),
        }),
      );
      expect([200, 202]).toContain(rewriteRes.status);
      const rewriteJson = (await rewriteRes.json()) as { ok: boolean; referenceId?: string };
      expect(rewriteJson.ok).toBe(true);
      expect(rewriteJson.referenceId).toMatch(/^fb-/);

      const combinedLogs = infoLogs.join('\n');
      for (const secretMarker of [
        'trueSolarTime',
        '09:13',
        'civilShichenVi',
        'trueSolarShichenVi',
        'effectiveShichenBranch',
        '1995-11-03',
        '08:50',
        'TP. Hồ Chí Minh',
      ]) {
        expect(combinedLogs, `stdout leaked ${secretMarker}`).not.toContain(secretMarker);
      }
      expect(combinedLogs).toContain('sha256-safe-knobs');
      expect(combinedLogs).toContain('nam-phai');

      // 2. Direct /api/feedback with mocked GitHub delivery -> verify GitHub body also strips PII
      process.env.GITHUB_FEEDBACK_TOKEN = 'ghp_test_token_only';
      let capturedGitHubBody = '';
      vi.stubGlobal(
        'fetch',
        vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
          capturedGitHubBody = String(init?.body ?? '');
          return new Response(JSON.stringify({ number: 999, html_url: 'https://github.com/example/999' }), {
            status: 201,
            headers: { 'Content-Type': 'application/json' },
          });
        }),
      );

      const directRes = await healthRoute.fetch(
        new Request('https://vanmenh.sovana.ai/api/feedback', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Origin: 'https://vanmenh.sovana.ai',
            'X-Forwarded-For': '203.0.113.94',
          },
          body: JSON.stringify(payload),
        }),
      );
      expect(directRes.status).toBe(200);
      expect(capturedGitHubBody).toContain('sha256-safe-knobs');
      expect(capturedGitHubBody).toContain('nam-phai');
      for (const secretMarker of [
        'trueSolarTime',
        '09:13',
        'civilShichenVi',
        'trueSolarShichenVi',
        'effectiveShichenBranch',
        '1995-11-03',
        '08:50',
        'TP. Hồ Chí Minh',
      ]) {
        expect(capturedGitHubBody, `GitHub issue body leaked ${secretMarker}`).not.toContain(
          secretMarker,
        );
      }
    });
  });

  describe('Fix L1: verifyEnhanceToken <= 8192 cap & mcp/handlers.ts catch block sanitization', () => {
    it('rejects oversized (> 8192 char) enhance tokens cleanly without decoding or throwing while accepting valid tokens', () => {
      expect(MAX_ENHANCE_TOKEN_LENGTH).toBe(8192);
      const secret = 'gen6-test-enhance-secret-32-bytes!!';
      process.env.ENHANCE_TOKEN_SECRET = secret;
      const nowSec = 1_750_000_000;

      // Oversized tokens (8193 chars and 64 KB) rejected immediately with token_too_large
      expect(verifyEnhanceToken('a'.repeat(MAX_ENHANCE_TOKEN_LENGTH + 1), { secret, nowSec })).toEqual({
        ok: false,
        code: 'token_too_large',
      });
      expect(
        verifyEnhanceToken(`${'A'.repeat(65_536)}.${'B'.repeat(43)}`, { secret, nowSec }),
      ).toEqual({
        ok: false,
        code: 'token_too_large',
      });

      // Even without a configured secret, oversized tokens fail fast before secret lookup
      delete process.env.ENHANCE_TOKEN_SECRET;
      expect(verifyEnhanceToken('x'.repeat(MAX_ENHANCE_TOKEN_LENGTH + 1), { nowSec })).toEqual({
        ok: false,
        code: 'token_too_large',
      });

      // Non-string input fails cleanly without throwing
      expect(verifyEnhanceToken(null as unknown as string, { secret, nowSec })).toEqual({
        ok: false,
        code: 'malformed',
      });

      // Valid token <= 8192 chars still verifies cleanly
      const chartSha256 = computeChartSha256({ k: 'gen6-valid-chart' });
      const packetHash = computePacketHash({ topic: 'nghe', ok: true });
      const validToken = signEnhanceToken(
        { chartSha256, topicHashes: { nghe: packetHash } },
        { secret, nowSec },
      );
      expect(validToken.length).toBeLessThanOrEqual(MAX_ENHANCE_TOKEN_LENGTH);
      const verified = verifyEnhanceToken(validToken, {
        secret,
        nowSec: nowSec + 5,
        expectedTopic: 'nghe',
        expectedPacketHash: packetHash,
      });
      expect(verified.ok).toBe(true);
    });

    it('sanitizes unexpected internal/env errors (e.g., RECT_TOKEN_SECRET) in mcp/handlers.ts catch block while preserving safe validation errors', async () => {
      const errorLogs: string[] = [];
      vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
        errorLogs.push(args.map(String).join(' '));
      });

      // Trigger real production RECT_TOKEN_SECRET throw inside rectify_birth_hour
      process.env.VERCEL = '1';
      delete process.env.RECT_TOKEN_SECRET;
      delete process.env.ENHANCE_TOKEN_SECRET;

      const internalErrRes = await executeMcpTool('rectify_birth_hour', {
        date: '1995-06-15',
        gender: 'male',
        location: 'Hà Nội',
        action: 'init',
      });
      expect(internalErrRes.ok).toBe(false);
      if (!internalErrRes.ok) {
        expect(internalErrRes.message).toBe('Internal deterministic engine error.');
        expect(internalErrRes.message).not.toContain('RECT_TOKEN_SECRET');
        expect(internalErrRes.message).not.toContain('ENHANCE_TOKEN_SECRET');
        expect(internalErrRes.message).not.toMatch(/\bat\s+\S+\s*\(/);
      }
      // Server-side console.error recorded the diagnostic
      expect(errorLogs.join('\n')).toContain('[VANMENH_MCP_INTERNAL_ERROR]');

      // Safe user-input validation error is still returned cleanly to callers
      const validationRes = await executeMcpTool('cast_western_natal', {
        date: '1995-06-15',
        location: 'Hà Nội',
      });
      expect(validationRes.ok).toBe(false);
      if (!validationRes.ok) {
        expect(validationRes.message).toContain('explicit birth time');
        expect(validationRes.message).not.toBe('Internal deterministic engine error.');
      }
    });
  });
});
