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

async function navigateWorkspaceView(page, isDesktop, viewId, baseUrl) {
  if (isDesktop) {
    const labelMap = {
      'la-so': 'Tinh Bàn & Luận Giải',
      'bat-tu': 'Bát Tự & Lục Hào',
      'hop-ban': 'Hợp Bàn 2 Lá Số',
      'chon-ngay': 'Trạch Nhật',
      'khao-gio': 'Khảo Giờ Sinh',
      agents: 'AI Agents / MCP',
    };
    const rail = page.locator('[data-testid="studio-left-rail"]');
    const btn = rail.getByRole('button', { name: labelMap[viewId], exact: true }).first();
    await btn.waitFor({ state: 'visible', timeout: 8_000 });
    await btn.click();
    return;
  }

  const mobileNav = page.locator('[data-testid="studio-mobile-nav"]');
  if (viewId === 'la-so') {
    await mobileNav.getByRole('tab', { name: 'Lá Số', exact: true }).click();
    return;
  }
  if (viewId === 'luan-giai') {
    await mobileNav.getByRole('tab', { name: 'Luận Giải', exact: true }).click();
    return;
  }
  if (viewId === 'agents') {
    await page.goto(`${baseUrl}/agents`, { waitUntil: 'networkidle' });
    return;
  }

  await mobileNav.getByRole('tab', { name: 'Công Cụ', exact: true }).click();
  const subLabelMap = {
    'bat-tu': /Bát Tự & Lục Hào/i,
    'hop-ban': /Hợp Bàn & Lưu Trữ/i,
    'chon-ngay': /Chọn Ngày Tốt/i,
    'khao-gio': /Khảo Giờ Sinh/i,
  };
  const subTab = page
    .locator('[role="tablist"][aria-label="Công cụ chuyên sâu và tiện ích"] [role="tab"]')
    .filter({ hasText: subLabelMap[viewId] })
    .first();
  await subTab.waitFor({ state: 'visible', timeout: 8_000 });
  await subTab.click();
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
    await page.locator('#vm-day').waitFor({ state: 'visible', timeout: 15_000 });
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
    const schoolSelect = page
      .locator('[data-testid="studio-chart-toolbar"] select[aria-label="Chọn trường phái Tử Vi"]')
      .first();
    for (const silo of ['toan-thu', 'bac-phai-phi-tinh', 'nam-phai']) {
      await schoolSelect.selectOption(silo);
      await page.waitForTimeout(250);
      await inspectHorizontalOverflow(page, `${vpName}:school-${silo}`);
    }
    summary.flows['schools-3'] = 'PASS';

    // 4) Daily Briefing ("Hôm Nay Của Bạn") + Theme Toggle
    currentFlow = 'daily-briefing-and-theme';
    if (!isDesktop) {
      await navigateWorkspaceView(page, false, 'luan-giai', baseUrl);
    }
    const inspector = page.locator('[data-testid="reading-inspector"]');
    await inspector.getByRole('tab', { name: /Bắt Mạch/i }).first().click();
    const dailyCard = page.locator('[data-testid="daily-briefing-card"]').first();
    await dailyCard.waitFor({ state: 'visible', timeout: 10_000 });
    const dailyText = await dailyCard.innerText();
    assert.match(dailyText, /Hôm Nay Của Bạn/i);
    await inspectHorizontalOverflow(page, `${vpName}:daily-briefing`);

    const themeBtn = page.locator('[data-testid="global-theme-toggle"]').first();
    const initialTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    await themeBtn.click();
    await page.waitForTimeout(200);
    const toggledTheme = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
    assert.notEqual(toggledTheme, initialTheme, 'Theme toggle must change data-theme');
    await themeBtn.click();
    await page.waitForTimeout(200);
    summary.flows['daily-briefing-and-theme'] = 'PASS';

    // 5) Poster Modal (sandboxed <img> preview, 0 inline <svg>) + Share Dialog / Mobile Popover Stacking
    currentFlow = 'poster-and-share';
    if (!isDesktop) {
      await navigateWorkspaceView(page, false, 'la-so', baseUrl);
    }

    const directPoster = page.locator('[data-testid="toolbar-poster-btn"]').first();
    if (await directPoster.isVisible().catch(() => false)) {
      await directPoster.click();
    } else {
      await page.locator('[data-testid="chart-customize-trigger"]').first().click();
      await page.getByRole('button', { name: /Lưu Poster/i }).first().click();
    }
    const posterDialog = page.locator('[role="dialog"][aria-labelledby="poster-modal-title"]');
    await posterDialog.waitFor({ state: 'visible', timeout: 10_000 });
    assert.equal(
      await posterDialog.locator('.vm-poster-preview svg').count(),
      0,
      'Poster preview must not inject inline <svg> via dangerouslySetInnerHTML',
    );
    await posterDialog.locator('[data-testid="poster-svg-preview-img"]').waitFor({ state: 'visible', timeout: 5_000 });

    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 15_000 }),
      posterDialog.getByRole('button', { name: /Tải ảnh rõ nét/i }).click(),
    ]);
    const pngPath = path.join(tmpDir, `${vpName}-poster.png`);
    await download.saveAs(pngPath);
    const pngBytes = fs.readFileSync(pngPath);
    assert.equal(pngBytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'Exported poster must be valid PNG');
    assert.ok(pngBytes.readUInt32BE(16) >= 1000, 'Exported poster width must be >= 1000px');
    fs.rmSync(pngPath, { force: true });

    await posterDialog.getByRole('button', { name: /Đóng/i }).first().click();
    await posterDialog.waitFor({ state: 'detached', timeout: 6_000 });

    const directShare = page.locator('[data-testid="toolbar-share-btn"]').first();
    if (await directShare.isVisible().catch(() => false)) {
      await directShare.click();
    } else {
      await page.locator('[data-testid="chart-customize-trigger"]').first().click();
      await page.getByRole('button', { name: /^Chia sẻ$/i }).first().click();
      await page.waitForTimeout(250);

      // Assert Tùy chỉnh popover closed and ONLY 1 open [role="dialog"] remains
      const openDialogCount = await page.locator('[role="dialog"]').count();
      const openPopoverCount = await page
        .locator('[data-radix-popper-content-wrapper], [role="dialog"]:has-text("Lớp phủ Vận Hạn")')
        .count();
      assert.equal(
        openPopoverCount,
        0,
        `Mobile Tùy chỉnh popover leaked behind Share drawer (count=${openPopoverCount})`,
      );
      assert.equal(
        openDialogCount,
        1,
        `Expected exactly 1 open [role="dialog"] after opening Share from mobile Tùy chỉnh, got ${openDialogCount}`,
      );
    }

    const shareDialog = page.locator('[data-testid="share-chart-dialog"]').first();
    await shareDialog.waitFor({ state: 'visible', timeout: 8_000 });
    await inspectHorizontalOverflow(page, `${vpName}:share-dialog`);

    const maskCb = shareDialog.locator('[data-testid="share-mask-name-checkbox"]');
    await maskCb.check();
    await shareDialog.locator('[data-testid="share-copy-url-btn"]').click();
    await page.waitForTimeout(200);
    const copiedUrl = await page.evaluate(() => navigator.clipboard.readText().catch(() => ''));
    assert.ok(copiedUrl.includes('#') && copiedUrl.includes('mask=1'), `Invalid copied Share URL: "${copiedUrl}"`);

    if (!isDesktop) {
      const mobileCloseBtn = shareDialog.locator('[data-testid="share-drawer-close-btn"]');
      await mobileCloseBtn.waitFor({ state: 'visible', timeout: 5_000 });
      await mobileCloseBtn.click();
    } else {
      await page.keyboard.press('Escape');
    }
    await shareDialog.waitFor({ state: 'detached', timeout: 6_000 });
    summary.flows['poster-and-share'] = 'PASS';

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
