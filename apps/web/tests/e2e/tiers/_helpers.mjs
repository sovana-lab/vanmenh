import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const E2E_DIR = path.resolve(__dirname, '..');
export const WEB_DIR = path.resolve(E2E_DIR, '../..');
export const REPO_ROOT = path.resolve(WEB_DIR, '../..');
export const SERVE_E2E_SCRIPT = path.join(WEB_DIR, 'scripts', 'serve-e2e.mjs');
export const DIST_DIR = path.join(WEB_DIR, 'dist');
export const ASSETS_DIR = path.join(DIST_DIR, 'assets');
export const PRINT_DOSSIER_SELECTOR = '[data-testid="print-full-dossier"], .vm-print-dossier';
const PRINT_DOSSIER_NOT_CLAUSE =
  ':not([data-testid="print-full-dossier"], [data-testid="print-full-dossier"] *, .vm-print-dossier, .vm-print-dossier *)';

export function splitCssSelectorList(selector) {
  const parts = [];
  let current = '';
  let bracketDepth = 0;
  let parenDepth = 0;
  let quote = null;
  for (let i = 0; i < selector.length; i += 1) {
    const ch = selector[i];
    if (quote) {
      current += ch;
      if (ch === quote && selector[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '[') bracketDepth += 1;
    else if (ch === ']' && bracketDepth > 0) bracketDepth -= 1;
    else if (ch === '(') parenDepth += 1;
    else if (ch === ')' && parenDepth > 0) parenDepth -= 1;
    if (ch === ',' && bracketDepth === 0 && parenDepth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

export function screenScopeCss(selector, { visibleOnly = true } = {}) {
  return splitCssSelectorList(selector)
    .map((part) => {
      const clean = part.replace(/:visible\b/g, '').trim();
      const nonPrint = `${clean}${PRINT_DOSSIER_NOT_CLAUSE}`;
      return visibleOnly ? `${nonPrint}:visible` : nonPrint;
    })
    .join(', ');
}

export function visibleScreenLocator(pageOrLocator, selector) {
  return pageOrLocator.locator(screenScopeCss(selector, { visibleOnly: true }));
}

export function nonPrintScreenLocator(pageOrLocator, selector) {
  return pageOrLocator.locator(screenScopeCss(selector, { visibleOnly: false }));
}

export function nonPrintVisibleFilter(page) {
  return page.locator(`${PRINT_DOSSIER_NOT_CLAUSE}:visible`);
}

export const DEMO_PROFILE_HASH =
  '#name=Minh+Qu%C3%A2n&g=male&y=2006&m=9&d=2&h=1&min=30&calin=solar&hmode=EXACT_TIME&twin=SANG&loc=%C4%90%C3%A0+N%E1%BA%B5ng&dest=H%C3%A0+N%E1%BB%99i&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=1&step=3&realm=tu-vi';

export const DEMO_BIRTH_INPUT = {
  name: 'Minh Quân',
  gender: 'male',
  year: 2006,
  month: 9,
  day: 2,
  hour: 1,
  minute: 30,
  calendarMode: 'VN_HISTORICAL',
  leapMonthPolicy: 'keep',
  lateZiPolicy: 'next-day',
  birthLocation: 'Đà Nẵng',
  currentLocation: 'Hà Nội',
  activeSilo: 'nam-phai',
  targetYear: 2026,
  birthTimeMode: 'EXACT_TIME',
  twinPosition: 'SANG',
  hospitalVerifiedHour: true,
  lockedShichenBranch: null,
};

export const ORDERED_GRID_BRANCHES = [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11];
export const GRID_POS_BY_BRANCH = [
  [3, 4], [2, 4], [1, 4], [1, 3], [1, 2], [1, 1],
  [2, 1], [3, 1], [4, 1], [4, 2], [4, 3], [4, 4],
];

export function branchCenterCoords(branchIndex) {
  const [col, row] = GRID_POS_BY_BRANCH[branchIndex];
  const x = col === 1 ? 100 : col === 4 ? 300 : (col - 0.5) * 100;
  const y = row === 1 ? 100 : row === 4 ? 300 : (row - 0.5) * 100;
  return [x, y];
}

export const CHI_LEAK_REGEX =
  /(?<![\p{L}\p{N}_])(Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi|Dương chi|Âm chi)(?![\p{L}\p{N}_])/u;

export const FORBIDDEN_DEFAULT_JARGON = [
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

export const FORBIDDEN_STEP2_JARGON = ['shannon', 'bits', 'bps'];
export const FORBIDDEN_IMAGE_MODAL_JARGON = ['retina', 'vector gốc'];
export const FORBIDDEN_EMOJIS = /[\u{1F52E}\u{2728}\u{26A1}\u{1F52C}\u{1F680}\u{1F4A1}]/u;
export const FORBIDDEN_PAYWALL_PATTERNS =
  /mua gói|nâng cấp pro|trả phí để mở|mở khóa vip|subscription/i;

export const FORBIDDEN_BUNDLE_CHUNKS = [
  /vanmenh-kb-/i,
  /vanmenh-rect-bank/i,
  /ephemeris_1900_2100/i,
  /sovana-engine/i,
  /vn_bi_temporal_geo/i,
  /vn_tz_regimes/i,
  /(?:^|[-_/])three(?:[-_.]|$)/i,
  /react-three/i,
];

export const FORBIDDEN_BUNDLE_IDENTIFIERS = [
  '@vanmenh/kb',
  'vanmenh-rect-bank',
  'ephemeris_1900_2100.bin',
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

export function resolveChromiumExecutable() {
  for (const envPath of [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    process.env.CHROME_EXECUTABLE,
  ]) {
    if (envPath && isExecutableFile(envPath)) {
      return envPath;
    }
  }

  try {
    const defaultExe = chromium.executablePath();
    if (defaultExe && isExecutableFile(defaultExe)) {
      return defaultExe;
    }
  } catch {
    // Fall back to Playwright cache & system Chromium probe below
  }

  const defaultCacheRoot =
    process.platform === 'win32'
      ? path.join(
          process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'),
          'ms-playwright',
        )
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
        const candidates = [
          path.join(cacheRoot, dir, 'chrome-win64', 'chrome.exe'),
          path.join(cacheRoot, dir, 'chrome-linux64', 'chrome'),
          path.join(cacheRoot, dir, 'chrome-linux', 'chrome'),
          path.join(
            cacheRoot,
            dir,
            'chrome-mac-arm64',
            'Google Chrome for Testing.app',
            'Contents',
            'MacOS',
            'Google Chrome for Testing',
          ),
          path.join(
            cacheRoot,
            dir,
            'chrome-mac',
            'Google Chrome for Testing.app',
            'Contents',
            'MacOS',
            'Google Chrome for Testing',
          ),
        ];
        for (const exe of candidates) {
          if (isExecutableFile(exe)) return exe;
        }
      }
      if (dir.startsWith('chromium_headless_shell-')) {
        const shellCandidates = [
          path.join(cacheRoot, dir, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
          path.join(cacheRoot, dir, 'chrome-headless-shell-linux64', 'chrome-headless-shell'),
          path.join(cacheRoot, dir, 'chrome-headless-shell-linux', 'chrome-headless-shell'),
        ];
        for (const shellExe of shellCandidates) {
          if (isExecutableFile(shellExe)) return shellExe;
        }
      }
    }
  }

  for (const sysExe of [
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ]) {
    if (isExecutableFile(sysExe)) {
      return sysExe;
    }
  }

  return undefined;
}

export function killProcessTree(proc) {
  if (!proc || proc.pid === undefined || proc.exitCode !== null) return;
  if (process.platform === 'win32') {
    try {
      execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], {
        stdio: 'ignore',
      });
      return;
    } catch {
      // Fallback to proc.kill
    }
  }
  try {
    proc.kill('SIGTERM');
  } catch {
    // Ignore already exited
  }
}

export async function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        const { port } = addr;
        server.close(() => resolve(port));
      } else {
        server.close(() => reject(new Error('Failed to acquire ephemeral port')));
      }
    });
  });
}

export async function startServeE2E(port) {
  if (!fs.existsSync(SERVE_E2E_SCRIPT)) {
    throw new Error(
      `Missing ${SERVE_E2E_SCRIPT}. Build/M2 server script apps/web/scripts/serve-e2e.mjs is required for local E2E runs.`,
    );
  }
  const baseUrl = `http://127.0.0.1:${port}`;
  let logs = '';
  const proc = spawn(process.execPath, [SERVE_E2E_SCRIPT, '--port', String(port)], {
    cwd: REPO_ROOT,
    env: {
      ...process.env,
      PORT: String(port),
      E2E_PORT: String(port),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });
  proc.stdout?.on('data', (d) => {
    logs += d.toString();
  });
  proc.stderr?.on('data', (d) => {
    logs += d.toString();
  });

  const deadline = Date.now() + 25_000;
  while (Date.now() < deadline) {
    if (proc.exitCode !== null) {
      throw new Error(`serve-e2e.mjs exited early (${proc.exitCode}):\n${logs}`);
    }
    try {
      const res = await fetch(`${baseUrl}/api/health`, {
        signal: AbortSignal.timeout(2_000),
      });
      if (res.ok) {
        const json = await res.json().catch(() => null);
        if (json && json.ok === true) {
          return { proc, baseUrl, getLogs: () => logs };
        }
      }
    } catch {
      // Server still booting
    }
    await new Promise((r) => setTimeout(r, 200));
  }

  killProcessTree(proc);
  throw new Error(`Timed out waiting for ${baseUrl}/api/health\n${logs}`);
}

export async function resolveTarget(opts = {}) {
  const rawUrl = opts.url || process.env.E2E_BASE_URL || null;
  if (rawUrl) {
    const normalized = rawUrl.replace(/\/$/, '');
    let ok = false;
    let lastErr = '';
    try {
      const res = await fetch(`${normalized}/api/health`, {
        method: 'GET',
        signal: AbortSignal.timeout(5_000),
      });
      if (res.ok) {
        ok = true;
      } else {
        lastErr = `GET ${normalized}/api/health -> ${res.status}`;
      }
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
    }
    if (!ok) {
      try {
        const fallbackRes = await fetch(`${normalized}/`, {
          method: 'GET',
          signal: AbortSignal.timeout(5_000),
        });
        if (fallbackRes.ok) {
          ok = true;
        } else {
          lastErr = `GET ${normalized}/ -> ${fallbackRes.status}`;
        }
      } catch (err) {
        lastErr = err instanceof Error ? err.message : String(err);
      }
    }
    if (!ok) {
      throw new Error(`Target URL pre-flight failed (${normalized}): ${lastErr}`);
    }
    return {
      targetUrl: normalized,
      targetOrigin: new URL(normalized).origin,
      isLiveUrl: true,
      serverProc: null,
    };
  }

  const port = opts.port ?? (Number(process.env.E2E_PORT) || (await getAvailablePort()));
  const started = await startServeE2E(port);
  return {
    targetUrl: started.baseUrl,
    targetOrigin: new URL(started.baseUrl).origin,
    isLiveUrl: false,
    serverProc: started.proc,
  };
}

export async function createGuardedContext(browser, targetOrigin, options = {}) {
  const {
    allowHttpStatuses = [],
    ignoreHttpErrors = false,
    allowRequestFailedUrlPatterns = [],
    ignoreApiAborted = true,
    ...contextOptions
  } = options;
  const allowedStatusSet = new Set(allowHttpStatuses);

  const context = await browser.newContext({
    acceptDownloads: true,
    permissions: ['clipboard-read', 'clipboard-write'],
    ...contextOptions,
  });

  const externalFontAttempts = [];
  const externalOtherAttempts = [];
  const consoleErrors = [];
  const pageErrors = [];
  const failedLocalRequests = [];
  const httpErrorResponses = [];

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
      externalFontAttempts.push(url);
    } else {
      externalOtherAttempts.push(url);
    }
    await route.abort();
  });

  const attachPageTelemetry = (page) => {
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
      if (msg.type() === 'error') {
        const text = msg.text();
        if (ignoreHttpErrors && text.includes('status of')) return;
        consoleErrors.push(text);
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('requestfailed', (req) => {
      const url = req.url();
      if (url.startsWith(targetOrigin)) {
        const errorText = req.failure()?.errorText ?? 'failed';
        let pathname = '';
        try {
          pathname = new URL(url).pathname;
        } catch {
          pathname = '';
        }
        const isSameOriginApiAbort =
          ignoreApiAborted &&
          errorText.includes('ERR_ABORTED') &&
          url.startsWith(`${targetOrigin}/api/`);
        const isExplicitReloadFaviconAbort =
          explicitReloadActive &&
          errorText.includes('ERR_ABORTED') &&
          pathname === '/brand/vanmenh-mark.svg';
        const isAllowedAbort = allowRequestFailedUrlPatterns.some((pat) =>
          pat instanceof RegExp ? pat.test(url) : url.includes(pat),
        );
        if (!isSameOriginApiAbort && !isExplicitReloadFaviconAbort && !isAllowedAbort) {
          failedLocalRequests.push(`${url}: ${errorText}`);
        }
      }
    });
    page.on('response', (res) => {
      const url = res.url();
      const status = res.status();
      if (url.startsWith(targetOrigin) && status >= 400) {
        if (!ignoreHttpErrors && !allowedStatusSet.has(status)) {
          httpErrorResponses.push(`${status} ${url}`);
        }
      }
    });
  };

  const assertClean = (label) => {
    assert.deepEqual(
      externalFontAttempts,
      [],
      `${label}: unexpected external font requests: ${externalFontAttempts.join(', ')}`,
    );
    assert.deepEqual(
      externalOtherAttempts,
      [],
      `${label}: unexpected external network requests: ${externalOtherAttempts.join(', ')}`,
    );
    assert.deepEqual(
      consoleErrors,
      [],
      `${label}: console.error detected: ${consoleErrors.join(' | ')}`,
    );
    assert.deepEqual(
      pageErrors,
      [],
      `${label}: uncaught pageerror detected: ${pageErrors.join(' | ')}`,
    );
    assert.deepEqual(
      failedLocalRequests,
      [],
      `${label}: failed local requests: ${failedLocalRequests.join(' | ')}`,
    );
    assert.deepEqual(
      httpErrorResponses,
      [],
      `${label}: unexpected HTTP >= 400 responses: ${httpErrorResponses.join(' | ')}`,
    );
  };

  return {
    context,
    attachPageTelemetry,
    assertClean,
    telemetry: {
      externalFontAttempts,
      externalOtherAttempts,
      consoleErrors,
      pageErrors,
      failedLocalRequests,
      httpErrorResponses,
    },
  };
}

export async function createSession(ctxEnv, viewport = { width: 1440, height: 900 }, extraOpts = {}) {
  const guarded = await createGuardedContext(ctxEnv.browser, ctxEnv.targetOrigin, {
    viewport,
    ...extraOpts,
  });
  const page = await guarded.context.newPage();
  guarded.attachPageTelemetry(page);
  return {
    ...guarded,
    page,
    close: () => guarded.context.close(),
  };
}

export async function waitForLoadedFonts(page, { requireSacPhong = false, requireClassical = false } = {}) {
  if (requireClassical) {
    await page.waitForFunction(() =>
      [...document.fonts].some((f) => f.family.toLowerCase().includes('chiron sung hk variable')),
      null, { timeout: 10_000 },
    );
    await page.evaluate(() => document.fonts.load('16px "Chiron Sung HK Variable"', '易'));
  }
  const fontState = await page.evaluate(async () => {
    await document.fonts.ready;
    const all = Array.from(document.fonts);
    const loaded = Array.from(
      new Set(
        all
          .filter((f) => f.status === 'loaded')
          .map((f) => f.family.replace(/^['"]|['"]$/g, '')),
      ),
    );
    const declared = Array.from(
      new Set(all.map((f) => f.family.replace(/^['"]|['"]$/g, ''))),
    );
    return { loaded, declared };
  });

  const requiredFonts = requireClassical ? ['Be Vietnam Pro', 'Chiron Sung HK Variable'] : ['Be Vietnam Pro'];
  for (const required of requiredFonts) {
    assert.ok(
      fontState.loaded.some((fam) => fam.toLowerCase().includes(required.toLowerCase())),
      `Expected local font '${required}' to load, got loaded=[${fontState.loaded.join(', ')}]`,
    );
  }
  assert.ok(
    fontState.declared.some((fam) => fam.toLowerCase().includes('lxgw wenkai tc')),
    `Expected 'LXGW WenKai TC' @font-face declaration, got declared=[${fontState.declared.join(', ')}]`,
  );
  if (requireSacPhong) {
    assert.ok(
      fontState.loaded.some((fam) => fam.toLowerCase().includes('lxgw wenkai tc')),
      `Expected 'LXGW WenKai TC' to finish loading when poster/sắc-phong font is active, got loaded=[${fontState.loaded.join(', ')}]`,
    );
  }
  return fontState.loaded;
}

export async function assertStateLayoutAndAxe(
  page,
  label,
  { checkTouchTargets = true, skipSvgTargets = false } = {},
) {
  await page.waitForFunction(
    () => {
      const isAncestorHidden = (el) => {
        for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
          const style = window.getComputedStyle(cur);
          if (style.display === 'none' || style.visibility === 'hidden') return true;
        }
        return false;
      };
      const animated = document.querySelectorAll(
        'main#top > div, .vm-expert-card, .vm-parchment-sheet, .vm-seal-stamp, .vm-modal-sheet, [role="dialog"], [role="tabpanel"], .vm-palace-drawer, .vm-xray-drawer',
      );
      for (const el of animated) {
        if (el.closest('[data-testid="print-full-dossier"], .vm-print-dossier')) continue;
        if (isAncestorHidden(el)) continue;
        if (Number(window.getComputedStyle(el).opacity) < 0.99) {
          return false;
        }
      }
      return true;
    },
    null,
    { timeout: 4_000 },
  );

  const layout = await page.evaluate(
    ({ shouldCheckTargets, skipSvg }) => {
      const isAncestorHidden = (el) => {
        for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
          const style = window.getComputedStyle(cur);
          if (style.display === 'none' || style.visibility === 'hidden') return true;
        }
        return false;
      };
      const overflowPx = document.documentElement.scrollWidth - window.innerWidth;
      const undersized = [];
      if (shouldCheckTargets) {
        const selector = skipSvg
          ? 'button, input, select, textarea, summary, [role="tab"], [role="button"], a[href]'
          : 'button, input, select, textarea, summary, [role="tab"], [role="button"], a[href], svg a, svg button';
        const controls = document.querySelectorAll(selector);
        for (const el of controls) {
          if (skipSvg && el.closest('svg')) continue;
          if (isAncestorHidden(el)) continue;
          if (el.tagName === 'INPUT' && el.getAttribute('type') === 'checkbox') {
            const parentLabel = el.closest('label');
            if (parentLabel) {
              const lRect = parentLabel.getBoundingClientRect();
              if (lRect.width >= 43.5 && lRect.height >= 43.5) continue;
            }
          }
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;
          if (rect.width < 43.5 || rect.height < 43.5) {
            undersized.push({
              tag: el.tagName,
              text: (el.textContent || el.getAttribute('aria-label') || el.id || '')
                .trim()
                .slice(0, 40),
              w: Math.round(rect.width * 10) / 10,
              h: Math.round(rect.height * 10) / 10,
            });
          }
        }
      }
      return {
        overflowPx,
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        undersized,
      };
    },
    { shouldCheckTargets: checkTouchTargets, skipSvg: skipSvgTargets },
  );

  assert.ok(
    layout.overflowPx <= 0,
    `${label}: horizontal overflow detected (${layout.scrollWidth} > ${layout.innerWidth})`,
  );
  assert.deepEqual(
    layout.undersized,
    [],
    `${label}: interactive controls < 43.5x43.5px: ${JSON.stringify(layout.undersized)}`,
  );

  const axeRes = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  const seriousOrCritical = axeRes.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );
  assert.deepEqual(
    seriousOrCritical,
    [],
    `${label}: WCAG AA critical/serious violations: ${JSON.stringify(
      seriousOrCritical.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.map((n) => n.html).slice(0, 3),
      })),
    )}`,
  );
}

export async function getDefaultVisibleText(page) {
  return page.evaluate(() => {
    const isHiddenNode = (el) => {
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
    const isXrayNode = (el) =>
      Boolean(el.closest('.vm-xray-drawer, [aria-labelledby="xray-drawer-title"], [data-xray-drawer]'));
    const isHiddenPrintDescendant = (el) => {
      const printAncestor = el.closest('[data-testid="print-full-dossier"], .vm-print-dossier');
      return Boolean(printAncestor && isHiddenNode(printAncestor));
    };
    const collectVisibleAttrs = (root, out) => {
      if (!root || !(root instanceof Element)) return;
      const maybePushAttrs = (el) => {
        if (isXrayNode(el) || isHiddenNode(el) || isHiddenPrintDescendant(el)) return;
        for (const attr of ['aria-label', 'title', 'placeholder']) {
          const val = el.getAttribute(attr);
          if (val) out.push(val);
        }
      };
      maybePushAttrs(root);
      for (const el of root.querySelectorAll('[aria-label], [title], [placeholder]')) {
        maybePushAttrs(el);
      }
    };
    const readVisibleText = (root) => {
      if (!root) return '';
      const hiddenPrints = Array.from(
        root.querySelectorAll('[data-testid="print-full-dossier"], .vm-print-dossier'),
      ).map(isHiddenNode);
      const clone = root.cloneNode(true);
      if (clone instanceof Element) {
        clone
          .querySelectorAll('[data-testid="print-full-dossier"], .vm-print-dossier')
          .forEach((node, idx) => {
            if (hiddenPrints[idx]) node.remove();
          });
        clone
          .querySelectorAll(
            '.vm-xray-drawer, [aria-labelledby="xray-drawer-title"], [role="dialog"][aria-labelledby="xray-drawer-title"], [data-xray-drawer], script, style',
          )
          .forEach((node) => node.remove());
      }
      const rootParts = [clone.textContent ?? ''];
      collectVisibleAttrs(root, rootParts);
      return rootParts.join('\n');
    };

    const roots = [];
    for (const rootSel of [
      'header.vm-clean-header, header.vm-header',
      'main#top',
      '[role="dialog"]:not([aria-labelledby="xray-drawer-title"])',
    ]) {
      for (const node of document.querySelectorAll(rootSel)) {
        if (isXrayNode(node)) continue;
        if (
          node.closest('[data-testid="print-full-dossier"], .vm-print-dossier') &&
          isHiddenNode(node)
        ) {
          continue;
        }
        if (!roots.some((existing) => existing === node || existing.contains(node))) {
          roots.push(node);
        }
      }
    }

    const parts = roots.map((root) => readVisibleText(root));
    const extraVisiblePrintRoots = [];
    for (const printEl of document.querySelectorAll(
      '[data-testid="print-full-dossier"], .vm-print-dossier',
    )) {
      if (isXrayNode(printEl) || isHiddenNode(printEl)) continue;
      if (
        roots.some((existing) => existing === printEl || existing.contains(printEl)) ||
        extraVisiblePrintRoots.some((existing) => existing === printEl || existing.contains(printEl))
      ) {
        continue;
      }
      extraVisiblePrintRoots.push(printEl);
      parts.push(printEl instanceof HTMLElement ? printEl.innerText : (printEl.textContent ?? ''));
      collectVisibleAttrs(printEl, parts);
    }

    return parts.join('\n').toLowerCase();
  });
}

export async function assertNoDefaultJargon(page, label) {
  const xrayCount = await page.locator('aside.vm-xray-drawer[role="dialog"]').count();
  assert.equal(xrayCount, 0, `${label}: ScholarlyXRayDrawer unexpectedly open during default copy check`);
  const defaultText = await getDefaultVisibleText(page);
  for (const term of FORBIDDEN_DEFAULT_JARGON) {
    assert.equal(
      defaultText.includes(term),
      false,
      `${label}: default reader view leaked forbidden jargon '${term}'`,
    );
  }
  for (const term of FORBIDDEN_IMAGE_MODAL_JARGON) {
    assert.equal(
      defaultText.includes(term),
      false,
      `${label}: default/modal view leaked forbidden image jargon '${term}'`,
    );
  }
  assert.equal(
    FORBIDDEN_EMOJIS.test(defaultText),
    false,
    `${label}: default view leaked forbidden UI emoji`,
  );
  assert.equal(
    FORBIDDEN_PAYWALL_PATTERNS.test(defaultText),
    false,
    `${label}: default view leaked forbidden paywall pattern`,
  );
}

export async function openApp(page, targetUrl, opts = {}) {
  if (page.url() !== 'about:blank' && targetUrl.includes('#')) {
    await page.goto('about:blank');
  }
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  const waitSelector =
    opts.waitSelector ??
    'main#top, header.vm-clean-header, #vm-day, [role="tablist"][aria-label="Điều hướng luận giải lá số"]';
  await page.locator(waitSelector).first().waitFor({ state: 'visible', timeout: opts.timeout ?? 25_000 });
}

export async function openStep1Calibration(page) {
  if (await page.locator('#vm-day').isVisible().catch(() => false)) {
    return;
  }
  const editBtn = page.locator('.vm-profile-bar-actions').getByRole('button', { name: /Sửa/i }).first();
  if (await editBtn.isVisible().catch(() => false)) {
    await editBtn.click();
    await page.locator('#vm-day').waitFor({ state: 'visible', timeout: 10_000 });
    return;
  }
  const chartEditBtn = page
    .locator('.vm-chart-bar-right, .vm-chart-bar')
    .getByRole('button', { name: /Sửa/i })
    .first();
  if (await chartEditBtn.isVisible().catch(() => false)) {
    await chartEditBtn.click();
    await page.locator('#vm-day').waitFor({ state: 'visible', timeout: 10_000 });
    return;
  }
  const carveBtn = page.getByRole('button', { name: /Khắc ngày giờ sinh/i }).first();
  if (await carveBtn.isVisible().catch(() => false)) {
    await carveBtn.click();
    await page.locator('#vm-day').waitFor({ state: 'visible', timeout: 10_000 });
    return;
  }
  const newBtn = page.locator('.vm-profile-bar-actions').getByRole('button', { name: /Mới/i }).first();
  if (await newBtn.isVisible().catch(() => false)) {
    await newBtn.click();
  }
  await page.locator('#vm-day').waitFor({ state: 'visible', timeout: 10_000 });
}

async function selectPrimaryTab(page, primaryPattern) {
  const tab = page
    .locator('nav.vm-expert-tabs [role="tab"]')
    .filter({ hasText: primaryPattern })
    .first();
  await tab.waitFor({ state: 'visible', timeout: 10_000 });
  await tab.click();
  await page.waitForFunction(
    (expectedRegexSource) => {
      const re = new RegExp(expectedRegexSource, 'i');
      const tabs = Array.from(document.querySelectorAll('nav.vm-expert-tabs [role="tab"]'));
      return tabs.some(
        (el) => el.getAttribute('aria-selected') === 'true' && re.test(el.textContent ?? ''),
      );
    },
    primaryPattern.source,
    { timeout: 6_000 },
  );
}

export async function switchExpertTab(page, tabKey) {
  const key = String(tabKey);
  if (key === 'tong-quan' || key === 'bat-mach') {
    await selectPrimaryTab(page, /^Tổng Quan$/i);
    const subBtn = page
      .locator('[role="tablist"][aria-label="Chế độ đọc Tổng Quan"] [role="tab"]')
      .filter({ hasText: /^Bắt Mạch$/i })
      .first();
    if (await subBtn.isVisible().catch(() => false)) {
      await subBtn.click();
    }
    return;
  }
  if (key === 'chuyen-gia' || /Chuyên Gia \(6C\)/i.test(key)) {
    await selectPrimaryTab(page, /^Tổng Quan$/i);
    const subBtn = page
      .locator('[role="tablist"][aria-label="Chế độ đọc Tổng Quan"] [role="tab"]')
      .filter({ hasText: /Luận Giải Sâu/i })
      .first();
    await subBtn.waitFor({ state: 'visible', timeout: 10_000 });
    await subBtn.click();
    await page.waitForFunction(
      () => {
        const text = document.body.innerText ?? '';
        if (text.includes('Đang mở Luận Giải Sâu')) return false;
        return Boolean(
          document.querySelector(
            'article[id^="chapter-"], section.vm-expert-card .vm-kicker-label',
          ),
        );
      },
      null,
      { timeout: 10_000 },
    );
    return;
  }
  if (key === 'la-so' || /^Lá Số 12 Cung$/i.test(key)) {
    await selectPrimaryTab(page, /^Lá Số 12 Cung$/i);
    await page
      .waitForFunction(
        () => !(document.body.innerText ?? '').includes('Đang mở bản đồ 12 cung'),
        null,
        { timeout: 10_000 },
      )
      .catch(() => {});
    return;
  }
  if (key === 'cong-cu' || key === 'mo-rong' || /^Mở Rộng$/i.test(key)) {
    await selectPrimaryTab(page, /^Công Cụ$/i);
    return;
  }
  if (key === 'hoi-chuyen-gia' || /^Hỏi Chuyên Gia$/i.test(key)) {
    await switchExtendedSubTab(page, 'hoi-chuyen-gia');
    return;
  }
  if (key === 'chon-ngay' || /Chọn Ngày Tốt/i.test(key)) {
    await switchExtendedSubTab(page, 'chon-ngay');
    return;
  }
  await selectPrimaryTab(page, new RegExp(key, 'i'));
}

export async function switchExtendedSubTab(page, subTabKey) {
  await selectPrimaryTab(page, /^Công Cụ$/i);
  const patternMap = {
    'hoi-chuyen-gia': /Hỏi Chuyên Gia/i,
    'chon-ngay': /Chọn Ngày Tốt/i,
    'bazi-liuyao': /Bát Tự & Lục Hào/i,
    'khao-gio': /Khảo Giờ Sinh/i,
    'hop-ban': /Hợp Bàn & Lưu Trữ/i,
    'tien-ich': /Hợp Bàn & Lưu Trữ/i,
  };
  const pattern = patternMap[subTabKey] ?? new RegExp(String(subTabKey), 'i');
  const subTab = page
    .locator('[role="tablist"][aria-label="Công cụ chuyên sâu và tiện ích"] [role="tab"]')
    .filter({ hasText: pattern })
    .first();
  await subTab.waitFor({ state: 'visible', timeout: 10_000 });
  await subTab.click();
  await page.waitForFunction(
    (expectedRegexSource) => {
      const re = new RegExp(expectedRegexSource, 'i');
      const tabs = Array.from(
        document.querySelectorAll(
          '[role="tablist"][aria-label="Công cụ chuyên sâu và tiện ích"] [role="tab"]',
        ),
      );
      const tabActive = tabs.some(
        (el) => el.getAttribute('aria-selected') === 'true' && re.test(el.textContent ?? ''),
      );
      if (!tabActive) return false;
      const text = document.body.innerText ?? '';
      return !/Đang mở mục Hỏi Chuyên Gia|Đang mở lịch Chọn Ngày Tốt|Đang mở bảng Tứ Trụ Bát Tự|Đang mở bộ câu hỏi Khảo Giờ Sinh/.test(
        text,
      );
    },
    pattern.source,
    { timeout: 10_000 },
  );
}

export async function openChartCustomize(page) {
  const trigger = page.locator('[data-testid="chart-customize-trigger"]').first();
  await trigger.waitFor({ state: 'visible', timeout: 10_000 });
  if ((await trigger.getAttribute('aria-expanded')) !== 'true') {
    await trigger.click();
  }
  const sheet = page.locator('.vm-customize-sheet[role="dialog"]').first();
  await sheet.waitFor({ state: 'visible', timeout: 8_000 });
  return sheet;
}

export async function closeChartCustomize(page) {
  const closeBtn = page.getByRole('button', { name: 'Đóng bảng tùy chỉnh' }).first();
  if (await closeBtn.isVisible().catch(() => false)) {
    await closeBtn.click();
    await page.locator('.vm-customize-sheet[role="dialog"]').waitFor({ state: 'detached' }).catch(() => {});
  }
}

export async function fillInput(page, selector, value) {
  const input = page.locator(selector);
  await input.click();
  await input.fill(String(value));
}

export async function selectLocationCombobox(combobox, queryText, pickIndex = 0) {
  await combobox.click();
  await combobox.fill(queryText);
  const option = combobox.page().locator('.vm-autocomplete-list [role="option"]').nth(pickIndex);
  await option.waitFor({ state: 'visible', timeout: 8_000 });
  await option.click();
}

export function getStep1Form(page) {
  return page
    .locator('section[aria-labelledby="step1-form-heading"], form, main section')
    .filter({ has: page.locator('#vm-day') })
    .first();
}

export async function ensureStep1BirthDateFilled(page) {
  await openStep1Calibration(page);
  const d = await page.locator('#vm-day').inputValue();
  const m = await page.locator('#vm-month').inputValue();
  const y = await page.locator('#vm-year').inputValue();
  if (!d) await fillInput(page, '#vm-day', '15');
  if (!m) await fillInput(page, '#vm-month', '8');
  if (!y) await fillInput(page, '#vm-year', '1995');
}

export async function openUnknownHourReading(page) {
  const requests = [];
  const capture = (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/rectification/')) requests.push(request.url());
  };
  page.on('request', capture);
  try {
    await page.getByRole('button', { name: 'Xem kết quả theo ngày sinh', exact: true }).click();
    const reading = page.getByTestId('plain-reading-view');
    await reading.getByTestId('plain-three-pillars').waitFor({ state: 'visible', timeout: 12_000 });
    assert.equal(await reading.getByTestId('plain-three-pillars').locator('dt').count(), 3);
    assert.equal(await reading.getByTestId('plain-hero-verdict').count(), 0);
    assert.equal(await page.locator('#step2-question-heading').count(), 0);
    assert.deepEqual(requests, [], 'reading before opt-in must not call rectification');
    return reading;
  } finally {
    page.off('request', capture);
  }
}

export async function fillBirthProfile(page, profile) {
  await openStep1Calibration(page);

  if (profile.fullName !== undefined) {
    await fillInput(page, '#vm-fullname', profile.fullName);
  }
  if (profile.gender) {
    await page.locator('#vm-gender').selectOption(profile.gender);
  }
  if (profile.inputCalendarType === 'lunar') {
    await page
      .locator('[aria-label="Chọn loại lịch nhập ngày sinh"]')
      .getByRole('button', { name: /Âm lịch/i })
      .first()
      .click();
  } else if (profile.inputCalendarType === 'solar') {
    await page
      .locator('[aria-label="Chọn loại lịch nhập ngày sinh"]')
      .getByRole('button', { name: /Dương lịch/i })
      .first()
      .click();
  }

  if (profile.year !== undefined) await fillInput(page, '#vm-year', String(profile.year));
  if (profile.month !== undefined) await fillInput(page, '#vm-month', String(profile.month));
  if (profile.day !== undefined) await fillInput(page, '#vm-day', String(profile.day));

  if (profile.inputCalendarType === 'lunar' && profile.isLeapMonth !== undefined) {
    const leapCb = page.locator('#vm-lunar-leap');
    await leapCb.waitFor({ state: 'visible', timeout: 5_000 });
    if (profile.isLeapMonth) {
      await page.waitForFunction(
        () => {
          const el = document.querySelector('#vm-lunar-leap');
          return el instanceof HTMLInputElement && !el.disabled;
        },
        null,
        { timeout: 5_000 },
      );
      await leapCb.check();
    } else if (!(await leapCb.isDisabled())) {
      await leapCb.uncheck();
    }
  }

  if (profile.hourCertaintyMode === 'UNKNOWN') {
    await page.getByRole('button', { name: /Hoàn toàn không nhớ giờ sinh/i }).click();
  } else if (profile.hourCertaintyMode === 'TIME_WINDOW') {
    await page.getByRole('button', { name: /Khoảng buổi/i }).click();
  } else {
    await page.getByRole('button', { name: /Giờ chính xác/i }).click();
    if (profile.hour !== undefined) await fillInput(page, '#vm-hour', String(profile.hour));
    if (profile.minute !== undefined) await fillInput(page, '#vm-minute', String(profile.minute));
  }

  if (profile.birthLocation) {
    const birthCombo = getStep1Form(page).locator('input[role="combobox"]').first();
    await selectLocationCombobox(birthCombo, profile.birthLocation);
  }

  if (profile.currentLocation || profile.calendarMode || profile.leapMonthPolicy) {
    const advBtn = getStep1Form(page).locator('button[aria-expanded]').first();
    if ((await advBtn.getAttribute('aria-expanded')) !== 'true') {
      await advBtn.click();
    }
    if (profile.currentLocation) {
      const destCombo = page.locator('#step1-advanced-fields input[role="combobox"]').first();
      await selectLocationCombobox(destCombo, profile.currentLocation);
    }
    if (profile.calendarMode) {
      await page.locator('#vm-cal-mode').selectOption(profile.calendarMode);
    }
    if (profile.leapMonthPolicy) {
      await page.locator('#vm-leap-policy').selectOption(profile.leapMonthPolicy);
    }
  }
}

export async function goToStep2FromStep1(page) {
  await ensureStep1BirthDateFilled(page);
  const step1Form = getStep1Form(page);
  const step2Btn = step1Form
    .getByRole('button', { name: /chưa chắc giờ sinh|kiểm tra lại|tìm giờ sinh phù hợp/i })
    .first();
  assert.ok((await step2Btn.count()) > 0, 'Expected Step 1 button to navigate to Khảo Giờ Sinh');
  await step2Btn.click();
  await page
    .locator('#step2-question-heading, section[aria-labelledby="step2-bayes-heading"]')
    .first()
    .waitFor({ state: 'visible', timeout: 12_000 });
}

export async function answerStep2AndLock(page) {
  const questionSection = page.locator('section[aria-labelledby="step2-question-heading"]');
  for (let i = 0; i < 6; i++) {
    if ((await questionSection.locator('.vm-seal-stamp').count()) > 0) break;
    const optionBtns = questionSection
      .locator('div[style*="flex-direction: column"] button.vm-btn, button.vm-btn')
      .filter({ hasNotText: /đặt lại|bỏ qua|xem lá số|luận giải|trả lời lại/i });
    const count = await optionBtns.count();
    if (count === 0) break;
    const prevPrompt = ((await questionSection.locator('h3').first().textContent().catch(() => '')) ?? '').trim();
    const prevBadge = ((await questionSection.locator('.vm-badge').first().textContent().catch(() => '')) ?? '').trim();
    await optionBtns.first().click();
    await page.waitForFunction(
      ({ p, b }) => {
        const sec = document.querySelector('section[aria-labelledby="step2-question-heading"]');
        if (!sec) return true;
        if (sec.querySelector('.vm-seal-stamp') || sec.querySelector('.vm-callout')) return true;
        const curPrompt = (sec.querySelector('h3')?.textContent ?? '').trim();
        const curBadge = (sec.querySelector('.vm-badge')?.textContent ?? '').trim();
        return curPrompt !== p || curBadge !== b;
      },
      { p: prevPrompt, b: prevBadge },
      { timeout: 6_000 },
    );
  }
  const sealStamp = questionSection.locator('.vm-seal-stamp', { hasText: /ĐÃ CHỐT GIỜ SINH/i }).first();
  assert.equal(
    await sealStamp.count(),
    1,
    'answerStep2AndLock: Bayesian rectification did not reach LOCKED seal stamp (.vm-seal-stamp ĐÃ CHỐT GIỜ SINH)',
  );
  await sealStamp.waitFor({ state: 'visible', timeout: 10_000 });
}

export async function selectManualShichenInStep2(page, branchIndex = 0) {
  const bayesSec = page.locator('section[aria-labelledby="step2-bayes-heading"]');
  const details = bayesSec.locator('details.vm-manual-shichen-details');
  if ((await details.count()) > 0) {
    const isOpen = await details.first().evaluate((el) => el.hasAttribute('open'));
    if (!isOpen) {
      await details.locator('summary.vm-manual-shichen-summary').first().click();
    }
  }
  const pickBtn = bayesSec.locator('button', { hasText: /^Chọn$/i }).nth(branchIndex);
  await pickBtn.waitFor({ state: 'visible', timeout: 6_000 });
  await pickBtn.click();
  await page.waitForFunction(
    () => {
      const isVisible = (el) => {
        if (!el || el.closest('[data-testid="print-full-dossier"], .vm-print-dossier')) return false;
        const rect = el.getBoundingClientRect();
        if (rect.height <= 0 || rect.width <= 0) return false;
        for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
          const cs = window.getComputedStyle(cur);
          if (cs.display === 'none' || cs.visibility === 'hidden') return false;
        }
        return true;
      };
      const selectedTab = document.querySelector(
        'nav.vm-expert-tabs [role="tab"][aria-selected="true"]',
      );
      const isOverviewOrBatMach = Boolean(
        selectedTab && /Tổng Quan|Bắt Mạch/i.test(selectedTab.textContent ?? ''),
      );
      const tamDiem = Array.from(document.querySelectorAll('#tam-diem-heading')).find(isVisible);
      return isOverviewOrBatMach && Boolean(tamDiem);
    },
    null,
    { timeout: 10_000 },
  );
}

export async function proceedStep2ToStep3(page) {
  const btn = page
    .getByRole('button', { name: /Xem lá số & luận giải ngay|Xem phần luận giải chung|Mở Hồ Sơ Luận Giải/i })
    .first();
  if (await btn.isVisible().catch(() => false)) {
    await btn.click();
  } else {
    await switchExpertTab(page, 'bat-mach');
  }
  await page.locator('nav.vm-expert-tabs').waitFor({ state: 'visible', timeout: 12_000 });
  await visibleScreenLocator(page, '#tam-diem-heading, .vm-expert-card')
    .first()
    .waitFor({ state: 'visible', timeout: 12_000 });
}

export async function goToStep3FromStep1Exact(page) {
  await ensureStep1BirthDateFilled(page);
  const step1Form = getStep1Form(page);
  const step3Btn = step1Form
    .getByRole('button', { name: /xem lá số & luận giải ngay/i })
    .first();
  assert.ok((await step3Btn.count()) > 0, 'Expected Step 1 button to cast chart immediately');
  await step3Btn.click();
  await page.locator('nav.vm-expert-tabs').waitFor({ state: 'visible', timeout: 12_000 });
  await visibleScreenLocator(page, '#tam-diem-heading, .vm-expert-card')
    .first()
    .waitFor({ state: 'visible', timeout: 12_000 });
}

export async function openPosterModal(page) {
  await switchExpertTab(page, 'la-so');
  const directPosterBtn = page
    .locator('main#top')
    .getByRole('button', { name: /Lưu ảnh/i })
    .first();
  if (!(await directPosterBtn.isVisible().catch(() => false))) {
    const sheet = await openChartCustomize(page);
    const sheetPosterBtn = sheet.getByRole('button', { name: /Lưu ảnh/i }).first();
    await sheetPosterBtn.waitFor({ state: 'visible', timeout: 10_000 });
    await sheetPosterBtn.click();
  } else {
    await directPosterBtn.click();
  }
  const dialog = page.locator('[role="dialog"][aria-labelledby="poster-modal-title"]');
  await dialog.waitFor({ state: 'visible', timeout: 10_000 });
  return dialog;
}

export async function openScholarlyXRay(page) {
  await switchExpertTab(page, 'chuyen-gia');
  const xrayBtn = page
    .locator('main#top')
    .getByRole('button', { name: /Xem đủ .* quy tắc cổ thư|Kiểm chứng Học thuật/i })
    .first();
  await xrayBtn.waitFor({ state: 'visible', timeout: 10_000 });
  await xrayBtn.click();
  const drawer = page.locator('aside.vm-xray-drawer[role="dialog"]');
  await drawer.waitFor({ state: 'visible', timeout: 10_000 });
  await waitForLoadedFonts(page, { requireClassical: true });
  return drawer;
}

export async function openShareAndCopyUrl(page, { maskName = false } = {}) {
  await switchExpertTab(page, 'la-so');
  const sheet = await openChartCustomize(page);
  const maskCheckbox = sheet.getByLabel(/Ẩn họ tên thật/i);
  await maskCheckbox.waitFor({ state: 'visible', timeout: 5_000 });
  if (maskName) {
    await maskCheckbox.check();
  } else {
    await maskCheckbox.uncheck();
  }
  const copyBtn = sheet.getByRole('button', { name: /Chia sẻ liên kết|Sao chép liên kết/i }).first();
  await copyBtn.click();
  await page.waitForFunction(
    () => /Đã sao chép liên kết|Đã chép link/i.test(document.body.innerText),
    null,
    { timeout: 4_000 },
  );
  await closeChartCustomize(page);
  return page.evaluate(() => navigator.clipboard.readText());
}

export async function getCurrentTheme(page) {
  return page.evaluate(() => {
    const htmlTheme =
      document.documentElement.getAttribute('data-theme') ||
      document.documentElement.getAttribute('data-scroll-theme');
    if (htmlTheme === 'hoang-giay' || htmlTheme === 'son-mai') return htmlTheme;
    const shell = document.querySelector('[data-scroll-theme]');
    const shellTheme = shell?.getAttribute('data-scroll-theme');
    if (shellTheme === 'hoang-giay' || shellTheme === 'son-mai') return shellTheme;
    return null;
  });
}

export async function setTheme(page, targetTheme) {
  assert.ok(
    targetTheme === 'son-mai' || targetTheme === 'hoang-giay',
    `Invalid theme '${targetTheme}'`,
  );
  const current = await getCurrentTheme(page);
  if (current === targetTheme) {
    const hasRootAttr = await page.evaluate(
      (t) => document.documentElement.getAttribute('data-theme') === t,
      targetTheme,
    );
    if (hasRootAttr) return;
  }

  const targetNameRegex =
    targetTheme === 'hoang-giay' ? /Hoàng Giấy|Sáng/i : /Sơn Mài|Đêm|Tối/i;

  const hasOpenModal = (await page.locator('[role="dialog"][aria-modal="true"]').count()) > 0;
  const triggerBtnClick = async (btn) => {
    if (hasOpenModal) {
      await btn.dispatchEvent('click');
    } else {
      await btn.click();
    }
  };

  const clickThemeButtonInScope = async (scopeSelector) => {
    const toggleButtons = page.locator(
      `${scopeSelector}[data-testid="global-theme-toggle"] button, ${scopeSelector}button[data-testid="global-theme-toggle"], ${scopeSelector}[data-testid="theme-toggle"] button, ${scopeSelector}button[data-testid="theme-toggle"], ${scopeSelector}button[aria-label*="Sơn Mài" i], ${scopeSelector}button[aria-label*="Hoàng Giấy" i], ${scopeSelector}button[aria-label*="Giao diện" i]`,
    );
    const total = await toggleButtons.count();
    const visibleButtons = [];
    for (let i = 0; i < total; i++) {
      const btn = toggleButtons.nth(i);
      if (await btn.isVisible().catch(() => false)) {
        visibleButtons.push(btn);
      }
    }
    if (visibleButtons.length === 0) return false;

    if (visibleButtons.length > 1) {
      for (const btn of visibleButtons) {
        const text = (await btn.innerText().catch(() => '')) ?? '';
        const aria = (await btn.getAttribute('aria-label').catch(() => '')) ?? '';
        if (targetNameRegex.test(`${text} ${aria}`)) {
          const pressed = await btn.getAttribute('aria-pressed');
          if (pressed !== 'true') {
            await triggerBtnClick(btn);
          }
          return true;
        }
      }
    }

    const firstBtn = visibleButtons[0];
    if ((await getCurrentTheme(page)) !== targetTheme) {
      await triggerBtnClick(firstBtn);
    }
    return true;
  };

  let clicked = await clickThemeButtonInScope('header ');
  if (!clicked) {
    clicked = await clickThemeButtonInScope('');
  }
  if (!clicked) {
    const btnName = targetTheme === 'hoang-giay' ? /Hoàng Giấy/i : /Sơn Mài/i;
    await page.getByRole('button', { name: btnName }).first().click();
  }

  await page.waitForFunction(
    (expected) =>
      document.documentElement.getAttribute('data-theme') === expected ||
      document.documentElement.getAttribute('data-scroll-theme') === expected ||
      document.querySelector('[data-scroll-theme]')?.getAttribute('data-scroll-theme') === expected,
    targetTheme,
    { timeout: 3_000 },
  );
}

export async function assertThemeApplied(page, expectedTheme) {
  const info = await page.evaluate(() => {
    const root = document.documentElement;
    const dataTheme = root.getAttribute('data-theme');
    const dataScrollTheme = root.getAttribute('data-scroll-theme');
    const colorScheme = window.getComputedStyle(root).colorScheme;
    const themeColorMeta =
      document.querySelector('meta[name="theme-color"]')?.getAttribute('content') ?? null;

    const parseRgb = (str) => {
      const m = /rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/i.exec(str || '');
      if (!m) return null;
      return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] ? Number(m[4]) : 1 };
    };
    const lum = (c) => (c ? 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b : null);

    const bodyCs = window.getComputedStyle(document.body);
    const htmlCs = window.getComputedStyle(root);
    const headerEl = document.querySelector('header.vm-clean-header, header.vm-header');
    const headerCs = headerEl ? window.getComputedStyle(headerEl) : null;

    const bodyBg = parseRgb(bodyCs.backgroundColor);
    const htmlBg = parseRgb(htmlCs.backgroundColor);
    const headerBg = parseRgb(headerCs?.backgroundColor);
    const effectiveBg =
      headerBg && headerBg.a > 0
        ? headerBg
        : bodyBg && bodyBg.a > 0
          ? bodyBg
          : htmlBg;
    const textRgb = parseRgb(bodyCs.color);

    return {
      dataTheme,
      dataScrollTheme,
      colorScheme,
      themeColorMeta,
      storedTheme: (() => {
        try {
          return window.localStorage.getItem('vanmenh.theme.v2');
        } catch {
          return null;
        }
      })(),
      bgCss: headerCs?.backgroundColor ?? bodyCs.backgroundColor,
      textCss: bodyCs.color,
      bgLum: lum(effectiveBg),
      textLum: lum(textRgb),
    };
  });

  assert.equal(
    info.dataTheme,
    expectedTheme,
    `Expected <html data-theme="${expectedTheme}">, got ${JSON.stringify(info)}`,
  );
  if (expectedTheme === 'hoang-giay') {
    assert.ok(
      info.bgLum !== null && info.bgLum > 140,
      `Expected light background luminance > 140 in hoang-giay, got ${info.bgLum} (${info.bgCss})`,
    );
    assert.ok(
      info.textLum !== null && info.textLum < 100,
      `Expected dark ink luminance < 100 in hoang-giay, got ${info.textLum} (${info.textCss})`,
    );
  } else {
    assert.ok(
      info.bgLum !== null && info.bgLum < 80,
      `Expected dark background luminance < 80 in son-mai, got ${info.bgLum} (${info.bgCss})`,
    );
    assert.ok(
      info.textLum !== null && info.textLum > 160,
      `Expected light ink luminance > 160 in son-mai, got ${info.textLum} (${info.textCss})`,
    );
  }
  return info;
}

export async function toggleSacredAudio(page, expectedEnabled) {
  const btn = page.locator('[data-testid="global-audio-toggle"]:visible').first();
  await btn.waitFor({ state: 'visible', timeout: 8_000 });
  const storageKey = 'vanmenh.sacredAudioEnabled.v1';
  const readEnabled = () => page.evaluate((key) => localStorage.getItem(key) === '1', storageKey);
  const beforeEnabled = await readEnabled();
  const target = expectedEnabled !== undefined ? Boolean(expectedEnabled) : !beforeEnabled;
  const popover = page.getByTestId('sacred-audio-popover');

  if (beforeEnabled !== target) {
    if (!(await popover.isVisible())) await btn.click();
    const master = popover.getByTestId('audio-master-toggle');
    await master.waitFor({ state: 'visible', timeout: 8_000 });
    // The header opens settings and can enable a disabled engine. Only the
    // actual master switch can turn an already enabled engine off.
    if ((await readEnabled()) !== target) await master.click();
    await page.waitForFunction(({ key, enabled }) =>
      localStorage.getItem(key) === (enabled ? '1' : '0'),
      { key: storageKey, enabled: target }, { timeout: 8_000 });
    await popover.locator(`[data-testid="audio-master-toggle"][aria-pressed="${target}"]`)
      .waitFor({ state: 'visible', timeout: 8_000 });
  }

  if (await popover.isVisible()) {
    await page.keyboard.press('Escape');
    await popover.waitFor({ state: 'hidden', timeout: 8_000 });
  }
  assert.equal(await readEnabled(), target, `Expected persisted audio state enabled=${target}`);
  return target;
}

export async function assertPureMitNoDonate(page, label) {
  const counts = await page.evaluate(() => ({
    vietqrImgs: document.querySelectorAll('img[src*="vietqr" i], img[src*="mb-vietqr" i]').length,
    donateTriggers: document.querySelectorAll('[data-testid="donate-trigger"]').length,
    donateCards: document.querySelectorAll('section.vm-donate-card').length,
    kofiLinks: document.querySelectorAll('a[href*="ko-fi.com" i]').length,
    bodyText: document.body.innerText ?? '',
  }));
  assert.equal(counts.vietqrImgs, 0, `${label}: pure-MIT forbids VietQR images`);
  assert.equal(counts.donateTriggers, 0, `${label}: pure-MIT forbids donate-trigger`);
  assert.equal(counts.donateCards, 0, `${label}: pure-MIT forbids vm-donate-card`);
  assert.equal(counts.kofiLinks, 0, `${label}: pure-MIT forbids ko-fi.com links`);
  assert.ok(
    /Nguyễn Thanh Thế/i.test(counts.bodyText),
    `${label}: missing author attribution (Nguyễn Thanh Thế)`,
  );
}

export async function assertDonateContent(container, label) {
  // Pure-MIT compatibility wrapper: delegate to page-level pure-MIT check
  await assertPureMitNoDonate(container.page(), label);
}

export function assertBuiltBundleSecurity(distDir = DIST_DIR) {
  assert.ok(fs.existsSync(distDir), `Built dist directory not found: ${distDir}`);
  const assetsDir = path.join(distDir, 'assets');
  assert.ok(fs.existsSync(assetsDir), `Built assets directory not found: ${assetsDir}`);

  const allFiles = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else allFiles.push(full);
    }
  };
  walk(distDir);

  const mapFiles = allFiles.filter((f) => f.endsWith('.map'));
  assert.deepEqual(
    mapFiles,
    [],
    `Production bundle contains forbidden source maps: ${mapFiles.join(', ')}`,
  );

  const assetEntries = fs.readdirSync(assetsDir);
  const indexChunks = assetEntries.filter((f) => /^index-.*\.js$/i.test(f));
  assert.ok(indexChunks.length >= 1, 'Expected at least one index-*.js chunk in dist/assets');
  for (const idxFile of indexChunks) {
    const stat = fs.statSync(path.join(assetsDir, idxFile));
    assert.ok(
      stat.size < 280_000,
      `Main chunk ${idxFile} exceeds 280,000 B budget: ${stat.size} bytes (limit 280000)`,
    );
  }

  for (const filePath of allFiles) {
    const relPath = path.relative(distDir, filePath).split(path.sep).join('/');
    for (const pattern of FORBIDDEN_BUNDLE_CHUNKS) {
      assert.equal(
        pattern.test(relPath),
        false,
        `Forbidden/retired file present in dist: ${relPath}`,
      );
    }
    assert.equal(
      path.basename(filePath).toLowerCase() === 'ephemeris_1900_2100.bin',
      false,
      `Forbidden ephemeris binary present in dist: ${relPath}`,
    );
  }

  const textFiles = allFiles.filter((f) => /\.(js|mjs|json|html|css)$/i.test(f));
  const leaks = [];
  for (const file of textFiles) {
    const content = fs.readFileSync(file, 'utf8');
    for (const ident of FORBIDDEN_BUNDLE_IDENTIFIERS) {
      if (content.includes(ident)) {
        leaks.push(`${path.relative(distDir, file)} -> '${ident}'`);
      }
    }
  }
  assert.deepEqual(leaks, [], `Leaked proprietary/retired identifiers in built dist: ${leaks.join('; ')}`);

  return {
    totalFiles: allFiles.length,
    indexSizes: indexChunks.map((f) => ({
      file: f,
      bytes: fs.statSync(path.join(assetsDir, f)).size,
    })),
  };
}

export function assertApiSecurityHeaders(res, endpointLabel) {
  const cc = (res.headers.get('cache-control') ?? '').toLowerCase();
  assert.ok(
    cc.includes('no-store'),
    `${endpointLabel}: expected Cache-Control containing 'no-store', got '${cc}'`,
  );
  assert.equal(
    (res.headers.get('x-content-type-options') ?? '').toLowerCase(),
    'nosniff',
    `${endpointLabel}: expected X-Content-Type-Options: nosniff`,
  );
  assert.equal(
    (res.headers.get('x-frame-options') ?? '').toUpperCase(),
    'DENY',
    `${endpointLabel}: expected X-Frame-Options: DENY`,
  );
  assert.equal(
    (res.headers.get('referrer-policy') ?? '').toLowerCase(),
    'no-referrer',
    `${endpointLabel}: expected Referrer-Policy: no-referrer`,
  );
}

export async function assertApiContractAndHeaders(
  baseUrl,
  { testRateLimit = false, isLiveUrl = false } = {},
) {
  const origin = baseUrl.replace(/\/$/, '');

  // 1. GET /api/health
  const healthRes = await fetch(`${origin}/api/health`);
  assert.equal(healthRes.status, 200, 'GET /api/health must return 200');
  assertApiSecurityHeaders(healthRes, 'GET /api/health');
  const healthJson = await healthRes.json();
  assert.equal(healthJson.ok, true, '/api/health must return { ok: true }');
  assert.ok(
    typeof healthJson.version === 'string' && healthJson.version.length > 0,
    `/api/health missing version string: ${JSON.stringify(healthJson)}`,
  );
  assert.ok(
    typeof healthJson.timestamp === 'string' && !Number.isNaN(Date.parse(healthJson.timestamp)),
    `/api/health missing valid ISO timestamp: ${JSON.stringify(healthJson)}`,
  );

  // 2. GET /api/thien-thoi
  const ttRes = await fetch(`${origin}/api/thien-thoi`);
  assert.equal(ttRes.status, 200, 'GET /api/thien-thoi must return 200');
  assertApiSecurityHeaders(ttRes, 'GET /api/thien-thoi');
  const ttJson = await ttRes.json();
  assert.ok(
    ttJson && (ttJson.solarDate || ttJson.solarDateLabel) && (ttJson.solarTerm || ttJson.solarTermVi),
    `GET /api/thien-thoi missing expected temporal fields: ${JSON.stringify(ttJson)}`,
  );

  // 3. GET /api/locations
  const locRes = await fetch(`${origin}/api/locations?q=${encodeURIComponent('Hà Nội')}&limit=5`);
  assert.equal(locRes.status, 200, 'GET /api/locations must return 200');
  assertApiSecurityHeaders(locRes, 'GET /api/locations');
  const locRaw = await locRes.text();
  assert.equal(locRaw.includes('searchTokens'), false, 'GET /api/locations leaked searchTokens');
  const locJson = JSON.parse(locRaw);
  assert.ok(
    Array.isArray(locJson.items) && locJson.items.length > 0 && locJson.items.length <= 5,
    `GET /api/locations returned unexpected payload: ${locRaw}`,
  );

  // 4. POST /api/calendar/convert (solar-to-lunar & lunar-to-solar)
  const convRes = await fetch(`${origin}/api/calendar/convert`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      mode: 'solar-to-lunar',
      year: 1994,
      month: 5,
      day: 18,
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
    }),
  });
  assert.equal(convRes.status, 200, 'POST /api/calendar/convert must return 200');
  assertApiSecurityHeaders(convRes, 'POST /api/calendar/convert');
  const convJson = await convRes.json();
  assert.ok(convJson && convJson.lunar && convJson.solar, 'POST /api/calendar/convert missing solar/lunar');

  const convRevRes = await fetch(`${origin}/api/calendar/convert`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      mode: 'lunar-to-solar',
      year: 1985,
      month: 2,
      day: 27,
      isLeapMonth: true,
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
    }),
  });
  assert.equal(convRevRes.status, 200, 'POST /api/calendar/convert (lunar-to-solar) must return 200');
  assertApiSecurityHeaders(convRevRes, 'POST /api/calendar/convert (lunar-to-solar)');
  const convRevJson = await convRevRes.json();
  assert.equal(convRevJson.solar.year, 1985);
  assert.equal(convRevJson.solar.month, 4);
  assert.equal(convRevJson.solar.day, 16);

  // 5. POST /api/chart/bundle
  const bundleRes = await fetch(`${origin}/api/chart/bundle`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(DEMO_BIRTH_INPUT),
  });
  assert.equal(bundleRes.status, 200, 'POST /api/chart/bundle must return 200');
  assertApiSecurityHeaders(bundleRes, 'POST /api/chart/bundle');
  const bundleRawText = await bundleRes.text();
  for (const marker of [
    '"VM-CT-',
    "'VM-CT-",
    '"VM-PT-',
    "'VM-PT-",
    'rawRules',
    'compiledBank',
    'questionsBank',
    'PHA_TOAI_BY_BRANCH_MOD3',
  ]) {
    assert.equal(
      bundleRawText.includes(marker),
      false,
      `POST /api/chart/bundle leaked raw KB/rectification marker: ${marker}`,
    );
  }
  const bundleJson = JSON.parse(bundleRawText);
  assert.equal(bundleJson?.activeSheet?.palacesByBranch?.length, 12);
  assert.equal(bundleJson?.expertReport?.mode, 'FULL');
  assert.equal(bundleJson?.readingDocument?.schemaVersion, '2.0.0');
  assert.equal(bundleJson?.readingDocument?.chapters?.length, 6);

  // 6. POST /api/expert/ask
  const askRes = await fetch(`${origin}/api/expert/ask`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      birthInput: DEMO_BIRTH_INPUT,
      topicId: 'tinh-duyen',
      questionText: 'Năm bao nhiêu tuổi phù hợp nên duyên vợ chồng?',
    }),
  });
  assert.equal(askRes.status, 200, 'POST /api/expert/ask must return 200');
  assertApiSecurityHeaders(askRes, 'POST /api/expert/ask');
  const askText = await askRes.text();
  assert.equal(askText.includes('VM-CT-'), false, 'POST /api/expert/ask leaked VM-CT-');
  assert.equal(askText.includes('VM-PT-'), false, 'POST /api/expert/ask leaked VM-PT-');
  const askJson = JSON.parse(askText);
  assert.equal(askJson.ok, true);
  assert.match(askJson.answer?.code ?? '', /^VM-[A-Z0-9]{6,10}$/);
  assert.ok((askJson.answer?.verdictVi?.length ?? 0) > 20);
  assert.ok((askJson.answer?.evidence?.classicalCitations?.length ?? 0) >= 1);

  // 7. POST /api/hop-ban
  const hopRes = await fetch(`${origin}/api/hop-ban`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      personA: DEMO_BIRTH_INPUT,
      personB: {
        ...DEMO_BIRTH_INPUT,
        name: 'Trần Thu Hà',
        gender: 'female',
        year: 2007,
        month: 4,
        day: 16,
        hour: 10,
        minute: 30,
      },
      activeSilo: 'nam-phai',
      targetYear: 2026,
    }),
  });
  assert.equal(hopRes.status, 200, 'POST /api/hop-ban must return 200');
  assertApiSecurityHeaders(hopRes, 'POST /api/hop-ban');
  const hopJson = await hopRes.json();
  assert.equal(hopJson?.honNhan?.pillars?.length, 5);
  assert.equal(hopJson?.hopTac?.pillars?.length, 5);
  assert.equal(hopJson?.crossPhiHoaFlights?.length, 8);

  // 8. POST /api/rectification/init & /step
  const rectInitRes = await fetch(`${origin}/api/rectification/init`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      birthInput: { ...DEMO_BIRTH_INPUT, birthTimeMode: 'UNKNOWN' },
    }),
  });
  assert.equal(rectInitRes.status, 200, 'POST /api/rectification/init must return 200');
  assertApiSecurityHeaders(rectInitRes, 'POST /api/rectification/init');
  const rectInitText = await rectInitRes.text();
  assert.equal(rectInitText.includes('compiledBank'), false, '/api/rectification/init leaked compiledBank');
  assert.equal(rectInitText.includes('questionsBank'), false, '/api/rectification/init leaked questionsBank');
  assert.equal(rectInitText.includes('likelihoodMatrixMicro'), false, '/api/rectification/init leaked likelihoodMatrixMicro');
  const rectInitJson = JSON.parse(rectInitText);
  const firstQ = rectInitJson.nextQuestion ?? rectInitJson.questions?.[0];
  const firstOpt = firstQ?.options?.[0];
  assert.ok(firstQ?.id && firstOpt?.id, 'Expected at least 1 question + option from /api/rectification/init');

  const rectStepRes = await fetch(`${origin}/api/rectification/step`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      birthInput: { ...DEMO_BIRTH_INPUT, birthTimeMode: 'UNKNOWN' },
      answers: [{ questionId: firstQ.id, optionId: firstOpt.id }],
    }),
  });
  assert.equal(rectStepRes.status, 200, 'POST /api/rectification/step must return 200');
  assertApiSecurityHeaders(rectStepRes, 'POST /api/rectification/step');
  const rectStepText = await rectStepRes.text();
  assert.equal(rectStepText.includes('compiledBank'), false, '/api/rectification/step leaked compiledBank');
  assert.equal(rectStepText.includes('questionsBank'), false, '/api/rectification/step leaked questionsBank');
  const rectStepJson = JSON.parse(rectStepText);
  assert.equal(typeof rectStepJson.confidence, 'number');
  if (rectStepJson.nextQuestion?.promptVi) {
    assert.equal(CHI_LEAK_REGEX.test(rectStepJson.nextQuestion.promptVi), false);
    for (const opt of rectStepJson.nextQuestion.options ?? []) {
      assert.equal(CHI_LEAK_REGEX.test(opt.labelVi ?? ''), false);
    }
  }

  // 9. GET / OPTIONS / POST /api/agent (JSON & Markdown) + /skill.md + /llms.txt
  const agentOpt = await fetch(`${origin}/api/agent`, { method: 'OPTIONS' });
  assert.equal(agentOpt.status, 204);
  assert.equal(agentOpt.headers.get('access-control-allow-origin'), '*');

  const agentManifest = await fetch(`${origin}/api/agent`);
  assert.equal(agentManifest.status, 200);
  assert.equal(agentManifest.headers.get('access-control-allow-origin'), '*');
  const manifestJson = await agentManifest.json();
  assert.equal(manifestJson.pricing, 'free');
  assert.ok(manifestJson.actions?.chart && manifestJson.actions?.synastry && manifestJson.actions?.iching && manifestJson.actions?.ask);

  const agentChartJsonRes = await fetch(`${origin}/api/agent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      action: 'chart',
      name: 'OpenClaw-E2E',
      createdAt: '2026-02-01T08:30:00Z',
      targetYear: 2026,
    }),
  });
  assert.equal(agentChartJsonRes.status, 200);
  assert.equal(agentChartJsonRes.headers.get('access-control-allow-origin'), '*');
  assertApiSecurityHeaders(agentChartJsonRes, 'POST /api/agent chart JSON');
  const agentChartRaw = await agentChartJsonRes.text();
  assert.ok(Buffer.byteLength(agentChartRaw, 'utf8') < 12_000, 'Agent JSON payload must stay < 12 KB');
  assert.equal(/\bVM-(CT|PT)-/.test(agentChartRaw), false);
  const agentChartJson = JSON.parse(agentChartRaw);
  assert.match(agentChartJson?.verification?.chartSha256 ?? '', /^[a-f0-9]{64}$/);
  assert.equal(agentChartJson?.verification?.hallucinationRate, '0%');

  const agentMdRes = await fetch(`${origin}/api/agent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'text/markdown' },
    body: JSON.stringify({
      action: 'iching',
      question: 'Should we ship verified E2E tests today?',
      coins: [7, 8, 9, 7, 8, 6],
    }),
  });
  assert.equal(agentMdRes.status, 200);
  assert.ok((agentMdRes.headers.get('content-type') ?? '').includes('text/markdown'));
  const agentMdText = await agentMdRes.text();
  assert.ok(agentMdText.includes('SHA-256'), 'Agent Markdown missing SHA-256 verification digest');

  const skillRes = await fetch(`${origin}/skill.md`);
  assert.equal(skillRes.status, 200);
  assert.ok((await skillRes.text()).includes('/api/agent'));

  const llmsRes = await fetch(`${origin}/llms.txt`);
  assert.equal(llmsRes.status, 200);
  assert.ok((await llmsRes.text()).includes('/skill.md'));

  // 10. Negative 400 / 405 / 413
  const badRes = await fetch(`${origin}/api/calendar/convert`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mode: 'solar-to-lunar', year: 1850, month: 13, day: 40 }),
  });
  assert.equal(badRes.status, 400);
  assertApiSecurityHeaders(badRes, '400 /api/calendar/convert');

  const badAskRes = await fetch(`${origin}/api/expert/ask`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ birthInput: DEMO_BIRTH_INPUT, questionText: 'a' }),
  });
  assert.equal(badAskRes.status, 400);
  assertApiSecurityHeaders(badAskRes, '400 /api/expert/ask');

  for (const probe of [
    { method: 'GET', path: '/api/chart/bundle' },
    { method: 'GET', path: '/api/expert/ask' },
    { method: 'GET', path: '/api/hop-ban' },
    { method: 'DELETE', path: '/api/agent' },
  ]) {
    const methodRes = await fetch(`${origin}${probe.path}`, { method: probe.method });
    assert.equal(methodRes.status, 405, `Expected 405 for ${probe.method} ${probe.path}, got ${methodRes.status}`);
    assertApiSecurityHeaders(methodRes, `405 ${probe.method} ${probe.path}`);
  }

  const bigRes = await fetch(`${origin}/api/chart/bundle`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...DEMO_BIRTH_INPUT, name: 'A'.repeat(300_000) }),
  });
  assert.equal(bigRes.status, 413, `Expected 413 for oversized payload, got ${bigRes.status}`);
  assertApiSecurityHeaders(bigRes, '413 POST /api/chart/bundle');

  const bigAgentRes = await fetch(`${origin}/api/agent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'iching', question: 'Q'.repeat(20_000) }),
  });
  assert.equal(bigAgentRes.status, 413, `Expected 413 for >16 KB /api/agent payload, got ${bigAgentRes.status}`);

  // 11. Negative 429 (concurrent burst so >=60 requests reliably land within serve-e2e's 2,500ms window; isolated IP in --serve mode)
  if (testRateLimit) {
    let got429 = null;
    const rateHeaders = isLiveUrl
      ? {}
      : { 'x-vercel-forwarded-for': '198.51.100.41' };
    for (let sent = 0; sent < 105 && !got429; sent += 35) {
      const responses = await Promise.all(
        Array.from({ length: 35 }, () =>
          fetch(`${origin}/api/locations?q=Ha&limit=1`, { headers: rateHeaders }),
        ),
      );
      got429 = responses.find((r) => r.status === 429) ?? null;
    }
    assert.ok(got429, 'Expected HTTP 429 rate-limit response under burst requests');
    assertApiSecurityHeaders(got429, '429 /api/locations');
    const retryAfter = got429.headers.get('retry-after');
    assert.ok(retryAfter !== null && retryAfter !== '', 'Expected Retry-After header on 429');
  }
}
