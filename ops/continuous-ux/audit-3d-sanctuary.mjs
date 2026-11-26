#!/usr/bin/env node
/**
 * VẬN MỆNH v2.0 — Autonomous 3D Sanctuary & UX Visual Loop Auditor
 * Renders all 5 Sacred Realms with hardware/ANGLE WebGL enabled, verifies
 * sequential 12-palace ring rotation, pointer/touch swipe & hover micro-interactions,
 * Realm V dock framing & 3-coin cast visibility, Light/Dark 3D adaptation,
 * background audio Play/Mute, Sắc Phong 18px typography, and exports screenshots.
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

const BRANCHES_VI = [
  'Tý',
  'Sửu',
  'Dần',
  'Mão',
  'Thìn',
  'Tỵ',
  'Ngọ',
  'Mùi',
  'Thân',
  'Dậu',
  'Tuất',
  'Hợi',
];

function printUsage() {
  console.log(`Usage: node ops/continuous-ux/audit-3d-sanctuary.mjs [options]

Options:
  --url <url>     Target URL to audit (default: http://127.0.0.1:<port>)
  --serve         Start local apps/web/scripts/serve-e2e.mjs on 127.0.0.1 and poll /api/health
  --port <n>      Port for --serve mode (default: 4186 or ephemeral if omitted with --serve)
  --out <dir>     Output directory for screenshots and audit-3d-report.json
  --json          Output structured JSON report only to stdout
  --help, -h      Show this help text`);
}

function parseArgs(argv) {
  const opts = {
    url: null,
    outDir: path.join(REPO_ROOT, '.ux-loop-artifacts'),
    serve: false,
    port: null,
    json: false,
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') opts.help = true;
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
    env: {
      ...process.env,
      PORT: String(port),
      HOST: '127.0.0.1',
    },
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
      throw new Error(
        `serve-e2e.mjs exited early with code ${exitCode}: ${stderrChunks.join('').trim()}`,
      );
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
  throw new Error(
    `Timed out waiting for serve-e2e.mjs /api/health at ${targetUrl}: ${stderrChunks.join('').trim()}`,
  );
}

function resolveFullChromeForWebGL() {
  if (
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH &&
    fs.existsSync(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH)
  ) {
    return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }
  const cacheRoot =
    process.platform === 'win32'
      ? path.join(
          process.env.LOCALAPPDATA ?? path.join(os.homedir(), 'AppData', 'Local'),
          'ms-playwright',
        )
      : path.join(os.homedir(), '.cache', 'ms-playwright');

  if (fs.existsSync(cacheRoot)) {
    const entries = fs.readdirSync(cacheRoot).sort().reverse();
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
  if (pngBuf.readUInt32BE(0) !== 0x89504e47 || pngBuf.readUInt32BE(4) !== 0x0d0a1a0a) {
    return null;
  }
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
    } else if (type === 'IEND') {
      break;
    }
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

function comparePngFrames(bufA, bufB) {
  const rawEqual = Buffer.compare(bufA, bufB) === 0;
  const a = decodePng(bufA);
  const b = decodePng(bufB);
  if (!a || !b || a.width !== b.width || a.height !== b.height || a.bpp !== b.bpp) {
    return {
      decoded: false,
      changed: !rawEqual,
      changedPct: rawEqual ? 0 : null,
      meanChannelDelta: rawEqual ? 0 : null,
    };
  }
  const totalPixels = a.width * a.height;
  let changedPixels = 0;
  let deltaSum = 0;
  const step = 2; // Sample stride 2x for fast accurate diff
  let sampledPixels = 0;
  for (let y = 0; y < a.height; y += step) {
    for (let x = 0; x < a.width; x += step) {
      const idx = (y * a.width + x) * a.bpp;
      const dr = Math.abs(a.pixels[idx] - b.pixels[idx]);
      const dg = Math.abs(a.pixels[idx + 1] - b.pixels[idx + 1]);
      const db = Math.abs(a.pixels[idx + 2] - b.pixels[idx + 2]);
      const d = dr + dg + db;
      if (d > 8) changedPixels += 1;
      deltaSum += d / 3;
      sampledPixels += 1;
    }
  }
  return {
    decoded: true,
    totalPixels,
    sampledPixels,
    changedPixels,
    changedPct: Math.round((changedPixels / Math.max(1, sampledPixels)) * 10000) / 100,
    meanChannelDelta: Math.round((deltaSum / Math.max(1, sampledPixels)) * 100) / 100,
    changed: changedPixels > 0,
  };
}

function computePngLumaStats(pngBuf, normBox = { x0: 0, y0: 0, x1: 1, y1: 1 }) {
  const img = decodePng(pngBuf);
  if (!img) return null;
  const sx = Math.max(0, Math.floor(img.width * normBox.x0));
  const ex = Math.min(img.width, Math.ceil(img.width * normBox.x1));
  const sy = Math.max(0, Math.floor(img.height * normBox.y0));
  const ey = Math.min(img.height, Math.ceil(img.height * normBox.y1));

  let sum = 0;
  let sumSq = 0;
  let count = 0;
  let brightGoldHighlightPixels = 0;

  for (let y = sy; y < ey; y += 2) {
    for (let x = sx; x < ex; x += 2) {
      const idx = (y * img.width + x) * img.bpp;
      const r = img.pixels[idx];
      const g = img.pixels[idx + 1];
      const b = img.pixels[idx + 2];
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      sum += luma;
      sumSq += luma * luma;
      count += 1;
      if (luma > 95 && r >= b) {
        brightGoldHighlightPixels += 1;
      }
    }
  }

  const meanLuma = sum / Math.max(1, count);
  const variance = Math.max(0, sumSq / Math.max(1, count) - meanLuma * meanLuma);
  return {
    samples: count,
    meanLuma: Math.round(meanLuma * 100) / 100,
    stdDevLuma: Math.round(Math.sqrt(variance) * 100) / 100,
    brightGoldHighlightPixels,
  };
}

function parseBranchIndexFromHeading(headingText) {
  const normalized = (headingText ?? '').replace(/\bTị\b/g, 'Tỵ').trim();
  const tokens = normalized.split(/\s+/);
  const last = tokens[tokens.length - 1];
  return BRANCHES_VI.indexOf(last);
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

async function captureCanvasPng(page) {
  const canvasLoc = page.locator('[data-testid="sacred-sanctuary-webgl"] canvas').first();
  if ((await canvasLoc.count()) > 0 && (await canvasLoc.isVisible())) {
    return canvasLoc.screenshot({ type: 'png' });
  }
  return null;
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

async function checkBox3NonOcclusion(page, sceneName, failures) {
  const res = await page.evaluate(() => {
    const metrics = window.__VANMENH_3D_METRICS__ ?? null;
    const diag = window.__vmDiag ?? null;
    if (!metrics || !metrics.heroBox2D || !metrics.stageRect) {
      return {
        hasMetrics: Boolean(metrics),
        hasHeroBox: Boolean(metrics?.heroBox2D),
        hasStageRect: Boolean(metrics?.stageRect),
        diagSummary: diag
          ? {
              qualityTier: diag.qualityTier,
              frameloopState: diag.frameloopState,
              textureCacheSize: diag.textureCacheSize,
              contextLossCount: diag.contextLossCount,
            }
          : null,
      };
    }

    const hb = metrics.heroBox2D;
    const sr = metrics.stageRect;
    const inset = 14;
    const heroInner = {
      left: hb.left + inset,
      top: hb.top + inset,
      right: hb.right - inset,
      bottom: hb.bottom - inset,
    };
    const heroArea = Math.max(
      1,
      Math.max(0, heroInner.right - heroInner.left) * Math.max(0, heroInner.bottom - heroInner.top),
    );

    const occluderSelectors = [
      'header.vm-header',
      '.vm-threshold-almanac',
      '.vm-threshold-cta-dock',
      '.vm-dock-card',
      '.vm-sheet-column',
    ];
    const overlaps = [];
    for (const sel of occluderSelectors) {
      for (const el of document.querySelectorAll(sel)) {
        const cs = window.getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) {
          continue;
        }
        const r = el.getBoundingClientRect();
        if (r.width < 10 || r.height < 10) continue;
        const ix = Math.max(0, Math.min(heroInner.right, r.right) - Math.max(heroInner.left, r.left));
        const iy = Math.max(0, Math.min(heroInner.bottom, r.bottom) - Math.max(heroInner.top, r.top));
        const area = ix * iy;
        if (area > 0) {
          const pct = Math.round((area / heroArea) * 1000) / 10;
          overlaps.push({ selector: sel, overlapPct: pct });
        }
      }
    }

    const maxOverlapPct = overlaps.reduce((m, o) => Math.max(m, o.overlapPct), 0);
    return {
      hasMetrics: true,
      hasHeroBox: true,
      hasStageRect: true,
      realm: metrics.realm,
      heroBox2D: hb,
      stageRect: sr,
      overlaps,
      maxOverlapPct,
      diagSummary: diag
        ? {
            qualityTier: diag.qualityTier,
            frameloopState: diag.frameloopState,
            textureCacheSize: diag.textureCacheSize,
            contextLossCount: diag.contextLossCount,
          }
        : null,
    };
  });

  if (!res.hasMetrics || !res.hasHeroBox) {
    failures.push(`[${sceneName}] Missing __VANMENH_3D_METRICS__.heroBox2D: ${JSON.stringify(res)}`);
  } else if (res.heroBox2D.width < 16 || res.heroBox2D.height < 16) {
    failures.push(`[${sceneName}] Projected 3D heroBox2D collapsed: ${JSON.stringify(res.heroBox2D)}`);
  } else if (res.maxOverlapPct > 15) {
    failures.push(
      `[${sceneName}] 3D hero occluded by UI (${res.maxOverlapPct}% > 15%): ${JSON.stringify(res.overlaps)}`,
    );
  }

  if (res.diagSummary) {
    if (res.diagSummary.textureCacheSize > 24) {
      failures.push(
        `[${sceneName}] Texture cache exceeded 24 LRU bound (${res.diagSummary.textureCacheSize})`,
      );
    }
    if (res.diagSummary.contextLossCount > 0) {
      failures.push(
        `[${sceneName}] WebGL context lost (${res.diagSummary.contextLossCount} times)`,
      );
    }
  }
  return res;
}

async function checkDockFraming(page, sceneName, failures) {
  const metrics = await page.evaluate(() => {
    const anchor = document.querySelector('aside.vm-3d-viewport-anchor');
    const dockCard = document.querySelector('aside.vm-3d-viewport-anchor .vm-card');
    const panel =
      document.querySelector('.vm-tuvi-spatial-split > .vm-sheet-column') ??
      document.querySelector('.vm-tuvi-spatial-split > div.vm-card') ??
      document.querySelector('section[aria-labelledby="bazi-card-heading"]');

    if (!anchor || !dockCard || !panel) {
      return {
        found: false,
        hasAnchor: Boolean(anchor),
        hasDockCard: Boolean(dockCard),
        hasPanel: Boolean(panel),
      };
    }

    const aRect = anchor.getBoundingClientRect();
    const dRect = dockCard.getBoundingClientRect();
    const pRect = panel.getBoundingClientRect();
    const stacked = window.innerWidth < 1024;

    return {
      found: true,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      stacked,
      anchor: {
        left: Math.round(aRect.left),
        right: Math.round(aRect.right),
        top: Math.round(aRect.top),
        bottom: Math.round(aRect.bottom),
        height: Math.round(aRect.height),
      },
      dockCard: {
        left: Math.round(dRect.left),
        right: Math.round(dRect.right),
        top: Math.round(dRect.top),
        bottom: Math.round(dRect.bottom),
        width: Math.round(dRect.width),
        height: Math.round(dRect.height),
      },
      panel: {
        left: Math.round(pRect.left),
        right: Math.round(pRect.right),
        top: Math.round(pRect.top),
        bottom: Math.round(pRect.bottom),
      },
      deadSpacePx: Math.round(aRect.height - dRect.height),
    };
  });

  if (!metrics.found) {
    failures.push(`[${sceneName}] Missing Realm V dock/panel elements: ${JSON.stringify(metrics)}`);
    return metrics;
  }

  if (metrics.dockCard.left < 0 || metrics.dockCard.right > metrics.innerWidth - 8) {
    failures.push(
      `[${sceneName}] Dock card out of viewport bounds [0, ${metrics.innerWidth - 8}]: ${JSON.stringify(metrics.dockCard)}`,
    );
  }

  if (metrics.stacked) {
    if (metrics.dockCard.bottom > metrics.panel.top + 2) {
      failures.push(
        `[${sceneName}] Stacked dock card overlaps reading panel (${metrics.dockCard.bottom} > ${metrics.panel.top})`,
      );
    }
    if (metrics.deadSpacePx > 310) {
      failures.push(
        `[${sceneName}] Stacked anchor has excessive dead space (${metrics.deadSpacePx}px)`,
      );
    }
    if (metrics.deadSpacePx < 150) {
      failures.push(
        `[${sceneName}] Stacked 3D viewing window too cramped (${metrics.deadSpacePx}px < 150px)`,
      );
    }
  } else {
    const horizontalOverlap =
      metrics.dockCard.right > metrics.panel.left + 2 &&
      metrics.dockCard.left < metrics.panel.right - 2 &&
      metrics.dockCard.bottom > metrics.panel.top + 2 &&
      metrics.dockCard.top < metrics.panel.bottom - 2;
    if (horizontalOverlap) {
      failures.push(
        `[${sceneName}] Dock card overlaps reading panel: dock=${JSON.stringify(metrics.dockCard)} panel=${JSON.stringify(metrics.panel)}`,
      );
    }
  }

  return metrics;
}

async function checkDesktopBatTuSteleFraming(page, screenshotBuf, dockFraming, sceneName, failures) {
  const layout = await page.evaluate(() => {
    const hdr = document.querySelector('header.vm-header')?.getBoundingClientRect();
    return {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      headerBottom: hdr ? Math.round(hdr.bottom) : 66,
    };
  });

  const panelLeft = dockFraming?.panel?.left;
  const dockTop = dockFraming?.dockCard?.top;
  if (!panelLeft || !dockTop || !screenshotBuf) {
    failures.push(`[${sceneName}] Missing layout bounds for desktop Bát Tự check`);
    return null;
  }

  const y0 = Math.max(0, (layout.headerBottom + 10) / layout.innerHeight);
  const y1 = Math.min(1, (dockTop - 16) / layout.innerHeight);
  const leftEdgeStats = computePngLumaStats(screenshotBuf, {
    x0: 0,
    y0,
    x1: Math.min(1, 12 / layout.innerWidth),
    y1,
  });
  const rightMarginStats = computePngLumaStats(screenshotBuf, {
    x0: Math.max(0, (panelLeft - 14) / layout.innerWidth),
    y0,
    x1: Math.max(0, (panelLeft - 2) / layout.innerWidth),
    y1,
  });

  const innerX0 = 16 / layout.innerWidth;
  const innerX1 = Math.max(innerX0 + 0.05, (panelLeft - 16) / layout.innerWidth);
  const stageStats = computePngLumaStats(screenshotBuf, {
    x0: innerX0,
    y0,
    x1: innerX1,
    y1,
  });

  const quarters = [0, 1, 2, 3].map((q) => {
    const qx0 = innerX0 + ((innerX1 - innerX0) * q) / 4;
    const qx1 = innerX0 + ((innerX1 - innerX0) * (q + 1)) / 4;
    return computePngLumaStats(screenshotBuf, { x0: qx0, y0, x1: qx1, y1 });
  });

  if (leftEdgeStats && leftEdgeStats.brightGoldHighlightPixels > 6) {
    failures.push(
      `[${sceneName}] Stele 1 clipped at left viewport edge (${JSON.stringify(leftEdgeStats)})`,
    );
  }
  if (rightMarginStats && rightMarginStats.brightGoldHighlightPixels > 6) {
    failures.push(
      `[${sceneName}] Stele 4 / orb occluded against reading panel left=${panelLeft}px (${JSON.stringify(rightMarginStats)})`,
    );
  }
  if (stageStats && (stageStats.stdDevLuma < 4 || stageStats.brightGoldHighlightPixels < 80)) {
    failures.push(
      `[${sceneName}] 4 Bát Tự steles not clearly visible in open left stage [0, ${panelLeft}px]: ${JSON.stringify(stageStats)}`,
    );
  }
  quarters.forEach((qs, idx) => {
    if (qs && qs.brightGoldHighlightPixels < 12) {
      failures.push(
        `[${sceneName}] Stele quarter ${idx + 1}/4 missing inside open stage [16, ${panelLeft - 16}px]: ${JSON.stringify(qs)}`,
      );
    }
  });

  return {
    panelLeft,
    dockTop,
    leftEdgeStats,
    rightMarginStats,
    stageStats,
    quarters,
  };
}

async function switchThemeMode(page, targetTheme) {
  const current = await page.evaluate(() => document.documentElement.getAttribute('data-theme'));
  if (current === targetTheme) {
    return {
      clicked: null,
      already: true,
      switched: true,
      dataTheme: current,
      dataScrollTheme: await page.evaluate(() => document.documentElement.getAttribute('data-scroll-theme')),
    };
  }

  const clicked = await page.evaluate((wanted) => {
    const candidates = [
      ...document.querySelectorAll(
        '[data-testid="theme-toggle"] button, button[data-testid="theme-toggle"], button[data-testid="global-theme-toggle"], [data-testid="global-theme-toggle"] button, button[aria-label*="Hoàng Giấy" i], button[aria-label*="Sơn Mài" i], button[aria-label*="Giao diện" i]',
      ),
      ...document.querySelectorAll('header.vm-header button'),
      ...document.querySelectorAll('button'),
    ];
    const targetRegex =
      wanted === 'hoang-giay'
        ? /hoàng giấy|nền sáng|chế độ sáng|light|giao diện sáng/i
        : /sơn mài|nền đêm|chế độ tối|dark|giao diện tối/i;
    const genericRegex = /giao diện|chế độ màu|đổi nền|theme|sáng\s*\/\s*tối|sơn mài|hoàng giấy/i;

    const seen = new Set();
    const usable = [];
    for (const btn of candidates) {
      if (!(btn instanceof HTMLElement) || seen.has(btn)) continue;
      seen.add(btn);
      if (btn.tagName !== 'BUTTON' && btn.getAttribute('role') !== 'button') continue;
      if (btn instanceof HTMLButtonElement && btn.disabled) continue;
      const cs = window.getComputedStyle(btn);
      if (cs.display === 'none' || cs.visibility === 'hidden') continue;
      usable.push(btn);
    }

    for (const btn of usable) {
      const text = `${btn.getAttribute('aria-label') ?? ''} ${btn.getAttribute('title') ?? ''} ${btn.textContent ?? ''}`.trim();
      if (targetRegex.test(text)) {
        btn.click();
        return text;
      }
    }
    for (const btn of usable) {
      const text = `${btn.getAttribute('aria-label') ?? ''} ${btn.getAttribute('title') ?? ''} ${btn.textContent ?? ''}`.trim();
      if (
        btn.matches('button[data-testid="global-theme-toggle"], button[data-testid="theme-toggle"]') ||
        genericRegex.test(text)
      ) {
        btn.click();
        return text;
      }
    }
    return null;
  }, targetTheme);
  await settleScene(page, 650);
  const state = await page.evaluate(() => ({
    dataTheme: document.documentElement.getAttribute('data-theme'),
    dataScrollTheme: document.documentElement.getAttribute('data-scroll-theme'),
  }));
  return { clicked, switched: state.dataTheme === targetTheme, ...state };
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`Argument error: ${err instanceof Error ? err.message : String(err)}`);
    printUsage();
    process.exit(1);
  }

  if (opts.help) {
    printUsage();
    process.exit(0);
  }

  let targetUrl = opts.url;
  if (!targetUrl) {
    const port = opts.port ?? (opts.serve ? await getFreePort() : 4186);
    targetUrl = `http://127.0.0.1:${port}`;
  }

  fs.mkdirSync(opts.outDir, { recursive: true });
  let srvProc = null;
  let browser = null;

  const failures = [];
  const report = {
    targetUrl,
    timestamp: new Date().toISOString(),
    scenes: {},
    interactions: {},
    failures,
  };

  try {
    if (opts.serve) {
      srvProc = await startLocalServeE2e(targetUrl);
    }

    const executablePath = resolveFullChromeForWebGL();
    browser = await chromium.launch({
      headless: true,
      ...(executablePath ? { executablePath } : {}),
      args: [
        '--enable-webgl',
        '--ignore-gpu-blocklist',
        '--use-gl=angle',
        '--use-angle=d3d11',
      ],
    });

    // --- DESKTOP 1440x900 ---
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1.5,
    });
    await context.addInitScript(() => {
      window.__VANMENH_FORCE_WEBGL__ = true;
    });
    const page = await context.newPage();
    page.on('pageerror', (err) => failures.push(`[desktop/pageerror] ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') failures.push(`[desktop/console.error] ${msg.text()}`);
    });

    // Scene 1: Sảnh Thiên Thời 3D Threshold
    await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30_000 });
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
    const box1 = await checkBox3NonOcclusion(page, '01-thien-thoi-desktop', failures);
    const p1 = path.join(opts.outDir, '01-thien-thoi-desktop.png');
    await page.screenshot({ path: p1 });
    report.scenes.thienThoiDesktop = { webgl: gl1, thresholdOverlap, box3: box1, screenshot: p1 };

    // Audio Play/Mute check on Scene 1 (supports default-on sanctuary music)
    const audioBtn = page.locator('button[aria-label*="Âm thanh tĩnh thất"]').first();
    const audioInitial = await audioBtn.getAttribute('aria-pressed');
    const expectFirst = audioInitial === 'true' ? 'false' : 'true';
    const expectFirstStorage = expectFirst === 'true' ? '1' : '0';
    const expectSecond = expectFirst === 'true' ? 'false' : 'true';
    const expectSecondStorage = expectSecond === 'true' ? '1' : '0';
    await audioBtn.click();
    await page.waitForTimeout(350);
    const audioFirst = await audioBtn.getAttribute('aria-pressed');
    const audioStorageFirst = await page.evaluate(() =>
      window.localStorage.getItem('vanmenh.sacredAudioEnabled.v1'),
    );
    await audioBtn.click();
    await page.waitForTimeout(250);
    const audioSecond = await audioBtn.getAttribute('aria-pressed');
    const audioStorageSecond = await page.evaluate(() =>
      window.localStorage.getItem('vanmenh.sacredAudioEnabled.v1'),
    );
    if (
      audioFirst !== expectFirst ||
      audioStorageFirst !== expectFirstStorage ||
      audioSecond !== expectSecond ||
      audioStorageSecond !== expectSecondStorage
    ) {
      failures.push(
        `[audio] Play/Mute toggle failed: pressed(${audioInitial}->${audioFirst}->${audioSecond}), storage(${audioStorageFirst}->${audioStorageSecond})`,
      );
    }
    report.interactions.audioToggle = {
      audioInitial,
      audioFirst,
      audioStorageFirst,
      audioSecond,
      audioStorageSecond,
    };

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
    await page.goto(`${targetUrl}/${USER_REF_HASH}`, { waitUntil: 'networkidle', timeout: 30_000 });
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
      failures.push(
        `[04-tuvi-son-mai] Sắc Phong prose contains inline <strong> spam (${scrollStats.inlineBoldCount})`,
      );
    }
    const gl4 = await checkSpatialFraming(page, '04-tuvi-son-mai-desktop', failures);
    const box4 = await checkBox3NonOcclusion(page, '04-tuvi-son-mai-desktop', failures);
    const p4 = path.join(opts.outDir, '04-tuvi-son-mai-user-desktop.png');
    await page.screenshot({ path: p4 });
    const darkCanvasPng = await captureCanvasPng(page);
    const darkCanvasLuma = darkCanvasPng ? computePngLumaStats(darkCanvasPng) : null;
    report.scenes.tuviSonMaiDesktop = { scrollStats, box3: box4, canvasLuma: darkCanvasLuma, screenshot: p4 };

    // Sequential 3D Ring Rotation Verification (Lá kế 2x, Lá trước 1x)
    const headingLoc = page.locator('#sac-phong-palace-heading').first();
    const nextBtn = page.locator('button[aria-label="Xoay sang lá kế tiếp trên Kim Sách 3D"]').first();
    const prevBtn = page.locator('button[aria-label="Xoay sang lá trước trên Kim Sách 3D"]').first();

    const h0 = (await headingLoc.textContent()) ?? '';
    const b0 = parseBranchIndexFromHeading(h0);
    const frame0 = await captureCanvasPng(page);

    const rotationSteps = [];
    const actions = [
      { label: 'next-1', btn: nextBtn, expectedDelta: 1 },
      { label: 'next-2', btn: nextBtn, expectedDelta: 2 },
      { label: 'prev-1', btn: prevBtn, expectedDelta: 1 },
    ];
    let prevSettledFrame = frame0;

    for (const act of actions) {
      await act.btn.click();
      await page.waitForTimeout(180);
      const midFrame = await captureCanvasPng(page);
      await page.waitForTimeout(540);
      const settledFrame = await captureCanvasPng(page);
      const hCurr = (await headingLoc.textContent()) ?? '';
      const bCurr = parseBranchIndexFromHeading(hCurr);
      const expectedBranch = b0 >= 0 ? (b0 + act.expectedDelta + 12) % 12 : -1;

      if (b0 < 0 || bCurr !== expectedBranch) {
        failures.push(
          `[3d-ring/${act.label}] Expected branch index ${expectedBranch} (${BRANCHES_VI[expectedBranch]}), got ${bCurr} from '${hCurr}'`,
        );
      }

      let midDiff = null;
      let settledDiff = null;
      if (gl4.hasWebGLCanvas && prevSettledFrame && midFrame && settledFrame) {
        midDiff = comparePngFrames(prevSettledFrame, midFrame);
        settledDiff = comparePngFrames(prevSettledFrame, settledFrame);
        if (!midDiff.changed && !settledDiff.changed) {
          failures.push(
            `[3d-ring/${act.label}] WebGL <canvas> pixels did not change during ring rotation`,
          );
        }
      }
      if (settledFrame) prevSettledFrame = settledFrame;
      rotationSteps.push({
        action: act.label,
        heading: hCurr.trim(),
        branchIndex: bCurr,
        expectedBranch,
        midDiff,
        settledDiff,
      });
    }
    report.interactions.ringRotation = { initialHeading: h0.trim(), initialBranch: b0, steps: rotationSteps };

    // Desktop Hover, Click & Pointer Drag/Swipe Micro-Interactions on 3D Canvas
    const preSwipePng = await captureCanvasPng(page);
    await page.mouse.move(280, 380);
    await page.waitForTimeout(140);
    await page.mouse.move(390, 430, { steps: 6 });
    await page.mouse.down();
    await page.mouse.move(520, 430, { steps: 10 });
    await page.mouse.up();
    await page.waitForTimeout(260);
    const postSwipePng = await captureCanvasPng(page);
    const swipeDiff =
      preSwipePng && postSwipePng ? comparePngFrames(preSwipePng, postSwipePng) : null;
    if (gl4.hasWebGLCanvas && swipeDiff && !swipeDiff.changed) {
      failures.push('[3d-swipe-desktop] Pointer hover/drag on 3D canvas produced zero pixel change');
    }
    report.interactions.desktopSwipe = swipeDiff;

    // Scene 5: Hoàng Giấy Sáng (Global Light Mode + 3D Canvas Adaptation)
    const themeSwitchRes = await switchThemeMode(page, 'hoang-giay');
    if (!themeSwitchRes.switched || themeSwitchRes.dataTheme !== 'hoang-giay') {
      failures.push(
        `[05-tuvi-hoang-giay] Failed to switch global theme to hoang-giay: ${JSON.stringify(themeSwitchRes)}`,
      );
    }
    await checkSpatialFraming(page, '05-tuvi-hoang-giay-desktop', failures);
    const p5 = path.join(opts.outDir, '05-tuvi-hoang-giay-user-desktop.png');
    await page.screenshot({ path: p5 });
    const lightCanvasPng = await captureCanvasPng(page);
    const lightCanvasLuma = lightCanvasPng ? computePngLumaStats(lightCanvasPng) : null;
    const themeCanvasDiff =
      darkCanvasPng && lightCanvasPng ? comparePngFrames(darkCanvasPng, lightCanvasPng) : null;
    if (gl4.hasWebGLCanvas && themeCanvasDiff && !themeCanvasDiff.changed) {
      failures.push('[05-tuvi-hoang-giay] 3D <canvas> pixels did not adapt between Dark and Light mode');
    }
    report.scenes.tuviHoangGiayDesktop = {
      themeSwitchRes,
      canvasLuma: lightCanvasLuma,
      themeCanvasDiff,
      screenshot: p5,
    };

    // Switch back to Dark Sơn Mài for Realm V consistency, or verify Realm V framing in Light/Dark
    const backToDarkRes = await switchThemeMode(page, 'son-mai');
    if (!backToDarkRes.switched || backToDarkRes.dataTheme !== 'son-mai') {
      failures.push(
        `[05-tuvi-hoang-giay] Failed to switch global theme back to son-mai: ${JSON.stringify(backToDarkRes)}`,
      );
    }

    // Scene 6: 4 Bia Đá Thanh Hóa Tứ Trụ 3D + Dock Card Framing
    await page.getByRole('button', { name: 'Tứ Trụ Đá 3D' }).click();
    await settleScene(page, 1100);
    await checkSpatialFraming(page, '06-bat-tu-steles-desktop', failures);
    const batTuDockFraming = await checkDockFraming(page, '06-bat-tu-steles-desktop', failures);
    const p6 = path.join(opts.outDir, '06-bat-tu-steles-desktop.png');
    const p6Buf = await page.screenshot({ path: p6 });
    const batTuSteleFraming = await checkDesktopBatTuSteleFraming(
      page,
      p6Buf,
      batTuDockFraming,
      '06-bat-tu-steles-desktop',
      failures,
    );
    report.scenes.batTuDesktop = {
      dockFraming: batTuDockFraming,
      steleFraming: batTuSteleFraming,
      screenshot: p6,
    };

    // Scene 7: 3 Đồng Xu Cảnh Hưng Thông Bảo 3D + Dock Framing + Coin Scatter Visibility
    await page.getByRole('button', { name: 'Tung 3 Xu Cảnh Hưng 3D' }).click();
    await settleScene(page, 1650);
    await checkSpatialFraming(page, '07-gieo-que-coins-desktop', failures);
    const gieoQueDockFraming = await checkDockFraming(page, '07-gieo-que-coins-desktop', failures);
    const p7 = path.join(opts.outDir, '07-gieo-que-coins-desktop.png');
    await page.screenshot({ path: p7 });
    const coinsCanvasPng = await captureCanvasPng(page);
    const coinDishStats = coinsCanvasPng
      ? computePngLumaStats(coinsCanvasPng, { x0: 0.1, y0: 0.35, x1: 0.55, y1: 0.85 })
      : null;
    const hexagramDesktopStats = coinsCanvasPng
      ? computePngLumaStats(coinsCanvasPng, { x0: 0.1, y0: 0.1, x1: 0.5, y1: 0.42 })
      : null;
    if (coinDishStats && coinDishStats.stdDevLuma < 4) {
      failures.push(
        `[07-gieo-que-coins-desktop] Coin dish region luminance stdDev too low (${coinDishStats.stdDevLuma}) — coins may not be visible`,
      );
    }
    if (hexagramDesktopStats && hexagramDesktopStats.brightGoldHighlightPixels < 10) {
      failures.push(
        `[07-gieo-que-coins-desktop] Hexagram bars not clearly visible in upper-left viewport (${JSON.stringify(hexagramDesktopStats)})`,
      );
    }
    report.scenes.gieoQueDesktop = {
      dockFraming: gieoQueDockFraming,
      coinDishStats,
      hexagramDesktopStats,
      screenshot: p7,
    };

    // Scene 7b/7c: Quick Divination ("Gieo Quẻ Hỏi Việc Ngay", !hasBirthProfile, rectification === null)
    await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30_000 });
    await settleScene(page, 600);
    await page.getByRole('button', { name: 'Gieo Quẻ Hỏi Việc Ngay' }).click();
    await page.locator('.vm-dock-card').waitFor({ state: 'visible' });
    await settleScene(page, 1650);
    await checkSpatialFraming(page, '07b-quick-gieo-que-desktop', failures);
    const quickGieoQueDockFraming = await checkDockFraming(
      page,
      '07b-quick-gieo-que-desktop',
      failures,
    );
    const p7b = path.join(opts.outDir, '07b-quick-gieo-que-desktop.png');
    await page.screenshot({ path: p7b });
    const quickCoinsCanvasPng = await captureCanvasPng(page);
    const quickCoinDishStats = quickCoinsCanvasPng
      ? computePngLumaStats(quickCoinsCanvasPng, { x0: 0.1, y0: 0.35, x1: 0.55, y1: 0.85 })
      : null;
    const quickHexagramDesktopStats = quickCoinsCanvasPng
      ? computePngLumaStats(quickCoinsCanvasPng, { x0: 0.1, y0: 0.1, x1: 0.5, y1: 0.42 })
      : null;
    if (quickCoinDishStats && quickCoinDishStats.stdDevLuma < 4) {
      failures.push(
        `[07b-quick-gieo-que-desktop] Quick divination coin dish stdDevLuma too low (${quickCoinDishStats.stdDevLuma})`,
      );
    }
    if (quickHexagramDesktopStats && quickHexagramDesktopStats.brightGoldHighlightPixels < 10) {
      failures.push(
        `[07b-quick-gieo-que-desktop] Quick divination hexagram bars not visible (${JSON.stringify(quickHexagramDesktopStats)})`,
      );
    }
    await page.getByRole('button', { name: 'Ngắm 4 Bia Đá Tứ Trụ' }).click();
    await settleScene(page, 1100);
    await checkSpatialFraming(page, '07c-quick-bat-tu-desktop', failures);
    const quickBatTuDockFraming = await checkDockFraming(
      page,
      '07c-quick-bat-tu-desktop',
      failures,
    );
    const p7c = path.join(opts.outDir, '07c-quick-bat-tu-desktop.png');
    const p7cBuf = await page.screenshot({ path: p7c });
    const quickBatTuSteleFraming = await checkDesktopBatTuSteleFraming(
      page,
      p7cBuf,
      quickBatTuDockFraming,
      '07c-quick-bat-tu-desktop',
      failures,
    );
    report.scenes.quickGieoQueDesktop = {
      dockFraming: quickGieoQueDockFraming,
      batTuDockFraming: quickBatTuDockFraming,
      batTuSteleFraming: quickBatTuSteleFraming,
      coinDishStats: quickCoinDishStats,
      hexagramDesktopStats: quickHexagramDesktopStats,
      screenshot: p7b,
      batTuScreenshot: p7c,
    };

    await context.close();

    // --- MOBILE 390x844 (with touch enabled) ---
    const mContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
    });
    await mContext.addInitScript(() => {
      window.__VANMENH_FORCE_WEBGL__ = true;
    });
    const mPage = await mContext.newPage();
    mPage.on('pageerror', (err) => failures.push(`[mobile/pageerror] ${err.message}`));
    mPage.on('console', (msg) => {
      if (msg.type() === 'error') failures.push(`[mobile/console.error] ${msg.text()}`);
    });

    await mPage.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30_000 });
    await settleScene(mPage, 1100);
    await checkSpatialFraming(mPage, '08-mobile-thien-thoi', failures);
    const mobileBox1 = await checkBox3NonOcclusion(mPage, '08-mobile-thien-thoi', failures);
    const mobileLandingWindow = await mPage.evaluate(() => {
      const hdr = document.querySelector('header.vm-header')?.getBoundingClientRect();
      const alm = document.querySelector('.vm-threshold-almanac')?.getBoundingClientRect();
      const dock = document.querySelector('.vm-threshold-cta-dock')?.getBoundingClientRect();
      const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      return {
        overflowPx,
        headerHeightPx: hdr ? Math.round(hdr.height) : null,
        almanacBottom: alm ? Math.round(alm.bottom) : null,
        dockTop: dock ? Math.round(dock.top) : null,
        centerOpenPx: alm && dock ? Math.round(dock.top - alm.bottom) : 0,
      };
    });
    if (mobileLandingWindow.headerHeightPx && mobileLandingWindow.headerHeightPx > 104) {
      failures.push(
        `[08-mobile-thien-thoi] Mobile header too tall (${mobileLandingWindow.headerHeightPx}px > 104px)`,
      );
    }
    if (mobileLandingWindow.centerOpenPx < 150) {
      failures.push(
        `[08-mobile-thien-thoi] Mobile center 3D window too narrow (${mobileLandingWindow.centerOpenPx}px < 150px)`,
      );
    }
    const p8 = path.join(opts.outDir, '08-mobile-thien-thoi.png');
    const p8Buf = await mPage.screenshot({ path: p8 });
    if (mobileLandingWindow.almanacBottom && mobileLandingWindow.dockTop) {
      const winY0 = Math.max(0, (mobileLandingWindow.almanacBottom + 6) / 844);
      const winY1 = Math.min(1, (mobileLandingWindow.dockTop - 6) / 844);
      const landing3dWindowStats = computePngLumaStats(p8Buf, { x0: 0.1, y0: winY0, x1: 0.9, y1: winY1 });
      if (landing3dWindowStats && (landing3dWindowStats.stdDevLuma < 4 || landing3dWindowStats.brightGoldHighlightPixels < 15)) {
        failures.push(
          `[08-mobile-thien-thoi] 3D Ngoc Lu astrolabe not clearly visible in center window: ${JSON.stringify(landing3dWindowStats)}`,
        );
      }
    }

    // Mobile Landing Hoàng Giấy (Light Mode WebGL)
    const mLightSwitch = await switchThemeMode(mPage, 'hoang-giay');
    if (!mLightSwitch.switched) {
      failures.push(`[08b-mobile-thien-thoi-hoang-giay] Theme switch failed: ${JSON.stringify(mLightSwitch)}`);
    }
    await checkSpatialFraming(mPage, '08b-mobile-thien-thoi-hoang-giay', failures);
    const p8b = path.join(opts.outDir, '08b-mobile-thien-thoi-hoang-giay.png');
    await mPage.screenshot({ path: p8b });

    // Mobile Step 1 Date Input & Confidence Tabs Check
    await mPage.locator('#vm-open-calibration-btn').click();
    await mPage.locator('#step1-form-heading').waitFor({ state: 'visible' });
    await settleScene(mPage, 500);
    const mobileStep1Metrics = await mPage.evaluate(() => {
      const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      const yearEl = document.getElementById('vm-year');
      const genderEl = document.getElementById('vm-gender');
      const shichenEl = document.getElementById('vm-shichen-quick');
      const certaintyBtns = Array.from(document.querySelectorAll('.vm-certainty-tabs .vm-tab-btn'));
      const unknownBtn = certaintyBtns.find((b) =>
        (b.textContent ?? '').includes('Hoàn toàn không nhớ giờ sinh'),
      );

      let yearPlaceholderFits = false;
      let yearMeasuredPx = 0;
      let yearContentPx = 0;
      if (yearEl instanceof HTMLInputElement) {
        const cs = window.getComputedStyle(yearEl);
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
          yearMeasuredPx = Math.round(ctx.measureText(yearEl.placeholder || 'VD: 2006').width);
        }
        yearContentPx = Math.round(
          yearEl.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
        );
        yearPlaceholderFits = yearContentPx >= yearMeasuredPx && yearEl.scrollWidth <= yearEl.clientWidth;
      }

      const selectFonts = [genderEl, shichenEl]
        .filter((el) => el instanceof HTMLSelectElement)
        .map((el) => ({
          id: el.id,
          fontSizePx: parseFloat(window.getComputedStyle(el).fontSize),
        }));

      const unknownRect = unknownBtn?.getBoundingClientRect();
      return {
        overflowPx,
        yearPlaceholderFits,
        yearMeasuredPx,
        yearContentPx,
        selectFonts,
        certaintyBtnCount: certaintyBtns.length,
        hasExactUnknownLabel: Boolean(unknownBtn),
        unknownOutOfBounds: unknownRect
          ? unknownRect.right > window.innerWidth || unknownRect.left < 0
          : true,
      };
    });
    if (mobileStep1Metrics.overflowPx > 0) {
      failures.push(`[11-mobile-step1] Horizontal overflow ${mobileStep1Metrics.overflowPx}px`);
    }
    if (!mobileStep1Metrics.yearPlaceholderFits) {
      failures.push(`[11-mobile-step1] Year placeholder "VD: 2006" clipped: ${JSON.stringify(mobileStep1Metrics)}`);
    }
    if (!mobileStep1Metrics.hasExactUnknownLabel || mobileStep1Metrics.unknownOutOfBounds) {
      failures.push(`[11-mobile-step1] Certainty tabs issue: ${JSON.stringify(mobileStep1Metrics)}`);
    }
    for (const sf of mobileStep1Metrics.selectFonts) {
      if (sf.fontSizePx < 16) {
        failures.push(`[11-mobile-step1] <select id="${sf.id}"> font-size ${sf.fontSizePx}px < 16px`);
      }
    }
    const p11 = path.join(opts.outDir, '11-mobile-step1.png');
    await mPage.screenshot({ path: p11 });
    await switchThemeMode(mPage, 'son-mai');

    await mPage.goto(`${targetUrl}/${USER_REF_HASH}`, { waitUntil: 'networkidle', timeout: 30_000 });
    await mPage.locator('#sac-phong-palace-heading').waitFor({ state: 'visible' });
    await settleScene(mPage, 1100);
    const mobileGl = await checkSpatialFraming(mPage, '09-mobile-tuvi-scroll', failures);

    // Mobile Touch Swipe Micro-Interaction (PointerEvent horizontal swipe on dock/canvas)
    const preMobileSwipe = await captureCanvasPng(mPage);
    await mPage.evaluate(() => {
      const target =
        document.querySelector('aside.vm-3d-viewport-anchor .vm-dock-card') ??
        document.querySelector('[data-testid="sacred-sanctuary-webgl"] canvas') ??
        document.body;
      const r = target.getBoundingClientRect();
      const cy = Math.round(r.top + r.height * 0.5);
      const sx = Math.round(r.left + r.width * 0.75);
      const ex = Math.round(r.left + r.width * 0.25);
      target.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          pointerId: 7,
          pointerType: 'touch',
          clientX: sx,
          clientY: cy,
        }),
      );
      target.dispatchEvent(
        new PointerEvent('pointermove', {
          bubbles: true,
          cancelable: true,
          pointerId: 7,
          pointerType: 'touch',
          clientX: Math.round((sx + ex) / 2),
          clientY: cy,
        }),
      );
      target.dispatchEvent(
        new PointerEvent('pointerup', {
          bubbles: true,
          cancelable: true,
          pointerId: 7,
          pointerType: 'touch',
          clientX: ex,
          clientY: cy,
        }),
      );
    });
    await mPage.waitForTimeout(450);
    const postMobileSwipe = await captureCanvasPng(mPage);
    const mobileSwipeDiff =
      preMobileSwipe && postMobileSwipe ? comparePngFrames(preMobileSwipe, postMobileSwipe) : null;
    if (mobileGl.hasWebGLCanvas && !mobileSwipeDiff?.changed) {
      failures.push(
        `[09-mobile-tuvi-scroll] Mobile touch swipe on 3D canvas produced zero pixel change: ${JSON.stringify(mobileSwipeDiff)}`,
      );
    }

    const p9 = path.join(opts.outDir, '09-mobile-tuvi-scroll.png');
    await mPage.screenshot({ path: p9 });

    // Mobile Gieo Quẻ Dock Framing + 3D Visibility Check
    await mPage.getByRole('button', { name: 'Gieo Xu 3D' }).click();
    await settleScene(mPage, 900);
    await mPage.getByRole('button', { name: 'Tung 3 Xu Cảnh Hưng 3D' }).click();
    await settleScene(mPage, 1650);
    const mobileDockFraming = await checkDockFraming(mPage, '10-mobile-gieo-que-dock', failures);
    const mobileHeaderBottom = await mPage.evaluate(() => {
      const hdr = document.querySelector('header.vm-header')?.getBoundingClientRect();
      return hdr ? Math.round(hdr.bottom) : 104;
    });
    const p10 = path.join(opts.outDir, '10-mobile-gieo-que-dock.png');
    const p10Buf = await mPage.screenshot({ path: p10 });
    const openWindowTopPx = mobileHeaderBottom + 4;
    const openWindowBottomPx = (mobileDockFraming.dockCard?.top ?? 340) - 4;
    const openWindowHeightPx = openWindowBottomPx - openWindowTopPx;
    let mobileHexagramStats = null;
    let mobileCoinDishStats = null;
    if (openWindowHeightPx < 140) {
      failures.push(
        `[10-mobile-gieo-que-dock] Open 3D window between header (${mobileHeaderBottom}px) and dock (${mobileDockFraming.dockCard?.top}px) too small (${openWindowHeightPx}px)`,
      );
    } else {
      const midY = (openWindowTopPx + openWindowBottomPx) / 2;
      mobileHexagramStats = computePngLumaStats(p10Buf, {
        x0: 0.15,
        y0: openWindowTopPx / 844,
        x1: 0.85,
        y1: midY / 844,
      });
      mobileCoinDishStats = computePngLumaStats(p10Buf, {
        x0: 0.15,
        y0: midY / 844,
        x1: 0.85,
        y1: openWindowBottomPx / 844,
      });
      if (mobileHexagramStats && (mobileHexagramStats.stdDevLuma < 4 || mobileHexagramStats.brightGoldHighlightPixels < 10)) {
        failures.push(
          `[10-mobile-gieo-que-dock] Mobile hexagram lines not clearly visible in upper window: ${JSON.stringify(mobileHexagramStats)}`,
        );
      }
      if (mobileCoinDishStats && (mobileCoinDishStats.stdDevLuma < 4 || mobileCoinDishStats.brightGoldHighlightPixels < 10)) {
        failures.push(
          `[10-mobile-gieo-que-dock] Mobile 3-coin dish not clearly visible in lower window: ${JSON.stringify(mobileCoinDishStats)}`,
        );
      }
    }

    // Mobile Quick Divination ("Gieo Quẻ Hỏi Việc Ngay", !hasBirthProfile, rectification === null)
    await mPage.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30_000 });
    await settleScene(mPage, 600);
    await mPage.getByRole('button', { name: 'Gieo Quẻ Hỏi Việc Ngay' }).click();
    await mPage.locator('.vm-dock-card').waitFor({ state: 'visible' });
    await settleScene(mPage, 1650);
    await checkSpatialFraming(mPage, '10b-mobile-quick-gieo-que', failures);
    const mobileQuickDockFraming = await checkDockFraming(
      mPage,
      '10b-mobile-quick-gieo-que',
      failures,
    );
    const mobileQuickHeaderBottom = await mPage.evaluate(() => {
      const hdr = document.querySelector('header.vm-header')?.getBoundingClientRect();
      return hdr ? Math.round(hdr.bottom) : 104;
    });
    const p10b = path.join(opts.outDir, '10b-mobile-quick-gieo-que.png');
    const p10bBuf = await mPage.screenshot({ path: p10b });
    const qWinTop = mobileQuickHeaderBottom + 4;
    const qWinBottom = (mobileQuickDockFraming.dockCard?.top ?? 380) - 4;
    const qWinHeight = qWinBottom - qWinTop;
    let mobileQuickHexStats = null;
    let mobileQuickCoinStats = null;
    if (qWinHeight < 140) {
      failures.push(
        `[10b-mobile-quick-gieo-que] Open 3D window too small (${qWinHeight}px)`,
      );
    } else {
      const qMidY = (qWinTop + qWinBottom) / 2;
      mobileQuickHexStats = computePngLumaStats(p10bBuf, {
        x0: 0.15,
        y0: qWinTop / 844,
        x1: 0.85,
        y1: qMidY / 844,
      });
      mobileQuickCoinStats = computePngLumaStats(p10bBuf, {
        x0: 0.15,
        y0: qMidY / 844,
        x1: 0.85,
        y1: qWinBottom / 844,
      });
      if (mobileQuickHexStats && (mobileQuickHexStats.stdDevLuma < 4 || mobileQuickHexStats.brightGoldHighlightPixels < 10)) {
        failures.push(
          `[10b-mobile-quick-gieo-que] Quick divination mobile hexagram lines not visible: ${JSON.stringify(mobileQuickHexStats)}`,
        );
      }
      if (mobileQuickCoinStats && (mobileQuickCoinStats.stdDevLuma < 4 || mobileQuickCoinStats.brightGoldHighlightPixels < 10)) {
        failures.push(
          `[10b-mobile-quick-gieo-que] Quick divination mobile 3-coin dish not visible: ${JSON.stringify(mobileQuickCoinStats)}`,
        );
      }
    }

    await mPage.getByRole('button', { name: 'Ngắm 4 Bia Đá Tứ Trụ' }).click();
    await settleScene(mPage, 1100);
    await checkSpatialFraming(mPage, '10c-mobile-quick-bat-tu', failures);
    const mobileQuickBatTuDockFraming = await checkDockFraming(
      mPage,
      '10c-mobile-quick-bat-tu',
      failures,
    );
    const p10c = path.join(opts.outDir, '10c-mobile-quick-bat-tu.png');
    const p10cBuf = await mPage.screenshot({ path: p10c });
    const mobileQuickBatTuStats =
      qWinHeight >= 140
        ? computePngLumaStats(p10cBuf, {
            x0: 0.05,
            y0: qWinTop / 844,
            x1: 0.95,
            y1: qWinBottom / 844,
          })
        : null;
    if (mobileQuickBatTuStats && mobileQuickBatTuStats.stdDevLuma < 4) {
      failures.push(
        `[10c-mobile-quick-bat-tu] Quick divination 4 Bazi steles not clearly visible: ${JSON.stringify(mobileQuickBatTuStats)}`,
      );
    }

    report.scenes.mobile = {
      thienThoi: p8,
      thienThoiHoangGiay: p8b,
      mobileBox1,
      mobileLandingWindow,
      step1: p11,
      mobileStep1Metrics,
      tuviScroll: p9,
      mobileSwipeDiff,
      gieoQue: p10,
      mobileDockFraming,
      mobileHexagramStats,
      mobileCoinDishStats,
      quickGieoQue: p10b,
      mobileQuickDockFraming,
      mobileQuickHexStats,
      mobileQuickCoinStats,
      quickBatTu: p10c,
      mobileQuickBatTuDockFraming,
      mobileQuickBatTuStats,
    };
    await mContext.close();

    // --- DESKTOP 1024x768 & MOBILE 360x740 (Galaxy A03s CSS viewport) Compact Matrix ---
    const d1024Ctx = await browser.newContext({
      viewport: { width: 1024, height: 768 },
      deviceScaleFactor: 1,
    });
    await d1024Ctx.addInitScript(() => {
      window.__VANMENH_FORCE_WEBGL__ = true;
    });
    const d1024Page = await d1024Ctx.newPage();
    d1024Page.on('pageerror', (err) => failures.push(`[1024x768/pageerror] ${err.message}`));
    await d1024Page.goto(`${targetUrl}/${USER_REF_HASH}`, { waitUntil: 'networkidle', timeout: 30_000 });
    await d1024Page.locator('#sac-phong-palace-heading').waitFor({ state: 'visible' });
    await settleScene(d1024Page, 1000);
    await checkSpatialFraming(d1024Page, '13-desktop-1024x768-tuvi', failures);
    const d1024Box = await checkBox3NonOcclusion(d1024Page, '13-desktop-1024x768-tuvi', failures);
    const d1024HeaderH = await d1024Page.evaluate(
      () => Math.round(document.querySelector('header.vm-header')?.getBoundingClientRect().height ?? 0),
    );
    if (d1024HeaderH > 78) {
      failures.push(`[13-desktop-1024x768-tuvi] Desktop 1024px header wrapped (${d1024HeaderH}px > 78px)`);
    }
    const p13 = path.join(opts.outDir, '13-desktop-1024x768-tuvi.png');
    await d1024Page.screenshot({ path: p13 });
    report.scenes.desktop1024 = { headerHeightPx: d1024HeaderH, box3: d1024Box, screenshot: p13 };
    await d1024Ctx.close();

    const a03sCtx = await browser.newContext({
      viewport: { width: 360, height: 740 },
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
    });
    await a03sCtx.addInitScript(() => {
      window.__VANMENH_FORCE_WEBGL__ = true;
    });
    const a03sPage = await a03sCtx.newPage();
    a03sPage.on('pageerror', (err) => failures.push(`[360x740/pageerror] ${err.message}`));
    await a03sPage.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30_000 });
    await settleScene(a03sPage, 1000);
    await checkSpatialFraming(a03sPage, '14-mobile-360x740-thien-thoi', failures);
    const a03sBox = await checkBox3NonOcclusion(a03sPage, '14-mobile-360x740-thien-thoi', failures);
    const a03sHeaderH = await a03sPage.evaluate(
      () => Math.round(document.querySelector('header.vm-header')?.getBoundingClientRect().height ?? 0),
    );
    if (a03sHeaderH > 104) {
      failures.push(`[14-mobile-360x740-thien-thoi] 360px header too tall (${a03sHeaderH}px > 104px)`);
    }
    const p14 = path.join(opts.outDir, '14-mobile-360x740-thien-thoi.png');
    await a03sPage.screenshot({ path: p14 });

    // Verify Realm IV "Thu gọn 3D" collapse toggle on 360x740
    await a03sPage.goto(`${targetUrl}/${USER_REF_HASH}`, { waitUntil: 'networkidle', timeout: 30_000 });
    await a03sPage.locator('#sac-phong-palace-heading').waitFor({ state: 'visible' });
    await settleScene(a03sPage, 900);
    const collapseBtn = a03sPage.getByRole('button', { name: 'Thu gọn 3D' });
    await collapseBtn.click();
    await a03sPage.waitForTimeout(250);
    const collapsedSlotH = await a03sPage.evaluate(() => ({
      slotH: Math.round(document.querySelector('.vm-stage-slot')?.getBoundingClientRect().height ?? -1),
      frameloopState: window.__vmDiag?.frameloopState ?? null,
    }));
    if (collapsedSlotH.slotH > 2 || collapsedSlotH.frameloopState !== 'suspended') {
      failures.push(
        `[14b-mobile-360x740-collapse3d] Expected collapsed slot <= 2px & suspended loop, got ${JSON.stringify(collapsedSlotH)}`,
      );
    }
    report.scenes.mobile360 = {
      headerHeightPx: a03sHeaderH,
      box3: a03sBox,
      collapsedSlotH,
      screenshot: p14,
    };
    await a03sCtx.close();

    // --- MOBILE 390x844: 2D Hoàng Giấy Fallback Contrast Check ---
    const fallbackCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      hasTouch: true,
      isMobile: true,
      reducedMotion: 'reduce',
    });
    const fPage = await fallbackCtx.newPage();
    fPage.on('pageerror', (err) => failures.push(`[mobile-2d-fallback/pageerror] ${err.message}`));
    await fPage.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30_000 });
    await settleScene(fPage, 500);
    await switchThemeMode(fPage, 'hoang-giay');
    await settleScene(fPage, 400);

    const fallbackCheck = await fPage.evaluate(() => {
      const fb = document.querySelector('[data-testid="sacred-sanctuary-fallback-2d"]');
      const title = document.querySelector('.vm-threshold-cta-dock .vm-hero-title');
      const dock = document.querySelector('.vm-threshold-cta-dock');
      const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      if (!fb || !title || !dock) {
        return { found: false, overflowPx };
      }
      const titleRect = title.getBoundingClientRect();
      const dockRect = dock.getBoundingClientRect();
      const cs = window.getComputedStyle(title);
      return {
        found: true,
        overflowPx,
        titleColor: cs.color,
        titleRect: {
          left: Math.round(titleRect.left),
          top: Math.round(titleRect.top),
          right: Math.round(titleRect.right),
          bottom: Math.round(titleRect.bottom),
        },
        dockTop: Math.round(dockRect.top),
      };
    });

    const p12 = path.join(opts.outDir, '12-mobile-hoang-giay-2d-fallback.png');
    const p12Buf = await fPage.screenshot({ path: p12 });
    let fallbackContrastRatio = null;
    if (!fallbackCheck.found || fallbackCheck.overflowPx > 0) {
      failures.push(`[12-mobile-hoang-giay-2d-fallback] Fallback check failed: ${JSON.stringify(fallbackCheck)}`);
    } else {
      const img = decodePng(p12Buf);
      // Sample pixels inside dock top margin just left/right/above "Tịnh Tâm Quán Mệnh" (around title top, away from text glyph)
      if (img) {
        const sampleY = Math.min(img.height - 2, Math.max(1, Math.round((fallbackCheck.dockTop + 6) * 2)));
        const sampleXStart = Math.max(0, Math.round((fallbackCheck.titleRect.left + 12) * 2));
        const sampleXEnd = Math.min(img.width - 1, Math.round((fallbackCheck.titleRect.right - 12) * 2));
        let lumSum = 0;
        let lumCount = 0;
        for (let sx = sampleXStart; sx <= sampleXEnd; sx += 4) {
          const idx = (sampleY * img.width + sx) * img.bpp;
          const lin = (c) => {
            const v = c / 255;
            return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
          };
          const l = 0.2126 * lin(img.pixels[idx]) + 0.7152 * lin(img.pixels[idx + 1]) + 0.0722 * lin(img.pixels[idx + 2]);
          lumSum += l;
          lumCount += 1;
        }
        const bgLum = lumSum / Math.max(1, lumCount);
        const rgbMatch = fallbackCheck.titleColor.match(/\d+/g)?.map(Number) ?? [87, 60, 3];
        const linFg = (c) => {
          const v = c / 255;
          return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        };
        const fgLum = 0.2126 * linFg(rgbMatch[0]) + 0.7152 * linFg(rgbMatch[1]) + 0.0722 * linFg(rgbMatch[2]);
        fallbackContrastRatio =
          Math.round(((Math.max(bgLum, fgLum) + 0.05) / (Math.min(bgLum, fgLum) + 0.05)) * 100) / 100;
        if (fallbackContrastRatio < 4.5) {
          failures.push(
            `[12-mobile-hoang-giay-2d-fallback] Contrast behind "Tịnh Tâm Quán Mệnh" too low (${fallbackContrastRatio}:1 < 4.5:1)`,
          );
        }
      }
    }
    report.scenes.mobile2dFallback = {
      screenshot: p12,
      fallbackCheck,
      fallbackContrastRatio,
    };
    await fallbackCtx.close();
  } finally {
    if (browser) {
      try {
        await browser.close();
      } catch {
        // Ignore browser teardown errors so serve-e2e cleanup always runs
      }
    }
    stopServerProcess(srvProc);
  }

  const reportPath = path.join(opts.outDir, 'audit-3d-report.json');
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));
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
