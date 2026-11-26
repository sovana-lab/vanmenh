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
  captureCanvasSampleHash,
  captureFallback2DActiveSector,
  CHI_LEAK_REGEX,
  copyDonateAccountAndVerify,
  createGuardedContext,
  DEMO_PROFILE_HASH,
  fillInput,
  killProcessTree,
  openApp,
  ORDERED_GRID_BRANCHES,
  resolveChromiumExecutable,
  resolveTarget,
  selectLocationCombobox,
  setTheme,
  toggleSacredAudio,
  waitForLoadedFonts,
} from './tiers/_helpers.mjs';

const BRANCH_NAMES_VI = [
  'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ',
  'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi',
];

function extractBranchFromReadout(text) {
  const m = /\((Tý|Sửu|Dần|Mão|Thìn|Tỵ|Ngọ|Mùi|Thân|Dậu|Tuất|Hợi)\)/.exec(text || '');
  return m ? BRANCH_NAMES_VI.indexOf(m[1]) : -1;
}

function printUsage() {
  console.log(`Usage: node apps/web/tests/e2e/vanmenh.e2e.mjs [options]

Options:
  --url <live_url>       Run against an already-running URL (skips local serve-e2e.mjs)
  --port <number>        Local serve-e2e port (default: ephemeral free port on 127.0.0.1)
  --headed               Run Chromium with headless: false
  --test-rate-limit      Enable HTTP 429 burst test against remote --url targets
  --skip-bundle          Skip local dist/assets bundle inspection
  --help, -h             Show this help`);
}

function parseArgs(argv) {
  const opts = {
    url: null,
    port: null,
    headed: false,
    testRateLimit: false,
    skipBundle: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--headed') {
      opts.headed = true;
    } else if (arg === '--test-rate-limit') {
      opts.testRateLimit = true;
    } else if (arg === '--skip-bundle') {
      opts.skipBundle = true;
    } else if (arg === '--url' || arg.startsWith('--url=')) {
      const val = arg.includes('=') ? arg.slice('--url='.length) : argv[++i];
      if (!val) throw new Error('--url requires a value');
      const parsed = new URL(val);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error(`Invalid --url protocol '${parsed.protocol}' (expected http: or https:)`);
      }
      opts.url = parsed.toString().replace(/\/$/, '');
    } else if (arg === '--port' || arg.startsWith('--port=')) {
      const val = arg.includes('=') ? arg.slice('--port='.length) : argv[++i];
      const v = Number(val);
      if (!Number.isInteger(v) || v <= 0 || v > 65535) {
        throw new Error(`Invalid --port value: ${val}`);
      }
      opts.port = v;
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }
  return opts;
}

async function runDesktopSuite(browser, target, tmpDir) {
  const { context, attachPageTelemetry, assertClean } = await createGuardedContext(
    browser,
    target.targetOrigin,
    { viewport: { width: 1440, height: 900 } },
  );
  const page = await context.newPage();
  attachPageTelemetry(page);
  const baseUrl = target.targetUrl;

  try {
    await openApp(page, baseUrl);
    await waitForLoadedFonts(page);

    // 0) Zero-Form 3D Threshold Entry ("Sảnh Thiên Thời") + Global Light/Dark Theme + Audio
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

    // Audio Play/Mute control on Threshold
    await toggleSacredAudio(page, true);
    await toggleSacredAudio(page, false);

    // Global Dark/Light theme on Threshold
    await assertThemeApplied(page, 'son-mai');
    await assertNoDefaultJargon(page, 'desktop:thien-thoi-son-mai');
    await assertStateLayoutAndAxe(page, 'desktop:thien-thoi-son-mai');

    await setTheme(page, 'hoang-giay');
    await assertThemeApplied(page, 'hoang-giay');
    await assertStateLayoutAndAxe(page, 'desktop:thien-thoi-hoang-giay');
    await setTheme(page, 'son-mai');

    const openCalibBtn = page.locator('#vm-open-calibration-btn');
    await openCalibBtn.waitFor({ state: 'visible' });
    const openCalibBox = await openCalibBtn.boundingBox();
    assert.ok(
      openCalibBox && openCalibBox.width >= 44 && openCalibBox.height >= 44,
      'Khai Mở Mệnh Bàn CTA must be >= 44x44px',
    );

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
      `Desktop Step 1 primary CTA bottom must be < 900`,
    );
    await assertNoDefaultJargon(page, 'desktop:step1');
    await assertStateLayoutAndAxe(page, 'desktop:step1-son-mai');
    await setTheme(page, 'hoang-giay');
    await assertStateLayoutAndAxe(page, 'desktop:step1-hoang-giay');
    await setTheme(page, 'son-mai');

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
    assert.ok(
      acMetrics.overflowY === 'auto' || acMetrics.overflowY === 'scroll',
      `Autocomplete list must be scrollable, got overflowY=${acMetrics.overflowY}`,
    );
    assert.ok(
      acMetrics.scrollW <= acMetrics.clientW + 1,
      `Autocomplete horizontal overflow: ${acMetrics.scrollW} > ${acMetrics.clientW}`,
    );
    assert.ok(acMetrics.padRight >= 8, `Autocomplete item needs clean right spacing, got ${acMetrics.padRight}`);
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
    assert.equal(await leapCheckbox.isDisabled(), false, 'Leap checkbox must be enabled for 1985-02');
    await leapCheckbox.check();
    assert.equal(await leapCheckbox.isChecked(), true);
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
    assert.equal(await leapCheckbox.isDisabled(), true);
    assert.equal(await leapCheckbox.isChecked(), false);

    await fillInput(page, '#vm-day', '15');
    await page.locator('#vm-date-error').waitFor({ state: 'detached' });

    // 2) Unknown birth hour -> Step 2 blind rectification (0 Địa Chi leaks, 0 SHANNON/bits)
    await page.getByRole('button', { name: 'Hoàn toàn không nhớ giờ sinh' }).click();
    assert.equal(await page.locator('#vm-hour').count(), 0);
    await page.getByRole('button', { name: /Tìm giờ sinh phù hợp/ }).click();

    await page
      .locator('#step2-question-heading')
      .getByText('Tìm Lại Giờ Sinh Qua Các Mốc Cuộc Đời')
      .waitFor({ state: 'visible' });
    await assertNoDefaultJargon(page, 'desktop:step2');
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
      assert.equal(/\bSHANNON\b|\bbits\b/i.test(secText), false);
      const promptText = ((await questionSection.locator('h3').textContent()) ?? '').trim();
      assert.equal(CHI_LEAK_REGEX.test(promptText), false);
      const prevBadge = ((await questionSection.locator('.vm-badge').first().textContent().catch(() => '')) ?? '').trim();
      const optionBtns = questionSection.locator('div[style*="flex-direction: column"] button.vm-btn');
      const optCount = await optionBtns.count();
      assert.ok(optCount >= 2);
      for (let i = 0; i < optCount; i++) {
        const optText = ((await optionBtns.nth(i).textContent()) ?? '').trim();
        assert.equal(CHI_LEAK_REGEX.test(optText), false);
      }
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
        { p: promptText, b: prevBadge },
        { timeout: 6_000 },
      );
    }

    await assertStateLayoutAndAxe(page, 'desktop:step2-son-mai');
    await setTheme(page, 'hoang-giay');
    await assertStateLayoutAndAxe(page, 'desktop:step2-hoang-giay');
    await setTheme(page, 'son-mai');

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

    // 3) Return to Step 1 -> Mệnh Vô Chính Diệu (09/03/1992 10:00) -> 3D Lá trước/Lá kế + 12 Palaces
    await page.locator('nav.vm-stepper button', { hasText: 'Ngày sinh' }).click();
    await page.getByRole('button', { name: 'Dương lịch', exact: true }).click();
    await page.getByRole('button', { name: 'Giờ chính xác' }).click();
    await fillInput(page, '#vm-year', '1992');
    await fillInput(page, '#vm-month', '3');
    await fillInput(page, '#vm-day', '9');
    await fillInput(page, '#vm-hour', '10');
    await fillInput(page, '#vm-minute', '0');

    // Optional M5 Shichen quick-selector check if present
    const shichenQuick = page.locator('[data-testid="shichen-selector"] button, [aria-label*="Chọn giờ Can Chi" i] button');
    if ((await shichenQuick.count()) > 0) {
      assert.ok((await shichenQuick.count()) >= 12);
    }

    await page.getByRole('button', { name: /Xem lá số & luận giải ngay/ }).click();
    await page.locator('section.vm-exec-summary').waitFor({ state: 'visible' });

    // 3D Lá kế / Lá trước sequential rotation + pointer drag micro-interaction
    const anchorCard = page.locator('.vm-3d-viewport-anchor .vm-card').first();
    await anchorCard.waitFor({ state: 'visible' });
    const initBranch = extractBranchFromReadout(await anchorCard.innerText());
    const next3dBtn = page.getByRole('button', { name: /Xoay sang lá kế tiếp trên Kim Sách 3D|Lá kế/i }).first();
    const prev3dBtn = page.getByRole('button', { name: /Xoay sang lá trước trên Kim Sách 3D|Lá trước/i }).first();
    const canvasSnapBefore = await captureCanvasSampleHash(page);
    const fallbackBefore = canvasSnapBefore ? null : await captureFallback2DActiveSector(page);
    assert.ok(
      canvasSnapBefore || fallbackBefore,
      'Expected either WebGL canvas or 2D fallback plate before 3D rotation',
    );

    await next3dBtn.click();
    await page.waitForTimeout(260);
    assert.equal(extractBranchFromReadout(await anchorCard.innerText()), (initBranch + 1) % 12);
    await next3dBtn.click();
    await page.waitForTimeout(260);
    assert.equal(extractBranchFromReadout(await anchorCard.innerText()), (initBranch + 2) % 12);

    const canvasSnapMid = await captureCanvasSampleHash(page);
    const fallbackMid = canvasSnapMid ? null : await captureFallback2DActiveSector(page);
    if (canvasSnapBefore) {
      assert.ok(canvasSnapMid && canvasSnapMid.dataLen > 0, 'Expected WebGL canvas PNG screenshot after Lá kế');
      assert.notEqual(
        canvasSnapBefore.sha256,
        canvasSnapMid.sha256,
        'Expected WebGL canvas PNG screenshot hash to change after Lá kế rotations',
      );
    } else {
      assert.ok(fallbackMid && fallbackBefore, 'Expected 2D fallback sector before/after Lá kế');
      assert.notEqual(
        fallbackBefore.label,
        fallbackMid.label,
        'Expected 2D fallback active palace sector to change after Lá kế',
      );
    }

    await prev3dBtn.click();
    await page.waitForTimeout(260);
    assert.equal(extractBranchFromReadout(await anchorCard.innerText()), (initBranch + 1) % 12);
    await prev3dBtn.click();
    await page.waitForTimeout(260);
    assert.equal(extractBranchFromReadout(await anchorCard.innerText()), initBranch);

    const canvasSnapAfter = await captureCanvasSampleHash(page);
    const fallbackAfter = canvasSnapAfter ? null : await captureFallback2DActiveSector(page);
    if (canvasSnapMid) {
      assert.ok(canvasSnapAfter && canvasSnapAfter.dataLen > 0, 'Expected WebGL canvas PNG screenshot after Lá trước');
      assert.notEqual(
        canvasSnapMid.sha256,
        canvasSnapAfter.sha256,
        'Expected WebGL canvas PNG screenshot hash to change after Lá trước rotations',
      );
    } else {
      assert.ok(fallbackAfter && fallbackMid, 'Expected 2D fallback sector before/after Lá trước');
      assert.notEqual(
        fallbackMid.label,
        fallbackAfter.label,
        'Expected 2D fallback active palace sector to change after Lá trước',
      );
    }

    // Hover & drag gesture micro-interaction on 3D stage
    await page.mouse.move(280, 340);
    await page.mouse.down();
    await page.mouse.move(420, 340, { steps: 6 });
    await page.mouse.up();

    // Topographic 12 nodes
    const topoSvg = page.locator('svg[viewBox="0 0 640 640"]');
    await topoSvg.waitFor({ state: 'visible' });
    const topoNodes = topoSvg.locator('[role="button"]');
    assert.equal(await topoNodes.count(), 12);
    for (let idx = 0; idx < 12; idx++) {
      const node = topoNodes.nth(idx);
      const box = await node.boundingBox();
      assert.ok(box && box.width >= 44 && box.height >= 44);
      await node.click();
    }

    await page.getByRole('tab', { name: 'Lá số 12 cung' }).click();
    const palaceCells = page.locator('.laso-palace[role="button"]');
    await palaceCells.first().waitFor({ state: 'visible' });
    assert.equal(await palaceCells.count(), 12);

    const menhCell = page.locator('.laso-palace.menh-palace');
    const menhText = (await menhCell.textContent()) ?? '';
    assert.ok(menhText.includes('Vô Chính Diệu'));
    assert.ok(menhText.includes('Mượn:'));
    assert.ok(menhText.includes('Thiên Cơ') && menhText.includes('Thiên Lương'));
    assert.ok((await menhCell.locator('.tuan-triet-pill', { hasText: 'T' }).count()) >= 1);

    for (let idx = 0; idx < 12; idx++) {
      const cell = palaceCells.nth(idx);
      const isMenh = await cell.evaluate((el) => el.classList.contains('menh-palace'));
      await cell.click();
      const sightlinePaths = page.locator('.laso-grid svg[viewBox="0 0 400 400"] path');
      assert.equal(await sightlinePaths.count(), 4);
      const branch = ORDERED_GRID_BRANCHES[idx];
      const [sx, sy] = branchCenterCoords(branch);
      const [t1x, t1y] = branchCenterCoords((branch + 4) % 12);
      const [t2x, t2y] = branchCenterCoords((branch + 8) % 12);
      const [xx, xy] = branchCenterCoords((branch + 6) % 12);
      assert.equal(await sightlinePaths.nth(0).getAttribute('d'), `M ${sx} ${sy} L ${t1x} ${t1y}`);
      assert.equal(await sightlinePaths.nth(1).getAttribute('d'), `M ${sx} ${sy} L ${t2x} ${t2y}`);
      assert.equal(await sightlinePaths.nth(2).getAttribute('d'), `M ${t1x} ${t1y} L ${t2x} ${t2y}`);
      assert.equal(await sightlinePaths.nth(3).getAttribute('d'), `M ${sx} ${sy} L ${xx} ${xy}`);
      assert.equal(await sightlinePaths.nth(3).getAttribute('stroke'), 'var(--astral-gold)');

      const drawer = page.locator('aside.vm-palace-drawer[role="dialog"]');
      await drawer.waitFor({ state: 'visible' });
      if (isMenh) {
        await assertStateLayoutAndAxe(page, 'desktop:selected-palace-drawer-vcd');
      }
      await page.getByRole('button', { name: 'Đóng ngăn giải nghĩa cung' }).click();
      await drawer.waitFor({ state: 'detached' });
    }

    await assertStateLayoutAndAxe(page, 'desktop:step3-editorial-sheet');

    // 4) ExecutiveSummaryCard, MonthlyTransitTimeline, Global Light/Dark Theme & VietQR
    const execText = (await page.locator('section.vm-exec-summary').textContent()) ?? '';
    assert.ok(execText.includes('TÓM TẮT NHANH · ĐỌC TRONG 1 PHÚT'));

    const timeline = page.locator('section[aria-labelledby="monthly-transit-heading"]');
    const monthTabs = timeline.locator('[role="tab"]');
    assert.equal(await monthTabs.count(), 12);
    await monthTabs.nth(6).click();
    assert.equal(await monthTabs.nth(6).getAttribute('aria-selected'), 'true');
    await timeline.getByRole('button', { name: 'Tháng Âm lịch kế tiếp' }).click();
    assert.equal(await monthTabs.nth(7).getAttribute('aria-selected'), 'true');

    await assertNoDefaultJargon(page, 'desktop:step3');

    const firstProse = page.locator('.vm-sac-phong-prose').first();
    await firstProse.waitFor({ state: 'visible' });
    const proseMetrics = await firstProse.evaluate((el) => {
      const cs = window.getComputedStyle(el);
      return { fontSizePx: parseFloat(cs.fontSize), lineHeightPx: parseFloat(cs.lineHeight) };
    });
    assert.ok(proseMetrics.fontSizePx >= 17.5);
    assert.ok(proseMetrics.lineHeightPx / proseMetrics.fontSizePx >= 1.7);

    // Light Mode across Step 3 + Inline VietQR + Donate Modal
    await setTheme(page, 'hoang-giay');
    await assertThemeApplied(page, 'hoang-giay');
    await assertStateLayoutAndAxe(page, 'desktop:step3-hoang-giay-light');
    await assertDonateContent(page.locator('section.vm-donate-card'), 'desktop:step3-inline-donate-light');

    await page.getByTestId('donate-trigger').click();
    const donateModal = page.locator('[role="dialog"][aria-labelledby="donate-section-heading"]');
    await donateModal.waitFor({ state: 'visible' });
    await assertDonateContent(donateModal, 'desktop:footer-donate-modal-light');
    await copyDonateAccountAndVerify(page, donateModal, 'desktop:footer-donate-copy-light');
    await assertStateLayoutAndAxe(page, 'desktop:donate-modal-light');

    // Switch back to Dark Mode mid-modal and re-verify
    await setTheme(page, 'son-mai');
    await assertThemeApplied(page, 'son-mai');
    await assertDonateContent(donateModal, 'desktop:footer-donate-modal-dark');
    await assertStateLayoutAndAxe(page, 'desktop:donate-modal-dark');
    await donateModal.getByRole('button', { name: 'Đóng cửa sổ ủng hộ' }).click();
    await donateModal.waitFor({ state: 'detached' });

    // Scholarly X-Ray Drawer
    await page
      .locator('main#top')
      .getByRole('button', { name: 'Kiểm chứng Học thuật & Cổ thư gốc' })
      .first()
      .click();
    const xrayDrawer = page.locator('aside.vm-xray-drawer[role="dialog"]');
    await xrayDrawer.waitFor({ state: 'visible' });
    const xrayText = (await xrayDrawer.textContent()) ?? '';
    assert.ok(xrayText.includes('SHA-256'));
    assert.ok((await xrayDrawer.locator('[lang="zh-Hant"]').count()) >= 1);
    assert.ok((await xrayDrawer.locator('em').count()) >= 1);
    assert.match(xrayText, /\d+\.\d{3}%/);
    await assertStateLayoutAndAxe(page, 'desktop:scholarly-xray-drawer');
    await page.keyboard.press('Escape');
    await xrayDrawer.waitFor({ state: 'detached' });

    // 5) Realm V Dock Framing & Real-Time Divination (3-Coin Cast)
    await page.getByRole('button', { name: /Gieo Xu 3D/i }).click();
    const realm5Dock = page.locator('.vm-3d-viewport-anchor .vm-card').first();
    await realm5Dock.waitFor({ state: 'visible' });
    const dockBox = await realm5Dock.boundingBox();
    assert.ok(dockBox && dockBox.x >= 0 && dockBox.x + dockBox.width <= 1440, 'Realm V dock clipped');

    await page.getByRole('button', { name: /Tung 3 Xu Cảnh Hưng 3D/i }).click();
    const liuyaoTable = page.locator('[role="region"][aria-label="Bảng 6 Hào Chu Dịch"]');
    await liuyaoTable.waitFor({ state: 'visible' });
    assert.equal(await liuyaoTable.locator('tbody tr').count(), 6);
    await assertStateLayoutAndAxe(page, 'desktop:realm5-bazi-liuyao');

    await page.getByRole('button', { name: /Về Sắc Phong Tử Vi/i }).click();
    await page.locator('#sac-phong-palace-heading').waitFor({ state: 'visible' });

    // 6) #hash Privacy Sharing (maskName=true)
    await page.getByRole('button', { name: 'Chia sẻ' }).first().click();
    const sharePopover = page.locator('#vm-share-popover[role="dialog"]');
    await sharePopover.waitFor({ state: 'visible' });
    await sharePopover.getByLabel('Ẩn họ tên thật khi chia sẻ').check();
    await sharePopover.getByRole('button', { name: 'Sao chép link chia sẻ' }).click();

    const sharedUrl = await page.evaluate(() => window.location.href);
    const clipboardText = await page.evaluate(() => navigator.clipboard.readText());
    assert.equal(clipboardText, sharedUrl);
    assert.ok(new URL(sharedUrl).hash.includes('mask=1'));

    const sharedPage = await context.newPage();
    attachPageTelemetry(sharedPage);
    await sharedPage.goto(sharedUrl, { waitUntil: 'networkidle' });
    const sharedHeading = (await sharedPage.locator('#signature-visual-heading').textContent()) ?? '';
    assert.ok(sharedHeading.includes('Ẩn danh'));
    await sharedPage.close();

    // 6b) User demo profile (Nguyễn Thanh Thế 31/08/2006 01:45 Thái Bình -> Hà Nội)
    const userRefPage = await context.newPage();
    attachPageTelemetry(userRefPage);
    await userRefPage.goto(
      `${baseUrl}/#name=Nguy%E1%BB%85n+Thanh+Th%E1%BA%BF+&g=male&y=2006&m=8&d=31&h=1&min=45&calin=solar&ly=1968&lm=4&ld=19&hmode=EXACT_TIME&twin=SANG&loc=Th%C3%A1i+B%C3%ACnh&dest=H%C3%A0+N%E1%BB%99i&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=1&step=3`,
      { waitUntil: 'networkidle' },
    );
    await userRefPage.locator('#sac-phong-palace-heading').waitFor({ state: 'visible' });
    const cleanedHash = await userRefPage.evaluate(() => window.location.hash);
    assert.equal(cleanedHash.includes('ly=1968'), false);
    const menhHeadingText = (await userRefPage.locator('#sac-phong-palace-heading').textContent()) ?? '';
    assert.ok(menhHeadingText.includes('Ất Mùi'));
    await userRefPage.close();

    // 7) Offline 3200x2400 PNG Poster Export
    await page.getByRole('button', { name: 'Lưu ảnh' }).first().click();
    const posterDialog = page.locator('[role="dialog"][aria-labelledby="poster-modal-title"]');
    await posterDialog.waitFor({ state: 'visible' });
    await page.waitForFunction(() => {
      const styleEl = document.querySelector('svg[viewBox="0 0 1600 1200"] defs style');
      return Boolean(styleEl?.textContent?.includes('data:font/woff2;base64,'));
    });
    await assertStateLayoutAndAxe(page, 'desktop:retina-poster-modal');

    const maskCheckbox = posterDialog.getByLabel('Ẩn họ tên & ngày sinh gốc trên ảnh');
    await maskCheckbox.check();
    const maskedSvgText = (await posterDialog.locator('svg[viewBox="0 0 1600 1200"]').textContent()) ?? '';
    assert.ok(maskedSvgText.toLowerCase().includes('hồ sơ ẩn danh'));

    await posterDialog.getByRole('button', { name: 'Bản Đồ Địa Hình & Tứ Trụ' }).click();
    await assertStateLayoutAndAxe(page, 'desktop:retina-poster-topographic');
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

    assertClean('desktop');
  } finally {
    await context.close();
  }
}

async function runMobileSuite(browser, target) {
  const { context, attachPageTelemetry, assertClean } = await createGuardedContext(
    browser,
    target.targetOrigin,
    { viewport: { width: 375, height: 812 }, hasTouch: true },
  );
  const page = await context.newPage();
  attachPageTelemetry(page);
  const baseUrl = target.targetUrl;

  try {
    await openApp(page, baseUrl);
    await waitForLoadedFonts(page);
    const mobileHeaderBox = await page.locator('header.vm-header').boundingBox();
    assert.ok(mobileHeaderBox && mobileHeaderBox.height <= 160);
    await page.locator('section[aria-label="Không gian Thiên Thời đương lệnh"]').waitFor({ state: 'visible' });
    await assertNoDefaultJargon(page, 'mobile:thien-thoi');
    await assertStateLayoutAndAxe(page, 'mobile:thien-thoi');

    // Light Mode on Mobile Threshold -> Step 1
    await setTheme(page, 'hoang-giay');
    await assertThemeApplied(page, 'hoang-giay');
    await assertStateLayoutAndAxe(page, 'mobile:thien-thoi-light');

    await page.locator('#vm-open-calibration-btn').click();
    await page.locator('#step1-form-heading').waitFor({ state: 'visible' });
    assert.equal(await page.locator('#vm-fullname').inputValue(), '');
    assert.equal(await page.locator('#vm-year').inputValue(), '');
    await assertNoDefaultJargon(page, 'mobile:step1');
    await assertStateLayoutAndAxe(page, 'mobile:step1-light');

    await fillInput(page, '#vm-day', '15');
    await fillInput(page, '#vm-month', '8');
    await fillInput(page, '#vm-year', '1995');
    await page.getByRole('button', { name: 'Hoàn toàn không nhớ giờ sinh' }).click();
    await page.getByRole('button', { name: /Tìm giờ sinh phù hợp/ }).click();
    await page.locator('#step2-question-heading').waitFor({ state: 'visible' });
    await assertNoDefaultJargon(page, 'mobile:step2');
    await assertStateLayoutAndAxe(page, 'mobile:step2-light');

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
    assert.equal(await topoSvg.locator('[role="button"]').count(), 12);
    await assertNoDefaultJargon(page, 'mobile:step3');
    await assertStateLayoutAndAxe(page, 'mobile:step3-topographic-light');

    await page.getByRole('tab', { name: 'Lá số 12 cung' }).click();
    const deckHeader = page.locator('span.mono', { hasText: 'THẺ 12 CUNG ·' });
    await deckHeader.waitFor({ state: 'visible' });
    const initialHeader = (await deckHeader.textContent()) ?? '';
    const drawerLocator = page.locator('aside.vm-palace-drawer[role="dialog"]');
    assert.equal(await drawerLocator.count(), 0);

    await page.getByRole('button', { name: 'Cung tiếp' }).click();
    await page.waitForTimeout(350);
    assert.notEqual((await deckHeader.textContent()) ?? '', initialHeader);
    assert.equal(await drawerLocator.count(), 0);

    await page.getByRole('button', { name: 'Cung trước' }).click();
    await page.waitForTimeout(350);
    assert.equal((await deckHeader.textContent()) ?? '', initialHeader);
    assert.equal(await drawerLocator.count(), 0);

    await page.locator('[role="group"][aria-label="Chọn nhanh 12 cung"] button').nth(4).click();
    await page.waitForTimeout(350);
    assert.notEqual((await deckHeader.textContent()) ?? '', initialHeader);
    assert.equal(await drawerLocator.count(), 0);
    await assertStateLayoutAndAxe(page, 'mobile:step3-editorial-deck-light');

    const activeCard = page.locator('.mobile-palace-card').nth(4);
    const detailBtn = activeCard.locator('button', { hasText: 'Xem chi tiết Cung' });
    await detailBtn.click();
    await drawerLocator.waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(page, 'mobile:selected-palace-drawer-light');
    await page.getByRole('button', { name: 'Đóng ngăn giải nghĩa cung' }).click();
    await drawerLocator.waitFor({ state: 'detached' });

    await page.getByRole('tab', { name: 'Bát Tự & Gieo quẻ' }).click();
    await page.getByRole('button', { name: 'Gieo 3 Đồng Xu (Lục Hào)' }).click();
    await page.locator('[role="region"][aria-label="Bảng 6 Hào Chu Dịch"]').waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(page, 'mobile:step3-bazi-liuyao-light');

    await assertDonateContent(page.locator('section.vm-donate-card'), 'mobile:step3-inline-donate-light');
    await page.getByTestId('donate-trigger').click();
    const mobileDonateModal = page.locator('[role="dialog"][aria-labelledby="donate-section-heading"]');
    await mobileDonateModal.waitFor({ state: 'visible' });
    await assertDonateContent(mobileDonateModal, 'mobile:footer-donate-modal-light');
    await assertStateLayoutAndAxe(page, 'mobile:donate-modal-light');
    await mobileDonateModal.getByRole('button', { name: 'Đóng cửa sổ ủng hộ' }).click();
    await mobileDonateModal.waitFor({ state: 'detached' });

    await setTheme(page, 'son-mai');
    await assertThemeApplied(page, 'son-mai');

    await page
      .locator('main#top')
      .getByRole('button', { name: 'Kiểm chứng Học thuật & Cổ thư gốc' })
      .first()
      .click();
    const xrayDrawer = page.locator('aside.vm-xray-drawer[role="dialog"]');
    await xrayDrawer.waitFor({ state: 'visible' });
    await assertStateLayoutAndAxe(page, 'mobile:scholarly-xray-drawer-dark');
    await page.keyboard.press('Escape');
    await xrayDrawer.waitFor({ state: 'detached' });

    assertClean('mobile');
  } finally {
    await context.close();
  }
}

async function runReducedMotionSuite(browser, target) {
  const { context, attachPageTelemetry, assertClean } = await createGuardedContext(
    browser,
    target.targetOrigin,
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
    assert.equal(await page.locator('[data-testid="sacred-sanctuary-fallback-2d"]').count(), 1);
    await assertStateLayoutAndAxe(page, 'reduced-motion:demo-step3');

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
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printUsage();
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
    });
    console.log('[vanmenh-e2e] /api/* contract & security headers gate: PASS');

    const executablePath = resolveChromiumExecutable();
    browser = await chromium.launch({
      headless: !opts.headed,
      ...(executablePath ? { executablePath } : {}),
    });

    await runDesktopSuite(browser, target, tmpDir);
    console.log('[vanmenh-e2e] Desktop 1440x900 suite (Light + Dark + 3D + Audio + Autocomplete): PASS');

    await runMobileSuite(browser, target);
    console.log('[vanmenh-e2e] Mobile 375x812 suite (Light + Dark + Touch): PASS');

    await runReducedMotionSuite(browser, target);
    console.log('[vanmenh-e2e] prefers-reduced-motion suite: PASS');

    console.log('[vanmenh-e2e] ALL E2E GATES PASSED (0 offline leaks, 0 overflow, 0 Axe AA critical/serious)');
  } finally {
    try {
      await browser?.close();
    } catch {
      // Ignore browser close failure during teardown
    }
    killProcessTree(target?.serverProc);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error('[vanmenh-e2e] FAILED:', err);
  process.exit(1);
});
