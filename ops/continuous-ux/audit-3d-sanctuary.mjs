#!/usr/bin/env node
/**
 * VẬN MỆNH — Paper Sanctuary Visual, Contrast, Typography & Zero-WebGL Auditor
 * (Filename retained for CLI backwards-compatibility after b190441 retired 3D WebGL).
 * Audits Landing Hero + Step 1, Bắt Mạch, and Lá Số 12 Cung across Hoàng Giấy & Sơn Mài
 * themes, PNG screenshot integrity, WCAG contrast & surface luminance, mobile 360x740 /
 * 375x812 & desktop 1024x768 / 1440x900 viewports (full 5-tab + Step 2 sweep runs in audit-live.mjs).
 */
import { execFileSync, spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const WEB_DIR = path.join(REPO_ROOT, 'apps', 'web');
const SERVE_E2E_SCRIPT = path.join(WEB_DIR, 'scripts', 'serve-e2e.mjs');
const requireFromWeb = createRequire(path.join(WEB_DIR, 'package.json'));
const { chromium } = requireFromWeb('playwright');

const USER_REF_HASH =
  '#name=Nguy%E1%BB%85n+Thanh+Th%E1%BA%BF&g=male&y=2006&m=8&d=31&h=1&min=45&calin=solar&hmode=EXACT_TIME&twin=SANG&loc=Th%C3%A1i+B%C3%ACnh&dest=H%C3%A0+N%E1%BB%99i&silo=nam-phai&yr=2026&cal=VN_HISTORICAL&leap=keep&hosp=1&step=3&realm=tu-vi';

function printUsage() {
  console.log(`Usage: node ops/continuous-ux/audit-3d-sanctuary.mjs [options]

Options:
  --url <url>     Target URL to audit (default: http://127.0.0.1:<port>)
  --serve         Start local apps/web/scripts/serve-e2e.mjs on 127.0.0.1 and poll /api/health
  --port <n>      Port for --serve mode (default: ephemeral free port)
  --out <dir>     Output directory for screenshots and audit-paper-report.json
  --json          Output structured JSON report only to stdout
  --help, -h      Show this help text`);
}

function parseArgs(argv) {
  const opts = {
    url: null,
    outDir: path.join(os.tmpdir(), 'vanmenh-ux-loop-artifacts'),
    serve: false,
    port: null,
    json: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--') continue;
    else if (arg === '--help' || arg === '-h') opts.help = true;
    else if (arg === '--serve') opts.serve = true;
    else if (arg === '--json') opts.json = true;
    else if (arg === '--port' || arg.startsWith('--port=')) {
      const val = arg.includes('=') ? arg.slice('--port='.length) : argv[++i];
      const port = Number(val);
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error(`Invalid --port value: '${val}'`);
      }
      opts.port = port;
    } else if (arg === '--url') opts.url = argv[++i].replace(/\/$/, '');
    else if (arg.startsWith('--url=')) opts.url = arg.slice(6).replace(/\/$/, '');
    else if (arg === '--out') opts.outDir = path.resolve(argv[++i]);
    else if (arg.startsWith('--out=')) opts.outDir = path.resolve(arg.slice(6));
    else throw new Error(`Unknown CLI argument: ${arg}`);
  }
  return opts;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : null;
      server.close((err) => {
        if (err) reject(err);
        else if (!port) reject(new Error('Failed to allocate free TCP port'));
        else resolve(port);
      });
    });
  });
}

function stopServerProcess(proc) {
  if (!proc || proc.killed || proc.exitCode !== null) return;
  try {
    if (process.platform === 'win32' && proc.pid) {
      execFileSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], {
        stdio: 'ignore',
        windowsHide: true,
      });
    } else {
      proc.kill('SIGTERM');
    }
  } catch {
    try {
      proc.kill();
    } catch {
      // Ignore cleanup errors
    }
  }
}

async function startLocalServeE2e(targetUrl) {
  if (!fs.existsSync(SERVE_E2E_SCRIPT)) {
    throw new Error(`Local server script not found at ${SERVE_E2E_SCRIPT}`);
  }
  const port = new URL(targetUrl).port || '4186';
  const stderrChunks = [];
  const proc = spawn(process.execPath, [SERVE_E2E_SCRIPT, '--port', String(port)], {
    cwd: REPO_ROOT,
    stdio: ['ignore', 'ignore', 'pipe'],
    windowsHide: true,
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' },
  });
  proc.stderr?.on('data', (chunk) => stderrChunks.push(chunk.toString()));

  let exited = false;
  let exitCode = null;
  proc.once('exit', (code) => {
    exited = true;
    exitCode = code;
  });

  const deadline = Date.now() + 25_000;
  while (Date.now() < deadline) {
    if (exited) {
      throw new Error(`serve-e2e.mjs exited early (${exitCode}): ${stderrChunks.join('').trim()}`);
    }
    try {
      const res = await fetch(`${targetUrl}/api/health`);
      if (res.status === 200) {
        const body = await res.json();
        if (body && body.ok === true) return proc;
      }
    } catch {
      // Wait for server readiness
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  stopServerProcess(proc);
  throw new Error(`Timed out waiting for serve-e2e.mjs at ${targetUrl}: ${stderrChunks.join('').trim()}`);
}

function isExecutableFile(filePath) {
  try {
    return fs.statSync(filePath).isFile();
  } catch {
    return false;
  }
}

function parseChromiumRevision(dirName) {
  const m = /-(\d+)$/.exec(dirName);
  return m ? Number(m[1]) : -1;
}

function resolveChromiumExecutable() {
  for (const envExe of [
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    process.env.CHROME_EXECUTABLE,
  ]) {
    if (envExe && isExecutableFile(envExe)) return envExe;
  }
  try {
    const def = chromium.executablePath();
    if (def && isExecutableFile(def)) return def;
  } catch {
    // fallback
  }
  const defaultCacheRoot =
    process.platform === 'win32'
      ? path.join(process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'), 'ms-playwright')
      : path.join(os.homedir(), '.cache', 'ms-playwright');
  const cacheRoots = Array.from(
    new Set([process.env.PLAYWRIGHT_BROWSERS_PATH, defaultCacheRoot].filter(Boolean)),
  );
  for (const cacheRoot of cacheRoots) {
    if (!fs.existsSync(cacheRoot)) continue;
    const entries = fs
      .readdirSync(cacheRoot)
      .sort((a, b) => parseChromiumRevision(b) - parseChromiumRevision(a) || b.localeCompare(a));
    for (const dir of entries) {
      if (dir.startsWith('chromium-')) {
        for (const exe of [
          path.join(cacheRoot, dir, 'chrome-win64', 'chrome.exe'),
          path.join(cacheRoot, dir, 'chrome-linux64', 'chrome'),
          path.join(cacheRoot, dir, 'chrome-linux', 'chrome'),
        ]) {
          if (isExecutableFile(exe)) return exe;
        }
      }
      if (dir.startsWith('chromium_headless_shell-')) {
        for (const exe of [
          path.join(cacheRoot, dir, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'),
          path.join(cacheRoot, dir, 'chrome-headless-shell-linux64', 'chrome-headless-shell'),
          path.join(cacheRoot, dir, 'chrome-headless-shell-linux', 'chrome-headless-shell'),
        ]) {
          if (isExecutableFile(exe)) return exe;
        }
      }
    }
  }
  for (const sysExe of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (isExecutableFile(sysExe)) return sysExe;
  }
  return undefined;
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePng(pngBuf) {
  if (!Buffer.isBuffer(pngBuf) || pngBuf.length < 33) return null;
  if (pngBuf.readUInt32BE(0) !== 0x89504e47 || pngBuf.readUInt32BE(4) !== 0x0d0a1a0a) return null;
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];
  while (offset + 8 <= pngBuf.length) {
    const len = pngBuf.readUInt32BE(offset);
    const type = pngBuf.toString('ascii', offset + 4, offset + 8);
    const dataStart = offset + 8;
    const dataEnd = dataStart + len;
    if (dataEnd > pngBuf.length) break;
    if (type === 'IHDR' && len >= 13) {
      width = pngBuf.readUInt32BE(dataStart);
      height = pngBuf.readUInt32BE(dataStart + 4);
      bitDepth = pngBuf[dataStart + 8];
      colorType = pngBuf[dataStart + 9];
    } else if (type === 'IDAT') {
      idatChunks.push(pngBuf.subarray(dataStart, dataEnd));
    } else if (type === 'IEND') break;
    offset = dataEnd + 4;
  }
  if (!width || !height || bitDepth !== 8 || (colorType !== 2 && colorType !== 6) || idatChunks.length === 0) {
    return null;
  }
  const bpp = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const rowBytes = width * bpp;
  const pixels = Buffer.allocUnsafe(width * height * bpp);
  for (let y = 0; y < height; y += 1) {
    const scanStart = y * (1 + rowBytes);
    const filter = raw[scanStart];
    const rowOut = y * rowBytes;
    const prevRowOut = (y - 1) * rowBytes;
    for (let x = 0; x < rowBytes; x += 1) {
      const val = raw[scanStart + 1 + x];
      const a = x >= bpp ? pixels[rowOut + x - bpp] : 0;
      const b = y > 0 ? pixels[prevRowOut + x] : 0;
      const c = y > 0 && x >= bpp ? pixels[prevRowOut + x - bpp] : 0;
      let recon = val;
      if (filter === 1) recon = (val + a) & 0xff;
      else if (filter === 2) recon = (val + b) & 0xff;
      else if (filter === 3) recon = (val + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) recon = (val + paethPredictor(a, b, c)) & 0xff;
      pixels[rowOut + x] = recon;
    }
  }
  return { width, height, bpp, pixels };
}

function relativeLuminance(r, g, b) {
  const lin = (c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function parseCssRgb(str) {
  const m = /rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/i.exec(str || '');
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

async function settleUI(page, ms = 250) {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  if (ms > 0) await page.waitForTimeout(ms);
}

async function switchThemeMode(page, wanted) {
  const cur = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  if (cur === wanted) return;
  await page.locator('[data-testid="global-theme-toggle"]').first().click();
  await page.waitForFunction((exp) => document.documentElement.getAttribute('data-theme') === exp, wanted, { timeout: 3000 });
  await settleUI(page, 180);
}

async function checkViewportSanctuary(page, label, outPngPath, failures, expectedTheme = null) {
  const metrics = await page.evaluate(() => {
    const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
    const webglCount = document.querySelectorAll('[data-testid="sacred-sanctuary-webgl"], [data-testid="sacred-sanctuary-fallback-2d"]').length;
    const headerRect = document.querySelector('header.vm-clean-header')?.getBoundingClientRect();
    const isVisibleNonPrint = (el) => {
      if (!el || el.closest('[data-testid="print-full-dossier"], .vm-print-dossier')) return false;
      const rect = el.getBoundingClientRect();
      if (rect.height <= 0 || rect.width <= 0) return false;
      for (let cur = el; cur && cur.nodeType === 1; cur = cur.parentElement) {
        const cs = window.getComputedStyle(cur);
        if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      }
      return true;
    };
    const findVisibleNonPrint = (sel) => Array.from(document.querySelectorAll(sel)).find(isVisibleNonPrint) ?? null;
    const prose = findVisibleNonPrint('.vm-reading-prose') ?? findVisibleNonPrint('.vm-hero-title');
    const proseCs = prose ? window.getComputedStyle(prose) : null;
    const surface =
      findVisibleNonPrint('.vm-expert-card') ??
      findVisibleNonPrint('.vm-card') ??
      findVisibleNonPrint('.vm-app-shell') ??
      document.body;
    const surfaceCs = surface ? window.getComputedStyle(surface) : null;
    return {
      dataTheme: document.documentElement.getAttribute('data-theme'),
      overflowPx,
      webglCount,
      headerH: headerRect ? Math.round(headerRect.height * 10) / 10 : 0,
      proseColor: proseCs?.color ?? null,
      proseSize: proseCs ? parseFloat(proseCs.fontSize) : null,
      surfaceBg: surfaceCs?.backgroundColor ?? null,
    };
  });

  if (metrics.overflowPx > 0) failures.push(`[${label}] horizontal overflow: ${metrics.overflowPx}px`);
  if (metrics.webglCount > 0) failures.push(`[${label}] retired WebGL/3D element present (${metrics.webglCount})`);

  const fg = parseCssRgb(metrics.proseColor);
  const bg = parseCssRgb(metrics.surfaceBg);
  let contrastRatio = null;
  if (bg) {
    const l2 = relativeLuminance(bg[0], bg[1], bg[2]);
    if (expectedTheme === 'son-mai' && l2 >= 0.2) {
      failures.push(`[${label}] son-mai dark theme surface remained light (${metrics.surfaceBg}, relLum=${l2.toFixed(3)})`);
    }
    if (expectedTheme === 'hoang-giay' && l2 <= 0.5) {
      failures.push(`[${label}] hoang-giay light theme surface remained dark (${metrics.surfaceBg}, relLum=${l2.toFixed(3)})`);
    }
    if (fg) {
      const l1 = relativeLuminance(fg[0], fg[1], fg[2]);
      contrastRatio = Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100;
      if (contrastRatio < 4.5) {
        failures.push(`[${label}] WCAG contrast too low (${contrastRatio}:1 < 4.5:1)`);
      }
    }
  } else if (expectedTheme) {
    failures.push(`[${label}] Missing parseable surface background color (${metrics.surfaceBg})`);
  }

  const pngBuf = await page.screenshot({ path: outPngPath });
  const decoded = decodePng(pngBuf);
  if (!decoded) failures.push(`[${label}] Failed to decode PNG screenshot`);

  return { ...metrics, contrastRatio, screenshot: outPngPath };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printUsage();
    return;
  }

  fs.mkdirSync(opts.outDir, { recursive: true });
  let targetUrl = opts.url;
  let srvProc = null;

  if (!targetUrl) {
    const port = opts.port ?? (await getFreePort());
    targetUrl = `http://127.0.0.1:${port}`;
    if (opts.serve || !opts.url) {
      srvProc = await startLocalServeE2e(targetUrl);
    }
  } else if (opts.serve) {
    srvProc = await startLocalServeE2e(targetUrl);
  }

  const failures = [];
  const report = {
    url: targetUrl,
    timestamp: new Date().toISOString(),
    scenes: {},
  };

  let browser = null;
  try {
    const executablePath = resolveChromiumExecutable();
    browser = await chromium.launch({
      headless: true,
      ...(executablePath ? { executablePath } : {}),
    });

    // 1. Desktop 1440x900: Landing, Bắt Mạch & Lá Số 12 Cung in Light & Dark
    const dCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const dPage = await dCtx.newPage();
    dPage.on('pageerror', (err) => failures.push(`[desktop1440/pageerror] ${err.message}`));
    await dPage.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30_000 });
    await settleUI(dPage);
    report.scenes.desktopLanding = await checkViewportSanctuary(
      dPage,
      '01-desktop-1440-landing-light',
      path.join(opts.outDir, '01-desktop-1440-landing-light.png'),
      failures,
      'hoang-giay',
    );

    await dPage.goto('about:blank');
    await dPage.goto(`${targetUrl}/${USER_REF_HASH}`, { waitUntil: 'networkidle', timeout: 30_000 });
    await dPage
      .locator(
        '#tam-diem-heading:not([data-testid="print-full-dossier"], [data-testid="print-full-dossier"] *, .vm-print-dossier, .vm-print-dossier *):visible',
      )
      .first()
      .waitFor({ state: 'visible' });
    await settleUI(dPage);
    report.scenes.desktopBatMachLight = await checkViewportSanctuary(
      dPage,
      '02-desktop-1440-bat-mach-light',
      path.join(opts.outDir, '02-desktop-1440-bat-mach-light.png'),
      failures,
      'hoang-giay',
    );

    await switchThemeMode(dPage, 'son-mai');
    report.scenes.desktopBatMachDark = await checkViewportSanctuary(
      dPage,
      '03-desktop-1440-bat-mach-dark',
      path.join(opts.outDir, '03-desktop-1440-bat-mach-dark.png'),
      failures,
      'son-mai',
    );

    await dPage.locator('nav.vm-expert-tabs [role="tab"]', { hasText: /Lá Số 12 Cung/i }).click();
    await dPage
      .locator(
        '.laso-sheet-wrap .laso-grid:not([data-testid="print-full-dossier"], [data-testid="print-full-dossier"] *, .vm-print-dossier, .vm-print-dossier *):visible, .laso-grid:not([data-testid="print-full-dossier"], [data-testid="print-full-dossier"] *, .vm-print-dossier, .vm-print-dossier *):visible',
      )
      .first()
      .waitFor({ state: 'visible' });
    await settleUI(dPage);
    report.scenes.desktopLaSoDark = await checkViewportSanctuary(
      dPage,
      '04-desktop-1440-la-so-dark',
      path.join(opts.outDir, '04-desktop-1440-la-so-dark.png'),
      failures,
      'son-mai',
    );
    await dCtx.close();

    // 2. Desktop Compact 1024x768
    const d1024Ctx = await browser.newContext({ viewport: { width: 1024, height: 768 } });
    const d1024Page = await d1024Ctx.newPage();
    d1024Page.on('pageerror', (err) => failures.push(`[desktop1024/pageerror] ${err.message}`));
    await d1024Page.goto(`${targetUrl}/${USER_REF_HASH}`, { waitUntil: 'networkidle', timeout: 30_000 });
    await settleUI(d1024Page);
    const d1024Res = await checkViewportSanctuary(
      d1024Page,
      '05-desktop-1024-bat-mach',
      path.join(opts.outDir, '05-desktop-1024-bat-mach.png'),
      failures,
      'hoang-giay',
    );
    if (d1024Res.headerH > 78) {
      failures.push(`[05-desktop-1024-bat-mach] Header height wrapped (${d1024Res.headerH}px > 78px)`);
    }
    report.scenes.desktop1024 = d1024Res;
    await d1024Ctx.close();

    // 3. Mobile 375x812 & 360x740 (Galaxy A03s) in both Light & Dark
    for (const vp of [
      { id: 'mobile375', width: 375, height: 812 },
      { id: 'mobile360', width: 360, height: 740 },
    ]) {
      const mCtx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 2,
        hasTouch: true,
        isMobile: true,
      });
      const mPage = await mCtx.newPage();
      mPage.on('pageerror', (err) => failures.push(`[${vp.id}/pageerror] ${err.message}`));
      await mPage.goto(`${targetUrl}/${USER_REF_HASH}`, { waitUntil: 'networkidle', timeout: 30_000 });
      await settleUI(mPage);
      const resLight = await checkViewportSanctuary(
        mPage,
        `${vp.id}-light`,
        path.join(opts.outDir, `${vp.id}-bat-mach-light.png`),
        failures,
        'hoang-giay',
      );
      if (resLight.headerH > 104) {
        failures.push(`[${vp.id}] Mobile header too tall (${resLight.headerH}px > 104px)`);
      }
      await switchThemeMode(mPage, 'son-mai');
      const resDark = await checkViewportSanctuary(
        mPage,
        `${vp.id}-dark`,
        path.join(opts.outDir, `${vp.id}-bat-mach-dark.png`),
        failures,
        'son-mai',
      );
      report.scenes[vp.id] = { light: resLight, dark: resDark };
      await mCtx.close();
    }
  } finally {
    if (browser) {
      try {
        await browser.close();
      } catch {
        // Ignore teardown errors
      }
    }
    stopServerProcess(srvProc);
  }

  const reportPath = path.join(opts.outDir, 'audit-paper-report.json');
  fs.writeFileSync(reportPath, JSON.stringify({ ...report, failures }, null, 2));
  const summaryOut = {
    ok: failures.length === 0,
    failuresCount: failures.length,
    reportPath,
    failures,
    ...(opts.json ? { report } : {}),
  };
  console.log(JSON.stringify(summaryOut, null, 2));
  if (failures.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('audit-3d-sanctuary failed:', err);
  process.exit(1);
});
