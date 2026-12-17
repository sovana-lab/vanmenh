import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import expertAskRoute from '../../api/expert/[action].js';
import { ensureServerDataReady, getKbRules } from '../../api/_lib/data.js';
import { classifyQuestionIntent } from '../../api/_lib/expertQa.js';
import type { ExpertQaAnswer, ExpertQaTopicId } from '../../api/_lib/expertTypes.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';

const USER_BIRTH_INPUT = {
  name: 'Lê Quang Minh',
  gender: 'male' as const,
  year: 1994,
  month: 4,
  day: 18,
  hour: 9,
  minute: 30,
  calendarMode: 'VN_HISTORICAL' as const,
  leapMonthPolicy: 'keep' as const,
  lateZiPolicy: 'next-day' as const,
  birthLocation: 'Hải Phòng',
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

  it('synthesizes Bắc Phái Phi Tinh Lộc–Kỵ, Lai Nhân Cung & Lưu Nguyệt triggers and adapts Q&A to careerCategory', async () => {
    const [bpCareerRes, bpMoneyRes, bpYearRes, techCareerRes] = await Promise.all([
      expertAskRoute.fetch(
        makeAskReq({
          birthInput: {
            ...USER_BIRTH_INPUT,
            year: 2004,
            month: 10,
            day: 7,
            hour: 20,
            minute: 40,
            gender: 'female',
            birthLocation: 'Huế',
            currentLocation: 'Huế',
            activeSilo: 'bac-phai-phi-tinh',
            careerCategory: 'law_governance',
          },
          topicId: 'cong-danh',
          questionText: 'Theo Bắc Phái Phi Tinh, sự nghiệp và lưu nguyệt năm 2026 thế nào?',
        }),
      ),
      expertAskRoute.fetch(
        makeAskReq({
          birthInput: {
            ...USER_BIRTH_INPUT,
            year: 2004,
            month: 10,
            day: 7,
            hour: 20,
            minute: 40,
            gender: 'female',
            birthLocation: 'Huế',
            currentLocation: 'Huế',
            activeSilo: 'bac-phai-phi-tinh',
            careerCategory: 'law_governance',
          },
          topicId: 'tien-bac',
          questionText: 'Tiền bạc năm nay có bị hao ở đâu không?',
        }),
      ),
      expertAskRoute.fetch(
        makeAskReq({
          birthInput: {
            ...USER_BIRTH_INPUT,
            year: 2004,
            month: 10,
            day: 7,
            hour: 20,
            minute: 40,
            gender: 'female',
            birthLocation: 'Huế',
            currentLocation: 'Huế',
            activeSilo: 'bac-phai-phi-tinh',
            careerCategory: 'law_governance',
          },
          topicId: 'nam-hien-tai',
          questionText: 'Tổng quan năm 2026 tháng nào cần lưu ý?',
        }),
      ),
      expertAskRoute.fetch(
        makeAskReq({
          birthInput: {
            ...USER_BIRTH_INPUT,
            year: 2004,
            month: 10,
            day: 7,
            hour: 20,
            minute: 40,
            gender: 'female',
            birthLocation: 'Huế',
            currentLocation: 'Huế',
            activeSilo: 'bac-phai-phi-tinh',
            careerCategory: 'engineering_tech',
          },
          topicId: 'cong-danh',
          questionText: 'Theo Bắc Phái Phi Tinh, sự nghiệp năm 2026 thế nào?',
        }),
      ),
    ]);

    for (const r of [bpCareerRes, bpMoneyRes, bpYearRes, techCareerRes]) {
      expect(r.status).toBe(200);
    }

    const bpCareer = ((await bpCareerRes.json()) as { answer: ExpertQaAnswer }).answer;
    const bpMoney = ((await bpMoneyRes.json()) as { answer: ExpertQaAnswer }).answer;
    const bpYear = ((await bpYearRes.json()) as { answer: ExpertQaAnswer }).answer;
    const techCareer = ((await techCareerRes.json()) as { answer: ExpertQaAnswer }).answer;

    expect(bpCareer.starAnalysisVi).toContain('Lai Nhân Cung');
    expect(bpCareer.starAnalysisVi).toMatch(/phi .+ Hóa Lộc|Tự Hóa Lộc/i);
    expect(bpCareer.timingAnalysisVi).toContain('Lưu Nguyệt');
    expect(bpMoney.starAnalysisVi).toMatch(/phi .+ Hóa Kỵ|Tự Hóa Kỵ/i);
    expect(bpYear.timingAnalysisVi).toContain('Lưu Nguyệt');
    expect(bpCareer.disclaimerVi).toMatch(/gia cảnh, ngành nghề và lựa chọn cá nhân/);
    expect(bpCareer.verdictVi).toContain('Quản trị · Pháp chế');
    expect(techCareer.verdictVi).toContain('Kỹ thuật · Công nghệ');
    expect(bpCareer.verdictVi).not.toBe(techCareer.verdictVi);

    for (const ans of [bpCareer, bpMoney, bpYear]) {
      for (const cite of ans.evidence.classicalCitations) {
        expect(cite.sourceVi).not.toMatch(/Tân Biên|\.md(?::\d+)?\b/i);
      }
    }
  });

  it('classifies standalone relationship words like "vợ tôi cung nào" and preserves explicit topicId when no competing domain keyword appears', async () => {
    const wifeRes = await expertAskRoute.fetch(
      makeAskReq({
        birthInput: USER_BIRTH_INPUT,
        questionText: 'vợ tôi cung nào',
      }),
    );
    expect(wifeRes.status).toBe(200);
    const wifeData = (await wifeRes.json()) as { answer: ExpertQaAnswer };
    expect(wifeData.answer.topicId).toBe('tinh-duyen');

    const genericWithTopicRes = await expertAskRoute.fetch(
      makeAskReq({
        birthInput: USER_BIRTH_INPUT,
        topicId: 'tinh-duyen',
        questionText: 'tốt hay xấu?',
      }),
    );
    expect(genericWithTopicRes.status).toBe(200);
    const genericData = (await genericWithTopicRes.json()) as { answer: ExpertQaAnswer };
    expect(genericData.answer.topicId).toBe('tinh-duyen');
  });

  it('distinguishes spouse-trait questions (SPOUSE_PROFILE) from marriage-timing questions (TIMING_MARRIAGE) and leads verdictVi with Phu Thê personality/dynamics', async () => {
    for (const traitQ of [
      'vợ tôi là người như nào',
      'chồng tôi tính cách ra sao',
      'ngoại hình vợ tôi thế nào, có hợp không',
      'người tôi kết hôn là người như nào',
      'what is my future spouse personality like',
    ]) {
      const intent = classifyQuestionIntent(traitQ, 'tinh-duyen', 2026);
      expect(intent.topicId, traitQ).toBe('tinh-duyen');
      expect(intent.subIntent, traitQ).toBe('SPOUSE_PROFILE');
    }

    for (const timingQ of [
      'khi nào cưới',
      'bao giờ kết hôn',
      'năm 2028 cưới được không',
      'năm bao nhiêu tuổi phù hợp nên duyên vợ chồng',
      'when will I get married',
    ]) {
      const intent = classifyQuestionIntent(timingQ, 'tinh-duyen', 2026);
      expect(intent.topicId, timingQ).toBe('tinh-duyen');
      expect(intent.subIntent, timingQ).toBe('TIMING_MARRIAGE');
    }

    // Even when nominalAge < minRecommendAge, spouse-trait queries must lead verdictVi with Phu Thê traits, not marriage-delay advice
    const youngBirthInput = {
      ...USER_BIRTH_INPUT,
      year: 2005,
      month: 5,
      day: 15,
      hour: 10,
      minute: 0,
      birthLocation: 'Hà Nội',
    };
    for (const [gender, questionText, expectedNoun] of [
      ['male', 'vợ tôi là người như nào', 'Người vợ'],
      ['female', 'chồng tôi tính cách ra sao', 'Người chồng'],
    ] as const) {
      const res = await expertAskRoute.fetch(
        makeAskReq({
          birthInput: { ...youngBirthInput, gender },
          questionText,
        }),
      );
      expect(res.status).toBe(200);
      const { answer } = (await res.json()) as { ok: boolean; answer: ExpertQaAnswer };
      expect(answer.topicId).toBe('tinh-duyen');
      expect(answer.verdictVi).toContain('Cung Phu Thê');
      expect(answer.verdictVi).toContain(expectedNoun);
      expect(answer.verdictVi).toContain('Về tương tác hôn nhân:');
      expect(answer.verdictVi).not.toMatch(/chưa nên vội lập gia đình/i);
      expect(answer.timingAnalysisVi).toMatch(/thời điểm nên duyên|20\d\d/);
    }

    // Timing questions continue to lead verdictVi directly with timing guidance
    const timingRes = await expertAskRoute.fetch(
      makeAskReq({
        birthInput: youngBirthInput,
        questionText: 'khi nào nên kết hôn',
      }),
    );
    expect(timingRes.status).toBe(200);
    const timingData = (await timingRes.json()) as { ok: boolean; answer: ExpertQaAnswer };
    expect(timingData.answer.verdictVi).toMatch(/chưa nên vội lập gia đình ở tuổi/i);
  });
});
