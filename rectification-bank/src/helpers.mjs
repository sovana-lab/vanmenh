/**
 * Shared likelihood-matrix constructors and orthogonal Z_12 branch partitions
 * for the 96-question age-stratified Bayesian Rectification Bank.
 */

export const MICRO_SCALE = 1_000_000;

export function buildPartitionMatrix(groups, hitProbMicro, naProbMicro, optionIds) {
  const numGroups = groups.length;
  const missProbMicro = Math.floor((MICRO_SCALE - hitProbMicro - naProbMicro) / (numGroups - 1));
  const remainder = MICRO_SCALE - hitProbMicro - naProbMicro - missProbMicro * (numGroups - 1);

  const matrix = {};
  for (const id of optionIds) {
    matrix[id] = new Array(12).fill(0);
  }
  const naId = optionIds[optionIds.length - 1];
  matrix[naId] = new Array(12).fill(naProbMicro);

  for (let b = 0; b < 12; b++) {
    let hitGroupIdx = -1;
    for (let g = 0; g < numGroups; g++) {
      if (groups[g].includes(b)) {
        hitGroupIdx = g;
        break;
      }
    }
    if (hitGroupIdx === -1) {
      throw new Error(`Branch ${b} not covered by partition groups`);
    }
    let remAssigned = false;
    for (let g = 0; g < numGroups; g++) {
      const optId = optionIds[g];
      if (g === hitGroupIdx) {
        matrix[optId][b] = hitProbMicro;
      } else if (!remAssigned) {
        matrix[optId][b] = missProbMicro + remainder;
        remAssigned = true;
      } else {
        matrix[optId][b] = missProbMicro;
      }
    }
  }
  return matrix;
}

export function buildAxisMatrix(branchA, branchB, optA, optB, optOther, optNa) {
  const m = {
    [optA]: new Array(12).fill(95_000),
    [optB]: new Array(12).fill(95_000),
    [optOther]: new Array(12).fill(730_000),
    [optNa]: new Array(12).fill(80_000),
  };
  m[optA][branchA] = 770_000;
  m[optB][branchA] = 70_000;
  m[optOther][branchA] = 80_000;

  m[optA][branchB] = 70_000;
  m[optB][branchB] = 770_000;
  m[optOther][branchB] = 80_000;

  return m;
}

// Contiguous circular time-of-day partitions on Z_12 (valid for shichen_in)
export const P_QUADRANT = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [9, 10, 11],
];

export const P_SEASON_SHIFT = [
  [11, 0, 1],
  [2, 3, 4],
  [5, 6, 7],
  [8, 9, 10],
];

export const P_CLOCK_SHIFT1 = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
  [10, 11, 0],
];

export const P_HALF_DAY = [
  [0, 1, 2, 3, 4, 5],
  [6, 7, 8, 9, 10, 11],
];

// Static fallback partitions ONLY for ChartIR-driven questions — NEVER wire to shichen_in!
export const P_TAM_HOP = [
  [0, 4, 8],
  [1, 5, 9],
  [2, 6, 10],
  [3, 7, 11],
];

export const P_TU_LOAI = [
  [0, 3, 6, 9],
  [1, 4, 7, 10],
  [2, 5, 8, 11],
];

export const P_PARITY = [
  [0, 2, 4, 6, 8, 10],
  [1, 3, 5, 7, 9, 11],
];

export const P_ADJ_PAIRS_4 = [
  [0, 1, 6],
  [2, 3, 7],
  [4, 5, 8],
  [9, 10, 11],
];

export const P_THAN_PALACE = [
  [0, 1, 6, 7],
  [2, 8],
  [3, 4, 9, 10],
  [5, 11],
];

export const P_ALT_QUAD = [
  [0, 3, 8],
  [1, 4, 9],
  [2, 5, 10],
  [6, 7, 11],
];
