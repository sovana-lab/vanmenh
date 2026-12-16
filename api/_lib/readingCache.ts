import type { GroundedReadingTopic } from '../../shared/groundedReadingTypes.js';
import {
  READING_DRAFT_V2_SCHEMA_VERSION,
  READING_PROMPT_VERSION,
  READING_RULE_VERSION,
  type HydratedReadingEnhancementV2,
  type ReadingDraftV2Polarity,
} from '../../shared/contracts/readingDraftV2.js';
import { findForbiddenPiiKeys } from './readingEvidenceBuilder.js';
import {
  isUpstashConfigured,
  upstashGet,
  upstashIncrWithExpire,
  upstashSetEx,
  type UpstashCallOptions,
} from './upstashRest.js';

export const READING_CACHE_TTL_SEC = 30 * 24 * 60 * 60;
export const DAILY_BUDGET_KEY_TTL_SEC = 90_000;
export const DEFAULT_DAILY_LLM_CALL_LIMIT = 500;

const VALID_POLARITIES = new Set<ReadingDraftV2Polarity>([
  'cung_huong',
  'khac_huong',
  'thieu_can_cu',
  'tuvi_only',
  'bazi_only',
]);

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function validateCachedEnhancement(
  raw: unknown,
  expectedTopic: GroundedReadingTopic,
): HydratedReadingEnhancementV2 | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }
  if (findForbiddenPiiKeys(raw).length > 0) {
    return null;
  }
  const rec = raw as Record<string, unknown>;
  if (rec.schemaVersion !== READING_DRAFT_V2_SCHEMA_VERSION) return null;
  if (rec.topic !== expectedTopic) return null;
  if (!isNonEmptyString(rec.narrativeParagraphVi)) return null;
  if (!isNonEmptyString(rec.practicalImplicationVi)) return null;
  if (rec.crossCheckBridgeVi !== undefined && typeof rec.crossCheckBridgeVi !== 'string') {
    return null;
  }
  if (
    typeof rec.declaredPolarity !== 'string' ||
    !VALID_POLARITIES.has(rec.declaredPolarity as ReadingDraftV2Polarity)
  ) {
    return null;
  }
  if (!isStringArray(rec.usedHandleIds)) return null;
  if (typeof rec.placementVi !== 'string') return null;
  if (typeof rec.flipConditionVi !== 'string') return null;
  if (!isStringArray(rec.citedRuleIds)) return null;
  if (!isStringArray(rec.citedSourceIds)) return null;
  if (rec.modelId !== undefined && typeof rec.modelId !== 'string') return null;

  return {
    schemaVersion: READING_DRAFT_V2_SCHEMA_VERSION,
    topic: expectedTopic,
    narrativeParagraphVi: rec.narrativeParagraphVi,
    practicalImplicationVi: rec.practicalImplicationVi,
    ...(typeof rec.crossCheckBridgeVi === 'string'
      ? { crossCheckBridgeVi: rec.crossCheckBridgeVi }
      : {}),
    declaredPolarity: rec.declaredPolarity as ReadingDraftV2Polarity,
    usedHandleIds: rec.usedHandleIds,
    placementVi: rec.placementVi,
    flipConditionVi: rec.flipConditionVi,
    citedRuleIds: rec.citedRuleIds,
    citedSourceIds: rec.citedSourceIds,
    ...(typeof rec.modelId === 'string' ? { modelId: rec.modelId } : {}),
    cacheStatus: 'hit',
  };
}

export function getDailyLlmCallLimit(): number {
  const raw = process.env.DAILY_LLM_CALL_LIMIT;
  if (!raw) return DEFAULT_DAILY_LLM_CALL_LIMIT;
  const parsed = Number(raw);
  if (Number.isInteger(parsed) && parsed > 0) {
    return parsed;
  }
  return DEFAULT_DAILY_LLM_CALL_LIMIT;
}

export function buildReadingCacheKey(params: {
  readonly topic: GroundedReadingTopic;
  readonly packetHash: string;
  readonly ruleVersion?: string | undefined;
  readonly promptVersion?: string | undefined;
}): string {
  const ruleVer = params.ruleVersion?.trim() || READING_RULE_VERSION;
  const promptVer = params.promptVersion?.trim() || READING_PROMPT_VERSION;
  return `vm:read:v2:${ruleVer}:${promptVer}:${params.topic}:${params.packetHash}`;
}

export function buildDailyBudgetKey(now: Date = new Date()): string {
  const yyyyMmDd = now.toISOString().slice(0, 10);
  return `vm:llm:daily:${yyyyMmDd}`;
}

export async function getCachedReadingEnhancement(
  params: {
    readonly topic: GroundedReadingTopic;
    readonly packetHash: string;
    readonly ruleVersion?: string | undefined;
    readonly promptVersion?: string | undefined;
  },
  options?: UpstashCallOptions,
): Promise<{
  readonly cacheStatus: 'hit' | 'miss' | 'bypass';
  readonly enhancement: HydratedReadingEnhancementV2 | null;
}> {
  if (!isUpstashConfigured()) {
    return { cacheStatus: 'bypass', enhancement: null };
  }

  const key = buildReadingCacheKey(params);
  const res = await upstashGet(key, options);
  if (!res.ok) {
    return { cacheStatus: 'bypass', enhancement: null };
  }
  if (res.value === null) {
    return { cacheStatus: 'miss', enhancement: null };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(res.value);
  } catch {
    return { cacheStatus: 'miss', enhancement: null };
  }

  const enhancement = validateCachedEnhancement(parsed, params.topic);
  if (!enhancement) {
    return { cacheStatus: 'miss', enhancement: null };
  }

  return { cacheStatus: 'hit', enhancement };
}

export async function setCachedReadingEnhancement(
  params: {
    readonly topic: GroundedReadingTopic;
    readonly packetHash: string;
    readonly enhancement: HydratedReadingEnhancementV2;
    readonly ruleVersion?: string | undefined;
    readonly promptVersion?: string | undefined;
    readonly ttlSeconds?: number | undefined;
  },
  options?: UpstashCallOptions,
): Promise<boolean> {
  if (!isUpstashConfigured()) {
    return false;
  }

  if (
    params.enhancement.schemaVersion !== READING_DRAFT_V2_SCHEMA_VERSION ||
    params.enhancement.topic !== params.topic
  ) {
    return false;
  }

  if (findForbiddenPiiKeys(params.enhancement).length > 0) {
    return false;
  }

  const key = buildReadingCacheKey(params);
  const ttl = params.ttlSeconds ?? READING_CACHE_TTL_SEC;
  const payload = JSON.stringify(params.enhancement);
  return upstashSetEx(key, ttl, payload, options);
}

export async function consumeDailyLlmBudget(
  options?: UpstashCallOptions & {
    readonly now?: Date | undefined;
    readonly limit?: number | undefined;
  },
): Promise<{
  readonly allowed: boolean;
  readonly count: number | null;
  readonly limit: number;
  readonly reason?: 'quota_exceeded' | 'redis_unavailable';
}> {
  const limit =
    typeof options?.limit === 'number' && Number.isInteger(options.limit) && options.limit > 0
      ? options.limit
      : getDailyLlmCallLimit();

  if (!isUpstashConfigured()) {
    return { allowed: false, count: null, limit, reason: 'redis_unavailable' };
  }

  const key = buildDailyBudgetKey(options?.now);
  const res = await upstashIncrWithExpire(key, DAILY_BUDGET_KEY_TTL_SEC, options);
  if (!res.ok || res.count === null) {
    return { allowed: false, count: null, limit, reason: 'redis_unavailable' };
  }

  if (res.count > limit) {
    return { allowed: false, count: res.count, limit, reason: 'quota_exceeded' };
  }

  return { allowed: true, count: res.count, limit };
}
