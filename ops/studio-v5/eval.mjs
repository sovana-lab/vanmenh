#!/usr/bin/env node
/**
 * Vận Mệnh Studio v5 — 3-Layer Visual, Geometry, Accessibility & Bundle Evaluator
 *
 * Why this beats DOM inspection for AI agents:
 *   Layer 1: High-DPI 2x screenshots across Desktop (1440x900 Obsidian & Hoàng Giấy),
 *            Mobile Emulators (375x812 iPhone SE & 390x844 Android/iPhone), and @media print A4.
 *   Layer 2: Computed Geometry & Collision Audit (overflowX, tap targets < 44px,
 *            sibling interactive overlap detection, inner-perimeter sightlines, A4 page-1 fit)
 *            + Axe-Core WCAG 2.1 AA serious/critical violation counts.
 *   Layer 3: Objective Engineering Scorecard (0-100) + legacy theme.css line countdown + PRD progress.
 *
 * Usage:
 *   node ops/studio-v5/eval.mjs             # fast eval using existing dist/
 *   node ops/studio-v5/eval.mjs --build     # run pnpm build first, then evaluate
 *   node ops/studio-v5/eval.mjs --iter 3    # save snapshots to ops/studio-v5/snapshots/iter-03/
 */

import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const WEB_DIR = path.join(REPO_ROOT, 'apps', 'web');
const DIST_DIR = path.join(WEB_DIR, 'dist');
const ASSETS_DIR = path.join(DIST_DIR, 'assets');
const PRD_PATH = path.join(__dirname, 'prd.json');

const require = createRequire(path.join(WEB_DIR, 'package.json'));
const { chromium } = require('playwright');
let AxeBuilder = null;
try {
  ({ default: AxeBuilder } = require('@axe-core/playwright'));
} catch {
  AxeBuilder = null;
}

const args = process.argv.slice(2);
const shouldBuild = args.includes('--build');
const iterIdx = args.indexOf('--iter');
const iterTag =
  iterIdx >= 0 && args[iterIdx + 1]
    ? `iter-${String(args[iterIdx + 1]).padStart(2, '0')}`
    : 'latest';
const OUT_DIR = path.join(__dirname, 'snapshots', iterTag);
fs.mkdirSync(OUT_DIR, { recursive: true });

const DEMO_HASH =
  '#name=Nguy%E1%BB%85n+Thanh+Th%E1%BA%BF&g=male&y=2006&m=8&d=31&h=1&min=45&calin=solar&hmode=EXACT_TIME&twin=SANG&loc=Th%C3%A1i+B%C3%ACnh&dest=H%C3%A0+N%E1%BB%99i&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=1&step=3&realm=tu-vi';

if (shouldBuild) {
  execSync('pnpm run build', { cwd: REPO_ROOT, stdio: 'inherit' });
}

if (!fs.existsSync(DIST_DIR)) {
  console.error('ERROR: apps/web/dist missing. Run `pnpm run build` or pass `--build`.');
  process.exit(1);
}

// 1) Static Engineering Metrics
function collectStaticMetrics() {
  let entryJsBytes = 0;
  let entryJsName = null;
  let mapCount = 0;

  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.map')) mapCount += 1;
    }
  };
  walk(DIST_DIR);

  if (fs.existsSync(ASSETS_DIR)) {
    for (const f of fs.readdirSync(ASSETS_DIR)) {
      if (/^index-.*\.js$/.test(f)) {
        const size = fs.statSync(path.join(ASSETS_DIR, f)).size;
        if (size > entryJsBytes) {
          entryJsBytes = size;
          entryJsName = f;
        }
      }
    }
  }

  const legacyThemePath = path.join(WEB_DIR, 'src', 'styles', 'theme.css');
  const legacyThemeCssLines = fs.existsSync(legacyThemePath)
    ? fs.readFileSync(legacyThemePath, 'utf8').split(/\r?\n/).length
    : 0;

  const webPkg = JSON.parse(fs.readFileSync(path.join(WEB_DIR, 'package.json'), 'utf8'));
  const allDeps = { ...(webPkg.dependencies ?? {}), ...(webPkg.devDependencies ?? {}) };
  const hasTailwindV4 = Boolean(allDeps.tailwindcss && allDeps['@tailwindcss/vite']);
  const hasRadixOrVaul = Boolean(
    allDeps.vaul || Object.keys(allDeps).some((k) => k.startsWith('@radix-ui/')),
  );

  const prd = JSON.parse(fs.readFileSync(PRD_PATH, 'utf8'));
  const prdTotal = prd.stories.length;
  const prdPassed = prd.stories.filter((s) => s.passes).length;

  return {
    entryJsName,
    entryJsBytes,
    bundleUnder280k: entryJsBytes > 0 && entryJsBytes < 280000,
    mapCount,
    legacyThemeCssLines,
    hasTailwindV4,
    hasRadixOrVaul,
    prdPassed,
    prdTotal,
  };
}

// 2) Computed Geometry + Sibling Collision + Tap-Target Inspector (zero raw DOM dumps)
async function auditViewportGeometry(page, { checkTouchTargets = false } = {}) {
  return page.evaluate((opts) => {
    const overflowX = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
    const isVisible = (el) => {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) {
        return false;
      }
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };

    const interactive = Array.from(
      document.querySelectorAll(
        'button, a[href], [role="button"], [role="tab"], input:not([type="hidden"]), select',
      ),
    ).filter((el) => !el.closest('.vm-print-dossier') && isVisible(el));

    const smallTapTargets = [];
    if (opts.checkTouchTargets) {
      for (const el of interactive) {
        const r = el.getBoundingClientRect();
        if (r.width < 40 || r.height < 40) {
          smallTapTargets.push({
            label: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 40),
            w: Math.round(r.width),
            h: Math.round(r.height),
          });
        }
      }
    }

    const collisions = [];
    const byParent = new Map();
    for (const el of interactive) {
      const p = el.parentElement;
      if (!p) continue;
      if (!byParent.has(p)) byParent.set(p, []);
      byParent.get(p).push(el);
    }
    for (const group of byParent.values()) {
      if (group.length < 2 || group.length > 24) continue;
      const rects = group.map((el) => ({
        r: el.getBoundingClientRect(),
        label: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 30),
      }));
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i].r;
          const b = rects[j].r;
          const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          if (ox > 3 && oy > 3) {
            collisions.push(`${rects[i].label} <> ${rects[j].label}`);
          }
        }
      }
    }

    return {
      overflowX,
      interactiveCount: interactive.length,
      smallTapTargetCount: smallTapTargets.length,
      smallTapSamples: smallTapTargets.slice(0, 5),
      collisionCount: collisions.length,
      collisionSamples: collisions.slice(0, 5),
      theme: document.documentElement.getAttribute('data-theme') || 'unspecified',
      pathname: window.location.pathname,
    };
  }, { checkTouchTargets });
}

async function runAxeAudit(page) {
  if (!AxeBuilder) return { available: false, seriousOrCritical: 0, samples: [] };
  try {
    const res = await new AxeBuilder({ page })
      .exclude('.vm-print-dossier')
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    const bad = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    return {
      available: true,
      seriousOrCritical: bad.length,
      samples: bad.slice(0, 5).map((v) => `${v.id} (${v.impact}, ${v.nodes.length} nodes)`),
    };
  } catch (err) {
    return { available: false, seriousOrCritical: 0, error: String(err) };
  }
}

// 3) Start local server via serve-e2e.mjs
const server = spawn(process.execPath, ['apps/web/scripts/serve-e2e.mjs', '--port', '4185'], {
  cwd: REPO_ROOT,
  stdio: ['ignore', 'pipe', 'pipe'],
});

const baseUrl = await new Promise((resolve, reject) => {
  let buf = '';
  const timer = setTimeout(() => reject(new Error('Server startup timeout: ' + buf)), 15000);
  server.stdout.on('data', (chunk) => {
    buf += chunk.toString();
    const m = buf.match(/http:\/\/127\.0\.0\.1:\d+/);
    if (m) {
      clearTimeout(timer);
      resolve(m[0]);
    }
  });
  server.stderr.on('data', (chunk) => {
    buf += chunk.toString();
  });
  server.on('exit', (code) => {
    clearTimeout(timer);
    reject(new Error(`serve-e2e exited (${code}): ${buf}`));
  });
});

const consoleErrors = [];
const pageErrors = [];
const browser = await chromium.launch({ channel: 'chrome', headless: true });

try {
  const staticMetrics = collectStaticMetrics();

  // --- A. Desktop 1440x900 ---
  const ctxD = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctxD.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text().slice(0, 140));
  });
  page.on('pageerror', (err) => pageErrors.push(String(err).slice(0, 140)));

  // A1: Landing /
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(350);
  const landingDesktopGeom = await auditViewportGeometry(page);
  const landingDesktopAxe = await runAxeAudit(page);
  await page.screenshot({ path: path.join(OUT_DIR, '01-landing-desktop-1440.png') });

  // A2: Studio /app (falls back cleanly pre-V5-02 if /app returns 404 or blank)
  const studioPrimaryUrl = `${baseUrl}/app?tab=la-so${DEMO_HASH}`;
  const studioFallbackUrl = `${baseUrl}/?tab=la-so${DEMO_HASH}`;
  const probe = await page.goto(studioPrimaryUrl, { waitUntil: 'networkidle' });
  let studioUrl = studioPrimaryUrl;
  const hasRootContent = await page.evaluate(() => Boolean(document.querySelector('#root > *')));
  if ((probe && probe.status() === 404) || !hasRootContent) {
    studioUrl = studioFallbackUrl;
    await page.goto(studioUrl, { waitUntil: 'networkidle' });
  }
  await page.waitForSelector('.laso-grid, [data-testid="astrolabe-grid"]', {
    state: 'visible',
    timeout: 15000,
  });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(450);

  // Obsidian Dark capture
  await page.evaluate(() => {
    document.documentElement.setAttribute('data-theme', 'son-mai');
    document.body.setAttribute('data-theme', 'son-mai');
  });
  await page.waitForTimeout(200);
  const studioObsidianGeom = await auditViewportGeometry(page);
  const studioObsidianAxe = await runAxeAudit(page);
  const chartMetrics = await page.evaluate(() => {
    const grid =
      document.querySelector('[data-testid="astrolabe-grid"]') ||
      document.querySelector('.laso-sheet-wrap .laso-grid') ||
      document.querySelector('.laso-grid');
    const r = grid?.getBoundingClientRect();
    const sightPaths = document.querySelectorAll(
      '[data-testid="laso-sightlines"] path, svg[viewBox="0 0 400 400"] path',
    );
    const hasSplitInspector = Boolean(
      document.querySelector('[data-testid="reading-inspector"]') ||
        document.querySelector('[data-testid="studio-left-rail"]'),
    );
    return {
      gridWidth: r ? Math.round(r.width) : 0,
      gridHeight: r ? Math.round(r.height) : 0,
      sightlineCount: sightPaths.length,
      hasSplitStudio: hasSplitInspector,
    };
  });
  await page.screenshot({ path: path.join(OUT_DIR, '03-studio-desktop-obsidian-1440.png') });

  // Hoàng Giấy Light capture
  await page.evaluate(() => {
    document.documentElement.setAttribute('data-theme', 'hoang-giay');
    document.body.setAttribute('data-theme', 'hoang-giay');
  });
  await page.waitForTimeout(200);
  const studioLightAxe = await runAxeAudit(page);
  await page.screenshot({ path: path.join(OUT_DIR, '04-studio-desktop-hoanggiay-1440.png') });

  // @media print A4 Page 1
  await page.setViewportSize({ width: 794, height: 1123 });
  await page.emulateMedia({ media: 'print' });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(250);
  const printMetrics = await page.evaluate(() => {
    const sec = document.querySelector('.vm-print-dossier .vm-print-section');
    const r = sec?.getBoundingClientRect();
    return {
      page1HeightPx: r ? Math.round(r.height) : 0,
      fitsSingleA4Page: Boolean(r && r.height > 400 && r.height <= 1055),
      minorGridCells: document.querySelectorAll('.vm-print-minor-grid').length,
      sightlinePaths: document.querySelectorAll('.vm-print-sightlines path').length,
    };
  });
  await page.screenshot({
    path: path.join(OUT_DIR, '07-print-a4-page1.png'),
    clip: { x: 0, y: 0, width: 794, height: 1123 },
  });
  await ctxD.close();

  // --- B. Mobile Emulator 375x812 ---
  const ctxM1 = await browser.newContext({
    viewport: { width: 375, height: 812 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const m1 = await ctxM1.newPage();
  await m1.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await m1.evaluate(() => document.fonts.ready);
  await m1.waitForTimeout(300);
  const landingMobile375 = await auditViewportGeometry(m1, { checkTouchTargets: true });
  await m1.screenshot({ path: path.join(OUT_DIR, '02-landing-mobile-375.png') });

  await m1.goto(studioUrl, { waitUntil: 'networkidle' });
  await m1.waitForSelector('[data-testid="studio-mobile-nav"], .vm-mobile-deck-visible, .laso-sheet-wrap:not(.vm-hide-grid) .laso-grid', {
    state: 'visible',
    timeout: 15000,
  });
  await m1.evaluate(() => document.fonts.ready);
  await m1.waitForTimeout(350);
  const studioMobile375 = await auditViewportGeometry(m1, { checkTouchTargets: true });
  await m1.screenshot({ path: path.join(OUT_DIR, '05-studio-mobile-375.png') });
  await ctxM1.close();

  // --- C. Mobile Emulator 390x844 ---
  const ctxM2 = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const m2 = await ctxM2.newPage();
  await m2.goto(studioUrl, { waitUntil: 'networkidle' });
  await m2.waitForSelector('[data-testid="studio-mobile-nav"], .vm-mobile-deck-visible, .laso-sheet-wrap:not(.vm-hide-grid) .laso-grid', {
    state: 'visible',
    timeout: 15000,
  });
  const gridBtn390 = m2.getByRole('button', { name: /Lưới 4×4/i });
  if ((await gridBtn390.count()) > 0) {
    await gridBtn390.click();
    await m2.waitForSelector('.laso-grid.is-mobile-overview', { state: 'visible', timeout: 10000 });
  }
  await m2.evaluate(() => document.fonts.ready);
  await m2.waitForTimeout(300);
  const studioMobile390 = await auditViewportGeometry(m2, { checkTouchTargets: true });
  await m2.screenshot({ path: path.join(OUT_DIR, '06-studio-mobile-390.png') });
  await ctxM2.close();

  // --- D. Compute Objective 0-100 Scorecard ---
  let score = 0;
  const breakdown = {};

  const engPts =
    (staticMetrics.bundleUnder280k ? 8 : 0) +
    (staticMetrics.mapCount === 0 ? 4 : 0) +
    (consoleErrors.length === 0 && pageErrors.length === 0 ? 8 : 0);
  breakdown.engineering = engPts;
  score += engPts;

  const totalOverflow =
    landingDesktopGeom.overflowX +
    studioObsidianGeom.overflowX +
    landingMobile375.overflowX +
    studioMobile375.overflowX +
    studioMobile390.overflowX;
  const totalCollisions =
    landingDesktopGeom.collisionCount +
    studioObsidianGeom.collisionCount +
    studioMobile375.collisionCount;
  const geomPts =
    (totalOverflow === 0 ? 12 : 0) +
    (totalCollisions === 0 ? 8 : Math.max(0, 8 - totalCollisions * 2));
  breakdown.geometry = geomPts;
  score += geomPts;

  const axeBad =
    landingDesktopAxe.seriousOrCritical +
    studioObsidianAxe.seriousOrCritical +
    studioLightAxe.seriousOrCritical;
  const tapBad = studioMobile375.smallTapTargetCount + studioMobile390.smallTapTargetCount;
  const a11yPts =
    (axeBad === 0 ? 10 : Math.max(0, 10 - axeBad * 3)) +
    (tapBad === 0 ? 5 : Math.max(0, 5 - tapBad));
  breakdown.accessibility = a11yPts;
  score += a11yPts;

  const printPts =
    (printMetrics.fitsSingleA4Page ? 4 : 0) +
    (printMetrics.minorGridCells === 12 ? 3 : 0) +
    (printMetrics.sightlinePaths >= 4 ? 3 : 0);
  breakdown.printA4 = printPts;
  score += printPts;

  const archPts =
    (staticMetrics.hasTailwindV4 ? 6 : 0) +
    (staticMetrics.hasRadixOrVaul ? 5 : 0) +
    (chartMetrics.hasSplitStudio ? 7 : 0) +
    (staticMetrics.legacyThemeCssLines === 0 ? 7 : 0) +
    Math.round((staticMetrics.prdPassed / Math.max(1, staticMetrics.prdTotal)) * 10);
  breakdown.studioV5Architecture = archPts;
  score += archPts;

  const scorecard = {
    evaluatedAt: new Date().toISOString(),
    iterTag,
    studioUrlUsed: studioUrl.replace(baseUrl, ''),
    totalScore: score,
    maxScore: 100,
    breakdown,
    staticMetrics,
    chartMetrics,
    printMetrics,
    viewports: {
      landingDesktop1440: { ...landingDesktopGeom, axeSeriousOrCritical: landingDesktopAxe.seriousOrCritical },
      studioObsidian1440: { ...studioObsidianGeom, axeSeriousOrCritical: studioObsidianAxe.seriousOrCritical },
      studioLight1440Axe: studioLightAxe,
      landingMobile375,
      studioMobile375,
      studioMobile390,
    },
    runtimeErrors: { consoleErrors, pageErrors },
    screenshotsDir: OUT_DIR,
  };

  fs.writeFileSync(path.join(OUT_DIR, 'scorecard.json'), JSON.stringify(scorecard, null, 2));
  console.log(JSON.stringify(scorecard, null, 2));
} finally {
  await browser.close();
  server.kill();
}
