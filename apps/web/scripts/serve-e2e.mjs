import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(WEB_DIR, '../..');
const rootRequire = createRequire(path.join(REPO_ROOT, 'package.json'));
const esbuild = rootRequire('esbuild');
const DIST_DIR = path.join(WEB_DIR, 'dist');
const API_DIR = path.join(REPO_ROOT, 'api');
const CACHE_API_DIR = path.join(REPO_ROOT, 'node_modules', '.cache', 'vanmenh-e2e-api');

const GLOBAL_SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' https://challenges.cloudflare.com; frame-src 'self' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://vanmenh-ai.toanhinh1977.workers.dev https://challenges.cloudflare.com; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
};

const API_SECURITY_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0',
  Pragma: 'no-cache',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow',
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.wav': 'audio/wav',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.ico': 'image/x-icon',
};

const API_ROUTES = [
  { urlPath: '/api/health', entry: 'health.ts', compiled: 'health.mjs' },
  { urlPath: '/api/agent', entry: 'agent.ts', compiled: 'agent.mjs' },
  { urlPath: '/api/thien-thoi', entry: 'thien-thoi.ts', compiled: 'thien-thoi.mjs' },
  { urlPath: '/api/locations', entry: 'locations.ts', compiled: 'locations.mjs' },
  { urlPath: '/api/calendar/convert', entry: 'calendar/convert.ts', compiled: 'calendar/convert.mjs' },
  { urlPath: '/api/chart/bundle', entry: 'chart/bundle.ts', compiled: 'chart/bundle.mjs' },
  { urlPath: '/api/expert/:action', entry: 'expert/[action].ts', compiled: 'expert/[action].mjs' },
  { urlPath: '/api/hop-ban', entry: 'hop-ban.ts', compiled: 'hop-ban.mjs' },
  { urlPath: '/api/trach-nhat', entry: 'trach-nhat.ts', compiled: 'trach-nhat.mjs' },
  { urlPath: '/api/rectification/init', entry: 'rectification/init.ts', compiled: 'rectification/init.mjs' },
  { urlPath: '/api/rectification/step', entry: 'rectification/step.ts', compiled: 'rectification/step.mjs' },
  { urlPath: '/api/west/:action', entry: 'west/[action].ts', compiled: 'west/[action].mjs' },
];

function parseArgs(argv) {
  const opts = {
    port: Number(process.env.PORT ?? 4173),
    host: '127.0.0.1',
    rateLimitMax: null,
    rateLimitWindowMs: null,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--port' || arg.startsWith('--port=')) {
      const val = arg.includes('=') ? arg.slice('--port='.length) : argv[++i];
      opts.port = Number(val);
    } else if (arg === '--host' || arg.startsWith('--host=')) {
      opts.host = arg.includes('=') ? arg.slice('--host='.length) : argv[++i];
    } else if (arg === '--rate-limit-max' || arg.startsWith('--rate-limit-max=')) {
      const val = arg.includes('=') ? arg.slice('--rate-limit-max='.length) : argv[++i];
      opts.rateLimitMax = String(Number(val));
    } else if (arg === '--rate-limit-window-ms' || arg.startsWith('--rate-limit-window-ms=')) {
      const val = arg.includes('=') ? arg.slice('--rate-limit-window-ms='.length) : argv[++i];
      opts.rateLimitWindowMs = String(Number(val));
    }
  }
  return opts;
}

async function compileAndLoadApiHandlers() {
  fs.rmSync(CACHE_API_DIR, { recursive: true, force: true });
  fs.mkdirSync(CACHE_API_DIR, { recursive: true });

  await esbuild.build({
    entryPoints: API_ROUTES.map((r) => path.join(API_DIR, r.entry)),
    outbase: API_DIR,
    outdir: CACHE_API_DIR,
    bundle: true,
    platform: 'node',
    target: 'node22',
    format: 'esm',
    packages: 'external',
    sourcemap: false,
    outExtension: { '.js': '.mjs' },
    logLevel: 'silent',
  });

  const handlers = new Map();
  const stamp = Date.now();
  for (const route of API_ROUTES) {
    const compiledPath = path.join(CACHE_API_DIR, route.compiled);
    const mod = await import(`${pathToFileURL(compiledPath).href}?t=${stamp}`);
    const handler = mod?.default;
    if (!handler || typeof handler.fetch !== 'function') {
      throw new Error(`Compiled API route '${route.entry}' missing default.fetch()`);
    }
    handlers.set(route.urlPath, handler);
  }
  return handlers;
}

const API_REWRITES = new Map([
  ['/api/mcp', { targetRoute: '/api/agent', queryKey: '__mcp', queryValue: '1' }],
  ['/api/feedback', { targetRoute: '/api/health', queryKey: 'action', queryValue: 'feedback' }],
]);

function toWebRequest(req, host, port, overridePathAndQuery) {
  const origin = `http://${req.headers.host || `${host}:${port}`}`;
  const fullUrl = new URL(overridePathAndQuery ?? (req.url || '/'), origin).toString();
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (v === undefined) continue;
    if (Array.isArray(v)) {
      for (const item of v) headers.append(k, item);
    } else {
      headers.set(k, v);
    }
  }
  const method = (req.method || 'GET').toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const init = {
    method,
    headers,
    ...(hasBody ? { body: Readable.toWeb(req), duplex: 'half' } : {}),
  };
  return new Request(fullUrl, init);
}

async function sendWebResponse(req, res, webRes) {
  const outHeaders = {};
  webRes.headers.forEach((val, key) => {
    outHeaders[key] = val;
  });
  // ponytail: await request drain on early 413 so Windows/Node 24 undici reads 413 instead of TCP RST (ECONNRESET)
  if (webRes.status === 413) {
    outHeaders.connection = 'close';
    if (!req.complete) {
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 1000);
        const done = () => {
          clearTimeout(timer);
          resolve();
        };
        req.once('end', done);
        req.once('close', done);
        req.resume();
      });
    }
  }
  const bodyBuf = Buffer.from(await webRes.arrayBuffer());
  res.writeHead(webRes.status, outHeaders);
  res.end(bodyBuf);
}

async function start() {
  const opts = parseArgs(process.argv.slice(2));
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    throw new Error(`Built client not found at '${DIST_DIR}'. Run 'pnpm run build' first.`);
  }

  if (opts.rateLimitMax) {
    process.env.RATE_LIMIT_MAX = opts.rateLimitMax;
  } else if (!process.env.RATE_LIMIT_MAX) {
    process.env.RATE_LIMIT_MAX = '60';
  }
  if (opts.rateLimitWindowMs) {
    process.env.RATE_LIMIT_WINDOW_MS = opts.rateLimitWindowMs;
  } else if (!process.env.RATE_LIMIT_WINDOW_MS) {
    process.env.RATE_LIMIT_WINDOW_MS = '2500';
  }

  const handlers = await compileAndLoadApiHandlers();
  const indexHtmlBuffer = fs.readFileSync(path.join(DIST_DIR, 'index.html'));

  // Leave the data and WASM cold for first-request latency tests.
  if (process.env.CHART_LOAD_COLD_START !== '1') await handlers.get('/api/health').fetch(new Request(`http://${opts.host}:${opts.port}/api/health`));

  const server = http.createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url || '/', `http://${opts.host}:${opts.port}`);
      let pathname;
      try {
        pathname = decodeURIComponent(reqUrl.pathname);
      } catch {
        res.writeHead(400, API_SECURITY_HEADERS);
        res.end(JSON.stringify({ error: { code: 'INVALID_URL', message: 'Malformed URI path.' } }));
        return;
      }

      if (pathname.startsWith('/api/') || pathname === '/api') {
        const rewrite = API_REWRITES.get(pathname);
        let handler;
        let forwardPathAndQuery;
        if (rewrite) {
          handler = handlers.get(rewrite.targetRoute);
          const rewritten = new URL(reqUrl.toString());
          rewritten.pathname = rewrite.targetRoute;
          rewritten.searchParams.set(rewrite.queryKey, rewrite.queryValue);
          forwardPathAndQuery = `${rewritten.pathname}${rewritten.search}`;
        } else {
          const actionRoute = /^\/api\/(expert|west)\/[^/]+\/?$/.exec(pathname);
          handler = handlers.get(pathname) ??
            (actionRoute ? handlers.get(`/api/${actionRoute[1]}/:action`) : undefined);
        }
        if (!handler) {
          res.writeHead(404, API_SECURITY_HEADERS);
          res.end(JSON.stringify({ error: { code: 'NOT_FOUND', message: 'API route not found.' } }));
          return;
        }
        const webReq = toWebRequest(req, opts.host, opts.port, forwardPathAndQuery);
        const webRes = await handler.fetch(webReq);
        await sendWebResponse(req, res, webRes);
        return;
      }

      if (pathname.endsWith('.map')) {
        res.writeHead(404, { ...GLOBAL_SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }

      if (
        pathname.startsWith('/_vercel/insights/') ||
        pathname.startsWith('/_vercel/speed-insights/')
      ) {
        res.writeHead(200, {
          ...GLOBAL_SECURITY_HEADERS,
          'Content-Type': 'application/javascript; charset=utf-8',
          'Cache-Control': 'no-store, max-age=0',
        });
        res.end('');
        return;
      }

      const relPath = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
      const candidatePath = path.resolve(DIST_DIR, relPath);
      const isInsideDist =
        candidatePath === DIST_DIR || candidatePath.startsWith(`${DIST_DIR}${path.sep}`);

      if (isInsideDist && fs.existsSync(candidatePath) && fs.statSync(candidatePath).isFile()) {
        const ext = path.extname(candidatePath).toLowerCase();
        const mime = MIME_TYPES[ext] ?? 'application/octet-stream';
        const headers = {
          ...GLOBAL_SECURITY_HEADERS,
          'Content-Type': mime,
          ...(pathname === '/sw.js' ? { 'Service-Worker-Allowed': '/' } : {}),
          ...(pathname.startsWith('/assets/')
            ? { 'Cache-Control': 'public, max-age=31536000, immutable' }
            : { 'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0', Pragma: 'no-cache' }),
        };
        res.writeHead(200, headers);
        res.end(fs.readFileSync(candidatePath));
        return;
      }

      if (pathname.startsWith('/assets/')) {
        res.writeHead(404, { ...GLOBAL_SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }

      res.writeHead(200, {
        ...GLOBAL_SECURITY_HEADERS,
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
        Pragma: 'no-cache',
      });
      res.end(indexHtmlBuffer);
    } catch (err) {
      res.writeHead(500, API_SECURITY_HEADERS);
      res.end(
        JSON.stringify({
          error: {
            code: 'INTERNAL_ERROR',
            message: err instanceof Error ? err.message : 'Internal server error',
          },
        }),
      );
    }
  });

  server.listen(opts.port, opts.host, () => {
    console.log(`[serve-e2e] Listening on http://${opts.host}:${opts.port}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('[serve-e2e] Fatal startup error:', err);
  process.exit(1);
});
