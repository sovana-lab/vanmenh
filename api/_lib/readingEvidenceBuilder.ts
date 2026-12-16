/**
 * Server-side zero-PII Evidence Packet builder.
 * Extracts ONLY abstract astrological placements and Bát Tự pillar symbols
 * from a computed bundle — NEVER reads or forwards name, raw birth date/time,
 * location, or profile identifiers.
 */
import type {
  GroundedReadingTopic,
  GroundedReadingsBundleMap,
  HourCertaintyMode,
  ReadingEvidencePacket,
} from '../../shared/contracts/groundedReadingTypes.js';
import type { ReadingDocumentV2 } from '../../shared/contracts/readingDocument.js';
import {
  buildTopicEvidencePacketCore,
  type BaziTopicEvaluator,
  type TopicAnnualInput,
  type TopicBaziInput,
  type TopicPalaceInput,
} from '../../shared/engine/composer/topicEvidenceCore.js';
import {
  buildReadingDocumentV2,
  type ReadingDocumentPillarMeta,
} from '../../shared/engine/composer/readingDocumentBuilder.js';
import { lookupTanBienNapAm } from '../../shared/engine/rules/tanBienExpandedRules.js';

export interface BundleForEvidenceInput {
  readonly effectiveShichenBranch?: number | null | undefined;
  readonly activeSheet?: {
    readonly silo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' | string | undefined;
    readonly isInvariantMasked?: boolean | undefined;
    readonly menhBranch?: number | null | undefined;
    readonly thanBranch?: number | null | undefined;
    readonly cucNameVi?: string | null | undefined;
    readonly menhCucRelationVi?: string | null | undefined;
    readonly amDuongLyVi?: string | null | undefined;
    readonly yinYangLabelVi?: string | null | undefined;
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
      readonly isLeapMonth?: boolean | null | undefined;
    } | undefined;
    readonly pillars?: {
      readonly lunarYearPillar?: {
        readonly stemVi?: string | undefined;
        readonly labelVi?: string | undefined;
      } | undefined;
    } | undefined;
  } | undefined;
  readonly expertReport?: {
    readonly mode?: string | undefined;
  } | undefined;
  readonly bazi?: (TopicBaziInput & {
    readonly pillars: readonly (TopicBaziInput['pillars'][number] & {
      readonly napAmVi?: string | undefined;
    })[];
  }) | undefined;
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

/**
 * Builds the zero-PII ReadingDocumentV2 directly from a computed server bundle
 * and precomputed grounded readings map (single server source of truth for all
 * 4 Web reading surfaces).
 */
export function buildReadingDocumentForBundle(
  bundle: BundleForEvidenceInput | Record<string, unknown>,
  precomputedReadings?: GroundedReadingsBundleMap,
  options?: {
    readonly hourCertaintyMode?: HourCertaintyMode | undefined;
    readonly targetYear?: number | undefined;
  },
): ReadingDocumentV2 {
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
  const lunarYearStemVi =
    typeof rawStem === 'string' && VALID_HEAVENLY_STEMS.has(rawStem) ? rawStem : undefined;
  const lunarYearCanChiVi =
    typeof b.temporal?.pillars?.lunarYearPillar?.labelVi === 'string'
      ? b.temporal.pillars.lunarYearPillar.labelVi
      : undefined;
  const effMonth = b.temporal?.lunarActive?.effectiveLunarMonth ?? b.temporal?.lunarActive?.lunarMonth;
  const calMonth = b.temporal?.lunarActive?.lunarMonth;
  const lunarMonth = typeof effMonth === 'number' && Number.isInteger(effMonth) ? effMonth : undefined;
  const calendarLunarMonth =
    typeof calMonth === 'number' && Number.isInteger(calMonth) ? calMonth : lunarMonth;
  const isLeapMonth = Boolean(b.temporal?.lunarActive?.isLeapMonth);
  const lunarSeasonVi = deriveLunarSeasonVi(lunarMonth);

  const shichenBranchVi =
    hourKnown &&
    typeof b.effectiveShichenBranch === 'number' &&
    Number.isInteger(b.effectiveShichenBranch) &&
    b.effectiveShichenBranch >= 0 &&
    b.effectiveShichenBranch < SHICHEN_BRANCHES.length
      ? SHICHEN_BRANCHES[b.effectiveShichenBranch]
      : undefined;

  const rawAnnual = sheet?.luuNienSummary;
  const targetYear =
    options?.targetYear ??
    (typeof rawAnnual?.targetYear === 'number' && Number.isInteger(rawAnnual.targetYear)
      ? rawAnnual.targetYear
      : typeof b.bazi?.luuNien?.targetYear === 'number'
        ? b.bazi.luuNien.targetYear
        : new Date().getUTCFullYear());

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

  const baziPillarsMeta: readonly ReadingDocumentPillarMeta[] | undefined = b.bazi?.pillars?.map((p) => {
    const napAm = 'napAmVi' in p && typeof p.napAmVi === 'string' ? p.napAmVi : undefined;
    return {
      roleVi: p.roleVi,
      stemVi: p.stemVi,
      branchVi: p.branchVi,
      ...(napAm ? { napAmVi: napAm } : {}),
    };
  });

  return buildReadingDocumentV2({
    silo: normalizeSilo(sheet?.silo),
    hourKnown,
    hourCertaintyMode,
    targetYear,
    palacesByBranch: hourKnown ? palaces : [],
    ...(hourKnown && typeof sheet?.menhBranch === 'number' ? { menhBranch: sheet.menhBranch } : {}),
    ...(hourKnown && typeof sheet?.thanBranch === 'number' ? { thanBranch: sheet.thanBranch } : {}),
    ...(typeof sheet?.cucNameVi === 'string' ? { cucNameVi: sheet.cucNameVi } : {}),
    ...(typeof sheet?.menhCucRelationVi === 'string' ? { menhCucRelationVi: sheet.menhCucRelationVi } : {}),
    ...(typeof sheet?.amDuongLyVi === 'string' ? { amDuongLyVi: sheet.amDuongLyVi } : {}),
    ...(typeof sheet?.yinYangLabelVi === 'string' ? { yinYangLabelVi: sheet.yinYangLabelVi } : {}),
    ...(typeof sheet?.napAmVi === 'string' ? { napAmVi: sheet.napAmVi } : {}),
    ...(hourKnown && lunarYearStemVi ? { lunarYearStemVi } : {}),
    ...(lunarYearCanChiVi ? { lunarYearCanChiVi } : {}),
    ...(lunarMonth !== undefined ? { lunarMonth } : {}),
    ...(calendarLunarMonth !== undefined ? { calendarLunarMonth } : {}),
    isLeapMonth,
    ...(lunarSeasonVi ? { lunarSeasonVi } : {}),
    ...(shichenBranchVi ? { shichenBranchVi } : {}),
    ...(annual ? { annual } : {}),
    ...(safeBazi ? { bazi: safeBazi } : {}),
    ...(baziPillarsMeta ? { baziPillarsMeta } : {}),
    ...(precomputedReadings ? { precomputedReadings } : {}),
  });
}
