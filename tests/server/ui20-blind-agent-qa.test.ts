import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { RectificationQuestion } from 'sovana-solver';
import bundleRoute from '../../api/chart/bundle.js';
import rectificationInitRoute from '../../api/rectification/init.js';
import rectificationStepRoute from '../../api/rectification/step.js';
import { ensureServerDataReady, getRectificationQuestions } from '../../api/_lib/data.js';
import { resetRateLimitStore } from '../../api/_lib/rateLimit.js';
import { evaluateRectificationStep } from '../../api/_lib/readingHour.js';
import {
  buildServerRectificationPayload,
  compile12CandidateChartsServer,
  initServerRectificationSession,
  selectNextQuestionWithDisambiguation,
  type ServerRectificationApiPayload,
} from '../../api/_lib/rectification.js';
import { validateBirthInput, type ValidatedBirthInput } from '../../api/_lib/validation.js';

// Private synthetic blind profiles (never shared on swarm board; never real personal data)
const BLIND_UNKNOWN_1 = {
  name: 'Blind Synthetic Alpha',
  gender: 'male' as const,
  year: 1984,
  month: 7,
  day: 19,
  hour: 12,
  minute: 0,
  calendarMode: 'VN_HISTORICAL' as const,
  leapMonthPolicy: 'keep' as const,
  lateZiPolicy: 'next-day' as const,
  timeMode: 'civil' as const,
  birthLocation: 'Hải Phòng',
  currentLocation: '',
  activeSilo: 'nam-phai' as const,
  targetYear: 2026,
  birthTimeMode: 'UNKNOWN' as const,
  birthTimeWindow: 'SANG' as const,
  hospitalVerifiedHour: false,
  lockedShichenBranch: null,
  careerCategory: 'general' as const,
};

const BLIND_WINDOW_2 = {
  name: 'Blind Synthetic Beta',
  gender: 'female' as const,
  year: 1986,
  month: 11,
  day: 8,
  hour: 9,
  minute: 15,
  calendarMode: 'VN_HISTORICAL' as const,
  leapMonthPolicy: 'keep' as const,
  lateZiPolicy: 'next-day' as const,
  timeMode: 'civil' as const,
  birthLocation: 'Huế',
  currentLocation: '',
  activeSilo: 'nam-phai' as const,
  targetYear: 2026,
  birthTimeMode: 'TIME_WINDOW' as const,
  birthTimeWindow: 'SANG' as const,
  hospitalVerifiedHour: false,
  lockedShichenBranch: null,
  careerCategory: 'general' as const,
};

const BLIND_UNKNOWN_3 = {
  ...BLIND_UNKNOWN_1,
  name: 'Blind Synthetic Gamma',
  gender: 'female' as const,
  year: 1993,
  month: 2,
  day: 27,
  birthLocation: 'Cần Thơ',
};

let ipCounter = 1;
function makePostRequest(path: string, body: Record<string, unknown>): Request {
  const ip = `203.0.113.${(ipCounter++ % 220) + 10}`;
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

async function callInit(body: Record<string, unknown>): Promise<ServerRectificationApiPayload> {
  const res = await rectificationInitRoute.fetch(makePostRequest('/api/rectification/init', body));
  expect(res.status).toBe(200);
  return (await res.json()) as ServerRectificationApiPayload;
}

async function callStep(body: Record<string, unknown>): Promise<ServerRectificationApiPayload> {
  const res = await rectificationStepRoute.fetch(makePostRequest('/api/rectification/step', body));
  expect(res.status).toBe(200);
  return (await res.json()) as ServerRectificationApiPayload;
}

function toValidated(raw: Record<string, unknown>): ValidatedBirthInput {
  const parsed = validateBirthInput(raw);
  if (!parsed.ok) throw new Error('Failed to validate blind synthetic birth input');
  return parsed.data;
}

function extractScoreSignature(payload: ServerRectificationApiPayload) {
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
    lockedShichenBranch: payload.lockedShichenBranch ?? null,
  };
}

function expectZeroScoreDrift(
  actual: ServerRectificationApiPayload,
  baseline: ServerRectificationApiPayload,
): void {
  const a = extractScoreSignature(actual);
  const b = extractScoreSignature(baseline);
  expect(a).toStrictEqual(b);
  expect(a.posteriors).toHaveLength(12);
  for (let i = 0; i < 12; i++) {
    expect(Object.is(a.posteriors[i]!.probPct, b.posteriors[i]!.probPct)).toBe(true);
    expect(Object.is(a.posteriors[i]!.probMicro, b.posteriors[i]!.probMicro)).toBe(true);
    if (a.candidateSummaryProbs[i] && b.candidateSummaryProbs[i]) {
      expect(Object.is(a.candidateSummaryProbs[i]!.probPct, b.candidateSummaryProbs[i]!.probPct)).toBe(true);
    }
  }
  expect(Object.is(a.confidence, b.confidence)).toBe(true);
  expect(Object.is(a.entropyBits, b.entropyBits)).toBe(true);
  expect(Object.is(a.topProbabilityPct, b.topProbabilityPct)).toBe(true);
  expect(Object.is(a.top1ToTop2Ratio, b.top1ToTop2Ratio)).toBe(true);
}

describe('Track A Blind QA — Rectification Selection Logic, Skip Invariance & Date-Only Flow', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  afterEach(() => {
    resetRateLimitStore();
  });

  describe('1. Unknown hour reads immediately as date-only without forcing rectification', () => {
    it('POST /api/chart/bundle returns date-only 3-pillar bundle immediately with zero rectification calls and unknown_hour abstention', async () => {
      const placeholderClocks = [
        [1, 20],
        [12, 0],
        [22, 45],
      ] as const;

      const threePillarSnapshots: string[][] = [];
      for (const [hour, minute] of placeholderClocks) {
        const res = await bundleRoute.fetch(
          makePostRequest('/api/chart/bundle', {
            birthInput: {
              ...BLIND_UNKNOWN_1,
              hour,
              minute,
              hospitalVerifiedHour: true,
            },
            rectAnswers: [],
            rectStatus: 'LOCKED',
            inquiryNowMs: Date.UTC(2026, 4, 15),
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
        expect(hourPillar.hiddenStems).toEqual([]);

        threePillarSnapshots.push(
          data.bazi.pillars.slice(0, 3).map((p: { stemVi: string; branchVi: string }) => `${p.stemVi} ${p.branchVi}`),
        );
      }

      expect(threePillarSnapshots[0]).toEqual(threePillarSnapshots[1]);
      expect(threePillarSnapshots[1]).toEqual(threePillarSnapshots[2]);

      // TIME_WINDOW also reads date-only immediately without forcing rectification
      const windowRes = await bundleRoute.fetch(
        makePostRequest('/api/chart/bundle', {
          birthInput: { ...BLIND_WINDOW_2, hospitalVerifiedHour: true },
          rectAnswers: [],
          rectStatus: 'HOSPITAL_VERIFIED',
          inquiryNowMs: Date.UTC(2026, 4, 15),
        }),
      );
      expect(windowRes.status).toBe(200);
      const windowData = (await windowRes.json()) as Record<string, any>;
      expect(windowData.effectiveShichenBranch).toBeNull();
      expect(windowData.activeSheet.isInvariantMasked).toBe(true);
      expect(windowData.activeSheet.palacesByBranch).toEqual([]);
      expect(windowData.expertReport.mode).toBe('INVARIANT_ONLY');
    });
  });

  describe('2. Easy-to-remember discriminating question selection (non-somatic, positive IG)', () => {
    it('init, step, and direct payload build (even when skippedQuestionIds is omitted) exclude SOMATIC_APPEARANCE and select positive-IG questions', async () => {
      const bank = getRectificationQuestions() as ReadonlyArray<RectificationQuestion & { axis?: string }>;
      const axisById = new Map(bank.map((q) => [q.id, q.axis]));

      for (const profile of [BLIND_UNKNOWN_1, BLIND_WINDOW_2, BLIND_UNKNOWN_3]) {
        const initPayload = await callInit({ birthInput: profile });
        expect(initPayload.status).toBe('IN_PROGRESS');
        expect(initPayload.nextQuestion).not.toBeNull();
        expect(initPayload.nextQuestion!.axis).not.toBe('SOMATIC_APPEARANCE');
        expect(initPayload.nextQuestion!.category).not.toBe('SOMATIC_MEDICAL');
        expect(axisById.get(initPayload.nextQuestion!.id)).not.toBe('SOMATIC_APPEARANCE');

        if (initPayload.questions) {
          for (const q of initPayload.questions) {
            expect(q.axis).not.toBe('SOMATIC_APPEARANCE');
            expect(q.category).not.toBe('SOMATIC_MEDICAL');
          }
        }

        const stepPayload = await callStep({ birthInput: profile, answers: [] });
        expect(stepPayload.nextQuestion).not.toBeNull();
        expect(stepPayload.nextQuestion!.id).toBe(initPayload.nextQuestion!.id);
        expect(stepPayload.nextQuestion!.axis).not.toBe('SOMATIC_APPEARANCE');

        // Direct buildServerRectificationPayload without skippedQuestionIds / options also excludes somatic
        const validated = toValidated(profile);
        const { session } = initServerRectificationSession(validated);
        const directNoOpts = buildServerRectificationPayload(
          session.state,
          session.state.entropyMillibits,
          false,
          null,
          0,
          session.compiledBank,
          validated.hourCertaintyMode,
          false,
        );
        expect(directNoOpts.nextQuestion).not.toBeNull();
        expect(directNoOpts.nextQuestion!.axis).not.toBe('SOMATIC_APPEARANCE');
        expect(directNoOpts.nextQuestion!.category).not.toBe('SOMATIC_MEDICAL');

        // Confirm chosen question genuinely separates remaining candidates (IG > 0)
        const selected = selectNextQuestionWithDisambiguation(session.state, session.compiledBank);
        expect(selected).not.toBeNull();
        expect(selected!.expectedInfoGainMillibits).toBeGreaterThan(0);
        expect(selected!.questionId).toBe(initPayload.nextQuestion!.id);
        expect(axisById.get(selected!.questionId)).not.toBe('SOMATIC_APPEARANCE');
      }
    });

    it('synthetic controlled bank prioritizes concrete easy-recall discriminating questions over SOMATIC_APPEARANCE, 0-IG, and near-tied PERSONALITY_SHADOW', () => {
      const validated = toValidated(BLIND_UNKNOWN_1);
      const { session } = initServerRectificationSession(validated);
      const template = session.compiledBank[0]!;

      const makeBinaryQ = (
        id: string,
        axis: 'SOMATIC_APPEARANCE' | 'RETRODICTIVE_EVENTS' | 'KINSHIP_ORIGIN' | 'PERSONALITY_SHADOW',
        category: 'SOMATIC_MEDICAL' | 'RETRODICTIVE_TIMELINE' | 'KINSHIP_TOPOLOGY',
        optAWeights: number[],
        optBWeights: number[],
      ): RectificationQuestion & { axis: string } => ({
        ...template,
        id,
        axis,
        category,
        ageCohort: null,
        minAge: null,
        maxAge: null,
        chartPredicates: null,
        promptVi: `Câu hỏi kiểm thử ${id}`,
        options: [
          { id: `${id}_A`, labelVi: 'Phương án A' },
          { id: `${id}_B`, labelVi: 'Phương án B' },
        ],
        likelihoodMatrixMicro: {
          [`${id}_A`]: optAWeights,
          [`${id}_B`]: optBWeights,
        } as unknown as RectificationQuestion['likelihoodMatrixMicro'],
      });

      // Somatic has maximum separation (must still be excluded!)
      const somaticHighIg = makeBinaryQ(
        'BLIND_SOMATIC_HI',
        'SOMATIC_APPEARANCE',
        'SOMATIC_MEDICAL',
        [990000, 990000, 990000, 990000, 990000, 990000, 10000, 10000, 10000, 10000, 10000, 10000],
        [10000, 10000, 10000, 10000, 10000, 10000, 990000, 990000, 990000, 990000, 990000, 990000],
      );
      // 0-gain easy-recall question (must NOT be chosen)
      const zeroGainRetro = makeBinaryQ(
        'BLIND_RETRO_ZERO',
        'RETRODICTIVE_EVENTS',
        'RETRODICTIVE_TIMELINE',
        Array(12).fill(500000),
        Array(12).fill(500000),
      );
      // Personality question slightly stronger IG than kinship, but within 90% threshold
      const personalityShadow = makeBinaryQ(
        'BLIND_PERS_MOD',
        'PERSONALITY_SHADOW',
        'RETRODICTIVE_TIMELINE',
        [850000, 850000, 850000, 850000, 850000, 850000, 150000, 150000, 150000, 150000, 150000, 150000],
        [150000, 150000, 150000, 150000, 150000, 150000, 850000, 850000, 850000, 850000, 850000, 850000],
      );
      // Concrete easy-recall kinship question with competitive positive IG (>= 90% of personality)
      const kinshipEasy = makeBinaryQ(
        'BLIND_KINSHIP_EASY',
        'KINSHIP_ORIGIN',
        'KINSHIP_TOPOLOGY',
        [840000, 840000, 840000, 840000, 840000, 840000, 160000, 160000, 160000, 160000, 160000, 160000],
        [160000, 160000, 160000, 160000, 160000, 160000, 840000, 840000, 840000, 840000, 840000, 840000],
      );

      const selected = selectNextQuestionWithDisambiguation(session.state, [
        somaticHighIg,
        zeroGainRetro,
        personalityShadow,
        kinshipEasy,
      ]);
      expect(selected).not.toBeNull();
      expect(selected!.questionId).toBe('BLIND_KINSHIP_EASY');
      expect(selected!.expectedInfoGainMillibits).toBeGreaterThan(0);

      // When only somatic + 0-gain remain, returns null and payload declines cleanly
      const noneSelected = selectNextQuestionWithDisambiguation(session.state, [
        somaticHighIg,
        zeroGainRetro,
      ]);
      expect(noneSelected).toBeNull();

      const declinedPayload = buildServerRectificationPayload(
        session.state,
        session.state.entropyMillibits,
        false,
        null,
        0,
        [somaticHighIg, zeroGainRetro],
        'UNKNOWN',
        false,
        { skippedQuestionIds: [] },
      );
      expect(declinedPayload.nextQuestion).toBeNull();
      expect(declinedPayload.status).toBe('INVARIANT_INTERSECTION');
      expect(declinedPayload.isInconclusive).toBe(true);
    });
  });

  describe('3. Skipping questions (1, 2, 3, or mixed with answers + lifeEvents) has ZERO score drift and NEVER re-asks skipped IDs', () => {
    it('multi-step sequence: init -> skip Q1 -> answer Q2 -> skip Q3 -> add lifeEvents -> skip Q4, Q5 keeps exact scores and never re-asks skipped/answered IDs', async () => {
      for (const profile of [BLIND_UNKNOWN_1, BLIND_WINDOW_2]) {
        const initRes = await callInit({ birthInput: profile });
        const q1 = initRes.nextQuestion!;
        expect(q1).toBeTruthy();

        // Skip 1, 2, 3 questions with 0 answers — check bit-for-bit invariance against answers=[] baseline
        const zeroBaseline = await callStep({ birthInput: profile, answers: [] });
        const seenZeroSkips: string[] = [];
        let cursor = zeroBaseline;
        for (let i = 0; i < 3; i++) {
          const skipId = cursor.nextQuestion!.id;
          expect(seenZeroSkips).not.toContain(skipId);
          seenZeroSkips.push(skipId);

          const next = await callStep({
            birthInput: profile,
            answers: [],
            skippedQuestionIds: [...seenZeroSkips],
          });
          expectZeroScoreDrift(next, zeroBaseline);
          expect(next.status).toBe(zeroBaseline.status);
          expect(next.status).not.toBe('LOCKED');
          expect(next.nextQuestion).not.toBeNull();
          expect(seenZeroSkips).not.toContain(next.nextQuestion!.id);
          expect(next.nextQuestion!.axis).not.toBe('SOMATIC_APPEARANCE');
          cursor = next;
        }

        // Mixed sequence: skip Q1, answer Q2 substantively, skip Q3, add lifeEvents, skip Q4 & Q5
        const afterSkipQ1 = await callStep({
          birthInput: profile,
          answers: [],
          skippedQuestionIds: [q1.id],
        });
        const q2 = afterSkipQ1.nextQuestion!;
        expect(q2.id).not.toBe(q1.id);
        const q2Opt = q2.options.find((o) => !o.id.endsWith('_NA')) ?? q2.options[0]!;
        const answers = [{ questionId: q2.id, optionId: q2Opt.id }];

        // Baseline with Q2 answered and 0 skips
        const q2Baseline = await callStep({ birthInput: profile, answers });
        const q2WithSkipQ1 = await callStep({
          birthInput: profile,
          answers,
          skippedQuestionIds: [q1.id],
        });
        expectZeroScoreDrift(q2WithSkipQ1, q2Baseline);
        expect(q2WithSkipQ1.status).toBe(q2Baseline.status);
        expect(q2WithSkipQ1.nextQuestion).not.toBeNull();
        expect(q2WithSkipQ1.nextQuestion!.id).not.toBe(q1.id);
        expect(q2WithSkipQ1.nextQuestion!.id).not.toBe(q2.id);

        const q3 = q2WithSkipQ1.nextQuestion!;
        const lifeEvents = [
          { year: 2014, category: 'CAREER_EXAM' as const },
          { year: 2020, category: 'RELOCATION' as const },
        ];

        // Baseline with Q2 answered + lifeEvents + 0 skips
        const eventsBaseline = await callStep({
          birthInput: profile,
          answers,
          lifeEvents,
        });

        const skippedIds = [q1.id, q3.id];
        let mixedCur = await callStep({
          birthInput: profile,
          answers,
          lifeEvents,
          skippedQuestionIds: [...skippedIds],
        });
        expectZeroScoreDrift(mixedCur, eventsBaseline);
        expect(mixedCur.status).toBe(eventsBaseline.status);
        expect(mixedCur.status).not.toBe('LOCKED');

        // Skip 2 more questions (Q4, Q5) on top of answers + lifeEvents
        for (let extra = 0; extra < 2 && mixedCur.nextQuestion; extra++) {
          const nextId = mixedCur.nextQuestion.id;
          expect(skippedIds).not.toContain(nextId);
          expect(nextId).not.toBe(q2.id);
          expect(mixedCur.nextQuestion.axis).not.toBe('SOMATIC_APPEARANCE');
          skippedIds.push(nextId);

          mixedCur = await callStep({
            birthInput: profile,
            answers,
            lifeEvents,
            skippedQuestionIds: [...skippedIds],
          });
          expectZeroScoreDrift(mixedCur, eventsBaseline);
          expect(mixedCur.status).not.toBe('LOCKED');
          if (mixedCur.nextQuestion) {
            expect(skippedIds).not.toContain(mixedCur.nextQuestion.id);
            expect(mixedCur.nextQuestion.id).not.toBe(q2.id);
            expect(mixedCur.nextQuestion.axis).not.toBe('SOMATIC_APPEARANCE');
          }
        }
      }
    });

    it('skipping ALL non-somatic questions never falls back to SOMATIC_APPEARANCE, preserves scores bit-for-bit, and declines cleanly', async () => {
      const bank = getRectificationQuestions() as ReadonlyArray<RectificationQuestion & { axis?: string }>;
      const nonSomaticIds = bank
        .filter((q) => q.axis !== 'SOMATIC_APPEARANCE')
        .map((q) => q.id);
      expect(nonSomaticIds.length).toBe(72);

      const baseline = await callStep({ birthInput: BLIND_UNKNOWN_3, answers: [] });
      const allNonSomaticSkipped = await callStep({
        birthInput: BLIND_UNKNOWN_3,
        answers: [],
        skippedQuestionIds: nonSomaticIds,
      });
      expectZeroScoreDrift(allNonSomaticSkipped, baseline);
      expect(allNonSomaticSkipped.nextQuestion).toBeNull();
      expect(allNonSomaticSkipped.status).toBe('INVARIANT_INTERSECTION');
      expect(allNonSomaticSkipped.isInconclusive).toBe(true);
    });
  });

  describe('4. Weak / flat / contradictory / 0-substantive-answer sessions NEVER auto-lock', () => {
    it('weak near-flat answers, repeated _NA/unsure answers, contradictory answers, and 0-substantive + lifeEvents + headToHead NEVER auto-lock', async () => {
      // (a) Repeated unsure/_NA answers
      const unsureAnswers: Array<{ questionId: string; optionId: string }> = [];
      let p = await callStep({ birthInput: BLIND_UNKNOWN_3, answers: [] });
      for (let i = 0; i < 6 && p.status === 'IN_PROGRESS' && p.nextQuestion; i++) {
        const q = p.nextQuestion;
        const na =
          q.options.find((o) => o.id.endsWith('_NA') || /không rõ|không chắc|chưa rõ/i.test(o.labelVi)) ??
          q.options[q.options.length - 1]!;
        unsureAnswers.push({ questionId: q.id, optionId: na.id });
        p = await callStep({ birthInput: BLIND_UNKNOWN_3, answers: unsureAnswers });
        expect(p.status).not.toBe('LOCKED');
        expect(p.lockedShichenBranch ?? null).toBeNull();
      }
      expect(p.status).toBe('INVARIANT_INTERSECTION');
      expect(p.isInconclusive).toBe(true);

      // (b) Contradictory answers targeting current leading branch
      const validated = toValidated(BLIND_UNKNOWN_3);
      const charts = compile12CandidateChartsServer(validated);
      const { session } = initServerRectificationSession(validated, charts);
      const contraAnswers: Array<{ questionId: string; optionId: string }> = [];
      let cp = await callStep({ birthInput: BLIND_UNKNOWN_3, answers: [] });
      for (let turn = 0; turn < 6 && cp.status === 'IN_PROGRESS' && cp.nextQuestion; turn++) {
        const compiled = session.compiledBank.find((item) => item.id === cp.nextQuestion!.id)!;
        const topIdx = cp.topBranchIndex;
        const candidates = compiled.options.filter((o) => !o.id.endsWith('_NA'));
        let worstOpt = candidates[0]!.id;
        let minLk = Infinity;
        for (const opt of candidates) {
          const row = (compiled.likelihoodMatrixMicro as Record<string, readonly number[]>)[opt.id]!;
          const score = row[topIdx] ?? 0;
          if (score < minLk) {
            minLk = score;
            worstOpt = opt.id;
          }
        }
        contraAnswers.push({ questionId: cp.nextQuestion!.id, optionId: worstOpt });
        cp = await callStep({ birthInput: BLIND_UNKNOWN_3, answers: contraAnswers });
        expect(cp.status).not.toBe('LOCKED');
      }
      expect(cp.isInconclusive).toBe(true);

      // (c) 0 substantive answers (empty OR single _NA) + multiple lifeEvents + headToHeadChoice A/B
      const firstStep = await callStep({ birthInput: BLIND_UNKNOWN_1, answers: [] });
      const firstQ = firstStep.nextQuestion!;
      const firstNa = firstQ.options.find((o) => o.id.endsWith('_NA')) ?? firstQ.options[firstQ.options.length - 1]!;
      const heavyEvents = [
        { year: 2010, category: 'CAREER_EXAM' as const },
        { year: 2015, category: 'RELOCATION' as const },
        { year: 2019, category: 'RELATIONSHIP' as const },
      ];

      for (const ans of [[], [{ questionId: firstQ.id, optionId: firstNa.id }]] as const) {
        for (const h2h of ['A', 'B'] as const) {
          const stepRes = await callStep({
            birthInput: BLIND_UNKNOWN_1,
            answers: [...ans],
            lifeEvents: heavyEvents,
            headToHeadChoice: h2h,
          });
          expect(stepRes.status).not.toBe('LOCKED');
          expect(stepRes.isInconclusive).toBe(true);
          expect(stepRes.lockedShichenBranch ?? null).toBeNull();

          const internal = evaluateRectificationStep({
            birthInput: toValidated(BLIND_UNKNOWN_1),
            answers: [...ans],
            lifeEvents: heavyEvents,
            headToHeadChoice: h2h,
          });
          expect(internal.ok).toBe(true);
          if (internal.ok) {
            expect(internal.payload.status).not.toBe('LOCKED');
            expect(internal.state.lockedShichenBranch).toBeNull();
          }
        }
      }
    });
  });
});
