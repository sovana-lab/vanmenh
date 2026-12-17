import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { copyFileSync, mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveChromiumExecutable } from '../apps/web/tests/e2e/tiers/_helpers.mjs';

const requireWeb = createRequire(new URL('../apps/web/package.json', import.meta.url));
const { chromium } = requireWeb('playwright');
const { default: AxeBuilder } = requireWeb('@axe-core/playwright');
const tmp = realpathSync(tmpdir());
const fixture = realpathSync(mkdtempSync(join(tmp, 'vanmenh-dashboard-live-')));
const git = (...args) => execFileSync('git', ['-c', 'user.name=Dashboard Smoke', '-c', 'user.email=smoke@example.invalid',
  '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=.git/hooks', '-c', 'core.autocrlf=false', ...args],
{ cwd: fixture, encoding: 'utf8' }).trim();
const write = (path, contents) => writeFileSync(join(fixture, path), contents, 'utf8');
const taskPath = 'docs/project/TASKS.csv';
const checkPath = 'docs/project/CHECKS.csv';
const tasks = (state, sha = '') => [
  'id,area,title,status,scope,evidence,commit,checks,depends,blocks_release,notes',
  ['QA-03', 'qa', 'Khảo giờ', state, 'Luồng thử', 'report.md', sha, 'T-E2E', '', 'true', 'Fixture'].join(','),
].join('\n') + '\n';
const checks = (sha = '') => 'id,label,level,status,commit,date,result,evidence\n' +
  (sha ? ['T-E2E', 'Kiểm thử', 'L3', 'pass', sha, '2026-12-14', 'Fixture đạt', 'report.md'].join(',')
    : 'T-E2E,Kiểm thử,L3,not_run,,,Chưa chạy,') + '\n';
let service, browser;

try {
  for (const path of ['docs/project', 'kb', 'scripts', '.project-checks']) mkdirSync(join(fixture, path), { recursive: true });
  for (const path of ['scripts/project-status.py', 'docs/project/dashboard.template.html']) {
    copyFileSync(fileURLToPath(new URL('../' + path, import.meta.url)), join(fixture, path));
  }
  write('.gitignore', '/.project-checks/\n/.env\n');
  write('.env', 'dummy-private-record');
  write('report.md', '# Bằng chứng kiểm thử\n');
  git('init', '-q');
  git('add', '.');
  git('commit', '-qm', 'Fixture: baseline');
  const basis = git('rev-parse', 'HEAD');
  write('docs/project/BASIS.json', JSON.stringify({
    project: 'Fixture', branch: 'fixture', commit: basis, reportCommit: basis, date: '2026-12-14', evidence: 'report.md',
  }));
  write('kb/vanmenh_rules.json', '[]');
  write('kb/liuyao-quote-screen.csv', 'ID,Nhãn kho,Câu Hán trong kho,Nguồn khai báo,Kết quả so chữ\n');
  write('kb/open-evidence-inventory.csv', 'ID,Lời so với bảng cũ,Lời hiện tại\n');
  write('kb/evidence-ledger.csv', 'ID,Chỉ dẫn,Giới hạn,Nguồn kho,Điều kiện kho trước hiệu chỉnh API,Lời luận kho,Lời khuyên hiện đại\n');
  write(taskPath, tasks('todo')); write(checkPath, checks());
  git('add', '.'); git('commit', '-qm', 'Fixture: initial tracker');

  service = spawn(process.env.PYTHON || 'python', ['-B', 'scripts/project-status.py', 'serve', '--port', '0'], {
    cwd: fixture, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stderr = '';
  service.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; });
  const url = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Dashboard did not start: ' + stderr)), 10000);
    let stdout = '';
    service.stdout.setEncoding('utf8').on('data', chunk => {
      stdout += chunk;
      const match = stdout.match(/http:\/\/127\.0\.0\.1:\d+\//);
      if (match) { clearTimeout(timeout); resolve(match[0]); }
    });
    service.once('error', error => { clearTimeout(timeout); reject(error); });
    service.once('exit', code => { clearTimeout(timeout); reject(new Error('Server exit ' + code + ': ' + stderr)); });
  });
  const blockedHost = await new Promise((resolve, reject) => {
    request(url, { headers: { Host: 'wrong.invalid' } }, res => { res.resume(); resolve(res.statusCode); })
      .on('error', reject).end();
  });
  assert.equal(blockedHost, 403);
  assert.equal((await fetch(url + 'api/snapshot', { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
  for (const path of ['.env', '.git/HEAD', 'evidence/.env', 'evidence/%2e%2e%2f.env', 'evidence/scripts/project-status.py']) {
    assert.equal((await fetch(url + path)).status, 404);
  }
  const evidence = await fetch(url + 'evidence/report.md');
  assert.match(evidence.headers.get('content-type'), /^text\/plain/);
  assert.match(await evidence.text(), /Bằng chứng kiểm thử/);
  const snapshot = await fetch(url + 'api/snapshot');
  assert.ok(snapshot.headers.get('etag'));
  assert.equal((await fetch(url + 'api/snapshot', { headers: { 'If-None-Match': snapshot.headers.get('etag') } })).status, 304);

  const executablePath = resolveChromiumExecutable();
  browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  const context = await browser.newContext({ viewport: { width: 360, height: 900 } });
  const page = await context.newPage();
  const errors = [], external = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => {
    if (/^https?:/.test(req.url()) && !req.url().startsWith(url)) external.push(req.url());
  });
  await page.goto(url);
  const banner = page.locator('#live-status');
  const task = page.locator('#task-list details');
  const chip = task.locator('.chip');
  await banner.filter({ hasText: 'Đang cập nhật tự động' }).waitFor();
  await page.locator('#area-filter').selectOption('qa');
  await page.locator('#task-search').fill('khao gio');
  await task.locator('summary').click();
  await task.locator('summary').focus();
  assert.equal(await chip.textContent(), 'Chưa làm');
  assert.equal(await task.getByRole('link', { name: 'report.md' }).getAttribute('href'), '/evidence/report.md');

  write(taskPath, tasks('doing'));
  await chip.filter({ hasText: /^Đang làm$/ }).waitFor();
  assert.equal(await page.locator('#task-search').inputValue(), 'khao gio');
  assert.equal(await page.locator('#area-filter').inputValue(), 'qa');
  assert.equal(await task.evaluate(el => el.open), true);
  assert.equal(await task.locator('summary').evaluate(el => el === document.activeElement), true);

  git('add', taskPath); git('commit', '-qm', 'Fixture: E2E change');
  const tested = git('rev-parse', 'HEAD');
  await page.locator('#git-meta').getByText(tested, { exact: true }).waitFor();
  assert.equal(await chip.textContent(), 'Đang làm'); // A commit alone does not close the task.
  write('.project-checks/latest.json', JSON.stringify({
    git: { head: tested, dirty: false }, inputStable: true, level: 'L3', area: 'qa', status: 'pass',
    finishedAt: '2026-12-14T07:31:00Z', steps: [{ label: 'E2E fixture', status: 'pass', seconds: 1 }],
  }));
  await page.locator('#local-run').getByText('Khớp HEAD sạch của checkout hiện tại.').waitFor();
  write(checkPath, checks(tested));
  write(taskPath, tasks('done', tested));
  await chip.filter({ hasText: /^Đã xong$/ }).waitFor();
  await page.locator('#local-run').getByText('Không khớp checkout hiện tại;', { exact: false }).waitFor();
  assert.equal(await page.locator('#release-blockers li').count(), 0);

  write(taskPath, 'incomplete CSV');
  await banner.filter({ hasText: /Đang giữ bản ghi/ }).waitFor();
  assert.equal(await chip.textContent(), 'Đã xong');
  write(taskPath, tasks('done', tested));
  await banner.filter({ hasText: 'Đang cập nhật tự động' }).waitFor();
  const apiUrl = url + 'api/snapshot';
  await page.route(apiUrl, route => route.abort());
  await banner.filter({ hasText: /Không kết nối/ }).waitFor();
  assert.equal(await chip.textContent(), 'Đã xong');
  await page.unroute(apiUrl);
  await banner.filter({ hasText: 'Đang cập nhật tự động' }).waitFor();

  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth));
    const axe = await new AxeBuilder({ page }).analyze();
    assert.deepEqual(axe.violations.filter(item => ['serious', 'critical'].includes(item.impact)).map(item => item.id), []);
  }
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log('PASS dashboard live · task, Git, test, evidence, stale/recovery, privacy, a11y · 360/1440 px');
} finally {
  try { await browser?.close(); }
  finally {
    if (service?.pid && service.exitCode === null && service.signalCode === null) {
      const exited = once(service, 'exit');
      service.kill();
      await exited;
    }
    if (dirname(fixture) === tmp && fixture.startsWith(tmp + sep + 'vanmenh-dashboard-live-')) {
      rmSync(fixture, { recursive: true, force: true, maxRetries: 3 });
    }
  }
}
