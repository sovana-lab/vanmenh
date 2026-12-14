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
        const time = branch === null ? 'hmode=EXACT_TIME&h=8&min=17&hs=entered' : `hmode=UNKNOWN&hs=estimated&lock=${branch}`;
        await page.goto(`${local.baseUrl}/vi/east#${profile}&${time}`);
        await page.reload();
        await page.getByTestId('plain-hero-verdict').waitFor();
        const reading = await page.getByTestId('plain-hero-verdict').innerText();
        const board = viewport.width < 400
          ? page.getByTestId('studio-mobile-nav').getByRole('tab', { name: '12 Cung', exact: true })
          : page.getByTestId('studio-tier-board-btn');
        await board.click();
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
          assert.match(reading, new RegExp(`Khung giờ ${label}.*ước tính`));
          const printed = await page.getByTestId('print-full-dossier').textContent();
          assert.match(printed, new RegExp(`Khung giờ ${label}.*ước tính`));
          assert.doesNotMatch(printed, /12:00:00|11:53:30/);
        }
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
        if (branch === 9) {
          await page.goto(`${local.baseUrl}/vi/east#${profile}&${time}&view=bat-tu`);
          await page.reload();
          assert.match(await page.locator('.vm-profile-bar-meta').innerText(), /Khung giờ Dậu.*ước tính/);
        }
        if (branch === null) {
          await page.goto(`${local.baseUrl}/vi/east#${profile}&${time}&view=khao-gio`);
          await page.reload();
          await page.getByRole('button', { name: 'Xác nhận giờ sinh đã nhập' }).waitFor();
          await page.getByRole('button', { name: 'Đọc phần chung', exact: true }).click();
          await page.getByTestId('plain-three-pillars').waitFor();
          const saved = new URLSearchParams(new URL(page.url()).hash.slice(1));
          assert.equal(saved.get('h'), '8');
          assert.equal(saved.get('min'), '17');
          assert.equal(saved.get('hs'), 'entered');
          await board.click();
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
      assert.equal(rectRequests.length, 0);
      assert.doesNotMatch(await reading.innerText(), /12:00|Giờ Ngọ/);
      const [init] = await Promise.all([
        page.waitForResponse(response => new URL(response.url()).pathname === '/api/rectification/init'),
        reading.getByRole('button', { name: 'Thử tìm giờ sinh' }).click(),
      ]);
      const before = (await init.json()).posteriors;
      const skip = page.getByRole('button', { name: 'Không nhớ / Bỏ qua' });
      for (let i = 1; i <= 3; i++) {
        const [response] = await Promise.all([
          page.waitForResponse(res => new URL(res.url()).pathname === '/api/rectification/step'),
          skip.click(),
        ]);
        assert.deepEqual(response.request().postDataJSON().answers, []);
        assert.equal(response.request().postDataJSON().skippedQuestionIds.length, i);
        assert.deepEqual((await response.json()).posteriors, before);
      }
      assert.equal(rectRequests.length, 4);
      await page.getByRole('heading', { name: 'Chưa đủ căn cứ để chọn giờ sinh' }).waitFor({ timeout: 3000 });
      assert.equal(await skip.count(), 0);
      assert.equal(await page.getByRole('button', { name: /So sánh hai khung giờ|Dùng giờ / }).count(), 0);
      await page.getByRole('button', { name: 'Đọc theo ngày sinh', exact: true }).click();
      await page.getByTestId('plain-three-pillars').waitFor();
      console.log(viewport.width, 'date-only, 3 skips, posterior unchanged, returned to date-only');

      // Re-enter on the same page, then continue with the synthetic comparison path.
      assert.equal(rectRequests.length, 4, 'returning to date-only must not initialize an assessment');
      const [freshInit] = await Promise.all([
        page.waitForResponse(response => new URL(response.url()).pathname === '/api/rectification/init', { timeout: 5000 }),
        reading.getByRole('button', { name: 'Thử tìm giờ sinh' }).click(),
      ]);
      assert.equal(freshInit.status(), 200);
      const fresh = await freshInit.json();
      assert.equal(fresh.askedCount, 0);
      assert.deepEqual(fresh.answeredHistory, []);
      await page.getByRole('status').filter({ hasText: /^Câu 1 \/ 3$/ }).waitFor();
      assert.equal(await page.getByTestId('rectification-inconclusive-notice').count(), 0);
      assert.equal(await page.getByText(/Đã bỏ qua liên tiếp/).count(), 0);
      assert.equal(rectRequests.filter(request => new URL(request.url()).pathname.endsWith('/init')).length, 2);
      let expectedAnswers = 0;
      for (const answer of [/Tự làm chủ nếp sống/i, /Nếp sống ổn định/i, /Nhanh bắt nhịp công việc/i]) {
        const [response] = await Promise.all([
          page.waitForResponse(res => new URL(res.url()).pathname === '/api/rectification/step'),
          page.locator('button.vm-hour-option').filter({ hasText: answer }).click(),
        ]);
        const evidence = response.request().postDataJSON();
        assert.equal(evidence.answers.length, ++expectedAnswers);
        assert.deepEqual(evidence.skippedQuestionIds ?? [], []);
      }
      assert.equal(rectRequests.filter(request => new URL(request.url()).pathname.endsWith('/init')).length, 2);
      await page.getByRole('button', { name: 'Xem kết quả', exact: true }).click();
      const comparison = page.getByTestId('top-candidates-comparison-grid');
      assert.equal(await comparison.count(), 0);
      await page.getByRole('button', { name: 'So sánh hai khung giờ' }).click();
      await comparison.getByRole('button', { name: 'Dùng giờ Ngọ', exact: true }).click();
      const verdict = page.getByTestId('plain-hero-verdict');
      await verdict.waitFor();
      assert.match(await verdict.innerText(), /Khung giờ Ngọ.*ước tính/);
      assert.equal(new URLSearchParams(new URL(page.url()).hash.slice(1)).get('hs'), 'estimated');
      await verdict.getByRole('button', { name: 'Xem lại giờ sinh' }).click();
      await page.getByRole('button', { name: 'Đọc phần chung', exact: true }).click();
      await page.getByTestId('plain-three-pillars').waitFor();
      assert.equal(new URLSearchParams(new URL(page.url()).hash.slice(1)).has('lock'), false);
      console.log(viewport.width, 'same-page fresh assessment, optional comparison, and estimated lock cleared');
    } catch (error) {
      failures.push(`${viewport.width}/skip: ${error.message}`);
    }
    await context.close();
  }
} finally {
  await browser.close();
  if (local.proc) killProcessTree(local.proc);
}
assert.deepEqual(failures, []);
