import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import crypto from 'node:crypto';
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

export const DEMO_PROFILE_HASH =
  '#name=Nguy%E1%BB%85n+Thanh+Th%E1%BA%BF&g=male&y=2006&m=8&d=31&h=1&min=45&calin=solar&hmode=EXACT_TIME&twin=SANG&loc=Th%C3%A1i+B%C3%ACnh&dest=H%C3%A0+N%E1%BB%99i&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=1&step=3&realm=tu-vi';

export const DEMO_BIRTH_INPUT = {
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
  lockedShichenBranch: null,
};

export const ORDERED_GRID_BRANCHES = [5, 6, 7, 8, 4, 9, 3, 10, 2, 1, 0, 11];
export const GRID_POS_BY_BRANCH = [
  [3, 4], [2, 4], [1, 4], [1, 3], [1, 2], [1, 1],
  [2, 1], [3, 1], [4, 1], [4, 2], [4, 3], [4, 4],
];

export function branchCenterCoords(branchIndex) {
  const [col, row] = GRID_POS_BY_BRANCH[branchIndex];
  return [(col - 0.5) * 100, (row - 0.5) * 100];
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
];

export const FORBIDDEN_BUNDLE_IDENTIFIERS = [
  '@vanmenh/kb',
  'vanmenh-rect-bank',
  'ephemeris_1900_2100.bin',
  '@sovana/kernel',
  '@sovana/solver',
  '@sovana/geo-time',
  '"VM-CT-',
  'VM-CT-',
  '"VM-PT-',
  'VM-PT-',
  'PHA_TOAI_BY_BRANCH_MOD3',
  'sourceMappingURL',
];

export function resolveChromiumExecutable() {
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
      ? path.join(
          process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'),
          'ms-playwright',
        )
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
        const isSameOriginApiAbort =
          ignoreApiAborted &&
          errorText.includes('ERR_ABORTED') &&
          url.startsWith(`${targetOrigin}/api/`);
        const isAllowedAbort = allowRequestFailedUrlPatterns.some((pat) =>
          pat instanceof RegExp ? pat.test(url) : url.includes(pat),
        );
        if (!isSameOriginApiAbort && !isAllowedAbort) {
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

export async function waitForLoadedFonts(page) {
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

  for (const required of ['Chiron Sung HK Variable', 'LXGW WenKai TC', 'Water Brush']) {
    assert.ok(
      loadedFamilies.some((fam) => fam.toLowerCase().includes(required.toLowerCase())),
      `Expected local font '${required}' to load, got: [${loadedFamilies.join(', ')}]`,
    );
  }
  return loadedFamilies;
}

export async function assertStateLayoutAndAxe(
  page,
  label,
  { checkTouchTargets = true, skipSvgTargets = false } = {},
) {
  await page.waitForFunction(
    () => {
      const animated = document.querySelectorAll(
        'main#top > div, .vm-seal-stamp, .vm-modal-sheet, [role="dialog"], [role="tabpanel"], [aria-labelledby="sac-phong-palace-heading"]',
      );
      for (const el of animated) {
        const style = window.getComputedStyle(el);
        if (
          style.display !== 'none' &&
          style.visibility !== 'hidden' &&
          Number(style.opacity) < 0.99
        ) {
          return false;
        }
      }
      return true;
    },
    { timeout: 4_000 },
  );

  const layout = await page.evaluate(
    ({ shouldCheckTargets, skipSvg }) => {
      const overflowPx = document.documentElement.scrollWidth - window.innerWidth;
      const undersized = [];
      if (shouldCheckTargets) {
        const selector = skipSvg
          ? 'button, input, select, [role="tab"], [role="button"], a[href]'
          : 'button, input, select, [role="tab"], [role="button"], a[href], svg a, svg button';
        const controls = document.querySelectorAll(selector);
        for (const el of controls) {
          if (skipSvg && el.closest('svg')) continue;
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
    const header = document.querySelector('header.vm-header')?.textContent ?? '';
    const main = document.querySelector('main#top')?.textContent ?? '';
    return `${header}\n${main}`.toLowerCase();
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
}

export async function openApp(page, targetUrl, opts = {}) {
  await page.goto(targetUrl, { waitUntil: 'networkidle' });
  const waitSelector =
    opts.waitSelector ?? 'main#top, #vm-open-calibration-btn, #vm-day, [aria-current="step"]';
  await page.locator(waitSelector).first().waitFor({ state: 'visible', timeout: 15_000 });
}

export async function openStep1Calibration(page) {
  if (await page.locator('#vm-day').isVisible().catch(() => false)) {
    return;
  }
  const openBtn = page.locator('#vm-open-calibration-btn');
  if (await openBtn.isVisible().catch(() => false)) {
    await openBtn.click();
  } else {
    const navStep2 = page.locator('nav.vm-stepper button', { hasText: 'Ngày sinh' }).first();
    if (await navStep2.isVisible().catch(() => false)) {
      await navStep2.click();
    }
  }
  await page.locator('#vm-day').waitFor({ state: 'visible', timeout: 10_000 });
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
    .getByRole('button', { name: /bước 2|chưa chắc giờ|kiểm tra lại|kiểm tra giờ|tìm giờ/i })
    .first();
  assert.ok((await step2Btn.count()) > 0, 'Expected Step 1 button to navigate to Step 2');
  await step2Btn.click();
  await page
    .locator('#step2-question-heading, section[aria-labelledby="step2-bayes-heading"]')
    .first()
    .waitFor({ state: 'visible', timeout: 10_000 });
}

export async function answerStep2AndLock(page) {
  const questionSection = page.locator('section[aria-labelledby="step2-question-heading"]');
  for (let i = 0; i < 6; i++) {
    if ((await questionSection.locator('.vm-seal-stamp').count()) > 0) break;
    const optionBtns = questionSection
      .locator('div[style*="flex-direction: column"] button.vm-btn, button.vm-btn')
      .filter({ hasNotText: /đặt lại|bỏ qua|bắt mạch lại|bước 3|luận giải|mở hồ sơ|trả lời lại/i });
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
  if ((await questionSection.locator('.vm-seal-stamp').count()) === 0) {
    await page
      .locator('section[aria-labelledby="step2-bayes-heading"] button', { hasText: /Chọn/i })
      .first()
      .click();
  }
  await questionSection.locator('.vm-seal-stamp').first().waitFor({ state: 'visible', timeout: 10_000 });
}

export async function proceedStep2ToStep3(page) {
  await page
    .getByRole('button', { name: /Xem lá số & luận giải ngay|Mở Hồ Sơ Luận Giải|Xem phần luận giải/i })
    .first()
    .click();
  await page
    .locator('section.vm-exec-summary, [aria-labelledby="exec-summary-heading"]')
    .first()
    .waitFor({ state: 'visible', timeout: 12_000 });
}

export async function goToStep3FromStep1Exact(page) {
  await ensureStep1BirthDateFilled(page);
  const step1Form = getStep1Form(page);
  const step3Btn = step1Form
    .getByRole('button', { name: /xem lá số & luận giải ngay|xem lá số|luận giải ngay/i })
    .first();
  assert.ok((await step3Btn.count()) > 0, 'Expected Step 1 button to navigate directly to Step 3');
  await step3Btn.click();
  await page
    .locator('section.vm-exec-summary, [aria-labelledby="exec-summary-heading"]')
    .first()
    .waitFor({ state: 'visible', timeout: 12_000 });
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
      `${scopeSelector}[data-testid="theme-toggle"] button, ${scopeSelector}button[data-testid="theme-toggle"], ${scopeSelector}button[aria-label*="Sơn Mài" i], ${scopeSelector}button[aria-label*="Hoàng Giấy" i], ${scopeSelector}button[aria-label*="Giao diện" i], ${scopeSelector}button[aria-label*="Chế độ" i]`,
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
    const headerEl = document.querySelector('header.vm-header');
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
          return window.localStorage.getItem('vanmenh.theme.v1');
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
  const btn = page.locator('button[aria-label*="Âm thanh" i]').first();
  await btn.waitFor({ state: 'visible', timeout: 8_000 });
  const beforePressed = (await btn.getAttribute('aria-pressed')) === 'true';
  const target = expectedEnabled !== undefined ? Boolean(expectedEnabled) : !beforePressed;
  if (beforePressed !== target) {
    await btn.click();
  }
  const afterPressed = (await btn.getAttribute('aria-pressed')) === 'true';
  assert.equal(
    afterPressed,
    target,
    `Expected audio toggle aria-pressed=${target}, got ${afterPressed}`,
  );
  const stored = await page.evaluate(() =>
    window.localStorage.getItem('vanmenh.sacredAudioEnabled.v1'),
  );
  assert.equal(
    stored,
    target ? '1' : '0',
    `Expected localStorage vanmenh.sacredAudioEnabled.v1='${target ? '1' : '0'}', got '${stored}'`,
  );
  return target;
}

export async function getVisibleDonateContainer(page) {
  const candidates = page.locator(
    '[data-testid="donate-section"], [data-testid="donate-modal"], [role="dialog"]:has-text("0834310806"), section.vm-donate-card, section:has-text("0834310806")',
  );
  const count = await candidates.count();
  for (let i = count - 1; i >= 0; i--) {
    const loc = candidates.nth(i);
    if (await loc.isVisible()) return loc;
  }
  return candidates.first();
}

export async function assertDonateContent(container, label) {
  await container.first().waitFor({ state: 'visible', timeout: 8_000 });
  assert.ok((await container.count()) > 0, `${label}: Donate container with 0834310806 not found`);
  await container.scrollIntoViewIfNeeded();
  const txt = (await container.innerText()) ?? '';
  assert.match(txt, /\bMB(\s*Bank)?\b/i, `${label}: Donate missing MB Bank label`);
  assert.ok(txt.includes('NGUYEN THANH THE'), `${label}: Donate missing NGUYEN THANH THE`);
  assert.ok(txt.includes('0834310806'), `${label}: Donate missing 0834310806`);

  const qrImg = container
    .locator('img[src*="vietqr" i], img[src*="mb-vietqr" i], img[alt*="vietqr" i]')
    .first();
  assert.ok((await qrImg.count()) > 0, `${label}: VietQR <img> element not found`);
  await qrImg.waitFor({ state: 'visible' });
  const imgState = await qrImg.evaluate(async (el) => {
    if (!el.complete) {
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, 5_000);
        const done = () => {
          clearTimeout(timer);
          resolve();
        };
        el.addEventListener('load', done, { once: true });
        el.addEventListener('error', done, { once: true });
      });
    }
    const wrap = el.closest('.vm-donate-qr-wrap') || el.parentElement;
    const wrapBg = wrap ? window.getComputedStyle(wrap).backgroundColor : '';
    const qrPaperVar = window
      .getComputedStyle(document.documentElement)
      .getPropertyValue('--qr-paper-bg')
      .trim();
    return {
      complete: el.complete,
      naturalWidth: el.naturalWidth,
      naturalHeight: el.naturalHeight,
      src: el.getAttribute('src') ?? '',
      wrapBg,
      qrPaperVar,
    };
  });
  assert.equal(imgState.complete, true, `${label}: VietQR image not complete (${imgState.src})`);
  assert.ok(imgState.naturalWidth > 0, `${label}: VietQR naturalWidth is 0 (${imgState.src})`);
  assert.ok(imgState.naturalHeight > 0, `${label}: VietQR naturalHeight is 0 (${imgState.src})`);
  assert.match(
    imgState.qrPaperVar.toLowerCase(),
    /#ffffff|rgb\(255,\s*255,\s*255\)/,
    `${label}: --qr-paper-bg must remain #FFFFFF, got '${imgState.qrPaperVar}'`,
  );
  if (imgState.wrapBg && imgState.wrapBg !== 'rgba(0, 0, 0, 0)') {
    assert.match(
      imgState.wrapBg,
      /rgb\(\s*255,\s*255,\s*255\s*\)/,
      `${label}: QR container background must stay crisp white, got '${imgState.wrapBg}'`,
    );
  }
  return { qrImg, imgState };
}

export async function copyDonateAccountAndVerify(page, container, label) {
  const copyBtn = container.getByRole('button', { name: /Sao chép số tài khoản|sao chép/i }).first();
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
  }
  const btnText = (await copyBtn.innerText()) ?? '';
  assert.match(btnText, /đã sao chép|đã chép|copied/i, `${label}: Copy feedback missing`);
  return copyBtn;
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
      stat.size < 280 * 1024,
      `Main chunk ${idxFile} exceeds 280 KB budget: ${stat.size} bytes (limit ${280 * 1024})`,
    );
  }

  for (const entry of assetEntries) {
    for (const pattern of FORBIDDEN_BUNDLE_CHUNKS) {
      assert.equal(
        pattern.test(entry),
        false,
        `Forbidden proprietary chunk present in dist/assets: ${entry}`,
      );
    }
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
  assert.deepEqual(leaks, [], `Leaked proprietary identifiers in built dist: ${leaks.join('; ')}`);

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

export async function assertApiContractAndHeaders(baseUrl, { testRateLimit = false } = {}) {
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
  const locJson = await locRes.json();
  assert.ok(
    Array.isArray(locJson.items) && locJson.items.length > 0 && locJson.items.length <= 5,
    `GET /api/locations returned unexpected payload: ${JSON.stringify(locJson)}`,
  );

  // 4. POST /api/calendar/convert (solar-to-lunar & lunar-to-solar)
  const convRes = await fetch(`${origin}/api/calendar/convert`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      mode: 'solar-to-lunar',
      year: 2006,
      month: 8,
      day: 31,
      calendarMode: 'VN_HISTORICAL',
      leapMonthPolicy: 'keep',
    }),
  });
  assert.equal(convRes.status, 200, 'POST /api/calendar/convert must return 200');
  assertApiSecurityHeaders(convRes, 'POST /api/calendar/convert');
  const convJson = await convRes.json();
  assert.ok(convJson && convJson.lunar, 'POST /api/calendar/convert missing lunar result');
  assert.ok(convJson.solar, 'POST /api/calendar/convert missing solar result');
  assert.ok(convJson.leapInfo !== undefined, 'POST /api/calendar/convert missing leapInfo');
  assert.ok(convJson.monthDays !== undefined, 'POST /api/calendar/convert missing monthDays');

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
  assert.ok(convRevJson && convRevJson.solar && convRevJson.lunar, 'lunar-to-solar missing solar/lunar');
  assert.equal(convRevJson.solar.year, 1985);
  assert.equal(convRevJson.solar.month, 4);
  assert.equal(convRevJson.solar.day, 16);
  assert.ok(convRevJson.leapInfo !== undefined, 'lunar-to-solar missing leapInfo');
  assert.ok(convRevJson.monthDays !== undefined, 'lunar-to-solar missing monthDays');

  // 5. POST /api/chart/bundle
  const bundleRes = await fetch(`${origin}/api/chart/bundle`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(DEMO_BIRTH_INPUT),
  });
  assert.equal(bundleRes.status, 200, 'POST /api/chart/bundle must return 200');
  assertApiSecurityHeaders(bundleRes, 'POST /api/chart/bundle');
  const bundleRawText = await bundleRes.text();
  const bundleLeakMarkers = [
    '"VM-CT-',
    "'VM-CT-",
    '"VM-PT-',
    "'VM-PT-",
    'rawRules',
    'compiledBank',
    'questionsBank',
    'PHA_TOAI_BY_BRANCH_MOD3',
  ];
  for (const marker of bundleLeakMarkers) {
    assert.equal(
      bundleRawText.includes(marker),
      false,
      `POST /api/chart/bundle leaked raw KB/rectification marker: ${marker}`,
    );
  }
  const bundleJson = JSON.parse(bundleRawText);
  assert.ok(
    bundleJson?.activeSheet?.palacesByBranch?.length === 12,
    'POST /api/chart/bundle must return 12 palacesByBranch',
  );

  // 6. POST /api/rectification/init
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
  const rectInitJson = JSON.parse(rectInitText);
  assert.ok(
    rectInitJson && (rectInitJson.nextQuestion || rectInitJson.questions || rectInitJson.priors),
    'POST /api/rectification/init missing rectification state',
  );

  // 7. POST /api/rectification/step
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
  assert.ok(
    rectStepJson && (rectStepJson.posteriorDistribution || rectStepJson.topBranch !== undefined),
    'POST /api/rectification/step missing posterior distribution',
  );
  assert.equal(
    typeof rectStepJson.confidence,
    'number',
    'POST /api/rectification/step missing numeric confidence',
  );
  if (rectStepJson.nextQuestion?.promptVi) {
    assert.equal(
      CHI_LEAK_REGEX.test(rectStepJson.nextQuestion.promptVi),
      false,
      `/api/rectification/step nextQuestion.promptVi leaked Địa Chi: ${rectStepJson.nextQuestion.promptVi}`,
    );
    for (const opt of rectStepJson.nextQuestion.options ?? []) {
      assert.equal(
        CHI_LEAK_REGEX.test(opt.labelVi ?? ''),
        false,
        `/api/rectification/step option leaked Địa Chi: ${opt.labelVi}`,
      );
    }
  }

  // 8. Negative 400
  const badRes = await fetch(`${origin}/api/calendar/convert`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mode: 'solar-to-lunar', year: 1850, month: 13, day: 40 }),
  });
  assert.equal(badRes.status, 400, `Expected 400 for invalid date/year, got ${badRes.status}`);
  assertApiSecurityHeaders(badRes, '400 /api/calendar/convert');
  const badJson = await badRes.json();
  assert.ok(badJson?.error, '400 response must return structured { error }');

  // 9. Negative 405
  const methodRes = await fetch(`${origin}/api/chart/bundle`, { method: 'GET' });
  assert.equal(methodRes.status, 405, `Expected 405 for GET /api/chart/bundle, got ${methodRes.status}`);
  assertApiSecurityHeaders(methodRes, '405 GET /api/chart/bundle');

  // 10. Negative 413
  const bigRes = await fetch(`${origin}/api/chart/bundle`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...DEMO_BIRTH_INPUT, name: 'A'.repeat(300_000) }),
  });
  assert.equal(bigRes.status, 413, `Expected 413 for oversized payload, got ${bigRes.status}`);
  assertApiSecurityHeaders(bigRes, '413 POST /api/chart/bundle');

  // 11. Negative 429 (local or --test-rate-limit)
  if (testRateLimit) {
    let got429 = null;
    for (let i = 0; i < 160; i++) {
      const r = await fetch(`${origin}/api/locations?q=Ha&limit=1`);
      if (r.status === 429) {
        got429 = r;
        break;
      }
    }
    assert.ok(got429, 'Expected HTTP 429 rate-limit response under burst requests');
    assertApiSecurityHeaders(got429, '429 /api/locations');
    const retryAfter = got429.headers.get('retry-after');
    assert.ok(retryAfter !== null && retryAfter !== '', 'Expected Retry-After header on 429');
  }
}

export async function captureCanvasSampleHash(page) {
  const canvas = page.locator('[data-testid="sacred-sanctuary-webgl"] canvas').first();
  if ((await canvas.count()) === 0 || !(await canvas.isVisible().catch(() => false))) {
    return null;
  }
  const box = await canvas.boundingBox();
  const pngBuffer = await canvas.screenshot({ type: 'png' });
  const sha256 = crypto.createHash('sha256').update(pngBuffer).digest('hex');
  return {
    width: box ? Math.round(box.width) : 0,
    height: box ? Math.round(box.height) : 0,
    rectW: box?.width ?? 0,
    rectH: box?.height ?? 0,
    dataLen: pngBuffer.length,
    sha256,
    fullHash: sha256,
  };
}

export async function captureFallback2DActiveSector(page) {
  return page.evaluate(() => {
    const plate = document.querySelector('[data-testid="sacred-sanctuary-fallback-2d"]');
    if (!plate) return null;
    const svg = plate.querySelector('svg');
    if (!svg) return null;
    const groups = Array.from(svg.querySelectorAll('g'));
    for (const g of groups) {
      const selCircle = g.querySelector('circle[r="24"]');
      const textEl = g.querySelector('text');
      if (selCircle && textEl) {
        return {
          label: (textEl.textContent || '').trim(),
          cx: selCircle.getAttribute('cx'),
          cy: selCircle.getAttribute('cy'),
        };
      }
    }
    const boldText = Array.from(svg.querySelectorAll('text')).find(
      (t) => t.getAttribute('font-weight') === '700',
    );
    return boldText ? { label: (boldText.textContent || '').trim(), cx: null, cy: null } : null;
  });
}
