import { palaceContext } from '../../shared/palaceContext.js';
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
  const calculate = (input: ZiweiChartIR) =>
    vanmenhWasm<ExpertPalaceScore[]>('scoring.expertPalaceScores', input);
  const base = calculate(sheet);
  if (sheet.silo !== 'nam-phai') return base;

  // Editorial policy, not a numerical scale from Tân Biên. Replay the same
  // engine without the local penalty, never changing another palace's inputs
  // for its own reading. Keep the original star inventory and transit delta.
  return base.map(row => {
    const p = sheet.palaces.find(x => x.branchIndex === row.branchIndex);
    if (!p) return row;
    const reading = palaceContext(p,sheet.palaces);
    const { directExceptions, helpfulBlock, adverseBlock } = reading;
    const names = new Set([...p.majorStars,...p.minorStars].map(x => x.name));
    const blocks = p.trietLo || p.tuanTrung;
    const pressure = ['Kình Dương','Đà La','Hỏa Tinh','Linh Tinh','Địa Không','Địa Kiếp']
      .some(s => names.has(s) && !directExceptions.includes(s));
    const mixed = reading.tension || adverseBlock || (p.palaceName === 'Phu Thê' && (pressure || blocks || names.has('Thất Sát') ||
      (names.has('Cự Môn') && (p.majorStars.length === 1 || names.has('Thiên Cơ') || names.has('Thái Dương'))) ||
      (names.has('Thiên Cơ') && names.has('Thái Âm') && p.branchIndex === 2) ||
      (names.has('Vũ Khúc') && names.has('Thiên Phủ')))) ||
      (p.palaceName === 'Huynh Đệ' && pressure) ||
      (p.palaceName === 'Phụ Mẫu' && (names.has('Thất Sát') || names.has('Kình Dương') || names.has('Đà La')));
    let score = row.score;
    let warning = row.catTrungTangSatVi;
    if (directExceptions.length || helpfulBlock || adverseBlock) {
      const adjust = (star: ZiweiPalaceIR['majorStars'][number]) =>
        star.sihuaTransform && directExceptions.includes(star.sihuaTransform)
          ? {...star,sihuaTransform:null} : star;
      const local = {
        ...p,
        ...(helpfulBlock || adverseBlock ? {tuanTrung:false,trietLo:false} : {}),
        majorStars:p.majorStars.map(adjust),
        minorStars:p.minorStars.filter(s => !directExceptions.includes(s.name)).map(adjust),
      };
      const replay = calculate({...sheet,palaces:sheet.palaces.map(x => x===p ? local : x)})
        .find(x => x.branchIndex===row.branchIndex);
      if (replay) {
        score = adverseBlock ? Math.min(score,replay.score) : Math.max(score,replay.score);
        warning = replay.catTrungTangSatVi;
      }
    }
    // A mixed outcome cannot be labelled uniformly favourable (70+).
    if (mixed) score = Math.min(score,69);
    if (!mixed && !blocks && !directExceptions.length) return row;
    const tierVi = scoreTierFromNumber(score);
    const annualScore = score === row.score && row.annualScore !== undefined ? row.annualScore
      : Math.max(25,Math.min(98,score + (row.annualDelta ?? 0)));
    const explanation = reading.overview ?? reading.caution;
    return { ...row,score,tierVi,annualScore,
      catTrungTangSatVi:warning ?? null,
      summaryVi: [p.palaceName + ' · ' + tierVi + '.',explanation,
        directExceptions.length ? 'Xét riêng ' + directExceptions.join(', ') + ' theo tổ hợp tại cung.' : '',
        blocks ? [p.tuanTrung && 'Tuần',p.trietLo && 'Triệt'].filter(Boolean).join(' và ') +
          (helpfulBlock ? ' có thể hỗ trợ trong trường hợp này.' : ' cần xét cùng các sao tại cung.') : '',
        warning].filter(Boolean).join(' '),
    };
  });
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
