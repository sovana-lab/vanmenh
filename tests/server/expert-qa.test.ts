import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import expertAskRoute from '../../api/expert/ask.js';
import { ensureServerDataReady, getKbRules } from '../../api/_lib/data.js';
import { classifyQuestionIntent } from '../../api/_lib/expertQa.js';
import type { ExpertQaAnswer, ExpertQaTopicId } from '../../api/_lib/expertTypes.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';

const USER_BIRTH_INPUT = {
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
  activeSilo: 'nam-phai' as const,
  targetYear: 2026,
  birthTimeMode: 'EXACT_TIME' as const,
  twinPosition: 'SANG' as const,
  hospitalVerifiedHour: true,
  lockedShichenBranch: null,
};

function makeAskReq(body: Record<string, unknown>, method = 'POST'): Request {
  return new Request('http://localhost/api/expert/ask', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: method === 'POST' ? JSON.stringify(body) : undefined,
  });
}

describe('Deterministic Expert Q&A Engine & POST /api/expert/ask', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  it('classifies Vietnamese questions accurately with and without diacritics, extracting explicit years', () => {
    const q1 = classifyQuestionIntent('năm bao nhiêu tuổi phù hợp nên duyên vợ chồng', undefined, 2026);
    expect(q1.topicId).toBe('tinh-duyen');
    expect(q1.subIntent).toBe('TIMING_MARRIAGE');

    const q2 = classifyQuestionIntent('nam 2029 co nen mua nha khong', undefined, 2026);
    expect(q2.topicId).toBe('nha-dat');
    expect(q2.focusYear).toBe(2029);

    const q3 = classifyQuestionIntent('co nen nhay viec hay mo cong ty rieng', undefined, 2026);
    expect(q3.topicId).toBe('cong-danh');
    expect(q3.subIntent).toBe('CAREER_PIVOT');

    const q4 = classifyQuestionIntent('tai chinh nam 2027 co bi hao tien khong', undefined, 2026);
    expect(q4.topicId).toBe('tien-bac');
    expect(q4.focusYear).toBe(2027);
  });

  it('answers all 7 topics cleanly with 4 narrative blocks, trace steps, citations, and deterministic code', async () => {
    const topics: ExpertQaTopicId[] = [
      'cong-danh',
      'tien-bac',
      'tinh-duyen',
      'nha-dat',
      'suc-khoe',
      'con-cai',
      'nam-hien-tai',
    ];

    for (const topicId of topics) {
      const res = await expertAskRoute.fetch(
        makeAskReq({
          birthInput: USER_BIRTH_INPUT,
          topicId,
          questionText: `Luận giúp tôi về ${topicId}`,
        }),
      );
      expect(res.status).toBe(200);
      expect(res.headers.get('cache-control')?.toLowerCase()).toContain('no-store');
      const data = (await res.json()) as { ok: boolean; answer: ExpertQaAnswer };
      expect(data.ok).toBe(true);
      const ans = data.answer;
      expect(ans.mode).toBe('FULL');
      expect(ans.topicId).toBe(topicId);
      expect(ans.code).toMatch(/^VM-[A-Z0-9]{6,10}$/);
      expect(ans.stepsTraceVi.length).toBeGreaterThanOrEqual(3);
      expect(ans.verdictVi.length).toBeGreaterThan(30);
      expect(ans.starAnalysisVi.length).toBeGreaterThan(40);
      expect(ans.timingAnalysisVi.length).toBeGreaterThan(40);
      expect(ans.cautionAndAdviceVi.length).toBeGreaterThan(30);
      expect(ans.evidence.focusPalaces.length).toBeGreaterThanOrEqual(1);
      expect(ans.evidence.classicalCitations.length).toBeGreaterThanOrEqual(1);
      expect(ans.disclaimerVi.length).toBeGreaterThan(20);
    }
  });

  it('scans 12 future years strictly via castZiweiChart for marriage timing without hallucinating nonexistent transit stars', async () => {
    const res = await expertAskRoute.fetch(
      makeAskReq({
        birthInput: USER_BIRTH_INPUT,
        questionText: 'năm bao nhiêu tuổi phù hợp nên duyên vợ chồng',
      }),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as { ok: boolean; answer: ExpertQaAnswer };
    const ans = data.answer;
    expect(ans.topicId).toBe('tinh-duyen');
    expect(ans.timingAnalysisVi).toMatch(/20\d\d/);
    // Must NEVER invent transit stars not produced by packages/kernel
    const fullText = `${ans.verdictVi} ${ans.starAnalysisVi} ${ans.timingAnalysisVi} ${ans.cautionAndAdviceVi}`;
    expect(fullText).not.toMatch(/lưu hồng loan|lưu thiên hỷ|lưu đào hoa|lưu phu thê/i);
  });

  it('enforces zero-hour-leak INVARIANT_ONLY response when rectStatus === INVARIANT_INTERSECTION', async () => {
    const res = await expertAskRoute.fetch(
      makeAskReq({
        birthInput: {
          ...USER_BIRTH_INPUT,
          birthTimeMode: 'UNKNOWN',
          hospitalVerifiedHour: false,
          lockedShichenBranch: null,
        },
        rectAnswers: [],
        rectStatus: 'INVARIANT_INTERSECTION',
        topicId: 'tinh-duyen',
        questionText: 'khi nào nên kết hôn',
      }),
    );
    expect(res.status).toBe(200);
    const data = (await res.json()) as { ok: boolean; answer: ExpertQaAnswer };
    expect(data.answer.mode).toBe('INVARIANT_ONLY');
    const serialized = JSON.stringify(data.answer);
    expect(serialized).not.toMatch(/Đại Hạn \d+–\d+/i);
    expect(serialized).not.toMatch(/cung Phu Thê \((Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)\)/i);
  });

  it('validates HTTP method and question bounds strictly', async () => {
    const getRes = await expertAskRoute.fetch(makeAskReq({}, 'GET'));
    expect(getRes.status).toBe(405);

    const emptyRes = await expertAskRoute.fetch(
      makeAskReq({ birthInput: USER_BIRTH_INPUT, questionText: '   ' }),
    );
    expect(emptyRes.status).toBe(400);

    const hugeRes = await expertAskRoute.fetch(
      makeAskReq({ birthInput: USER_BIRTH_INPUT, questionText: 'a'.repeat(650) }),
    );
    expect(hugeRes.status).toBe(400);
  });

  it('enforces symmetric activeSilo: toan-thu citation purity and zero .md: leaks in Expert Q&A', async () => {
    const kbByPrefix60 = new Map(getKbRules().map((r) => [r.claimVi.slice(0, 60), r]));
    const topics: ExpertQaTopicId[] = ['cong-danh', 'con-cai', 'tinh-duyen'];

    for (const topicId of topics) {
      const res = await expertAskRoute.fetch(
        makeAskReq({
          birthInput: { ...USER_BIRTH_INPUT, activeSilo: 'toan-thu' },
          topicId,
          questionText: `Luận giúp tôi theo Toàn Thư về ${topicId}`,
        }),
      );
      expect(res.status).toBe(200);
      const data = (await res.json()) as { ok: boolean; answer: ExpertQaAnswer };
      expect(data.ok).toBe(true);
      for (const cite of data.answer.evidence.classicalCitations) {
        expect(cite.sourceVi).not.toMatch(/\.md(?::\d+)?\b|zh_[a-z0-9_]+\.md/i);
        expect(cite.sourceVi).not.toMatch(/Tân Biên/i);
        if (cite.kind === 'kb_rule') {
          const matchedRule = kbByPrefix60.get(cite.quoteVi.slice(0, 60));
          expect(matchedRule, `Rule prefix not found for ${cite.quoteVi}`).toBeDefined();
          expect(matchedRule!.silo, `Nam-Phái leak in toan-thu QA (${topicId}): ${matchedRule!.id}`).not.toBe(
            'nam-phai',
          );
        }
      }
    }
  });
});
