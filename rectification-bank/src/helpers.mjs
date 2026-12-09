/**
 * Shared neutral placeholder likelihood-matrix constructor for the 96-question
 * age-stratified, 100% ChartIR-driven Bayesian Rectification Bank.
 *
 * ZERO static fake branch likelihood matrices (no P_QUADRANT, P_TAM_HOP, or shichen biases).
 * At runtime, `compileChartConditionedBank` evaluates every question's `chartPredicates`
 * dynamically against the 12 real candidate ChartIRs.
 */

export const MICRO_SCALE = 1_000_000;

export const VALID_AXES = [
  'PERSONALITY_SHADOW',
  'KINSHIP_ORIGIN',
  'SOMATIC_APPEARANCE',
  'RETRODICTIVE_EVENTS',
];

export const AXIS_TO_SOLVER_CATEGORY = {
  PERSONALITY_SHADOW: 'RETRODICTIVE_TIMELINE',
  KINSHIP_ORIGIN: 'KINSHIP_TOPOLOGY',
  SOMATIC_APPEARANCE: 'SOMATIC_MEDICAL',
  RETRODICTIVE_EVENTS: 'RETRODICTIVE_TIMELINE',
};

/**
 * Builds a strictly uniform, branch-invariant placeholder matrix where every branch
 * 0..11 has identical option probabilities summing to 1_000_000.
 * Satisfies sovana-solver's positive-likelihood schema check while guaranteeing
 * zero static branch bias outside real ChartIR predicate evaluation.
 */
export function buildUniformPlaceholderMatrix(optionIds) {
  const n = optionIds.length;
  if (n < 2) {
    throw new Error('Rectification question must have at least 2 options');
  }
  const base = Math.floor(MICRO_SCALE / n);
  const rem = MICRO_SCALE % n;
  const matrix = {};
  for (let i = 0; i < n; i++) {
    const val = base + (i < rem ? 1 : 0);
    matrix[optionIds[i]] = new Array(12).fill(val);
  }
  return matrix;
}
