import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(__dirname, '../..');
const PORT = Number(process.env.E2E_PORT ?? 4176);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const DIST_INDEX = path.join(WEB_DIR, 'dist', 'index.html');
const SERVER_MODE =
  process.env.E2E_SERVER ?? (fs.existsSync(DIST_INDEX) ? 'preview' : 'dev');

function resolveChromiumExecutable() {
  if (
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH &&
    fs.existsSync(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH)
  ) {
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }
  const defaultExe = chromium.executablePath();
  if (defaultExe && fs.existsSync(defaultExe)) {
    return defaultExe;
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

const ORDERED_GRID_BRANCHES = [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11];
const GRID_POS_BY_BRANCH = [
  [3, 4], [2, 4], [1, 4], [1, 3], [1, 2], [1, 1],
  [2, 1], [3, 1], [4, 1], [4, 2], [4, 3], [4, 4],
];

function branchCenterCoords(branchIndex) {
  const [col, row] = GRID_POS_BY_BRANCH[branchIndex];
  return [(col - 0.5) * 100, (row - 0.5) * 100];
}

const CHI_LEAK_REGEX =
  /(?<![\p{L}\p{N}_])(Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi|Dương chi|Âm chi)(?![\p{L}\p{N}_])/u;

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

async function assertNoForbiddenDefaultJargon(page, label) {
  const defaultText = await page.evaluate(() => {
    const header = document.querySelector('header.vm-header')?.textContent ?? '';
    const main = document.querySelector('main#top')?.textContent ?? '';
    return `${header}\n${main}`.toLowerCase();
  });
  for (const term of FORBIDDEN_DEFAULT_JARGON) {
    assert.equal(
      defaultText.includes(term),
      false,
      `${label}: default reader view leaked forbidden jargon '${term}'`,
    );
  }
}

async function assertVietQrVisible(container, label) {
  const img = container.locator('img[src*="vietqr"]').first();
  await img.waitFor({ state: 'visible' });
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
  }));
  assert.equal(imgInfo.complete, true, `${label}: VietQR image not complete`);
  assert.ok(imgInfo.naturalWidth > 0, `${label}: VietQR naturalWidth is 0`);
  const txt = (await container.textContent()) ?? '';
  assert.ok(txt.includes('MB Bank'), `${label}: missing MB Bank`);
  assert.ok(txt.includes('NGUYEN THANH THE'), `${label}: missing NGUYEN THANH THE`);
  assert.ok(txt.includes('0834310806'), `${label}: missing 0834310806`);
  const copyBtn = container.getByRole('button', { name: /Sao chép số tài khoản/i });
  const box = await copyBtn.boundingBox();
  assert.ok(box && box.width >= 43.5 && box.height >= 43.5, `${label}: copy button < 44x44px`);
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

async function startServer() {
  const viteBin = path.join(WEB_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  const args =
    SERVER_MODE === 'preview'
      ? [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort']
      : [viteBin, '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'];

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
      throw new Error(`Vite ${SERVER_MODE} exited early (${proc.exitCode}):\n${logs}`);
    }
    try {
      const res = await fetch(`${BASE_URL}/`);
      if (res.ok) return proc;
    } catch {
      // Server still starting
    }
    await new Promise((r) => setTimeout(r, 200));
  }

  killProcessTree(proc);
  throw new Error(`Timed out waiting for Vite ${SERVER_MODE} at ${BASE_URL}\n${logs}`);
}

async function createGuardedContext(browser, options = {}) {
  const context = await browser.newContext({
    acceptDownloads: true,
    permissions: ['clipboard-read', 'clipboard-write'],
    ...options,
  });

  const externalFontAttempts = [];
  const externalOtherAttempts = [];
  const consoleErrors = [];
  const pageErrors = [];
  const failedLocalRequests = [];

  await context.route('**/*', async (route) => {
    const url = route.request().url();
    if (
      url.startsWith(`${BASE_URL}/`) ||
      url === BASE_URL ||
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
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(err.message);
    });
    page.on('requestfailed', (req) => {
      const url = req.url();
      if (url.startsWith(BASE_URL)) {
        failedLocalRequests.push(`${url}: ${req.failure()?.errorText ?? 'failed'}`);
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
  };

  return { context, attachPageTelemetry, assertClean };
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
  // Wait for any active entrance opacity transitions (e.g. 220-280ms motion/react) to settle before Axe contrast checks
  await page.waitForFunction(() => {
    const animated = document.querySelectorAll(
      'main#top > div, .vm-seal-stamp, .vm-modal-sheet, [role="dialog"], [role="tabpanel"], [aria-labelledby="sac-phong-palace-heading"]',
    );
    for (const el of animated) {
      const style = window.getComputedStyle(el);
      if (style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) < 0.99) {
        return false;
      }
    }
    return true;
  }, { timeout: 3000 });

  const layout = await page.evaluate((shouldCheckTargets) => {
    const overflowPx = document.documentElement.scrollWidth - window.innerWidth;
    const undersized = [];
    if (shouldCheckTargets) {
      const controls = document.querySelectorAll(
        'button, input, select, [role="tab"], [role="button"], a[href], svg a, svg button',
      );
      for (const el of controls) {
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        // Skip native checkboxes/inputs that use a >= 44px enclosing <label>
        if (el.tagName === 'INPUT' && el.getAttribute('type') === 'checkbox') {
          const parentLabel = el.closest('label');
          if (parentLabel) {
            const lRect = parentLabel.getBoundingClientRect();
            if (lRect.width >= 44 && lRect.height >= 44) continue;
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

async function fillInput(page, selector, value) {
  const input = page.locator(selector);
  await input.click();
  await input.fill(value);
}

async function runDesktopSuite(browser, tmpDir) {
  const { context, attachPageTelemetry, assertClean } = await createGuardedContext(browser, {
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  attachPageTelemetry(page);

  try {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await waitForLoadedFonts(page);

    // 0) Zero-Form 3D Threshold Entry ("Sảnh Thiên Thời") check
    const thresholdSection = page.locator('section[aria-label="Không gian Thiên Thời đương lệnh"]');
    await thresholdSection.waitFor({ state: 'visible' });
    assert.equal(
      await page.locator('#step1-form-heading').count(),
      0,
      'Root / must enter Sảnh Thiên Thời 3D without showing raw Step 1 form immediately',
    );
    const sanctuaryStageCount = await page
      .locator('[data-testid="sacred-sanctuary-webgl"], [data-testid="sacred-sanctuary-fallback-2d"]')
      .count();
    assert.equal(sanctuaryStageCount, 1, 'Expected 3D Sanctuary WebGL or 2D Ngọc Lũ Fallback stage');
    const openCalibBtn = page.locator('#vm-open-calibration-btn');
    await openCalibBtn.waitFor({ state: 'visible' });
    const openCalibBox = await openCalibBtn.boundingBox();
    assert.ok(
      openCalibBox && openCalibBox.width >= 44 && openCalibBox.height >= 44,
      'Khai Mở Mệnh Bàn CTA must be >= 44x44px',
    );
    await assertNoForbiddenDefaultJargon(page, 'desktop:thien-thoi-threshold');
    await assertStateLayoutAndAxe(page, 'desktop:thien-thoi-threshold');

    // Open Sacred Calibration Tray ("Khai Mở Mệnh Bàn")
    await openCalibBtn.click();
    await page.locator('#step1-form-heading').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#vm-fullname').inputValue(), '', 'Initial #vm-fullname must be clean/empty');
    assert.equal(await page.locator('#vm-year').inputValue(), '', 'Initial #vm-year must be clean/empty');
    const desktopFormBox = await page.locator('#step1-form-heading').boundingBox();
    assert.ok(
      desktopFormBox && desktopFormBox.y < 812,
      `Desktop Step 1 birth form must start above the fold (<812), got y=${desktopFormBox?.y}`,
    );
    const desktopPrimaryCtaBox = await page
      .getByRole('button', { name: /Xem lá số & luận giải ngay/ })
      .boundingBox();
    assert.ok(
      desktopPrimaryCtaBox && desktopPrimaryCtaBox.y + desktopPrimaryCtaBox.height < 900,
      `Desktop Step 1 primary CTA bottom must be < 900, got ${
        desktopPrimaryCtaBox ? desktopPrimaryCtaBox.y + desktopPrimaryCtaBox.height : 'null'
      }`,
    );
    await assertNoForbiddenDefaultJargon(page, 'desktop:step1');
    await assertStateLayoutAndAxe(page, 'desktop:step1-initial');

    // 1) Solar invalid date rejection (30/02/2024) + Lunar input (27/02/1985 leap -> 16/04/1985)
    await fillInput(page, '#vm-year', '2024');
    await fillInput(page, '#vm-month', '2');
    await fillInput(page, '#vm-day', '30');
    const dateErr = page.locator('#vm-date-error');
    await dateErr.waitFor({ state: 'visible' });
    assert.match(await dateErr.textContent(), /30\/2\/2024/);

    await page.getByRole('button', { name: 'Âm lịch', exact: true }).click();
    await fillInput(page, '#vm-year', '1985');
    await fillInput(page, '#vm-month', '2');
    await fillInput(page, '#vm-day', '27');

    const leapCheckbox = page.locator('#vm-lunar-leap');
    assert.equal(await leapCheckbox.isDisabled(), false, 'Leap checkbox must be enabled for 1985-02');
    await leapCheckbox.check();
    assert.equal(await leapCheckbox.isChecked(), true);
    await page.getByText('Quy đổi Dương lịch: 16/04/1985').waitFor({ state: 'visible' });

    await fillInput(page, '#vm-month', '3');
    assert.equal(
      await leapCheckbox.isDisabled(),
      true,
      'Leap checkbox must disable when switching to non-leap month 3 in 1985',
    );
    assert.equal(await leapCheckbox.isChecked(), false);

    // Fix valid lunar day before continuing
    await fillInput(page, '#vm-day', '15');
    await page.locator('#vm-date-error').waitFor({ state: 'detached' });

    // 2) Unknown birth hour -> Step 2 blind rectification (0 Địa Chi leaks, 0 SHANNON/bits, hospital skip absent)
    await page.getByRole('button', { name: 'Hoàn toàn không nhớ giờ sinh' }).click();
    assert.equal(await page.locator('#vm-hour').count(), 0);
    await page.getByRole('button', { name: /Tìm giờ sinh phù hợp/ }).click();

    await page
      .locator('#step2-question-heading')
      .getByText('Tìm Lại Giờ Sinh Qua Các Mốc Cuộc Đời')
      .waitFor({ state: 'visible' });
    await assertNoForbiddenDefaultJargon(page, 'desktop:step2');
    assert.equal(
      await page.getByRole('button', { name: /đã chắc chắn giờ sinh/i }).count(),
      0,
      'Hospital skip button must be hidden in UNKNOWN mode',
    );
    assert.equal(
      await page.locator('section[aria-labelledby="step2-bayes-heading"] button', { hasText: 'Chọn' }).count(),
      12,
    );

    const questionSection = page.locator('section[aria-labelledby="step2-question-heading"]');
    for (let stepIdx = 0; stepIdx < 5; stepIdx++) {
      const hasQuestion = (await questionSection.locator('h3').count()) > 0;
      if (!hasQuestion) break;

      const secText = (await questionSection.textContent()) ?? '';
      assert.equal(
        /\bSHANNON\b|\bbits\b/i.test(secText),
        false,
        `Step 2 leaked SHANNON/bits in default view: ${secText}`,
      );

      const promptText = ((await questionSection.locator('h3').textContent()) ?? '').trim();
      assert.equal(
        CHI_LEAK_REGEX.test(promptText),
        false,
        `Step 2 prompt leaked Địa Chi name: ${promptText}`,
      );

      const optionBtns = questionSection.locator('div[style*="flex-direction: column"] button.vm-btn');
      const optCount = await optionBtns.count();
      assert.ok(optCount >= 2, `Expected >= 2 options in Step 2 question, got ${optCount}`);
      for (let i = 0; i < optCount; i++) {
        const optText = ((await optionBtns.nth(i).textContent()) ?? '').trim();
        assert.equal(
          CHI_LEAK_REGEX.test(optText),
          false,
          `Step 2 option leaked Địa Chi name: ${optText}`,
        );
      }

      await optionBtns.first().click();
    }

    await assertStateLayoutAndAxe(page, 'desktop:step2-post-questions');

    // Ensure LOCKED Vermilion Seal stamp is visible (lock top candidate if Bayesian converged to INVARIANT_INTERSECTION)
    if ((await questionSection.locator('.vm-seal-stamp').count()) === 0) {
      await page
        .locator('section[aria-labelledby="step2-bayes-heading"] button', { hasText: 'Chọn' })
        .first()
        .click();
    }
    const sealStamp = questionSection.locator('.vm-seal-stamp');
    await sealStamp.waitFor({ state: 'visible' });
    assert.match((await sealStamp.textContent()) ?? '', /ĐÃ CHỐT GIỜ SINH/);

    await page.getByRole('button', { name: /Xem lá số & luận giải ngay/ }).click();
    await page.locator('section.vm-exec-summary').waitFor({ state: 'visible' });

    // 3) Return to Step 1 -> Mệnh Vô Chính Diệu (09/03/1992 10:00) -> 12 Palaces Tam Phương Tứ Chính
    await page.locator('nav.vm-stepper button', { hasText: 'Ngày sinh' }).click();
    await page.getByRole('button', { name: 'Dương lịch', exact: true }).click();
    await page.getByRole('button', { name: 'Giờ chính xác' }).click();
    await fillInput(page, '#vm-year', '1992');
    await fillInput(page, '#vm-month', '3');
    await fillInput(page, '#vm-day', '9');
    await fillInput(page, '#vm-hour', '10');
    await fillInput(page, '#vm-minute', '0');

    await page.getByRole('button', { name: /Xem lá số & luận giải ngay/ }).click();
    await page.locator('section.vm-exec-summary').waitFor({ state: 'visible' });
    const topoSvg = page.locator('svg[viewBox="0 0 640 640"]');
    await topoSvg.waitFor({ state: 'visible' });
    const topoNodes = topoSvg.locator('[role="button"]');
    assert.equal(await topoNodes.count(), 12, 'Expected 12 interactive SVG palace nodes');
    for (let idx = 0; idx < 12; idx++) {
      const node = topoNodes.nth(idx);
      const box = await node.boundingBox();
      assert.ok(
        box && box.width >= 44 && box.height >= 44,
        `SVG palace node #${idx} must be >= 44x44px, got ${box?.width}x${box?.height}`,
      );
      const label = (await node.getAttribute('aria-label')) ?? '';
      await node.click();
      const summaryText = (await page.locator('svg[viewBox="0 0 640 640"]').locator('..').locator('..').textContent()) ?? '';
      const branchMatch = /tại\s+(.+)$/.exec(label);
      if (branchMatch) {
        assert.ok(
          summaryText.includes(`(${branchMatch[1]})`) || summaryText.includes(branchMatch[1]),
          `Expected Topographic summary strip to select '${label}', got '${summaryText}'`,
        );
      }
    }

    await page.getByRole('tab', { name: 'Lá số 12 cung' }).click();
    const palaceCells = page.locator('.laso-palace[role="button"]');
    assert.equal(await palaceCells.count(), 12, 'Expected 12 interactive palace cells');

    const menhCell = page.locator('.laso-palace.menh-palace');
    const menhText = (await menhCell.textContent()) ?? '';
    assert.ok(menhText.includes('Vô Chính Diệu'), `Expected Mệnh Vô Chính Diệu, got: ${menhText}`);
    assert.ok(menhText.includes('Mượn:'), `Expected borrowed stars on Mệnh VCD, got: ${menhText}`);
    assert.ok(
      menhText.includes('Thiên Cơ') && menhText.includes('Thiên Lương'),
      `Expected borrowed Thiên Cơ & Thiên Lương on 09/03/1992 10:00 Mệnh VCD, got: ${menhText}`,
    );
    assert.ok(
      (await menhCell.locator('.tuan-triet-pill', { hasText: 'T' }).count()) >= 1,
      `Expected Tuần pill on Mệnh cell, got: ${menhText}`,
    );

    // Click ALL 12 palaces sequentially and verify SVG Tam Phương Tứ Chính sightlines + SelectedPalaceDrawer
    for (let idx = 0; idx < 12; idx++) {
      const cell = palaceCells.nth(idx);
      const isMenh = await cell.evaluate((el) => el.classList.contains('menh-palace'));
      await cell.click();

      const sightlinePaths = page.locator('.laso-grid svg[viewBox="0 0 400 400"] path');
      assert.equal(
        await sightlinePaths.count(),
        4,
        `Expected 4 Tam Phương Tứ Chính SVG paths when palace #${idx} is clicked`,
      );
      const branch = ORDERED_GRID_BRANCHES[idx];
      const [sx, sy] = branchCenterCoords(branch);
      const [t1x, t1y] = branchCenterCoords((branch + 4) % 12);
      const [t2x, t2y] = branchCenterCoords((branch + 8) % 12);
      const [xx, xy] = branchCenterCoords((branch + 6) % 12);
      assert.equal(await sightlinePaths.nth(0).getAttribute('d'), `M ${sx} ${sy} L ${t1x} ${t1y}`);
      assert.equal(await sightlinePaths.nth(1).getAttribute('d'), `M ${sx} ${sy} L ${t2x} ${t2y}`);
      assert.equal(await sightlinePaths.nth(2).getAttribute('d'), `M ${t1x} ${t1y} L ${t2x} ${t2y}`);
      assert.equal(await sightlinePaths.nth(3).getAttribute('d'), `M ${sx} ${sy} L ${xx} ${xy}`);
      assert.equal(
        await sightlinePaths.nth(3).getAttribute('stroke'),
        'var(--astral-gold)',
        '4th sightline path must be astral-gold Xung Chiếu (+6)',
      );

      const drawer = page.locator('aside.vm-palace-drawer[role="dialog"]');
      await drawer.waitFor({ state: 'visible' });
      const drawerText = (await drawer.textContent()) ?? '';
      assert.ok(drawerText.includes('Tam Hợp (+4):'), 'Drawer missing Tam Hợp (+4) jump button');
      assert.ok(drawerText.includes('Tam Hợp (+8):'), 'Drawer missing Tam Hợp (+8) jump button');
      assert.ok(drawerText.includes('Xung Chiếu (+6):'), 'Drawer missing Xung Chiếu (+6) jump button');

      if (isMenh) {
        assert.ok(
          drawerText.includes('Vô Chính Diệu — Mượn Chính tinh đối cung'),
          'Mệnh VCD drawer missing borrowed opposite-palace heading',
        );
        assert.ok(
          drawerText.includes('Thiên Cơ') && drawerText.includes('Thiên Lương'),
          'Mệnh VCD drawer missing borrowed Thiên Cơ / Thiên Lương stars',
        );
        assert.ok(
          drawerText.includes('TUẦN TRUNG') || drawerText.includes('Tuần'),
          'Mệnh VCD drawer missing TUẦN TRUNG / Tam Không tag',
        );
        await assertStateLayoutAndAxe(page, 'desktop:selected-palace-drawer-vcd');
      }

      await page.getByRole('button', { name: 'Đóng ngăn giải nghĩa cung' }).click();
      await drawer.waitFor({ state: 'detached' });
    }

    await assertStateLayoutAndAxe(page, 'desktop:step3-editorial-sheet');

    // 4) ExecutiveSummaryCard, MonthlyTransitTimeline, clean default Step 3 & ScholarlyXRayDrawer
    const execText = (await page.locator('section.vm-exec-summary').textContent()) ?? '';
    assert.ok(execText.includes('TÓM TẮT NHANH · ĐỌC TRONG 1 PHÚT'));

    const timeline = page.locator('section[aria-labelledby="monthly-transit-heading"]');
    const monthTabs = timeline.locator('[role="tab"]');
    assert.equal(await monthTabs.count(), 12);
    await monthTabs.nth(6).click(); // Tháng 7
    assert.equal(await monthTabs.nth(6).getAttribute('aria-selected'), 'true');
    await timeline.getByRole('button', { name: 'Tháng Âm lịch kế tiếp' }).click();
    assert.equal(await monthTabs.nth(7).getAttribute('aria-selected'), 'true'); // Tháng 8

    // Check default reader view has 0 forbidden jargon outside opt-in X-Ray
    await assertNoForbiddenDefaultJargon(page, 'desktop:step3');

    // Verify Sắc Phong 18px readability & Hoàng Giấy Sáng / Sơn Mài Đêm paper theme switch
    const firstProse = page.locator('.vm-sac-phong-prose').first();
    await firstProse.waitFor({ state: 'visible' });
    const proseMetrics = await firstProse.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return {
        fontSizePx: parseFloat(cs.fontSize),
        lineHeightPx: parseFloat(cs.lineHeight),
        widthPx: el.getBoundingClientRect().width,
      };
    });
    assert.ok(proseMetrics.fontSizePx >= 17.5, `Expected Sắc Phong prose >= 18px, got ${proseMetrics.fontSizePx}`);
    assert.ok(
      proseMetrics.lineHeightPx / proseMetrics.fontSizePx >= 1.7,
      `Expected Sắc Phong line-height >= 1.7, got ${proseMetrics.lineHeightPx / proseMetrics.fontSizePx}`,
    );

    const hoangGiayBtn = page.getByRole('button', { name: 'Hoàng Giấy Sáng' });
    await hoangGiayBtn.click();
    await assertStateLayoutAndAxe(page, 'desktop:step3-hoang-giay-light');
    await page.getByRole('button', { name: 'Sơn Mài Đêm' }).click();
    await assertStateLayoutAndAxe(page, 'desktop:step3-son-mai-dark');

    // Verify post-reading inline VietQR DonateSection & footer donate-trigger modal
    await assertVietQrVisible(page.locator('section.vm-donate-card'), 'desktop:step3-inline-donate');
    await page.getByTestId('donate-trigger').click();
    const donateModal = page.locator('[role="dialog"][aria-labelledby="donate-section-heading"]');
    await donateModal.waitFor({ state: 'visible' });
    await assertVietQrVisible(donateModal, 'desktop:footer-donate-modal');
    await assertStateLayoutAndAxe(page, 'desktop:donate-modal');
    await donateModal.getByRole('button', { name: 'Đóng cửa sổ ủng hộ' }).click();
    await donateModal.waitFor({ state: 'detached' });

    await page
      .locator('main#top')
      .getByRole('button', { name: 'Kiểm chứng Học thuật & Cổ thư gốc' })
      .first()
      .click();
    const xrayDrawer = page.locator('aside.vm-xray-drawer[role="dialog"]');
    await xrayDrawer.waitFor({ state: 'visible' });
    const xrayText = (await xrayDrawer.textContent()) ?? '';
    assert.ok(xrayText.includes('SHA-256'), 'X-Ray drawer missing SHA-256');
    assert.ok((await xrayDrawer.locator('[lang="zh-Hant"]').count()) >= 1, 'X-Ray drawer missing [lang="zh-Hant"]');
    assert.ok((await xrayDrawer.locator('em').count()) >= 1, 'X-Ray drawer missing Hán–Việt <em>');
    assert.ok(xrayText.includes('Nghĩa sát chữ:'), 'X-Ray drawer missing Nghĩa sát chữ:');
    assert.match(xrayText, /\d+\.\d{3}%/, 'X-Ray drawer missing empirical rarity %');
    await assertStateLayoutAndAxe(page, 'desktop:scholarly-xray-drawer');
    await page.keyboard.press('Escape');
    await xrayDrawer.waitFor({ state: 'detached' });

    // 5) Real-time Divination ("thời khắc hiện tại" decoupled from birth time + 6 tbody rows)
    await page.getByRole('tab', { name: 'Bát Tự & Gieo quẻ' }).click();
    await page.getByRole('button', { name: 'Gieo 3 Đồng Xu (Lục Hào)' }).click();
    const liuyaoTable = page.locator('[role="region"][aria-label="Bảng 6 Hào Chu Dịch"]');
    await liuyaoTable.waitFor({ state: 'visible' });
    assert.equal(await liuyaoTable.locator('tbody tr').count(), 6);
    const liuyaoSectionText =
      (await page.locator('section[aria-labelledby="liuyao-drawer-heading"]').textContent()) ?? '';
    assert.ok(
      liuyaoSectionText.toLowerCase().includes('thời khắc hiện tại'),
      'Real-time divination missing "thời khắc hiện tại" label',
    );
    await assertStateLayoutAndAxe(page, 'desktop:step3-bazi-liuyao');

    // 6) #hash Privacy Sharing (maskName=true)
    await page.getByRole('button', { name: 'Chia sẻ' }).first().click();
    const sharePopover = page.locator('#vm-share-popover[role="dialog"]');
    await sharePopover.waitFor({ state: 'visible' });
    await sharePopover.getByLabel('Ẩn họ tên thật khi chia sẻ').check();
    await sharePopover.getByRole('button', { name: 'Sao chép link chia sẻ' }).click();

    const sharedUrl = await page.evaluate(() => window.location.href);
    const clipboardText = await page.evaluate(() => navigator.clipboard.readText());
    assert.equal(clipboardText, sharedUrl, 'Copied clipboard #hash URL must match window.location.href');
    const sharedHash = new URL(sharedUrl).hash;
    assert.ok(sharedHash.includes('mask=1'), `Expected mask=1 in hash, got: ${sharedHash}`);
    assert.ok(
      !sharedHash.includes(encodeURIComponent('Nguyễn Minh Khôi')),
      'Masked #hash URL must not leak real name',
    );

    const sharedPage = await context.newPage();
    attachPageTelemetry(sharedPage);
    await sharedPage.goto(sharedUrl, { waitUntil: 'networkidle' });
    const sharedHeading =
      (await sharedPage.locator('#signature-visual-heading').textContent()) ?? '';
    assert.ok(
      sharedHeading.includes('Ẩn danh'),
      `Expected masked reload to render 'Ẩn danh', got: ${sharedHeading}`,
    );
    await sharedPage.close();

    // 6b) Verify solar URL serialization never leaks stale ly=1968 (User reference profile 31/08/2006 01:45 Thái Bình)
    const userRefPage = await context.newPage();
    attachPageTelemetry(userRefPage);
    await userRefPage.goto(
      `${BASE_URL}/#name=Nguy%E1%BB%85n+Thanh+Th%E1%BA%BF+&g=male&y=2006&m=8&d=31&h=1&min=45&calin=solar&ly=1968&lm=4&ld=19&hmode=EXACT_TIME&twin=SANG&loc=Th%C3%A1i+B%C3%ACnh&dest=H%C3%A0+N%E1%BB%99i&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=1&step=3`,
      { waitUntil: 'networkidle' },
    );
    await userRefPage.locator('#sac-phong-palace-heading').waitFor({ state: 'visible' });
    const cleanedHash = await userRefPage.evaluate(() => window.location.hash);
    assert.equal(
      cleanedHash.includes('ly=1968'),
      false,
      `Solar URL must purge stale ly=1968 on load, got: ${cleanedHash}`,
    );
    const menhHeadingText = (await userRefPage.locator('#sac-phong-palace-heading').textContent()) ?? '';
    assert.ok(
      menhHeadingText.includes('Ất Mùi'),
      `Expected Nguyễn Thanh Thế Mệnh Ất Mùi, got: ${menhHeadingText}`,
    );
    await userRefPage.close();

    // 7) Offline 3200x2400 PNG Poster Export (Traditional 12-Palace + Topographic + Privacy Mask)
    await page.getByRole('button', { name: 'Lưu ảnh' }).first().click();
    const posterDialog = page.locator('[role="dialog"][aria-labelledby="poster-modal-title"]');
    await posterDialog.waitFor({ state: 'visible' });
    await page.waitForFunction(() => {
      const styleEl = document.querySelector('svg[viewBox="0 0 1600 1200"] defs style');
      return Boolean(styleEl && styleEl.textContent && styleEl.textContent.includes('data:font/woff2;base64,'));
    });
    const posterPreviewFit = await posterDialog.locator('.vm-poster-preview').evaluate((wrap) => {
      const svg = wrap.querySelector('svg');
      if (!svg) return null;
      const wr = wrap.getBoundingClientRect();
      const sr = svg.getBoundingClientRect();
      return { parentW: wr.width, svgW: sr.width };
    });
    assert.ok(
      posterPreviewFit && posterPreviewFit.svgW <= posterPreviewFit.parentW + 1,
      `Poster preview SVG must scale cleanly inside modal, got ${JSON.stringify(posterPreviewFit)}`,
    );
    await assertStateLayoutAndAxe(page, 'desktop:retina-poster-modal');

    // Toggle identity mask and verify SVG updates cleanly
    const maskCheckbox = posterDialog.getByLabel('Ẩn họ tên & ngày sinh gốc trên ảnh');
    await maskCheckbox.check();
    const maskedSvgText =
      (await posterDialog.locator('svg[viewBox="0 0 1600 1200"]').textContent()) ?? '';
    assert.ok(
      maskedSvgText.toLowerCase().includes('hồ sơ ẩn danh'),
      'Expected poster SVG to render Hồ Sơ Ẩn Danh when maskIdentity is checked',
    );

    // Switch to Topographic + Bát Tự layout and verify Axe AA + layout
    await posterDialog.getByRole('button', { name: 'Bản Đồ Địa Hình & Tứ Trụ' }).click();
    await assertStateLayoutAndAxe(page, 'desktop:retina-poster-topographic');

    // Switch back to Traditional 12-Palace layout and download 3200x2400 PNG
    await posterDialog.getByRole('button', { name: 'Lá Số 12 Cung Truyền Thống' }).click();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      posterDialog.getByRole('button', { name: 'Tải ảnh rõ nét (.PNG)' }).click(),
    ]);
    const pngPath = path.join(tmpDir, download.suggestedFilename());
    await download.saveAs(pngPath);
    const pngBytes = fs.readFileSync(pngPath);
    assert.ok(pngBytes.length > 50_000, `Exported PNG unexpectedly small: ${pngBytes.length} B`);
    assert.equal(
      pngBytes.subarray(0, 8).toString('hex'),
      '89504e470d0a1a0a',
      'Exported file lacks valid PNG magic header',
    );
    assert.equal(pngBytes.subarray(12, 16).toString('ascii'), 'IHDR', 'Missing PNG IHDR chunk');
    const pngWidth = pngBytes.readUInt32BE(16);
    const pngHeight = pngBytes.readUInt32BE(20);
    assert.equal(pngWidth, 3200, `Expected PNG width 3200, got ${pngWidth}`);
    assert.equal(pngHeight, 2400, `Expected PNG height 2400, got ${pngHeight}`);

    await posterDialog.getByRole('button', { name: 'Đóng cửa sổ lưu ảnh' }).click();
    await posterDialog.waitFor({ state: 'detached' });

    assertClean('desktop');
  } finally {
    await context.close();
  }
}

async function runMobileSuite(browser) {
  const { context, attachPageTelemetry, assertClean } = await createGuardedContext(browser, {
    viewport: { width: 375, height: 812 },
  });
  const page = await context.newPage();
  attachPageTelemetry(page);

  try {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await waitForLoadedFonts(page);
    const mobileHeaderBox = await page.locator('header.vm-header').boundingBox();
    assert.ok(
      mobileHeaderBox && mobileHeaderBox.height <= 140,
      `Mobile header must be <= 140px, got ${mobileHeaderBox?.height}`,
    );
    await page.locator('section[aria-label="Không gian Thiên Thời đương lệnh"]').waitFor({ state: 'visible' });
    await assertNoForbiddenDefaultJargon(page, 'mobile:thien-thoi');
    await assertStateLayoutAndAxe(page, 'mobile:thien-thoi');

    await page.locator('#vm-open-calibration-btn').click();
    await page.locator('#step1-form-heading').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#vm-fullname').inputValue(), '', 'Initial #vm-fullname must be clean/empty');
    assert.equal(await page.locator('#vm-year').inputValue(), '', 'Initial #vm-year must be clean/empty');
    const mobileFormBox = await page.locator('#step1-form-heading').boundingBox();
    assert.ok(
      mobileFormBox && mobileFormBox.y < 812,
      `Mobile Step 1 birth form must start above the fold (<812), got y=${mobileFormBox?.y}`,
    );
    await assertNoForbiddenDefaultJargon(page, 'mobile:step1');
    await assertStateLayoutAndAxe(page, 'mobile:step1');

    // Step 2 check on mobile
    await fillInput(page, '#vm-day', '15');
    await fillInput(page, '#vm-month', '8');
    await fillInput(page, '#vm-year', '1995');
    await page.getByRole('button', { name: 'Hoàn toàn không nhớ giờ sinh' }).click();
    await page.getByRole('button', { name: /Tìm giờ sinh phù hợp/ }).click();
    await page.locator('#step2-question-heading').waitFor({ state: 'visible' });
    await assertNoForbiddenDefaultJargon(page, 'mobile:step2');
    await assertStateLayoutAndAxe(page, 'mobile:step2');

    // Step 3 + MobilePalaceDeck decoupling check
    await page.locator('nav.vm-stepper button', { hasText: 'Ngày sinh' }).click();
    await page.getByRole('button', { name: 'Giờ chính xác' }).click();
    await fillInput(page, '#vm-year', '1992');
    await fillInput(page, '#vm-month', '3');
    await fillInput(page, '#vm-day', '9');
    await fillInput(page, '#vm-hour', '10');
    await fillInput(page, '#vm-minute', '0');
    await page.getByRole('button', { name: /Xem lá số & luận giải ngay/ }).click();
    await page.locator('section.vm-exec-summary').waitFor({ state: 'visible' });
    const topoSvg = page.locator('svg[viewBox="0 0 640 640"]');
    await topoSvg.waitFor({ state: 'visible' });
    const topoNodes = topoSvg.locator('[role="button"]');
    assert.equal(await topoNodes.count(), 12, 'Expected 12 interactive SVG palace nodes');
    for (let idx = 0; idx < 12; idx++) {
      const node = topoNodes.nth(idx);
      const box = await node.boundingBox();
      assert.ok(
        box && box.width >= 44 && box.height >= 44,
        `SVG palace node #${idx} must be >= 44x44px, got ${box?.width}x${box?.height}`,
      );
      const label = (await node.getAttribute('aria-label')) ?? '';
      await node.click();
      const summaryText = (await page.locator('svg[viewBox="0 0 640 640"]').locator('..').locator('..').textContent()) ?? '';
      const branchMatch = /tại\s+(.+)$/.exec(label);
      if (branchMatch) {
        assert.ok(
          summaryText.includes(`(${branchMatch[1]})`) || summaryText.includes(branchMatch[1]),
          `Expected Topographic summary strip to select '${label}', got '${summaryText}'`,
        );
      }
    }
    await assertNoForbiddenDefaultJargon(page, 'mobile:step3');
    await assertStateLayoutAndAxe(page, 'mobile:step3-topographic');

    await page.getByRole('tab', { name: 'Lá số 12 cung' }).click();
    const deckHeader = page.locator('span.mono', { hasText: 'THẺ 12 CUNG ·' });
    await deckHeader.waitFor({ state: 'visible' });
    const initialHeader = (await deckHeader.textContent()) ?? '';

    const drawerLocator = page.locator('aside.vm-palace-drawer[role="dialog"]');
    assert.equal(await drawerLocator.count(), 0, 'Drawer should be closed initially');

    await page.getByRole('button', { name: 'Cung tiếp' }).click();
    await page.waitForTimeout(350);
    const afterNextHeader = (await deckHeader.textContent()) ?? '';
    assert.notEqual(afterNextHeader, initialHeader, 'Cung tiếp must advance active deck card');
    assert.equal(await drawerLocator.count(), 0, 'Cung tiếp must NOT open SelectedPalaceDrawer');

    await page.getByRole('button', { name: 'Cung trước' }).click();
    await page.waitForTimeout(350);
    assert.equal((await deckHeader.textContent()) ?? '', initialHeader);
    assert.equal(await drawerLocator.count(), 0, 'Cung trước must NOT open SelectedPalaceDrawer');

    const pillGroup = page.locator('[role="group"][aria-label="Chọn nhanh 12 cung"]');
    await pillGroup.locator('button').nth(4).click();
    await page.waitForTimeout(350);
    const afterPillHeader = (await deckHeader.textContent()) ?? '';
    assert.notEqual(afterPillHeader, initialHeader, 'Quick-jump pill must switch active deck card');
    assert.equal(await drawerLocator.count(), 0, 'Quick-jump pill must NOT open SelectedPalaceDrawer');

    await assertStateLayoutAndAxe(page, 'mobile:step3-editorial-deck');

    // Click explicit "Xem chi tiết Cung ..." CTA on the active card -> opens SelectedPalaceDrawer
    const activeCard = page.locator('.mobile-palace-card').nth(4);
    const detailBtn = activeCard.locator('button', { hasText: 'Xem chi tiết Cung' });
    const btnBox = await detailBtn.boundingBox();
    assert.ok(btnBox && btnBox.width >= 44 && btnBox.height >= 44, 'Xem chi tiết Cung CTA must be >= 44x44px');
    await detailBtn.click();
    await drawerLocator.waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(page, 'mobile:selected-palace-drawer');
    await page.getByRole('button', { name: 'Đóng ngăn giải nghĩa cung' }).click();
    await drawerLocator.waitFor({ state: 'detached' });

    // Mobile Bazi + Liuyao coin-cast check
    await page.getByRole('tab', { name: 'Bát Tự & Gieo quẻ' }).click();
    await page.getByRole('button', { name: 'Gieo 3 Đồng Xu (Lục Hào)' }).click();
    await page.locator('[role="region"][aria-label="Bảng 6 Hào Chu Dịch"]').waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(page, 'mobile:step3-bazi-liuyao');

    // Mobile VietQR check (inline + footer modal)
    await assertVietQrVisible(page.locator('section.vm-donate-card'), 'mobile:step3-inline-donate');
    await page.getByTestId('donate-trigger').click();
    const mobileDonateModal = page.locator('[role="dialog"][aria-labelledby="donate-section-heading"]');
    await mobileDonateModal.waitFor({ state: 'visible' });
    await assertVietQrVisible(mobileDonateModal, 'mobile:footer-donate-modal');
    await assertStateLayoutAndAxe(page, 'mobile:donate-modal');
    await mobileDonateModal.getByRole('button', { name: 'Đóng cửa sổ ủng hộ' }).click();
    await mobileDonateModal.waitFor({ state: 'detached' });

    // Mobile ScholarlyXRayDrawer check
    await page
      .locator('main#top')
      .getByRole('button', { name: 'Kiểm chứng Học thuật & Cổ thư gốc' })
      .first()
      .click();
    const xrayDrawer = page.locator('aside.vm-xray-drawer[role="dialog"]');
    await xrayDrawer.waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(page, 'mobile:scholarly-xray-drawer');
    await page.keyboard.press('Escape');
    await xrayDrawer.waitFor({ state: 'detached' });

    assertClean('mobile');
  } finally {
    await context.close();
  }
}

async function runReducedMotionSuite(browser) {
  const { context, attachPageTelemetry, assertClean } = await createGuardedContext(browser, {
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  attachPageTelemetry(page);

  try {
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    const matchesReduced = await page.evaluate(
      () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    );
    assert.equal(matchesReduced, true, 'prefers-reduced-motion: reduce must be active');
    assert.equal(
      await page.locator('[data-testid="sacred-sanctuary-fallback-2d"]').count(),
      1,
      'prefers-reduced-motion must use calm 2D Ngọc Lũ sanctuary plate',
    );
    await assertStateLayoutAndAxe(page, 'reduced-motion:thien-thoi');

    await page.locator('#vm-open-calibration-btn').click();
    await page.locator('#step1-form-heading').waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(page, 'reduced-motion:step1');

    await fillInput(page, '#vm-day', '15');
    await fillInput(page, '#vm-month', '8');
    await fillInput(page, '#vm-year', '1995');
    await page.getByRole('button', { name: /Chưa chắc giờ sinh\? Kiểm tra lại/ }).click();
    await page.locator('#step2-question-heading').waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /đã chắc chắn giờ sinh/i }).click();
    await page.getByRole('button', { name: /Xem lá số & luận giải ngay/ }).click();

    await page.locator('section.vm-exec-summary').waitFor({ state: 'visible' });
    await page.getByRole('tab', { name: 'Lá số 12 cung' }).click();
    await page.locator('.laso-palace.menh-palace').click();
    await page.locator('aside.vm-palace-drawer[role="dialog"]').waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(page, 'reduced-motion:drawer');
    await page.getByRole('button', { name: 'Đóng ngăn giải nghĩa cung' }).click();

    assertClean('reduced-motion');
  } finally {
    await context.close();
  }
}

async function main() {
  const tmpDir = fs.mkdtempSync(path.join(WEB_DIR, '.e2e-tmp-'));
  let serverProc = null;
  let browser = null;

  try {
    console.log(`[vanmenh-e2e] Starting Vite ${SERVER_MODE} at ${BASE_URL}...`);
    serverProc = await startServer();
    const executablePath = resolveChromiumExecutable();
    browser = await chromium.launch({
      headless: true,
      ...(executablePath ? { executablePath } : {}),
    });

    await runDesktopSuite(browser, tmpDir);
    console.log('[vanmenh-e2e] Desktop 1440x900 suite: PASS');

    await runMobileSuite(browser);
    console.log('[vanmenh-e2e] Mobile 375x812 suite: PASS');

    await runReducedMotionSuite(browser);
    console.log('[vanmenh-e2e] prefers-reduced-motion suite: PASS');

    console.log('[vanmenh-e2e] ALL E2E GATES PASSED (0 offline leaks, 0 overflow, 0 Axe AA critical/serious)');
  } finally {
    await browser?.close();
    killProcessTree(serverProc);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('[vanmenh-e2e] FAILED:', err);
  process.exit(1);
});
