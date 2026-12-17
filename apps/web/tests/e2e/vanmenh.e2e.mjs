import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';
import {
  assertApiContractAndHeaders,
  assertBuiltBundleSecurity,
  assertDonateContent,
  assertNoDefaultJargon,
  assertStateLayoutAndAxe,
  assertThemeApplied,
  branchCenterCoords,
  CHI_LEAK_REGEX,
  createGuardedContext,
  DEMO_PROFILE_HASH,
  fillBirthProfile,
  fillInput,
  killProcessTree,
  openApp,
  openUnknownHourReading,
  ORDERED_GRID_BRANCHES,
  resolveChromiumExecutable,
  resolveTarget,
  selectLocationCombobox,
  setTheme,
  visibleScreenLocator,
  waitForLoadedFonts,
} from './tiers/_helpers.mjs';
import { parseArgs as parseTiersArgs, runTiersCli } from './tiers/index.mjs';

function printUsage() {
  console.log(`Usage: node apps/web/tests/e2e/vanmenh.e2e.mjs [options]

Options:
  --url <live_url>       Run against an already-running URL (skips local serve-e2e.mjs)
  --port <number>        Local serve-e2e port (default: ephemeral free port on 127.0.0.1)
  --server preview|dev   Delegate to 4-tier runner CLI (accepted for CLI compatibility)
  --tier 1|2|3|4         Delegate to 4-tier runner filtered to specific tier(s)
  --list                 Print structured test inventory via 4-tier runner
  --json                 Emit structured JSON report via 4-tier runner
  --headed               Run Chromium with headless: false
  --test-rate-limit      Enable HTTP 429 burst test against remote --url targets
  --skip-bundle          Skip local dist/assets bundle inspection
  --rectification-only  Run the current unknown-hour journey on desktop and mobile only
  --v2[=m1,m2,...]       Also run V2 Cloud Loop opaque-box suite (or filter milestones)
  --v2-only[=m1,...]     Run ONLY V2 Cloud Loop opaque-box suite (skips V1 smoke)
  --help, -h             Show this help`);
}

async function createLegacyContext(browser, target, options) {
  const guarded = await createGuardedContext(browser, target.targetOrigin, options);
  if (!target.isLiveUrl) {
    // Local serve-e2e has no Vercel Insights service; only stub that optional script,
    // as the Studio audit does. All app/API requests still use the guarded context.
    await guarded.context.route(target.targetOrigin + '/_vercel/insights/script.js', (route) =>
      route.fulfill({ status: 200, contentType: 'application/javascript', body: '' }));
  }
  return guarded;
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

// Unknown-hour profiles open date-only reading first and use HourSourceCheck (no quiz auto-lock).
async function verifyUnknownHour(page, { mobile = false, checkTheme = false } = {}) {
  const label = mobile ? 'mobile' : 'desktop';
  assert.equal(await page.locator('#vm-hour').count(), 0, label + ': unknown-hour mode must not require an hour');
  const dateReading = await openUnknownHourReading(page);
  await dateReading.getByTestId('date-only-bazi-observations').waitFor({ state: 'visible', timeout: 12_000 });
  await dateReading.getByTestId('date-only-tan-bien-context').waitFor({ state: 'visible', timeout: 12_000 });
  await assertStateLayoutAndAxe(page, label + ':date-only-before-rectification');

  const rectRequests = [];
  const captureRect = (request) => {
    if (new URL(request.url()).pathname.startsWith('/api/rectification/')) rectRequests.push(request.url());
  };
  page.on('request', captureRect);
  try {
    await dateReading.getByRole('button', { name: 'Kiểm tra giờ sinh', exact: true }).click();
    const section = page.getByTestId('hour-source-check');
    await section.waitFor({ state: 'visible', timeout: 12_000 });
    assert.deepEqual(rectRequests, [], label + ': HourSourceCheck must not auto-call /api/rectification/*');

    await section.getByRole('button', { name: 'Người nhà nhớ khoảng giờ', exact: true }).click();
    await section.getByLabel('Từ giờ').fill('08:00');
    await section.getByLabel('Đến giờ').fill('10:00');
    await section.getByTestId('family-range-result').waitFor({ state: 'visible', timeout: 12_000 });
    await section.getByRole('button', { name: 'So sánh hai mốc', exact: true }).click();
    const comparison = section.getByTestId('candidate-comparison-result');
    await comparison.waitFor({ state: 'visible', timeout: 15_000 });
    await comparison.getByTestId('candidate-row-quan-loc').waitFor({ state: 'visible' });
    await comparison.getByTestId('candidate-row-phu-the').waitFor({ state: 'visible' });
    await comparison.getByTestId('candidate-row-bazi').waitFor({ state: 'visible' });
    assert.ok((await comparison.innerText()).includes('Không kết luận mốc nào đúng'),
      label + ': two-sample comparison must remain non-authoritative');
    const comparisonHash = new URLSearchParams(new URL(page.url()).hash.slice(1));
    assert.equal(comparisonHash.has('lock'), false, label + ': two-sample comparison must not lock a birth hour in URL');
    assert.deepEqual(rectRequests, [], label + ': range comparison must not call /api/rectification/*');

    // Keep strict layout gates, but still gather the functional result if a gate fails.
    const failures = [];
    async function checkLayout(themeLabel) {
      try {
        await assertStateLayoutAndAxe(page, label + ':rectification' + themeLabel);
      } catch (error) {
        failures.push(error);
      }
    }
    if (checkTheme) {
      await checkLayout('-hoang-giay');
      await setTheme(page, 'son-mai');
      await checkLayout('-son-mai');
      await setTheme(page, 'hoang-giay');
    } else {
      await checkLayout('');
    }

    await section.getByRole('button', { name: 'Đọc theo ngày sinh', exact: true }).click();
    const reading = page.getByTestId('plain-reading-view');
    await reading.getByTestId('plain-three-pillars').waitFor({ state: 'visible', timeout: 12_000 });
    const navigation = page.getByTestId('studio-mobile-nav');
    await (mobile ? navigation.getByRole('tab', { name: '12 Cung', exact: true })
      : page.getByTestId('studio-tier-board-btn')).click();
    await page.getByRole('heading', { name: /Chưa hiển thị toàn bàn 12 cung khi giờ sinh chưa được xác nhận/ })
      .waitFor({ state: 'visible', timeout: 12_000 });
    assert.equal(await page.getByTestId('astrolabe-grid').count(), 0, label + ': date-only reading must leave the hour unlocked');
    await (mobile ? navigation.getByRole('tab', { name: 'Luận giải', exact: true })
      : page.getByTestId('studio-tier-plain-btn')).click();
    await reading.waitFor({ state: 'visible' });
    assert.deepEqual(rectRequests, [], label + ': full unknown-hour flow must not trigger /api/rectification/*');
    console.log('[vanmenh-e2e] ' + label + ' unknown-hour behavior: PASS (date-only 3-pillar, HourSourceCheck comparison, no inferred lock)');
    if (failures.length) throw new AggregateError(failures, label + ': rectification layout or Axe gate failed');
  } finally {
    page.off('request', captureRect);
  }
}

async function runRectificationOnly(browser, target) {
  const failures = [];
  for (const mobile of [false, true]) {
    const { context, attachPageTelemetry, assertClean } = await createLegacyContext(browser, target, {
      viewport: mobile ? { width: 375, height: 812 } : { width: 1440, height: 900 },
      hasTouch: mobile,
    });
    try {
      const page = await context.newPage();
      attachPageTelemetry(page);
      await openApp(page, target.targetUrl);
      await ensureLandingBirthFormOpen(page);
      await fillBirthProfile(page, { day: 20, month: 5, year: 1990, hourCertaintyMode: 'UNKNOWN', birthLocation: 'Hà Nội' });
      await setTheme(page, mobile ? 'son-mai' : 'hoang-giay');
      await verifyUnknownHour(page, { mobile, checkTheme: !mobile });
    } catch (error) {
      if (error instanceof AggregateError) failures.push(...error.errors);
      else failures.push(error);
    } finally {
      try {
        assertClean(mobile ? 'mobile:rectification' : 'desktop:rectification');
      } catch (error) {
        failures.push(error);
      } finally {
        await context.close();
      }
    }
  }
  if (failures.length) throw new AggregateError(failures, 'Rectification gates failed');
}

// Birth form and shared chart links open the current plain-reading canvas, not the retired Bắt Mạch tab.
async function waitForExactReading(page) {
  const reading = page.getByTestId('plain-reading-view');
  await reading.getByTestId('plain-hero-verdict').waitFor({ state: 'visible', timeout: 12_000 });
  assert.ok((await reading.getByRole('heading', { level: 1 }).innerText()).trim());
}

async function openStudioBoard(page, { mobile = false } = {}) {
  const button = mobile
    ? page.getByTestId('studio-mobile-nav').getByRole('tab', { name: '12 Cung', exact: true })
    : page.getByTestId('studio-tier-board-btn');
  await button.click();
  if (mobile) {
    // Mobile 12 Cung opens in Thẻ Cung card view by default; switch to Lưới 4×4 to inspect the 12-palace grid.
    const gridToggle = page.getByRole('button', { name: /Lưới 4×4/i }).first();
    await gridToggle.waitFor({ state: 'visible', timeout: 12_000 });
    await gridToggle.click();
  }
  const grid = page.getByTestId('astrolabe-grid');
  await grid.waitFor({ state: 'visible', timeout: 12_000 });
  return grid;
}

async function openStudioTool(page, name, mobile = false) {
  const trigger = mobile
    ? page.getByTestId('studio-mobile-nav').getByRole('tab', { name: 'Công cụ', exact: true })
    : page.getByTestId('studio-tools-menu-btn');
  await trigger.click();
  // Each menu action's accessible name also includes its short description.
  const menu = page.getByRole('dialog', { name: 'Công cụ mở rộng' });
  await menu.getByRole('button', { name }).click({ timeout: 10_000 });
}

async function openLegacyReading(page, realm) {
  const url = new URL(page.url());
  const hash = new URLSearchParams(url.hash.slice(1));
  hash.set('step', '3');
  hash.set('view', realm);
  url.hash = hash.toString();
  // Avoid triggering an in-flight lazy chunk import via hashchange right before reload aborts it.
  await page.evaluate((nextUrl) => window.history.replaceState(null, '', nextUrl), url.toString());
  await page.reload({ waitUntil: 'networkidle' });
}

// Web v1: Scholarly X-Ray button is gated behind ?xray=1 dev query parameter.
async function openStudioXRay(page, mobile = false) {
  const url = new URL(page.url());
  url.searchParams.set('xray', '1');
  await page.goto(url.toString(), { waitUntil: 'networkidle' });
  await openStudioBoard(page, { mobile });
  await page.getByTestId(mobile ? 'mobile-strip-customize-btn' : 'chart-customize-trigger').click();
  await page.getByTestId('toolbar-xray-btn').click();
  const drawer = page.locator('aside.vm-xray-drawer[role="dialog"]');
  await drawer.waitFor({ state: 'visible', timeout: 12_000 });
  await waitForLoadedFonts(page, { requireClassical: true });
  return drawer;
}

// Realm 5 live tools: Bát Tự & Lục Hào segmented panel (Tứ Trụ Bát Tự | Gieo Quẻ Lục Hào).
async function verifyStandaloneBazi(page, mobile = false) {
  await openStudioTool(page, /^Bát Tự/, mobile);
  const panel = page.getByTestId('bazi-liuyao-panel');
  await panel.waitFor({ state: 'visible', timeout: 12_000 });
  const baziTab = panel.getByRole('tab', { name: 'Tứ Trụ Bát Tự', exact: true });
  const liuyaoTab = panel.getByRole('tab', { name: 'Gieo Quẻ Lục Hào', exact: true });
  await baziTab.waitFor({ state: 'visible' });
  await liuyaoTab.waitFor({ state: 'visible' });
  assert.equal(
    await baziTab.getAttribute('aria-selected'),
    'true',
    `${mobile ? 'Mobile' : 'Desktop'}: opening Bát Tự must activate the Tứ Trụ Bát Tự tab`,
  );
  console.log(`[vanmenh-e2e] ${mobile ? 'Mobile' : 'Desktop'} Bát Tự & Lục Hào panel: PASS`);
}

async function verifyStudioUtilities(page, label) {
  await page.getByTestId('studio-utility-menu-btn').click();
  const menu = page.getByRole('dialog', { name: 'Tùy chỉnh và tiện ích Studio', exact: true });
  await menu.waitFor({ state: 'visible' });
  await menu.getByText('Cỡ chữ đọc', { exact: true }).waitFor({ state: 'visible' });
  await assertDonateContent(page.locator('body'), `${label}:non-commercial-and-attribution`);
  await assertStateLayoutAndAxe(page, label);
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'hidden' });
}

async function runDesktopSuite(browser, target, tmpDir) {
  const { context, attachPageTelemetry, assertClean } = await createLegacyContext(
    browser,
    target,
    { viewport: { width: 1440, height: 900 } },
  );
  const page = await context.newPage();
  attachPageTelemetry(page);
  const baseUrl = target.targetUrl;

  try {
    await openApp(page, baseUrl);
    await waitForLoadedFonts(page);
    const eagerClassicalFont = await page.evaluate(() =>
      performance.getEntriesByType('resource').some((entry) => /chiron-sung-hk.*\.woff2/i.test(entry.name)),
    );
    assert.equal(eagerClassicalFont, false, 'Classical CJK font must be lazy on landing');

    // 0) Ceremonial Editorial Sanctuary Landing + Hero + Global Light/Dark + Audio
    await page.locator('header.vm-clean-header').waitFor({ state: 'visible' });
    await page.locator('h1').first().waitFor({ state: 'visible' });
    const desktopStartChartBtn = page.getByRole('button', { name: /Lập lá số của bạn/i }).first();
    await desktopStartChartBtn.waitFor({ state: 'visible' });
    assert.equal(await page.locator('[data-testid="sacred-sanctuary-webgl"]').count(), 0);
    assert.equal(await page.locator('[data-testid="sacred-sanctuary-fallback-2d"]').count(), 0);
    await page.getByTestId('global-audio-toggle').waitFor({ state: 'visible' });

    const desktopHeroBox = await page.locator('h1').first().boundingBox();
    assert.ok(
      desktopHeroBox && desktopHeroBox.y < 812,
      `Desktop Sanctuary Hero heading must start above the fold (<812), got y=${desktopHeroBox?.y}`,
    );
    const desktopLandingCtaBox = await desktopStartChartBtn.boundingBox();
    assert.ok(
      desktopLandingCtaBox && desktopLandingCtaBox.y + desktopLandingCtaBox.height < 900,
      `Desktop Sanctuary primary CTA bottom must be < 900; measured ${desktopLandingCtaBox ? (desktopLandingCtaBox.y + desktopLandingCtaBox.height).toFixed(1) : 'missing'}px`,
    );

    await assertThemeApplied(page, 'son-mai');
    await setTheme(page, 'hoang-giay');
    await assertThemeApplied(page, 'hoang-giay');
    await assertNoDefaultJargon(page, 'desktop:landing-hoang-giay');
    await assertStateLayoutAndAxe(page, 'desktop:landing-hoang-giay');

    await setTheme(page, 'son-mai');
    await assertThemeApplied(page, 'son-mai');
    await assertStateLayoutAndAxe(page, 'desktop:landing-son-mai');
    await setTheme(page, 'hoang-giay');

    // Expand inline Step 1 Birth Form & verify clean initial state + accessibility
    await ensureLandingBirthFormOpen(page);
    await page.locator('[data-testid="birth-profile-onboarding-card"]').waitFor({ state: 'visible' });
    await page.locator('#step1-form-heading').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#vm-fullname').inputValue(), '', 'Initial #vm-fullname must be clean/empty');
    assert.equal(await page.locator('#vm-year').inputValue(), '', 'Initial #vm-year must be clean/empty');
    const desktopFormBox = await page.locator('#step1-form-heading').boundingBox();
    assert.ok(
      desktopFormBox && desktopFormBox.y < 812,
      `Desktop Step 1 birth form must scroll into view (<812), got y=${desktopFormBox?.y}`,
    );
    await page.getByRole('button', { name: 'Lập lá số', exact: true }).waitFor({ state: 'visible' });
    await assertNoDefaultJargon(page, 'desktop:landing-inline-form');
    await assertStateLayoutAndAxe(page, 'desktop:landing-inline-form');

    // Location Autocomplete scrollbar, spacing & gutter verification
    const birthCombo = page.locator('input[role="combobox"]').first();
    await birthCombo.click();
    await birthCombo.fill('Hà');
    const acList = page.locator('.vm-autocomplete-list');
    await acList.waitFor({ state: 'visible' });
    const acMetrics = await acList.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      const item = el.querySelector('.vm-autocomplete-item');
      const itemCs = item ? window.getComputedStyle(item) : null;
      return {
        overflowY: cs.overflowY,
        scrollW: el.scrollWidth,
        clientW: el.clientWidth,
        padRight: itemCs ? parseFloat(itemCs.paddingRight) : 0,
      };
    });
    assert.ok(acMetrics.overflowY === 'auto' || acMetrics.overflowY === 'scroll');
    assert.ok(acMetrics.scrollW <= acMetrics.clientW + 1);
    assert.ok(acMetrics.padRight >= 8);
    await selectLocationCombobox(birthCombo, 'Hà Nội');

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
    await page.waitForFunction(
      () => {
        const el = document.querySelector('#vm-lunar-leap');
        return el instanceof HTMLInputElement && !el.disabled;
      },
      null,
      { timeout: 6_000 },
    );
    await leapCheckbox.check();
    await page.getByText('Quy đổi Dương lịch: 16/04/1985').waitFor({ state: 'visible' });

    await fillInput(page, '#vm-month', '3');
    await page.waitForFunction(
      () => {
        const el = document.querySelector('#vm-lunar-leap');
        return el instanceof HTMLInputElement && el.disabled;
      },
      null,
      { timeout: 6_000 },
    );
    assert.equal(await leapCheckbox.isChecked(), false);

    await fillInput(page, '#vm-day', '15');
    await page.locator('#vm-date-error').waitFor({ state: 'detached' });

    // 2) Unknown birth hour -> current wizard and general reading without inventing an hour
    await page.getByRole('button', { name: 'Hoàn toàn không nhớ giờ sinh' }).click();
    await verifyUnknownHour(page, { checkTheme: true });

    // 3) Edit birth time -> Đọc Dễ Hiểu -> twelve palaces, including Mệnh Vô Chính Diệu.
    await page.getByTestId('studio-profile-trigger').click();
    await page.getByRole('button', { name: 'Sửa ngày giờ sinh', exact: true }).click();
    await page.locator('#vm-day').waitFor({ state: 'visible' });
    await assertNoDefaultJargon(page, 'desktop:reedit-step1');
    await page.getByRole('button', { name: 'Dương lịch', exact: true }).click();
    await page.getByRole('button', { name: 'Giờ chính xác' }).click();
    await fillInput(page, '#vm-year', '1992');
    await fillInput(page, '#vm-month', '3');
    await fillInput(page, '#vm-day', '9');
    await fillInput(page, '#vm-hour', '10');
    await fillInput(page, '#vm-minute', '0');

    await page.getByRole('button', { name: 'Lập lá số', exact: true }).first().click();
    await waitForExactReading(page);

    // Current default reading
    await assertNoDefaultJargon(page, 'desktop:bat-mach');
    await assertStateLayoutAndAxe(page, 'desktop:bat-mach');

    // Tab 2 Lá Số 12 Cung
    const screenGrid = await openStudioBoard(page);
    const palaceCells = screenGrid.locator('.laso-palace[role="button"]');
    await palaceCells.first().waitFor({ state: 'visible' });
    assert.equal(await palaceCells.count(), 12);

    const menhCell = screenGrid.locator('.laso-palace.menh-palace');
    const menhText = (await menhCell.textContent()) ?? '';
    assert.ok(menhText.includes('Vô Chính Diệu'));
    assert.equal(await menhCell.locator('.laso-borrowed-row').count(), 0, 'Borrowed stars are not shown by default');

    for (let idx = 0; idx < 12; idx++) {
      const cell = palaceCells.nth(idx);
      const isMenh = await cell.evaluate((el) => el.classList.contains('menh-palace'));
      await cell.click();
      const sightlines = screenGrid.getByTestId('laso-sightlines');
      const sightlinePaths = sightlines.locator('path');
      assert.equal(await sightlinePaths.count(), 5);
      const branch = ORDERED_GRID_BRANCHES[idx];
      // Lines now terminate on the inner perimeter rather than on text inside the cells.
      const anchor = branchCenterCoords;
      const [sx, sy] = anchor(branch);
      const [t1x, t1y] = anchor((branch + 4) % 12);
      const [t2x, t2y] = anchor((branch + 8) % 12);
      const [xx, xy] = anchor((branch + 6) % 12);
      const [nx, ny] = anchor((13 - branch) % 12);
      assert.equal(await sightlinePaths.nth(0).getAttribute('d'), `M ${sx} ${sy} L ${t1x} ${t1y}`);
      assert.equal(await sightlinePaths.nth(1).getAttribute('d'), `M ${sx} ${sy} L ${t2x} ${t2y}`);
      assert.equal(await sightlinePaths.nth(2).getAttribute('d'), `M ${t1x} ${t1y} L ${t2x} ${t2y}`);
      assert.equal(await sightlinePaths.nth(3).getAttribute('d'), `M ${sx} ${sy} L ${xx} ${xy}`);
      assert.equal(await sightlines.locator('[data-sightline="xung-chieu"]').getAttribute('stroke'), 'var(--sightline-xung-stroke)');
      assert.equal(await sightlines.locator('[data-sightline="nhi-hop"]').getAttribute('d'), 'M ' + sx + ' ' + sy + ' L ' + nx + ' ' + ny);

      const drawer = page.getByTestId('palace-dual-sheet');
      await drawer.waitFor({ state: 'visible' });
      if (isMenh) {
        const scholarly = drawer.getByTestId('palace-scholarly-layer');
        assert.equal(await scholarly.count(), 0, 'Scholarly details start collapsed');
        await drawer.getByTestId('palace-scholarly-toggle').click();
        const majorStars = scholarly.locator('section').filter({
          has: page.getByRole('heading', { name: 'Chính Tinh Tọa Thủ', exact: true }),
        });
        await majorStars.getByText(/Mượn Chính tinh đối cung/).waitFor({ state: 'visible', timeout: 8_000 });
        await majorStars.getByText(/^Thiên Cơ(?:\s*\([^)]+\))?$/).first().waitFor({ state: 'visible', timeout: 8_000 });
        await majorStars.getByText(/^Thiên Lương(?:\s*\([^)]+\))?$/).first().waitFor({ state: 'visible', timeout: 8_000 });
        assert.ok(await scholarly.getByText(/TUẦN TRUNG|TRIỆT LỘ/).count() > 0, 'Mệnh must disclose its Tuần/Triệt marker');
        await drawer.getByTestId('palace-scholarly-toggle').click();
        await scholarly.waitFor({ state: 'detached' });
        console.log('[vanmenh-e2e] Desktop exact-hour chart and Vô Chính Diệu disclosure: PASS');
        await assertStateLayoutAndAxe(page, 'desktop:selected-palace-drawer-vcd');
      }
      await page.getByRole('button', { name: 'Đóng ngăn giải nghĩa cung' }).click();
      await drawer.waitFor({ state: 'detached' });
    }
    await assertNoDefaultJargon(page, 'desktop:la-so');
    await assertStateLayoutAndAxe(page, 'desktop:la-so');

    // Legacy views (sau-chuong, chuyen-gia) redirect safely to Style A Luận giải.
    await openLegacyReading(page, 'sau-chuong');
    await waitForExactReading(page);
    const firstProse = visibleScreenLocator(page, '.vm-plain-prose').first();
    await firstProse.waitFor({ state: 'visible' });
    const proseMetrics = await firstProse.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontSizePx: parseFloat(cs.fontSize), lineHeightPx: parseFloat(cs.lineHeight) };
    });
    assert.ok(proseMetrics.fontSizePx >= 17, 'Style A reading prose must be at least 17px at default size: ' + JSON.stringify(proseMetrics));
    assert.ok(proseMetrics.lineHeightPx / proseMetrics.fontSizePx >= 1.75, 'Style A reading prose needs comfortable line height (>= 1.75): ' + JSON.stringify(proseMetrics));
    assert.ok((await page.getByTestId('plain-reading-view').locator('details').count()) <= 6, 'Style A must emit <= 6 provenance drawers');
    console.log('[vanmenh-e2e] Desktop Style A typography & legacy redirect: PASS (' + proseMetrics.fontSizePx + ' px)');
    await assertNoDefaultJargon(page, 'desktop:style-a-reading');

    // Legacy chuyen-gia redirects safely to Luận giải; hoi-chuyen-gia opens live ExpertQaTab.
    await openLegacyReading(page, 'chuyen-gia');
    await waitForExactReading(page);
    await assertStateLayoutAndAxe(page, 'desktop:legacy-redirect-plain');

    await openLegacyReading(page, 'hoi-chuyen-gia');
    await page.locator('#vm-expert-question-input').waitFor({ state: 'visible', timeout: 12_000 });
    await assertStateLayoutAndAxe(page, 'desktop:hoi-chuyen-gia');

    // Web v1: Dev ?xray=1 unlocks Scholarly X-Ray Drawer
    const xrayDrawer = await openStudioXRay(page);
    const xrayText = (await xrayDrawer.textContent()) ?? '';
    assert.ok(xrayText.includes('SHA-256'));
    await assertStateLayoutAndAxe(page, 'desktop:scholarly-xray-drawer');
    await page.keyboard.press('Escape');
    await xrayDrawer.waitFor({ state: 'detached' });

    // Standalone Bát Tự through Studio tools (Web v1 hides Lục Hào tab)
    await verifyStandaloneBazi(page);
    await assertStateLayoutAndAxe(page, 'desktop:bazi-standalone');

    await page.getByTestId('studio-tier-plain-btn').click();
    await waitForExactReading(page);
    await assertNoDefaultJargon(page, 'desktop:utilities');
    await verifyStudioUtilities(page, 'desktop:tien-ich-light');

    await setTheme(page, 'son-mai');
    await assertThemeApplied(page, 'son-mai');
    await verifyStudioUtilities(page, 'desktop:tien-ich-dark');
    await setTheme(page, 'hoang-giay');
    console.log('[vanmenh-e2e] Desktop Studio settings and attribution in both themes: PASS');

    // Web v1: Poster PNG, Share link, Copy AI Prompt, and public X-Ray are intentionally hidden on default board; In A4 stays visible.
    const cleanBoardUrl = new URL(page.url());
    cleanBoardUrl.searchParams.delete('xray');
    await page.goto(cleanBoardUrl.toString(), { waitUntil: 'networkidle' });
    await openStudioBoard(page);
    assert.equal(await page.getByTestId('toolbar-poster-btn').count(), 0, 'Web v1 hides Poster PNG button');
    assert.equal(await page.getByTestId('toolbar-share-btn').count(), 0, 'Web v1 hides Share button');
    await page.getByTestId('chart-customize-trigger').click();
    await page.getByTestId('toolbar-print-btn').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('toolbar-xray-btn').count(), 0, 'Web v1 hides public X-Ray button without ?xray=1');
    await page.keyboard.press('Escape');
    console.log('[vanmenh-e2e] Desktop Web v1 7-surface board hygiene: PASS');

    // 6b) User demo profile (Minh Quân 02/09/2006 01:30 Đà Nẵng -> Hà Nội)
    const userRefPage = await context.newPage();
    attachPageTelemetry(userRefPage);
    await userRefPage.goto(
      `${baseUrl}/#name=Minh+Qu%C3%A2n&g=male&y=2006&m=9&d=2&h=1&min=30&calin=solar&ly=1968&lm=4&ld=19&hmode=EXACT_TIME&twin=SANG&loc=%C4%90%C3%A0+N%E1%BA%B5ng&dest=H%C3%A0+N%E1%BB%99i&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=1&step=3`,
      { waitUntil: 'networkidle' },
    );
    await waitForExactReading(userRefPage);
    const cleanedHash = await userRefPage.evaluate(() => window.location.hash);
    assert.equal(cleanedHash.includes('ly=1968'), false);
    const userRefGrid = await openStudioBoard(userRefPage);
    const menhCellRef = (await userRefGrid.locator('.laso-palace.menh-palace').textContent()) ?? '';
    assert.ok(menhCellRef.includes('Mùi'));
    await userRefPage.close();
    void tmpDir;

    assertClean('desktop');
  } finally {
    await context.close();
  }
}

async function runMobileSuite(browser, target) {
  const { context, attachPageTelemetry, assertClean } = await createLegacyContext(
    browser,
    target,
    { viewport: { width: 375, height: 812 }, hasTouch: true },
  );
  const page = await context.newPage();
  attachPageTelemetry(page);
  const baseUrl = target.targetUrl;

  try {
    await openApp(page, baseUrl);
    await waitForLoadedFonts(page);
    const mobileHeaderBox = await page.locator('header.vm-clean-header').boundingBox();
    assert.ok(mobileHeaderBox && mobileHeaderBox.height <= 120);
    await page.locator('h1').first().waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Lập lá số của bạn/i }).first().waitFor({ state: 'visible' });
    await assertNoDefaultJargon(page, 'mobile:landing');
    await assertStateLayoutAndAxe(page, 'mobile:landing-light');

    await setTheme(page, 'son-mai');
    await assertThemeApplied(page, 'son-mai');
    await assertStateLayoutAndAxe(page, 'mobile:landing-dark');

    await ensureLandingBirthFormOpen(page);
    await page.locator('[data-testid="birth-profile-onboarding-card"]').waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(page, 'mobile:landing-inline-form-dark');

    await fillInput(page, '#vm-day', '15');
    await fillInput(page, '#vm-month', '8');
    await fillInput(page, '#vm-year', '1995');
    await page.getByRole('button', { name: 'Hoàn toàn không nhớ giờ sinh' }).click();
    await verifyUnknownHour(page, { mobile: true });

    // The next scenario starts from a fresh birth form, not an inferred hour.
    await openApp(page, baseUrl);
    await ensureLandingBirthFormOpen(page);
    await page.getByRole('button', { name: 'Giờ chính xác' }).click();
    await fillInput(page, '#vm-year', '1992');
    await fillInput(page, '#vm-month', '3');
    await fillInput(page, '#vm-day', '9');
    await fillInput(page, '#vm-hour', '10');
    await fillInput(page, '#vm-minute', '0');
    await page.getByRole('button', { name: 'Lập lá số', exact: true }).first().click();
    await waitForExactReading(page);
    await assertNoDefaultJargon(page, 'mobile:bat-mach');
    await assertStateLayoutAndAxe(page, 'mobile:bat-mach-dark');

    const mobileGrid = await openStudioBoard(page, { mobile: true });
    assert.equal(await mobileGrid.locator('.laso-palace[role="button"]').count(), 12);
    await assertStateLayoutAndAxe(page, 'mobile:la-so-4x4-dark');

    const drawerLocator = page.getByTestId('mobile-palace-vaul-drawer');
    assert.equal(await drawerLocator.count(), 0);
    await mobileGrid.locator('.laso-palace.menh-palace').click();
    await drawerLocator.waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(page, 'mobile:selected-palace-drawer-dark');
    await page.getByRole('button', { name: 'Đóng ngăn giải nghĩa cung' }).click();
    await drawerLocator.waitFor({ state: 'detached' });

    await page.getByRole('group', { name: 'Chế độ xem Lá Số trên điện thoại' })
      .getByRole('button', { name: 'Thẻ Cung', exact: true }).click();
    const deckHeader = page.locator('.vm-mobile-deck-visible').getByText(/^Địa Bàn · Cung /);
    await deckHeader.waitFor({ state: 'visible' });
    const initialHeader = (await deckHeader.textContent()) ?? '';

    await page.getByRole('button', { name: 'Cung tiếp' }).click();
    assert.notEqual((await deckHeader.textContent()) ?? '', initialHeader);
    assert.equal(await drawerLocator.count(), 0);

    await page.getByRole('button', { name: 'Cung trước' }).click();
    assert.equal((await deckHeader.textContent()) ?? '', initialHeader);
    await assertStateLayoutAndAxe(page, 'mobile:la-so-deck-dark');

    const detailBtn = visibleScreenLocator(page, '.vm-mobile-palace-card button')
      .filter({ hasText: /Xem chi tiết Cung/i })
      .first();
    await detailBtn.click();
    await drawerLocator.waitFor({ state: 'visible' });
    await page.getByRole('button', { name: 'Đóng ngăn giải nghĩa cung' }).click();
    await drawerLocator.waitFor({ state: 'detached' });

    await verifyStandaloneBazi(page, true);
    await assertStateLayoutAndAxe(page, 'mobile:bazi-standalone-dark');

    await page.getByTestId('studio-mobile-nav').getByRole('tab', { name: 'Luận giải', exact: true }).click();
    await waitForExactReading(page);
    await verifyStudioUtilities(page, 'mobile:tien-ich-dark');

    await setTheme(page, 'hoang-giay');
    await assertThemeApplied(page, 'hoang-giay');

    await page.keyboard.press('Escape');
    const xrayDrawer = await openStudioXRay(page, true);
    await assertStateLayoutAndAxe(page, 'mobile:scholarly-xray-drawer-light');
    await page.keyboard.press('Escape');
    await xrayDrawer.waitFor({ state: 'detached' });

    assertClean('mobile');
  } finally {
    await context.close();
  }
}

async function runReducedMotionSuite(browser, target) {
  const { context, attachPageTelemetry, assertClean } = await createLegacyContext(
    browser,
    target,
    { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' },
  );
  const page = await context.newPage();
  attachPageTelemetry(page);

  try {
    await openApp(page, `${target.targetUrl}/${DEMO_PROFILE_HASH}`);
    const matchesReduced = await page.evaluate(
      () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    );
    assert.equal(matchesReduced, true);
    await assertStateLayoutAndAxe(page, 'reduced-motion:bat-mach');

    const reducedGrid = await openStudioBoard(page);
    await reducedGrid.locator('.laso-palace.menh-palace').click();
    await page.getByTestId('palace-dual-sheet').waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(page, 'reduced-motion:drawer');
    await page.getByRole('button', { name: 'Đóng ngăn giải nghĩa cung' }).click();

    assertClean('reduced-motion');
  } finally {
    await context.close();
  }
}

async function main() {
  const rawArgv = process.argv.slice(2);
  const rectificationOnly = rawArgv.includes('--rectification-only');
  const opts = parseTiersArgs(rawArgv.filter((arg) => arg !== '--rectification-only'));
  if (opts.help) {
    printUsage();
    return;
  }

  const delegates = opts.list || opts.json || opts.tierFiltered || opts.serverExplicit || opts.v2Only;
  if (rectificationOnly && (delegates || opts.v2)) {
    throw new Error('--rectification-only cannot be combined with tier runner modes');
  }
  if (delegates) {
    await runTiersCli(rawArgv, opts.v2Only ? 'vanmenh-e2e-v2' : 'vanmenh-e2e-tiers');
    return;
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vanmenh-e2e-core-'));
  let target = null;
  let browser = null;

  try {
    target = await resolveTarget({ url: opts.url, port: opts.port });
    console.log(
      target.isLiveUrl
        ? `[vanmenh-e2e] Targeting live URL ${target.targetUrl}...`
        : `[vanmenh-e2e] Started serve-e2e.mjs at ${target.targetUrl}...`,
    );

    if (!target.isLiveUrl && !opts.skipBundle) {
      const bundleSummary = assertBuiltBundleSecurity();
      console.log(`[vanmenh-e2e] Bundle security gate: PASS (${JSON.stringify(bundleSummary.indexSizes)})`);
    }

    await assertApiContractAndHeaders(target.targetUrl, {
      testRateLimit: !target.isLiveUrl || opts.testRateLimit,
      isLiveUrl: target.isLiveUrl,
    });
    console.log('[vanmenh-e2e] 10-route /api/* + /skill.md + /llms.txt security headers gate: PASS');

    const executablePath = resolveChromiumExecutable();
    browser = await chromium.launch({
      headless: !opts.headed,
      ...(executablePath ? { executablePath } : {}),
    });

    if (rectificationOnly) {
      await runRectificationOnly(browser, target);
      console.log('[vanmenh-e2e] RECTIFICATION GATES PASSED (not the full E2E suite)');
      return;
    }

    await runDesktopSuite(browser, target, tmpDir);
    console.log('[vanmenh-e2e] Desktop 1440×900 Studio suite: PASS');

    await runMobileSuite(browser, target);
    console.log('[vanmenh-e2e] Mobile 375×812 Studio suite: PASS');

    await runReducedMotionSuite(browser, target);
    console.log('[vanmenh-e2e] prefers-reduced-motion suite: PASS');

    console.log('[vanmenh-e2e] ALL V1 E2E GATES PASSED');
  } finally {
    try {
      await browser?.close();
    } catch {
      // Ignore browser close failure during teardown
    }
    killProcessTree(target?.serverProc);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  if (opts.v2) {
    console.log('[vanmenh-e2e] Running V2 Cloud Loop opaque-box suite (--v2)...');
    const v2Flag =
      opts.v2Milestones.size > 0
        ? `--v2-only=${Array.from(opts.v2Milestones).join(',')}`
        : '--v2-only';
    const tierArgs = [
      v2Flag,
      ...(opts.url ? ['--url', opts.url] : []),
      ...(opts.port ? ['--port', String(opts.port)] : []),
      ...(opts.headed ? ['--headed'] : []),
      ...(opts.testRateLimit ? ['--test-rate-limit'] : []),
      ...(opts.skipBundle ? ['--skip-bundle'] : []),
    ];
    await runTiersCli(tierArgs, 'vanmenh-e2e-v2');
  }
}

main().catch((err) => {
  console.error('[vanmenh-e2e] FAILED:', err);
  process.exit(1);
});
