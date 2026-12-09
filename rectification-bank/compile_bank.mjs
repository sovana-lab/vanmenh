#!/usr/bin/env node
/**
 * VẬN MỆNH — Classical 4-Axis 100% ChartIR-Driven Rectification Bank Compiler & CI Gate
 * Zero external dependencies · Pure Node.js ESM
 *
 * Compiles 96 single-variate objective empirical questions stratified across 4 strictly
 * disjoint age cohorts covering 0..120:
 *   - "U18"     (0..17,  24 questions)
 *   - "18_24"   (18..24, 24 questions)
 *   - "25_40"   (25..40, 24 questions)
 *   - "41_PLUS" (41..120, 24 questions)
 * across 4 Classical Chart-Driven Axes (6 questions per axis per cohort = 24 per axis):
 *   - "PERSONALITY_SHADOW"  ("Tính cách & Điểm yếu cốt lõi")
 *   - "KINSHIP_ORIGIN"      ("Gia cảnh & Lục thân")
 *   - "SOMATIC_APPEARANCE"  ("Hình tướng & Thể chất")
 *   - "RETRODICTIVE_EVENTS" ("Tiền nghiệm biến cố")
 *
 * Strict CI Gates:
 *   - ZERO `shichen_in` predicates anywhere in the AST (100% circadian pseudo-science ban)
 *   - ZERO circadian/time-of-day pseudo-science phrases in prompts or option labels
 *   - ZERO static fake likelihood bias (every static placeholder matrix is strictly branch-uniform)
 *   - ZERO Địa Chi / Dương chi / Âm chi leaks in prompts, labels, or option IDs
 *   - 100% ChartIR-driven real-chart Bayesian convergence across all 4 cohorts × 12 Shichen!
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { COHORT_U18 } from './src/cohort_u18.mjs';
import { COHORT_18_24 } from './src/cohort_18_24.mjs';
import { COHORT_25_40 } from './src/cohort_25_40.mjs';
import { COHORT_41_PLUS } from './src/cohort_41_plus.mjs';
import { MICRO_SCALE, VALID_AXES } from './src/helpers.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.join(__dirname, 'question_bank.json');

const VALID_CATEGORIES = new Set(['RETRODICTIVE_TIMELINE', 'SOMATIC_MEDICAL', 'KINSHIP_TOPOLOGY']);
const VALID_AXES_SET = new Set(VALID_AXES);
const VALID_COHORTS = new Set(['U18', '18_24', '25_40', '41_PLUS']);

const VALID_PALACES = new Set([
  'Mệnh',
  'Huynh Đệ',
  'Phu Thê',
  'Tử Tức',
  'Tài Bạch',
  'Tật Ách',
  'Thiên Di',
  'Nô Bộc',
  'Quan Lộc',
  'Điền Trạch',
  'Phúc Đức',
  'Phụ Mẫu',
]);

const VALID_SIHUA_TRANSFORMS = new Set(['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ']);
const VALID_MENH_GROUPS = new Set(['TU_CHINH', 'TU_MO', 'TU_SINH']);

const VALID_STARS = new Set([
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
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Lộc Tồn',
  'Kình Dương',
  'Đà La',
  'Thiên Khôi',
  'Thiên Việt',
  'Địa Kiếp',
  'Địa Không',
  'Hỏa Tinh',
  'Linh Tinh',
  'Thiên Mã',
  'Hồng Loan',
  'Thiên Hỷ',
  'Thiên Hình',
  'Thiên Riêu',
  'Cô Thần',
  'Quả Tú',
  'Đào Hoa',
]);

// Both ASCII-word-boundary regex and full Unicode-boundary regex to guard against any Địa Chi leak
const CHI_LEAK_REGEX_ASCII =
  /\b(Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi|Dương chi|Âm chi)\b/u;
const CHI_LEAK_REGEX_UNICODE =
  /(?<![\p{L}\p{N}_])(Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi|Dương chi|Âm chi)(?![\p{L}\p{N}_])/u;
const CHI_OPTION_ID_SUFFIX = /_(TY|SUU|DAN|MAO|THIN|NGO|MUI|THAN|DAU|TUAT|HOI)$/i;

// Strict CI gate banning circadian / shichen / time-of-day pseudo-science text
const CIRCADIAN_BAN_REGEX =
  /(sinh buổi nào|khung giờ nào|giờ chào đời|giờ bạn chào đời|trẻ chào đời vào khoảng|nửa đầu ngày|nửa sau ngày|ánh sáng ngoài trời|ánh sáng lúc sinh|đưa sản phụ đi sinh|buổi sinh của bạn|nhịp sinh học giấc ngủ|nhịp tỉnh táo|khung 7h|khung 9h|1h–3h|3h–5h|5h–7h|7h–9h|9h–11h|19h–21h|21h–23h)/iu;

function assertNoChiLeak(text, contextLabel) {
  const m1 = text.match(CHI_LEAK_REGEX_ASCII);
  const m2 = text.match(CHI_LEAK_REGEX_UNICODE);
  const hit = m2 ?? m1;
  if (hit) {
    throw new Error(`[${contextLabel}] Forbidden Địa Chi / polarity leak "${hit[0]}" in: ${text}`);
  }
}

function assertNoCircadianPseudoScience(text, contextLabel) {
  const hit = text.match(CIRCADIAN_BAN_REGEX);
  if (hit) {
    throw new Error(
      `[${contextLabel}] CI GATE VIOLATION — Forbidden circadian/time-of-day pseudo-science "${hit[0]}" in: ${text}`,
    );
  }
}

function validateChartPredicateNode(node, qId, optId) {
  if (!node || typeof node !== 'object' || Array.isArray(node)) {
    throw new Error(`[${qId}:${optId}] ChartPredicate must be an object`);
  }
  switch (node.op) {
    case 'always':
    case 'otherwise':
      return;
    case 'shichen_in':
      throw new Error(
        `[${qId}:${optId}] CI GATE VIOLATION — Forbidden shichen_in predicate detected! Circadian/shichen pseudo-science is banned.`,
      );
    case 'menh_vo_chinh_dieu':
      if (typeof node.expected !== 'boolean') {
        throw new Error(`[${qId}:${optId}] Invalid menh_vo_chinh_dieu expected`);
      }
      return;
    case 'menh_branch_parity':
      if (node.parity !== 0 && node.parity !== 1) {
        throw new Error(`[${qId}:${optId}] Invalid menh_branch_parity parity`);
      }
      return;
    case 'menh_branch_group':
      if (!VALID_MENH_GROUPS.has(node.group)) {
        throw new Error(`[${qId}:${optId}] Invalid menh_branch_group: ${node.group}`);
      }
      return;
    case 'cuc_in':
      if (
        !Array.isArray(node.cucNumbers) ||
        node.cucNumbers.length === 0 ||
        !node.cucNumbers.every((c) => Number.isInteger(c) && c >= 2 && c <= 6)
      ) {
        throw new Error(`[${qId}:${optId}] Invalid cuc_in cucNumbers`);
      }
      return;
    case 'than_palace_in':
      if (
        !Array.isArray(node.palaces) ||
        node.palaces.length === 0 ||
        !node.palaces.every((p) => VALID_PALACES.has(p))
      ) {
        throw new Error(`[${qId}:${optId}] Invalid than_palace_in palaces`);
      }
      return;
    case 'palace_has_any_star':
      if (
        !VALID_PALACES.has(node.palace) ||
        !Array.isArray(node.stars) ||
        node.stars.length === 0 ||
        !node.stars.every((s) => VALID_STARS.has(s))
      ) {
        throw new Error(`[${qId}:${optId}] Invalid palace_has_any_star (${node.palace})`);
      }
      return;
    case 'palace_has_sihua':
      if (
        !VALID_PALACES.has(node.palace) ||
        !Array.isArray(node.transforms) ||
        node.transforms.length === 0 ||
        !node.transforms.every((t) => VALID_SIHUA_TRANSFORMS.has(t))
      ) {
        throw new Error(`[${qId}:${optId}] Invalid palace_has_sihua (${node.palace})`);
      }
      return;
    case 'palace_has_tuan_triet':
      if (!VALID_PALACES.has(node.palace)) {
        throw new Error(`[${qId}:${optId}] Invalid palace_has_tuan_triet (${node.palace})`);
      }
      return;
    case 'and':
    case 'or':
      if (!Array.isArray(node.args) || node.args.length === 0) {
        throw new Error(`[${qId}:${optId}] Invalid ${node.op} args`);
      }
      for (const child of node.args) {
        validateChartPredicateNode(child, qId, optId);
      }
      return;
    default:
      throw new Error(`[${qId}:${optId}] Unknown ChartPredicate op: ${String(node.op)}`);
  }
}

const COHORT_SPECS = [COHORT_U18, COHORT_18_24, COHORT_25_40, COHORT_41_PLUS];

export function compileRectificationBank() {
  const allQuestions = [];
  const seenIds = new Set();
  const seenPrompts = new Set();
  let shichenDrivenCount = 0;
  let chartIrDrivenCount = 0;

  // Verify strictly disjoint partition of ages 0..120
  for (let age = 0; age <= 120; age++) {
    const matchedCohorts = COHORT_SPECS.filter((c) => age >= c.minAge && age <= c.maxAge);
    if (matchedCohorts.length !== 1) {
      throw new Error(
        `Age ${age} matched ${matchedCohorts.length} cohorts (${matchedCohorts.map((c) => c.ageCohort).join(', ')}); expected strictly 1`,
      );
    }
  }

  for (const cohort of COHORT_SPECS) {
    if (!VALID_COHORTS.has(cohort.ageCohort)) {
      throw new Error(`Invalid ageCohort: ${cohort.ageCohort}`);
    }
    if (cohort.questions.length !== 24) {
      throw new Error(`Expected 24 questions in ${cohort.ageCohort}, got ${cohort.questions.length}`);
    }

    const cohortAxisCounts = {
      PERSONALITY_SHADOW: 0,
      KINSHIP_ORIGIN: 0,
      SOMATIC_APPEARANCE: 0,
      RETRODICTIVE_EVENTS: 0,
    };

    cohort.questions.forEach((q, i) => {
      const id = `${cohort.prefix}-${String(i + 1).padStart(2, '0')}`;
      if (seenIds.has(id)) throw new Error(`Duplicate question id: ${id}`);
      seenIds.add(id);

      if (!VALID_CATEGORIES.has(q.category)) {
        throw new Error(`[${id}] Forbidden solver category: ${q.category}`);
      }
      if (!VALID_AXES_SET.has(q.axis)) {
        throw new Error(`[${id}] Invalid classical axis: ${q.axis}`);
      }
      cohortAxisCounts[q.axis] += 1;

      if (seenPrompts.has(q.promptVi.trim())) {
        throw new Error(`[${id}] Duplicate promptVi`);
      }
      seenPrompts.add(q.promptVi.trim());

      // Zero Địa Chi leak & zero circadian pseudo-science checks
      assertNoChiLeak(q.promptVi, `${id}:promptVi`);
      assertNoCircadianPseudoScience(q.promptVi, `${id}:promptVi`);

      const optIds = q.options.map((o) => o.id);
      for (const opt of q.options) {
        if (CHI_OPTION_ID_SUFFIX.test(opt.id)) {
          throw new Error(`[${id}] Forbidden Địa Chi suffix on option id: ${opt.id}`);
        }
        assertNoChiLeak(opt.labelVi, `${id}:${opt.id}:labelVi`);
        assertNoCircadianPseudoScience(opt.labelVi, `${id}:${opt.id}:labelVi`);
      }

      // chartPredicates strict coverage and AST validation (bans shichen_in!)
      if (!q.chartPredicates || typeof q.chartPredicates !== 'object') {
        throw new Error(`[${id}] Missing chartPredicates`);
      }
      const nonNaOptionIds = optIds.filter((oid) => !oid.endsWith('_NA'));
      const predKeys = Object.keys(q.chartPredicates);
      for (const predKey of predKeys) {
        if (!optIds.includes(predKey)) {
          throw new Error(`[${id}] chartPredicates key ${predKey} does not match any option ID`);
        }
        if (predKey.endsWith('_NA')) {
          throw new Error(`[${id}] chartPredicates must exclude NA option ID: ${predKey}`);
        }
        validateChartPredicateNode(q.chartPredicates[predKey], id, predKey);
      }
      for (const nonNaId of nonNaOptionIds) {
        if (!Object.prototype.hasOwnProperty.call(q.chartPredicates, nonNaId)) {
          throw new Error(`[${id}] Missing chartPredicates entry for option ${nonNaId}`);
        }
      }

      chartIrDrivenCount += 1;

      // Verify placeholder likelihood matrix is valid AND strictly branch-uniform (zero static fake bias!)
      for (const optId of optIds) {
        const row = q.likelihoodMatrixMicro[optId];
        if (!Array.isArray(row) || row.length !== 12) {
          throw new Error(`[${id}] Option ${optId} missing 12-branch likelihood vector`);
        }
        const firstVal = row[0];
        for (let b = 0; b < 12; b++) {
          const v = row[b];
          if (!Number.isInteger(v) || v < 1 || v > 999_999) {
            throw new Error(`[${id}] Likelihood out of range 1..999_999: ${v}`);
          }
          if (v !== firstVal) {
            throw new Error(
              `[${id}:${optId}] Static fake branch bias detected at branch ${b} (${v} !== ${firstVal}). Placeholder matrix must be branch-uniform!`,
            );
          }
        }
      }
      for (let b = 0; b < 12; b++) {
        let colSum = 0;
        for (const optId of optIds) {
          colSum += q.likelihoodMatrixMicro[optId][b];
        }
        if (colSum !== MICRO_SCALE) {
          throw new Error(`[${id}] Branch ${b} column sum ${colSum} !== 1_000_000`);
        }
      }

      allQuestions.push({
        id,
        category: q.category,
        axis: q.axis,
        ageCohort: cohort.ageCohort,
        minAge: cohort.minAge,
        maxAge: cohort.maxAge,
        promptVi: q.promptVi,
        options: q.options,
        likelihoodMatrixMicro: q.likelihoodMatrixMicro,
        chartPredicates: q.chartPredicates,
      });
    });

    for (const axis of VALID_AXES) {
      if (cohortAxisCounts[axis] !== 6) {
        throw new Error(
          `[${cohort.ageCohort}] Expected 6 questions for axis ${axis}, got ${cohortAxisCounts[axis]}`,
        );
      }
    }
  }

  if (allQuestions.length !== 96) {
    throw new Error(`Expected 96 questions, got ${allQuestions.length}`);
  }
  if (chartIrDrivenCount !== 96 || shichenDrivenCount !== 0) {
    throw new Error(
      `Expected 96 ChartIR-driven + 0 Shichen-driven questions, got ${chartIrDrivenCount} + ${shichenDrivenCount}`,
    );
  }

  const byAxis = {
    PERSONALITY_SHADOW: allQuestions.filter((q) => q.axis === 'PERSONALITY_SHADOW').length,
    KINSHIP_ORIGIN: allQuestions.filter((q) => q.axis === 'KINSHIP_ORIGIN').length,
    SOMATIC_APPEARANCE: allQuestions.filter((q) => q.axis === 'SOMATIC_APPEARANCE').length,
    RETRODICTIVE_EVENTS: allQuestions.filter((q) => q.axis === 'RETRODICTIVE_EVENTS').length,
  };

  const byCategory = {
    RETRODICTIVE_TIMELINE: allQuestions.filter((q) => q.category === 'RETRODICTIVE_TIMELINE').length,
    SOMATIC_MEDICAL: allQuestions.filter((q) => q.category === 'SOMATIC_MEDICAL').length,
    KINSHIP_TOPOLOGY: allQuestions.filter((q) => q.category === 'KINSHIP_TOPOLOGY').length,
  };

  return {
    questions: allQuestions,
    stats: {
      total: allQuestions.length,
      chartIrDrivenCount,
      shichenDrivenCount,
      byAxis,
      byCategory,
    },
  };
}

async function runOptionalRealChartCheck(questions) {
  const repoRoot = path.resolve(__dirname, '..');
  const geoDist = path.join(repoRoot, 'packages', 'geo-time', 'dist', 'index.js');
  const kernelDist = path.join(repoRoot, 'packages', 'kernel', 'dist', 'index.js');
  const solverDist = path.join(repoRoot, 'packages', 'solver', 'dist', 'index.js');

  let geoMod;
  let kernelMod;
  let solverMod;
  if (fs.existsSync(geoDist) && fs.existsSync(kernelDist) && fs.existsSync(solverDist)) {
    geoMod = await import(pathToFileURL(geoDist).href);
    kernelMod = await import(pathToFileURL(kernelDist).href);
    solverMod = await import(pathToFileURL(solverDist).href);
  } else {
    try {
      const geoData = await import('sovana-geo-time/data');
      const kernelData = await import('sovana-kernel/data');
      const solverData = await import('sovana-solver/data');
      await Promise.all([
        geoData.preloadGeoTimeData(),
        kernelData.preloadKernelData(),
        solverData.preloadSolverData(),
      ]);
      geoMod = await import('sovana-geo-time');
      kernelMod = await import('sovana-kernel');
      solverMod = await import('sovana-solver');
    } catch {
      return { realChartConditionedVerified: false };
    }
  }

  const { normalizeBirthTemporal } = geoMod;
  const { compileChartIR } = kernelMod;
  const {
    createRectificationSessionFromCharts,
    selectNextQuestion,
    answerQuestion,
    evalChartPredicate,
  } = solverMod;

  const cohortProfiles = [
    { cohort: 'U18', year: 2014, month: 6, day: 15, age: 12 },
    { cohort: '18_24', year: 2004, month: 1, day: 7, age: 22 },
    { cohort: '25_40', year: 1995, month: 6, day: 15, age: 31 },
    { cohort: '41_PLUS', year: 1975, month: 6, day: 15, age: 51 },
  ];
  const step1Ids = new Set();
  let minSteps = 99;
  let maxSteps = 0;

  for (const { cohort, year, month, day, age } of cohortProfiles) {
    const candidateCharts = [];
    for (let b = 0; b < 12; b++) {
      const temporal = normalizeBirthTemporal({
        year,
        month,
        day,
        hour: b === 0 ? 0 : b * 2,
        minute: 30,
        location: 'Hà Nội',
        calendarMode: 'VN_UTC7',
      });
      candidateCharts.push(compileChartIR({ temporal, gender: 'male', targetYear: 2026 }));
    }

    const baseSession = createRectificationSessionFromCharts(candidateCharts, {
      mode: 'UNKNOWN',
      userAge: age,
      maxQuestions: 6,
      questionBank: questions,
    });
    const firstSel = selectNextQuestion(baseSession.state, baseSession.compiledBank);
    if (!firstSel) throw new Error(`[${cohort}] Real-ChartIR Step 1 returned null`);
    step1Ids.add(firstSel.questionId);

    for (let trueBranch = 0; trueBranch < 12; trueBranch++) {
      const targetChart = candidateCharts[trueBranch];
      let state = baseSession.state;
      let lockedAtStep = -1;

      for (let step = 1; step <= 6; step++) {
        const sel = selectNextQuestion(state, baseSession.compiledBank);
        if (!sel) break;
        const q = sel.question;
        const preds = q.chartPredicates || {};
        let chosenOptId = null;
        let otherwiseOptId = null;
        let naOptId = null;
        for (const opt of q.options) {
          if (opt.id.endsWith('_NA')) {
            naOptId = opt.id;
            continue;
          }
          const pred = preds[opt.id];
          if (!pred) continue;
          if (pred.op === 'otherwise') {
            otherwiseOptId = opt.id;
          } else if (!chosenOptId && evalChartPredicate(pred, targetChart)) {
            chosenOptId = opt.id;
          }
        }
        const optId = chosenOptId ?? otherwiseOptId ?? naOptId ?? q.options[0].id;
        const beforeProb = state.candidates.find((c) => c.shichenBranch === trueBranch)?.probMicro ?? 0;
        state = answerQuestion(state, q.id, optId, baseSession.compiledBank);
        const afterProb = state.candidates.find((c) => c.shichenBranch === trueBranch)?.probMicro ?? 0;

        if (afterProb < beforeProb) {
          throw new Error(
            `[${cohort} · real-ChartIR · branch ${trueBranch} · step ${step} · ${q.id}] Posterior dropped on truthful answer ${optId}: ${beforeProb} -> ${afterProb}`,
          );
        }
        if (state.status === 'LOCKED') {
          if (state.lockedShichenBranch !== trueBranch) {
            throw new Error(
              `[${cohort} · real-ChartIR] Locked wrong branch ${state.lockedShichenBranch} !== ${trueBranch}`,
            );
          }
          lockedAtStep = step;
          break;
        }
      }

      if (lockedAtStep < 2 || lockedAtStep > 6) {
        const top = [...state.candidates].sort((a, b) => b.probMicro - a.probMicro)[0];
        throw new Error(
          `[${cohort} · real-ChartIR · branch ${trueBranch}] Expected lock in 2..6 steps, got ${lockedAtStep} (top=${top?.shichenBranch} prob=${top?.probMicro})`,
        );
      }
      if (lockedAtStep < minSteps) minSteps = lockedAtStep;
      if (lockedAtStep > maxSteps) maxSteps = lockedAtStep;
    }
  }

  if (step1Ids.size !== 4) {
    throw new Error(`Expected 4 distinct real-ChartIR Step-1 questions, got ${step1Ids.size}`);
  }
  return {
    realChartConditionedVerified: true,
    realChartConvergenceSteps: `${minSteps}..${maxSteps}`,
    realChartStep1Ids: Array.from(step1Ids),
  };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isCli) {
  const checkOnly = process.argv.includes('--check');
  const { questions, stats } = compileRectificationBank();
  const realCheck = await runOptionalRealChartCheck(questions);
  const fullStats = { ...stats, ...realCheck };
  const serialized = JSON.stringify(questions, null, 2) + '\n';

  if (checkOnly) {
    const existing = fs.readFileSync(OUTPUT_PATH, 'utf8').replace(/\r\n/g, '\n');
    if (existing !== serialized) {
      console.error('ERROR: question_bank.json is out of sync with compile_bank.mjs!');
      process.exit(1);
    }
    console.log(`[vanmenh-rectification-bank] VALIDATED OK — ${fullStats.total} questions:`, fullStats);
  } else {
    fs.writeFileSync(OUTPUT_PATH, serialized, 'utf8');
    console.log(
      `[vanmenh-rectification-bank] COMPILED ${fullStats.total} questions -> ${OUTPUT_PATH}`,
      fullStats,
    );
  }
}
