import { ensureServerDataReady } from './_lib/data.js';
import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from './_lib/http.js';
import { checkRateLimitAsync } from './_lib/rateLimit.js';
import { computeServerTrachNhat } from './_lib/trachNhat.js';
import { validateTrachNhatBody } from './_lib/validation.js';

const MAX_TRACH_NHAT_VALIDATION_ERROR_CHARS = 240;
const GENERIC_TRACH_NHAT_VALIDATION_ERROR = 'Yêu cầu Trạch Nhật không hợp lệ.';
const SAFE_TRACH_NHAT_VALIDATION_PREFIX_RE =
  /^(?:Unable to resolve Vietnam location\b|Unknown electional activity\b|Invalid (?:calendarMode|location(?: string| input| name| code)?|civil year\/month|date(?: range)?)\b|Location coordinates must be |Electional activity (?:must be|contains|cannot) |Field '[A-Za-z][A-Za-z0-9_]*' must (?:match|be) |Field (?:personal|kyThanElementsVi) must be |Timestamp -?\d+ outside ephemeris |Lap Xuan not found for year )/;
const UNSAFE_TRACH_NHAT_ERROR_TOKENS_RE =
  /\b(?:RECT_TOKEN_SECRET|ENHANCE_TOKEN_SECRET|GITHUB_FEEDBACK_TOKEN|GEMINI_API_KEY|UPSTASH_REDIS|ENOENT|EACCES|EPERM|WASM|panicked|process\.env|node_modules)\b|\bat\s+\S+\s*\(/i;
const UNSAFE_ENV_SECRET_RE = /\b[A-Z][A-Z0-9_]{3,}_(?:SECRET|TOKEN|KEY|PASSWORD|CREDENTIAL)\b/;

function isUnsafeErrorText(msg: string): boolean {
  return (
    msg.includes('\n') ||
    msg.includes('\r') ||
    /[\u0000-\u001F\u007F-\u009F]/u.test(msg) ||
    UNSAFE_TRACH_NHAT_ERROR_TOKENS_RE.test(msg) ||
    UNSAFE_ENV_SECRET_RE.test(msg)
  );
}

function sanitizeTrachNhatValidationMessage(raw: string): string {
  const msg = raw.trim();
  if (
    !msg ||
    msg.length > MAX_TRACH_NHAT_VALIDATION_ERROR_CHARS ||
    isUnsafeErrorText(msg) ||
    !SAFE_TRACH_NHAT_VALIDATION_PREFIX_RE.test(msg)
  ) {
    return GENERIC_TRACH_NHAT_VALIDATION_ERROR;
  }
  return msg;
}

function extractSafeTrachNhatValidationError(err: unknown): string | null {
  if (!(err instanceof Error)) return null;
  const hasSystemCode = Boolean('code' in err && (err as { code?: unknown }).code);
  if (hasSystemCode) return null;
  const rawMessage = typeof err.message === 'string' ? err.message.trim() : '';
  if (err instanceof RangeError && err.constructor === RangeError) {
    return sanitizeTrachNhatValidationMessage(rawMessage);
  }
  if (err.constructor !== Error) return null;
  if (!rawMessage || isUnsafeErrorText(rawMessage)) return null;
  if (!SAFE_TRACH_NHAT_VALIDATION_PREFIX_RE.test(rawMessage)) return null;
  return rawMessage.length <= MAX_TRACH_NHAT_VALIDATION_ERROR_CHARS
    ? rawMessage
    : GENERIC_TRACH_NHAT_VALIDATION_ERROR;
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return methodNotAllowed(['POST']);
    }
    const originErr = enforceSameOriginForWebUi(request);
    if (originErr) return originErr;
    const limited = await checkRateLimitAsync(request, 'trach-nhat');
    if (limited) return limited;

    const bodyCheck = await readJsonBody(request, 32 * 1024);
    if ('response' in bodyCheck) return bodyCheck.response;

    try {
      await ensureServerDataReady();
      const reqCheck = validateTrachNhatBody(bodyCheck.data);
      if ('response' in reqCheck) return reqCheck.response;

      const report = computeServerTrachNhat(reqCheck.data);
      return jsonResponse(report);
    } catch (err) {
      const safeValidationMsg = extractSafeTrachNhatValidationError(err);
      if (safeValidationMsg) {
        return errorResponse(400, 'VALIDATION_ERROR', safeValidationMsg);
      }
      return errorResponse(500, 'INTERNAL_ERROR', 'Không thể tính toán lịch Trạch Nhật từ dữ liệu đầu vào.');
    }
  },
};
