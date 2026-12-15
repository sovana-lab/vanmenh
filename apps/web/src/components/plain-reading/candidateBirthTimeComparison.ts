import type { WebFullBundle } from '../../types/viewModels';
import { careerRelationshipSourceReadings } from './careerRelationshipSourceReadings';

/**
 * Pure, offline comparison of two explicitly sampled birth times.
 * Contract: the caller must already have computed both bundles with the same
 * synthetic/real date, place, calendar, time mode and all other settings; only
 * the sampled HH:mm (and the resulting chart hour) may differ. The module never
 * verifies that assumption, never scores or selects an hour, and never writes
 * profile state. Unknown/missing-hour bundles and identical sampled times are
 * refused instead of guessed.
 */
export const CANDIDATE_TIME_CONTRACT =
  'Caller fixes date, place, calendar, time mode and all other settings; only the two sampled HH:mm values may differ.';

export type CandidatePalaceName = 'Quan Lộc' | 'Phu Thê';
export type EvidenceComparisonStatus = 'same' | 'differs' | 'missing';
export type CandidateComparisonRefusalReason =
  | 'INVALID_SAMPLE_TIME'
  | 'IDENTICAL_SAMPLE_TIME'
  | 'MISSING_HOUR_BUNDLE'
  | 'UNKNOWN_HOUR_BUNDLE';

export interface CandidateEvidence {
  term: string;
  section: string;
  condition: string;
  meaning: string;
  source: string;
}

export interface CandidatePalaceSide {
  cungChi: string;
  evidence: CandidateEvidence[];
}

export interface CandidatePalaceRow {
  palace: CandidatePalaceName;
  first: CandidatePalaceSide;
  second: CandidatePalaceSide;
  evidenceStatus: EvidenceComparisonStatus;
}

export interface CandidateBaziComparison {
  hourPillar: { first: string; second: string; status: 'same' | 'differs' };
  dayPillar: { first: string; second: string; differs: boolean; warning: string | null };
}

export type CandidateTimeComparisonResult =
  | { status: 'ok'; rows: CandidatePalaceRow[]; bazi: CandidateBaziComparison }
  | { status: 'refused'; reason: CandidateComparisonRefusalReason };

export interface CandidateTimeSample {
  sampleTime: string;
  bundle: WebFullBundle | null | undefined;
}

const SAMPLE_TIME = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const PALACES: readonly CandidatePalaceName[] = ['Quan Lộc', 'Phu Thê'];

function refusal(reason: CandidateComparisonRefusalReason): CandidateTimeComparisonResult {
  return { status: 'refused', reason };
}

const INVALID_PILLAR_TEXT = /^(?:—|Chưa rõ|Chưa khóa giờ)$/i;

function hasUsableHour(bundle: WebFullBundle | null | undefined): boolean {
  if (!bundle) return false;
  if (bundle.effectiveShichenBranch == null ||
      !Number.isInteger(bundle.effectiveShichenBranch) ||
      bundle.effectiveShichenBranch < 0 || bundle.effectiveShichenBranch > 11) return false;
  if (!bundle.activeSheet || bundle.activeSheet.isInvariantMasked ||
      !Array.isArray(bundle.activeSheet.palacesByBranch) ||
      bundle.activeSheet.palacesByBranch.length !== 12 ||
      bundle.expertReport?.mode === 'INVARIANT_ONLY') return false;
  const pillars = bundle.bazi?.pillars;
  if (!Array.isArray(pillars) || pillars.length !== 4) return false;
  const day = pillars[2];
  const hour = pillars[3];
  if (!day || !hour || day.roleVi !== 'Ngày' || hour.roleVi !== 'Giờ') return false;
  return ![day.stemVi, day.branchVi, hour.stemVi, hour.branchVi].some(
    v => typeof v !== 'string' || !v.trim() || INVALID_PILLAR_TEXT.test(v.trim()),
  );
}

function sideFor(bundle: WebFullBundle, palace: CandidatePalaceName): CandidatePalaceSide {
  const cungChi = bundle.activeSheet.palacesByBranch.find(p => p.palaceName === palace)?.branchVi ?? '—';
  const evidence = careerRelationshipSourceReadings(bundle)
    .filter(note => note.palace === palace)
    .map(note => ({
      term: note.term,
      section: note.section,
      condition: note.condition,
      meaning: note.meaning,
      source: note.source,
    }));
  return { cungChi, evidence };
}

function canonicalEvidence(evidence: CandidateEvidence[]): string {
  return evidence
    .map(e => [e.term, e.section, e.condition, e.meaning, e.source].join('\u0000'))
    .sort()
    .join('\u0001');
}

function evidenceStatus(first: CandidateEvidence[], second: CandidateEvidence[]): EvidenceComparisonStatus {
  if (first.length === 0 || second.length === 0) return 'missing';
  return canonicalEvidence(first) === canonicalEvidence(second) ? 'same' : 'differs';
}

export function compareCandidateBirthTimes(
  first: CandidateTimeSample,
  second: CandidateTimeSample,
): CandidateTimeComparisonResult {
  if (!SAMPLE_TIME.test(first.sampleTime) || !SAMPLE_TIME.test(second.sampleTime)) {
    return refusal('INVALID_SAMPLE_TIME');
  }
  if (first.sampleTime === second.sampleTime) {
    return refusal('IDENTICAL_SAMPLE_TIME');
  }
  if (!first.bundle || !second.bundle) return refusal('MISSING_HOUR_BUNDLE');
  if (!hasUsableHour(first.bundle) || !hasUsableHour(second.bundle)) {
    return refusal('UNKNOWN_HOUR_BUNDLE');
  }

  const rows = PALACES.map<CandidatePalaceRow>(palace => {
    const firstSide = sideFor(first.bundle!, palace);
    const secondSide = sideFor(second.bundle!, palace);
    return {
      palace,
      first: firstSide,
      second: secondSide,
      evidenceStatus: evidenceStatus(firstSide.evidence, secondSide.evidence),
    };
  });

  const firstHour = first.bundle.bazi.pillars[3];
  const secondHour = second.bundle.bazi.pillars[3];
  const firstDay = first.bundle.bazi.pillars[2];
  const secondDay = second.bundle.bazi.pillars[2];
  const hourFirstText = `${firstHour.stemVi} ${firstHour.branchVi}`;
  const hourSecondText = `${secondHour.stemVi} ${secondHour.branchVi}`;
  const dayFirstText = `${firstDay.stemVi} ${firstDay.branchVi}`;
  const daySecondText = `${secondDay.stemVi} ${secondDay.branchVi}`;
  const dayDiffers = dayFirstText !== daySecondText;

  return {
    status: 'ok',
    rows,
    bazi: {
      hourPillar: {
        first: hourFirstText,
        second: hourSecondText,
        status: hourFirstText === hourSecondText ? 'same' : 'differs',
      },
      dayPillar: {
        first: dayFirstText,
        second: daySecondText,
        differs: dayDiffers,
        warning: dayDiffers
          ? `Trụ ngày khác nhau giữa hai lần tính (${dayFirstText} so với ${daySecondText}); không quy kết khác biệt chỉ do giờ sinh.`
          : null,
      },
    },
  };
}
