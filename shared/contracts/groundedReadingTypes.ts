/**
 * ADR-001 Shared Contract (Tier 0 — Browser-safe, zero runtime engine deps).
 * Zero-PII contract for deterministic evidence extraction, pluggable classical
 * source retrieval, verified grounded reading synthesis (v1 & v2), and
 * automatic deterministic fallback.
 */

export const GROUNDED_READING_TOPICS = [
  'ban-than',
  'nghe-nghiep',
  'tai-dien',
  'phu-the',
  'theo-nam',
] as const;

export type GroundedReadingTopic = (typeof GROUNDED_READING_TOPICS)[number];

export type GroundedSystemId = 'tuvi-nam-phai' | 'bazi-zbzq';

export type IndependentDirection = 'steady' | 'friction' | 'undetermined';

export type CrossCheckVerdict = 'cung_huong' | 'khac_huong' | 'thieu_can_cu';

export type HourCertaintyMode = 'EXACT_TIME' | 'TIME_WINDOW' | 'UNKNOWN';

export type ReadingFallbackReason =
  | 'no_provider'
  | 'timeout'
  | 'quota_exceeded'
  | 'provider_error'
  | 'retriever_error'
  | 'schema_invalid'
  | 'verification_failed'
  | 'unknown_hour';

export const MISSING_CLASSICAL_SOURCE_IDS = [
  'III.3.2.16',
  'III.3.2.17',
  'III.3.2.18',
] as const;

export type MissingClassicalSourceId = (typeof MISSING_CLASSICAL_SOURCE_IDS)[number];

export type EvidenceFactKind =
  | 'palace_placement'
  | 'direct_star'
  | 'borrowed_star'
  | 'palace_mark'
  | 'annual_scope'
  | 'bazi_pillar'
  | 'bazi_hidden_stem'
  | 'bazi_strength'
  | 'bazi_interaction'
  | 'bazi_annual';

export interface EvidenceFact {
  readonly factId: string;
  readonly system: GroundedSystemId;
  readonly kind: EvidenceFactKind;
  readonly palace?: string | undefined;
  readonly branchVi?: string | undefined;
  readonly starName?: string | undefined;
  readonly brightnessVi?: string | undefined;
  readonly sihuaTransform?: string | undefined;
  readonly pillarRoleVi?: string | undefined;
  readonly stemVi?: string | undefined;
  readonly tenGodVi?: string | undefined;
  readonly summaryVi: string;
}

export interface EvidenceMatchedRule {
  readonly ruleId: string;
  readonly system: GroundedSystemId;
  readonly section: string;
  readonly sourceId: string;
  readonly sourceLabelVi: string;
  readonly palace: string;
  readonly term: string;
  readonly conditionVi: string;
  readonly placementVi: string;
  readonly flipConditionVi: string;
  readonly meaningVi: string;
  readonly practicalCueVi?: string | undefined;
  readonly direction: IndependentDirection;
  readonly status: 'matched';
  readonly factIds: readonly string[];
}

export type EvidenceBlockerCode =
  | 'unknown_hour'
  | 'non_nam_phai_silo'
  | 'tuan_trung'
  | 'triet_lo'
  | 'vo_chinh_dieu'
  | 'kinh_duong'
  | 'hoa_ky'
  | 'thien_hinh'
  | 'compound_hoa_ky'
  | 'hoa_ky_exception'
  | 'sat_tinh'
  | 'khoi_hinh'
  | 'song_hao_or_thien_hinh'
  | 'that_sat_ham_blocked'
  | 'missing_annual_summary'
  | 'no_verified_rule'
  | 'bazi_undetermined';

export interface EvidenceBlockedRule {
  readonly ruleId: string;
  readonly system: GroundedSystemId;
  readonly palace: string;
  readonly blockerCode: EvidenceBlockerCode;
  readonly reasonVi: string;
  readonly status: 'blocked' | 'abstained';
}

export interface EvidenceCrossCheck {
  readonly verdict: CrossCheckVerdict;
  readonly verdictLabelVi: string;
  readonly tuviDirection: IndependentDirection;
  readonly baziDirection: IndependentDirection;
  readonly baziSummaryVi: string;
  readonly comparisonSummaryVi: string;
  readonly practicalShiftVi: string;
  readonly baziSourceId: string;
  readonly baziSourceVi: string;
  readonly flipConditionVi: string;
  readonly dieuHauNoteVi?: string | undefined;
  readonly dieuHauSourceVi?: string | undefined;
}

export interface EvidenceUncertainty {
  readonly hourKnown: boolean;
  readonly hourCertaintyMode: HourCertaintyMode;
  readonly hasMatchedTuViRule: boolean;
  readonly hasDeterminedBazi: boolean;
  readonly abstentionReasonVi?: string | undefined;
  readonly missingSourceIds: readonly MissingClassicalSourceId[];
}

export type GroundedPalaceScopeName =
  | 'Phu Thê'
  | 'Quan Lộc'
  | 'Mệnh – Phúc Đức'
  | 'Tài Bạch – Điền Trạch'
  | 'Đại hạn – Tiểu hạn';

/**
 * Strictly PII-free deterministic evidence packet sent to the reading writer.
 * MUST NEVER contain name/fullName, raw birth date/time, location, or profile ID.
 */
export interface ReadingEvidencePacket {
  readonly schemaVersion: '1.0.0';
  readonly topic: GroundedReadingTopic;
  readonly topicLabelVi: string;
  readonly silo: 'nam-phai' | 'toan-thu' | 'bac-phai-phi-tinh';
  readonly hourKnown: boolean;
  readonly palaceName: GroundedPalaceScopeName;
  readonly focusPalaces?: readonly string[] | undefined;
  readonly facts: readonly EvidenceFact[];
  readonly matchedRules: readonly EvidenceMatchedRule[];
  readonly blockedOrAbstained: readonly EvidenceBlockedRule[];
  readonly allowedSourceIds: readonly string[];
  readonly allowedSourceBySystem: {
    readonly 'tuvi-nam-phai': readonly string[];
    readonly 'bazi-zbzq': readonly string[];
  };
  readonly crossCheck: EvidenceCrossCheck | null;
  readonly uncertainty: EvidenceUncertainty;
}

/**
 * Retrieved supporting classical excerpt — strictly DATA-ONLY.
 * MUST NEVER be promoted into packet.matchedRules or executed as instructions.
 */
export interface SourceExcerpt {
  readonly excerptId: string;
  readonly kind: 'supporting_excerpt';
  readonly system: GroundedSystemId;
  readonly sourceId: string;
  readonly sourceLabelVi: string;
  readonly locatorVi: string;
  readonly topic: GroundedReadingTopic;
  readonly excerptVi: string;
  readonly sanitized: boolean;
  readonly injectionStripped?: boolean | undefined;
}

export interface ReadingClaim {
  readonly claimId: string;
  readonly system: GroundedSystemId;
  readonly summaryVi: string;
  readonly explanationVi: string;
  readonly flipConditionVi: string;
  readonly citedRuleIds: readonly string[];
  readonly citedFactIds: readonly string[];
  readonly citedSourceIds: readonly string[];
}

export interface ReadingDraft {
  readonly topic: GroundedReadingTopic;
  readonly verdict: CrossCheckVerdict;
  readonly claims: readonly ReadingClaim[];
  readonly crossCheckSummaryVi: string;
  readonly practicalImplicationVi: string;
  readonly supportingExcerptIds: readonly string[];
  readonly abstentionVi?: string | undefined;
}

export type ReadingDraftV2Polarity = CrossCheckVerdict | 'tuvi_only' | 'bazi_only';

/**
 * ADR-001 ReadingDraftV2 (PR A2 verified tokenized LLM synthesis contract).
 * LLM writes natural Vietnamese referencing closed handles ([[S1]], [[B_S1]], [[P1]], [[R1]], [[BZ1]]).
 * Server deterministically hydrates labels and generates all provenance fields.
 */
export interface ReadingDraftV2 {
  readonly schemaVersion: '2.0.0';
  readonly topic: GroundedReadingTopic;
  readonly narrativeParagraphVi: string;
  readonly practicalImplicationVi: string;
  readonly crossCheckBridgeVi?: string | undefined;
  readonly declaredPolarity: ReadingDraftV2Polarity;
  readonly usedHandleIds: readonly string[];
}

export type EntityHandleKind =
  | 'direct_star'
  | 'borrowed_star'
  | 'palace'
  | 'rule'
  | 'bazi';

export interface EntityHandleEntry {
  readonly handleId: string;
  readonly kind: EntityHandleKind;
  readonly displayVi: string;
  readonly canonicalName: string;
  readonly palace?: string | undefined;
  readonly borrowedFromPalace?: string | undefined;
  readonly brightnessVi?: string | undefined;
  readonly sourceId?: string | undefined;
}

/**
 * Strictly Zero-PII HMAC-signed claims issued by /api/chart/bundle when AI enhancement is enabled.
 * MUST NEVER contain name, raw birth date/time, coordinates, or profileId.
 */
export interface EnhanceTokenClaims {
  readonly v: 2;
  readonly chartSha256: string;
  readonly topicHashes: Readonly<Partial<Record<GroundedReadingTopic, string>>>;
  readonly exp: number;
}

export interface ReadingVerificationResult {
  readonly ok: boolean;
  readonly violations: readonly string[];
}

export interface GroundedTopicReading {
  readonly schemaVersion: '1.0.0';
  readonly topic: GroundedReadingTopic;
  readonly mode: 'agent_verified' | 'deterministic_fallback';
  readonly verified: boolean;
  readonly fallbackReason?: ReadingFallbackReason | undefined;
  readonly verificationViolations?: readonly string[] | undefined;
  readonly retrieverAdapter: string;
  readonly modelAdapter: string;
  readonly packet: ReadingEvidencePacket;
  readonly draft: ReadingDraft;
  readonly supportingExcerpts: readonly SourceExcerpt[];
}

export type GroundedReadingsBundleMap = Partial<Record<GroundedReadingTopic, GroundedTopicReading>>;
