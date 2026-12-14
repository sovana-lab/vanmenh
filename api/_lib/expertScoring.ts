import type { NormalizedBirthTemporal } from 'sovana-geo-time';
import type {
  BaziChartIR,
  BaziStrengthClass,
  Gender,
  ZiweiChartIR,
  ZiweiMultiLayerSihuaIR,
  ZiweiPalaceIR,
  ZiweiSilo,
  ZiweiStructuredPatternIR,
} from 'sovana-kernel';
import {
  CAT_AUX_STARS,
  SAT_AUX_STARS,
  STRONG_SAT_STARS,
  getEffectiveMajorStars,
  scoreTierFromNumber,
} from 'sovana-solver';
import type {
  ExpertMonthlyWaveEntry,
  ExpertPalaceScore,
  ExpertPastYearCheck,
  ExpertTuHuyetAlert,
} from './expertTypes.js';
import { vanmenhWasm } from './wasmDispatch.js';

export {
  CAT_AUX_STARS,
  SAT_AUX_STARS,
  STRONG_SAT_STARS,
  getEffectiveMajorStars,
  scoreTierFromNumber,
};

export interface EnrichedExpertMonthlyWaveEntry extends ExpertMonthlyWaveEntry {
  plainSummaryVi: string;
  expertDetailVi: string;
}

export interface ExpertAnnualSihuaPlacement {
  transform: 'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ';
  starName: string;
  palaceName: string;
  branchIndex: number;
  branchVi: string;
}

export interface ExpertAnnualMonthHighlight {
  lunarMonth: number;
  palaceName: string;
  branchVi: string;
  score: number;
  reasonVi: string;
}

export interface ExpertAnnualTransitSummary {
  targetYear: number;
  yearCanChiVi: string;
  nominalAge: number;
  luuNienPalaceName: string;
  luuNienBranchIndex: number;
  luuNienBranchVi: string;
  tieuHanPalaceName: string;
  tieuHanBranchIndex: number;
  tieuHanBranchVi: string;
  luuNienSihua: ExpertAnnualSihuaPlacement[];
  brightestMonths: ExpertAnnualMonthHighlight[];
  defensiveMonths: ExpertAnnualMonthHighlight[];
  plainSummaryVi: string;
  expertSummaryVi: string;
}

export interface BaziStrengthAssessment {
  effectiveStrengthClass: BaziStrengthClass;
  rawStrengthClass: BaziStrengthClass;
  effectiveDayMasterScoreBps: number;
  isBorderline: boolean;
  strengthLabelVi: 'Thân Vượng' | 'Thân Nhược' | 'Cân Bằng';
  borderlineNoteVi: string | null;
  specialPattern: string;
  specialPatternLabelVi: string;
  priorityMode: string;
  dungThanElementVi: string;
  hyThanElementVi: string;
  kyThanElementsVi: string[];
  dieuHauPrimaryStemsVi: string[];
  benhDuocSummaryVi: string;
  dieuHauSummaryVi: string;
}

export interface StructuralPatternPriorityItem {
  nameVi: string;
  hanziOriginal: string;
  effectiveLevel: string;
  isBroken: boolean;
  palaces: string[];
  tuanTrietModifiers: string[];
  satModifiers: string[];
  classicalSource: string;
}

export interface TamPhuongSihuaConvergence {
  focusPalaceName: string;
  focusBranchVi: string;
  oppositePalaceName: string;
  tamHopPalaces: [string, string];
  sihuaHits: string[];
  tuanTrietOnFocus: string[];
  netCatVsSat: number;
}

export interface StructuralHierarchySummary {
  topPatterns: StructuralPatternPriorityItem[];
  brokenPatterns: StructuralPatternPriorityItem[];
  tamPhuongConvergence: TamPhuongSihuaConvergence;
}

export function computeExpertPalaceScores(sheet: ZiweiChartIR): ExpertPalaceScore[] {
  return vanmenhWasm('scoring.expertPalaceScores', sheet);
}

export function detectTuHuyetAlert(
  sheet: ZiweiChartIR,
  scores: readonly ExpertPalaceScore[],
  lunarBirthYear?: number,
): ExpertTuHuyetAlert {
  return vanmenhWasm('scoring.detectTuHuyetAlert', {
    sheet,
    scores,
    ...(lunarBirthYear !== undefined ? { lunarBirthYear } : {}),
  });
}

export function computePastThreeYears(
  temporal: NormalizedBirthTemporal,
  gender: Gender,
  birthYear: number,
  targetYear: number,
  silo: ZiweiSilo,
): ExpertPastYearCheck[] {
  return vanmenhWasm('scoring.pastThreeYears', {
    temporal,
    gender,
    birthYear,
    targetYear,
    silo,
  });
}

export function computeMonthlyFortuneWave(
  sheet: ZiweiChartIR,
  temporal: NormalizedBirthTemporal,
  scores: readonly ExpertPalaceScore[],
  targetYear: number,
): EnrichedExpertMonthlyWaveEntry[] {
  return vanmenhWasm('scoring.monthlyFortuneWave', {
    sheet,
    temporal,
    scores,
    targetYear,
  });
}

export function computeAnnualTransitSummary(
  sheet: ZiweiChartIR,
  _temporal: NormalizedBirthTemporal,
  _scores: readonly ExpertPalaceScore[],
  monthlyWave: readonly ExpertMonthlyWaveEntry[],
  targetYear: number,
): ExpertAnnualTransitSummary {
  return vanmenhWasm('scoring.annualTransitSummary', {
    sheet,
    monthlyWave,
    targetYear,
  });
}

export function formatBaziStrengthLabelVi(
  cls: BaziStrengthClass,
): 'Thân Vượng' | 'Thân Nhược' | 'Cân Bằng' {
  if (cls === 'THAN_VUONG') return 'Thân Vượng';
  if (cls === 'THAN_NHUOC') return 'Thân Nhược';
  return 'Cân Bằng';
}

export function assessBaziStrengthConsistency(bazi: BaziChartIR): BaziStrengthAssessment {
  return vanmenhWasm('scoring.assessBaziStrength', bazi);
}

export function isRuleConsistentWithBaziStrength(
  rule: { silo?: string; claimVi?: string; when?: unknown },
  effectiveStrengthClass: BaziStrengthClass,
): boolean {
  return vanmenhWasm('scoring.isRuleConsistentWithBaziStrength', {
    rule,
    effectiveStrengthClass,
  });
}

export function rankStructuralHierarchy(
  sheet: ZiweiChartIR,
  scores: readonly ExpertPalaceScore[],
  patterns: readonly ZiweiStructuredPatternIR[],
  focusPalace?: ZiweiPalaceIR,
  multiSihua?: ZiweiMultiLayerSihuaIR,
): StructuralHierarchySummary {
  return vanmenhWasm('scoring.rankStructuralHierarchy', {
    sheet,
    scores,
    patterns,
    ...(focusPalace ? { focusPalace } : {}),
    ...(multiSihua ? { multiSihua } : {}),
  });
}
