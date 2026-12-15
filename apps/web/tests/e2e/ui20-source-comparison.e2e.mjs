import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { fillBirthProfile, resolveChromiumExecutable } from './tiers/_helpers.mjs';

const base = process.env.UI20_BASE_URL || 'http://127.0.0.1:4186';
const browser = await chromium.launch({ headless: true, executablePath: resolveChromiumExecutable() });
let count = 0;
try {
  for (const width of [1440, 390]) for (const matching of [true, false]) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
    await context.route('**/api/chart/bundle', async route => {
      const response = await route.fetch();
      const body = await response.json();
      const pillars = body.bazi.pillars;
      pillars[1].hiddenStems[0].tenGodVi = matching ? 'Chính Quan' : 'Thiên Tài';
      for (const i of [0, 1, 3]) pillars[i].tenGodStemVi = 'Thiên Tài';
      pillars[0].tenGodStemVi = 'Chính Ấn';
      await route.fulfill({ response, json: body });
    });
    const page = await context.newPage();
    await page.goto(base + '/vi/east');
    await fillBirthProfile(page, { day: 24, month: 1, year: 1995, hour: 8, minute: 0, hourCertaintyMode: 'EXACT_TIME', birthLocation: 'Hà Nội' });
    await page.getByRole('button', { name: /Lập lá số/i }).first().click();
    const comparison = page.getByTestId('career-source-comparison');
    await page.getByTestId('plain-life-card-su-nghiep').waitFor({ timeout: 20000 });
    if (matching) assert.match(await comparison.innerText(), /Tử Bình Chân Thuyên.*chưa đủ để kết luận/);
    else assert.equal(await comparison.count(), 0);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
    count++;
    await context.close();
  }
  console.log(`UI-20 controlled browser cases: ${count}/4 passed`);
} finally { await browser.close(); }
