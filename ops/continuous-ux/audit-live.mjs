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
  'de440s',
  'wgs-84',
  'vincenty',
  'định bàn mù',
  'mỏ neo khách quan',
  'qđ 121-cp',
  'giao thoa bất biến',
  '#hash',
];

const RAW_CALENDAR_ENUM_REGEX = /\b(VN_HISTORICAL|VN_UTC7|CN_UTC8)\b/g;
const FORBIDDEN_EMOJI_REGEX =
  /[\u{1F300}-\u{1FAFF}\u{26A1}\u{2728}\u{2705}\u{274C}\u{2B50}\u{2600}-\u{2605}\u{26A0}]/gu;
const FORBIDDEN_PAYWALL_REGEX =
  /mua gói|nâng cấp pro|trả phí để mở|mở khóa vip|gói trả phí|mở khóa tính năng|paywall|subscription/gi;

const REQUIRED_LOCAL_FONTS = ['Chiron Sung HK Variable', 'LXGW WenKai TC', 'Be Vietnam Pro'];
const MIN_TARGET_PX = 43.5;
const MAX_INDEX_BUNDLE_BYTES = 280_000;

const FORBIDDEN_CHUNK_PATTERNS = [
  'vanmenh-kb-',
  'vanmenh-rect-bank',
  'ephemeris_1900_2100',
  'sovana-engine',
  'vn_bi_temporal_geo',
  'vn_tz_regimes',
];

const FORBIDDEN_BUNDLE_STRINGS = [
  '@vanmenh/kb',
  'vanmenh-rect-bank',
  'ephemeris_1900_2100.bin',
  '@sovana/kernel',
  '@sovana/solver',
  '@sovana/geo-time',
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
    if (arg === '--help' || arg === '-h') {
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

function resolveChromiumExecutable() {
  if (
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH &&
    fs.existsSync(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH)
  ) {
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }
  try {
    const defaultExe = chromium.executablePath();
    if (defaultExe && fs.existsSync(defaultExe)) {
      return defaultExe;
    }
  } catch {
    // Fall back to cache scan below
  }

  const cacheRoot =
    process.platform === 'win32'
      ? path.join(process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'), 'ms-playwright')
      : path.join(os.homedir(), '.cache', 'ms-playwright');

  if (fs.existsSync(cacheRoot)) {
    const entries = fs.readdirSync(cacheRoot).sort().reverse();
    for (const dir of entries) {
      if (dir.startsWith('chromium-')) {
        const winExe = path.join(cacheRoot, dir, 'chrome-win64', 'chrome.exe');
        if (fs.existsSync(winExe)) return winExe;
        const linuxExe = path.join(cacheRoot, dir, 'chrome-linux', 'chrome');
        if (fs.existsSync(linuxExe)) return linuxExe;
      }
      if (dir.startsWith('chromium_headless_shell-')) {
        const winShell = path.join(
          cacheRoot,
          dir,
          'chrome-headless-shell-win64',
          'chrome-headless-shell.exe',
        );
        if (fs.existsSync(winShell)) return winShell;
        const linuxShell = path.join(cacheRoot, dir, 'chrome-headless-shell-linux', 'chrome-headless-shell');
        if (fs.existsSync(linuxShell)) return linuxShell;
      }
    }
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
    .filter((f) => path.basename(f).includes('ephemeris_1900_2100'))
    .map((f) => path.relative(REPO_ROOT, f));
  if (ephemerisFiles.length > 0) {
    failures.push(`[bundle] Found forbidden ephemeris file in dist: ${ephemerisFiles.join(', ')}`);
  }

  const assetFiles = walkFilesRecursive(DIST_ASSETS_DIR);
  const indexChunks = [];
  const forbiddenChunks = [];
  const leakedTokens = [];

  for (const filePath of assetFiles) {
    const base = path.basename(filePath);
    const stat = fs.statSync(filePath);

    if (/^index-.*\.js$/i.test(base)) {
      indexChunks.push({ file: base, bytes: stat.size });
      if (stat.size >= MAX_INDEX_BUNDLE_BYTES) {
        failures.push(
          `[bundle] ${base} size ${stat.size} bytes exceeds ${MAX_INDEX_BUNDLE_BYTES} bytes (280 KB) limit`,
        );
      }
    }

    for (const pattern of FORBIDDEN_CHUNK_PATTERNS) {
      if (base.toLowerCase().includes(pattern.toLowerCase())) {
        forbiddenChunks.push(base);
      }
    }

    if (base.endsWith('.js') || base.endsWith('.json') || base.endsWith('.mjs')) {
      const content = fs.readFileSync(filePath, 'utf8');
      for (const token of FORBIDDEN_BUNDLE_STRINGS) {
        if (content.includes(token)) {
          leakedTokens.push({ file: base, token });
        }
      }
    }
  }

  if (indexChunks.length === 0) {
    failures.push('[bundle] Missing index-*.js entry chunk in apps/web/dist/assets');
  }
  if (forbiddenChunks.length > 0) {
    failures.push(`[bundle] Forbidden proprietary chunk(s) found: ${forbiddenChunks.join(', ')}`);
  }
  if (leakedTokens.length > 0) {
    failures.push(`[bundle] Leaked proprietary symbol(s) in dist/assets: ${JSON.stringify(leakedTokens)}`);
  }

  return {
    skipped: false,
    totalDistFiles: allDistFiles.length,
    mapFileCount: mapFiles.length,
    indexChunks,
    forbiddenChunks,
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
      failures.push(`[api] GET /api/health expected 200 { ok: true }, got ${res.status} ${JSON.stringify(data)}`);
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
      failures.push(`[api] GET /api/thien-thoi invalid response (${res.status}): ${JSON.stringify(data)?.slice(0, 200)}`);
    }
    summary.positive.thienThoi = {
      status: res.status,
      hasFields,
      hasSolarTerm: solarTermVal.trim().length > 0,
    };
  } catch (err) {
    failures.push(`[api] GET /api/thien-thoi error: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 3. GET /api/locations
  try {
    const res = await fetch(`${targetOrigin}/api/locations?q=Th%C3%A1i+B%C3%ACnh&limit=5`);
    checkApiSecurityHeaders(res, 'GET /api/locations', failures);
    const data = await res.json().catch(() => null);
    const items = Array.isArray(data?.items) ? data.items : [];
    const hasThaiBinh = items.some((it) =>
      JSON.stringify(it).toLowerCase().includes('thái bình'),
    );
    if (res.status !== 200 || items.length < 1 || items.length > 5 || !hasThaiBinh) {
      failures.push(
        `[api] GET /api/locations?q=Thái+Bình&limit=5 invalid (${res.status}, count=${items.length}, hasThaiBinh=${hasThaiBinh})`,
      );
    }
    summary.positive.locations = { status: res.status, count: items.length, hasThaiBinh };
  } catch (err) {
    failures.push(`[api] GET /api/locations error: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 4. POST /api/calendar/convert (solar-to-lunar & lunar-to-solar)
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
      data?.lunar &&
        data.lunar.lunarMonth === 7 &&
        data.lunar.lunarDay === 8 &&
        data.lunar.isLeapMonth === true,
    );
    if (res.status !== 200 || !lunarOk) {
      failures.push(
        `[api] POST /api/calendar/convert (2006-08-31) expected 08/07 Nhuận/2006, got ${res.status} ${JSON.stringify(data?.lunar)}`,
      );
    }

    const resRev = await fetch(`${targetOrigin}/api/calendar/convert`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'lunar-to-solar',
        year: 2006,
        month: 7,
        day: 8,
        isLeapMonth: true,
        calendarMode: 'VN_HISTORICAL',
        leapMonthPolicy: 'keep',
      }),
    });
    checkApiSecurityHeaders(resRev, 'POST /api/calendar/convert (lunar-to-solar)', failures);
    const dataRev = await resRev.json().catch(() => null);
    const solarOk = Boolean(
      dataRev?.solar &&
        dataRev.solar.year === 2006 &&
        dataRev.solar.month === 8 &&
        dataRev.solar.day === 31,
    );
    if (resRev.status !== 200 || !solarOk) {
      failures.push(
        `[api] POST /api/calendar/convert (lunar-to-solar 08/07 Nhuận/2006) expected 2006-08-31, got ${resRev.status} ${JSON.stringify(dataRev?.solar)}`,
      );
    }

    summary.positive.calendarConvert = {
      status: res.status,
      lunarOk,
      reverseStatus: resRev.status,
      solarOk,
    };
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
    let data = null;
    try {
      data = JSON.parse(rawText);
    } catch {
      data = null;
    }
    const palaces = data?.activeSheet?.palacesByBranch;
    const validBundle = Boolean(
      res.status === 200 &&
        Array.isArray(palaces) &&
        palaces.length === 12 &&
        data?.bazi &&
        data?.liuyao &&
        Array.isArray(data?.domainSections) &&
        data.domainSections.length >= 7,
    );
    if (!validBundle) {
      failures.push(`[api] POST /api/chart/bundle demo payload invalid (${res.status})`);
    }
    const leakMarkers = ['PHA_TOAI_BY_BRANCH_MOD3', 'rawRules', 'compiledBank', 'questionsBank', 'VM-CT-', 'VM-PT-'];
    const leaked = leakMarkers.filter((m) => rawText.includes(m));
    if (leaked.length > 0) {
      failures.push(`[api] POST /api/chart/bundle leaked raw KB/rectification markers: ${leaked.join(', ')}`);
    }
    summary.positive.chartBundle = {
      status: res.status,
      validBundle,
      palaceCount: Array.isArray(palaces) ? palaces.length : 0,
      domainSectionCount: Array.isArray(data?.domainSections) ? data.domainSections.length : 0,
      leaked,
    };
  } catch (err) {
    failures.push(`[api] POST /api/chart/bundle error: ${err instanceof Error ? err.message : String(err)}`);
  }

  // 6. POST /api/rectification/init + 7. POST /api/rectification/step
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
    let data = null;
    try {
      data = JSON.parse(rawText);
    } catch {
      data = null;
    }
    const qCandidate = data?.nextQuestion ?? (Array.isArray(data?.questions) ? data.questions[0] : null);
    firstQuestionId = qCandidate?.id ?? null;
    firstOptionId = Array.isArray(qCandidate?.options) ? qCandidate.options[0]?.id ?? null : null;

    if (res.status !== 200 || !data || (!data.priors && !data.posteriors && !qCandidate)) {
      failures.push(`[api] POST /api/rectification/init invalid response (${res.status})`);
    }
    if (rawText.includes('compiledBank') || rawText.includes('questionsBank')) {
      failures.push('[api] POST /api/rectification/init leaked raw rectification table');
    }
    summary.positive.rectificationInit = {
      status: res.status,
      hasQuestion: Boolean(firstQuestionId && firstOptionId),
    };
  } catch (err) {
    failures.push(`[api] POST /api/rectification/init error: ${err instanceof Error ? err.message : String(err)}`);
  }

  try {
    const stepBody = {
      birthInput: { ...DEMO_BIRTH_INPUT, birthTimeMode: 'UNKNOWN', hospitalVerifiedHour: false },
      answers:
        firstQuestionId && firstOptionId
          ? [{ questionId: firstQuestionId, optionId: firstOptionId }]
          : [],
    };
    const res = await fetch(`${targetOrigin}/api/rectification/step`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(stepBody),
    });
    checkApiSecurityHeaders(res, 'POST /api/rectification/step', failures);
    const data = await res.json().catch(() => null);
    const stepOk = Boolean(
      res.status === 200 &&
        data &&
        (Array.isArray(data.posteriorDistribution) || Array.isArray(data.posteriors)) &&
        (typeof data.topBranch === 'number' || typeof data.topBranchIndex === 'number'),
    );
    if (!stepOk) {
      failures.push(`[api] POST /api/rectification/step invalid response (${res.status})`);
    }
    summary.positive.rectificationStep = { status: res.status, stepOk };
  } catch (err) {
    failures.push(`[api] POST /api/rectification/step error: ${err instanceof Error ? err.message : String(err)}`);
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
      key: 'badMonth13',
      url: `${targetOrigin}/api/chart/bundle`,
      init: {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...DEMO_BIRTH_INPUT, month: 13 }),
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
      key: 'postHealth405',
      url: `${targetOrigin}/api/health`,
      init: { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' },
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

async function auditRateLimit(targetOrigin, failures) {
  let got429 = false;
  let retryAfter = null;
  let attempts = 0;

  // ponytail: send 35-request bursts so 60-req threshold is reached well inside local serve-e2e's 2.5s window
  for (let batch = 0; batch < 4 && !got429; batch += 1) {
    const reqs = Array.from({ length: 35 }, () => {
      attempts += 1;
      return fetch(`${targetOrigin}/api/chart/bundle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(DEMO_BIRTH_INPUT),
      });
    });
    const responses = await Promise.all(reqs);
    for (const res of responses) {
      if (res.status === 429) {
        got429 = true;
        retryAfter = res.headers.get('retry-after');
        break;
      }
    }
  }

  if (!got429) {
    failures.push(`[api-rate-limit] Burst of ${attempts} requests did not trigger HTTP 429`);
  } else if (!retryAfter) {
    failures.push('[api-rate-limit] HTTP 429 response missing Retry-After header');
  }

  return { triggered: got429, attempts, retryAfter };
}

async function waitForSettledUI(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });

  await page.waitForFunction(
    () => {
      const nodes = document.querySelectorAll(
        'main#top > div, .vm-seal-stamp, .vm-modal-sheet, [role="dialog"], [role="tabpanel"], [aria-labelledby="sac-phong-palace-heading"]',
      );
      for (const el of nodes) {
        const style = window.getComputedStyle(el);
        if (style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) < 0.99) {
          return false;
        }
      }
      return true;
    },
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

async function collectLoadedFonts(page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    return Array.from(
      new Set(
        Array.from(document.fonts)
          .filter((f) => f.status === 'loaded')
          .map((f) => f.family.replace(/^['"]|['"]$/g, '')),
      ),
    ).sort();
  });
}

async function inspectLayoutAndTargets(page) {
  return page.evaluate((minTargetPx) => {
    const scrollWidth = document.documentElement.scrollWidth;
    const innerWidth = window.innerWidth;
    const overflowPx = Math.max(0, scrollWidth - innerWidth);

    const undersizedControls = [];
    const controls = document.querySelectorAll(
      'button, input, select, textarea, [role="tab"], [role="button"], a[href], svg a, svg button, svg [role="button"]',
    );

    for (const el of controls) {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;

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

    const roots = [];
    for (const rootSel of [
      'header.vm-header',
      'main#top',
      '[role="dialog"]:not([aria-labelledby="xray-drawer-title"])',
    ]) {
      for (const node of document.querySelectorAll(rootSel)) {
        if (node.closest('.vm-xray-drawer, [aria-labelledby="xray-drawer-title"], [data-xray-drawer]')) {
          continue;
        }
        if (!roots.some((existing) => existing === node || existing.contains(node))) {
          roots.push(node);
        }
      }
    }

    for (const root of roots) {
      const clone = root.cloneNode(true);
      clone
        .querySelectorAll(
          '.vm-xray-drawer, [aria-labelledby="xray-drawer-title"], [role="dialog"][aria-labelledby="xray-drawer-title"], [data-xray-drawer], script, style',
        )
        .forEach((node) => node.remove());

      parts.push(clone.textContent ?? '');
      for (const el of clone.querySelectorAll('[aria-label], [title], [placeholder]')) {
        for (const attr of ['aria-label', 'title', 'placeholder']) {
          const val = el.getAttribute(attr);
          if (val) parts.push(val);
        }
      }
    }
    return parts.join(' ').replace(/\s+/g, ' ').trim();
  });

  const lower = rawText.toLowerCase();
  const jargonHits = FORBIDDEN_DEFAULT_JARGON.filter((term) => lower.includes(term));
  const rawEnumMatches = Array.from(new Set(rawText.match(RAW_CALENDAR_ENUM_REGEX) ?? []));
  for (const enumToken of rawEnumMatches) {
    jargonHits.push(enumToken);
  }

  const emojiHits = Array.from(new Set(rawText.match(FORBIDDEN_EMOJI_REGEX) ?? []));
  const paywallHits = Array.from(
    new Set((rawText.match(FORBIDDEN_PAYWALL_REGEX) ?? []).map((m) => m.toLowerCase())),
  );

  return {
    jargonHits,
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

async function checkCanvasPresence(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('[data-testid="sacred-sanctuary-webgl"] canvas');
    const fallback = document.querySelector('[data-testid="sacred-sanctuary-fallback-2d"]');
    if (canvas instanceof HTMLCanvasElement) {
      const rect = canvas.getBoundingClientRect();
      return {
        mode: 'webgl',
        visible: rect.width > 0 && rect.height > 0 && canvas.width > 0 && canvas.height > 0,
        width: canvas.width,
        height: canvas.height,
      };
    }
    if (fallback) {
      const rect = fallback.getBoundingClientRect();
      return {
        mode: 'fallback-2d',
        visible: rect.width > 0 && rect.height > 0,
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      };
    }
    return { mode: 'missing', visible: false, width: 0, height: 0 };
  });
}

async function readThemeSnapshot(page, surfaceSelector = 'body') {
  return page.evaluate((sel) => {
    const html = document.documentElement;
    const body = document.body;
    const queriedSurface = sel === 'body' ? body : document.querySelector(sel);
    const surface = queriedSurface ?? body;
    const htmlCs = window.getComputedStyle(html);
    const bodyCs = window.getComputedStyle(body);
    const surfaceCs = window.getComputedStyle(surface);
    return {
      surfaceFound: Boolean(queriedSurface),
      dataTheme: html.getAttribute('data-theme'),
      dataScrollTheme: html.getAttribute('data-scroll-theme'),
      storageTheme: (() => {
        try {
          return window.localStorage.getItem('vanmenh.theme.v1');
        } catch {
          return null;
        }
      })(),
      htmlBg: htmlCs.backgroundColor,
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
        '[data-testid="theme-toggle"] button, button[data-testid="theme-toggle"], button[data-testid="global-theme-toggle"], [data-testid="global-theme-toggle"] button, button[aria-label*="Hoàng Giấy" i], button[aria-label*="Sơn Mài" i], button[aria-label*="Giao diện" i]',
      ),
      ...document.querySelectorAll('header.vm-header button'),
      ...document.querySelectorAll('button'),
    ];
    const targetRegex =
      wanted === 'hoang-giay'
        ? /hoàng giấy|nền sáng|chế độ sáng|light|giao diện sáng/i
        : /sơn mài|nền đêm|chế độ tối|dark|giao diện tối/i;
    const genericRegex = /giao diện|chế độ màu|đổi nền|theme|sáng\s*\/\s*tối|sơn mài|hoàng giấy/i;

    const seen = new Set();
    const usable = [];
    for (const btn of candidates) {
      if (!(btn instanceof HTMLElement) || seen.has(btn)) continue;
      seen.add(btn);
      if (btn.tagName !== 'BUTTON' && btn.getAttribute('role') !== 'button') continue;
      if (btn instanceof HTMLButtonElement && btn.disabled) continue;
      const cs = window.getComputedStyle(btn);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      usable.push(btn);
    }

    for (const btn of usable) {
      const text = `${btn.getAttribute('aria-label') ?? ''} ${btn.getAttribute('title') ?? ''} ${btn.textContent ?? ''}`.trim();
      if (targetRegex.test(text)) {
        btn.click();
        return text;
      }
    }
    for (const btn of usable) {
      const text = `${btn.getAttribute('aria-label') ?? ''} ${btn.getAttribute('title') ?? ''} ${btn.textContent ?? ''}`.trim();
      if (
        btn.matches('button[data-testid="global-theme-toggle"], button[data-testid="theme-toggle"]') ||
        genericRegex.test(text)
      ) {
        btn.click();
        return text;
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
  const visualChanged =
    before.htmlBg !== after.htmlBg ||
    before.bodyBg !== after.bodyBg ||
    before.bodyBgImage !== after.bodyBgImage ||
    before.bodyColor !== after.bodyColor ||
    before.surfaceBg !== after.surfaceBg ||
    before.surfaceColor !== after.surfaceColor;
  if (!visualChanged && before.dataTheme !== after.dataTheme) {
    failures.push(
      `[${label}] Computed colors did not change when switching ${before.dataTheme} -> ${after.dataTheme}`,
    );
  }
  return { before, after, switched: true };
}

async function checkVietQrContainer(container, page) {
  const img = container.locator('img[src*="vietqr"]').first();
  const imgCount = await img.count();
  if (imgCount === 0) {
    return {
      present: false,
      complete: false,
      naturalWidth: 0,
      naturalHeight: 0,
      hasBank: false,
      hasAccountName: false,
      hasAccountNumber: false,
      copyButtonOk: false,
      copyButtonSize: null,
      qrPaperBg: null,
      qrPaperToken: null,
    };
  }

  await img.waitFor({ state: 'visible', timeout: 5000 });
  await img.evaluate(
    (el) =>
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
  const copyButtonOk = Boolean(
    copyBox && copyBox.width >= MIN_TARGET_PX && copyBox.height >= MIN_TARGET_PX,
  );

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
      ? {
          width: Math.round(copyBox.width * 10) / 10,
          height: Math.round(copyBox.height * 10) / 10,
        }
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
      const cs = window.getComputedStyle(item);
      return {
        text: (item.textContent ?? '').trim().slice(0, 40),
        top: Math.round(r.top * 10) / 10,
        bottom: Math.round(r.bottom * 10) / 10,
        height: Math.round(r.height * 10) / 10,
        rightGutterPx: Math.round((listRect.right - r.right) * 10) / 10,
        paddingRight: parseFloat(cs.paddingRight) || 0,
      };
    });

    let hasWebkitScrollbarRule = false;
    for (const sheet of Array.from(document.styleSheets)) {
      try {
        for (const rule of Array.from(sheet.cssRules ?? [])) {
          if (
            rule.selectorText &&
            rule.selectorText.includes('vm-autocomplete-list') &&
            rule.selectorText.includes('::-webkit-scrollbar')
          ) {
            hasWebkitScrollbarRule = true;
          }
        }
      } catch {
        // Ignore cross-origin sheets if any
      }
    }

    let overlappingItems = 0;
    for (let i = 1; i < itemBoxes.length; i += 1) {
      if (itemBoxes[i].top < itemBoxes[i - 1].bottom - 1) {
        overlappingItems += 1;
      }
    }

    return {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      listBox: {
        left: Math.round(listRect.left),
        right: Math.round(listRect.right),
        top: Math.round(listRect.top),
        bottom: Math.round(listRect.bottom),
        width: Math.round(listRect.width),
        height: Math.round(listRect.height),
      },
      scrollWidth: list.scrollWidth,
      clientWidth: list.clientWidth,
      scrollbarWidthProp: listCs.scrollbarWidth ?? 'auto',
      hasWebkitScrollbarRule,
      itemCount: itemBoxes.length,
      minItemHeight: itemBoxes.length > 0 ? Math.min(...itemBoxes.map((b) => b.height)) : 0,
      minRightPadding: itemBoxes.length > 0 ? Math.min(...itemBoxes.map((b) => b.paddingRight)) : 0,
      overlappingItems,
    };
  });

  if (!acMetrics) {
    failures.push(`[${name}] .vm-autocomplete-list did not render for 'Thái'`);
  } else {
    if (acMetrics.listBox.left < 0 || acMetrics.listBox.right > acMetrics.innerWidth) {
      failures.push(`[${name}] .vm-autocomplete-list overflows horizontally: ${JSON.stringify(acMetrics.listBox)}`);
    }
    if (acMetrics.scrollWidth > acMetrics.clientWidth) {
      failures.push(
        `[${name}] .vm-autocomplete-list horizontal scroll (${acMetrics.scrollWidth} > ${acMetrics.clientWidth})`,
      );
    }
    if (acMetrics.scrollbarWidthProp === 'auto' && !acMetrics.hasWebkitScrollbarRule) {
      failures.push(
        `[${name}] .vm-autocomplete-list missing custom scrollbar styling (scrollbar-width=${acMetrics.scrollbarWidthProp})`,
      );
    }
    if (acMetrics.itemCount < 1 || acMetrics.minItemHeight < MIN_TARGET_PX || acMetrics.overlappingItems > 0) {
      failures.push(`[${name}] .vm-autocomplete-list item spacing/target invalid: ${JSON.stringify(acMetrics)}`);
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

  const dateErrorVisible = await page.locator('#vm-date-error').isVisible().catch(() => false);
  if (dateErrorVisible) {
    const errText = await page.locator('#vm-date-error').textContent();
    failures.push(`[${name}] Unexpected #vm-date-error for valid 31/08/2006 01:45: ${errText}`);
  }

  return acMetrics;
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

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        telemetry.consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      telemetry.pageErrors.push(err.message);
    });
    page.on('requestfailed', (req) => {
      const url = req.url();
      const errText = req.failure()?.errorText ?? 'failed';
      if (!url.startsWith(`${targetOrigin}/`) && url !== targetOrigin) return;
      if (errText === 'net::ERR_ABORTED' && url.startsWith(`${targetOrigin}/api/`)) return;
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
      return {
        width,
        height,
        httpStatus,
        loadedFonts: [],
        telemetry,
        step1: null,
        step2: null,
        donateModal: null,
        step3: null,
        posterModal: null,
      };
    }

    await waitForSettledUI(page);

    const loadedFonts = await collectLoadedFonts(page);
    const missingFonts = REQUIRED_LOCAL_FONTS.filter(
      (reqFont) => !loadedFonts.some((fam) => fam.toLowerCase().includes(reqFont.toLowerCase())),
    );
    if (missingFonts.length > 0) {
      failures.push(`[${name}] Missing local @fontsource fonts: ${missingFonts.join(', ')}`);
    }

    // --- Threshold (Sảnh Thiên Thời) Dark + Light Audit ---
    const headerBox = await page.locator('header.vm-header').first().boundingBox();
    const headerHeightPx = headerBox ? Math.round(headerBox.height * 10) / 10 : null;
    if (headerHeightPx === null) {
      failures.push(`[${name}] Missing header.vm-header`);
    } else if (name === 'mobile' && headerHeightPx > 140) {
      failures.push(`[${name}] header.vm-header height ${headerHeightPx}px exceeds 140px mobile limit`);
    }

    const thresholdBtn = page.locator('#vm-open-calibration-btn').first();
    const hasThreshold = (await thresholdBtn.count()) > 0 && (await thresholdBtn.isVisible());
    if (!hasThreshold) {
      failures.push(`[${name}] Missing Sảnh Thiên Thời 3D threshold CTA (#vm-open-calibration-btn) on root load`);
    } else {
      for (const themeId of ['son-mai', 'hoang-giay']) {
        if (themeId === 'hoang-giay') {
          await verifyThemeSwitchAndColors(page, `${name}/threshold`, '.vm-threshold-almanac', 'hoang-giay', failures);
        }
        const tCanvas = await checkCanvasPresence(page);
        if (!tCanvas.visible) {
          failures.push(`[${name}] Threshold (${themeId}) 3D canvas/fallback missing: ${JSON.stringify(tCanvas)}`);
        }
        const tLayout = await inspectLayoutAndTargets(page);
        if (tLayout.overflowPx > 0) {
          failures.push(`[${name}] Threshold (${themeId}) horizontal overflow: ${tLayout.overflowPx}px`);
        }
        if (tLayout.undersizedControls.length > 0) {
          failures.push(
            `[${name}] Threshold (${themeId}) undersized controls: ${JSON.stringify(tLayout.undersizedControls)}`,
          );
        }
        const tCopy = await inspectDefaultCopy(page);
        if (tCopy.jargonHits.length > 0) {
          failures.push(`[${name}] Threshold (${themeId}) jargon hits: ${tCopy.jargonHits.join(', ')}`);
        }
        const tAxe = await runAxeAudit(page);
        if (tAxe.length > 0) {
          failures.push(`[${name}] Threshold (${themeId}) Axe AA violations: ${JSON.stringify(tAxe)}`);
        }
      }
      const backToDark = await switchGlobalTheme(page, 'son-mai');
      if (!backToDark.switched || backToDark.afterDataTheme !== 'son-mai') {
        failures.push(`[${name}/threshold] Failed to switch theme back to 'son-mai': ${JSON.stringify(backToDark)}`);
      }
      await thresholdBtn.click();
      await page.locator('#step1-form-heading').first().waitFor({ state: 'visible', timeout: 5000 });
      await waitForSettledUI(page);
    }

    // --- Step 1 Calibration Tray ---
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
    const footerDonateVisible =
      (await footerDonateBtn.count()) > 0 && (await footerDonateBtn.isVisible());
    const footerDonateBox = footerDonateVisible ? await footerDonateBtn.boundingBox() : null;
    const footerDonateSize = footerDonateBox
      ? {
          width: Math.round(footerDonateBox.width * 10) / 10,
          height: Math.round(footerDonateBox.height * 10) / 10,
        }
      : null;
    if (
      !footerDonateVisible ||
      !footerDonateBox ||
      footerDonateBox.width < MIN_TARGET_PX ||
      footerDonateBox.height < MIN_TARGET_PX
    ) {
      failures.push(
        `[${name}] Footer [data-testid="donate-trigger"] missing or < 44x44px (${JSON.stringify(footerDonateSize)})`,
      );
    }

    const initialFullName = await page.locator('#vm-fullname').inputValue();
    if (initialFullName !== '') {
      failures.push(`[${name}] Step 1 #vm-fullname must start empty, found '${initialFullName}'`);
    }

    const autocompleteMetrics = await auditLocationAutocompleteAndDateTime(page, name, failures);

    const step1Themes = {};
    for (const themeId of ['son-mai', 'hoang-giay']) {
      if (themeId === 'hoang-giay') {
        await verifyThemeSwitchAndColors(page, `${name}/step1`, '.vm-ritual-tray', 'hoang-giay', failures);
      }
      const layout = await inspectLayoutAndTargets(page);
      if (layout.overflowPx > 0) {
        failures.push(`[${name}] Step 1 (${themeId}) horizontal overflow: ${layout.overflowPx}px`);
      }
      if (layout.undersizedControls.length > 0) {
        failures.push(
          `[${name}] Step 1 (${themeId}) undersized controls: ${JSON.stringify(layout.undersizedControls)}`,
        );
      }
      const copy = await inspectDefaultCopy(page);
      if (copy.jargonHits.length > 0) {
        failures.push(`[${name}] Step 1 (${themeId}) jargon hits: ${copy.jargonHits.join(', ')}`);
      }
      if (copy.emojiHits.length > 0) {
        failures.push(`[${name}] Step 1 (${themeId}) emoji hits: ${copy.emojiHits.join(', ')}`);
      }
      if (copy.paywallHits.length > 0) {
        failures.push(`[${name}] Step 1 (${themeId}) paywall hits: ${copy.paywallHits.join(', ')}`);
      }
      const axe = await runAxeAudit(page);
      if (axe.length > 0) {
        failures.push(`[${name}] Step 1 (${themeId}) Axe AA violations: ${JSON.stringify(axe)}`);
      }
      step1Themes[themeId] = {
        overflowPx: layout.overflowPx,
        undersizedCount: layout.undersizedControls.length,
        axeCount: axe.length,
      };
    }

    // --- Donate Modal in BOTH Themes (currently hoang-giay, then son-mai) ---
    const donateThemes = {};
    for (const themeId of ['hoang-giay', 'son-mai']) {
      if (themeId === 'son-mai') {
        await verifyThemeSwitchAndColors(page, `${name}/pre-donate`, '.vm-ritual-tray', 'son-mai', failures);
      }
      await footerDonateBtn.click();
      const donateDialog = page.locator('[role="dialog"][aria-labelledby="donate-section-heading"]').first();
      await donateDialog.waitFor({ state: 'visible', timeout: 5000 });
      await waitForSettledUI(page);

      const modalSnap = await readThemeSnapshot(page, '[role="dialog"] .vm-modal-sheet');
      const modalVietQr = await checkVietQrContainer(donateDialog, page);
      assertVietQrResult(modalVietQr, `${name}/donate-modal-${themeId}`, failures);

      const modalCopy = await inspectDefaultCopy(page);
      if (modalCopy.jargonHits.length > 0) {
        failures.push(`[${name}] Donate modal (${themeId}) jargon hits: ${modalCopy.jargonHits.join(', ')}`);
      }
      const modalAxe = await runAxeAudit(page);
      if (modalAxe.length > 0) {
        failures.push(`[${name}] Donate modal (${themeId}) Axe AA violations: ${JSON.stringify(modalAxe)}`);
      }

      donateThemes[themeId] = { vietQr: modalVietQr, axeCount: modalAxe.length, colors: modalSnap };

      const closeModalBtn = donateDialog
        .locator('button[aria-label="Đóng cửa sổ ủng hộ"], button:has-text("Đóng")')
        .first();
      await closeModalBtn.click();
      await donateDialog.waitFor({ state: 'detached', timeout: 5000 });
      await waitForSettledUI(page);
    }

    // --- Step 2 Rectification in BOTH Themes ---
    const step2Trigger = page
      .locator('section[aria-labelledby="step1-form-heading"] button')
      .filter({ hasText: 'Chưa chắc giờ sinh? Kiểm tra lại' })
      .first();
    await step2Trigger.click();
    await page.locator('#step2-question-heading').first().waitFor({ state: 'visible', timeout: 10_000 });
    await waitForSettledUI(page);

    const step2Themes = {};
    for (const themeId of ['son-mai', 'hoang-giay']) {
      if (themeId === 'hoang-giay') {
        await verifyThemeSwitchAndColors(
          page,
          `${name}/step2`,
          'section[aria-labelledby="step2-question-heading"]',
          'hoang-giay',
          failures,
        );
      }
      const canvas2 = await checkCanvasPresence(page);
      if (!canvas2.visible) {
        failures.push(`[${name}] Step 2 (${themeId}) 3D canvas/fallback missing`);
      }
      const layout2 = await inspectLayoutAndTargets(page);
      if (layout2.overflowPx > 0) {
        failures.push(`[${name}] Step 2 (${themeId}) horizontal overflow: ${layout2.overflowPx}px`);
      }
      const copy2 = await inspectDefaultCopy(page);
      if (copy2.jargonHits.length > 0) {
        failures.push(`[${name}] Step 2 (${themeId}) jargon hits: ${copy2.jargonHits.join(', ')}`);
      }
      const axe2 = await runAxeAudit(page);
      if (axe2.length > 0) {
        failures.push(`[${name}] Step 2 (${themeId}) Axe AA violations: ${JSON.stringify(axe2)}`);
      }
      step2Themes[themeId] = { overflowPx: layout2.overflowPx, axeCount: axe2.length };
    }

    // Proceed from Step 2 -> Step 3
    const step2BackToDark = await switchGlobalTheme(page, 'son-mai');
    if (!step2BackToDark.switched || step2BackToDark.afterDataTheme !== 'son-mai') {
      failures.push(`[${name}/step2] Failed to switch theme back to 'son-mai': ${JSON.stringify(step2BackToDark)}`);
    }
    const skipBtn = page
      .locator('section[aria-labelledby="step2-question-heading"] button')
      .filter({ hasText: /Bỏ qua, tôi đã chắc chắn giờ sinh/i })
      .first();
    if ((await skipBtn.count()) > 0 && (await skipBtn.isVisible())) {
      await skipBtn.click();
      await waitForSettledUI(page);
    }
    const proceedBtn = page
      .locator('section[aria-labelledby="step2-question-heading"] button.vm-btn-primary')
      .filter({ hasText: /Xem lá số/i })
      .first();
    if ((await proceedBtn.count()) > 0 && (await proceedBtn.isVisible())) {
      await proceedBtn.click();
    } else {
      await page.locator('nav.vm-stepper button', { hasText: 'Luận giải' }).first().click();
    }

    await page.locator('#step3-synthesis-heading').first().waitFor({ state: 'visible', timeout: 10_000 });
    await page.locator('section.vm-exec-summary').first().waitFor({ state: 'visible', timeout: 10_000 });
    await waitForSettledUI(page);

    // --- Step 3 Checks in BOTH Themes ---
    const svgNodes = page.locator('svg[viewBox="0 0 640 640"] [role="button"]');
    const svgPalaceButtonCount = await svgNodes.count();
    const undersizedSvgButtons = [];
    if (svgPalaceButtonCount !== 12) {
      failures.push(`[${name}] Step 3 expected 12 SVG [role="button"] wedges, found ${svgPalaceButtonCount}`);
    }
    for (let i = 0; i < svgPalaceButtonCount; i += 1) {
      const node = svgNodes.nth(i);
      const box = await node.boundingBox();
      if (!box || box.width < MIN_TARGET_PX || box.height < MIN_TARGET_PX) {
        undersizedSvgButtons.push({
          index: i,
          label: await node.getAttribute('aria-label'),
          width: box ? Math.round(box.width * 10) / 10 : 0,
          height: box ? Math.round(box.height * 10) / 10 : 0,
        });
      }
    }
    if (undersizedSvgButtons.length > 0) {
      failures.push(`[${name}] Step 3 undersized SVG wedges: ${JSON.stringify(undersizedSvgButtons)}`);
    }

    let wedgeClickResponded = false;
    if (svgPalaceButtonCount > 0) {
      const testWedge = svgNodes.nth(1);
      const wedgeLabel = (await testWedge.getAttribute('aria-label')) ?? '';
      await testWedge.click();
      await waitForSettledUI(page);
      const branchMatch = /tại\s+(.+)$/.exec(wedgeLabel);
      const ringSectionText =
        (await page.locator('svg[viewBox="0 0 640 640"]').locator('..').locator('..').textContent()) ?? '';
      wedgeClickResponded = branchMatch
        ? ringSectionText.includes(`(${branchMatch[1]})`) || ringSectionText.includes(branchMatch[1])
        : true;
      if (!wedgeClickResponded) {
        failures.push(`[${name}] Step 3 wedge click on '${wedgeLabel}' did not update summary readout`);
      }
    }

    const step3Themes = {};
    const posterThemes = {};
    for (const themeId of ['son-mai', 'hoang-giay']) {
      if (themeId === 'hoang-giay') {
        await verifyThemeSwitchAndColors(
          page,
          `${name}/step3`,
          '.vm-sac-phong-shell .vm-card',
          'hoang-giay',
          failures,
        );
      }
      const canvas3 = await checkCanvasPresence(page);
      if (!canvas3.visible) {
        failures.push(`[${name}] Step 3 (${themeId}) 3D canvas/fallback missing`);
      }

      const inlineDonateCard = page
        .locator('section.vm-donate-card')
        .first();
      const inlineVietQr =
        (await inlineDonateCard.count()) > 0
          ? await checkVietQrContainer(inlineDonateCard, page)
          : { present: false };
      assertVietQrResult(inlineVietQr, `${name}/step3-inline-vietqr-${themeId}`, failures);

      const layout3 = await inspectLayoutAndTargets(page);
      if (layout3.overflowPx > 0) {
        failures.push(`[${name}] Step 3 (${themeId}) horizontal overflow: ${layout3.overflowPx}px`);
      }
      if (layout3.undersizedControls.length > 0) {
        failures.push(
          `[${name}] Step 3 (${themeId}) undersized controls: ${JSON.stringify(layout3.undersizedControls)}`,
        );
      }

      const copy3 = await inspectDefaultCopy(page);
      if (copy3.jargonHits.length > 0) {
        failures.push(`[${name}] Step 3 (${themeId}) jargon hits: ${copy3.jargonHits.join(', ')}`);
      }
      if (copy3.emojiHits.length > 0) {
        failures.push(`[${name}] Step 3 (${themeId}) emoji hits: ${copy3.emojiHits.join(', ')}`);
      }
      if (copy3.paywallHits.length > 0) {
        failures.push(`[${name}] Step 3 (${themeId}) paywall hits: ${copy3.paywallHits.join(', ')}`);
      }

      const axe3 = await runAxeAudit(page);
      if (axe3.length > 0) {
        failures.push(`[${name}] Step 3 (${themeId}) Axe AA violations: ${JSON.stringify(axe3)}`);
      }
      step3Themes[themeId] = {
        vietQr: inlineVietQr,
        overflowPx: layout3.overflowPx,
        axeCount: axe3.length,
      };

      // Poster Modal Audit in current theme (header button on desktop or mobile utility menu / Step 3 bar)
      const headerPosterBtn = page.locator('header.vm-header button[aria-label="Lưu ảnh"]').first();
      if ((await headerPosterBtn.count()) > 0 && (await headerPosterBtn.isVisible())) {
        await headerPosterBtn.click();
      } else {
        const mobileMenuBtn = page.locator('[data-testid="mobile-menu-trigger"]').first();
        if ((await mobileMenuBtn.count()) > 0 && (await mobileMenuBtn.isVisible())) {
          await mobileMenuBtn.click();
          await page.locator('#vm-mobile-menu-popover button:has-text("Lưu ảnh")').first().click();
        } else {
          await page.locator('button:has-text("Lưu ảnh"):visible').first().click();
        }
      }
      const posterDialog = page.locator('[role="dialog"]').last();
      await posterDialog.waitFor({ state: 'visible', timeout: 5000 });
      await waitForSettledUI(page);
      const posterAxe = await runAxeAudit(page);
      if (posterAxe.length > 0) {
        failures.push(`[${name}] Poster modal (${themeId}) Axe AA violations: ${JSON.stringify(posterAxe)}`);
      }
      posterThemes[themeId] = { axeCount: posterAxe.length };
      const closePosterBtn = posterDialog
        .locator('button[aria-label*="Đóng"], button:has-text("Đóng")')
        .first();
      if ((await closePosterBtn.count()) > 0 && (await closePosterBtn.isVisible())) {
        await closePosterBtn.click();
      } else {
        await page.keyboard.press('Escape');
      }
      try {
        await posterDialog.waitFor({ state: 'detached', timeout: 5000 });
      } catch {
        await page.keyboard.press('Escape');
        await posterDialog.waitFor({ state: 'detached', timeout: 5000 });
      }
      await waitForSettledUI(page);
    }

    // --- Audio Play/Mute Toggle Audit ---
    const audioBtn = page.locator('button[aria-label*="Âm thanh tĩnh thất"]').first();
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
      failures.push(
        `[${name}] Audio toggle state mismatch: pressed(${initialPressed}->${onPressed}->${offPressed}), storage(${onStorage}->${offStorage})`,
      );
    }

    if (telemetry.consoleErrors.length > 0) {
      failures.push(`[${name}] Console errors: ${telemetry.consoleErrors.join(' | ')}`);
    }
    if (telemetry.pageErrors.length > 0) {
      failures.push(`[${name}] Uncaught page errors: ${telemetry.pageErrors.join(' | ')}`);
    }
    if (telemetry.failedRequests.length > 0) {
      failures.push(`[${name}] Failed requests: ${telemetry.failedRequests.join(' | ')}`);
    }
    if (telemetry.httpErrors.length > 0) {
      failures.push(`[${name}] Origin HTTP >= 400 responses: ${telemetry.httpErrors.join(' | ')}`);
    }
    if (telemetry.externalFontAttempts.length > 0) {
      failures.push(
        `[${name}] External Google Font requests attempted: ${telemetry.externalFontAttempts.join(', ')}`,
      );
    }
    if (telemetry.externalRequests.length > 0) {
      failures.push(
        `[${name}] Non-same-origin external requests attempted: ${telemetry.externalRequests.join(', ')}`,
      );
    }

    return {
      width,
      height,
      httpStatus,
      loadedFonts,
      telemetry,
      step1: {
        headerHeightPx,
        step1FormHeadingY,
        primaryCtaVisible: ctaVisible,
        primaryCtaBottomY,
        footerDonateTriggerVisible: footerDonateVisible,
        footerDonateSize,
        autocomplete: autocompleteMetrics,
        themes: step1Themes,
      },
      donateModal: donateThemes,
      step2: step2Themes,
      step3: {
        svgPalaceButtonCount,
        undersizedSvgButtons,
        wedgeClickResponded,
        themes: step3Themes,
      },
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
  let vietQrAssetCheck = {
    url: `${targetOrigin}/donate/mb-vietqr.jpg`,
    status: null,
    contentType: null,
    ok: false,
  };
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
        failures.push(
          `VietQR asset check failed (${vietQrAssetCheck.status}, ${vietQrAssetCheck.contentType}) at ${vietQrAssetCheck.url}`,
        );
      }
    } catch (err) {
      failures.push(
        `VietQR asset fetch failed at ${vietQrAssetCheck.url}: ${err instanceof Error ? err.message : String(err)}`,
      );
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
      rateLimitAudit = await auditRateLimit(targetOrigin, failures);
    }
  } catch (err) {
    failures.push(`Audit execution error: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    if (browser) {
      try {
        await browser.close();
      } catch {
        // Ignore browser teardown errors so serve-e2e cleanup always runs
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
    console.log(
      `VietQR Asset: HTTP ${vietQrAssetCheck.status ?? 'ERR'} (${vietQrAssetCheck.contentType ?? 'unknown'})`,
    );
    for (const vpName of ['mobile', 'desktop']) {
      const vp = report.viewports[vpName];
      if (!vp) continue;
      if (!vp.step1 || !vp.step3) {
        console.log(`- ${vpName} (${vp.width}x${vp.height}): HTTP=${vp.httpStatus} (aborted early)`);
        continue;
      }
      console.log(
        `- ${vpName} (${vp.width}x${vp.height}): HTTP=${vp.httpStatus}, header=${vp.step1.headerHeightPx}px, svgNodes=${vp.step3.svgPalaceButtonCount}, audio=${vp.audio?.onPressed}/${vp.audio?.offPressed}`,
      );
    }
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
