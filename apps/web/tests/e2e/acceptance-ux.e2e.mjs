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
const WEB_DIR = path.resolve(__dirname, '../..');
const DIST_INDEX = path.join(WEB_DIR, 'dist', 'index.html');

// ---------------------------------------------------------------------------
// Forbidden Jargon, Emoji, and Paywall Dictionaries (PROJECT.md § Interface Contracts)
// ---------------------------------------------------------------------------

const FORBIDDEN_DEFAULT_JARGON = [
  'xuất ảnh retina',
  'retina 2x',
  'vector gốc',
  'de440s',
  'wgs-84',
  'vincenty',
  'định bàn mù',
  'mỏ neo khách quan',
  'qđ 121-cp',
  'giao thoa bất biến',
  '#hash',
  'sha-256',
  'stratum',
  'axiom silo',
  'church-rosser',
  'millibits',
];

const FORBIDDEN_STEP2_JARGON = ['shannon', 'bits', 'bps'];
const FORBIDDEN_IMAGE_MODAL_JARGON = ['retina', 'vector gốc'];
const CHI_LEAK_REGEX =
  /(?<![\p{L}\p{N}_])(Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi|Dương chi|Âm chi)(?![\p{L}\p{N}_])/u;
const FORBIDDEN_EMOJIS = /[\u{1F52E}\u{2728}\u{26A1}\u{1F52C}\u{1F680}\u{1F4A1}]/u;
const FORBIDDEN_PAYWALL_PATTERNS =
  /mua gói|nâng cấp pro|trả phí để mở|mở khóa vip|subscription/i;

// ---------------------------------------------------------------------------
// CLI Parsing
// ---------------------------------------------------------------------------

function printUsage() {
  console.log(`Usage: node tests/e2e/acceptance-ux.e2e.mjs [options]

Options:
  --url <live_url>       Run against an already-running URL (skips local Vite server)
  --port <number>        Local Vite port (default: ephemeral free port on 127.0.0.1)
  --server preview|dev   Local Vite mode (default: preview if dist exists, else dev)
  --tier 1|2|3|4         Filter to specific tier (comma-separated or repeated allowed)
  --list                 Print structured test inventory without launching browser
  --json                 Emit structured JSON output to stdout
  --headed               Run Chromium with headless: false
  --help, -h             Show this help`);
}

function parseArgs(argv) {
  const opts = {
    url: null,
    port: null,
    serverMode: process.env.E2E_SERVER ?? (fs.existsSync(DIST_INDEX) ? 'preview' : 'dev'),
    tiers: new Set([1, 2, 3, 4]),
    tierFiltered: false,
    list: false,
    json: false,
    headed: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--list') {
      opts.list = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--headed') {
      opts.headed = true;
    } else if (arg === '--url' || arg.startsWith('--url=')) {
      const val = arg.includes('=') ? arg.slice('--url='.length) : argv[++i];
      if (!val) throw new Error('--url requires a value');
      const parsed = new URL(val);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error(`Invalid --url protocol '${parsed.protocol}' (expected http: or https:)`);
      }
      opts.url = parsed.toString().replace(/\/$/, '');
    } else if (arg === '--port' || arg.startsWith('--port=')) {
      const val = arg.includes('=') ? arg.slice('--port='.length) : argv[++i];
      const num = Number(val);
      if (!Number.isInteger(num) || num <= 0 || num > 65535) {
        throw new Error(`Invalid --port value: ${val}`);
      }
      opts.port = num;
    } else if (arg === '--server' || arg.startsWith('--server=')) {
      const val = arg.includes('=') ? arg.slice('--server='.length) : argv[++i];
      if (val !== 'preview' && val !== 'dev') {
        throw new Error(`Invalid --server value: ${val} (expected preview|dev)`);
      }
      opts.serverMode = val;
    } else if (arg === '--tier' || arg.startsWith('--tier=')) {
      const val = arg.includes('=') ? arg.slice('--tier='.length) : argv[++i];
      if (!val) throw new Error('--tier requires 1, 2, 3, or 4');
      if (!opts.tierFiltered) {
        opts.tiers = new Set();
        opts.tierFiltered = true;
      }
      for (const part of val.split(',')) {
        const t = Number(part.trim());
        if (![1, 2, 3, 4].includes(t)) {
          throw new Error(`Invalid --tier value: ${part}`);
        }
        opts.tiers.add(t);
      }
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }
  return opts;
}

// ---------------------------------------------------------------------------
// Process, Port & Browser Lifecycle
// ---------------------------------------------------------------------------

function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      if (!addr || typeof addr === 'string') {
        srv.close(() => reject(new Error('Failed to acquire ephemeral port')));
        return;
      }
      const { port } = addr;
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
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
    // Fall back to cache scan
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
      }
    }
  }
  return undefined;
}

function killProcessTree(proc) {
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

async function startViteServer(serverMode, port) {
  const viteBin = path.join(WEB_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  const args =
    serverMode === 'preview'
      ? [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort']
      : [viteBin, '--host', '127.0.0.1', '--port', String(port), '--strictPort'];

  const baseUrl = `http://127.0.0.1:${port}`;
  let logs = '';
  const proc = spawn(process.execPath, args, {
    cwd: WEB_DIR,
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
      throw new Error(`Vite ${serverMode} exited early (${proc.exitCode}):\n${logs}`);
    }
    try {
      const res = await fetch(`${baseUrl}/`);
      if (res.ok) return { proc, baseUrl };
    } catch {
      // Still starting
    }
    await new Promise((r) => setTimeout(r, 200));
  }

  killProcessTree(proc);
  throw new Error(`Timed out waiting for Vite ${serverMode} at ${baseUrl}\n${logs}`);
}

// ---------------------------------------------------------------------------
// Guarded Session, Layout/Axe Gates & Copy Audits
// ---------------------------------------------------------------------------

async function createSession(ctxEnv, viewport = { width: 1440, height: 900 }, extraContextOpts = {}) {
  const { browser, targetOrigin, isLiveUrl } = ctxEnv;
  const context = await browser.newContext({
    viewport,
    acceptDownloads: true,
    permissions: ['clipboard-read', 'clipboard-write'],
    ...extraContextOpts,
  });

  const externalFontAttempts = [];
  const externalOtherAttempts = [];
  const consoleErrors = [];
  const pageErrors = [];
  const failedOriginRequests = [];
  const httpErrorResponses = [];

  await context.route('**/*', async (route) => {
    const reqUrl = route.request().url();
    if (
      reqUrl.startsWith(`${targetOrigin}/`) ||
      reqUrl === targetOrigin ||
      reqUrl.startsWith('data:') ||
      reqUrl.startsWith('blob:')
    ) {
      await route.continue();
      return;
    }
    if (reqUrl.includes('fonts.googleapis.com') || reqUrl.includes('fonts.gstatic.com')) {
      externalFontAttempts.push(reqUrl);
    } else {
      externalOtherAttempts.push(reqUrl);
    }
    await route.abort();
  });

  const attachPage = (page) => {
    page.setDefaultTimeout(isLiveUrl ? 10_000 : 5_000);
    page.setDefaultNavigationTimeout(isLiveUrl ? 20_000 : 12_000);
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('requestfailed', (req) => {
      const reqUrl = req.url();
      if (reqUrl.startsWith(targetOrigin)) {
        failedOriginRequests.push(`${reqUrl}: ${req.failure()?.errorText ?? 'failed'}`);
      }
    });
    page.on('response', (res) => {
      const resUrl = res.url();
      if (resUrl.startsWith(targetOrigin) && res.status() >= 400) {
        httpErrorResponses.push(`${res.status()} ${resUrl}`);
      }
    });
  };

  const page = await context.newPage();
  attachPage(page);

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
      failedOriginRequests,
      [],
      `${label}: failed origin requests: ${failedOriginRequests.join(' | ')}`,
    );
    assert.deepEqual(
      httpErrorResponses,
      [],
      `${label}: HTTP >= 400 responses: ${httpErrorResponses.join(' | ')}`,
    );
  };

  return {
    context,
    page,
    attachPage,
    assertClean,
    telemetry: {
      externalFontAttempts,
      externalOtherAttempts,
      consoleErrors,
      pageErrors,
      failedOriginRequests,
      httpErrorResponses,
    },
  };
}

async function openApp(page, targetUrl) {
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  await page.locator('main, #vm-day, [aria-current="step"]').first().waitFor({ state: 'visible' });
}

async function waitForLoadedFonts(page) {
  const loadedFamilies = await page.evaluate(async () => {
    await document.fonts.ready;
    return Array.from(
      new Set(
        Array.from(document.fonts)
          .filter((f) => f.status === 'loaded')
          .map((f) => f.family.replace(/^['"]|['"]$/g, '')),
      ),
    );
  });

  for (const required of ['Newsreader', 'Be Vietnam Pro', 'JetBrains Mono']) {
    assert.ok(
      loadedFamilies.some((fam) => fam.toLowerCase().includes(required.toLowerCase())),
      `Expected local font '${required}' to load, got: [${loadedFamilies.join(', ')}]`,
    );
  }
}

async function assertStateLayoutAndAxe(page, label, { checkTouchTargets = true } = {}) {
  await page.waitForFunction(
    () => {
      const animated = document.querySelectorAll(
        '.vm-seal-stamp, .vm-modal-sheet, [role="dialog"], [role="tabpanel"]',
      );
      for (const el of animated) {
        const style = window.getComputedStyle(el);
        if (style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) < 0.99) {
          return false;
        }
      }
      return true;
    },
    { timeout: 4000 },
  );

  const layout = await page.evaluate((shouldCheckTargets) => {
    const overflowPx = document.documentElement.scrollWidth - window.innerWidth;
    const undersized = [];
    if (shouldCheckTargets) {
      const controls = document.querySelectorAll('button, input, select, [role="tab"], a[href]');
      for (const el of controls) {
        if (el.closest('svg')) continue;
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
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
            text: (el.textContent || el.getAttribute('aria-label') || el.id || '').trim().slice(0, 40),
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
  }, checkTouchTargets);

  assert.ok(
    layout.overflowPx <= 0,
    `${label}: horizontal overflow detected (${layout.scrollWidth} > ${layout.innerWidth})`,
  );
  assert.deepEqual(
    layout.undersized,
    [],
    `${label}: interactive controls < 44x44px: ${JSON.stringify(layout.undersized)}`,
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

async function getDefaultVisibleText(page) {
  return page.evaluate(() => {
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll('aside.vm-xray-drawer, [data-xray-drawer], script, style').forEach((el) => el.remove());
    const visibleText = clone.innerText || clone.textContent || '';
    const attrStrings = [];
    for (const attr of ['aria-label', 'title', 'placeholder']) {
      const rootAttr = clone.getAttribute(attr);
      if (rootAttr) attrStrings.push(rootAttr);
    }
    for (const el of clone.querySelectorAll('[aria-label], [title], [placeholder]')) {
      for (const attr of ['aria-label', 'title', 'placeholder']) {
        const val = el.getAttribute(attr);
        if (val) attrStrings.push(val);
      }
    }
    return `${visibleText} ${attrStrings.join(' ')}`.replace(/\s+/g, ' ').trim();
  });
}

function findForbiddenTerms(text, forbiddenList) {
  const lower = text.toLowerCase();
  return forbiddenList.filter((term) => lower.includes(term.toLowerCase()));
}

async function assertNoDefaultJargon(page, label) {
  const xrayCount = await page.locator('aside.vm-xray-drawer[role="dialog"]').count();
  assert.equal(xrayCount, 0, `${label}: ScholarlyXRayDrawer unexpectedly open during default copy check`);
  const text = await getDefaultVisibleText(page);
  const hits = findForbiddenTerms(text, FORBIDDEN_DEFAULT_JARGON);
  assert.deepEqual(hits, [], `${label}: forbidden technical jargon found in default UI: ${hits.join(', ')}`);
}

// ---------------------------------------------------------------------------
// Resilient Opaque-Box Selectors & Interaction Helpers
// ---------------------------------------------------------------------------

function getStep1Form(page) {
  return page
    .locator('section[aria-labelledby="step1-form-heading"], form, main section')
    .filter({ has: page.locator('#vm-day') })
    .first();
}

async function getActiveStepNumber(page) {
  const stepperBtns = page.locator('nav.vm-stepper button, nav[aria-label*="bước" i] button');
  const count = await stepperBtns.count();
  for (let i = 0; i < count; i++) {
    if ((await stepperBtns.nth(i).getAttribute('aria-current')) === 'step') {
      return i + 1;
    }
  }
  return null;
}

async function fillInput(page, selector, value) {
  const input = page.locator(selector);
  await input.click();
  await input.fill(value);
}

async function selectLocationCombobox(combobox, queryText) {
  await combobox.click();
  await combobox.fill(queryText);
  const option = combobox.page().locator('[role="option"]').first();
  await option.waitFor({ state: 'visible' });
  await option.click();
}

function getPalaceSheetTab(page) {
  return page
    .locator('[role="tablist"] [role="tab"]')
    .filter({ hasText: /Lá số 12 cung|Bản Đồ 12 Cung/i })
    .first();
}

function getBaziTab(page) {
  return page
    .locator('[role="tablist"] [role="tab"]')
    .filter({ hasText: /Bát Tự|Tứ Trụ/i })
    .first();
}

function getTopographicTab(page) {
  return page
    .locator('[role="tablist"] [role="tab"]')
    .filter({ hasText: /Biểu đồ tròn|Vòng Niên Luân|Đồng Mức/i })
    .first();
}

function getPresetButtons(page) {
  return page.locator(
    '.vm-preset-pills button, .vm-preset-card, [data-testid="preset-strip"] button, .vm-preset-bar button',
  );
}

async function switchToLunarCalendar(page) {
  await page
    .locator('[aria-label="Chọn loại lịch nhập ngày sinh"]')
    .getByRole('button', { name: /Âm lịch/i })
    .first()
    .click();
}

function getAdvancedDisclosureButton(step1Form) {
  return step1Form
    .locator('button[aria-expanded]')
    .filter({ hasText: /nâng cao|tùy chọn|mở rộng|chi tiết|thêm/i })
    .first();
}

async function ensureStep1BirthDateFilled(page) {
  const d = await page.locator('#vm-day').inputValue();
  const m = await page.locator('#vm-month').inputValue();
  const y = await page.locator('#vm-year').inputValue();
  if (!d) await fillInput(page, '#vm-day', '15');
  if (!m) await fillInput(page, '#vm-month', '8');
  if (!y) await fillInput(page, '#vm-year', '1995');
}

async function goToStep3FromStep1Exact(page) {
  await ensureStep1BirthDateFilled(page);
  const step1Form = getStep1Form(page);
  const step3Btn = step1Form
    .getByRole('button', { name: /xem.*luận giải|xem lá số|luận giải ngay/i })
    .first();
  assert.ok((await step3Btn.count()) > 0, 'Expected Step 1 button to navigate directly to Step 3 reading');
  await step3Btn.click();
  await page.locator('section.vm-exec-summary, [aria-labelledby="exec-summary-heading"]').first().waitFor({
    state: 'visible',
  });
}

async function goToStep2FromStep1(page) {
  await ensureStep1BirthDateFilled(page);
  const step1Form = getStep1Form(page);
  const step2Btn = step1Form
    .getByRole('button', { name: /bước 2|chưa chắc giờ|kiểm tra lại|kiểm tra giờ|tìm giờ|bắt mạch/i })
    .first();
  assert.ok((await step2Btn.count()) > 0, 'Expected Step 1 button to navigate to Step 2');
  await step2Btn.click();
  await page.locator('#step2-question-heading, section[aria-labelledby="step2-bayes-heading"]').first().waitFor({
    state: 'visible',
  });
}

async function answerStep2AndLock(page) {
  const questionSection = page.locator('section[aria-labelledby="step2-question-heading"]');
  for (let i = 0; i < 6; i++) {
    if ((await questionSection.locator('.vm-seal-stamp').count()) > 0) break;
    const optionBtns = questionSection
      .locator('button.vm-btn, [role="radiogroup"] button, div button')
      .filter({ hasNotText: /đặt lại|bỏ qua|bắt mạch lại|bước 3|luận giải|mở hồ sơ/i });
    const count = await optionBtns.count();
    if (count === 0) break;
    await optionBtns.first().click();
  }
  if ((await questionSection.locator('.vm-seal-stamp').count()) === 0) {
    await page
      .locator('section[aria-labelledby="step2-bayes-heading"] button', { hasText: /Chọn/i })
      .first()
      .click();
  }
  await questionSection.locator('.vm-seal-stamp').first().waitFor({ state: 'visible' });
}

async function proceedStep2ToStep3(page) {
  await page
    .getByRole('button', { name: /Mở Hồ Sơ Luận Giải|Luận Giải.*Bước 3|Xem lá số/i })
    .first()
    .click();
  await page.locator('section.vm-exec-summary, [aria-labelledby="exec-summary-heading"]').first().waitFor({
    state: 'visible',
  });
}

function getImageModalTrigger(page) {
  return page
    .locator('header, main')
    .getByRole('button', { name: /lưu ảnh|tải ảnh|xuất ảnh|tải lá số|in ấn|xuất bản/i })
    .first();
}

function getImageModalDialog(page) {
  return page
    .locator('[role="dialog"]')
    .filter({ has: page.locator('svg[viewBox="0 0 1600 1200"]') })
    .first();
}

function getFooterDonateTrigger(page) {
  return page
    .locator('[data-testid="donate-trigger"]')
    .or(
      page
        .locator('footer button, footer a')
        .filter({ hasText: /ủng hộ|donate|vietqr|mời|cà phê|trà|tặng|đồng hành/i }),
    )
    .first();
}

async function getVisibleDonateContainer(page) {
  const candidates = page.locator(
    '[data-testid="donate-section"], [data-testid="donate-modal"], [role="dialog"]:has-text("0834310806"), section:has-text("0834310806"), aside:has-text("0834310806"), footer:has-text("0834310806")',
  );
  const count = await candidates.count();
  for (let i = count - 1; i >= 0; i--) {
    const loc = candidates.nth(i);
    if (await loc.isVisible()) return loc;
  }
  return candidates.first();
}

async function assertDonateContent(container, label) {
  assert.ok((await container.count()) > 0, `${label}: Donate container with 0834310806 not found`);
  await container.scrollIntoViewIfNeeded();
  const txt = (await container.innerText()) ?? '';
  assert.match(txt, /\bMB(\s*Bank)?\b/i, `${label}: Donate missing MB Bank label`);
  assert.ok(txt.includes('NGUYEN THANH THE'), `${label}: Donate missing NGUYEN THANH THE`);
  assert.ok(txt.includes('0834310806'), `${label}: Donate missing 0834310806`);

  const qrImg = container
    .locator('img[src*="vietqr" i], img[src*="mb-vietqr" i], img[alt*="vietqr" i], img[alt*="MB" i]')
    .first();
  assert.ok((await qrImg.count()) > 0, `${label}: VietQR <img> element not found`);
  await qrImg.waitFor({ state: 'visible' });
  const imgState = await qrImg.evaluate(async (el) => {
    if (!el.complete) {
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 5000);
        const done = () => {
          clearTimeout(timer);
          resolve();
        };
        el.addEventListener('load', done, { once: true });
        el.addEventListener('error', done, { once: true });
      });
    }
    return {
      complete: el.complete,
      naturalWidth: el.naturalWidth,
      naturalHeight: el.naturalHeight,
      alt: el.getAttribute('alt') ?? '',
      src: el.getAttribute('src') ?? '',
    };
  });
  assert.equal(imgState.complete, true, `${label}: VietQR image not complete (${imgState.src})`);
  assert.ok(imgState.naturalWidth > 0, `${label}: VietQR naturalWidth is 0 (${imgState.src})`);
  assert.ok(imgState.naturalHeight > 0, `${label}: VietQR naturalHeight is 0 (${imgState.src})`);
  return { qrImg, imgState };
}

async function copyDonateAccountAndVerify(page, container, label) {
  const copyBtn = container.getByRole('button', { name: /sao chép|copy|chép/i }).first();
  assert.ok((await copyBtn.count()) > 0, `${label}: Copy account button not found`);
  const box = await copyBtn.boundingBox();
  assert.ok(
    box && box.width >= 43.5 && box.height >= 43.5,
    `${label}: Copy button smaller than 44x44px (${JSON.stringify(box)})`,
  );
  await copyBtn.click();
  let clipboardText = null;
  try {
    clipboardText = await page.evaluate(() => navigator.clipboard.readText());
  } catch {
    clipboardText = null;
  }
  if (clipboardText !== null) {
    assert.ok(
      clipboardText.includes('0834310806'),
      `${label}: Clipboard expected 0834310806, got '${clipboardText}'`,
    );
  } else {
    const btnText = (await copyBtn.innerText()) ?? '';
    assert.match(btnText, /đã chép|copied|đã sao chép/i, `${label}: Copy feedback missing`);
  }
  return copyBtn;
}

// ---------------------------------------------------------------------------
// Test Registry (88 Tests: 36 T1 + 36 T2 + 10 T3 + 6 T4)
// ---------------------------------------------------------------------------

const registry = [];
function registerTest(id, tier, feature, name, fn) {
  registry.push({ id, tier, feature, name, fn });
}

// ===========================================================================
// TIER 1 — Isolated Feature Coverage (36 Tests: 6 per Feature F1–F6)
// ===========================================================================

// --- F1: First-Screen Mobile & Desktop Clarity (6) ---
registerTest('T1-F1-01', 1, 'F1', 'Mobile 375x812 compact header <= 140px', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    const header = s.page.locator('header.vm-header, header').first();
    await header.waitFor({ state: 'visible' });
    const box = await header.boundingBox();
    assert.ok(box && box.height <= 140, `Expected mobile header height <= 140px, got ${box?.height}`);
    s.assertClean('T1-F1-01');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F1-02', 1, 'F1', 'Mobile 375x812 Step 1 birth form starts above fold (y < 812)', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    const form = getStep1Form(s.page);
    await form.waitFor({ state: 'visible' });
    const formBox = await form.boundingBox();
    assert.ok(formBox && formBox.y < 812, `Expected Step 1 birth form y < 812, got ${formBox?.y}`);
    const dayBox = await s.page.locator('#vm-day').boundingBox();
    assert.ok(dayBox && dayBox.y < 812, `Expected #vm-day above fold (< 812), got ${dayBox?.y}`);
    s.assertClean('T1-F1-02');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F1-03', 1, 'F1', 'Desktop 1440x900 Step 1 birth form & primary CTA above fold', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    const form = getStep1Form(s.page);
    const formBox = await form.boundingBox();
    assert.ok(formBox && formBox.y < 812, `Expected desktop Step 1 form y < 812, got ${formBox?.y}`);
    const primaryCta = form.locator('button.vm-btn-primary').first();
    const ctaBox = await primaryCta.boundingBox();
    assert.ok(
      ctaBox && ctaBox.y + ctaBox.height <= 900,
      `Expected desktop primary CTA within 900px fold, got bottom=${ctaBox ? ctaBox.y + ctaBox.height : null}`,
    );
    s.assertClean('T1-F1-03');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F1-04', 1, 'F1', 'Full 12-ring polar chart hidden on default Step 1 (mobile & desktop)', async (ctxEnv) => {
  for (const vp of [
    { width: 375, height: 812 },
    { width: 1440, height: 900 },
  ]) {
    const s = await createSession(ctxEnv, vp);
    try {
      await openApp(s.page, ctxEnv.targetUrl);
      const polar = s.page.locator('svg[viewBox="0 0 640 640"]');
      const count = await polar.count();
      const visible = count > 0 ? await polar.first().isVisible() : false;
      assert.equal(
        visible,
        false,
        `Full 12-ring polar chart must be hidden on default Step 1 (${vp.width}x${vp.height})`,
      );
      s.assertClean(`T1-F1-04-${vp.width}`);
    } finally {
      await s.context.close();
    }
  }
});

registerTest('T1-F1-05', 1, 'F1', 'Advanced Step 1 options collapsed initially and expand on toggle', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    const form = getStep1Form(s.page);
    for (const sel of ['#vm-cal-mode', '#vm-leap-policy', '#vm-career-cat']) {
      const loc = s.page.locator(sel);
      const visible = (await loc.count()) > 0 ? await loc.first().isVisible() : false;
      assert.equal(visible, false, `Advanced control ${sel} must be collapsed/hidden initially`);
    }
    const toggle = getAdvancedDisclosureButton(form);
    assert.ok((await toggle.count()) > 0, 'Expected Step 1 advanced options disclosure toggle button');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    for (const sel of ['#vm-cal-mode', '#vm-leap-policy', '#vm-career-cat']) {
      await s.page.locator(sel).waitFor({ state: 'visible' });
    }
    s.assertClean('T1-F1-05');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F1-06', 1, 'F1', 'Mobile 375x812 compact preset strip keeps birth form above fold & updates profile', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    const nameBefore = await s.page.locator('#vm-fullname').inputValue();
    assert.equal(nameBefore, '', 'Fresh page load must have clean empty #vm-fullname (no sample pre-filled)');
    const presets = getPresetButtons(s.page);
    const count = await presets.count();
    assert.ok(count >= 2, `Expected >= 2 sample preset buttons, got ${count}`);
    await presets.nth(1).click();
    const nameAfter = await s.page.locator('#vm-fullname').inputValue();
    assert.notEqual(nameAfter, nameBefore, 'Clicking second preset must update #vm-fullname');
    const dayBox = await s.page.locator('#vm-day').boundingBox();
    assert.ok(dayBox && dayBox.y < 812, `Expected #vm-day above fold (< 812), got ${dayBox?.y}`);
    s.assertClean('T1-F1-06');
  } finally {
    await s.context.close();
  }
});

// --- F2: Plain-Language Vietnamese Copy & Scholarly Isolation (6) ---
registerTest('T1-F2-01', 1, 'F2', 'Step 1 default view has zero forbidden technical jargon', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await assertNoDefaultJargon(s.page, 'T1-F2-01:step1');
    s.assertClean('T1-F2-01');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F2-02', 1, 'F2', 'Step 2 blind rectification has zero jargon, entropy, or Địa Chi leaks', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await s.page.getByRole('button', { name: /không nhớ giờ/i }).click();
    await goToStep2FromStep1(s.page);
    await assertNoDefaultJargon(s.page, 'T1-F2-02:step2');

    const questionSection = s.page.locator('section[aria-labelledby="step2-question-heading"]');
    const secText = (await questionSection.innerText()) ?? '';
    const step2Hits = findForbiddenTerms(secText, FORBIDDEN_STEP2_JARGON);
    assert.deepEqual(step2Hits, [], `Step 2 leaked entropy/bits jargon: ${step2Hits.join(', ')}`);

    const headingTxt = (await questionSection.locator('h2, h3').allInnerTexts()).join(' ');
    assert.equal(CHI_LEAK_REGEX.test(headingTxt), false, `Step 2 heading leaked Địa Chi: ${headingTxt}`);

    const optionBtns = questionSection
      .locator('button')
      .filter({ hasNotText: /đặt lại|bỏ qua|bắt mạch lại|bước 3|luận giải|mở hồ sơ/i });
    const optCount = await optionBtns.count();
    for (let i = 0; i < optCount; i++) {
      const optTxt = (await optionBtns.nth(i).innerText()) ?? '';
      assert.equal(CHI_LEAK_REGEX.test(optTxt), false, `Step 2 option leaked Địa Chi: ${optTxt}`);
    }
    s.assertClean('T1-F2-02');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F2-03', 1, 'F2', 'Step 3 reading, timeline, chapters, and footer have zero forbidden jargon', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await assertNoDefaultJargon(s.page, 'T1-F2-03:step3');
    s.assertClean('T1-F2-03');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F2-04', 1, 'F2', 'HTML lang="vi", title, and meta description use plain Vietnamese', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    const meta = await s.page.evaluate(() => ({
      lang: document.documentElement.getAttribute('lang'),
      title: document.title,
      desc: document.querySelector('meta[name="description"]')?.getAttribute('content') ?? '',
    }));
    assert.equal(meta.lang, 'vi', `Expected html[lang="vi"], got ${meta.lang}`);
    assert.match(meta.title, /vận mệnh/i, `Expected title to mention Vận Mệnh, got '${meta.title}'`);
    const titleHits = findForbiddenTerms(`${meta.title} ${meta.desc}`, FORBIDDEN_DEFAULT_JARGON);
    assert.deepEqual(titleHits, [], `Title/meta leaked technical jargon: ${titleHits.join(', ')}`);
    s.assertClean('T1-F2-04');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F2-05', 1, 'F2', 'Zero raw Unicode emojis across Step 1, Step 2, Step 3, and Footer', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    const t1 = await getDefaultVisibleText(s.page);
    assert.equal(FORBIDDEN_EMOJIS.test(t1), false, 'Step 1 contains forbidden UI emoji');

    await s.page.getByRole('button', { name: /không nhớ giờ/i }).click();
    await goToStep2FromStep1(s.page);
    const t2 = await getDefaultVisibleText(s.page);
    assert.equal(FORBIDDEN_EMOJIS.test(t2), false, 'Step 2 contains forbidden UI emoji');

    await answerStep2AndLock(s.page);
    await proceedStep2ToStep3(s.page);
    const t3 = await getDefaultVisibleText(s.page);
    assert.equal(FORBIDDEN_EMOJIS.test(t3), false, 'Step 3 contains forbidden UI emoji');
    s.assertClean('T1-F2-05');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F2-06', 1, 'F2', 'Step 3 citation chip expands cleanly without nodeId/silo/stratum/bps leaks', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    const chipBtn = s.page
      .locator('section[aria-labelledby^="sec-heading-"] button[aria-expanded]')
      .first();
    await chipBtn.waitFor({ state: 'visible' });
    await chipBtn.click();
    assert.equal(await chipBtn.getAttribute('aria-expanded'), 'true');
    const drawer = s.page.locator('section[aria-labelledby^="sec-heading-"] .prov-drawer').first();
    await drawer.waitFor({ state: 'visible' });
    const txt = (await drawer.innerText()) ?? '';
    assert.match(txt, /Tính chất:|Điển tịch tham chiếu:|Nghĩa sát chữ:/);
    assert.equal(/nodeId=|silo=|stratum=|\bbps\b/i.test(txt), false, `Citation drawer leaked raw debug keys: ${txt}`);
    s.assertClean('T1-F2-06');
  } finally {
    await s.context.close();
  }
});

// --- F3: Core Reading & Birth-Hour Flows (6) ---
registerTest('T1-F3-01', 1, 'F3', 'EXACT_TIME primary CTA navigates directly to Step 3 reading', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await ensureStep1BirthDateFilled(s.page);
    await s.page.getByRole('button', { name: /Giờ chính xác/i }).click();
    const form = getStep1Form(s.page);
    const primaryCta = form.locator('button.vm-btn-primary').first();
    await primaryCta.click();
    const step = await getActiveStepNumber(s.page);
    assert.equal(step, 3, `Expected EXACT_TIME primary CTA to go straight to Step 3, landed on Step ${step}`);
    await s.page.locator('section.vm-exec-summary').waitFor({ state: 'visible' });
    await s.page.locator('section[aria-labelledby="monthly-transit-heading"]').waitFor({ state: 'visible' });
    assert.equal(await s.page.locator('section[aria-labelledby^="sec-heading-"]').count(), 7);
    s.assertClean('T1-F3-01');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F3-02', 1, 'F3', 'EXACT_TIME secondary CTA opens Step 2 birth-hour verification', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await ensureStep1BirthDateFilled(s.page);
    await s.page.getByRole('button', { name: /Giờ chính xác/i }).click();
    const form = getStep1Form(s.page);
    const secondaryStep2 = form
      .locator('button:not(.vm-btn-primary)')
      .filter({ hasText: /chưa chắc giờ|kiểm tra lại|kiểm tra giờ|tìm giờ|bắt mạch|bước 2/i })
      .first();
    assert.ok(
      (await secondaryStep2.count()) > 0,
      'Expected secondary non-primary Step 2 option when EXACT_TIME is selected',
    );
    await secondaryStep2.click();
    const step = await getActiveStepNumber(s.page);
    assert.equal(step, 2, `Expected secondary CTA to navigate to Step 2, landed on Step ${step}`);
    await s.page.locator('#step2-question-heading').waitFor({ state: 'visible' });
    s.assertClean('T1-F3-02');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F3-03', 1, 'F3', 'UNKNOWN mode unmounts hour, runs Step 2 12 candidates, locks Seal, enters Step 3', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await s.page.getByRole('button', { name: /không nhớ giờ/i }).click();
    assert.equal(await s.page.locator('#vm-hour').count(), 0, '#vm-hour must unmount in UNKNOWN mode');
    await goToStep2FromStep1(s.page);
    assert.equal(
      await s.page.locator('section[aria-labelledby="step2-bayes-heading"] button', { hasText: /Chọn/i }).count(),
      12,
    );
    await answerStep2AndLock(s.page);
    await proceedStep2ToStep3(s.page);
    assert.equal(await getActiveStepNumber(s.page), 3);
    s.assertClean('T1-F3-03');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F3-04', 1, 'F3', 'TIME_WINDOW renders 5 window chips, sets aria-pressed, narrows in Step 2', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await s.page.getByRole('button', { name: /Khoảng buổi/i }).click();
    for (const label of ['Sáng', 'Trưa', 'Chiều', 'Tối', 'Đêm']) {
      await s.page.getByRole('button', { name: new RegExp(`^${label}\\b`, 'i') }).first().waitFor({ state: 'visible' });
    }
    const chieuBtn = s.page.getByRole('button', { name: /^Chiều\b/i }).first();
    await chieuBtn.click();
    assert.equal(await chieuBtn.getAttribute('aria-pressed'), 'true');
    await goToStep2FromStep1(s.page);
    assert.equal(await getActiveStepNumber(s.page), 2);
    s.assertClean('T1-F3-04');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F3-05', 1, 'F3', 'All 3 sample presets update birth fields & true solar time deterministically', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    const presets = getPresetButtons(s.page);
    const count = await presets.count();
    assert.equal(count, 3, `Expected 3 sample presets, got ${count}`);
    const snapshots = new Set();
    for (let i = 0; i < 3; i++) {
      await presets.nth(i).click();
      const name = await s.page.locator('#vm-fullname').inputValue();
      const yr = await s.page.locator('#vm-year').inputValue();
      const telemetry = (await s.page.locator('[aria-labelledby="step1-telemetry-heading"]').innerText()) ?? '';
      assert.ok(name.length > 0 && yr.length === 4);
      assert.match(telemetry, /\d{1,2}:\d{2}/);
      snapshots.add(`${name}|${yr}`);
    }
    assert.equal(snapshots.size, 3, 'All 3 presets must produce distinct name/year states');
    s.assertClean('T1-F3-05');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F3-06', 1, 'F3', 'Custom profile entry reflects name & computed chart in Step 3', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await fillInput(s.page, '#vm-fullname', 'Trần Văn An');
    await s.page.locator('#vm-gender').selectOption('female');
    await fillInput(s.page, '#vm-year', '1995');
    await fillInput(s.page, '#vm-month', '8');
    await fillInput(s.page, '#vm-day', '15');
    await fillInput(s.page, '#vm-hour', '14');
    await fillInput(s.page, '#vm-minute', '30');
    await selectLocationCombobox(s.page.locator('input[role="combobox"]').first(), 'Đà Nẵng');
    await goToStep3FromStep1Exact(s.page);
    const summaryText = (await s.page.locator('section.vm-exec-summary').innerText()) ?? '';
    assert.ok(summaryText.includes('Trần Văn An'), `Step 3 summary missing custom name: ${summaryText.slice(0, 120)}`);
    s.assertClean('T1-F3-06');
  } finally {
    await s.context.close();
  }
});

// --- F4: Free Access & MB Bank VietQR Donate Integration (6) ---
registerTest('T1-F4-01', 1, 'F4', 'Step 3 post-reading Donate section displays MB Bank, NGUYEN THANH THE, 0834310806', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    const container = await getVisibleDonateContainer(s.page);
    await assertDonateContent(container, 'T1-F4-01');
    s.assertClean('T1-F4-01');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F4-02', 1, 'F4', 'VietQR image loads with complete===true and naturalWidth>0 on desktop & mobile', async (ctxEnv) => {
  for (const vp of [
    { width: 1440, height: 900 },
    { width: 375, height: 812 },
  ]) {
    const s = await createSession(ctxEnv, vp);
    try {
      await openApp(s.page, ctxEnv.targetUrl);
      await goToStep3FromStep1Exact(s.page);
      const container = await getVisibleDonateContainer(s.page);
      await assertDonateContent(container, `T1-F4-02-${vp.width}`);
      s.assertClean(`T1-F4-02-${vp.width}`);
    } finally {
      await s.context.close();
    }
  }
});

registerTest('T1-F4-03', 1, 'F4', 'Donate copy-account button >= 44x44px and copies 0834310806', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    const container = await getVisibleDonateContainer(s.page);
    await assertDonateContent(container, 'T1-F4-03');
    await copyDonateAccountAndVerify(s.page, container, 'T1-F4-03');
    s.assertClean('T1-F4-03');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F4-04', 1, 'F4', 'Step 1 non-blocking footer donate trigger opens VietQR details cleanly', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    const trigger = getFooterDonateTrigger(s.page);
    assert.ok((await trigger.count()) > 0, 'Expected non-blocking footer donate trigger');
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    const container = await getVisibleDonateContainer(s.page);
    await assertDonateContent(container, 'T1-F4-04');
    s.assertClean('T1-F4-04');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F4-05', 1, 'F4', 'Zero paywalls or gated tiers across all steps, tabs, and modals', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    const checkNoPaywall = async (where) => {
      const txt = await getDefaultVisibleText(s.page);
      assert.equal(FORBIDDEN_PAYWALL_PATTERNS.test(txt), false, `${where}: paywall wording found`);
    };
    await checkNoPaywall('Step 1');

    await goToStep3FromStep1Exact(s.page);
    await checkNoPaywall('Step 3');

    await getPalaceSheetTab(s.page).click();
    await checkNoPaywall('12-Palace tab');

    await getBaziTab(s.page).click();
    await checkNoPaywall('Bazi-Liuyao tab');

    await getImageModalTrigger(s.page).click();
    await getImageModalDialog(s.page).waitFor({ state: 'visible' });
    await checkNoPaywall('Image Modal');
    await s.page.keyboard.press('Escape');
    s.assertClean('T1-F4-05');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F4-06', 1, 'F4', 'Mobile 375x812 footer donate drawer opens, verifies QR/copy, and closes cleanly', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    const trigger = getFooterDonateTrigger(s.page);
    assert.ok((await trigger.count()) > 0, 'Expected mobile footer donate trigger');
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    const container = await getVisibleDonateContainer(s.page);
    await assertDonateContent(container, 'T1-F4-06');
    await copyDonateAccountAndVerify(s.page, container, 'T1-F4-06');
    const closeBtn = container.getByRole('button', { name: /đóng|thu gọn/i }).first();
    assert.ok((await closeBtn.count()) > 0, 'Expected close button inside footer donate container');
    await closeBtn.click();
    await container.waitFor({ state: 'hidden' });
    assert.equal(
      await container.isVisible().catch(() => false),
      false,
      'Expected mobile footer donate dialog/drawer to be hidden or detached after close',
    );
    assert.equal(await s.page.locator('[role="dialog"]:has-text("0834310806")').count(), 0);
    await s.page.locator('#vm-fullname').click();
    s.assertClean('T1-F4-06');
  } finally {
    await s.context.close();
  }
});

// --- F5: Image Saving Modal (Plain Copy) & Privacy-Masked Sharing (6) ---
registerTest('T1-F5-01', 1, 'F5', 'Image saving trigger label has zero "Retina" and opens modal dialog', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    const triggers = s.page
      .locator('header, main')
      .getByRole('button', { name: /lưu ảnh|tải ảnh|xuất ảnh|tải lá số|in ấn|xuất bản/i });
    const count = await triggers.count();
    assert.ok(count >= 1, 'Expected at least one image saving trigger button');
    for (let i = 0; i < count; i++) {
      const label = ((await triggers.nth(i).innerText()) ?? '').toLowerCase();
      assert.equal(label.includes('retina'), false, `Image trigger contains "Retina": ${label}`);
    }
    await triggers.first().click();
    await getImageModalDialog(s.page).waitFor({ state: 'visible' });
    s.assertClean('T1-F5-01');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F5-02', 1, 'F5', 'Open image saving modal contains zero "Retina" or "Vector Gốc" jargon', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await getImageModalTrigger(s.page).click();
    const modal = getImageModalDialog(s.page);
    await modal.waitFor({ state: 'visible' });
    const modalText = (await modal.innerText()) ?? '';
    const hits = findForbiddenTerms(modalText, FORBIDDEN_IMAGE_MODAL_JARGON);
    assert.deepEqual(hits, [], `Image modal still contains forbidden jargon: ${hits.join(', ')}`);
    s.assertClean('T1-F5-02');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F5-03', 1, 'F5', 'Image modal SVG preview (1600x1200) embeds local woff2 fonts', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await getImageModalTrigger(s.page).click();
    const modal = getImageModalDialog(s.page);
    await modal.waitFor({ state: 'visible' });
    await s.page.waitForFunction(() => {
      const styleEl = document.querySelector('svg[viewBox="0 0 1600 1200"] defs style');
      return Boolean(styleEl && styleEl.textContent && styleEl.textContent.includes('data:font/woff2;base64,'));
    });
    s.assertClean('T1-F5-03');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F5-04', 1, 'F5', 'Image modal downloads valid 3200x2400 PNG (> 50 KB, IHDR check)', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await getImageModalTrigger(s.page).click();
    const modal = getImageModalDialog(s.page);
    await modal.waitFor({ state: 'visible' });
    await s.page.waitForFunction(() => {
      const styleEl = document.querySelector('svg[viewBox="0 0 1600 1200"] defs style');
      return Boolean(styleEl && styleEl.textContent && styleEl.textContent.includes('data:font/woff2;base64,'));
    });
    const pngBtn = modal.getByRole('button', { name: /PNG/i }).first();
    const [download] = await Promise.all([s.page.waitForEvent('download'), pngBtn.click()]);
    const pngPath = path.join(ctxEnv.tmpDir, `t1-f5-04-${download.suggestedFilename()}`);
    await download.saveAs(pngPath);
    const bytes = fs.readFileSync(pngPath);
    assert.ok(bytes.length > 50_000, `PNG too small: ${bytes.length} bytes`);
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(bytes.subarray(12, 16).toString('ascii'), 'IHDR');
    assert.equal(bytes.readUInt32BE(16), 3200);
    assert.equal(bytes.readUInt32BE(20), 2400);
    s.assertClean('T1-F5-04');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F5-05', 1, 'F5', 'Image modal switches cleanly between 12-Palace and Topographic layouts', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await getImageModalTrigger(s.page).click();
    const modal = getImageModalDialog(s.page);
    await modal.waitFor({ state: 'visible' });

    const tradBtn = modal.getByRole('button', { name: /12 Cung/i }).first();
    const topoBtn = modal.getByRole('button', { name: /Địa Hình|Vòng Niên Luân/i }).first();
    const svgBefore = await modal.locator('svg[viewBox="0 0 1600 1200"]').innerHTML();
    await topoBtn.click();
    assert.equal(await topoBtn.getAttribute('aria-pressed'), 'true');
    assert.equal(await tradBtn.getAttribute('aria-pressed'), 'false');
    const svgAfter = await modal.locator('svg[viewBox="0 0 1600 1200"]').innerHTML();
    assert.notEqual(svgAfter, svgBefore, 'Switching image modal layout must update SVG preview');
    await tradBtn.click();
    assert.equal(await tradBtn.getAttribute('aria-pressed'), 'true');
    s.assertClean('T1-F5-05');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F5-06', 1, 'F5', 'Image modal close button >= 44x44px and detaches modal', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await getImageModalTrigger(s.page).click();
    const modal = getImageModalDialog(s.page);
    await modal.waitFor({ state: 'visible' });
    const closeBtn = modal.getByRole('button', { name: /Đóng/i }).first();
    const box = await closeBtn.boundingBox();
    assert.ok(box && box.width >= 43.5 && box.height >= 43.5, `Close button < 44x44: ${JSON.stringify(box)}`);
    await closeBtn.click();
    await modal.waitFor({ state: 'detached' });
    s.assertClean('T1-F5-06');
  } finally {
    await s.context.close();
  }
});

// --- F6: Design Quality, Layout, Motion & WCAG AA Accessibility (6) ---
registerTest('T1-F6-01', 1, 'F6', 'Local @fontsource fonts load cleanly with zero external network requests', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await waitForLoadedFonts(s.page);
    s.assertClean('T1-F6-01');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F6-02', 1, 'F6', 'Full Step 1 -> Step 2 -> Step 3 -> Tabs navigation has 0 console/page/request errors', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await s.page.getByRole('button', { name: /không nhớ giờ/i }).click();
    await goToStep2FromStep1(s.page);
    await answerStep2AndLock(s.page);
    await proceedStep2ToStep3(s.page);
    await getPalaceSheetTab(s.page).click();
    await getBaziTab(s.page).click();
    await getTopographicTab(s.page).click();
    s.assertClean('T1-F6-02');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F6-03', 1, 'F6', 'Desktop 1440x900 zero overflow & zero Axe AA violations across Steps 1, 2, 3', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await assertStateLayoutAndAxe(s.page, 'T1-F6-03:step1');

    await s.page.getByRole('button', { name: /không nhớ giờ/i }).click();
    await goToStep2FromStep1(s.page);
    await assertStateLayoutAndAxe(s.page, 'T1-F6-03:step2');

    await answerStep2AndLock(s.page);
    await proceedStep2ToStep3(s.page);
    await assertStateLayoutAndAxe(s.page, 'T1-F6-03:step3');
    s.assertClean('T1-F6-03');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F6-04', 1, 'F6', 'Mobile 375x812 zero overflow, >= 44px controls, & 0 Axe AA violations on Steps 1, 2, 3', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await assertStateLayoutAndAxe(s.page, 'T1-F6-04:step1');

    await s.page.getByRole('button', { name: /không nhớ giờ/i }).click();
    await goToStep2FromStep1(s.page);
    await assertStateLayoutAndAxe(s.page, 'T1-F6-04:step2');

    await answerStep2AndLock(s.page);
    await proceedStep2ToStep3(s.page);
    await assertStateLayoutAndAxe(s.page, 'T1-F6-04:step3');
    s.assertClean('T1-F6-04');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F6-05', 1, 'F6', 'Mobile MobilePalaceDeck prev/next/pills keep SelectedPalaceDrawer closed until CTA click', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await getPalaceSheetTab(s.page).click();

    const deckHeader = s.page.locator('span.mono', { hasText: 'THẺ 12 CUNG ·' });
    await deckHeader.waitFor({ state: 'visible' });
    const initial = (await deckHeader.innerText()) ?? '';
    const drawer = s.page.locator('aside.vm-palace-drawer[role="dialog"]');
    assert.equal(await drawer.count(), 0);

    await s.page.getByRole('button', { name: 'Cung tiếp' }).click();
    await s.page.waitForTimeout(300);
    assert.notEqual((await deckHeader.innerText()) ?? '', initial);
    assert.equal(await drawer.count(), 0);

    await s.page.getByRole('button', { name: 'Cung trước' }).click();
    await s.page.waitForTimeout(300);
    assert.equal((await deckHeader.innerText()) ?? '', initial);
    assert.equal(await drawer.count(), 0);

    await s.page.locator('[role="group"][aria-label*="12 cung" i] button').nth(4).click();
    await s.page.waitForTimeout(300);
    assert.equal(await drawer.count(), 0);

    const detailBtn = s.page.locator('.mobile-palace-card').nth(4).getByRole('button', { name: /Xem chi tiết Cung/i });
    const box = await detailBtn.boundingBox();
    assert.ok(box && box.width >= 43.5 && box.height >= 43.5);
    await detailBtn.click();
    await drawer.waitFor({ state: 'visible' });
    s.assertClean('T1-F6-05');
  } finally {
    await s.context.close();
  }
});

registerTest('T1-F6-06', 1, 'F6', 'Desktop 12-Palace Mệnh click renders 4 Tam Phương Tứ Chính SVG paths & opens drawer', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await getPalaceSheetTab(s.page).click();
    await s.page.locator('.laso-palace.menh-palace').click();
    const paths = s.page.locator('.laso-grid svg[viewBox="0 0 400 400"] path');
    assert.equal(await paths.count(), 4);
    assert.equal(await paths.nth(3).getAttribute('stroke'), 'var(--astral-gold)');
    await s.page.locator('aside.vm-palace-drawer[role="dialog"]').waitFor({ state: 'visible' });
    s.assertClean('T1-F6-06');
  } finally {
    await s.context.close();
  }
});

// ===========================================================================
// TIER 2 — Boundary & Corner Cases (36 Tests: 6 per Feature F1–F6)
// ===========================================================================

// --- F1 Boundaries (6) ---
registerTest('T2-F1-01', 2, 'F1', 'Ultra-narrow 320x568 viewport keeps Step 1 & Step 3 overflow-free and inputs unclipped', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 320, height: 568 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    const metrics = await s.page.evaluate(() => {
      const overflow = document.documentElement.scrollWidth - window.innerWidth;
      const day = document.querySelector('#vm-day')?.getBoundingClientRect();
      const name = document.querySelector('#vm-fullname')?.getBoundingClientRect();
      return { overflow, dayRight: day?.right ?? 0, nameRight: name?.right ?? 0 };
    });
    assert.ok(metrics.overflow <= 0, `Overflow at 320px: ${metrics.overflow}px`);
    assert.ok(metrics.dayRight <= 320 && metrics.nameRight <= 320, `Input clipped beyond 320px: ${JSON.stringify(metrics)}`);
    await goToStep3FromStep1Exact(s.page);
    const step3Metrics = await s.page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    assert.ok(
      step3Metrics.scrollWidth <= 320,
      `Step 3 overflow at 320px: ${step3Metrics.scrollWidth} > ${step3Metrics.innerWidth}`,
    );
    s.assertClean('T2-F1-01');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F1-02', 2, 'F1', 'Step 1 advanced disclosure toggles cleanly and preserves careerCategory selection', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    const form = getStep1Form(s.page);
    const toggle = getAdvancedDisclosureButton(form);
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    await s.page.locator('#vm-career-cat').selectOption('finance_business');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    assert.equal(await s.page.locator('#vm-career-cat').inputValue(), 'finance_business');
    s.assertClean('T2-F1-02');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F1-03', 2, 'F1', 'Mobile rapid certainty switching EXACT -> WINDOW -> UNKNOWN -> EXACT', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await s.page.getByRole('button', { name: /Khoảng buổi/i }).click();
    assert.equal(await s.page.locator('#vm-hour').count(), 0);
    await s.page.getByRole('button', { name: /không nhớ giờ/i }).click();
    assert.equal(await s.page.locator('#vm-hour').count(), 0);
    await s.page.getByRole('button', { name: /Giờ chính xác/i }).click();
    await s.page.locator('#vm-hour').waitFor({ state: 'visible' });
    await s.page.locator('#vm-minute').waitFor({ state: 'visible' });
    const overflow = await s.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 0, `Overflow after rapid certainty switch: ${overflow}`);
    s.assertClean('T2-F1-03');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F1-04', 2, 'F1', 'Mobile 375x812 blur closes Nơi sinh autocomplete, empty fullName & currentLocation navigate to Step 3', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await fillInput(s.page, '#vm-fullname', '');
    const form = getStep1Form(s.page);
    const comboboxes = s.page.locator('input[role="combobox"]');
    await comboboxes.nth(0).click();
    await comboboxes.nth(0).fill('   ');
    await s.page.locator('.vm-autocomplete-list').first().waitFor({ state: 'visible' });
    await comboboxes.nth(0).evaluate((el) => el.blur());
    assert.equal(await s.page.locator('.vm-autocomplete-list').count(), 0, 'Nơi sinh autocomplete must close on blur');

    const toggle = getAdvancedDisclosureButton(form);
    assert.ok((await toggle.count()) > 0, 'Expected Step 1 advanced options disclosure toggle');
    if ((await toggle.getAttribute('aria-expanded')) === 'false') {
      await toggle.click();
    }
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true', 'Expected Step 1 advanced options expanded');
    const comboCount = await comboboxes.count();
    assert.ok(comboCount >= 2, `Expected >= 2 location comboboxes before clearing currentLocation, got ${comboCount}`);
    await comboboxes.nth(1).click();
    await comboboxes.nth(1).fill('');
    await comboboxes.nth(1).evaluate((el) => el.blur());
    assert.equal(await s.page.locator('.vm-autocomplete-list').count(), 0, 'currentLocation autocomplete must close on blur');

    await ensureStep1BirthDateFilled(s.page);
    await form.getByRole('button', { name: /Xem lá số & luận giải ngay/i }).first().click();
    await s.page.locator('section.vm-exec-summary').waitFor({ state: 'visible' });
    assert.equal(await getActiveStepNumber(s.page), 3);
    s.assertClean('T2-F1-04');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F1-05', 2, 'F1', 'Mobile Step 1 -> Step 3 -> Step 1 preserves collapsed advanced options & hidden polar chart', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await s.page.locator('nav.vm-stepper button').first().click();
    await s.page.locator('#vm-day').waitFor({ state: 'visible' });
    const calVisible = (await s.page.locator('#vm-cal-mode').count()) > 0 && (await s.page.locator('#vm-cal-mode').isVisible());
    assert.equal(calVisible, false, 'Advanced options should remain collapsed on Step 1 return');
    const polarVisible =
      (await s.page.locator('svg[viewBox="0 0 640 640"]').count()) > 0 &&
      (await s.page.locator('svg[viewBox="0 0 640 640"]').first().isVisible());
    assert.equal(polarVisible, false, '12-ring polar chart must remain hidden on Step 1 return');
    s.assertClean('T2-F1-05');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F1-06', 2, 'F1', 'Header brand link from Step 3 returns cleanly to Step 1 keeping profile data', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await fillInput(s.page, '#vm-year', '1993');
    await goToStep3FromStep1Exact(s.page);
    await s.page.locator('header a[href="#top"], header a.vm-brand').first().click();
    assert.equal(await getActiveStepNumber(s.page), 1);
    assert.equal(await s.page.locator('#vm-year').inputValue(), '1993');
    s.assertClean('T2-F1-06');
  } finally {
    await s.context.close();
  }
});

// --- F2 Boundaries (6) ---
registerTest('T2-F2-01', 2, 'F2', 'ScholarlyXRayDrawer isolates SHA-256, [lang="zh-Hant"], <em>, and rarity %', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await assertNoDefaultJargon(s.page, 'T2-F2-01:closed');

    await s.page.getByRole('button', { name: /Kiểm chứng Học thuật|Cổ thư gốc/i }).first().click();
    const drawer = s.page.locator('aside.vm-xray-drawer[role="dialog"]');
    await drawer.waitFor({ state: 'visible' });
    const txt = (await drawer.innerText()) ?? '';
    assert.ok(txt.includes('SHA-256'), 'Open X-Ray drawer missing SHA-256');
    assert.ok((await drawer.locator('[lang="zh-Hant"]').count()) >= 1);
    assert.ok((await drawer.locator('em').count()) >= 1);
    assert.match(txt, /\d+\.\d{3}%/);
    s.assertClean('T2-F2-01');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F2-02', 2, 'F2', 'Escape closes ScholarlyXRayDrawer and removes SHA-256/DE440s from page', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await s.page.getByRole('button', { name: /Kiểm chứng Học thuật|Cổ thư gốc/i }).first().click();
    const drawer = s.page.locator('aside.vm-xray-drawer[role="dialog"]');
    await drawer.waitFor({ state: 'visible' });
    await s.page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'detached' });
    await assertNoDefaultJargon(s.page, 'T2-F2-02:after-escape');
    s.assertClean('T2-F2-02');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F2-03', 2, 'F2', 'Expanded Step 1 advanced options & telemetry omit QĐ 121-CP, WGS-84, Vincenty, DE440s', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    const form = getStep1Form(s.page);
    const toggle = getAdvancedDisclosureButton(form);
    assert.ok((await toggle.count()) > 0, 'Expected Step 1 advanced options toggle');
    await toggle.click();
    await s.page.locator('#vm-cal-mode').waitFor({ state: 'visible' });
    const fullText = await s.page.evaluate(() => {
      const selTexts = Array.from(document.querySelectorAll('select option')).map((o) => o.textContent || '');
      return `${document.body.innerText} ${selTexts.join(' ')}`;
    });
    const hits = findForbiddenTerms(fullText, ['qđ 121-cp', 'wgs-84', 'vincenty', 'de440s']);
    assert.deepEqual(hits, [], `Expanded Step 1 leaked jargon: ${hits.join(', ')}`);
    s.assertClean('T2-F2-03');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F2-04', 2, 'F2', 'Share URL popover uses plain-language privacy copy without #hash jargon', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await s.page.getByRole('button', { name: /Chia sẻ/i }).first().click();
    const pop = s.page.locator('#vm-share-popover[role="dialog"]');
    await pop.waitFor({ state: 'visible' });
    const txt = (await pop.innerText()) ?? '';
    assert.equal(txt.toLowerCase().includes('#hash'), false, `Share popover leaked #hash jargon: ${txt}`);
    s.assertClean('T2-F2-04');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F2-05', 2, 'F2', 'Fresh session defaults scholarly inline mode OFF and X-Ray drawer closed', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    assert.equal(await s.page.locator('aside.vm-xray-drawer').count(), 0);
    await assertNoDefaultJargon(s.page, 'T2-F2-05:default');
    const inlineToggle = s.page.locator('footer button[aria-pressed]').filter({ hasText: /học thuật|chỉ số/i });
    if ((await inlineToggle.count()) > 0) {
      assert.notEqual(await inlineToggle.first().getAttribute('aria-pressed'), 'true');
    }
    s.assertClean('T2-F2-05');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F2-06', 2, 'F2', 'Bát Tự & Lục Hào 3-coin cast omits raw bps/ChartIR/SolverDAG & shows 6 rows', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await getBaziTab(s.page).click();
    await s.page.getByRole('button', { name: /Gieo 3 Đồng Xu/i }).click();
    const table = s.page.locator('[role="region"][aria-label*="6 Hào" i]');
    await table.waitFor({ state: 'visible' });
    assert.equal(await table.locator('tbody tr').count(), 6);
    const sectionText =
      (await s.page.locator('section[aria-labelledby="liuyao-drawer-heading"]').innerText()) ?? '';
    assert.ok(sectionText.toLowerCase().includes('thời khắc hiện tại'));
    const hits = findForbiddenTerms(sectionText, ['bps', 'chartir', 'solverdag']);
    assert.deepEqual(hits, [], `Bazi/Liuyao leaked raw jargon: ${hits.join(', ')}`);
    s.assertClean('T2-F2-06');
  } finally {
    await s.context.close();
  }
});

// --- F3 Boundaries (6) ---
registerTest('T2-F3-01', 2, 'F3', 'Invalid Solar date 30/02/2024 shows #vm-date-error role="alert" & disables CTAs', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await fillInput(s.page, '#vm-year', '2024');
    await fillInput(s.page, '#vm-month', '2');
    await fillInput(s.page, '#vm-day', '30');
    const err = s.page.locator('#vm-date-error');
    await err.waitFor({ state: 'visible' });
    assert.equal(await err.getAttribute('role'), 'alert');
    assert.match((await err.innerText()) ?? '', /30\/2\/2024/);
    const form = getStep1Form(s.page);
    const cta = form.locator('button.vm-btn-primary').first();
    assert.equal(await cta.isDisabled(), true, 'Primary CTA must be disabled when date is invalid');
    s.assertClean('T2-F3-01');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F3-02', 2, 'F3', 'Boundary years 1900 & 2100 succeed; 1898 & 2101 reject or clamp to [1900..2100]', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await fillInput(s.page, '#vm-day', '1');
    await fillInput(s.page, '#vm-month', '1');
    await fillInput(s.page, '#vm-year', '1900');
    await s.page.locator('#vm-year').blur();
    assert.equal(await s.page.locator('#vm-date-error').count(), 0);

    await fillInput(s.page, '#vm-day', '31');
    await fillInput(s.page, '#vm-month', '12');
    await fillInput(s.page, '#vm-year', '2100');
    await s.page.locator('#vm-year').blur();
    assert.equal(await s.page.locator('#vm-date-error').count(), 0);

    await fillInput(s.page, '#vm-year', '1898');
    await s.page.locator('#vm-year').blur();
    const yr1898Val = await s.page.locator('#vm-year').inputValue();
    const hasErr1898 = (await s.page.locator('#vm-date-error').count()) > 0;
    assert.ok(hasErr1898 || Number(yr1898Val) === 1900, `Expected error or clamp for 1898, got val=${yr1898Val}`);

    await fillInput(s.page, '#vm-year', '2101');
    await s.page.locator('#vm-year').blur();
    const yr2101Val = await s.page.locator('#vm-year').inputValue();
    const hasErr2101 = (await s.page.locator('#vm-date-error').count()) > 0;
    assert.ok(hasErr2101 || Number(yr2101Val) === 2100, `Expected error or clamp for 2101, got val=${yr2101Val}`);

    await fillInput(s.page, '#vm-year', '2100');
    await s.page.locator('#vm-year').blur();
    await goToStep3FromStep1Exact(s.page);
    s.assertClean('T2-F3-02');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F3-03', 2, 'F3', 'Lunar leap month 27/02/1985 enables leap checkbox -> 16/04/1985; month 3 disables', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await switchToLunarCalendar(s.page);
    await fillInput(s.page, '#vm-year', '1985');
    await fillInput(s.page, '#vm-month', '2');
    await fillInput(s.page, '#vm-day', '27');
    const leap = s.page.locator('#vm-lunar-leap');
    assert.equal(await leap.isDisabled(), false);
    await leap.check();
    assert.equal(await leap.isChecked(), true);
    await s.page.getByText(/16\/04\/1985/).first().waitFor({ state: 'visible' });

    await fillInput(s.page, '#vm-month', '3');
    assert.equal(await leap.isDisabled(), true);
    assert.equal(await leap.isChecked(), false);
    s.assertClean('T2-F3-03');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F3-04', 2, 'F3', 'Invalid Lunar day 30/02/1985 triggers #vm-date-error and disables CTAs', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await switchToLunarCalendar(s.page);
    await fillInput(s.page, '#vm-year', '1985');
    await fillInput(s.page, '#vm-month', '2');
    await fillInput(s.page, '#vm-day', '30');
    const err = s.page.locator('#vm-date-error');
    await err.waitFor({ state: 'visible' });
    const cta = getStep1Form(s.page).locator('button.vm-btn-primary').first();
    assert.equal(await cta.isDisabled(), true);
    s.assertClean('T2-F3-04');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F3-05', 2, 'F3', 'Out-of-bounds hour=99, minute=88 clamp on blur and empty blur restores prior value', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await fillInput(s.page, '#vm-hour', '99');
    await s.page.locator('#vm-hour').blur();
    assert.equal(await s.page.locator('#vm-hour').inputValue(), '23');

    await fillInput(s.page, '#vm-minute', '88');
    await s.page.locator('#vm-minute').blur();
    assert.equal(await s.page.locator('#vm-minute').inputValue(), '59');

    await fillInput(s.page, '#vm-hour', '');
    await s.page.locator('#vm-hour').blur();
    assert.equal(await s.page.locator('#vm-hour').inputValue(), '23');
    s.assertClean('T2-F3-05');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F3-06', 2, 'F3', 'Step 2 reset button clears answered history and resets posterior cleanly', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await s.page.getByRole('button', { name: /không nhớ giờ/i }).click();
    await goToStep2FromStep1(s.page);
    const questionSection = s.page.locator('section[aria-labelledby="step2-question-heading"]');
    for (let i = 0; i < 2; i++) {
      const optionBtns = questionSection
        .locator('button')
        .filter({ hasNotText: /đặt lại|bỏ qua|bắt mạch lại|bước 3|luận giải|mở hồ sơ/i });
      const optCount = await optionBtns.count();
      assert.ok(optCount > 0, `Expected Step 2 option buttons for question ${i + 1}, got ${optCount}`);
      await optionBtns.first().click();
    }
    assert.ok(
      (await questionSection.locator('ul li').count()) >= 1,
      'Expected at least 1 answered history item before clicking reset',
    );
    const resetBtn = questionSection.getByRole('button', { name: /Đặt lại|Bắt mạch lại/i }).first();
    await resetBtn.waitFor({ state: 'visible' });
    await resetBtn.click();
    assert.equal(await questionSection.locator('ul li').count(), 0);
    assert.equal(await questionSection.locator('.vm-seal-stamp').count(), 0);
    s.assertClean('T2-F3-06');
  } finally {
    await s.context.close();
  }
});

// --- F4 Boundaries (6) ---
registerTest('T2-F4-01', 2, 'F4', 'Fresh Step 1 load has 0 blocking dialogs or donate overlays', async (ctxEnv) => {
  for (const vp of [
    { width: 375, height: 812 },
    { width: 1440, height: 900 },
  ]) {
    const s = await createSession(ctxEnv, vp);
    try {
      await openApp(s.page, ctxEnv.targetUrl);
      assert.equal(await s.page.locator('[role="dialog"]').count(), 0, `Blocking dialog on initial Step 1 (${vp.width})`);
      await s.page.locator('#vm-fullname').click();
      s.assertClean(`T2-F4-01-${vp.width}`);
    } finally {
      await s.context.close();
    }
  }
});

registerTest('T2-F4-02', 2, 'F4', 'Rapid 3x clicks on VietQR copy button remain idempotent with 0 errors', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    const container = await getVisibleDonateContainer(s.page);
    await assertDonateContent(container, 'T2-F4-02');
    const copyBtn = container.getByRole('button', { name: /sao chép|copy|chép/i }).first();
    await copyBtn.click();
    await copyBtn.click();
    await copyBtn.click();
    await copyDonateAccountAndVerify(s.page, container, 'T2-F4-02');
    s.assertClean('T2-F4-02');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F4-03', 2, 'F4', 'Mobile 375x812 VietQR image fits within viewport bounds with 0 overflow', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    const container = await getVisibleDonateContainer(s.page);
    const { qrImg } = await assertDonateContent(container, 'T2-F4-03');
    const box = await qrImg.boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= 375, `QR overflows 375px: ${JSON.stringify(box)}`);
    const overflow = await s.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 0);
    s.assertClean('T2-F4-03');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F4-04', 2, 'F4', 'Donate section passes Axe AA and VietQR img has non-empty Vietnamese alt', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    const container = await getVisibleDonateContainer(s.page);
    const { imgState } = await assertDonateContent(container, 'T2-F4-04');
    assert.ok(imgState.alt.trim().length >= 5, `Expected descriptive alt on VietQR img, got '${imgState.alt}'`);
    await assertStateLayoutAndAxe(s.page, 'T2-F4-04:step3-donate');
    s.assertClean('T2-F4-04');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F4-05', 2, 'F4', 'Opening & closing footer Donate trigger preserves custom Step 1 profile into Step 3', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await fillInput(s.page, '#vm-fullname', 'Phạm Minh Tuấn');
    const trigger = getFooterDonateTrigger(s.page);
    assert.ok((await trigger.count()) > 0, 'Expected footer donate trigger');
    await trigger.click();
    const container = await getVisibleDonateContainer(s.page);
    await assertDonateContent(container, 'T2-F4-05');
    const closeBtn = container.getByRole('button', { name: /đóng|thu gọn/i }).first();
    if ((await closeBtn.count()) > 0) await closeBtn.click();
    else await s.page.keyboard.press('Escape');
    assert.equal(await s.page.locator('#vm-fullname').inputValue(), 'Phạm Minh Tuấn');
    await goToStep3FromStep1Exact(s.page);
    assert.ok(((await s.page.locator('section.vm-exec-summary').innerText()) ?? '').includes('Phạm Minh Tuấn'));
    s.assertClean('T2-F4-05');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F4-06', 2, 'F4', 'Mobile Step 3 Donate card has zero bounding-box overlap with adjacent chapters', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    const container = await getVisibleDonateContainer(s.page);
    await assertDonateContent(container, 'T2-F4-06');
    const dBox = await container.boundingBox();
    const lastChapBox = await s.page.locator('section[aria-labelledby^="sec-heading-"]').last().boundingBox();
    assert.ok(dBox && lastChapBox, 'Expected Donate & chapter boxes');
    const overlaps =
      dBox.x < lastChapBox.x + lastChapBox.width &&
      dBox.x + dBox.width > lastChapBox.x &&
      dBox.y < lastChapBox.y + lastChapBox.height &&
      dBox.y + dBox.height > lastChapBox.y;
    assert.equal(overlaps, false, `Donate box ${JSON.stringify(dBox)} overlaps chapter ${JSON.stringify(lastChapBox)}`);
    s.assertClean('T2-F4-06');
  } finally {
    await s.context.close();
  }
});

// --- F5 Boundaries (6) ---
registerTest('T2-F5-01', 2, 'F5', 'Image modal privacy mask updates SVG to Hồ Sơ Ẩn Danh and filename includes an-danh', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await getImageModalTrigger(s.page).click();
    const modal = getImageModalDialog(s.page);
    await modal.waitFor({ state: 'visible' });
    await modal.getByRole('checkbox').first().check();
    const svgText = (await modal.locator('svg[viewBox="0 0 1600 1200"]').textContent()) ?? '';
    assert.ok(svgText.toLowerCase().includes('hồ sơ ẩn danh'));
    const [download] = await Promise.all([
      s.page.waitForEvent('download'),
      modal.getByRole('button', { name: /PNG/i }).first().click(),
    ]);
    assert.ok(download.suggestedFilename().includes('an-danh'), `Expected an-danh filename, got ${download.suggestedFilename()}`);
    s.assertClean('T2-F5-01');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F5-02', 2, 'F5', 'Image modal SVG export downloads valid <svg viewBox="0 0 1600 1200"> file', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await getImageModalTrigger(s.page).click();
    const modal = getImageModalDialog(s.page);
    await modal.waitFor({ state: 'visible' });
    const [download] = await Promise.all([
      s.page.waitForEvent('download'),
      modal.getByRole('button', { name: /SVG/i }).first().click(),
    ]);
    const svgPath = path.join(ctxEnv.tmpDir, `t2-f5-02-${download.suggestedFilename()}`);
    await download.saveAs(svgPath);
    const svgStr = fs.readFileSync(svgPath, 'utf8');
    assert.ok(svgStr.trim().startsWith('<svg') && svgStr.includes('viewBox="0 0 1600 1200"'));
    s.assertClean('T2-F5-02');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F5-03', 2, 'F5', 'Mobile 375x812 image saving modal has 0 overflow & >= 44px touch targets', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await getImageModalTrigger(s.page).click();
    const modal = getImageModalDialog(s.page);
    await modal.waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(s.page, 'T2-F5-03:mobile-image-modal');
    s.assertClean('T2-F5-03');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F5-04', 2, 'F5', 'Image saving modal passes Axe AA in both Traditional & Topographic layouts', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await getImageModalTrigger(s.page).click();
    const modal = getImageModalDialog(s.page);
    await modal.waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(s.page, 'T2-F5-04:traditional');
    await modal.getByRole('button', { name: /Địa Hình|Vòng Niên Luân/i }).first().click();
    await assertStateLayoutAndAxe(s.page, 'T2-F5-04:topographic');
    s.assertClean('T2-F5-04');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F5-05', 2, 'F5', 'Enabling mask=1 in Share popover pre-checks privacy mask in Image modal', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await s.page.getByRole('button', { name: /Chia sẻ/i }).first().click();
    const pop = s.page.locator('#vm-share-popover[role="dialog"]');
    await pop.waitFor({ state: 'visible' });
    await pop.getByRole('checkbox').first().check();
    await s.page.keyboard.press('Escape');
    await getImageModalTrigger(s.page).click();
    const modal = getImageModalDialog(s.page);
    await modal.waitFor({ state: 'visible' });
    assert.equal(await modal.getByRole('checkbox').first().isChecked(), true);
    s.assertClean('T2-F5-05');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F5-06', 2, 'F5', 'Image modal closes cleanly on Escape and backdrop click without losing Step 3 state', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await getPalaceSheetTab(s.page).click();
    await getImageModalTrigger(s.page).click();
    const modal = getImageModalDialog(s.page);
    await modal.waitFor({ state: 'visible' });
    await s.page.keyboard.press('Escape');
    await modal.waitFor({ state: 'detached' });

    await getImageModalTrigger(s.page).click();
    await modal.waitFor({ state: 'visible' });
    await s.page.mouse.click(8, 8);
    await modal.waitFor({ state: 'detached' });
    assert.equal(await getPalaceSheetTab(s.page).getAttribute('aria-selected'), 'true');
    s.assertClean('T2-F5-06');
  } finally {
    await s.context.close();
  }
});

// --- F6 Boundaries (6) ---
registerTest('T2-F6-01', 2, 'F6', 'prefers-reduced-motion: reduce across Step 1, Step 2, Step 3 & Drawer', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    assert.equal(await s.page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches), true);
    await assertStateLayoutAndAxe(s.page, 'T2-F6-01:step1');

    await goToStep2FromStep1(s.page);
    await answerStep2AndLock(s.page);
    await proceedStep2ToStep3(s.page);
    await getPalaceSheetTab(s.page).click();
    await s.page.locator('.laso-palace.menh-palace').click();
    await s.page.locator('aside.vm-palace-drawer[role="dialog"]').waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(s.page, 'T2-F6-01:drawer');
    s.assertClean('T2-F6-01');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F6-02', 2, 'F6', 'Mobile 375x812 every visible interactive control >= 44x44px across steps & modals', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await assertStateLayoutAndAxe(s.page, 'T2-F6-02:step1');
    await goToStep3FromStep1Exact(s.page);
    await assertStateLayoutAndAxe(s.page, 'T2-F6-02:step3');
    await getImageModalTrigger(s.page).click();
    await getImageModalDialog(s.page).waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(s.page, 'T2-F6-02:image-modal');
    s.assertClean('T2-F6-02');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F6-03', 2, 'F6', 'Escape closes SharePopover, ScholarlyXRayDrawer, ImageModal, and SavedProfilesModal', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await s.page.getByRole('button', { name: /Sổ Lưu|Đã lưu/i }).first().click();
    const saved = s.page.locator('[role="dialog"][aria-labelledby="saved-profiles-title"]');
    await saved.waitFor({ state: 'visible' });
    await s.page.keyboard.press('Escape');
    await saved.waitFor({ state: 'detached' });

    await s.page.getByRole('button', { name: /Chia sẻ/i }).first().click();
    const share = s.page.locator('#vm-share-popover[role="dialog"]');
    await share.waitFor({ state: 'visible' });
    await s.page.keyboard.press('Escape');
    await share.waitFor({ state: 'detached' });

    await s.page.getByRole('button', { name: /Kiểm chứng Học thuật|Cổ thư gốc/i }).first().click();
    const xray = s.page.locator('aside.vm-xray-drawer[role="dialog"]');
    await xray.waitFor({ state: 'visible' });
    await s.page.keyboard.press('Escape');
    await xray.waitFor({ state: 'detached' });

    await getImageModalTrigger(s.page).click();
    const imgModal = getImageModalDialog(s.page);
    await imgModal.waitFor({ state: 'visible' });
    await s.page.keyboard.press('Escape');
    await imgModal.waitFor({ state: 'detached' });
    s.assertClean('T2-F6-03');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F6-04', 2, 'F6', 'Mobile Step 3 body copy fontSize >= 15px and lineHeight/fontSize >= 1.5', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    const typo = await s.page.evaluate(() => {
      const paras = Array.from(
        document.querySelectorAll('section.vm-exec-summary p, section[aria-labelledby^="sec-heading-"] p'),
      );
      return paras.slice(0, 12).map((p) => {
        const cs = window.getComputedStyle(p);
        const fs = parseFloat(cs.fontSize);
        const lh = parseFloat(cs.lineHeight);
        return { fs, ratio: fs > 0 ? lh / fs : 0, text: (p.textContent || '').slice(0, 30) };
      });
    });
    assert.ok(typo.length >= 2, 'Expected Step 3 paragraph elements');
    for (const item of typo) {
      assert.ok(item.fs >= 14.9, `Paragraph fontSize < 15px: ${JSON.stringify(item)}`);
      assert.ok(item.ratio >= 1.48, `Paragraph lineHeight ratio < 1.5: ${JSON.stringify(item)}`);
    }
    s.assertClean('T2-F6-04');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F6-05', 2, 'F6', 'Warm Dó paper canvas, zero side-tab border-left>=3px on cards, 0 heading-order Axe errors', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    const designCheck = await s.page.evaluate(() => {
      const bg = window.getComputedStyle(document.body).backgroundColor;
      const sideTabViolations = [];
      for (const el of document.querySelectorAll('.vm-card, .vm-callout, section')) {
        const cs = window.getComputedStyle(el);
        const blw = parseFloat(cs.borderLeftWidth || '0');
        const radius = parseFloat(cs.borderTopLeftRadius || '0');
        if (blw >= 3 && radius > 0) {
          sideTabViolations.push({ tag: el.tagName, cls: el.className, blw, radius });
        }
      }
      return { bg, sideTabViolations };
    });
    assert.equal(designCheck.bg, 'rgb(243, 242, 240)', `Expected Dó paper canvas #F3F2F0, got ${designCheck.bg}`);
    assert.deepEqual(designCheck.sideTabViolations, [], `Side-tab accent bars detected: ${JSON.stringify(designCheck.sideTabViolations)}`);

    const axe = await new AxeBuilder({ page: s.page }).withRules(['heading-order']).analyze();
    assert.deepEqual(axe.violations, [], `heading-order violations: ${JSON.stringify(axe.violations)}`);
    s.assertClean('T2-F6-05');
  } finally {
    await s.context.close();
  }
});

registerTest('T2-F6-06', 2, 'F6', 'Target year 2030 updates Step 3 Executive Summary & 12-Month Timeline cleanly', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await getPalaceSheetTab(s.page).click();
    await s.page.locator('#vm-target-year').selectOption('2030');
    const summary = (await s.page.locator('section.vm-exec-summary').innerText()) ?? '';
    assert.ok(summary.includes('2030'), 'Executive summary must reflect targetYear 2030');
    await assertStateLayoutAndAxe(s.page, 'T2-F6-06:year-2030');
    s.assertClean('T2-F6-06');
  } finally {
    await s.context.close();
  }
});

// ===========================================================================
// TIER 3 — Cross-Feature Pairwise Combinations (10 Tests)
// ===========================================================================

registerTest('T3-01', 3, 'F1,F2,F3,F4,F5', 'Custom profile + expanded advanced career/relocation -> Step 3 -> Donate -> Image Modal', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await fillInput(s.page, '#vm-fullname', 'Lê Thu Hà');
    await s.page.locator('#vm-gender').selectOption('female');
    await fillInput(s.page, '#vm-day', '20');
    await fillInput(s.page, '#vm-month', '11');
    await fillInput(s.page, '#vm-year', '1991');
    await fillInput(s.page, '#vm-hour', '8');
    await fillInput(s.page, '#vm-minute', '45');
    await selectLocationCombobox(s.page.locator('input[role="combobox"]').first(), 'Hải Phòng');

    const toggle = getAdvancedDisclosureButton(getStep1Form(s.page));
    assert.ok((await toggle.count()) > 0, 'Expected Step 1 advanced options disclosure toggle');
    await toggle.click();
    await s.page.locator('#vm-career-cat').selectOption('medicine_research');
    await selectLocationCombobox(s.page.locator('input[role="combobox"]').nth(1), 'Đà Nẵng');

    await goToStep3FromStep1Exact(s.page);
    await assertNoDefaultJargon(s.page, 'T3-01:step3');
    const summary = (await s.page.locator('section.vm-exec-summary').innerText()) ?? '';
    assert.ok(summary.includes('Lê Thu Hà'));

    const donate = await getVisibleDonateContainer(s.page);
    await assertDonateContent(donate, 'T3-01:donate');

    const trigger = getImageModalTrigger(s.page);
    assert.equal(((await trigger.innerText()) ?? '').toLowerCase().includes('retina'), false);
    await trigger.click();
    const modal = getImageModalDialog(s.page);
    await modal.waitFor({ state: 'visible' });
    assert.equal(((await modal.innerText()) ?? '').toLowerCase().includes('retina'), false);
    await s.page.keyboard.press('Escape');
    s.assertClean('T3-01');
  } finally {
    await s.context.close();
  }
});

registerTest('T3-02', 3, 'F1,F3,F5,F6', 'Mobile Lunar input + Share mask=1 URL round-trip persistence & Axe AA', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await switchToLunarCalendar(s.page);
    await fillInput(s.page, '#vm-year', '1993');
    await fillInput(s.page, '#vm-month', '7');
    await fillInput(s.page, '#vm-day', '15');
    await goToStep3FromStep1Exact(s.page);

    await s.page.getByRole('button', { name: /Chia sẻ/i }).first().click();
    const pop = s.page.locator('#vm-share-popover[role="dialog"]');
    await pop.waitFor({ state: 'visible' });
    await pop.getByRole('checkbox').first().check();
    const sharedUrl = await s.page.evaluate(() => window.location.href);
    assert.ok(new URL(sharedUrl).hash.includes('mask=1'));

    const p2 = await s.context.newPage();
    s.attachPage(p2);
    await p2.goto(sharedUrl, { waitUntil: 'networkidle' });
    const summary = (await p2.locator('section.vm-exec-summary').innerText()) ?? '';
    assert.ok(summary.includes('Ẩn danh'), `Expected masked profile on shared reload, got ${summary.slice(0, 120)}`);
    await assertStateLayoutAndAxe(p2, 'T3-02:shared-reload');
    await p2.close();
    s.assertClean('T3-02');
  } finally {
    await s.context.close();
  }
});

registerTest('T3-03', 3, 'F2,F3,F4', 'UNKNOWN hour -> clean Step 2 -> Seal lock -> Step 3 -> copy VietQR 0834310806', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await s.page.getByRole('button', { name: /không nhớ giờ/i }).click();
    await goToStep2FromStep1(s.page);
    const qText = (await s.page.locator('section[aria-labelledby="step2-question-heading"]').innerText()) ?? '';
    assert.deepEqual(findForbiddenTerms(qText, FORBIDDEN_STEP2_JARGON), []);
    await answerStep2AndLock(s.page);
    await proceedStep2ToStep3(s.page);
    const donate = await getVisibleDonateContainer(s.page);
    await assertDonateContent(donate, 'T3-03:donate');
    await copyDonateAccountAndVerify(s.page, donate, 'T3-03:copy');
    s.assertClean('T3-03');
  } finally {
    await s.context.close();
  }
});

registerTest('T3-04', 3, 'F2,F6', 'reducedMotion + Step 3 clean copy + X-Ray opt-in open/Escape + Palace drawer', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 }, { reducedMotion: 'reduce' });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await assertNoDefaultJargon(s.page, 'T3-04:default');

    await s.page.getByRole('button', { name: /Kiểm chứng Học thuật|Cổ thư gốc/i }).first().click();
    const xray = s.page.locator('aside.vm-xray-drawer[role="dialog"]');
    await xray.waitFor({ state: 'visible' });
    assert.ok(((await xray.innerText()) ?? '').includes('SHA-256'));
    assert.ok((await xray.locator('[lang="zh-Hant"]').count()) >= 1);
    await s.page.keyboard.press('Escape');
    await xray.waitFor({ state: 'detached' });

    await getPalaceSheetTab(s.page).click();
    await s.page.locator('.laso-palace.menh-palace').click();
    const pDrawer = s.page.locator('aside.vm-palace-drawer[role="dialog"]');
    await pDrawer.waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(s.page, 'T3-04:palace-drawer');
    await s.page.getByRole('button', { name: 'Đóng ngăn giải nghĩa cung' }).click();
    await pDrawer.waitFor({ state: 'detached' });
    s.assertClean('T3-04');
  } finally {
    await s.context.close();
  }
});

registerTest('T3-05', 3, 'F1,F3,F6', 'Mobile TIME_WINDOW (Chiều) + Sài Gòn -> Step 2 -> Step 3 -> Bát Tự 3-coin cast', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await s.page.getByRole('button', { name: /Khoảng buổi/i }).click();
    await s.page.getByRole('button', { name: /^Chiều\b/i }).first().click();
    await selectLocationCombobox(s.page.locator('input[role="combobox"]').first(), 'Sài Gòn');
    await goToStep2FromStep1(s.page);
    await answerStep2AndLock(s.page);
    await proceedStep2ToStep3(s.page);

    await getBaziTab(s.page).click();
    await s.page.getByRole('button', { name: /Gieo 3 Đồng Xu/i }).click();
    const table = s.page.locator('[role="region"][aria-label*="6 Hào" i]');
    await table.waitFor({ state: 'visible' });
    assert.equal(await table.locator('tbody tr').count(), 6);
    await assertStateLayoutAndAxe(s.page, 'T3-05:mobile-liuyao');
    s.assertClean('T3-05');
  } finally {
    await s.context.close();
  }
});

registerTest('T3-06', 3, 'F3,F5,F6', 'SavedProfilesModal save/reload custom profile -> Step 3 -> masked 3200x2400 PNG export', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await fillInput(s.page, '#vm-fullname', 'Hồ Sơ Kiểm Thử Lưu');
    await s.page.getByRole('button', { name: /Sổ Lưu|Đã lưu/i }).first().click();
    const savedModal = s.page.locator('[role="dialog"][aria-labelledby="saved-profiles-title"]');
    await savedModal.waitFor({ state: 'visible' });
    await savedModal.getByRole('button', { name: /Lưu hồ sơ hiện tại/i }).click();
    await s.page.keyboard.press('Escape');
    await savedModal.waitFor({ state: 'detached' });

    await getPresetButtons(s.page).nth(1).click();
    await s.page.getByRole('button', { name: /Sổ Lưu|Đã lưu/i }).first().click();
    await savedModal.waitFor({ state: 'visible' });
    await savedModal.getByRole('button', { name: /Nạp|Mở|Chọn/i }).first().click();
    await s.page.keyboard.press('Escape');
    assert.equal(await s.page.locator('#vm-fullname').inputValue(), 'Hồ Sơ Kiểm Thử Lưu');

    await goToStep3FromStep1Exact(s.page);
    await getImageModalTrigger(s.page).click();
    const imgModal = getImageModalDialog(s.page);
    await imgModal.waitFor({ state: 'visible' });
    await imgModal.getByRole('checkbox').first().check();
    await s.page.waitForFunction(() => {
      const styleEl = document.querySelector('svg[viewBox="0 0 1600 1200"] defs style');
      return Boolean(styleEl && styleEl.textContent && styleEl.textContent.includes('data:font/woff2;base64,'));
    });
    const [download] = await Promise.all([
      s.page.waitForEvent('download'),
      imgModal.getByRole('button', { name: /PNG/i }).first().click(),
    ]);
    const pngPath = path.join(ctxEnv.tmpDir, `t3-06-${download.suggestedFilename()}`);
    await download.saveAs(pngPath);
    const bytes = fs.readFileSync(pngPath);
    assert.equal(bytes.readUInt32BE(16), 3200);
    assert.equal(bytes.readUInt32BE(20), 2400);
    s.assertClean('T3-06');
  } finally {
    await s.context.close();
  }
});

registerTest('T3-07', 3, 'F2,F3,F6', 'Mobile Lunar leap 27/02/1985 -> Step 3 -> Monthly Timeline + Soi cung MobilePalaceDeck', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await switchToLunarCalendar(s.page);
    await fillInput(s.page, '#vm-year', '1985');
    await fillInput(s.page, '#vm-month', '2');
    await fillInput(s.page, '#vm-day', '27');
    await s.page.locator('#vm-lunar-leap').check();
    await goToStep3FromStep1Exact(s.page);

    const timeline = s.page.locator('section[aria-labelledby="monthly-transit-heading"]');
    const monthTabs = timeline.locator('[role="tab"]');
    await monthTabs.nth(6).click();
    assert.equal(await monthTabs.nth(6).getAttribute('aria-selected'), 'true');
    await timeline.getByRole('button', { name: 'Tháng Âm lịch kế tiếp' }).click();
    assert.equal(await monthTabs.nth(7).getAttribute('aria-selected'), 'true');

    const jumpBtn = timeline.getByRole('button', { name: /Soi cung/i }).first();
    await jumpBtn.click();
    await s.page.locator('span.mono', { hasText: 'THẺ 12 CUNG ·' }).waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(s.page, 'T3-07:mobile-timeline-deck');
    s.assertClean('T3-07');
  } finally {
    await s.context.close();
  }
});

registerTest('T3-08', 3, 'F3,F5,F6', 'Mệnh Vô Chính Diệu (09/03/1992 10:00) + Dual Diff + Topographic SVG export', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await fillInput(s.page, '#vm-year', '1992');
    await fillInput(s.page, '#vm-month', '3');
    await fillInput(s.page, '#vm-day', '9');
    await fillInput(s.page, '#vm-hour', '10');
    await fillInput(s.page, '#vm-minute', '0');
    await goToStep3FromStep1Exact(s.page);

    await getPalaceSheetTab(s.page).click();
    const menhText = (await s.page.locator('.laso-palace.menh-palace').innerText()) ?? '';
    assert.ok(menhText.includes('Vô Chính Diệu') && menhText.includes('Thiên Cơ') && menhText.includes('Thiên Lương'));
    await s.page.getByRole('button', { name: /^Đẩu Số Toàn Thư$/i }).click();
    await s.page.getByRole('button', { name: /(?:Đối chiếu|So sánh) Nam\s*\/\s*Bắc Phái/i }).click();

    await getImageModalTrigger(s.page).click();
    const modal = getImageModalDialog(s.page);
    await modal.waitFor({ state: 'visible' });
    await modal.getByRole('button', { name: /Địa Hình|Vòng Niên Luân/i }).first().click();
    await assertStateLayoutAndAxe(s.page, 'T3-08:topo-modal');
    const [download] = await Promise.all([
      s.page.waitForEvent('download'),
      modal.getByRole('button', { name: /SVG/i }).first().click(),
    ]);
    const svgPath = path.join(ctxEnv.tmpDir, `t3-08-${download.suggestedFilename()}`);
    await download.saveAs(svgPath);
    assert.ok(fs.readFileSync(svgPath, 'utf8').includes('viewBox="0 0 1600 1200"'));
    s.assertClean('T3-08');
  } finally {
    await s.context.close();
  }
});

registerTest('T3-09', 3, 'F1,F4,F6', 'Mobile footer VietQR open/close -> complete birth form -> Step 3 Donate & 0 paywalls', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    const trigger = getFooterDonateTrigger(s.page);
    assert.ok((await trigger.count()) > 0, 'Expected mobile footer donate trigger');
    await trigger.scrollIntoViewIfNeeded();
    await trigger.click();
    const footerDonate = await getVisibleDonateContainer(s.page);
    await assertDonateContent(footerDonate, 'T3-09:footer-donate');
    const closeBtn = footerDonate.getByRole('button', { name: /đóng|thu gọn/i }).first();
    if ((await closeBtn.count()) > 0) await closeBtn.click();
    else await s.page.keyboard.press('Escape');

    await fillInput(s.page, '#vm-fullname', 'Nguyễn Thị Mai');
    await goToStep3FromStep1Exact(s.page);
    const step3Donate = await getVisibleDonateContainer(s.page);
    await assertDonateContent(step3Donate, 'T3-09:step3-donate');
    assert.equal(FORBIDDEN_PAYWALL_PATTERNS.test(await getDefaultVisibleText(s.page)), false);
    s.assertClean('T3-09');
  } finally {
    await s.context.close();
  }
});

registerTest('T3-10', 3, 'F2,F4,F6', 'Mobile deep-link #hash directly into Step 3 renders clean copy, VietQR, & Axe AA', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    const deepHash =
      '#name=Kh%C3%A1ch&g=male&y=1990&m=5&d=10&h=9&min=0&hmode=EXACT_TIME&loc=H%C3%A0%20N%E1%BB%99i&step=3';
    await openApp(s.page, new URL(deepHash, ctxEnv.targetUrl).toString());
    await s.page.locator('section.vm-exec-summary').waitFor({ state: 'visible' });
    await assertNoDefaultJargon(s.page, 'T3-10:deep-link');
    const donate = await getVisibleDonateContainer(s.page);
    await assertDonateContent(donate, 'T3-10:donate');
    await assertStateLayoutAndAxe(s.page, 'T3-10:mobile-deep-link');
    s.assertClean('T3-10');
  } finally {
    await s.context.close();
  }
});

// ===========================================================================
// TIER 4 — Real-World Application Scenarios (6 End-to-End User Journeys)
// ===========================================================================

registerTest('T4-01', 4, 'F1', 'Journey 1: Mobile Zalo visitor (375x812) checks own chart end-to-end', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    // 1. Calm compact header, zero blocking popups, above-fold birth form
    assert.equal(await s.page.locator('[role="dialog"]').count(), 0);
    const headerBox = await s.page.locator('header.vm-header, header').first().boundingBox();
    assert.ok(headerBox && headerBox.height <= 140, `Header height ${headerBox?.height} > 140px`);
    const dayBox = await s.page.locator('#vm-day').boundingBox();
    assert.ok(dayBox && dayBox.y < 812, `Birth form not above fold (${dayBox?.y})`);
    await assertNoDefaultJargon(s.page, 'T4-01:step1');

    // 2. Enter personal birth data + Quận 1, Hồ Chí Minh
    await fillInput(s.page, '#vm-fullname', 'Nguyễn Minh Anh');
    await s.page.locator('#vm-gender').selectOption('female');
    await fillInput(s.page, '#vm-day', '18');
    await fillInput(s.page, '#vm-month', '6');
    await fillInput(s.page, '#vm-year', '1997');
    await fillInput(s.page, '#vm-hour', '9');
    await fillInput(s.page, '#vm-minute', '15');
    await selectLocationCombobox(s.page.locator('input[role="combobox"]').first(), 'Quận 1');

    // 3. Primary CTA straight to Step 3
    await getStep1Form(s.page).locator('button.vm-btn-primary').first().click();
    assert.equal(await getActiveStepNumber(s.page), 3, 'Expected primary CTA to go straight to Step 3');
    await s.page.locator('section.vm-exec-summary').waitFor({ state: 'visible' });
    assert.ok(((await s.page.locator('section.vm-exec-summary').innerText()) ?? '').includes('Nguyễn Minh Anh'));

    // 4. Check Month 6 & Month 7 on timeline
    const monthTabs = s.page.locator('section[aria-labelledby="monthly-transit-heading"] [role="tab"]');
    await monthTabs.nth(5).click();
    assert.equal(await monthTabs.nth(5).getAttribute('aria-selected'), 'true');
    await monthTabs.nth(6).click();
    assert.equal(await monthTabs.nth(6).getAttribute('aria-selected'), 'true');

    // 5. Switch to 12-Palace deck & open Mệnh detail drawer
    await getPalaceSheetTab(s.page).click();
    await s.page.getByRole('button', { name: /Xem chi tiết Cung/i }).first().click();
    const drawer = s.page.locator('aside.vm-palace-drawer[role="dialog"]');
    await drawer.waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(s.page, 'T4-01:mobile-palace-drawer');
    await s.page.getByRole('button', { name: 'Đóng ngăn giải nghĩa cung' }).click();
    s.assertClean('T4-01');
  } finally {
    await s.context.close();
  }
});

registerTest('T4-02', 4, 'F3', 'Journey 2: Uncertain-hour mobile visitor narrows birth hour via Step 2 -> Step 3', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await s.page.getByRole('button', { name: /không nhớ giờ/i }).click();
    await goToStep2FromStep1(s.page);

    const questionSection = s.page.locator('section[aria-labelledby="step2-question-heading"]');
    const secText = (await questionSection.innerText()) ?? '';
    assert.equal(CHI_LEAK_REGEX.test(secText), false, 'Step 2 leaked Địa Chi name');
    assert.deepEqual(findForbiddenTerms(secText, FORBIDDEN_STEP2_JARGON), []);

    await assertStateLayoutAndAxe(s.page, 'T4-02:mobile-step2');
    await answerStep2AndLock(s.page);
    await proceedStep2ToStep3(s.page);

    const chapters = s.page.locator('section[aria-labelledby^="sec-heading-"]');
    assert.equal(await chapters.count(), 7);
    await assertStateLayoutAndAxe(s.page, 'T4-02:mobile-step3');
    s.assertClean('T4-02');
  } finally {
    await s.context.close();
  }
});

registerTest('T4-03', 4, 'F5', 'Journey 3: User checks parent Lunar chart, reads yearly advice & downloads 3200x2400 PNG', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await fillInput(s.page, '#vm-fullname', 'Bác Trần Quốc Bảo');
    await switchToLunarCalendar(s.page);
    await fillInput(s.page, '#vm-year', '1964');
    await fillInput(s.page, '#vm-month', '8');
    await fillInput(s.page, '#vm-day', '15');
    await goToStep3FromStep1Exact(s.page);

    await assertNoDefaultJargon(s.page, 'T4-03:step3');
    const timeline = s.page.locator('section[aria-labelledby="monthly-transit-heading"]');
    await timeline.locator('[role="tab"]').nth(11).click();

    const trigger = getImageModalTrigger(s.page);
    assert.equal(((await trigger.innerText()) ?? '').toLowerCase().includes('retina'), false);
    await trigger.click();
    const modal = getImageModalDialog(s.page);
    await modal.waitFor({ state: 'visible' });
    assert.deepEqual(findForbiddenTerms((await modal.innerText()) ?? '', FORBIDDEN_IMAGE_MODAL_JARGON), []);
    await s.page.waitForFunction(() => {
      const styleEl = document.querySelector('svg[viewBox="0 0 1600 1200"] defs style');
      return Boolean(styleEl && styleEl.textContent && styleEl.textContent.includes('data:font/woff2;base64,'));
    });

    const [download] = await Promise.all([
      s.page.waitForEvent('download'),
      modal.getByRole('button', { name: /PNG/i }).first().click(),
    ]);
    const pngPath = path.join(ctxEnv.tmpDir, `t4-03-${download.suggestedFilename()}`);
    await download.saveAs(pngPath);
    const bytes = fs.readFileSync(pngPath);
    assert.ok(bytes.length > 50_000);
    assert.equal(bytes.readUInt32BE(16), 3200);
    assert.equal(bytes.readUInt32BE(20), 2400);
    s.assertClean('T4-03');
  } finally {
    await s.context.close();
  }
});

registerTest('T4-04', 4, 'F4', 'Journey 4: Mobile reader finishes reading, copies MB Bank VietQR 0834310806, navigates freely', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 375, height: 812 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await s.page.locator('section[aria-labelledby^="sec-heading-"]').first().scrollIntoViewIfNeeded();

    const donate = await getVisibleDonateContainer(s.page);
    await assertDonateContent(donate, 'T4-04:donate');
    await copyDonateAccountAndVerify(s.page, donate, 'T4-04:copy');

    await getPalaceSheetTab(s.page).click();
    await getBaziTab(s.page).click();
    assert.equal(FORBIDDEN_PAYWALL_PATTERNS.test(await getDefaultVisibleText(s.page)), false);
    await assertStateLayoutAndAxe(s.page, 'T4-04:post-donate');
    s.assertClean('T4-04');
  } finally {
    await s.context.close();
  }
});

registerTest('T4-05', 4, 'F2', 'Journey 5: Scholarly reader verifies default view calm, inspects ScholarlyXRayDrawer, closes', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await goToStep3FromStep1Exact(s.page);
    await assertNoDefaultJargon(s.page, 'T4-05:default');

    await s.page.getByRole('button', { name: /Kiểm chứng Học thuật|Cổ thư gốc/i }).first().click();
    const drawer = s.page.locator('aside.vm-xray-drawer[role="dialog"]');
    await drawer.waitFor({ state: 'visible' });
    const txt = (await drawer.innerText()) ?? '';
    assert.ok(txt.includes('ChartIR SHA-256') || txt.includes('SHA-256'));
    assert.ok((await drawer.locator('[lang="zh-Hant"]').count()) >= 1);
    assert.ok((await drawer.locator('em').count()) >= 1);
    assert.match(txt, /\d+\.\d{3}%/);
    await assertStateLayoutAndAxe(s.page, 'T4-05:xray-open');

    await s.page.keyboard.press('Escape');
    await drawer.waitFor({ state: 'detached' });
    await assertNoDefaultJargon(s.page, 'T4-05:after-close');
    s.assertClean('T4-05');
  } finally {
    await s.context.close();
  }
});

registerTest('T4-06', 4, 'F1,F3,F5,F6', 'Journey 6: Relocated professional checks migration + Bát Tự 3 coins + masked share URL', async (ctxEnv) => {
  const s = await createSession(ctxEnv, { width: 1440, height: 900 });
  try {
    await openApp(s.page, ctxEnv.targetUrl);
    await fillInput(s.page, '#vm-fullname', 'Vũ Hoàng Long');
    await selectLocationCombobox(s.page.locator('input[role="combobox"]').first(), 'Hà Nội');
    const toggle = getAdvancedDisclosureButton(getStep1Form(s.page));
    assert.ok((await toggle.count()) > 0, 'Expected Step 1 advanced options toggle');
    await toggle.click();
    await s.page.locator('#vm-career-cat').selectOption('engineering_tech');
    await selectLocationCombobox(s.page.locator('input[role="combobox"]').nth(1), 'Hồ Chí Minh');

    await goToStep3FromStep1Exact(s.page);
    const execText = (await s.page.locator('section.vm-exec-summary').innerText()) ?? '';
    assert.ok(execText.includes('Vũ Hoàng Long'));
    assert.match(execText, /di cư|lập nghiệp|xa quê|cách nơi sinh|môi trường mới/i);

    await getBaziTab(s.page).click();
    await s.page.getByRole('button', { name: /Gieo 3 Đồng Xu/i }).click();
    const table = s.page.locator('[role="region"][aria-label*="6 Hào" i]');
    await table.waitFor({ state: 'visible' });
    assert.equal(await table.locator('tbody tr').count(), 6);

    await s.page.getByRole('button', { name: /Chia sẻ/i }).first().click();
    const pop = s.page.locator('#vm-share-popover[role="dialog"]');
    await pop.waitFor({ state: 'visible' });
    await pop.getByRole('checkbox').first().check();
    const maskedUrl = await s.page.evaluate(() => window.location.href);
    assert.ok(new URL(maskedUrl).hash.includes('mask=1'));
    await assertStateLayoutAndAxe(s.page, 'T4-06:final');
    s.assertClean('T4-06');
  } finally {
    await s.context.close();
  }
});

// ---------------------------------------------------------------------------
// Runner & Structured Reporting
// ---------------------------------------------------------------------------

function buildInventoryReport(tests) {
  const byTier = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const byFeature = { F1: 0, F2: 0, F3: 0, F4: 0, F5: 0, F6: 0 };
  for (const t of tests) {
    byTier[t.tier] = (byTier[t.tier] ?? 0) + 1;
    for (const f of t.feature.split(',')) {
      if (f in byFeature) byFeature[f] += 1;
    }
  }
  return {
    total: tests.length,
    byTier,
    byFeature,
    tests: tests.map(({ id, tier, feature, name }) => ({ id, tier, feature, name })),
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printUsage();
    return;
  }

  const selectedTests = registry.filter((t) => opts.tiers.has(t.tier));
  if (opts.list) {
    const inv = buildInventoryReport(selectedTests);
    if (opts.json) {
      process.stdout.write(`${JSON.stringify(inv, null, 2)}\n`);
    } else {
      console.log(`[acceptance-ux] Inventory: ${inv.total} tests (Tiers: ${JSON.stringify(inv.byTier)})`);
      for (const t of inv.tests) {
        console.log(`  [T${t.tier}][${t.feature}] ${t.id}: ${t.name}`);
      }
    }
    return;
  }

  const log = opts.json ? (...a) => console.error(...a) : (...a) => console.log(...a);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vanmenh-e2e-ux-'));
  let serverProc = null;
  let browser = null;
  let cleaningUp = false;

  const cleanupSignal = (signal) => {
    if (cleaningUp) return;
    cleaningUp = true;
    const exitCode = signal === 'SIGTERM' ? 143 : 130;
    Promise.resolve(browser?.close())
      .catch(() => {})
      .finally(() => {
        killProcessTree(serverProc);
        fs.rmSync(tmpDir, { recursive: true, force: true });
        process.exit(exitCode);
      });
  };
  process.on('SIGINT', cleanupSignal);
  process.on('SIGTERM', cleanupSignal);

  try {
    let targetUrl = opts.url;
    if (!targetUrl) {
      const port = opts.port ?? (await getAvailablePort());
      log(`[acceptance-ux] Starting Vite ${opts.serverMode} at http://127.0.0.1:${port}...`);
      const started = await startViteServer(opts.serverMode, port);
      serverProc = started.proc;
      targetUrl = started.baseUrl;
    } else {
      log(`[acceptance-ux] Targeting live URL: ${targetUrl}`);
      try {
        const preflight = await fetch(targetUrl, {
          method: 'GET',
          signal: AbortSignal.timeout(5_000),
        });
        if (!preflight.ok) {
          throw new Error(`Pre-flight HTTP ${preflight.status} ${preflight.statusText} from ${targetUrl}`);
        }
      } catch (err) {
        const detail = err instanceof Error ? err.message : String(err);
        throw new Error(`Target URL pre-flight failed (${targetUrl}): ${detail}`);
      }
    }

    const targetOrigin = new URL(targetUrl).origin;
    const executablePath = resolveChromiumExecutable();
    browser = await chromium.launch({
      headless: !opts.headed,
      ...(executablePath ? { executablePath } : {}),
    });

    const ctxEnv = {
      browser,
      targetUrl,
      targetOrigin,
      isLiveUrl: Boolean(opts.url),
      tmpDir,
    };

    const results = [];
    for (const tc of selectedTests) {
      const start = Date.now();
      try {
        await tc.fn(ctxEnv);
        const durationMs = Date.now() - start;
        results.push({ id: tc.id, tier: tc.tier, feature: tc.feature, name: tc.name, status: 'PASS', durationMs });
        log(`[PASS] ${tc.id} (${durationMs}ms) — ${tc.name}`);
      } catch (err) {
        const durationMs = Date.now() - start;
        const message = err instanceof Error ? err.message : String(err);
        results.push({
          id: tc.id,
          tier: tc.tier,
          feature: tc.feature,
          name: tc.name,
          status: 'FAIL',
          durationMs,
          error: message,
        });
        log(`[FAIL] ${tc.id} (${durationMs}ms) — ${tc.name}\n       ${message.split('\n')[0]}`);
      }
    }

    const passed = results.filter((r) => r.status === 'PASS').length;
    const failed = results.filter((r) => r.status === 'FAIL').length;
    const tierSummary = {};
    for (const tier of [1, 2, 3, 4]) {
      const tr = results.filter((r) => r.tier === tier);
      if (tr.length > 0) {
        tierSummary[`T${tier}`] = {
          total: tr.length,
          passed: tr.filter((r) => r.status === 'PASS').length,
          failed: tr.filter((r) => r.status === 'FAIL').length,
        };
      }
    }
    const featureSummary = {};
    for (const f of ['F1', 'F2', 'F3', 'F4', 'F5', 'F6']) {
      const fr = results.filter((r) => r.feature.split(',').includes(f));
      if (fr.length > 0) {
        featureSummary[f] = {
          total: fr.length,
          passed: fr.filter((r) => r.status === 'PASS').length,
          failed: fr.filter((r) => r.status === 'FAIL').length,
        };
      }
    }

    const report = {
      targetUrl,
      total: results.length,
      passed,
      failed,
      tierSummary,
      featureSummary,
      results,
    };

    if (opts.json) {
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    } else {
      log('\n--- Summary ---');
      log(`Target: ${targetUrl}`);
      log(`Total: ${report.total} | Passed: ${passed} | Failed: ${failed}`);
      log(`By Tier: ${JSON.stringify(tierSummary)}`);
      log(`By Feature: ${JSON.stringify(featureSummary)}`);
    }

    if (failed > 0) {
      process.exitCode = 1;
    }
  } finally {
    process.off('SIGINT', cleanupSignal);
    process.off('SIGTERM', cleanupSignal);
    await browser?.close();
    killProcessTree(serverProc);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('[acceptance-ux] FATAL:', err);
  process.exit(1);
});
