/**
 * Shared browser-safe contract for Verified Reading Synthesis v2 (PR A2).
 * Pure types and small constants (< 5 KB), zero server or engine imports.
 */
import type {
  CrossCheckVerdict,
  GroundedReadingTopic,
  ReadingFallbackReason,
} from './groundedReadingTypes.js';

export const READING_DRAFT_V2_SCHEMA_VERSION = '2.0.0' as const;
export const READING_PROMPT_VERSION = 'v2.0.0' as const;
export const READING_RULE_VERSION = '2026-12-16-pr-a2' as const;

export type EntityHandleKind = 'direct_star' | 'borrowed_star' | 'palace' | 'rule' | 'bazi';

export interface EntityHandleEntry {
  readonly handle: string;
  readonly kind: EntityHandleKind;
  readonly canonicalLabelVi: string;
  readonly rawName: string;
  readonly palace?: string;
  readonly branchVi?: string;
  readonly brightnessVi?: string;
  readonly sourceId?: string;
  readonly ruleId?: string;
  readonly factId?: string;
}

export type ReadingDraftV2Polarity = CrossCheckVerdict | 'tuvi_only' | 'bazi_only';

export interface ReadingDraftV2 {
  readonly schemaVersion: '2.0.0';
  readonly topic: GroundedReadingTopic;
  readonly narrativeParagraphVi: string;
  readonly practicalImplicationVi: string;
  readonly crossCheckBridgeVi?: string;
  readonly declaredPolarity: ReadingDraftV2Polarity;
  readonly usedHandleIds: readonly string[];
}

export interface HydratedReadingEnhancementV2 {
  readonly schemaVersion: '2.0.0';
  readonly topic: GroundedReadingTopic;
  readonly narrativeParagraphVi: string;
  readonly practicalImplicationVi: string;
  readonly crossCheckBridgeVi?: string;
  readonly declaredPolarity: ReadingDraftV2Polarity;
  readonly usedHandleIds: readonly string[];
  readonly placementVi: string;
  readonly flipConditionVi: string;
  readonly citedRuleIds: readonly string[];
  readonly citedSourceIds: readonly string[];
  readonly modelId?: string;
  readonly cacheStatus?: 'hit' | 'miss' | 'bypass';
}

/**
 * Strictly Zero-PII HMAC-signed claims issued by /api/chart/bundle when AI enhancement is enabled.
 * MUST NEVER contain name, raw birth date/time, coordinates, or profileId.
 */
export interface EnhanceTokenClaims {
  readonly v: 2;
  readonly chartSha256: string;
  readonly topicHashes: Readonly<Record<string, string>>;
  readonly exp: number;
}

export interface ChapterAiEnhancementResponse {
  readonly ok: true;
  readonly topic: GroundedReadingTopic;
  readonly mode: 'verified_model' | 'deterministic_fallback';
  readonly verified: boolean;
  readonly cacheStatus?: 'hit' | 'miss' | 'bypass';
  readonly fallbackReason?: ReadingFallbackReason;
  readonly enhancement?: HydratedReadingEnhancementV2;
  readonly reading?: unknown;
}
