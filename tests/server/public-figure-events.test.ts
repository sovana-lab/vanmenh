import { describe, expect, it, vi } from 'vitest';
import { lookupPublicFigureEvents } from '../../api/_lib/publicFigureEvents.js';

describe('Bước 3: Public Figure Lookup (Wikidata + Wikipedia)', () => {
  it('matches P569 birthDate, extracts Wikidata claims + Wikipedia oldid milestones with verified https URLs', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('wbsearchentities')) {
        return {
          ok: true,
          json: async () => ({ search: [{ id: 'Q22686' }] }),
        } as Response;
      }
      if (url.includes('wbgetentities')) {
        return {
          ok: true,
          json: async () => ({
            entities: {
              Q22686: {
                id: 'Q22686',
                labels: { vi: { value: 'Donald Trump' } },
                sitelinks: { viwiki: { title: 'Donald Trump' } },
                claims: {
                  P569: [{ mainsnak: { datavalue: { value: { time: '+1946-06-14T00:00:00Z' } } } }],
                  P26: [
                    {
                      qualifiers: {
                        P580: [{ datavalue: { value: { time: '+1977-04-07T00:00:00Z' } } }],
                        P582: [{ datavalue: { value: { time: '+1992-03-22T00:00:00Z' } } }],
                      },
                    },
                  ],
                  P39: [
                    {
                      qualifiers: {
                        P580: [{ datavalue: { value: { time: '+2017-01-20T00:00:00Z' } } }],
                      },
                    },
                  ],
                },
              },
            },
          }),
        } as Response;
      }
      if (url.includes('vi.wikipedia.org/w/api.php')) {
        return {
          ok: true,
          json: async () => ({
            query: {
              pages: {
                '1234': {
                  extract: 'Năm 2024 ông tái đắc cử và nhậm chức nhiệm kỳ mới.',
                  revisions: [{ revid: 9876543 }],
                },
              },
            },
          }),
        } as Response;
      }
      return { ok: false, status: 404 } as Response;
    });

    const res = await lookupPublicFigureEvents({
      figureName: 'Donald Trump',
      birthDate: '1946-06-14',
      allowAi: false,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.figure.qid).toBe('Q22686');
    expect(res.figure.wikipediaUrl).toBe('https://vi.wikipedia.org/w/index.php?oldid=9876543');
    expect(res.events.some((e) => e.year === 1977 && e.domain === 'Marriage' && e.polarity === 'Positive')).toBe(true);
    expect(res.events.some((e) => e.year === 1992 && e.domain === 'Marriage' && e.polarity === 'Negative')).toBe(true);
    expect(res.events.some((e) => e.year === 2017 && e.domain === 'Career')).toBe(true);
    expect(res.events.some((e) => e.year === 2024 && e.sourceUrl.includes('oldid=9876543'))).toBe(true);
    expect(res.events.every((e) => e.sourceUrl.startsWith('https://'))).toBe(true);
  });

  it('rejects namesake candidates whose Wikidata P569 birthDate does not match', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('wbsearchentities')) {
        return { ok: true, json: async () => ({ search: [{ id: 'Q999' }] }) } as Response;
      }
      if (url.includes('wbgetentities')) {
        return {
          ok: true,
          json: async () => ({
            entities: {
              Q999: {
                id: 'Q999',
                claims: {
                  P569: [{ mainsnak: { datavalue: { value: { time: '+1980-01-01T00:00:00Z' } } } }],
                },
              },
            },
          }),
        } as Response;
      }
      return { ok: false, status: 404 } as Response;
    });

    const res = await lookupPublicFigureEvents({
      figureName: 'Nguyễn Văn A',
      birthDate: '1990-05-05',
      allowAi: false,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.code).toBe('BIRTH_DATE_MISMATCH');
  });
});
