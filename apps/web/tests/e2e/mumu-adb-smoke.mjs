import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { fillInput, getAvailablePort, killProcessTree, startServeE2E, waitForLoadedFonts } from './tiers/_helpers.mjs';

// Deliberately accepts only a locally connected emulator, never a deployed URL.
const [serial, ...extra] = process.argv.slice(2);
assert.ok(!extra.length && /^(?:127\.0\.0\.1:\d{1,5}|emulator-\d+)$/.test(serial ?? ''),
  'Usage: pnpm run test:e2e:mumu <local ADB emulator serial>');
const adb = (...args) => execFileSync('adb', ['-s', serial, ...args], {
  encoding: 'utf8', windowsHide: true, timeout: 20_000,
}).trim();
assert.equal(adb('get-state'), 'device');
const require = createRequire(import.meta.url);
const axePath = createRequire(require.resolve('@axe-core/playwright')).resolve('axe-core/axe.min.js');
const axeScript = readFileSync(axePath, 'utf8');
const output = resolve(fileURLToPath(new URL('../../../../.project-checks', import.meta.url)), 'mumu-android-' + Date.now());
mkdirSync(output, { recursive: true });
const sizeBefore = adb('shell', 'wm', 'size');
const densityBefore = adb('shell', 'wm', 'density');
const rotationBefore = adb('shell', 'wm', 'user-rotation');
const fixedRotationBefore = adb('shell', 'wm', 'fixed-to-user-rotation');
const angleBefore = adb('shell', 'settings', 'get', 'system', 'user_rotation');
assert.match(rotationBefore, /^(?:free|lock [0-3])$/);
assert.match(fixedRotationBefore, /^(?:default|enabled|disabled)$/);
assert.match(angleBefore, /^[0-3]$/);
const report = {
  android: adb('shell', 'getprop', 'ro.build.version.release'),
  model: adb('shell', 'getprop', 'ro.product.model'),
  display: sizeBefore + '; ' + densityBefore,
  screens: [], failures: [], pageErrors: [], browserErrors: [], failedRequests: [], externalRequests: [],
};
const testId = (name) => '[data-testid="' + name + '"]';

async function screenGate(page, key) {
  const layout = await page.evaluate(() => {
    const undersized = [];
    for (const el of document.querySelectorAll('button,input,select,textarea,summary,[role="tab"],[role="button"],a[href]')) {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height || el.checkVisibility?.() === false ||
          getComputedStyle(el).visibility === 'hidden') continue;
      const label = el.matches('input[type="checkbox"]') ? el.closest('label')?.getBoundingClientRect() : null;
      if (label?.width >= 43.5 && label.height >= 43.5) continue;
      if (rect.width < 43.5 || rect.height < 43.5) {
        undersized.push({ label: (el.getAttribute('aria-label') || el.id || el.textContent || '').trim().slice(0, 55),
          width: +rect.width.toFixed(1), height: +rect.height.toFixed(1) });
      }
    }
    const cta = [...document.querySelectorAll('button')].find(el => el.textContent.trim() === 'Lập lá số');
    return { width: innerWidth, height: innerHeight, contentWidth: document.documentElement.scrollWidth, undersized,
      theme: document.documentElement.dataset.theme, canvas: getComputedStyle(document.body).backgroundColor,
      ctaBackground: cta ? getComputedStyle(cta).backgroundColor : null };
  });
  const axe = await page.evaluate(async () => {
    const result = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } });
    return result.violations.filter(v => ['critical', 'serious'].includes(v.impact)).map(v => ({
      id: v.id, impact: v.impact, nodes: v.nodes.map(n => n.target.join(' ')),
    }));
  });
  const shot = key + '.png';
  await page.screenshot({ path: resolve(output, shot), animations: 'disabled' });
  report.screens.push({ key, ...layout, axe, screenshot: shot });
  const ok = layout.contentWidth <= layout.width && layout.undersized.length === 0 && axe.length === 0;
  if (!ok) report.failures.push(key + ': overflow=' + (layout.contentWidth - layout.width) +
    ' smallTargets=' + layout.undersized.length + ' axe=' + axe.map(v => v.id).join(','));
  console.log((ok ? 'PASS ' : 'FAIL ') + key + ' width=' + layout.width + ' content=' + layout.contentWidth +
    ' small=' + layout.undersized.length + ' axe=' + axe.length);
}

async function runAt(page, cdp, url, width, height) {
  // Native Android configuration stays portrait through soft keyboard resize.
  adb('shell', 'wm', 'size', (width * 2) + 'x' + (height * 2));
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20_000 });
  const landingCta = page.getByRole('button', { name: 'Lập lá số của bạn', exact: true }).first();
  if (await landingCta.isVisible({ timeout: 4_000 }).catch(() => false)) {
    await landingCta.click();
  }
  await page.locator(testId('birth-profile-onboarding-card')).waitFor({ timeout: 15_000 });
  await page.waitForFunction(w => innerWidth === w && innerHeight > w, width, { timeout: 10_000 });
  assert.ok(await page.evaluate(() => navigator.maxTouchPoints > 0), 'Expected Android touch input');
  report.features ??= await page.evaluate(() => ({ userAgent: navigator.userAgent,
    colorMix: CSS.supports('color', 'color-mix(in srgb, red, blue)') }));
  await page.evaluate(() => document.fonts.ready);
  const at = (name) => page.getByTestId(name);
  const touch = (type, touchPoints = []) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const tap = async (loc) => {
    await loc.waitFor({ state: 'visible', timeout: 12_000 });
    await loc.evaluate(el => el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
    // Wait for the native viewport to settle and for an animated overlay to
    // make the actual control hittable. Do not replace touch with a DOM click.
    let hit;
    for (let i = 0; i < 30; i++) {
      if (i === 8) await loc.evaluate(el => el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
      hit = await loc.evaluate(el => {
        const r = el.getBoundingClientRect();
        const x = Math.round(r.x + r.width / 2), y = Math.round(r.y + r.height / 2);
        const top = document.elementFromPoint(x, y);
        return { x, y, ok: el.contains(top), top: top?.getAttribute('data-testid') || top?.className };
      });
      if (hit.ok) {
        await touch('touchStart', [{ x: hit.x, y: hit.y }]);
        await touch('touchEnd');
        return;
      }
      await sleep(75);
    }
    throw new Error('Tap would be intercepted: ' + await loc.getAttribute('data-testid') + ' / ' + JSON.stringify(hit));
  };
  const gate = async (name) => {
    await page.waitForFunction(w => innerWidth === w && innerHeight > w, width, { timeout: 10_000 });
    await sleep(350);
    await screenGate(page, width + '-' + name);
  };

  for (const theme of ['son-mai', 'hoang-giay']) {
    if (await page.locator('html').getAttribute('data-theme') !== theme) await tap(at('global-theme-toggle'));
    await page.locator('html[data-theme="' + theme + '"]').waitFor({ state: 'attached' });
    await gate('landing-' + theme);
  }
  const scrollBefore = await page.evaluate(() => scrollY);
  for (const [i, y] of [570, 530, 490, 450, 410, 370, 330, 290].entries()) {
    await touch(i ? 'touchMove' : 'touchStart', [{ x: Math.round(width / 2), y }]);
    await sleep(25);
  }
  await touch('touchEnd');
  await page.waitForFunction(before => scrollY > before + 50, scrollBefore, { timeout: 8000 });
  await tap(page.getByRole('button', { name: 'Giờ chính xác', exact: true }));
  for (const [key, val] of [['year',1992],['month',3],['day',9],['hour',10],['minute',0]]) {
    await fillInput(page, '#vm-' + key, String(val));
  }
  await page.locator('#vm-minute').blur();
  await gate('birth-form');
  const start = performance.now();
  await tap(page.getByRole('button', { name: 'Lập lá số', exact: true }).first());
  await at('plain-hero-verdict').waitFor({ state: 'visible', timeout: 20_000 });
  report[width + 'ReadingMs'] = Math.round(performance.now() - start);
  await gate('plain-reading');
  const chapterNav = at('plain-chapter-nav');
  await chapterNav.waitFor({ state: 'visible', timeout: 12_000 });
  assert.equal(await at('plain-life-cards-grid').getByTestId(/^continuous-chapter-/).count(), 1);
  await tap(chapterNav.getByRole('tab', { name: /Học & Nghề|Nghề/ }).first());
  await at('continuous-chapter-nghe').waitFor({ state: 'visible', timeout: 12_000 });
  await tap(at('plain-reading-view').getByRole('button', { name: 'Chương tiếp →', exact: true }));
  await at('continuous-chapter-tai-dien').waitFor({ state: 'visible', timeout: 12_000 });
  await tap(at('plain-reading-view').getByRole('button', { name: 'Chuyên sâu', exact: true }));
  await at('chapter-scholarly-details-tai-dien').waitFor({ state: 'visible', timeout: 12_000 });
  await tap(at('plain-reading-view').getByRole('button', { name: 'Dễ hiểu', exact: true }));
  await tap(at('reading-view-mode-toggle').getByRole('button', { name: 'Cuộn liền mạch', exact: true }));
  assert.equal(await at('plain-life-cards-grid').getByTestId(/^continuous-chapter-/).count(), 6);
  const followUps = at('chapter-follow-ups-ban-than');
  await followUps.waitFor({ state: 'visible', timeout: 12_000 });
  await tap(followUps.getByRole('button').first());
  await at('floating-ai-chat-panel').waitFor({ state: 'visible', timeout: 12_000 });
  await tap(at('floating-chat-close-btn'));
  await at('floating-ai-chat-panel').waitFor({ state: 'hidden', timeout: 12_000 });
  await gate('focused-reader');
  await tap(at('studio-mobile-nav').getByRole('tab', { name: '12 Cung', exact: true }));
  const grid = at('astrolabe-grid');
  await grid.waitFor({ state: 'visible', timeout: 12_000 });
  assert.equal(await grid.locator('.laso-palace[role="button"]').count(), 12);
  await gate('twelve-palaces');
  await tap(grid.locator('.laso-palace.menh-palace'));
  const palace = at('mobile-palace-vaul-drawer');
  await palace.waitFor({ state: 'visible', timeout: 12_000 });
  await gate('palace-sheet');
  await tap(page.getByRole('button', { name: 'Đóng ngăn giải nghĩa cung' }));
  await palace.waitFor({ state: 'hidden', timeout: 12_000 });

  await tap(at('chart-customize-trigger'));
  const customize = page.getByRole('dialog', { name: 'Tùy chỉnh Địa Bàn và xuất lá số', exact: true });
  await customize.waitFor({ state: 'visible' });
  await sleep(250);
  const menuViewport = await customize.evaluate(el => {
    const r = el.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, x: Math.round(r.left + r.width / 2),
      height: r.height, overflow: el.scrollHeight - el.clientHeight, viewport: innerHeight };
  });
  assert.ok(menuViewport.top >= -1 && menuViewport.bottom <= menuViewport.viewport + 1,
    'Customize menu must fit in the visible viewport');
  if (menuViewport.overflow > 1) {
    const y = Math.round(menuViewport.bottom - 16);
    const start = await customize.evaluate(el => el.scrollTop);
    const distance = Math.round(menuViewport.height * 0.65);
    for (let i = 0; i <= 8; i++) {
      await touch(i ? 'touchMove' : 'touchStart', [{ x: menuViewport.x, y: y - Math.round(distance * i / 8) }]);
      await sleep(25);
    }
    await touch('touchEnd');
    const handle = await customize.elementHandle();
    await page.waitForFunction(({ menu, previous }) => menu.scrollTop > previous, { menu: handle, previous: start }, { timeout: 5000 });
    await handle.dispose();
  }
  report[width + 'CustomizeMenu'] = menuViewport;
  await tap(customize.getByTestId('toolbar-xray-btn'));
  const xray = page.locator('aside.vm-xray-drawer[role="dialog"]');
  await xray.waitFor({ state: 'visible', timeout: 12_000 });
  const han = xray.locator('[lang="zh-Hant"]').first();
  await han.waitFor({ state: 'visible', timeout: 12_000 });
  assert.match((await han.textContent()) ?? '', /\p{Script=Han}/u);
  await waitForLoadedFonts(page, { requireClassical: true });
  await gate('xray');
  await tap(xray.getByRole('button', { name: 'Đóng ngăn kiểm chứng học thuật', exact: true }));
  await xray.waitFor({ state: 'hidden', timeout: 12_000 });

  const studioNav = at('studio-mobile-nav');
  await tap(studioNav.getByRole('tab', { name: 'Công cụ', exact: true }));
  const tools = page.getByRole('dialog').filter({ hasText: 'Công cụ mở rộng' });
  await tap(tools.getByRole('button', { name: /^Bát Tự & Lục Hào/ }));
  await tap(page.getByRole('tab', { name: 'Gieo Quẻ Chu Dịch', exact: true }));
  await tap(page.getByRole('button', { name: 'Gieo nhanh cả 6 hào', exact: true }));
  const ritual = page.getByRole('dialog', { name: 'Nghi lễ gieo 3 đồng xu 3D', exact: true });
  await tap(ritual.getByRole('button', { name: 'Xem luận giải quẻ', exact: true }));
  const lines = page.getByRole('region', { name: 'Bảng 6 Hào Chu Dịch trên di động', exact: true });
  await lines.waitFor({ state: 'visible', timeout: 15_000 });
  assert.equal(await lines.getByText(/^Hào [1-6]$/).count(), 6);
  await gate('six-lines');

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 20_000 });
  const landingCta2 = page.getByRole('button', { name: 'Lập lá số của bạn', exact: true }).first();
  if (await landingCta2.isVisible({ timeout: 4_000 }).catch(() => false)) {
    await landingCta2.click();
  }
  await page.locator(testId('birth-profile-onboarding-card')).waitFor({ timeout: 15_000 });
  for (const [key, val] of [['year', 1995], ['month', 8], ['day', 15]]) {
    await fillInput(page, '#vm-' + key, String(val));
  }
  await page.locator('#vm-day').blur();
  await tap(page.getByRole('button', { name: 'Hoàn toàn không nhớ giờ sinh', exact: true }));
  await tap(page.getByRole('button', { name: 'Xem kết quả theo ngày sinh', exact: true }));
  const dateReading = page.getByTestId('plain-reading-view');
  await dateReading.getByTestId('plain-three-pillars').waitFor({ state: 'visible' });
  await tap(dateReading.getByRole('button', { name: 'Đối chiếu giờ sinh', exact: true }));
  const questions = page.locator('section[aria-labelledby="step2-question-heading"]');
  for (let turn = 1; turn <= 3; turn++) {
    await questions.getByRole('status').filter({ hasText: new RegExp('^Câu ' + turn + ' / 3$') })
      .waitFor({ state: 'visible', timeout: 12_000 });
    await tap(questions.locator('button.vm-hour-option').last());
  }
  await tap(questions.getByRole('button', { name: 'Xem kết quả', exact: true }));
  await at('rectification-inconclusive-notice').waitFor({ state: 'visible', timeout: 12_000 });
  const manualHours = at('toggle-12-hour-table-btn');
  assert.equal(await manualHours.getAttribute('aria-expanded'), 'false');
  await tap(manualHours);
  assert.equal(await at('all-12-hours-accordion-body').getByRole('button', { name: /^Dùng giờ / }).count(), 12);
  await gate('unknown-hours');
  await tap(questions.getByRole('button', { name: 'Đọc phần chung', exact: true }));
  await at('plain-reading-view').waitFor({ state: 'visible', timeout: 12_000 });
  await tap(studioNav.getByRole('tab', { name: '12 Cung', exact: true }));
  await page.getByRole('heading', { name: /Chưa hiển thị toàn bàn 12 cung khi giờ sinh chưa được xác nhận/ })
    .waitFor({ state: 'visible', timeout: 12_000 });
  assert.equal(await grid.count(), 0, 'General reading must leave the hour unlocked');
}

const port = await getAvailablePort();
const server = await startServeE2E(port);
const url = server.baseUrl + '/?mumu-frontend-smoke=' + randomUUID();
const bootUrl = url.replace('/?', '/api/health?');
let reverse = false, displayChanged = false, cdpPort, browser, page, cdp;
try {
  adb('reverse', '--no-rebind', 'tcp:' + port, 'tcp:' + port);
  reverse = true;
  cdpPort = adb('forward', 'tcp:0', 'localabstract:chrome_devtools_remote');
  assert.match(cdpPort, /^\d+$/);
  const endpoint = 'http://127.0.0.1:' + cdpPort;
  const info = await fetch(endpoint + '/json/version', { signal: AbortSignal.timeout(5000) }).then(r => r.json());
  const pkg = info['Android-Package'];
  assert.match(pkg ?? '', /^[A-Za-z0-9.]+$/);
  report.browser = info.Browser;
  report.package = pkg;
  adb('shell', 'am', 'start', '-W', '-a', 'android.intent.action.VIEW', '-d', bootUrl, '-p', pkg);
  for (let i = 0; i < 25; i++) {
    const tabs = await fetch(endpoint + '/json/list', { signal: AbortSignal.timeout(5000) }).then(r => r.json());
    if (tabs.some(tab => tab.type === 'page' && tab.url === bootUrl)) break;
    await sleep(250);
  }
  browser = await chromium.connectOverCDP(endpoint, { timeout: 15_000 });
  page = browser.contexts().flatMap(c => c.pages()).find(p => p.url() === bootUrl);
  assert.ok(page, 'ADB target did not open a unique test page');
  cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.setBypassServiceWorker', { bypass: true });
  await page.addInitScript({ content: axeScript });
  page.on('pageerror', e => report.pageErrors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') report.browserErrors.push(m.text()); });
  const origin = new URL(url).origin;
  page.on('response', r => { if (r.url().startsWith(origin + '/') && r.status() >= 400) report.failedRequests.push(r.status() + ' ' + new URL(r.url()).pathname); });
  await page.route('**/*', route => {
    const u = new URL(route.request().url());
    if (u.origin === origin && u.pathname === '/_vercel/insights/script.js') {
      return route.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
    }
    if (u.origin === origin || ['data:', 'blob:'].includes(u.protocol)) return route.continue();
    report.externalRequests.push(u.origin);
    return route.abort();
  });
  displayChanged = true;
  adb('shell', 'wm', 'user-rotation', 'lock', '0');
  adb('shell', 'wm', 'fixed-to-user-rotation', 'enabled');
  adb('shell', 'wm', 'density', '320');
  for (const [w, h] of [[360, 800], [412, 915]]) {
    try {
      await runAt(page, cdp, url, w, h);
      console.log('FLOW PASS ' + w);
    } catch (e) {
      report.failures.push('FLOW ' + w + ': ' + e.message);
      console.error(e);
    }
  }
} finally {
  await page?.close().catch(() => {});
  await browser?.close().catch(() => {});
  if (displayChanged) {
    for (const args of [
      ['size', sizeBefore.match(/Override size:\s*(\d+x\d+)/)?.[1] ?? 'reset'],
      ['density', densityBefore.match(/Override density:\s*(\d+)/)?.[1] ?? 'reset'],
      ['user-rotation', ...(rotationBefore === 'free' ? ['lock', angleBefore] : rotationBefore.split(' '))],
      ['fixed-to-user-rotation', fixedRotationBefore],
      ...(rotationBefore === 'free' ? [['user-rotation', 'free']] : []),
    ]) {
      try { adb('shell', 'wm', ...args); }
      catch (e) { report.failures.push('Restore Android ' + args[0] + ': ' + e.message); }
    }
  }
  try { if (cdpPort && /^\d+$/.test(cdpPort)) adb('forward', '--remove', 'tcp:' + cdpPort); }
  finally {
    try { if (reverse) adb('reverse', '--remove', 'tcp:' + port); }
    finally { killProcessTree(server.proc); }
  }
  writeFileSync(resolve(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('Report: ' + output);
}
assert.deepEqual([ ...report.failures, ...report.pageErrors, ...report.browserErrors, ...report.failedRequests,
  ...report.externalRequests ], [], 'MuMu Android frontend gate found problems');
