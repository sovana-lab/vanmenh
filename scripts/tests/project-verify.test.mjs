import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildChildEnv, buildPlan, parseArgs, resolveCommand, runVerification } from '../project-verify.mjs';

const plan = (level, area = 'kb', withLoad = false) => buildPlan({ level, area, withLoad });
const ids = gates => gates.map(g => g.id);

test('only exact levels, areas and documented flags are accepted', () => {
  assert.deepEqual(parseArgs(['L2', 'ui', '--plan']), {
    level: 'L2', area: 'ui', planOnly: true, withLoad: false,
  });
  assert.equal(parseArgs(['L3', 'engine', '--with-load', '--plan']).withLoad, true);
  for (const bad of [
    [], ['L1'], ['l1', 'kb'], ['L1', '../kb'], ['L1', 'kb', '--with-load'],
    ['L3', 'kb', '--url', 'https://example.invalid'], ['L3', '--plan', 'ui'],
    ['L1', 'kb', '--plan', '--plan'], ['L3', 'docs', '--with-load', '--with-load'],
  ]) assert.throws(() => parseArgs(bad), /Usage:/);
  assert.throws(() => buildPlan({ level: 'L4', area: 'kb' }), /Usage:/);
});

test('L1 is targeted and L2 adds check-only compiled validation and related regression', () => {
  for (const area of ['kb', 'engine', 'ui', 'qa', 'docs']) {
    const first = plan('L1', area);
    const second = plan('L2', area);
    assert.ok(first.length >= 1);
    assert.ok(first.every(gate => !['build', 'legacy-e2e', 'axe', 'latency'].includes(gate.id)));
    assert.equal(second[0].id, 'compiled');
    assert.deepEqual(second[0].args, ['--filter', '@vanmenh/kb', 'run', 'validate']);
    assert.deepEqual(ids(second.slice(1, 1 + first.length)), ids(first));
    assert.ok(second.length > 1 + first.length);
  }
  assert.ok(plan('L1')[0].args.includes('tests/server/liuyao-hidden-dung-than.test.ts'));
});

test('L3 coverage, fixed local targets and optional long performance gates', () => {
  const basic = plan('L3');
  const full = plan('L3', 'ui', true);
  assert.deepEqual(ids(basic), ids(full));
  for (const id of ['validate', 'typecheck', 'workspace-tests', 'differential', 'server', 'build',
    'bundle', 'axe', 'legacy-e2e', 'latency', 'cold', 'burst', 'sustained']) assert.ok(ids(basic).includes(id));
  assert.deepEqual(ids(basic.filter(g => g.enabled === false)), ['cold', 'burst', 'sustained']);
  assert.ok(full.every(g => g.enabled !== false));
  assert.equal(full.find(g => g.id === 'sustained').env.CHART_LOAD_MINUTES, '5');
  assert.deepEqual(full.find(g => g.id === 'legacy-e2e').args, ['apps/web/tests/e2e/vanmenh.e2e.mjs']);
  for (const gate of full) {
    assert.doesNotMatch(gate.args.join(' '), /(?:https?:\/\/|guardrails\.mjs|\bdeploy\b|\bpush\b|test-rate-limit)/i);
    if (['bundle', 'axe', 'legacy-e2e', 'cold', 'burst', 'sustained'].includes(gate.id)) {
      assert.deepEqual(gate.requires, ['build']);
    }
  }
});

test('nonzero and spawn failures never pass, build dependents skip, independent checks continue', async () => {
  const invoked = [];
  const result = await runVerification(plan('L3', 'engine', true), async gate => {
    invoked.push(gate.id);
    switch (gate.id) {
      case 'typecheck': throw new Error('tool unavailable');
      case 'build': return { exitCode: 9 };
      case 'latency': return { exitCode: 0, signal: 'SIGTERM' };
      default: return { exitCode: 0 };
    }
  });
  const get = id => result.steps.find(step => step.id === id);
  assert.equal(result.status, 'fail');
  assert.equal(get('typecheck').status, 'fail');
  assert.match(get('typecheck').error, /unavailable/);
  assert.equal(get('build').status, 'fail');
  assert.equal(get('latency').status, 'fail');
  assert.equal(get('server').status, 'pass');
  for (const id of ['bundle', 'axe', 'legacy-e2e', 'cold', 'burst', 'sustained']) {
    assert.equal(get(id).status, 'skipped');
    assert.match(get(id).reason, /build/);
    assert.ok(!invoked.includes(id));
  }
  assert.ok(invoked.includes('latency'));
  assert.ok(result.steps.every(step => Number.isFinite(step.seconds)));
});

test('a browser failure does not suppress another browser check; long performance remains opt-in', async () => {
  const invoked = [];
  const result = await runVerification(plan('L3'), async gate => {
    invoked.push(gate.id);
    return { exitCode: gate.id === 'axe' ? 1 : 0 };
  });
  assert.equal(result.status, 'fail');
  assert.ok(invoked.includes('legacy-e2e'));
  assert.ok(invoked.includes('latency'));
  assert.equal(result.steps.find(step => step.id === 'sustained').status, 'skipped');
  assert.ok(!invoked.includes('sustained'));
  assert.equal((await runVerification(plan('L1'), async () => ({ exitCode: 0 }))).status, 'pass');
});

test('child environment rejects remote target and path overrides and credentials', () => {
  const env = buildChildEnv({
    Path: 'local-bin', PLAYWRIGHT_BROWSERS_PATH: '/browser-cache',
    E2E_BASE_URL: 'https://example.invalid', E2E_PORT: '12345',
    NODE_OPTIONS: '--require malicious.js', OPENAI_API_KEY: 'key',
    CHART_LOAD_CSV: '/outside', CHART_LOOPBACK_PORT: '12345',
    SCREENSHOT_DIR: '/outside', PORT: '9999', HTTP_PROXY: 'http://outside',
    GIT_DIR: '/elsewhere', WORKER_URL: 'https://example.invalid',
  });
  assert.deepEqual(env, {
    Path: 'local-bin', PLAYWRIGHT_BROWSERS_PATH: '/browser-cache',
    PYTHONUTF8: '1', GIT_OPTIONAL_LOCKS: '0', COREPACK_ENABLE_NETWORK: '0',
    PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: '1',
  });
});

test('Windows can launch fixed pnpm tokens, and shell metacharacters fail closed', () => {
  assert.deepEqual(resolveCommand('pnpm', ['--filter', '@vanmenh/kb', 'run', 'validate'], 'win32'), {
    executable: 'cmd.exe', args: ['/d', '/s', '/c', 'pnpm --filter @vanmenh/kb run validate'],
    windowsVerbatimArguments: true,
  });
  assert.deepEqual(resolveCommand('pnpm', ['run', 'test:diff'], 'linux'), {
    executable: 'pnpm', args: ['run', 'test:diff'], windowsVerbatimArguments: false,
  });
  for (const token of ['build&echo', '%TMP%', 'a b', 'a|b', '\u0022foo', 'x>y']) {
    assert.throws(() => resolveCommand('pnpm', [token], 'win32'), /Unsafe/);
  }
  assert.throws(() => resolveCommand('deploy', [], 'linux'), /Unknown/);
});
