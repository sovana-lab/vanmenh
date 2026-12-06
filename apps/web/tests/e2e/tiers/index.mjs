import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import {
  killProcessTree,
  resolveChromiumExecutable,
  resolveTarget,
} from './_helpers.mjs';
import { TIER1_TESTS } from './tier1-features.mjs';
import { TIER2_TESTS } from './tier2-boundaries.mjs';
import { TIER3_TESTS } from './tier3-pairwise.mjs';
import { TIER4_TESTS } from './tier4-journeys.mjs';
import { V2_TESTS } from './v2-suite.mjs';

export const ALL_V1_TESTS = [
  ...TIER1_TESTS,
  ...TIER2_TESTS,
  ...TIER3_TESTS,
  ...TIER4_TESTS,
];

export const ALL_TESTS = ALL_V1_TESTS;

export function printUsage(scriptName = 'node apps/web/tests/e2e/tiers/index.mjs') {
  console.log(`Usage: ${scriptName} [options]

Options:
  --url <live_url>       Run against an already-running URL (skips local serve-e2e.mjs)
  --port <number>        Local serve-e2e port (default: ephemeral free port on 127.0.0.1)
  --server preview|dev   Accepted for CLI compatibility (local runs use serve-e2e.mjs)
  --tier 1|2|3|4         Filter to specific tier (comma-separated or repeated allowed)
  --v2[=m1,m2,...]       Include V2 Cloud Loop opaque-box specs (optionally filter milestones)
  --v2-only[=m1,...]     Run ONLY V2 Cloud Loop specs (omits V1 tests)
  --list                 Print structured test inventory without launching browser
  --json                 Emit structured JSON output to stdout
  --headed               Run Chromium with headless: false
  --test-rate-limit      Enable HTTP 429 burst test against remote --url targets
  --skip-bundle          Skip local dist/assets bundle inspection
  --help, -h             Show this help`);
}

function parseMilestoneFilter(rawVal, opts) {
  const trimmed = String(rawVal ?? '').trim();
  if (!trimmed) {
    throw new Error('Invalid empty V2 milestone filter (expected m1..m6)');
  }
  for (const part of trimmed.split(',')) {
    const clean = part.trim().toLowerCase().replace(/^v2-/, '');
    if (!['m1', 'm2', 'm3', 'm4', 'm5', 'm6'].includes(clean)) {
      throw new Error(`Invalid V2 milestone filter '${part}' (expected m1..m6)`);
    }
    opts.v2Milestones.add(clean);
  }
}

export function parseArgs(argv) {
  const opts = {
    url: null,
    port: null,
    serverMode: 'preview',
    serverExplicit: false,
    tiers: new Set([1, 2, 3, 4]),
    tierFiltered: false,
    v2: false,
    v2Only: false,
    v2Milestones: new Set(),
    list: false,
    json: false,
    headed: false,
    testRateLimit: false,
    skipBundle: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--') {
      // pnpm forwards a literal `--` separator when running `pnpm test:e2e -- --v2`
      continue;
    } else if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else if (arg === '--list') {
      opts.list = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--headed') {
      opts.headed = true;
    } else if (arg === '--test-rate-limit') {
      opts.testRateLimit = true;
    } else if (arg === '--skip-bundle') {
      opts.skipBundle = true;
    } else if (arg === '--v2' || arg.startsWith('--v2=')) {
      opts.v2 = true;
      if (arg.includes('=')) {
        parseMilestoneFilter(arg.slice('--v2='.length), opts);
      }
    } else if (arg === '--v2-only' || arg.startsWith('--v2-only=')) {
      opts.v2 = true;
      opts.v2Only = true;
      if (arg.includes('=')) {
        parseMilestoneFilter(arg.slice('--v2-only='.length), opts);
      }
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
      const num = Number(val);
      if (!Number.isInteger(num) || num <= 0 || num > 65535) {
        throw new Error(`Invalid --port value: ${val}`);
      }
      opts.port = num;
    } else if (arg === '--server' || arg.startsWith('--server=')) {
      const val = arg.includes('=') ? arg.slice('--server='.length) : argv[++i];
      if (val !== 'preview' && val !== 'dev') {
        throw new Error(`Invalid --server value: ${val} (expected preview|dev)`);
      }
      opts.serverMode = val;
      opts.serverExplicit = true;
    } else if (arg === '--tier' || arg.startsWith('--tier=')) {
      const val = arg.includes('=') ? arg.slice('--tier='.length) : argv[++i];
      if (!val) throw new Error('--tier requires 1, 2, 3, or 4');
      if (!opts.tierFiltered) {
        opts.tiers = new Set();
        opts.tierFiltered = true;
      }
      for (const part of val.split(',')) {
        const t = Number(part.trim());
        if (![1, 2, 3, 4].includes(t)) {
          throw new Error(`Invalid --tier value: ${part}`);
        }
        opts.tiers.add(t);
      }
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }
  return opts;
}

export function selectTests(opts) {
  const v1Pool = opts.v2Only ? [] : ALL_V1_TESTS;
  const v2Pool = opts.v2
    ? V2_TESTS.filter(
        (t) => opts.v2Milestones.size === 0 || opts.v2Milestones.has(t.milestone),
      )
    : [];
  return [...v1Pool, ...v2Pool].filter((t) => opts.tiers.has(t.tier));
}

export function buildInventoryReport(tests) {
  const byTier = { T1: 0, T2: 0, T3: 0, T4: 0 };
  const byFeature = { R1: 0, R2: 0, R3: 0, R4: 0, R5: 0 };
  const byMilestone = {};
  for (const t of tests) {
    byTier[`T${t.tier}`] = (byTier[`T${t.tier}`] ?? 0) + 1;
    for (const f of t.feature.split(',')) {
      const key = f.trim();
      if (key) byFeature[key] = (byFeature[key] ?? 0) + 1;
    }
    if (t.milestone) {
      byMilestone[t.milestone] = (byMilestone[t.milestone] ?? 0) + 1;
    }
  }
  return {
    total: tests.length,
    byTier,
    byFeature,
    ...(Object.keys(byMilestone).length > 0 ? { byMilestone } : {}),
    tests: tests.map((t) => ({
      id: t.id,
      tier: t.tier,
      feature: t.feature,
      ...(t.milestone ? { milestone: t.milestone } : {}),
      name: t.name,
    })),
  };
}

export async function runTiersCli(argv = process.argv.slice(2), scriptLabel = 'vanmenh-tiers') {
  const opts = parseArgs(argv);
  if (opts.help) {
    printUsage();
    return;
  }

  const selectedTests = selectTests(opts);
  if (opts.list) {
    const inv = buildInventoryReport(selectedTests);
    if (opts.json) {
      process.stdout.write(`${JSON.stringify(inv, null, 2)}\n`);
    } else {
      console.log(
        `[${scriptLabel}] Inventory: ${inv.total} tests (Tiers: ${JSON.stringify(inv.byTier)}${inv.byMilestone ? `, V2: ${JSON.stringify(inv.byMilestone)}` : ''})`,
      );
      for (const t of inv.tests) {
        const tag = t.milestone ? `[V2-${t.milestone.toUpperCase()}]` : '';
        console.log(`  [T${t.tier}][${t.feature}]${tag} ${t.id}: ${t.name}`);
      }
    }
    return;
  }

  const log = opts.json ? (...a) => console.error(...a) : (...a) => console.log(...a);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vanmenh-e2e-tiers-'));
  let serverProc = null;
  let browser = null;
  let cleaningUp = false;

  const cleanupSignal = (signal) => {
    if (cleaningUp) return;
    cleaningUp = true;
    const exitCode = signal === 'SIGTERM' ? 143 : 130;
    Promise.resolve(browser?.close())
      .catch(() => {})
      .finally(() => {
        killProcessTree(serverProc);
        fs.rmSync(tmpDir, { recursive: true, force: true });
        process.exit(exitCode);
      });
  };
  process.on('SIGINT', cleanupSignal);
  process.on('SIGTERM', cleanupSignal);

  try {
    const target = await resolveTarget({ url: opts.url, port: opts.port });
    serverProc = target.serverProc;
    log(
      target.isLiveUrl
        ? `[${scriptLabel}] Targeting live URL: ${target.targetUrl}`
        : `[${scriptLabel}] Started local serve-e2e.mjs at ${target.targetUrl}`,
    );

    const executablePath = resolveChromiumExecutable();
    browser = await chromium.launch({
      headless: !opts.headed,
      ...(executablePath ? { executablePath } : {}),
    });

    const ctxEnv = {
      browser,
      targetUrl: target.targetUrl,
      targetOrigin: target.targetOrigin,
      isLiveUrl: target.isLiveUrl,
      testRateLimit: opts.testRateLimit,
      skipBundle: opts.skipBundle,
      tmpDir,
    };

    const results = [];
    for (const tc of selectedTests) {
      const start = Date.now();
      try {
        await tc.fn(ctxEnv);
        const durationMs = Date.now() - start;
        results.push({
          id: tc.id,
          tier: tc.tier,
          feature: tc.feature,
          ...(tc.milestone ? { milestone: tc.milestone } : {}),
          name: tc.name,
          status: 'PASS',
          durationMs,
        });
        log(`[PASS] ${tc.id} (${durationMs}ms) — ${tc.name}`);
      } catch (err) {
        const durationMs = Date.now() - start;
        const message = err instanceof Error ? err.message : String(err);
        results.push({
          id: tc.id,
          tier: tc.tier,
          feature: tc.feature,
          ...(tc.milestone ? { milestone: tc.milestone } : {}),
          name: tc.name,
          status: 'FAIL',
          durationMs,
          error: message,
        });
        log(`[FAIL] ${tc.id} (${durationMs}ms) — ${tc.name}\n       ${message.split('\n')[0]}`);
      }
    }

    const passed = results.filter((r) => r.status === 'PASS').length;
    const failed = results.filter((r) => r.status === 'FAIL').length;
    const tierSummary = {};
    for (const tier of [1, 2, 3, 4]) {
      const tr = results.filter((r) => r.tier === tier);
      if (tr.length > 0) {
        tierSummary[`T${tier}`] = {
          total: tr.length,
          passed: tr.filter((r) => r.status === 'PASS').length,
          failed: tr.filter((r) => r.status === 'FAIL').length,
        };
      }
    }
    const featureSummary = {};
    for (const f of ['R1', 'R2', 'R3', 'R4', 'R5']) {
      const fr = results.filter((r) => r.feature.split(',').includes(f));
      if (fr.length > 0) {
        featureSummary[f] = {
          total: fr.length,
          passed: fr.filter((r) => r.status === 'PASS').length,
          failed: fr.filter((r) => r.status === 'FAIL').length,
        };
      }
    }

    const report = {
      targetUrl: target.targetUrl,
      v2Enabled: opts.v2,
      total: results.length,
      passed,
      failed,
      tierSummary,
      featureSummary,
      results,
    };

    if (opts.json) {
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    } else {
      log('\n--- Summary ---');
      log(`Target: ${target.targetUrl}`);
      log(`Total: ${report.total} | Passed: ${passed} | Failed: ${failed}`);
      log(`By Tier: ${JSON.stringify(tierSummary)}`);
      log(`By Feature: ${JSON.stringify(featureSummary)}`);
    }

    if (failed > 0) {
      process.exitCode = 1;
    }
  } finally {
    process.off('SIGINT', cleanupSignal);
    process.off('SIGTERM', cleanupSignal);
    try {
      await browser?.close();
    } catch {
      // Ignore browser close failure during teardown
    }
    killProcessTree(serverProc);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const isDirectEntry =
  Boolean(process.argv[1]) &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isDirectEntry) {
  runTiersCli(process.argv.slice(2), 'vanmenh-tiers').catch((err) => {
    console.error('[vanmenh-tiers] FATAL:', err);
    process.exit(1);
  });
}
