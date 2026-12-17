import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import type { EnhanceTokenClaims } from '../../shared/contracts/readingDraftV2.js';
import { findForbiddenPiiKeys } from './readingEvidenceBuilder.js';

export type { EnhanceTokenClaims };

export const ENHANCE_TOKEN_TTL_SEC = 15 * 60;
export const MAX_ENHANCE_TOKEN_LENGTH = 8192;

export type VerifyEnhanceTokenResult =
  | { readonly ok: true; readonly claims: EnhanceTokenClaims }
  | {
      readonly ok: false;
      readonly code:
        | 'missing_secret'
        | 'malformed'
        | 'token_too_large'
        | 'invalid_signature'
        | 'expired'
        | 'topic_mismatch'
        | 'packet_hash_mismatch'
        | 'pii_detected';
    };

const BASE64URL_RE = /^[A-Za-z0-9_-]+$/;
const ALLOWED_CLAIM_KEYS = new Set(['v', 'chartSha256', 'topicHashes', 'exp']);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function canonicalizeForHash(value: unknown): string {
  if (value === null || value === undefined) {
    return 'null';
  }
  if (typeof value === 'boolean' || typeof value === 'string') {
    return JSON.stringify(value);
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? JSON.stringify(value) : 'null';
  }
  if (typeof value === 'object') {
    const withToJson = value as { toJSON?: unknown };
    if (typeof withToJson.toJSON === 'function') {
      return canonicalizeForHash((withToJson as { toJSON: () => unknown }).toJSON());
    }
    if (Array.isArray(value)) {
      const items = value.map((item) => {
        if (item === undefined || typeof item === 'function' || typeof item === 'symbol') {
          return 'null';
        }
        return canonicalizeForHash(item);
      });
      return `[${items.join(',')}]`;
    }
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    const pairs: string[] = [];
    for (const key of keys) {
      const propVal = obj[key];
      if (
        propVal === undefined ||
        typeof propVal === 'function' ||
        typeof propVal === 'symbol'
      ) {
        continue;
      }
      pairs.push(`${JSON.stringify(key)}:${canonicalizeForHash(propVal)}`);
    }
    return `{${pairs.join(',')}}`;
  }
  return 'null';
}

export function computePacketHash(packet: unknown): string {
  return createHash('sha256').update(canonicalizeForHash(packet), 'utf8').digest('hex');
}

export function computeChartSha256(topicHashes: Readonly<Record<string, string>>): string {
  const entries = Object.entries(topicHashes)
    .filter(([, hash]) => typeof hash === 'string' && hash.length > 0)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([topic, hash]) => `${topic}:${hash}`);
  return createHash('sha256').update(entries.join('|'), 'utf8').digest('hex');
}

export function getEnhanceTokenSecret(): string | null {
  return process.env.ENHANCE_TOKEN_SECRET?.trim() || null;
}

export function signEnhanceToken(
  input: {
    readonly chartSha256: string;
    readonly topicHashes: Readonly<Record<string, string>>;
    readonly exp?: number | undefined;
  },
  options?: {
    readonly secret?: string | undefined;
    readonly nowSec?: number | undefined;
    readonly ttlSec?: number | undefined;
  },
): string {
  const secret = options?.secret?.trim() || getEnhanceTokenSecret();
  if (!secret) {
    throw new Error('ENHANCE_TOKEN_SECRET is required to sign enhanceToken');
  }

  if (typeof input.chartSha256 !== 'string' || input.chartSha256.trim().length === 0) {
    throw new Error('chartSha256 must be a non-empty string');
  }
  if (!isPlainObject(input.topicHashes)) {
    throw new Error('topicHashes must be a plain object');
  }

  const inputPiiHits = findForbiddenPiiKeys(input);
  if (inputPiiHits.length > 0) {
    throw new Error(`Forbidden PII keys detected in enhanceToken input: ${inputPiiHits.join(', ')}`);
  }

  const nowSec = options?.nowSec ?? Math.floor(Date.now() / 1000);
  const ttlSec = options?.ttlSec ?? ENHANCE_TOKEN_TTL_SEC;
  const exp = input.exp ?? nowSec + ttlSec;
  if (!Number.isInteger(exp) || exp <= 0) {
    throw new Error('exp must be a positive integer Unix timestamp in seconds');
  }

  const normalizedTopicHashes: Record<string, string> = {};
  for (const key of Object.keys(input.topicHashes).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))) {
    const val = input.topicHashes[key];
    if (typeof val === 'string' && val.length > 0) {
      normalizedTopicHashes[key] = val;
    }
  }

  const claims: EnhanceTokenClaims = {
    v: 2,
    chartSha256: input.chartSha256,
    topicHashes: normalizedTopicHashes,
    exp,
  };

  const claimsPiiHits = findForbiddenPiiKeys(claims);
  if (claimsPiiHits.length > 0) {
    throw new Error(
      `Forbidden PII keys detected in enhanceToken claims: ${claimsPiiHits.join(', ')}`,
    );
  }

  const encodedPayload = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
  const signature = createHmac('sha256', secret)
    .update(encodedPayload, 'utf8')
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifyEnhanceToken(
  token: string,
  options?: {
    readonly secret?: string | undefined;
    readonly nowSec?: number | undefined;
    readonly expectedTopic?: string | undefined;
    readonly expectedPacketHash?: string | undefined;
  },
): VerifyEnhanceTokenResult {
  if (typeof token !== 'string') {
    return { ok: false, code: 'malformed' };
  }
  if (token.length > MAX_ENHANCE_TOKEN_LENGTH) {
    return { ok: false, code: 'token_too_large' };
  }

  const secret = options?.secret?.trim() || getEnhanceTokenSecret();
  if (!secret) {
    return { ok: false, code: 'missing_secret' };
  }

  if (token.length === 0) {
    return { ok: false, code: 'malformed' };
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return { ok: false, code: 'malformed' };
  }
  const encodedPayload = parts[0];
  const encodedSig = parts[1];
  if (
    !encodedPayload ||
    !encodedSig ||
    !BASE64URL_RE.test(encodedPayload) ||
    !BASE64URL_RE.test(encodedSig)
  ) {
    return { ok: false, code: 'malformed' };
  }

  const expectedSigB64 = createHmac('sha256', secret)
    .update(encodedPayload, 'utf8')
    .digest('base64url');
  const expectedSigBuf = Buffer.from(expectedSigB64, 'utf8');
  const providedSigBuf = Buffer.from(encodedSig, 'utf8');
  if (
    providedSigBuf.length !== expectedSigBuf.length ||
    !timingSafeEqual(providedSigBuf, expectedSigBuf)
  ) {
    return { ok: false, code: 'invalid_signature' };
  }

  let parsed: unknown;
  try {
    const jsonText = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, code: 'malformed' };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, code: 'malformed' };
  }

  if (findForbiddenPiiKeys(parsed).length > 0) {
    return { ok: false, code: 'pii_detected' };
  }

  for (const key of Object.keys(parsed)) {
    if (!ALLOWED_CLAIM_KEYS.has(key)) {
      return { ok: false, code: 'malformed' };
    }
  }

  const { v, chartSha256, topicHashes, exp } = parsed;
  if (
    v !== 2 ||
    typeof chartSha256 !== 'string' ||
    chartSha256.length === 0 ||
    typeof exp !== 'number' ||
    !Number.isInteger(exp) ||
    exp <= 0 ||
    !isPlainObject(topicHashes)
  ) {
    return { ok: false, code: 'malformed' };
  }

  const verifiedTopicHashes: Record<string, string> = {};
  for (const [k, val] of Object.entries(topicHashes)) {
    if (
      k === '__proto__' ||
      k === 'constructor' ||
      k === 'prototype' ||
      typeof val !== 'string' ||
      val.length === 0
    ) {
      return { ok: false, code: 'malformed' };
    }
    verifiedTopicHashes[k] = val;
  }

  const nowSec = options?.nowSec ?? Math.floor(Date.now() / 1000);
  if (exp <= nowSec) {
    return { ok: false, code: 'expired' };
  }

  if (options?.expectedTopic !== undefined) {
    const tokenHash = Object.hasOwn(verifiedTopicHashes, options.expectedTopic)
      ? verifiedTopicHashes[options.expectedTopic]
      : undefined;
    if (!tokenHash) {
      return { ok: false, code: 'topic_mismatch' };
    }
    if (options.expectedPacketHash !== undefined) {
      const expectedBuf = Buffer.from(options.expectedPacketHash, 'utf8');
      const actualBuf = Buffer.from(tokenHash, 'utf8');
      if (
        expectedBuf.length !== actualBuf.length ||
        !timingSafeEqual(expectedBuf, actualBuf)
      ) {
        return { ok: false, code: 'packet_hash_mismatch' };
      }
    }
  } else if (options?.expectedPacketHash !== undefined) {
    const expectedBuf = Buffer.from(options.expectedPacketHash, 'utf8');
    const matched = Object.values(verifiedTopicHashes).some((hash) => {
      const actualBuf = Buffer.from(hash, 'utf8');
      return actualBuf.length === expectedBuf.length && timingSafeEqual(actualBuf, expectedBuf);
    });
    if (!matched) {
      return { ok: false, code: 'packet_hash_mismatch' };
    }
  }

  return {
    ok: true,
    claims: {
      v: 2,
      chartSha256,
      topicHashes: verifiedTopicHashes,
      exp,
    },
  };
}
