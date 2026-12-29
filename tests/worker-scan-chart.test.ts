import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import worker, {
  VERCEL_PREVIEW_ORIGIN_RE,
  resetRateLimitBuckets,
  type Env,
} from '../workers/vanmenh-ai/src/index';
import {
  BRANCH_NAMES,
  SHICHEN_REPRESENTATIVE_HOUR,
  normalizeBranchIndex,
  normalizeScanOutput,
  type ChartScanResult,
} from '../workers/vanmenh-ai/src/chartScanner';

// Tiny valid synthetic 1x1 PNG (non-PII)
const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function makeEnv(overrides: Partial<Env> = {}): Env {
  return {
    AI: {
      run: vi.fn().mockRejectedValue(new Error('AI not configured')),
    },
    ALLOWED_ORIGINS: 'https://vanmenh.app,https://vanmenh-tuvi.vercel.app',
    ...overrides,
  };
}

function makeScanReq(
  body: unknown,
  headers: Record<string, string> = {},
): Request {
  return new Request('https://vanmenh-ai.toanhinh1977.workers.dev/ai/scan-chart', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://vanmenh-tuvi.vercel.app',
      'CF-Connecting-IP': '198.51.100.42',
      ...headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('vanmenh-ai POST /ai/scan-chart & Vercel Preview CORS', () => {
  beforeEach(() => {
    resetRateLimitBuckets();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('Vercel Preview CORS regex & preflight', () => {
    it('accepts legitimate Vercel preview origins and rejects spoofed origins', () => {
      expect(VERCEL_PREVIEW_ORIGIN_RE.test('https://vanmenh.vercel.app')).toBe(true);
      expect(VERCEL_PREVIEW_ORIGIN_RE.test('https://vanmenh-abc123.vercel.app')).toBe(true);
      expect(VERCEL_PREVIEW_ORIGIN_RE.test('https://vanmenh-git-feat-v5-team.vercel.app')).toBe(true);

      expect(VERCEL_PREVIEW_ORIGIN_RE.test('https://evil-vanmenh.vercel.app.attacker.com')).toBe(false);
      expect(VERCEL_PREVIEW_ORIGIN_RE.test('https://evil-vanmenh.vercel.app')).toBe(false);
      expect(VERCEL_PREVIEW_ORIGIN_RE.test('http://vanmenh-abc123.vercel.app')).toBe(false);
      expect(VERCEL_PREVIEW_ORIGIN_RE.test('https://vanmenh.vercel.app.evil.com')).toBe(false);
      expect(VERCEL_PREVIEW_ORIGIN_RE.test('https://vanmenh_abc.vercel.app')).toBe(false);
    });

    it('handles OPTIONS preflight for preview origin vs attacker origin', async () => {
      const env = makeEnv();

      const okResp = await worker.fetch(
        new Request('https://vanmenh-ai.toanhinh1977.workers.dev/ai/scan-chart', {
          method: 'OPTIONS',
          headers: {
            Origin: 'https://vanmenh-abc123.vercel.app',
            'Access-Control-Request-Method': 'POST',
          },
        }),
        env,
      );
      expect(okResp.status).toBe(204);
      expect(okResp.headers.get('Access-Control-Allow-Origin')).toBe(
        'https://vanmenh-abc123.vercel.app',
      );

      const badResp = await worker.fetch(
        new Request('https://vanmenh-ai.toanhinh1977.workers.dev/ai/scan-chart', {
          method: 'OPTIONS',
          headers: {
            Origin: 'https://evil-vanmenh.vercel.app.attacker.com',
            'Access-Control-Request-Method': 'POST',
          },
        }),
        env,
      );
      expect(badResp.status).toBe(403);
      expect(badResp.headers.get('Access-Control-Allow-Origin')).toBeNull();
    });
  });

  describe('Request validation, payload cap, rate limit & Turnstile', () => {
    it('returns 413 when body exceeds 1.5 MB cap', async () => {
      const env = makeEnv();
      const oversized = 'A'.repeat(1_600_000);
      const resp = await worker.fetch(
        makeScanReq({ imageBase64: oversized, mimeType: 'image/jpeg' }),
        env,
      );
      expect(resp.status).toBe(413);
      const json = (await resp.json()) as { ok: boolean; error: string };
      expect(json.ok).toBe(false);
    });

    it('returns 400 for disallowed mime types and mismatched data URLs', async () => {
      const env = makeEnv();
      const gifResp = await worker.fetch(
        makeScanReq({ imageBase64: TINY_PNG_BASE64, mimeType: 'image/gif' }),
        env,
      );
      expect(gifResp.status).toBe(400);

      const textResp = await worker.fetch(
        makeScanReq({ imageBase64: TINY_PNG_BASE64, mimeType: 'text/plain' }),
        env,
      );
      expect(textResp.status).toBe(400);

      const mismatchResp = await worker.fetch(
        makeScanReq({
          imageBase64: `data:image/png;base64,${TINY_PNG_BASE64}`,
          mimeType: 'image/jpeg',
        }),
        env,
      );
      expect(mismatchResp.status).toBe(400);
    });

    it('returns 400 for invalid base64 payload', async () => {
      const env = makeEnv();
      const resp = await worker.fetch(
        makeScanReq({ imageBase64: '!!!not-base64!!!', mimeType: 'image/png' }),
        env,
      );
      expect(resp.status).toBe(400);
    });

    it('returns 429 when SYNTH_RATE_LIMITER denies the request', async () => {
      const limit = vi.fn().mockResolvedValue({ success: false });
      const env = makeEnv({ SYNTH_RATE_LIMITER: { limit } });
      const resp = await worker.fetch(
        makeScanReq({ imageBase64: TINY_PNG_BASE64, mimeType: 'image/png' }),
        env,
      );
      expect(resp.status).toBe(429);
      expect(limit).toHaveBeenCalledTimes(1);
    });

    it('enforces Turnstile when TURNSTILE_SECRET is configured', async () => {
      const env = makeEnv({ TURNSTILE_SECRET: 'secret-test-key' });
      const missingResp = await worker.fetch(
        makeScanReq({ imageBase64: TINY_PNG_BASE64, mimeType: 'image/png' }),
        env,
      );
      expect(missingResp.status).toBe(403);
    });
  });

  describe('Shichen & date normalization', () => {
    it('maps all 12 Vietnamese Shichen names accurately without confusing Tý vs Tỵ', () => {
      for (let i = 0; i < BRANCH_NAMES.length; i += 1) {
        expect(normalizeBranchIndex(BRANCH_NAMES[i])).toBe(i);
        expect(normalizeBranchIndex(`Giờ ${BRANCH_NAMES[i]}`)).toBe(i);
      }
      expect(normalizeBranchIndex('Bính Tý')).toBe(0);
      expect(normalizeBranchIndex('Ất Tỵ')).toBe(5);
      expect(normalizeBranchIndex('Mẹo')).toBe(3);
      expect(normalizeBranchIndex('Tí')).toBe(0);
      // Ambiguous bare ASCII "ty" must not guess
      expect(normalizeBranchIndex('ty')).toBeUndefined();
    });

    it('converts Shichen-only input to representative hour with minute 0', () => {
      const res = normalizeScanOutput(
        {
          confidence: 'high',
          birthData: {
            gender: 'Dương Nam',
            calendarMode: 'lunar',
            year: 1994,
            month: 7,
            day: 20,
            shichenName: 'Giờ Thân',
            hourCertaintyMode: 'SHICHEN',
          },
          warnings: [],
        },
        'test',
      );
      expect(res.mode).toBe('full_birth_data');
      expect(res.birthData?.shichenBranch).toBe(8);
      expect(res.birthData?.hour).toBe(SHICHEN_REPRESENTATIVE_HOUR[8]);
      expect(res.birthData?.minute).toBe(0);
      expect(res.birthData?.hourCertaintyMode).toBe('SHICHEN');
      expect(res.birthData?.gender).toBe('male');
      expect(res.birthData?.calendarMode).toBe('lunar');
    });

    it('clamps out-of-range dates out and records warnings', () => {
      const res = normalizeScanOutput(
        {
          confidence: 'high',
          birthData: { year: 1850, month: 13, day: 32 },
          warnings: [],
        },
        'test',
      );
      expect(res.birthData?.year).toBeUndefined();
      expect(res.birthData?.month).toBeUndefined();
      expect(res.birthData?.day).toBeUndefined();
      expect(res.mode).toBe('unrecognized');
      expect(res.confidence).toBe('low');
      expect(res.warnings.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('Vision provider chain & Zero-PII handling', () => {
    it('extracts valid Solar birth data via Gemini REST and strips data-URL prefix without logging PII', async () => {
      const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

      const fetchMock = vi.fn().mockResolvedValue(
        Response.json({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      confidence: 'high',
                      birthData: {
                        fullName: 'Người Dùng Mẫu',
                        gender: 'female',
                        calendarMode: 'solar',
                        year: 1998,
                        month: 5,
                        day: 12,
                        hour: 14,
                        minute: 30,
                        hourCertaintyMode: 'EXACT',
                      },
                      detectedChart: {
                        menhBranch: 'Dần',
                        thanBranch: 'Ngọ',
                        menhStars: ['Thái Dương', 'Cự Môn'],
                        cucName: 'Thủy Nhị Cục',
                      },
                      warnings: [],
                    }),
                  },
                ],
              },
            },
          ],
        }),
      );
      vi.stubGlobal('fetch', fetchMock);

      const env = makeEnv({ GEMINI_API_KEY: 'gm-secret-key-123456' });
      const resp = await worker.fetch(
        makeScanReq({
          imageBase64: `data:image/png;base64,${TINY_PNG_BASE64}`,
          mimeType: 'image/png',
        }),
        env,
      );

      expect(resp.status).toBe(200);
      const data = (await resp.json()) as ChartScanResult;
      expect(data.ok).toBe(true);
      expect(data.mode).toBe('full_birth_data');
      expect(data.confidence).toBe('high');
      expect(data.provider).toBe('gemini-3.5-flash-lite');
      expect(data.birthData).toMatchObject({
        fullName: 'Người Dùng Mẫu',
        gender: 'female',
        calendarMode: 'solar',
        year: 1998,
        month: 5,
        day: 12,
        hour: 14,
        minute: 30,
        shichenBranch: 7,
        hourCertaintyMode: 'EXACT',
      });
      expect(data.detectedChart?.menhBranch).toBe('Dần');

      // Verify Gemini received raw base64 (stripped data URL) and header key
      const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(url).toContain('gemini-3.5-flash-lite');
      const sentBody = JSON.parse(String(init.body)) as {
        contents: Array<{ parts: Array<{ inlineData?: { data: string; mimeType: string } }> }>;
      };
      expect(sentBody.contents[0]!.parts[1]!.inlineData?.data).toBe(TINY_PNG_BASE64);
      expect(sentBody.contents[0]!.parts[1]!.inlineData?.mimeType).toBe('image/png');

      // Verify Zero-PII logging
      const allLogs = [...logSpy.mock.calls, ...errSpy.mock.calls, ...warnSpy.mock.calls]
        .flat()
        .join(' ');
      expect(allLogs).not.toContain(TINY_PNG_BASE64);
      expect(allLogs).not.toContain('Người Dùng Mẫu');
      expect(allLogs).not.toContain('1998');
    });

    it('falls back to Cloudflare Workers AI Gemma 4 vision for Lunar-only chart when Gemini is unset', async () => {
      const aiRun = vi.fn().mockResolvedValueOnce({
        response: JSON.stringify({
          confidence: 'medium',
          birthData: {
            gender: 'Nữ mệnh',
            calendarMode: 'lunar',
            year: 1995,
            month: 8,
            day: 15,
            isLeapMonth: true,
            shichenName: 'Tỵ',
            hourCertaintyMode: 'SHICHEN',
          },
          warnings: [],
        }),
      });
      const env = makeEnv({ AI: { run: aiRun } });

      const resp = await worker.fetch(
        makeScanReq({ imageBase64: TINY_PNG_BASE64, mimeType: 'image/png' }),
        env,
      );
      expect(resp.status).toBe(200);
      const data = (await resp.json()) as ChartScanResult;
      expect(data.ok).toBe(true);
      expect(data.mode).toBe('full_birth_data');
      expect(data.provider).toBe('@cf/google/gemma-4-26b-a4b-it');
      expect(data.birthData).toMatchObject({
        gender: 'female',
        calendarMode: 'lunar',
        year: 1995,
        month: 8,
        day: 15,
        isLeapMonth: true,
        shichenBranch: 5,
        hour: 10,
        minute: 0,
        hourCertaintyMode: 'SHICHEN',
      });
      expect(aiRun).toHaveBeenCalledTimes(1);
    });

    it('falls back to Mistral Small 3.1 vision and handles masked-date partial_palaces mode', async () => {
      const aiRun = vi
        .fn()
        // Gemma 4 returns malformed non-JSON
        .mockResolvedValueOnce({ response: 'Xin lỗi, tôi không thể tạo JSON.' })
        // Mistral Small 3.1 returns markdown-fenced valid partial_palaces JSON
        .mockResolvedValueOnce({
          response:
            '```json\n{"confidence":"medium","birthData":{"fullName":"***","year":"***","month":null,"day":null},"detectedChart":{"menhBranch":"Thìn","thanBranch":"Tuất","menhStars":["Tử Vi","Thiên Tướng"],"cucName":"Mộc Tam Cục","banMenh":"Lư Trung Hỏa","amDuong":"Dương Nam"},"warnings":["Ngày sinh bị che."]}\n```',
        });
      const env = makeEnv({ AI: { run: aiRun } });

      const resp = await worker.fetch(
        makeScanReq({ imageBase64: TINY_PNG_BASE64, mimeType: 'image/png' }),
        env,
      );
      expect(resp.status).toBe(200);
      const data = (await resp.json()) as ChartScanResult;
      expect(data.ok).toBe(true);
      expect(data.mode).toBe('partial_palaces');
      expect(data.provider).toBe('@cf/mistralai/mistral-small-3.1-24b-instruct');
      expect(data.birthData?.fullName).toBeUndefined();
      expect(data.birthData?.year).toBeUndefined();
      expect(data.detectedChart).toMatchObject({
        menhBranch: 'Thìn',
        thanBranch: 'Tuất',
        menhStars: ['Tử Vi', 'Thiên Tướng'],
        cucName: 'Mộc Tam Cục',
        banMenh: 'Lư Trung Hỏa',
        amDuong: 'Dương Nam',
      });
      expect(aiRun).toHaveBeenCalledTimes(2);
    });

    it('returns unrecognized with ok:true when all LLM providers return malformed JSON', async () => {
      const aiRun = vi
        .fn()
        .mockResolvedValueOnce({ response: '{broken json' })
        .mockResolvedValueOnce({ response: 'not json at all' })
        .mockResolvedValueOnce({ response: 'still invalid' });
      const env = makeEnv({ AI: { run: aiRun } });

      const resp = await worker.fetch(
        makeScanReq({ imageBase64: TINY_PNG_BASE64, mimeType: 'image/png' }),
        env,
      );
      expect(resp.status).toBe(200);
      const data = (await resp.json()) as ChartScanResult;
      expect(data.ok).toBe(true);
      expect(data.mode).toBe('unrecognized');
      expect(data.confidence).toBe('low');
      expect(data.warnings.length).toBeGreaterThan(0);
      expect(aiRun).toHaveBeenCalledTimes(3);
    });

    it('normalizes optional detectedSourceSchool and visualCues cleanly', () => {
      const bpRes = normalizeScanOutput(
        {
          confidence: 'high',
          birthData: {
            gender: 'male',
            calendarMode: 'solar',
            year: 1995,
            month: 5,
            day: 14,
            hour: 9,
            minute: 30,
          },
          detectedSourceSchool: 'Bắc Phái Phi Tinh',
          visualCues: [
            'Hiển thị mũi tên Phi Hóa và ký hiệu Tự Hóa →',
            'Cung Mệnh tại Tý có Tử Vi',
            'Cung Mệnh tại Tý có Tử Vi', // duplicate should be deduped
            '***', // masked cue should be dropped
          ],
          warnings: [],
        },
        'test',
      );
      expect(bpRes.detectedSourceSchool).toBe('bac-phai-phi-tinh');
      expect(bpRes.visualCues).toEqual([
        'Hiển thị mũi tên Phi Hóa và ký hiệu Tự Hóa →',
        'Cung Mệnh tại Tý có Tử Vi',
      ]);

      const npRes = normalizeScanOutput(
        {
          confidence: 'medium',
          detectedChart: { menhBranch: 'Dần', menhStars: ['Thái Dương'] },
          detectedSourceSchool: 'nam-phai',
          visualCues: ['Có nhãn Tuần/Triệt ở trục Mệnh–Thiên Di'],
          warnings: [],
        },
        'test',
      );
      expect(npRes.detectedSourceSchool).toBe('nam-phai');
      expect(npRes.visualCues).toEqual(['Có nhãn Tuần/Triệt ở trục Mệnh–Thiên Di']);
    });
  });
});
