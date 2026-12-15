import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import bundleRoute from '../../api/chart/bundle.js';
import rectificationInitRoute from '../../api/rectification/init.js';
import rectificationStepRoute from '../../api/rectification/step.js';
import { executeAgentOracleAction } from '../../api/_lib/agentOracle.js';
import { ensureServerDataReady, getRectificationQuestions } from '../../api/_lib/data.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import { evaluateRectificationStep } from '../../api/_lib/readingHour.js';
import {
  buildServerRectificationPayload,
  compile12CandidateChartsServer,
  initServerRectificationSession,
  type ServerRectificationApiPayload,
} from '../../api/_lib/rectification.js';
import { validateBirthInput, type ValidatedBirthInput } from '../../api/_lib/validation.js';

const SYNTH_UNKNOWN_A = {
  name: 'QA Synthetic A',
  gender: 'male' as const,
  year: 1991,
  month: 4,
  day: 17,
  hour: 12,
  minute: 0,
  calendarMode: 'VN_HISTORICAL' as const,
  leapMonthPolicy: 'keep' as const,
  lateZiPolicy: 'next-day' as const,
  timeMode: 'civil' as const,
  birthLocation: 'Hà Nội',
  currentLocation: '',
  activeSilo: 'nam-phai' as const,
  targetYear: 2026,
  birthTimeMode: 'UNKNOWN' as const,
  birthTimeWindow: 'SANG' as const,
  hospitalVerifiedHour: false,
  lockedShichenBranch: null,
  careerCategory: 'engineering_tech' as const,
};

const SYNTH_WINDOW_B = {
  name: 'QA Synthetic B',
  gender: 'female' as const,
  year: 1989,
  month: 10,
  day: 22,
  hour: 14,
  minute: 30,
  calendarMode: 'VN_HISTORICAL' as const,
  leapMonthPolicy: 'keep' as const,
  lateZiPolicy: 'next-day' as const,
  timeMode: 'civil' as const,
  birthLocation: 'Đà Nẵng',
  currentLocation: '',
  activeSilo: 'nam-phai' as const,
  targetYear: 2026,
  birthTimeMode: 'TIME_WINDOW' as const,
  birthTimeWindow: 'CHIEU' as const,
  hospitalVerifiedHour: false,
  lockedShichenBranch: null,
  careerCategory: 'general' as const,
};

const SYNTH_UNKNOWN_C = {
  ...SYNTH_UNKNOWN_A,
  name: 'QA Synthetic C',
  year: 1997,
  month: 2,
  day: 9,
  birthLocation: 'TP. Hồ Chí Minh',
};

const CHI_LEAK_RE =
  /(?<![\p{L}\p{N}_])(Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)(?![\p{L}\p{N}_])/u;

let ipSeq = 1;
function postRequest(path: string, body: Record<string, unknown>): Request {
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

async function callRectStep(body: Record<string, unknown>): Promise<ServerRectificationApiPayload> {
  const res = await rectificationStepRoute.fetch(postRequest('/api/rectification/step', body));
  expect(res.status).toBe(200);
  return (await res.json()) as ServerRectificationApiPayload;
}

function scoringSnapshot(payload: ServerRectificationApiPayload) {
  return {
    posteriors: payload.posteriors.map((p) => ({
      branchIndex: p.branchIndex,
      probPct: p.probPct,
      probMicro: p.probMicro,
      isTop: p.isTop,
      isBirthInput: p.isBirthInput,
    })),
    candidateSummaryProbs: (payload.candidateSummaries ?? []).map((c) => ({
      branchIndex: c.branchIndex,
      probPct: c.probPct,
    })),
    confidence: payload.confidence,
    entropyBits: payload.entropyBits,
    topBranchIndex: payload.topBranchIndex,
    topBranch: payload.topBranch,
    topProbabilityPct: payload.topProbabilityPct,
    top1ToTop2Ratio: payload.top1ToTop2Ratio,
    askedCount: payload.askedCount,
    answeredHistory: payload.answeredHistory,
    evidenceTrace: payload.evidenceTrace,
    lockedShichenBranch: (payload as unknown as { lockedShichenBranch?: number | null }).lockedShichenBranch ?? null,
  };
}

function assertScoringBitForBitEqual(
  actual: ServerRectificationApiPayload,
  expected: ServerRectificationApiPayload,
): void {
  const a = scoringSnapshot(actual);
  const e = scoringSnapshot(expected);
  expect(a).toStrictEqual(e);
  expect(a.posteriors).toHaveLength(12);
  expect(a.candidateSummaryProbs).toHaveLength(12);
  for (let i = 0; i < 12; i++) {
    expect(Object.is(a.posteriors[i]!.probPct, e.posteriors[i]!.probPct)).toBe(true);
    expect(Object.is(a.posteriors[i]!.probMicro, e.posteriors[i]!.probMicro)).toBe(true);
    expect(Object.is(a.candidateSummaryProbs[i]!.probPct, e.candidateSummaryProbs[i]!.probPct)).toBe(true);
  }
  expect(Object.is(a.confidence, e.confidence)).toBe(true);
  expect(Object.is(a.entropyBits, e.entropyBits)).toBe(true);
  expect(Object.is(a.topProbabilityPct, e.topProbabilityPct)).toBe(true);
  expect(Object.is(a.top1ToTop2Ratio, e.top1ToTop2Ratio)).toBe(true);
}

function toValidatedInput(raw: Record<string, unknown>): ValidatedBirthInput {
  const parsed = validateBirthInput(raw);
  if (!parsed.ok) throw new Error('Invalid synthetic birth input');
  return parsed.data;
}

describe('Independent Server Birth-Hour & Rectification QA (Offline Direct Handlers)', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  describe('Invariant 1: Không biết giờ vẫn đọc được ngay (no fabricated verified 12:00 Zi Wei chart)', () => {
    it('executeAgentOracleAction unknown-hour chart, ask, and synastry never fabricate a verified 12:00 Zi Wei chart', () => {
      for (const req of [
        { action: 'chart', date: '1991-04-17', gender: 'male', location: 'Hà Nội', targetYear: 2026 },
        { action: 'chart', year: 1991, month: 4, day: 17, gender: 'male', location: 'Hà Nội', targetYear: 2026 },
      ]) {
        const res = executeAgentOracleAction(req);
        expect(res.ok).toBe(true);
        if (!res.ok) throw new Error(res.message);
        const p = res.payload as Record<string, any>;
        expect(p.subject.hourSource).toBe('unknown');
        expect(p.subject.shichen).toBeNull();
        expect(p.subject.solarDate).toBe('1991-04-17');
        expect(p.ziwei.palaces).toEqual([]);
        expect(p.ziwei.menhPalace).toBe('');
        expect(p.ziwei.thanPalace).toBe('');
        expect(p.bazi.basis).toBe('NOON_PLACEHOLDER');
        expect(String(p.bazi.caveatVi)).toMatch(/12:00/);
        expect(String(p.bazi.caveatVi)).toMatch(/tiết khí/i);
        expect(String(p.bazi.caveatVi)).toMatch(/23:00/);
        const hourPillar = (p.bazi.pillars as Array<{ role: string; stemBranch: string; element: string }>).find(
          (x) => x.role === 'Giờ',
        );
        expect(hourPillar).toBeDefined();
        expect(hourPillar!.stemBranch).toBe('Chưa rõ Chưa khóa giờ');
        expect(hourPillar!.element).toBe('—');
      }

      const askRes = executeAgentOracleAction({
        action: 'ask',
        date: '1991-04-17',
        gender: 'male',
        location: 'Hà Nội',
        targetYear: 2026,
        topic: 'career',
        question: 'Công việc năm 2026 có nên giữ nhịp ổn định không?',
      });
      expect(askRes.ok).toBe(true);
      if (!askRes.ok) throw new Error(askRes.message);
      const askPayload = askRes.payload as Record<string, any>;
      expect(askPayload.focusPalaces).toEqual([]);

      const synastryRes = executeAgentOracleAction({
        action: 'synastry',
        agentA: { date: '1991-04-17', gender: 'male' },
        agentB: { date: '1989-10-22', time: '09:15', gender: 'female' },
      });
      expect(synastryRes.ok).toBe(false);
      if (!synastryRes.ok) {
        expect(synastryRes.status).toBe(400);
      }
    });

    it('/api/chart/bundle and /api/rectification/init stay date-only/unverified for UNKNOWN and TIME_WINDOW even with spoofed flags or varying placeholder clocks', async () => {
      const bundles = [];
      for (const [hour, minute] of [[0, 15], [12, 0], [23, 35]] as const) {
        const res = await bundleRoute.fetch(
          postRequest('/api/chart/bundle', {
            birthInput: {
              ...SYNTH_UNKNOWN_A,
              hour,
              minute,
              hospitalVerifiedHour: true,
            },
            rectAnswers: [],
            rectStatus: 'LOCKED',
            inquiryNowMs: Date.UTC(2026, 2, 1),
          }),
        );
        expect(res.status).toBe(200);
        const data = (await res.json()) as Record<string, any>;
        expect(data.effectiveShichenBranch).toBeNull();
        expect(data.activeSheet.isInvariantMasked).toBe(true);
        expect(data.activeSheet.palacesByBranch).toEqual([]);
        expect(data.expertReport.mode).toBe('INVARIANT_ONLY');
        const hourPillar = data.bazi.pillars[3];
        expect(hourPillar.roleVi).toBe('Giờ');
        expect(hourPillar.stemVi).toBe('Chưa rõ');
        expect(hourPillar.branchVi).toBe('Chưa khóa giờ');
        expect(hourPillar.stemElement).toBe('—');
        expect(hourPillar.branchElement).toBe('—');
        expect(hourPillar.hiddenStems).toEqual([]);
        bundles.push(data);
      }

      const threePillars = (b: Record<string, any>) =>
        b.bazi.pillars.slice(0, 3).map((p: { stemVi: string; branchVi: string }) => `${p.stemVi} ${p.branchVi}`);
      expect(threePillars(bundles[0]!)).toEqual(threePillars(bundles[1]!));
      expect(threePillars(bundles[1]!)).toEqual(threePillars(bundles[2]!));

      const windowBundleRes = await bundleRoute.fetch(
        postRequest('/api/chart/bundle', {
          birthInput: { ...SYNTH_WINDOW_B, hospitalVerifiedHour: true },
          rectAnswers: [],
          rectStatus: 'HOSPITAL_VERIFIED',
          inquiryNowMs: Date.UTC(2026, 2, 1),
        }),
      );
      expect(windowBundleRes.status).toBe(200);
      const windowBundle = (await windowBundleRes.json()) as Record<string, any>;
      expect(windowBundle.effectiveShichenBranch).toBeNull();
      expect(windowBundle.activeSheet.isInvariantMasked).toBe(true);
      expect(windowBundle.activeSheet.palacesByBranch).toEqual([]);
      expect(windowBundle.expertReport.mode).toBe('INVARIANT_ONLY');

      const initRes = await rectificationInitRoute.fetch(
        postRequest('/api/rectification/init', {
          birthInput: { ...SYNTH_UNKNOWN_A, hospitalVerifiedHour: true },
        }),
      );
      expect(initRes.status).toBe(200);
      const initPayload = (await initRes.json()) as ServerRectificationApiPayload;
      expect(initPayload.status).toBe('IN_PROGRESS');
      expect(initPayload.askedCount).toBe(0);
      expect(initPayload.answeredHistory).toEqual([]);
      expect(initPayload.nextQuestion).not.toBeNull();
      expect(CHI_LEAK_RE.test(initPayload.nextQuestion!.promptVi)).toBe(false);
    });
  });

  describe('Invariant 2: Bỏ qua không đổi điểm (bit-for-bit scoring & ranking invariance)', () => {
    it('(a) 0 vs 1 vs 2 vs 3 skips and duplicate skipped IDs leave every scoring/ranking field bit-for-bit identical', async () => {
      for (const profile of [SYNTH_UNKNOWN_A, SYNTH_WINDOW_B]) {
        const baseline = await callRectStep({ birthInput: profile, answers: [] });
        expect(baseline.status).toBe('IN_PROGRESS');
        expect(baseline.nextQuestion).not.toBeNull();

        const skipped: string[] = [];
        let current = baseline;
        for (let step = 1; step <= 3; step++) {
          const qid = current.nextQuestion!.id;
          expect(skipped).not.toContain(qid);
          skipped.push(qid);

          const afterSkip = await callRectStep({
            birthInput: profile,
            answers: [],
            skippedQuestionIds: [...skipped],
          });

          assertScoringBitForBitEqual(afterSkip, baseline);
          expect(afterSkip.status).toBe('IN_PROGRESS');
          expect(afterSkip.status).not.toBe('LOCKED');
          expect(afterSkip.nextQuestion).not.toBeNull();
          expect(skipped).not.toContain(afterSkip.nextQuestion!.id);
          current = afterSkip;
        }

        const withDuplicates = await callRectStep({
          birthInput: profile,
          answers: [],
          skippedQuestionIds: [skipped[0]!, skipped[1]!, skipped[0]!, skipped[2]!, skipped[1]!, skipped[2]!],
        });
        assertScoringBitForBitEqual(withDuplicates, baseline);
        expect(withDuplicates.status).toBe('IN_PROGRESS');
        expect(withDuplicates.nextQuestion?.id).toBe(current.nextQuestion?.id);

        const internalCheck = evaluateRectificationStep({
          birthInput: toValidatedInput(profile),
          answers: [],
          skippedQuestionIds: [...skipped],
        });
        expect(internalCheck.ok).toBe(true);
        if (internalCheck.ok) {
          expect(internalCheck.state.lockedShichenBranch).toBeNull();
        }
      }
    });

    it('(b) answering 1 real question then skipping 1–3 subsequent questions (or even the answered ID) keeps every scoring field bit-for-bit identical', async () => {
      const initial = await callRectStep({ birthInput: SYNTH_UNKNOWN_A, answers: [] });
      expect(initial.nextQuestion).not.toBeNull();
      const firstQ = initial.nextQuestion!;
      const chosenOption = firstQ.options.find((o) => !o.id.endsWith('_NA')) ?? firstQ.options[0]!;
      const answers = [{ questionId: firstQ.id, optionId: chosenOption.id }];

      const answeredBaseline = await callRectStep({ birthInput: SYNTH_UNKNOWN_A, answers });
      expect(answeredBaseline.askedCount).toBe(1);
      expect(answeredBaseline.answeredHistory).toHaveLength(1);
      expect(answeredBaseline.status).toBe('IN_PROGRESS');
      expect(answeredBaseline.nextQuestion).not.toBeNull();
      expect(answeredBaseline.nextQuestion!.id).not.toBe(firstQ.id);

      const skipped: string[] = [];
      let current = answeredBaseline;
      for (let step = 1; step <= 3; step++) {
        skipped.push(current.nextQuestion!.id);
        const afterSkip = await callRectStep({
          birthInput: SYNTH_UNKNOWN_A,
          answers,
          skippedQuestionIds: [...skipped],
        });
        assertScoringBitForBitEqual(afterSkip, answeredBaseline);
        expect(afterSkip.status).toBe(answeredBaseline.status);
        expect(afterSkip.status).not.toBe('LOCKED');
        expect(afterSkip.nextQuestion).not.toBeNull();
        expect(skipped).not.toContain(afterSkip.nextQuestion!.id);
        expect(afterSkip.nextQuestion!.id).not.toBe(firstQ.id);
        current = afterSkip;
      }

      const includingAnsweredId = await callRectStep({
        birthInput: SYNTH_UNKNOWN_A,
        answers,
        skippedQuestionIds: [firstQ.id, ...skipped],
      });
      assertScoringBitForBitEqual(includingAnsweredId, answeredBaseline);
      expect(includingAnsweredId.status).not.toBe('LOCKED');

      const internalCheck = evaluateRectificationStep({
        birthInput: toValidatedInput(SYNTH_UNKNOWN_A),
        answers,
        skippedQuestionIds: [...skipped],
      });
      expect(internalCheck.ok).toBe(true);
      if (internalCheck.ok) {
        expect(internalCheck.state.lockedShichenBranch).toBeNull();
      }
    });

    it('(c) skipping ALL remaining questions (with 0 answers or after 1 real answer) preserves bit-for-bit scores and never upgrades to LOCKED', async () => {
      const allQuestionIds = getRectificationQuestions().map((q) => q.id);
      expect(allQuestionIds.length).toBeGreaterThan(0);
      expect(allQuestionIds.length).toBeLessThanOrEqual(96);

      // 0 answers + skip all
      const zeroBaseline = await callRectStep({ birthInput: SYNTH_UNKNOWN_A, answers: [] });
      const zeroAllSkipped = await callRectStep({
        birthInput: SYNTH_UNKNOWN_A,
        answers: [],
        skippedQuestionIds: allQuestionIds,
      });
      assertScoringBitForBitEqual(zeroAllSkipped, zeroBaseline);
      expect(zeroAllSkipped.nextQuestion).toBeNull();
      expect(zeroAllSkipped.status).toBe('INVARIANT_INTERSECTION');
      expect(zeroAllSkipped.isInconclusive).toBe(true);

      // 1 real answer + skip all remaining
      const firstQ = zeroBaseline.nextQuestion!;
      const chosenOption = firstQ.options.find((o) => !o.id.endsWith('_NA')) ?? firstQ.options[0]!;
      const answers = [{ questionId: firstQ.id, optionId: chosenOption.id }];
      const oneAnswerBaseline = await callRectStep({ birthInput: SYNTH_UNKNOWN_A, answers });
      const remainingIds = allQuestionIds.filter((id) => id !== firstQ.id);

      const oneAnswerAllSkipped = await callRectStep({
        birthInput: SYNTH_UNKNOWN_A,
        answers,
        skippedQuestionIds: remainingIds,
      });
      assertScoringBitForBitEqual(oneAnswerAllSkipped, oneAnswerBaseline);
      expect(oneAnswerAllSkipped.nextQuestion).toBeNull();
      expect(oneAnswerAllSkipped.status).toBe('INVARIANT_INTERSECTION');
      expect(oneAnswerAllSkipped.isInconclusive).toBe(true);
      expect(oneAnswerAllSkipped.status).not.toBe('LOCKED');

      const internalCheck = evaluateRectificationStep({
        birthInput: toValidatedInput(SYNTH_UNKNOWN_A),
        answers,
        skippedQuestionIds: remainingIds,
      });
      expect(internalCheck.ok).toBe(true);
      if (internalCheck.ok) {
        expect(internalCheck.state.lockedShichenBranch).toBeNull();
      }
    });
  });

  describe('Invariant 3: Thiếu căn cứ thì không tự chốt giờ', () => {
    it('flat/uninformative question declines instead of asking or locking', () => {
      const validated = toValidatedInput(SYNTH_UNKNOWN_C);
      const { session } = initServerRectificationSession(validated);
      const sampleQ = session.compiledBank[0]!;
      const flatQ = {
        ...sampleQ,
        likelihoodMatrixMicro: sampleQ.options.map(() => Array(12).fill(1)),
      };
      const payload = buildServerRectificationPayload(
        session.state,
        session.state.entropyMillibits,
        false,
        null,
        0,
        [flatQ],
        'UNKNOWN',
        false,
        { skippedQuestionIds: [] },
      );
      expect(payload.nextQuestion).toBeNull();
      expect(payload.status).toBe('INVARIANT_INTERSECTION');
      expect(payload.isInconclusive).toBe(true);
      expect(session.state.lockedShichenBranch).toBeNull();
    });

    it('repeated "không rõ / không chắc" answers stay inconclusive with lockedShichenBranch === null and keep chart bundle masked', async () => {
      const answers: Array<{ questionId: string; optionId: string }> = [];
      let payload = await callRectStep({ birthInput: SYNTH_UNKNOWN_C, answers });

      for (let i = 0; i < 6 && payload.status === 'IN_PROGRESS' && payload.nextQuestion; i++) {
        const q = payload.nextQuestion;
        const unsureOpt =
          q.options.find((o) => /không rõ|không chắc|không áp dụng|chưa rõ/i.test(o.labelVi)) ??
          q.options.find((o) => o.id.endsWith('_NA')) ??
          q.options[q.options.length - 1]!;
        answers.push({ questionId: q.id, optionId: unsureOpt.id });
        payload = await callRectStep({ birthInput: SYNTH_UNKNOWN_C, answers });
        expect(payload.status).not.toBe('LOCKED');
      }

      expect(payload.status).toBe('INVARIANT_INTERSECTION');
      expect(payload.isInconclusive).toBe(true);

      const internal = evaluateRectificationStep({
        birthInput: toValidatedInput(SYNTH_UNKNOWN_C),
        answers,
      });
      expect(internal.ok).toBe(true);
      if (internal.ok) {
        expect(internal.state.lockedShichenBranch).toBeNull();
      }

      const bundleRes = await bundleRoute.fetch(
        postRequest('/api/chart/bundle', {
          birthInput: SYNTH_UNKNOWN_C,
          rectAnswers: answers,
          rectStatus: 'LOCKED',
          inquiryNowMs: Date.UTC(2026, 2, 1),
        }),
      );
      expect(bundleRes.status).toBe(200);
      const bundle = (await bundleRes.json()) as Record<string, any>;
      expect(bundle.effectiveShichenBranch).toBeNull();
      expect(bundle.activeSheet.isInvariantMasked).toBe(true);
      expect(bundle.activeSheet.palacesByBranch).toEqual([]);
      expect(bundle.expertReport.mode).toBe('INVARIANT_ONLY');
    });

    it('contradictory answers that conflict with the current leading candidate stay inconclusive and never unlock chart bundle', async () => {
      const validated = toValidatedInput(SYNTH_UNKNOWN_C);
      const charts = compile12CandidateChartsServer(validated);
      const { session } = initServerRectificationSession(validated, charts);

      const answers: Array<{ questionId: string; optionId: string }> = [];
      let payload = await callRectStep({ birthInput: SYNTH_UNKNOWN_C, answers });

      for (let turn = 0; turn < 6 && payload.status === 'IN_PROGRESS' && payload.nextQuestion; turn++) {
        const q = payload.nextQuestion;
        const compiled = session.compiledBank.find((item) => item.id === q.id)!;
        const currentTop = payload.topBranchIndex;
        const nonNaOpts = compiled.options.filter((o) => !o.id.endsWith('_NA'));
        let optionId = nonNaOpts[0]!.id;
        let lowestLk = Infinity;
        for (const opt of nonNaOpts) {
          const row = (compiled.likelihoodMatrixMicro as Record<string, readonly number[]>)[opt.id]!;
          const lk = row[currentTop] ?? 0;
          if (lk < lowestLk) {
            lowestLk = lk;
            optionId = opt.id;
          }
        }
        answers.push({ questionId: q.id, optionId });
        payload = await callRectStep({ birthInput: SYNTH_UNKNOWN_C, answers });
      }

      expect(payload.status).not.toBe('LOCKED');
      expect(['INVARIANT_INTERSECTION', 'IN_PROGRESS']).toContain(payload.status);
      expect(payload.isInconclusive).toBe(true);

      const internal = evaluateRectificationStep({
        birthInput: validated,
        answers,
      });
      expect(internal.ok).toBe(true);
      if (internal.ok) {
        expect(internal.payload.status).not.toBe('LOCKED');
      }

      const bundleRes = await bundleRoute.fetch(
        postRequest('/api/chart/bundle', {
          birthInput: SYNTH_UNKNOWN_C,
          rectAnswers: answers,
          rectStatus: 'LOCKED',
          inquiryNowMs: Date.UTC(2026, 2, 1),
        }),
      );
      expect(bundleRes.status).toBe(200);
      const bundle = (await bundleRes.json()) as Record<string, any>;
      expect(bundle.effectiveShichenBranch).toBeNull();
      expect(bundle.activeSheet.isInvariantMasked).toBe(true);
      expect(bundle.activeSheet.palacesByBranch).toEqual([]);
      expect(bundle.expertReport.mode).toBe('INVARIANT_ONLY');
    });

    it('0 substantive questionnaire answers (empty or _NA only) + lifeEvent + headToHeadChoice NEVER auto-locks', async () => {
      const allQuestionIds = getRectificationQuestions().map((q) => q.id);
      const initPayload = await callRectStep({ birthInput: SYNTH_UNKNOWN_A, answers: [] });
      expect(initPayload.nextQuestion).not.toBeNull();
      const q0 = initPayload.nextQuestion!;
      const naOpt =
        q0.options.find((o) => o.id.endsWith('_NA')) ??
        q0.options[q0.options.length - 1]!;

      for (const profile of [SYNTH_UNKNOWN_A, SYNTH_WINDOW_B]) {
        for (const answers of [[], [{ questionId: q0.id, optionId: naOpt.id }]] as const) {
          for (const headToHeadChoice of ['A', 'B'] as const) {
            const payload = await callRectStep({
              birthInput: profile,
              answers: [...answers],
              lifeEvents: [{ year: 2019, category: 'RELOCATION' }],
              headToHeadChoice,
            });
            expect(payload.status).not.toBe('LOCKED');
            expect(['IN_PROGRESS', 'INVARIANT_INTERSECTION']).toContain(payload.status);
            expect(payload.isInconclusive).toBe(true);
            expect((payload as unknown as { lockedShichenBranch?: number | null }).lockedShichenBranch ?? null).toBeNull();

            const allSkippedPayload = await callRectStep({
              birthInput: profile,
              answers: [...answers],
              skippedQuestionIds: allQuestionIds.filter((id) => !answers.some((a) => a.questionId === id)),
              lifeEvents: [{ year: 2019, category: 'RELOCATION' }],
              headToHeadChoice,
            });
            expect(allSkippedPayload.status).toBe('INVARIANT_INTERSECTION');
            expect(allSkippedPayload.isInconclusive).toBe(true);
            expect((allSkippedPayload as unknown as { lockedShichenBranch?: number | null }).lockedShichenBranch ?? null).toBeNull();

            const internal = evaluateRectificationStep({
              birthInput: toValidatedInput(profile),
              answers: [...answers],
              lifeEvents: [{ year: 2019, category: 'RELOCATION' }],
              headToHeadChoice,
            });
            expect(internal.ok).toBe(true);
            if (internal.ok) {
              expect(internal.payload.status).not.toBe('LOCKED');
              expect(internal.state.lockedShichenBranch).toBeNull();
            }
          }
        }
      }
    });
  });
});
