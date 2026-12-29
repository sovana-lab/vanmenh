import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { beforeAll, describe, expect, it } from 'vitest';

const REPO_ROOT = path.resolve(__dirname, '../..');
const WEB_DIR = path.join(REPO_ROOT, 'apps', 'web');
const DIST_DIR = path.join(WEB_DIR, 'dist');
const ASSETS_DIR = path.join(DIST_DIR, 'assets');

const FORBIDDEN_CHUNK_PATTERNS = [
  /vanmenh-kb-/i,
  /vanmenh-rect-bank/i,
  /ephemeris_1900_2100/i,
  /svneph02/i,
  /sovana_wasm/i,
  /\.wasm$/i,
  /sovana-engine/i,
  /vn_bi_temporal_geo/i,
  /vn_tz_regimes/i,
  /react-three/i,
];

const FORBIDDEN_IDENTIFIERS = [
  '@vanmenh/kb',
  'vanmenh-rect-bank',
  'ephemeris_1900_2100.bin',
  'svneph02_1900_2100.bin',
  'sovana_wasm_bg.wasm',
  'SovanaWestWasmEngine',
  'SovanaWasmEngine',
  '@sovana/kernel',
  '@sovana/solver',
  '@sovana/geo-time',
  'sovana-kernel',
  'sovana-solver',
  'sovana-geo-time',
  '@react-three/fiber',
  '@react-three/drei',
  'sacred-sanctuary-webgl',
  '"VM-CT-',
  'VM-CT-',
  '"VM-PT-',
  'VM-PT-',
  'PHA_TOAI_BY_BRANCH_MOD3',
  'sourceMappingURL',
];

function walkFiles(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

describe('Client Bundle Decoupling & Zero-Leak Security Verification', () => {
  beforeAll(() => {
    if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
      execFileSync(process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', ['--filter', '@vanmenh/web', 'build'], {
        cwd: REPO_ROOT,
        stdio: 'inherit',
        shell: process.platform === 'win32',
        env: { ...process.env, NODE_ENV: 'production' },
      });
    }
  });

  it('has zero proprietary @sovana/*, sovana-{geo-time,kernel,solver}, or @vanmenh/* dependencies or imports in apps/web', () => {
    const webPkg = JSON.parse(fs.readFileSync(path.join(WEB_DIR, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const allDeps = { ...(webPkg.dependencies ?? {}), ...(webPkg.devDependencies ?? {}) };
    for (const depName of Object.keys(allDeps)) {
      expect(depName.startsWith('@sovana/')).toBe(false);
      expect(['sovana-geo-time', 'sovana-kernel', 'sovana-solver'].includes(depName)).toBe(false);
      expect(depName.startsWith('@vanmenh/')).toBe(false);
    }

    const srcAndUnitFiles = [
      ...walkFiles(path.join(WEB_DIR, 'src')),
      ...walkFiles(path.join(WEB_DIR, 'tests')).filter((f) => !f.includes(`${path.sep}e2e${path.sep}`)),
    ];
    for (const file of srcAndUnitFiles) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content).not.toMatch(/@sovana\/|sovana-(?:geo-time|kernel|solver)|@vanmenh\/|engineBridge|locationSearch/);
    }
  });

  it('emits 0 .map files, index-*.js < 280 KB, and 0 proprietary chunks or identifiers in apps/web/dist', () => {
    const distFiles = walkFiles(DIST_DIR);
    const mapFiles = distFiles.filter((f) => f.endsWith('.map'));
    expect(mapFiles).toEqual([]);

    const wasmFiles = distFiles.filter((f) => f.endsWith('.wasm'));
    expect(wasmFiles).toEqual([]);

    const indexHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
    expect(indexHtml, 'three-vendor must remain strictly lazy (no modulepreload in index.html)').not.toMatch(
      /three-vendor|Astrolabe3DCanvas/i,
    );

    const assetEntries = fs.readdirSync(ASSETS_DIR);
    const indexChunks = assetEntries.filter((f) => /^index-.*\.js$/i.test(f));
    expect(indexChunks.length).toBeGreaterThanOrEqual(1);
    for (const idxFile of indexChunks) {
      const idxPath = path.join(ASSETS_DIR, idxFile);
      const size = fs.statSync(idxPath).size;
      expect(size).toBeLessThan(280_000);
      const idxContent = fs.readFileSync(idxPath, 'utf8');
      expect(idxContent, `${idxFile} must not eagerly bundle Three.js classes`).not.toMatch(
        /WebGLRenderer|TorusGeometry|CanvasTexture/,
      );
      expect(idxContent, `${idxFile} must not statically import three-vendor`).not.toMatch(
        /\bfrom\s*["']\.\/three-vendor-[^"']+["']/,
      );
    }

    for (const file of distFiles) {
      const relPath = path.relative(DIST_DIR, file).split(path.sep).join('/');
      for (const pat of FORBIDDEN_CHUNK_PATTERNS) {
        expect(pat.test(relPath), `Forbidden file in dist: ${relPath}`).toBe(false);
      }
      expect(path.basename(file).toLowerCase()).not.toBe('ephemeris_1900_2100.bin');
    }

    const textFiles = distFiles.filter((f) => /\.(js|mjs|json|html|css)$/i.test(f));
    for (const file of textFiles) {
      const content = fs.readFileSync(file, 'utf8');
      for (const ident of FORBIDDEN_IDENTIFIERS) {
        expect(content.includes(ident), `${path.relative(DIST_DIR, file)} leaked ${ident}`).toBe(false);
      }
    }
  });

  it('sw.js rejects pre-dot-segment /api traversal paths in navigate & cors modes while serving valid PWA routes offline', async () => {
    const publicSw = fs.readFileSync(path.join(WEB_DIR, 'public', 'sw.js'), 'utf8');
    const distSwPath = path.join(DIST_DIR, 'sw.js');
    if (fs.existsSync(distSwPath)) {
      expect(fs.readFileSync(distSwPath, 'utf8')).toBe(publicSw);
    }

    const listeners = new Map<string, (e: any) => void>();
    const cacheStore = new Map<string, Response>();
    cacheStore.set(
      '/index.html',
      new Response('<!doctype html><div id="root"></div>', {
        status: 200,
        headers: { 'content-type': 'text/html; charset=utf-8' },
      }),
    );
    cacheStore.set(
      '/assets/index-D3Zykiaq.js',
      new Response('console.log("ok")', {
        status: 200,
        headers: { 'content-type': 'application/javascript' },
      }),
    );

    const fakeCache = {
      match: async (reqOrPath: string | { url: string }) => {
        const key = typeof reqOrPath === 'string' ? reqOrPath : new URL(reqOrPath.url).pathname;
        const found = cacheStore.get(key);
        return found ? found.clone() : undefined;
      },
      put: async (reqOrPath: string | { url: string }, res: Response) => {
        const key = typeof reqOrPath === 'string' ? reqOrPath : new URL(reqOrPath.url).pathname;
        cacheStore.set(key, res.clone());
      },
    };

    const sandbox: Record<string, unknown> = {
      URL,
      Response,
      Headers,
      Set,
      Promise,
      fetch: async () => {
        throw new Error('OFFLINE');
      },
      caches: {
        open: async () => fakeCache,
        keys: async () => ['vanmenh-shell-v0.4.0'],
        delete: async () => true,
      },
    };
    sandbox.self = {
      location: { origin: 'https://example.com' },
      addEventListener: (name: string, fn: (e: any) => void) => listeners.set(name, fn),
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
    };
    vm.runInNewContext(publicSw, sandbox);

    const onFetch = listeners.get('fetch')!;
    const probe = async (rawUrl: string, mode: 'navigate' | 'cors') => {
      let promised: Promise<Response> | null = null;
      onFetch({
        request: { method: 'GET', url: rawUrl, mode },
        respondWith: (p: Promise<Response>) => {
          promised = p;
        },
      });
      if (!promised) return { intercepted: false, status: null as number | null };
      const res = await promised;
      return { intercepted: true, status: res.status };
    };

    const blockedVectors = [
      'https://example.com/api/%252e%252e/',
      'https://example.com/api/..%2f',
      'https://example.com/%61pi/..',
      'https://example.com/API/%2e%2e/',
      'https://example.com/%2e/api/%252e%252e/',
      'https://example.com/foo/%2e%2e/api/%252e%252e/',
      'https://example.com/api%3f/%252e%252e/assets/smuggle.js',
    ];
    for (const vec of blockedVectors) {
      expect((await probe(vec, 'navigate')).intercepted, `navigate ${vec}`).toBe(false);
      expect((await probe(vec, 'cors')).intercepted, `cors ${vec}`).toBe(false);
    }

    for (const validNav of [
      'https://example.com/',
      'https://example.com/?foo=bar',
      'https://example.com/agents',
    ]) {
      const res = await probe(validNav, 'navigate');
      expect(res.intercepted, `valid navigate ${validNav}`).toBe(true);
      expect(res.status, `valid navigate status ${validNav}`).toBe(200);
    }

    const validAsset = await probe('https://example.com/assets/index-D3Zykiaq.js', 'cors');
    expect(validAsset.intercepted).toBe(true);
    expect(validAsset.status).toBe(200);
  });

  it('vercel.json serves X-Robots-Tag index, follow on /, /vi/east*, /en/west* while keeping noindex, nofollow on /api/*', () => {
    const vercelConfig = JSON.parse(fs.readFileSync(path.join(REPO_ROOT, 'vercel.json'), 'utf8')) as {
      headers?: Array<{
        source: string;
        headers: Array<{ key: string; value: string }>;
      }>;
    };

    const rules = vercelConfig.headers ?? [];
    expect(rules.length).toBeGreaterThan(0);

    const resolveHeaders = (pathname: string): Record<string, string> => {
      const resolved: Record<string, string> = {};
      for (const rule of rules) {
        const pattern = new RegExp(`^${rule.source}$`);
        if (pattern.test(pathname)) {
          for (const h of rule.headers) {
            resolved[h.key.toLowerCase()] = h.value;
          }
        }
      }
      return resolved;
    };

    for (const indexablePath of [
      '/',
      '/vi/east',
      '/vi/east/tu-vi',
      '/en/west',
      '/en/west/natal',
      '/agents',
      '/sitemap.xml',
      '/skill.md',
      '/llms.txt',
    ]) {
      expect(resolveHeaders(indexablePath)['x-robots-tag'], `X-Robots-Tag for ${indexablePath}`).toBe(
        'index, follow',
      );
    }

    for (const noindexPath of [
      '/api/health',
      '/api/agent',
      '/api/mcp',
      '/api/west/natal',
    ]) {
      expect(resolveHeaders(noindexPath)['x-robots-tag'], `X-Robots-Tag for ${noindexPath}`).toBe(
        'noindex, nofollow',
      );
    }
  });
});
