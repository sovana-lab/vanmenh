import { afterEach, describe, expect, it, vi } from 'vitest';
import { EDGE_VOICE_CANDIDATES } from '../src/edgeTts';
import worker, { type Env } from '../src/index';

const VALID_CHART_SUMMARY =
  'Lá số Nam mạng, sinh giờ Dần. Cung Mệnh tại Tý có Tử Vi (Miếu), Thiên Phủ (Vượng), Tả Phù, Hữu Bật; cung Quan Lộc tại Thìn có Liêm Trinh, Thiên Tướng; cung Tài Bạch tại Thân có Vũ Khúc.';

function makeEnv(overrides: Partial<Env> = {}): Env {
  return {
    AI: {
      run: vi.fn().mockResolvedValue({
        response:
          'Luận giải tổng quan cung Mệnh cho thấy nền tảng vững vàng, làm việc có nguyên tắc và biết giữ chữ tín lâu dài.',
      }),
    },
    ALLOWED_ORIGINS: 'https://vanmenh.app,https://vanmenh-tuvi.vercel.app',
    ...overrides,
  };
}

function makeSynthesizeReq(body: unknown, url = 'https://ai.vanmenh.app/ai/synthesize'): Request {
  return new Request(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://vanmenh.app',
      'CF-Connecting-IP': '203.0.113.88',
    },
    body: JSON.stringify(body),
  });
}

function makeSharpBriefReq(body: unknown, url = 'https://ai.vanmenh.app/ai/sharp-brief'): Request {
  return new Request(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://vanmenh.app',
      'CF-Connecting-IP': '203.0.113.89',
    },
    body: JSON.stringify(body),
  });
}

const VALID_SHARP_PAYLOAD = {
  activeSilo: 'nam-phai',
  chartSummary: VALID_CHART_SUMMARY,
  sharpSignals: [
    {
      id: 'sig-1',
      titleVi: 'Mệnh Tử Phủ tọa Tý vững nền',
      evidenceVi: 'Cung Mệnh tại Tý có Tử Vi (Miếu), Thiên Phủ (Vượng).',
      plainHookVi: 'Tính cách điềm tĩnh, coi trọng chuẩn mực và kế hoạch dài hơi.',
      anchorTagVi: 'Mệnh · Tý',
      recommendedChapterId: 'ban-than',
      tone: 'positive',
    },
    {
      id: 'sig-2',
      titleVi: 'Tài Bạch Vũ Khúc cần kỷ luật dòng tiền',
      evidenceVi: 'Cung Tài Bạch tại Thân có Vũ Khúc.',
      plainHookVi: 'Hợp tích lũy bền bỉ hơn là chạy theo nhịp ngắn hạn.',
      anchorTagVi: 'Tài Bạch · Thân',
      recommendedChapterId: 'tai-dien',
      tone: 'caution',
    },
  ],
  scanVisualCues: ['Mệnh có Tử Vi Thiên Phủ'],
};

describe('vanmenh-ai worker hardening', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('orders native Vietnamese voices first in EDGE_VOICE_CANDIDATES with multilingual fallbacks secondary', () => {
    expect(EDGE_VOICE_CANDIDATES['nam-minh'].map((v) => v.shortName)).toEqual([
      'vi-VN-NamMinhNeural',
      'en-US-BrianMultilingualNeural',
      'en-US-AndrewMultilingualNeural',
    ]);
    expect(EDGE_VOICE_CANDIDATES['hoai-my'].map((v) => v.shortName)).toEqual([
      'vi-VN-HoaiMyNeural',
      'en-US-EmmaMultilingualNeural',
      'en-US-AvaMultilingualNeural',
    ]);
  });

  it('aborts stalled CF AI model in handleSynthesize via per-model AbortController and falls back to next model', async () => {
    let calls = 0;
    const abortedSignals: boolean[] = [];

    const aiRun = vi.fn().mockImplementation(
      (_model: string, _input: unknown, options?: { signal?: AbortSignal }) => {
        calls += 1;
        if (calls === 1) {
          return new Promise((_resolve, reject) => {
            options?.signal?.addEventListener(
              'abort',
              () => {
                abortedSignals.push(true);
                reject(new DOMException('Aborted', 'AbortError'));
              },
              { once: true },
            );
          });
        }
        return Promise.resolve({
          response:
            'Bản luận giải từ model dự phòng: cung Mệnh Tử Vi Thiên Phủ giữ thế ổn định, công danh tiến dần theo từng đại vận.',
        });
      },
    );

    const resp = await worker.fetch(
      makeSynthesizeReq({
        chartSummary: VALID_CHART_SUMMARY,
        focusTopic: 'Tổng quan cốt cách',
      }),
      makeEnv({
        STREAM_PROBE_TIMEOUT_MS: '60',
        AI: { run: aiRun },
      }),
    );

    expect(resp.status).toBe(200);
    expect(calls).toBe(2);
    expect(abortedSignals).toEqual([true]);
    const data = (await resp.json()) as { ok: boolean; readingMarkdown: string };
    expect(data.ok).toBe(true);
    expect(data.readingMarkdown).toContain('model dự phòng');
  });

  it('stops handleSynthesize candidate loop when overall deadline budget is exhausted', async () => {
    let fakeNow = 1_700_000_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => fakeNow);

    let calls = 0;
    const aiRun = vi.fn().mockImplementation(async () => {
      calls += 1;
      fakeNow += 20_000; // Exceeds 18_000ms overall budget after first model fails
      throw new Error('upstream slow failure');
    });

    const resp = await worker.fetch(
      makeSynthesizeReq({
        chartSummary: VALID_CHART_SUMMARY,
        focusTopic: 'Tổng quan cốt cách',
      }),
      makeEnv({ AI: { run: aiRun } }),
    );

    expect(resp.status).toBe(503);
    expect(calls).toBe(1);
  });

  it('aborts stalled CF AI model in handleSharpBrief and falls back to next model or deterministic-fallback on overall deadline', async () => {
    // 1. Per-model AbortController timeout recovers via second candidate
    let calls = 0;
    const abortedSignals: boolean[] = [];
    const fallbackAiRun = vi.fn().mockImplementation(
      (_model: string, _input: unknown, options?: { signal?: AbortSignal }) => {
        calls += 1;
        if (calls === 1) {
          return new Promise(() => {
            options?.signal?.addEventListener(
              'abort',
              () => {
                abortedSignals.push(true);
              },
              { once: true },
            );
          });
        }
        return Promise.resolve({
          response: JSON.stringify({
            headlineVi: 'Nền Mệnh Tử Phủ vững vàng, cần giữ kỷ luật dòng tiền.',
            points: [
              {
                titleVi: 'Mệnh Tử Phủ giữ chuẩn mực',
                insightVi: 'Tính cách điềm tĩnh và có khả năng gánh vác dài hạn.',
                anchorTagVi: 'Mệnh · Tý',
                recommendedChapterId: 'ban-than',
              },
              {
                titleVi: 'Tài Bạch Vũ Khúc trọng tích lũy',
                insightVi: 'Hợp chia quỹ rõ ràng, tránh quyết định vội vàng.',
                anchorTagVi: 'Tài Bạch · Thân',
                recommendedChapterId: 'tai-dien',
              },
            ],
          }),
        });
      },
    );

    const okResp = await worker.fetch(
      makeSharpBriefReq(VALID_SHARP_PAYLOAD),
      makeEnv({
        STREAM_PROBE_TIMEOUT_MS: '60',
        AI: { run: fallbackAiRun },
      }),
    );

    expect(okResp.status).toBe(200);
    expect(calls).toBe(2);
    expect(abortedSignals).toEqual([true]);
    const okData = (await okResp.json()) as { ok: boolean; headlineVi: string; model: string };
    expect(okData.ok).toBe(true);
    expect(okData.headlineVi).toContain('Tử Phủ');
    expect(okData.model).toBe('@cf/meta/llama-3.3-70b-instruct-fp8-fast');

    // 2. Overall deadline exhausted returns deterministic-fallback and skips caching it
    const store = new Map<string, Response>();
    const putSpy = vi.fn(async (req: Request | URL | string, resp: Response) => {
      store.set(req instanceof Request ? req.url : String(req), resp.clone());
    });
    vi.stubGlobal('caches', {
      default: {
        match: vi.fn().mockResolvedValue(undefined),
        put: putSpy,
      },
    });

    let fakeNow = 1_700_000_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => fakeNow);

    let budgetCalls = 0;
    const budgetAiRun = vi.fn().mockImplementation(async () => {
      budgetCalls += 1;
      fakeNow += 20_000;
      throw new Error('stalled');
    });

    const fallbackResp = await worker.fetch(
      makeSharpBriefReq(VALID_SHARP_PAYLOAD),
      makeEnv({ AI: { run: budgetAiRun } }),
    );

    expect(fallbackResp.status).toBe(200);
    expect(budgetCalls).toBe(1);
    expect(putSpy).not.toHaveBeenCalled();
    const fbData = (await fallbackResp.json()) as { ok: boolean; model: string };
    expect(fbData.ok).toBe(true);
    expect(fbData.model).toBe('deterministic-fallback');
  });

  it('caches /ai/sharp-brief via caches.default on custom domain and bypasses on *.workers.dev', async () => {
    const store = new Map<string, Response>();
    const matchSpy = vi.fn(async (req: Request | URL | string) => {
      const hit = store.get(req instanceof Request ? req.url : String(req));
      return hit ? hit.clone() : undefined;
    });
    const putSpy = vi.fn(async (req: Request | URL | string, resp: Response) => {
      store.set(req instanceof Request ? req.url : String(req), resp.clone());
    });
    vi.stubGlobal('caches', { default: { match: matchSpy, put: putSpy } });

    const waitPromises: Promise<unknown>[] = [];
    const ctx = { waitUntil: vi.fn((p: Promise<unknown>) => waitPromises.push(p)) };
    const aiRun = vi.fn().mockResolvedValue({
      response: JSON.stringify({
        headlineVi: 'Nền Mệnh Tử Phủ vững vàng, cần giữ kỷ luật dòng tiền.',
        points: [
          {
            titleVi: 'Mệnh Tử Phủ giữ chuẩn mực',
            insightVi: 'Tính cách điềm tĩnh và có khả năng gánh vác dài hạn.',
            anchorTagVi: 'Mệnh · Tý',
            recommendedChapterId: 'ban-than',
          },
          {
            titleVi: 'Tài Bạch Vũ Khúc trọng tích lũy',
            insightVi: 'Hợp chia quỹ rõ ràng, tránh quyết định vội vàng.',
            anchorTagVi: 'Tài Bạch · Thân',
            recommendedChapterId: 'tai-dien',
          },
        ],
      }),
    });
    const env = makeEnv({ AI: { run: aiRun } });

    // Custom domain: MISS -> cache put -> HIT
    const first = await worker.fetch(makeSharpBriefReq(VALID_SHARP_PAYLOAD), env, ctx);
    await Promise.all(waitPromises);

    expect(first.status).toBe(200);
    expect(first.headers.get('X-Worker-Cache')).toBe('MISS');
    expect(first.headers.get('Cache-Control')).toBe('private, no-store');
    expect(aiRun).toHaveBeenCalledTimes(1);
    expect(putSpy).toHaveBeenCalledTimes(1);
    const [cachedUrl] = putSpy.mock.calls[0] as [URL];
    expect(String(cachedUrl)).toMatch(
      /^https:\/\/ai\.vanmenh\.app\/__cache\/ai\/sharp-brief\/[a-f0-9]{64}$/,
    );

    const second = await worker.fetch(makeSharpBriefReq(VALID_SHARP_PAYLOAD), env, ctx);
    expect(second.status).toBe(200);
    expect(second.headers.get('X-Worker-Cache')).toBe('HIT');
    expect(second.headers.get('Cache-Control')).toBe('private, no-store');
    expect(aiRun).toHaveBeenCalledTimes(1);

    // workers.dev: BYPASS
    const bypass = await worker.fetch(
      makeSharpBriefReq(
        VALID_SHARP_PAYLOAD,
        'https://vanmenh-ai.toanhinh1977.workers.dev/ai/sharp-brief',
      ),
      env,
      ctx,
    );
    expect(bypass.status).toBe(200);
    expect(bypass.headers.get('X-Worker-Cache')).toBe('BYPASS');
    expect(aiRun).toHaveBeenCalledTimes(2);
  });
});
