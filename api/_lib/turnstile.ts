import { errorResponse, getClientIp } from './http.js';

const TURNSTILE_VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const DEFAULT_TURNSTILE_HOSTNAMES = [
  'vanmenh.app',
  'www.vanmenh.app',
  'vanmenh-tuvi.vercel.app',
] as const;

function resolveExpectedHostnames(): Set<string> {
  const raw = (process.env.TURNSTILE_HOSTNAMES ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (raw.length > 0) {
    return new Set(raw);
  }
  return new Set(DEFAULT_TURNSTILE_HOSTNAMES);
}

export interface VerifyTurnstileParams {
  request: Request;
  tokenFromBody?: unknown;
  expectedAction: string;
}

export async function verifyTurnstileToken({
  request,
  tokenFromBody,
  expectedAction,
}: VerifyTurnstileParams): Promise<Response | null> {
  const secret = process.env.TURNSTILE_SECRET?.trim();
  if (!secret) {
    return null;
  }

  const headerToken = request.headers.get('x-turnstile-token')?.trim() ?? '';
  const bodyToken = typeof tokenFromBody === 'string' ? tokenFromBody.trim() : '';
  const token = headerToken || bodyToken;
  if (!token) {
    return errorResponse(
      403,
      'TURNSTILE_REQUIRED',
      'Thiếu mã xác thực chống bot (Turnstile). Vui lòng tải lại trang và thử lại.',
    );
  }

  const expectedHostnames = resolveExpectedHostnames();
  const form = new URLSearchParams({
    secret,
    response: token,
    remoteip: getClientIp(request),
  });

  try {
    const resp = await globalThis.fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });
    if (!resp.ok) {
      return errorResponse(
        403,
        'TURNSTILE_FAILED',
        'Không thể xác thực chống bot lúc này. Vui lòng thử lại.',
      );
    }

    const result = (await resp.json()) as {
      success?: unknown;
      action?: unknown;
      hostname?: unknown;
    };
    const hostname = typeof result.hostname === 'string' ? result.hostname.trim().toLowerCase() : '';
    if (
      result.success !== true ||
      result.action !== expectedAction ||
      !hostname ||
      !expectedHostnames.has(hostname)
    ) {
      return errorResponse(
        403,
        'TURNSTILE_FAILED',
        'Xác thực chống bot không hợp lệ hoặc đã hết hạn. Vui lòng thử lại.',
      );
    }
    return null;
  } catch {
    return errorResponse(
      403,
      'TURNSTILE_FAILED',
      'Lỗi kết nối xác thực chống bot. Vui lòng thử lại.',
    );
  }
}
