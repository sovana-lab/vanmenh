export const API_SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0',
  Pragma: 'no-cache',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow',
};

export function jsonResponse(
  payload: unknown,
  status = 200,
  extraHeaders?: Readonly<Record<string, string>>,
): Response {
  const headers = new Headers(API_SECURITY_HEADERS);
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      headers.set(k, v);
    }
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

export function errorResponse(
  status: number,
  code: string,
  message: string,
  extraHeaders?: Readonly<Record<string, string>>,
): Response {
  return jsonResponse({ error: { code, message } }, status, extraHeaders);
}

export function methodNotAllowed(allowed: readonly string[]): Response {
  return errorResponse(
    405,
    'METHOD_NOT_ALLOWED',
    `Phương thức HTTP không được hỗ trợ. Chỉ chấp nhận: ${allowed.join(', ')}.`,
    { Allow: allowed.join(', ') },
  );
}

export function getClientIp(request: Request): string {
  // ponytail: trust edge-injected Vercel IP before spoofable x-forwarded-for
  const vercelIp = request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim();
  if (vercelIp) return vercelIp;
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp;
  const xff = request.headers.get('x-forwarded-for');
  if (xff) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  return '127.0.0.1';
}

export async function readJsonBody(
  request: Request,
  maxBytes = 32 * 1024,
): Promise<
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; response: Response }
> {
  const contentLengthRaw = request.headers.get('content-length');
  if (contentLengthRaw !== null) {
    const declaredLen = Number(contentLengthRaw);
    if (Number.isFinite(declaredLen) && declaredLen > maxBytes) {
      return {
        ok: false,
        response: errorResponse(
          413,
          'PAYLOAD_TOO_LARGE',
          `Kích thước dữ liệu vượt quá giới hạn ${maxBytes} bytes.`,
        ),
      };
    }
  }

  if (!request.body) {
    return {
      ok: false,
      response: errorResponse(400, 'EMPTY_BODY', 'Thiếu nội dung JSON trong yêu cầu.'),
    };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel().catch(() => undefined);
          return {
            ok: false,
            response: errorResponse(
              413,
              'PAYLOAD_TOO_LARGE',
              `Kích thước dữ liệu vượt quá giới hạn ${maxBytes} bytes.`,
            ),
          };
        }
        chunks.push(value);
      }
    }
  } catch {
    return {
      ok: false,
      response: errorResponse(400, 'INVALID_BODY', 'Không thể đọc luồng dữ liệu yêu cầu.'),
    };
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const text = new TextDecoder('utf-8', { fatal: false }).decode(combined).trim();
  if (!text) {
    return {
      ok: false,
      response: errorResponse(400, 'EMPTY_BODY', 'Thiếu nội dung JSON trong yêu cầu.'),
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return {
      ok: false,
      response: errorResponse(400, 'INVALID_JSON', 'Dữ liệu JSON không hợp lệ.'),
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      response: errorResponse(400, 'INVALID_JSON_OBJECT', 'Yêu cầu phải là một đối tượng JSON.'),
    };
  }

  return { ok: true, data: parsed as Record<string, unknown> };
}
