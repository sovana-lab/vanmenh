import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';

const REPO_ROOT = path.resolve(__dirname, '../..');
const WEB_DIR = path.join(REPO_ROOT, 'apps', 'web');
const DIST_DIR = path.join(WEB_DIR, 'dist');
const ASSETS_DIR = path.join(DIST_DIR, 'assets');

const FORBIDDEN_CHUNK_PATTERNS = [
  /vanmenh-kb-/i,
  /vanmenh-rect-bank/i,
  /ephemeris_1900_2100/i,
  /sovana-engine/i,
  /vn_bi_temporal_geo/i,
  /vn_tz_regimes/i,
  /(?:^|[-_/])three(?:[-_.]|$)/i,
  /react-three/i,
];

const FORBIDDEN_IDENTIFIERS = [
  '@vanmenh/kb',
  'vanmenh-rect-bank',
  'ephemeris_1900_2100.bin',
  '@sovana/kernel',
  '@sovana/solver',
  '@sovana/geo-time',
  '@react-three/fiber',
  '@react-three/drei',
  'sacred-sanctuary-webgl',
  '"VM-CT-',
  'VM-CT-',
  '"VM-PT-',
  'VM-PT-',
  'PHA_TOAI_BY_BRANCH_MOD3',
  'sourceMappingURL',
];

function walkFiles(dir: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

describe('Client Bundle Decoupling & Zero-Leak Security Verification', () => {
  beforeAll(() => {
    if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
      execFileSync(process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm', ['--filter', '@vanmenh/web', 'build'], {
        cwd: REPO_ROOT,
        stdio: 'inherit',
        shell: process.platform === 'win32',
        env: { ...process.env, NODE_ENV: 'production' },
      });
    }
  });

  it('has zero proprietary @sovana/* or @vanmenh/* dependencies or imports in apps/web', () => {
    const webPkg = JSON.parse(fs.readFileSync(path.join(WEB_DIR, 'package.json'), 'utf8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const allDeps = { ...(webPkg.dependencies ?? {}), ...(webPkg.devDependencies ?? {}) };
    for (const depName of Object.keys(allDeps)) {
      expect(depName.startsWith('@sovana/')).toBe(false);
      expect(depName.startsWith('@vanmenh/')).toBe(false);
    }

    const srcAndUnitFiles = [
      ...walkFiles(path.join(WEB_DIR, 'src')),
      ...walkFiles(path.join(WEB_DIR, 'tests')).filter((f) => !f.includes(`${path.sep}e2e${path.sep}`)),
    ];
    for (const file of srcAndUnitFiles) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content).not.toMatch(/@sovana\/|@vanmenh\/|engineBridge|locationSearch/);
    }
  });

  it('emits 0 .map files, index-*.js < 280 KB, and 0 proprietary chunks or identifiers in apps/web/dist', () => {
    const distFiles = walkFiles(DIST_DIR);
    const mapFiles = distFiles.filter((f) => f.endsWith('.map'));
    expect(mapFiles).toEqual([]);

    const assetEntries = fs.readdirSync(ASSETS_DIR);
    const indexChunks = assetEntries.filter((f) => /^index-.*\.js$/i.test(f));
    expect(indexChunks.length).toBeGreaterThanOrEqual(1);
    for (const idxFile of indexChunks) {
      const size = fs.statSync(path.join(ASSETS_DIR, idxFile)).size;
      expect(size).toBeLessThan(280 * 1024);
    }

    for (const file of distFiles) {
      const relPath = path.relative(DIST_DIR, file).split(path.sep).join('/');
      for (const pat of FORBIDDEN_CHUNK_PATTERNS) {
        expect(pat.test(relPath), `Forbidden file in dist: ${relPath}`).toBe(false);
      }
      expect(path.basename(file).toLowerCase()).not.toBe('ephemeris_1900_2100.bin');
    }

    const textFiles = distFiles.filter((f) => /\.(js|mjs|json|html|css)$/i.test(f));
    for (const file of textFiles) {
      const content = fs.readFileSync(file, 'utf8');
      for (const ident of FORBIDDEN_IDENTIFIERS) {
        expect(content.includes(ident), `${path.relative(DIST_DIR, file)} leaked ${ident}`).toBe(false);
      }
    }
  });
});
