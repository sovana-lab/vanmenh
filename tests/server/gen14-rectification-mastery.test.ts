import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import {
  createInitialRectificationState,
  evalChartPredicate,
  type RectificationQuestion,
} from 'sovana-solver';
import rectificationInitRoute from '../../api/rectification/[action].js';
import rectificationStepRoute from '../../api/rectification/[action].js';
import { ensureServerDataReady, getRectificationQuestions } from '../../api/_lib/data.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import { evaluateRectificationStep, resolveReadingHour } from '../../api/_lib/readingHour.js';
import {
  applyServerRectificationAnswers,
  buildHeadToHeadChallenge,
  buildServerRectificationPayload,
  compile12CandidateChartsServer,
  getTop2Probabilities,
  initServerRectificationSession,
  isHeadToHeadEligible,
  isTop2DisambiguationAllowed,
  sanitizeAndContrastHeadToHead,
  selectNextQuestionWithDisambiguation,
  type ServerHeadToHeadChallenge,
  type ServerRectificationApiPayload,
} from '../../api/_lib/rectification.js';
import { validateBirthInput, type ValidatedBirthInput } from '../../api/_lib/validation.js';

const FORBIDDEN_H2H_TERMS = [
  'Tử Vi',
  'Thiên Cơ',
  'Thái Dương',
  'Vũ Khúc',
  'Thiên Đồng',
  'Liêm Trinh',
  'Thiên Phủ',
  'Thái Âm',
  'Tham Lang',
  'Cự Môn',
  'Thiên Tướng',
  'Thiên Lương',
  'Thất Sát',
  'Phá Quân',
  'Mệnh',
  'Phụ Mẫu',
  'Phúc Đức',
  'Điền Trạch',
  'Quan Lộc',
  'Nô Bộc',
  'Thiên Di',
  'Tật Ách',
  'Tài Bạch',
  'Tử Tức',
  'Phu Thê',
  'Huynh Đệ',
  'Chính Tài',
  'Thiên Tài',
  'Chính Quan',
  'Thiên Quan',
  'Chính Ấn',
  'Thiên Ấn',
  'Thực Thần',
  'Thương Quan',
  'Tỷ Kiên',
  'Kiếp Tài',
  'tổ hợp',
  'cung Thân',
] as const;

const HOUR_BRANCH_LEAK_RE =
  /Giờ\s+(?:Tý|Sửu|Dần|Mão|Thìn|Tỵ|Tị|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)/iu;

let ipSeq = 1;
function makePost(path: string, body: Record<string, unknown>): Request {
  const ip = `198.51.100.${(ipSeq++ % 200) + 10}`;
  return new Request(`https://vanmenh.sovana.ai${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Origin: 'https://vanmenh.sovana.ai',
      'X-Forwarded-For': ip,
    },
    body: JSON.stringify(body),
  });
}

function makeRawProfile(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Hồ Sơ Kiểm Định Gen14',
    gender: 'male' as const,
    year: 1993,
    month: 5,
    day: 14,
    hour: 12,
    minute: 0,
    calendarMode: 'VN_HISTORICAL' as const,
    leapMonthPolicy: 'keep' as const,
    lateZiPolicy: 'next-day' as const,
    timeMode: 'civil' as const,
    birthLocation: 'Hà Nội',
    currentLocation: 'Hà Nội',
    activeSilo: 'nam-phai' as const,
    targetYear: 2026,
    birthTimeMode: 'UNKNOWN' as const,
    birthTimeWindow: 'SANG' as const,
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
    careerCategory: 'engineering_tech' as const,
    ...overrides,
  };
}

function toValidated(overrides: Record<string, unknown> = {}): ValidatedBirthInput {
  const parsed = validateBirthInput(makeRawProfile(overrides));
  if (!parsed.ok) throw new Error('Invalid synthetic profile');
  return parsed.data;
}

function normSentence(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}

function assertCleanAndContrastyH2h(h2h: ServerHeadToHeadChallenge): void {
  const texts = [
    h2h.promptVi,
    h2h.optionA.lifeContextVi,
    h2h.optionB.lifeContextVi,
    ...h2h.optionA.strengthsVi,
    ...h2h.optionA.shadowWeaknessesVi,
    ...h2h.optionB.strengthsVi,
    ...h2h.optionB.shadowWeaknessesVi,
  ];
  const combined = texts.join(' ');
  expect(combined).not.toMatch(HOUR_BRANCH_LEAK_RE);
  for (const term of FORBIDDEN_H2H_TERMS) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, 'iu');
    expect(combined, `Forbidden H2H jargon term leaked: ${term}`).not.toMatch(re);
  }

  expect(h2h.optionA.strengthsVi.length).toBeGreaterThanOrEqual(1);
  expect(h2h.optionB.strengthsVi.length).toBeGreaterThanOrEqual(1);
  expect(h2h.optionA.shadowWeaknessesVi.length).toBeGreaterThanOrEqual(1);
  expect(h2h.optionB.shadowWeaknessesVi.length).toBeGreaterThanOrEqual(1);

  const aStr = new Set(h2h.optionA.strengthsVi.map(normSentence));
  const bStr = new Set(h2h.optionB.strengthsVi.map(normSentence));
  const aWeak = new Set(h2h.optionA.shadowWeaknessesVi.map(normSentence));
  const bWeak = new Set(h2h.optionB.shadowWeaknessesVi.map(normSentence));

  for (const x of aStr) expect(bStr.has(x)).toBe(false);
  for (const x of aWeak) expect(bWeak.has(x)).toBe(false);
}

describe('Gen14c Server Rectification Mastery (P0-2, P0-4b, P1-6, P1-8, P1-10)', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  it('P0-2: deprecates hospitalVerifiedHour bypass in /init, evaluateRectificationStep, resolveReadingHour, and buildServerRectificationPayload', async () => {
    const exactSpoofedRaw = makeRawProfile({
      year: 1988,
      month: 9,
      day: 20,
      hour: 9,
      minute: 15,
      birthTimeMode: 'EXACT_TIME',
      hospitalVerifiedHour: true,
      lockedShichenBranch: null,
    });

    const initRes = await rectificationInitRoute.fetch(
      makePost('/api/rectification/init', { birthInput: exactSpoofedRaw }),
    );
    expect(initRes.status).toBe(200);
    const initPayload = (await initRes.json()) as ServerRectificationApiPayload;
    expect(initPayload.status).toBe('IN_PROGRESS');
    expect(initPayload.status).not.toBe('HOSPITAL_VERIFIED');
    expect(initPayload.nextQuestion).not.toBeNull();
    expect(initPayload.headToHeadChallenge).toBeUndefined();

    const exactValidated = toValidated({
      year: 1988,
      month: 9,
      day: 20,
      hour: 9,
      minute: 15,
      hourCertaintyMode: 'EXACT_TIME',
      hospitalVerifiedHour: true,
      lockedShichenBranch: null,
    });
    const stepEval = evaluateRectificationStep({ birthInput: exactValidated, answers: [] });
    expect(stepEval.ok).toBe(true);
    if (stepEval.ok) {
      expect(stepEval.payload.status).toBe('IN_PROGRESS');
      expect(stepEval.payload.status).not.toBe('HOSPITAL_VERIFIED');
    }

    // resolveReadingHour must STILL replay rectAnswers even when EXACT_TIME + hospitalVerifiedHour: true
    const { session, charts } = initServerRectificationSession(exactValidated);
    const targetBranch = 8;
    let state = session.state;
    const answers: Array<{ questionId: string; optionId: string }> = [];
    for (let i = 0; i < 6 && state.status === 'ACTIVE'; i++) {
      const sel = selectNextQuestionWithDisambiguation(state, session.compiledBank);
      if (!sel) break;
      const preds = sel.question.chartPredicates ?? {};
      const optId =
        sel.question.options.find(
          (o) => !o.id.endsWith('_NA') && preds[o.id] && preds[o.id]!.op !== 'otherwise' && evalChartPredicate(preds[o.id]!, charts[targetBranch]!),
        )?.id ??
        sel.question.options.find((o) => preds[o.id]?.op === 'otherwise')?.id ??
        sel.question.options[0]!.id;
      answers.push({ questionId: sel.questionId, optionId: optId });
      const app = applyServerRectificationAnswers(session, answers);
      expect(app.ok).toBe(true);
      if (!app.ok) break;
      state = app.state;
    }

    const reading = resolveReadingHour({
      birthInput: exactValidated,
      rectAnswers: answers,
      rectStatus: null,
    });
    expect(reading.ok).toBe(true);
    if (reading.ok) {
      expect(reading.rectState).not.toBeNull();
      expect(reading.rectState!.answers.length).toBe(answers.length);
    }

    // buildServerRectificationPayload ignores _hospitalVerified=true and refuses zero-answer auto-lock
    const zeroPeakedState = createInitialRectificationState({
      candidateBranches: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      priorWeights: [960_000, 10_000, 10_000, 5_000, 5_000, 2_000, 2_000, 2_000, 1_000, 1_000, 1_000, 1_000],
      maxQuestions: 6,
      userAge: 38,
    });
    const lockedZeroState = { ...zeroPeakedState, status: 'LOCKED' as const, lockedShichenBranch: 0 };
    const guardedOpen = buildServerRectificationPayload(
      lockedZeroState,
      session.state.entropyMillibits,
      true,
      null,
      4,
      session.compiledBank,
      'EXACT_TIME',
      false,
    );
    expect(guardedOpen.status).toBe('IN_PROGRESS');
    expect(guardedOpen.lockedShichenBranch ?? null).toBeNull();

    const guardedExhausted = buildServerRectificationPayload(
      lockedZeroState,
      session.state.entropyMillibits,
      true,
      null,
      4,
      [],
      'EXACT_TIME',
      false,
    );
    expect(guardedExhausted.status).toBe('INVARIANT_INTERSECTION');
    expect(guardedExhausted.isInconclusive).toBe(true);
    expect(guardedExhausted.lockedShichenBranch ?? null).toBeNull();
  });

  it('P1-8a: blocks SOMATIC_APPEARANCE and SOMATIC_MEDICAL answers in applyServerRectificationAnswers and /api/rectification/step before shifting posteriors', async () => {
    const validated = toValidated({ year: 1993 });
    const { session } = initServerRectificationSession(validated);
    const somaticBankQ = (
      session.compiledBank as ReadonlyArray<RectificationQuestion & { axis?: string }>
    ).find((q) => q.axis === 'SOMATIC_APPEARANCE' || q.category === 'SOMATIC_MEDICAL')!;
    expect(somaticBankQ).toBeDefined();

    const blockedDirect = applyServerRectificationAnswers(session, [
      { questionId: somaticBankQ.id, optionId: somaticBankQ.options[0]!.id },
    ]);
    expect(blockedDirect).toEqual({
      ok: false,
      message: 'Câu hỏi hình tướng/thể chất không được áp dụng trong bài khảo giờ sinh.',
    });

    // Synthetic SOMATIC_MEDICAL question without axis field is also blocked
    const customSomatic: RectificationQuestion = {
      ...somaticBankQ,
      id: 'CUSTOM_SOMATIC_TEST',
      category: 'SOMATIC_MEDICAL',
      options: [
        { id: 'CS_A', labelVi: 'A' },
        { id: 'CS_B', labelVi: 'B' },
      ],
      likelihoodMatrixMicro: {
        CS_A: Array(12).fill(100_000),
        CS_B: Array(12).fill(100_000),
      },
    };
    delete (customSomatic as unknown as { axis?: string }).axis;
    const blockedCustom = applyServerRectificationAnswers(
      { ...session, compiledBank: [customSomatic, ...session.compiledBank] },
      [{ questionId: 'CUSTOM_SOMATIC_TEST', optionId: 'CS_A' }],
    );
    expect(blockedCustom).toEqual({
      ok: false,
      message: 'Câu hỏi hình tướng/thể chất không được áp dụng trong bài khảo giờ sinh.',
    });

    const stepRes = await rectificationStepRoute.fetch(
      makePost('/api/rectification/step', {
        birthInput: makeRawProfile({ year: 1993 }),
        answers: [{ questionId: somaticBankQ.id, optionId: somaticBankQ.options[0]!.id }],
      }),
    );
    expect(stepRes.status).toBe(400);
    const errJson = (await stepRes.json()) as { error?: { code?: string; message?: string } };
    expect(errJson.error?.code).toBe('INVALID_RECTIFICATION_ANSWER');
    expect(errJson.error?.message).toBe(
      'Câu hỏi hình tướng/thể chất không được áp dụng trong bài khảo giờ sinh.',
    );
  });

  it('P1-8b: enforces anti-stacking on /step, requires active headToHeadChallenge, and preserves stateless answers replay + MCP non-stacking callers', async () => {
    const raw = makeRawProfile({ year: 1993 });
    const validated = toValidated({ year: 1993 });
    const { session, charts } = initServerRectificationSession(validated);

    // 1. Premature headToHeadChoice on 0 answers -> 400
    const prematureRes = await rectificationStepRoute.fetch(
      makePost('/api/rectification/step', {
        birthInput: raw,
        answers: [],
        headToHeadChoice: 'A',
      }),
    );
    expect(prematureRes.status).toBe(400);
    const prematureErr = (await prematureRes.json()) as { error?: { message?: string } };
    expect(prematureErr.error?.message).toBe(
      'Chưa có câu đối chiếu chân dung A/B hợp lệ cho trạng thái hiện tại. Hãy trả lời thêm câu hỏi trước khi chọn A/B.',
    );

    // Build real answers until headToHeadChallenge becomes eligible (top1+top2 >= 0.45 & IN_PROGRESS)
    const targetChart = charts[4]!;
    const answers: Array<{ questionId: string; optionId: string }> = [];
    let currentNext = (await (
      await rectificationInitRoute.fetch(makePost('/api/rectification/init', { birthInput: raw }))
    ).json() as ServerRectificationApiPayload).nextQuestion;
    let activePayload: ServerRectificationApiPayload | null = null;

    for (let i = 0; i < 5 && currentNext; i++) {
      const q = session.compiledBank.find((x) => x.id === currentNext!.id)!;
      const preds = q.chartPredicates ?? {};
      const optId =
        q.options.find(
          (o) => !o.id.endsWith('_NA') && preds[o.id] && preds[o.id]!.op !== 'otherwise' && evalChartPredicate(preds[o.id]!, targetChart),
        )?.id ??
        q.options.find((o) => preds[o.id]?.op === 'otherwise')?.id ??
        q.options[0]!.id;
      answers.push({ questionId: q.id, optionId: optId });
      const res = await rectificationStepRoute.fetch(
        makePost('/api/rectification/step', { birthInput: raw, answers }),
      );
      expect(res.status).toBe(200);
      const data = (await res.json()) as ServerRectificationApiPayload;
      if (data.headToHeadChallenge) {
        activePayload = data;
        break;
      }
      currentNext = data.nextQuestion;
    }
    expect(activePayload?.headToHeadChallenge).toBeDefined();

    // 2. Stacking lifeEvents + headToHeadChoice on /api/rectification/step -> 400
    const stackedRes = await rectificationStepRoute.fetch(
      makePost('/api/rectification/step', {
        birthInput: raw,
        answers,
        lifeEvents: [{ year: 2020, category: 'RELOCATION' }],
        headToHeadChoice: 'A',
      }),
    );
    expect(stackedRes.status).toBe(400);
    const stackedErr = (await stackedRes.json()) as { error?: { message?: string } };
    expect(stackedErr.error?.message).toBe(
      'Không thể gộp câu trả lời, mốc biến cố và lựa chọn đối chiếu A/B trong cùng một yêu cầu; hãy cập nhật dữ kiện trước rồi chọn A/B ở bước kế tiếp.',
    );

    // 3. Stateless answers replay (lifeEvents: []) + headToHeadChoice -> 200
    const replayOkRes = await rectificationStepRoute.fetch(
      makePost('/api/rectification/step', {
        birthInput: raw,
        answers,
        lifeEvents: [],
        headToHeadChoice: 'A',
      }),
    );
    expect(replayOkRes.status).toBe(200);
    const replayOkPayload = (await replayOkRes.json()) as ServerRectificationApiPayload;
    expect(replayOkPayload.headToHeadChallenge).toBeUndefined();

    // 4. Direct evaluateRectificationStep without rejectSingleRequestStacking (MCP caller path) still works
    const mcpCompatible = evaluateRectificationStep({
      birthInput: validated,
      answers,
      lifeEvents: [{ year: 2020, category: 'RELOCATION' }],
      headToHeadChoice: 'A',
    });
    expect(mcpCompatible.ok).toBe(true);
  });

  it('P1-6: gates Top-2 Disambiguation strictly inside top1 + top2 >= 0.45 && top1 < 0.70 and syncs disambiguationActive', () => {
    const validated = toValidated({ year: 2005, month: 3, day: 18 });
    const charts = compile12CandidateChartsServer(validated);
    const { session } = initServerRectificationSession(validated, charts);

    const makeStateWithProbs = (t1: number, t2: number) => {
      const rem = Math.floor((1_000_000 - t1 - t2) / 10);
      const weights = [t1, t2, ...Array(10).fill(rem)];
      return {
        ...createInitialRectificationState({
          candidateBranches: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
          priorWeights: weights,
          maxQuestions: 6,
          userAge: 21,
        }),
        askedQuestionIds: ['RB-1824-01'],
        answers: [
          {
            questionId: 'RB-1824-01',
            optionId: 'Y18_Q1_A',
            entropyBeforeMillibits: 3585,
            entropyAfterMillibits: 2200,
          },
        ],
      };
    };

    // Boundary checks on helpers
    const flat = makeStateWithProbs(83_333, 83_333);
    expect(getTop2Probabilities(flat).top1).toBeCloseTo(0.083333, 4);
    expect(isTop2DisambiguationAllowed(flat)).toBe(false);

    const subThreshold = makeStateWithProbs(220_000, 200_000);
    expect(isTop2DisambiguationAllowed(subThreshold)).toBe(false);

    const exactLowerEdge = makeStateWithProbs(150_000, 300_000); // 0.15 + 0.30 === 0.45
    expect(isTop2DisambiguationAllowed(exactLowerEdge)).toBe(true);

    const neckAndNeck = makeStateWithProbs(480_000, 420_000);
    expect(isTop2DisambiguationAllowed(neckAndNeck)).toBe(true);

    const exactUpperEdge = makeStateWithProbs(700_000, 200_000); // top1 === 0.70 (not < 0.70)
    expect(isTop2DisambiguationAllowed(exactUpperEdge)).toBe(false);

    const highConfidence = makeStateWithProbs(750_000, 150_000);
    expect(isTop2DisambiguationAllowed(highConfidence)).toBe(false);

    // Sub-threshold state (0.42 < 0.45): WASM selectNextDisambiguated would flip true, but wrapper MUST block it
    const selSub = selectNextQuestionWithDisambiguation(subThreshold, session.compiledBank);
    expect(selSub).not.toBeNull();
    expect(selSub!.isTop2Disambiguation).toBe(false);
    expect(selSub!.top2SplitScore).toBe(0);

    const payloadSub = buildServerRectificationPayload(
      subThreshold,
      session.state.entropyMillibits,
      false,
      null,
      0,
      session.compiledBank,
      'UNKNOWN',
      false,
      { candidateCharts: charts, birthYear: 2005 },
    );
    expect(payloadSub.disambiguationActive).toBe(false);

    // In-window state (0.90 >= 0.45 && 0.48 < 0.70): activates disambiguation
    const selIn = selectNextQuestionWithDisambiguation(neckAndNeck, session.compiledBank);
    expect(selIn).not.toBeNull();
    expect(selIn!.isTop2Disambiguation).toBe(true);

    const payloadIn = buildServerRectificationPayload(
      neckAndNeck,
      session.state.entropyMillibits,
      false,
      null,
      0,
      session.compiledBank,
      'UNKNOWN',
      false,
      { candidateCharts: charts, birthYear: 2005 },
    );
    expect(payloadIn.disambiguationActive).toBe(true);

    // >= 0.70: disables disambiguation
    const selHigh = selectNextQuestionWithDisambiguation(highConfidence, session.compiledBank);
    expect(selHigh).not.toBeNull();
    expect(selHigh!.isTop2Disambiguation).toBe(false);
  });

  it('P0-4b: gates headToHeadChallenge by top1+top2 >= 0.45 + substantive answer + not LOCKED, translates all jargon, and guarantees strict A\\B vs B\\A non-empty contrast', () => {
    const validated = toValidated({ year: 1991, month: 4, day: 17 });
    const charts = compile12CandidateChartsServer(validated);
    const { session } = initServerRectificationSession(validated, charts);

    // Flat 8.33% tie -> buildHeadToHeadChallenge returns null
    expect(buildHeadToHeadChallenge(session.state, charts, 1991)).toBeNull();

    // High top1+top2 WITHOUT substantive answer -> isHeadToHeadEligible is false and payload omits H2H
    const peakedNoSubstantive = {
      ...createInitialRectificationState({
        candidateBranches: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
        priorWeights: [480_000, 420_000, ...Array(10).fill(10_000)],
        maxQuestions: 6,
        userAge: 35,
      }),
      askedQuestionIds: ['RB-2540-01'],
      answers: [
        {
          questionId: 'RB-2540-01',
          optionId: 'S25_Q1_NA',
          entropyBeforeMillibits: 3585,
          entropyAfterMillibits: 3585,
        },
      ],
    };
    const noSubstantivePayload = buildServerRectificationPayload(
      peakedNoSubstantive,
      session.state.entropyMillibits,
      false,
      null,
      0,
      session.compiledBank,
      'UNKNOWN',
      false,
      { candidateCharts: charts, birthYear: 1991 },
    );
    expect(isHeadToHeadEligible(peakedNoSubstantive, noSubstantivePayload)).toBe(false);
    expect(noSubstantivePayload.headToHeadChallenge).toBeUndefined();

    // Real 1991-04-17 case where WASM emitted identical shadowWeaknessesVi for A & B:
    const peakedWithSubstantive = {
      ...peakedNoSubstantive,
      answers: [
        {
          questionId: 'RB-2540-01',
          optionId: 'S25_Q1_A',
          entropyBeforeMillibits: 3585,
          entropyAfterMillibits: 2200,
        },
      ],
    };
    const realH2h = buildHeadToHeadChallenge(peakedWithSubstantive, charts, 1991);
    expect(realH2h).not.toBeNull();
    assertCleanAndContrastyH2h(realH2h!);

    // Exhaustive synthetic sanitization check covering all 14 stars, 12 palaces, 11 Thập Thần, tổ hợp, cung Thân, Giờ Tý..Hợi, and full overlap
    const syntheticRaw: ServerHeadToHeadChallenge = {
      id: 'h2h_1991_0_1',
      promptVi: 'Đối chiếu Giờ Tý và Giờ Ngọ theo tổ hợp cung Thân.',
      optionA: {
        label: 'A',
        strengthsVi: [
          'Khí chất cốt lõi nổi bật theo tổ hợp Tử Vi – Thiên Cơ – Thái Dương – Vũ Khúc – Thiên Đồng – Liêm Trinh – Thiên Phủ, có dấu ấn cá nhân rõ rệt.',
          'Điểm thuận lợi tự nhiên và lộc khí thường mở ra rõ nhất ở phương diện Mệnh.',
          'Điểm chung hoàn toàn trùng lặp.',
        ],
        shadowWeaknessesVi: [
          'Thường hay vướng bận, lo âu hoặc dễ gặp nút thắt lặp lại ở phương diện Thiên Di.',
          'Thường hay vướng bận, lo âu hoặc dễ gặp nút thắt lặp lại ở phương diện Thiên Di.',
        ],
        lifeContextVi:
          'Hậu vận (cung Thân) hướng mạnh về Tài Bạch; khí chất trụ hậu vận thuộc Chính Tài, hợp hành Kim.',
      },
      optionB: {
        label: 'B',
        strengthsVi: [
          'Khả năng thích nghi linh hoạt cao, dễ hòa nhập và mượn lực môi trường (Thái Âm, Tham Lang, Cự Môn, Thiên Tướng, Thiên Lương, Thất Sát, Phá Quân).',
          'Điểm thuận lợi ở Phụ Mẫu, Phúc Đức, Điền Trạch, Quan Lộc, Nô Bộc, Tật Ách, Tử Tức, Phu Thê, Huynh Đệ.',
          'Điểm chung hoàn toàn trùng lặp.',
        ],
        shadowWeaknessesVi: [
          'Thường hay vướng bận, lo âu hoặc dễ gặp nút thắt lặp lại ở phương diện Thiên Di.',
        ],
        lifeContextVi:
          'Hậu vận (cung Thân) hướng mạnh về Quan Lộc; Thiên Tài, Chính Quan, Thiên Quan, Chính Ấn, Thiên Ấn, Thực Thần, Thương Quan, Tỷ Kiên, Kiếp Tài, Thất Sát.',
      },
    };
    const sanitized = sanitizeAndContrastHeadToHead(syntheticRaw, peakedWithSubstantive, charts);
    assertCleanAndContrastyH2h(sanitized);
    expect(
      sanitized.optionA.strengthsVi.some((s) => s.includes('Điểm chung hoàn toàn trùng lặp')),
    ).toBe(false);
    expect(
      sanitized.optionB.strengthsVi.some((s) => s.includes('Điểm chung hoàn toàn trùng lặp')),
    ).toBe(false);
  });

  it('P1-10: enforces exact dynamic userAge filtering in prepareSelectionBank across preschool (<=6), 19, 26, 28, 58, and 66 cohorts', async () => {
    const pickIdsForYear = async (year: number) => {
      const payload = (await (
        await rectificationInitRoute.fetch(
          makePost('/api/rectification/init', { birthInput: makeRawProfile({ year }) }),
        )
      ).json()) as ServerRectificationApiPayload;
      return (payload.questions ?? []).map((q) => q.id);
    };

    // Age 5 (2021): filters out school/work/marriage terms, keeps toddler/family-suitable U18 questions
    const age5Ids = await pickIdsForYear(2021);
    expect(age5Ids.length).toBeGreaterThan(0);
    for (const badId of ['RB-U18-01', 'RB-U18-03', 'RB-U18-08', 'RB-U18-10', 'RB-U18-19', 'RB-U18-20', 'RB-U18-21']) {
      expect(age5Ids).not.toContain(badId);
    }
    expect(age5Ids).toContain('RB-U18-02');

    // Age 19 (2007-03-18): filters out RB-1824-20 ("từ sau tuổi 20"), keeps RB-1824-03 ("sau tuổi 18")
    const age19Ids = await pickIdsForYear(2007);
    expect(age19Ids).not.toContain('RB-1824-20');
    const validated19 = toValidated({ year: 2007, month: 3, day: 18 });
    const { session: sess19 } = initServerRectificationSession(validated19);
    const q1824_03 = sess19.compiledBank.find((q) => q.id === 'RB-1824-03')!;
    const q1824_20 = sess19.compiledBank.find((q) => q.id === 'RB-1824-20')!;
    expect(selectNextQuestionWithDisambiguation(sess19.state, [q1824_20])).toBeNull();
    expect(selectNextQuestionWithDisambiguation(sess19.state, [q1824_03, q1824_20])?.questionId).toBe('RB-1824-03');

    // Age 26 (2000): filters out >=27..30 thresholds (RB-2540-08, RB-2540-10, RB-2540-20, RB-2540-24)
    const age26Ids = await pickIdsForYear(2000);
    expect(age26Ids).not.toContain('RB-2540-08');
    expect(age26Ids).not.toContain('RB-2540-10');
    expect(age26Ids).not.toContain('RB-2540-20');
    expect(age26Ids).not.toContain('RB-2540-24');

    // Age 28 (1998): keeps RB-2540-20 (>=27), still filters >=29/30
    const age28Ids = await pickIdsForYear(1998);
    expect(age28Ids).toContain('RB-2540-20');
    expect(age28Ids).not.toContain('RB-2540-08');
    expect(age28Ids).not.toContain('RB-2540-10');
    expect(age28Ids).not.toContain('RB-2540-24');

    // Age 58 (1968): filters out RB-41P-09 ("sau tuổi 65"), while age 66 (1960) keeps RB-41P-09
    const age58Ids = await pickIdsForYear(1968);
    expect(age58Ids).not.toContain('RB-41P-09');
    const age66Ids = await pickIdsForYear(1960);
    expect(age66Ids).toContain('RB-41P-09');

    // buildServerRectificationPayload with state.userAge = null falls back to computeUserAgeUtc7(options.birthYear)
    const validated5 = toValidated({ year: 2021 });
    const { session } = initServerRectificationSession(validated5);
    const nullAgeState = { ...session.state, userAge: null };
    const schoolOnlyBank = session.compiledBank.filter((q) => q.id === 'RB-U18-20');
    const filteredOut = buildServerRectificationPayload(
      nullAgeState,
      session.state.entropyMillibits,
      false,
      null,
      0,
      schoolOnlyBank,
      'UNKNOWN',
      false,
      { birthYear: 2021 },
    );
    expect(filteredOut.nextQuestion).toBeNull();
    expect(filteredOut.status).toBe('INVARIANT_INTERSECTION');

    // Also verifies < 35 (15 năm hôn nhân / ly hôn) and < 40 (hơn 20 năm) regexes unambiguously
    const allQs = getRectificationQuestions();
    const baseTemplate = allQs.find((q) => q.id === 'RB-2540-01')!;
    const compiledTemplate = session.compiledBank[0]!;
    const makeTenuredQ = (id: string, promptVi: string): RectificationQuestion => ({
      ...compiledTemplate,
      id,
      minAge: 25,
      maxAge: 120,
      promptVi,
      options: [
        { id: `${id}_A`, labelVi: 'Có trải nghiệm rõ rệt' },
        { id: `${id}_B`, labelVi: 'Chưa từng trải qua' },
      ],
      likelihoodMatrixMicro: {
        [`${id}_A`]: [900_000, 900_000, 900_000, 900_000, 900_000, 900_000, 100_000, 100_000, 100_000, 100_000, 100_000, 100_000],
        [`${id}_B`]: [100_000, 100_000, 100_000, 100_000, 100_000, 100_000, 900_000, 900_000, 900_000, 900_000, 900_000, 900_000],
      },
      chartPredicates: baseTemplate.chartPredicates ?? null,
    });
    const q15y = makeTenuredQ('SYNTH_15Y_MARRIAGE', 'Trải qua 15 năm hôn nhân hoặc biến cố ly hôn?');
    const q20y = makeTenuredQ('SYNTH_20Y_CAREER', 'Tổng kết chặng đường hơn 20 năm làm việc?');

    expect(selectNextQuestionWithDisambiguation({ ...session.state, userAge: 34 }, [q15y])).toBeNull();
    expect(selectNextQuestionWithDisambiguation({ ...session.state, userAge: 35 }, [q15y])?.questionId).toBe('SYNTH_15Y_MARRIAGE');
    expect(selectNextQuestionWithDisambiguation({ ...session.state, userAge: 39 }, [q20y])).toBeNull();
    expect(selectNextQuestionWithDisambiguation({ ...session.state, userAge: 40 }, [q20y])?.questionId).toBe('SYNTH_20Y_CAREER');
  });
});
