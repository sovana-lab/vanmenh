import { ensureServerDataReady } from './_lib/data.js';
import { computeServerHopBan } from './_lib/hopban.js';
import {
  enforceSameOriginForWebUi,
  errorResponse,
  jsonResponse,
  methodNotAllowed,
  readJsonBody,
} from './_lib/http.js';
import { checkRateLimitAsync } from './_lib/rateLimit.js';
import { validateHopBanBody } from './_lib/validation.js';

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return methodNotAllowed(['POST']);
    }
    const originErr = enforceSameOriginForWebUi(request);
    if (originErr) return originErr;
    const limited = await checkRateLimitAsync(request, 'hop-ban');
    if (limited) return limited;

    const bodyCheck = await readJsonBody(request, 32 * 1024);
    if ('response' in bodyCheck) return bodyCheck.response;

    const VALID_HOP_BAN_MODES = new Set([
      'HON_NHAN',
      'HOP_TAC',
      'CHA_ME_CON_CAI',
      'BAN_BE_DONG_NGHIEP',
    ]);
    const rawMode = bodyCheck.data.mode;
    if (
      rawMode !== undefined &&
      (typeof rawMode !== 'string' || !VALID_HOP_BAN_MODES.has(rawMode))
    ) {
      return errorResponse(
        400,
        'VALIDATION_ERROR',
        "Trường 'mode' không hợp lệ. Chỉ chấp nhận: HON_NHAN, HOP_TAC, CHA_ME_CON_CAI, BAN_BE_DONG_NGHIEP.",
      );
    }
    const isFourthMode = rawMode === 'BAN_BE_DONG_NGHIEP';
    const validationInput = isFourthMode
      ? Object.fromEntries(Object.entries(bodyCheck.data).filter(([k]) => k !== 'mode'))
      : bodyCheck.data;
    const reqCheck = validateHopBanBody(validationInput);
    if ('response' in reqCheck) return reqCheck.response;

    try {
      await ensureServerDataReady();
      const report = computeServerHopBan({
        ...reqCheck.data,
        ...(isFourthMode
          ? { mode: 'BAN_BE_DONG_NGHIEP' as const }
          : reqCheck.data.mode !== undefined
            ? { mode: reqCheck.data.mode }
            : {}),
      });
      return jsonResponse(report);
    } catch {
      return errorResponse(500, 'INTERNAL_ERROR', 'Không thể đối chiếu Hợp bàn từ dữ liệu đầu vào.');
    }
  },
};
