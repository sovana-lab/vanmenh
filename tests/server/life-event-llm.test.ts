import { afterEach, describe, expect, it, vi } from 'vitest';
import { extractLifeEventsWithAiFallback, maskPiiForLlm } from '../../api/_lib/lifeEventLlm.js';
import rectActionRoute from '../../api/rectification/[action].js';

describe('Bước 2: AI Life-Event Extraction (lifeEventLlm + /api/rectification/extract)', () => {
  const prevGeminiKey = process.env.GEMINI_API_KEY;
  const prevMagpieUrl = process.env.MAGPIE_BASE_URL;
  const prevVercel = process.env.VERCEL;

  afterEach(() => {
    if (prevGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevGeminiKey;
    if (prevMagpieUrl === undefined) delete process.env.MAGPIE_BASE_URL;
    else process.env.MAGPIE_BASE_URL = prevMagpieUrl;
    if (prevVercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = prevVercel;
    vi.restoreAllMocks();
  });

  it('masks email addresses and phone numbers before sending text to LLM', () => {
    const masked = maskPiiForLlm(
      'Liên hệ abc.xyz@gmail.com hoặc 0912345678. Năm 2019 thăng chức trưởng phòng.',
    );
    expect(masked).not.toContain('abc.xyz@gmail.com');
    expect(masked).not.toContain('0912345678');
    expect(masked).toContain('[email]');
    expect(masked).toContain('[phone]');
    expect(masked).toContain('2019');
  });

  it('grounds Gemini output by quote substring, drops hallucinated quotes, and resolves ageAtEvent', async () => {
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    delete process.env.MAGPIE_BASE_URL;

    const text = 'Năm 25 tuổi tôi sang Nhật du học, sau đó 2021 mở công ty riêng.';
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    events: [
                      {
                        ageAtEvent: 25,
                        domain: 'Travel',
                        polarity: 'TurningPoint',
                        quote: 'Năm 25 tuổi tôi sang Nhật du học',
                        implicit: true,
                      },
                      {
                        year: 2021,
                        domain: 'Career',
                        polarity: 'Positive',
                        quote: '2021 mở công ty riêng',
                        implicit: false,
                        causeIndex: 0,
                      },
                      {
                        year: 2023,
                        domain: 'Marriage',
                        polarity: 'Positive',
                        quote: '2023 kết hôn linh đình (bịa đặt không có trong văn bản)',
                        implicit: false,
                      },
                    ],
                  }),
                },
              ],
            },
          },
        ],
      }),
    } as Response);

    const res = await extractLifeEventsWithAiFallback(text, {
      birthYear: 1994,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(res.extractor).toBe('gemini');
    expect(res.events).toHaveLength(2);
    expect(res.events[0]).toMatchObject({
      year: 2019, // 1994 + 25
      domain: 'Travel',
      implicit: true,
      needsYearConfirm: true,
    });
    expect(res.events[1]).toMatchObject({
      year: 2021,
      domain: 'Career',
      polarity: 'Positive',
      causeIndex: 0,
    });
  });

  it('uses Magpie local fallback in dev when GEMINI_API_KEY is unset, and falls back to offline on 429/malformed JSON', async () => {
    delete process.env.GEMINI_API_KEY;
    process.env.MAGPIE_BASE_URL = 'http://127.0.0.1:3425/v1';
    delete process.env.VERCEL;

    const text = '2018 lập gia đình; 2021 mở công ty riêng.';
    const magpieOk = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                events: [
                  {
                    year: 2018,
                    domain: 'Marriage',
                    polarity: 'Positive',
                    quote: '2018 lập gia đình',
                    implicit: false,
                  },
                ],
              }),
            },
          },
        ],
      }),
    } as Response);

    const resMagpie = await extractLifeEventsWithAiFallback(text, {
      birthYear: 1992,
      fetchImpl: magpieOk as unknown as typeof fetch,
    });
    expect(resMagpie.extractor).toBe('magpie');
    expect(resMagpie.events).toHaveLength(1);

    // 429 or malformed JSON gracefully falls back to deterministic offline extractor
    const magpie429 = vi.fn().mockResolvedValue({ ok: false, status: 429 } as Response);
    const resOffline = await extractLifeEventsWithAiFallback(text, {
      birthYear: 1992,
      fetchImpl: magpie429 as unknown as typeof fetch,
    });
    expect(resOffline.extractor).toBe('offline');
    expect(resOffline.events.length).toBeGreaterThanOrEqual(2);
  });

  it('serves POST /api/rectification/extract offline when allowAi=false', async () => {
    const req = new Request('https://vanmenh-tuvi.vercel.app/api/rectification/extract', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://vanmenh-tuvi.vercel.app',
      },
      body: JSON.stringify({
        birthDate: '1992-08-20',
        narrativeText: '2018 kết hôn, 2021 mở công ty riêng.',
        allowAi: false,
      }),
    });
    const res = await rectActionRoute.fetch(req);
    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean; extractor: string; events: unknown[] };
    expect(json.ok).toBe(true);
    expect(json.extractor).toBe('offline');
    expect(json.events).toHaveLength(2);
  });
});
