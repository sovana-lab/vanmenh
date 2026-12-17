import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { resolveChromiumExecutable } from './tiers/_helpers.mjs';

const base = process.env.UI20_BASE_URL || 'http://127.0.0.1:4188';
const browser = await chromium.launch({ headless: true, executablePath: resolveChromiumExecutable() });
let count = 0;
try {
  for (const width of [1440, 390]) for (const scenario of ['real-dau', 'real-tuong', 'dau-borrowed', 'dau-unknown', 'sat-dan', 'sat-ty', 'sat-borrowed', 'tuong-hoi']) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
    if (!scenario.startsWith('real-')) await context.route('**/api/chart/bundle', async route => {
      const response = await route.fetch();
      const body = await response.json();
      for (const p of body.activeSheet.palacesByBranch) {
        p.minorStars = p.minorStars.filter(s => s.name !== 'Đẩu Quân' && s.name !== 'Kình Dương' && s.name !== 'Hóa Kỵ');
        for (const s of [...p.majorStars, ...p.minorStars]) s.sihuaTransform = null;
      }
      const targetName = scenario.startsWith('dau') ? 'Tài Bạch' : 'Quan Lộc';
      const branch = scenario === 'sat-dan' || scenario === 'sat-borrowed' ? 2 : scenario === 'sat-ty' ? 0 : scenario === 'tuong-hoi' ? 11 : 4;
      const target = body.activeSheet.palacesByBranch[branch];
      const prev = body.activeSheet.palacesByBranch.find(p => p.palaceName === targetName);
      [target.palaceName, prev.palaceName] = [prev.palaceName, target.palaceName];
      const template = { isMajor: true, elementVi: 'Kim', brightness: 'Miếu', sihuaTransform: null };
      target.borrowedMajorStars = []; target.voChinhDieu = false; target.tuanTrung = false; target.trietLo = false;
      if (scenario.startsWith('dau')) {
        target.minorStars.push({ ...template, name: 'Đẩu Quân', isMajor: false, brightness: null });
        if (scenario === 'dau-borrowed') { target.minorStars = target.minorStars.filter(s => s.name !== 'Đẩu Quân'); target.borrowedMajorStars = [{ ...template, name: 'Đẩu Quân' }]; }
        if (scenario === 'dau-unknown') body.effectiveShichenBranch = null;
      } else {
        target.majorStars = [{ ...template, name: scenario === 'tuong-hoi' ? 'Thiên Tướng' : 'Thất Sát', brightness: scenario === 'tuong-hoi' ? 'Đắc' : 'Miếu' }];
        if (scenario === 'sat-borrowed') { target.borrowedMajorStars = target.majorStars; target.majorStars = []; }
      }
      await route.fulfill({ response, json: body });
    });
    const page = await context.newPage();
    const responsePromise = page.waitForResponse(r => r.url().includes('/api/chart/bundle') && r.status() === 200);
    const date = scenario === 'real-tuong' ? 'y=1995&m=5&d=15&h=20' : 'y=1995&m=1&d=4&h=10';
    await page.goto(base + `/vi/east#g=male&${date}&loc=H%C3%A0+N%E1%BB%99i&step=3&hmode=EXACT_TIME&min=0&hs=entered`);
    const payload = await (await responsePromise).json();
    if (scenario === 'real-dau') {
      const palace = payload.activeSheet.palacesByBranch.find(p => p.palaceName === 'Tài Bạch');
      assert.equal(palace.branchVi, 'Thìn');
      assert.ok(palace.minorStars.some(s => s.name === 'Đẩu Quân'));
    }
    if (scenario === 'real-tuong') {
      const palace = payload.activeSheet.palacesByBranch.find(p => p.palaceName === 'Quan Lộc');
      assert.equal(palace.branchVi, 'Hợi');
      assert.ok(palace.majorStars.some(s => s.name === 'Thiên Tướng' && s.brightness === 'Đắc'));
    }
    await page.getByTestId('plain-reading-view').waitFor({ timeout: 20000 });
    await page.getByTestId('studio-utility-menu-btn').click();
    await page.getByTestId('studio-utility-glossary-btn').click();
    const term = scenario.startsWith('dau') || scenario === 'real-dau' ? 'Đẩu Quân' : scenario === 'tuong-hoi' || scenario === 'real-tuong' ? 'Thiên Tướng' : 'Thất Sát';
    await page.getByTestId('glossary-search-input').fill(term);
    const cardId = term === 'Đẩu Quân' ? 'phu-tinh-dau-quan' : term === 'Thiên Tướng' ? 'chinh-tinh-thien-tuong' : 'chinh-tinh-that-sat';
    const note = page.getByTestId(`glossary-card-${cardId}`).getByTestId('glossary-focus-palace-note');
    if (scenario === 'real-dau') assert.match(await note.innerText(), /Tài Bạch.*Thìn.*gìn giữ.*12\.29/s);
    else if (scenario === 'sat-dan') assert.match(await note.innerText(), /công việc khó.*8\.13/s);
    else if (scenario === 'sat-ty') assert.match(await note.innerText(), /trở ngại đi kèm.*8\.13/s);
    else if (scenario === 'tuong-hoi' || scenario === 'real-tuong') assert.match(await note.innerText(), /kỹ thuật.*8\.11/s);
    else assert.equal(await note.count(), 0, scenario);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
    count++;
    await context.close();
  }
  console.log(`Focus-star glossary browser: ${count}/16; real unmodified endpoint 4/4`);
} finally { await browser.close(); }
