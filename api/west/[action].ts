import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from '../_lib/http.js';
import { checkRateLimitAsync } from '../_lib/rateLimit.js';
import {
  computeWestNatal,
  computeWestSynastry,
  computeWestTransits,
  computeWestVedic,
  VALID_JYOTISH_AYANAMSA,
  validateWestNatalRequest,
  WEST_CONTRACT_VERSION,
  type JyotishAyanamsa,
} from '../_lib/westEngine.js';

const MAX_WEST_VALIDATION_ERROR_CHARS = 240;
const GENERIC_WEST_VALIDATION_ERROR = 'Invalid Western/Vedic astrology input.';
const SAFE_WEST_VALIDATION_PREFIX_RE =
  /^(?:(?:transitUtcIso|transitDate|transitTime|targetUtcIso|ayanamsa|houseSystem|zodiac|profectionYear|profectionDate) must be |(?:transit|natal|vedic|personA|personB)\.[A-Za-z][A-Za-z0-9_]* must be |Invalid (?:transit|natal|vedic|personA|personB|Western\/Vedic) |Missing required |Field '|Western\/Vedic chart requires |Date must be |Timestamp year must fall )/;
const UNSAFE_WEST_ERROR_TOKENS_RE =
  /\b(?:RECT_TOKEN_SECRET|ENHANCE_TOKEN_SECRET|GITHUB_FEEDBACK_TOKEN|GEMINI_API_KEY|UPSTASH_REDIS|ENOENT|EACCES|EPERM|WASM|panicked|process\.env|node_modules)\b|\bat\s+\S+\s*\(/i;
const UNSAFE_ENV_SECRET_RE = /\b[A-Z][A-Z0-9_]{3,}_(?:SECRET|TOKEN|KEY|PASSWORD|CREDENTIAL)\b/;

function isUnsafeErrorText(msg: string): boolean {
  return (
    msg.includes('\n') ||
    msg.includes('\r') ||
    /[\u0000-\u001F\u007F-\u009F]/u.test(msg) ||
    UNSAFE_WEST_ERROR_TOKENS_RE.test(msg) ||
    UNSAFE_ENV_SECRET_RE.test(msg)
  );
}

function sanitizeWestValidationMessage(raw: string): string {
  const msg = raw.trim();
  if (
    !msg ||
    msg.length > MAX_WEST_VALIDATION_ERROR_CHARS ||
    isUnsafeErrorText(msg) ||
    !SAFE_WEST_VALIDATION_PREFIX_RE.test(msg)
  ) {
    return GENERIC_WEST_VALIDATION_ERROR;
  }
  return msg;
}

function extractSafeWestValidationError(err: unknown): string | null {
  if (!(err instanceof Error) || err.constructor !== Error) return null;
  const hasSystemCode = Boolean('code' in err && (err as { code?: unknown }).code);
  if (hasSystemCode) return null;
  const rawMessage = typeof err.message === 'string' ? err.message.trim() : '';
  if (!rawMessage || isUnsafeErrorText(rawMessage)) return null;
  if (!SAFE_WEST_VALIDATION_PREFIX_RE.test(rawMessage)) return null;
  return rawMessage.length <= MAX_WEST_VALIDATION_ERROR_CHARS
    ? rawMessage
    : GENERIC_WEST_VALIDATION_ERROR;
}

function westContractHeaders(ephemerisSource: string): Readonly<Record<string, string>> {
  return {
    'X-Contract-Version': WEST_CONTRACT_VERSION,
    'X-Ephemeris-Source': ephemerisSource,
  };
}

function extractWestAction(requestUrl: string): string | null {
  try {
    const url = new URL(requestUrl);
    const match = /^\/api\/west\/([^/]+)\/?$/.exec(url.pathname);
    if (!match) return null;
    const segment = match[1]!;
    if (segment === '[action]') {
      const q = url.searchParams.get('action')?.trim().toLowerCase();
      return q || null;
    }
    return segment.toLowerCase();
  } catch {
    return null;
  }
}

function validateOptionalString(
  val: unknown,
  field: string,
): { ok: true; value?: string } | { ok: false; message: string } {
  if (val === undefined || val === null) return { ok: true };
  if (typeof val !== 'string' || !val.trim()) {
    return { ok: false, message: `${field} must be a non-empty string.` };
  }
  return { ok: true, value: val.trim() };
}

export default {
  async fetch(request: Request): Promise<Response> {
    const action = extractWestAction(request.url);
    if (
      !action ||
      (action !== 'natal' && action !== 'transits' && action !== 'synastry' && action !== 'vedic')
    ) {
      const safeAction = String(action ?? '').replace(/[^\w-]/g, '').slice(0, 40) || '(missing)';
      return errorResponse(404, 'NOT_FOUND', `Unknown Western astrology action: ${safeAction}.`);
    }

    if (request.method !== 'POST') {
      return methodNotAllowed(['POST']);
    }

    const originErr = enforceSameOriginForWebUi(request);
    if (originErr) return originErr;

    const limited = await checkRateLimitAsync(request, `west-${action}`);
    if (limited) return limited;

    const bodyCheck = await readJsonBody(request, 32 * 1024);
    if ('response' in bodyCheck) return bodyCheck.response;

    try {
      if (action === 'natal') {
        const check = validateWestNatalRequest(bodyCheck.data, 'natal');
        if (!check.ok) {
          return errorResponse(400, 'VALIDATION_ERROR', sanitizeWestValidationMessage(check.message));
        }
        const result = computeWestNatal(check.data);
        return jsonResponse(result, 200, westContractHeaders(result.ephemerisSource));
      }

      if (action === 'transits') {
        const raw = bodyCheck.data;
        const natalSource = raw.natal ?? raw;
        const natalCheck = validateWestNatalRequest(natalSource, 'natal');
        if (!natalCheck.ok) {
          return errorResponse(
            400,
            'VALIDATION_ERROR',
            sanitizeWestValidationMessage(natalCheck.message),
          );
        }
        const isoCheck = validateOptionalString(raw.transitUtcIso, 'transitUtcIso');
        if (!isoCheck.ok) return errorResponse(400, 'VALIDATION_ERROR', isoCheck.message);
        const dateCheck = validateOptionalString(raw.transitDate, 'transitDate');
        if (!dateCheck.ok) return errorResponse(400, 'VALIDATION_ERROR', dateCheck.message);
        const timeCheck = validateOptionalString(raw.transitTime, 'transitTime');
        if (!timeCheck.ok) return errorResponse(400, 'VALIDATION_ERROR', timeCheck.message);

        const result = computeWestTransits({
          natal: natalCheck.data,
          ...(isoCheck.value ? { transitUtcIso: isoCheck.value } : {}),
          ...(dateCheck.value ? { transitDate: dateCheck.value } : {}),
          ...(timeCheck.value ? { transitTime: timeCheck.value } : {}),
        });
        return jsonResponse(result, 200, westContractHeaders(result.ephemerisSource));
      }

      if (action === 'vedic') {
        const raw = bodyCheck.data;
        const birthSource = raw.natal ?? raw;
        const check = validateWestNatalRequest(birthSource, 'vedic');
        if (!check.ok) {
          return errorResponse(400, 'VALIDATION_ERROR', sanitizeWestValidationMessage(check.message));
        }
        let ayanamsaVal: JyotishAyanamsa | undefined;
        if (raw.ayanamsa !== undefined && raw.ayanamsa !== null) {
          if (typeof raw.ayanamsa !== 'string') {
            return errorResponse(
              400,
              'VALIDATION_ERROR',
              'ayanamsa must be one of: sidereal_lahiri, sidereal_raman, sidereal_krishnamurti, sidereal_fagan_bradley, sidereal_true_citra.',
            );
          }
          const trimmedAy = raw.ayanamsa.trim();
          if (!VALID_JYOTISH_AYANAMSA.has(trimmedAy as JyotishAyanamsa)) {
            return errorResponse(
              400,
              'VALIDATION_ERROR',
              'ayanamsa must be one of: sidereal_lahiri, sidereal_raman, sidereal_krishnamurti, sidereal_fagan_bradley, sidereal_true_citra.',
            );
          }
          ayanamsaVal = trimmedAy as JyotishAyanamsa;
        }
        const targetCheck = validateOptionalString(raw.targetUtcIso, 'targetUtcIso');
        if (!targetCheck.ok) {
          return errorResponse(400, 'VALIDATION_ERROR', targetCheck.message);
        }
        const result = computeWestVedic({
          ...check.data,
          ...(ayanamsaVal ? { ayanamsa: ayanamsaVal } : {}),
          ...(targetCheck.value ? { targetUtcIso: targetCheck.value } : {}),
        });
        return jsonResponse(result, 200, {
          'X-Contract-Version': result.contractVersion,
          'X-Ephemeris-Source': result.ephemerisSource,
        });
      }

      // synastry
      const raw = bodyCheck.data;
      const checkA = validateWestNatalRequest(raw.personA, 'personA');
      if (!checkA.ok) {
        return errorResponse(400, 'VALIDATION_ERROR', sanitizeWestValidationMessage(checkA.message));
      }
      const checkB = validateWestNatalRequest(raw.personB, 'personB');
      if (!checkB.ok) {
        return errorResponse(400, 'VALIDATION_ERROR', sanitizeWestValidationMessage(checkB.message));
      }
      const result = computeWestSynastry({
        personA: checkA.data,
        personB: checkB.data,
      });
      return jsonResponse(result, 200, westContractHeaders(result.ephemerisSource));
    } catch (err) {
      const safeValidationMsg = extractSafeWestValidationError(err);
      if (safeValidationMsg) {
        return errorResponse(400, 'VALIDATION_ERROR', safeValidationMsg);
      }
      return errorResponse(500, 'INTERNAL_ERROR', 'Failed to compute Western chart.');
    }
  },
};
