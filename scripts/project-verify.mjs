#!/usr/bin/env node
import { randomUUID } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { closeSync, lstatSync, mkdirSync, openSync, readSync, fstatSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));
const LEVELS = new Set(['L1', 'L2', 'L3']);
const AREAS = new Set(['kb', 'engine', 'ui', 'qa', 'docs']);
const USAGE = 'Usage: node scripts/project-verify.mjs L1|L2|L3 kb|engine|ui|qa|docs [--plan] [--with-load (L3 only)]';

export function parseArgs([level, area, ...flags]) {
  if (!LEVELS.has(level) || !AREAS.has(area)
    || flags.some(flag => flag !== '--plan' && flag !== '--with-load')
    || new Set(flags).size !== flags.length || (flags.includes('--with-load') && level !== 'L3')) {
    throw new Error(USAGE);
  }
  return { level, area, planOnly: flags.includes('--plan'), withLoad: flags.includes('--with-load') };
}

const step = (id, label, command, args, extra = {}) => ({ id, label, command, args, ...extra });
const pnpm = (id, label, args, extra) => step(id, label, 'pnpm', args, extra);
const node = (id, label, args, extra) => step(id, label, 'node', args, extra);
const server = (id, label, ...files) => pnpm(id, label, [
  'exec', 'vitest', 'run', '--config', 'vitest.server.config.ts', ...files.map(file => 'tests/server/' + file + '.test.ts'),
]);
const web = (id, label, ...files) => pnpm(id, label, [
  '--filter', '@vanmenh/web', 'exec', 'vitest', 'run', ...files,
]);
const validateCompiled = () => pnpm('compiled', 'validate:compiled (KB and Zhou Yi; check-only)', [
  '--filter', '@vanmenh/kb', 'run', 'validate',
]);
const docsDiff = () => step('docs-diff', 'Documentation whitespace and conflict markers', 'git', [
  'diff', '--check', 'HEAD', '--', '*.md', 'docs', 'specs',
]);
const runnerTests = () => node('runner-test', 'Verification runner contract', ['--test', 'scripts/tests/project-verify.test.mjs']);

function targeted(area) {
  switch (area) {
    case 'kb': return [
      server('kb-target', 'KB source and Lục Hào regression', 'liuyao-source-limits', 'liuyao-hidden-dung-than',
        'remaining-evidence-review', 'release-source-disposition', 'source-inventory'),
    ];
    case 'engine': return [server('engine-target', 'Engine and chart contracts', 'chart-rules', 'birth-hour-integrity',
      'invariant-invariance', 'liuyao-hidden-dung-than', 'liuyao-moon-break-contract', 'liuyao-line-hexagram-contract')];
    case 'ui': return [web('ui-target', 'Core reading and mobile UI', 'tests/plain-reading-studio-v2.test.tsx',
      'tests/reading-evidence.test.ts', 'tests/mobile-360-polish.test.tsx', 'tests/web.smoke.test.tsx')];
    case 'qa': return [runnerTests(), server('qa-target', 'QA contracts', 'serve-e2e', 'bundle-security')];
    case 'docs': return [docsDiff(), pnpm('project-docs', 'Project dashboard and task snapshot', ['run','project:check'])];
    default: throw new Error(USAGE);
  }
}

function related(area) {
  switch (area) {
    case 'kb': return [server('kb-related', 'Source integration and reading output', 'tan-bien', 'star-dictionary-coverage',
      'zhouyi-classic', 'expert-synthesis', 'chart-rules')];
    case 'engine': return [
      server('engine-related', 'Engine API and corpus regression', 'api-handlers', 'chart-corpus', 'rectification-engine'),
      pnpm('engine-diff', 'Sovana differential regression', ['run', 'test:diff']),
    ];
    case 'ui': return [
      web('ui-related', 'Related UI regression', 'tests/expert-ui.test.tsx', 'tests/landing-entry.test.tsx',
        'tests/studio-destination.test.ts', 'tests/ui-and-poster.test.tsx', 'tests/qa-phase2-regression.test.tsx'),
      pnpm('web-typecheck', 'Web TypeScript', ['--filter', '@vanmenh/web', 'run', 'typecheck']),
    ];
    case 'qa': return [
      server('qa-related', 'API and local compatibility regression', 'api-handlers', 'mcp-remote', 'worker-guardrails'),
    ];
    case 'docs': return [pnpm('project-inventory', 'API-effective project inventory', ['run','project:audit-data']),
      server('docs-related', 'Public discovery and evidence contracts', 'agent-oracle', 'source-inventory')];
    default: throw new Error(USAGE);
  }
}

export function buildPlan({ level, area, withLoad = false }) {
  if (!LEVELS.has(level) || !AREAS.has(area) || (withLoad && level !== 'L3')) throw new Error(USAGE);
  if (level === 'L1') return targeted(area);
  if (level === 'L2') return [validateCompiled(), ...targeted(area), ...related(area)];
  const built = { requires: ['build'] };
  const load = { ...built, enabled: withLoad, skipReason: 'Long loopback load is opt-in (--with-load).' };
  return [
    runnerTests(),
    pnpm('validate', 'Data validation (compiled KB, Zhou Yi and rectification bank)', ['run', 'validate:data']),
    pnpm('typecheck', 'TypeScript', ['run', 'typecheck']),
    pnpm('workspace-tests', 'Workspace unit tests', ['-r', 'test']),
    pnpm('differential', 'Sovana differential suite', ['run', 'test:diff']),
    pnpm('server', 'Server suite', ['run', 'test:server']),
    pnpm('build', 'Production-format web build (local only)', ['run', 'build']),
    node('bundle', 'Built bundle size, lazy CJK and source-map checks', ['--input-type=module', '-e',
      "import('./apps/web/tests/e2e/tiers/_helpers.mjs').then(m => m.assertBuiltBundleSecurity())"], built),
    node('axe', 'Playwright / Axe (4 viewports)', ['apps/web/tests/e2e/studio-v2-audit.e2e.mjs'], built),
    node('legacy-e2e', 'Legacy Playwright E2E (local)', ['apps/web/tests/e2e/vanmenh.e2e.mjs'], built),
    pnpm('latency', 'Short, direct local chart latency', ['exec', 'vitest', 'run', '--config', 'vitest.latency.config.ts'],
      { files: { CHART_TIMINGS: 'latency.json' } }),
    node('cold', 'Loopback HTTP cold starts (12)', ['scripts/chart-concurrency.mjs'],
      { ...load, env: { CHART_LOAD_COLD_RUNS: '12' }, files: { CHART_LOAD_CSV: 'cold.csv' } }),
    node('burst', 'Loopback HTTP burst load', ['scripts/chart-concurrency.mjs'],
      { ...load, files: { CHART_LOAD_CSV: 'burst.csv' } }),
    node('sustained', 'Loopback HTTP sustained load (5 min)', ['scripts/chart-concurrency.mjs'],
      { ...load, env: { CHART_LOAD_MINUTES: '5' }, files: { CHART_LOAD_CSV: 'sustained.csv' } }),
  ];
}

const INHERITED_ENV = new Set([
  'PATH', 'PATHEXT', 'HOME', 'USERPROFILE', 'HOMEDRIVE', 'HOMEPATH', 'SYSTEMROOT', 'WINDIR',
  'COMSPEC', 'TEMP', 'TMP', 'TMPDIR', 'APPDATA', 'LOCALAPPDATA', 'PROGRAMFILES', 'PROGRAMFILES(X86)',
  'PROGRAMW6432', 'XDG_CACHE_HOME', 'LANG', 'LC_ALL', 'PNPM_HOME', 'COREPACK_HOME',
  'PLAYWRIGHT_BROWSERS_PATH', 'PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH', 'CHROME_EXECUTABLE',
  'VIRTUAL_ENV', 'PYENV_ROOT',
]);

export function buildChildEnv(parent = process.env) {
  return {
    ...Object.fromEntries(Object.entries(parent).filter(([name]) => INHERITED_ENV.has(name.toUpperCase()))),
    PYTHONUTF8: '1',
    GIT_OPTIONAL_LOCKS: '0',
    COREPACK_ENABLE_NETWORK: '0',
    PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: '1',
  };
}

/** No command supplied by CLI or env reaches this function; Windows shim accepts only static simple pnpm tokens. */
export function resolveCommand(command, args, platform = process.platform) {
  if (command === 'node') return { executable: process.execPath, args, windowsVerbatimArguments: false };
  if (command === 'git') return { executable: 'git', args, windowsVerbatimArguments: false };
  if (command !== 'pnpm') throw new Error('Unknown verification executable: ' + command);
  if (platform !== 'win32') return { executable: 'pnpm', args, windowsVerbatimArguments: false };
  if (args.some(arg => !/^[A-Za-z0-9@._/:=+-]+$/.test(arg))) throw new Error('Unsafe pnpm argument on Windows');
  return {
    executable: 'cmd.exe',
    args: ['/d', '/s', '/c', 'pnpm ' + args.join(' ')],
    windowsVerbatimArguments: true,
  };
}

const seconds = (ms) => Math.round(ms / 10) / 100;

export async function runVerification(plan, execute) {
  const steps = [];
  const statusById = new Map();
  for (const gate of plan) {
    let result;
    const missing = (gate.requires ?? []).filter(id => statusById.get(id) !== 'pass');
    if (gate.enabled === false) result = { status: 'skipped', seconds: 0, reason: gate.skipReason };
    else if (missing.length) result = { status: 'skipped', seconds: 0, reason: 'Prerequisite not passed: ' + missing.join(', ') };
    else {
      const started = performance.now();
      try {
        const out = await execute(gate);
        result = { ...out, status: out.exitCode === 0 && !out.error && !out.signal ? 'pass' : 'fail',
          seconds: seconds(performance.now() - started) };
      } catch (error) {
        result = { status: 'fail', exitCode: null, error: error.message, seconds: seconds(performance.now() - started) };
      }
    }
    statusById.set(gate.id, result.status);
    steps.push({ id: gate.id, label: gate.label, ...result });
  }
  return { status: steps.some(x => x.status === 'fail') ? 'fail' : 'pass', steps };
}

function runCommand(gate, root, runDir) {
  const { executable, args, windowsVerbatimArguments } = resolveCommand(gate.command, gate.args);
  const env = {
    ...buildChildEnv(),
    ...gate.env,
    ...Object.fromEntries(Object.entries(gate.files ?? {}).map(([key, file]) => [key, join(runDir, file)])),
  };
  const logPath = join(runDir, gate.id + '.log');
  const log = relative(root, logPath).replaceAll('\\', '/');
  const fd = openSync(logPath, 'wx');
  try {
    writeFileSync(fd, '$ ' + [gate.command, ...gate.args].map(arg => JSON.stringify(arg)).join(' ') + '\n\n');
    console.log('> ' + gate.label + ' (' + log + ')');
    return new Promise(resolvePromise => {
      const child = spawn(executable, args, {
        cwd: root, env, shell: false, windowsHide: true, windowsVerbatimArguments, stdio: ['ignore', fd, fd],
      });
      let spawnError;
      child.once('error', error => { spawnError = error.message; });
      child.once('close', (exitCode, signal) => {
        resolvePromise({
          exitCode, log,
          ...(signal ? { signal } : {}),
          ...(spawnError ? { error: spawnError } : {}),
        });
      });
    });
  } finally {
    closeSync(fd); // child has inherited its handles
  }
}

function gitSnapshot(root) {
  const git = (args) => {
    const r = spawnSync('git', args, {
      cwd: root, env: buildChildEnv(), shell: false, windowsHide: true, encoding: 'utf8', maxBuffer: 1024 * 1024,
    });
    if (r.error || r.status !== 0) throw new Error(r.error?.message ?? r.stderr.trim() ?? 'git failed');
    return r.stdout;
  };
  return {
    head: git(['rev-parse', 'HEAD']).trim(),
    dirty: git(['status', '--porcelain=v1', '--untracked-files=normal', '--', '.', ':(exclude).project-checks']).length > 0,
  };
}

function ensureOutputDirectory(root) {
  const output = join(root, '.project-checks');
  try { mkdirSync(output); } catch (error) { if (error.code !== 'EEXIST') throw error; }
  const stat = lstatSync(output);
  if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('.project-checks must be a real directory');
  return output;
}

function writeLatest(output, runDir, report) {
  const json = JSON.stringify(report, null, 2) + '\n';
  const archived = join(runDir, 'report.json');
  const tmp = join(runDir, 'latest.tmp');
  writeFileSync(archived, json, { flag: 'wx' });
  writeFileSync(tmp, json, { flag: 'wx' });
  renameSync(tmp, join(output, 'latest.json'));
}

function readTail(path) {
  const file = openSync(path, 'r');
  try {
    const size = fstatSync(file).size;
    const data = Buffer.alloc(Math.min(size, 4096));
    const count = readSync(file, data, 0, data.length, size - data.length);
    return data.subarray(0, count).toString('utf8').trimEnd().split(/\r?\n/).slice(-16).join('\n');
  } finally {
    closeSync(file);
  }
}

export async function main(argv = process.argv.slice(2), root = ROOT) {
  const args = parseArgs(argv);
  const plan = buildPlan(args);
  if (args.planOnly) {
    for (const g of plan) {
      const annotation = g.enabled === false ? ' [skipped: ' + g.skipReason + ']'
        : g.requires ? ' [after ' + g.requires.join(', ') + ']' : '';
      console.log(g.id + ': ' + [g.command, ...g.args].map(arg => JSON.stringify(arg)).join(' ') + annotation);
    }
    return 0;
  }

  const output = ensureOutputDirectory(root);
  const lock = join(output, 'run.lock');
  let lockFd;
  try {
    lockFd = openSync(lock, 'wx');
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('Verification lock already exists. If the previous process stopped, verify no checks are running before deleting .project-checks/run.lock.');
    throw error;
  }
  try {
    writeFileSync(lockFd, String(process.pid) + '\n');
    const startedAt = new Date().toISOString();
    const runDir = join(output, startedAt.replace(/[:.]/g, '-') + '_' + randomUUID().slice(0, 8));
    mkdirSync(runDir);
    let git = { head: null, dirty: null };
    let result;
    try { git = gitSnapshot(root); }
    catch (error) {
      result = { status: 'fail', steps: [
        { id: 'git-snapshot', label: 'Local Git snapshot', status: 'fail', seconds: 0, error: error.message },
        ...plan.map(g => ({ id: g.id, label: g.label, status: 'skipped', seconds: 0, reason: 'Could not read the starting Git snapshot.' })),
      ] };
    }
    result ??= await runVerification(plan, gate => runCommand(gate, root, runDir));
    let gitAfter = { head: null, dirty: null };
    try { gitAfter = gitSnapshot(root); } catch { /* An unverified Git state is not current evidence. */ }
    const inputStable = git.head !== null && git.head === gitAfter.head
      && git.dirty === false && gitAfter.dirty === false;
    const report = { level: args.level, area: args.area, git, gitAfter, inputStable,
      ...result, startedAt, finishedAt: new Date().toISOString(),
      loadRequested: args.withLoad, runDir: '.project-checks/' + basename(runDir) };
    writeLatest(output, runDir, report);
    for (const gate of report.steps) {
      console.log(gate.status.toUpperCase() + ' ' + gate.label + ' (' + gate.seconds + 's)' +
        (gate.reason ? ': ' + gate.reason : gate.error ? ': ' + gate.error : ''));
      if (gate.status === 'fail' && gate.log) {
        try { console.error(readTail(join(root, gate.log))); } catch { /* The recorded status and path are sufficient. */ }
      }
    }
    console.log(report.status.toUpperCase() + ' ' + args.level + ' ' + args.area + ' · .project-checks/latest.json');
    return report.status === 'pass' ? 0 : 1;
  } finally {
    closeSync(lockFd);
    unlinkSync(lock);
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try { process.exitCode = await main(); }
  catch (error) { console.error(error.message); process.exitCode = 2; }
}
