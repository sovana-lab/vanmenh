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
  validateWestNatalRequest,
  WEST_CONTRACT_VERSION,
  type JyotishAyanamsa,
} from '../_lib/westEngine.js';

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

export default {
  async fetch(request: Request): Promise<Response> {
    const action = extractWestAction(request.url);
    if (
      !action ||
      (action !== 'natal' && action !== 'transits' && action !== 'synastry' && action !== 'vedic')
    ) {
      return errorResponse(404, 'NOT_FOUND', `Unknown Western astrology action: ${action ?? '(missing)'}.`);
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
          return errorResponse(400, 'VALIDATION_ERROR', check.message);
        }
        const result = computeWestNatal(check.data);
        return jsonResponse(result, 200, westContractHeaders(result.ephemerisSource));
      }

      if (action === 'transits') {
        const raw = bodyCheck.data;
        const natalSource = raw.natal ?? raw;
        const natalCheck = validateWestNatalRequest(natalSource, 'natal');
        if (!natalCheck.ok) {
          return errorResponse(400, 'VALIDATION_ERROR', natalCheck.message);
        }
        const validateOptionalString = (
          val: unknown,
          field: string,
        ): { ok: true; value?: string } | { ok: false; message: string } => {
          if (val === undefined || val === null) return { ok: true };
          if (typeof val !== 'string' || !val.trim()) {
            return { ok: false, message: `${field} must be a non-empty string.` };
          }
          return { ok: true, value: val.trim() };
        };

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
          return errorResponse(400, 'VALIDATION_ERROR', check.message);
        }
        const ayanamsaRaw = typeof raw.ayanamsa === 'string' ? raw.ayanamsa.trim() : undefined;
        const targetUtcIso =
          typeof raw.targetUtcIso === 'string' && raw.targetUtcIso.trim()
            ? raw.targetUtcIso.trim()
            : undefined;
        const result = computeWestVedic({
          ...check.data,
          ...(ayanamsaRaw ? { ayanamsa: ayanamsaRaw as JyotishAyanamsa } : {}),
          ...(targetUtcIso ? { targetUtcIso } : {}),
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
        return errorResponse(400, 'VALIDATION_ERROR', checkA.message);
      }
      const checkB = validateWestNatalRequest(raw.personB, 'personB');
      if (!checkB.ok) {
        return errorResponse(400, 'VALIDATION_ERROR', checkB.message);
      }
      const result = computeWestSynastry({
        personA: checkA.data,
        personB: checkB.data,
      });
      return jsonResponse(result, 200, westContractHeaders(result.ephemerisSource));
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('must be')) {
        return errorResponse(400, 'VALIDATION_ERROR', msg);
      }
      return errorResponse(500, 'INTERNAL_ERROR', 'Failed to compute Western chart.');
    }
  },
};
