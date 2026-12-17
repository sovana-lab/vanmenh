/* VẬN MỆNH™ Offline-First PWA Service Worker (AGPL-3.0-only — Sovana Lab) */
const CACHE_NAME = 'vanmenh-shell-v0.9.1';
const CORE_STATIC_ASSETS = [
  '/manifest.webmanifest',
  '/brand/vanmenh-mark.svg',
  '/brand/icon-192.png',
  '/brand/icon-512.png',
];

const NON_HTML_DISCOVERY_EXACT = new Set([
  '/skill.md',
  '/llms.txt',
  '/llms-full.txt',
  '/sitemap.xml',
  '/robots.txt',
  '/b7e4c9a2f1d84e6b9c3a5d0f2e8a1c4d.txt',
  '/manifest.webmanifest',
  '/.well-known/mcp.json',
  '/openapi.json',
]);

function resolveDotSegments(pathname) {
  const segments = pathname.split('/');
  const out = [];
  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (out.length > 0) out.pop();
    } else {
      out.push(seg);
    }
  }
  const trailingSlash = pathname.length > 1 && pathname.endsWith('/') && out.length > 0 ? '/' : '';
  return `/${out.join('/')}${trailingSlash}`;
}

function decodeRootedPathname(rawPathname) {
  if (typeof rawPathname !== 'string' || rawPathname.length === 0) return null;

  let decoded = rawPathname;
  for (let i = 0; i < 3; i += 1) {
    if (i > 0 && !/%[0-9a-f]{2}/i.test(decoded)) break;
    let next;
    try {
      next = decodeURIComponent(decoded);
    } catch {
      return null;
    }
    if (next === decoded) break;
    decoded = next;
  }

  // Fail closed on lingering encoded sequences (>3-layer encoding), C0/DEL/C1 control chars,
  // or decoded query/fragment delimiters inside a pathname (blocks /api%3f/%2e%2e/assets/... smuggles)
  if (/%[0-9a-f]{2}/i.test(decoded)) return null;
  if (/[\u0000-\u001F\u007F-\u009F]/.test(decoded)) return null;
  if (/[?#]/.test(decoded)) return null;

  const slashClean = decoded.replace(/\\/g, '/').replace(/\/{2,}/g, '/');
  return (slashClean.startsWith('/') ? slashClean : `/${slashClean}`).toLowerCase();
}

function normalizePathname(rawPathname) {
  const rooted = decodeRootedPathname(rawPathname);
  if (rooted === null) return null;
  return resolveDotSegments(rooted).replace(/\/{2,}/g, '/');
}

function extractRawPathname(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const schemeEnd = rawUrl.indexOf('://');
  if (schemeEnd === -1) return null;
  const afterScheme = rawUrl.slice(schemeEnd + 3);
  const slashIdx = afterScheme.indexOf('/');
  const delimIdx = afterScheme.search(/[?#]/);
  if (slashIdx === -1 || (delimIdx !== -1 && delimIdx < slashIdx)) {
    return '/';
  }
  const rest = afterScheme.slice(slashIdx);
  const cut = rest.search(/[?#]/);
  return cut === -1 ? rest : rest.slice(0, cut);
}

function isApiNormalizedPath(normPath) {
  return normPath === '/api' || normPath.startsWith('/api/');
}

function isForbiddenApiPath(rawPathname) {
  const rooted = decodeRootedPathname(rawPathname);
  if (rooted === null) return true; // Fail closed on malformed URI (e.g. /%E0%A4%A)
  if (isApiNormalizedPath(rooted)) return true;

  // Reject any decoded traversal path that enters /api before dot-segment collapse
  // (e.g. /api/%252e%252e/, /api/..%2f, /%61pi/.., /%2e/api/%2e%2e/)
  const segments = rooted.split('/');
  const stack = [];
  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (stack.length > 0) stack.pop();
    } else {
      stack.push(seg);
      if (stack.length === 1 && stack[0] === 'api') return true;
    }
  }

  const norm = resolveDotSegments(rooted).replace(/\/{2,}/g, '/');
  if (isApiNormalizedPath(norm)) return true;

  // Guard against encoded '?' or '#' right after /api (e.g. /%61pi%3fhealth)
  const beforeDelim = norm.split(/[?#]/)[0] || '';
  if (beforeDelim && isApiNormalizedPath(resolveDotSegments(beforeDelim))) return true;

  return false;
}

function isStaticShellAssetPath(normPath) {
  if (typeof normPath !== 'string') return false;
  return (
    normPath.startsWith('/assets/') ||
    normPath.startsWith('/brand/') ||
    normPath.startsWith('/audio/') ||
    normPath === '/manifest.webmanifest'
  );
}

function stripTrailingSlash(normPath) {
  return normPath.length > 1 && normPath.endsWith('/') ? normPath.slice(0, -1) : normPath;
}

function isNonHtmlDiscoveryPath(normPath) {
  if (typeof normPath !== 'string') return true;
  const trimmed = stripTrailingSlash(normPath);
  if (NON_HTML_DISCOVERY_EXACT.has(trimmed)) return true;
  return (
    trimmed === '/guides' ||
    trimmed.startsWith('/guides/') ||
    trimmed.startsWith('/brand/') ||
    trimmed.startsWith('/audio/') ||
    trimmed.startsWith('/assets/')
  );
}

function hasNoStoreDirective(res) {
  const cc = (res.headers.get('cache-control') || '').toLowerCase();
  return /\bno-store\b/.test(cc);
}

function isCacheableBasicResponse(res) {
  return Boolean(
    res &&
      res.ok &&
      res.status === 200 &&
      res.type === 'basic' &&
      !hasNoStoreDirective(res),
  );
}

function isCacheableHtmlResponse(res) {
  if (!isCacheableBasicResponse(res)) return false;
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  return ct.includes('text/html');
}

function resolveSafePrecacheAssetPath(rawRef) {
  if (typeof rawRef !== 'string' || rawRef.length === 0) return null;
  if (rawRef.includes('..') || rawRef.includes('\\') || rawRef.includes('%')) return null;

  let parsed;
  try {
    parsed = new URL(rawRef, self.location.origin);
  } catch {
    return null;
  }
  if (parsed.origin !== self.location.origin) return null;
  if (parsed.search || parsed.hash) return null;
  if (isForbiddenApiPath(rawRef) || isForbiddenApiPath(parsed.pathname)) return null;

  const normParsed = normalizePathname(parsed.pathname);
  if (normParsed === null) return null;
  if (!isStaticShellAssetPath(normParsed)) return null;
  if (parsed.pathname.toLowerCase() !== normParsed) return null;

  return parsed.pathname; // Preserves original case (e.g. /assets/index-7pb-Sphg.js)
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const staticUrlsToCache = new Set(CORE_STATIC_ASSETS);
      let htmlCached = false;

      try {
        const htmlRes = await fetch('/index.html', { cache: 'reload' });
        if (isCacheableHtmlResponse(htmlRes)) {
          await cache.put('/index.html', htmlRes.clone());
          await cache.put('/', htmlRes.clone());
          htmlCached = true;
          const htmlText = await htmlRes.text();
          const assetMatches = htmlText.matchAll(/(?:src|href)=["'](\/assets\/[^"']+)["']/g);
          for (const m of assetMatches) {
            const safePath = resolveSafePrecacheAssetPath(m[1]);
            if (safePath) {
              staticUrlsToCache.add(safePath);
            }
          }
        }
      } catch {
        // Proceed with fallback & core static precache list below
      }

      if (!htmlCached) {
        try {
          const rootRes = await fetch('/', { cache: 'reload' });
          if (isCacheableHtmlResponse(rootRes)) {
            await cache.put('/index.html', rootRes.clone());
            await cache.put('/', rootRes);
          }
        } catch {
          // Skip if offline during install
        }
      }

      await Promise.all(
        Array.from(staticUrlsToCache).map(async (rawAssetUrl) => {
          const safePath = resolveSafePrecacheAssetPath(rawAssetUrl);
          if (!safePath) return;
          try {
            const res = await fetch(safePath);
            const ct = (res.headers.get('content-type') || '').toLowerCase();
            if (isCacheableBasicResponse(res) && !ct.includes('text/html')) {
              await cache.put(safePath, res);
            }
          } catch {
            // Skip individual optional precache misses without failing SW activation
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;

  const rawPathname = extractRawPathname(req.url);
  if (rawPathname === null) return;
  const rawNormPath = normalizePathname(rawPathname);
  if (rawNormPath === null) return;
  const normPath = normalizePathname(url.pathname);
  if (normPath === null || rawNormPath !== normPath) return;
  if (isForbiddenApiPath(rawPathname) || isForbiddenApiPath(url.pathname)) return;
  if (stripTrailingSlash(normPath) === '/sw.js') return;

  if (req.mode === 'navigate') {
    if (isNonHtmlDiscoveryPath(normPath)) return;
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const networkRes = await fetch(req);
          if (isCacheableHtmlResponse(networkRes)) {
            await cache.put('/index.html', networkRes.clone());
          }
          return networkRes;
        } catch {
          return (
            (await cache.match('/index.html')) ||
            (await cache.match('/')) ||
            Response.error()
          );
        }
      })(),
    );
    return;
  }

  if (
    isStaticShellAssetPath(normPath) &&
    url.pathname.toLowerCase() === normPath &&
    rawPathname.toLowerCase() === normPath
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const networkRes = await fetch(req);
          const ct = (networkRes.headers.get('content-type') || '').toLowerCase();
          if (
            isCacheableBasicResponse(networkRes) &&
            !ct.includes('text/html') &&
            !isForbiddenApiPath(rawPathname) &&
            !isForbiddenApiPath(url.pathname)
          ) {
            await cache.put(req, networkRes.clone());
          }
          return networkRes;
        } catch {
          return Response.error();
        }
      })(),
    );
  }
});
