#!/usr/bin/env node
/**
 * VẬN MỆNH — Calibrated Anti-Barnum Rectification Bank Compiler & Entropy Simulator
 * Zero external dependencies · Pure Node.js ESM
 *
 * Compiles 96 single-variate objective empirical questions stratified across 4 strictly
 * disjoint age cohorts covering 0..120 aligned to <25, 25–40, >40:
 *   - "U18"     (0..17,  24 questions)
 *   - "18_24"   (18..24, 24 questions)
 *   - "25_40"   (25..40, 24 questions)
 *   - "41_PLUS" (41..120, 24 questions)
 * and 3 Anti-Barnum anchor categories ("RETRODICTIVE_TIMELINE", "SOMATIC_MEDICAL",
 * "KINSHIP_TOPOLOGY"), with:
 *   - 0 Địa Chi / Dương chi / Âm chi leaks in prompts, labels, or option IDs
 *   - 56 ChartIR-driven + 40 circadian/perinatal/shichen-driven `chartPredicates`
 *   - Topological circular-contiguity + clock-hour + Vietnamese time-of-day semantic guard
 *   - Non-self-certifying predicate-conditioned & real-ChartIR Bayesian convergence across all 4 cohorts × 12 Shichen!
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { COHORT_U18 } from './src/cohort_u18.mjs';
import { COHORT_18_24 } from './src/cohort_18_24.mjs';
import { COHORT_25_40 } from './src/cohort_25_40.mjs';
import { COHORT_41_PLUS } from './src/cohort_41_plus.mjs';
import { MICRO_SCALE } from './src/helpers.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT_PATH = path.join(__dirname, 'question_bank.json');

const MICRO_SCALE_BIG = 1_000_000n;
const VALID_CATEGORIES = new Set(['RETRODICTIVE_TIMELINE', 'SOMATIC_MEDICAL', 'KINSHIP_TOPOLOGY']);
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

function assertNoChiLeak(text, contextLabel) {
  const m1 = text.match(CHI_LEAK_REGEX_ASCII);
  const m2 = text.match(CHI_LEAK_REGEX_UNICODE);
  const hit = m2 ?? m1;
  if (hit) {
    throw new Error(`[${contextLabel}] Forbidden Địa Chi / polarity leak "${hit[0]}" in: ${text}`);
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
      if (
        !Array.isArray(node.branches) ||
        node.branches.length === 0 ||
        !node.branches.every((b) => Number.isInteger(b) && b >= 0 && b <= 11)
      ) {
        throw new Error(`[${qId}:${optId}] Invalid shichen_in branches`);
      }
      return;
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

function isPureShichenQuestion(chartPredicates) {
  const preds = Object.values(chartPredicates);
  const containsShichen = (node) => {
    if (node.op === 'shichen_in') return true;
    if (node.op === 'and' || node.op === 'or') return node.args.some(containsShichen);
    return false;
  };
  return preds.some(containsShichen);
}

function isCircularlyContiguous(branches) {
  const uniq = Array.from(new Set(branches));
  if (uniq.length !== branches.length || uniq.length === 0) return false;
  if (uniq.length === 12) return true;
  const set = new Set(uniq);
  let starts = 0;
  for (const b of uniq) {
    if (!set.has((b + 11) % 12)) starts += 1;
  }
  return starts === 1;
}

function hourToBranch(hourFloat) {
  const norm = ((hourFloat % 24) + 24) % 24;
  return Math.floor(((norm + 1) % 24) / 2);
}

const CLOCK_RANGE_RE =
  /(\d{1,2})h(?::?(\d{2}))?(?:\s*(?:sáng|trưa|chiều|tối|đêm|khuya))?\s*(?:[–-]|đến|tới)\s*(?:trước\s+|sau\s+|khoảng\s+|tầm\s+)?(\d{1,2})h(?::?(\d{2}))?/gi;
const CLOCK_SINGLE_RE = /(trước|sau)?\s*(\d{1,2})h(?::?(\d{2}))?/gi;

const COARSE_ANCHOR_RULES = [
  { name: 'giữa trưa/nắng trưa', re: /(?<!sau\s+)(?<!qua\s+)(giữa trưa|nắng trưa)/i, allowed: [6] },
  {
    name: 'cơm trưa/bữa trưa',
    re: /(?<!sau\s+)(?<!trước\s+)(?<!trước\s+bữa\s+)(cơm trưa|bữa trưa)/i,
    allowed: [5, 6],
  },
  { name: 'nửa đêm/đêm khuya', re: /nửa đêm|đêm khuya/i, allowed: [11, 0, 1] },
  { name: 'đầu giờ chiều', re: /đầu giờ chiều/i, allowed: [6, 7] },
  { name: 'cuối chiều/xế chiều', re: /cuối chiều|xế chiều/i, allowed: [8, 9] },
  { name: 'chiều tối/chập tối', re: /chiều tối|chập tối/i, allowed: [9, 10] },
];

function validateShichenSemanticCoherence(q, id) {
  const shichenEntries = [];
  let otherwiseCount = 0;

  for (const opt of q.options) {
    if (opt.id.endsWith('_NA')) continue;
    const pred = q.chartPredicates[opt.id];
    if (!pred) {
      throw new Error(`[${id}:${opt.id}] Missing predicate in shichen_in question`);
    }
    if (pred.op === 'otherwise') {
      otherwiseCount += 1;
      continue;
    }
    if (pred.op !== 'shichen_in') {
      throw new Error(
        `[${id}:${opt.id}] Pure shichen question must only use shichen_in or otherwise, got ${pred.op}`
      );
    }
    if (!isCircularlyContiguous(pred.branches)) {
      throw new Error(
        `[${id}:${opt.id}] Non-contiguous shichen_in branches [${pred.branches.join(',')}] forbidden on Z_12`
      );
    }
    shichenEntries.push({ opt, branches: pred.branches });
  }

  // Topology check: either exhaustive pairwise-disjoint contiguous partition OR exact opposite meridian axis
  if (otherwiseCount === 0) {
    const covered = new Set();
    for (const { opt, branches } of shichenEntries) {
      for (const b of branches) {
        if (covered.has(b)) {
          throw new Error(`[${id}:${opt.id}] Overlapping branch ${b} across shichen_in options`);
        }
        covered.add(b);
      }
    }
    if (covered.size !== 12) {
      throw new Error(`[${id}] Exhaustive shichen_in partition covered ${covered.size}/12 branches`);
    }
  } else if (
    otherwiseCount === 1 &&
    shichenEntries.length === 2 &&
    shichenEntries[0].branches.length === 1 &&
    shichenEntries[1].branches.length === 1 &&
    (shichenEntries[0].branches[0] + 6) % 12 === shichenEntries[1].branches[0]
  ) {
    // Valid exact opposite-meridian axis [b] vs [(b+6)%12] + otherwise
  } else {
    throw new Error(
      `[${id}] Invalid shichen_in topology (options=${shichenEntries.length}, otherwise=${otherwiseCount})`
    );
  }

  // Clock-hour & Vietnamese time-of-day anchor semantic verification
  for (const { opt, branches } of shichenEntries) {
    const branchSet = new Set(branches);
    const label = opt.labelVi;
    const matchedSpans = [];

    for (const m of label.matchAll(CLOCK_RANGE_RE)) {
      const startH = Number(m[1]);
      const startM = m[2] ? Number(m[2]) : 0;
      const endH = Number(m[3]);
      const endM = m[4] ? Number(m[4]) : 0;
      const idx = m.index ?? 0;
      matchedSpans.push([idx, idx + m[0].length]);

      const start = startH + startM / 60;
      let end = endH + endM / 60;
      if (end <= start) end += 24;

      const stepStart = Math.min(start + 0.5, (start + end) / 2);
      for (let t = stepStart; t < end; t += 0.5) {
        const b = hourToBranch(t);
        if (!branchSet.has(b)) {
          throw new Error(
            `[${id}:${opt.id}] Explicit range "${m[0]}" covers hour ${t % 24}h (branch ${b}) outside shichen_in [${branches.join(',')}]`
          );
        }
      }
    }

    for (const m of label.matchAll(CLOCK_SINGLE_RE)) {
      const idx = m.index ?? 0;
      const insideRange = matchedSpans.some(([s, e]) => idx >= s && idx < e);
      if (insideRange) continue;
      const qual = (m[1] || '').toLowerCase();
      const h = Number(m[2]) + (m[3] ? Number(m[3]) / 60 : 0);
      const probe = qual === 'trước' ? h - 0.5 : qual === 'sau' ? h + 0.5 : h;
      const b = hourToBranch(probe);
      if (!branchSet.has(b)) {
        throw new Error(
          `[${id}:${opt.id}] Explicit clock hour "${m[0].trim()}" maps to branch ${b} outside shichen_in [${branches.join(',')}]`
        );
      }
    }

    for (const anchor of COARSE_ANCHOR_RULES) {
      if (anchor.re.test(label) && !anchor.allowed.some((b) => branchSet.has(b))) {
        throw new Error(
          `[${id}:${opt.id}] Vietnamese time anchor (${anchor.name}) conflicts with shichen_in [${branches.join(',')}] in "${label}"`
        );
      }
    }
  }
}

function distributeIntTotal(total, indices, out) {
  const n = indices.length;
  if (n === 0) return;
  const base = Math.floor(total / n);
  const rem = total % n;
  for (let i = 0; i < n; i++) {
    out[indices[i]] = base + (i < rem ? 1 : 0);
  }
}

function buildPredicateConditionedShichenQuestion(q) {
  const preds = q.chartPredicates;
  const optCount = q.options.length;
  const cols = Array.from({ length: optCount }, () => new Array(12).fill(0));
  const naIndices = [];
  const subIndices = [];
  const otherwiseIndices = [];

  for (let o = 0; o < optCount; o++) {
    const optId = q.options[o].id;
    const pred = preds[optId];
    if (!pred && (optId === 'OPT_NA' || optId.endsWith('_NA'))) {
      naIndices.push(o);
    } else {
      subIndices.push(o);
      if (pred && pred.op === 'otherwise') otherwiseIndices.push(o);
    }
  }

  for (let b = 0; b < 12; b++) {
    const naProbTotal = naIndices.length > 0 ? 80_000 : 0;
    const subBudget = MICRO_SCALE - naProbTotal;
    const col = new Array(optCount).fill(0);
    distributeIntTotal(naProbTotal, naIndices, col);

    const hitIndices = [];
    const missIndices = [];
    for (const o of subIndices) {
      const pred = preds[q.options[o].id];
      if (pred && pred.op === 'shichen_in' && pred.branches.includes(b)) {
        hitIndices.push(o);
      } else {
        missIndices.push(o);
      }
    }

    if (hitIndices.length > 0 && missIndices.length > 0) {
      const hitBudget = naIndices.length > 0 ? 760_000 : 820_000;
      const missBudget = subBudget - hitBudget;
      distributeIntTotal(hitBudget, hitIndices, col);
      distributeIntTotal(missBudget, missIndices, col);
    } else if (
      hitIndices.length === 0 &&
      otherwiseIndices.length > 0 &&
      otherwiseIndices.length < subIndices.length
    ) {
      const nonOther = subIndices.filter((o) => !otherwiseIndices.includes(o));
      const otherBudget = naIndices.length > 0 ? 720_000 : 780_000;
      const remBudget = subBudget - otherBudget;
      distributeIntTotal(otherBudget, otherwiseIndices, col);
      distributeIntTotal(remBudget, nonOther, col);
    } else {
      distributeIntTotal(subBudget, subIndices, col);
    }

    for (let o = 0; o < optCount; o++) {
      cols[o][b] = col[o];
    }
  }

  const matrixRecord = {};
  for (let o = 0; o < optCount; o++) {
    matrixRecord[q.options[o].id] = cols[o];
  }
  return { ...q, likelihoodMatrixMicro: matrixRecord };
}

function chooseTruthfulShichenOption(q, trueBranch) {
  const preds = q.chartPredicates;
  let otherwiseOptId = null;
  for (const opt of q.options) {
    if (opt.id.endsWith('_NA')) continue;
    const pred = preds[opt.id];
    if (!pred) continue;
    if (pred.op === 'shichen_in' && pred.branches.includes(trueBranch)) {
      return opt.id;
    }
    if (pred.op === 'otherwise') {
      otherwiseOptId = opt.id;
    }
  }
  if (otherwiseOptId) return otherwiseOptId;
  throw new Error(`[${q.id}] No truthful shichen_in/otherwise option matched branch ${trueBranch}`);
}

const COHORT_SPECS = [COHORT_U18, COHORT_18_24, COHORT_25_40, COHORT_41_PLUS];

function normalizeMicroProbs(weights) {
  const n = weights.length;
  const bigWeights = weights.map((w) => (typeof w === 'bigint' ? w : BigInt(w)));
  let total = 0n;
  for (const w of bigWeights) total += w;
  const effectiveWeights = total === 0n ? new Array(n).fill(1n) : bigWeights;
  const effectiveSum = total === 0n ? BigInt(n) : total;

  const quotients = new Array(n);
  const remainders = [];
  let qSum = 0;

  for (let i = 0; i < n; i++) {
    const scaled = effectiveWeights[i] * MICRO_SCALE_BIG;
    quotients[i] = Number(scaled / effectiveSum);
    qSum += quotients[i];
    remainders.push({ idx: i, rem: scaled % effectiveSum });
  }
  const deficit = MICRO_SCALE - qSum;
  remainders.sort((a, b) => (a.rem > b.rem ? -1 : a.rem < b.rem ? 1 : a.idx - b.idx));
  for (let k = 0; k < deficit; k++) {
    quotients[remainders[k].idx] += 1;
  }
  return quotients;
}

function entropyBits(probsMicro) {
  let h = 0;
  for (const p of probsMicro) {
    if (p > 0) {
      const r = p / MICRO_SCALE;
      h -= r * Math.log2(r);
    }
  }
  return h;
}

function selectMaxInfoGainQuestion(probsMicro, availableQuestions, askedIds) {
  const hCurrent = entropyBits(probsMicro);
  let bestQ = null;
  let bestGain = -1;

  for (const q of availableQuestions) {
    if (askedIds.has(q.id)) continue;
    let expectedPosteriorH = 0;

    for (const opt of q.options) {
      const row = q.likelihoodMatrixMicro[opt.id];
      let pAnswer = 0;
      const unnorm = new Array(12);
      for (let b = 0; b < 12; b++) {
        const joint = (probsMicro[b] / MICRO_SCALE) * (row[b] / MICRO_SCALE);
        pAnswer += joint;
        unnorm[b] = BigInt(probsMicro[b]) * BigInt(row[b]);
      }
      if (pAnswer > 0) {
        const post = normalizeMicroProbs(unnorm);
        expectedPosteriorH += pAnswer * entropyBits(post);
      }
    }

    const gain = hCurrent - expectedPosteriorH;
    if (gain > bestGain) {
      bestGain = gain;
      bestQ = q;
    }
  }
  return bestQ;
}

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
        `Age ${age} matched ${matchedCohorts.length} cohorts (${matchedCohorts.map((c) => c.ageCohort).join(', ')}); expected strictly 1`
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

    cohort.questions.forEach((q, i) => {
      const id = `${cohort.prefix}-${String(i + 1).padStart(2, '0')}`;
      if (seenIds.has(id)) throw new Error(`Duplicate question id: ${id}`);
      seenIds.add(id);

      if (!VALID_CATEGORIES.has(q.category)) {
        throw new Error(`[${id}] Forbidden Barnum category: ${q.category}`);
      }
      if (seenPrompts.has(q.promptVi.trim())) {
        throw new Error(`[${id}] Duplicate promptVi`);
      }
      seenPrompts.add(q.promptVi.trim());

      // Zero Địa Chi leak check on promptVi
      assertNoChiLeak(q.promptVi, `${id}:promptVi`);

      // Option IDs, labels, and Chi-suffix check
      const optIds = q.options.map((o) => o.id);
      for (const opt of q.options) {
        if (CHI_OPTION_ID_SUFFIX.test(opt.id)) {
          throw new Error(`[${id}] Forbidden Địa Chi suffix on option id: ${opt.id}`);
        }
        assertNoChiLeak(opt.labelVi, `${id}:${opt.id}:labelVi`);
      }

      // chartPredicates strict coverage and AST validation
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

      if (isPureShichenQuestion(q.chartPredicates)) {
        validateShichenSemanticCoherence(q, id);
        shichenDrivenCount += 1;
      } else {
        chartIrDrivenCount += 1;
      }

      for (let b = 0; b < 12; b++) {
        let colSum = 0;
        for (const optId of optIds) {
          const row = q.likelihoodMatrixMicro[optId];
          if (!Array.isArray(row) || row.length !== 12) {
            throw new Error(`[${id}] Option ${optId} missing 12-branch likelihood vector`);
          }
          const v = row[b];
          if (!Number.isInteger(v) || v < 1 || v > 999_999) {
            throw new Error(`[${id}] Likelihood out of range 1..999_999: ${v}`);
          }
          colSum += v;
        }
        if (colSum !== MICRO_SCALE) {
          throw new Error(`[${id}] Branch ${b} column sum ${colSum} !== 1_000_000`);
        }
      }

      allQuestions.push({
        id,
        category: q.category,
        ageCohort: cohort.ageCohort,
        minAge: cohort.minAge,
        maxAge: cohort.maxAge,
        promptVi: q.promptVi,
        options: q.options,
        likelihoodMatrixMicro: q.likelihoodMatrixMicro,
        ...(q.chartPredicates ? { chartPredicates: q.chartPredicates } : {}),
      });
    });
  }

  if (allQuestions.length !== 96) {
    throw new Error(`Expected 96 questions, got ${allQuestions.length}`);
  }
  if (chartIrDrivenCount !== 56 || shichenDrivenCount !== 40) {
    throw new Error(
      `Expected 56 ChartIR-driven + 40 Shichen-driven questions, got ${chartIrDrivenCount} + ${shichenDrivenCount}`
    );
  }

  // Verify Shannon-Entropy Bayesian Convergence across ALL 4 cohorts × ALL 12 true Shichen!
  const testAges = [
    { cohort: 'U18', age: 12 },
    { cohort: '18_24', age: 20 },
    { cohort: '25_40', age: 31 },
    { cohort: '41_PLUS', age: 51 },
  ];

  let maxStepsObserved = 0;
  let minStepsObserved = 99;
  const firstQuestionIds = new Set();

  for (const { cohort, age } of testAges) {
    const eligible = allQuestions.filter((q) => age >= q.minAge && age <= q.maxAge);
    const uniform = normalizeMicroProbs(new Array(12).fill(1));
    const firstQ = selectMaxInfoGainQuestion(uniform, eligible, new Set());
    if (firstQ) firstQuestionIds.add(firstQ.id);

    for (let trueBranch = 0; trueBranch < 12; trueBranch++) {
      let probs = normalizeMicroProbs(new Array(12).fill(1));
      const asked = new Set();
      let lockedAtStep = -1;

      for (let step = 1; step <= 5; step++) {
        const nextQ = selectMaxInfoGainQuestion(probs, eligible, asked);
        if (!nextQ) break;
        asked.add(nextQ.id);

        let bestOpt = nextQ.options[0].id;
        let bestLikelihood = -1;
        for (const opt of nextQ.options) {
          const lk = nextQ.likelihoodMatrixMicro[opt.id][trueBranch];
          if (lk > bestLikelihood) {
            bestLikelihood = lk;
            bestOpt = opt.id;
          }
        }

        const lkVec = nextQ.likelihoodMatrixMicro[bestOpt];
        const unnorm = probs.map((p, b) => BigInt(p) * BigInt(lkVec[b]));
        probs = normalizeMicroProbs(unnorm);

        const sorted = [...probs].sort((a, b) => b - a);
        const top1 = sorted[0];
        const top2 = sorted[1];
        const winnerBranch = probs.indexOf(top1);

        if (top1 >= 800_000 && top1 >= 3 * top2) {
          if (winnerBranch !== trueBranch) {
            throw new Error(`[${cohort}] Converged to wrong branch ${winnerBranch} !== ${trueBranch}`);
          }
          lockedAtStep = step;
          break;
        }
      }

      if (lockedAtStep < 3 || lockedAtStep > 5) {
        throw new Error(
          `[${cohort} · branch ${trueBranch}] Expected convergence in 3–5 questions, got ${lockedAtStep}`
        );
      }
      if (lockedAtStep > maxStepsObserved) maxStepsObserved = lockedAtStep;
      if (lockedAtStep < minStepsObserved) minStepsObserved = lockedAtStep;
    }
  }

  if (firstQuestionIds.size !== 4) {
    throw new Error(`Expected 4 distinct first questions across cohorts, got ${firstQuestionIds.size}`);
  }

  // Non-self-certifying predicate-conditioned runtime simulation (CI-safe before pnpm build)
  // Rebuilds matrices directly from shichen_in chartPredicates (never reading likelihoodMatrixMicro)
  // and answers strictly by evaluating truthful shichen_in predicates for trueBranch.
  const runtimeFirstIds = new Set();
  let predMinSteps = 99;
  let predMaxSteps = 0;

  for (const { cohort, age } of testAges) {
    const shichenEligible = allQuestions
      .filter((q) => age >= q.minAge && age <= q.maxAge && isPureShichenQuestion(q.chartPredicates))
      .map(buildPredicateConditionedShichenQuestion);
    const uniform = normalizeMicroProbs(new Array(12).fill(1));
    const firstQ = selectMaxInfoGainQuestion(uniform, shichenEligible, new Set());
    if (firstQ) runtimeFirstIds.add(firstQ.id);

    for (let trueBranch = 0; trueBranch < 12; trueBranch++) {
      let probs = normalizeMicroProbs(new Array(12).fill(1));
      const asked = new Set();
      let lockedAtStep = -1;

      for (let step = 1; step <= 5; step++) {
        const nextQ = selectMaxInfoGainQuestion(probs, shichenEligible, asked);
        if (!nextQ) break;
        asked.add(nextQ.id);

        const truthfulOptId = chooseTruthfulShichenOption(nextQ, trueBranch);
        const beforeProb = probs[trueBranch];
        const lkVec = nextQ.likelihoodMatrixMicro[truthfulOptId];
        const unnorm = probs.map((p, b) => BigInt(p) * BigInt(lkVec[b]));
        probs = normalizeMicroProbs(unnorm);

        if (probs[trueBranch] < beforeProb) {
          throw new Error(
            `[${cohort} · branch ${trueBranch} · step ${step} · ${nextQ.id}] Posterior penalty on truthful predicate answer ${truthfulOptId}: ${beforeProb} -> ${probs[trueBranch]}`
          );
        }

        const sorted = [...probs].sort((a, b) => b - a);
        const top1 = sorted[0];
        const top2 = sorted[1];
        const winnerBranch = probs.indexOf(top1);
        if (top1 >= 800_000 && top1 >= 3 * top2) {
          if (winnerBranch !== trueBranch) {
            throw new Error(
              `[${cohort} · pred-sim] Converged to wrong branch ${winnerBranch} !== ${trueBranch}`
            );
          }
          lockedAtStep = step;
          break;
        }
      }

      if (lockedAtStep < 3 || lockedAtStep > 5) {
        throw new Error(
          `[${cohort} · branch ${trueBranch} · pred-sim] Expected predicate-conditioned lock in 3–5 steps, got ${lockedAtStep}`
        );
      }
      if (lockedAtStep > predMaxSteps) predMaxSteps = lockedAtStep;
      if (lockedAtStep < predMinSteps) predMinSteps = lockedAtStep;
    }
  }

  if (runtimeFirstIds.size !== 4) {
    throw new Error(
      `Expected 4 distinct predicate-conditioned Step-1 questions across cohorts, got ${runtimeFirstIds.size}`
    );
  }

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
      byCategory,
      distinctFirstQuestions: firstQuestionIds.size,
      convergenceMinQuestions: minStepsObserved,
      convergenceMaxQuestions: maxStepsObserved,
      predicateConditionedConvergence: `${predMinSteps}..${predMaxSteps}`,
      predicateConditionedDistinctStep1: runtimeFirstIds.size,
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
    { cohort: 'U18', year: 2014, age: 12 },
    { cohort: '18_24', year: 2006, age: 20 },
    { cohort: '25_40', year: 1995, age: 31 },
    { cohort: '41_PLUS', year: 1975, age: 51 },
  ];
  const step1Ids = new Set();

  for (const { cohort, year, age } of cohortProfiles) {
    const candidateCharts = [];
    for (let b = 0; b < 12; b++) {
      const temporal = normalizeBirthTemporal({
        year,
        month: 6,
        day: 15,
        hour: b * 2,
        minute: 30,
        location: 'Hà Nội',
        calendarMode: 'VN_UTC7',
      });
      candidateCharts.push(compileChartIR({ temporal, gender: 'male', targetYear: 2026 }));
    }

    const baseSession = createRectificationSessionFromCharts(candidateCharts, {
      mode: 'UNKNOWN',
      userAge: age,
      maxQuestions: 5,
      questionBank: questions,
    });
    const firstSel = selectNextQuestion(baseSession.state, baseSession.compiledBank);
    if (!firstSel) throw new Error(`[${cohort}] Real-ChartIR Step 1 returned null`);
    step1Ids.add(firstSel.questionId);

    for (let trueBranch = 0; trueBranch < 12; trueBranch++) {
      const targetChart = candidateCharts[trueBranch];
      let state = baseSession.state;
      let lockedAtStep = -1;

      for (let step = 1; step <= 5; step++) {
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
            `[${cohort} · real-ChartIR · branch ${trueBranch} · step ${step} · ${q.id}] Posterior dropped on truthful answer ${optId}: ${beforeProb} -> ${afterProb}`
          );
        }
        if (state.status === 'LOCKED') {
          if (state.lockedShichenBranch !== trueBranch) {
            throw new Error(
              `[${cohort} · real-ChartIR] Locked wrong branch ${state.lockedShichenBranch} !== ${trueBranch}`
            );
          }
          lockedAtStep = step;
          break;
        }
      }

      if (lockedAtStep < 2 || lockedAtStep > 5) {
        throw new Error(
          `[${cohort} · real-ChartIR · branch ${trueBranch}] Expected lock in 2..5 steps, got ${lockedAtStep}`
        );
      }
    }
  }

  if (step1Ids.size !== 4) {
    throw new Error(`Expected 4 distinct real-ChartIR Step-1 questions, got ${step1Ids.size}`);
  }
  return { realChartConditionedVerified: true, realChartStep1Ids: Array.from(step1Ids) };
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isCli) {
  const checkOnly = process.argv.includes('--check');
  const { questions, stats } = compileRectificationBank();
  const realCheck = await runOptionalRealChartCheck(questions);
  const fullStats = { ...stats, ...realCheck };
  const serialized = JSON.stringify(questions, null, 2) + '\n';

  if (checkOnly) {
    // Normalize Windows CRLF checkouts (core.autocrlf) before strict LF parity check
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
      fullStats
    );
  }
}
