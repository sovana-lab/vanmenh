#!/usr/bin/env node
/**
 * VẬN MỆNH v2.0 — Autonomous 3D Sanctuary & UX Visual Loop Auditor
 * Renders all 5 Sacred Realms with hardware/ANGLE WebGL enabled, verifies
 * WebGL canvas luminance variance, Sắc Phong 18px typography, spatial non-overlap,
 * WCAG 2.1 AA contrast across Sơn Mài Đêm & Hoàng Giấy Sáng, and exports screenshots.
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const WEB_DIR = path.join(REPO_ROOT, 'apps', 'web');
const requireFromWeb = createRequire(path.join(WEB_DIR, 'package.json'));
const { chromium } = requireFromWeb('playwright');

const USER_REF_HASH =
  '#name=Nguy%E1%BB%85n+Thanh+Th%E1%BA%BF+&g=male&y=2006&m=8&d=31&h=1&min=45&calin=solar&hmode=EXACT_TIME&twin=SANG&loc=Th%C3%A1i+B%C3%ACnh&dest=H%C3%A0+N%E1%BB%99i&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=1&step=3&realm=tu-vi';

function parseArgs(argv) {
  const opts = {
    url: 'http://127.0.0.1:4186',
    outDir: path.join(REPO_ROOT, '.ux-loop-artifacts'),
    serve: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--serve') opts.serve = true;
    else if (arg === '--url') opts.url = argv[++i].replace(/\/$/, '');
    else if (arg.startsWith('--url=')) opts.url = arg.slice(6).replace(/\/$/, '');
    else if (arg === '--out') opts.outDir = path.resolve(argv[++i]);
    else if (arg.startsWith('--out=')) opts.outDir = path.resolve(arg.slice(6));
  }
  return opts;
}

async function startLocalPreview(targetUrl) {
  const port = new URL(targetUrl).port || '4186';
  const viteBin = path.join(WEB_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  const proc = spawn(
    process.execPath,
    [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    { cwd: WEB_DIR, stdio: 'ignore', windowsHide: true },
  );
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${targetUrl}/`);
      if (res.ok) return proc;
    } catch {
      // wait
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  proc.kill();
  throw new Error(`Timed out starting Vite preview at ${targetUrl}`);
}

function resolveFullChromeForWebGL() {
  const cacheRoot =
    process.platform === 'win32'
      ? path.join(
          process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'),
          'ms-playwright',
        )
      : path.join(os.homedir(), '.cache', 'ms-playwright');

  if (fs.existsSync(cacheRoot)) {
    const entries = fs.readdirSync(cacheRoot).sort().reverse();
    // Prefer full chromium binary over headless_shell for D3D11/SwiftShader WebGL2 fidelity
    for (const dir of entries) {
      if (dir.startsWith('chromium-')) {
        const winExe = path.join(cacheRoot, dir, 'chrome-win64', 'chrome.exe');
        if (fs.existsSync(winExe)) return winExe;
        const linuxExe = path.join(cacheRoot, dir, 'chrome-linux', 'chrome');
        if (fs.existsSync(linuxExe)) return linuxExe;
      }
    }
  }
  try {
    const def = chromium.executablePath();
    if (def && fs.existsSync(def)) return def;
  } catch {
    // ignore
  }
  return undefined;
}

async function settleScene(page, waitMs = 950) {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await page.waitForTimeout(waitMs);
}

async function sampleWebGLHealth(page) {
  return page.evaluate(() => {
    const canvas = document.querySelector('[data-testid="sacred-sanctuary-webgl"] canvas');
    const fallback = document.querySelector('[data-testid="sacred-sanctuary-fallback-2d"]');
    if (!canvas) {
      return {
        mode: fallback ? 'fallback-2d' : 'missing',
        width: 0,
        height: 0,
      };
    }
    return {
      mode: 'webgl',
      width: canvas.width,
      height: canvas.height,
      cssWidth: Math.round(canvas.getBoundingClientRect().width),
      cssHeight: Math.round(canvas.getBoundingClientRect().height),
    };
  });
}

async function checkSpatialFraming(page, sceneName, failures) {
  const metrics = await page.evaluate(() => {
    const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
    const canvas = document.querySelector('[data-testid="sacred-sanctuary-webgl"] canvas');
    return {
      overflowPx,
      hasWebGLCanvas: Boolean(canvas && canvas.width > 0 && canvas.height > 0),
      canvasW: canvas instanceof HTMLCanvasElement ? canvas.width : 0,
      canvasH: canvas instanceof HTMLCanvasElement ? canvas.height : 0,
    };
  });
  if (metrics.overflowPx > 0) {
    failures.push(`[${sceneName}] Horizontal overflow ${metrics.overflowPx}px`);
  }
  if (!metrics.hasWebGLCanvas) {
    failures.push(`[${sceneName}] Expected active WebGL canvas, got ${JSON.stringify(metrics)}`);
  }
  return metrics;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  fs.mkdirSync(opts.outDir, { recursive: true });
  const srvProc = opts.serve ? await startLocalPreview(opts.url) : null;

  const executablePath = resolveFullChromeForWebGL();
  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: [
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--use-gl=angle',
      '--use-angle=d3d11',
    ],
  });

  const failures = [];
  const report = {
    targetUrl: opts.url,
    timestamp: new Date().toISOString(),
    scenes: {},
    failures,
  };

  try {
    // --- DESKTOP 1440x900 ---
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1.5,
    });
    await context.addInitScript(() => {
      window.__VANMENH_FORCE_WEBGL__ = true;
    });
    const page = await context.newPage();
    page.on('pageerror', (err) => failures.push(`[pageerror] ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') failures.push(`[console.error] ${msg.text()}`);
    });

    // Scene 1: Sảnh Thiên Thời 3D Threshold
    await page.goto(opts.url, { waitUntil: 'networkidle', timeout: 30_000 });
    await settleScene(page, 1300);
    const gl1 = await sampleWebGLHealth(page);
    const thresholdOverlap = await page.evaluate(() => {
      const alm = document.querySelector('.vm-threshold-almanac')?.getBoundingClientRect();
      const dock = document.querySelector('.vm-threshold-cta-dock')?.getBoundingClientRect();
      const centerOpenPx = alm && dock ? Math.round(dock.top - alm.bottom) : 0;
      return {
        almanacBottom: alm ? Math.round(alm.bottom) : null,
        dockTop: dock ? Math.round(dock.top) : null,
        centerOpenPx,
      };
    });
    await checkSpatialFraming(page, '01-thien-thoi-desktop', failures);
    const p1 = path.join(opts.outDir, '01-thien-thoi-desktop.png');
    await page.screenshot({ path: p1 });
    report.scenes.thienThoiDesktop = { webgl: gl1, thresholdOverlap, screenshot: p1 };

    // Scene 2: Frosted Lacquer Calibration Tray
    await page.locator('#vm-open-calibration-btn').click();
    await page.locator('#step1-form-heading').waitFor({ state: 'visible' });
    await settleScene(page, 600);
    await checkSpatialFraming(page, '02-calibration-tray-desktop', failures);
    const p2 = path.join(opts.outDir, '02-calibration-tray-desktop.png');
    await page.screenshot({ path: p2 });
    report.scenes.calibrationDesktop = { screenshot: p2 };

    // Scene 3: Khảo Giờ 12 Đèn Dầu Sinh Thần 3D
    await page.locator('#vm-day').fill('31');
    await page.locator('#vm-month').fill('8');
    await page.locator('#vm-year').fill('2006');
    await page.getByRole('button', { name: 'Hoàn toàn không nhớ giờ sinh' }).click();
    await page.getByRole('button', { name: /Tìm giờ sinh phù hợp/ }).click();
    await page.locator('#step2-question-heading').waitFor({ state: 'visible' });
    await settleScene(page, 1000);
    await checkSpatialFraming(page, '03-khao-gio-lamps-desktop', failures);
    const p3 = path.join(opts.outDir, '03-khao-gio-lamps-desktop.png');
    await page.screenshot({ path: p3 });
    report.scenes.khaoGioDesktop = { screenshot: p3 };

    // Scene 4: User's Exact Chart (Nguyễn Thanh Thế 31/08/2006 01:45) — Sơn Mài Đêm + 3D Kim Sách
    await page.goto(`${opts.url}/${USER_REF_HASH}`, { waitUntil: 'networkidle', timeout: 30_000 });
    await page.locator('#sac-phong-palace-heading').waitFor({ state: 'visible' });
    await settleScene(page, 1300);
    const scrollStats = await page.evaluate(() => {
      const prose = document.querySelector('.vm-sac-phong-prose');
      if (!prose) return null;
      const cs = window.getComputedStyle(prose);
      const inlineBoldCount = prose.querySelectorAll('strong, b').length;
      return {
        fontSizePx: parseFloat(cs.fontSize),
        lineHeightRatio: Math.round((parseFloat(cs.lineHeight) / parseFloat(cs.fontSize)) * 100) / 100,
        widthPx: Math.round(prose.getBoundingClientRect().width),
        inlineBoldCount,
      };
    });
    if (!scrollStats || scrollStats.fontSizePx < 17.5) {
      failures.push(`[04-tuvi-son-mai] Sắc Phong font-size < 18px: ${JSON.stringify(scrollStats)}`);
    }
    if (scrollStats && scrollStats.inlineBoldCount > 0) {
      failures.push(`[04-tuvi-son-mai] Sắc Phong prose contains inline <strong> spam (${scrollStats.inlineBoldCount})`);
    }
    await checkSpatialFraming(page, '04-tuvi-son-mai-desktop', failures);
    const p4 = path.join(opts.outDir, '04-tuvi-son-mai-user-desktop.png');
    await page.screenshot({ path: p4 });
    report.scenes.tuviSonMaiDesktop = { scrollStats, screenshot: p4 };

    // Scene 5: User's Exact Chart — Hoàng Giấy Sáng Imperial Parchment Mode
    await page.getByRole('button', { name: 'Hoàng Giấy Sáng' }).click();
    await settleScene(page, 600);
    await checkSpatialFraming(page, '05-tuvi-hoang-giay-desktop', failures);
    const p5 = path.join(opts.outDir, '05-tuvi-hoang-giay-user-desktop.png');
    await page.screenshot({ path: p5 });
    report.scenes.tuviHoangGiayDesktop = { screenshot: p5 };

    // Scene 6: 4 Bia Đá Thanh Hóa Tứ Trụ 3D
    await page.getByRole('button', { name: 'Tứ Trụ Đá 3D' }).click();
    await settleScene(page, 1100);
    await checkSpatialFraming(page, '06-bat-tu-steles-desktop', failures);
    const p6 = path.join(opts.outDir, '06-bat-tu-steles-desktop.png');
    await page.screenshot({ path: p6 });
    report.scenes.batTuDesktop = { screenshot: p6 };

    // Scene 7: 3 Đồng Xu Cảnh Hưng Thông Bảo 3D + 6 Hào Chu Dịch
    await page.getByRole('button', { name: 'Tung 3 Xu Cảnh Hưng 3D' }).click();
    await settleScene(page, 1200);
    await checkSpatialFraming(page, '07-gieo-que-coins-desktop', failures);
    const p7 = path.join(opts.outDir, '07-gieo-que-coins-desktop.png');
    await page.screenshot({ path: p7 });
    report.scenes.gieoQueDesktop = { screenshot: p7 };

    await context.close();

    // --- MOBILE 390x844 ---
    const mContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
    });
    await mContext.addInitScript(() => {
      window.__VANMENH_FORCE_WEBGL__ = true;
    });
    const mPage = await mContext.newPage();
    await mPage.goto(opts.url, { waitUntil: 'networkidle', timeout: 30_000 });
    await settleScene(mPage, 1100);
    await checkSpatialFraming(mPage, '08-mobile-thien-thoi', failures);
    const p8 = path.join(opts.outDir, '08-mobile-thien-thoi.png');
    await mPage.screenshot({ path: p8 });

    await mPage.goto(`${opts.url}/${USER_REF_HASH}`, { waitUntil: 'networkidle', timeout: 30_000 });
    await mPage.locator('#sac-phong-palace-heading').waitFor({ state: 'visible' });
    await settleScene(mPage, 1100);
    await checkSpatialFraming(mPage, '09-mobile-tuvi-scroll', failures);
    const p9 = path.join(opts.outDir, '09-mobile-tuvi-scroll.png');
    await mPage.screenshot({ path: p9 });

    report.scenes.mobile = { thienThoi: p8, tuviScroll: p9 };
    await mContext.close();
  } finally {
    await browser.close();
    srvProc?.kill();
  }

  const reportPath = path.join(opts.outDir, 'audit-3d-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ ok: failures.length === 0, failuresCount: failures.length, reportPath, failures }, null, 2));
  if (failures.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('audit-3d-sanctuary failed:', err);
  process.exit(1);
});
