import assert from 'node:assert/strict';
import net from 'node:net';
import { chromium } from 'playwright';
import { killProcessTree, resolveChromiumExecutable, startServeE2E } from './tiers/_helpers.mjs';

const listener = net.createServer();
await new Promise(resolve => listener.listen(0, '127.0.0.1', resolve));
const port = listener.address().port;
await new Promise(resolve => listener.close(resolve));
const local = process.env.HOUR_PREVIEW ? { baseUrl: process.env.HOUR_PREVIEW } : await startServeE2E(port);
const origin = new URL(local.baseUrl).origin;
const browser = await chromium.launch({ executablePath: resolveChromiumExecutable() });
const failures = [];
const profile = 'g=male&y=1990&m=3&d=12&loc=H%C3%A0+N%E1%BB%99i&step=3';

try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    const context = await browser.newContext({ viewport, isMobile: viewport.width < 400, hasTouch: viewport.width < 400, serviceWorkers: 'block' });
    await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    for (const [branch, label, pillar] of [[0, 'Tý', 'Mậu Tý'], [3, 'Mão', 'Tân Mão'], [9, 'Dậu', 'Đinh Dậu'], [null, null, null]]) {
      try {
        const time = branch === null ? 'hmode=EXACT_TIME&h=8&min=17&hs=entered' : `hmode=UNKNOWN&hs=manual&lock=${branch}`;
        await page.goto(`${local.baseUrl}/vi/east#${profile}&${time}`);
        await page.reload();
        await page.getByTestId('plain-hero-verdict').waitFor();
        const reading = await page.getByTestId('plain-hero-verdict').innerText();
        const board = viewport.width < 400
          ? page.getByTestId('studio-mobile-nav').getByRole('tab', { name: '12 Cung', exact: true })
          : page.getByTestId('studio-tier-board-btn');
        await board.click();
        if (viewport.width < 400) {
          const gridBtn = page.getByRole('button', { name: /Lưới 4×4/i }).first();
          await gridBtn.waitFor({ state: 'visible', timeout: 10000 });
          await gridBtn.click();
        }
        const center = page.getByTestId('studio-board-workspace').locator('.laso-center:visible');
        await center.waitFor();
        const raw = await center.textContent();
        console.log(viewport.width, branch, raw.match(/\d\d:\d\d:\d\d|\(Giờ Ngọ\)|Khung giờ [^()]+/g), pillar && raw.includes(pillar));
        if (branch === null) {
          assert.match(raw, /08:17:00/);
          assert.match(raw, /Giờ MT thật/);
        } else {
          assert.ok(raw.includes(pillar), pillar);
          assert.doesNotMatch(raw, /12:00:00|\(Giờ Ngọ\)/);
          assert.ok((await center.innerText()).includes(`Khung giờ ${label}`));
          assert.match(reading, new RegExp(`Khung giờ ${label}`));
          assert.doesNotMatch(reading, /ước tính/i);
          const printed = await page.getByTestId('print-full-dossier').textContent();
          assert.match(printed, new RegExp(`Khung giờ ${label}`));
          assert.doesNotMatch(printed, /ước tính/i);
          assert.doesNotMatch(printed, /12:00:00|11:53:30/);
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
        if (branch === 9) {
          await page.goto(`${local.baseUrl}/vi/east#${profile}&${time}&view=bat-tu`);
          await page.reload();
          const barMeta = await page.locator('.vm-profile-bar-meta').innerText();
          assert.match(barMeta, /Khung giờ Dậu/);
          assert.doesNotMatch(barMeta, /ước tính/i);
        }
        if (branch === null) {
          // Negative integrity check: hs=estimated&lock=0 must NEVER elevate into a 12-palace reading
          await page.goto(`${local.baseUrl}/vi/east#${profile}&hmode=UNKNOWN&hs=estimated&lock=0`);
          await page.reload();
          await page.getByTestId('plain-three-pillars').waitFor();
          assert.equal(await page.getByTestId('plain-hero-verdict').count(), 0);

          await page.goto(`${local.baseUrl}/vi/east#${profile}&${time}&view=khao-gio`);
          await page.reload();
          await page.getByTestId('hour-source-check').waitFor();
          await page.getByRole('button', { name: 'Quay lại bài đọc', exact: true }).click();
          await page.getByTestId('plain-hero-verdict').waitFor();
          const saved = new URLSearchParams(new URL(page.url()).hash.slice(1));
          assert.equal(saved.get('h'), '8');
          assert.equal(saved.get('min'), '17');
          assert.equal(saved.get('hs'), 'entered');
          await board.click();
          if (viewport.width < 400) {
            const gridBtn = page.getByRole('button', { name: /Lưới 4×4/i }).first();
            await gridBtn.waitFor({ state: 'visible', timeout: 10000 });
            await gridBtn.click();
          }
          await center.waitFor();
          assert.match(await center.textContent(), /08:17:00/);
        }
      } catch (error) {
        failures.push(`${viewport.width}/${branch}: ${error.message}`);
      }
    }
    try {
      const rectRequests = [];
      page.on('request', request => {
        if (new URL(request.url()).pathname.startsWith('/api/rectification/')) rectRequests.push(request);
      });
      await page.goto(`${local.baseUrl}/vi/east#${profile}&hmode=UNKNOWN&name=%E1%BA%A8n+danh&mask=1`);
      await page.reload();
      const reading = page.getByTestId('plain-reading-view');
      await page.getByTestId('plain-three-pillars').waitFor();
      await page.getByTestId('date-only-bazi-observations').waitFor();
      await page.getByTestId('date-only-tan-bien-context').waitFor();
      assert.equal(rectRequests.length, 0);
      assert.doesNotMatch(await reading.innerText(), /Giờ Ngọ/);

      await reading.getByRole('button', { name: 'Kiểm tra giờ sinh', exact: true }).click();
      const check = page.getByTestId('hour-source-check');
      await check.waitFor();
      assert.equal(rectRequests.length, 0, 'HourSourceCheck must not call /api/rectification/*');

      await check.getByRole('button', { name: 'Người nhà nhớ khoảng giờ', exact: true }).click();
      await check.getByLabel('Từ giờ').fill('08:00');
      await check.getByLabel('Đến giờ').fill('10:00');
      await check.getByTestId('family-range-result').waitFor();
      await check.getByRole('button', { name: 'So sánh hai mốc', exact: true }).click();
      const comparison = check.getByTestId('candidate-comparison-result');
      await comparison.waitFor();
      assert.ok((await comparison.innerText()).includes('Không kết luận mốc nào đúng'));
      await check.getByRole('button', { name: 'Đọc theo ngày sinh', exact: true }).click();
      await page.getByTestId('plain-three-pillars').waitFor();
      assert.equal(new URLSearchParams(new URL(page.url()).hash.slice(1)).has('lock'), false);
      assert.equal(rectRequests.length, 0);

      // Re-enter HourSourceCheck and enter a user-supplied clock hour (hs=entered, no fake 12:00)
      await reading.getByRole('button', { name: 'Kiểm tra giờ sinh', exact: true }).click();
      await check.waitFor();
      await check.getByRole('button', { name: 'Giờ ghi trong hồ sơ', exact: true }).click();
      await check.getByLabel('Giờ').fill('9');
      await check.getByLabel('Phút').fill('30');
      await check.getByRole('button', { name: 'Dùng giờ đã nhập', exact: true }).click();
      await page.getByTestId('plain-hero-verdict').waitFor();
      const enteredParams = new URLSearchParams(new URL(page.url()).hash.slice(1));
      assert.equal(enteredParams.get('h'), '9');
      assert.equal(enteredParams.get('min'), '30');
      assert.equal(enteredParams.get('hs'), 'entered');
      assert.equal(enteredParams.has('lock'), false);
      assert.equal(rectRequests.length, 0);
      console.log(viewport.width, 'date-only, HourSourceCheck comparison, return to date-only, and entered-hour flow PASS');
    } catch (error) {
      failures.push(`${viewport.width}/hour-source-check: ${error.message}`);
    }
    await context.close();
  }
} finally {
  await browser.close();
  if (local.proc) killProcessTree(local.proc);
}
assert.deepEqual(failures, []);
