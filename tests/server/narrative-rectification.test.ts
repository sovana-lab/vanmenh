import { describe, expect, it } from 'vitest';
import { executeMcpTool } from '../../api/_lib/mcp/handlers.js';
import { extractNarrativeEvents } from '../../api/_lib/narrativeEventExtractor.js';
import narrativeRoute from '../../api/rectification/[action].js';

function postNarrative(body: unknown): Request {
  return new Request('https://vanmenh-tuvi.vercel.app/api/rectification/narrative', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://vanmenh-tuvi.vercel.app',
    },
    body: JSON.stringify(body),
  });
}

describe('Narrative Birth-Hour Rectification (Extractor, API & MCP Tool #19)', () => {
  describe('extractNarrativeEvents (offline Vietnamese parser)', () => {
    it('extracts domain, polarity, weight, and summary_vi from Vietnamese bio and skips birth-year clauses', () => {
      const bio = [
        'Sinh năm 1990 tại Hà Nội.',
        'Năm 2012 tốt nghiệp đại học và nhận học bổng du học.',
        'Năm 2016 khởi nghiệp thành công, mua nhà mới.',
        'Năm 2019 kết hôn và sinh con đầu lòng.',
        'Năm 2022 phẫu thuật chân do tai nạn giao thông.',
      ].join(' ');

      const events = extractNarrativeEvents(bio, { birthYear: 1990 });
      expect(events.length).toBeGreaterThanOrEqual(4);
      expect(events.some((e) => e.year === 1990)).toBe(false);

      const e2012 = events.find((e) => e.year === 2012);
      expect(e2012).toBeDefined();
      expect(e2012!.polarity).toBe('Positive');
      expect(e2012!.weight).toBeGreaterThanOrEqual(1);
      expect(e2012!.summary_vi).toContain('2012');

      const e2019 = events.find((e) => e.year === 2019);
      expect(e2019).toBeDefined();
      expect(['Marriage', 'Family']).toContain(e2019!.domain);
      expect(e2019!.polarity).toBe('Positive');

      const e2022 = events.find((e) => e.year === 2022);
      expect(e2022).toBeDefined();
      expect(e2022!.domain).toBe('Health');
      expect(e2022!.polarity).toBe('Negative');
    });

    it('splits comma-separated years and avoids diacritic traps (mở công ty != mổ, tăng thu nhập != tang)', () => {
      const text =
        '2015 đỗ đại học, 2018 lập gia đình, 2021 mở công ty riêng, 2022 chuyển việc thu nhập tăng mạnh.';
      const events = extractNarrativeEvents(text, { birthYear: 1997 });
      expect(events).toHaveLength(4);
      expect(events.find((e) => e.year === 2015)).toMatchObject({ domain: 'Career', polarity: 'Positive' });
      expect(events.find((e) => e.year === 2018)).toMatchObject({ domain: 'Marriage', polarity: 'Positive' });
      expect(events.find((e) => e.year === 2021)).toMatchObject({ domain: 'Career', polarity: 'Positive' });
      expect(events.find((e) => e.year === 2022)?.polarity).not.toBe('Negative');
    });

    it('handles non-diacritic Vietnamese input cleanly', () => {
      const events = extractNarrativeEvents(
        '2018 thang chuc giam doc; 2021 pha san mat tien; 2023 dinh cu nuoc ngoai',
        { birthYear: 1988 },
      );
      expect(events).toHaveLength(3);
      expect(events[0]).toMatchObject({ year: 2018, domain: 'Career', polarity: 'Positive' });
      expect(events[1]).toMatchObject({ year: 2021, domain: 'Wealth', polarity: 'Negative' });
      expect(events[2]).toMatchObject({ year: 2023, domain: 'Travel', polarity: 'TurningPoint' });
    });
  });

  describe('POST /api/rectification/narrative', () => {
    it('rejects non-POST requests with 405 and missing-year narratives with 400', async () => {
      const getRes = await narrativeRoute.fetch(
        new Request('https://vanmenh-tuvi.vercel.app/api/rectification/narrative', { method: 'GET' }),
      );
      expect(getRes.status).toBe(405);

      const noYearRes = await narrativeRoute.fetch(
        postNarrative({
          birthDate: '1994-04-18',
          gender: 'male',
          narrativeText: 'Tôi từng đi làm công ty và sau đó chuyển sang kinh doanh.',
        }),
      );
      expect(noYearRes.status).toBe(400);
    });

    it('returns NEEDS_TIE_BREAKER with tieBreakerQuestions for sparse 1-event input and refines with answeredQuestions', async () => {
      const sparseRes = await narrativeRoute.fetch(
        postNarrative({
          birthDate: '1994-04-18',
          gender: 'male',
          location: 'Hà Nội',
          narrativeText: 'Năm 2020 thăng chức trưởng phòng.',
        }),
      );
      expect(sparseRes.status).toBe(200);
      const sparseJson = (await sparseRes.json()) as {
        ok: boolean;
        confidenceStatus: string;
        topShichen: number;
        topShichenVi: string;
        candidates: Array<{ shichenBranch: number; shichenBranchVi: string; probMicro: number; matchedEvidenceVi: string[] }>;
        tieBreakerQuestions: Array<{ question: { id: string; promptVi: string; options: Array<{ id: string }> } }>;
        extractedEvents: Array<{ year: number; domain: string; polarity: string }>;
        sha256: string;
      };

      expect(sparseJson.ok).toBe(true);
      expect(sparseJson.confidenceStatus).toBe('NEEDS_TIE_BREAKER');
      expect(sparseJson.candidates).toHaveLength(12);
      expect(sparseJson.tieBreakerQuestions.length).toBeGreaterThanOrEqual(1);
      expect(sparseJson.extractedEvents).toHaveLength(1);
      expect(sparseJson.sha256).toMatch(/^[a-f0-9]{64}$/);

      const firstQ = sparseJson.tieBreakerQuestions[0]!.question;
      const firstOpt = firstQ.options[0]!;
      const refinedRes = await narrativeRoute.fetch(
        postNarrative({
          birthDate: '1994-04-18',
          gender: 'male',
          location: 'Hà Nội',
          narrativeText: 'Năm 2020 thăng chức trưởng phòng.',
          answeredQuestions: [{ questionId: firstQ.id, answer: firstOpt.id }],
        }),
      );
      expect(refinedRes.status).toBe(200);
      const refinedJson = (await refinedRes.json()) as typeof sparseJson;
      expect(refinedJson.ok).toBe(true);
      expect(refinedJson.candidates).toHaveLength(12);
    });

    it('evaluates multi-event narrativeText cleanly and sums candidate probabilities to 1,000,000 micro-units', async () => {
      const res = await narrativeRoute.fetch(
        postNarrative({
          birthDate: '1990-08-15',
          gender: 'female',
          location: 'TP. Hồ Chí Minh',
          narrativeText: [
            '2012 tốt nghiệp đại học và đi làm.',
            '2016 kết hôn.',
            '2019 thăng chức quản lý.',
            '2022 mua đất đầu tư sinh lời.',
          ].join(' '),
        }),
      );
      expect(res.status).toBe(200);
      const json = (await res.json()) as {
        ok: boolean;
        confidenceStatus: string;
        candidates: Array<{ probMicro: number }>;
        extractedEvents: unknown[];
        sha256: string;
      };
      expect(json.ok).toBe(true);
      expect(['HIGH_CONFIDENCE', 'NEEDS_TIE_BREAKER']).toContain(json.confidenceStatus);
      expect(json.extractedEvents.length).toBeGreaterThanOrEqual(4);
      const sumMicro = json.candidates.reduce((acc, c) => acc + c.probMicro, 0);
      expect(sumMicro).toBe(1_000_000);
      expect(json.sha256).toMatch(/^[a-f0-9]{64}$/);
    });
  });

  describe('MCP tool #19: rectify_from_life_events', () => {
    it('executes via executeMcpTool with both narrativeText and structured events', async () => {
      const out = await executeMcpTool('rectify_from_life_events', {
        date: '1994-04-18',
        gender: 'male',
        location: 'Hà Nội',
        narrativeText: '2016 tốt nghiệp đại học; 2019 thăng chức; 2022 kết hôn.',
      });
      expect(out.ok).toBe(true);
      if (!out.ok) return;
      expect(out.structuredContent.confidenceStatus).toBeDefined();
      expect(Array.isArray(out.structuredContent.candidates)).toBe(true);
      expect((out.structuredContent.candidates as unknown[]).length).toBe(12);
      expect(out.markdown).toContain('Khảo Giờ Sinh Theo Dòng Sự Kiện Cuộc Đời');
      expect(typeof out.structuredContent.sha256).toBe('string');
    });
  });
});
