import type {
  GroundedReadingTopic,
  HourCertaintyMode,
} from '../../../shared/contracts/groundedReadingTypes.js';
import type {
  BaziTopicEvaluator,
  TopicBaziInput,
  TopicPalaceInput,
} from '../../../shared/engine/composer/topicEvidenceCore.js';
import type {
  BacPhaiContextInput,
  BacPhaiLaiNhanInput,
  BacPhaiPhiTinhFlightInput,
  BacPhaiSelfTransformInput,
} from '../../../shared/engine/composer/readingDocumentBuilder.js';
import type { ReadingSihuaTransformInput } from '../../../shared/contracts/readingDocument.js';
import type { BaziGuardDungThanSynthesisInput } from '../../../shared/engine/helpers/baziPolicyGuard.js';

export type NormalizedSilo = 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';
export type BaziFiveElementVi = 'Mộc' | 'Hỏa' | 'Thổ' | 'Kim' | 'Thủy';

export interface RawTuHoaEntry {
  readonly transform?: string | null | undefined;
  readonly starName?: string | null | undefined;
  readonly kind?: string | null | undefined;
  readonly tuHoaDirection?: string | null | undefined;
  readonly targetBranchIndex?: number | null | undefined;
  readonly targetBranchVi?: string | null | undefined;
  readonly targetPalaceName?: string | null | undefined;
}

export interface RawCentripetalTuHoaEntry extends RawTuHoaEntry {
  readonly sourceBranchIndex?: number | null | undefined;
  readonly sourceBranchVi?: string | null | undefined;
  readonly sourcePalaceName?: string | null | undefined;
}

export interface RawPhiTinhFlight {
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

export interface RawBundleSihuaItem {
  readonly transform?: string | null | undefined;
  readonly transformVi?: string | null | undefined;
  readonly starName?: string | null | undefined;
  readonly branchIndex?: number | null | undefined;
  readonly branchVi?: string | null | undefined;
  readonly palaceName?: string | null | undefined;
}

export interface RawLaiNhanDungTarget {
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

export interface RawPhiCungMatrixRow {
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
  readonly solverReport?: {
    readonly appliedDefeaters?: readonly RawAppliedDefeater[] | undefined;
    readonly applied_defeaters?: readonly RawAppliedDefeater[] | undefined;
  } | null | undefined;
}

export interface RawAppliedDefeater {
  readonly defeaterRuleId?: string | null | undefined;
  readonly defeater_rule_id?: string | null | undefined;
  readonly targetRuleId?: string | null | undefined;
  readonly target_rule_id?: string | null | undefined;
  readonly reasonVi?: string | null | undefined;
  readonly reason_vi?: string | null | undefined;
  readonly blockerCode?: string | null | undefined;
  readonly blocker_code?: string | null | undefined;
  readonly palace?: string | null | undefined;
  readonly system?: string | null | undefined;
  readonly priority?: number | undefined;
}

export interface BuildEvidencePacketOptions {
  readonly hourCertaintyMode?: HourCertaintyMode | undefined;
  readonly baziEvaluatorOverrides?: Partial<Record<GroundedReadingTopic, BaziTopicEvaluator>> | undefined;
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
