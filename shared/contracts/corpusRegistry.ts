/**
 * ADR-001 Shared Contract (Tier 0 — Browser-safe, zero runtime engine deps).
 * Clean classical corpus URI registry (vanmenh://excerpts/{id}, vanmenh://rules/{id})
 * with hard blocklist excluding medical II.11.*, blocked II.13.3.46, missing
 * III.3.2.16-18, and raw internal KB IDs (VM-*).
 */

export const VANMENH_URI_SCHEME = 'vanmenh://' as const;
export const VANMENH_EXCERPT_URI_PREFIX = 'vanmenh://excerpts/' as const;
export const VANMENH_RULE_URI_PREFIX = 'vanmenh://rules/' as const;

export const CORPUS_BLOCKED_PATTERNS: readonly RegExp[] = [
  /^II\.11(?:\.|$)/i,
  /^II\.13\.3\.46(?:$|\b)/i,
  /^III\.3\.2\.(?:16|17|18)(?:$|\b)/i,
  /^VM-/i,
] as const;

const SAFE_CORPUS_ID_PATTERN = /^[A-Za-z0-9._-]+$/;

export function isBlockedCorpusId(rawId: string): boolean {
  const trimmed = rawId.trim();
  if (!trimmed) return true;
  const normalized = trimmed.replace(/^TB[-_]/i, '');
  return CORPUS_BLOCKED_PATTERNS.some(
    (pattern) => pattern.test(trimmed) || pattern.test(normalized),
  );
}

function assertAllowedCorpusId(rawId: string, label: string): string {
  const trimmed = rawId.trim();
  if (!trimmed || !SAFE_CORPUS_ID_PATTERN.test(trimmed)) {
    throw new Error(`Invalid ${label} ID: "${rawId}"`);
  }
  if (isBlockedCorpusId(trimmed)) {
    throw new Error(`Blocked ${label} ID per ADR-001 corpus policy: "${trimmed}"`);
  }
  return trimmed;
}

export function buildExcerptUri(excerptId: string): string {
  const safeId = assertAllowedCorpusId(excerptId, 'excerpt');
  return `${VANMENH_EXCERPT_URI_PREFIX}${encodeURIComponent(safeId)}`;
}

export function buildRuleUri(ruleId: string): string {
  const safeId = assertAllowedCorpusId(ruleId, 'rule');
  return `${VANMENH_RULE_URI_PREFIX}${encodeURIComponent(safeId)}`;
}

export interface ParsedCorpusUri {
  readonly kind: 'excerpts' | 'rules';
  readonly id: string;
}

export function parseCorpusUri(uri: string): ParsedCorpusUri | null {
  const trimmed = uri.trim();
  let kind: 'excerpts' | 'rules' | null = null;
  let encodedId = '';

  if (trimmed.startsWith(VANMENH_EXCERPT_URI_PREFIX)) {
    kind = 'excerpts';
    encodedId = trimmed.slice(VANMENH_EXCERPT_URI_PREFIX.length);
  } else if (trimmed.startsWith(VANMENH_RULE_URI_PREFIX)) {
    kind = 'rules';
    encodedId = trimmed.slice(VANMENH_RULE_URI_PREFIX.length);
  } else {
    return null;
  }

  let decodedId: string;
  try {
    decodedId = decodeURIComponent(encodedId);
  } catch {
    return null;
  }

  if (!SAFE_CORPUS_ID_PATTERN.test(decodedId) || isBlockedCorpusId(decodedId)) {
    return null;
  }
  return { kind, id: decodedId };
}
