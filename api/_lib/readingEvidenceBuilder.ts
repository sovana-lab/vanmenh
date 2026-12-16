/**
 * Server-side zero-PII Evidence Packet builder.
 * Extracts ONLY abstract astrological placements and Bát Tự pillar symbols
 * from a computed bundle — NEVER reads or forwards name, raw birth date/time,
 * location, or profile identifiers.
 */
import type {
  GroundedReadingTopic,
  HourCertaintyMode,
  ReadingEvidencePacket,
} from '../../shared/groundedReadingTypes.js';
import {
  buildTopicEvidencePacketCore,
  type BaziTopicEvaluator,
  type TopicAnnualInput,
  type TopicBaziInput,
  type TopicPalaceInput,
} from '../../shared/topicEvidenceCore.js';
import { lookupTanBienNapAm } from '../../shared/tanBienExpandedRules.js';

export interface BundleForEvidenceInput {
  readonly effectiveShichenBranch?: number | null | undefined;
  readonly activeSheet?: {
    readonly silo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' | string | undefined;
    readonly isInvariantMasked?: boolean | undefined;
    readonly menhBranch?: number | null | undefined;
    readonly thanBranch?: number | null | undefined;
    readonly napAmVi?: string | null | undefined;
    readonly palacesByBranch?: readonly TopicPalaceInput[] | undefined;
    readonly luuNienSummary?: {
      readonly targetYear?: number | undefined;
      readonly yearCanChiVi?: string | undefined;
      readonly luuNienPalaceBranch?: number | null | undefined;
      readonly tieuHanPalaceBranch?: number | null | undefined;
      readonly activeDaiHanPalaceBranch?: number | null | undefined;
    } | undefined;
  } | undefined;
  readonly temporal?: {
    readonly lunarActive?: {
      readonly effectiveLunarMonth?: number | null | undefined;
      readonly lunarMonth?: number | null | undefined;
    } | undefined;
    readonly pillars?: {
      readonly lunarYearPillar?: {
        readonly stemVi?: string | undefined;
      } | undefined;
    } | undefined;
  } | undefined;
  readonly expertReport?: {
    readonly mode?: string | undefined;
  } | undefined;
  readonly bazi?: TopicBaziInput | undefined;
}

export interface BuildEvidencePacketOptions {
  readonly hourCertaintyMode?: HourCertaintyMode | undefined;
  readonly baziEvaluatorOverrides?: Partial<Record<GroundedReadingTopic, BaziTopicEvaluator>> | undefined;
}

const VALID_HEAVENLY_STEMS = new Set([
  'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý',
]);

const SHICHEN_BRANCHES = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
] as const;

function deriveLunarSeasonVi(rawMonth: unknown): 'Xuân' | 'Hạ' | 'Thu' | 'Đông' | undefined {
  if (typeof rawMonth !== 'number' || !Number.isInteger(rawMonth) || rawMonth < 1 || rawMonth > 12) {
    return undefined;
  }
  if (rawMonth <= 3) return 'Xuân';
  if (rawMonth <= 6) return 'Hạ';
  if (rawMonth <= 9) return 'Thu';
  return 'Đông';
}

const FORBIDDEN_PII_KEYS = new Set([
  'fullName',
  'name',
  'birthDate',
  'solarDate',
  'lunarDate',
  'birthYear',
  'birthMonth',
  'birthDay',
  'birthHour',
  'birthMinute',
  'isoWallClock',
  'birthLocation',
  'currentLocation',
  'location',
  'profileId',
  'userId',
  'email',
  'phone',
  'lat',
  'lon',
  'latMicroDeg',
  'lonMicroDeg',
]);

function normalizeSilo(raw: unknown): 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' {
  if (raw === 'toan-thu' || raw === 'bac-phai-phi-tinh') return raw;
  return 'nam-phai';
}

/**
 * Recursively verifies that no forbidden PII key appears anywhere in an object graph.
 */
export function findForbiddenPiiKeys(value: unknown, prefix = ''): string[] {
  const hits: string[] = [];
  if (!value || typeof value !== 'object') return hits;
  if (Array.isArray(value)) {
    value.forEach((item, idx) => {
      hits.push(...findForbiddenPiiKeys(item, `${prefix}[${idx}]`));
    });
    return hits;
  }
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (FORBIDDEN_PII_KEYS.has(key)) {
      hits.push(path);
    }
    hits.push(...findForbiddenPiiKeys(val, path));
  }
  return hits;
}

export function buildReadingEvidencePacket(
  bundle: BundleForEvidenceInput | Record<string, unknown>,
  topic: GroundedReadingTopic,
  options?: BuildEvidencePacketOptions,
): ReadingEvidencePacket {
  const b = bundle as BundleForEvidenceInput;
  const sheet = b.activeSheet;
  const palaces = Array.isArray(sheet?.palacesByBranch) ? sheet.palacesByBranch : [];
  const hourKnown =
    b.effectiveShichenBranch !== null &&
    b.effectiveShichenBranch !== undefined &&
    !sheet?.isInvariantMasked &&
    b.expertReport?.mode !== 'INVARIANT_ONLY' &&
    palaces.length === 12;

  const hourCertaintyMode: HourCertaintyMode =
    options?.hourCertaintyMode ?? (hourKnown ? 'EXACT_TIME' : 'UNKNOWN');

  const rawStem = b.temporal?.pillars?.lunarYearPillar?.stemVi;
  const lunarYearStemVi = typeof rawStem === 'string' && VALID_HEAVENLY_STEMS.has(rawStem) ? rawStem : undefined;
  const lunarSeasonVi = deriveLunarSeasonVi(
    b.temporal?.lunarActive?.effectiveLunarMonth ?? b.temporal?.lunarActive?.lunarMonth,
  );
  const shichenBranchVi =
    hourKnown &&
    typeof b.effectiveShichenBranch === 'number' &&
    Number.isInteger(b.effectiveShichenBranch) &&
    b.effectiveShichenBranch >= 0 &&
    b.effectiveShichenBranch < SHICHEN_BRANCHES.length
      ? SHICHEN_BRANCHES[b.effectiveShichenBranch]
      : undefined;
  const napAmElementVi = lookupTanBienNapAm(sheet?.napAmVi)?.elementVi;

  const rawAnnual = sheet?.luuNienSummary;
  const annual: TopicAnnualInput | undefined =
    hourKnown && rawAnnual && typeof rawAnnual.targetYear === 'number' && Number.isInteger(rawAnnual.targetYear)
      ? {
          targetYear: rawAnnual.targetYear,
          ...(typeof rawAnnual.yearCanChiVi === 'string' ? { yearCanChiVi: rawAnnual.yearCanChiVi } : {}),
          luuNienPalaceBranch: rawAnnual.luuNienPalaceBranch ?? null,
          tieuHanPalaceBranch: rawAnnual.tieuHanPalaceBranch ?? null,
          activeDaiHanPalaceBranch: rawAnnual.activeDaiHanPalaceBranch ?? null,
        }
      : undefined;

  const safeBazi: TopicBaziInput | undefined = b.bazi
    ? {
        dayMasterStemVi: b.bazi.dayMasterStemVi,
        dayMasterElement: b.bazi.dayMasterElement,
        strengthClass: b.bazi.strengthClass,
        strengthLabelVi: b.bazi.strengthLabelVi,
        pillars: b.bazi.pillars,
        ...(Array.isArray(b.bazi.dieuHauGodsVi)
          ? {
              dieuHauGodsVi: b.bazi.dieuHauGodsVi.filter(
                (s): s is string => typeof s === 'string' && s.trim().length > 0,
              ),
            }
          : {}),
        ...(typeof b.bazi.dieuHauSummaryVi === 'string' && b.bazi.dieuHauSummaryVi.trim()
          ? { dieuHauSummaryVi: b.bazi.dieuHauSummaryVi.trim() }
          : {}),
        ...(hourKnown && b.bazi.luuNien
          ? {
              luuNien: {
                targetYear: b.bazi.luuNien.targetYear,
                stemVi: b.bazi.luuNien.stemVi ?? b.bazi.luuNien.pillar?.stemVi,
                branchVi: b.bazi.luuNien.branchVi ?? b.bazi.luuNien.pillar?.branchVi,
                stemTenGod: b.bazi.luuNien.stemTenGod,
                hiddenStems: b.bazi.luuNien.hiddenStems,
              },
            }
          : {}),
      }
    : undefined;

  return buildTopicEvidencePacketCore(
    {
      silo: normalizeSilo(sheet?.silo),
      hourKnown,
      hourCertaintyMode,
      palacesByBranch: hourKnown ? palaces : [],
      ...(hourKnown && typeof sheet?.menhBranch === 'number' ? { menhBranch: sheet.menhBranch } : {}),
      ...(hourKnown && typeof sheet?.thanBranch === 'number' ? { thanBranch: sheet.thanBranch } : {}),
      ...(hourKnown && lunarYearStemVi ? { lunarYearStemVi } : {}),
      ...(lunarSeasonVi ? { lunarSeasonVi } : {}),
      ...(shichenBranchVi ? { shichenBranchVi } : {}),
      ...(napAmElementVi ? { napAmElementVi } : {}),
      ...(annual ? { annual } : {}),
      bazi: safeBazi,
    },
    topic,
    options?.baziEvaluatorOverrides ? { baziEvaluatorOverrides: options.baziEvaluatorOverrides } : undefined,
  );
}
