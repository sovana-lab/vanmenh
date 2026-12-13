import { afterEach, describe, expect, it, vi } from 'vitest';
import step from '../../api/rectification/step.js';
import bundle from '../../api/chart/bundle.js';
import expert from '../../api/expert/[action].js';
import hopBan from '../../api/hop-ban.js';
import feedback from '../../api/_lib/feedback.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';

const windowProfile = {
  gender: 'male', year: 1968, month: 5, day: 15, hour: 8, minute: 0,
  birthLocation: 'Sài Gòn', currentLocation: 'Đà Lạt, Lâm Đồng',
  activeSilo: 'nam-phai', targetYear: 2026, calendarMode: 'VN_HISTORICAL',
  birthTimeMode: 'TIME_WINDOW', birthTimeWindow: 'SANG', hospitalVerifiedHour: false,
  lockedShichenBranch: null, timeMode: 'civil', careerCategory: 'engineering_tech',
};
const exact = {
  ...windowProfile, gender: 'female', year: 1995, month: 11, day: 3, hour: 8, minute: 50,
  birthTimeMode: 'EXACT_TIME', birthLocation: 'TP. Hồ Chí Minh', currentLocation: '',
};

function post(path: string, body: unknown) {
  return new Request('http://localhost/api/' + path, {
    method: 'POST', headers: { 'content-type': 'application/json', origin: 'http://localhost' },
    body: JSON.stringify(body),
  });
}

afterEach(() => {
  resetRateLimitStore();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('Birth-hour evidence across API boundaries', () => {
  it('keeps an uncorroborated raw lock masked even if the caller requests FULL', async () => {
    const rectAnswers = [
      { questionId: 'RB-41P-01', optionId: 'S41_Q1_A' },
      { questionId: 'RB-41P-15', optionId: 'S41_Q15_A' },
      { questionId: 'RB-41P-20', optionId: 'S41_Q20_C' },
      { questionId: 'RB-41P-18', optionId: 'S41_Q18_A' },
    ];
    const result = await step.fetch(post('rectification/step', {
      birthInput: windowProfile, answers: rectAnswers,
    }));
    expect(await result.json()).toMatchObject({
      status: 'IN_PROGRESS', isInconclusive: true, nextQuestion: { id: 'RB-41P-05' },
    });
    for (const rectStatus of ['IN_PROGRESS', 'LOCKED', null]) {
      const common = { birthInput: windowProfile, rectAnswers, rectStatus };
      const chart = await bundle.fetch(post('chart/bundle', { ...common, inquiryNowMs: 1796436000000 }));
      const qa = await expert.fetch(post('expert/ask', {
        ...common, topicId: 'cong-danh', questionText: 'Tôi nên chú ý gì trong công việc?',
      }));
      expect.soft(await chart.json()).toMatchObject({
        effectiveShichenBranch: null, activeSheet: { palacesByBranch: [] },
        expertReport: { mode: 'INVARIANT_ONLY' },
      });
      expect.soft(await qa.json()).toMatchObject({ answer: { mode: 'INVARIANT_ONLY' } });
    }
  });

  async function compare(personA: object, personB: object) {
    return hopBan.fetch(post('hop-ban', { personA, personB, activeSilo: 'nam-phai', targetYear: 2026 }));
  }

  it.each(['UNKNOWN', 'TIME_WINDOW'])('requires a resolution on either side of Hợp Bàn (%s)', async birthTimeMode => {
    const unresolved = { ...windowProfile, birthTimeMode };
    expect((await compare(unresolved, exact)).status).toBe(400);
    expect((await compare(exact, unresolved)).status).toBe(400);
    expect((await compare(exact, { ...unresolved, lockedShichenBranch: 0 })).status).toBe(200);
  });

  it('uses the same 08:50 civil/true solar boundary as the single chart', async () => {
    const b = { ...windowProfile, lockedShichenBranch: 2 };
    const civil = await (await compare(exact, b)).json();
    const solar = await (await compare({ ...exact, timeMode: 'true-solar' }, b)).json();
    const locked = await (await compare({ ...exact, lockedShichenBranch: 4 }, b)).json();
    expect(civil).toMatchObject({ honNhan: { totalScore: expect.any(Number) } });
    expect(civil).toEqual(locked);
    expect(civil).not.toEqual(solar);
  });

  it('never stores structured birth data even in a private feedback issue', async () => {
    vi.stubEnv('GITHUB_FEEDBACK_TOKEN', 'fixture');
    vi.stubEnv('GITHUB_FEEDBACK_REPO', 'fixture/private');
    const send = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ number: 1 }, { status: 201 }));
    vi.stubGlobal('fetch', send);
    await feedback.fetch(post('feedback', {
      category: 'ux', rating: 4, includeChartContext: true, message: 'Đã thử',
      chartContext: { timeMode: 'civil', birthDate: '1995-11-03', birthTime: '08:50', birthLocation: 'Nơi riêng tư' },
    }));
    expect(send).toHaveBeenCalledOnce();
    const issue = String(send.mock.calls[0]![1].body);
    expect(issue).toContain('civil');
    expect(issue).not.toMatch(/1995-11-03|08:50|Nơi riêng tư/);
  });
});
