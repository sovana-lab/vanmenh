import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { resolveChromiumExecutable } from '../apps/web/tests/e2e/tiers/_helpers.mjs';

const requireWeb = createRequire(new URL('../apps/web/package.json', import.meta.url));
const { chromium } = requireWeb('playwright');
const { default: AxeBuilder } = requireWeb('@axe-core/playwright');
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--live') {
  await import('./project-dashboard-live-smoke.mjs');
} else {
assert.ok(args.length === 0 || (args.length === 1 && args[0] === '--local'),
  'Usage: node scripts/project-dashboard-smoke.mjs [--local|--live]');
const filename = args.length ? 'dashboard.local.html' : 'dashboard.html';
const dashboardFile = fileURLToPath(new URL('../docs/project/' + filename, import.meta.url));
const executablePath = resolveChromiumExecutable();
const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });

try {
  for (const width of [360, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const attempted = [];
    await context.route(/^https?:\/\//, route => {
      attempted.push(route.request().url());
      return route.abort();
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
      await page.goto(pathToFileURL(dashboardFile).href);
      const data = JSON.parse(await page.locator('#project-snapshot').textContent());
      const tasks = page.locator('#task-list details');
      assert.equal(await page.locator('#area-progress button').count(), data.areas.length);
      assert.equal(await tasks.count(), data.tasks.length);
      assert.equal(await page.locator('#check-list details').count(), data.checks.length);
      if (args.length) assert.equal(data.git.live, true);
      else assert.equal(data.git.live, false);

      await page.locator('#area-filter').selectOption('knowledge');
      await page.locator('#status-filter').selectOption('todo');
      assert.equal(await tasks.count(), data.tasks.filter(t => t.area === 'knowledge' && t.status === 'todo').length);
      await page.locator('#task-search').fill('ngu canh');
      const batch = tasks.filter({ hasText: 'KB-01' });
      assert.equal(await batch.count(), 1);
      await batch.locator('summary').click();
      assert.ok((await batch.locator('textarea').inputValue()).includes('Chỉ xử lý KB-01'));
      const evidence = await batch.locator('a').first().getAttribute('href');
      assert.match(evidence, /^\.\.\/\.\.\/kb\/liuyao-quote-screen\.csv$/);
      await batch.getByRole('button', { name: 'Sao chép prompt' }).click();
      await batch.getByRole('status').getByText(/Đã (sao chép|chọn) prompt/).waitFor();

      const layout = await page.evaluate(() => ({
        width: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth,
        small: [...document.querySelectorAll('button, input, select, summary')]
          .filter(el => {
            const box = el.getBoundingClientRect();
            return box.width && box.height && (box.width < 43.5 || box.height < 43.5);
          }).map(el => el.id || el.textContent.trim()),
      }));
      assert.ok(layout.scroll <= layout.width, 'Horizontal overflow at ' + width + ': ' + JSON.stringify(layout));
      assert.deepEqual(layout.small, []);
      const axe = await new AxeBuilder({ page }).analyze();
      assert.deepEqual(axe.violations.filter(item => ['serious','critical'].includes(item.impact))
        .map(item => item.id), []);
      await page.locator('#task-search').fill('muc-khong-ton-tai-xyz');
      assert.equal(await tasks.count(), 0);
      assert.deepEqual(attempted, []);
      assert.deepEqual(errors, []);
      console.log('PASS ' + filename + ' · file:// · ' + width + ' px · filters, copy, evidence, a11y · no HTTP');
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
}
