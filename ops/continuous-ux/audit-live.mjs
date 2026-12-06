#!/usr/bin/env node
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const DEFAULT_URL = 'https://vanmenh-tuvi.vercel.app';
const SERVE_E2E_SCRIPT = path.join(REPO_ROOT, 'apps', 'web', 'scripts', 'serve-e2e.mjs');
const DIST_DIR = path.join(REPO_ROOT, 'apps', 'web', 'dist');
const DIST_ASSETS_DIR = path.join(DIST_DIR, 'assets');

const requireFromWeb = createRequire(path.join(REPO_ROOT, 'apps', 'web', 'package.json'));
const { chromium } = requireFromWeb('playwright');
const axeMod = requireFromWeb('@axe-core/playwright');
const AxeBuilder = axeMod.AxeBuilder ?? axeMod.default;

const FORBIDDEN_DEFAULT_JARGON = [
  'sha-256',
  'stratum',
  'axiom silo',
  'church-rosser',
  'millibits',
  'xuất ảnh retina',
  'retina 2x',
  'sảnh 3d',
  'vector gốc',
  'de440s',
  'wgs-84',
  'vincenty',
  'định bàn mù',
  'mỏ neo khách quan',
  'qđ 121-cp',
  'giao thoa bất biến',
  '#hash',
];
const FORBIDDEN_IMAGE_MODAL_JARGON = ['retina', 'vector gốc'];

const RAW_CALENDAR_ENUM_REGEX = /\b(VN_HISTORICAL|VN_UTC7|CN_UTC8)\b/g;
const FORBIDDEN_EMOJI_REGEX =
  /[\u{1F300}-\u{1FAFF}\u{26A1}\u{2728}\u{2705}\u{274C}\u{2B50}\u{2600}-\u{2605}\u{26A0}]/gu;
const FORBIDDEN_PAYWALL_REGEX =
  /mua gói|nâng cấp pro|trả phí để mở|mở khóa vip|gói trả phí|mở khóa tính năng|paywall|subscription/gi;

const REQUIRED_INITIAL_FONTS = ['Chiron Sung HK Variable', 'Be Vietnam Pro'];
const MIN_TARGET_PX = 43.5;
const MAX_INDEX_BUNDLE_BYTES = 280_000;

const FORBIDDEN_CHUNK_PATTERNS = [
  'vanmenh-kb-',
  'vanmenh-rect-bank',
  'ephemeris_1900_2100',
  'sovana-engine',
  'vn_bi_temporal_geo',
  'vn_tz_regimes',
  'react-three',
];

const FORBIDDEN_CHUNK_REGEXES = [/(?:^|[-_/])three(?:[-_.]|$)/i];

const FORBIDDEN_BUNDLE_STRINGS = [
  '@vanmenh/kb',
  'vanmenh-rect-bank',
  'ephemeris_1900_2100.bin',
  '@sovana/kernel',
  '@sovana/solver',
  '@sovana/geo-time',
  '@react-three/fiber',
  '@react-three/drei',
  'sacred-sanctuary-webgl',
  'VM-CT-',
  'VM-PT-',
  'sourceMappingURL',
  'PHA_TOAI_BY_BRANCH_MOD3',
];

const DEMO_BIRTH_INPUT = {
  name: 'Nguyễn Thanh Thế',
  gender: 'male',
  year: 2006,
  month: 8,
  day: 31,
  hour: 1,
  minute: 45,
  calendarMode: 'VN_HISTORICAL',
  leapMonthPolicy: 'keep',
  lateZiPolicy: 'next-day',
  birthLocation: 'Thái Bình',
  currentLocation: 'Hà Nội',
  activeSilo: 'nam-phai',
  targetYear: 2026,
  birthTimeMode: 'EXACT_TIME',
  twinPosition: 'SANG',
  hospitalVerifiedHour: true,
};

function printUsage() {
  console.log(`Usage: node ops/continuous-ux/audit-live.mjs [options]

Options:
  --url <url>         Target URL to audit (default: ${DEFAULT_URL})
  --serve             Start local apps/web/scripts/serve-e2e.mjs on 127.0.0.1 and poll /api/health
  --port <n>          Port for --serve mode (default: ephemeral free port)
  --skip-bundle       Skip apps/web/dist/assets bundle isolation & size inspection
  --test-rate-limit   Run HTTP 429 burst probe (always enabled in --serve mode)
  --json              Output structured JSON report to stdout
  --help, -h          Show this help text`);
}

function parseArgs(argv) {
  const opts = {
    url: null,
    serve: false,
    port: null,
    skipBundle: false,
    testRateLimit: false,
    json: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--') {
      continue;
    } else if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--serve') {
      opts.serve = true;
    } else if (arg === '--skip-bundle') {
      opts.skipBundle = true;
    } else if (arg === '--test-rate-limit') {
      opts.testRateLimit = true;
    } else if (arg === '--port' || arg.startsWith('--port=')) {
      const val = arg.includes('=') ? arg.slice('--port='.length) : argv[++i];
      const port = Number(val);
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error(`Invalid --port value: '${val}'`);
      }
      opts.port = port;
    } else if (arg === '--url' || arg.startsWith('--url=')) {
      const val = arg.includes('=') ? arg.slice('--url='.length) : argv[++i];
      if (!val) {
        throw new Error('--url requires an http/https URL value');
      }
      const parsed = new URL(val);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error(`Invalid URL protocol '${parsed.protocol}' (expected http: or https:)`);
      }
      opts.url = parsed.toString().replace(/\/$/, '');
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }

  return opts;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : null;
      server.close((err) => {
        if (err) reject(err);
        else if (!port) reject(new Error('Failed to allocate free TCP port'));
        else resolve(port);
      });
    });
  });
}

async function startLocalServeE2e(targetUrl) {
  if (!fs.existsSync(SERVE_E2E_SCRIPT)) {
    throw new Error(`Local server script not found at ${SERVE_E2E_SCRIPT}`);
  }
  const parsed = new URL(targetUrl);
  const port = parsed.port || '4176';
  const stderrChunks = [];
  const proc = spawn(process.execPath, [SERVE_E2E_SCRIPT, '--port', String(port)], {
    cwd: REPO_ROOT,
    stdio: ['ignore', 'ignore', 'pipe'],
    windowsHide: true,
    env: {
      ...process.env,
      PORT: String(port),
      HOST: '127.0.0.1',
    },
  });
  proc.stderr?.on('data', (chunk) => stderrChunks.push(chunk.toString()));

  let exited = false;
  let exitCode = null;
  proc.once('exit', (code) => {
    exited = true;
    exitCode = code;
  });

  const deadline = Date.now() + 25_000;
  while (Date.now() < deadline) {
    if (exited) {
      throw new Error(
        `serve-e2e.mjs exited early with code ${exitCode}: ${stderrChunks.join('').trim()}`,
      );
    }
    try {
      const res = await fetch(`${targetUrl}/api/health`);
      if (res.status === 200) {
        const body = await res.json();
        if (body && body.ok === true) {
          return proc;
        }
      }
    } catch {
      // Wait for server readiness
    }
    await new Promise((r) => setTimeout(r, 200));
  }

  stopServerProcess(proc);
  throw new Error(
    `Timed out waiting for serve-e2e.mjs health check at ${targetUrl}/api/health: ${stderrChunks.join('').trim()}`,
  );
}

function stopServerProcess(proc) {
  if (!proc || proc.killed || proc.exitCode !== null) return;
  try {
    if (process.platform === 'win32' && proc.pid) {
      execFileSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], {
        stdio: 'ignore',
        windowsHide: true,
      });
    } else {
      proc.kill('SIGTERM');
    }
  } catch {
    try {
      proc.kill();
    } catch {
      // Ignore cleanup errors
    }
  }
}

function isExecutableFile(filePath) {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function parseChromiumRevision(dirName) {
  const match = /-(\d+)$/.exec(dirName);
  return match ? Number(match[1]) : -1;
}

function resolveChromiumExecutable() {
  for (const envExe of [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    process.env.CHROME_EXECUTABLE,
  ]) {
    if (envExe && isExecutableFile(envExe)) return envExe;
  }
  try {
    const defaultExe = chromium.executablePath();
    if (defaultExe && isExecutableFile(defaultExe)) return defaultExe;
  } catch {
    // Fall back to Playwright cache & system Chromium probe below
  }

  const defaultCacheRoot =
    process.platform === 'win32'
      ? path.join(process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'), 'ms-playwright')
      : path.join(os.homedir(), '.cache', 'ms-playwright');

  const cacheRoots = Array.from(
    new Set(
      [process.env.PLAYWRIGHT_BROWSERS_PATH, defaultCacheRoot].filter(
        (p) => typeof p === 'string' && p.length > 0,
      ),
    ),
  );

  for (const cacheRoot of cacheRoots) {
    if (!fs.existsSync(cacheRoot)) continue;
    const entries = fs
      .readdirSync(cacheRoot)
      .sort((a, b) => parseChromiumRevision(b) - parseChromiumRevision(a) || b.localeCompare(a));
    for (const dir of entries) {
      if (dir.startsWith('chromium-')) {
        for (const candidate of [
          path.join(cacheRoot, dir, 'chrome-win64', 'chrome.exe'),
          path.join(cacheRoot, dir, 'chrome-linux64', 'chrome'),
          path.join(cacheRoot, dir, 'chrome-linux', 'chrome'),
        ]) {
          if (isExecutableFile(candidate)) return candidate;
        }
      }
      if (dir.startsWith('chromium_headless_shell-')) {
        for (const candidate of [
          path.join(cacheRoot, dir, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
          path.join(cacheRoot, dir, 'chrome-headless-shell-linux64', 'chrome-headless-shell'),
          path.join(cacheRoot, dir, 'chrome-headless-shell-linux', 'chrome-headless-shell'),
        ]) {
          if (isExecutableFile(candidate)) return candidate;
        }
      }
    }
  }

  for (const sysExe of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (isExecutableFile(sysExe)) return sysExe;
  }

  return undefined;
}

function walkFilesRecursive(dirPath) {
  const results = [];
  if (!fs.existsSync(dirPath)) return results;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFilesRecursive(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

function auditBuiltAssets(failures) {
  if (!fs.existsSync(DIST_ASSETS_DIR)) {
    return {
      skipped: true,
      reason: `${DIST_ASSETS_DIR} does not exist`,
    };
  }

  const allDistFiles = walkFilesRecursive(DIST_DIR);
  const mapFiles = allDistFiles
    .filter((f) => f.endsWith('.map'))
    .map((f) => path.relative(REPO_ROOT, f));
  if (mapFiles.length > 0) {
    failures.push(`[bundle] Found forbidden .map source map files: ${mapFiles.join(', ')}`);
  }

  const ephemerisFiles = allDistFiles
    .filter((f) => path.basename(f).toLowerCase().includes('ephemeris_1900_2100'))
    .map((f) => path.relative(REPO_ROOT, f));
  if (ephemerisFiles.length > 0) {
    failures.push(`[bundle] Found forbidden ephemeris file in dist: ${ephemerisFiles.join(', ')}`);
  }

  const indexChunks = [];
  const forbiddenChunks = [];
  const leakedTokens = [];

  for (const filePath of allDistFiles) {
    const base = path.basename(filePath);
    const relPath = path.relative(DIST_DIR, filePath).split(path.sep).join('/');
    const stat = fs.statSync(filePath);

    if (/^assets\/index-.*\.js$/i.test(relPath)) {
      indexChunks.push({ file: base, bytes: stat.size });
      if (stat.size >= MAX_INDEX_BUNDLE_BYTES) {
        failures.push(
          `[bundle] ${base} size ${stat.size} bytes exceeds ${MAX_INDEX_BUNDLE_BYTES} bytes (280 KB) limit`,
        );
      }
    }

    for (const pattern of FORBIDDEN_CHUNK_PATTERNS) {
      if (relPath.toLowerCase().includes(pattern.toLowerCase())) {
        forbiddenChunks.push(relPath);
      }
    }
    for (const re of FORBIDDEN_CHUNK_REGEXES) {
      if (re.test(relPath)) {
        forbiddenChunks.push(relPath);
      }
    }

    if (/\.(js|mjs|json|html|css)$/i.test(base)) {
      const content = fs.readFileSync(filePath, 'utf8');
      for (const token of FORBIDDEN_BUNDLE_STRINGS) {
        if (content.includes(token)) {
          leakedTokens.push({ file: relPath, token });
        }
      }
    }
  }

  const uniqueForbidden = Array.from(new Set(forbiddenChunks));
  if (indexChunks.length === 0) {
    failures.push('[bundle] Missing index-*.js entry chunk in apps/web/dist/assets');
  }
  if (uniqueForbidden.length > 0) {
    failures.push(`[bundle] Forbidden/retired file(s) found in dist: ${uniqueForbidden.join(', ')}`);
  }
  if (leakedTokens.length > 0) {
    failures.push(`[bundle] Leaked proprietary/retired symbol(s) in dist: ${JSON.stringify(leakedTokens)}`);
  }

  return {
    skipped: false,
    totalDistFiles: allDistFiles.length,
    mapFileCount: mapFiles.length,
    indexChunks,
    forbiddenChunks: uniqueForbidden,
    leakedTokens,
  };
}

function checkApiSecurityHeaders(res, label, failures) {
  const cacheControl = (res.headers.get('cache-control') ?? '').toLowerCase();
  const nosniff = (res.headers.get('x-content-type-options') ?? '').toLowerCase();
  const frameOptions = (res.headers.get('x-frame-options') ?? '').toUpperCase();
  const referrer = (res.headers.get('referrer-policy') ?? '').toLowerCase();

  if (!cacheControl.includes('no-store')) {
    failures.push(`[api] ${label}: missing 'no-store' in Cache-Control (got '${cacheControl}')`);
  }
  if (nosniff !== 'nosniff') {
    failures.push(`[api] ${label}: X-Content-Type-Options must be 'nosniff' (got '${nosniff}')`);
  }
  if (frameOptions !== 'DENY') {
    failures.push(`[api] ${label}: X-Frame-Options must be 'DENY' (got '${frameOptions}')`);
  }
  if (referrer !== 'no-referrer') {
    failures.push(`[api] ${label}: Referrer-Policy must be 'no-referrer' (got '${referrer}')`);
  }
  return { cacheControl, nosniff, frameOptions, referrer };
}

async function auditApiAndHeaders(targetOrigin, failures) {
  const summary = {
    rootHeaders: null,
    positive: {},
    negative: {},
  };

  // Root GET / security headers
  try {
    const rootRes = await fetch(`${targetOrigin}/`);
    const nosniff = (rootRes.headers.get('x-content-type-options') ?? '').toLowerCase();
    const frameOptions = (rootRes.headers.get('x-frame-options') ?? '').toUpperCase();
    const referrer = (rootRes.headers.get('referrer-policy') ?? '').toLowerCase();
    const csp = rootRes.headers.get('content-security-policy') ?? '';
    const hsts = rootRes.headers.get('strict-transport-security') ?? '';
    const permissions = rootRes.headers.get('permissions-policy') ?? '';

    if (rootRes.status !== 200) {
      failures.push(`[headers] GET / returned ${rootRes.status} (expected 200)`);
    }
    if (nosniff !== 'nosniff') {
      failures.push(`[headers] GET / X-Content-Type-Options must be 'nosniff' (got '${nosniff}')`);
    }
    if (frameOptions !== 'DENY') {
      failures.push(`[headers] GET / X-Frame-Options must be 'DENY' (got '${frameOptions}')`);
    }
    if (referrer !== 'no-referrer') {
      failures.push(`[headers] GET / Referrer-Policy must be 'no-referrer' (got '${referrer}')`);
    }
    if (!csp.trim()) {
      failures.push('[headers] GET / missing Content-Security-Policy header');
    }
    if (targetOrigin.startsWith('https://')) {
      if (!hsts.toLowerCase().includes('max-age=')) {
        failures.push(`[headers] GET / missing Strict-Transport-Security max-age on HTTPS (got '${hsts}')`);
      }
      if (!permissions.trim()) {
        failures.push('[headers] GET / missing Permissions-Policy header on HTTPS');
      }
    }
    summary.rootHeaders = {
      status: rootRes.status,
      nosniff,
      frameOptions,
      referrer,
      hasCsp: Boolean(csp.trim()),
      hasHsts: Boolean(hsts.trim()),
      hasPermissionsPolicy: Boolean(permissions.trim()),
    };
  } catch (err) {
    failures.push(`[headers] GET / failed: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 1. GET /api/health
  try {
    const res = await fetch(`${targetOrigin}/api/health`);
    const headers = checkApiSecurityHeaders(res, 'GET /api/health', failures);
    const data = await res.json().catch(() => null);
    if (res.status !== 200 || !data || data.ok !== true) {
      failures.push(`[api] GET /api/health expected 200 { ok: true }, got ${res.status}`);
    }
    summary.positive.health = { status: res.status, ok: data?.ok === true, headers };
  } catch (err) {
    failures.push(`[api] GET /api/health error: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 2. GET /api/thien-thoi
  try {
    const res = await fetch(`${targetOrigin}/api/thien-thoi`);
    checkApiSecurityHeaders(res, 'GET /api/thien-thoi', failures);
    const data = await res.json().catch(() => null);
    const solarTermVal =
      typeof data?.solarTerm === 'string'
        ? data.solarTerm
        : typeof data?.solarTerm?.termNameVi === 'string'
          ? data.solarTerm.termNameVi
          : '';
    const hasFields = Boolean(
      data &&
        typeof data.canChiYear === 'string' &&
        typeof data.canChiMonth === 'string' &&
        typeof data.canChiDay === 'string' &&
        typeof data.shichenLabel === 'string' &&
        solarTermVal.trim().length > 0,
    );
    if (res.status !== 200 || !hasFields) {
      failures.push(`[api] GET /api/thien-thoi invalid response (${res.status})`);
    }
    summary.positive.thienThoi = { status: res.status, hasFields };
  } catch (err) {
    failures.push(`[api] GET /api/thien-thoi error: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 3. GET /api/locations
  try {
    const res = await fetch(`${targetOrigin}/api/locations?q=Th%C3%A1i+B%C3%ACnh&limit=5`);
    checkApiSecurityHeaders(res, 'GET /api/locations', failures);
    const raw = await res.text();
    if (raw.includes('searchTokens')) {
      failures.push('[api] GET /api/locations leaked searchTokens');
    }
    const data = JSON.parse(raw);
    const items = Array.isArray(data?.items) ? data.items : [];
    const hasThaiBinh = items.some((it) => JSON.stringify(it).toLowerCase().includes('thái bình'));
    if (res.status !== 200 || items.length < 1 || items.length > 5 || !hasThaiBinh) {
      failures.push(`[api] GET /api/locations?q=Thái+Bình&limit=5 invalid (${res.status})`);
    }
    summary.positive.locations = { status: res.status, count: items.length, hasThaiBinh };
  } catch (err) {
    failures.push(`[api] GET /api/locations error: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 4. POST /api/calendar/convert
  try {
    const res = await fetch(`${targetOrigin}/api/calendar/convert`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'solar-to-lunar',
        year: 2006,
        month: 8,
        day: 31,
        calendarMode: 'VN_HISTORICAL',
      }),
    });
    checkApiSecurityHeaders(res, 'POST /api/calendar/convert', failures);
    const data = await res.json().catch(() => null);
    const lunarOk = Boolean(
      data?.lunar && data.lunar.lunarMonth === 7 && data.lunar.lunarDay === 8 && data.lunar.isLeapMonth === true,
    );
    if (res.status !== 200 || !lunarOk) {
      failures.push(`[api] POST /api/calendar/convert failed (${res.status})`);
    }
    summary.positive.calendarConvert = { status: res.status, lunarOk };
  } catch (err) {
    failures.push(`[api] POST /api/calendar/convert error: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 5. POST /api/chart/bundle
  try {
    const res = await fetch(`${targetOrigin}/api/chart/bundle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(DEMO_BIRTH_INPUT),
    });
    checkApiSecurityHeaders(res, 'POST /api/chart/bundle', failures);
    const rawText = await res.text();
    const data = JSON.parse(rawText);
    const palaces = data?.activeSheet?.palacesByBranch;
    const validBundle = Boolean(
      res.status === 200 &&
        Array.isArray(palaces) &&
        palaces.length === 12 &&
        data?.bazi &&
        data?.liuyao &&
        data?.expertReport?.mode === 'FULL' &&
        data?.expertReport?.chapters?.length === 6,
    );
    if (!validBundle) {
      failures.push(`[api] POST /api/chart/bundle demo payload invalid (${res.status})`);
    }
    const leakMarkers = ['PHA_TOAI_BY_BRANCH_MOD3', 'rawRules', 'compiledBank', 'questionsBank', 'VM-CT-', 'VM-PT-'];
    const leaked = leakMarkers.filter((m) => rawText.includes(m));
    if (leaked.length > 0) {
      failures.push(`[api] POST /api/chart/bundle leaked markers: ${leaked.join(', ')}`);
    }
    summary.positive.chartBundle = { status: res.status, validBundle, leaked };
  } catch (err) {
    failures.push(`[api] POST /api/chart/bundle error: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 6. POST /api/expert/ask
  try {
    const res = await fetch(`${targetOrigin}/api/expert/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        birthInput: DEMO_BIRTH_INPUT,
        topicId: 'cong-danh',
        questionText: 'Năm 2027 công danh có thuận lợi không?',
      }),
    });
    checkApiSecurityHeaders(res, 'POST /api/expert/ask', failures);
    const rawText = await res.text();
    if (rawText.includes('VM-CT-') || rawText.includes('VM-PT-')) {
      failures.push('[api] POST /api/expert/ask leaked raw KB ID');
    }
    const data = JSON.parse(rawText);
    const ok = Boolean(res.status === 200 && data?.ok === true && /^VM-/.test(data?.answer?.code ?? ''));
    if (!ok) {
      failures.push(`[api] POST /api/expert/ask invalid (${res.status})`);
    }
    summary.positive.expertAsk = { status: res.status, ok, code: data?.answer?.code ?? null };
  } catch (err) {
    failures.push(`[api] POST /api/expert/ask error: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 7. POST /api/hop-ban
  try {
    const res = await fetch(`${targetOrigin}/api/hop-ban`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        personA: DEMO_BIRTH_INPUT,
        personB: { ...DEMO_BIRTH_INPUT, gender: 'female', year: 2007, month: 4, day: 16 },
        activeSilo: 'nam-phai',
        targetYear: 2026,
      }),
    });
    checkApiSecurityHeaders(res, 'POST /api/hop-ban', failures);
    const data = await res.json().catch(() => null);
    const ok = Boolean(
      res.status === 200 &&
        data?.honNhan?.pillars?.length === 5 &&
        data?.hopTac?.pillars?.length === 5 &&
        data?.crossPhiHoaFlights?.length === 8,
    );
    if (!ok) failures.push(`[api] POST /api/hop-ban invalid (${res.status})`);
    summary.positive.hopBan = { status: res.status, ok };
  } catch (err) {
    failures.push(`[api] POST /api/hop-ban error: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 8. POST /api/rectification/init + 9. POST /api/rectification/step
  let firstQuestionId = null;
  let firstOptionId = null;
  try {
    const res = await fetch(`${targetOrigin}/api/rectification/init`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        birthInput: { ...DEMO_BIRTH_INPUT, birthTimeMode: 'UNKNOWN', hospitalVerifiedHour: false },
      }),
    });
    checkApiSecurityHeaders(res, 'POST /api/rectification/init', failures);
    const rawText = await res.text();
    const data = JSON.parse(rawText);
    const qCandidate = data?.nextQuestion ?? (Array.isArray(data?.questions) ? data.questions[0] : null);
    firstQuestionId = qCandidate?.id ?? null;
    firstOptionId = Array.isArray(qCandidate?.options) ? qCandidate.options[0]?.id ?? null : null;
    if (res.status !== 200 || !firstQuestionId || !firstOptionId) {
      failures.push(`[api] POST /api/rectification/init invalid (${res.status})`);
    }
    if (rawText.includes('compiledBank') || rawText.includes('questionsBank') || rawText.includes('likelihoodMatrixMicro')) {
      failures.push('[api] POST /api/rectification/init leaked bank internals');
    }
    summary.positive.rectificationInit = { status: res.status, hasQuestion: Boolean(firstQuestionId) };
  } catch (err) {
    failures.push(`[api] POST /api/rectification/init error: ${err instanceof Error ? err.message : String(err)}`);
  }

  try {
    const res = await fetch(`${targetOrigin}/api/rectification/step`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        birthInput: { ...DEMO_BIRTH_INPUT, birthTimeMode: 'UNKNOWN', hospitalVerifiedHour: false },
        answers: firstQuestionId && firstOptionId ? [{ questionId: firstQuestionId, optionId: firstOptionId }] : [],
      }),
    });
    checkApiSecurityHeaders(res, 'POST /api/rectification/step', failures);
    const data = await res.json().catch(() => null);
    const stepOk = Boolean(res.status === 200 && Array.isArray(data?.posteriorDistribution));
    if (!stepOk) failures.push(`[api] POST /api/rectification/step invalid (${res.status})`);
    summary.positive.rectificationStep = { status: res.status, stepOk };
  } catch (err) {
    failures.push(`[api] POST /api/rectification/step error: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 10. GET / POST / OPTIONS /api/agent + /skill.md + /llms.txt
  try {
    const optRes = await fetch(`${targetOrigin}/api/agent`, { method: 'OPTIONS' });
    const manRes = await fetch(`${targetOrigin}/api/agent`);
    const postRes = await fetch(`${targetOrigin}/api/agent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'chart', name: 'AuditBot', createdAt: '2026-02-01T08:30:00Z' }),
    });
    const postRaw = await postRes.text();
    const postJson = JSON.parse(postRaw);
    const skillRes = await fetch(`${targetOrigin}/skill.md`);
    const llmsRes = await fetch(`${targetOrigin}/llms.txt`);
    const agentOk = Boolean(
      optRes.status === 204 &&
        manRes.status === 200 &&
        postRes.status === 200 &&
        Buffer.byteLength(postRaw, 'utf8') < 12_000 &&
        /^[a-f0-9]{64}$/.test(postJson?.verification?.chartSha256 ?? '') &&
        skillRes.status === 200 &&
        llmsRes.status === 200,
    );
    if (!agentOk) {
      failures.push(`[api] /api/agent or /skill.md or /llms.txt failed (${optRes.status}/${manRes.status}/${postRes.status}/${skillRes.status}/${llmsRes.status})`);
    }
    summary.positive.agentOracle = { status: postRes.status, ok: agentOk };
  } catch (err) {
    failures.push(`[api] /api/agent error: ${err instanceof Error ? err.message : String(err)}`);
  }

  // Negative checks: 400, 405, 413
  const negProbes = [
    {
      key: 'badYear1850',
      url: `${targetOrigin}/api/chart/bundle`,
      init: {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...DEMO_BIRTH_INPUT, year: 1850 }),
      },
      expectedStatus: 400,
    },
    {
      key: 'badAsk1Char',
      url: `${targetOrigin}/api/expert/ask`,
      init: {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ birthInput: DEMO_BIRTH_INPUT, questionText: 'a' }),
      },
      expectedStatus: 400,
    },
    {
      key: 'badLimit100',
      url: `${targetOrigin}/api/locations?q=Ha+Noi&limit=100`,
      init: { method: 'GET' },
      expectedStatus: 400,
    },
    {
      key: 'malformedJson',
      url: `${targetOrigin}/api/chart/bundle`,
      init: {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{"year": 2006, bad',
      },
      expectedStatus: 400,
    },
    {
      key: 'getChartBundle405',
      url: `${targetOrigin}/api/chart/bundle`,
      init: { method: 'GET' },
      expectedStatus: 405,
    },
    {
      key: 'getExpertAsk405',
      url: `${targetOrigin}/api/expert/ask`,
      init: { method: 'GET' },
      expectedStatus: 405,
    },
    {
      key: 'deleteAgent405',
      url: `${targetOrigin}/api/agent`,
      init: { method: 'DELETE' },
      expectedStatus: 405,
    },
    {
      key: 'oversizedPayload413',
      url: `${targetOrigin}/api/chart/bundle`,
      init: {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...DEMO_BIRTH_INPUT, name: 'A'.repeat(110 * 1024) }),
      },
      expectedStatus: 413,
    },
  ];

  for (const probe of negProbes) {
    try {
      const res = await fetch(probe.url, probe.init);
      summary.negative[probe.key] = { expected: probe.expectedStatus, actual: res.status };
      if (res.status !== probe.expectedStatus) {
        failures.push(
          `[api-negative] ${probe.key} expected HTTP ${probe.expectedStatus}, got ${res.status}`,
        );
      }
    } catch (err) {
      summary.negative[probe.key] = { expected: probe.expectedStatus, actual: 'ERR' };
      failures.push(
        `[api-negative] ${probe.key} failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  return summary;
}

async function auditRateLimit(targetOrigin, isServeMode, failures) {
  let got429Res = null;
  let retryAfter = null;
  let attempts = 0;
  const headers = isServeMode ? { 'x-vercel-forwarded-for': '198.51.100.43' } : {};

  for (let batch = 0; batch < 4 && !got429Res; batch += 1) {
    const reqs = Array.from({ length: 35 }, () => {
      attempts += 1;
      return fetch(`${targetOrigin}/api/locations?q=Ha&limit=1`, { headers });
    });
    const responses = await Promise.all(reqs);
    for (const res of responses) {
      if (res.status === 429) {
        got429Res = res;
        retryAfter = res.headers.get('retry-after');
        break;
      }
    }
  }

  if (!got429Res) {
    failures.push(`[api-rate-limit] Burst of ${attempts} requests did not trigger HTTP 429`);
  } else {
    checkApiSecurityHeaders(got429Res, '429 /api/locations', failures);
    if (!retryAfter) {
      failures.push('[api-rate-limit] HTTP 429 response missing Retry-After header');
    }
  }

  return { triggered: Boolean(got429Res), attempts, retryAfter };
}

async function waitForSettledUI(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });

  await page.waitForFunction(
    () => {
      const isAncestorHidden = (el) => {
        for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
          const style = window.getComputedStyle(cur);
          if (style.display === 'none' || style.visibility === 'hidden') return true;
        }
        return false;
      };
      const nodes = document.querySelectorAll(
        'main#top > div, .vm-expert-card, .vm-parchment-sheet, .vm-seal-stamp, .vm-modal-sheet, [role="dialog"], [role="tabpanel"], .vm-palace-drawer, .vm-xray-drawer',
      );
      for (const el of nodes) {
        if (el.closest('[data-testid="print-full-dossier"], .vm-print-dossier')) continue;
        if (isAncestorHidden(el)) continue;
        if (Number(window.getComputedStyle(el).opacity) < 0.99) {
          return false;
        }
      }
      return true;
    },
    null,
    { timeout: 5000 },
  );

  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      }),
  );
  await page.waitForTimeout(250);
}

async function collectFontReport(page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    const all = Array.from(document.fonts);
    const loaded = Array.from(
      new Set(all.filter((f) => f.status === 'loaded').map((f) => f.family.replace(/^['"]|['"]$/g, ''))),
    ).sort();
    const declared = Array.from(
      new Set(all.map((f) => f.family.replace(/^['"]|['"]$/g, ''))),
    ).sort();
    return { loaded, declared };
  });
}

async function inspectLayoutAndTargets(page) {
  return page.evaluate((minTargetPx) => {
    const scrollWidth = document.documentElement.scrollWidth;
    const innerWidth = window.innerWidth;
    const overflowPx = Math.max(0, scrollWidth - innerWidth);

    const undersizedControls = [];
    const isAncestorHidden = (el) => {
      for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
        const style = window.getComputedStyle(cur);
        if (style.display === 'none' || style.visibility === 'hidden') return true;
      }
      return false;
    };
    const controls = document.querySelectorAll(
      'button, input, select, textarea, summary, [role="tab"], [role="button"], a[href], svg a, svg button, svg [role="button"]',
    );

    for (const el of controls) {
      if (isAncestorHidden(el)) continue;

      if (el.tagName === 'INPUT' && el.getAttribute('type') === 'checkbox') {
        const parentLabel = el.closest('label');
        if (parentLabel) {
          const lRect = parentLabel.getBoundingClientRect();
          if (lRect.width >= minTargetPx && lRect.height >= minTargetPx) continue;
        }
      }

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.width < minTargetPx || rect.height < minTargetPx) {
        undersizedControls.push({
          tag: el.tagName,
          role: el.getAttribute('role') ?? null,
          text: (el.textContent || el.getAttribute('aria-label') || el.id || '').trim().slice(0, 50),
          width: Math.round(rect.width * 10) / 10,
          height: Math.round(rect.height * 10) / 10,
        });
      }
    }

    return {
      overflowPx,
      scrollWidth,
      innerWidth,
      undersizedControls,
    };
  }, MIN_TARGET_PX);
}

async function inspectDefaultCopy(page) {
  const rawText = await page.evaluate(() => {
    const parts = [];
    if (document.title) {
      parts.push(document.title);
    }

    const isXrayNode = (el) =>
      Boolean(el.closest('.vm-xray-drawer, [aria-labelledby="xray-drawer-title"], [data-xray-drawer]'));

    const isHiddenPrintDossier = (el) => {
      if (!el) return true;
      for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
        const cs = window.getComputedStyle(cur);
        if (cs.display === 'none' || cs.visibility === 'hidden') return true;
        if (
          cur !== el &&
          cs.position !== 'fixed' &&
          (cs.overflow === 'hidden' ||
            cs.overflow === 'clip' ||
            cs.overflowX === 'hidden' ||
            cs.overflowY === 'hidden')
        ) {
          const curRect = cur.getBoundingClientRect();
          if (curRect.height <= 0 || curRect.width <= 0) return true;
        }
      }
      const rect = el.getBoundingClientRect();
      return rect.height <= 0 || rect.width <= 0;
    };
    const isHiddenPrintDescendant = (el) => {
      const printAncestor = el.closest('[data-testid="print-full-dossier"], .vm-print-dossier');
      return Boolean(printAncestor && isHiddenPrintDossier(printAncestor));
    };
    const collectVisibleAttrs = (rootEl) => {
      if (!rootEl || !(rootEl instanceof Element)) return;
      const maybePushAttrs = (el) => {
        if (isXrayNode(el) || isHiddenPrintDossier(el) || isHiddenPrintDescendant(el)) return;
        for (const attr of ['aria-label', 'title', 'placeholder']) {
          const val = el.getAttribute(attr);
          if (val) parts.push(val);
        }
      };
      maybePushAttrs(rootEl);
      for (const el of rootEl.querySelectorAll('[aria-label], [title], [placeholder]')) {
        maybePushAttrs(el);
      }
    };

    const roots = [];
    for (const rootSel of [
      'header.vm-clean-header, header.vm-header',
      'main#top',
      '[role="dialog"]:not([aria-labelledby="xray-drawer-title"])',
    ]) {
      for (const node of document.querySelectorAll(rootSel)) {
        if (isXrayNode(node)) {
          continue;
        }
        if (
          node.closest('[data-testid="print-full-dossier"], .vm-print-dossier') &&
          isHiddenPrintDossier(node)
        ) {
          continue;
        }
        if (!roots.some((existing) => existing === node || existing.contains(node))) {
          roots.push(node);
        }
      }
    }

    for (const root of roots) {
      const hiddenPrintFlags = Array.from(
        root.querySelectorAll('[data-testid="print-full-dossier"], .vm-print-dossier'),
      ).map(isHiddenPrintDossier);
      const clone = root.cloneNode(true);
      clone
        .querySelectorAll('[data-testid="print-full-dossier"], .vm-print-dossier')
        .forEach((node, idx) => {
          if (hiddenPrintFlags[idx]) node.remove();
        });
      clone
        .querySelectorAll(
          '.vm-xray-drawer, [aria-labelledby="xray-drawer-title"], [role="dialog"][aria-labelledby="xray-drawer-title"], [data-xray-drawer], script, style',
        )
        .forEach((node) => node.remove());

      parts.push(clone.textContent ?? '');
      collectVisibleAttrs(root);
    }

    const extraVisiblePrintRoots = [];
    for (const printEl of document.querySelectorAll(
      '[data-testid="print-full-dossier"], .vm-print-dossier',
    )) {
      if (isXrayNode(printEl) || isHiddenPrintDossier(printEl)) {
        continue;
      }
      if (
        roots.some((existing) => existing === printEl || existing.contains(printEl)) ||
        extraVisiblePrintRoots.some((existing) => existing === printEl || existing.contains(printEl))
      ) {
        continue;
      }
      extraVisiblePrintRoots.push(printEl);
      parts.push(printEl instanceof HTMLElement ? printEl.innerText : (printEl.textContent ?? ''));
      collectVisibleAttrs(printEl);
    }
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  });

  const lower = rawText.toLowerCase();
  const jargonHits = [
    ...FORBIDDEN_DEFAULT_JARGON.filter((term) => lower.includes(term)),
    ...FORBIDDEN_IMAGE_MODAL_JARGON.filter((term) => lower.includes(term)),
  ];
  const rawEnumMatches = Array.from(new Set(rawText.match(RAW_CALENDAR_ENUM_REGEX) ?? []));
  for (const enumToken of rawEnumMatches) {
    jargonHits.push(enumToken);
  }

  const emojiHits = Array.from(new Set(rawText.match(FORBIDDEN_EMOJI_REGEX) ?? []));
  const paywallHits = Array.from(
    new Set((rawText.match(FORBIDDEN_PAYWALL_REGEX) ?? []).map((m) => m.toLowerCase())),
  );

  return {
    jargonHits: Array.from(new Set(jargonHits)),
    emojiHits,
    paywallHits,
  };
}

async function runAxeAudit(page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  return results.violations
    .filter((v) => v.impact === 'critical' || v.impact === 'serious')
    .map((v) => ({
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.slice(0, 3).map((n) => n.html),
    }));
}

function parseCssRgb(str) {
  const m = /rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i.exec(str || '');
  if (!m) return null;
  return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] ? Number(m[4]) : 1 };
}

function perceivedLuminance(c) {
  return c ? 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b : null;
}

async function readThemeSnapshot(page, surfaceSelector = 'body') {
  return page.evaluate((sel) => {
    const html = document.documentElement;
    const body = document.body;
    const isVisibleNonPrint = (el) => {
      if (!el || el.closest('[data-testid="print-full-dossier"], .vm-print-dossier')) return false;
      const rect = el.getBoundingClientRect();
      if (rect.height <= 0 || rect.width <= 0) return false;
      for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
        const cs = window.getComputedStyle(cur);
        if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      }
      return true;
    };
    const headerEl = document.querySelector('header.vm-clean-header, header.vm-header');
    const shellEl = document.querySelector('.vm-app-shell');
    const queriedSurface =
      sel === 'body' ? body : Array.from(document.querySelectorAll(sel)).find(isVisibleNonPrint) ?? null;
    const surface = queriedSurface ?? shellEl ?? body;
    const htmlCs = window.getComputedStyle(html);
    const bodyCs = window.getComputedStyle(body);
    const headerCs = headerEl ? window.getComputedStyle(headerEl) : null;
    const shellCs = shellEl ? window.getComputedStyle(shellEl) : null;
    const surfaceCs = window.getComputedStyle(surface);
    return {
      surfaceFound: Boolean(queriedSurface),
      dataTheme: html.getAttribute('data-theme'),
      dataScrollTheme: html.getAttribute('data-scroll-theme'),
      storageTheme: (() => {
        try {
          return window.localStorage.getItem('vanmenh.theme.v2');
        } catch {
          return null;
        }
      })(),
      htmlBg: htmlCs.backgroundColor,
      headerBg: headerCs?.backgroundColor ?? null,
      shellBg: shellCs?.backgroundColor ?? null,
      bodyBg: bodyCs.backgroundColor,
      bodyBgImage: bodyCs.backgroundImage,
      bodyColor: bodyCs.color,
      surfaceBg: surfaceCs.backgroundColor,
      surfaceColor: surfaceCs.color,
    };
  }, surfaceSelector);
}

async function switchGlobalTheme(page, targetTheme) {
  const current = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  if (current === targetTheme) {
    return { switched: true, already: true, afterDataTheme: current };
  }

  const clicked = await page.evaluate((wanted) => {
    const candidates = [
      ...document.querySelectorAll(
        'button[data-testid="global-theme-toggle"], [data-testid="global-theme-toggle"] button, [data-testid="theme-toggle"] button, button[data-testid="theme-toggle"]',
      ),
      ...document.querySelectorAll('header.vm-clean-header button, header.vm-header button'),
      ...document.querySelectorAll('button'),
    ];
    const targetRegex =
      wanted === 'hoang-giay'
        ? /hoàng giấy|nền sáng|chế độ sáng|giấy sáng/i
        : /sơn mài|nền đêm|chế độ tối|giao diện tối/i;
    const seen = new Set();
    for (const btn of candidates) {
      if (!(btn instanceof HTMLElement) || seen.has(btn)) continue;
      seen.add(btn);
      if (btn.tagName !== 'BUTTON' && btn.getAttribute('role') !== 'button') continue;
      if (btn instanceof HTMLButtonElement && btn.disabled) continue;
      const cs = window.getComputedStyle(btn);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      const text = `${btn.getAttribute('aria-label') ?? ''} ${btn.getAttribute('title') ?? ''} ${btn.textContent ?? ''}`.trim();
      if (btn.matches('button[data-testid="global-theme-toggle"]') || targetRegex.test(text)) {
        btn.click();
        return text || 'global-theme-toggle';
      }
    }
    return null;
  }, targetTheme);

  if (!clicked) {
    return { switched: false, reason: `No global theme toggle button found for ${targetTheme}` };
  }

  await waitForSettledUI(page);
  const after = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  return {
    switched: after === targetTheme,
    clickedLabel: clicked,
    afterDataTheme: after,
  };
}

async function verifyThemeSwitchAndColors(page, label, surfaceSelector, targetTheme, failures) {
  const before = await readThemeSnapshot(page, surfaceSelector);
  const res = await switchGlobalTheme(page, targetTheme);
  if (!res.switched) {
    failures.push(`[${label}] Global theme toggle to '${targetTheme}' failed (${JSON.stringify(res)})`);
    return { before, after: before, switched: false };
  }
  const after = await readThemeSnapshot(page, surfaceSelector);
  if (after.dataTheme !== targetTheme) {
    failures.push(`[${label}] <html data-theme> expected '${targetTheme}', found '${after.dataTheme}'`);
  }
  if (after.storageTheme !== targetTheme) {
    failures.push(`[${label}] localStorage vanmenh.theme.v2 expected '${targetTheme}', found '${after.storageTheme}'`);
  }

  const headerParsed = parseCssRgb(after.headerBg);
  const shellParsed = parseCssRgb(after.shellBg);
  const surfaceParsed = parseCssRgb(after.surfaceBg);
  const htmlParsed = parseCssRgb(after.htmlBg);
  const effectiveBg =
    (after.surfaceFound && surfaceParsed && surfaceParsed.a > 0 ? surfaceParsed : null) ??
    (headerParsed && headerParsed.a > 0 ? headerParsed : null) ??
    (shellParsed && shellParsed.a > 0 ? shellParsed : null) ??
    htmlParsed;
  const bgLum = perceivedLuminance(effectiveBg);
  const inkLum = perceivedLuminance(parseCssRgb(after.surfaceColor) ?? parseCssRgb(after.bodyColor));

  if (targetTheme === 'son-mai') {
    if (bgLum === null || bgLum >= 80) {
      failures.push(
        `[${label}] Expected dark background luminance < 80 in son-mai, got ${bgLum?.toFixed(2) ?? 'null'} (surface=${after.surfaceBg}, header=${after.headerBg}, html=${after.htmlBg})`,
      );
    }
    if (inkLum === null || inkLum <= 160) {
      failures.push(
        `[${label}] Expected light ink luminance > 160 in son-mai, got ${inkLum?.toFixed(2) ?? 'null'} (${after.surfaceColor})`,
      );
    }
  } else {
    if (bgLum === null || bgLum < 180) {
      failures.push(
        `[${label}] Expected light background luminance >= 180 in hoang-giay, got ${bgLum?.toFixed(2) ?? 'null'} (surface=${after.surfaceBg}, header=${after.headerBg}, html=${after.htmlBg})`,
      );
    }
    if (inkLum === null || inkLum >= 100) {
      failures.push(
        `[${label}] Expected dark ink luminance < 100 in hoang-giay, got ${inkLum?.toFixed(2) ?? 'null'} (${after.surfaceColor})`,
      );
    }
  }
  return { before, after, switched: true, bgLum, inkLum };
}

async function checkVietQrContainer(container, page) {
  const img = container.locator('img[src*="vietqr"]').first();
  if ((await img.count()) === 0) {
    return { present: false, complete: false, naturalWidth: 0, naturalHeight: 0 };
  }
  await img.waitFor({ state: 'visible', timeout: 5000 });
  await img.evaluate((el) =>
    el.complete
      ? undefined
      : new Promise((resolve) => {
          const timer = setTimeout(resolve, 5000);
          const done = () => {
            clearTimeout(timer);
            resolve();
          };
          el.addEventListener('load', done, { once: true });
          el.addEventListener('error', done, { once: true });
        }),
  );
  const imgInfo = await img.evaluate((el) => ({
    complete: el.complete,
    naturalWidth: el.naturalWidth,
    naturalHeight: el.naturalHeight,
    bgColor: window.getComputedStyle(el).backgroundColor,
  }));
  const qrPaperToken = await page.evaluate(() =>
    window.getComputedStyle(document.documentElement).getPropertyValue('--qr-paper-bg').trim().toUpperCase(),
  );
  const text = (await container.textContent()) ?? '';
  const copyBtn = container.getByRole('button', { name: /Sao chép số tài khoản/i }).first();
  const copyBox = (await copyBtn.count()) > 0 ? await copyBtn.boundingBox() : null;
  const copyButtonOk = Boolean(copyBox && copyBox.width >= MIN_TARGET_PX && copyBox.height >= MIN_TARGET_PX);

  return {
    present: true,
    complete: imgInfo.complete,
    naturalWidth: imgInfo.naturalWidth,
    naturalHeight: imgInfo.naturalHeight,
    hasBank: text.includes('MB Bank'),
    hasAccountName: text.includes('NGUYEN THANH THE'),
    hasAccountNumber: text.includes('0834310806'),
    copyButtonOk,
    copyButtonSize: copyBox
      ? { width: Math.round(copyBox.width * 10) / 10, height: Math.round(copyBox.height * 10) / 10 }
      : null,
    qrPaperBg: imgInfo.bgColor,
    qrPaperToken,
  };
}

function assertVietQrResult(qr, label, failures) {
  if (
    !qr.present ||
    !qr.complete ||
    qr.naturalWidth <= 0 ||
    !qr.hasBank ||
    !qr.hasAccountName ||
    !qr.hasAccountNumber ||
    !qr.copyButtonOk ||
    qr.qrPaperBg !== 'rgb(255, 255, 255)' ||
    (qr.qrPaperToken && qr.qrPaperToken !== '#FFFFFF')
  ) {
    failures.push(`[${label}] VietQR check failed: ${JSON.stringify(qr)}`);
  }
}

async function auditLocationAutocompleteAndDateTime(page, name, failures) {
  const combo = page.locator('section[aria-labelledby="step1-form-heading"] input[role="combobox"]').first();
  await combo.click();
  await combo.fill('Thái');
  const listbox = page.locator('ul[role="listbox"].vm-autocomplete-list').first();
  await listbox.waitFor({ state: 'visible', timeout: 5000 });
  await waitForSettledUI(page);

  const acMetrics = await page.evaluate(() => {
    const list = document.querySelector('ul[role="listbox"].vm-autocomplete-list');
    if (!list) return null;
    const listRect = list.getBoundingClientRect();
    const listCs = window.getComputedStyle(list);
    const items = Array.from(list.querySelectorAll('[role="option"]'));
    const itemBoxes = items.map((item) => {
      const r = item.getBoundingClientRect();
      return {
        top: Math.round(r.top * 10) / 10,
        bottom: Math.round(r.bottom * 10) / 10,
        height: Math.round(r.height * 10) / 10,
      };
    });
    return {
      innerWidth: window.innerWidth,
      listBox: {
        left: Math.round(listRect.left),
        right: Math.round(listRect.right),
      },
      scrollWidth: list.scrollWidth,
      clientWidth: list.clientWidth,
      scrollbarWidthProp: listCs.scrollbarWidth ?? 'auto',
      itemCount: itemBoxes.length,
      minItemHeight: itemBoxes.length > 0 ? Math.min(...itemBoxes.map((b) => b.height)) : 0,
    };
  });

  if (!acMetrics) {
    failures.push(`[${name}] .vm-autocomplete-list did not render for 'Thái'`);
  } else {
    if (acMetrics.listBox.left < 0 || acMetrics.listBox.right > acMetrics.innerWidth) {
      failures.push(`[${name}] .vm-autocomplete-list overflows horizontally: ${JSON.stringify(acMetrics.listBox)}`);
    }
    if (acMetrics.scrollWidth > acMetrics.clientWidth) {
      failures.push(`[${name}] .vm-autocomplete-list horizontal scroll (${acMetrics.scrollWidth} > ${acMetrics.clientWidth})`);
    }
    if (acMetrics.itemCount < 1 || acMetrics.minItemHeight < MIN_TARGET_PX) {
      failures.push(`[${name}] .vm-autocomplete-list item target invalid: ${JSON.stringify(acMetrics)}`);
    }
  }

  const thaiBinhOpt = listbox.locator('[role="option"]', { hasText: 'Thái Bình' }).first();
  if ((await thaiBinhOpt.count()) > 0) {
    await thaiBinhOpt.click();
  } else {
    await listbox.locator('[role="option"]').first().click();
  }
  await waitForSettledUI(page);

  await page.locator('#vm-day').fill('31');
  await page.locator('#vm-month').fill('8');
  await page.locator('#vm-year').fill('2006');
  await page.locator('#vm-hour').fill('1');
  await page.locator('#vm-minute').fill('45');
  await waitForSettledUI(page);

  if (await page.locator('#vm-date-error').isVisible().catch(() => false)) {
    const errText = await page.locator('#vm-date-error').textContent();
    failures.push(`[${name}] Unexpected #vm-date-error for valid 31/08/2006 01:45: ${errText}`);
  }
  return acMetrics;
}

async function clickExpertTab(page, tabPattern) {
  const tab = page.locator('nav.vm-expert-tabs [role="tab"]').filter({ hasText: tabPattern }).first();
  await tab.waitFor({ state: 'visible', timeout: 8_000 });
  await tab.click();
  await waitForSettledUI(page);
}

async function auditViewport(browser, targetUrl, targetOrigin, viewportSpec, failures) {
  const { name, width, height } = viewportSpec;
  const context = await browser.newContext({
    viewport: { width, height },
    permissions: ['clipboard-read', 'clipboard-write'],
  });

  const telemetry = {
    consoleErrors: [],
    pageErrors: [],
    failedRequests: [],
    httpErrors: [],
    externalFontAttempts: [],
    externalRequests: [],
  };

  try {
    await context.route('**/*', async (route) => {
      const url = route.request().url();
      if (
        url.startsWith(`${targetOrigin}/`) ||
        url === targetOrigin ||
        url.startsWith('data:') ||
        url.startsWith('blob:')
      ) {
        await route.continue();
        return;
      }
      if (url.includes('fonts.googleapis.com') || url.includes('fonts.gstatic.com')) {
        telemetry.externalFontAttempts.push(url);
      } else {
        telemetry.externalRequests.push(url);
      }
      await route.abort();
    });

    const page = await context.newPage();
    let explicitReloadActive = false;
    const origReload = page.reload.bind(page);
    page.reload = async (...args) => {
      explicitReloadActive = true;
      try {
        return await origReload(...args);
      } finally {
        explicitReloadActive = false;
      }
    };

    page.on('console', (msg) => {
      if (msg.type() === 'error') telemetry.consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => telemetry.pageErrors.push(err.message));
    page.on('requestfailed', (req) => {
      const url = req.url();
      const errText = req.failure()?.errorText ?? 'failed';
      if (!url.startsWith(`${targetOrigin}/`) && url !== targetOrigin) return;
      let pathname = '';
      try {
        pathname = new URL(url).pathname;
      } catch {
        pathname = '';
      }
      if (errText.includes('ERR_ABORTED') && url.startsWith(`${targetOrigin}/api/`)) return;
      if (explicitReloadActive && errText.includes('ERR_ABORTED') && pathname === '/brand/vanmenh-mark.svg') return;
      telemetry.failedRequests.push(`${url} (${errText})`);
    });
    page.on('response', (res) => {
      const url = res.url();
      if (url.startsWith(targetOrigin) && res.status() >= 400) {
        telemetry.httpErrors.push(`${res.status()} ${url}`);
      }
    });

    const response = await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30_000 });
    const httpStatus = response?.status() ?? null;
    if (httpStatus !== 200) {
      failures.push(`[${name}] Initial GET ${targetUrl} returned HTTP ${httpStatus} (expected 200)`);
      return { width, height, httpStatus, telemetry };
    }

    await waitForSettledUI(page);

    // Zero Three.js/WebGL check
    const leftover3d = await page.locator('[data-testid="sacred-sanctuary-webgl"], [data-testid="sacred-sanctuary-fallback-2d"]').count();
    if (leftover3d > 0) {
      failures.push(`[${name}] Retired 3D sanctuary element still rendered (${leftover3d})`);
    }

    const initialFonts = await collectFontReport(page);
    const missingInitialFonts = REQUIRED_INITIAL_FONTS.filter(
      (reqFont) => !initialFonts.loaded.some((fam) => fam.toLowerCase().includes(reqFont.toLowerCase())),
    );
    if (missingInitialFonts.length > 0) {
      failures.push(`[${name}] Missing initial local @fontsource fonts: ${missingInitialFonts.join(', ')}`);
    }
    if (!initialFonts.declared.some((fam) => fam.toLowerCase().includes('lxgw wenkai tc'))) {
      failures.push(`[${name}] Missing LXGW WenKai TC @font-face declaration`);
    }

    // Header & Step 1 Fold Metrics (hoang-giay default -> son-mai)
    const headerBox = await page.locator('header.vm-clean-header').first().boundingBox();
    const headerHeightPx = headerBox ? Math.round(headerBox.height * 10) / 10 : null;
    if (headerHeightPx === null) {
      failures.push(`[${name}] Missing header.vm-clean-header`);
    } else if (name === 'mobile' && headerHeightPx > 140) {
      failures.push(`[${name}] header.vm-clean-header height ${headerHeightPx}px exceeds 140px mobile limit`);
    }

    const headingBox = await page.locator('#step1-form-heading').first().boundingBox();
    const step1FormHeadingY = headingBox ? Math.round(headingBox.y * 10) / 10 : null;
    if (step1FormHeadingY === null || step1FormHeadingY >= 812) {
      failures.push(`[${name}] #step1-form-heading Y (${step1FormHeadingY}) must be < 812px`);
    }

    const primaryCta = page
      .locator('section[aria-labelledby="step1-form-heading"] button.vm-btn-primary')
      .filter({ hasText: 'Xem lá số & luận giải ngay' })
      .first();
    const ctaVisible = (await primaryCta.count()) > 0 && (await primaryCta.isVisible());
    const ctaBox = ctaVisible ? await primaryCta.boundingBox() : null;
    const primaryCtaBottomY = ctaBox ? Math.round((ctaBox.y + ctaBox.height) * 10) / 10 : null;
    if (!ctaVisible || primaryCtaBottomY === null) {
      failures.push(`[${name}] Step 1 primary CTA missing/hidden`);
    } else if (name === 'desktop' && primaryCtaBottomY >= 900) {
      failures.push(`[${name}] Step 1 primary CTA bottom (${primaryCtaBottomY}px) must be < 900px`);
    }

    const footerDonateBtn = page.locator('[data-testid="donate-trigger"]').first();
    const footerDonateBox = (await footerDonateBtn.isVisible().catch(() => false))
      ? await footerDonateBtn.boundingBox()
      : null;
    if (!footerDonateBox || footerDonateBox.width < MIN_TARGET_PX || footerDonateBox.height < MIN_TARGET_PX) {
      failures.push(
        `[${name}] Header/Footer [data-testid="donate-trigger"] missing or < 43.5px (${JSON.stringify(footerDonateBox)})`,
      );
    }

    const initialFullName = await page.locator('#vm-fullname').inputValue();
    if (initialFullName !== '') {
      failures.push(`[${name}] Step 1 #vm-fullname must start empty, found '${initialFullName}'`);
    }

    const autocompleteMetrics = await auditLocationAutocompleteAndDateTime(page, name, failures);

    const step1Themes = {};
    for (const themeId of ['hoang-giay', 'son-mai']) {
      if (themeId === 'son-mai') {
        await verifyThemeSwitchAndColors(page, `${name}/step1`, '.vm-ritual-tray', 'son-mai', failures);
      }
      const layout = await inspectLayoutAndTargets(page);
      if (layout.overflowPx > 0) failures.push(`[${name}] Step 1 (${themeId}) overflow: ${layout.overflowPx}px`);
      if (layout.undersizedControls.length > 0) {
        failures.push(`[${name}] Step 1 (${themeId}) undersized controls: ${JSON.stringify(layout.undersizedControls)}`);
      }
      const copy = await inspectDefaultCopy(page);
      if (copy.jargonHits.length > 0) failures.push(`[${name}] Step 1 (${themeId}) jargon: ${copy.jargonHits.join(', ')}`);
      if (copy.emojiHits.length > 0) failures.push(`[${name}] Step 1 (${themeId}) emoji: ${copy.emojiHits.join(', ')}`);
      if (copy.paywallHits.length > 0) failures.push(`[${name}] Step 1 (${themeId}) paywall: ${copy.paywallHits.join(', ')}`);
      const axe = await runAxeAudit(page);
      if (axe.length > 0) failures.push(`[${name}] Step 1 (${themeId}) Axe AA violations: ${JSON.stringify(axe)}`);
      step1Themes[themeId] = { overflowPx: layout.overflowPx, undersizedCount: layout.undersizedControls.length, axeCount: axe.length };
    }

    // Donate Modal in BOTH themes (currently son-mai, then hoang-giay)
    const donateThemes = {};
    for (const themeId of ['son-mai', 'hoang-giay']) {
      if (themeId === 'hoang-giay') {
        await verifyThemeSwitchAndColors(page, `${name}/pre-donate`, '.vm-ritual-tray', 'hoang-giay', failures);
      }
      await footerDonateBtn.click();
      const donateDialog = page.locator('[role="dialog"][aria-labelledby="donate-section-heading"]').first();
      await donateDialog.waitFor({ state: 'visible', timeout: 5000 });
      await waitForSettledUI(page);
      const modalVietQr = await checkVietQrContainer(donateDialog, page);
      assertVietQrResult(modalVietQr, `${name}/donate-modal-${themeId}`, failures);
      const modalAxe = await runAxeAudit(page);
      if (modalAxe.length > 0) failures.push(`[${name}] Donate modal (${themeId}) Axe AA violations: ${JSON.stringify(modalAxe)}`);
      donateThemes[themeId] = { vietQr: modalVietQr, axeCount: modalAxe.length };
      await donateDialog.getByRole('button', { name: 'Đóng cửa sổ ủng hộ' }).click();
      await donateDialog.waitFor({ state: 'detached', timeout: 5000 });
      await waitForSettledUI(page);
    }

    // Step 2 Khảo Giờ Sinh in BOTH themes
    await page.locator('section[aria-labelledby="step1-form-heading"] button').filter({ hasText: 'Chưa chắc giờ sinh? Kiểm tra lại' }).first().click();
    await page.locator('#step2-question-heading').first().waitFor({ state: 'visible', timeout: 10_000 });
    await waitForSettledUI(page);
    const step2Themes = {};
    for (const themeId of ['hoang-giay', 'son-mai']) {
      if (themeId === 'son-mai') {
        await verifyThemeSwitchAndColors(page, `${name}/step2`, 'section[aria-labelledby="step2-question-heading"]', 'son-mai', failures);
      }
      const layout2 = await inspectLayoutAndTargets(page);
      if (layout2.overflowPx > 0) failures.push(`[${name}] Step 2 (${themeId}) overflow: ${layout2.overflowPx}px`);
      if (layout2.undersizedControls.length > 0) {
        failures.push(`[${name}] Step 2 (${themeId}) undersized controls: ${JSON.stringify(layout2.undersizedControls)}`);
      }
      const copy2 = await inspectDefaultCopy(page);
      if (copy2.jargonHits.length > 0) failures.push(`[${name}] Step 2 (${themeId}) jargon: ${copy2.jargonHits.join(', ')}`);
      const axe2 = await runAxeAudit(page);
      if (axe2.length > 0) failures.push(`[${name}] Step 2 (${themeId}) Axe AA violations: ${JSON.stringify(axe2)}`);
      step2Themes[themeId] = {
        overflowPx: layout2.overflowPx,
        undersizedCount: layout2.undersizedControls.length,
        axeCount: axe2.length,
      };
    }

    await switchGlobalTheme(page, 'hoang-giay');
    const skipBtn = page.locator('section[aria-labelledby="step2-question-heading"] button').filter({ hasText: /Bỏ qua, tôi đã chắc chắn giờ sinh/i }).first();
    if (await skipBtn.isVisible().catch(() => false)) {
      await skipBtn.click();
      await waitForSettledUI(page);
    }
    const proceedBtn = page.locator('section[aria-labelledby="step2-question-heading"] button.vm-btn-primary').filter({ hasText: /Xem lá số/i }).first();
    if (await proceedBtn.isVisible().catch(() => false)) {
      await proceedBtn.click();
    } else {
      await clickExpertTab(page, /^Bắt Mạch$/i);
    }

    await page
      .locator(
        '#tam-diem-heading:not([data-testid="print-full-dossier"], [data-testid="print-full-dossier"] *, .vm-print-dossier, .vm-print-dossier *):visible',
      )
      .first()
      .waitFor({ state: 'visible', timeout: 10_000 });
    await waitForSettledUI(page);

    // 5-Tab Workspace Verification in BOTH themes
    const step3Themes = {};
    const posterThemes = {};
    for (const themeId of ['hoang-giay', 'son-mai']) {
      if (themeId === 'son-mai') {
        await verifyThemeSwitchAndColors(page, `${name}/bat-mach`, '.vm-expert-card', 'son-mai', failures);
      }
      await clickExpertTab(page, /^Bắt Mạch$/i);
      const layoutBatMach = await inspectLayoutAndTargets(page);
      if (layoutBatMach.overflowPx > 0) failures.push(`[${name}] Bắt Mạch (${themeId}) overflow: ${layoutBatMach.overflowPx}px`);
      if (layoutBatMach.undersizedControls.length > 0) {
        failures.push(`[${name}] Bắt Mạch (${themeId}) undersized: ${JSON.stringify(layoutBatMach.undersizedControls)}`);
      }
      const copyBatMach = await inspectDefaultCopy(page);
      if (copyBatMach.jargonHits.length > 0) failures.push(`[${name}] Bắt Mạch (${themeId}) jargon: ${copyBatMach.jargonHits.join(', ')}`);
      const axeBatMach = await runAxeAudit(page);
      if (axeBatMach.length > 0) failures.push(`[${name}] Bắt Mạch (${themeId}) Axe AA violations: ${JSON.stringify(axeBatMach)}`);

      await clickExpertTab(page, /^Lá Số 12 Cung$/i);
      await page
        .locator(
          '.vm-mobile-deck-visible:not([data-testid="print-full-dossier"], [data-testid="print-full-dossier"] *, .vm-print-dossier, .vm-print-dossier *):visible, .vm-mobile-palace-card:not([data-testid="print-full-dossier"], [data-testid="print-full-dossier"] *, .vm-print-dossier, .vm-print-dossier *):visible, .laso-sheet-wrap .laso-grid:not([data-testid="print-full-dossier"], [data-testid="print-full-dossier"] *, .vm-print-dossier, .vm-print-dossier *):visible, .laso-grid:not([data-testid="print-full-dossier"], [data-testid="print-full-dossier"] *, .vm-print-dossier, .vm-print-dossier *):visible',
        )
        .first()
        .waitFor({ state: 'visible', timeout: 10_000 });
      await waitForSettledUI(page);
      const layoutLaSo = await inspectLayoutAndTargets(page);
      if (layoutLaSo.overflowPx > 0) failures.push(`[${name}] Lá Số (${themeId}) overflow: ${layoutLaSo.overflowPx}px`);
      if (layoutLaSo.undersizedControls.length > 0) {
        failures.push(`[${name}] Lá Số (${themeId}) undersized: ${JSON.stringify(layoutLaSo.undersizedControls)}`);
      }
      const copyLaSo = await inspectDefaultCopy(page);
      if (copyLaSo.jargonHits.length > 0) failures.push(`[${name}] Lá Số (${themeId}) jargon: ${copyLaSo.jargonHits.join(', ')}`);
      const axeLaSo = await runAxeAudit(page);
      if (axeLaSo.length > 0) failures.push(`[${name}] Lá Số (${themeId}) Axe AA violations: ${JSON.stringify(axeLaSo)}`);

      // Poster Modal + LXGW WenKai TC loaded check
      await page.locator('main#top').getByRole('button', { name: /Lưu ảnh/i }).first().click();
      const posterDialog = page.locator('[role="dialog"][aria-labelledby="poster-modal-title"]').first();
      await posterDialog.waitFor({ state: 'visible', timeout: 5000 });
      await waitForSettledUI(page);
      const posterFonts = await collectFontReport(page);
      if (!posterFonts.loaded.some((fam) => fam.toLowerCase().includes('lxgw wenkai tc'))) {
        failures.push(`[${name}] Poster (${themeId}) failed to load LXGW WenKai TC: ${JSON.stringify(posterFonts.loaded)}`);
      }
      const posterAxe = await runAxeAudit(page);
      if (posterAxe.length > 0) failures.push(`[${name}] Poster modal (${themeId}) Axe AA violations: ${JSON.stringify(posterAxe)}`);
      posterThemes[themeId] = { axeCount: posterAxe.length, fontsLoaded: posterFonts.loaded };
      await posterDialog.getByRole('button', { name: 'Đóng cửa sổ lưu ảnh' }).click();
      await posterDialog.waitFor({ state: 'detached', timeout: 5000 });

      await clickExpertTab(page, /Chuyên Gia \(6C\)/i);
      const layoutChuyenGia = await inspectLayoutAndTargets(page);
      if (layoutChuyenGia.overflowPx > 0) failures.push(`[${name}] Chuyên Gia (${themeId}) overflow: ${layoutChuyenGia.overflowPx}px`);
      if (layoutChuyenGia.undersizedControls.length > 0) {
        failures.push(`[${name}] Chuyên Gia (${themeId}) undersized: ${JSON.stringify(layoutChuyenGia.undersizedControls)}`);
      }
      const copyChuyenGia = await inspectDefaultCopy(page);
      if (copyChuyenGia.jargonHits.length > 0) failures.push(`[${name}] Chuyên Gia (${themeId}) jargon: ${copyChuyenGia.jargonHits.join(', ')}`);
      const axeChuyenGia = await runAxeAudit(page);
      if (axeChuyenGia.length > 0) failures.push(`[${name}] Chuyên Gia (${themeId}) Axe AA violations: ${JSON.stringify(axeChuyenGia)}`);

      await clickExpertTab(page, /^Hỏi Chuyên Gia$/i);
      const layoutHoi = await inspectLayoutAndTargets(page);
      if (layoutHoi.overflowPx > 0) failures.push(`[${name}] Hỏi Chuyên Gia (${themeId}) overflow: ${layoutHoi.overflowPx}px`);
      if (layoutHoi.undersizedControls.length > 0) {
        failures.push(`[${name}] Hỏi Chuyên Gia (${themeId}) undersized: ${JSON.stringify(layoutHoi.undersizedControls)}`);
      }
      const copyHoi = await inspectDefaultCopy(page);
      if (copyHoi.jargonHits.length > 0) failures.push(`[${name}] Hỏi Chuyên Gia (${themeId}) jargon: ${copyHoi.jargonHits.join(', ')}`);
      const axeHoi = await runAxeAudit(page);
      if (axeHoi.length > 0) failures.push(`[${name}] Hỏi Chuyên Gia (${themeId}) Axe AA violations: ${JSON.stringify(axeHoi)}`);

      await clickExpertTab(page, /^Mở Rộng$/i);
      await page.locator('[role="tablist"][aria-label="Công cụ mở rộng"] [role="tab"]').filter({ hasText: /Tứ Trụ Bát Tự & Lục Hào/i }).first().click();
      await page.getByRole('button', { name: 'Gieo 3 Đồng Xu (Lục Hào)' }).click();
      await page
        .locator(
          '[role="region"][aria-label="Bảng 6 Hào Chu Dịch"]:not([data-testid="print-full-dossier"], [data-testid="print-full-dossier"] *, .vm-print-dossier, .vm-print-dossier *):visible',
        )
        .first()
        .waitFor({ state: 'visible', timeout: 5000 });
      await waitForSettledUI(page);
      const layoutBazi = await inspectLayoutAndTargets(page);
      if (layoutBazi.overflowPx > 0) failures.push(`[${name}] Mở Rộng Bát Tự/Lục Hào (${themeId}) overflow: ${layoutBazi.overflowPx}px`);
      if (layoutBazi.undersizedControls.length > 0) {
        failures.push(`[${name}] Mở Rộng Bát Tự/Lục Hào (${themeId}) undersized: ${JSON.stringify(layoutBazi.undersizedControls)}`);
      }
      const copyBazi = await inspectDefaultCopy(page);
      if (copyBazi.jargonHits.length > 0) failures.push(`[${name}] Mở Rộng Bát Tự/Lục Hào (${themeId}) jargon: ${copyBazi.jargonHits.join(', ')}`);
      const axeBazi = await runAxeAudit(page);
      if (axeBazi.length > 0) failures.push(`[${name}] Mở Rộng Bát Tự/Lục Hào (${themeId}) Axe AA violations: ${JSON.stringify(axeBazi)}`);

      await page.locator('[role="tablist"][aria-label="Công cụ mở rộng"] [role="tab"]').filter({ hasText: /Hợp Bàn · Lưu Ảnh · Hồ Sơ/i }).first().click();
      await waitForSettledUI(page);
      const layoutTienIch = await inspectLayoutAndTargets(page);
      if (layoutTienIch.overflowPx > 0) failures.push(`[${name}] Mở Rộng Tiện ích (${themeId}) overflow: ${layoutTienIch.overflowPx}px`);
      if (layoutTienIch.undersizedControls.length > 0) {
        failures.push(`[${name}] Mở Rộng Tiện ích (${themeId}) undersized: ${JSON.stringify(layoutTienIch.undersizedControls)}`);
      }
      const inlineDonate = page
        .locator(
          'section.vm-donate-card:not([data-testid="print-full-dossier"], [data-testid="print-full-dossier"] *, .vm-print-dossier, .vm-print-dossier *):visible',
        )
        .first();
      const inlineVietQr = await checkVietQrContainer(inlineDonate, page);
      assertVietQrResult(inlineVietQr, `${name}/tien-ich-vietqr-${themeId}`, failures);
      const copyTienIch = await inspectDefaultCopy(page);
      if (copyTienIch.jargonHits.length > 0) failures.push(`[${name}] Mở Rộng Tiện ích (${themeId}) jargon: ${copyTienIch.jargonHits.join(', ')}`);
      const axeTienIch = await runAxeAudit(page);
      if (axeTienIch.length > 0) failures.push(`[${name}] Mở Rộng Tiện ích (${themeId}) Axe AA violations: ${JSON.stringify(axeTienIch)}`);

      step3Themes[themeId] = {
        vietQr: inlineVietQr,
        overflowPx: Math.max(
          layoutBatMach.overflowPx,
          layoutLaSo.overflowPx,
          layoutChuyenGia.overflowPx,
          layoutHoi.overflowPx,
          layoutBazi.overflowPx,
          layoutTienIch.overflowPx,
        ),
        axeCount:
          axeBatMach.length +
          axeLaSo.length +
          axeChuyenGia.length +
          axeHoi.length +
          axeBazi.length +
          axeTienIch.length,
      };
    }

    // Audio toggle
    const audioBtn = page.locator('[data-testid="global-audio-toggle"]').first();
    const initialPressed = await audioBtn.getAttribute('aria-pressed');
    await audioBtn.click();
    await waitForSettledUI(page);
    const onPressed = await audioBtn.getAttribute('aria-pressed');
    const onStorage = await page.evaluate(() => window.localStorage.getItem('vanmenh.sacredAudioEnabled.v1'));
    await audioBtn.click();
    await waitForSettledUI(page);
    const offPressed = await audioBtn.getAttribute('aria-pressed');
    const offStorage = await page.evaluate(() => window.localStorage.getItem('vanmenh.sacredAudioEnabled.v1'));
    if (initialPressed !== 'false' || onPressed !== 'true' || onStorage !== '1' || offPressed !== 'false' || offStorage !== '0') {
      failures.push(`[${name}] Audio toggle state mismatch (${initialPressed}->${onPressed}->${offPressed})`);
    }

    if (telemetry.consoleErrors.length > 0) failures.push(`[${name}] Console errors: ${telemetry.consoleErrors.join(' | ')}`);
    if (telemetry.pageErrors.length > 0) failures.push(`[${name}] Uncaught page errors: ${telemetry.pageErrors.join(' | ')}`);
    if (telemetry.failedRequests.length > 0) failures.push(`[${name}] Failed requests: ${telemetry.failedRequests.join(' | ')}`);
    if (telemetry.httpErrors.length > 0) failures.push(`[${name}] Origin HTTP >= 400: ${telemetry.httpErrors.join(' | ')}`);
    if (telemetry.externalFontAttempts.length > 0) failures.push(`[${name}] External Google Font requests: ${telemetry.externalFontAttempts.join(', ')}`);
    if (telemetry.externalRequests.length > 0) failures.push(`[${name}] External network requests: ${telemetry.externalRequests.join(', ')}`);

    return {
      width,
      height,
      httpStatus,
      loadedFonts: initialFonts.loaded,
      telemetry,
      step1: {
        headerHeightPx,
        step1FormHeadingY,
        primaryCtaVisible: ctaVisible,
        primaryCtaBottomY,
        autocomplete: autocompleteMetrics,
        themes: step1Themes,
      },
      donateModal: donateThemes,
      step2: step2Themes,
      step3: { themes: step3Themes },
      posterModal: posterThemes,
      audio: { initialPressed, onPressed, onStorage, offPressed, offStorage },
    };
  } finally {
    await context.close();
  }
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Argument error: ${err instanceof Error ? err.message : String(err)}`);
    printUsage();
    process.exit(1);
  }

  if (opts.help) {
    printUsage();
    process.exit(0);
  }

  let targetUrl = opts.url;
  if (!targetUrl) {
    if (opts.serve) {
      const port = opts.port ?? (await getFreePort());
      targetUrl = `http://127.0.0.1:${port}`;
    } else {
      targetUrl = DEFAULT_URL;
    }
  }

  const targetOrigin = new URL(targetUrl).origin;
  const failures = [];
  let srvProc = null;
  let browser = null;
  let bundleAudit = { skipped: true };
  let apiAudit = null;
  let rateLimitAudit = null;
  let vietQrAssetCheck = { url: `${targetOrigin}/donate/mb-vietqr.jpg`, status: null, contentType: null, ok: false };
  const viewports = {};

  try {
    if (opts.serve) {
      srvProc = await startLocalServeE2e(targetUrl);
    }

    if (!opts.skipBundle) {
      bundleAudit = auditBuiltAssets(failures);
    }

    apiAudit = await auditApiAndHeaders(targetOrigin, failures);

    try {
      const assetRes = await fetch(vietQrAssetCheck.url);
      vietQrAssetCheck = {
        url: vietQrAssetCheck.url,
        status: assetRes.status,
        contentType: assetRes.headers.get('content-type'),
        ok: assetRes.status === 200 && Boolean(assetRes.headers.get('content-type')?.startsWith('image/')),
      };
      if (!vietQrAssetCheck.ok) {
        failures.push(`VietQR asset check failed (${vietQrAssetCheck.status}) at ${vietQrAssetCheck.url}`);
      }
    } catch (err) {
      failures.push(`VietQR asset fetch failed: ${err instanceof Error ? err.message : String(err)}`);
    }

    const executablePath = resolveChromiumExecutable();
    browser = await chromium.launch({
      headless: true,
      ...(executablePath ? { executablePath } : {}),
    });

    for (const vp of [
      { name: 'mobile', width: 375, height: 812 },
      { name: 'desktop', width: 1440, height: 900 },
    ]) {
      try {
        viewports[vp.name] = await auditViewport(browser, targetUrl, targetOrigin, vp, failures);
      } catch (err) {
        failures.push(`[${vp.name}] Runtime audit error: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    if (opts.serve || opts.testRateLimit) {
      rateLimitAudit = await auditRateLimit(targetOrigin, opts.serve, failures);
    }
  } catch (err) {
    failures.push(`Audit execution error: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    if (browser) {
      try {
        await browser.close();
      } catch {
        // Ignore teardown errors
      }
    }
    stopServerProcess(srvProc);
  }

  const report = {
    url: targetUrl,
    timestamp: new Date().toISOString(),
    passed: failures.length === 0,
    failures,
    bundleAudit,
    apiAudit,
    rateLimitAudit,
    vietQrAsset: vietQrAssetCheck,
    viewports,
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Vận Mệnh Live UX & Security Audit — ${report.url} (${report.timestamp})`);
    console.log(`Status: ${report.passed ? 'PASS' : 'FAIL'}`);
    console.log(
      `Bundle Audit: ${bundleAudit.skipped ? `skipped (${bundleAudit.reason ?? 'flag'})` : `maps=${bundleAudit.mapFileCount}, chunks=${bundleAudit.indexChunks?.map((c) => `${c.file}:${c.bytes}B`).join(',')}`}`,
    );
    if (failures.length > 0) {
      console.error('Failures:');
      for (const f of failures) {
        console.error(`  - ${f}`);
      }
    }
  }

  process.exit(report.passed ? 0 : 1);
}

main().catch((err) => {
  console.error('audit-live failed:', err);
  process.exit(1);
});
