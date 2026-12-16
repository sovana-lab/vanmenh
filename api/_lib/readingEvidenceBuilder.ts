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
import type {
  ChapterChartEvidenceInput,
  ReadingChapterId,
  ReadingChartMetaInput,
  ReadingDocumentV2,
  ReadingPalaceAgeMeta,
  ReadingPalaceSnapshot,
  ReadingSihuaTransformInput,
  ReadingTamPhuongSnapshot,
  ReadingTimingContextInput,
} from '../../shared/contracts/readingDocument.js';
import { formatStarLabel } from '../../shared/engine/helpers/palaceHelpers.js';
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

export type BundlePalaceForEvidence = TopicPalaceInput & {
  readonly stemVi?: string | null | undefined;
  readonly daiHanStartAge?: number | null | undefined;
  readonly daiHanEndAge?: number | null | undefined;
};

interface RawBundleSihuaItem {
  readonly transform?: string | null | undefined;
  readonly transformVi?: string | null | undefined;
  readonly starName?: string | null | undefined;
  readonly branchIndex?: number | null | undefined;
  readonly branchVi?: string | null | undefined;
  readonly palaceName?: string | null | undefined;
}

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
    readonly menhChu?: string | null | undefined;
    readonly thanChu?: string | null | undefined;
    readonly palacesByBranch?: readonly BundlePalaceForEvidence[] | undefined;
    readonly luuNienSihua?: readonly RawBundleSihuaItem[] | undefined;
    readonly daiHanSihua?: {
      readonly palaceBranchIndex?: number | null | undefined;
      readonly palaceBranchVi?: string | null | undefined;
      readonly palaceName?: string | null | undefined;
      readonly stemVi?: string | null | undefined;
      readonly startAge?: number | null | undefined;
      readonly endAge?: number | null | undefined;
      readonly transforms?: readonly RawBundleSihuaItem[] | undefined;
    } | null | undefined;
    readonly daiHanCycles?: readonly {
      readonly branchIndex?: number | null | undefined;
      readonly branchVi?: string | null | undefined;
      readonly stemVi?: string | null | undefined;
      readonly palaceName?: string | null | undefined;
      readonly startAge?: number | null | undefined;
      readonly endAge?: number | null | undefined;
      readonly isCurrent?: boolean | undefined;
      readonly transforms?: readonly RawBundleSihuaItem[] | undefined;
    }[] | undefined;
    readonly luuNienSummary?: {
      readonly targetYear?: number | undefined;
      readonly yearCanChiVi?: string | undefined;
      readonly nominalAge?: number | null | undefined;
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
    readonly daiVanList?: readonly {
      readonly startAge?: number | undefined;
      readonly endAge?: number | undefined;
      readonly startYear?: number | undefined;
      readonly endYear?: number | undefined;
      readonly labelVi?: string | undefined;
      readonly tenGodVi?: string | undefined;
      readonly napAmVi?: string | undefined;
    }[] | undefined;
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

const NOTABLE_CAT_TINH = new Set([
  'Tả Phù',
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
  'Thiên Khôi',
  'Thiên Việt',
  'Lộc Tồn',
  'Thiên Mã',
  'Hóa Lộc',
  'Hóa Quyền',
  'Hóa Khoa',
]);

const NOTABLE_SAT_BAI_TINH = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Hóa Kỵ',
  'Thiên Hình',
]);

const POSITIVE_SIHUA = new Set(['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa']);

function pushUnique(list: string[], value: string): void {
  if (value && !list.includes(value)) list.push(value);
}

function isValidBranchIndex(idx: unknown): idx is number {
  return typeof idx === 'number' && Number.isInteger(idx) && idx >= 0 && idx < 12;
}

function isValidAge(age: unknown): age is number {
  return typeof age === 'number' && Number.isInteger(age) && age >= 0 && age <= 130;
}

function hasConfirmedAnnualTargetYear(
  rawAnnual: NonNullable<BundleForEvidenceInput['activeSheet']>['luuNienSummary'],
  expectedTargetYear: number,
): boolean {
  return (
    rawAnnual !== undefined &&
    typeof rawAnnual.targetYear === 'number' &&
    Number.isInteger(rawAnnual.targetYear) &&
    rawAnnual.targetYear === expectedTargetYear
  );
}

function extractSafeBazi(
  rawBazi: BundleForEvidenceInput['bazi'],
  hourKnown: boolean,
  expectedTargetYear?: number,
): TopicBaziInput | undefined {
  if (!rawBazi) return undefined;
  const luuNienMatchesYear =
    rawBazi.luuNien !== null &&
    rawBazi.luuNien !== undefined &&
    (expectedTargetYear === undefined ||
      (typeof rawBazi.luuNien.targetYear === 'number' &&
        Number.isInteger(rawBazi.luuNien.targetYear) &&
        rawBazi.luuNien.targetYear === expectedTargetYear));
  return {
    dayMasterStemVi: rawBazi.dayMasterStemVi,
    dayMasterElement: rawBazi.dayMasterElement,
    strengthClass: rawBazi.strengthClass,
    strengthLabelVi: rawBazi.strengthLabelVi,
    pillars: rawBazi.pillars,
    ...(Array.isArray(rawBazi.dieuHauGodsVi)
      ? {
          dieuHauGodsVi: rawBazi.dieuHauGodsVi.filter(
            (s): s is string => typeof s === 'string' && s.trim().length > 0,
          ),
        }
      : {}),
    ...(typeof rawBazi.dieuHauSummaryVi === 'string' && rawBazi.dieuHauSummaryVi.trim()
      ? { dieuHauSummaryVi: rawBazi.dieuHauSummaryVi.trim() }
      : {}),
    ...(hourKnown && luuNienMatchesYear && rawBazi.luuNien
      ? {
          luuNien: {
            targetYear: rawBazi.luuNien.targetYear,
            stemVi: rawBazi.luuNien.stemVi ?? rawBazi.luuNien.pillar?.stemVi,
            branchVi: rawBazi.luuNien.branchVi ?? rawBazi.luuNien.pillar?.branchVi,
            stemTenGod: rawBazi.luuNien.stemTenGod,
            hiddenStems: rawBazi.luuNien.hiddenStems,
          },
        }
      : {}),
  };
}

function normalizeSihuaList(
  items: readonly RawBundleSihuaItem[] | undefined,
  palacesByBranch: readonly BundlePalaceForEvidence[],
): ReadingSihuaTransformInput[] {
  if (!Array.isArray(items) || items.length === 0) return [];
  const out: ReadingSihuaTransformInput[] = [];
  for (const item of items) {
    const transformVi = (item.transformVi ?? item.transform ?? '').trim();
    const starName = (item.starName ?? '').trim();
    if (!transformVi || !starName) continue;
    const branchIndex = isValidBranchIndex(item.branchIndex) ? item.branchIndex : undefined;
    const palace =
      branchIndex !== undefined
        ? palacesByBranch.find((p) => p.branchIndex === branchIndex)
        : undefined;
    const branchVi =
      (typeof item.branchVi === 'string' && item.branchVi.trim()) ||
      palace?.branchVi ||
      (branchIndex !== undefined ? SHICHEN_BRANCHES[branchIndex] : undefined);
    const palaceName =
      (typeof item.palaceName === 'string' && item.palaceName.trim()) ||
      palace?.palaceName;
    out.push({
      transformVi,
      starName,
      ...(branchIndex !== undefined ? { branchIndex } : {}),
      ...(branchVi ? { branchVi } : {}),
      ...(palaceName ? { palaceName } : {}),
    });
  }
  return out;
}

function extractPalaceSnapshot(palace: BundlePalaceForEvidence): ReadingPalaceSnapshot {
  const isVcd = Boolean(palace.voChinhDieu || palace.majorStars.length === 0);
  // Strictly distinguish direct resident major stars vs Vô Chính Diệu borrowed stars.
  // NEVER promote borrowedMajorStars into directMajorStarsVi.
  const directMajorStarsVi = isVcd
    ? []
    : palace.majorStars.map(formatStarLabel);
  const borrowedMajorStarsVi = isVcd
    ? palace.borrowedMajorStars.map(formatStarLabel)
    : [];

  const catTinhVi: string[] = [];
  const satBaiTinhVi: string[] = [];
  const sihuaStarsVi: string[] = [];

  for (const star of [...palace.majorStars, ...palace.minorStars]) {
    const label = formatStarLabel(star);
    if (star.sihuaTransform) {
      pushUnique(sihuaStarsVi, `${star.name} (${star.sihuaTransform})`);
      if (POSITIVE_SIHUA.has(star.sihuaTransform)) {
        pushUnique(catTinhVi, label);
      } else if (star.sihuaTransform === 'Hóa Kỵ') {
        pushUnique(satBaiTinhVi, label);
      }
    }
    if (NOTABLE_CAT_TINH.has(star.name)) {
      pushUnique(catTinhVi, label);
    }
    if (NOTABLE_SAT_BAI_TINH.has(star.name)) {
      pushUnique(satBaiTinhVi, label);
    }
  }
  if (palace.tuanTrung) pushUnique(satBaiTinhVi, 'Tuần Trung');
  if (palace.trietLo) pushUnique(satBaiTinhVi, 'Triệt Lộ');

  return {
    branchIndex: palace.branchIndex,
    branchVi: palace.branchVi,
    palaceName: palace.palaceName,
    ...(palace.isMenh ? { isMenh: true } : {}),
    ...(palace.isThan ? { isThan: true } : {}),
    voChinhDieu: isVcd,
    tuanTrung: Boolean(palace.tuanTrung),
    trietLo: Boolean(palace.trietLo),
    directMajorStarsVi,
    borrowedMajorStarsVi,
    catTinhVi,
    satBaiTinhVi,
    sihuaStarsVi,
    ...(palace.trangSinhLabel ? { trangSinhLabel: palace.trangSinhLabel } : {}),
    ...(palace.thaiTueLabel ? { thaiTueLabel: palace.thaiTueLabel } : {}),
    ...(isValidAge(palace.daiHanStartAge) ? { daiHanStartAge: palace.daiHanStartAge } : {}),
    ...(isValidAge(palace.daiHanEndAge) ? { daiHanEndAge: palace.daiHanEndAge } : {}),
  };
}

function extractTamPhuongSnapshot(
  focusPalace: BundlePalaceForEvidence,
  palacesByBranch: readonly BundlePalaceForEvidence[],
): ReadingTamPhuongSnapshot {
  const b = ((focusPalace.branchIndex % 12) + 12) % 12;
  const oppositeBranchIndex = (b + 6) % 12;
  const triadBranchIndices: readonly [number, number] = [(b + 4) % 12, (b + 8) % 12];

  const byBranch = new Map<number, BundlePalaceForEvidence>();
  for (const p of palacesByBranch) {
    byBranch.set(((p.branchIndex % 12) + 12) % 12, p);
  }

  const oppPalace = byBranch.get(oppositeBranchIndex);
  const opposite = oppPalace ? extractPalaceSnapshot(oppPalace) : undefined;
  const triads: ReadingPalaceSnapshot[] = [];
  for (const tb of triadBranchIndices) {
    const tp = byBranch.get(tb);
    if (tp) triads.push(extractPalaceSnapshot(tp));
  }

  const catTinhVi: string[] = [];
  const satBaiTinhVi: string[] = [];
  const sihuaStarsVi: string[] = [];
  for (const snap of [opposite, ...triads].filter((x): x is ReadingPalaceSnapshot => Boolean(x))) {
    for (const s of snap.catTinhVi) pushUnique(catTinhVi, `${s} [${snap.palaceName}]`);
    for (const s of snap.satBaiTinhVi) pushUnique(satBaiTinhVi, `${s} [${snap.palaceName}]`);
    for (const s of snap.sihuaStarsVi) pushUnique(sihuaStarsVi, `${s} [${snap.palaceName}]`);
  }

  return {
    focusBranchIndex: b,
    oppositeBranchIndex,
    triadBranchIndices,
    ...(opposite ? { opposite } : {}),
    triads,
    catTinhVi,
    satBaiTinhVi,
    sihuaStarsVi,
  };
}

function extractTimingContext(
  b: BundleForEvidenceInput,
  hourKnown: boolean,
  targetYear: number,
  palaces: readonly BundlePalaceForEvidence[],
): ReadingTimingContextInput | undefined {
  if (!hourKnown || palaces.length !== 12) return undefined;
  const sheet = b.activeSheet;
  const rawAnnual = sheet?.luuNienSummary;
  // Require a confirmed matching annual targetYear so undated or mismatched
  // annual/Đại Hạn placements are never mislabeled as targetYear.
  if (!hasConfirmedAnnualTargetYear(rawAnnual, targetYear)) {
    return undefined;
  }

  const rawDhSihua = sheet?.daiHanSihua;
  const cycles = Array.isArray(sheet?.daiHanCycles) ? sheet.daiHanCycles : [];
  const currentCycle = cycles.find((c) => c.isCurrent);

  // Resolve ONE canonical active Đại Hạn branch first, then derive age/name/sihua strictly from it.
  const daiHanPalaceBranch = isValidBranchIndex(rawAnnual?.activeDaiHanPalaceBranch)
    ? rawAnnual.activeDaiHanPalaceBranch
    : isValidBranchIndex(rawDhSihua?.palaceBranchIndex)
      ? rawDhSihua.palaceBranchIndex
      : isValidBranchIndex(currentCycle?.branchIndex)
        ? currentCycle.branchIndex
        : null;

  const dhPalace =
    daiHanPalaceBranch !== null
      ? palaces.find((p) => p.branchIndex === daiHanPalaceBranch)
      : undefined;
  const alignedDhSihua = (() => {
    if (daiHanPalaceBranch === null || !rawDhSihua) return undefined;
    if (isValidBranchIndex(rawDhSihua.palaceBranchIndex)) {
      return rawDhSihua.palaceBranchIndex === daiHanPalaceBranch ? rawDhSihua : undefined;
    }
    if (!dhPalace) return undefined;
    const name = typeof rawDhSihua.palaceName === 'string' ? rawDhSihua.palaceName.trim() : '';
    const branchVi =
      typeof rawDhSihua.palaceBranchVi === 'string' ? rawDhSihua.palaceBranchVi.trim() : '';
    if (!name && !branchVi) return undefined;
    if (name && name !== dhPalace.palaceName) return undefined;
    if (branchVi && branchVi !== dhPalace.branchVi) return undefined;
    return rawDhSihua;
  })();
  const alignedCycle =
    daiHanPalaceBranch !== null
      ? cycles.find((c) => c.branchIndex === daiHanPalaceBranch)
      : undefined;

  const daiHanStartAge = isValidAge(alignedDhSihua?.startAge)
    ? alignedDhSihua.startAge
    : isValidAge(alignedCycle?.startAge)
      ? alignedCycle.startAge
      : isValidAge(dhPalace?.daiHanStartAge)
        ? dhPalace.daiHanStartAge
        : undefined;

  const daiHanEndAge = isValidAge(alignedDhSihua?.endAge)
    ? alignedDhSihua.endAge
    : isValidAge(alignedCycle?.endAge)
      ? alignedCycle.endAge
      : isValidAge(dhPalace?.daiHanEndAge)
        ? dhPalace.daiHanEndAge
        : undefined;

  const daiHanSihua = normalizeSihuaList(
    alignedDhSihua?.transforms ?? alignedCycle?.transforms,
    palaces,
  );
  const luuNienSihua = normalizeSihuaList(sheet?.luuNienSihua, palaces);

  const nominalAge = isValidAge(rawAnnual?.nominalAge) ? rawAnnual.nominalAge : undefined;
  const daiHanPalaceName =
    (typeof alignedDhSihua?.palaceName === 'string' && alignedDhSihua.palaceName.trim()) ||
    dhPalace?.palaceName ||
    (typeof alignedCycle?.palaceName === 'string' ? alignedCycle.palaceName.trim() : undefined);
  const daiHanBranchVi =
    (typeof alignedDhSihua?.palaceBranchVi === 'string' && alignedDhSihua.palaceBranchVi.trim()) ||
    dhPalace?.branchVi ||
    (daiHanPalaceBranch !== null ? SHICHEN_BRANCHES[daiHanPalaceBranch] : undefined);
  const daiHanStemVi =
    (typeof alignedDhSihua?.stemVi === 'string' && alignedDhSihua.stemVi.trim()) ||
    (typeof dhPalace?.stemVi === 'string' && dhPalace.stemVi.trim()) ||
    (typeof alignedCycle?.stemVi === 'string' && alignedCycle.stemVi.trim()) ||
    undefined;

  let activeBaziDaiVanVi: string | undefined;
  const daiVanList = Array.isArray(b.bazi?.daiVanList) ? b.bazi.daiVanList : [];
  // Prefer explicit calendar year range across the entire list before falling back to nominalAge.
  const matchedByYear = daiVanList.find(
    (dv) =>
      typeof dv.startYear === 'number' &&
      typeof dv.endYear === 'number' &&
      targetYear >= dv.startYear &&
      targetYear <= dv.endYear,
  );
  const matchedDaiVan =
    matchedByYear ??
    (nominalAge !== undefined
      ? daiVanList.find(
          (dv) =>
            isValidAge(dv.startAge) &&
            isValidAge(dv.endAge) &&
            nominalAge >= dv.startAge &&
            nominalAge <= dv.endAge,
        )
      : undefined);
  if (matchedDaiVan?.labelVi) {
    const parts = [matchedDaiVan.labelVi.trim()];
    if (matchedDaiVan.tenGodVi) parts.push(matchedDaiVan.tenGodVi.trim());
    const ageTag =
      isValidAge(matchedDaiVan.startAge) && isValidAge(matchedDaiVan.endAge)
        ? ` (${matchedDaiVan.startAge}–${matchedDaiVan.endAge} tuổi)`
        : '';
    activeBaziDaiVanVi = `${parts.join(' · ')}${ageTag}`;
  }

  const luuNienPalaceBranch = isValidBranchIndex(rawAnnual?.luuNienPalaceBranch)
    ? rawAnnual.luuNienPalaceBranch
    : null;
  const tieuHanPalaceBranch = isValidBranchIndex(rawAnnual?.tieuHanPalaceBranch)
    ? rawAnnual.tieuHanPalaceBranch
    : null;

  return {
    targetYear,
    ...(typeof rawAnnual?.yearCanChiVi === 'string' ? { yearCanChiVi: rawAnnual.yearCanChiVi } : {}),
    ...(nominalAge !== undefined ? { nominalAge } : {}),
    ...(daiHanStartAge !== undefined ? { daiHanStartAge } : {}),
    ...(daiHanEndAge !== undefined ? { daiHanEndAge } : {}),
    daiHanPalaceBranch,
    ...(daiHanPalaceName ? { daiHanPalaceName } : {}),
    ...(daiHanBranchVi ? { daiHanBranchVi } : {}),
    ...(daiHanStemVi ? { daiHanStemVi } : {}),
    ...(daiHanSihua.length > 0 ? { daiHanSihua } : {}),
    luuNienPalaceBranch,
    tieuHanPalaceBranch,
    ...(luuNienSihua.length > 0 ? { luuNienSihua } : {}),
    ...(activeBaziDaiVanVi ? { activeBaziDaiVanVi } : {}),
  };
}

function extractPalaceAgeByBranch(
  palaces: readonly BundlePalaceForEvidence[],
  hourKnown: boolean,
): Readonly<Record<number, ReadingPalaceAgeMeta>> | undefined {
  if (!hourKnown || palaces.length !== 12) return undefined;
  const out: Record<number, ReadingPalaceAgeMeta> = {};
  for (const p of palaces) {
    const hasAge = isValidAge(p.daiHanStartAge) || isValidAge(p.daiHanEndAge);
    const hasStem = typeof p.stemVi === 'string' && p.stemVi.trim().length > 0;
    if (!hasAge && !hasStem) continue;
    out[p.branchIndex] = {
      branchIndex: p.branchIndex,
      ...(hasStem ? { stemVi: p.stemVi!.trim() } : {}),
      ...(isValidAge(p.daiHanStartAge) ? { daiHanStartAge: p.daiHanStartAge } : {}),
      ...(isValidAge(p.daiHanEndAge) ? { daiHanEndAge: p.daiHanEndAge } : {}),
    };
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * Extracts deterministic, zero-PII chapter-level palace & Tam Phương Tứ Chính
 * evidence from a computed bundle for all 6 chapters (including cultural-only
 * factual placements for Tật Ách — zero II.11 rules, zero medical claims).
 * Returns an empty map when hourKnown === false.
 */
export function buildChapterEvidenceMapForBundle(
  bundle: BundleForEvidenceInput | Record<string, unknown>,
  options?: { readonly targetYear?: number | undefined },
): Readonly<Partial<Record<ReadingChapterId, ChapterChartEvidenceInput>>> {
  const b = bundle as BundleForEvidenceInput;
  const sheet = b.activeSheet;
  const palaces = Array.isArray(sheet?.palacesByBranch) ? sheet.palacesByBranch : [];
  const hourKnown =
    b.effectiveShichenBranch !== null &&
    b.effectiveShichenBranch !== undefined &&
    !sheet?.isInvariantMasked &&
    b.expertReport?.mode !== 'INVARIANT_ONLY' &&
    palaces.length === 12;

  if (!hourKnown) return {};

  const byName = (name: string) => palaces.find((p) => p.palaceName === name);
  const byBranch = (idx: number | null | undefined) =>
    isValidBranchIndex(idx) ? palaces.find((p) => p.branchIndex === idx) : undefined;

  const menh =
    palaces.find((p) => p.isMenh && p.palaceName === 'Mệnh') ??
    byBranch(sheet?.menhBranch) ??
    byName('Mệnh');
  const than = palaces.find((p) => p.isThan) ?? byBranch(sheet?.thanBranch);
  const phucDuc = byName('Phúc Đức');
  const quanLoc = byName('Quan Lộc');
  const taiBach = byName('Tài Bạch');
  const dienTrach = byName('Điền Trạch');
  const phuThe = byName('Phu Thê');
  const thienDi = byName('Thiên Di');
  const tatAch = byName('Tật Ách');
  const phuMau = byName('Phụ Mẫu');
  const huynhDe = byName('Huynh Đệ');

  const rawAnnual = sheet?.luuNienSummary;
  const annualConfirmed =
    options?.targetYear !== undefined
      ? hasConfirmedAnnualTargetYear(rawAnnual, options.targetYear)
      : rawAnnual !== undefined &&
        typeof rawAnnual.targetYear === 'number' &&
        Number.isInteger(rawAnnual.targetYear);
  const dhPalace = annualConfirmed
    ? byBranch(
        isValidBranchIndex(rawAnnual?.activeDaiHanPalaceBranch)
          ? rawAnnual.activeDaiHanPalaceBranch
          : sheet?.daiHanSihua?.palaceBranchIndex,
      )
    : undefined;
  const thPalace = annualConfirmed ? byBranch(rawAnnual?.tieuHanPalaceBranch) : undefined;
  const lnPalace = annualConfirmed ? byBranch(rawAnnual?.luuNienPalaceBranch) : undefined;

  const uniquePalaces = (list: readonly (BundlePalaceForEvidence | undefined)[]) => {
    const seen = new Set<number>();
    const out: BundlePalaceForEvidence[] = [];
    for (const item of list) {
      if (!item || seen.has(item.branchIndex)) continue;
      seen.add(item.branchIndex);
      out.push(item);
    }
    return out;
  };

  const makeEntry = (
    chapterId: ReadingChapterId,
    primaries: readonly (BundlePalaceForEvidence | undefined)[],
    companions: readonly (BundlePalaceForEvidence | undefined)[],
    focusForTamPhuong?: BundlePalaceForEvidence,
  ): ChapterChartEvidenceInput => {
    const pList = uniquePalaces(primaries);
    const pBranches = new Set(pList.map((p) => p.branchIndex));
    const cList = uniquePalaces(companions).filter((c) => !pBranches.has(c.branchIndex));
    const anchor = focusForTamPhuong ?? pList[0];
    return {
      chapterId,
      primaryPalaces: pList.map(extractPalaceSnapshot),
      companionPalaces: cList.map(extractPalaceSnapshot),
      ...(anchor ? { tamPhuong: extractTamPhuongSnapshot(anchor, palaces) } : {}),
    };
  };

  return {
    'ban-than': makeEntry('ban-than', [menh, phucDuc], [than, thienDi, quanLoc, taiBach], menh),
    nghe: makeEntry('nghe', [quanLoc], [menh, taiBach, thienDi], quanLoc),
    'tai-dien': makeEntry('tai-dien', [taiBach, dienTrach], [phucDuc, quanLoc, menh], taiBach),
    'tinh-cam': makeEntry('tinh-cam', [phuThe], [phucDuc, quanLoc, thienDi], phuThe),
    // Tật Ách strictly carries factual palace & Tam Phương star placement only — zero II.11/medical rules.
    'tat-ach': makeEntry('tat-ach', [tatAch], [phuMau, huynhDe, dienTrach], tatAch),
    'theo-nam': makeEntry(
      'theo-nam',
      [dhPalace, thPalace, lnPalace],
      [menh],
      dhPalace ?? thPalace ?? lnPalace,
    ),
  };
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
          luuNienPalaceBranch: isValidBranchIndex(rawAnnual.luuNienPalaceBranch)
            ? rawAnnual.luuNienPalaceBranch
            : null,
          tieuHanPalaceBranch: isValidBranchIndex(rawAnnual.tieuHanPalaceBranch)
            ? rawAnnual.tieuHanPalaceBranch
            : null,
          activeDaiHanPalaceBranch: isValidBranchIndex(rawAnnual.activeDaiHanPalaceBranch)
            ? rawAnnual.activeDaiHanPalaceBranch
            : null,
        }
      : undefined;

  const safeBazi = extractSafeBazi(b.bazi, hourKnown);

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

  const annualMatchesTargetYear = hasConfirmedAnnualTargetYear(rawAnnual, targetYear);

  const annual: TopicAnnualInput | undefined =
    hourKnown && annualMatchesTargetYear && rawAnnual
      ? {
          targetYear: rawAnnual.targetYear!,
          ...(typeof rawAnnual.yearCanChiVi === 'string' ? { yearCanChiVi: rawAnnual.yearCanChiVi } : {}),
          luuNienPalaceBranch: isValidBranchIndex(rawAnnual.luuNienPalaceBranch)
            ? rawAnnual.luuNienPalaceBranch
            : null,
          tieuHanPalaceBranch: isValidBranchIndex(rawAnnual.tieuHanPalaceBranch)
            ? rawAnnual.tieuHanPalaceBranch
            : null,
          activeDaiHanPalaceBranch: isValidBranchIndex(rawAnnual.activeDaiHanPalaceBranch)
            ? rawAnnual.activeDaiHanPalaceBranch
            : null,
        }
      : undefined;

  const safeBazi = extractSafeBazi(b.bazi, hourKnown, targetYear);

  const baziPillarsMeta: readonly ReadingDocumentPillarMeta[] | undefined = b.bazi?.pillars?.map((p) => {
    const napAm = 'napAmVi' in p && typeof p.napAmVi === 'string' ? p.napAmVi : undefined;
    return {
      roleVi: p.roleVi,
      stemVi: p.stemVi,
      branchVi: p.branchVi,
      ...(napAm ? { napAmVi: napAm } : {}),
    };
  });

  const timing = extractTimingContext(b, hourKnown, targetYear, palaces);
  const palaceAgeByBranch = extractPalaceAgeByBranch(palaces, hourKnown);
  const chapterEvidenceById = hourKnown
    ? buildChapterEvidenceMapForBundle(b, { targetYear })
    : undefined;
  const chartMeta: ReadingChartMetaInput = {
    ...(typeof sheet?.cucNameVi === 'string' ? { cucNameVi: sheet.cucNameVi } : {}),
    ...(typeof sheet?.menhCucRelationVi === 'string' ? { menhCucRelationVi: sheet.menhCucRelationVi } : {}),
    ...(typeof sheet?.amDuongLyVi === 'string' ? { amDuongLyVi: sheet.amDuongLyVi } : {}),
    ...(typeof sheet?.yinYangLabelVi === 'string' ? { yinYangLabelVi: sheet.yinYangLabelVi } : {}),
    ...(typeof sheet?.napAmVi === 'string' ? { napAmVi: sheet.napAmVi } : {}),
    ...(lunarSeasonVi ? { lunarSeasonVi } : {}),
    ...(hourKnown && typeof sheet?.menhChu === 'string' ? { menhChu: sheet.menhChu } : {}),
    ...(hourKnown && typeof sheet?.thanChu === 'string' ? { thanChu: sheet.thanChu } : {}),
  };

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
    ...(timing ? { timing } : {}),
    ...(Object.keys(chartMeta).length > 0 ? { chartMeta } : {}),
    ...(palaceAgeByBranch ? { palaceAgeByBranch } : {}),
    ...(chapterEvidenceById ? { chapterEvidenceById } : {}),
    ...(safeBazi ? { bazi: safeBazi } : {}),
    ...(baziPillarsMeta ? { baziPillarsMeta } : {}),
    ...(precomputedReadings ? { precomputedReadings } : {}),
  });
}
