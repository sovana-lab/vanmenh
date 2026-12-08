#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const WEB_DIR = path.resolve(__dirname, '..');
const REPO_ROOT = path.resolve(WEB_DIR, '../..');
const SERVE_SCRIPT = path.join(__dirname, 'serve-e2e.mjs');
const requireFromWeb = createRequire(path.join(WEB_DIR, 'package.json'));
const { chromium } = requireFromWeb('playwright');
const { default: AxeBuilder } = requireFromWeb('@axe-core/playwright');

const PORT = 4186;
const HOST = '127.0.0.1';
const BASE_URL = `http://${HOST}:${PORT}`;
const DEMO_HASH =
  '#name=Nguy%E1%BB%85n+Thanh+Th%E1%BA%BF&g=male&y=2006&m=8&d=31&h=1&min=45&calin=solar&hmode=EXACT_TIME&twin=SANG&loc=Th%C3%A1i+B%C3%ACnh&dest=H%C3%A0+N%E1%BB%99i&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=1&step=3&realm=tu-vi';

async function waitForHealth(timeoutMs = 20_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${BASE_URL}/api/health`);
      if (r.status === 200) {
        const j = await r.json();
        if (j?.ok) return;
      }
    } catch {
      // starting
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for ${BASE_URL}/api/health`);
}

async function launchBrowser() {
  for (const opts of [{ channel: 'chrome' }, { channel: 'msedge' }, {}]) {
    try {
      return await chromium.launch({ headless: true, ...opts });
    } catch {
      // try next
    }
  }
  throw new Error('Could not launch Chromium/Chrome/Edge');
}

async function checkNoOverflowAndNoControlOverlap(page, label) {
  const result = await page.evaluate(() => {
    const scrollW = document.documentElement.scrollWidth;
    const innerW = window.innerWidth;
    const overlaps = [];
    const clippedControls = [];

    const hasHorizontalScrollAncestor = (el) => {
      let p = el.parentElement;
      while (p && p !== document.documentElement) {
        const pcs = window.getComputedStyle(p);
        if (
          (pcs.overflowX === 'auto' || pcs.overflowX === 'scroll') &&
          p.scrollWidth > p.clientWidth + 2
        ) {
          return true;
        }
        p = p.parentElement;
      }
      return false;
    };

    const items = Array.from(document.querySelectorAll('a, button, select, input, [role="tab"]')).filter((el) => {
      const cs = window.getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return (
        cs.display !== 'none' &&
        cs.visibility !== 'hidden' &&
        Number(cs.opacity) > 0 &&
        r.width > 6 &&
        r.height > 6
      );
    });
    for (const el of items) {
      if (hasHorizontalScrollAncestor(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.right > innerW + 2 || r.left < -2) {
        clippedControls.push({
          label: (el.getAttribute('aria-label') || el.textContent || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 40),
          left: Math.round(r.left),
          right: Math.round(r.right),
          innerW,
        });
      }
    }
    for (let i = 0; i < items.length; i += 1) {
      for (let j = i + 1; j < items.length; j += 1) {
        const A = items[i];
        const B = items[j];
        if (A.contains(B) || B.contains(A)) continue;
        // Do not flag scrolling body controls passing behind fixed overlays (header/mobile nav/left rail/floating feedback/dialog)
        const layerA = A.closest('[data-testid="studio-mobile-nav"], [data-testid="floating-feedback-btn"], header, [role="dialog"], aside[data-testid="studio-left-rail"]');
        const layerB = B.closest('[data-testid="studio-mobile-nav"], [data-testid="floating-feedback-btn"], header, [role="dialog"], aside[data-testid="studio-left-rail"]');
        if (layerA !== layerB) continue;
        const a = A.getBoundingClientRect();
        const b = B.getBoundingClientRect();
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 3 && oy > 3) {
          overlaps.push({
            a: (A.textContent || A.getAttribute('aria-label') || A.tagName).replace(/\s+/g, ' ').trim().slice(0, 32),
            b: (B.textContent || B.getAttribute('aria-label') || B.tagName).replace(/\s+/g, ' ').trim().slice(0, 32),
            ox: Math.round(ox),
            oy: Math.round(oy),
          });
        }
      }
    }
    return { scrollW, innerW, overlaps, clippedControls };
  });

  assert.ok(
    result.scrollW <= result.innerW + 1,
    `[${label}] Horizontal overflow: scrollWidth=${result.scrollW} > innerWidth=${result.innerW}`,
  );
  assert.equal(
    result.clippedControls.length,
    0,
    `[${label}] Clipped off-screen interactive controls: ${JSON.stringify(result.clippedControls)}`,
  );
  assert.equal(
    result.overlaps.length,
    0,
    `[${label}] Overlapping interactive controls: ${JSON.stringify(result.overlaps)}`,
  );
}

async function setReadingSizeXl(page) {
  await page.evaluate(() => {
    window.localStorage.setItem(
      'vanmenh.readingPrefs.v1',
      JSON.stringify({ font: 'modern', size: 'xl', spacing: 'normal' }),
    );
    document.documentElement.dataset.readingSize = 'xl';
    document.documentElement.style.setProperty('--vm-reading-scale', '1.24');
  });
  await page.waitForTimeout(150);
}

async function checkAxeZeroCriticalSerious(page, label) {
  const results = await new AxeBuilder({ page }).analyze();
  const severe = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  assert.equal(
    severe.length,
    0,
    `[${label}] Axe critical/serious violations: ${JSON.stringify(
      severe.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.map((n) => ({ html: n.html.slice(0, 140), summary: n.failureSummary })),
      })),
    )}`,
  );
}

async function main() {
  // 0) Static infrastructure assertions
  const apiDir = path.join(REPO_ROOT, 'api');
  const fnFiles = [];
  const walk = (d) => {
    for (const ent of fs.readdirSync(d, { withFileTypes: true })) {
      if (ent.isDirectory()) {
        if (ent.name.startsWith('_')) continue;
        walk(path.join(d, ent.name));
      } else if (ent.isFile() && ent.name.endsWith('.ts')) {
        fnFiles.push(path.relative(apiDir, path.join(d, ent.name)).replace(/\\/g, '/'));
      }
    }
  };
  walk(apiDir);
  assert.ok(fnFiles.length <= 12, `Vercel Hobby limit exceeded: ${fnFiles.length} functions (${fnFiles.join(', ')})`);

  const distAssets = fs.readdirSync(path.join(WEB_DIR, 'dist', 'assets'));
  const westJs = distAssets.find((f) => f.startsWith('WestApp-') && f.endsWith('.js'));
  const westCss = distAssets.find((f) => f.startsWith('WestApp-') && f.endsWith('.css'));
  const indexJs = distAssets.find((f) => f.startsWith('index-') && f.endsWith('.js'));
  assert.ok(westJs && westCss, `Expected lazy WestApp JS & CSS chunks, found: ${westJs}, ${westCss}`);
  const indexContent = fs.readFileSync(path.join(WEB_DIR, 'dist', 'assets', indexJs), 'utf8');
  assert.ok(!indexContent.includes('STUB_PREVIEW'), 'East entry bundle must not contain WestApp code');
  assert.ok(!indexContent.includes('SVNEPH02'), 'East entry bundle must not contain West WASM ephemeris markers');
  assert.ok(!indexContent.includes('sovana_wasm'), 'East entry bundle must not contain WASM glue');
  assert.ok(!indexContent.includes('SOVANA · WEST'), 'East entry bundle must not contain WestApp UI strings');

  // Start local production preview server on 127.0.0.1:4186
  const srv = spawn(
    process.execPath,
    [SERVE_SCRIPT, '--host', HOST, '--port', String(PORT), '--rate-limit-max', '200', '--rate-limit-window-ms', '5000'],
    { cwd: REPO_ROOT, stdio: 'pipe' },
  );
  let srvExited = null;
  srv.on('exit', (code) => {
    srvExited = code;
  });

  let browser;
  try {
    await new Promise((r) => setTimeout(r, 400));
    if (srvExited !== null) {
      throw new Error(`serve-e2e.mjs exited early with code ${srvExited} (is port ${PORT} already in use?)`);
    }
    await waitForHealth();

    // 1) Direct HTTP route & API contract checks
    for (const p of ['/', '/vi/east', '/en/west', '/app', '/agents']) {
      const r = await fetch(`${BASE_URL}${p}`);
      assert.equal(r.status, 200, `Expected 200 on GET ${p}, got ${r.status}`);
      assert.ok((r.headers.get('content-type') || '').includes('text/html'), `Expected HTML on GET ${p}`);
      assert.equal(r.headers.get('x-frame-options'), 'DENY');
    }
    const swRes = await fetch(`${BASE_URL}/sw.js`);
    assert.equal(swRes.status, 200);
    assert.ok((await swRes.text()).includes('vanmenh-shell-v0.6.4'));

    const westGet = await fetch(`${BASE_URL}/api/west/natal`);
    assert.equal(westGet.status, 405);
    const west404 = await fetch(`${BASE_URL}/api/west/not-real`, { method: 'POST', body: '{}' });
    assert.equal(west404.status, 404);
    const west400 = await fetch(`${BASE_URL}/api/west/natal`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ date: 'bad', time: '12:00', latitudeDeg: 0, longitudeDeg: 0 }),
    });
    assert.equal(west400.status, 400);

    // 2) Live Browser Audit (Desktop 1440x900, Laptop 1280x800, Mobile 390x844)
    browser = await launchBrowser();
    const consoleErrors = [];
    const pageErrors = [];
    const failedRequests = [];
    const westChunksLoadedOnEast = [];

    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      const u = res.url();
      if (res.status() >= 400 && !u.includes('/api/west/not-real')) {
        failedRequests.push(`${res.status()} ${u}`);
      }
      if (u.includes('WestApp-') && !page.url().includes('/en/west')) {
        westChunksLoadedOnEast.push(u);
      }
    });

    // 2A) East Landing `/` + XL 19px audit + zero West chunks
    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await page.getByTestId('world-switcher').waitFor({ state: 'visible' });
    await page.getByTestId('humanistic-motto').waitFor({ state: 'visible' });
    assert.equal(westChunksLoadedOnEast.length, 0, `West chunk loaded on East landing: ${westChunksLoadedOnEast}`);
    await checkNoOverflowAndNoControlOverlap(page, 'desktop-1440:landing-md');
    await checkAxeZeroCriticalSerious(page, 'desktop-1440:landing-md');
    await setReadingSizeXl(page);
    await checkNoOverflowAndNoControlOverlap(page, 'desktop-1440:landing-xl');

    // 2A-2) Landing -> Gieo Quẻ Ngay -> /vi/east Bát Tự & Lục Hào -> Back to /
    await page.getByRole('button', { name: /Gieo Quẻ Ngay/i }).click();
    await page.waitForFunction(() => window.location.pathname === '/vi/east');
    await page.getByTestId('studio-left-rail').waitFor({ state: 'visible' });
    await page.goBack();
    await page.waitForFunction(() => window.location.pathname === '/');
    assert.equal(await page.locator('nav[aria-label="Điều hướng luận giải lá số"]').count(), 0);

    // 2B) Screen-Recording Bug Regression: /app#... -> redirects to /vi/east#... -> home -> Quay lại lá số -> StudioShell (ZERO legacy tabs!)
    await page.goto(`${BASE_URL}/app${DEMO_HASH}`, { waitUntil: 'networkidle' });
    await page.getByTestId('astrolabe-grid').waitFor({ state: 'visible', timeout: 10_000 });
    assert.ok(new URL(page.url()).pathname === '/vi/east', `Expected /app redirect to /vi/east, got ${page.url()}`);
    assert.equal(await page.locator('nav[aria-label="Điều hướng luận giải lá số"]').count(), 0);
    await checkNoOverflowAndNoControlOverlap(page, 'desktop-1440:east-studio-xl');
    await checkAxeZeroCriticalSerious(page, 'desktop-1440:east-studio-xl');

    // Click brand link -> `/` -> shows "Chỉnh sửa ngày giờ sinh" + "Quay lại lá số"
    await page.locator('aside[data-testid="studio-left-rail"] a[href="/"]').click();
    await page.waitForFunction(() => window.location.pathname === '/');
    const returnBtn = page.getByRole('button', { name: /Quay lại lá số/i });
    await returnBtn.waitFor({ state: 'visible' });
    assert.equal(await page.locator('nav[aria-label="Điều hướng luận giải lá số"]').count(), 0);

    // Click "Quay lại lá số" -> MUST return to /vi/east StudioShell, NEVER legacy layout!
    await returnBtn.click();
    await page.waitForFunction(() => window.location.pathname === '/vi/east');
    await page.getByTestId('astrolabe-grid').waitFor({ state: 'visible', timeout: 10_000 });
    assert.equal(await page.locator('nav[aria-label="Điều hướng luận giải lá số"]').count(), 0);

    // Browser Back -> `/` -> Browser Forward -> `/vi/east` StudioShell
    await page.goBack();
    await page.waitForFunction(() => window.location.pathname === '/');
    assert.equal(await page.locator('nav[aria-label="Điều hướng luận giải lá số"]').count(), 0);
    await page.goForward();
    await page.waitForFunction(() => window.location.pathname === '/vi/east');
    await page.getByTestId('astrolabe-grid').waitFor({ state: 'visible', timeout: 10_000 });
    assert.equal(await page.locator('nav[aria-label="Điều hướng luận giải lá số"]').count(), 0);

    // Check East Studio at 1280x800 & 1024x768 viewports with XL 19px (including Inspector tabs)
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(200);
    await checkNoOverflowAndNoControlOverlap(page, 'laptop-1280:east-studio-xl');

    await page.setViewportSize({ width: 1024, height: 768 });
    await page.waitForTimeout(200);
    await checkNoOverflowAndNoControlOverlap(page, 'tablet-1024:east-studio-xl');

    // Check secondary East Studio views at 1280x800 XL
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const viewLabel of ['Bát Tự & Lục Hào', 'Hợp Bàn 2 Lá Số', 'Trạch Nhật', 'Khảo Giờ Sinh']) {
      await page.getByRole('button', { name: viewLabel }).click();
      await page.waitForTimeout(350);
      await checkNoOverflowAndNoControlOverlap(page, `laptop-1280:east-${viewLabel}-xl`);
    }

    // Confirm STILL zero West chunks loaded across all East views
    assert.equal(westChunksLoadedOnEast.length, 0, `West chunk leaked into East: ${westChunksLoadedOnEast}`);

    // 2C) Switch to West · EN -> /en/west full interactive audit
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByTestId('studio-rail-west-link').click();
    await page.waitForFunction(() => window.location.pathname === '/en/west');
    await page.getByTestId('west-app-root').waitFor({ state: 'visible', timeout: 10_000 });
    await page.getByTestId('west-natal-wheel-svg').waitFor({ state: 'visible', timeout: 10_000 });

    const jplBadge = await page.getByTestId('west-jpl-ephemeris-badge').textContent();
    assert.ok(jplBadge?.includes('JPL DE440s'), `Missing JPL DE440s ephemeris badge: ${jplBadge}`);
    assert.equal(await page.getByTestId('west-preview-ephemeris-badge').count(), 0, 'STUB_PREVIEW badge must not render');

    const wheelBox = await page.getByTestId('west-natal-wheel-svg').boundingBox();
    assert.ok(wheelBox && wheelBox.width >= 300 && wheelBox.height >= 300, `Unexpected wheel size: ${JSON.stringify(wheelBox)}`);

    // Dynamic update on input change (Zodiac -> Sidereal)
    const shaBefore = await page.getByTestId('west-telemetry-sha256').textContent();
    await page.getByTestId('west-input-zodiac').selectOption('sidereal');
    await page.waitForFunction(
      (prev) => document.querySelector('[data-testid="west-telemetry-sha256"]')?.textContent !== prev,
      shaBefore,
    );

    // Verify 2000-05-05 7-body Taurus stellium produces ZERO colliding SVG planet nodes
    await page.getByTestId('west-input-date').fill('2000-05-05');
    await page.waitForTimeout(400);
    const wheelCollisions = await page.evaluate(() => {
      const nodes = Array.from(document.querySelectorAll('[data-testid="west-natal-wheel-svg"] g[role="button"] circle'));
      const hits = [];
      for (let i = 0; i < nodes.length; i += 1) {
        for (let j = i + 1; j < nodes.length; j += 1) {
          const a = nodes[i].getBoundingClientRect();
          const b = nodes[j].getBoundingClientRect();
          const dist = Math.hypot(
            (a.left + a.right) / 2 - (b.left + b.right) / 2,
            (a.top + a.bottom) / 2 - (b.top + b.bottom) / 2,
          );
          const minDist = (a.width + b.width) / 2;
          if (dist < minDist - 1) hits.push({ i, j, dist: Math.round(dist), minDist: Math.round(minDist) });
        }
      }
      return hits;
    });
    assert.equal(wheelCollisions.length, 0, `Colliding planet markers on 2000-05-05 stellium: ${JSON.stringify(wheelCollisions)}`);

    // Polar fallback at Tromsø (69.65°N)
    await page.getByTestId('west-preset-tromso').click();
    await page.getByTestId('west-polar-fallback-banner').waitFor({ state: 'visible', timeout: 10_000 });
    const polarText = await page.getByTestId('west-polar-fallback-banner').textContent();
    assert.ok(polarText?.includes('whole_sign'), `Polar banner missing whole_sign: ${polarText}`);

    // All 5 Natal tables
    for (const [tabId, panelId] of [
      ['west-tab-planets', 'west-planets-table'],
      ['west-tab-houses', 'west-houses-table'],
      ['west-tab-aspects', 'west-aspects-table'],
      ['west-tab-dignities', 'west-dignities-table'],
      ['west-tab-hellenistic', 'west-hellenistic-panel'],
    ]) {
      await page.getByTestId(tabId).click();
      await page.getByTestId(panelId).waitFor({ state: 'visible' });
    }

    // Transits & Synastry live API modes
    await page.getByTestId('west-mode-transits').click();
    await page.getByTestId('west-transits-panel').waitFor({ state: 'visible', timeout: 10_000 });
    await page.getByTestId('west-mode-synastry').click();
    await page.getByTestId('west-synastry-panel').waitFor({ state: 'visible', timeout: 10_000 });
    await page.getByTestId('west-mode-natal').click();
    await page.getByTestId('west-natal-wheel-svg').waitFor({ state: 'visible' });
    await checkNoOverflowAndNoControlOverlap(page, 'desktop-1440:west-xl');
    await checkAxeZeroCriticalSerious(page, 'desktop-1440:west-observatory-dark');
    await page.getByTestId('west-theme-toggle').click();
    await page.waitForTimeout(150);
    await checkAxeZeroCriticalSerious(page, 'desktop-1440:west-almanac-light');

    // 2D) Mobile 375x812 XL audit across West App, Landing, and East Studio
    await page.setViewportSize({ width: 375, height: 812 });
    await page.waitForTimeout(200);
    await checkNoOverflowAndNoControlOverlap(page, 'mobile-375:west-xl');

    await page.getByTestId('world-switch-east').click();
    await page.waitForFunction(() => window.location.pathname === '/');
    await page.waitForTimeout(250);
    await checkNoOverflowAndNoControlOverlap(page, 'mobile-375:landing-xl');

    await page.goto(`${BASE_URL}/vi/east${DEMO_HASH}`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    await checkNoOverflowAndNoControlOverlap(page, 'mobile-375:east-studio-xl');

    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`);
    assert.equal(pageErrors.length, 0, `Uncaught page errors: ${pageErrors.join('; ')}`);
    assert.equal(failedRequests.length, 0, `Failed HTTP requests: ${failedRequests.join('; ')}`);

    console.log(
      JSON.stringify(
        {
          status: 'PASS',
          baseUrl: BASE_URL,
          vercelFunctionCount: fnFiles.length,
          lazyWestChunks: { js: westJs, css: westCss },
          eastEntryChunk: indexJs,
          consoleErrors: 0,
          pageErrors: 0,
          failedRequests: 0,
          checks: [
            'vercel-hobby-limit<=12',
            'east-bundle-0kb-west',
            'http-routes-and-headers',
            'sw-v0.6.4',
            'screen-recording-return-bug-fixed',
            'back-forward-popstate-zero-legacy',
            'desktop-1440-xl-zero-overlap',
            'laptop-1280-xl-zero-overlap',
            'mobile-375-xl-zero-overlap',
            'axe-zero-critical-serious-east-and-west',
            'west-natal-transits-synastry-polar-fallback',
          ],
        },
        null,
        2,
      ),
    );
  } finally {
    if (browser) await browser.close();
    if (!srv.killed) srv.kill('SIGTERM');
  }
}

main().catch((err) => {
  console.error('[PRODUCTION AUDIT FAILED]', err);
  process.exit(1);
});
