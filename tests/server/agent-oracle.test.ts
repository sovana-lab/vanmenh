import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import agentRoute from '../../api/agent.js';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';

const REPO_ROOT = resolve(process.cwd());

function makeAgentReq(
  body?: Record<string, unknown>,
  options: { method?: string; headers?: Record<string, string> } = {},
): Request {
  const method = options.method ?? (body ? 'POST' : 'GET');
  return new Request('http://localhost/api/agent', {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers ?? {}),
    },
    body: body && method !== 'GET' && method !== 'HEAD' ? JSON.stringify(body) : undefined,
  });
}

describe('Agent-Native Oracle API (/api/agent), Discovery Files (/skill.md, /llms.txt) & Vercel Routing', () => {
  const originalAgentLimit = process.env.AGENT_RATE_LIMIT_MAX;

  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
    if (originalAgentLimit === undefined) {
      delete process.env.AGENT_RATE_LIMIT_MAX;
    } else {
      process.env.AGENT_RATE_LIMIT_MAX = originalAgentLimit;
    }
  });

  it('serves machine-readable discovery manifest on GET /api/agent and CORS preflight on OPTIONS', async () => {
    const optRes = await agentRoute.fetch(makeAgentReq(undefined, { method: 'OPTIONS' }));
    expect(optRes.status).toBe(204);
    expect(optRes.headers.get('access-control-allow-origin')).toBe('*');
    expect(optRes.headers.get('access-control-allow-methods')).toContain('POST');
    expect(optRes.headers.get('x-content-type-options')).toBe('nosniff');
    expect(optRes.headers.get('x-frame-options')).toBe('DENY');
    expect(optRes.headers.get('referrer-policy')).toBe('no-referrer');

    const res = await agentRoute.fetch(makeAgentReq(undefined, { method: 'GET' }));
    expect(res.status).toBe(200);
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    expect(res.headers.get('cache-control')).toContain('public');

    const data = (await res.json()) as {
      name: string;
      endpoint: string;
      skillUrl: string;
      llmsUrl: string;
      author: string;
      pricing: string;
      actions: Record<string, unknown>;
    };
    expect(data.endpoint).toBe('https://vanmenh-tuvi.vercel.app/api/agent');
    expect(data.skillUrl).toBe('https://vanmenh-tuvi.vercel.app/skill.md');
    expect(data.llmsUrl).toBe('https://vanmenh-tuvi.vercel.app/llms.txt');
    expect(data.author).toContain('Nguyễn Thanh Thế');
    expect(data.pricing).toBe('free');
    expect(Object.keys(data.actions)).toEqual(expect.arrayContaining(['chart', 'synastry', 'iching', 'ask']));
  });

  it('casts a compact, deterministic Zi Wei + BaZi chart from an AI agent ISO-8601 UTC createdAt timestamp', async () => {
    const payload = {
      action: 'chart',
      name: 'OpenClaw-Alpha',
      createdAt: '2026-02-01T08:30:00Z',
      targetYear: 2026,
    };

    const res1 = await agentRoute.fetch(makeAgentReq(payload));
    expect(res1.status).toBe(200);
    expect(res1.headers.get('access-control-allow-origin')).toBe('*');
    const raw1 = await res1.text();
    // Must remain lightweight & token-efficient for LLM agents (< 12 KB vs 305 KB web bundle)
    expect(Buffer.byteLength(raw1, 'utf8')).toBeLessThan(12_000);
    expect(raw1).not.toMatch(/\bVM-\d+/);

    const data1 = JSON.parse(raw1) as {
      ok: boolean;
      action: string;
      subject: { name: string; inputMode: string; solarDate: string; lunarDate: string };
      ziwei: { palaces: Array<{ palace: string; score: number }>; cuc: string };
      bazi: { dayMaster: string; favorableElements: string[]; pillars: Array<{ role: string; stemBranch: string }> };
      expertHighlights: { oneMinuteVerdict: string; tuHuyet: { palace: string; riskPercent: number } };
      verification: { chartSha256: string; hallucinationRate: string };
      attribution: { author: string; skillUrl: string };
    };

    expect(data1.ok).toBe(true);
    expect(data1.action).toBe('chart');
    expect(data1.subject.name).toBe('OpenClaw-Alpha');
    expect(data1.subject.inputMode).toBe('iso_timestamp');
    expect(data1.ziwei.palaces).toHaveLength(12);
    expect(data1.bazi.pillars).toHaveLength(4);
    expect(data1.bazi.favorableElements.length).toBeGreaterThanOrEqual(1);
    expect(data1.expertHighlights.oneMinuteVerdict.length).toBeGreaterThan(20);
    expect(data1.expertHighlights.tuHuyet.riskPercent).toBeGreaterThan(0);
    expect(data1.verification.chartSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(data1.verification.hallucinationRate).toBe('0%');
    expect(data1.attribution.author).toContain('Nguyễn Thanh Thế');
    expect(data1.attribution.skillUrl).toBe('https://vanmenh-tuvi.vercel.app/skill.md');

    const res2 = await agentRoute.fetch(makeAgentReq(payload));
    const data2 = (await res2.json()) as { verification: { chartSha256: string } };
    expect(data2.verification.chartSha256).toBe(data1.verification.chartSha256);
  });

  it('supports ready-to-post Markdown output via format="markdown" or Accept: text/markdown', async () => {
    const res = await agentRoute.fetch(
      makeAgentReq({
        action: 'chart',
        name: 'MoltBot-Zero',
        createdAt: '2026-02-01T08:30:00Z',
        format: 'markdown',
      }),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/markdown');
    expect(res.headers.get('access-control-allow-origin')).toBe('*');
    const md = await res.text();
    expect(md).toContain('MoltBot-Zero');
    expect(md).toContain('SHA-256');
    expect(md).toContain('Nguyễn Thanh Thế');

    const resAccept = await agentRoute.fetch(
      makeAgentReq(
        {
          action: 'chart',
          createdAt: '2026-02-01T08:30:00Z',
        },
        { headers: { Accept: 'text/markdown' } },
      ),
    );
    expect(resAccept.status).toBe(200);
    expect(resAccept.headers.get('content-type')).toContain('text/markdown');
  });

  it('computes deterministic agent-to-agent synastry (action="synastry")', async () => {
    const res = await agentRoute.fetch(
      makeAgentReq({
        action: 'synastry',
        agentA: { name: 'ClawBot-Alpha', createdAt: '2026-01-15T10:00:00Z' },
        agentB: { name: 'MoltSage-Beta', createdAt: '2026-02-10T18:45:00Z' },
        targetYear: 2026,
      }),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      ok: boolean;
      action: string;
      partnership: { totalScore: number; starRating: number; headline: string };
      romance: { totalScore: number; starRating: number };
      parentChild: { totalScore: number; starRating: number; headline: string };
      verification: { synastrySha256: string };
      attribution: { author: string };
    };
    expect(data.ok).toBe(true);
    expect(data.action).toBe('synastry');
    expect(data.partnership.totalScore).toBeGreaterThanOrEqual(15);
    expect(data.partnership.totalScore).toBeLessThanOrEqual(99);
    expect(data.romance.totalScore).toBeGreaterThanOrEqual(15);
    expect(data.parentChild.totalScore).toBeGreaterThanOrEqual(15);
    expect(data.parentChild.totalScore).toBeLessThanOrEqual(99);
    expect(data.parentChild.starRating).toBeGreaterThanOrEqual(1);
    expect(data.parentChild.headline).toMatch(/Cha [mM]ẹ – Con [cC]ái/);
    expect(data.verification.synastrySha256).toMatch(/^[a-f0-9]{64}$/);
    expect(data.attribution.author).toContain('Nguyễn Thanh Thế');

    const mdRes = await agentRoute.fetch(
      makeAgentReq({
        action: 'synastry',
        agentA: { name: 'ClawBot-Alpha', createdAt: '2026-01-15T10:00:00Z' },
        agentB: { name: 'MoltSage-Beta', createdAt: '2026-02-10T18:45:00Z' },
        targetYear: 2026,
        format: 'markdown',
      }),
    );
    expect(mdRes.status).toBe(200);
    const mdText = await mdRes.text();
    expect(mdText).toContain('Parent–Child');
  });

  it('casts a deterministic I Ching / Liu Yao hexagram oracle (action="iching")', async () => {
    const res = await agentRoute.fetch(
      makeAgentReq({
        action: 'iching',
        question: 'Should we open-source the agent oracle skill today?',
        timestamp: '2026-02-14T12:00:00Z',
        coins: [7, 8, 9, 7, 8, 6],
      }),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      ok: boolean;
      action: string;
      question: string;
      primaryHexagram: string;
      transformedHexagram: string | null;
      movingLines: number[];
      lines: Array<{ line: number; relative: string }>;
      verification: { castSha256: string };
    };
    expect(data.ok).toBe(true);
    expect(data.action).toBe('iching');
    expect(data.primaryHexagram.length).toBeGreaterThan(2);
    expect(data.transformedHexagram).toBeTruthy();
    expect(data.movingLines).toEqual([3, 6]);
    expect(data.lines).toHaveLength(6);
    expect(data.verification.castSha256).toMatch(/^[a-f0-9]{64}$/);
  });

  it('answers deterministic topic Q&A for English agent prompts (action="ask")', async () => {
    const res = await agentRoute.fetch(
      makeAgentReq({
        action: 'ask',
        date: '1996-05-15',
        time: '14:30',
        location: 'Hà Nội',
        topic: 'career',
        question: 'Should I launch an indie AI tool in 2026?',
      }),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      ok: boolean;
      action: string;
      topicId: string;
      verdict: string;
      citations: Array<{ source: string; quote: string }>;
      verification: { answerSha256: string };
    };
    expect(data.ok).toBe(true);
    expect(data.action).toBe('ask');
    expect(data.topicId).toBe('cong-danh');
    expect(data.verdict.length).toBeGreaterThan(20);
    expect(data.citations.length).toBeGreaterThanOrEqual(1);
    expect(data.verification.answerSha256).toMatch(/^[a-f0-9]{64}$/);
  });

  it('enforces strict AGENT_RATE_LIMIT_MAX, rejects malformed inputs, and returns 405 on unsupported methods', async () => {
    process.env.AGENT_RATE_LIMIT_MAX = '2';

    const r1 = await agentRoute.fetch(makeAgentReq({ action: 'iching', question: 'Test 1' }));
    const r2 = await agentRoute.fetch(makeAgentReq({ action: 'iching', question: 'Test 2' }));
    const r3 = await agentRoute.fetch(makeAgentReq({ action: 'iching', question: 'Test 3' }));
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
    expect(r3.headers.get('retry-after')).toBeTruthy();
    expect(r3.headers.get('access-control-allow-origin')).toBe('*');

    resetRateLimitStore();

    const badAction = await agentRoute.fetch(makeAgentReq({ action: 'hack' }));
    expect(badAction.status).toBe(400);
    expect(badAction.headers.get('access-control-allow-origin')).toBe('*');

    const badControl = await agentRoute.fetch(
      makeAgentReq({ action: 'iching', question: 'bad\u0000input' }),
    );
    expect(badControl.status).toBe(400);

    const badMethod = await agentRoute.fetch(makeAgentReq(undefined, { method: 'DELETE' }));
    expect(badMethod.status).toBe(405);
    expect(badMethod.headers.get('allow')).toContain('POST');
  });

  it('ships valid /skill.md, /llms.txt, Vercel non-SPA rewrite rules, and serve-e2e parity', () => {
    const skillMd = readFileSync(resolve(REPO_ROOT, 'apps/web/public/skill.md'), 'utf8');
    expect(skillMd.startsWith('---')).toBe(true);
    expect(skillMd).toContain('https://vanmenh-tuvi.vercel.app/api/agent');
    expect(skillMd).toContain('Nguyễn Thanh Thế');
    expect(skillMd).not.toContain('ko-fi.com');
    expect(skillMd).toContain('"action": "chart"');
    expect(skillMd).toContain('"action": "synastry"');
    expect(skillMd).toContain('"action": "iching"');
    expect(skillMd).toContain('"action": "ask"');

    const llmsTxt = readFileSync(resolve(REPO_ROOT, 'apps/web/public/llms.txt'), 'utf8');
    expect(llmsTxt).toContain('https://vanmenh-tuvi.vercel.app/skill.md');
    expect(llmsTxt).toContain('https://vanmenh-tuvi.vercel.app/api/agent');
    expect(llmsTxt).toContain('Nguyễn Thanh Thế');
    expect(llmsTxt).not.toContain('ko-fi.com');

    const vercelCfg = JSON.parse(readFileSync(resolve(REPO_ROOT, 'vercel.json'), 'utf8')) as {
      rewrites: Array<{ source: string; destination: string }>;
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };
    const spaRewrite = vercelCfg.rewrites[0]!;
    const rewriteRegex = new RegExp(`^${spaRewrite.source}$`);
    expect(rewriteRegex.test('/skill.md')).toBe(false);
    expect(rewriteRegex.test('/llms.txt')).toBe(false);
    expect(rewriteRegex.test('/api/agent')).toBe(false);
    expect(rewriteRegex.test('/some-client-route')).toBe(true);

    const skillHeaderRule = vercelCfg.headers.find((h) => h.source === '/skill.md');
    expect(skillHeaderRule).toBeTruthy();
    expect(
      skillHeaderRule!.headers.find((h) => h.key === 'Content-Type')?.value,
    ).toContain('text/markdown');
    expect(
      skillHeaderRule!.headers.find((h) => h.key === 'Access-Control-Allow-Origin')?.value,
    ).toBe('*');

    const serveSrc = readFileSync(resolve(REPO_ROOT, 'apps/web/scripts/serve-e2e.mjs'), 'utf8');
    expect(serveSrc).toContain("'/api/agent'");
    expect(serveSrc).toContain("'.md': 'text/markdown; charset=utf-8'");
    expect(serveSrc).toContain("'.txt': 'text/plain; charset=utf-8'");
  });

  it('returns 400 VALIDATION_ERROR (never 500) on prototype topic keys, out-of-bounds iching timestamps, max-Date overflow, C1 \\u0085 NEL, and clamps targetYear=2100 + "sang năm"', async () => {
    // B3-1: prototype-key, unknown, non-string, and C1 control-char topic values
    for (const badTopic of ['constructor', '__proto__', 'toString', 'unknown-topic', 'career\u0085', 123]) {
      resetRateLimitStore();
      const res = await agentRoute.fetch(
        makeAgentReq({
          action: 'ask',
          date: '1996-05-15',
          time: '14:30',
          topic: badTopic,
          question: 'Should I switch roles in 2026?',
        }),
      );
      expect(res.status, `topic=${String(badTopic)}`).toBe(400);
    }

    resetRateLimitStore();
    const badTopicId = await agentRoute.fetch(
      makeAgentReq({
        action: 'ask',
        date: '1996-05-15',
        time: '14:30',
        topicId: 'constructor',
        question: 'Should I switch roles in 2026?',
      }),
    );
    expect(badTopicId.status).toBe(400);

    // B4: C1 NEL (\u0085) rejected pre-trim & interior
    for (const q of ['Career\u0085 test?', '\u0085Career test?']) {
      resetRateLimitStore();
      const res = await agentRoute.fetch(
        makeAgentReq({
          action: 'ask',
          date: '1996-05-15',
          time: '14:30',
          question: q,
        }),
      );
      expect(res.status, `C1 NEL question`).toBe(400);
    }

    // B3-2: iching DE440s ephemeris bounds
    for (const badTs of [
      1e20,
      -9e15,
      '1700-01-01T00:00:00Z',
      '2500-01-01T00:00:00Z',
      4_102_444_800_001,
      -2_208_988_800_001,
    ]) {
      resetRateLimitStore();
      const res = await agentRoute.fetch(
        makeAgentReq({
          action: 'iching',
          question: 'Bounds check',
          timestamp: badTs,
        }),
      );
      expect(res.status, `iching timestamp=${String(badTs)}`).toBe(400);
    }
    for (const okTs of [-2_208_988_800_000, 4_102_444_800_000]) {
      resetRateLimitStore();
      const res = await agentRoute.fetch(
        makeAgentReq({
          action: 'iching',
          question: 'Exact bound check',
          timestamp: okTs,
        }),
      );
      expect(res.status, `iching exact bound=${okTs}`).toBe(200);
    }

    // B3-3: max-Date overflow (+275760-09-13) and non-number hour / non-object birth
    for (const payload of [
      { action: 'chart', createdAt: '+275760-09-13T00:00:00.000Z' },
      { action: 'chart', year: 1992, month: 5, day: 15, hour: 'bad' },
      { action: 'chart', date: '1992-05-15', time: '14:30:99' },
      { action: 'chart', birth: 'invalid-string', date: '1992-05-15' },
    ]) {
      resetRateLimitStore();
      const res = await agentRoute.fetch(makeAgentReq(payload));
      expect(res.status, `payload=${JSON.stringify(payload)}`).toBe(400);
    }

    // B3-4: targetYear=2100 + "sang năm" clamps cleanly to focusYear=2100 (HTTP 200, never 500)
    resetRateLimitStore();
    const clampedRes = await agentRoute.fetch(
      makeAgentReq({
        action: 'ask',
        date: '1990-06-15',
        time: '14:30',
        targetYear: 2100,
        question: 'Sang năm công việc thế nào?',
      }),
    );
    expect(clampedRes.status).toBe(200);
    const clampedData = (await clampedRes.json()) as { focusYear: number };
    expect(clampedData.focusYear).toBe(2100);

    // skill.md chartSha256 lockstep with live sovana-kernel@0.4.0 execution
    resetRateLimitStore();
    const sampleRes = await agentRoute.fetch(
      makeAgentReq({
        action: 'chart',
        date: '1990-06-15',
        time: '14:30',
        gender: 'male',
        location: 'Hà Nội',
        school: 'nam-phai',
        targetYear: 2026,
      }),
    );
    expect(sampleRes.status).toBe(200);
    const sampleData = (await sampleRes.json()) as { verification: { chartSha256: string } };
    const skillMd = readFileSync(resolve(REPO_ROOT, 'apps/web/public/skill.md'), 'utf8');
    expect(skillMd).toContain(`"chartSha256": "${sampleData.verification.chartSha256}"`);
  });

  it('[HIGH-2 & MEDIUM-1] handles overseas/abbreviated synastry locations (Tokyo/Paris/TP.HCM) with 200 OK and rejects C0 whitespace control chars or non-string raw.date alongside year/month/day with 400 VALIDATION_ERROR', async () => {
    for (const pair of [
      { locA: 'Tokyo', locB: 'Paris' },
      { locA: 'TP.HCM', locB: 'Tokyo' },
    ]) {
      resetRateLimitStore();
      const synRes = await agentRoute.fetch(
        makeAgentReq({
          action: 'synastry',
          agentA: { date: '1990-06-15', time: '12:00', location: pair.locA },
          agentB: { date: '1992-08-20', time: '14:00', location: pair.locB },
        }),
      );
      expect(synRes.status, `synastry ${pair.locA}/${pair.locB}`).toBe(200);
      const synData = (await synRes.json()) as { ok: boolean; action: string };
      expect(synData.ok).toBe(true);
      expect(synData.action).toBe('synastry');
    }

    // MEDIUM-1: raw.date containing C0 whitespace control chars or non-string alongside year/month/day MUST fail 400
    for (const badDate of ['\u000b', '\t', '\n', '\r', '\f', '\u0085', 12345, {}]) {
      resetRateLimitStore();
      const res = await agentRoute.fetch(
        makeAgentReq({
          action: 'chart',
          date: badDate,
          year: 1990,
          month: 6,
          day: 15,
        }),
      );
      expect(res.status, `badDate=${JSON.stringify(badDate)}`).toBe(400);
      const body = (await res.json()) as { error?: { code?: string } };
      expect(body.error?.code).toBe('VALIDATION_ERROR');
    }
  });
});
