import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { resolveChromiumExecutable } from './tiers/_helpers.mjs';

const base = process.env.UI20_BASE_URL || 'http://127.0.0.1:4187';
const browser = await chromium.launch({ headless: true, executablePath: resolveChromiumExecutable() });
let count = 0;
try {
  for (const width of [1440, 390]) for (const scenario of ['career', 'relationship', 'wrong-branch', 'missing-moon', 'borrowed-moon', 'borrowed-ky', 'unknown', 'relationship-borrowed', 'relationship-missing', 'relationship-unknown']) {
    const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 900 } });
    await context.route('**/api/chart/bundle', async route => {
      const response = await route.fetch();
      const body = await response.json();
      const palaces = body.activeSheet.palacesByBranch;
      for (const p of palaces) {
        for (const s of [...p.majorStars, ...p.minorStars, ...p.borrowedMajorStars]) if (s.sihuaTransform === 'Hóa Kỵ') s.sihuaTransform = null;
        p.minorStars = p.minorStars.filter(s => s.name !== 'Hóa Kỵ');
      }
      const target = palaces[scenario === 'wrong-branch' ? 0 : 1];
      const name = scenario.startsWith('relationship') ? 'Phu Thê' : 'Quan Lộc';
      const original = palaces.find(p => p.palaceName === name);
      [target.palaceName, original.palaceName] = [original.palaceName, target.palaceName];
      const template = { name: '', isMajor: true, elementVi: 'Hỏa', brightness: 'Đắc', sihuaTransform: null };
      const sun = { ...template, name: 'Thái Dương' };
      const moon = { ...template, name: 'Thái Âm' };
      target.majorStars = [sun, moon];
      target.minorStars.push({ ...template, name: 'Hóa Kỵ', isMajor: false });
      target.borrowedMajorStars = [];
      target.voChinhDieu = false;
      if (scenario === 'missing-moon') target.majorStars.pop();
      if (scenario === 'borrowed-moon') target.borrowedMajorStars.push(target.majorStars.pop());
      if (scenario === 'borrowed-ky') { target.minorStars = target.minorStars.filter(s => s.name !== 'Hóa Kỵ'); target.borrowedMajorStars.push({ ...template, name: 'Thiên Cơ', sihuaTransform: 'Hóa Kỵ' }); }
      if (scenario === 'relationship-borrowed' || scenario === 'relationship-missing') {
        target.minorStars = target.minorStars.filter(s => s.name !== 'Hóa Kỵ');
        if (scenario === 'relationship-borrowed') target.borrowedMajorStars.push({ ...template, name: 'Thiên Cơ', sihuaTransform: 'Hóa Kỵ' });
      }
      if (scenario === 'unknown' || scenario === 'relationship-unknown') body.effectiveShichenBranch = null;
      await route.fulfill({ response, json: body });
    });
    const page = await context.newPage();
    await page.goto(base + '/vi/east#g=male&y=1995&m=1&d=24&loc=H%C3%A0+N%E1%BB%99i&step=3&hmode=EXACT_TIME&h=8&min=0&hs=entered');
    await page.getByTestId('plain-reading-view').waitFor({ timeout: 20000 });
    await page.getByTestId('studio-utility-menu-btn').click();
    await page.getByTestId('studio-utility-glossary-btn').click();
    await page.getByTestId('glossary-search-input').fill('Hóa Kỵ');
    const card = page.getByTestId('glossary-card-tu-hoa-hoa-ky');
    const notes = card.getByTestId('glossary-hoa-ky-palace-note');
    if (scenario === 'career' || scenario === 'relationship') {
      assert.equal(await notes.count(), 1);
      assert.match(await notes.innerText(), scenario === 'career' ? /Quan Lộc.*Thái Dương và Thái Âm.*8\.19/s : /Phu Thê.*bất đồng.*14\.22/s);
    } else assert.equal(await notes.count(), 0, scenario);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true);
    count++;
    await context.close();
  }
  console.log(`Hóa Kỵ dictionary browser synthetic payloads: ${count}/20 passed`);
} finally { await browser.close(); }
