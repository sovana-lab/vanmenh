/**
 * ADR-001 Shared Contract (Tier 0 — Browser-safe, zero runtime engine deps).
 * Canonical server-authored ReadingDocumentV2 schema consumed by all 4 Web reading
 * surfaces (PlainReadingView, DateReading, PalaceEditorialSheet, PrintFullDossier)
 * and Remote MCP v2 tools (Design Doc B).
 */
import type {
  CrossCheckVerdict,
  GroundedReadingTopic,
  IndependentDirection,
  SourceExcerpt,
} from './groundedReadingTypes.js';

export const READING_DOCUMENT_SCHEMA_VERSION = '2.0.0' as const;

export const READING_CHAPTER_IDS = [
  'ban-than',
  'nghe',
  'tai-dien',
  'tinh-cam',
  'tat-ach',
  'theo-nam',
] as const;

export type ReadingChapterId = (typeof READING_CHAPTER_IDS)[number];

export type ReadingSiloId = 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';

export type ReadingDocumentMode = 'full_6_chapters' | 'date_only';

export type ReadingQaTopicId =
  | 'cong-danh'
  | 'tien-bac'
  | 'tinh-duyen'
  | 'nha-dat'
  | 'suc-khoe'
  | 'con-cai'
  | 'nam-hien-tai';

export const READING_CHAPTER_FOCUS_TOPICS: Readonly<Record<ReadingChapterId, string>> = {
  'ban-than': 'Cốt cách Mệnh – Thân',
  nghe: 'Đường học & Đường nghề',
  'tai-dien': 'Tài lộc & Điền sản',
  'tinh-cam': 'Tình duyên & Gia đạo',
  'tat-ach': 'Dưỡng sinh & Tu dưỡng',
  'theo-nam': 'Vận hạn năm',
};

export const READING_CHAPTER_QA_TOPIC_IDS: Readonly<Record<ReadingChapterId, ReadingQaTopicId>> = {
  'ban-than': 'cong-danh',
  nghe: 'cong-danh',
  'tai-dien': 'tien-bac',
  'tinh-cam': 'tinh-duyen',
  'tat-ach': 'suc-khoe',
  'theo-nam': 'nam-hien-tai',
};

export interface QuickFactChipV2 {
  readonly labelVi: string;
  readonly valueVi: string;
}

export interface HeroSummaryV2 {
  readonly headlineVi: string;
  readonly subtitleVi: string;
  readonly keyTakeawaysVi: readonly string[];
  readonly chartBasisMetaVi: string;
  readonly menhSummaryVi?: string | undefined;
  readonly thanSummaryVi?: string | undefined;
  readonly menhCucRelationVi?: string | undefined;
  readonly seasonMetaVi?: string | undefined;
  readonly verdictHeadlineVi?: string | undefined;
  readonly quickFacts?: readonly QuickFactChipV2[] | undefined;
}

export interface ChapterBaziBlockV2 {
  readonly verdict: CrossCheckVerdict;
  readonly verdictLabelVi: string;
  readonly tuviDirection: IndependentDirection;
  readonly baziDirection: IndependentDirection;
  readonly summaryVi: string;
  readonly comparisonSummaryVi?: string | undefined;
  readonly practicalShiftVi: string;
  readonly baziSourceId: string;
  readonly baziSourceVi: string;
  readonly flipConditionVi: string;
  readonly dieuHauNoteVi?: string | undefined;
  readonly dieuHauSourceVi?: string | undefined;
}

export interface ProvenanceRuleItemV2 {
  readonly ruleId: string;
  readonly section: string;
  readonly sourceId: string;
  readonly sourceLabelVi: string;
  readonly palace: string;
  readonly term: string;
  readonly placementVi: string;
  readonly meaningVi: string;
  readonly practicalCueVi?: string | undefined;
  readonly flipConditionVi: string;
  readonly direction: IndependentDirection;
  readonly isBorrowed?: boolean | undefined;
  readonly toanThuNoteVi?: string | undefined;
}

export interface ChapterProvenanceBaziBasisV2 {
  readonly sourceId: string;
  readonly sourceVi: string;
  readonly summaryVi: string;
  readonly flipConditionVi: string;
  readonly dieuHauSourceVi?: string | undefined;
}

export interface ChapterProvenanceDrawerV2 {
  readonly ruleCount: number;
  readonly rules: readonly ProvenanceRuleItemV2[];
  readonly baziBasis?: ChapterProvenanceBaziBasisV2 | undefined;
  readonly supportingExcerpts: readonly SourceExcerpt[];
}

export type ChapterSubSectionKind = 'core' | 'interactions' | 'timing' | 'guidance';

export interface ChapterSubSectionV2 {
  readonly id: string;
  readonly kind: ChapterSubSectionKind;
  readonly headingVi: string;
  readonly bodyVi: string;
  readonly highlightsVi?: readonly string[] | undefined;
}

export interface ChapterDocumentV2 {
  readonly id: ReadingChapterId;
  readonly titleVi: string;
  readonly topic?: GroundedReadingTopic | undefined;
  readonly hasTuViRules: boolean;
  readonly hasBaziCrossCheck: boolean;
  readonly leadParagraphVi: string;
  readonly sections?: readonly ChapterSubSectionV2[] | undefined;
  readonly practicalImplicationVi: string;
  readonly guidanceBulletsVi?: readonly string[] | undefined;
  readonly culturalScopeNoteVi?: string | undefined;
  readonly baziBlock?: ChapterBaziBlockV2 | undefined;
  readonly abstentionVi?: string | undefined;
  readonly provenance: ChapterProvenanceDrawerV2;
  readonly packetHash?: string | undefined;
  readonly wordCount: number;
  readonly readingMinutes?: number | undefined;
  readonly themeTitleVi?: string | undefined;
  readonly storyLeadVi?: string | undefined;
  readonly followUpQuestionsVi?: readonly string[] | undefined;
}

export interface TanBienBirthContextItemV2 {
  readonly section: string;
  readonly labelVi: string;
  readonly detailVi: string;
  readonly sourceVi: string;
}

export interface TanBienBirthContextV2 {
  readonly seasonVi?: string | undefined;
  readonly napAmVi?: string | undefined;
  readonly items: readonly TanBienBirthContextItemV2[];
}

export interface DateReadingPillarV2 {
  readonly roleVi: string;
  readonly stemVi: string;
  readonly branchVi: string;
  readonly labelVi: string;
  readonly napAmVi?: string | undefined;
}

export interface DateReadingV2 {
  readonly headlineVi: string;
  readonly explanationVi: string;
  readonly pillars: readonly DateReadingPillarV2[];
  readonly dayMasterVi?: string | undefined;
  readonly dayOnlyBaziNotesVi: readonly string[];
  readonly dieuHauNoteVi?: string | undefined;
  readonly tanBienBirthContext?: TanBienBirthContextV2 | undefined;
  readonly hourRectificationHintVi: string;
}

export interface PalaceReadingNoteV2 {
  readonly id: string;
  readonly palace: string;
  readonly section: string;
  readonly sourceLines?: string | undefined;
  readonly term: string;
  readonly placementVi: string;
  readonly meaningVi: string;
  readonly practicalCueVi: string;
  readonly flipConditionVi: string;
  readonly sourceVi: string;
  readonly direction?: IndependentDirection | undefined;
  readonly toanThuNoteVi?: string | undefined;
}

export interface PalaceReadingDetailV2 {
  readonly branchIndex: number;
  readonly branchVi: string;
  readonly palaceName: string;
  readonly isFivePalaceSource: boolean;
  readonly supported: boolean;
  readonly summaryVi: string;
  readonly notes: readonly PalaceReadingNoteV2[];
  readonly abstentionVi: string | null;
  readonly vcdNoticeVi: string | null;
  readonly culturalScopeNoteVi?: string | undefined;
}

export interface ReadingDocumentV2 {
  readonly schemaVersion: typeof READING_DOCUMENT_SCHEMA_VERSION;
  readonly ruleVersion: string;
  readonly mode: ReadingDocumentMode;
  readonly silo: ReadingSiloId;
  readonly siloBoundaryNoteVi?: string | undefined;
  readonly targetYear: number;
  readonly hero: HeroSummaryV2;
  readonly chapters: readonly ChapterDocumentV2[];
  readonly dateReading?: DateReadingV2 | undefined;
  readonly palaceDetailsByBranch: Readonly<Record<number, PalaceReadingDetailV2>>;
  readonly tanBienBirthContext?: TanBienBirthContextV2 | undefined;
  readonly methodologyFooterVi: string;
}

// ---------------------------------------------------------------------------
// Tier-0 Input / Evidence Context Contracts (in-memory only, zero PII, never
// serialized onto ReadingDocumentV2 so wire payload budget stays lean).
// ---------------------------------------------------------------------------

export interface ReadingSihuaTransformInput {
  readonly transformVi: string;
  readonly starName: string;
  readonly branchIndex?: number | undefined;
  readonly branchVi?: string | undefined;
  readonly palaceName?: string | undefined;
}

export interface ReadingBaziDaiVanInput {
  readonly labelVi: string;
  readonly stemVi?: string | undefined;
  readonly branchVi?: string | undefined;
  readonly startAge?: number | undefined;
  readonly endAge?: number | undefined;
  readonly tenGodVi?: string | undefined;
  readonly napAmVi?: string | undefined;
}

export interface ReadingTimingContextInput {
  readonly targetYear?: number | undefined;
  readonly yearCanChiVi?: string | undefined;
  readonly nominalAge?: number | undefined;
  readonly banMenhSihua?: readonly ReadingSihuaTransformInput[] | undefined;
  readonly daiHanStartAge?: number | undefined;
  readonly daiHanEndAge?: number | undefined;
  readonly daiHanPalaceBranch?: number | null | undefined;
  readonly daiHanPalaceName?: string | undefined;
  readonly daiHanBranchVi?: string | undefined;
  readonly daiHanStemVi?: string | undefined;
  readonly daiHanSihua?: readonly ReadingSihuaTransformInput[] | undefined;
  readonly luuNienPalaceBranch?: number | null | undefined;
  readonly luuNienPalaceName?: string | undefined;
  readonly luuNienBranchVi?: string | undefined;
  readonly tieuHanPalaceBranch?: number | null | undefined;
  readonly tieuHanPalaceName?: string | undefined;
  readonly tieuHanBranchVi?: string | undefined;
  readonly luuNienSihua?: readonly ReadingSihuaTransformInput[] | undefined;
  readonly activeBaziDaiVanVi?: string | undefined;
  readonly activeBaziDaiVan?: ReadingBaziDaiVanInput | undefined;
  readonly baziPhuUcDungThanVi?: string | undefined;
}

export interface ReadingChartMetaInput {
  readonly cucNameVi?: string | undefined;
  readonly menhCucRelationVi?: string | undefined;
  readonly amDuongLyVi?: string | undefined;
  readonly yinYangLabelVi?: string | undefined;
  readonly napAmVi?: string | undefined;
  readonly lunarSeasonVi?: string | undefined;
  readonly menhChu?: string | undefined;
  readonly thanChu?: string | undefined;
}

export interface ReadingPalaceAgeMeta {
  readonly branchIndex: number;
  readonly stemVi?: string | undefined;
  readonly daiHanStartAge?: number | undefined;
  readonly daiHanEndAge?: number | undefined;
}

export interface ReadingPalaceSnapshot {
  readonly branchIndex: number;
  readonly branchVi: string;
  readonly stemVi?: string | undefined;
  readonly palaceName: string;
  readonly isMenh?: boolean | undefined;
  readonly isThan?: boolean | undefined;
  readonly voChinhDieu: boolean;
  readonly tuanTrung: boolean;
  readonly trietLo: boolean;
  readonly directMajorStarsVi: readonly string[];
  readonly borrowedMajorStarsVi: readonly string[];
  readonly catTinhVi: readonly string[];
  readonly satBaiTinhVi: readonly string[];
  readonly sihuaStarsVi: readonly string[];
  readonly daiHanSihuaVi?: readonly string[] | undefined;
  readonly luuNienSihuaVi?: readonly string[] | undefined;
  readonly trangSinhLabel?: string | undefined;
  readonly thaiTueLabel?: string | undefined;
  readonly daiHanStartAge?: number | undefined;
  readonly daiHanEndAge?: number | undefined;
}

export interface ReadingTamPhuongSnapshot {
  readonly focusBranchIndex: number;
  readonly oppositeBranchIndex: number;
  readonly triadBranchIndices: readonly [number, number];
  readonly opposite?: ReadingPalaceSnapshot | undefined;
  readonly triads: readonly ReadingPalaceSnapshot[];
  readonly catTinhVi: readonly string[];
  readonly satBaiTinhVi: readonly string[];
  readonly sihuaStarsVi: readonly string[];
}

export interface ChapterChartEvidenceInput {
  readonly chapterId: ReadingChapterId;
  readonly primaryPalaces: readonly ReadingPalaceSnapshot[];
  readonly companionPalaces: readonly ReadingPalaceSnapshot[];
  readonly tamPhuong?: ReadingTamPhuongSnapshot | undefined;
}
