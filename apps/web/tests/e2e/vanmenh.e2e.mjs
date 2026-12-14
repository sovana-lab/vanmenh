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
  toggleSacredAudio,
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

// The wizard no longer locks an inferred hour after answering questions.
async function verifyUnknownHour(page, { mobile = false, checkTheme = false } = {}) {
  const label = mobile ? 'mobile' : 'desktop';
  assert.equal(await page.locator('#vm-hour').count(), 0, label + ': unknown-hour mode must not require an hour');
  const dateReading = await openUnknownHourReading(page);
  await assertStateLayoutAndAxe(page, label + ':date-only-before-rectification');
  await dateReading.getByRole('button', { name: 'Thử tìm giờ sinh', exact: true }).click();

  const section = page.locator('section[aria-labelledby="step2-question-heading"]');
  const heading = section.getByRole('heading', { level: 2 });
  const options = section.locator('button.vm-hour-option');
  const confirmExact = section.getByRole('button', { name: 'Xác nhận giờ sinh đã nhập', exact: true });
  const skip = section.getByRole('button', { name: 'Không nhớ / Bỏ qua', exact: true });
  const opening = await heading.innerText();
  const before = section.getByRole('status').filter({ hasText: /^Câu 1 \/ 3$/ });
  await before.waitFor({ state: 'visible' });
  const [skipResponse] = await Promise.all([
    page.waitForResponse(response => new URL(response.url()).pathname === '/api/rectification/step'),
    skip.click(),
  ]);
  assert.equal(skipResponse.status(), 200);
  const replay = skipResponse.request().postDataJSON();
  assert.deepEqual(replay.answers, []);
  assert.equal(replay.skippedQuestionIds.length, 1);
  await before.waitFor({ state: 'visible' });
  assert.notEqual(await heading.innerText(), opening);
  if (!mobile) {
    await section.getByRole('button', { name: 'Thêm mốc nhớ rõ', exact: true }).click();
    await section.getByTestId('life-event-year-input').fill('2021');
    await section.getByTestId('life-event-category-select').selectOption('RELOCATION');
    const [eventResponse] = await Promise.all([
      page.waitForResponse(response => new URL(response.url()).pathname === '/api/rectification/step'),
      section.getByTestId('life-event-add-btn').click(),
    ]);
    assert.equal((await eventResponse.json()).askedCount, 0);
    await section.getByTestId('life-event-remove-btn').click();
    await section.getByRole('button', { name: 'Quay lại', exact: true }).click();
  }
  for (let turn = 1; turn <= 3; turn++) {
    await section.getByRole('status').filter({ hasText: new RegExp('^Câu ' + turn + ' / 3$') })
      .waitFor({ state: 'visible', timeout: 12_000 });
    await options.first().waitFor({ state: 'visible', timeout: 12_000 });
    assert.equal(await confirmExact.count(), 0);
    assert.equal(/\bSHANNON\b|\bbits\b/i.test(await section.innerText()), false);
    const prompt = (await heading.innerText()).trim();
    const choices = await options.allTextContents();
    assert.ok(prompt && !CHI_LEAK_REGEX.test(prompt), label + ': question must not leak Địa Chi');
    assert.ok(choices.length > 1 && choices.every(text => text.trim() && !CHI_LEAK_REGEX.test(text.trim())),
      label + ': answers must not leak Địa Chi');
    // Prefer the neutral answer so the test exercises the inconclusive result.
    await options.last().click();
    await page.waitForFunction(previous => {
      const current = document.getElementById('step2-question-heading')?.textContent?.trim();
      return current && current !== previous;
    }, prompt, { timeout: 12_000 });
  }
  await assertNoDefaultJargon(page, label + ':rectification-checkpoint');
  await section.getByRole('button', { name: 'Xem kết quả', exact: true }).click();
  await section.getByTestId('rectification-inconclusive-notice').waitFor({ state: 'visible' });
  assert.equal(await confirmExact.count(), 0);
  const hours = section.getByTestId('toggle-12-hour-table-btn');
  const hourList = section.getByTestId('all-12-hours-accordion-body');
  assert.equal(await hours.getAttribute('aria-expanded'), 'false');
  await hourList.waitFor({ state: 'detached' });
  await hours.click();
  await hourList.waitFor({ state: 'visible' });
  assert.equal(await hours.getAttribute('aria-expanded'), 'true');
  assert.equal(await hourList.getByRole('button', { name: /^Dùng giờ / }).count(), 12);
  await hours.click();
  await hourList.waitFor({ state: 'detached' });
  assert.equal(await hours.getAttribute('aria-expanded'), 'false');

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

  await section.getByRole('button', { name: 'Đọc phần chung', exact: true }).click();
  const reading = page.getByTestId('plain-reading-view');
  await reading.waitFor({ state: 'visible', timeout: 12_000 });
  const navigation = page.getByTestId('studio-mobile-nav');
  await (mobile ? navigation.getByRole('tab', { name: '12 Cung', exact: true })
    : page.getByTestId('studio-tier-board-btn')).click();
  await page.getByRole('heading', { name: /Chưa hiển thị toàn bàn 12 cung khi giờ sinh chưa được xác nhận/ })
    .waitFor({ state: 'visible', timeout: 12_000 });
  assert.equal(await page.getByTestId('astrolabe-grid').count(), 0, label + ': general reading must leave the hour unlocked');
  await (mobile ? navigation.getByRole('tab', { name: 'Dễ hiểu', exact: true })
    : page.getByTestId('studio-tier-plain-btn')).click();
  await reading.waitFor({ state: 'visible' });
  console.log('[vanmenh-e2e] ' + label + ' unknown-hour behavior: PASS (3 answers, manual table, no inferred lock)');
  if (failures.length) throw new AggregateError(failures, label + ': rectification layout or Axe gate failed');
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
  const menu = page.getByRole('dialog').filter({ hasText: 'Công cụ mở rộng' });
  await menu.getByRole('button', { name }).click({ timeout: 10_000 });
}

async function openStudioXRay(page, mobile = false) {
  await openStudioBoard(page, { mobile });
  await page.getByTestId('chart-customize-trigger').click();
  await page.getByTestId('toolbar-xray-btn').click();
  const drawer = page.locator('aside.vm-xray-drawer[role="dialog"]');
  await drawer.waitFor({ state: 'visible', timeout: 12_000 });
  await waitForLoadedFonts(page, { requireClassical: true });
  return drawer;
}

async function castSixLines(page, mobile = false) {
  await openStudioTool(page, /^Bát Tự & Lục Hào/, mobile);
  const castTab = page.getByRole('tab', { name: 'Gieo Quẻ Chu Dịch', exact: true });
  await castTab.click();
  await page.getByRole('button', { name: 'Gieo nhanh cả 6 hào', exact: true }).click();
  const cinema = page.getByRole('dialog', { name: 'Nghi lễ gieo 3 đồng xu 3D', exact: true });
  await cinema.waitFor({ state: 'visible' });
  await cinema.getByText('Đã khai mở trọn 6 hào đồng cổ', { exact: false }).waitFor({ state: 'visible' });
  await cinema.getByRole('button', { name: 'Xem luận giải quẻ', exact: true }).click();
  await cinema.waitFor({ state: 'hidden' });
  const table = page.getByRole('region', {
    name: mobile ? 'Bảng 6 Hào Chu Dịch trên di động' : 'Bảng 6 Hào Chu Dịch', exact: true,
  });
  await table.waitFor({ state: 'visible', timeout: 15_000 });
  await page.getByText('Phương thức: Gieo 3 Đồng Xu (6 Hào)', { exact: true }).waitFor({ state: 'visible' });
  const lines = mobile ? table.getByText(/^Hào [1-6]$/) : table.locator('tbody tr');
  assert.equal(await lines.count(), 6);
  console.log(`[vanmenh-e2e] ${mobile ? 'Mobile' : 'Desktop'} Lục Hào quick cast and six-line table: PASS`);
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

    // 0) Post-V5 Clean Paper Sanctuary Landing + Hero + Global Light/Dark + Audio
    await page.locator('header.vm-clean-header').waitFor({ state: 'visible' });
    await page.locator('h1').first().waitFor({ state: 'visible' });
    await page.locator('[data-testid="birth-profile-onboarding-card"]').waitFor({ state: 'visible' });
    assert.equal(await page.locator('[data-testid="sacred-sanctuary-webgl"]').count(), 0);
    assert.equal(await page.locator('[data-testid="sacred-sanctuary-fallback-2d"]').count(), 0);

    const [soundtrackRequest] = await Promise.all([
      page.waitForEvent('requestfinished', {
        predicate: (request) => request.resourceType() === 'media' &&
          request.url() === new URL('/audio/co-cam.mp3', baseUrl).href,
      }),
      toggleSacredAudio(page, true),
    ]);
    assert.ok([200, 206].includes((await soundtrackRequest.response())?.status()));
    await toggleSacredAudio(page, false);

    await assertThemeApplied(page, 'son-mai');
    await setTheme(page, 'hoang-giay');
    await assertThemeApplied(page, 'hoang-giay');
    await assertNoDefaultJargon(page, 'desktop:landing-hoang-giay');
    await assertStateLayoutAndAxe(page, 'desktop:landing-hoang-giay');

    await setTheme(page, 'son-mai');
    await assertThemeApplied(page, 'son-mai');
    await assertStateLayoutAndAxe(page, 'desktop:landing-son-mai');
    await setTheme(page, 'hoang-giay');

    // Step 1 Birth Form above the fold & clean initial state
    await page.locator('#step1-form-heading').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#vm-fullname').inputValue(), '', 'Initial #vm-fullname must be clean/empty');
    assert.equal(await page.locator('#vm-year').inputValue(), '', 'Initial #vm-year must be clean/empty');
    const desktopFormBox = await page.locator('#step1-form-heading').boundingBox();
    assert.ok(
      desktopFormBox && desktopFormBox.y < 812,
      `Desktop Step 1 birth form must start above the fold (<812), got y=${desktopFormBox?.y}`,
    );
    const desktopPrimaryCtaBox = await page
      .getByRole('button', { name: 'Lập lá số', exact: true })
      .boundingBox();
    assert.ok(
      desktopPrimaryCtaBox && desktopPrimaryCtaBox.y + desktopPrimaryCtaBox.height < 900,
      `Desktop Step 1 primary CTA bottom must be < 900; measured ${desktopPrimaryCtaBox ? (desktopPrimaryCtaBox.y + desktopPrimaryCtaBox.height).toFixed(1) : 'missing'}px`,
    );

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
      assert.equal(await sightlines.locator('[data-sightline="xung-chieu"]').getAttribute('stroke'), 'var(--jade-ink)');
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

    // Current Studio tool: 6 Chương Sâu + Typography + Scholarly X-Ray Drawer
    await openStudioTool(page, /^Đọc 6 Chương Sâu/);
    const firstProse = visibleScreenLocator(page, '.vm-reading-prose').first();
    await firstProse.waitFor({ state: 'visible' });
    const proseMetrics = await firstProse.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontSizePx: parseFloat(cs.fontSize), lineHeightPx: parseFloat(cs.lineHeight) };
    });
    assert.ok(proseMetrics.fontSizePx >= 16, 'Focused chapter prose must be at least 16px at the default size: ' + JSON.stringify(proseMetrics));
    assert.ok(proseMetrics.lineHeightPx / proseMetrics.fontSizePx >= 1.7, 'Focused chapter prose needs a line height of at least 1.7');
    console.log('[vanmenh-e2e] Desktop focused chapter typography: PASS (' + proseMetrics.fontSizePx + ' px)');
    await assertNoDefaultJargon(page, 'desktop:chuyen-gia');

    const xrayDrawer = await openStudioXRay(page);
    const xrayText = (await xrayDrawer.textContent()) ?? '';
    assert.ok(xrayText.includes('SHA-256'));
    assert.ok((await xrayDrawer.locator('[lang="zh-Hant"]').count()) >= 1);
    assert.ok((await xrayDrawer.locator('em').count()) >= 1);
    assert.match(xrayText, /\d+\.\d{3}%/);
    await assertStateLayoutAndAxe(page, 'desktop:scholarly-xray-drawer');
    await page.keyboard.press('Escape');
    await xrayDrawer.waitFor({ state: 'detached' });

    // Tab 4 Hỏi Chuyên Gia
    await openStudioTool(page, /^Hỏi Chuyên Gia/);
    await fillInput(page, '#vm-expert-question-input', 'Công danh năm 2027 nên chuyển hướng thế nào?');
    await page.getByRole('button', { name: 'Xem luận giải', exact: true }).click();
    await visibleScreenLocator(page, 'article.vm-qa-answer-sheet').waitFor({
      state: 'visible',
      timeout: 12_000,
    });
    await assertStateLayoutAndAxe(page, 'desktop:hoi-chuyen-gia');
    const inlineTerm = page.locator('.vm-qa-answer-sheet').getByRole('button', { name: /^Giải thích thuật ngữ/ }).first();
    await inlineTerm.click();
    const inlineDefinition = page.getByRole('dialog');
    await inlineDefinition.waitFor({ state: 'visible' });
    assert.ok((await inlineDefinition.innerText()).trim().length > 20);
    await page.keyboard.press('Escape');
    await inlineDefinition.waitFor({ state: 'hidden' });
    console.log('[vanmenh-e2e] Desktop Q&A answer and inline glossary: PASS');

    // Lục Hào through Studio tools; verify the current utility menu remains non-commercial.
    await castSixLines(page);
    await assertStateLayoutAndAxe(page, 'desktop:bazi-liuyao');

    await page.getByTestId('studio-tier-plain-btn').click();
    await waitForExactReading(page);
    await assertNoDefaultJargon(page, 'desktop:utilities');
    await verifyStudioUtilities(page, 'desktop:tien-ich-light');

    await setTheme(page, 'son-mai');
    await assertThemeApplied(page, 'son-mai');
    await verifyStudioUtilities(page, 'desktop:tien-ich-dark');
    await setTheme(page, 'hoang-giay');
    console.log('[vanmenh-e2e] Desktop Studio settings and attribution in both themes: PASS');

    // Current share dialog must strip the display name when copying the chart link.
    await openStudioBoard(page);
    await page.getByTestId('toolbar-share-btn').click();
    const share = page.getByTestId('share-chart-dialog');
    await share.getByTestId('share-mask-name-checkbox').check();
    await share.getByTestId('share-copy-url-btn').click();
    await share.getByRole('button', { name: 'Đã sao chép liên kết', exact: true }).waitFor({ state: 'visible' });
    const sharedUrl = await page.evaluate(() => navigator.clipboard.readText());
    const sharedLink = new URL(sharedUrl);
    const sharedParams = new URLSearchParams(sharedLink.hash.slice(1));
    assert.equal(sharedLink.origin, new URL(baseUrl).origin);
    assert.equal(sharedParams.get('mask'), '1');
    assert.equal(sharedParams.get('name'), 'Ẩn danh');
    await page.keyboard.press('Escape');
    await share.waitFor({ state: 'hidden' });

    const sharedPage = await context.newPage();
    attachPageTelemetry(sharedPage);
    await sharedPage.goto(sharedUrl, { waitUntil: 'networkidle' });
    // The link preserves the view in which it was copied: Toàn bàn, not Dễ hiểu.
    const sharedBoard = sharedPage.getByTestId('astrolabe-grid');
    await sharedBoard.waitFor({ state: 'visible', timeout: 12_000 });
    assert.equal(await sharedBoard.locator('.laso-palace').count(), 12);
    assert.match(await sharedPage.getByTestId('studio-topbar-title').innerText(), /ẩn danh/i);
    await sharedPage.close();
    console.log('[vanmenh-e2e] Desktop masked share link preserves the chart view: PASS');

    // 6b) User demo profile (Nguyễn Thanh Thế 31/08/2006 01:45 Thái Bình -> Hà Nội)
    const userRefPage = await context.newPage();
    attachPageTelemetry(userRefPage);
    await userRefPage.goto(
      `${baseUrl}/#name=Nguy%E1%BB%85n+Thanh+Th%E1%BA%BF+&g=male&y=2006&m=8&d=31&h=1&min=45&calin=solar&ly=1968&lm=4&ld=19&hmode=EXACT_TIME&twin=SANG&loc=Th%C3%A1i+B%C3%ACnh&dest=H%C3%A0+N%E1%BB%99i&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=1&step=3`,
      { waitUntil: 'networkidle' },
    );
    await waitForExactReading(userRefPage);
    const cleanedHash = await userRefPage.evaluate(() => window.location.hash);
    assert.equal(cleanedHash.includes('ly=1968'), false);
    const userRefGrid = await openStudioBoard(userRefPage);
    const menhCellRef = (await userRefGrid.locator('.laso-palace.menh-palace').textContent()) ?? '';
    assert.ok(menhCellRef.includes('Mùi'));
    await userRefPage.close();

    // 7) Offline 3200x2400 PNG Poster Export
    await page.getByTestId('toolbar-poster-btn').click();
    const posterDialog = page.getByRole('dialog', { name: /lưu.*ảnh|poster/i });
    await posterDialog.waitFor({ state: 'visible', timeout: 12_000 });
    const preview = posterDialog.getByTestId('poster-svg-preview-img');
    await preview.waitFor({ state: 'visible' });
    await preview.evaluate((img) => img.decode());
    await assertStateLayoutAndAxe(page, 'desktop:poster-modal');

    const maskCheckbox = posterDialog.getByLabel('Ẩn họ tên & ngày sinh gốc trên ảnh');
    await maskCheckbox.check();
    const [svgDownload] = await Promise.all([
      page.waitForEvent('download'),
      posterDialog.getByRole('button', { name: 'Tải file in khổ lớn (.SVG)' }).click(),
    ]);
    const svgPath = path.join(tmpDir, svgDownload.suggestedFilename());
    await svgDownload.saveAs(svgPath);
    assert.match(svgDownload.suggestedFilename(), /^van-menh-an-danh-.*\.svg$/);
    const maskedSvgText = fs.readFileSync(svgPath, 'utf8');
    assert.match(maskedSvgText, /viewBox="0 0 1600 1200"/);
    assert.match(maskedSvgText, /hồ sơ ẩn danh/i);
    assert.match(maskedSvgText, /@font-face/);
    assert.match(maskedSvgText, /data:font\/woff2;base64,/);

    const topographicLayout = posterDialog.getByRole('button', { name: 'Bản Đồ Địa Hình & Tứ Trụ' });
    await topographicLayout.click();
    assert.equal(await topographicLayout.getAttribute('aria-pressed'), 'true');
    await topographicLayout.hover();
    await assertStateLayoutAndAxe(page, 'desktop:poster-topographic');
    await posterDialog.getByRole('button', { name: 'Lá Số 12 Cung Truyền Thống' }).click();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      posterDialog.getByRole('button', { name: 'Tải ảnh rõ nét (.PNG)' }).click(),
    ]);
    const pngPath = path.join(tmpDir, download.suggestedFilename());
    await download.saveAs(pngPath);
    const pngBytes = fs.readFileSync(pngPath);
    assert.ok(pngBytes.length > 50_000);
    assert.equal(pngBytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(pngBytes.readUInt32BE(16), 3200);
    assert.equal(pngBytes.readUInt32BE(20), 2400);

    await posterDialog.getByRole('button', { name: 'Đóng cửa sổ lưu ảnh' }).click();
    await posterDialog.waitFor({ state: 'detached' });
    console.log('[vanmenh-e2e] Desktop offline masked SVG and 3200×2400 PNG exports: PASS');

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
    await page.locator('[data-testid="birth-profile-onboarding-card"]').waitFor({ state: 'visible' });
    await assertNoDefaultJargon(page, 'mobile:landing');
    await assertStateLayoutAndAxe(page, 'mobile:landing-light');

    await setTheme(page, 'son-mai');
    await assertThemeApplied(page, 'son-mai');
    await assertStateLayoutAndAxe(page, 'mobile:landing-dark');

    await fillInput(page, '#vm-day', '15');
    await fillInput(page, '#vm-month', '8');
    await fillInput(page, '#vm-year', '1995');
    await page.getByRole('button', { name: 'Hoàn toàn không nhớ giờ sinh' }).click();
    await verifyUnknownHour(page, { mobile: true });

    // The next scenario starts from a fresh birth form, not an inferred hour.
    await openApp(page, baseUrl);
    await page.locator('#vm-day').waitFor({ state: 'visible' });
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

    await castSixLines(page, true);
    await assertStateLayoutAndAxe(page, 'mobile:bazi-liuyao-dark');

    await page.getByTestId('studio-mobile-nav').getByRole('tab', { name: 'Dễ hiểu', exact: true }).click();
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
