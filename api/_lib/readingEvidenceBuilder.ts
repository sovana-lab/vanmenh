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
  type BacPhaiLaiNhanInput,
  type BacPhaiPhiTinhFlightInput,
  type BacPhaiSelfTransformInput,
  type ReadingDocumentPillarMeta,
  type SiloMatchedRuleInput,
} from '../../shared/engine/composer/readingDocumentBuilder.js';
import { lookupTanBienNapAm } from '../../shared/engine/rules/tanBienExpandedRules.js';
import {
  resolveEffectiveBaziDungThan,
  type BaziGuardDungThanSynthesisInput,
} from '../../shared/engine/helpers/baziPolicyGuard.js';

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
  readonly kind?: string | null | undefined;
  readonly tuHoaDirection?: string | null | undefined;
  readonly targetBranchIndex?: number | null | undefined;
  readonly targetBranchVi?: string | null | undefined;
  readonly targetPalaceName?: string | null | undefined;
}

interface RawCentripetalTuHoaEntry extends RawTuHoaEntry {
  readonly sourceBranchIndex?: number | null | undefined;
  readonly sourceBranchVi?: string | null | undefined;
  readonly sourcePalaceName?: string | null | undefined;
}

interface RawPhiTinhFlight {
  readonly fromBranchIndex?: number | null | undefined;
  readonly fromBranchVi?: string | null | undefined;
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
  readonly hasSongTuHoa?: boolean | null | undefined;
  readonly songTuHoaKind?: string | null | undefined;
  readonly tuHoaClass?: string | null | undefined;
};

interface RawBundleSihuaItem {
  readonly transform?: string | null | undefined;
  readonly transformVi?: string | null | undefined;
  readonly starName?: string | null | undefined;
  readonly branchIndex?: number | null | undefined;
  readonly branchVi?: string | null | undefined;
  readonly palaceName?: string | null | undefined;
}

interface RawLaiNhanDungTarget {
  readonly transform?: string | null | undefined;
  readonly starName?: string | null | undefined;
  readonly targetBranchIndex?: number | null | undefined;
  readonly targetBranchVi?: string | null | undefined;
  readonly targetPalaceName?: string | null | undefined;
  readonly targetPalaceGroup?: string | null | undefined;
  readonly oppositeBranchIndex?: number | null | undefined;
  readonly oppositePalaceName?: string | null | undefined;
  readonly isSelfTransform?: boolean | undefined;
  readonly isXungMenh?: boolean | undefined;
  readonly isXungDoiCung?: boolean | undefined;
  readonly isNhapKho?: boolean | undefined;
}

interface RawPhiCungMatrixRow {
  readonly fromBranchIndex?: number | null | undefined;
  readonly fromBranchVi?: string | null | undefined;
  readonly fromPalaceName?: string | null | undefined;
  readonly fromStemVi?: string | null | undefined;
  readonly flights?: readonly RawPhiTinhFlight[] | undefined;
}

export interface BundleForEvidenceInput {
  readonly effectiveShichenBranch?: number | null | undefined;
  readonly activeSheet?: {
    readonly silo?: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh' | string | undefined;
    readonly gengSihuaVariant?: string | null | undefined;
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
      readonly flights?: readonly RawPhiTinhFlight[] | undefined;
      readonly theDung?: {
        readonly thePalaceName?: string | null | undefined;
        readonly thePalaceGroup?: string | null | undefined;
        readonly theRoleVi?: string | null | undefined;
        readonly dungTargets?: readonly RawLaiNhanDungTarget[] | undefined;
        readonly noiCungFlightCount?: number | undefined;
        readonly ngoaiCungFlightCount?: number | undefined;
        readonly summaryVi?: string | null | undefined;
      } | undefined;
    } | null | undefined;
    readonly outboundPhiTinhByBranch?: readonly (readonly RawPhiTinhFlight[] | undefined)[] | undefined;
    readonly phiCungMatrix?:
      | readonly (readonly (readonly RawPhiTinhFlight[] | undefined)[] | undefined)[]
      | readonly (readonly RawPhiTinhFlight[] | undefined)[]
      | readonly RawPhiCungMatrixRow[]
      | undefined;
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
    readonly solarTerm?: {
      readonly termNameVi?: string | undefined;
      readonly nextTermNameVi?: string | undefined;
      readonly minSecondsToTermBoundary?: number | undefined;
    } | undefined;
    readonly uncertainty?: {
      readonly isSolarTermDayAmbiguity?: boolean | undefined;
      readonly isSolarTermBoundaryAmbiguous?: boolean | undefined;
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
    readonly dungThanSynthesis?: BaziGuardDungThanSynthesisInput | null | undefined;
    readonly strengthBreakdown?: Record<string, unknown> | null | undefined;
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

/**
 * Canonical Bắc Phái Phi Tinh 10-stem Tứ Hóa table (matches `sovana-kernel/data/bac-phai-phi-tinh.json`).
 */
const BAC_PHAI_SIHUA_BY_STEM: Readonly<Record<string, readonly [string, string, string, string]>> = {
  Giáp: ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'],
  Ất: ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'],
  Bính: ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'],
  Đinh: ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'],
  Mậu: ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'],
  Kỷ: ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'],
  Canh: ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],
  Tân: ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'],
  Nhâm: ['Thiên Lương', 'Tử Vi', 'Tả Phụ', 'Vũ Khúc'],
  Quý: ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'],
};

const BAC_PHAI_CANH_VARIANTS: Readonly<Record<string, readonly [string, string, string, string]>> = {
  'duong-vu-am-dong': ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'],
  'duong-vu-dong-am': ['Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Thái Âm'],
  'duong-vu-phu-dong': ['Thái Dương', 'Vũ Khúc', 'Thiên Phủ', 'Thiên Đồng'],
  'duong-vu-phu-tuong': ['Thái Dương', 'Vũ Khúc', 'Thiên Phủ', 'Thiên Tướng'],
  'duong-vu-dong-tuong': ['Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Thiên Tướng'],
};

function getBacPhaiSihuaTuple(
  stemVi: string | undefined,
  gengVariant?: string | null,
): readonly [string, string, string, string] | undefined {
  if (!stemVi) return undefined;
  const trimmed = stemVi.trim();
  if (trimmed === 'Canh' && typeof gengVariant === 'string' && gengVariant !== 'default') {
    const variantTuple = BAC_PHAI_CANH_VARIANTS[gengVariant.trim()];
    if (variantTuple) return variantTuple;
  }
  return BAC_PHAI_SIHUA_BY_STEM[trimmed];
}

const BAC_PHAI_LUC_NOI_CUNG = new Set([
  'Mệnh',
  'Tài Bạch',
  'Tật Ách',
  'Quan Lộc',
  'Điền Trạch',
  'Phúc Đức',
]);

const BAC_PHAI_TU_MO_BRANCHES = new Set([1, 4, 7, 10]);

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
  'Ân Quang',
  'Thiên Quý',
  'Tam Thai',
  'Bát Tọa',
  'Thiên Quan',
  'Thiên Phúc',
  'Thiên Đức',
  'Nguyệt Đức',
  'Long Trì',
  'Phượng Các',
  'Quốc Ấn',
  'Đường Phù',
  'Thanh Long',
  'Giải Thần',
  'Thiên Giải',
  'Địa Giải',
  'Hồng Loan',
  'Thiên Hỷ',
  'Thiên Hỉ',
  'Đào Hoa',
  'Hoa Cái',
  'Thai Phụ',
  'Phong Cáo',
]);

const NOTABLE_SAT_BAI_TINH = new Set([
  'Kình Dương',
  'Đà La',
  'Hỏa Tinh',
  'Linh Tinh',
  'Địa Không',
  'Địa Kiếp',
  'Thiên Hình',
  'Đẩu Quân',
  'Cô Thần',
  'Quả Tú',
  'Phá Toái',
  'Tang Môn',
  'Bạch Hổ',
  'Thiên Khốc',
  'Thiên Hư',
  'Đại Hao',
  'Tiểu Hao',
  'Kiếp Sát',
  'Phục Binh',
  'Lưu Hà',
  'Thiên Không',
  'Tuế Phá',
  'Thiên Riêu',
  'Thiên Diêu',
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
      name: s.name === 'Tả Phù' ? 'Tả Phụ' : s.name,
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
      tuLinhPresent: [],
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
  if (!rawBazi) return undefined;
  const effective = resolveEffectiveBaziDungThan(rawBazi);
  const dungThanElementVi = normalizeFiveElementVi(effective.dungThanElementVi);
  const hyThanElementVi = normalizeFiveElementVi(effective.hyThanElementVi);
  const kyThanElementsVi = effective.kyThanElementsVi
    .map((x) => normalizeFiveElementVi(x))
    .filter((x): x is BaziFiveElementVi => Boolean(x));
  const method = effective.method ?? undefined;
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

  const effective = resolveEffectiveBaziDungThan(rawBazi);
  const validated = extractValidatedPhuUcProfile(rawBazi);
  const dung = validated?.dungThanElementVi;
  const hy = validated?.hyThanElementVi;
  const kyList = validated?.kyThanElementsVi ?? [];
  if (effective.isTrueTongCach && dung) {
    const hyTail = hy ? `, Hỷ Thần ${hy}` : '';
    const kyTail = kyList.length > 0 ? `; Kỵ Thần là ${kyList.join(', ')}` : '';
    return effective.benhDuocSummaryVi || `Cách Chân Tòng (${effective.specialPattern}): thuận thế theo ${dung}${hyTail}${kyTail}.`;
  }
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
    const caveatPrefix =
      effective.wasDowngradedFromFalseTong && effective.downgradeCaveatVi
        ? `${effective.downgradeCaveatVi} `
        : '';
    return `${caveatPrefix}${prefix}: ${roleVi}${hyTail}${kyTail}.`;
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
  const effective = hourKnown ? resolveEffectiveBaziDungThan(rawBazi) : undefined;
  const phuUcDungThanVi = hourKnown ? extractBaziPhuUcDungThanVi(rawBazi) : undefined;
  const phuUcDungThan = hourKnown ? extractValidatedPhuUcProfile(rawBazi) : undefined;
  const normalizedDungThanSynthesis: BaziGuardDungThanSynthesisInput | undefined =
    hourKnown && effective && rawBazi.dungThanSynthesis
      ? {
          ...rawBazi.dungThanSynthesis,
          ...(effective.priorityMode ? { priorityMode: effective.priorityMode } : {}),
          specialPattern: effective.specialPattern,
          specialPatternLabelVi: effective.specialPatternLabelVi,
          ...(effective.dungThanElementVi ? { dungThanElementVi: effective.dungThanElementVi } : {}),
          ...(effective.hyThanElementVi ? { hyThanElementVi: effective.hyThanElementVi } : {}),
          kyThanElementsVi: [...effective.kyThanElementsVi],
          ...(effective.method ? { method: effective.method } : {}),
          ...(effective.benhDuocSummaryVi ? { benhDuocSummaryVi: effective.benhDuocSummaryVi } : {}),
        }
      : undefined;
  const normalizedStrengthBreakdown: Record<string, unknown> | undefined =
    hourKnown && effective && rawBazi.strengthBreakdown
      ? effective.wasDowngradedFromFalseTong
        ? {
            ...rawBazi.strengthBreakdown,
            specialPattern: 'NONE',
            specialPatternLabelVi: 'Bình thường (Chính Cách)',
          }
        : rawBazi.strengthBreakdown
      : undefined;

  const safeBazi: TopicBaziInput & {
    readonly phuUcDungThan?: ValidatedPhuUcProfile;
    readonly dungThanSynthesis?: BaziGuardDungThanSynthesisInput;
    readonly strengthBreakdown?: Record<string, unknown>;
  } = {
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
    ...(normalizedDungThanSynthesis ? { dungThanSynthesis: normalizedDungThanSynthesis } : {}),
    ...(normalizedStrengthBreakdown ? { strengthBreakdown: normalizedStrengthBreakdown } : {}),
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
  normalizeBacPhaiStars = false,
): ReadingSihuaTransformInput[] {
  if (!Array.isArray(items) || items.length === 0) return [];
  const out: ReadingSihuaTransformInput[] = [];
  for (const item of items) {
    const rawTransform = (item.transformVi ?? item.transform ?? '').trim();
    const transformVi = normalizeSihuaTransformName(rawTransform) ?? rawTransform;
    const rawStarName = (item.starName ?? '').trim();
    const starName = normalizeBacPhaiStars ? normalizeBacPhaiStarName(rawStarName) : rawStarName;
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
  normalizeBacPhaiStars = false,
): ReadingSihuaTransformInput[] {
  const out: ReadingSihuaTransformInput[] = [];
  const seen = new Set<string>();
  for (const palace of palacesByBranch) {
    // Scan resident major & minor stars ONLY — never borrowedMajorStars.
    for (const star of [...palace.majorStars, ...palace.minorStars]) {
      const rawTransform = typeof star.sihuaTransform === 'string' ? star.sihuaTransform.trim() : '';
      const transformVi = normalizeSihuaTransformName(rawTransform) ?? rawTransform;
      if (!transformVi) continue;
      const starName = normalizeBacPhaiStars ? normalizeBacPhaiStarName(star.name) : star.name;
      const key = `${transformVi}|${starName}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        transformVi,
        starName,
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

function computeSihuaForTuple(
  tuple: readonly [string, string, string, string] | undefined,
  palacesByBranch: readonly BundlePalaceForEvidence[],
  normalizeBacPhaiStars = false,
): ReadingSihuaTransformInput[] {
  if (!tuple) return [];
  const out: ReadingSihuaTransformInput[] = [];
  tuple.forEach((rawStarName, idx) => {
    const transformVi = SIHUA_ORDER[idx]!;
    const starName = normalizeBacPhaiStars ? normalizeBacPhaiStarName(rawStarName) : rawStarName;
    const hostPalace = palacesByBranch.find(
      (p) =>
        p.majorStars.some((s) =>
          normalizeBacPhaiStars ? normalizeBacPhaiStarName(s.name) === starName : s.name === starName,
        ) ||
        p.minorStars.some((s) =>
          normalizeBacPhaiStars ? normalizeBacPhaiStarName(s.name) === starName : s.name === starName,
        ),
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

function computeNamPhaiSihuaForStem(
  stemVi: string | undefined,
  palacesByBranch: readonly BundlePalaceForEvidence[],
): ReadingSihuaTransformInput[] {
  if (!stemVi) return [];
  return computeSihuaForTuple(NAM_PHAI_SIHUA_BY_STEM[stemVi], palacesByBranch, false);
}

function computeBacPhaiSihuaForStem(
  stemVi: string | undefined,
  palacesByBranch: readonly BundlePalaceForEvidence[],
  gengVariant?: string | null,
): ReadingSihuaTransformInput[] {
  return computeSihuaForTuple(getBacPhaiSihuaTuple(stemVi, gengVariant), palacesByBranch, true);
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
    normalizeSilo(sheet?.silo) === 'bac-phai-phi-tinh',
  );
  const activeSilo = normalizeSilo(sheet?.silo);
  const daiHanSihua =
    rawDaiHanSihua.length > 0
      ? rawDaiHanSihua
      : activeSilo === 'nam-phai' && daiHanStemVi
        ? computeNamPhaiSihuaForStem(daiHanStemVi, palaces)
        : activeSilo === 'bac-phai-phi-tinh' && daiHanStemVi
          ? computeBacPhaiSihuaForStem(daiHanStemVi, palaces, sheet?.gengSihuaVariant)
          : [];
  const luuNienSihua = normalizeSihuaList(
    sheet?.luuNienSihua,
    palaces,
    activeSilo === 'bac-phai-phi-tinh',
  );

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
  return trimmed === 'Tả Phù' ? 'Tả Phụ' : trimmed;
}

export interface BacPhaiLaiNhanDungTargetInput {
  readonly transform: string;
  readonly starName: string;
  readonly targetBranchIndex: number;
  readonly targetBranchVi: string;
  readonly targetPalaceName: string;
  readonly targetPalaceGroup: 'LUC_NOI_CUNG' | 'LUC_NGOAI_CUNG' | string;
  readonly oppositeBranchIndex: number;
  readonly oppositePalaceName: string;
  readonly isSelfTransform: boolean;
  readonly isXungMenh: boolean;
  readonly isXungDoiCung: boolean;
  readonly isNhapKho: boolean;
}

export interface BacPhaiLaiNhanTheDungInput {
  readonly thePalaceName: string;
  readonly thePalaceGroup: 'LUC_NOI_CUNG' | 'LUC_NGOAI_CUNG' | string;
  readonly theRoleVi: string;
  readonly dungTargets: readonly BacPhaiLaiNhanDungTargetInput[];
  readonly noiCungFlightCount: number;
  readonly ngoaiCungFlightCount: number;
  readonly summaryVi: string;
}

export interface BacPhaiLaiNhanExtendedInput extends BacPhaiLaiNhanInput {
  readonly theDung?: BacPhaiLaiNhanTheDungInput | undefined;
}

export interface BacPhaiPhiCungPalaceEntryInput {
  readonly fromBranchIndex: number;
  readonly fromBranchVi: string;
  readonly fromPalaceName: string;
  readonly fromStemVi?: string | undefined;
  readonly flights: readonly BacPhaiPhiTinhFlightInput[];
}

export interface BacPhaiDaiHanSihuaContextInput {
  readonly palaceBranchIndex?: number | undefined;
  readonly palaceBranchVi?: string | undefined;
  readonly palaceName?: string | undefined;
  readonly stemVi?: string | undefined;
  readonly startAge?: number | undefined;
  readonly endAge?: number | undefined;
  readonly transforms: readonly ReadingSihuaTransformInput[];
}

export interface BacPhaiTuHoaItemInput {
  readonly transform: string;
  readonly starName?: string | undefined;
  readonly kind?: string | undefined;
  readonly targetBranchIndex?: number | undefined;
  readonly targetBranchVi?: string | undefined;
  readonly targetPalaceName?: string | undefined;
  readonly sourceBranchIndex?: number | undefined;
  readonly sourceBranchVi?: string | undefined;
  readonly sourcePalaceName?: string | undefined;
}

export interface BacPhaiPalaceTuHoaEntryInput {
  readonly branchIndex: number;
  readonly branchVi: string;
  readonly palaceName: string;
  readonly stemVi?: string | undefined;
  readonly selfTransforms: readonly BacPhaiTuHoaItemInput[];
  readonly centripetalTransforms: readonly BacPhaiTuHoaItemInput[];
  readonly oppositeOutwardTransforms: readonly BacPhaiTuHoaItemInput[];
  readonly hasSongTuHoa: boolean;
  readonly songTuHoaKind: string;
  readonly tuHoaClass?: string | undefined;
}

export interface BacPhaiContextExtendedInput extends BacPhaiContextInput {
  readonly laiNhanCung?: BacPhaiLaiNhanExtendedInput | undefined;
  readonly phiCungMatrix?: readonly BacPhaiPhiCungPalaceEntryInput[] | undefined;
  readonly daiHanSihua?: BacPhaiDaiHanSihuaContextInput | undefined;
  readonly luuNienSihua?: readonly ReadingSihuaTransformInput[] | undefined;
  readonly banMenhSihua?: readonly ReadingSihuaTransformInput[] | undefined;
  readonly tuHoaByBranch?: readonly BacPhaiPalaceTuHoaEntryInput[] | undefined;
}

function cleanNonEmptyString(val: unknown): string | undefined {
  return typeof val === 'string' && val.trim().length > 0 ? val.trim() : undefined;
}

function getBacPhaiPalaceGroupVi(palaceName: string): 'LUC_NOI_CUNG' | 'LUC_NGOAI_CUNG' {
  return BAC_PHAI_LUC_NOI_CUNG.has(palaceName.trim()) ? 'LUC_NOI_CUNG' : 'LUC_NGOAI_CUNG';
}

function getBacPhaiTheRoleVi(group: string): string {
  return group === 'LUC_NOI_CUNG'
    ? 'Tự lập nội lực (Lục Nội / Ngã Cung)'
    : 'Nhân duyên ngoại cảnh (Lục Ngoại / Tha Cung)';
}

function sortBacPhaiFlights(flights: readonly BacPhaiPhiTinhFlightInput[]): BacPhaiPhiTinhFlightInput[] {
  const rank = (t: string) => {
    const idx = SIHUA_ORDER.indexOf(t as (typeof SIHUA_ORDER)[number]);
    return idx === -1 ? 99 : idx;
  };
  return [...flights].sort((a, b) => rank(a.transform) - rank(b.transform));
}

function buildBacPhaiDungTargetFromFlight(
  f: BacPhaiPhiTinhFlightInput,
  palaceByBranch: ReadonlyMap<number, BundlePalaceForEvidence>,
): BacPhaiLaiNhanDungTargetInput {
  const oppIdx = (f.targetBranchIndex + 6) % 12;
  const oppName = f.oppositePalaceName ?? palaceByBranch.get(oppIdx)?.palaceName ?? '';
  return {
    transform: f.transform,
    starName: f.starName,
    targetBranchIndex: f.targetBranchIndex,
    targetBranchVi: f.targetBranchVi,
    targetPalaceName: f.targetPalaceName,
    targetPalaceGroup: getBacPhaiPalaceGroupVi(f.targetPalaceName),
    oppositeBranchIndex: oppIdx,
    oppositePalaceName: oppName,
    isSelfTransform: f.isSelfTransform,
    isXungMenh: Boolean(f.isXungMenh),
    isXungDoiCung: Boolean(f.isXungDoiCung),
    isNhapKho: Boolean(f.isNhapKho),
  };
}

function normalizeRawPhiTinhFlight(
  f: RawPhiTinhFlight,
  palaceByBranch: ReadonlyMap<number, BundlePalaceForEvidence>,
  fallbackFromBranch?: number,
): BacPhaiPhiTinhFlightInput | undefined {
  const normTransform = normalizeSihuaTransformName(f.transform);
  const fromBranchIndex = isValidBranchIndex(f.fromBranchIndex)
    ? f.fromBranchIndex
    : isValidBranchIndex(fallbackFromBranch)
      ? fallbackFromBranch
      : undefined;
  const targetBranchIndex = isValidBranchIndex(f.targetBranchIndex) ? f.targetBranchIndex : undefined;
  const starName = cleanNonEmptyString(f.starName);
  if (fromBranchIndex === undefined || targetBranchIndex === undefined || !normTransform || !starName) {
    return undefined;
  }
  const fromPalace = palaceByBranch.get(fromBranchIndex);
  const targetPalace = palaceByBranch.get(targetBranchIndex);
  const fromPalaceName = cleanNonEmptyString(f.fromPalaceName) ?? fromPalace?.palaceName;
  const targetBranchVi =
    cleanNonEmptyString(f.targetBranchVi) ?? targetPalace?.branchVi ?? SHICHEN_BRANCHES[targetBranchIndex];
  const targetPalaceName = cleanNonEmptyString(f.targetPalaceName) ?? targetPalace?.palaceName;
  if (!fromPalaceName || !targetBranchVi || !targetPalaceName) {
    return undefined;
  }
  const fromStemVi = cleanNonEmptyString(f.fromStemVi) ?? cleanNonEmptyString(fromPalace?.stemVi);
  const oppositePalaceName =
    cleanNonEmptyString(f.oppositePalaceName) ?? palaceByBranch.get((targetBranchIndex + 6) % 12)?.palaceName;
  return {
    fromBranchIndex,
    fromPalaceName,
    ...(fromStemVi ? { fromStemVi } : {}),
    transform: normTransform,
    starName: normalizeBacPhaiStarName(starName),
    targetBranchIndex,
    targetBranchVi,
    targetPalaceName,
    ...(oppositePalaceName ? { oppositePalaceName } : {}),
    isSelfTransform: Boolean(f.isSelfTransform),
    ...(f.isXungMenh ? { isXungMenh: true } : {}),
    ...(f.isXungDoiCung ? { isXungDoiCung: true } : {}),
    ...(f.isNhapKho ? { isNhapKho: true } : {}),
    ...(f.isKhoLeaking ? { isKhoLeaking: true } : {}),
  };
}

function buildBacPhaiPhiCungMatrixAndFlights(
  sheet: NonNullable<BundleForEvidenceInput['activeSheet']>,
  sortedPalaces: readonly BundlePalaceForEvidence[],
  palaceByBranch: ReadonlyMap<number, BundlePalaceForEvidence>,
  cycleStemByBranch: ReadonlyMap<number, string>,
  gengVariant: string | undefined,
): {
  readonly flightsByBranch: ReadonlyMap<number, readonly BacPhaiPhiTinhFlightInput[]>;
  readonly phiCungMatrix: readonly BacPhaiPhiCungPalaceEntryInput[];
  readonly outboundFlights: readonly BacPhaiPhiTinhFlightInput[];
} {
  const menhBranch = isValidBranchIndex(sheet.menhBranch)
    ? sheet.menhBranch
    : (sortedPalaces.find((p) => p.isMenh && p.palaceName === 'Mệnh')?.branchIndex ??
      sortedPalaces.find((p) => p.isMenh)?.branchIndex ??
      sortedPalaces.find((p) => p.palaceName === 'Mệnh')?.branchIndex);

  const flightsByBranch = new Map<number, BacPhaiPhiTinhFlightInput[]>();
  const addFlight = (flight: BacPhaiPhiTinhFlightInput) => {
    const list = flightsByBranch.get(flight.fromBranchIndex) ?? [];
    if (!list.some((x) => x.transform === flight.transform && x.starName === flight.starName)) {
      list.push(flight);
      flightsByBranch.set(flight.fromBranchIndex, list);
    }
  };

  if (Array.isArray(sheet.outboundPhiTinhByBranch)) {
    sheet.outboundPhiTinhByBranch.forEach((branchFlights, idx) => {
      if (!Array.isArray(branchFlights)) return;
      for (const f of branchFlights) {
        const norm = normalizeRawPhiTinhFlight(f, palaceByBranch, idx);
        if (norm) addFlight(norm);
      }
    });
  }

  if (flightsByBranch.size === 0 && Array.isArray(sheet.phiCungMatrix)) {
    sheet.phiCungMatrix.forEach((entry, idx) => {
      if (!entry) return;
      if (!Array.isArray(entry) && typeof entry === 'object' && Array.isArray(entry.flights)) {
        const fallbackIdx = isValidBranchIndex(entry.fromBranchIndex) ? entry.fromBranchIndex : idx;
        for (const f of entry.flights) {
          const norm = normalizeRawPhiTinhFlight(f, palaceByBranch, fallbackIdx);
          if (norm) addFlight(norm);
        }
        return;
      }
      if (Array.isArray(entry)) {
        for (const sub of entry) {
          const items = Array.isArray(sub) ? sub : [sub];
          for (const raw of items) {
            if (raw && typeof raw === 'object') {
              const norm = normalizeRawPhiTinhFlight(raw as RawPhiTinhFlight, palaceByBranch, idx);
              if (norm) addFlight(norm);
            }
          }
        }
      }
    });
  }

  const locateStarPalace = (starName: string): BundlePalaceForEvidence | undefined => {
    const normTarget = normalizeBacPhaiStarName(starName);
    return sortedPalaces.find(
      (p) =>
        p.majorStars.some((s) => normalizeBacPhaiStarName(s.name) === normTarget) ||
        p.minorStars.some((s) => normalizeBacPhaiStarName(s.name) === normTarget),
    );
  };

  const resolvePalaceStem = (p: BundlePalaceForEvidence): string | undefined =>
    cleanNonEmptyString(p.stemVi) ??
    cycleStemByBranch.get(p.branchIndex) ??
    (sheet.laiNhanCung && sheet.laiNhanCung.primaryBranchIndex === p.branchIndex
      ? cleanNonEmptyString(sheet.laiNhanCung.stemVi)
      : undefined);

  const lyTamSelfByBranch = new Map<number, Array<{ readonly transform: string; readonly starName: string }>>();
  for (const p of sortedPalaces) {
    const entries: Array<{ readonly transform: string; readonly starName: string }> = [];
    for (const st of p.selfTransforms ?? []) {
      const normTransform = normalizeSihuaTransformName(st.transform);
      const rawStar = cleanNonEmptyString(st.starName);
      if (normTransform && rawStar) {
        entries.push({ transform: normTransform, starName: normalizeBacPhaiStarName(rawStar) });
      }
    }
    const pTuple = getBacPhaiSihuaTuple(resolvePalaceStem(p), gengVariant);
    if (pTuple) {
      pTuple.forEach((rawStar, idx) => {
        const starName = normalizeBacPhaiStarName(rawStar);
        const hasStar =
          p.majorStars.some((s) => normalizeBacPhaiStarName(s.name) === starName) ||
          p.minorStars.some((s) => normalizeBacPhaiStarName(s.name) === starName);
        if (hasStar) {
          const transform = SIHUA_ORDER[idx]!;
          if (!entries.some((e) => e.transform === transform && e.starName === starName)) {
            entries.push({ transform, starName });
          }
        }
      });
    }
    lyTamSelfByBranch.set(p.branchIndex, entries);
  }

  for (const p of sortedPalaces) {
    const existing = flightsByBranch.get(p.branchIndex);
    if (existing && existing.length > 0) {
      flightsByBranch.set(p.branchIndex, sortBacPhaiFlights(existing));
      continue;
    }
    const stemVi = resolvePalaceStem(p);
    const tuple = getBacPhaiSihuaTuple(stemVi, gengVariant);
    if (!tuple) continue;
    const reconstructed: BacPhaiPhiTinhFlightInput[] = [];
    tuple.forEach((rawStarName, idx) => {
      const transform = SIHUA_ORDER[idx]!;
      const starName = normalizeBacPhaiStarName(rawStarName);
      const targetPalace = locateStarPalace(starName);
      if (!targetPalace) return;
      const oppIdx = (targetPalace.branchIndex + 6) % 12;
      const oppPalace = palaceByBranch.get(oppIdx);
      const isSelfTransform = p.branchIndex === targetPalace.branchIndex;
      const isXungMenh =
        transform === 'Hóa Kỵ' && menhBranch !== undefined && oppIdx === menhBranch;
      const isXungDoiCung =
        transform === 'Hóa Kỵ' && targetPalace.branchIndex === (p.branchIndex + 6) % 12;
      const isNhapKho =
        BAC_PHAI_TU_MO_BRANCHES.has(targetPalace.branchIndex) ||
        targetPalace.palaceName === 'Điền Trạch';
      const targetSelfs = lyTamSelfByBranch.get(targetPalace.branchIndex) ?? [];
      const isKhoLeaking =
        isNhapKho &&
        targetSelfs.some((st) => st.starName === starName || st.transform === transform);
      reconstructed.push({
        fromBranchIndex: p.branchIndex,
        fromPalaceName: p.palaceName,
        ...(stemVi ? { fromStemVi: stemVi } : {}),
        transform,
        starName,
        targetBranchIndex: targetPalace.branchIndex,
        targetBranchVi: targetPalace.branchVi,
        targetPalaceName: targetPalace.palaceName,
        ...(oppPalace?.palaceName ? { oppositePalaceName: oppPalace.palaceName } : {}),
        isSelfTransform,
        ...(isXungMenh ? { isXungMenh: true } : {}),
        ...(isXungDoiCung ? { isXungDoiCung: true } : {}),
        ...(isNhapKho ? { isNhapKho: true } : {}),
        ...(isKhoLeaking ? { isKhoLeaking: true } : {}),
      });
    });
    if (reconstructed.length > 0) {
      flightsByBranch.set(p.branchIndex, reconstructed);
    }
  }

  const phiCungMatrix: BacPhaiPhiCungPalaceEntryInput[] = [];
  const outboundFlights: BacPhaiPhiTinhFlightInput[] = [];
  const matrixBranches =
    sortedPalaces.length > 0
      ? sortedPalaces.map((p) => p.branchIndex)
      : [...flightsByBranch.keys()].sort((a, b) => a - b);

  for (const bIdx of matrixBranches) {
    const p = palaceByBranch.get(bIdx);
    const branchFlights = sortBacPhaiFlights(flightsByBranch.get(bIdx) ?? []);
    if (sortedPalaces.length === 0 && branchFlights.length === 0) continue;
    const firstFlight = branchFlights[0];
    const fromBranchVi = p?.branchVi ?? SHICHEN_BRANCHES[bIdx] ?? '';
    const fromPalaceName = p?.palaceName ?? firstFlight?.fromPalaceName ?? '';
    const fromStemVi =
      cleanNonEmptyString(p?.stemVi) ??
      cleanNonEmptyString(firstFlight?.fromStemVi) ??
      cycleStemByBranch.get(bIdx);
    if (fromPalaceName || branchFlights.length > 0) {
      phiCungMatrix.push({
        fromBranchIndex: bIdx,
        fromBranchVi,
        fromPalaceName,
        ...(fromStemVi ? { fromStemVi } : {}),
        flights: branchFlights,
      });
      outboundFlights.push(...branchFlights);
    }
  }

  return { flightsByBranch, phiCungMatrix, outboundFlights };
}

function buildBacPhaiLaiNhanContext(
  rawLn: NonNullable<BundleForEvidenceInput['activeSheet']>['laiNhanCung'],
  palaceByBranch: ReadonlyMap<number, BundlePalaceForEvidence>,
  flightsByBranch: ReadonlyMap<number, readonly BacPhaiPhiTinhFlightInput[]>,
): BacPhaiLaiNhanExtendedInput | undefined {
  if (
    !rawLn ||
    !isValidBranchIndex(rawLn.primaryBranchIndex) ||
    typeof rawLn.primaryPalaceName !== 'string' ||
    typeof rawLn.primaryBranchVi !== 'string'
  ) {
    return undefined;
  }

  const lnStemVi =
    cleanNonEmptyString(rawLn.stemVi) ??
    cleanNonEmptyString(palaceByBranch.get(rawLn.primaryBranchIndex)?.stemVi);
  const palaceGroup =
    cleanNonEmptyString(rawLn.palaceGroup) ??
    getBacPhaiPalaceGroupVi(rawLn.primaryPalaceName);
  const rawTheDung = rawLn.theDung;

  let dungTargets: BacPhaiLaiNhanDungTargetInput[] = [];
  if (Array.isArray(rawTheDung?.dungTargets) && rawTheDung.dungTargets.length > 0) {
    for (const dt of rawTheDung.dungTargets) {
      const normTransform = normalizeSihuaTransformName(dt.transform);
      const starName = cleanNonEmptyString(dt.starName);
      const targetBranchIndex = isValidBranchIndex(dt.targetBranchIndex)
        ? dt.targetBranchIndex
        : undefined;
      if (!normTransform || !starName || targetBranchIndex === undefined) continue;
      const targetPalace = palaceByBranch.get(targetBranchIndex);
      const targetBranchVi =
        cleanNonEmptyString(dt.targetBranchVi) ??
        targetPalace?.branchVi ??
        SHICHEN_BRANCHES[targetBranchIndex]!;
      const targetPalaceName =
        cleanNonEmptyString(dt.targetPalaceName) ?? targetPalace?.palaceName ?? '';
      const targetPalaceGroup =
        cleanNonEmptyString(dt.targetPalaceGroup) ?? getBacPhaiPalaceGroupVi(targetPalaceName);
      const oppositeBranchIndex = isValidBranchIndex(dt.oppositeBranchIndex)
        ? dt.oppositeBranchIndex
        : (targetBranchIndex + 6) % 12;
      const oppositePalaceName =
        cleanNonEmptyString(dt.oppositePalaceName) ??
        palaceByBranch.get(oppositeBranchIndex)?.palaceName ??
        '';
      dungTargets.push({
        transform: normTransform,
        starName: normalizeBacPhaiStarName(starName),
        targetBranchIndex,
        targetBranchVi,
        targetPalaceName,
        targetPalaceGroup,
        oppositeBranchIndex,
        oppositePalaceName,
        isSelfTransform: Boolean(dt.isSelfTransform),
        isXungMenh: Boolean(dt.isXungMenh),
        isXungDoiCung: Boolean(dt.isXungDoiCung),
        isNhapKho: Boolean(dt.isNhapKho),
      });
    }
  }

  if (dungTargets.length === 0) {
    const rawLnFlights = Array.isArray(rawLn.flights)
      ? rawLn.flights
          .map((f) => normalizeRawPhiTinhFlight(f, palaceByBranch, rawLn.primaryBranchIndex ?? undefined))
          .filter((f): f is BacPhaiPhiTinhFlightInput => Boolean(f))
      : [];
    const sourceFlights =
      rawLnFlights.length > 0
        ? sortBacPhaiFlights(rawLnFlights)
        : (flightsByBranch.get(rawLn.primaryBranchIndex) ?? []);
    dungTargets = sourceFlights.map((f) => buildBacPhaiDungTargetFromFlight(f, palaceByBranch));
  }

  const noiCungFlightCount =
    typeof rawTheDung?.noiCungFlightCount === 'number'
      ? rawTheDung.noiCungFlightCount
      : dungTargets.filter((t) => t.targetPalaceGroup === 'LUC_NOI_CUNG').length;
  const ngoaiCungFlightCount =
    typeof rawTheDung?.ngoaiCungFlightCount === 'number'
      ? rawTheDung.ngoaiCungFlightCount
      : dungTargets.filter((t) => t.targetPalaceGroup !== 'LUC_NOI_CUNG').length;
  const thePalaceName = cleanNonEmptyString(rawTheDung?.thePalaceName) ?? rawLn.primaryPalaceName;
  const thePalaceGroup = cleanNonEmptyString(rawTheDung?.thePalaceGroup) ?? palaceGroup;
  const theRoleVi =
    cleanNonEmptyString(rawTheDung?.theRoleVi) ?? getBacPhaiTheRoleVi(thePalaceGroup);
  const isTuHoaOnLaiNhan = Boolean(rawLn.isTuHoaOnLaiNhan);
  const summaryVi =
    cleanNonEmptyString(rawTheDung?.summaryVi) ??
    `Lai Nhân Cung tại ${thePalaceName} (${
      thePalaceGroup === 'LUC_NOI_CUNG' ? 'Lục Nội / Ngã Cung' : 'Lục Ngoại / Tha Cung'
    }): ${noiCungFlightCount} hóa nhập Lục Nội, ${ngoaiCungFlightCount} hóa nhập Lục Ngoại${
      isTuHoaOnLaiNhan ? ' (có Tự Hóa trên trục Thể)' : ''
    }.`;

  return {
    primaryBranchIndex: rawLn.primaryBranchIndex,
    primaryBranchVi: rawLn.primaryBranchVi,
    primaryPalaceName: rawLn.primaryPalaceName,
    ...(lnStemVi ? { stemVi: lnStemVi } : {}),
    palaceGroup,
    noiCungFlightCount,
    ngoaiCungFlightCount,
    isTuHoaOnLaiNhan,
    theDung: {
      thePalaceName,
      thePalaceGroup,
      theRoleVi,
      dungTargets,
      noiCungFlightCount,
      ngoaiCungFlightCount,
      summaryVi,
    },
  };
}

function buildBacPhaiDaiHanSihua(
  sheet: NonNullable<BundleForEvidenceInput['activeSheet']>,
  sortedPalaces: readonly BundlePalaceForEvidence[],
  palaceByBranch: ReadonlyMap<number, BundlePalaceForEvidence>,
  resolvedTiming: ReadingTimingContextInput | undefined,
  gengVariant: string | undefined,
): BacPhaiDaiHanSihuaContextInput | undefined {
  const rawDh = sheet.daiHanSihua;
  const currentCycle = Array.isArray(sheet.daiHanCycles)
    ? sheet.daiHanCycles.find((c) => c.isCurrent)
    : undefined;
  const palaceBranchIndex = isValidBranchIndex(resolvedTiming?.daiHanPalaceBranch)
    ? resolvedTiming.daiHanPalaceBranch
    : isValidBranchIndex(rawDh?.palaceBranchIndex)
      ? rawDh.palaceBranchIndex
      : isValidBranchIndex(sheet.luuNienSummary?.activeDaiHanPalaceBranch)
        ? sheet.luuNienSummary.activeDaiHanPalaceBranch
        : isValidBranchIndex(currentCycle?.branchIndex)
          ? currentCycle.branchIndex
          : undefined;
  const dhPalace =
    palaceBranchIndex !== undefined ? palaceByBranch.get(palaceBranchIndex) : undefined;
  const matchingCycle =
    palaceBranchIndex !== undefined && Array.isArray(sheet.daiHanCycles)
      ? sheet.daiHanCycles.find((c) => c.branchIndex === palaceBranchIndex)
      : currentCycle;
  const palaceBranchVi =
    cleanNonEmptyString(resolvedTiming?.daiHanBranchVi) ??
    cleanNonEmptyString(rawDh?.palaceBranchVi) ??
    dhPalace?.branchVi ??
    (palaceBranchIndex !== undefined ? SHICHEN_BRANCHES[palaceBranchIndex] : undefined);
  const palaceName =
    cleanNonEmptyString(resolvedTiming?.daiHanPalaceName) ??
    cleanNonEmptyString(rawDh?.palaceName) ??
    dhPalace?.palaceName ??
    cleanNonEmptyString(matchingCycle?.palaceName);
  const stemVi =
    cleanNonEmptyString(resolvedTiming?.daiHanStemVi) ??
    cleanNonEmptyString(rawDh?.stemVi) ??
    cleanNonEmptyString(dhPalace?.stemVi) ??
    cleanNonEmptyString(matchingCycle?.stemVi);
  const startAge =
    resolvedTiming?.daiHanStartAge ??
    (isValidAge(rawDh?.startAge)
      ? rawDh.startAge
      : isValidAge(dhPalace?.daiHanStartAge)
        ? dhPalace.daiHanStartAge
        : isValidAge(matchingCycle?.startAge)
          ? matchingCycle.startAge
          : undefined);
  const endAge =
    resolvedTiming?.daiHanEndAge ??
    (isValidAge(rawDh?.endAge)
      ? rawDh.endAge
      : isValidAge(dhPalace?.daiHanEndAge)
        ? dhPalace.daiHanEndAge
        : isValidAge(matchingCycle?.endAge)
          ? matchingCycle.endAge
          : undefined);

  const fromTiming =
    resolvedTiming?.daiHanSihua && resolvedTiming.daiHanSihua.length > 0
      ? normalizeSihuaList(resolvedTiming.daiHanSihua, sortedPalaces, true)
      : [];
  const fromSheet =
    fromTiming.length > 0
      ? fromTiming
      : normalizeSihuaList(rawDh?.transforms ?? matchingCycle?.transforms, sortedPalaces, true);
  const transforms =
    fromSheet.length > 0
      ? fromSheet
      : stemVi && sortedPalaces.length > 0
        ? computeBacPhaiSihuaForStem(stemVi, sortedPalaces, gengVariant)
        : [];

  if (transforms.length === 0 && (palaceBranchIndex === undefined || !stemVi)) {
    return undefined;
  }
  return {
    ...(palaceBranchIndex !== undefined ? { palaceBranchIndex } : {}),
    ...(palaceBranchVi ? { palaceBranchVi } : {}),
    ...(palaceName ? { palaceName } : {}),
    ...(stemVi ? { stemVi } : {}),
    ...(startAge !== undefined ? { startAge } : {}),
    ...(endAge !== undefined ? { endAge } : {}),
    transforms,
  };
}

function buildBacPhaiTuHoaContext(
  sortedPalaces: readonly BundlePalaceForEvidence[],
  palaceByBranch: ReadonlyMap<number, BundlePalaceForEvidence>,
  flightsByBranch: ReadonlyMap<number, readonly BacPhaiPhiTinhFlightInput[]>,
  outboundFlights: readonly BacPhaiPhiTinhFlightInput[],
  cycleStemByBranch: ReadonlyMap<number, string>,
  gengVariant: string | undefined,
): {
  readonly tuHoaByBranch: readonly BacPhaiPalaceTuHoaEntryInput[];
  readonly selfTransforms: readonly BacPhaiSelfTransformInput[];
} {
  const resolveStar = (
    palace: BundlePalaceForEvidence,
    kind: 'ly_tam' | 'huong_tam' | 'opposite_outward',
    normTransform: string,
    explicitStar?: string | null,
  ): string | undefined => {
    if (typeof explicitStar === 'string' && explicitStar.trim()) {
      return normalizeBacPhaiStarName(explicitStar);
    }
    const oppIdx = (palace.branchIndex + 6) % 12;
    const searchBranch = kind === 'huong_tam' ? oppIdx : palace.branchIndex;
    const viaFlight = (flightsByBranch.get(searchBranch) ?? []).find((f) => {
      if (f.transform !== normTransform) return false;
      if (kind === 'ly_tam') return f.isSelfTransform;
      if (kind === 'huong_tam') return f.targetBranchIndex === palace.branchIndex;
      return f.targetBranchIndex === oppIdx;
    });
    if (viaFlight?.starName) return normalizeBacPhaiStarName(viaFlight.starName);

    const sourcePalace = kind === 'huong_tam' ? palaceByBranch.get(oppIdx) : palace;
    const tuple = getBacPhaiSihuaTuple(cleanNonEmptyString(sourcePalace?.stemVi), gengVariant);
    const tIdx = SIHUA_ORDER.indexOf(normTransform as (typeof SIHUA_ORDER)[number]);
    if (tuple && tIdx >= 0) {
      const candidate = normalizeBacPhaiStarName(tuple[tIdx]!);
      const hostPalace = kind === 'opposite_outward' ? palaceByBranch.get(oppIdx) : palace;
      if (
        hostPalace &&
        (hostPalace.majorStars.some((s) => normalizeBacPhaiStarName(s.name) === candidate) ||
          hostPalace.minorStars.some((s) => normalizeBacPhaiStarName(s.name) === candidate))
      ) {
        return candidate;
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

  const tuHoaByBranch: BacPhaiPalaceTuHoaEntryInput[] = [];

  for (const p of sortedPalaces) {
    const oppIdx = (p.branchIndex + 6) % 12;
    const oppPalace = palaceByBranch.get(oppIdx);

    const selfItems: BacPhaiTuHoaItemInput[] = Array.isArray(p.selfTransforms)
      ? p.selfTransforms
          .map((st): BacPhaiTuHoaItemInput | undefined => {
            const normTransform = normalizeSihuaTransformName(st.transform);
            if (!normTransform) return undefined;
            const starName = resolveStar(p, 'ly_tam', normTransform, st.starName);
            return {
              transform: normTransform,
              ...(starName ? { starName } : {}),
              kind: cleanNonEmptyString(st.kind) ?? 'TU_HOA_BAN_CUNG',
              targetBranchIndex: isValidBranchIndex(st.targetBranchIndex)
                ? st.targetBranchIndex
                : p.branchIndex,
              targetBranchVi: cleanNonEmptyString(st.targetBranchVi) ?? p.branchVi,
              targetPalaceName: cleanNonEmptyString(st.targetPalaceName) ?? p.palaceName,
            };
          })
          .filter((x): x is BacPhaiTuHoaItemInput => Boolean(x))
      : (flightsByBranch.get(p.branchIndex) ?? [])
          .filter((f) => f.isSelfTransform)
          .map((f) => ({
            transform: f.transform,
            starName: f.starName,
            kind: 'TU_HOA_BAN_CUNG',
            targetBranchIndex: p.branchIndex,
            targetBranchVi: p.branchVi,
            targetPalaceName: p.palaceName,
          }));

    const centripetalItems: BacPhaiTuHoaItemInput[] = Array.isArray(p.centripetalTransforms)
      ? p.centripetalTransforms
          .map((ct): BacPhaiTuHoaItemInput | undefined => {
            const normTransform = normalizeSihuaTransformName(ct.transform);
            if (!normTransform) return undefined;
            const starName = resolveStar(p, 'huong_tam', normTransform, ct.starName);
            const sourceBranchIndex = isValidBranchIndex(ct.sourceBranchIndex)
              ? ct.sourceBranchIndex
              : oppIdx;
            const sourceBranchVi =
              cleanNonEmptyString(ct.sourceBranchVi) ??
              oppPalace?.branchVi ??
              SHICHEN_BRANCHES[sourceBranchIndex];
            const sourcePalaceName =
              cleanNonEmptyString(ct.sourcePalaceName) ?? oppPalace?.palaceName;
            return {
              transform: normTransform,
              ...(starName ? { starName } : {}),
              kind: cleanNonEmptyString(ct.kind) ?? 'TU_HOA_HUONG_TAM',
              sourceBranchIndex,
              ...(sourceBranchVi ? { sourceBranchVi } : {}),
              ...(sourcePalaceName ? { sourcePalaceName } : {}),
              targetBranchIndex: isValidBranchIndex(ct.targetBranchIndex)
                ? ct.targetBranchIndex
                : p.branchIndex,
              targetBranchVi: cleanNonEmptyString(ct.targetBranchVi) ?? p.branchVi,
              targetPalaceName: cleanNonEmptyString(ct.targetPalaceName) ?? p.palaceName,
            };
          })
          .filter((x): x is BacPhaiTuHoaItemInput => Boolean(x))
      : (flightsByBranch.get(oppIdx) ?? [])
          .filter((f) => f.targetBranchIndex === p.branchIndex)
          .map((f) => ({
            transform: f.transform,
            starName: f.starName,
            kind: 'TU_HOA_HUONG_TAM',
            sourceBranchIndex: oppIdx,
            ...(oppPalace?.branchVi ? { sourceBranchVi: oppPalace.branchVi } : {}),
            ...(oppPalace?.palaceName ? { sourcePalaceName: oppPalace.palaceName } : {}),
            targetBranchIndex: p.branchIndex,
            targetBranchVi: p.branchVi,
            targetPalaceName: p.palaceName,
          }));

    const oppositeOutwardItems: BacPhaiTuHoaItemInput[] = Array.isArray(p.oppositeOutwardTransforms)
      ? p.oppositeOutwardTransforms
          .map((ot): BacPhaiTuHoaItemInput | undefined => {
            const normTransform = normalizeSihuaTransformName(ot.transform);
            if (!normTransform) return undefined;
            const starName = resolveStar(p, 'opposite_outward', normTransform, ot.starName);
            const targetBranchIndex = isValidBranchIndex(ot.targetBranchIndex)
              ? ot.targetBranchIndex
              : oppIdx;
            const targetBranchVi =
              cleanNonEmptyString(ot.targetBranchVi) ??
              oppPalace?.branchVi ??
              SHICHEN_BRANCHES[targetBranchIndex];
            const targetPalaceName =
              cleanNonEmptyString(ot.targetPalaceName) ?? oppPalace?.palaceName;
            return {
              transform: normTransform,
              ...(starName ? { starName } : {}),
              kind: cleanNonEmptyString(ot.kind) ?? 'HOA_XUAT_DOI_CUNG',
              targetBranchIndex,
              ...(targetBranchVi ? { targetBranchVi } : {}),
              ...(targetPalaceName ? { targetPalaceName } : {}),
            };
          })
          .filter((x): x is BacPhaiTuHoaItemInput => Boolean(x))
      : (flightsByBranch.get(p.branchIndex) ?? [])
          .filter((f) => f.targetBranchIndex === oppIdx)
          .map((f) => ({
            transform: f.transform,
            starName: f.starName,
            kind: 'HOA_XUAT_DOI_CUNG',
            targetBranchIndex: f.targetBranchIndex,
            targetBranchVi: f.targetBranchVi,
            targetPalaceName: f.targetPalaceName,
          }));

    const hasLy = selfItems.length > 0;
    const hasHuong = centripetalItems.length > 0;
    const hasSongTuHoa =
      typeof p.hasSongTuHoa === 'boolean'
        ? p.hasSongTuHoa
        : (hasLy && hasHuong) || selfItems.length >= 2 || centripetalItems.length >= 2;
    const songTuHoaKind =
      cleanNonEmptyString(p.songTuHoaKind) ??
      (hasLy && hasHuong
        ? 'LY_TAM_VA_HUONG_TAM'
        : selfItems.length >= 2
          ? 'SONG_LY_TAM'
          : centripetalItems.length >= 2
            ? 'SONG_HUONG_TAM'
            : 'NONE');
    const tuHoaClass =
      cleanNonEmptyString(p.tuHoaClass) ??
      (hasSongTuHoa ? 'SONG_TU_HOA' : hasLy ? 'LY_TAM' : hasHuong ? 'HUONG_TAM' : 'NONE');
    const pStem = cleanNonEmptyString(p.stemVi) ?? cycleStemByBranch.get(p.branchIndex);

    tuHoaByBranch.push({
      branchIndex: p.branchIndex,
      branchVi: p.branchVi,
      palaceName: p.palaceName,
      ...(pStem ? { stemVi: pStem } : {}),
      selfTransforms: selfItems,
      centripetalTransforms: centripetalItems,
      oppositeOutwardTransforms: oppositeOutwardItems,
      hasSongTuHoa,
      songTuHoaKind,
      tuHoaClass,
    });

    if (p.palaceName === 'Tật Ách') continue;
    for (const st of selfItems) {
      pushSelf({
        branchIndex: p.branchIndex,
        branchVi: p.branchVi,
        palaceName: p.palaceName,
        kind: 'ly_tam',
        transform: st.transform,
        ...(st.starName ? { starName: st.starName } : {}),
      });
    }
    for (const ct of centripetalItems) {
      pushSelf({
        branchIndex: p.branchIndex,
        branchVi: p.branchVi,
        palaceName: p.palaceName,
        kind: 'huong_tam',
        transform: ct.transform,
        ...(ct.starName ? { starName: ct.starName } : {}),
        ...(ct.sourcePalaceName ? { sourcePalaceName: ct.sourcePalaceName } : {}),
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

  return { tuHoaByBranch, selfTransforms };
}

export function extractBacPhaiContext(
  sheet: BundleForEvidenceInput['activeSheet'],
  palaces: readonly BundlePalaceForEvidence[],
  hourKnown: boolean,
  resolvedTiming?: ReadingTimingContextInput | undefined,
  natalSihua?: readonly ReadingSihuaTransformInput[] | undefined,
): BacPhaiContextExtendedInput | undefined {
  if (!hourKnown || !sheet) return undefined;

  const sortedPalaces = [...palaces]
    .filter((p) => isValidBranchIndex(p.branchIndex))
    .sort((a, b) => a.branchIndex - b.branchIndex);
  const palaceByBranch = new Map<number, BundlePalaceForEvidence>();
  for (const p of sortedPalaces) palaceByBranch.set(p.branchIndex, p);

  const gengVariant = cleanNonEmptyString(sheet.gengSihuaVariant);
  const cycleStemByBranch = new Map<number, string>();
  if (Array.isArray(sheet.daiHanCycles)) {
    for (const c of sheet.daiHanCycles) {
      const s = cleanNonEmptyString(c.stemVi);
      if (isValidBranchIndex(c.branchIndex) && s) cycleStemByBranch.set(c.branchIndex, s);
    }
  }

  const { flightsByBranch, phiCungMatrix, outboundFlights } =
    buildBacPhaiPhiCungMatrixAndFlights(sheet, sortedPalaces, palaceByBranch, cycleStemByBranch, gengVariant);
  const laiNhanCung = buildBacPhaiLaiNhanContext(sheet.laiNhanCung, palaceByBranch, flightsByBranch);
  const banMenhSihua =
    natalSihua && natalSihua.length > 0
      ? normalizeSihuaList(natalSihua, sortedPalaces, true)
      : resolvedTiming?.banMenhSihua && resolvedTiming.banMenhSihua.length > 0
        ? normalizeSihuaList(resolvedTiming.banMenhSihua, sortedPalaces, true)
        : extractBanMenhSihua(sortedPalaces, true);
  const daiHanSihua = buildBacPhaiDaiHanSihua(
    sheet,
    sortedPalaces,
    palaceByBranch,
    resolvedTiming,
    gengVariant,
  );
  const luuNienSihua =
    resolvedTiming?.luuNienSihua && resolvedTiming.luuNienSihua.length > 0
      ? normalizeSihuaList(resolvedTiming.luuNienSihua, sortedPalaces, true)
      : normalizeSihuaList(sheet.luuNienSihua, sortedPalaces, true);
  const { tuHoaByBranch, selfTransforms } = buildBacPhaiTuHoaContext(
    sortedPalaces,
    palaceByBranch,
    flightsByBranch,
    outboundFlights,
    cycleStemByBranch,
    gengVariant,
  );

  if (
    !laiNhanCung &&
    outboundFlights.length === 0 &&
    phiCungMatrix.length === 0 &&
    selfTransforms.length === 0 &&
    tuHoaByBranch.length === 0 &&
    !daiHanSihua &&
    luuNienSihua.length === 0 &&
    banMenhSihua.length === 0
  ) {
    return undefined;
  }

  return {
    ...(laiNhanCung ? { laiNhanCung } : {}),
    ...(outboundFlights.length > 0 ? { outboundFlights } : {}),
    ...(phiCungMatrix.length > 0 ? { phiCungMatrix } : {}),
    ...(selfTransforms.length > 0 ? { selfTransforms } : {}),
    ...(tuHoaByBranch.length > 0 ? { tuHoaByBranch } : {}),
    ...(daiHanSihua ? { daiHanSihua } : {}),
    ...(luuNienSihua.length > 0 ? { luuNienSihua } : {}),
    ...(banMenhSihua.length > 0 ? { banMenhSihua } : {}),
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
      ? extractBacPhaiContext(sheet, palaces, hourKnown, timing, timing?.banMenhSihua)
      : undefined;

  const rawDayAmbiguity = b.temporal?.uncertainty?.isSolarTermDayAmbiguity;
  const isSolarTermDayAmbiguity =
    typeof rawDayAmbiguity === 'boolean'
      ? rawDayAmbiguity
      : Boolean(b.temporal?.uncertainty?.isSolarTermBoundaryAmbiguous);
  const solarTermNameVi =
    typeof b.temporal?.solarTerm?.termNameVi === 'string' && b.temporal.solarTerm.termNameVi.trim()
      ? b.temporal.solarTerm.termNameVi.trim()
      : undefined;

  return buildReadingDocumentV2({
    silo: normalizedSilo,
    hourKnown,
    hourCertaintyMode,
    targetYear,
    palacesByBranch: palacesForDoc,
    ...(isSolarTermDayAmbiguity ? { isSolarTermDayAmbiguity: true } : {}),
    ...(solarTermNameVi ? { solarTermNameVi } : {}),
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
