import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { resolveChromiumExecutable } from './tiers/_helpers.mjs';

const base = process.env.UI20_BASE_URL || 'http://127.0.0.1:4190';
const browser = await chromium.launch({ headless: true, executablePath: resolveChromiumExecutable() });
let passed = 0;
try {
  for (const width of [1440, 390]) for (const scenario of ['real-work', 'real-love', 'pair-work', 'pair-love', 'pair-missing', 'pair-borrowed', 'ma-borrowed', 'unknown', 'wrong-palace']) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
    await context.route('**/*', route => new URL(route.request().url()).origin === base ? route.continue() : route.abort());
    if (!scenario.startsWith('real-')) await context.route('**/api/chart/bundle', async route => {
      const response = await route.fetch(); const body = await response.json();
      const palaces = body.activeSheet.palacesByBranch;
      for (const p of palaces) {
        p.minorStars = p.minorStars.filter(s => !['Văn Xương','Văn Khúc','Thiên Mã','Kình Dương','Hóa Kỵ'].includes(s.name));
        for (const s of [...p.majorStars, ...p.minorStars]) if (s.sihuaTransform === 'Hóa Kỵ') s.sihuaTransform = null;
      }
      const name = scenario === 'pair-love' ? 'Phu Thê' : scenario === 'wrong-palace' ? 'Tài Bạch' : 'Quan Lộc';
      const target = palaces[1]; const previous = palaces.find(p => p.palaceName === name);
      [target.palaceName, previous.palaceName] = [previous.palaceName, target.palaceName];
      target.tuanTrung = false; target.trietLo = false; target.borrowedMajorStars = [];
      const star = name => ({name, isMajor:false, elementVi:'Kim', brightness:null, sihuaTransform:null});
      if (scenario === 'ma-borrowed') target.borrowedMajorStars = [{ ...star('Thiên Mã'), isMajor:true }];
      else {
        target.minorStars.push(star('Văn Xương'));
        if (scenario !== 'pair-missing' && scenario !== 'pair-borrowed') target.minorStars.push(star('Văn Khúc'));
        if (scenario === 'pair-borrowed') target.borrowedMajorStars = [{ ...star('Văn Khúc'), isMajor:true }];
      }
      if (scenario === 'unknown') body.effectiveShichenBranch = null;
      await route.fulfill({ response, json: body });
    });
    const page = await context.newPage();
    const response = page.waitForResponse(r => r.url().includes('/api/chart/bundle') && r.status() === 200);
    const date = scenario === 'real-work' ? 'm=5&d=4&h=8' : scenario === 'real-love' ? 'm=3&d=4&h=16' : 'm=1&d=24&h=8';
    await page.goto(base + `/vi/east#g=male&y=1995&${date}&loc=H%C3%A0+N%E1%BB%99i&step=3&hmode=EXACT_TIME&min=0&hs=entered`);
    const data = await (await response).json();
    if (scenario.startsWith('real-')) {
      const name = scenario === 'real-work' ? 'Quan Lộc' : 'Phu Thê';
      const palace = data.activeSheet.palacesByBranch.find(p => p.palaceName === name);
      assert.equal(palace.branchVi, 'Tỵ'); assert.ok(palace.minorStars.some(s => s.name === 'Thiên Mã'));
    }
    await page.getByTestId('plain-reading-view').waitFor({ timeout: 20000 });
    await page.getByTestId('studio-utility-menu-btn').click(); await page.getByTestId('studio-utility-glossary-btn').click();
    const ma = scenario.startsWith('real-') || scenario === 'ma-borrowed';
    await page.getByTestId('glossary-search-input').fill(ma ? 'Thiên Mã' : 'Văn Xương');
    const note = page.getByTestId(`glossary-card-phu-tinh-${ma ? 'thien-ma' : 'van-xuong'}`).getByTestId('glossary-focus-palace-note');
    const expected = { 'real-work': /Quan Lộc.*di chuyển.*8\.22/s, 'real-love': /Phu Thê.*nơi xa.*14\.24/s,
      'pair-work': /Quan Lộc.*văn chương.*8\.15/s, 'pair-love': /Phu Thê.*hòa hợp.*14\.16/s }[scenario];
    if (expected) assert.match(await note.innerText(), expected);
    else assert.equal(await note.count(), 0, scenario);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
    passed++; await context.close();
  }
  console.log(`Chapter 8/14 browser: ${passed}/18; unmodified endpoint 4/4`);
} finally { await browser.close(); }
