import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { convertLunarToSolar } from 'sovana-geo-time';
import { evalChartPredicate, type RectificationQuestion } from 'sovana-solver';
import type { ChartIR } from 'sovana-kernel';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import {
  applyServerRectificationAnswers,
  buildServerRectificationPayload,
  compile12CandidateChartsServer,
  initServerRectificationSession,
  normalizeTemporalSafeServer,
} from '../../api/_lib/rectification.js';
import type {
  ValidatedBirthInput,
  ValidatedRectificationAnswer,
} from '../../api/_lib/validation.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CASES_PATH = path.resolve(
  __dirname,
  '../../../tools/ultra_research/staged/golden_rectification_cases.jsonl',
);
const REPORT_PATH = path.resolve(__dirname, 'rectification_56_report.json');

const CIRCADIAN_BAN_REGEX =
  /(sinh buổi nào|khung giờ nào|giờ chào đời|giờ bạn chào đời|nửa đầu ngày|nửa sau ngày|ánh sáng ngoài trời|1h–3h|3h–5h|5h–7h|7h–9h|9h–11h|19h–21h|21h–23h)/iu;

interface GoldenRectificationCase {
  id: string;
  subject: string;
  birthDate: string;
  calendarType: 'solar' | 'lunar';
  solarDate?: string;
  lunarDate?: string;
  lunarGanZhiYear?: string;
  trueBranchIndex: number;
  trueBranchName: string;
  gender: 'male' | 'female';
  traits?: Record<string, string>;
}

interface CaseOutcome {
  id: string;
  subject: string;
  trueBranchIndex: number;
  top1Branch: number;
  top2Branch: number;
  top1Hit: boolean;
  top2Hit: boolean;
  askedCount: number;
  naCount: number;
  status: string;
  isInconclusive: boolean;
  topProbabilityPct: number;
  top1ToTop2Ratio: number;
  isVcdMenh: boolean;
}

function containsShichenPredicate(node: unknown): boolean {
  if (!node || typeof node !== 'object') return false;
  const n = node as { op?: string; args?: unknown[] };
  if (n.op === 'shichen_in') return true;
  if (Array.isArray(n.args)) return n.args.some(containsShichenPredicate);
  return false;
}

function parseIsoDateParts(dateStr: string): { year: number; month: number; day: number } {
  const m = /^(-?\d+)-(\d{1,2})-(\d{1,2})$/.exec(dateStr.trim());
  if (!m) {
    throw new Error(`Invalid birthDate format: ${dateStr}`);
  }
  return {
    year: Number(m[1]),
    month: Number(m[2]),
    day: Number(m[3]),
  };
}

/**
 * Shift out-of-ephemeris historical/BCE years by exact multiples of 60 into [1900, 1959]
 * so the 60-year Sexagenary Can-Chi cycle (and therefore Zi Wei Dou Shu chart structure)
 * is preserved identically when ephemeris bounds do not cover ancient epochs.
 */
function shiftYearBy60IntoRange(year: number, minYear = 1900, maxYear = 1959): number {
  let y = year;
  while (y < minYear) y += 60;
  while (y > maxYear) y -= 60;
  return y;
}

function makeBirthInput(
  c: GoldenRectificationCase,
  solar: { year: number; month: number; day: number },
): ValidatedBirthInput {
  return {
    id: `bench-${c.id}`,
    fullName: c.subject,
    gender: c.gender,
    year: solar.year,
    month: solar.month,
    day: solar.day,
    hour: 12,
    minute: 0,
    calendarMode: 'VN_HISTORICAL',
    leapMonthPolicy: 'keep',
    lateZiPolicy: 'next-day',
    timeMode: 'civil',
    birthLocation: 'Hà Nội',
    currentLocation: 'Hà Nội',
    activeSilo: 'nam-phai',
    targetYear: 2026,
    hourCertaintyMode: 'UNKNOWN',
    birthTimeWindow: 'SANG',
    hospitalVerifiedHour: false,
    lockedShichenBranch: null,
    careerCategory: null,
  };
}

function resolveSolarDateForCase(c: GoldenRectificationCase): {
  year: number;
  month: number;
  day: number;
} {
  // 1. If solarDate or calendarType === 'solar', try directly first; if out of ephemeris range, shift by 60y
  if (c.calendarType === 'solar' || c.solarDate) {
    const raw = parseIsoDateParts(c.solarDate ?? c.birthDate);
    try {
      const testInput = makeBirthInput(c, raw);
      normalizeTemporalSafeServer(testInput);
      return raw;
    } catch {
      const shiftedYear = shiftYearBy60IntoRange(raw.year);
      const safeDay = raw.month === 2 && raw.day === 29 ? 28 : raw.day;
      return { year: shiftedYear, month: raw.month, day: safeDay };
    }
  }

  // 2. Lunar date: try exact year first, then 60-year Can-Chi-preserving shifts
  const raw = parseIsoDateParts(c.birthDate);
  const candidateYears = [
    raw.year,
    shiftYearBy60IntoRange(raw.year, 1900, 1959),
    shiftYearBy60IntoRange(raw.year, 1960, 2019),
  ];

  for (const ly of candidateYears) {
    for (const ld of [raw.day, Math.min(raw.day, 29)]) {
      try {
        const res = convertLunarToSolar({
          lunarYear: ly,
          lunarMonth: raw.month,
          lunarDay: ld,
          isLeapMonth: false,
          calendarMode: 'VN_HISTORICAL',
        });
        const candidate = { year: res.year, month: res.month, day: res.day };
        normalizeTemporalSafeServer(makeBirthInput(c, candidate));
        return candidate;
      } catch {
        // try next shifted epoch / day
      }
    }
  }

  throw new Error(`Unable to resolve solar date for case ${c.id} (${c.birthDate})`);
}

function chooseSimulatedOption(
  q: RectificationQuestion,
  targetChart: ChartIR,
  forceNa: boolean,
): { optionId: string; isNa: boolean } {
  const naOpt = q.options.find((o) => o.id.endsWith('_NA'));
  if (naOpt && forceNa) {
    return { optionId: naOpt.id, isNa: true };
  }

  const preds = q.chartPredicates ?? {};
  let otherwiseOptId: string | null = null;
  for (const opt of q.options) {
    if (opt.id.endsWith('_NA')) continue;
    const pred = preds[opt.id];
    if (!pred) continue;
    if (pred.op === 'otherwise') {
      otherwiseOptId = opt.id;
    } else if (evalChartPredicate(pred, targetChart)) {
      return { optionId: opt.id, isNa: false };
    }
  }

  if (otherwiseOptId) {
    return { optionId: otherwiseOptId, isNa: false };
  }
  return { optionId: naOpt?.id ?? q.options[0]!.id, isNa: Boolean(naOpt) };
}

describe('Phase 4 — 56 Verified Real-World / Classical Birth-Hour Rectification Benchmark', () => {
  beforeAll(async () => {
    await ensureServerDataReady();
  });

  it('achieves Top-1 >= 85%, Top-2 >= 95%, and 0 circadian/shichen_in questions across all 56 profiles with 10% realistic NA noise', () => {
    const rawLines = fs
      .readFileSync(CASES_PATH, 'utf8')
      .trim()
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0);
    const cases: GoldenRectificationCase[] = rawLines.map(
      (line) => JSON.parse(line) as GoldenRectificationCase,
    );
    expect(cases).toHaveLength(56);

    let top1Count = 0;
    let top2Count = 0;
    let inconclusiveCount = 0;
    let totalQuestionsAsked = 0;
    let totalNaAnswers = 0;
    let circadianViolations = 0;
    let vcdCount = 0;
    let vcdTop1Count = 0;
    let globalQuestionSeq = 0;
    const outcomes: CaseOutcome[] = [];

    for (const c of cases) {
      const solar = resolveSolarDateForCase(c);
      const profile = makeBirthInput(c, solar);
      const charts = compile12CandidateChartsServer(profile);
      expect(charts).toHaveLength(12);
      const trueChart = charts[c.trueBranchIndex]!;
      expect(trueChart.temporal.trueSolarTime.shichenBranch).toBe(c.trueBranchIndex);
      const menhPalace = trueChart.ziweiNamPhai.palaces[trueChart.ziweiNamPhai.menhBranch];
      const isVcdMenh = Boolean(menhPalace?.voChinhDieu);
      if (isVcdMenh) vcdCount++;

      const { session } = initServerRectificationSession(profile, charts);
      const initialEntropy = session.state.entropyMillibits;
      const answers: ValidatedRectificationAnswer[] = [];
      let state = session.state;
      let naCount = 0;

      for (let step = 0; step < state.maxQuestions && state.status === 'ACTIVE'; step++) {
        const payload = buildServerRectificationPayload(
          state,
          initialEntropy,
          false,
          null,
          c.trueBranchIndex,
          session.compiledBank,
          profile.hourCertaintyMode,
        );
        const nextQ = payload.nextQuestion;
        if (!nextQ) break;

        // Verify 0 circadian prose & 0 shichen_in predicates
        const compiledQ = session.compiledBank.find((q) => q.id === nextQ.id)!;
        if (
          CIRCADIAN_BAN_REGEX.test(nextQ.promptVi) ||
          nextQ.options.some((o) => CIRCADIAN_BAN_REGEX.test(o.labelVi)) ||
          Object.values(compiledQ.chartPredicates ?? {}).some(containsShichenPredicate)
        ) {
          circadianViolations++;
        }

        // Deterministic exact 10% realistic "Không rõ / NA" rate across all asked questions
        const forceNa = globalQuestionSeq % 10 === 2;
        globalQuestionSeq++;

        const { optionId, isNa } = chooseSimulatedOption(compiledQ, trueChart, forceNa);
        if (isNa) {
          naCount++;
          totalNaAnswers++;
        }
        answers.push({ questionId: nextQ.id, optionId });

        const applied = applyServerRectificationAnswers(session, answers);
        expect(applied.ok, `Step apply failed for ${c.id}`).toBe(true);
        if (!applied.ok) break;
        state = applied.state;
      }

      const finalPayload = buildServerRectificationPayload(
        state,
        initialEntropy,
        false,
        null,
        c.trueBranchIndex,
        session.compiledBank,
        profile.hourCertaintyMode,
      );

      const sortedPosteriors = [...finalPayload.posteriors].sort((a, b) =>
        b.probMicro !== a.probMicro ? b.probMicro - a.probMicro : a.branchIndex - b.branchIndex,
      );
      const top1Branch = sortedPosteriors[0]!.branchIndex;
      const top2Branch = sortedPosteriors[1]!.branchIndex;
      const top1Hit = top1Branch === c.trueBranchIndex;
      const top2Hit = top1Hit || top2Branch === c.trueBranchIndex;

      if (top1Hit) {
        top1Count++;
        if (isVcdMenh) vcdTop1Count++;
      }
      if (top2Hit) top2Count++;
      if (finalPayload.isInconclusive) inconclusiveCount++;
      totalQuestionsAsked += finalPayload.askedCount;

      outcomes.push({
        id: c.id,
        subject: c.subject,
        trueBranchIndex: c.trueBranchIndex,
        top1Branch,
        top2Branch,
        top1Hit,
        top2Hit,
        askedCount: finalPayload.askedCount,
        naCount,
        status: finalPayload.status,
        isInconclusive: finalPayload.isInconclusive,
        topProbabilityPct: Number(finalPayload.topProbabilityPct.toFixed(2)),
        top1ToTop2Ratio: Number(finalPayload.top1ToTop2Ratio.toFixed(2)),
        isVcdMenh,
      });
    }

    const totalCases = cases.length;
    const top1Pct = Number(((top1Count / totalCases) * 100).toFixed(2));
    const top2Pct = Number(((top2Count / totalCases) * 100).toFixed(2));
    const avgQuestions = Number((totalQuestionsAsked / totalCases).toFixed(2));
    const realizedNaPct = Number(((totalNaAnswers / Math.max(1, totalQuestionsAsked)) * 100).toFixed(2));
    const zeroCircadian = circadianViolations === 0;

    const report = {
      totalCases,
      top1Count,
      top1Pct,
      top2Count,
      top2Pct,
      avgQuestions,
      inconclusiveCount,
      realizedNaPct,
      vcdCount,
      vcdTop1Count,
      zeroCircadian,
      runDateUtc: new Date().toISOString(),
    };

    fs.writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');

    const misses = outcomes.filter((o) => !o.top1Hit);
    if (misses.length > 0) {
      console.info(
        `[rectification-56] Top-1=${top1Count}/${totalCases} (${top1Pct}%), Top-2=${top2Count}/${totalCases} (${top2Pct}%), avgQ=${avgQuestions}, inconclusive=${inconclusiveCount}, realizedNA=${realizedNaPct}%`,
      );
      console.info('[rectification-56] Top-1 misses:', JSON.stringify(misses, null, 2));
    }

    expect(zeroCircadian).toBe(true);
    expect(realizedNaPct).toBeGreaterThanOrEqual(9);
    expect(realizedNaPct).toBeLessThanOrEqual(12);
    expect(top1Pct).toBeGreaterThanOrEqual(85);
    expect(top2Pct).toBeGreaterThanOrEqual(95);
  });
});
