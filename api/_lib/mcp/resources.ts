/**
 * Static, Zero-PII Curated Classical Corpus Resource Resolver for MCP v2.
 * Serves ONLY audited classical excerpts and clean curated rule entries via:
 *   - vanmenh://excerpts/{id}
 *   - vanmenh://rules/{id}
 *
 * Strictly blocks medical Tật Ách (II.11.*), ambiguous blocked rules (II.13.3.46, II.7.31),
 * missing classical sources (III.3.2.16–18), raw internal KB entries (VM-*, KBR-*),
 * query params, path traversal, and birth-date URI segments.
 */
import { isBlockedCorpusId } from '../../../shared/contracts/corpusRegistry.js';
import {
  GROUNDED_READING_TOPICS,
  type SourceExcerpt,
} from '../../../shared/contracts/groundedReadingTypes.js';
import { auxiliaryRules, type AuxiliaryRule } from '../../../shared/engine/rules/auxiliaryRules.js';
import { WAVE3_CURATED_EXCERPTS, type CuratedExcerptDef } from '../readingSourceExcerptsWave3.js';
import {
  retrieveVerifiedSupportingExcerptsSync,
  sanitizeSupportingExcerptText,
} from '../readingSourceRetriever.js';
import { tanBienIndex } from '../tanBien.js';

export interface McpStaticResourceEntry {
  readonly uri: string;
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly mimeType: 'application/json';
}

export interface CuratedExcerptResourcePayload {
  readonly kind: 'excerpt';
  readonly uri: string;
  readonly excerptId: string;
  readonly sourceId: string;
  readonly system: string;
  readonly sourceLabelVi: string;
  readonly locatorVi: string;
  readonly topics: readonly string[];
  readonly excerptVi: string;
  readonly verified: true;
  readonly staticZeroPii: true;
}

export interface CuratedRuleResourcePayload {
  readonly kind: 'rule';
  readonly uri: string;
  readonly ruleId: string;
  readonly sourceId: string;
  readonly sourceLabelVi: string;
  readonly locatorVi: string;
  readonly palace?: string;
  readonly scope?: string;
  readonly stars?: readonly string[];
  readonly textVi: string;
  readonly verified: true;
  readonly staticZeroPii: true;
}

export type CuratedResourcePayload = CuratedExcerptResourcePayload | CuratedRuleResourcePayload;

export type ReadCuratedResourceResult =
  | {
      readonly ok: true;
      readonly contents: readonly [
        {
          readonly uri: string;
          readonly mimeType: 'application/json';
          readonly text: string;
        },
      ];
      readonly data: CuratedResourcePayload;
    }
  | {
      readonly ok: false;
      readonly code: 'INVALID_URI' | 'FORBIDDEN_RESOURCE' | 'NOT_FOUND';
      readonly rpcCode: number;
      readonly message: string;
    };

const VALID_RESOURCE_URI_RE = /^vanmenh:\/\/(excerpts|rules)\/([A-Za-z0-9._-]+)$/;
const BIRTH_DATE_SEGMENT_RE = /(?:^|[^0-9])(?:19\d{2}|20\d{2}|2100)-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])(?:$|[^0-9])/;
const COMPACT_DATE_SEGMENT_RE = /^(?:19\d{2}|20\d{2}|2100)(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])$/;

const EXTRA_BLOCKED_ID_PATTERNS: readonly RegExp[] = [
  /^(?:EX-)?(?:TB-)?3\.2\.1[678](?:$|\b)/i,
  /^(?:EX-)?(?:TB-)?II\.7\.31(?:$|\b)/i,
  /^(?:EX-)?KBR-/i,
  /vanmenh_rules/i,
];

export function isBlockedResourceId(rawId: string): boolean {
  const id = rawId.trim();
  if (!id) return true;
  const withoutEx = id.replace(/^EX-/i, '');
  if (isBlockedCorpusId(id) || isBlockedCorpusId(withoutEx)) {
    return true;
  }
  return EXTRA_BLOCKED_ID_PATTERNS.some((re) => re.test(id));
}

const WAVE3_BY_EXCERPT_ID = new Map<string, CuratedExcerptDef>(
  WAVE3_CURATED_EXCERPTS.map((e) => [e.excerptId, e]),
);
const WAVE3_BY_SOURCE_ID = new Map<string, CuratedExcerptDef>(
  WAVE3_CURATED_EXCERPTS.map((e) => [e.sourceId, e]),
);

const AUX_BY_SECTION = new Map<string, readonly AuxiliaryRule[]>();
for (const rule of auxiliaryRules) {
  const key = `II.${rule.section}`;
  const existing = AUX_BY_SECTION.get(key);
  if (existing) {
    AUX_BY_SECTION.set(key, [...existing, rule]);
  } else {
    AUX_BY_SECTION.set(key, [rule]);
  }
}

function lookupRetrieverExcerpt(rawId: string): {
  excerpt: SourceExcerpt;
  topics: string[];
} | null {
  const candidateSourceIds = new Set<string>([rawId]);
  if (rawId.startsWith('EX-')) {
    candidateSourceIds.add(rawId.slice(3));
  }
  if (/^(?:II|III)\./.test(rawId)) {
    candidateSourceIds.add(`TB-${rawId}`);
  }

  let found: SourceExcerpt | null = null;
  const matchedTopics: string[] = [];

  for (const topic of GROUNDED_READING_TOPICS) {
    const hits = retrieveVerifiedSupportingExcerptsSync({
      topic,
      sourceIds: [...candidateSourceIds],
      hourKnown: true,
      maxExcerpts: 12,
    });
    for (const hit of hits) {
      if (
        hit.excerptId === rawId ||
        hit.sourceId === rawId ||
        candidateSourceIds.has(hit.sourceId)
      ) {
        if (!found) found = hit;
        if (!matchedTopics.includes(topic)) matchedTopics.push(topic);
      }
    }
  }

  if (!found) return null;
  return { excerpt: found, topics: matchedTopics };
}

function resolveExcerpt(uri: string, id: string): CuratedExcerptResourcePayload | null {
  const w3 = WAVE3_BY_EXCERPT_ID.get(id) ?? WAVE3_BY_SOURCE_ID.get(id);
  if (w3) {
    return {
      kind: 'excerpt',
      uri,
      excerptId: w3.excerptId,
      sourceId: w3.sourceId,
      system: w3.system,
      sourceLabelVi: sanitizeSupportingExcerptText(w3.sourceLabelVi).text,
      locatorVi: sanitizeSupportingExcerptText(w3.locatorVi).text,
      topics: [...w3.topics],
      excerptVi: sanitizeSupportingExcerptText(w3.excerptVi).text,
      verified: true,
      staticZeroPii: true,
    };
  }

  const fromRetriever = lookupRetrieverExcerpt(id);
  if (fromRetriever) {
    const ex = fromRetriever.excerpt;
    return {
      kind: 'excerpt',
      uri,
      excerptId: ex.excerptId,
      sourceId: ex.sourceId,
      system: ex.system,
      sourceLabelVi: ex.sourceLabelVi,
      locatorVi: ex.locatorVi,
      topics: fromRetriever.topics,
      excerptVi: ex.excerptVi,
      verified: true,
      staticZeroPii: true,
    };
  }

  return null;
}

function resolveRule(uri: string, id: string): CuratedRuleResourcePayload | null {
  // 1. Classic Tân Biên section index (TB01..TB14)
  if (Object.prototype.hasOwnProperty.call(tanBienIndex, id)) {
    const [titleVi, locatorVi] = tanBienIndex[id as keyof typeof tanBienIndex];
    return {
      kind: 'rule',
      uri,
      ruleId: id,
      sourceId: id,
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên (1956)',
      locatorVi,
      textVi: `Chuyên mục ${titleVi} — tham chiếu ${locatorVi}.`,
      verified: true,
      staticZeroPii: true,
    };
  }

  // 2. Clean audited auxiliaryRules (shared/auxiliaryRules.ts)
  const normalizedSectionKey = id.startsWith('TB-') ? id.slice(3) : id;
  const auxList = AUX_BY_SECTION.get(normalizedSectionKey);
  if (auxList && auxList.length > 0) {
    const first = auxList[0]!;
    const mergedText = Array.from(new Set(auxList.map((r) => r.text))).join(' ');
    const mergedStars = Array.from(new Set(auxList.flatMap((r) => r.stars)));
    return {
      kind: 'rule',
      uri,
      ruleId: normalizedSectionKey,
      sourceId: `TB-${normalizedSectionKey}`,
      sourceLabelVi: 'Tử Vi Đẩu Số Tân Biên (1956)',
      locatorVi: `Phần II, mục ${first.section} (dòng ${first.line})`,
      palace: first.palace,
      scope: first.scope ?? 'local',
      stars: mergedStars,
      textVi: sanitizeSupportingExcerptText(mergedText).text,
      verified: true,
      staticZeroPii: true,
    };
  }

  // 3. Wave 3 curated rule source
  const w3Key = id.startsWith('TB-') ? id : `TB-${id}`;
  const w3 = WAVE3_BY_SOURCE_ID.get(id) ?? WAVE3_BY_SOURCE_ID.get(w3Key);
  if (w3) {
    return {
      kind: 'rule',
      uri,
      ruleId: w3.sourceId,
      sourceId: w3.sourceId,
      sourceLabelVi: sanitizeSupportingExcerptText(w3.sourceLabelVi).text,
      locatorVi: sanitizeSupportingExcerptText(w3.locatorVi).text,
      textVi: sanitizeSupportingExcerptText(w3.excerptVi).text,
      verified: true,
      staticZeroPii: true,
    };
  }

  // 4. Audited curated rule source backed by readingSourceRetriever (TB-II.*, TB-III.*, ZBZQ-*, CTBG-*)
  const fromRetriever = lookupRetrieverExcerpt(id);
  if (fromRetriever) {
    const ex = fromRetriever.excerpt;
    return {
      kind: 'rule',
      uri,
      ruleId: ex.sourceId,
      sourceId: ex.sourceId,
      sourceLabelVi: ex.sourceLabelVi,
      locatorVi: ex.locatorVi,
      textVi: ex.excerptVi,
      verified: true,
      staticZeroPii: true,
    };
  }

  return null;
}

export function readCuratedResource(rawUri: unknown): ReadCuratedResourceResult {
  if (typeof rawUri !== 'string' || !rawUri.trim()) {
    return {
      ok: false,
      code: 'INVALID_URI',
      rpcCode: -32602,
      message: 'Resource URI must be a non-empty string.',
    };
  }
  const uri = rawUri.trim();
  if (
    uri.includes('?') ||
    uri.includes('#') ||
    uri.includes('..') ||
    uri.includes('%') ||
    /[\s\u0000-\u001F\u007F-\u009F]/u.test(uri) ||
    BIRTH_DATE_SEGMENT_RE.test(uri)
  ) {
    return {
      ok: false,
      code: 'INVALID_URI',
      rpcCode: -32602,
      message:
        'Invalid MCP resource URI: query parameters, fragments, traversal, and birth-date segments are strictly forbidden.',
    };
  }

  const match = VALID_RESOURCE_URI_RE.exec(uri);
  if (!match) {
    return {
      ok: false,
      code: 'INVALID_URI',
      rpcCode: -32602,
      message: "Unsupported resource URI. Allowed templates: 'vanmenh://excerpts/{id}' and 'vanmenh://rules/{id}'.",
    };
  }

  const kind = match[1] as 'excerpts' | 'rules';
  const id = match[2]!;

  if (COMPACT_DATE_SEGMENT_RE.test(id)) {
    return {
      ok: false,
      code: 'INVALID_URI',
      rpcCode: -32602,
      message: 'Birth-date segments are forbidden in static MCP resource URIs.',
    };
  }

  if (isBlockedResourceId(id)) {
    return {
      ok: false,
      code: 'FORBIDDEN_RESOURCE',
      rpcCode: -32602,
      message: `Resource '${id}' is blocked by classical-source and safety policy.`,
    };
  }

  const data = kind === 'excerpts' ? resolveExcerpt(uri, id) : resolveRule(uri, id);
  if (!data) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      rpcCode: -32002,
      message: `Curated resource not found: ${uri}`,
    };
  }

  return {
    ok: true,
    data,
    contents: [
      {
        uri,
        mimeType: 'application/json',
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

let cachedStaticList: readonly McpStaticResourceEntry[] | null = null;

export function listStaticResources(): readonly McpStaticResourceEntry[] {
  if (cachedStaticList) return cachedStaticList;

  const entries: McpStaticResourceEntry[] = [];
  const seen = new Set<string>();

  const pushEntry = (entry: McpStaticResourceEntry) => {
    if (seen.has(entry.uri)) return;
    const id = entry.uri.split('/').pop() ?? '';
    if (isBlockedResourceId(id)) return;
    seen.add(entry.uri);
    entries.push(entry);
  };

  // Curated Wave 3 excerpts
  for (const ex of WAVE3_CURATED_EXCERPTS) {
    pushEntry({
      uri: `vanmenh://excerpts/${ex.excerptId}`,
      name: ex.excerptId,
      title: `${ex.sourceLabelVi} — ${ex.sourceId}`,
      description: ex.locatorVi,
      mimeType: 'application/json',
    });
  }

  // Representative curated Bát Tự & Phu Thê excerpts
  for (const id of ['EX-TB-II.14.1', 'EX-ZBZQ-LUAN-TAI', 'EX-ZBZQ-HANH-VAN', 'EX-CTBG-DIEU-HAU']) {
    const resolved = readCuratedResource(`vanmenh://excerpts/${id}`);
    if (resolved.ok && resolved.data.kind === 'excerpt') {
      pushEntry({
        uri: resolved.data.uri,
        name: resolved.data.excerptId,
        title: `${resolved.data.sourceLabelVi} — ${resolved.data.sourceId}`,
        description: resolved.data.locatorVi,
        mimeType: 'application/json',
      });
    }
  }

  // Clean curated auxiliary rules (deduplicated by section)
  for (const [secKey, list] of AUX_BY_SECTION.entries()) {
    const first = list[0]!;
    pushEntry({
      uri: `vanmenh://rules/${secKey}`,
      name: secKey,
      title: `Tân Biên ${secKey} (${first.palace})`,
      description: `Phần II, mục ${first.section} — cung ${first.palace}`,
      mimeType: 'application/json',
    });
  }

  // Classical Tân Biên index sections (TB01..TB14)
  for (const [tbId, [titleVi, locatorVi]] of Object.entries(tanBienIndex)) {
    pushEntry({
      uri: `vanmenh://rules/${tbId}`,
      name: tbId,
      title: `Tân Biên ${tbId}: ${titleVi}`,
      description: locatorVi,
      mimeType: 'application/json',
    });
  }

  cachedStaticList = entries;
  return cachedStaticList;
}

/**
 * Helper to build clean, verified, non-blocked vanmenh:// URIs from reading outputs.
 */
export function buildCuratedResourceUris(
  excerptIds: readonly string[],
  sourceIds: readonly string[],
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();

  for (const exId of excerptIds) {
    if (!exId || isBlockedResourceId(exId)) continue;
    const uri = `vanmenh://excerpts/${exId}`;
    if (!seen.has(uri) && readCuratedResource(uri).ok) {
      seen.add(uri);
      out.push(uri);
    }
  }
  for (const srcId of sourceIds) {
    if (!srcId || isBlockedResourceId(srcId)) continue;
    const uri = `vanmenh://rules/${srcId}`;
    if (!seen.has(uri) && readCuratedResource(uri).ok) {
      seen.add(uri);
      out.push(uri);
    }
  }
  return out;
}
