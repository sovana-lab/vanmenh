import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { chromium } from 'playwright';
import { CHI_LEAK_REGEX, DEMO_PROFILE_HASH, SERVE_E2E_SCRIPT, fillBirthProfile, openUnknownHourReading } from './tiers/_helpers.mjs';

const VIEWPORTS = [
  { name: 'pc-1440', width: 1440, height: 900, isMobile: false },
  { name: 'pc-1280', width: 1280, height: 800, isMobile: false },
  { name: 'mobile-390', width: 390, height: 844, isMobile: true },
  { name: 'mobile-360', width: 360, height: 800, isMobile: true },
];

const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || '';

function findFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : 4199;
      server.close(() => resolve(port));
    });
    server.on('error', reject);
  });
}

async function waitForHealth(baseUrl, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) break;
    try {
      const res = await fetch(`${baseUrl}/api/health`, {
        signal: AbortSignal.timeout(Math.min(remaining, 5000)),
      });
      if (res.ok) return;
    } catch {
      // retry
    }
    const waitMs = Math.min(250, Math.max(0, deadline - Date.now()));
    if (waitMs > 0) {
      await new Promise((r) => setTimeout(r, waitMs));
    }
  }
  throw new Error(`Timed out waiting for ${baseUrl}/api/health`);
}

async function assertNoOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  assert.ok(
    metrics.scrollWidth <= metrics.clientWidth + 1,
    `[${label}] Horizontal overflow detected: scrollWidth=${metrics.scrollWidth} > clientWidth=${metrics.clientWidth}`,
  );
}

async function assertSanctuaryLandingTargetSizes(page, label) {
  const results = await page.evaluate(() => {
    const selectors = [
      '[data-testid="world-switch-east"]',
      '[data-testid="world-switch-west"]',
      '[data-testid="global-audio-toggle"][data-sacred-audio-toggle="true"]',
      '[data-testid="reading-prefs-trigger"]',
      '[data-testid="global-theme-toggle"]',
      '.vm-landing-header .vm-header-action-btn',
      '[data-testid="landing-start-chart-btn"]',
      '[data-testid="landing-scan-chart-btn"]',
      '[data-testid="landing-demo-chart-btn"]',
      '[data-testid^="landing-tool-"]',
      '[data-testid="landing-copy-mcp-btn"]',
      '.vm-sanctuary-dev-link',
      '[data-testid="footer-methodology-btn"]',
      '[data-testid="footer-replay-intro-btn"]',
      '[data-testid="footer-feedback-link"]',
    ];
    const visible = [...document.querySelectorAll(selectors.join(','))]
      .map((el) => ({ el, box: el.getBoundingClientRect(), style: getComputedStyle(el) }))
      .filter(({ box, style }) => box.width > 0 && box.height > 0 && style.visibility === 'visible');
    const duplicateIdsPresent = ['landing-story-start-btn', 'landing-tool-chart'].filter((id) =>
      Boolean(document.querySelector(`[data-testid="${id}"]`)),
    );
    return {
      totalCount: visible.length,
      duplicateIdsPresent,
      audioVisible: visible.some(({ el }) => el.getAttribute('data-testid') === 'global-audio-toggle'),
      startCtaVisible: visible.some(({ el }) => el.getAttribute('data-testid') === 'landing-start-chart-btn'),
      scanCtaVisible: visible.some(({ el }) => el.getAttribute('data-testid') === 'landing-scan-chart-btn'),
      undersized: visible
        .filter(({ box }) => box.width < 43.5 || box.height < 43.5)
        .map(({ el, box }) => ({
          control: el.getAttribute('aria-label') ?? el.getAttribute('data-testid') ?? el.textContent?.trim(),
          width: box.width,
          height: box.height,
        })),
    };
  });
  assert.ok(results.totalCount > 0, `[${label}] Expected visible sanctuary landing controls`);
  assert.deepEqual(results.duplicateIdsPresent, [], `[${label}] Duplicate CTAs must not render: ${results.duplicateIdsPresent.join(', ')}`);
  assert.ok(results.audioVisible, `[${label}] Expected visible SacredAudioPopover trigger`);
  assert.ok(results.startCtaVisible, `[${label}] Expected visible "Nhập ngày giờ sinh" CTA`);
  assert.ok(results.scanCtaVisible, `[${label}] Expected visible "Quét ảnh lá số" CTA`);
  assert.deepEqual(results.undersized, [], `[${label}] Sanctuary landing targets below 44px: ${JSON.stringify(results.undersized)}`);
}

async function openSanctuaryBirthForm(page) {
  const dayInput = page.locator('#vm-day');
  if (await dayInput.isVisible().catch(() => false)) {
    return;
  }
  const startCta = page.getByTestId('landing-start-chart-btn');
  await startCta.waitFor({ state: 'visible', timeout: 10_000 });
  await startCta.click();
  await page.getByTestId('landing-inline-form-panel').waitFor({ state: 'visible', timeout: 10_000 });
  await dayInput.waitFor({ state: 'visible', timeout: 10_000 });
}

async function assertLandingTargetSizes(page, label) {
  const results = await page.evaluate(() => {
    const selectors = [
      '[data-testid="world-switch-east"]', '[data-testid="world-switch-west"]',
      '[data-testid="global-audio-toggle"]', 'button[aria-label^="Giải thích:"]',
      '[aria-label="Chọn chuẩn giờ lập lá số"] button',
      '[data-testid="landing-collapse-form-btn"]',
    ];
    const visible = [...document.querySelectorAll(selectors.join(','))]
      .map((el) => ({ el, box: el.getBoundingClientRect(), style: getComputedStyle(el) }))
      .filter(({ box, style }) => box.width > 0 && box.height > 0 && style.visibility === 'visible');
    return {
      helpCount: visible.filter(({ el }) => el.getAttribute('aria-label')?.startsWith('Giải thích:')).length,
      undersized: visible.filter(({ box }) => box.width < 43.5 || box.height < 43.5)
        .map(({ el, box }) => ({
          control: el.getAttribute('aria-label') ?? el.getAttribute('data-testid') ?? el.textContent?.trim(),
          width: box.width, height: box.height,
        })),
    };
  });
  assert.ok(results.helpCount > 0, `[${label}] Expected visible landing help controls`);
  assert.deepEqual(results.undersized, [], `[${label}] Landing targets below 44px: ${JSON.stringify(results.undersized)}`);
}

async function assertDesktopStudioTargets(page, label) {
  const topbar = page.getByTestId('studio-topbar');
  const targets = [
    'studio-profile-trigger', 'studio-tier-plain-btn', 'studio-tier-board-btn',
    'studio-tools-menu-btn', 'global-theme-toggle', 'studio-utility-menu-btn',
  ];
  const placements = [];
  for (const id of targets) {
    const button = topbar.getByTestId(id);
    await button.waitFor({ state: 'visible' });
    const box = await button.boundingBox();
    assert.ok(box && box.width >= 44 && box.height >= 44, label + ': ' + id + ' target below 44×44: ' + JSON.stringify(box));
    placements.push(box);
  }
  const bar = await topbar.boundingBox();
  assert.ok(bar && bar.height <= 57, label + ': desktop Studio header grew beyond 56px plus border');
  const centers = placements.map(box => box.y + box.height / 2);
  assert.ok(Math.max(...centers) - Math.min(...centers) <= 1, label + ': desktop controls must remain on one row');
}

async function assertDesktopBoardTargets(page, label) {
  const toolbar = page.getByTestId('studio-chart-toolbar');
  const targets = [
    toolbar.getByRole('combobox', { name: 'Chọn trường phái Tử Vi' }),
    toolbar.getByRole('button', { name: 'Năm trước', exact: true }),
    toolbar.getByRole('button', { name: 'Năm sau', exact: true }),
    toolbar.getByTestId('toolbar-year-picker-trigger'),
    toolbar.getByRole('button', { name: 'Đại Vận', exact: true }),
    toolbar.getByTestId('toggle-all-stars-btn'),
    toolbar.getByRole('button', { name: 'Sửa thông tin lá số', exact: true }),
    // Web v1 intentionally hides Poster PNG and Share buttons on the chart toolbar.
    toolbar.getByTestId('chart-customize-trigger'),
    page.getByTestId('ngu-hanh-legend').getByRole('button', { name: /^10 Đại Vận/ }),
  ];
  for (const target of targets) {
    await target.waitFor({ state: 'visible', timeout: 5_000 });
    const box = await target.boundingBox();
    assert.ok(box && box.width >= 44 && box.height >= 44,
      label + ': target below 44×44: ' + target.toString() + ' ' + JSON.stringify(box));
  }
}

async function assertNoCriticalAxe(page, label) {
  const results = await new AxeBuilder({ page })
    .exclude('[data-testid="print-full-dossier"]')
    .analyze();
  const severe = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );
  if (severe.length > 0) {
    const summary = severe
      .map(
        (v) =>
          `${v.impact.toUpperCase()} ${v.id}: ${v.help} (${v.nodes.length} nodes: ${v.nodes
            .slice(0, 3)
            .map((n) => `${n.target.join(' ')} => ${n.html}`)
            .join(' | ')})`,
      )
      .join('\n  ');
    assert.fail(`[${label}] Axe critical/serious violations:\n  ${summary}`);
  }
}

async function launchBrowser() {
  for (const opts of [
    { headless: true },
    { headless: true, channel: 'chrome' },
    { headless: true, channel: 'msedge' },
  ]) {
    try {
      return await chromium.launch(opts);
    } catch {
      // try next installed browser channel
    }
  }
  throw new Error('Could not launch Chromium, Chrome, or Edge for Playwright audit');
}

async function assertCurrentRectification(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce',
  });
  try {
    const page = await context.newPage();
    await page.goto(baseUrl, { waitUntil: 'networkidle' });
    await openSanctuaryBirthForm(page);
    await fillBirthProfile(page, {
      day: 20, month: 5, year: 1990,
      hourCertaintyMode: 'UNKNOWN', birthLocation: 'Hà Nội',
    });
    const reading = await openUnknownHourReading(page);
    await reading.getByRole('button', { name: 'Kiểm tra giờ sinh', exact: true }).click();

    const section = page.getByTestId('hour-source-check');
    await section.waitFor({ state: 'visible', timeout: 12_000 });
    await section.getByRole('button', { name: 'Người nhà nhớ khoảng giờ', exact: true }).click();
    await section.getByLabel('Từ giờ').fill('08:00');
    await section.getByLabel('Đến giờ').fill('10:00');
    await section.getByTestId('family-range-result').waitFor({ state: 'visible', timeout: 8_000 });
    await section.getByRole('button', { name: 'So sánh hai mốc', exact: true }).click();
    await section.getByTestId('candidate-comparison-result').waitFor({ state: 'visible', timeout: 12_000 });
    await assertNoOverflow(page, 'pc-1440:hour-source-check');
    await assertNoCriticalAxe(page, 'pc-1440:hour-source-check');
    await section.getByRole('button', { name: 'Đọc theo ngày sinh', exact: true }).click();
    await page.getByTestId('plain-three-pillars').waitFor({ state: 'visible', timeout: 12_000 });
    console.log('[PASS] Current unknown-hour HourSourceCheck: date-only reading, two-sample comparison, return without choosing a birth hour');
  } finally {
    await context.close();
  }
}

async function assertAnnualCurrentMonth(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true,
  });
  try {
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date('2026-12-13T18:00:00Z'));
    const hash = DEMO_PROFILE_HASH.replace(/name=[^&]+/, 'name=Local+QA');
    await page.goto(baseUrl + '/vi/east' + hash, { waitUntil: 'networkidle' });
    await page.getByTestId('plain-reading-view').waitFor({ state: 'visible' });
    await page.getByTestId('studio-mobile-nav').getByRole('tab', { name: 'Công cụ', exact: true }).click();
    const menu = page.getByRole('dialog', { name: 'Công cụ mở rộng' });
    await menu.getByRole('button', { name: /^Hỏi Chuyên Gia/ }).waitFor({ state: 'visible' });
    await menu.getByRole('button', { name: /^Xem theo năm & 12 Lưu Nguyệt/ }).waitFor({ state: 'visible' });
    await menu.getByRole('button', { name: /^Bát Tự \(Tứ Trụ\)/ }).waitFor({ state: 'visible' });
    await menu.getByRole('button', { name: /^Gieo Quẻ Lục Hào/ }).waitFor({ state: 'visible' });
    await menu.getByRole('button', { name: /^Chọn Ngày Tốt \(Trạch Nhật\)/ }).waitFor({ state: 'visible' });
    await menu.getByRole('button', { name: /^Hợp Bàn 2 Lá Số/ }).waitFor({ state: 'visible' });
    await menu.getByRole('button', { name: /^Khảo Giờ Sinh/ }).waitFor({ state: 'visible' });
    await menu.getByRole('button', { name: /^AI Agents \/ MCP/ }).waitFor({ state: 'visible' });
    assert.equal(await menu.getByRole('button', { name: /6 Chương/i }).count(), 0);
    // Legacy realm=sau-chuong redirects safely to Style A Luận giải (studioDestination.ts).
    await page.goto(baseUrl + '/vi/east' + hash.replace(/realm=[^&]+/, 'realm=sau-chuong'), { waitUntil: 'networkidle' });
    await page.getByTestId('plain-reading-view').waitFor({ state: 'visible', timeout: 12_000 });
    await assertNoOverflow(page, 'mobile-390:legacy-redirect');
    await assertNoCriticalAxe(page, 'mobile-390:legacy-redirect');
    console.log('[PASS] Mobile 390: 8-tool menu and safe legacy URL redirect');
  } finally {
    await context.close();
  }
}

async function assertGlossaryContext(browser, baseUrl) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    const page = await context.newPage();
    const hash = DEMO_PROFILE_HASH.replace(/name=[^&]+/, 'name=Local+QA');
    await page.goto(baseUrl + '/vi/east' + hash, { waitUntil: 'networkidle' });
    await page.getByTestId('studio-utility-menu-btn').click();
    await page.getByTestId('studio-utility-glossary-btn').click();
    const search = page.getByTestId('glossary-search-input');
    await search.fill('Thiên Tướng (Đắc)');
    const first = page.getByTestId('glossary-card-chinh-tinh-thien-tuong');
    await first.getByText(/Đắc địa là độ sáng/i).waitFor({ state: 'visible' });
    await first.locator('summary').click();
    await first.getByText(/mục 3\.11, 8\.11/).waitFor({ state: 'visible' });
    await search.fill('Đẩu Quân');
    const second = page.getByTestId('glossary-card-phu-tinh-dau-quan');
    await second.locator('summary').click();
    await second.getByRole('heading', { name: 'Quan Lộc', exact: true }).waitFor({ state: 'visible' });
    await second.getByRole('heading', { name: 'Phu Thê', exact: true }).waitFor({ state: 'visible' });
    await assertNoOverflow(page, 'mobile-390:glossary-context');
    await assertNoCriticalAxe(page, 'mobile-390:glossary-context');
    console.log('[PASS] Glossary: decorated star search and separate Quan Lộc / Phu Thê notes');
  } finally {
    await context.close();
  }
}

async function assertContextReadings(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce',
  });
  try {
    const page = await context.newPage();
    async function read({ day, month, hour, topics }) {
      const hash = new URLSearchParams({
        name: 'Local QA', g: 'male', y: '1995', m: String(month), d: String(day),
        h: String(hour), min: '0', calin: 'solar', hmode: 'EXACT_TIME', loc: 'Hà Nội',
        silo: 'nam-phai', yr: '2026', cal: 'VN_HISTORICAL', hosp: '1', step: '3', realm: 'tu-vi',
      });
      await page.goto(baseUrl + '/vi/east#' + hash);
      await page.reload();
      const result = [];
      for (const [chapterId, citation] of topics) {
        const chapter = page.getByTestId('continuous-chapter-' + chapterId);
        await chapter.waitFor({ state: 'visible', timeout: 12_000 });
        result.push(await chapter.innerText());
        const drawer = chapter.getByTestId('chapter-provenance-' + chapterId);
        await drawer.locator('> summary').click();
        const basis = await drawer.innerText();
        assert.ok(basis.includes(citation), basis);
      }
      return result;
    }
    const [workA, loveA] = await read({ day: 24, month: 1, hour: 8,
      topics: [['nghe', '8.11'], ['tinh-cam', '14.1']] });
    const [workB] = await read({ day: 15, month: 5, hour: 20, topics: [['nghe', '8.11']] });
    const [pairA] = await read({ day: 15, month: 5, hour: 4, topics: [['tinh-cam', '14.2']] });
    const [pairB] = await read({ day: 15, month: 5, hour: 16, topics: [['nghe', '8.2']] });
    assert.notEqual(workA, workB);
    assert.notEqual(workA, loveA);
    assert.notEqual(pairA, pairB);
    console.log('[PASS] Reading context: same chart / distinct topics, same topic / distinct placements, same pair / distinct palaces');
  } finally {
    await context.close();
  }
}

async function main() {
  if (SCREENSHOT_DIR) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  }

  const port = await findFreePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const serverProc = spawn(
    process.execPath,
    [SERVE_E2E_SCRIPT, '--host', '127.0.0.1', '--port', String(port), '--rate-limit-max', '200'],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );

  let serverErr = '';
  serverProc.stderr.on('data', (chunk) => {
    serverErr += String(chunk);
  });

  let browser;
  try {
    await waitForHealth(baseUrl);
    browser = await launchBrowser();

    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        hasTouch: vp.isMobile,
        isMobile: vp.isMobile,
      });
      await context.route('**/_vercel/insights/**', (route) =>
        route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }),
      );
      const page = await context.newPage();
      const consoleErrors = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          consoleErrors.push(msg.text());
        }
      });
      page.on('pageerror', (err) => {
        consoleErrors.push(String(err));
      });

      // 1a. Ceremonial Editorial Sanctuary Landing
      await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
      await page.waitForSelector('h1', { timeout: 10000 });
      const audioPopoverTrigger = page.locator('[data-testid="global-audio-toggle"][data-sacred-audio-toggle="true"]');
      await audioPopoverTrigger.waitFor({ state: 'visible', timeout: 10_000 });
      const startChartCta = page.getByTestId('landing-start-chart-btn');
      await startChartCta.waitFor({ state: 'visible', timeout: 10_000 });
      await assertNoOverflow(page, `${vp.name}:landing-sanctuary`);
      await assertSanctuaryLandingTargetSizes(page, `${vp.name}:landing-sanctuary`);
      await assertNoCriticalAxe(page, `${vp.name}:landing-sanctuary`);
      if (vp.name === 'pc-1440') {
        const cta = await startChartCta.boundingBox();
        assert.ok(cta && cta.y >= 0 && cta.y + cta.height <= vp.height, '1440×900 landing CTA must stay above fold');
        console.log('[PASS] Landing CTA bottom: ' + (cta.y + cta.height).toFixed(1) + ' px / ' + vp.height + ' px');
      }
      if (SCREENSHOT_DIR && vp.name === 'pc-1440') {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'pc-1440-landing.png'), fullPage: false });
      }

      // 1b. Reveal Inline Birth Form & Audit All Birth-Form Controls
      await openSanctuaryBirthForm(page);
      await page.getByRole('button', { name: 'Lập lá số', exact: true }).waitFor({ state: 'visible', timeout: 10_000 });
      await assertNoOverflow(page, `${vp.name}:landing-form`);
      await assertLandingTargetSizes(page, `${vp.name}:landing-form`);
      await assertNoCriticalAxe(page, `${vp.name}:landing-form`);

      // 2. Tier 1 (Default Style A 6-Chapter Reading)
      await page.goto(`${baseUrl}/vi/east${DEMO_PROFILE_HASH}`, { waitUntil: 'networkidle' });
      const plain = page.getByTestId('plain-reading-view');
      await plain.waitFor({ state: 'visible', timeout: 15_000 });
      assert.equal(await plain.getByRole('button', { name: 'Xem Bát Tự', exact: true }).count(), 1);
      assert.equal(await plain.getByRole('button', { name: /Xem theo năm|Trạch Nhật|Chia sẻ|Lục Hào|Đọc 6 Chương/i }).count(), 0);
      assert.ok((await plain.locator('details').count()) <= 6, `${vp.name}: Style A must have <= 6 provenance drawers`);
      assert.equal(await page.locator('[data-testid="studio-left-rail"]').count(), 0, `${vp.name}: left rail must not exist`);
      assert.equal(await page.locator('[data-testid="astrolabe-grid"]').count(), 0, `${vp.name}: astrolabe grid must be hidden in Tier 1`);
      await assertNoOverflow(page, `${vp.name}:tier1`);
      await assertNoCriticalAxe(page, `${vp.name}:tier1`);
      if (!vp.isMobile) await assertDesktopStudioTargets(page, `${vp.name}:studio-topbar`);
      if (SCREENSHOT_DIR && vp.name === 'pc-1440') {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'pc-1440-tier1-plain.png'), fullPage: true });
      }

      // 3. Open the single provenance drawer on chapter Nghề
      const careerChapter = page.getByTestId('continuous-chapter-nghe');
      const details = careerChapter.getByTestId('chapter-provenance-nghe');
      const summary = details.locator('> summary');
      await summary.waitFor({ state: 'visible', timeout: 10_000 });
      await summary.click();
      assert.ok((await details.innerText()).trim().length > 40, `${vp.name}: career provenance drawer must not be empty`);
      await assertNoOverflow(page, `${vp.name}:life-card`);
      await assertNoCriticalAxe(page, `${vp.name}:life-card`);

      // 4. Switch to Tier 2 (Toàn bàn 12 cung)
      await (vp.isMobile ? page.getByTestId('studio-mobile-nav').getByRole('tab', { name: /12 Cung/i }) : page.getByTestId('studio-tier-board-btn')).click();
      if (vp.isMobile) {
        // Gen-8 Mobile 12b: defaults to readable Thẻ Cung deck, then user can switch to horizontally scrollable Lưới 4×4
        await page.waitForSelector('.vm-mobile-deck-visible', { timeout: 10000 });
        await assertNoOverflow(page, `${vp.name}:tier2-cards`);
        await assertNoCriticalAxe(page, `${vp.name}:tier2-cards`);
        await page.getByTestId('laso-mobile-control-strip').getByRole('button', { name: 'Lưới 4×4' }).click();
      }
      await page.waitForSelector('[data-testid="astrolabe-grid"]', { timeout: 10000 });
      const toggle105 = page.locator('[data-testid="toggle-all-stars-btn"]');
      assert.equal(await toggle105.getAttribute('aria-pressed'), 'false', `${vp.name}: 105-star toggle must default OFF`);
      await assertNoOverflow(page, `${vp.name}:tier2-clean`);
      await assertNoCriticalAxe(page, `${vp.name}:tier2-clean`);
      if (!vp.isMobile) await assertDesktopBoardTargets(page, `${vp.name}:board-targets`);
      if (SCREENSHOT_DIR && vp.name === 'pc-1440') {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'pc-1440-tier2-board-clean.png'), fullPage: false });
      }

      // 5. Click a palace cell -> Dual-Layer Palace Sheet
      await page.locator('.laso-palace[role="button"]').first().click();
      const sheetSel = vp.isMobile ? '[data-testid="mobile-palace-vaul-drawer"]' : '[data-testid="palace-dual-sheet"]';
      await page.waitForSelector(sheetSel, { timeout: 5000 });
      assert.equal(await page.locator('[data-testid="palace-plain-layer"]').count(), 1, `${vp.name}: plain layer visible`);
      assert.equal(await page.locator('[data-testid="palace-scholarly-layer"]').count(), 0, `${vp.name}: scholarly layer collapsed by default`);
      await assertNoCriticalAxe(page, `${vp.name}:tier2-palace-sheet`);
      if (SCREENSHOT_DIR && vp.name === 'pc-1440') {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'pc-1440-tier2-palace-sheet.png'), fullPage: false });
      }
      await page.locator('[data-testid="palace-scholarly-toggle"]').click();
      await page.waitForSelector('[data-testid="palace-scholarly-layer"]', { timeout: 5000 });
      await page.getByRole('button', { name: 'Đóng ngăn giải nghĩa cung' }).click();

      // Web v1 intentionally hides Hỏi Chuyên Gia below the 12-Palace board.
      assert.equal(
        await page.getByTestId('studio-board-workspace').getByRole('button', { name: 'Hỏi Chuyên Gia', exact: true }).count(),
        0,
        `${vp.name}: Web v1 must hide Hỏi Chuyên Gia button below 12-palace board`,
      );

      assert.equal(
        consoleErrors.length,
        0,
        `[${vp.name}] Console/page errors:\n${consoleErrors.join('\n')}`,
      );
      console.log(`[PASS] ${vp.name} (${vp.width}x${vp.height}): 0 Axe critical/serious, 0 overflow, 0 console errors`);
      await context.close();
    }
    await assertCurrentRectification(browser, baseUrl);
    await assertAnnualCurrentMonth(browser, baseUrl);
    await assertGlossaryContext(browser, baseUrl);
    await assertContextReadings(browser, baseUrl);
  } finally {
    if (browser) await browser.close();
    serverProc.kill('SIGTERM');
    if (serverErr.trim()) {
      console.error('[serve-e2e stderr]', serverErr.trim());
    }
  }
}

main().catch((err) => {
  console.error('[studio-v2-audit] FAILED:', err);
  process.exit(1);
});
