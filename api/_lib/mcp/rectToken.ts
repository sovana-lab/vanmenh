import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type {
  HeadToHeadChoice,
  RectificationLifeEventCategory,
  ValidatedRectificationAnswer,
  ValidatedRectificationLifeEvent,
} from '../validation.js';

export const MAX_RECT_TOKEN_BYTES = 4096;
export const RECT_TOKEN_TTL_MS = 30 * 60 * 1000; // 30 minutes
const RECT_TOKEN_VERSION = 2 as const;

const FORBIDDEN_PII_KEYS = new Set([
  'name',
  'fullName',
  'date',
  'birthDate',
  'solarDate',
  'lunarDate',
  'year',
  'month',
  'day',
  'hour',
  'minute',
  'location',
  'birthLocation',
  'currentLocation',
  'lat',
  'lon',
  'latitude',
  'longitude',
  'email',
  'phone',
  'userId',
  'profileId',
]);

export interface RectTokenStateInput {
  readonly birthHash: string;
  readonly answers: readonly ValidatedRectificationAnswer[];
  readonly skippedQuestionIds?: readonly string[];
  readonly lifeEvents?: readonly ValidatedRectificationLifeEvent[];
  readonly headToHeadChoice?: HeadToHeadChoice;
}

export interface RectTokenPayload extends RectTokenStateInput {
  readonly v: typeof RECT_TOKEN_VERSION;
  readonly iat: number;
  readonly exp: number;
}

export type RectTokenVerifyResult =
  | { readonly ok: true; readonly payload: RectTokenPayload }
  | {
      readonly ok: false;
      readonly code:
        | 'RECT_TOKEN_TOO_LARGE'
        | 'RECT_TOKEN_MALFORMED'
        | 'RECT_TOKEN_INVALID_SIGNATURE'
        | 'RECT_TOKEN_EXPIRED'
        | 'RECT_TOKEN_BIRTH_MISMATCH'
        | 'RECT_TOKEN_PII_VIOLATION'
        | 'RECT_TOKEN_MISSING_SECRET';
      readonly message: string;
    };

let ephemeralDevSecret: string | null = null;

function getRectTokenSecret(): string {
  const configured =
    process.env.RECT_TOKEN_SECRET?.trim() || process.env.ENHANCE_TOKEN_SECRET?.trim();
  if (configured) return configured;
  // CWE-321: fail closed in production if no HMAC secret is configured
  if (process.env.VERCEL === '1' || process.env.NODE_ENV === 'production') {
    throw new Error(
      'RECT_TOKEN_SECRET (or ENHANCE_TOKEN_SECRET) must be configured in production for rectToken signing.',
    );
  }
  // Ephemeral per-process random 256-bit key for local development / unit tests (never a public literal)
  if (!ephemeralDevSecret) {
    ephemeralDevSecret = randomBytes(32).toString('hex');
  }
  return ephemeralDevSecret;
}

function hmacSignBase64Url(bodyB64: string, secret: string): string {
  return createHmac('sha256', secret).update(bodyB64, 'utf8').digest('base64url');
}

function containsForbiddenPiiKey(value: unknown, path = ''): boolean {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    const itemPath = path ? `${path}[]` : '[]';
    return value.some((item) => containsForbiddenPiiKey(item, itemPath));
  }
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    // Allow strictly validated `lifeEvents[].year` while keeping birth `year` forbidden everywhere else.
    if (FORBIDDEN_PII_KEYS.has(k) && !(k === 'year' && path === 'lifeEvents[]')) {
      return true;
    }
    const nextPath = path ? `${path}.${k}` : k;
    if (containsForbiddenPiiKey(v, nextPath)) return true;
  }
  return false;
}

/**
 * Computes a keyed HMAC-SHA256 binding hash for a birth-rectification subject
 * without exposing date, location, or name inside the HMAC token (prevents offline brute-force).
 */
export function computeBirthHash(
  params: {
    readonly year: number;
    readonly month: number;
    readonly day: number;
    readonly gender: 'male' | 'female';
    readonly location: string;
    readonly calendarMode: string;
    readonly leapMonthPolicy?: string;
    readonly lateZiPolicy?: string;
    readonly timeMode?: string;
  },
  secret?: string,
): string {
  const canonical = JSON.stringify([
    params.year,
    params.month,
    params.day,
    params.gender,
    params.location.trim().toLowerCase(),
    params.calendarMode,
    params.leapMonthPolicy ?? 'keep',
    params.lateZiPolicy ?? 'next-day',
    params.timeMode ?? 'civil',
  ]);
  return createHmac('sha256', secret ?? getRectTokenSecret())
    .update(`birth-hash:v2:${canonical}`, 'utf8')
    .digest('hex');
}

const VALID_LIFE_EVENT_CATS = new Set<RectificationLifeEventCategory>([
  'RELOCATION',
  'CAREER_EXAM',
  'FINANCE_LOSS',
  'RELATIONSHIP',
  'HEALTH_ACCIDENT',
]);

export function signRectToken(
  state: RectTokenStateInput,
  options?: { readonly nowMs?: number; readonly ttlMs?: number; readonly secret?: string },
): string {
  const nowMs = options?.nowMs ?? Date.now();
  const ttlMs = Math.min(options?.ttlMs ?? RECT_TOKEN_TTL_MS, RECT_TOKEN_TTL_MS);
  if (!/^[a-f0-9]{64}$/.test(state.birthHash)) {
    throw new Error('rectToken requires a valid 64-hex SHA-256 birthHash.');
  }

  const payload: RectTokenPayload = {
    v: RECT_TOKEN_VERSION,
    iat: Math.trunc(nowMs),
    exp: Math.trunc(nowMs + ttlMs),
    birthHash: state.birthHash,
    answers: state.answers.map((a) => ({
      questionId: String(a.questionId),
      optionId: String(a.optionId),
    })),
    ...(state.skippedQuestionIds && state.skippedQuestionIds.length > 0
      ? { skippedQuestionIds: [...new Set(state.skippedQuestionIds.map(String))] }
      : {}),
    ...(state.lifeEvents && state.lifeEvents.length > 0
      ? {
          lifeEvents: state.lifeEvents.map((e) => {
            const yr = Math.trunc(e.year);
            if (!Number.isInteger(yr) || yr < 1900 || yr > 2100 || !VALID_LIFE_EVENT_CATS.has(e.category)) {
              throw new Error('rectToken lifeEvents entry is invalid.');
            }
            return { year: yr, category: e.category };
          }),
        }
      : {}),
    ...(state.headToHeadChoice ? { headToHeadChoice: state.headToHeadChoice } : {}),
  };

  if (containsForbiddenPiiKey(payload)) {
    throw new Error('Zero-PII invariant violated while signing rectToken.');
  }

  const bodyB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sigB64 = hmacSignBase64Url(bodyB64, options?.secret ?? getRectTokenSecret());
  const token = `${bodyB64}.${sigB64}`;
  if (Buffer.byteLength(token, 'utf8') > MAX_RECT_TOKEN_BYTES) {
    throw new Error(`rectToken exceeds maximum size of ${MAX_RECT_TOKEN_BYTES} bytes (4 KB).`);
  }
  return token;
}

export function verifyRectToken(
  token: unknown,
  options?: {
    readonly nowMs?: number;
    readonly expectedBirthHash?: string;
    readonly secret?: string;
  },
): RectTokenVerifyResult {
  if (typeof token !== 'string' || !token.trim()) {
    return { ok: false, code: 'RECT_TOKEN_MALFORMED', message: 'rectToken must be a non-empty string.' };
  }
  if (Buffer.byteLength(token, 'utf8') > MAX_RECT_TOKEN_BYTES) {
    return {
      ok: false,
      code: 'RECT_TOKEN_TOO_LARGE',
      message: `rectToken exceeds maximum allowed size (${MAX_RECT_TOKEN_BYTES} bytes).`,
    };
  }

  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { ok: false, code: 'RECT_TOKEN_MALFORMED', message: 'Malformed rectToken format.' };
  }
  const [bodyB64, presentedSig] = parts;
  let secret: string;
  try {
    secret = options?.secret ?? getRectTokenSecret();
  } catch {
    return {
      ok: false,
      code: 'RECT_TOKEN_MISSING_SECRET',
      message: 'Server rectification token secret is not configured.',
    };
  }
  const expectedSig = hmacSignBase64Url(bodyB64, secret);

  const presentedBuf = Buffer.from(presentedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (presentedBuf.length !== expectedBuf.length || !timingSafeEqual(presentedBuf, expectedBuf)) {
    return {
      ok: false,
      code: 'RECT_TOKEN_INVALID_SIGNATURE',
      message: 'rectToken signature verification failed.',
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(bodyB64, 'base64url').toString('utf8'));
  } catch {
    return { ok: false, code: 'RECT_TOKEN_MALFORMED', message: 'rectToken payload is not valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, code: 'RECT_TOKEN_MALFORMED', message: 'rectToken payload must be an object.' };
  }
  if (containsForbiddenPiiKey(parsed)) {
    return {
      ok: false,
      code: 'RECT_TOKEN_PII_VIOLATION',
      message: 'rectToken payload violates Zero-PII policy.',
    };
  }

  const obj = parsed as Record<string, unknown>;
  if (
    obj.v !== RECT_TOKEN_VERSION ||
    typeof obj.iat !== 'number' ||
    typeof obj.exp !== 'number' ||
    !Number.isFinite(obj.iat) ||
    !Number.isFinite(obj.exp) ||
    typeof obj.birthHash !== 'string' ||
    !/^[a-f0-9]{64}$/.test(obj.birthHash) ||
    !Array.isArray(obj.answers)
  ) {
    return { ok: false, code: 'RECT_TOKEN_MALFORMED', message: 'rectToken schema is invalid.' };
  }

  const nowMs = options?.nowMs ?? Date.now();
  if (nowMs > obj.exp || obj.exp - obj.iat > RECT_TOKEN_TTL_MS + 1000) {
    return {
      ok: false,
      code: 'RECT_TOKEN_EXPIRED',
      message: 'rectToken has expired (TTL 30 minutes). Restart rectification from step 1.',
    };
  }

  if (options?.expectedBirthHash && obj.birthHash !== options.expectedBirthHash) {
    return {
      ok: false,
      code: 'RECT_TOKEN_BIRTH_MISMATCH',
      message: 'rectToken does not match the provided birth date/subject.',
    };
  }

  const answers: ValidatedRectificationAnswer[] = [];
  for (const item of obj.answers) {
    if (
      !item ||
      typeof item !== 'object' ||
      typeof (item as Record<string, unknown>).questionId !== 'string' ||
      typeof (item as Record<string, unknown>).optionId !== 'string'
    ) {
      return { ok: false, code: 'RECT_TOKEN_MALFORMED', message: 'rectToken answers array is malformed.' };
    }
    answers.push({
      questionId: (item as Record<string, string>).questionId!,
      optionId: (item as Record<string, string>).optionId!,
    });
  }

  let skippedQuestionIds: string[] | undefined;
  if (obj.skippedQuestionIds !== undefined) {
    if (!Array.isArray(obj.skippedQuestionIds) || !obj.skippedQuestionIds.every((x) => typeof x === 'string')) {
      return { ok: false, code: 'RECT_TOKEN_MALFORMED', message: 'rectToken skippedQuestionIds is malformed.' };
    }
    skippedQuestionIds = obj.skippedQuestionIds as string[];
  }

  let lifeEvents: ValidatedRectificationLifeEvent[] | undefined;
  if (obj.lifeEvents !== undefined) {
    if (!Array.isArray(obj.lifeEvents)) {
      return { ok: false, code: 'RECT_TOKEN_MALFORMED', message: 'rectToken lifeEvents is malformed.' };
    }
    lifeEvents = [];
    for (const ev of obj.lifeEvents) {
      const evObj = ev as Record<string, unknown>;
      if (
        !ev ||
        typeof ev !== 'object' ||
        Array.isArray(ev) ||
        typeof evObj.year !== 'number' ||
        !Number.isInteger(evObj.year) ||
        evObj.year < 1900 ||
        evObj.year > 2100 ||
        !VALID_LIFE_EVENT_CATS.has(evObj.category as RectificationLifeEventCategory)
      ) {
        return { ok: false, code: 'RECT_TOKEN_MALFORMED', message: 'rectToken lifeEvents entry is invalid.' };
      }
      lifeEvents.push({
        year: evObj.year,
        category: evObj.category as RectificationLifeEventCategory,
      });
    }
  }

  let headToHeadChoice: HeadToHeadChoice | undefined;
  if (obj.headToHeadChoice !== undefined) {
    if (obj.headToHeadChoice !== 'A' && obj.headToHeadChoice !== 'B' && obj.headToHeadChoice !== 'UNSURE') {
      return { ok: false, code: 'RECT_TOKEN_MALFORMED', message: 'rectToken headToHeadChoice is invalid.' };
    }
    headToHeadChoice = obj.headToHeadChoice;
  }

  return {
    ok: true,
    payload: {
      v: RECT_TOKEN_VERSION,
      iat: obj.iat,
      exp: obj.exp,
      birthHash: obj.birthHash,
      answers,
      ...(skippedQuestionIds ? { skippedQuestionIds } : {}),
      ...(lifeEvents ? { lifeEvents } : {}),
      ...(headToHeadChoice ? { headToHeadChoice } : {}),
    },
  };
}
