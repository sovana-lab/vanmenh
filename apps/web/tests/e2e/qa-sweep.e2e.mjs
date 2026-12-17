import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WEB_DIR = path.resolve(__dirname, '../..');
const REPO_ROOT = path.resolve(WEB_DIR, '../..');
const SERVE_E2E_SCRIPT = path.join(WEB_DIR, 'scripts', 'serve-e2e.mjs');

const pwMod = await import(
  pathToFileURL(path.join(WEB_DIR, 'node_modules', 'playwright', 'index.mjs')).href
);
const { chromium } = pwMod;

function parseArgs(argv) {
  const opts = {
    url: null,
    port: null,
    desktopOnly: false,
    mobileOnly: false,
    headed: false,
    json: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--url' && argv[i + 1]) {
      opts.url = argv[++i];
    } else if (arg.startsWith('--url=')) {
      opts.url = arg.slice('--url='.length);
    } else if (arg === '--port' && argv[i + 1]) {
      opts.port = Number(argv[++i]);
    } else if (arg.startsWith('--port=')) {
      opts.port = Number(arg.slice('--port='.length));
    } else if (arg === '--desktop-only') {
      opts.desktopOnly = true;
    } else if (arg === '--mobile-only') {
      opts.mobileOnly = true;
    } else if (arg === '--headed') {
      opts.headed = true;
    } else if (arg === '--json') {
      opts.json = true;
    }
  }
  return opts;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      const port = typeof addr === 'object' && addr ? addr.port : 4173;
      srv.close(() => resolve(port));
    });
  });
}

function isExecutableFile(p) {
  try {
    return fs.statSync(p).isFile();
  } catch {
    return false;
  }
}

function resolveChromiumExecutable() {
  for (const envPath of [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    process.env.CHROME_EXECUTABLE,
  ]) {
    if (envPath && isExecutableFile(envPath)) return envPath;
  }
  try {
    const def = chromium.executablePath();
    if (def && isExecutableFile(def)) return def;
  } catch {
    // fallback below
  }
  const cacheRoot = path.join(
    process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'),
    'ms-playwright',
  );
  if (fs.existsSync(cacheRoot)) {
    const dirs = fs.readdirSync(cacheRoot).sort().reverse();
    for (const d of dirs) {
      if (d.startsWith('chromium-')) {
        const exe = path.join(cacheRoot, d, 'chrome-win64', 'chrome.exe');
        if (isExecutableFile(exe)) return exe;
      }
      if (d.startsWith('chromium_headless_shell-')) {
        const exe = path.join(cacheRoot, d, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe');
        if (isExecutableFile(exe)) return exe;
      }
    }
  }
  return undefined;
}

function killProcessTree(proc) {
  if (!proc || proc.pid === undefined || proc.exitCode !== null) return;
  if (process.platform === 'win32') {
    try {
      execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
      return;
    } catch {
      // fall through
    }
  }
  try {
    proc.kill('SIGTERM');
  } catch {
    // ignore
  }
}

async function startLocalServer(requestedPort) {
  const port = requestedPort ?? (await getFreePort());
  const baseUrl = `http://127.0.0.1:${port}`;
  let logs = '';

  const proc = spawn(
    process.execPath,
    [SERVE_E2E_SCRIPT, '--port', String(port), '--rate-limit-max', '500'],
    {
      cwd: REPO_ROOT,
      env: { ...process.env, PORT: String(port), E2E_PORT: String(port), RATE_LIMIT_MAX: '500' },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    },
  );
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
      const res = await fetch(`${baseUrl}/api/health`, { signal: AbortSignal.timeout(2_000) });
      if (res.ok) {
        const json = await res.json().catch(() => null);
        if (json?.ok === true) return { proc, baseUrl, getLogs: () => logs };
      }
    } catch {
      // server booting
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  killProcessTree(proc);
  throw new Error(`Timed out waiting for ${baseUrl}/api/health\n${logs}`);
}

async function inspectHorizontalOverflow(page, stepLabel) {
  await page.waitForTimeout(200);
  const res = await page.evaluate((label) => {
    const docEl = document.documentElement;
    return {
      label,
      docOverflow: docEl.scrollWidth - docEl.clientWidth,
      winOverflow: docEl.scrollWidth - window.innerWidth,
      scrollWidth: docEl.scrollWidth,
      clientWidth: docEl.clientWidth,
      innerWidth: window.innerWidth,
    };
  }, stepLabel);
  assert.ok(
    res.docOverflow <= 0 && res.winOverflow <= 0,
    `Horizontal overflow at "${stepLabel}": scrollWidth=${res.scrollWidth}, clientWidth=${res.clientWidth}, innerWidth=${res.innerWidth}`,
  );
  return res;
}

async function fillInput(page, selector, val) {
  const loc = page.locator(selector).first();
  await loc.waitFor({ state: 'visible', timeout: 8_000 });
  await loc.click();
  await loc.fill(String(val));
}

async function selectLocation(page, query) {
  const combo = page.locator('input[role="combobox"]').first();
  await combo.waitFor({ state: 'visible', timeout: 8_000 });
  await combo.click();
  await combo.fill(query);
  const opt = page.locator('.vm-autocomplete-list [role="option"]').first();
  await opt.waitFor({ state: 'visible', timeout: 8_000 });
  await opt.click();
}

async function ensureLandingBirthFormOpen(page) {
  const dayInput = page.locator('#vm-day').first();
  const startBtn = page.getByRole('button', { name: /Lập lá số của bạn/i }).first();
  await dayInput.or(startBtn).first().waitFor({ state: 'visible', timeout: 15_000 });
  if (!(await dayInput.isVisible().catch(() => false))) {
    await startBtn.click();
    await dayInput.waitFor({ state: 'visible', timeout: 15_000 });
  }
  await page.waitForFunction(
    () => {
      const drawer = document.querySelector('[data-testid="landing-inline-form-panel"]');
      if (!drawer) return true;
      return Number(window.getComputedStyle(drawer).opacity) >= 0.99;
    },
    null,
    { timeout: 5_000 },
  );
  await page
    .waitForFunction(
      () => {
        const heading = document.querySelector('#step1-form-heading');
        if (!heading) return true;
        const top = Math.round(heading.getBoundingClientRect().top);
        const prev = globalThis.__vmFormHeadingTop;
        globalThis.__vmFormHeadingTop = top;
        if (top >= 0 && top < Math.min(window.innerHeight, 812) && prev === top) {
          delete globalThis.__vmFormHeadingTop;
          return true;
        }
        return false;
      },
      null,
      { timeout: 5_000, polling: 100 },
    )
    .catch(() => {});
}

// Web v1 Studio navigation (7 core surfaces: Luận giải, 12 Cung, Bát Tự, Hợp bàn, Khảo giờ sinh, Hồ sơ+Từ điển, /agents)
async function navigateWorkspaceView(page, isDesktop, viewId, baseUrl) {
  if (viewId === 'agents') {
    await page.goto(`${baseUrl}/agents`, { waitUntil: 'networkidle' });
    return;
  }
  if (isDesktop) {
    if (viewId === 'la-so') {
      await page.getByTestId('studio-tier-board-btn').click();
      return;
    }
    if (viewId === 'luan-giai') {
      await page.getByTestId('studio-tier-plain-btn').click();
      return;
    }
    await page.getByTestId('studio-tools-menu-btn').click();
    const menu = page.getByRole('dialog', { name: 'Công cụ mở rộng' });
    const labelMap = {
      'bat-tu': /^Bát Tự/i,
      'hop-ban': /^Hợp Bàn/i,
      'khao-gio': /^Khảo Giờ Sinh/i,
    };
    await menu.getByRole('button', { name: labelMap[viewId] }).first().click();
    return;
  }

  const mobileNav = page.locator('[data-testid="studio-mobile-nav"]');
  if (viewId === 'la-so') {
    await mobileNav.getByRole('tab', { name: '12 Cung', exact: true }).click();
    return;
  }
  if (viewId === 'luan-giai') {
    await mobileNav.getByRole('tab', { name: 'Luận giải', exact: true }).click();
    return;
  }

  await mobileNav.getByRole('tab', { name: 'Công cụ', exact: true }).click();
  const menu = page.getByRole('dialog', { name: 'Công cụ mở rộng' });
  const labelMap = {
    'bat-tu': /^Bát Tự/i,
    'hop-ban': /^Hợp Bàn/i,
    'khao-gio': /^Khảo Giờ Sinh/i,
  };
  await menu.getByRole('button', { name: labelMap[viewId] }).first().click();
}

async function probeApiAndAgentsEndpoints(baseUrl) {
  const results = [];
  for (const rel of ['/api/mcp', '/skill.md', '/llms.txt', '/api/agent']) {
    const res = await fetch(`${baseUrl}${rel}`, { signal: AbortSignal.timeout(5_000) });
    const text = await res.text();
    results.push({ path: rel, status: res.status, bytes: text.length });
    assert.equal(
      res.status,
      200,
      `Expected HTTP 200 from ${rel}, got ${res.status} (${text.slice(0, 120)})`,
    );
  }
  return results;
}

async function runViewportSweep(browser, baseUrl, vpName, viewport, hasTouch, tmpDir) {
  const isDesktop = viewport.width >= 1024;
  const origin = new URL(baseUrl).origin;
  const telemetry = {
    consoleErrors: [],
    pageErrors: [],
    httpErrors: [],
    requestFailed: [],
  };

  const context = await browser.newContext({
    viewport,
    hasTouch,
    acceptDownloads: true,
    permissions: ['clipboard-read', 'clipboard-write'],
  });

  await context.route('**/*', async (route) => {
    const url = route.request().url();
    if (url.startsWith(origin) || url.startsWith('data:') || url.startsWith('blob:')) {
      await route.continue();
      return;
    }
    await route.abort();
  });

  const page = await context.newPage();
  page.setDefaultTimeout(12_000);

  let currentFlow = 'init';
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      telemetry.consoleErrors.push({ flow: currentFlow, text: msg.text() });
    }
  });
  page.on('pageerror', (err) => {
    telemetry.pageErrors.push({ flow: currentFlow, message: err.message });
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && res.url().startsWith(origin)) {
      telemetry.httpErrors.push({ flow: currentFlow, status: res.status(), url: res.url() });
    }
  });
  page.on('requestfailed', (req) => {
    const errText = req.failure()?.errorText ?? 'failed';
    if (req.url().startsWith(origin) && !errText.includes('ERR_ABORTED')) {
      telemetry.requestFailed.push({ flow: currentFlow, url: req.url(), errText });
    }
  });

  const summary = { viewport, flows: {} };

  try {
    // 1) Landing + Solar chart (09/03/1992 10:00 Hà Nội — Mệnh VCD + Tuần/Địa Không)
    currentFlow = 'landing-and-solar';
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await inspectHorizontalOverflow(page, `${vpName}:landing-sanctuary`);
    await ensureLandingBirthFormOpen(page);
    await inspectHorizontalOverflow(page, `${vpName}:landing`);

    // 1b) TermHelpPopover check on Landing ("Chuẩn giờ lập lá số")
    const timeModeHelpBtn = page.locator('[data-testid="help-time-mode"]').first();
    await timeModeHelpBtn.waitFor({ state: 'visible', timeout: 8_000 });
    await timeModeHelpBtn.click();
    const timeModeHelpText = page.getByText('Giờ đồng hồ và Giờ Mặt Trời thật').first();
    await timeModeHelpText.waitFor({ state: 'visible', timeout: 5_000 });
    await inspectHorizontalOverflow(page, `${vpName}:landing-help-time-mode`);
    await page.keyboard.press('Escape');
    await timeModeHelpText.waitFor({ state: 'hidden', timeout: 5_000 });

    await fillInput(page, '#vm-fullname', 'Nguyễn Minh Khôi');
    await page.locator('#vm-gender').selectOption('male');
    await page
      .locator('[aria-label="Chọn loại lịch nhập ngày sinh"]')
      .getByRole('button', { name: /Dương lịch/i })
      .click();
    await fillInput(page, '#vm-day', '9');
    await fillInput(page, '#vm-month', '3');
    await fillInput(page, '#vm-year', '1992');
    await fillInput(page, '#vm-hour', '10');
    await fillInput(page, '#vm-minute', '0');
    await selectLocation(page, 'Hà Nội');
    await page.getByRole('button', { name: /^Lập lá số$/i }).click();

    // Lands on Tier 1 Style A Luận giải first
    const plain = page.locator('[data-testid="plain-reading-view"]').first();
    await plain.waitFor({ state: 'visible', timeout: 15_000 });
    assert.equal(
      await plain.locator('[data-testid^="continuous-chapter-"]').count(),
      6,
      'Expected exact 6 Style A chapters',
    );
    assert.equal(
      await plain.locator('details').count(),
      6,
      'Expected exact 6 provenance drawers in Style A',
    );
    await inspectHorizontalOverflow(page, `${vpName}:studio-plain-reading`);

    // Switch to 12 Cung board for VCD & 3-school checks (mobile defaults to Thẻ Cung; toggle Lưới 4×4)
    await navigateWorkspaceView(page, isDesktop, 'la-so', baseUrl);
    if (!isDesktop) {
      const gridToggle = page.getByRole('button', { name: /Lưới 4×4/i }).first();
      await gridToggle.waitFor({ state: 'visible', timeout: 15_000 });
      await gridToggle.click();
    }
    const grid = page.locator('[data-testid="astrolabe-grid"]').first();
    await grid.waitFor({ state: 'visible', timeout: 15_000 });
    assert.equal(await grid.locator('.laso-palace[role="button"]').count(), 12, 'Expected 12 palaces');
    await inspectHorizontalOverflow(page, `${vpName}:studio-solar`);
    summary.flows['landing-and-solar'] = 'PASS';

    // 2) Vô Chính Diệu deduplication (0 duplicate Tuần/Triệt or rendered Địa Không/Thiên Không in .laso-tamkhong-row)
    currentFlow = 'vcd-dedup';
    const vcdAudit = await grid.evaluate((gridEl) => {
      const cells = Array.from(gridEl.querySelectorAll('.laso-palace[role="button"]'));
      let vcdCount = 0;
      const duplicates = [];
      for (const cell of cells) {
        const text = cell.innerText || '';
        if (!text.includes('Vô Chính Diệu')) continue;
        vcdCount++;
        const minorStarText = Array.from(cell.querySelectorAll('.laso-minor-star-item'))
          .map((el) => (el.textContent || '').trim())
          .join(' | ');
        const badges = Array.from(cell.querySelectorAll('.laso-tamkhong-row .vm-badge')).map((b) =>
          (b.textContent || '').trim(),
        );
        for (const badge of badges) {
          if (/^(Tuần|Triệt)$/i.test(badge) || minorStarText.includes(badge)) {
            duplicates.push({ header: text.split('\n')[0], badge });
          }
        }
      }
      return { vcdCount, duplicates };
    });
    assert.ok(vcdAudit.vcdCount > 0, 'Expected at least 1 Vô Chính Diệu palace for 09/03/1992 10:00');
    assert.equal(
      vcdAudit.duplicates.length,
      0,
      `Found duplicate Tam Không badges in .laso-tamkhong-row: ${JSON.stringify(vcdAudit.duplicates)}`,
    );
    summary.flows['vcd-dedup'] = { status: 'PASS', vcdCount: vcdAudit.vcdCount };

    // 3) All 3 Schools (Nam Phái, Toàn Thư, Phi Tinh)
    currentFlow = 'schools-3';
    if (isDesktop) {
      const schoolSelect = page
        .locator('[data-testid="studio-chart-toolbar"] select[aria-label="Chọn trường phái Tử Vi"]')
        .first();
      for (const silo of ['toan-thu', 'bac-phai-phi-tinh', 'nam-phai']) {
        await schoolSelect.selectOption(silo);
        await page.waitForTimeout(250);
        await inspectHorizontalOverflow(page, `${vpName}:school-${silo}`);
      }
    } else {
      const siloLabels = [
        ['toan-thu', 'Toàn Thư'],
        ['bac-phai-phi-tinh', 'Phi Tinh'],
        ['nam-phai', 'Nam Phái'],
      ];
      for (const [silo, label] of siloLabels) {
        await page.getByTestId('mobile-strip-customize-btn').first().click();
        const schoolGroup = page.getByRole('group', { name: 'Chọn trường phái Tử Vi' });
        await schoolGroup.waitFor({ state: 'visible', timeout: 8_000 });
        await schoolGroup.getByRole('button', { name: label, exact: true }).click();
        await page.keyboard.press('Escape');
        await page.waitForTimeout(250);
        await inspectHorizontalOverflow(page, `${vpName}:school-${silo}`);
      }
    }
    summary.flows['schools-3'] = 'PASS';

    // 4) Style A Reading + Theme Toggle (son-mai <-> hoang-giay)
    currentFlow = 'reading-and-theme';
    await navigateWorkspaceView(page, isDesktop, 'luan-giai', baseUrl);
    await page.locator('[data-testid="plain-hero-verdict"]').first().waitFor({ state: 'visible', timeout: 10_000 });
    await inspectHorizontalOverflow(page, `${vpName}:style-a-reading`);

    const themeBtn = page.locator('[data-testid="global-theme-toggle"]').first();
    const initialTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    await themeBtn.click();
    await page.waitForTimeout(200);
    const toggledTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    assert.notEqual(toggledTheme, initialTheme, 'Theme toggle must change data-theme');
    await themeBtn.click();
    await page.waitForTimeout(200);
    summary.flows['reading-and-theme'] = 'PASS';

    // 5) Web v1 Surface Hygiene on 12 Cung (In A4 present; Poster/Share/public X-Ray hidden)
    currentFlow = 'v1-surface-hygiene';
    await navigateWorkspaceView(page, isDesktop, 'la-so', baseUrl);
    assert.equal(await page.locator('[data-testid="toolbar-poster-btn"]').count(), 0, 'Poster PNG hidden in Web v1');
    assert.equal(await page.locator('[data-testid="toolbar-share-btn"]').count(), 0, 'Share hidden in Web v1');
    await page.locator(`[data-testid="${isDesktop ? 'chart-customize-trigger' : 'mobile-strip-customize-btn'}"]`).first().click();
    await page.locator('[data-testid="toolbar-print-btn"]').first().waitFor({ state: 'visible', timeout: 6_000 });
    assert.equal(await page.locator('[data-testid="toolbar-xray-btn"]').count(), 0, 'Public X-Ray hidden without ?xray=1');
    await page.keyboard.press('Escape');
    void tmpDir;
    summary.flows['v1-surface-hygiene'] = 'PASS';

    // 6) BaZi 4 Pillars: assert Không vong: is hidden by default
    currentFlow = 'bazi-khong-vong-default';
    await navigateWorkspaceView(page, isDesktop, 'bat-tu', baseUrl);
    await page.locator('#bazi-card-heading').waitFor({ state: 'visible', timeout: 10_000 });
    await inspectHorizontalOverflow(page, `${vpName}:bazi-pillars`);

    const baziCheck = await page.evaluate(() => {
      const sec = document.querySelector('section[aria-labelledby="bazi-card-heading"], [aria-labelledby="bazi-card-heading"]');
      const dm = sec?.querySelector('[data-testid="bazi-day-master-pillar"]');
      const cards = dm?.parentElement ? Array.from(dm.parentElement.children) : [];
      const khongVongMatches = cards.filter((c) => (c.innerText || '').includes('Không vong:')).length;
      const sectionHasKhongVong = (sec?.innerText || '').includes('Không vong:');
      return { pillarCount: cards.length, khongVongMatches, sectionHasKhongVong };
    });
    assert.equal(baziCheck.pillarCount, 4, `Expected 4 BaZi pillar cards, got ${baziCheck.pillarCount}`);
    assert.equal(
      baziCheck.khongVongMatches,
      0,
      `Expected 0 BaZi pillar cards showing "Không vong:" by default, got ${baziCheck.khongVongMatches}`,
    );
    assert.equal(baziCheck.sectionHasKhongVong, false, 'Expected BaZi section to hide "Không vong:" by default');
    summary.flows['bazi-khong-vong-default'] = 'PASS';

    // 7) /agents page + Remote MCP card
    currentFlow = 'agents-page';
    await page.goto(`${baseUrl}/agents`, { waitUntil: 'networkidle' });
    await page.locator('#agents-guide-heading').waitFor({ state: 'visible', timeout: 12_000 });
    await page.locator('[data-testid="remote-mcp-connect-card"]').waitFor({ state: 'visible', timeout: 8_000 });
    await inspectHorizontalOverflow(page, `${vpName}:agents-page`);
    summary.flows['agents-page'] = 'PASS';

    // Assert zero runtime errors
    assert.equal(
      telemetry.consoleErrors.length,
      0,
      `Console errors on ${vpName}: ${JSON.stringify(telemetry.consoleErrors)}`,
    );
    assert.equal(
      telemetry.pageErrors.length,
      0,
      `Uncaught pageerrors on ${vpName}: ${JSON.stringify(telemetry.pageErrors)}`,
    );
    assert.equal(
      telemetry.httpErrors.length,
      0,
      `Local 4xx/5xx responses on ${vpName}: ${JSON.stringify(telemetry.httpErrors)}`,
    );
    assert.equal(
      telemetry.requestFailed.length,
      0,
      `Failed local requests on ${vpName}: ${JSON.stringify(telemetry.requestFailed)}`,
    );
  } finally {
    await context.close();
  }

  return summary;
}

const opts = parseArgs(process.argv.slice(2));
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vanmenh-qa-sweep-'));
let server = null;
let browser = null;

try {
  let baseUrl = opts.url;
  if (!baseUrl) {
    server = await startLocalServer(opts.port);
    baseUrl = server.baseUrl;
  }

  const endpointProbes = await probeApiAndAgentsEndpoints(baseUrl);

  const executablePath = resolveChromiumExecutable();
  browser = await chromium.launch({
    headless: !opts.headed,
    ...(executablePath ? { executablePath } : {}),
  });

  const results = {
    ok: true,
    baseUrl,
    endpointProbes,
    viewports: {},
  };

  if (!opts.mobileOnly) {
    results.viewports['desktop-1440x900'] = await runViewportSweep(
      browser,
      baseUrl,
      'desktop-1440x900',
      { width: 1440, height: 900 },
      false,
      tmpDir,
    );
  }

  if (!opts.desktopOnly) {
    results.viewports['mobile-360x800'] = await runViewportSweep(
      browser,
      baseUrl,
      'mobile-360x800',
      { width: 360, height: 800 },
      true,
      tmpDir,
    );
  }

  if (opts.json) {
    console.log(JSON.stringify(results, null, 2));
  } else {
    console.log('[qa-sweep] PASS:', JSON.stringify(results));
  }
} catch (err) {
  console.error('[qa-sweep] FAIL:', err instanceof Error ? err.stack ?? err.message : String(err));
  process.exitCode = 1;
} finally {
  try {
    await browser?.close();
  } catch {
    // ignore
  }
  killProcessTree(server?.proc);
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
