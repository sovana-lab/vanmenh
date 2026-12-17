/**
 * Tier 2 Rule Module — Direct Major Star Pair Readings (Tân Biên II).
 * Strict DAG Invariant: imports ONLY Tier 0 + Tier 1 (0 cross-rule imports).
 */
export {
  PAIR_READINGS_DATA as pairReadings,
  matchDirectPairReading,
  type Pair,
  type PairPlacement,
} from '../helpers/palaceHelpers.js';
