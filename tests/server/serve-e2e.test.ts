import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const REPO_ROOT = path.resolve(__dirname, '../..');
const WEB_DIR = path.join(REPO_ROOT, 'apps', 'web');
const DIST_INDEX = path.join(WEB_DIR, 'dist', 'index.html');
const SERVE_SCRIPT = path.join(WEB_DIR, 'scripts', 'serve-e2e.mjs');

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      if (!addr || typeof addr === 'string') {
        srv.close(() => reject(new Error('Failed to get ephemeral port')));
        return;
      }
      const port = addr.port;
      srv.close((err) => (err ? reject(err) : resolve(port)));
    });
  });
}

async function waitForHealth(baseUrl: string, timeoutMs = 15_000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${baseUrl}/api/health`);
      if (res.status === 200) {
        const json = (await res.json()) as { ok?: boolean };
        if (json.ok === true) return;
      }
    } catch {
      // Server still starting
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timed out waiting for ${baseUrl}/api/health`);
}

describe('Local Same-Origin E2E Server (apps/web/scripts/serve-e2e.mjs)', () => {
  let serverProc: ChildProcess | null = null;
  let baseUrl = '';

  beforeAll(async () => {
    if (!fs.existsSync(DIST_INDEX)) {
      execFileSync(process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', ['--filter', '@vanmenh/web', 'build'], {
        cwd: REPO_ROOT,
        stdio: 'inherit',
        shell: process.platform === 'win32',
      });
    }
    const port = await getFreePort();
    baseUrl = `http://127.0.0.1:${port}`;
    serverProc = spawn(
      process.execPath,
      [SERVE_SCRIPT, '--port', String(port), '--rate-limit-max', '25', '--rate-limit-window-ms', '4000'],
      { cwd: REPO_ROOT, stdio: 'pipe' },
    );
    await waitForHealth(baseUrl);
  }, 30_000);

  afterAll(() => {
    if (serverProc && !serverProc.killed) {
      serverProc.kill('SIGTERM');
    }
  });

  it('serves GET / with hardened security headers and blocks .map probes with 404', async () => {
    const rootRes = await fetch(`${baseUrl}/`);
    expect(rootRes.status).toBe(200);
    expect(rootRes.headers.get('x-content-type-options')).toBe('nosniff');
    expect(rootRes.headers.get('x-frame-options')).toBe('DENY');
    expect(rootRes.headers.get('referrer-policy')).toBe('no-referrer');
    expect(rootRes.headers.get('content-security-policy')).toContain("default-src 'self'");

    const mapProbe = await fetch(`${baseUrl}/assets/index.js.map`);
    expect(mapProbe.status).toBe(404);

    const spaProbe = await fetch(`${baseUrl}/kb/vanmenh_rules.json`);
    expect(spaProbe.status).toBe(200);
    expect(spaProbe.headers.get('content-type')).toContain('text/html');
    const html = await spaProbe.text();
    expect(html).not.toContain('VM-CT-');
  });

  it('routes /api/* cleanly and enforces 404 on unknown API routes and 429 rate limiting', async () => {
    const unknownApi = await fetch(`${baseUrl}/api/nonexistent`);
    expect(unknownApi.status).toBe(404);
    expect(unknownApi.headers.get('cache-control')).toContain('no-store');

    const bundleRes = await fetch(`${baseUrl}/api/chart/bundle`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Nguyễn Thanh Thế',
        gender: 'male',
        year: 2006,
        month: 8,
        day: 31,
        hour: 1,
        minute: 45,
        birthLocation: 'Thái Bình',
        currentLocation: 'Hà Nội',
        activeSilo: 'nam-phai',
        targetYear: 2026,
      }),
    });
    expect(bundleRes.status).toBe(200);
    expect(bundleRes.headers.get('cache-control')).toContain('no-store');

    let hit429: Response | null = null;
    for (let i = 0; i < 40; i++) {
      const r = await fetch(`${baseUrl}/api/locations?q=Ha&limit=1`);
      if (r.status === 429) {
        hit429 = r;
        break;
      }
    }
    expect(hit429).not.toBeNull();
    expect(hit429!.headers.get('retry-after')).toBeTruthy();
  });
});
