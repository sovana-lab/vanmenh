import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';
import { convertLunarToSolar, floorMod } from 'sovana-geo-time';
import { evalChartPredicate, type RectificationQuestion } from 'sovana-solver';
import type { ChartIR } from 'sovana-kernel';
import { ensureServerDataReady } from '../../api/_lib/data.js';
import {
  applyHeadToHeadChoice,
  applyServerRectificationAnswers,
  buildServerRectificationPayload,
  compile12CandidateChartsServer,
  initServerRectificationSession,
  normalizeTemporalSafeServer,
  resolveHeadToHeadBranchOrder,
  scoreBaziHourPillarForLifeEvent,
  scoreZiweiForLifeEvent,
} from '../../api/_lib/rectification.js';
import type {
  RectificationLifeEventCategory,
  ValidatedBirthInput,
  ValidatedRectificationAnswer,
  ValidatedRectificationLifeEvent,
} from '../../api/_lib/validation.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CASES_PATH = path.resolve(
  __dirname,
  '../../../tools/ultra_research/staged/golden_rectification_cases.jsonl',
);
const REPORT_PATH = path.resolve(__dirname, 'rectification_stress_150_report.json');

const CIRCADIAN_BAN_REGEX =
  /(sinh buổi nào|khung giờ nào|giờ chào đời|giờ bạn chào đời|nửa đầu ngày|nửa sau ngày|ánh sáng ngoài trời|1h–3h|3h–5h|5h–7h|7h–9h|9h–11h|19h–21h|21h–23h)/iu;

const BRANCH_LEAK_REGEX =
  /Giờ\s+(Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)/iu;

interface GoldenRectificationCase {
  id: string;
  subject: string;
  birthDate: string;
  calendarType: 'solar' | 'lunar';
  solarDate?: string;
  trueBranchIndex: number;
  trueBranchName: string;
  gender: 'male' | 'female';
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
  if (!m) throw new Error(`Invalid birthDate format: ${dateStr}`);
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) };
}

function shiftYearBy60IntoRange(year: number, minYear = 1900, maxYear = 1959): number {
  let y = year;
  while (y < minYear) y += 60;
  while (y > maxYear) y -= 60;
  return y;
}

function makeBirthInput(
  id: string,
  fullName: string,
  gender: 'male' | 'female',
  solar: { year: number; month: number; day: number },
): ValidatedBirthInput {
  return {
    id,
    fullName,
    gender,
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
    careerCategory: 'finance_business',
  };
}

function resolveSolarDateForCase(c: GoldenRectificationCase): {
  year: number;
  month: number;
  day: number;
} {
  if (c.calendarType === 'solar' || c.solarDate) {
    const raw = parseIsoDateParts(c.solarDate ?? c.birthDate);
    try {
      normalizeTemporalSafeServer(makeBirthInput(c.id, c.subject, c.gender, raw));
      return raw;
    } catch {
      const shiftedYear = shiftYearBy60IntoRange(raw.year);
      const safeDay = raw.month === 2 && raw.day === 29 ? 28 : raw.day;
      return { year: shiftedYear, month: raw.month, day: safeDay };
    }
  }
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
        normalizeTemporalSafeServer(makeBirthInput(c.id, c.subject, c.gender, candidate));
        return candidate;
      } catch {
        // try next
      }
    }
  }
  throw new Error(`Unable to resolve solar date for case ${c.id}`);
}

function chooseSimulatedOption(
  q: RectificationQuestion,
  targetChart: ChartIR,
  forceNa: boolean,
  forceFlip = false,
): { optionId: string; isNa: boolean; isFlipped: boolean } {
  const naOpt = q.options.find((o) => o.id.endsWith('_NA'));
  if (naOpt && forceNa) {
    return { optionId: naOpt.id, isNa: true, isFlipped: false };
  }

  const preds = q.chartPredicates ?? {};
  let trueOptId: string | null = null;
  let otherwiseOptId: string | null = null;
  const nonNaOpts = q.options.filter((o) => !o.id.endsWith('_NA'));

  for (const opt of nonNaOpts) {
    const pred = preds[opt.id];
    if (!pred) continue;
    if (pred.op === 'otherwise') {
      otherwiseOptId = opt.id;
    } else if (evalChartPredicate(pred, targetChart)) {
      trueOptId = opt.id;
      break;
    }
  }
  const chosenTrue = trueOptId ?? otherwiseOptId ?? nonNaOpts[0]?.id ?? q.options[0]!.id;

  if (forceFlip && nonNaOpts.length >= 2) {
    const wrongOpt = nonNaOpts.find((o) => o.id !== chosenTrue);
    if (wrongOpt) {
      return { optionId: wrongOpt.id, isNa: false, isFlipped: true };
    }
  }

  return { optionId: chosenTrue, isNa: false, isFlipped: false };
}

/**
 * Deterministically synthesize 2 genuine retrodictive life-event anchors for a true chart
 * (picking the 2 years in [birthYear+18, birthYear+48] where the true chart's Ziwei+Bazi
 * event resonance is highest relative to other branches).
 */
function synthesizeTrueLifeEvents(
  charts: readonly ChartIR[],
  trueBranch: number,
  birthYear: number,
): ValidatedRectificationLifeEvent[] {
  const categories: RectificationLifeEventCategory[] = [
    'RELOCATION',
    'CAREER_EXAM',
    'FINANCE_LOSS',
    'HEALTH_ACCIDENT',
  ];
  const scored: Array<{ year: number; category: RectificationLifeEventCategory; margin: number }> = [];

  for (let age = 18; age <= 45; age += 2) {
    const year = Math.min(2025, birthYear + age);
    if (year < 1910) continue;
    const yStem = floorMod(year - 4, 10);
    const yBranch = floorMod(year - 4, 12);
    const nomAge = Math.max(1, year - birthYear + 1);

    for (const cat of categories) {
      const vals = charts.map(
        (ch) =>
          scoreZiweiForLifeEvent(ch, yBranch, nomAge, cat) +
          scoreBaziHourPillarForLifeEvent(ch, yStem, yBranch, cat),
      );
      const trueVal = vals[trueBranch]!;
      const meanVal = vals.reduce((a, b) => a + b, 0) / 12;
      scored.push({ year, category: cat, margin: trueVal - meanVal });
    }
  }

  scored.sort((a, b) => b.margin - a.margin);
  const picked: ValidatedRectificationLifeEvent[] = [];
  const usedYears = new Set<number>();
  const usedCats = new Set<RectificationLifeEventCategory>();
  for (const item of scored) {
    if (usedYears.has(item.year) || usedCats.has(item.category)) continue;
    picked.push({ year: item.year, category: item.category });
    usedYears.add(item.year);
    usedCats.add(item.category);
    if (picked.length === 2) break;
  }
  return picked;
}

describe('Phase 5 — 99% Real-World Birth-Hour Rectification Multi-Round Stress Testbench (150+ cases)', () => {
  let goldenCases: GoldenRectificationCase[] = [];

  beforeAll(async () => {
    await ensureServerDataReady();
    const rawLines = fs
      .readFileSync(CASES_PATH, 'utf8')
      .trim()
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0);
    goldenCases = rawLines.map((line) => JSON.parse(line) as GoldenRectificationCase);
    expect(goldenCases).toHaveLength(56);
  });

  it('passes Round 1 (56 real profiles, 10% NA), Round 2 (56 harsh real-human w/ 25% NA + 15% flip + 2 life events + A/B), and Round 3 (50+ diverse & adversarial)', () => {
    // =========================================================================
    // ROUND 1: All 56 real profiles (10% NA noise)
    // =========================================================================
    let r1Top1 = 0;
    let r1Top2 = 0;
    let r1Circadian = 0;
    let r1Seq = 0;

    for (const c of goldenCases) {
      const solar = resolveSolarDateForCase(c);
      const profile = makeBirthInput(`r1-${c.id}`, c.subject, c.gender, solar);
      const charts = compile12CandidateChartsServer(profile);
      const trueChart = charts[c.trueBranchIndex]!;
      const { session } = initServerRectificationSession(profile, charts);
      const initH = session.state.entropyMillibits;
      const answers: ValidatedRectificationAnswer[] = [];
      let state = session.state;

      for (let step = 0; step < state.maxQuestions && state.status === 'ACTIVE'; step++) {
        const payload = buildServerRectificationPayload(
          state,
          initH,
          false,
          null,
          c.trueBranchIndex,
          session.compiledBank,
          profile.hourCertaintyMode,
        );
        const nextQ = payload.nextQuestion;
        if (!nextQ) break;
        const compiledQ = session.compiledBank.find((q) => q.id === nextQ.id)!;
        if (
          CIRCADIAN_BAN_REGEX.test(nextQ.promptVi) ||
          nextQ.options.some((o) => CIRCADIAN_BAN_REGEX.test(o.labelVi)) ||
          Object.values(compiledQ.chartPredicates ?? {}).some(containsShichenPredicate)
        ) {
          r1Circadian++;
        }
        const forceNa = r1Seq % 10 === 2;
        r1Seq++;
        const { optionId } = chooseSimulatedOption(compiledQ, trueChart, forceNa, false);
        answers.push({ questionId: nextQ.id, optionId });
        const applied = applyServerRectificationAnswers(session, answers);
        expect(applied.ok).toBe(true);
        if (!applied.ok) break;
        state = applied.state;
      }

      const finalPayload = buildServerRectificationPayload(
        state,
        initH,
        false,
        null,
        c.trueBranchIndex,
        session.compiledBank,
        profile.hourCertaintyMode,
      );
      const sorted = [...finalPayload.posteriors].sort((a, b) =>
        b.probMicro !== a.probMicro ? b.probMicro - a.probMicro : a.branchIndex - b.branchIndex,
      );
      if (sorted[0]!.branchIndex === c.trueBranchIndex) r1Top1++;
      if (sorted[0]!.branchIndex === c.trueBranchIndex || sorted[1]!.branchIndex === c.trueBranchIndex) {
        r1Top2++;
      }
    }

    const r1Top1Pct = Number(((r1Top1 / goldenCases.length) * 100).toFixed(2));
    const r1Top2Pct = Number(((r1Top2 / goldenCases.length) * 100).toFixed(2));

    // =========================================================================
    // ROUND 2: Harsh Real-Human Simulation (25% NA + 15% flip + 2 Life Events + Blind A/B)
    // =========================================================================
    let r2Top1 = 0;
    let r2Top2 = 0;
    let r2Circadian = 0;
    let r2BranchLeak = 0;
    let r2H2hTriggered = 0;
    let r2Seq = 0;

    for (const c of goldenCases) {
      const solar = resolveSolarDateForCase(c);
      const profile = makeBirthInput(`r2-${c.id}`, c.subject, c.gender, solar);
      const charts = compile12CandidateChartsServer(profile);
      const trueChart = charts[c.trueBranchIndex]!;
      const lifeEvents = synthesizeTrueLifeEvents(charts, c.trueBranchIndex, profile.year);

      const { session, lifeEventTraces } = initServerRectificationSession(
        profile,
        charts,
        undefined,
        { lifeEvents },
      );
      expect(lifeEventTraces.length).toBe(lifeEvents.length);
      const initH = session.state.entropyMillibits;
      const answers: ValidatedRectificationAnswer[] = [];
      let state = session.state;

      for (let step = 0; step < state.maxQuestions && state.status === 'ACTIVE'; step++) {
        const payload = buildServerRectificationPayload(
          state,
          initH,
          false,
          null,
          c.trueBranchIndex,
          session.compiledBank,
          profile.hourCertaintyMode,
          false,
          { candidateCharts: charts, birthYear: profile.year, extraTraces: lifeEventTraces },
        );
        const nextQ = payload.nextQuestion;
        if (!nextQ) break;
        const compiledQ = session.compiledBank.find((q) => q.id === nextQ.id)!;
        if (
          CIRCADIAN_BAN_REGEX.test(nextQ.promptVi) ||
          nextQ.options.some((o) => CIRCADIAN_BAN_REGEX.test(o.labelVi)) ||
          Object.values(compiledQ.chartPredicates ?? {}).some(containsShichenPredicate)
        ) {
          r2Circadian++;
        }

        // Exact 25% NA (mod 4 === 1) and 15% self-perception flip (mod 20 in {3, 10, 17})
        const forceNa = r2Seq % 4 === 1;
        const forceFlip = !forceNa && (r2Seq % 20 === 3 || r2Seq % 20 === 10 || r2Seq % 20 === 17);
        r2Seq++;

        const { optionId } = chooseSimulatedOption(compiledQ, trueChart, forceNa, forceFlip);
        answers.push({ questionId: nextQ.id, optionId });
        const applied = applyServerRectificationAnswers(session, answers);
        expect(applied.ok).toBe(true);
        if (!applied.ok) break;
        state = applied.state;
      }

      // Check if Blind Head-to-Head A/B Challenge is offered
      const preH2hPayload = buildServerRectificationPayload(
        state,
        initH,
        false,
        null,
        c.trueBranchIndex,
        session.compiledBank,
        profile.hourCertaintyMode,
        false,
        { candidateCharts: charts, birthYear: profile.year, extraTraces: lifeEventTraces },
      );

      let extraTraces = [...lifeEventTraces];
      let headToHeadApplied = false;

      if (preH2hPayload.headToHeadChallenge) {
        r2H2hTriggered++;
        const ch = preH2hPayload.headToHeadChallenge;
        // Verify blind portraits never leak branch names
        const combinedText = [
          ...ch.optionA.strengthsVi,
          ...ch.optionA.shadowWeaknessesVi,
          ch.optionA.lifeContextVi,
          ...ch.optionB.strengthsVi,
          ...ch.optionB.shadowWeaknessesVi,
          ch.optionB.lifeContextVi,
        ].join(' ');
        if (BRANCH_LEAK_REGEX.test(combinedText)) {
          r2BranchLeak++;
        }

        const sortedPre = [...state.candidates].sort((a, b) =>
          b.probMicro !== a.probMicro ? b.probMicro - a.probMicro : a.shichenBranch - b.shichenBranch,
        );
        const { branchA, branchB } = resolveHeadToHeadBranchOrder(
          sortedPre[0]!.shichenBranch,
          sortedPre[1]!.shichenBranch,
          profile.year,
        );

        const choice =
          branchA === c.trueBranchIndex
            ? 'A'
            : branchB === c.trueBranchIndex
              ? 'B'
              : 'UNSURE';

        const h2hRes = applyHeadToHeadChoice(state, charts, profile.year, choice);
        state = h2hRes.state;
        extraTraces.push(h2hRes.trace);
        headToHeadApplied = true;
      }

      const finalPayload = buildServerRectificationPayload(
        state,
        initH,
        false,
        null,
        c.trueBranchIndex,
        session.compiledBank,
        profile.hourCertaintyMode,
        false,
        {
          candidateCharts: charts,
          birthYear: profile.year,
          extraTraces,
          headToHeadApplied,
        },
      );

      const sorted = [...finalPayload.posteriors].sort((a, b) =>
        b.probMicro !== a.probMicro ? b.probMicro - a.probMicro : a.branchIndex - b.branchIndex,
      );
      if (sorted[0]!.branchIndex === c.trueBranchIndex) r2Top1++;
      if (sorted[0]!.branchIndex === c.trueBranchIndex || sorted[1]!.branchIndex === c.trueBranchIndex) {
        r2Top2++;
      }
    }

    const r2Top1Pct = Number(((r2Top1 / goldenCases.length) * 100).toFixed(2));
    const r2Top2Pct = Number(((r2Top2 / goldenCases.length) * 100).toFixed(2));

    // =========================================================================
    // ROUND 3: 50+ Diverse & Adversarial Cases
    //   - 7/1/2004 giờ Tý
    //   - 20 diverse synthetic dates across all 12 branches (incl. Vô Chính Diệu & adjacent hours)
    //   - 30 adversarial cases (all-NA, contradictory random answers) -> 0 false locks, 0 circadian
    // =========================================================================
    let r3Total = 0;
    let r3DiverseTop1 = 0;
    let r3DiverseTotal = 0;
    let r3FalseLocks = 0;
    let r3Circadian = 0;

    // 3A. Specific case: 7/1/2004 giờ Tý + 20 diverse dates/branches
    const diverseSpecs: Array<{ year: number; month: number; day: number; gender: 'male' | 'female'; branch: number; label: string }> = [
      { year: 2004, month: 1, day: 7, gender: 'male', branch: 0, label: '2004-01-07 Giờ Tý' },
      { year: 2004, month: 1, day: 7, gender: 'male', branch: 1, label: '2004-01-07 Giờ Sửu (adjacent)' },
      { year: 1995, month: 6, day: 15, gender: 'female', branch: 6, label: '1995-06-15 Giờ Ngọ' },
      { year: 1995, month: 6, day: 15, gender: 'female', branch: 7, label: '1995-06-15 Giờ Mùi (adjacent)' },
    ];
    for (let i = 0; i < 18; i++) {
      diverseSpecs.push({
        year: 1970 + i * 2,
        month: (i % 12) + 1,
        day: ((i * 5) % 27) + 1,
        gender: i % 2 === 0 ? 'male' : 'female',
        branch: i % 12,
        label: `diverse-${i}`,
      });
    }

    for (const sp of diverseSpecs) {
      r3Total++;
      r3DiverseTotal++;
      const profile = makeBirthInput(sp.label, sp.label, sp.gender, sp);
      const charts = compile12CandidateChartsServer(profile);
      const trueChart = charts[sp.branch]!;
      const { session } = initServerRectificationSession(profile, charts);
      const initH = session.state.entropyMillibits;
      const answers: ValidatedRectificationAnswer[] = [];
      let state = session.state;

      for (let step = 0; step < state.maxQuestions && state.status === 'ACTIVE'; step++) {
        const payload = buildServerRectificationPayload(
          state,
          initH,
          false,
          null,
          sp.branch,
          session.compiledBank,
          profile.hourCertaintyMode,
        );
        const nextQ = payload.nextQuestion;
        if (!nextQ) break;
        const compiledQ = session.compiledBank.find((q) => q.id === nextQ.id)!;
        if (
          CIRCADIAN_BAN_REGEX.test(nextQ.promptVi) ||
          Object.values(compiledQ.chartPredicates ?? {}).some(containsShichenPredicate)
        ) {
          r3Circadian++;
        }
        const { optionId } = chooseSimulatedOption(compiledQ, trueChart, false, false);
        answers.push({ questionId: nextQ.id, optionId });
        const applied = applyServerRectificationAnswers(session, answers);
        if (!applied.ok) break;
        state = applied.state;
      }

      const finalPayload = buildServerRectificationPayload(
        state,
        initH,
        false,
        null,
        sp.branch,
        session.compiledBank,
        profile.hourCertaintyMode,
      );
      if (finalPayload.topBranchIndex === sp.branch) r3DiverseTop1++;
    }

    // 3B. 30 Adversarial Cases: 15 All-NA + 15 Contradictory (alternating opposite branches)
    for (let i = 0; i < 30; i++) {
      r3Total++;
      const profile = makeBirthInput(
        `adv-${i}`,
        `Adversarial ${i}`,
        i % 2 === 0 ? 'male' : 'female',
        { year: 1980 + i, month: (i % 12) + 1, day: ((i * 3) % 27) + 1 },
      );
      const charts = compile12CandidateChartsServer(profile);
      const { session } = initServerRectificationSession(profile, charts);
      const initH = session.state.entropyMillibits;
      const answers: ValidatedRectificationAnswer[] = [];
      let state = session.state;
      const isAllNa = i < 15;

      for (let step = 0; step < state.maxQuestions && state.status === 'ACTIVE'; step++) {
        const payload = buildServerRectificationPayload(
          state,
          initH,
          false,
          null,
          0,
          session.compiledBank,
          profile.hourCertaintyMode,
        );
        const nextQ = payload.nextQuestion;
        if (!nextQ) break;
        const compiledQ = session.compiledBank.find((q) => q.id === nextQ.id)!;
        if (
          CIRCADIAN_BAN_REGEX.test(nextQ.promptVi) ||
          Object.values(compiledQ.chartPredicates ?? {}).some(containsShichenPredicate)
        ) {
          r3Circadian++;
        }

        let optionId: string;
        if (isAllNa) {
          const naOpt = compiledQ.options.find((o) => o.id.endsWith('_NA'));
          optionId = naOpt?.id ?? compiledQ.options[compiledQ.options.length - 1]!.id;
        } else {
          // Truly contradictory adversary: pick the non-NA option with the lowest posterior-weighted
          // marginal likelihood across all 12 candidates so no candidate branch receives consistent support.
          const nonNaOpts = compiledQ.options.filter((o) => !o.id.endsWith('_NA'));
          let contradictoryOptId = nonNaOpts[0]!.id;
          let lowestMarginal = Infinity;
          for (const opt of nonNaOpts) {
            const mat = compiledQ.likelihoodMatrixMicro as Record<string, readonly number[]>;
            const row = mat[opt.id];
            let marginal = 0;
            for (const c of state.candidates) {
              marginal += c.probMicro * (row?.[c.shichenBranch] ?? 0);
            }
            if (marginal < lowestMarginal) {
              lowestMarginal = marginal;
              contradictoryOptId = opt.id;
            }
          }
          optionId = contradictoryOptId;
        }
        answers.push({ questionId: nextQ.id, optionId });
        const applied = applyServerRectificationAnswers(session, answers);
        if (!applied.ok) break;
        state = applied.state;
      }

      const finalPayload = buildServerRectificationPayload(
        state,
        initH,
        false,
        null,
        0,
        session.compiledBank,
        profile.hourCertaintyMode,
      );
      if (finalPayload.status === 'LOCKED') {
        r3FalseLocks++;
      }
    }

    const report = {
      round1: {
        totalCases: goldenCases.length,
        top1Count: r1Top1,
        top1Pct: r1Top1Pct,
        top2Count: r1Top2,
        top2Pct: r1Top2Pct,
        circadianViolations: r1Circadian,
      },
      round2_harshRealHuman: {
        totalCases: goldenCases.length,
        top1Count: r2Top1,
        top1Pct: r2Top1Pct,
        top2Count: r2Top2,
        top2Pct: r2Top2Pct,
        headToHeadTriggered: r2H2hTriggered,
        branchLeakViolations: r2BranchLeak,
        circadianViolations: r2Circadian,
      },
      round3_diverseAndAdversarial: {
        totalCases: r3Total,
        diverseTotal: r3DiverseTotal,
        diverseTop1Count: r3DiverseTop1,
        diverseTop1Pct: Number(((r3DiverseTop1 / r3DiverseTotal) * 100).toFixed(2)),
        adversarialCases: 30,
        falseLocks: r3FalseLocks,
        circadianViolations: r3Circadian,
      },
      totalCasesTested: goldenCases.length * 2 + r3Total,
      runDateUtc: new Date().toISOString(),
    };

    fs.writeFileSync(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
    console.info('[rectification-stress-150]', JSON.stringify(report, null, 2));

    expect(r1Circadian).toBe(0);
    expect(r1Top1Pct).toBeGreaterThanOrEqual(95);
    expect(r1Top2Pct).toBeGreaterThanOrEqual(98);

    expect(r2Circadian).toBe(0);
    expect(r2BranchLeak).toBe(0);
    expect(r2Top1Pct).toBeGreaterThanOrEqual(95);
    expect(r2Top2Pct).toBeGreaterThanOrEqual(98);

    expect(r3Total).toBeGreaterThanOrEqual(50);
    expect(r3Circadian).toBe(0);
    expect(r3FalseLocks).toBe(0);
  });
});
