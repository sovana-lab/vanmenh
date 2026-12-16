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
  ReadingBaziDaiVanInput,
  ReadingChapterId,
  ReadingChartMetaInput,
  ReadingDocumentV2,
  ReadingPalaceAgeMeta,
  ReadingPalaceSnapshot,
  ReadingSihuaTransformInput,
  ReadingTamPhuongSnapshot,
  ReadingTimingContextInput,
} from '../../shared/contracts/readingDocument.js';
import type { TopicStarInput } from '../../shared/engine/helpers/palaceHelpers.js';
import {
  buildTopicEvidencePacketCore,
  type BaziTopicEvaluator,
  type TopicAnnualInput,
  type TopicBaziInput,
  type TopicPalaceInput,
} from '../../shared/engine/composer/topicEvidenceCore.js';
import {
  buildReadingDocumentV2,
  type BacPhaiContextInput,
  type BacPhaiPhiTinhFlightInput,
  type BacPhaiSelfTransformInput,
  type ReadingDocumentPillarMeta,
  type SiloMatchedRuleInput,
} from '../../shared/engine/composer/readingDocumentBuilder.js';
import { lookupTanBienNapAm } from '../../shared/engine/rules/tanBienExpandedRules.js';

const SERVER_SILO_RULES_REGISTRY = new WeakMap<object, readonly SiloMatchedRuleInput[]>();

export function attachServerSiloMatchedRules(
  bundle: object,
  rules: readonly SiloMatchedRuleInput[],
): void {
  if (rules.length > 0) {
    SERVER_SILO_RULES_REGISTRY.set(bundle, rules);
  }
}

export function getServerSiloMatchedRules(
  bundle: unknown,
): readonly SiloMatchedRuleInput[] | undefined {
  if (!bundle || typeof bundle !== 'object') return undefined;
  return SERVER_SILO_RULES_REGISTRY.get(bundle);
}

interface RawTuHoaEntry {
  readonly transform?: string | null | undefined;
  readonly starName?: string | null | undefined;
}

interface RawCentripetalTuHoaEntry {
  readonly transform?: string | null | undefined;
  readonly starName?: string | null | undefined;
  readonly sourcePalaceName?: string | null | undefined;
}

interface RawPhiTinhFlight {
  readonly fromBranchIndex?: number | null | undefined;
  readonly fromPalaceName?: string | null | undefined;
  readonly fromStemVi?: string | null | undefined;
  readonly transform?: string | null | undefined;
  readonly starName?: string | null | undefined;
  readonly targetBranchIndex?: number | null | undefined;
  readonly targetBranchVi?: string | null | undefined;
  readonly targetPalaceName?: string | null | undefined;
  readonly oppositePalaceName?: string | null | undefined;
  readonly isSelfTransform?: boolean | undefined;
  readonly isXungMenh?: boolean | undefined;
  readonly isXungDoiCung?: boolean | undefined;
  readonly isNhapKho?: boolean | undefined;
  readonly isKhoLeaking?: boolean | undefined;
}

export type BundlePalaceForEvidence = TopicPalaceInput & {
  readonly stemVi?: string | null | undefined;
  readonly daiHanStartAge?: number | null | undefined;
  readonly daiHanEndAge?: number | null | undefined;
  readonly selfTransforms?: readonly RawTuHoaEntry[] | undefined;
  readonly centripetalTransforms?: readonly RawCentripetalTuHoaEntry[] | undefined;
  readonly oppositeOutwardTransforms?: readonly RawTuHoaEntry[] | undefined;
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
    readonly laiNhanCung?: {
      readonly primaryBranchIndex?: number | null | undefined;
      readonly primaryBranchVi?: string | null | undefined;
      readonly primaryPalaceName?: string | null | undefined;
      readonly stemVi?: string | null | undefined;
      readonly palaceGroup?: string | null | undefined;
      readonly isTuHoaOnLaiNhan?: boolean | undefined;
      readonly theDung?: {
        readonly noiCungFlightCount?: number | undefined;
        readonly ngoaiCungFlightCount?: number | undefined;
      } | undefined;
    } | null | undefined;
    readonly outboundPhiTinhByBranch?: readonly (readonly RawPhiTinhFlight[] | undefined)[] | undefined;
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
        readonly branchVi?: string | undefined;
        readonly branchIndex?: number | undefined;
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
    readonly phuUcDungThan?: {
      readonly method?: string | undefined;
      readonly dungThanElementVi?: string | undefined;
      readonly hyThanElementVi?: string | undefined;
      readonly kyThanElementsVi?: readonly string[] | undefined;
      readonly summaryVi?: string | undefined;
    } | null | undefined;
    readonly daiVanList?: readonly {
      readonly startAge?: number | undefined;
      readonly endAge?: number | undefined;
      readonly startYear?: number | undefined;
      readonly endYear?: number | undefined;
      readonly labelVi?: string | undefined;
      readonly stemVi?: string | undefined;
      readonly branchVi?: string | undefined;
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

const VALID_EARTHLY_BRANCHES: ReadonlySet<string> = new Set(SHICHEN_BRANCHES);

const FIVE_ELEMENTS_CYCLE = ['Mộc', 'Hỏa', 'Thổ', 'Kim', 'Thủy'] as const;
type BaziFiveElementVi = (typeof FIVE_ELEMENTS_CYCLE)[number];

const STEM_TO_ELEMENT_VI: Readonly<Record<string, BaziFiveElementVi>> = {
  Giáp: 'Mộc', Ất: 'Mộc',
  Bính: 'Hỏa', Đinh: 'Hỏa',
  Mậu: 'Thổ', Kỷ: 'Thổ',
  Canh: 'Kim', Tân: 'Kim',
  Nhâm: 'Thủy', Quý: 'Thủy',
};

function normalizeFiveElementVi(raw: unknown): BaziFiveElementVi | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return FIVE_ELEMENTS_CYCLE.find((el) => el === trimmed);
}

/**
 * Computes the classically exact Five-Element role of `dungEl` relative to Day Master `dmEl`:
 * - `tiết tú` is STRICTLY the child element (DM generates dungEl: Mộc→Hỏa, Hỏa→Thổ, Thổ→Kim, Kim→Thủy, Thủy→Mộc).
 * - `điều hòa và chế ước` is strictly the controller element (dungEl overcomes DM: Thủy→Hỏa, Hỏa→Kim, etc.).
 * - `sinh trợ` is the parent element (dungEl generates DM).
 * - `trợ lực` is the same element (Tỷ/Kiếp).
 * - `hao tiết` is the controlled element (Tài).
 */
function describePhuUcRoleVi(
  dmEl: BaziFiveElementVi | undefined,
  dungEl: BaziFiveElementVi,
  method?: string,
  strengthClass?: string | undefined,
  kyList: readonly BaziFiveElementVi[] = [],
): string {
  const dmIdx = dmEl ? FIVE_ELEMENTS_CYCLE.indexOf(dmEl) : -1;
  const dIdx = FIVE_ELEMENTS_CYCLE.indexOf(dungEl);
  const isChild = dmIdx >= 0 && (dmIdx + 1) % 5 === dIdx;
  const isParent = dmIdx >= 0 && (dIdx + 1) % 5 === dmIdx;
  const isSame = dmIdx >= 0 && dmIdx === dIdx;
  const isController = dmIdx >= 0 && (dIdx + 2) % 5 === dmIdx;
  const isControlled = dmIdx >= 0 && (dmIdx + 2) % 5 === dIdx;
  const isStrong = strengthClass === 'THAN_VUONG';

  if (method === 'THONG_QUAN') {
    const pair =
      dIdx >= 0
        ? ([FIVE_ELEMENTS_CYCLE[(dIdx + 4) % 5]!, FIVE_ELEMENTS_CYCLE[(dIdx + 1) % 5]!] as const)
        : null;
    const bridgeVi = pair
      ? `làm Dụng Thần thông quan giữa ${pair[0]} và ${pair[1]}`
      : 'làm Dụng Thần thông quan';
    if (isChild) {
      if (pair && kyList.includes(pair[1])) {
        return isStrong
          ? `chọn ${dungEl} làm Dụng Thần tiết tú khí ${dmEl} vượng và làm cầu thông quan dẫn truyền giữa ${pair[0]} và ${pair[1]} (hóa giải xung lực ${pair[0]}–${pair[1]} phản khắc khi thiếu ${dungEl}, đồng thời giữ tiết chế trước ${pair[1].toLowerCase()} khí quá vượng)`
          : `chọn ${dungEl} ${bridgeVi}, theo chiều ${dmEl} sinh ${dungEl} để dẫn truyền và hóa giải xung lực phản khắc mà vẫn tiết chế ${pair[1].toLowerCase()} khí`;
      }
      return isStrong
        ? `chọn ${dungEl} làm Dụng Thần tiết tú khí ${dmEl} vượng, đồng thời làm cầu thông quan giữa ${pair?.[0] ?? ''} và ${pair?.[1] ?? ''}`.replace(
            ', đồng thời làm cầu thông quan giữa  và ',
            ' và thông quan',
          )
        : `chọn ${dungEl} ${bridgeVi}, theo chiều ${dmEl} sinh ${dungEl} để điều hòa dòng khí`;
    }
    if (isParent) {
      return `chọn ${dungEl} ${bridgeVi}, theo chiều ${dungEl} sinh ${dmEl} để sinh trợ Nhật Chủ`;
    }
    return `chọn ${dungEl} ${bridgeVi} để điều hòa ngũ hành`;
  }
  if (isParent) return `chọn ${dungEl} theo chiều ${dungEl} sinh ${dmEl} làm Dụng Thần sinh trợ Nhật Chủ`;
  if (isSame) return `chọn ${dungEl} đồng hành làm Dụng Thần trợ lực cho Nhật Chủ`;
  if (isChild) {
    return isStrong
      ? `chọn ${dungEl} theo chiều ${dmEl} sinh ${dungEl} làm Dụng Thần tiết tú khí ${dmEl} vượng`
      : `chọn ${dungEl} theo chiều ${dmEl} sinh ${dungEl} làm Dụng Thần dẫn tiết và điều hòa khí cục`;
  }
  if (isController) return `chọn ${dungEl} làm Dụng Thần điều hòa và chế ${dmEl} khí`;
  if (isControlled) {
    return `chọn ${dungEl} hành Tài làm Dụng Thần hao tiết khí ${dmEl}${isStrong ? ' vượng' : ''}`;
  }
  return `chọn ${dungEl} làm Dụng Thần điều hòa Nhật Chủ`;
}

/**
 * Canonical 14 Chính tinh (Major Stars).
 * Strict taxonomy invariant: NO Chính tinh may EVER be classified into
 * Phụ tinh / Cát tinh (`catTinhVi`) or Sát/bại tinh (`satBaiTinhVi`), even
 * when carrying a Tứ Hóa transform (`Hóa Lộc/Quyền/Khoa/Kỵ`).
 */
const MAJOR_STAR_SET: ReadonlySet<string> = new Set([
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
]);

const SIHUA_ORDER = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'] as const;

/**
 * Verified Nam Phái Tứ Hóa table (matches `sovana-kernel` 1-to-1).
 * Used ONLY as a last-resort fallback for synthetic Nam Phái fixtures that
 * supply `palace.stemVi` without `activeSheet.daiHanSihua` or `daiHanCycles`.
 */
const NAM_PHAI_SIHUA_BY_STEM: Readonly<Record<string, readonly [string, string, string, string]>> = {
  Giáp: ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'],
  Ất: ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],
  Bính: ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'],
  Đinh: ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],
  Mậu: ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],
  Kỷ: ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],
  Canh: ['Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Thái Âm'],
  Tân: ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],
  Nhâm: ['Thiên Lương', 'Tử Vi', 'Thiên Phủ', 'Vũ Khúc'],
  Quý: ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],
};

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
]);

const NOTABLE_SAT_BAI_TINH = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Thiên Hình',
]);

/**
 * The 4 auxiliary stars belonging to the 18-core-star set of Bắc Phái Phi Tinh
 * (14 Chính tinh + Tả Phù/Tả Phụ, Hữu Bật, Văn Xương, Văn Khúc).
 */
const BAC_PHAI_CORE_MINOR_STARS = new Set([
  'Tả Phù',
  'Tả Phụ',
  'Hữu Bật',
  'Văn Xương',
  'Văn Khúc',
]);

/**
 * Stars that must never display `(Miếu)` or brightness labels in Toàn Thư prose.
 */
const NO_BRIGHTNESS_TOAN_THU_STARS = new Set([
  'Địa Không',
  'Địa Kiếp',
  'Lộc Tồn',
]);

type NormalizedSilo = 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';

function localizeBrightnessForSilo(
  raw: string | null | undefined,
  starName: string,
  silo: NormalizedSilo,
): string | undefined {
  if (silo === 'bac-phai-phi-tinh') return undefined;
  if (silo === 'toan-thu' && NO_BRIGHTNESS_TOAN_THU_STARS.has(starName)) return undefined;
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  switch (trimmed) {
    case 'M':
    case 'Miếu':
    case 'Miếu địa':
      return 'Miếu';
    case 'V':
    case 'Vượng':
    case 'Vượng địa':
      return 'Vượng';
    case 'D':
    case 'Đắc':
    case 'Đắc địa':
      return 'Đắc';
    case 'B':
    case 'Bình':
    case 'Bình hòa':
      return 'Bình';
    case 'H':
    case 'Hãm':
    case 'Hãm địa':
      return 'Hãm';
    case 'Bất':
    case 'Bất đắc':
    case 'Bất đắc địa':
      return 'Bất đắc địa';
    case 'Lợi':
    case 'Lợi địa':
      return 'Lợi địa';
    default:
      return trimmed;
  }
}

function formatStarLabelForSilo(star: TopicStarInput, silo: NormalizedSilo): string {
  const br = localizeBrightnessForSilo(star.brightness, star.name, silo);
  const parts = [br, star.sihuaTransform].filter(Boolean);
  return parts.length > 0 ? `${star.name} (${parts.join(', ')})` : star.name;
}

function normalizeSihuaTransformName(raw: string | null | undefined): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const t = raw.trim();
  if (!t) return undefined;
  if (t === 'Lộc' || t === 'Hóa Lộc') return 'Hóa Lộc';
  if (t === 'Quyền' || t === 'Hóa Quyền') return 'Hóa Quyền';
  if (t === 'Khoa' || t === 'Hóa Khoa') return 'Hóa Khoa';
  if (t === 'Kỵ' || t === 'Hóa Kỵ') return 'Hóa Kỵ';
  return t;
}

function extractLunarYearBranchVi(b: BundleForEvidenceInput): string | undefined {
  const pillar = b.temporal?.pillars?.lunarYearPillar;
  if (!pillar) return undefined;
  const parsed = parseCanChiLabel(pillar.labelVi, pillar.stemVi, pillar.branchVi);
  if (parsed.branchVi) return parsed.branchVi;
  if (isValidBranchIndex(pillar.branchIndex)) return SHICHEN_BRANCHES[pillar.branchIndex];
  return undefined;
}

/**
 * Tân Biên §8.29 canonical Phá Toái placement from lunar birth year branch:
 * - Tý(0)/Mão(3)/Ngọ(6)/Dậu(9) -> Tỵ (5)
 * - Sửu(1)/Thìn(4)/Mùi(7)/Tuất(10) -> Sửu (1)
 * - Dần(2)/Tỵ(5)/Thân(8)/Hợi(11) -> Dậu (9)
 */
function normalizeNamPhaiPhaToaiPalaces(
  palaces: readonly BundlePalaceForEvidence[],
  lunarYearBranchVi: string | undefined,
): readonly BundlePalaceForEvidence[] {
  if (!lunarYearBranchVi) return palaces;
  const yrIdx = SHICHEN_BRANCHES.indexOf(lunarYearBranchVi as (typeof SHICHEN_BRANCHES)[number]);
  if (yrIdx < 0) return palaces;
  const expectedIdx = ([5, 1, 9] as const)[yrIdx % 3];
  let existingStar: TopicStarInput | undefined;
  let alreadyCorrect = false;
  let hasMisplaced = false;
  for (const p of palaces) {
    const found = p.minorStars.find((s) => s.name === 'Phá Toái');
    if (found) {
      existingStar = found;
      if (p.branchIndex === expectedIdx) alreadyCorrect = true;
      else hasMisplaced = true;
    }
  }
  if (!existingStar || (alreadyCorrect && !hasMisplaced)) return palaces;
  return palaces.map((p) => {
    const filtered = p.minorStars.filter((s) => s.name !== 'Phá Toái');
    if (p.branchIndex === expectedIdx) {
      return { ...p, minorStars: [...filtered, existingStar!] };
    }
    return filtered.length !== p.minorStars.length ? { ...p, minorStars: filtered } : p;
  });
}

function sanitizePalacesForSilo(
  palaces: readonly BundlePalaceForEvidence[],
  silo: NormalizedSilo,
  lunarYearBranchVi: string | undefined,
): readonly BundlePalaceForEvidence[] {
  const basePalaces =
    silo === 'nam-phai' ? normalizeNamPhaiPhaToaiPalaces(palaces, lunarYearBranchVi) : palaces;

  const mapStar = (s: TopicStarInput): TopicStarInput => {
    const br = localizeBrightnessForSilo(s.brightness, s.name, silo);
    if (silo === 'bac-phai-phi-tinh' || (silo === 'toan-thu' && NO_BRIGHTNESS_TOAN_THU_STARS.has(s.name))) {
      return { ...s, brightness: null };
    }
    if (br !== s.brightness) {
      return { ...s, brightness: br ?? null };
    }
    return s;
  };

  if (silo === 'bac-phai-phi-tinh') {
    const mapBacPhaiStar = (s: TopicStarInput): TopicStarInput => ({
      ...s,
      name: s.name === 'Tả Phụ' ? 'Tả Phù' : s.name,
      brightness: null,
    });
    return basePalaces.map((p) => ({
      ...p,
      tuanTrung: false,
      trietLo: false,
      trangSinhLabel: null,
      thaiTueLabel: null,
      bacSyLabel: null,
      tamKhongTypes: [],
      luuDongTinh: [],
      majorStars: p.majorStars.map(mapBacPhaiStar),
      minorStars: p.minorStars
        .filter((s) => BAC_PHAI_CORE_MINOR_STARS.has(s.name) || Boolean(s.sihuaTransform))
        .map(mapBacPhaiStar),
      borrowedMajorStars: p.borrowedMajorStars.map(mapBacPhaiStar),
    }));
  }

  return basePalaces.map((p) => ({
    ...p,
    majorStars: p.majorStars.map(mapStar),
    minorStars: p.minorStars.map(mapStar),
    borrowedMajorStars: p.borrowedMajorStars.map(mapStar),
  }));
}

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

function parseCanChiLabel(
  labelVi?: string,
  explicitStem?: string,
  explicitBranch?: string,
): { readonly stemVi?: string; readonly branchVi?: string } {
  const tokens = typeof labelVi === 'string' ? labelVi.trim().split(/\s+/) : [];
  const rawStem = (explicitStem ?? tokens[0] ?? '').trim();
  const rawBranch = (explicitBranch ?? tokens[1] ?? '').trim();
  const stemVi = VALID_HEAVENLY_STEMS.has(rawStem) ? rawStem : undefined;
  const branchVi = VALID_EARTHLY_BRANCHES.has(rawBranch) ? rawBranch : undefined;
  return {
    ...(stemVi ? { stemVi } : {}),
    ...(branchVi ? { branchVi } : {}),
  };
}

interface RawDaiVanCandidate {
  readonly labelVi?: string | undefined;
  readonly stemVi?: string | undefined;
  readonly branchVi?: string | undefined;
  readonly startAge?: number | undefined;
  readonly endAge?: number | undefined;
  readonly startYear?: number | undefined;
  readonly endYear?: number | undefined;
  readonly tenGodVi?: string | undefined;
  readonly napAmVi?: string | undefined;
}

/**
 * CR #11 guard: if a Đại Vận cycle carries an explicit calendar year bound (`startYear` and/or
 * `endYear`) that excludes `expectedTargetYear`, never select it via `nominalAge` fallback.
 */
function isExcludedByExplicitYearRange(
  dv: { readonly startYear?: number | undefined; readonly endYear?: number | undefined } | null | undefined,
  expectedTargetYear?: number,
): boolean {
  if (!dv || expectedTargetYear === undefined) return false;
  const hasStart = typeof dv.startYear === 'number' && Number.isFinite(dv.startYear);
  const hasEnd = typeof dv.endYear === 'number' && Number.isFinite(dv.endYear);
  if (hasStart && expectedTargetYear < dv.startYear!) return true;
  if (hasEnd && expectedTargetYear > dv.endYear!) return true;
  return false;
}

interface ValidatedPhuUcProfile {
  readonly method?: string | undefined;
  readonly dungThanElementVi?: BaziFiveElementVi | undefined;
  readonly hyThanElementVi?: BaziFiveElementVi | undefined;
  readonly kyThanElementsVi?: readonly BaziFiveElementVi[] | undefined;
}

function extractActiveBaziDaiVan(
  rawBazi: BundleForEvidenceInput['bazi'],
  expectedTargetYear?: number,
  nominalAge?: number,
): { readonly activeDaiVan: ReadingBaziDaiVanInput; readonly activeBaziDaiVanVi: string } | undefined {
  if (!rawBazi) return undefined;
  const daiVanList = Array.isArray(rawBazi.daiVanList) ? rawBazi.daiVanList : [];
  // Prefer explicit calendar year range across the entire list before falling back to nominalAge.
  const matchedByYear =
    expectedTargetYear !== undefined
      ? daiVanList.find(
          (dv) =>
            typeof dv.startYear === 'number' &&
            typeof dv.endYear === 'number' &&
            expectedTargetYear >= dv.startYear &&
            expectedTargetYear <= dv.endYear,
        )
      : undefined;
  const matchedFromList =
    matchedByYear ??
    (isValidAge(nominalAge)
      ? daiVanList.find(
          (dv) =>
            !isExcludedByExplicitYearRange(dv, expectedTargetYear) &&
            isValidAge(dv.startAge) &&
            isValidAge(dv.endAge) &&
            nominalAge >= dv.startAge &&
            nominalAge <= dv.endAge,
        )
      : undefined);

  const lnMatchesYear =
    expectedTargetYear === undefined ||
    (typeof rawBazi.luuNien?.targetYear === 'number' &&
      Number.isInteger(rawBazi.luuNien.targetYear) &&
      rawBazi.luuNien.targetYear === expectedTargetYear);
  const rawLnActivePillar: RawDaiVanCandidate | undefined = lnMatchesYear
    ? (
        rawBazi.luuNien as
          | { readonly activeDaiVanPillar?: RawDaiVanCandidate }
          | null
          | undefined
      )?.activeDaiVanPillar
    : undefined;
  const lnActivePillar: RawDaiVanCandidate | undefined =
    rawLnActivePillar && !isExcludedByExplicitYearRange(rawLnActivePillar, expectedTargetYear)
      ? rawLnActivePillar
      : undefined;
  const rawYearAlignedActiveDaiVan: RawDaiVanCandidate | undefined = lnMatchesYear
    ? (rawBazi.activeDaiVan ?? undefined)
    : undefined;
  const yearAlignedActiveDaiVan: RawDaiVanCandidate | undefined =
    rawYearAlignedActiveDaiVan && !isExcludedByExplicitYearRange(rawYearAlignedActiveDaiVan, expectedTargetYear)
      ? rawYearAlignedActiveDaiVan
      : undefined;
  const source: RawDaiVanCandidate | undefined =
    matchedFromList ?? yearAlignedActiveDaiVan ?? lnActivePillar ?? undefined;
  const rawLabel = typeof source?.labelVi === 'string' ? source.labelVi.trim() : '';
  const { stemVi, branchVi } = parseCanChiLabel(rawLabel, source?.stemVi, source?.branchVi);
  const labelVi = rawLabel || (stemVi && branchVi ? `${stemVi} ${branchVi}` : '');
  if (!labelVi) return undefined;

  const startAge = isValidAge(source?.startAge) ? source.startAge : undefined;
  const endAge = isValidAge(source?.endAge) ? source.endAge : undefined;
  const tenGodVi = typeof source?.tenGodVi === 'string' && source.tenGodVi.trim() ? source.tenGodVi.trim() : undefined;
  const napAmVi = typeof source?.napAmVi === 'string' && source.napAmVi.trim() ? source.napAmVi.trim() : undefined;

  const activeDaiVan: ReadingBaziDaiVanInput = {
    labelVi,
    ...(stemVi ? { stemVi } : {}),
    ...(branchVi ? { branchVi } : {}),
    ...(startAge !== undefined ? { startAge } : {}),
    ...(endAge !== undefined ? { endAge } : {}),
    ...(tenGodVi ? { tenGodVi } : {}),
    ...(napAmVi ? { napAmVi } : {}),
  };

  const parts = [labelVi];
  if (tenGodVi) parts.push(tenGodVi);
  const ageTag = startAge !== undefined && endAge !== undefined ? ` (${startAge}–${endAge} tuổi)` : '';
  return {
    activeDaiVan,
    activeBaziDaiVanVi: `${parts.join(' · ')}${ageTag}`,
  };
}

function extractValidatedPhuUcProfile(
  rawBazi: BundleForEvidenceInput['bazi'],
): ValidatedPhuUcProfile | undefined {
  const raw = rawBazi?.phuUcDungThan;
  if (!raw) return undefined;
  const dungThanElementVi = normalizeFiveElementVi(raw.dungThanElementVi);
  const hyThanElementVi = normalizeFiveElementVi(raw.hyThanElementVi);
  const kyThanElementsVi = Array.isArray(raw.kyThanElementsVi)
    ? [...new Set(raw.kyThanElementsVi.map((x) => normalizeFiveElementVi(x)).filter((x): x is BaziFiveElementVi => Boolean(x)))]
    : [];
  const method = typeof raw.method === 'string' && raw.method.trim() ? raw.method.trim() : undefined;
  if (!dungThanElementVi && !hyThanElementVi && kyThanElementsVi.length === 0) return undefined;
  return {
    ...(method ? { method } : {}),
    ...(dungThanElementVi ? { dungThanElementVi } : {}),
    ...(hyThanElementVi ? { hyThanElementVi } : {}),
    ...(kyThanElementsVi.length > 0 ? { kyThanElementsVi } : {}),
  };
}

function extractBaziPhuUcDungThanVi(rawBazi: BundleForEvidenceInput['bazi']): string | undefined {
  if (!rawBazi) return undefined;
  const dmEl =
    normalizeFiveElementVi(rawBazi.dayMasterElement) ??
    (typeof rawBazi.dayMasterStemVi === 'string' ? STEM_TO_ELEMENT_VI[rawBazi.dayMasterStemVi.trim()] : undefined);

  // Prefer rebuilding deterministically from structured Phù Ức fields so Five-Element physics
  // (`tiết tú` strictly child Thực/Thương, `điều hòa và chế` strictly controller Quan/Sát) is always exact.
  const validated = extractValidatedPhuUcProfile(rawBazi);
  const dung = validated?.dungThanElementVi;
  const hy = validated?.hyThanElementVi;
  const kyList = validated?.kyThanElementsVi ?? [];
  if (dung) {
    const method = validated?.method;
    const roleVi = describePhuUcRoleVi(dmEl, dung, method, rawBazi.strengthClass, kyList);
    const strengthTag =
      rawBazi.strengthClass === 'THAN_VUONG'
        ? ' (Thân Vượng)'
        : rawBazi.strengthClass === 'THAN_NHUOC'
          ? ' (Thân Nhược)'
          : '';
    const prefix = method === 'THONG_QUAN' ? 'Thông Quan Phù Ức' : `Phù Ức${strengthTag}`;
    const hyTail = hy ? `, Hỷ Thần ${hy}` : '';
    const kyTail = kyList.length > 0 ? `; Kỵ Thần là ${kyList.join(', ')}` : '';
    return `${prefix}: ${roleVi}${hyTail}${kyTail}.`;
  }

  const rawFallback =
    typeof rawBazi.phuUcDungThan?.summaryVi === 'string' && rawBazi.phuUcDungThan.summaryVi.trim().length > 0
      ? rawBazi.phuUcDungThan.summaryVi.trim()
      : typeof rawBazi.phuUcDungThanVi === 'string' && rawBazi.phuUcDungThanVi.trim().length > 0
        ? rawBazi.phuUcDungThanVi.trim()
        : undefined;
  if (!rawFallback) {
    if (!hy && kyList.length === 0) return undefined;
    const parts: string[] = [];
    if (hy) parts.push(`Hỷ Thần ${hy}`);
    if (kyList.length > 0) parts.push(`Kỵ Thần là ${kyList.join(', ')}`);
    return `Phù Ức: ${parts.join('; ')}.`;
  }

  // Sanitize any legacy raw summary whose element physics mislabels non-child elements as `tiết tú`
  let sanitized = rawFallback;
  if (dmEl) {
    const dmIdx = FIVE_ELEMENTS_CYCLE.indexOf(dmEl);
    const isStrong = rawBazi.strengthClass === 'THAN_VUONG';
    sanitized = rawFallback.replace(
      /(Mộc|Hỏa|Thổ|Kim|Thủy)\s+(?:để\s+|làm\s+)?tiết\s+tú(?:\/hòa\s+khí\s+Nhật\s+Chủ)?/gi,
      (match, elRaw: string) => {
        const el = normalizeFiveElementVi(elRaw);
        if (!el) return match;
        const eIdx = FIVE_ELEMENTS_CYCLE.indexOf(el);
        if ((dmIdx + 1) % 5 === eIdx) {
          return isStrong ? match : `${el} để dẫn tiết và điều hòa dòng khí`;
        }
        if ((eIdx + 1) % 5 === dmIdx) return `${el} theo chiều ${el} sinh ${dmEl} để sinh trợ Nhật Chủ`;
        if (eIdx === dmIdx) return `${el} để trợ lực Nhật Chủ`;
        if ((eIdx + 2) % 5 === dmIdx) return `${el} để điều hòa và chế ${dmEl} khí`;
        if ((dmIdx + 2) % 5 === eIdx) return `${el} hành Tài để hao tiết khí ${dmEl}`;
        return `${el} để điều hòa Nhật Chủ`;
      },
    );
  }
  if (kyList.length > 0 && !/Kỵ\s+[Tt]hần/i.test(sanitized)) {
    sanitized = `${sanitized.replace(/\.+$/, '')}; Kỵ Thần là ${kyList.join(', ')}.`;
  }
  return sanitized;
}

function extractSafeBazi(
  rawBazi: BundleForEvidenceInput['bazi'],
  hourKnown: boolean,
  expectedTargetYear?: number,
  nominalAge?: number,
): TopicBaziInput | undefined {
  if (!rawBazi) return undefined;
  const luuNienMatchesYear =
    rawBazi.luuNien !== null &&
    rawBazi.luuNien !== undefined &&
    (expectedTargetYear === undefined ||
      (typeof rawBazi.luuNien.targetYear === 'number' &&
        Number.isInteger(rawBazi.luuNien.targetYear) &&
        rawBazi.luuNien.targetYear === expectedTargetYear));
  const allowBaziAgeFallback = expectedTargetYear === undefined || luuNienMatchesYear;
  const safeAge = isValidAge(nominalAge)
    ? nominalAge
    : allowBaziAgeFallback && isValidAge(rawBazi.nominalAge)
      ? rawBazi.nominalAge
      : undefined;
  const daiVanResult = hourKnown ? extractActiveBaziDaiVan(rawBazi, expectedTargetYear, safeAge) : undefined;
  const phuUcDungThanVi = hourKnown ? extractBaziPhuUcDungThanVi(rawBazi) : undefined;
  const phuUcDungThan = hourKnown ? extractValidatedPhuUcProfile(rawBazi) : undefined;

  const safeBazi: TopicBaziInput & { readonly phuUcDungThan?: ValidatedPhuUcProfile } = {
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
    ...(daiVanResult ? { activeDaiVan: daiVanResult.activeDaiVan } : {}),
    ...(phuUcDungThanVi ? { phuUcDungThanVi } : {}),
    ...(phuUcDungThan ? { phuUcDungThan } : {}),
    ...(safeAge !== undefined ? { nominalAge: safeAge } : {}),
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
  return safeBazi;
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

function extractBanMenhSihua(
  palacesByBranch: readonly BundlePalaceForEvidence[],
): ReadingSihuaTransformInput[] {
  const out: ReadingSihuaTransformInput[] = [];
  const seen = new Set<string>();
  for (const palace of palacesByBranch) {
    // Scan resident major & minor stars ONLY — never borrowedMajorStars.
    for (const star of [...palace.majorStars, ...palace.minorStars]) {
      const transformVi = typeof star.sihuaTransform === 'string' ? star.sihuaTransform.trim() : '';
      if (!transformVi) continue;
      const key = `${transformVi}|${star.name}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        transformVi,
        starName: star.name,
        branchIndex: palace.branchIndex,
        branchVi: palace.branchVi,
        palaceName: palace.palaceName,
      });
    }
  }
  const orderIndex = (t: string) => {
    const idx = SIHUA_ORDER.indexOf(t as (typeof SIHUA_ORDER)[number]);
    return idx === -1 ? 99 : idx;
  };
  return out.sort((a, b) => orderIndex(a.transformVi) - orderIndex(b.transformVi));
}

function computeNamPhaiSihuaForStem(
  stemVi: string | undefined,
  palacesByBranch: readonly BundlePalaceForEvidence[],
): ReadingSihuaTransformInput[] {
  if (!stemVi) return [];
  const tuple = NAM_PHAI_SIHUA_BY_STEM[stemVi];
  if (!tuple) return [];
  const out: ReadingSihuaTransformInput[] = [];
  tuple.forEach((starName, idx) => {
    const transformVi = SIHUA_ORDER[idx]!;
    const hostPalace = palacesByBranch.find(
      (p) =>
        p.majorStars.some((s) => s.name === starName) ||
        p.minorStars.some((s) => s.name === starName),
    );
    out.push({
      transformVi,
      starName,
      ...(hostPalace
        ? {
            branchIndex: hostPalace.branchIndex,
            branchVi: hostPalace.branchVi,
            palaceName: hostPalace.palaceName,
          }
        : {}),
    });
  });
  return out;
}

interface PalaceLayerSihuaIndex {
  readonly daiHanByBranch: ReadonlyMap<number, readonly string[]>;
  readonly luuNienByBranch: ReadonlyMap<number, readonly string[]>;
}

function indexLayerSihuaByBranch(
  daiHanSihua?: readonly ReadingSihuaTransformInput[],
  luuNienSihua?: readonly ReadingSihuaTransformInput[],
): PalaceLayerSihuaIndex {
  const buildMap = (items?: readonly ReadingSihuaTransformInput[]) => {
    const map = new Map<number, string[]>();
    if (!items) return map;
    for (const item of items) {
      if (!isValidBranchIndex(item.branchIndex)) continue;
      const list = map.get(item.branchIndex) ?? [];
      pushUnique(list, `${item.starName} (${item.transformVi})`);
      map.set(item.branchIndex, list);
    }
    return map;
  };
  return {
    daiHanByBranch: buildMap(daiHanSihua),
    luuNienByBranch: buildMap(luuNienSihua),
  };
}

function extractPalaceSnapshot(
  palace: BundlePalaceForEvidence,
  layerSihua?: PalaceLayerSihuaIndex,
  silo: NormalizedSilo = 'nam-phai',
): ReadingPalaceSnapshot {
  const isBacPhai = silo === 'bac-phai-phi-tinh';
  const isVcd = Boolean(palace.voChinhDieu || palace.majorStars.length === 0);
  // Strictly distinguish direct resident major stars vs Vô Chính Diệu borrowed stars.
  // NEVER promote borrowedMajorStars into directMajorStarsVi.
  const directMajorStarsVi = isVcd
    ? []
    : palace.majorStars.map((s) => formatStarLabelForSilo(s, silo));
  const borrowedMajorStarsVi = isVcd
    ? palace.borrowedMajorStars.map((s) => formatStarLabelForSilo(s, silo))
    : [];

  const catTinhVi: string[] = [];
  const satBaiTinhVi: string[] = [];
  const sihuaStarsVi: string[] = [];

  for (const star of [...palace.majorStars, ...palace.minorStars]) {
    // Preserve host star + transform pairing strictly inside `sihuaStarsVi`.
    // NEVER classify a Tứ Hóa transform or any of the 14 Chính tinh into
    // `catTinhVi` or `satBaiTinhVi`.
    if (star.sihuaTransform) {
      pushUnique(sihuaStarsVi, `${star.name} (${star.sihuaTransform})`);
    }
    if (MAJOR_STAR_SET.has(star.name)) {
      continue;
    }
    if (isBacPhai) {
      if (BAC_PHAI_CORE_MINOR_STARS.has(star.name)) {
        pushUnique(catTinhVi, formatStarLabelForSilo(star, silo));
      }
      continue;
    }
    const label = formatStarLabelForSilo(star, silo);
    if (NOTABLE_CAT_TINH.has(star.name) && star.sihuaTransform !== 'Hóa Kỵ') {
      pushUnique(catTinhVi, label);
    }
    if (NOTABLE_SAT_BAI_TINH.has(star.name)) {
      pushUnique(satBaiTinhVi, label);
    }
  }

  const stemVi = typeof palace.stemVi === 'string' && palace.stemVi.trim() ? palace.stemVi.trim() : undefined;
  const daiHanSihuaVi = layerSihua?.daiHanByBranch.get(palace.branchIndex);
  const luuNienSihuaVi = layerSihua?.luuNienByBranch.get(palace.branchIndex);

  return {
    branchIndex: palace.branchIndex,
    branchVi: palace.branchVi,
    ...(stemVi ? { stemVi } : {}),
    palaceName: palace.palaceName,
    ...(palace.isMenh ? { isMenh: true } : {}),
    ...(palace.isThan ? { isThan: true } : {}),
    voChinhDieu: isVcd,
    tuanTrung: isBacPhai ? false : Boolean(palace.tuanTrung),
    trietLo: isBacPhai ? false : Boolean(palace.trietLo),
    directMajorStarsVi,
    borrowedMajorStarsVi,
    catTinhVi,
    satBaiTinhVi,
    sihuaStarsVi,
    ...(daiHanSihuaVi && daiHanSihuaVi.length > 0 ? { daiHanSihuaVi } : {}),
    ...(luuNienSihuaVi && luuNienSihuaVi.length > 0 ? { luuNienSihuaVi } : {}),
    ...(!isBacPhai && palace.trangSinhLabel ? { trangSinhLabel: palace.trangSinhLabel } : {}),
    ...(!isBacPhai && palace.thaiTueLabel ? { thaiTueLabel: palace.thaiTueLabel } : {}),
    ...(isValidAge(palace.daiHanStartAge) ? { daiHanStartAge: palace.daiHanStartAge } : {}),
    ...(isValidAge(palace.daiHanEndAge) ? { daiHanEndAge: palace.daiHanEndAge } : {}),
  };
}

function extractTamPhuongSnapshot(
  focusPalace: BundlePalaceForEvidence,
  palacesByBranch: readonly BundlePalaceForEvidence[],
  layerSihua?: PalaceLayerSihuaIndex,
  silo: NormalizedSilo = 'nam-phai',
): ReadingTamPhuongSnapshot {
  const b = ((focusPalace.branchIndex % 12) + 12) % 12;
  const oppositeBranchIndex = (b + 6) % 12;
  const triadBranchIndices: readonly [number, number] = [(b + 4) % 12, (b + 8) % 12];

  const byBranch = new Map<number, BundlePalaceForEvidence>();
  for (const p of palacesByBranch) {
    byBranch.set(((p.branchIndex % 12) + 12) % 12, p);
  }

  const oppPalace = byBranch.get(oppositeBranchIndex);
  const opposite = oppPalace ? extractPalaceSnapshot(oppPalace, layerSihua, silo) : undefined;
  const triads: ReadingPalaceSnapshot[] = [];
  for (const tb of triadBranchIndices) {
    const tp = byBranch.get(tb);
    if (tp) triads.push(extractPalaceSnapshot(tp, layerSihua, silo));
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
  const dhPalaceStem =
    typeof dhPalace?.stemVi === 'string' && VALID_HEAVENLY_STEMS.has(dhPalace.stemVi.trim())
      ? dhPalace.stemVi.trim()
      : undefined;
  const alignedDhSihua = (() => {
    if (daiHanPalaceBranch === null || !rawDhSihua) return undefined;
    if (isValidBranchIndex(rawDhSihua.palaceBranchIndex)) {
      if (rawDhSihua.palaceBranchIndex !== daiHanPalaceBranch) return undefined;
    } else {
      if (!dhPalace) return undefined;
      const name = typeof rawDhSihua.palaceName === 'string' ? rawDhSihua.palaceName.trim() : '';
      const branchVi =
        typeof rawDhSihua.palaceBranchVi === 'string' ? rawDhSihua.palaceBranchVi.trim() : '';
      if (!name && !branchVi) return undefined;
      if (name && name !== dhPalace.palaceName) return undefined;
      if (branchVi && branchVi !== dhPalace.branchVi) return undefined;
    }
    const rawStem = typeof rawDhSihua.stemVi === 'string' ? rawDhSihua.stemVi.trim() : '';
    if (rawStem && dhPalaceStem && rawStem !== dhPalaceStem) {
      return undefined;
    }
    return rawDhSihua;
  })();
  const alignedCycle =
    daiHanPalaceBranch !== null
      ? cycles.find((c) => {
          if (c.branchIndex !== daiHanPalaceBranch) return false;
          const cStem = typeof c.stemVi === 'string' ? c.stemVi.trim() : '';
          if (cStem && dhPalaceStem && cStem !== dhPalaceStem) return false;
          return true;
        })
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

  const daiHanStemVi =
    (typeof alignedDhSihua?.stemVi === 'string' && alignedDhSihua.stemVi.trim()) ||
    dhPalaceStem ||
    (typeof alignedCycle?.stemVi === 'string' && alignedCycle.stemVi.trim()) ||
    undefined;

  // Strictly separate Bản Mệnh, Đại Hạn, and Lưu Niên Tứ Hóa.
  // NEVER fall back to natal or Lưu Niên Tứ Hóa when building `daiHanSihua`.
  const banMenhSihua = extractBanMenhSihua(palaces);
  const rawDaiHanSihua = normalizeSihuaList(
    alignedDhSihua?.transforms ?? alignedCycle?.transforms,
    palaces,
  );
  const daiHanSihua =
    rawDaiHanSihua.length > 0
      ? rawDaiHanSihua
      : normalizeSilo(sheet?.silo) === 'nam-phai' && daiHanStemVi
        ? computeNamPhaiSihuaForStem(daiHanStemVi, palaces)
        : [];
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

  const baziDaiVan = extractActiveBaziDaiVan(b.bazi, targetYear, nominalAge);
  const baziPhuUcDungThanVi = extractBaziPhuUcDungThanVi(b.bazi);

  const luuNienPalaceBranch = isValidBranchIndex(rawAnnual?.luuNienPalaceBranch)
    ? rawAnnual.luuNienPalaceBranch
    : null;
  const lnPalace =
    luuNienPalaceBranch !== null
      ? palaces.find((p) => p.branchIndex === luuNienPalaceBranch)
      : undefined;
  const isBacPhai = normalizeSilo(sheet?.silo) === 'bac-phai-phi-tinh';
  const tieuHanPalaceBranch =
    !isBacPhai && isValidBranchIndex(rawAnnual?.tieuHanPalaceBranch)
      ? rawAnnual.tieuHanPalaceBranch
      : null;
  const thPalace =
    tieuHanPalaceBranch !== null
      ? palaces.find((p) => p.branchIndex === tieuHanPalaceBranch)
      : undefined;

  return {
    targetYear,
    ...(typeof rawAnnual?.yearCanChiVi === 'string' ? { yearCanChiVi: rawAnnual.yearCanChiVi } : {}),
    ...(nominalAge !== undefined ? { nominalAge } : {}),
    ...(banMenhSihua.length > 0 ? { banMenhSihua } : {}),
    ...(daiHanStartAge !== undefined ? { daiHanStartAge } : {}),
    ...(daiHanEndAge !== undefined ? { daiHanEndAge } : {}),
    daiHanPalaceBranch,
    ...(daiHanPalaceName ? { daiHanPalaceName } : {}),
    ...(daiHanBranchVi ? { daiHanBranchVi } : {}),
    ...(daiHanStemVi ? { daiHanStemVi } : {}),
    ...(daiHanSihua.length > 0 ? { daiHanSihua } : {}),
    luuNienPalaceBranch,
    ...(lnPalace?.palaceName ? { luuNienPalaceName: lnPalace.palaceName } : {}),
    ...(lnPalace?.branchVi
      ? { luuNienBranchVi: lnPalace.branchVi }
      : luuNienPalaceBranch !== null
        ? { luuNienBranchVi: SHICHEN_BRANCHES[luuNienPalaceBranch] }
        : {}),
    tieuHanPalaceBranch,
    ...(thPalace?.palaceName ? { tieuHanPalaceName: thPalace.palaceName } : {}),
    ...(thPalace?.branchVi
      ? { tieuHanBranchVi: thPalace.branchVi }
      : tieuHanPalaceBranch !== null
        ? { tieuHanBranchVi: SHICHEN_BRANCHES[tieuHanPalaceBranch] }
        : {}),
    ...(luuNienSihua.length > 0 ? { luuNienSihua } : {}),
    ...(baziDaiVan ? { activeBaziDaiVanVi: baziDaiVan.activeBaziDaiVanVi, activeBaziDaiVan: baziDaiVan.activeDaiVan } : {}),
    ...(baziPhuUcDungThanVi ? { baziPhuUcDungThanVi } : {}),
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
  options?: {
    readonly targetYear?: number | undefined;
    readonly timing?: ReadingTimingContextInput | undefined;
  },
): Readonly<Partial<Record<ReadingChapterId, ChapterChartEvidenceInput>>> {
  const b = bundle as BundleForEvidenceInput;
  const sheet = b.activeSheet;
  const normalizedSilo = normalizeSilo(sheet?.silo);
  const rawPalaces = Array.isArray(sheet?.palacesByBranch) ? sheet.palacesByBranch : [];
  const hourKnown =
    b.effectiveShichenBranch !== null &&
    b.effectiveShichenBranch !== undefined &&
    !sheet?.isInvariantMasked &&
    b.expertReport?.mode !== 'INVARIANT_ONLY' &&
    rawPalaces.length === 12;

  if (!hourKnown) return {};

  const lunarYearBranchVi = extractLunarYearBranchVi(b);
  const palaces = sanitizePalacesForSilo(rawPalaces, normalizedSilo, lunarYearBranchVi);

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
  const resolvedTargetYear =
    options?.targetYear ??
    (typeof rawAnnual?.targetYear === 'number' && Number.isInteger(rawAnnual.targetYear)
      ? rawAnnual.targetYear
      : undefined);
  const annualConfirmed =
    options?.targetYear !== undefined
      ? hasConfirmedAnnualTargetYear(rawAnnual, options.targetYear)
      : rawAnnual !== undefined &&
        typeof rawAnnual.targetYear === 'number' &&
        Number.isInteger(rawAnnual.targetYear);
  const resolvedTiming =
    options?.timing ??
    (annualConfirmed && resolvedTargetYear !== undefined
      ? extractTimingContext(b, hourKnown, resolvedTargetYear, palaces)
      : undefined);
  const layerSihua = indexLayerSihuaByBranch(
    resolvedTiming?.daiHanSihua,
    resolvedTiming?.luuNienSihua,
  );
  const dhPalace = annualConfirmed
    ? byBranch(
        isValidBranchIndex(resolvedTiming?.daiHanPalaceBranch)
          ? resolvedTiming.daiHanPalaceBranch
          : isValidBranchIndex(rawAnnual?.activeDaiHanPalaceBranch)
            ? rawAnnual.activeDaiHanPalaceBranch
            : sheet?.daiHanSihua?.palaceBranchIndex,
      )
    : undefined;
  const thPalace =
    annualConfirmed && normalizedSilo !== 'bac-phai-phi-tinh'
      ? byBranch(rawAnnual?.tieuHanPalaceBranch)
      : undefined;
  const lnPalace = annualConfirmed ? byBranch(rawAnnual?.luuNienPalaceBranch) : undefined;
  const annualKyPalaces = [
    ...(resolvedTiming?.daiHanSihua ?? [])
      .filter((t) => t.transformVi === 'Hóa Kỵ')
      .map((t) => byBranch(t.branchIndex)),
    ...(resolvedTiming?.luuNienSihua ?? [])
      .filter((t) => t.transformVi === 'Hóa Kỵ')
      .map((t) => byBranch(t.branchIndex)),
  ];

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
      primaryPalaces: pList.map((p) => extractPalaceSnapshot(p, layerSihua, normalizedSilo)),
      companionPalaces: cList.map((p) => extractPalaceSnapshot(p, layerSihua, normalizedSilo)),
      ...(anchor ? { tamPhuong: extractTamPhuongSnapshot(anchor, palaces, layerSihua, normalizedSilo) } : {}),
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
      [menh, ...annualKyPalaces],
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
  const lunarYearBranchVi = extractLunarYearBranchVi(b);
  const normalizedSilo = normalizeSilo(sheet?.silo);
  const effectivePalaces = hourKnown
    ? sanitizePalacesForSilo(palaces, normalizedSilo, lunarYearBranchVi)
    : [];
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
          tieuHanPalaceBranch:
            normalizedSilo !== 'bac-phai-phi-tinh' && isValidBranchIndex(rawAnnual.tieuHanPalaceBranch)
              ? rawAnnual.tieuHanPalaceBranch
              : null,
          activeDaiHanPalaceBranch: isValidBranchIndex(rawAnnual.activeDaiHanPalaceBranch)
            ? rawAnnual.activeDaiHanPalaceBranch
            : null,
        }
      : undefined;

  const expectedPacketTargetYear = annual?.targetYear ?? b.bazi?.luuNien?.targetYear;
  const confirmedPacketNominalAge =
    annual && isValidAge(rawAnnual?.nominalAge) ? rawAnnual.nominalAge : undefined;
  const safeBazi = extractSafeBazi(
    b.bazi,
    hourKnown,
    expectedPacketTargetYear,
    confirmedPacketNominalAge,
  );

  return buildTopicEvidencePacketCore(
    {
      silo: normalizedSilo,
      hourKnown,
      hourCertaintyMode,
      palacesByBranch: effectivePalaces,
      ...(hourKnown && typeof sheet?.menhBranch === 'number' ? { menhBranch: sheet.menhBranch } : {}),
      ...(hourKnown && typeof sheet?.thanBranch === 'number' ? { thanBranch: sheet.thanBranch } : {}),
      ...(hourKnown && lunarYearStemVi ? { lunarYearStemVi } : {}),
      ...(hourKnown && lunarYearBranchVi ? { lunarYearBranchVi } : {}),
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

function normalizeBacPhaiStarName(raw: string): string {
  const trimmed = raw.trim();
  return trimmed === 'Tả Phụ' ? 'Tả Phù' : trimmed;
}

function extractBacPhaiContext(
  sheet: BundleForEvidenceInput['activeSheet'],
  palaces: readonly BundlePalaceForEvidence[],
  hourKnown: boolean,
): BacPhaiContextInput | undefined {
  if (!hourKnown || !sheet) return undefined;

  const rawLn = sheet.laiNhanCung;
  const laiNhanCung =
    rawLn &&
    typeof rawLn.primaryBranchIndex === 'number' &&
    typeof rawLn.primaryPalaceName === 'string' &&
    typeof rawLn.primaryBranchVi === 'string'
      ? {
          primaryBranchIndex: rawLn.primaryBranchIndex,
          primaryBranchVi: rawLn.primaryBranchVi,
          primaryPalaceName: rawLn.primaryPalaceName,
          ...(typeof rawLn.stemVi === 'string' ? { stemVi: rawLn.stemVi } : {}),
          palaceGroup: typeof rawLn.palaceGroup === 'string' ? rawLn.palaceGroup : 'LUC_NOI_CUNG',
          noiCungFlightCount: rawLn.theDung?.noiCungFlightCount ?? 0,
          ngoaiCungFlightCount: rawLn.theDung?.ngoaiCungFlightCount ?? 0,
          isTuHoaOnLaiNhan: Boolean(rawLn.isTuHoaOnLaiNhan),
        }
      : undefined;

  const outboundFlights: BacPhaiPhiTinhFlightInput[] = [];
  if (Array.isArray(sheet.outboundPhiTinhByBranch)) {
    for (const branchFlights of sheet.outboundPhiTinhByBranch) {
      if (!Array.isArray(branchFlights)) continue;
      for (const f of branchFlights) {
        const normTransform = normalizeSihuaTransformName(f.transform);
        if (
          typeof f.fromBranchIndex !== 'number' ||
          typeof f.fromPalaceName !== 'string' ||
          !normTransform ||
          typeof f.starName !== 'string' ||
          !f.starName.trim() ||
          typeof f.targetBranchIndex !== 'number' ||
          typeof f.targetBranchVi !== 'string' ||
          typeof f.targetPalaceName !== 'string'
        ) {
          continue;
        }
        outboundFlights.push({
          fromBranchIndex: f.fromBranchIndex,
          fromPalaceName: f.fromPalaceName,
          ...(typeof f.fromStemVi === 'string' ? { fromStemVi: f.fromStemVi } : {}),
          transform: normTransform,
          starName: normalizeBacPhaiStarName(f.starName),
          targetBranchIndex: f.targetBranchIndex,
          targetBranchVi: f.targetBranchVi,
          targetPalaceName: f.targetPalaceName,
          ...(typeof f.oppositePalaceName === 'string' ? { oppositePalaceName: f.oppositePalaceName } : {}),
          isSelfTransform: Boolean(f.isSelfTransform),
          ...(f.isXungMenh ? { isXungMenh: true } : {}),
          ...(f.isXungDoiCung ? { isXungDoiCung: true } : {}),
          ...(f.isNhapKho ? { isNhapKho: true } : {}),
          ...(f.isKhoLeaking ? { isKhoLeaking: true } : {}),
        });
      }
    }
  }

  const palaceByBranch = new Map<number, BundlePalaceForEvidence>();
  for (const p of palaces) palaceByBranch.set(p.branchIndex, p);

  const resolveSelfTransformStar = (
    palace: BundlePalaceForEvidence,
    kind: 'ly_tam' | 'huong_tam',
    normTransform: string,
    explicitStar?: string | null,
  ): string | undefined => {
    if (typeof explicitStar === 'string' && explicitStar.trim()) {
      return normalizeBacPhaiStarName(explicitStar);
    }
    if (kind === 'ly_tam') {
      const viaFlight = outboundFlights.find(
        (f) => f.fromBranchIndex === palace.branchIndex && f.isSelfTransform && f.transform === normTransform,
      );
      if (viaFlight?.starName) return normalizeBacPhaiStarName(viaFlight.starName);
    } else {
      const oppIdx = (palace.branchIndex + 6) % 12;
      const viaFlight = outboundFlights.find(
        (f) => f.fromBranchIndex === oppIdx && f.targetBranchIndex === palace.branchIndex && f.transform === normTransform,
      );
      if (viaFlight?.starName) return normalizeBacPhaiStarName(viaFlight.starName);
    }
    const sourcePalace = kind === 'ly_tam' ? palace : palaceByBranch.get((palace.branchIndex + 6) % 12);
    const stem = typeof sourcePalace?.stemVi === 'string' ? sourcePalace.stemVi.trim() : undefined;
    const tuple = stem ? NAM_PHAI_SIHUA_BY_STEM[stem] : undefined;
    const tIdx = SIHUA_ORDER.indexOf(normTransform as (typeof SIHUA_ORDER)[number]);
    if (tuple && tIdx >= 0) {
      const candidate = tuple[tIdx];
      if (
        candidate &&
        (palace.majorStars.some((s) => s.name === candidate) ||
          palace.minorStars.some((s) => s.name === candidate))
      ) {
        return normalizeBacPhaiStarName(candidate);
      }
    }
    return undefined;
  };

  const selfTransforms: BacPhaiSelfTransformInput[] = [];
  const seenSelf = new Set<string>();
  const pushSelf = (entry: BacPhaiSelfTransformInput) => {
    const key = `${entry.branchIndex}|${entry.kind}|${entry.transform}|${entry.starName ?? ''}`;
    if (seenSelf.has(key)) return;
    seenSelf.add(key);
    selfTransforms.push(entry);
  };

  for (const p of palaces) {
    if (p.palaceName === 'Tật Ách') continue;
    for (const st of p.selfTransforms ?? []) {
      const normTransform = normalizeSihuaTransformName(st.transform);
      if (!normTransform) continue;
      const starName = resolveSelfTransformStar(p, 'ly_tam', normTransform, st.starName);
      pushSelf({
        branchIndex: p.branchIndex,
        branchVi: p.branchVi,
        palaceName: p.palaceName,
        kind: 'ly_tam',
        transform: normTransform,
        ...(starName ? { starName } : {}),
      });
    }
    for (const ct of p.centripetalTransforms ?? []) {
      const normTransform = normalizeSihuaTransformName(ct.transform);
      if (!normTransform) continue;
      const starName = resolveSelfTransformStar(p, 'huong_tam', normTransform, ct.starName);
      const oppPalace = palaceByBranch.get((p.branchIndex + 6) % 12);
      const sourcePalaceName =
        (typeof ct.sourcePalaceName === 'string' && ct.sourcePalaceName.trim()) ||
        oppPalace?.palaceName;
      pushSelf({
        branchIndex: p.branchIndex,
        branchVi: p.branchVi,
        palaceName: p.palaceName,
        kind: 'huong_tam',
        transform: normTransform,
        ...(starName ? { starName } : {}),
        ...(sourcePalaceName ? { sourcePalaceName } : {}),
      });
    }
  }
  for (const f of outboundFlights) {
    if (!f.isSelfTransform || f.fromPalaceName === 'Tật Ách') continue;
    const p = palaceByBranch.get(f.fromBranchIndex);
    if (!p) continue;
    pushSelf({
      branchIndex: p.branchIndex,
      branchVi: p.branchVi,
      palaceName: p.palaceName,
      kind: 'ly_tam',
      transform: f.transform,
      starName: f.starName,
    });
  }

  if (!laiNhanCung && outboundFlights.length === 0 && selfTransforms.length === 0) {
    return undefined;
  }
  return {
    ...(laiNhanCung ? { laiNhanCung } : {}),
    ...(outboundFlights.length > 0 ? { outboundFlights } : {}),
    ...(selfTransforms.length > 0 ? { selfTransforms } : {}),
  };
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
    readonly siloMatchedRules?: readonly SiloMatchedRuleInput[] | undefined;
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

  const normalizedSilo = normalizeSilo(sheet?.silo);
  const rawStem = b.temporal?.pillars?.lunarYearPillar?.stemVi;
  const lunarYearStemVi =
    typeof rawStem === 'string' && VALID_HEAVENLY_STEMS.has(rawStem) ? rawStem : undefined;
  const lunarYearBranchVi = extractLunarYearBranchVi(b);
  const palacesForDoc = hourKnown
    ? sanitizePalacesForSilo(palaces, normalizedSilo, lunarYearBranchVi)
    : [];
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
          tieuHanPalaceBranch:
            normalizedSilo !== 'bac-phai-phi-tinh' && isValidBranchIndex(rawAnnual.tieuHanPalaceBranch)
              ? rawAnnual.tieuHanPalaceBranch
              : null,
          activeDaiHanPalaceBranch: isValidBranchIndex(rawAnnual.activeDaiHanPalaceBranch)
            ? rawAnnual.activeDaiHanPalaceBranch
            : null,
        }
      : undefined;

  const confirmedNominalAge =
    annualMatchesTargetYear && isValidAge(rawAnnual?.nominalAge)
      ? rawAnnual.nominalAge
      : undefined;
  const safeBazi = extractSafeBazi(b.bazi, hourKnown, targetYear, confirmedNominalAge);

  const baziPillarsMeta: readonly ReadingDocumentPillarMeta[] | undefined = b.bazi?.pillars?.map((p) => {
    const napAm = 'napAmVi' in p && typeof p.napAmVi === 'string' ? p.napAmVi : undefined;
    return {
      roleVi: p.roleVi,
      stemVi: p.stemVi,
      branchVi: p.branchVi,
      ...(napAm ? { napAmVi: napAm } : {}),
    };
  });

  const timing = extractTimingContext(b, hourKnown, targetYear, palacesForDoc);
  const palaceAgeByBranch = extractPalaceAgeByBranch(palacesForDoc, hourKnown);
  const chapterEvidenceById = hourKnown
    ? buildChapterEvidenceMapForBundle(b, { targetYear, timing })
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

  const rawSiloRules =
    hourKnown && normalizedSilo !== 'nam-phai'
      ? (options?.siloMatchedRules ?? getServerSiloMatchedRules(bundle))
      : undefined;
  const filteredSiloRules = rawSiloRules?.filter(
    (r) => r.silo === normalizedSilo && r.domain !== 'tat_ach',
  );
  const bacPhaiContext =
    hourKnown && normalizedSilo === 'bac-phai-phi-tinh'
      ? extractBacPhaiContext(sheet, palaces, hourKnown)
      : undefined;

  return buildReadingDocumentV2({
    silo: normalizedSilo,
    hourKnown,
    hourCertaintyMode,
    targetYear,
    palacesByBranch: palacesForDoc,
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
    ...(filteredSiloRules && filteredSiloRules.length > 0 ? { siloMatchedRules: filteredSiloRules } : {}),
    ...(bacPhaiContext ? { bacPhaiContext } : {}),
  });
}
