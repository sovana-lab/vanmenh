#!/usr/bin/env node
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const DEFAULT_URL = 'https://vanmenh-jade.vercel.app';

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

const REQUIRED_LOCAL_FONTS = ['Newsreader', 'Be Vietnam Pro', 'JetBrains Mono'];
const MIN_TARGET_PX = 43.5;

function printUsage() {
  console.log(`Usage: node ops/continuous-ux/audit-live.mjs [options]

Options:
  --url <url>     Target URL to audit (default: ${DEFAULT_URL})
  --json          Output structured JSON report to stdout
  --help, -h      Show this help text`);
}

function parseArgs(argv) {
  const opts = {
    url: DEFAULT_URL,
    json: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--json') {
      opts.json = true;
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
  await page.waitForTimeout(300);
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

async function checkVietQrContainer(container) {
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
  }));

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
  };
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
  };

  try {
    const page = await context.newPage();

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        telemetry.consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      telemetry.pageErrors.push(err.message);
    });
    page.on('request', (req) => {
      const url = req.url();
      if (url.includes('fonts.googleapis.com') || url.includes('fonts.gstatic.com')) {
        telemetry.externalFontAttempts.push(url);
      }
    });
    page.on('requestfailed', (req) => {
      const url = req.url();
      const errText = req.failure()?.errorText ?? 'failed';
      if (errText === 'net::ERR_ABORTED') return;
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
      return {
        width,
        height,
        httpStatus,
        loadedFonts: [],
        telemetry,
        step1: null,
        donateModal: null,
        step3: null,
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

    // --- Sảnh Thiên Thời 3D Threshold + Step 1 Tray Checks ---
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
      const thresholdLayout = await inspectLayoutAndTargets(page);
      if (thresholdLayout.overflowPx > 0) {
        failures.push(`[${name}] Threshold horizontal overflow: ${thresholdLayout.overflowPx}px`);
      }
      if (thresholdLayout.undersizedControls.length > 0) {
        failures.push(
          `[${name}] Threshold undersized controls (< 44x44px): ${JSON.stringify(thresholdLayout.undersizedControls)}`,
        );
      }
      const thresholdCopy = await inspectDefaultCopy(page);
      if (thresholdCopy.jargonHits.length > 0) {
        failures.push(`[${name}] Threshold forbidden jargon/enum hits: ${thresholdCopy.jargonHits.join(', ')}`);
      }
      const thresholdAxe = await runAxeAudit(page);
      if (thresholdAxe.length > 0) {
        failures.push(`[${name}] Threshold Axe AA critical/serious violations: ${JSON.stringify(thresholdAxe)}`);
      }
      await thresholdBtn.click();
      await page.locator('#step1-form-heading').first().waitFor({ state: 'visible', timeout: 5000 });
      await waitForSettledUI(page);
    }

    const headingBox = await page.locator('#step1-form-heading').first().boundingBox();
    const step1FormHeadingY = headingBox ? Math.round(headingBox.y * 10) / 10 : null;
    if (step1FormHeadingY === null || step1FormHeadingY >= 812) {
      failures.push(
        `[${name}] #step1-form-heading Y (${step1FormHeadingY}) must be above fold (< 812px)`,
      );
    }

    const primaryCta = page
      .locator('section[aria-labelledby="step1-form-heading"] button.vm-btn-primary')
      .filter({ hasText: 'Xem lá số & luận giải ngay' })
      .first();
    const ctaVisible = (await primaryCta.count()) > 0 && (await primaryCta.isVisible());
    const ctaBox = ctaVisible ? await primaryCta.boundingBox() : null;
    const primaryCtaBottomY = ctaBox ? Math.round((ctaBox.y + ctaBox.height) * 10) / 10 : null;
    if (!ctaVisible || primaryCtaBottomY === null) {
      failures.push(`[${name}] Step 1 EXACT_TIME primary CTA ("Xem lá số & luận giải ngay") missing/hidden`);
    } else if (name === 'desktop' && primaryCtaBottomY >= 900) {
      failures.push(
        `[${name}] Step 1 primary CTA bottom (${primaryCtaBottomY}px) must be < 900px on desktop`,
      );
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

    const step1Layout = await inspectLayoutAndTargets(page);
    if (step1Layout.overflowPx > 0) {
      failures.push(`[${name}] Step 1 horizontal overflow: ${step1Layout.overflowPx}px`);
    }
    if (step1Layout.undersizedControls.length > 0) {
      failures.push(
        `[${name}] Step 1 undersized controls (< 44x44px): ${JSON.stringify(step1Layout.undersizedControls)}`,
      );
    }

    const step1Copy = await inspectDefaultCopy(page);
    if (step1Copy.jargonHits.length > 0) {
      failures.push(`[${name}] Step 1 forbidden jargon/enum hits: ${step1Copy.jargonHits.join(', ')}`);
    }
    if (step1Copy.emojiHits.length > 0) {
      failures.push(`[${name}] Step 1 forbidden emoji hits: ${step1Copy.emojiHits.join(', ')}`);
    }
    if (step1Copy.paywallHits.length > 0) {
      failures.push(`[${name}] Step 1 forbidden paywall hits: ${step1Copy.paywallHits.join(', ')}`);
    }

    const step1Axe = await runAxeAudit(page);
    if (step1Axe.length > 0) {
      failures.push(`[${name}] Step 1 Axe AA critical/serious violations: ${JSON.stringify(step1Axe)}`);
    }

    // --- Footer Donate Modal Checks ---
    await footerDonateBtn.click();
    const donateDialog = page.locator('[role="dialog"][aria-labelledby="donate-section-heading"]').first();
    await donateDialog.waitFor({ state: 'visible', timeout: 5000 });
    await waitForSettledUI(page);

    const modalVietQr = await checkVietQrContainer(donateDialog);
    if (
      !modalVietQr.present ||
      !modalVietQr.complete ||
      modalVietQr.naturalWidth <= 0 ||
      !modalVietQr.hasBank ||
      !modalVietQr.hasAccountName ||
      !modalVietQr.hasAccountNumber ||
      !modalVietQr.copyButtonOk
    ) {
      failures.push(`[${name}] Footer Donate modal VietQR check failed: ${JSON.stringify(modalVietQr)}`);
    }

    const modalCopy = await inspectDefaultCopy(page);
    if (modalCopy.jargonHits.length > 0) {
      failures.push(`[${name}] Donate modal forbidden jargon/enum hits: ${modalCopy.jargonHits.join(', ')}`);
    }
    if (modalCopy.emojiHits.length > 0) {
      failures.push(`[${name}] Donate modal forbidden emoji hits: ${modalCopy.emojiHits.join(', ')}`);
    }
    if (modalCopy.paywallHits.length > 0) {
      failures.push(`[${name}] Donate modal forbidden paywall hits: ${modalCopy.paywallHits.join(', ')}`);
    }

    const modalAxe = await runAxeAudit(page);
    if (modalAxe.length > 0) {
      failures.push(`[${name}] Donate modal Axe AA violations: ${JSON.stringify(modalAxe)}`);
    }

    const closeModalBtn = donateDialog
      .locator('button[aria-label="Đóng cửa sổ ủng hộ"], button:has-text("Đóng")')
      .first();
    await closeModalBtn.click();
    await donateDialog.waitFor({ state: 'detached', timeout: 5000 });
    await waitForSettledUI(page);

    // --- Step 3 Checks ---
    const initialFullName = await page.locator('#vm-fullname').inputValue();
    if (initialFullName !== '') {
      failures.push(`[${name}] Step 1 #vm-fullname must start empty/clean, found '${initialFullName}'`);
    }
    await page.locator('#vm-day').fill('15');
    await page.locator('#vm-month').fill('8');
    await page.locator('#vm-year').fill('1995');
    await primaryCta.click();
    await page.locator('#step3-synthesis-heading').first().waitFor({ state: 'visible', timeout: 10_000 });
    await page.locator('section.vm-exec-summary').first().waitFor({ state: 'visible', timeout: 10_000 });
    await waitForSettledUI(page);

    const svgNodes = page.locator('svg[viewBox="0 0 640 640"] [role="button"]');
    const svgPalaceButtonCount = await svgNodes.count();
    const undersizedSvgButtons = [];
    if (svgPalaceButtonCount !== 12) {
      failures.push(
        `[${name}] Step 3 expected 12 SVG [role="button"] wedges, found ${svgPalaceButtonCount}`,
      );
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
      failures.push(
        `[${name}] Step 3 undersized SVG wedges: ${JSON.stringify(undersizedSvgButtons)}`,
      );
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
        failures.push(
          `[${name}] Step 3 wedge click on '${wedgeLabel}' did not update summary readout`,
        );
      }
    }

    const inlineDonateCard = page
      .locator('section.vm-donate-card[aria-labelledby="donate-section-heading"]')
      .first();
    const inlineDonatePresent = (await inlineDonateCard.count()) > 0;
    const inlineVietQr = inlineDonatePresent
      ? await checkVietQrContainer(inlineDonateCard)
      : {
          present: false,
          complete: false,
          naturalWidth: 0,
          naturalHeight: 0,
          hasBank: false,
          hasAccountName: false,
          hasAccountNumber: false,
          copyButtonOk: false,
          copyButtonSize: null,
        };
    if (
      !inlineVietQr.present ||
      !inlineVietQr.complete ||
      inlineVietQr.naturalWidth <= 0 ||
      !inlineVietQr.hasBank ||
      !inlineVietQr.hasAccountName ||
      !inlineVietQr.hasAccountNumber ||
      !inlineVietQr.copyButtonOk
    ) {
      failures.push(`[${name}] Step 3 inline VietQR check failed: ${JSON.stringify(inlineVietQr)}`);
    }

    const step3Layout = await inspectLayoutAndTargets(page);
    if (step3Layout.overflowPx > 0) {
      failures.push(`[${name}] Step 3 horizontal overflow: ${step3Layout.overflowPx}px`);
    }
    if (step3Layout.undersizedControls.length > 0) {
      failures.push(
        `[${name}] Step 3 undersized controls (< 44x44px): ${JSON.stringify(step3Layout.undersizedControls)}`,
      );
    }

    const step3Copy = await inspectDefaultCopy(page);
    if (step3Copy.jargonHits.length > 0) {
      failures.push(`[${name}] Step 3 forbidden jargon/enum hits: ${step3Copy.jargonHits.join(', ')}`);
    }
    if (step3Copy.emojiHits.length > 0) {
      failures.push(`[${name}] Step 3 forbidden emoji hits: ${step3Copy.emojiHits.join(', ')}`);
    }
    if (step3Copy.paywallHits.length > 0) {
      failures.push(`[${name}] Step 3 forbidden paywall hits: ${step3Copy.paywallHits.join(', ')}`);
    }

    const step3Axe = await runAxeAudit(page);
    if (step3Axe.length > 0) {
      failures.push(`[${name}] Step 3 Axe AA critical/serious violations: ${JSON.stringify(step3Axe)}`);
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
        overflowPx: step1Layout.overflowPx,
        undersizedControls: step1Layout.undersizedControls,
        jargonHits: step1Copy.jargonHits,
        emojiHits: step1Copy.emojiHits,
        paywallHits: step1Copy.paywallHits,
        axeCriticalSerious: step1Axe,
      },
      donateModal: {
        vietQr: modalVietQr,
        axeCriticalSerious: modalAxe,
      },
      step3: {
        svgPalaceButtonCount,
        undersizedSvgButtons,
        wedgeClickResponded,
        vietQr: inlineVietQr,
        overflowPx: step3Layout.overflowPx,
        undersizedControls: step3Layout.undersizedControls,
        jargonHits: step3Copy.jargonHits,
        emojiHits: step3Copy.emojiHits,
        paywallHits: step3Copy.paywallHits,
        axeCriticalSerious: step3Axe,
      },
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

  const targetOrigin = new URL(opts.url).origin;
  const failures = [];
  let vietQrAssetCheck = {
    url: `${targetOrigin}/donate/mb-vietqr.jpg`,
    status: null,
    contentType: null,
    ok: false,
  };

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

  let browser;
  const viewports = {};

  try {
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
        viewports[vp.name] = await auditViewport(browser, opts.url, targetOrigin, vp, failures);
      } catch (err) {
        failures.push(`[${vp.name}] Runtime audit error: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  } catch (err) {
    failures.push(`Browser launch/execution error: ${err instanceof Error ? err.message : String(err)}`);
  } finally {
    if (browser) {
      await browser.close();
    }
  }

  const report = {
    url: opts.url,
    timestamp: new Date().toISOString(),
    passed: failures.length === 0,
    failures,
    vietQrAsset: vietQrAssetCheck,
    viewports,
  };

  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Vận Mệnh Live UX Audit — ${report.url} (${report.timestamp})`);
    console.log(`Status: ${report.passed ? 'PASS' : 'FAIL'}`);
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
        `- ${vpName} (${vp.width}x${vp.height}): HTTP=${vp.httpStatus}, header=${vp.step1.headerHeightPx}px, headingY=${vp.step1.step1FormHeadingY}px, ctaBottom=${vp.step1.primaryCtaBottomY}px, svgNodes=${vp.step3.svgPalaceButtonCount}, vietQr=${vp.step3.vietQr.naturalWidth}x${vp.step3.vietQr.naturalHeight}, overflow=${vp.step1.overflowPx}/${vp.step3.overflowPx}px`,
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

main();
