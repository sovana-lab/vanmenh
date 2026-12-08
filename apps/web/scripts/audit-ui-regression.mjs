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
const requireFromWeb = createRequire(path.join(WEB_DIR, 'package.json'));
const { chromium } = requireFromWeb('playwright');
let AxeBuilder = null;
try {
  ({ default: AxeBuilder } = requireFromWeb('@axe-core/playwright'));
} catch {
  AxeBuilder = null;
}

const DEFAULT_BASE_URL = 'http://100.115.42.85:4186';
const DEFAULT_SCREENSHOT_DIR = path.join(REPO_ROOT, 'ops', 'studio-v5', 'snapshots', 'audit-ui');

const DEMO_PROFILE_HASH =
  '#name=Nguy%E1%BB%85n+Thanh+Th%E1%BA%BF&g=male&y=2006&m=8&d=31&h=1&min=45&calin=solar&hmode=EXACT_TIME&twin=SANG&loc=Th%C3%A1i+B%C3%ACnh&dest=H%C3%A0+N%E1%BB%99i&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=1&step=3&realm=tu-vi';

function parseArgs(argv) {
  let baseUrl = process.env.AUDIT_BASE_URL || DEFAULT_BASE_URL;
  let outDir = process.env.AUDIT_SCREENSHOT_DIR || DEFAULT_SCREENSHOT_DIR;
  const localServer = argv.includes('--local');
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--url' && argv[i + 1]) {
      baseUrl = argv[++i];
    } else if (arg.startsWith('--url=')) {
      baseUrl = arg.slice('--url='.length);
    } else if (arg === '--out' && argv[i + 1]) {
      outDir = argv[++i];
    } else if (arg.startsWith('--out=')) {
      outDir = arg.slice('--out='.length);
    }
  }
  return { baseUrl: baseUrl.replace(/\/$/, ''), outDir, localServer };
}

async function launchBrowser() {
  const attempts = [{ channel: 'chrome' }, { channel: 'msedge' }, {}];
  let lastError;
  for (const opts of attempts) {
    try {
      return await chromium.launch({ headless: true, ...opts });
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

async function waitForAppSettled(page) {
  await page.waitForLoadState('domcontentloaded');
  await page.evaluate(() => document.fonts?.ready).catch(() => {});
  await page.waitForTimeout(350);
}

async function assertNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  assert.ok(
    metrics.scrollWidth <= metrics.innerWidth,
    `[${label}] Horizontal overflow detected: scrollWidth=${metrics.scrollWidth} > innerWidth=${metrics.innerWidth}`,
  );
}

async function assertAllVisibleSelectsHeight(page, label) {
  const selects = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('select'))
      .filter((el) => {
        const cs = window.getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
      })
      .map((el) => ({
        id: el.id || el.getAttribute('aria-label') || 'select',
        height: Math.round(el.getBoundingClientRect().height * 10) / 10,
      }));
  });
  for (const s of selects) {
    assert.ok(
      s.height >= 44,
      `[${label}] <select> '${s.id}' computed height ${s.height}px < 44px`,
    );
  }
  return selects;
}

async function assertBottomNavNotCoveringContent(page, label) {
  const nav = page.locator('[data-testid="studio-mobile-nav"]');
  if ((await nav.count()) === 0) return;
  const check = await page.evaluate(() => {
    const navEl = document.querySelector('[data-testid="studio-mobile-nav"]');
    const mainEl = document.querySelector('main');
    if (!navEl || !mainEl) return { ok: true };
    const navRect = navEl.getBoundingClientRect();
    const navCs = window.getComputedStyle(navEl);
    const mainCs = window.getComputedStyle(mainEl);
    const padBottom = parseFloat(mainCs.paddingBottom) || 0;

    // Scroll to bottom and check that the footer/bottom content is not hidden under nav
    window.scrollTo(0, document.documentElement.scrollHeight);
    const footer = mainEl.querySelector('footer');
    const footerRect = footer ? footer.getBoundingClientRect() : null;
    const zIndex = Number.parseInt(navCs.zIndex || '0', 10);

    return {
      ok: padBottom >= navRect.height - 2,
      padBottom,
      navHeight: navRect.height,
      bgColor: navCs.backgroundColor,
      zIndex: Number.isFinite(zIndex) ? zIndex : 0,
      footerBottom: footerRect ? Math.round(footerRect.bottom) : null,
      navTop: Math.round(navRect.top),
    };
  });
  await page.evaluate(() => window.scrollTo(0, 0));
  assert.ok(
    check.ok,
    `[${label}] main paddingBottom (${check.padBottom}px) < mobile nav height (${check.navHeight}px)`,
  );
  assert.ok(
    check.bgColor !== 'rgba(0, 0, 0, 0)' && check.bgColor !== 'transparent',
    `[${label}] mobile bottom nav background is transparent (${check.bgColor})`,
  );
  if (check.footerBottom !== null) {
    assert.ok(
      check.footerBottom <= check.navTop + 2,
      `[${label}] footer bottom (${check.footerBottom}px) overlaps mobile nav top (${check.navTop}px)`,
    );
  }
}

async function assertThemeToggleFlips(page, label) {
  const toggle = page.getByTestId('global-theme-toggle');
  await toggle.waitFor({ state: 'visible', timeout: 8000 });
  const initialTheme = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    bg: window.getComputedStyle(document.body).backgroundColor,
  }));
  await toggle.click();
  await page.waitForTimeout(180);
  const flippedTheme = await page.evaluate(() => ({
    theme: document.documentElement.dataset.theme,
    bg: window.getComputedStyle(document.body).backgroundColor,
  }));
  assert.notEqual(
    flippedTheme.theme,
    initialTheme.theme,
    `[${label}] dataset.theme did not change on toggle`,
  );
  assert.notEqual(
    flippedTheme.bg,
    initialTheme.bg,
    `[${label}] body backgroundColor did not change on theme toggle (${initialTheme.bg} -> ${flippedTheme.bg})`,
  );
  return { initialTheme, flippedTheme };
}

async function saveShot(page, outDir, name) {
  const filePath = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: filePath, fullPage: false });
  return filePath;
}

async function setPageTheme(page, theme) {
  await page.evaluate((t) => {
    document.documentElement.dataset.theme = t;
    document.documentElement.dataset.scrollTheme = t;
    document.documentElement.classList.toggle('dark', t === 'son-mai');
    document.documentElement.style.colorScheme = t === 'hoang-giay' ? 'light' : 'dark';
    document.body.setAttribute('data-theme', t);
  }, theme);
  await page.waitForTimeout(160);
}

async function assertViewHealth(page, label, { isMobile, minTap = 44, runAxe = true } = {}) {
  const geom = await page.evaluate(
    ({ checkMobile, minSize }) => {
      const overflowX = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const isVisible = (el) => {
        const style = window.getComputedStyle(el);
        if (
          style.display === 'none' ||
          style.visibility === 'hidden' ||
          parseFloat(style.opacity) === 0
        ) {
          return false;
        }
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      };

      const scope = document.querySelector('[role="dialog"]') || document.querySelector('main') || document;
      const interactive = Array.from(
        scope.querySelectorAll(
          'button, a[href], [role="button"], [role="tab"], input:not([type="hidden"]):not([type="checkbox"]), select, summary',
        ),
      ).filter((el) => !el.closest('.vm-print-dossier') && isVisible(el));

      const smallTapTargets = [];
      if (checkMobile) {
        for (const el of interactive) {
          const r = el.getBoundingClientRect();
          if (r.width < minSize || r.height < minSize) {
            smallTapTargets.push({
              label: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 48),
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

      return { overflowX, smallTapTargets, collisions };
    },
    { checkMobile: isMobile, minSize: minTap },
  );

  assert.equal(geom.overflowX, 0, `[${label}] overflowX=${geom.overflowX} > 0`);
  assert.equal(
    geom.collisions.length,
    0,
    `[${label}] interactive collisions: ${geom.collisions.join(', ')}`,
  );
  assert.equal(
    geom.smallTapTargets.length,
    0,
    `[${label}] tap targets < ${minTap}px: ${JSON.stringify(geom.smallTapTargets)}`,
  );

  if (runAxe && AxeBuilder) {
    const axe = await new AxeBuilder({ page })
      .exclude('.vm-print-dossier')
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();
    const bad = axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    assert.equal(
      bad.length,
      0,
      `[${label}] Axe serious/critical violations: ${bad.map((v) => `${v.id} (${v.impact}, ${v.nodes.length})`).join('; ')}`,
    );
  }
}

async function auditViewport(browser, baseUrl, outDir, viewport, isMobile) {
  const tag = `${viewport.width}x${viewport.height}`;
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: isMobile ? 2 : 1,
    isMobile,
    hasTouch: isMobile,
  });
  const page = await context.newPage();

  const errors = [];
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`console.error: ${msg.text()}`);
    }
  });
  page.on('response', (res) => {
    if (res.status() >= 500) {
      errors.push(`HTTP ${res.status()} on ${res.url()}`);
    }
  });

  const screenshots = [];

  try {
    // 1. Landing `/` Light & Dark + Form checks
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    await waitForAppSettled(page);
    await assertNoHorizontalOverflow(page, `${tag}:landing-light`);

    // Ensure BirthProfileForm 'Lập lá số' single line <= 52px
    const castBtn = page.getByRole('button', { name: /Lập lá số/i }).first();
    await castBtn.waitFor({ state: 'visible' });
    const castBox = await castBtn.boundingBox();
    assert.ok(
      castBox && castBox.height <= 52,
      `[${tag}] 'Lập lá số' button height ${castBox?.height}px exceeds 52px (wrapped?)`,
    );

    // Expand advanced options to check all <select> heights >= 44px
    const advBtn = page.getByRole('button', { name: /Tùy chọn nâng cao/i });
    await advBtn.click();
    await page.waitForTimeout(150);
    await assertAllVisibleSelectsHeight(page, `${tag}:landing-form-selects`);
    await assertNoHorizontalOverflow(page, `${tag}:landing-advanced`);

    screenshots.push(await saveShot(page, outDir, `${tag}-01-landing-light`));

    // Toggle dark theme & verify
    await assertThemeToggleFlips(page, `${tag}:landing`);
    await assertNoHorizontalOverflow(page, `${tag}:landing-dark`);
    screenshots.push(await saveShot(page, outDir, `${tag}-02-landing-dark`));

    // Restore light theme for consistent studio screenshots
    await page.getByTestId('global-theme-toggle').click();
    await page.waitForTimeout(150);

    // 2. Studio `/app?tab=la-so` with populated chart
    await page.goto(`${baseUrl}/app?tab=la-so${DEMO_PROFILE_HASH}`, { waitUntil: 'networkidle' });
    await waitForAppSettled(page);
    await assertNoHorizontalOverflow(page, `${tag}:app-initial`);

    if (isMobile) {
      // Mobile Tinh Bàn: Thẻ Cung (default) -> Lưới 4×4 (.is-mobile-overview)
      const cardsBtn = page.getByRole('button', { name: 'Thẻ Cung' });
      await cardsBtn.waitFor({ state: 'visible', timeout: 15000 });
      await assertBottomNavNotCoveringContent(page, `${tag}:app-cards`);
      screenshots.push(await saveShot(page, outDir, `${tag}-03-app-the-cung`));

      const gridToggleBtn = page.getByRole('button', { name: /Lưới 4×4/i });
      await gridToggleBtn.click();
      await page.waitForTimeout(250);
      await page.getByTestId('astrolabe-grid').waitFor({ state: 'visible', timeout: 10000 });
      const gridClasses = await page.getByTestId('astrolabe-grid').getAttribute('class');
      assert.ok(
        gridClasses && gridClasses.includes('is-mobile-overview'),
        `[${tag}] Expected .is-mobile-overview on mobile Lưới 4×4, got '${gridClasses}'`,
      );
      await assertNoHorizontalOverflow(page, `${tag}:app-luoi-4x4`);
      screenshots.push(await saveShot(page, outDir, `${tag}-04-app-luoi-4x4`));

      // Switch to Luận Giải bottom tab to inspect LiveReadingInspector
      const mobileNav = page.getByTestId('studio-mobile-nav');
      await mobileNav.getByRole('tab', { name: 'Luận Giải' }).click();
      await page.waitForTimeout(250);
    } else {
      await page.getByTestId('astrolabe-grid').waitFor({ state: 'visible', timeout: 15000 });
      screenshots.push(await saveShot(page, outDir, `${tag}-03-app-split-studio`));
    }

    // Inspector Tabs: Bắt Mạch, Cung, 6 Chương Sâu, Hỏi Chuyên Gia
    const inspector = page.getByTestId('reading-inspector');
    await inspector.waitFor({ state: 'visible', timeout: 10000 });

    const padLeft = await inspector.evaluate((el) => {
      const pane = el.querySelector('[role="tabpanel"]')?.parentElement;
      return pane ? parseFloat(window.getComputedStyle(pane).paddingLeft) : 0;
    });
    assert.ok(
      padLeft >= 14,
      `[${tag}] LiveReadingInspector content paddingLeft=${padLeft}px < 14px`,
    );

    await assertNoHorizontalOverflow(page, `${tag}:inspector-bat-mach`);
    if (isMobile) {
      await assertBottomNavNotCoveringContent(page, `${tag}:inspector-bat-mach`);
    }
    screenshots.push(await saveShot(page, outDir, `${tag}-05-bat-mach`));

    await inspector.getByRole('tab', { name: /^Cung /i }).click();
    await page.waitForTimeout(200);
    await assertNoHorizontalOverflow(page, `${tag}:inspector-cung`);
    screenshots.push(await saveShot(page, outDir, `${tag}-06-cung`));

    await inspector.getByRole('tab', { name: /6 Chương Sâu/i }).click();
    await page.waitForTimeout(300);
    await assertNoHorizontalOverflow(page, `${tag}:inspector-6-chuong`);
    screenshots.push(await saveShot(page, outDir, `${tag}-07-6-chuong`));

    await inspector.getByRole('tab', { name: /Hỏi Chuyên Gia/i }).click();
    await page.waitForTimeout(300);
    const qaInput = page.locator('#vm-expert-question-input');
    await qaInput.waitFor({ state: 'visible', timeout: 8000 });
    await qaInput.fill('vợ tôi là người như nào');
    await page.getByRole('button', { name: /Xem luận giải/i }).click();
    const answerSheet = page.locator('.vm-qa-answer-sheet');
    await answerSheet.waitFor({ state: 'visible', timeout: 12000 });
    const answerText = (await answerSheet.textContent()) || '';
    assert.ok(
      !/^\s*Chưa nên vội lập gia đình/i.test(answerText) &&
        /(Phu Thê|tính cách|người bạn đời|vợ|hôn phối)/i.test(answerText),
      `[${tag}] Spouse-trait QA response did not lead with spouse traits: ${answerText.slice(0, 220)}`,
    );
    await assertNoHorizontalOverflow(page, `${tag}:qa-spouse-trait`);
    screenshots.push(await saveShot(page, outDir, `${tag}-08-qa-spouse`));

    // Extended Tools: Bát Tự & Lục Hào, Hợp Bàn, Trạch Nhật, Khảo Giờ Sinh
    if (isMobile) {
      await page.getByTestId('studio-mobile-nav').getByRole('tab', { name: 'Công Cụ' }).click();
      await page.waitForTimeout(250);
      const toolTablist = page.getByRole('tablist', { name: /Công cụ chuyên sâu/i });

      await toolTablist.getByRole('tab', { name: /Bát Tự & Lục Hào/i }).click();
      await page.waitForTimeout(350);
      await page.getByRole('button', { name: /Xem bảng học thuật 6 hào/i }).click().catch(() => {});
      await page.getByRole('button', { name: /Lưu quẻ vào nhật ký/i }).click().catch(() => {});
      await page.waitForTimeout(200);
      await assertAllVisibleSelectsHeight(page, `${tag}:bazi-liuyao-selects`);
      await assertViewHealth(page, `${tag}:bazi-liuyao:hoang-giay`, { isMobile });
      screenshots.push(await saveShot(page, outDir, `${tag}-09-bazi-liuyao`));
      await setPageTheme(page, 'son-mai');
      await assertViewHealth(page, `${tag}:bazi-liuyao:son-mai`, { isMobile });
      await setPageTheme(page, 'hoang-giay');

      await toolTablist.getByRole('tab', { name: /Hợp Bàn/i }).click();
      await page.waitForTimeout(250);
      await page.getByRole('button', { name: /Hợp Bàn Vợ Chồng/i }).click();
      await page.getByRole('dialog').waitFor({ state: 'visible', timeout: 8000 });
      await page.waitForFunction(() => {
        const dlg = document.querySelector('[role="dialog"]');
        const sheet = dlg?.querySelector('.vm-modal-sheet');
        return (
          dlg &&
          sheet &&
          parseFloat(getComputedStyle(dlg).opacity) >= 0.99 &&
          parseFloat(getComputedStyle(sheet).opacity) >= 0.99
        );
      });
      await page.waitForTimeout(250);
      await assertAllVisibleSelectsHeight(page, `${tag}:hop-ban-selects`);
      await assertViewHealth(page, `${tag}:hop-ban:hoang-giay`, { isMobile });
      screenshots.push(await saveShot(page, outDir, `${tag}-10-hop-ban`));
      await setPageTheme(page, 'son-mai');
      await assertViewHealth(page, `${tag}:hop-ban:son-mai`, { isMobile });
      await setPageTheme(page, 'hoang-giay');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(250);

      await toolTablist.getByRole('tab', { name: /Chọn Ngày Tốt/i }).click();
      await page.waitForTimeout(450);
      await assertAllVisibleSelectsHeight(page, `${tag}:trach-nhat-selects`);
      await assertViewHealth(page, `${tag}:trach-nhat:hoang-giay`, { isMobile });
      screenshots.push(await saveShot(page, outDir, `${tag}-11-trach-nhat`));
      await setPageTheme(page, 'son-mai');
      await assertViewHealth(page, `${tag}:trach-nhat:son-mai`, { isMobile });
      await setPageTheme(page, 'hoang-giay');

      await toolTablist.getByRole('tab', { name: /Khảo Giờ Sinh/i }).click();
      await page.waitForTimeout(350);
      const startRectBtn = page.getByRole('button', { name: /Bắt đầu bài Khảo Giờ Sinh ngay/i });
      if ((await startRectBtn.count()) > 0) {
        await startRectBtn.click();
        await page.waitForTimeout(450);
      }
      await assertViewHealth(page, `${tag}:khao-gio:hoang-giay`, { isMobile });
      screenshots.push(await saveShot(page, outDir, `${tag}-12-khao-gio`));
      await setPageTheme(page, 'son-mai');
      await assertViewHealth(page, `${tag}:khao-gio:son-mai`, { isMobile });
      await setPageTheme(page, 'hoang-giay');
    } else {
      const leftRail = page.getByTestId('studio-left-rail');

      await leftRail.getByRole('button', { name: /Bát Tự & Lục Hào/i }).click();
      await page.waitForTimeout(350);
      await page.getByRole('button', { name: /Xem bảng học thuật 6 hào/i }).click().catch(() => {});
      await page.getByRole('button', { name: /Lưu quẻ vào nhật ký/i }).click().catch(() => {});
      await page.waitForTimeout(200);
      await assertAllVisibleSelectsHeight(page, `${tag}:bazi-liuyao-selects`);
      await assertViewHealth(page, `${tag}:bazi-liuyao:hoang-giay`, { isMobile });
      screenshots.push(await saveShot(page, outDir, `${tag}-09-bazi-liuyao`));
      await setPageTheme(page, 'son-mai');
      await assertViewHealth(page, `${tag}:bazi-liuyao:son-mai`, { isMobile });
      await setPageTheme(page, 'hoang-giay');

      await leftRail.getByRole('button', { name: /Hợp Bàn 2 Lá Số/i }).click();
      await page.waitForTimeout(250);
      await page.getByRole('button', { name: /Hợp Bàn Vợ Chồng/i }).click();
      await page.getByRole('dialog').waitFor({ state: 'visible', timeout: 8000 });
      await page.waitForFunction(() => {
        const dlg = document.querySelector('[role="dialog"]');
        const sheet = dlg?.querySelector('.vm-modal-sheet');
        return (
          dlg &&
          sheet &&
          parseFloat(getComputedStyle(dlg).opacity) >= 0.99 &&
          parseFloat(getComputedStyle(sheet).opacity) >= 0.99
        );
      });
      await page.waitForTimeout(250);
      await assertAllVisibleSelectsHeight(page, `${tag}:hop-ban-selects`);
      await assertViewHealth(page, `${tag}:hop-ban:hoang-giay`, { isMobile });
      screenshots.push(await saveShot(page, outDir, `${tag}-10-hop-ban`));
      await setPageTheme(page, 'son-mai');
      await assertViewHealth(page, `${tag}:hop-ban:son-mai`, { isMobile });
      await setPageTheme(page, 'hoang-giay');
      await page.keyboard.press('Escape');
      await page.waitForTimeout(250);

      await leftRail.getByRole('button', { name: /Trạch Nhật/i }).click();
      await page.waitForTimeout(450);
      await assertAllVisibleSelectsHeight(page, `${tag}:trach-nhat-selects`);
      await assertViewHealth(page, `${tag}:trach-nhat:hoang-giay`, { isMobile });
      screenshots.push(await saveShot(page, outDir, `${tag}-11-trach-nhat`));
      await setPageTheme(page, 'son-mai');
      await assertViewHealth(page, `${tag}:trach-nhat:son-mai`, { isMobile });
      await setPageTheme(page, 'hoang-giay');

      await leftRail.getByRole('button', { name: /Khảo Giờ Sinh/i }).click();
      await page.waitForTimeout(350);
      const startRectBtn = page.getByRole('button', { name: /Bắt đầu bài Khảo Giờ Sinh ngay/i });
      if ((await startRectBtn.count()) > 0) {
        await startRectBtn.click();
        await page.waitForTimeout(450);
      }
      await assertViewHealth(page, `${tag}:khao-gio:hoang-giay`, { isMobile });
      screenshots.push(await saveShot(page, outDir, `${tag}-12-khao-gio`));
      await setPageTheme(page, 'son-mai');
      await assertViewHealth(page, `${tag}:khao-gio:son-mai`, { isMobile });
      await setPageTheme(page, 'hoang-giay');
    }

    // 3. `/agents` route
    await page.goto(`${baseUrl}/agents`, { waitUntil: 'networkidle' });
    await waitForAppSettled(page);
    await assertViewHealth(page, `${tag}:agents:hoang-giay`, { isMobile });
    screenshots.push(await saveShot(page, outDir, `${tag}-13-agents`));
    await setPageTheme(page, 'son-mai');
    await assertViewHealth(page, `${tag}:agents:son-mai`, { isMobile });
    await setPageTheme(page, 'hoang-giay');

    assert.equal(errors.length, 0, `[${tag}] Console/Page/5xx errors:\n${errors.join('\n')}`);
    return { viewport: tag, screenshots, errorCount: errors.length };
  } finally {
    await context.close();
  }
}

async function startLocalServer(port = 4187) {
  const server = spawn(process.execPath, ['apps/web/scripts/serve-e2e.mjs', '--port', String(port)], {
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
  return { server, baseUrl };
}

async function main() {
  const parsed = parseArgs(process.argv.slice(2));
  const { outDir, localServer } = parsed;
  let { baseUrl } = parsed;
  let serverProc = null;

  fs.mkdirSync(outDir, { recursive: true });

  if (localServer) {
    const started = await startLocalServer(4187);
    serverProc = started.server;
    baseUrl = started.baseUrl;
  }

  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.ok(healthRes.ok, `Server health check failed at ${baseUrl}/api/health: ${healthRes.status}`);

  const browser = await launchBrowser();
  const results = [];
  try {
    const viewports = [
      { width: 375, height: 812, isMobile: true },
      { width: 390, height: 844, isMobile: true },
      { width: 1440, height: 900, isMobile: false },
    ];
    for (const vp of viewports) {
      const res = await auditViewport(
        browser,
        baseUrl,
        outDir,
        { width: vp.width, height: vp.height },
        vp.isMobile,
      );
      results.push(res);
      console.log(`PASS ${res.viewport}: ${res.screenshots.length} screenshots, 0 errors`);
    }
  } finally {
    await browser.close();
    serverProc?.kill();
  }

  console.log(JSON.stringify({ ok: true, baseUrl, outDir, results }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
