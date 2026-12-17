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

function normalizeHeaderHost(raw: string | null, protocol?: 'http:' | 'https:'): string | null {
  if (!raw) return null;
  const first = raw.split(',')[0]?.trim().toLowerCase();
  if (!first) return null;
  if (protocol === 'http:') {
    return first.replace(/(?!^):80$/, '') || null;
  }
  if (protocol === 'https:') {
    return first.replace(/(?!^):443$/, '') || null;
  }
  return first;
}

function resolveRequestProtocol(request: Request, isVercel: boolean): 'http:' | 'https:' {
  const forwardedProto = request.headers
    .get('x-forwarded-proto')
    ?.split(',')[0]
    ?.trim()
    .toLowerCase();
  if (forwardedProto === 'https') return 'https:';
  if (forwardedProto === 'http') return isVercel ? 'https:' : 'http:';
  try {
    const parsed = new URL(request.url);
    if (parsed.protocol === 'https:') return 'https:';
    if (parsed.protocol === 'http:') return isVercel ? 'https:' : 'http:';
  } catch {
    // ignore malformed URL and fall back below
  }
  return isVercel ? 'https:' : 'http:';
}

function parseUrlHost(
  raw: string | null,
  options?: { readonly requireHttps?: boolean },
): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.username || parsed.password) {
      return null;
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    if (options?.requireHttps && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.host.toLowerCase();
  } catch {
    return null;
  }
}

export function enforceSameOriginForWebUi(request: Request): Response | null {
  const secFetchSite = request.headers.get('sec-fetch-site')?.trim().toLowerCase();
  if (secFetchSite === 'cross-site') {
    return errorResponse(
      403,
      'FORBIDDEN_ORIGIN',
      'Yêu cầu từ nguồn ngoài không được phép truy cập API nội bộ.',
    );
  }

  const isVercel = process.env.VERCEL === '1';
  const reqProtocol = resolveRequestProtocol(request, isVercel);

  const reqHost =
    (isVercel
      ? normalizeHeaderHost(request.headers.get('x-forwarded-host'), reqProtocol)
      : null) ??
    normalizeHeaderHost(request.headers.get('host'), reqProtocol) ??
    parseUrlHost(request.url);

  const originHeader = request.headers.get('origin');
  const originHost = parseUrlHost(originHeader, { requireHttps: isVercel });
  if (originHeader !== null && (!originHost || !reqHost || originHost !== reqHost)) {
    return errorResponse(
      403,
      'FORBIDDEN_ORIGIN',
      'Nguồn Origin không khớp với máy chủ dịch vụ.',
    );
  }

  const refererHeader = request.headers.get('referer');
  const refererHost = parseUrlHost(refererHeader, { requireHttps: isVercel });
  if (refererHeader !== null && (!refererHost || !reqHost || refererHost !== reqHost)) {
    return errorResponse(
      403,
      'FORBIDDEN_ORIGIN',
      'Nguồn Referer không khớp với máy chủ dịch vụ.',
    );
  }

  if (isVercel) {
    const hasSameOriginSignal =
      secFetchSite === 'same-origin' ||
      Boolean(originHost && reqHost && originHost === reqHost) ||
      Boolean(refererHost && reqHost && refererHost === reqHost);
    if (!hasSameOriginSignal) {
      return errorResponse(
        403,
        'FORBIDDEN_ORIGIN',
        'API nội bộ chỉ phục vụ phiên trình duyệt chính thức.',
      );
    }
  }

  return null;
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
